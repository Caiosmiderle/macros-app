import { createElement, type ReactNode } from 'react';

/**
 * Renderiza texto do modelo SEM HTML: só parágrafos, listas e **negrito**, tudo como elementos do React
 * (nunca dangerouslySetInnerHTML). Qualquer "<tag>" aparece como texto puro. Links não viram links.
 */
export type Inline = { text: string; bold: boolean };
export type Block = { type: 'p'; inline: Inline[] } | { type: 'ul' | 'ol'; items: Inline[][] };

export function parseInline(line: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*([^*]+)\*\*/g;
  let last = 0;
  for (let m = re.exec(line); m; m = re.exec(line)) {
    if (m.index > last) out.push({ text: line.slice(last, m.index), bold: false });
    out.push({ text: m[1], bold: true });
    last = m.index + m[0].length;
  }
  if (last < line.length) out.push({ text: line.slice(last), bold: false });
  return out.length ? out : [{ text: line, bold: false }];
}

export function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of text.replace(/\r/g, '').split(/\n{2,}/)) {
    const lines = raw.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim() !== '');
    if (!lines.length) continue;
    const bullets = lines.every((l) => /^\s*([-•*]|\d+[.)])\s+/.test(l));
    if (bullets) {
      const ordered = /^\s*\d+[.)]\s+/.test(lines[0]);
      blocks.push({ type: ordered ? 'ol' : 'ul', items: lines.map((l) => parseInline(l.replace(/^\s*([-•*]|\d+[.)])\s+/, ''))) });
    } else {
      // títulos "# x" viram parágrafo em negrito; quebras simples ficam como estão
      const joined = lines.map((l) => l.replace(/^#{1,6}\s+/, (m) => (m ? '' : ''))).join('\n');
      const isHeading = /^#{1,6}\s+/.test(lines[0]) && lines.length === 1;
      blocks.push({ type: 'p', inline: isHeading ? [{ text: joined, bold: true }] : parseInline(joined) });
    }
  }
  return blocks;
}

const inlineEls = (parts: Inline[]): ReactNode[] => parts.map((p, i) => (p.bold ? createElement('strong', { key: i }, p.text) : p.text));

export function renderSafeText(text: string): ReactNode {
  return parseBlocks(text).map((b, i) =>
    b.type === 'p'
      ? createElement('p', { key: i, className: 'safe-p' }, ...inlineEls(b.inline))
      : createElement(b.type, { key: i, className: 'safe-list' }, ...b.items.map((it, j) => createElement('li', { key: j }, ...inlineEls(it)))),
  );
}
