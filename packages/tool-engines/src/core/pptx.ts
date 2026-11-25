/**
 * A .pptx writer: the package parts PowerPoint, Keynote, Google Slides and LibreOffice expect, with real slides.
 * A slide is either a picture (a page image, fitted and centred) or editable text (a title and paragraphs).
 */
import { createZip } from './zip';

export interface Slide {
  title?: string;
  paragraphs?: string[];
  /** JPEG or PNG bytes. */
  image?: Uint8Array;
  imageSize?: { w: number; h: number };
  /** Description read aloud for the picture. */
  alt?: string;
}

export interface PptxOptions {
  /** 16:9 when true, 4:3 when false. */
  widescreen: boolean;
  title?: string;
}

const NS_A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const NS_P = 'http://schemas.openxmlformats.org/presentationml/2006/main';
const NS_ALL = `xmlns:a="${NS_A}" xmlns:r="${NS_R}" xmlns:p="${NS_P}"`;
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const CT = 'application/vnd.openxmlformats-officedocument';

/** Characters XML cannot carry are dropped; the rest are escaped. */
export function xmlText(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const HEIGHT = 6858000;
const MARGIN = 457200;
const widthOf = (widescreen: boolean) => (widescreen ? 12192000 : 9144000);

const enc = (s: string) => new TextEncoder().encode(s);

/** Roughly how many characters fit on one slide before the text turns tiny. */
const CHARS_PER_SLIDE = 1800;

/** One page of text can be longer than a slide: carry on across more slides instead of cutting it off. */
export function splitIntoSlides(title: string, paragraphs: string[]): Slide[] {
  const pieces: string[] = [];
  for (const p of paragraphs) {
    let rest = p;
    while (rest.length > CHARS_PER_SLIDE) {
      let cut = rest.lastIndexOf(' ', CHARS_PER_SLIDE);
      if (cut < CHARS_PER_SLIDE / 2) cut = CHARS_PER_SLIDE;
      pieces.push(rest.slice(0, cut));
      rest = rest.slice(cut).trimStart();
    }
    pieces.push(rest);
  }
  const slides: Slide[] = [];
  let current: string[] = [];
  let size = 0;
  for (const piece of pieces) {
    if (current.length > 0 && size + piece.length > CHARS_PER_SLIDE) {
      slides.push({ title: slides.length === 0 ? title : `${title} (continued)`, paragraphs: current });
      current = [];
      size = 0;
    }
    current.push(piece);
    size += piece.length;
  }
  slides.push({ title: slides.length === 0 ? title : `${title} (continued)`, paragraphs: current });
  return slides;
}

function bodySize(chars: number): number {
  if (chars <= 400) return 2400;
  if (chars <= 900) return 1800;
  if (chars <= 1500) return 1400;
  return 1200;
}

function shapeXml(id: number, name: string, placeholder: string, x: number, y: number, cx: number, cy: number, paragraphs: string): string {
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr>${placeholder}</p:nvPr></p:nvSpPr>`
    + `<p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm></p:spPr>`
    + `<p:txBody><a:bodyPr><a:normAutofit/></a:bodyPr><a:lstStyle/>${paragraphs}</p:txBody></p:sp>`;
}

const GROUP = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>'
  + '<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

function imageKind(bytes: Uint8Array): 'jpeg' | 'png' {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return 'png';
  throw new Error('Slide pictures must be JPEG or PNG.');
}

function slideXml(slide: Slide, width: number, mediaRid: string | null): string {
  const shapes: string[] = [];
  let id = 2;
  if (slide.image) {
    const { w, h } = slide.imageSize ?? { w: 0, h: 0 };
    if (!(w > 0 && h > 0)) throw new Error('A picture slide needs the picture size.');
    const scale = Math.min(width / w, HEIGHT / h);
    const cx = Math.max(1, Math.round(w * scale));
    const cy = Math.max(1, Math.round(h * scale));
    const x = Math.round((width - cx) / 2);
    const y = Math.round((HEIGHT - cy) / 2);
    shapes.push(`<p:pic><p:nvPicPr><p:cNvPr id="${id++}" name="Picture" descr="${xmlText(slide.alt ?? '')}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>`
      + `<p:blipFill><a:blip r:embed="${mediaRid}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>`
      + `<p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`);
  } else {
    const innerWidth = width - MARGIN * 2;
    const paragraphs = (slide.paragraphs ?? []).filter((p) => p.trim().length > 0);
    const titleText = (slide.title ?? '').trim();
    if (titleText) {
      shapes.push(shapeXml(id++, 'Title', '<p:ph type="title"/>', MARGIN, 274320, innerWidth, 914400,
        `<a:p><a:r><a:rPr lang="en-US" sz="3200" b="1" dirty="0"/><a:t>${xmlText(titleText)}</a:t></a:r></a:p>`));
    }
    if (paragraphs.length > 0) {
      const sz = bodySize(paragraphs.reduce((s, p) => s + p.length, 0));
      const top = titleText ? 1371600 : MARGIN;
      const body = paragraphs.map((p) => `<a:p><a:pPr marL="0" indent="0"><a:spcAft><a:spcPts val="600"/></a:spcAft><a:buNone/></a:pPr><a:r><a:rPr lang="en-US" sz="${sz}" dirty="0"/><a:t>${xmlText(p)}</a:t></a:r></a:p>`).join('');
      shapes.push(shapeXml(id++, 'Content', '<p:ph idx="1"/>', MARGIN, top, innerWidth, HEIGHT - top - MARGIN, body));
    }
  }
  return `${XML}<p:sld ${NS_ALL}><p:cSld><p:spTree>${GROUP}${shapes.join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
}

const relsXml = (items: { id: string; type: string; target: string }[]) =>
  `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items.map((r) => `<Relationship Id="${r.id}" Type="${r.type}" Target="${r.target}"/>`).join('')}</Relationships>`;

const THEME = `${XML}<a:theme xmlns:a="${NS_A}" name="Banao Buzz"><a:themeElements>`
  + '<a:clrScheme name="Banao Buzz"><a:dk1><a:srgbClr val="1F2937"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="374151"/></a:dk2><a:lt2><a:srgbClr val="F3F4F6"/></a:lt2>'
  + '<a:accent1><a:srgbClr val="4F46E5"/></a:accent1><a:accent2><a:srgbClr val="F59E0B"/></a:accent2><a:accent3><a:srgbClr val="10B981"/></a:accent3><a:accent4><a:srgbClr val="EF4444"/></a:accent4><a:accent5><a:srgbClr val="3B82F6"/></a:accent5><a:accent6><a:srgbClr val="8B5CF6"/></a:accent6>'
  + '<a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="7C3AED"/></a:folHlink></a:clrScheme>'
  + '<a:fontScheme name="Banao Buzz"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>'
  + '<a:fmtScheme name="Banao Buzz"><a:fillStyleLst>' + '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3) + '</a:fillStyleLst>'
  + '<a:lnStyleLst>' + '<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>'.repeat(3) + '</a:lnStyleLst>'
  + '<a:effectStyleLst>' + '<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3) + '</a:effectStyleLst>'
  + '<a:bgFillStyleLst>' + '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3) + '</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>';

function placeholderShapes(width: number): string {
  const inner = width - MARGIN * 2;
  return shapeXml(2, 'Title Placeholder', '<p:ph type="title"/>', MARGIN, 274320, inner, 914400, '<a:p><a:endParaRPr lang="en-US"/></a:p>')
    // On the master the body placeholder must be typed "body": PowerPoint refuses the whole file otherwise
    // (python-pptx and LibreOffice accept it, so only opening in PowerPoint itself shows the problem).
    + shapeXml(3, 'Text Placeholder', '<p:ph type="body" idx="1"/>', MARGIN, 1371600, inner, HEIGHT - 1371600 - MARGIN, '<a:p><a:endParaRPr lang="en-US"/></a:p>');
}

const MASTER_TEXT = '<p:txStyles><p:titleStyle><a:lvl1pPr algn="l"><a:defRPr sz="3200" b="1"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mj-lt"/></a:defRPr></a:lvl1pPr></p:titleStyle>'
  + '<p:bodyStyle><a:lvl1pPr marL="0" indent="0" algn="l"><a:buNone/><a:defRPr sz="2400"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/></a:defRPr></a:lvl1pPr></p:bodyStyle>'
  + '<p:otherStyle><a:lvl1pPr marL="0" algn="l"><a:defRPr sz="1800"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill></a:defRPr></a:lvl1pPr></p:otherStyle></p:txStyles>';

export function createPptx(slides: Slide[], options: PptxOptions): Uint8Array {
  if (slides.length === 0) throw new Error('A presentation needs at least one slide.');
  const width = widthOf(options.widescreen);
  const files: { name: string; data: Uint8Array }[] = [];
  const add = (name: string, text: string) => files.push({ name, data: enc(text) });

  const mediaTypes = new Set<string>();
  const slideRels: string[] = [];
  const slideBodies: string[] = [];
  let mediaCount = 0;
  const media: { name: string; data: Uint8Array }[] = [];
  slides.forEach((slide) => {
    const rels = [{ id: 'rId1', type: `${REL}/slideLayout`, target: '../slideLayouts/slideLayout1.xml' }];
    let rid: string | null = null;
    if (slide.image) {
      const kind = imageKind(slide.image);
      mediaTypes.add(kind);
      const name = `image${++mediaCount}.${kind}`;
      media.push({ name: `ppt/media/${name}`, data: slide.image });
      rid = 'rId2';
      rels.push({ id: rid, type: `${REL}/image`, target: `../media/${name}` });
    }
    slideBodies.push(slideXml(slide, width, rid));
    slideRels.push(relsXml(rels));
  });

  const slideCount = slides.length;
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const types = [...mediaTypes].map((t) => `<Default Extension="${t}" ContentType="image/${t}"/>`).join('');
  add('[Content_Types].xml', `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + types
    + `<Override PartName="/ppt/presentation.xml" ContentType="${CT}.presentationml.presentation.main+xml"/>`
    + `<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="${CT}.presentationml.slideMaster+xml"/>`
    + `<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="${CT}.presentationml.slideLayout+xml"/>`
    + `<Override PartName="/ppt/theme/theme1.xml" ContentType="${CT}.theme+xml"/>`
    + `<Override PartName="/ppt/presProps.xml" ContentType="${CT}.presentationml.presProps+xml"/>`
    + `<Override PartName="/ppt/viewProps.xml" ContentType="${CT}.presentationml.viewProps+xml"/>`
    + `<Override PartName="/ppt/tableStyles.xml" ContentType="${CT}.presentationml.tableStyles+xml"/>`
    + Array.from({ length: slideCount }, (_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="${CT}.presentationml.slide+xml"/>`).join('')
    + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
    + `<Override PartName="/docProps/app.xml" ContentType="${CT}.extended-properties+xml"/></Types>`);

  add('_rels/.rels', relsXml([
    { id: 'rId1', type: `${REL}/officeDocument`, target: 'ppt/presentation.xml' },
    { id: 'rId2', type: 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', target: 'docProps/core.xml' },
    { id: 'rId3', type: `${REL}/extended-properties`, target: 'docProps/app.xml' }
  ]));
  add('docProps/core.xml', `${XML}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">`
    + `<dc:title>${xmlText(options.title ?? 'Presentation')}</dc:title><dc:creator>Banao Buzz</dc:creator>`
    + `<dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`);
  add('docProps/app.xml', `${XML}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Banao Buzz</Application><Slides>${slideCount}</Slides></Properties>`);

  add('ppt/presentation.xml', `${XML}<p:presentation ${NS_ALL} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>`
    + `<p:sldIdLst>${Array.from({ length: slideCount }, (_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('')}</p:sldIdLst>`
    + `<p:sldSz cx="${width}" cy="${HEIGHT}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`);
  add('ppt/_rels/presentation.xml.rels', relsXml([
    { id: 'rId1', type: `${REL}/slideMaster`, target: 'slideMasters/slideMaster1.xml' },
    ...Array.from({ length: slideCount }, (_, i) => ({ id: `rId${i + 2}`, type: `${REL}/slide`, target: `slides/slide${i + 1}.xml` })),
    { id: `rId${slideCount + 2}`, type: `${REL}/theme`, target: 'theme/theme1.xml' },
    { id: `rId${slideCount + 3}`, type: `${REL}/presProps`, target: 'presProps.xml' },
    { id: `rId${slideCount + 4}`, type: `${REL}/viewProps`, target: 'viewProps.xml' },
    { id: `rId${slideCount + 5}`, type: `${REL}/tableStyles`, target: 'tableStyles.xml' }
  ]));
  add('ppt/presProps.xml', `${XML}<p:presentationPr ${NS_ALL}/>`);
  add('ppt/viewProps.xml', `${XML}<p:viewPr ${NS_ALL}/>`);
  add('ppt/tableStyles.xml', `${XML}<a:tblStyleLst xmlns:a="${NS_A}" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>`);
  add('ppt/theme/theme1.xml', THEME);

  add('ppt/slideMasters/slideMaster1.xml', `${XML}<p:sldMaster ${NS_ALL}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${GROUP}${placeholderShapes(width)}</p:spTree></p:cSld>`
    + '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'
    + `<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>${MASTER_TEXT}</p:sldMaster>`);
  add('ppt/slideMasters/_rels/slideMaster1.xml.rels', relsXml([
    { id: 'rId1', type: `${REL}/slideLayout`, target: '../slideLayouts/slideLayout1.xml' },
    { id: 'rId2', type: `${REL}/theme`, target: '../theme/theme1.xml' }
  ]));
  add('ppt/slideLayouts/slideLayout1.xml', `${XML}<p:sldLayout ${NS_ALL} type="obj" preserve="1"><p:cSld name="Title and Content"><p:spTree>${GROUP}`
    + shapeXml(2, 'Title 1', '<p:ph type="title"/>', MARGIN, 274320, width - MARGIN * 2, 914400, '<a:p><a:endParaRPr lang="en-US"/></a:p>')
    + shapeXml(3, 'Content 2', '<p:ph idx="1"/>', MARGIN, 1371600, width - MARGIN * 2, HEIGHT - 1371600 - MARGIN, '<a:p><a:endParaRPr lang="en-US"/></a:p>')
    + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>');
  add('ppt/slideLayouts/_rels/slideLayout1.xml.rels', relsXml([{ id: 'rId1', type: `${REL}/slideMaster`, target: '../slideMasters/slideMaster1.xml' }]));

  slideBodies.forEach((body, i) => {
    add(`ppt/slides/slide${i + 1}.xml`, body);
    add(`ppt/slides/_rels/slide${i + 1}.xml.rels`, slideRels[i]);
  });
  files.push(...media);
  return createZip(files);
}
