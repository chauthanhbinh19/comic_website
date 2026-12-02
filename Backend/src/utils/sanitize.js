'use strict';
// Allow-list HTML sanitizer for chapter bodies / CMS pages (no external dependency).
// Keeps a small set of formatting tags, strips every attribute except safe href/src/alt/title, blocks non-http(s) URLs.
const ALLOWED = new Set(['p', 'br', 'b', 'i', 'u', 's', 'strong', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'ul', 'ol', 'li', 'hr', 'span', 'div',
  'img', 'a', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'sub', 'sup', 'pre', 'code', 'figure', 'figcaption']);
const VOID = new Set(['br', 'hr', 'img']);
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const safeUrl = u => (/^\s*https?:\/\//i.test(u) || /^\s*\/(?!\/)/.test(u) ? u.trim() : null);

function cleanAttrs(tag, raw) {
  const out = [];
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let m;
  while ((m = re.exec(raw))) {
    const name = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? '';
    if (tag === 'a' && name === 'href') { const u = safeUrl(val); if (u) out.push(`href="${esc(u)}" rel="noopener noreferrer nofollow" target="_blank"`); }
    else if (tag === 'img' && name === 'src') { const u = safeUrl(val); if (u) out.push(`src="${esc(u)}" loading="lazy"`); }
    else if (['alt', 'title'].includes(name) && ['img', 'a'].includes(tag)) out.push(`${name}="${esc(val)}"`);
  }
  return out.length ? ` ${out.join(' ')}` : '';
}
function sanitizeHtml(input = '') {
  let html = String(input).replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|iframe|object|embed|svg|math|form|noscript)\b[\s\S]*?<\/\1\s*>/gi, '');
  html = html.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/g, (full, tagRaw, attrs) => {
    const tag = tagRaw.toLowerCase();
    if (!ALLOWED.has(tag)) return '';
    if (full.startsWith('</')) return VOID.has(tag) ? '' : `</${tag}>`;
    return `<${tag}${cleanAttrs(tag, attrs)}${VOID.has(tag) ? ' /' : ''}>`;
  });
  return html.replace(/<(?![a-zA-Z/])/g, '&lt;'); // stray "<"
}
const stripTags = html => String(html).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const countWords = text => (text ? stripTags(text).split(/\s+/).filter(Boolean).length : 0);
module.exports = { sanitizeHtml, stripTags, countWords };
