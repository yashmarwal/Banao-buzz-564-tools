/**
 * Production-grade Anti-XSS Sanitizer for Client-Side Tool Outputs
 * Strips script tags, iframe, object, embed, event handlers, javascript: URIs, etc.
 */

export function sanitizeHtml(raw: string): string {
  if (typeof raw !== 'string') return '';
  if (!raw) return '';

  let sanitized = raw;

  // 1. Strip <script>...</script> and <script.../> tags completely
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  sanitized = sanitized.replace(/<script\b[^>]*>/gi, '');
  sanitized = sanitized.replace(/<\/script>/gi, '');

  // 2. Strip <iframe>, <object>, <embed>, <applet>, <base>, <link>, <meta>
  const dangerousTags = ['iframe', 'object', 'embed', 'applet', 'base', 'link', 'meta', 'frame', 'frameset'];
  for (const tag of dangerousTags) {
    const regExp = new RegExp(`<${tag}\\b[^<]*(?:(?!<\\/${tag}>)<[^<]*)*<\\/${tag}>`, 'gi');
    sanitized = sanitized.replace(regExp, '');
    const selfClosing = new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi');
    sanitized = sanitized.replace(selfClosing, '');
  }

  // 3. Strip all inline on* event handlers (e.g. onerror=, onclick=, onload=, onmouseover=)
  // Handles quotes, unquoted, whitespace, uppercase/lowercase
  sanitized = sanitized.replace(/\s*on[a-z0-9_-]+\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi, '');
  // Also strip standalone onerror or onclick attributes that may be unquoted
  sanitized = sanitized.replace(/\bon[a-z0-9_-]+\s*=/gi, 'data-disabled-handler=');

  // 4. Strip javascript: and vbscript: URIs
  sanitized = sanitized.replace(/(?:href|src|xlink:href|action|data)\s*=\s*['"]?\s*(?:javascript|vbscript|data:text\/html):/gi, 'data-blocked-uri:');

  // 5. Clean style attributes containing expression() or url(javascript:)
  sanitized = sanitized.replace(/style\s*=\s*['"][^'"]*(?:expression\(|javascript:)[^'"]*['"]/gi, '');

  return sanitized;
}

export function sanitizeSvg(svgContent: string): string {
  if (!svgContent) return '';
  let clean = sanitizeHtml(svgContent);
  // Ensure no script elements in SVG namespaces
  clean = clean.replace(/<svg:script\b[^<]*(?:(?!<\/svg:script>)<[^<]*)*<\/svg:script>/gi, '');
  clean = clean.replace(/<foreignObject\b[^<]*(?:(?!<\/foreignObject>)<[^<]*)*<\/foreignObject>/gi, '');
  return clean;
}

export function sanitizeMarkdown(md: string): string {
  if (!md) return '';
  return sanitizeHtml(md);
}

export function sanitizeText(text: string): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
