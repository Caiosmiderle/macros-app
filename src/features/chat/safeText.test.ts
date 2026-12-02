import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { parseBlocks, parseInline, renderSafeText } from './safeText';

const html = (t: string) => renderToStaticMarkup(createElement('div', null, renderSafeText(t)));

describe('texto da IA renderizado sem HTML', () => {
  it('tags e scripts aparecem como texto escapado, nunca como elementos', () => {
    const out = html('<script>alert(1)</script> <img src=x onerror=alert(1)> <b>oi</b>');
    expect(out).not.toContain('<script');
    expect(out).not.toContain('<img');
    expect(out).not.toContain('<b>');
    expect(out).toContain('&lt;script&gt;');
  });
  it('negrito vira <strong>; asteriscos soltos ficam como texto', () => {
    expect(html('Isso é **importante** mesmo')).toContain('<strong>importante</strong>');
    expect(html('2 * 3 = 6')).toContain('2 * 3 = 6');
    expect(parseInline('a **b** c')).toEqual([{ text: 'a ', bold: false }, { text: 'b', bold: true }, { text: ' c', bold: false }]);
  });
  it('listas com marcador e numeradas', () => {
    expect(html('- ovos\n- pão')).toBe('<div><ul class="safe-list"><li>ovos</li><li>pão</li></ul></div>');
    expect(html('1. um\n2) dois')).toContain('<ol class="safe-list">');
  });
  it('parágrafos por linha em branco; título vira negrito; vazio não gera nada', () => {
    expect(parseBlocks('a\n\nb')).toHaveLength(2);
    expect(html('# Título')).toContain('<strong>Título</strong>');
    expect(html('')).toBe('<div></div>');
  });
  it('links não viram links (nem javascript:)', () => {
    const out = html('[clique](javascript:alert(1)) e https://exemplo.com');
    expect(out).not.toContain('<a');
    expect(out).not.toContain('href');
  });
  it('atributos perigosos em texto não executam (onerror, style)', () => {
    expect(html('" onmouseover="alert(1)')).not.toMatch(/<[^>]+onmouseover/);
  });
});

import { replaceItemInPayload } from './proposalItems';
import type { ProposalPayload } from '../../db/schemas';

describe('trocar item dentro da proposta', () => {
  const payload: ProposalPayload = {
    kind: 'option', mealId: 'm', optionId: null, label: 'x', makeDefault: false,
    items: [{ id: 'a', name: 'Arroz', matchedName: 'Arroz', key: 'taco:3', per100g: null, grams: 100, unit: 'g', qty: null, free: false, alert: null, subs: null }],
  };
  it('troca só o item certo e mantém o id', () => {
    const r = replaceItemInPayload(payload, 'a', { name: 'Batata', key: 'taco:91', per100g: null, grams: 200, unit: 'g', qty: null, free: false });
    expect(r.kind === 'option' && r.items[0]).toMatchObject({ id: 'a', name: 'Batata', grams: 200, key: 'taco:91' });
  });
  it('outros tipos de proposta não mudam', () => {
    const scale: ProposalPayload = { kind: 'scale', targetKcal: 2000 };
    expect(replaceItemInPayload(scale, 'a', { name: 'x', key: null, per100g: null, grams: 1, unit: 'g', qty: null, free: false })).toBe(scale);
  });
});
