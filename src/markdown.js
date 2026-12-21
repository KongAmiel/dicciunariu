// Small, safe markdown renderer for blog posts.
// Everything is escaped first, so raw HTML in a post is shown as text.
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);

function safeUrl(raw) {
  const s = String(raw).trim();
  if (/^(https?:\/\/|\/|\.\/|#|mailto:)/i.test(s)) return s;
  return '';
}

function inline(text) {
  let s = esc(text);
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (m, alt, src) => {
    const u = safeUrl(src);
    return u ? `<img src="${u}" alt="${alt}" loading="lazy">` : alt;
  });
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (m, label, href) => {
    const u = safeUrl(href);
    return u ? `<a href="${u}">${label}</a>` : label;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^\w])__([^_]+)__/g, '$1<strong>$2</strong>');
  s = s.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  s = s.replace(/(^|[^\w])_([^_\n]+)_/g, '$1<em>$2</em>');
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  return s;
}

export function markdownToHtml(source) {
  const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let para = [];
  const flush = () => {
    if (para.length) {
      out.push('<p>' + inline(para.join(' ')) + '</p>');
      para = [];
    }
  };

  let i = 0;
  while (i < lines.length) {
    const t = lines[i].trim();
    if (!t) {
      flush();
      i++;
      continue;
    }
    const hd = /^(#{1,6})\s+(.*)$/.exec(t);
    if (hd) {
      flush();
      const level = Math.min(4, hd[1].length + 1);
      out.push(`<h${level}>${inline(hd[2])}</h${level}>`);
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) {
      flush();
      out.push('<hr>');
      i++;
      continue;
    }
    if (/^>\s?/.test(t)) {
      flush();
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        buf.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      out.push('<blockquote>' + buf.map((p) => `<p>${inline(p)}</p>`).join('') + '</blockquote>');
      continue;
    }
    if (/^([*+-])\s+/.test(t)) {
      flush();
      const items = [];
      while (i < lines.length && /^([*+-])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^([*+-])\s+/, ''));
        i++;
      }
      out.push('<ul>' + items.map((x) => `<li>${inline(x)}</li>`).join('') + '</ul>');
      continue;
    }
    if (/^\d+[.)]\s+/.test(t)) {
      flush();
      const items = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i++;
      }
      out.push('<ol>' + items.map((x) => `<li>${inline(x)}</li>`).join('') + '</ol>');
      continue;
    }
    if (/^!\[[^\]]*\]\([^)]*\)$/.test(t)) {
      flush();
      out.push('<figure>' + inline(t) + '</figure>');
      i++;
      continue;
    }
    para.push(t);
    i++;
  }
  flush();
  return out.join('\n');
}

export function plainText(source) {
  return String(source || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
