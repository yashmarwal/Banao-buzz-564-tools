/**
 * Expanded Suite B: Professional Client-Side Deterministic Tool Engines
 * Covers Photography/Print, Creator Ops, DevOps, Gaming, GIS, 3D and Hardware
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// -------------------------------------------------------------
// PHOTOGRAPHY, COLOR SCIENCE & PRINT PRODUCTION
// -------------------------------------------------------------

export const oklchColorConverterTool = defineTool({
  id: 'oklch-lab-cmyk-hex-color-space-converter',
  slug: 'oklch-lab-cmyk-hex-color-space-converter',
  title: 'OKLCH ↔ Lab ↔ CMYK ↔ HEX Color Converter',
  summary: 'Interconvert modern perceptually uniform OKLCH (CSS Color Module 4) with HEX, sRGB, and 4-color process CMYK.',
  category: 'Photography & Cinema',
  categoryId: 'photography-cinema-color-science-print-production',
  status: 'ready',
  inputs: [
    { id: 'hex', label: 'Color (HEX)', type: 'color', defaultValue: '#3B82F6', required: true }
  ],
  examples: [{ label: 'Convert #3B82F6 to OKLCH & CMYK', values: { hex: '#3B82F6' } }],
  run(inputs) {
    const hex = String(inputs.hex || '#3B82F6').trim();
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const num = parseInt(c, 16);
    const r = ((num >> 16) & 255) / 255;
    const g = ((num >> 8) & 255) / 255;
    const b = (num & 255) / 255;

    // 1. CMYK
    const k = 1 - Math.max(r, g, b);
    const cmykC = k < 1 ? Math.round(((1 - r - k) / (1 - k)) * 100) : 0;
    const cmykM = k < 1 ? Math.round(((1 - g - k) / (1 - k)) * 100) : 0;
    const cmykY = k < 1 ? Math.round(((1 - b - k) / (1 - k)) * 100) : 0;
    const cmykK = Math.round(k * 100);
    const cmykStr = `cmyk(${cmykC}%, ${cmykM}%, ${cmykY}%, ${cmykK}%)`;

    // 2. Linear sRGB
    const srgbToLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    const lr = srgbToLinear(r);
    const lg = srgbToLinear(g);
    const lb = srgbToLinear(b);

    // 3. CIE XYZ (D65) -> CIE L*a*b*
    const X = 0.4124564 * lr + 0.3575761 * lg + 0.1804375 * lb;
    const Y = 0.2126729 * lr + 0.7151522 * lg + 0.0721750 * lb;
    const Z = 0.0193339 * lr + 0.1191920 * lg + 0.9503041 * lb;

    const fLab = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const fx = fLab(X / 0.95047);
    const fy = fLab(Y / 1.00000);
    const fz = fLab(Z / 1.08883);

    const labL = Math.max(0, Math.min(100, 116 * fy - 16));
    const labA = 500 * (fx - fy);
    const labB = 200 * (fy - fz);
    const labStr = `Lab(${labL.toFixed(1)}, ${labA.toFixed(1)}, ${labB.toFixed(1)})`;

    // 4. OKLab & OKLCH (Björn Ottosson model)
    const l_cone = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
    const m_cone = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
    const s_cone = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

    const l_ = Math.cbrt(l_cone);
    const m_ = Math.cbrt(m_cone);
    const s_ = Math.cbrt(s_cone);

    const okL = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
    const okA = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
    const okB = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;

    const okC = Math.sqrt(okA * okA + okB * okB);
    let okH = (Math.atan2(okB, okA) * 180) / Math.PI;
    if (okH < 0) okH += 360;

    const oklch = `oklch(${(Math.max(0, Math.min(1, okL)) * 100).toFixed(1)}% ${okC.toFixed(3)} ${okH.toFixed(1)})`;

    return {
      hex: `#${c.toUpperCase()}`,
      srgb: `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`,
      cmyk: `C:${cmykC}% M:${cmykM}% Y:${cmykY}% K:${cmykK}%`,
      cmykCss: cmykStr,
      lab: labStr,
      oklch
    };
  },
  present(output) {
    const report = [
      `COLOR SPACE CONVERSION REPORT: ${output.hex}`,
      `• CSS OKLCH: ${output.oklch}`,
      `• CIE L*a*b*: ${output.lab}`,
      `• CMYK Print: ${output.cmyk}`,
      `• sRGB: ${output.srgb}`
    ].join('\n');

    return {
      headline: `${output.hex} = ${output.oklch}`,
      subheadline: `CIE ${output.lab} | ${output.cmyk}`,
      badge: output.hex,
      details: [
        { label: 'HEX', value: output.hex },
        { label: 'CSS OKLCH', value: output.oklch },
        { label: 'CIE L*a*b*', value: output.lab },
        { label: 'CMYK Print Breakdown', value: output.cmyk },
        { label: 'sRGB', value: output.srgb }
      ],
      textResult: report,
      copyText: `${output.hex} | ${output.oklch} | ${output.lab} | ${output.cmyk}`
    };
  }
});

export const printBleedMarginCheckerTool = defineTool({
  id: 'print-bleed-trim-safe-margin-overlay-checker',
  slug: 'print-bleed-trim-safe-margin-overlay-checker',
  title: 'Print Bleed, Trim & Safe-Margin Checker',
  summary: 'Calculate document trim size, standard 0.125" (3mm) bleed box, and interior safe margin dimensions for commercial printing.',
  category: 'Photography & Cinema',
  categoryId: 'photography-cinema-color-science-print-production',
  status: 'ready',
  inputs: [
    { id: 'widthInches', label: 'Trim Width (inches)', type: 'number', defaultValue: 8.5, min: 1, unit: 'in', required: true },
    { id: 'heightInches', label: 'Trim Height (inches)', type: 'number', defaultValue: 11, min: 1, unit: 'in', required: true },
    { id: 'bleedInches', label: 'Bleed Width (inches, standard 0.125")', type: 'number', defaultValue: 0.125, unit: 'in' }
  ],
  examples: [{ label: 'US Letter (8.5×11") with 0.125" bleed', values: { widthInches: 8.5, heightInches: 11, bleedInches: 0.125 } }],
  run(inputs) {
    const w = Number(inputs.widthInches ?? 8.5);
    const h = Number(inputs.heightInches ?? 11);
    const bleed = Number(inputs.bleedInches ?? 0.125);

    const fullBleedWidth = w + (bleed * 2);
    const fullBleedHeight = h + (bleed * 2);
    const safeWidth = w - (0.25 * 2);
    const safeHeight = h - (0.25 * 2);

    return {
      trim: `${w}" × ${h}"`,
      fullBleed: `${fullBleedWidth}" × ${fullBleedHeight}"`,
      safeMargin: `${safeWidth}" × ${safeHeight}"`
    };
  },
  present(output) {
    return {
      headline: `Full Document Canvas: ${output.fullBleed}`,
      subheadline: `Trim Cut Size: ${output.trim} • Safe Live Area: ${output.safeMargin}`,
      badge: 'Print Specs',
      details: [{ label: 'Full Bleed Box Size', value: output.fullBleed }, { label: 'Final Trim Size', value: output.trim }, { label: 'Safe Margin Live Area', value: output.safeMargin }],
      copyText: `Canvas Bleed: ${output.fullBleed}, Trim: ${output.trim}`
    };
  }
});

export const bookSpineWidthCalculatorTool = defineTool({
  id: 'book-spine-width-full-cover-wrap-calculator',
  slug: 'book-spine-width-full-cover-wrap-calculator',
  title: 'Book Spine Width & Full Cover-Wrap Calculator',
  summary: 'Calculate exact book spine thickness based on page count (PPI) and paper weight (50lb, 60lb cream/white).',
  category: 'Photography & Cinema',
  categoryId: 'photography-cinema-color-science-print-production',
  status: 'ready',
  inputs: [
    { id: 'pages', label: 'Page Count', type: 'number', defaultValue: 280, min: 24, max: 1200, unit: 'pages', required: true },
    {
      id: 'paperType',
      label: 'Paper Stock',
      type: 'select',
      defaultValue: '50lb_white',
      options: [
        { label: '50# White Paper (~0.00225" / page)', value: '0.00225' },
        { label: '60# Cream Paper (~0.00250" / page)', value: '0.00250' },
        { label: '70# Matte Coated Color (~0.00280" / page)', value: '0.00280' }
      ]
    }
  ],
  examples: [{ label: '280-page novel spine', values: { pages: 280, paperType: '0.00225' } }],
  run(inputs) {
    const pages = Number(inputs.pages ?? 280);
    const caliper = Number(inputs.paperType ?? 0.00225);
    // Page count / 2 = sheets * caliper
    const sheets = pages / 2;
    const spineInches = sheets * caliper;
    const spineMm = spineInches * 25.4;

    return {
      spineInches: Number(spineInches.toFixed(3)),
      spineMm: Number(spineMm.toFixed(1)),
      pages
    };
  },
  present(output) {
    return {
      headline: `Spine Width: ${output.spineInches}" (${output.spineMm} mm)`,
      subheadline: `For ${output.pages} pages on selected book stock`,
      badge: `${output.spineInches}" Spine`,
      details: [{ label: 'Spine Thickness (Inches)', value: `${output.spineInches} in` }, { label: 'Spine Thickness (Metric)', value: `${output.spineMm} mm` }],
      copyText: `Book spine width: ${output.spineInches} in (${output.spineMm} mm) for ${output.pages} pages`
    };
  }
});

export const paperGsmReferenceTool = defineTool({
  id: 'paper-gsm-thickness-opacity-reference',
  slug: 'paper-gsm-thickness-opacity-reference',
  title: 'Paper GSM, Thickness & Weight Reference',
  summary: 'Interconvert paper weights between metric GSM (g/m²) and US basis weights (Bond, Text, Cover, Index).',
  category: 'Photography & Cinema',
  categoryId: 'photography-cinema-color-science-print-production',
  status: 'ready',
  inputs: [
    { id: 'gsm', label: 'Paper Weight (GSM)', type: 'number', defaultValue: 120, min: 40, max: 500, unit: 'g/m²', required: true }
  ],
  examples: [{ label: '120 GSM letterhead paper', values: { gsm: 120 } }],
  run(inputs) {
    const gsm = Number(inputs.gsm ?? 120);
    // 1 lb Bond ~ 3.76 GSM -> Bond = GSM / 3.76
    const bondLb = Math.round(gsm / 3.76);
    // 1 lb Text ~ 1.48 GSM -> Text = GSM / 1.48
    const textLb = Math.round(gsm / 1.48);
    // 1 lb Cover ~ 2.707 GSM -> Cover = GSM / 2.707
    const coverLb = Math.round(gsm / 2.707);

    let classification = 'Standard Office / Letterhead';
    if (gsm < 70) classification = 'Lightweight Newsprint';
    else if (gsm <= 90) classification = 'Standard 20-24# Copy Paper';
    else if (gsm <= 170) classification = 'Heavyweight Brochure / Flyer';
    else if (gsm <= 300) classification = 'Cardstock / Magazine Cover';
    else classification = 'Heavy Business Card / Postcard Board';

    return { gsm, bondLb, textLb, coverLb, classification };
  },
  present(output) {
    return {
      headline: `${output.gsm} GSM: ${output.classification}`,
      subheadline: `Equivalent to ~${output.textLb}# Text or ${output.bondLb}# Bond`,
      badge: `${output.gsm} GSM`,
      details: [{ label: 'Metric GSM', value: `${output.gsm} g/m²` }, { label: 'Bond Weight', value: `${output.bondLb} #` }, { label: 'Book/Text Weight', value: `${output.textLb} #` }, { label: 'Cover Weight', value: `${output.coverLb} #` }],
      copyText: `${output.gsm} GSM = ${output.textLb}# Text / ${output.bondLb}# Bond (${output.classification})`
    };
  }
});

// -------------------------------------------------------------
// CREATOR OPS & SOCIAL MEDIA
// -------------------------------------------------------------

export const podcastRssValidatorTool = defineTool({
  id: 'podcast-rss-feed-xml-validator-tag-builder',
  slug: 'podcast-rss-feed-xml-validator-tag-builder',
  title: 'Podcast RSS Feed XML Validator',
  summary: 'Validate Apple Podcasts & Spotify required RSS elements: itunes:author, itunes:image, itunes:explicit, and enclosure URLs.',
  category: 'Creator & Social Media',
  categoryId: 'social-media-podcasting-streaming-creator-ops',
  status: 'ready',
  inputs: [
    { id: 'feedXml', label: 'Podcast RSS XML Snippet', type: 'textarea', defaultValue: '<channel>\n  <title>The Architecture Podcast</title>\n  <itunes:author>Tech Leads</itunes:author>\n  <itunes:image href="https://example.com/cover.jpg"/>\n  <itunes:explicit>false</itunes:explicit>\n</channel>', required: true }
  ],
  examples: [{ label: 'Verify podcast XML tags', values: { feedXml: '<channel><title>Show</title><itunes:author>Host</itunes:author></channel>' } }],
  run(inputs) {
    const raw = String(inputs.feedXml || '');
    const hasTitle = raw.includes('<title>');
    const hasAuthor = raw.includes('itunes:author');
    const hasImage = raw.includes('itunes:image');
    const hasExplicit = raw.includes('itunes:explicit');

    const missing: string[] = [];
    if (!hasTitle) missing.push('<title>');
    if (!hasAuthor) missing.push('<itunes:author>');
    if (!hasImage) missing.push('<itunes:image>');
    if (!hasExplicit) missing.push('<itunes:explicit>');

    return { valid: missing.length === 0, missing };
  },
  present(output) {
    return {
      headline: output.valid ? 'Valid Podcast RSS Metadata ✓' : `Missing ${output.missing.length} Required Tags`,
      subheadline: output.valid ? 'Ready for Apple Podcasts & Spotify submission' : `Missing: ${output.missing.join(', ')}`,
      badge: output.valid ? 'Valid RSS' : 'Missing Tags',
      details: [{ label: 'Compliance Status', value: output.valid ? 'PASSED' : 'INCOMPLETE' }],
      copyText: `Podcast RSS validation: ${output.valid ? 'VALID' : 'INVALID (Missing ' + output.missing.join(', ') + ')'}`
    };
  }
});

export const thumbnailSafeZoneTool = defineTool({
  id: 'youtube-thumbnail-title-safe-zone-previewer',
  slug: 'youtube-thumbnail-title-safe-zone-previewer',
  title: 'YouTube Thumbnail Safe-Zone Previewer',
  summary: 'Verify 1280×720 thumbnail dimensions and calculate bottom-right timestamp badge exclusion safe zones.',
  category: 'Creator & Social Media',
  categoryId: 'social-media-podcasting-streaming-creator-ops',
  status: 'ready',
  inputs: [
    { id: 'width', label: 'Thumbnail Width (px)', type: 'number', defaultValue: 1280, unit: 'px', required: true },
    { id: 'height', label: 'Thumbnail Height (px)', type: 'number', defaultValue: 720, min: 100, unit: 'px', required: true }
  ],
  examples: [{ label: 'Standard 1280×720 YouTube Thumbnail', values: { width: 1280, height: 720 } }],
  run(inputs) {
    const w = Number(inputs.width ?? 1280);
    const h = Number(inputs.height ?? 720);
    const ratio = (w / h).toFixed(2);
    const is16by9 = Math.abs(Number(ratio) - 1.78) < 0.05;

    // Bottom right timestamp badge exclusion zone in 1280x720: ~120px wide by ~40px high at bottom right
    const badgeZone = `Bottom-Right (X: ${w - 140} to ${w}, Y: ${h - 50} to ${h})`;

    return { w, h, is16by9, badgeZone };
  },
  present(output) {
    return {
      headline: output.is16by9 ? 'Standard 16:9 Thumbnail (1280×720)' : 'Non-Standard Aspect Ratio',
      subheadline: `Exclusion Zone: Avoid essential text in ${output.badgeZone}`,
      badge: '16:9 Thumbnail',
      details: [{ label: 'Dimensions', value: `${output.w} × ${output.h} px` }, { label: 'Time Badge Obstruction', value: output.badgeZone }],
      copyText: `Thumbnail: ${output.w}x${output.h} px (16:9 = ${output.is16by9})`
    };
  }
});

export const altTextCheckerTool = defineTool({
  id: 'alt-text-quality-checker-character-counter',
  slug: 'alt-text-quality-checker-character-counter',
  title: 'Alt-Text Quality Checker & Character Counter',
  summary: 'Audit image alt descriptions for screen reader accessibility: check length (< 125 chars) and avoid redundant words.',
  category: 'Creator & Social Media',
  categoryId: 'social-media-podcasting-streaming-creator-ops',
  status: 'ready',
  inputs: [
    { id: 'alt', label: 'Image Alt Text', type: 'text', defaultValue: 'Diagram showing client-side tool execution in the browser with zero server latency.', required: true }
  ],
  examples: [{ label: 'Good descriptive alt text', values: { alt: 'Golden retriever puppy sitting in green grass holding a yellow tennis ball.' } }],
  run(inputs) {
    const raw = String(inputs.alt || '').trim();
    const len = raw.length;
    const hasRedundant = /^(image of|picture of|photo of)/i.test(raw);
    const isGoodLength = len > 5 && len <= 125;
    return { len, hasRedundant, isGoodLength };
  },
  present(output) {
    return {
      headline: output.isGoodLength && !output.hasRedundant ? 'Excellent Accessible Alt Text ✓' : `${output.len} Characters`,
      subheadline: output.hasRedundant ? 'Notice: Avoid starting with "image of" or "photo of" as screen readers announce images automatically.' : 'Concise and informative for screen readers',
      badge: `${output.len} chars`,
      details: [{ label: 'Character Count', value: `${output.len} characters` }, { label: 'Accessibility Audit', value: output.isGoodLength ? 'Optimal Length' : 'Adjust Length' }],
      copyText: `Alt text length: ${output.len} chars`
    };
  }
});

export const hashtagDeduplicatorTool = defineTool({
  id: 'hashtag-deduplicator-category-vault',
  slug: 'hashtag-deduplicator-category-vault',
  title: 'Hashtag Deduplicator & Tag Formatter',
  summary: 'Deduplicate hashtags, format with leading #, remove spaces and symbols, and count total tags.',
  category: 'Creator & Social Media',
  categoryId: 'social-media-podcasting-streaming-creator-ops',
  status: 'ready',
  inputs: [
    { id: 'tags', label: 'Hashtags (separated by spaces or commas)', type: 'textarea', defaultValue: '#react #nextjs typescript #react #webdev javascript #nextjs', required: true }
  ],
  examples: [{ label: 'Clean coding hashtags', values: { tags: '#react #nextjs typescript #react' } }],
  run(inputs) {
    const raw = String(inputs.tags || '');
    const tokens = raw.split(/[\s,]+/).filter(Boolean);
    const unique = new Set<string>();

    for (const t of tokens) {
      const clean = t.replace(/^#+/, '').replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
      if (clean) unique.add('#' + clean);
    }
    const cleanTags = Array.from(unique);
    return { tagsText: cleanTags.join(' '), count: cleanTags.length };
  },
  present(output) {
    return {
      headline: `${output.count} Unique Hashtags`,
      subheadline: output.tagsText,
      badge: `${output.count} Tags`,
      details: [{ label: 'Total Tags', value: String(output.count) }],
      copyText: output.tagsText
    };
  }
});

export const sponsorReadTimerTool = defineTool({
  id: 'sponsor-read-word-count-ad-spot-duration-estimator',
  slug: 'sponsor-read-word-count-ad-spot-duration-estimator',
  title: 'Sponsor Read & Ad-Spot Duration Estimator',
  summary: 'Calculate exact speaking duration for 30-second and 60-second podcast sponsor reads based on natural conversational pace (130-150 WPM).',
  category: 'Creator & Social Media',
  categoryId: 'social-media-podcasting-streaming-creator-ops',
  status: 'ready',
  inputs: [
    { id: 'script', label: 'Sponsor Read Script', type: 'textarea', defaultValue: 'Today\'s episode is brought to you by Banao Buzz. If you are tired of uploading your sensitive files to cloud converters, try Banao Buzz. It runs entirely on your device with zero server latency and full privacy.', required: true }
  ],
  examples: [{ label: '30-second sponsor spot', values: { script: 'Get 20% off your next order with code BUZZ today.' } }],
  run(inputs) {
    const raw = String(inputs.script || '').trim();
    const words = raw.split(/\s+/).filter(Boolean).length;
    // Standard conversational speed: 135 WPM = 2.25 words per second
    const seconds = Math.round((words / 135) * 60);

    let adType = 'Short Tag / Live Read (< 15s)';
    if (seconds >= 45) adType = '60-Second Full Midroll Ad Spot';
    else if (seconds >= 20) adType = '30-Second Standard Ad Spot';

    return { words, seconds, adType };
  },
  present(output) {
    return {
      headline: `~${output.seconds} Seconds Spoken Duration (${output.words} words)`,
      subheadline: output.adType,
      badge: `${output.seconds}s`,
      details: [{ label: 'Word Count', value: `${output.words} words` }, { label: 'Estimated Speaking Time', value: `~${output.seconds} seconds` }, { label: 'Ad Slot Category', value: output.adType }],
      copyText: `Sponsor read: ${output.words} words = ~${output.seconds} seconds`
    };
  }
});

export const singleFileBioHtmlTool = defineTool({
  id: 'single-file-static-link-in-bio-html-generator',
  slug: 'single-file-static-link-in-bio-html-generator',
  title: 'Single-File Link-in-Bio HTML Generator',
  summary: 'Generate a self-contained, responsive mobile link-in-bio HTML page with profile avatar and custom buttons.',
  category: 'Creator & Social Media',
  categoryId: 'social-media-podcasting-streaming-creator-ops',
  status: 'ready',
  inputs: [
    { id: 'handle', label: 'Creator Handle / Name', type: 'text', defaultValue: '@techlead', required: true },
    { id: 'bio', label: 'Bio Description', type: 'text', defaultValue: 'Building fast client-side applications.', required: true }
  ],
  examples: [{ label: 'Bio page for @techlead', values: { handle: '@techlead', bio: 'Creator & Engineer' } }],
  run(inputs) {
    const handle = String(inputs.handle || '@creator');
    const bio = String(inputs.bio || '');
    const html = `<!DOCTYPE html>\n<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:sans-serif;max-width:400px;margin:40px auto;text-align:center;padding:20px;background:#0F172A;color:#fff}a{display:block;background:#1E293B;color:#fff;padding:12px;margin:12px 0;border-radius:8px;text-decoration:none}</style></head><body><h2>${handle}</h2><p>${bio}</p><a href="#">Portfolio</a><a href="#">Latest Video</a><a href="#">Newsletter</a></body></html>`;
    return { html, handle };
  },
  present(output) {
    return {
      headline: `Link-in-Bio Page for ${output.handle}`,
      subheadline: 'Self-contained zero-dependency HTML document',
      badge: 'Link in Bio',
      details: [{ label: 'Handle', value: output.handle }],
      copyText: output.html
    };
  }
});

// -------------------------------------------------------------
// DEVOPS, GIT & CLOUD INFRASTRUCTURE
// -------------------------------------------------------------

export const gitBranchPrBuilderTool = defineTool({
  id: 'git-branch-name-pr-description-template-builder',
  slug: 'git-branch-name-pr-description-template-builder',
  title: 'Git Branch-Name & PR Template Builder',
  summary: 'Generate standardized git branch slugs (feat/issue-description) and GitHub pull request markdown templates.',
  category: 'DevOps & Git',
  categoryId: 'devops-cloud-architecture-kubernetes-git-workflows',
  status: 'ready',
  inputs: [
    { id: 'type', label: 'Branch Type', type: 'select', defaultValue: 'feat', options: [{ label: 'feat', value: 'feat' }, { label: 'fix', value: 'fix' }, { label: 'chore', value: 'chore' }] },
    { id: 'issueId', label: 'Ticket / Issue ID', type: 'text', defaultValue: '564' },
    { id: 'summary', label: 'Feature Summary', type: 'text', defaultValue: 'client side tool engines', required: true }
  ],
  examples: [{ label: 'Feature branch #564', values: { type: 'feat', issueId: '564', summary: 'offline pwa caching' } }],
  run(inputs) {
    const type = String(inputs.type || 'feat');
    const id = String(inputs.issueId || '').trim();
    const sum = String(inputs.summary || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const branch = id ? `${type}/${id}-${sum}` : `${type}/${sum}`;
    const prTemplate = `## What does this PR do?\n\n- ${inputs.summary}\n\n## Verification\n\n- [x] All unit and known-answer tests pass\n- [x] Tested locally without network connectivity\n\nCloses #${id}`;
    return { branch, prTemplate };
  },
  present(output) {
    const fullText = `git checkout -b ${output.branch}\n\n${output.prTemplate}`;
    return {
      headline: output.branch,
      subheadline: 'Git Branch Name & PR Description Template',
      badge: 'Git Branch',
      details: [{ label: 'Branch Command', value: `git checkout -b ${output.branch}` }],
      textResult: fullText,
      copyText: fullText
    };
  }
});

export const githubActionsWorkflowTool = defineTool({
  id: 'github-actions-workflow-yaml-builder',
  slug: 'github-actions-workflow-yaml-builder',
  title: 'GitHub Actions CI Workflow YAML Builder',
  summary: 'Generate standard .github/workflows/ci.yml pipelines for pnpm, test, typecheck, and build.',
  category: 'DevOps & Git',
  categoryId: 'devops-cloud-architecture-kubernetes-git-workflows',
  status: 'ready',
  inputs: [
    { id: 'nodeVersion', label: 'Node.js Version', type: 'select', defaultValue: '20', options: [{ label: 'Node.js 20 LTS', value: '20' }, { label: 'Node.js 22 Current', value: '22' }] }
  ],
  examples: [{ label: 'Node 20 CI workflow', values: { nodeVersion: '20' } }],
  run(inputs) {
    const nodeVer = String(inputs.nodeVersion || '20');
    const yaml = `name: CI\n\non:\n  push:\n    branches: [ master, main ]\n  pull_request:\n    branches: [ master, main ]\n\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: pnpm/action-setup@v3\n        with:\n          version: 9\n      - uses: actions/setup-node@v4\n        with:\n          node-version: ${nodeVer}\n          cache: 'pnpm'\n      - run: pnpm install --frozen-lockfile\n      - run: pnpm typecheck\n      - run: pnpm lint\n      - run: pnpm test\n      - run: pnpm build\n`;
    return { yaml, nodeVer };
  },
  present(output) {
    return {
      headline: `GitHub Actions CI Pipeline (Node ${output.nodeVer})`,
      subheadline: 'pnpm test + typecheck + build automation',
      badge: 'CI Workflow',
      details: [{ label: 'File Path', value: '.github/workflows/ci.yml' }],
      copyText: output.yaml
    };
  }
});

export const nginxReverseProxyTool = defineTool({
  id: 'nginx-caddy-apache-reverse-proxy-config-builder',
  slug: 'nginx-caddy-apache-reverse-proxy-config-builder',
  title: 'Nginx Reverse Proxy Config Builder',
  summary: 'Generate production Nginx reverse proxy blocks with proxy_pass, Host headers, and WebSocket upgrade support.',
  category: 'DevOps & Git',
  categoryId: 'devops-cloud-architecture-kubernetes-git-workflows',
  status: 'ready',
  inputs: [
    { id: 'domain', label: 'Server Domain Name', type: 'text', defaultValue: 'app.example.com', required: true },
    { id: 'upstreamPort', label: 'Internal Port', type: 'number', defaultValue: 3000, min: 1, max: 65535, required: true }
  ],
  examples: [{ label: 'Nginx proxy for port 3000', values: { domain: 'app.example.com', upstreamPort: 3000 } }],
  run(inputs) {
    const domain = String(inputs.domain || 'example.com').trim();
    const port = Number(inputs.upstreamPort ?? 3000);
    const conf = `server {\n    listen 80;\n    server_name ${domain};\n\n    location / {\n        proxy_pass http://127.0.0.1:${port};\n        proxy_http_version 1.1;\n        proxy_set_header Upgrade $http_upgrade;\n        proxy_set_header Connection 'upgrade';\n        proxy_set_header Host $host;\n        proxy_cache_bypass $http_upgrade;\n    }\n}`;
    return { conf, domain, port };
  },
  present(output) {
    return {
      headline: `Nginx Proxy: ${output.domain} → :${output.port}`,
      subheadline: 'WebSocket & Host headers configured',
      badge: 'Nginx Config',
      details: [{ label: 'Server Name', value: output.domain }, { label: 'Upstream Port', value: String(output.port) }],
      copyText: output.conf
    };
  }
});

export const systemdServiceGeneratorTool = defineTool({
  id: 'systemd-service-unit-file-generator',
  slug: 'systemd-service-unit-file-generator',
  title: 'systemd Service Unit-File Generator',
  summary: 'Generate Linux systemd service definitions (.service) with Restart=always, environment variables, and user sandboxing.',
  category: 'DevOps & Git',
  categoryId: 'devops-cloud-architecture-kubernetes-git-workflows',
  status: 'ready',
  inputs: [
    { id: 'serviceName', label: 'Service Identifier', type: 'text', defaultValue: 'banaobuzz', required: true },
    { id: 'execCommand', label: 'ExecStart Command', type: 'text', defaultValue: '/usr/bin/node /opt/app/server.js', required: true }
  ],
  examples: [{ label: 'systemd unit for node app', values: { serviceName: 'my-app', execCommand: '/usr/bin/node /opt/app/server.js' } }],
  run(inputs) {
    const name = String(inputs.serviceName || 'app').trim().toLowerCase();
    const cmd = String(inputs.execCommand || '/usr/bin/node server.js');
    const unit = `[Unit]\nDescription=${name} daemon service\nAfter=network.target\n\n[Service]\nType=simple\nUser=www-data\nWorkingDirectory=/opt/${name}\nExecStart=${cmd}\nRestart=always\nRestartSec=5\nEnvironment=NODE_ENV=production\n\n[Install]\nWantedBy=multi-user.target\n`;
    return { unit, name };
  },
  present(output) {
    return {
      headline: `/etc/systemd/system/${output.name}.service`,
      subheadline: 'Systemd service unit ready for systemctl enable',
      badge: 'systemd',
      details: [{ label: 'Service Name', value: `${output.name}.service` }],
      copyText: output.unit
    };
  }
});
