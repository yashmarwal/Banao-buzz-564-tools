/**
 * Makes HTML or SVG that a tool produced safe to show on the page. The tools build this from text a person typed or
 * pasted (Markdown, a signature, a QR code), and pasted text can come from anywhere, so it must never be able to run
 * code, load something from the internet, or send anything out.
 *
 * It is an allow-list: the browser reads the text into a tree, and only the tags and attributes named below survive.
 * Everything else (scripts, frames, forms, event handlers, javascript: links, outside images, CSS url(), SVG scripts,
 * external references) is removed. Runs in the browser; on the server it returns plain escaped text.
 */

const HTML_TAGS = new Set([
  'a', 'abbr', 'b', 'blockquote', 'br', 'caption', 'center', 'code', 'dd', 'del', 'details', 'div', 'dl', 'dt', 'em', 'font',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img', 'ins', 'kbd', 'li', 'mark', 'ol', 'p', 'pre', 's', 'small', 'span',
  'strike', 'strong', 'sub', 'summary', 'sup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'u', 'ul'
]);
const HTML_ATTRS = new Set(['alt', 'title', 'class', 'colspan', 'rowspan', 'align', 'valign', 'width', 'height', 'border', 'cellpadding', 'cellspacing', 'bgcolor', 'color', 'face', 'size', 'style', 'href', 'src', 'dir', 'lang']);

const SVG_TAGS = new Set([
  'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'title', 'desc', 'defs',
  'lineargradient', 'radialgradient', 'stop', 'clippath', 'mask', 'pattern', 'symbol'
]);
const SVG_ATTRS = new Set([
  'viewbox', 'width', 'height', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'd', 'points', 'fill', 'stroke',
  'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-opacity', 'fill-opacity', 'fill-rule',
  'clip-rule', 'opacity', 'transform', 'id', 'class', 'offset', 'stop-color', 'stop-opacity', 'gradientunits',
  'gradienttransform', 'patternunits', 'clip-path', 'mask', 'font-size', 'font-family', 'font-weight', 'text-anchor',
  'dominant-baseline', 'preserveaspectratio', 'xmlns', 'shape-rendering', 'style', 'role', 'aria-label', 'aria-hidden'
]);

const SAFE_LINK = /^(https?:|mailto:|tel:|#)/i;
// Pictures may travel inside the text, but nothing is fetched from the internet (that would tell a stranger you looked).
const SAFE_IMAGE = /^data:image\/(png|jpe?g|gif|webp);base64,/i;

/** A style attribute may colour and space things, but not fetch anything or escape its box. */
function cleanStyle(style: string): string {
  const lower = style.toLowerCase().replace(/\\[0-9a-f]{1,6}\s?|\\./g, '');
  if (/url\s*\(|expression\s*\(|@import|javascript:|behavior\s*:|-moz-binding|position\s*:\s*(fixed|sticky)/.test(lower)) return '';
  return style;
}

function clean(node: Node, tags: Set<string>, attrs: Set<string>, svg: boolean): void {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === 3) continue; // text
    if (child.nodeType !== 1) { node.removeChild(child); continue; } // comments, processing instructions...
    const el = child as Element;
    const name = el.localName.toLowerCase();
    if (!tags.has(name)) {
      // Drop the element and what is inside it for anything that can carry code; keep the text of harmless unknown tags.
      if (/^(script|style|iframe|frame|frameset|object|embed|applet|link|meta|base|form|input|button|textarea|select|option|svg|math|template|noscript|audio|video|source|track|canvas|foreignobject|use|image|animate|set|animatetransform|animatemotion)$/.test(name)) {
        node.removeChild(el);
      } else {
        clean(el, tags, attrs, svg);
        while (el.firstChild) node.insertBefore(el.firstChild, el);
        node.removeChild(el);
      }
      continue;
    }
    for (const attr of Array.from(el.attributes)) {
      const key = attr.name.toLowerCase();
      let value = attr.value;
      let keep = attrs.has(key) && !key.startsWith('on');
      if (keep && key === 'style') { value = cleanStyle(value); keep = value !== ''; }
      if (keep && !svg && key === 'href') keep = SAFE_LINK.test(value.trim());
      if (keep && !svg && key === 'src') keep = SAFE_IMAGE.test(value.trim()) && name === 'img';
      if (keep && (key === 'clip-path' || key === 'mask' || key === 'fill' || key === 'stroke') && /url\s*\(\s*['"]?(?!#)/i.test(value)) keep = false;
      if (keep) el.setAttribute(attr.name, value);
      else el.removeAttribute(attr.name);
    }
    if (!svg && name === 'a' && el.hasAttribute('href')) el.setAttribute('rel', 'noopener noreferrer nofollow');
    if (!svg && name === 'a' && el.getAttribute('target')) el.removeAttribute('target');
    if (!svg && name === 'img') { el.setAttribute('loading', 'lazy'); el.setAttribute('referrerpolicy', 'no-referrer'); }
    clean(el, tags, attrs, svg);
  }
}

const escapeText = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

export function safeHtml(html: string): string {
  if (typeof html !== 'string' || html === '') return '';
  if (typeof DOMParser === 'undefined') return escapeText(html);
  const doc = new DOMParser().parseFromString(`<!doctype html><body>${html}`, 'text/html');
  clean(doc.body, HTML_TAGS, HTML_ATTRS, false);
  return doc.body.innerHTML;
}

export function safeSvg(svg: string): string {
  if (typeof svg !== 'string' || svg === '') return '';
  if (typeof DOMParser === 'undefined') return '';
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const root = doc.documentElement;
  if (!root || root.localName.toLowerCase() !== 'svg' || doc.getElementsByTagName('parsererror').length > 0) return '';
  const holder = doc.implementation.createDocument(null, 'holder', null).documentElement;
  const copy = holder.ownerDocument.importNode(root, true);
  holder.appendChild(copy);
  clean(holder, SVG_TAGS, SVG_ATTRS, true);
  return holder.firstChild ? new XMLSerializer().serializeToString(holder.firstChild) : '';
}
