import { describe, expect, it } from 'vitest';
import { ringColor } from './Ring';

const rgb = (c: string | null) => (c ? c.match(/\d+/g)!.map(Number) : null);

describe('ringColor', () => {
  it('até 105% da meta mantém o verde do tema', () => {
    expect(ringColor(0)).toBeNull();
    expect(ringColor(1)).toBeNull();
    expect(ringColor(1.05)).toBeNull();
  });
  it('passando da meta escurece aos poucos, sem pular direto para vermelho', () => {
    const a = rgb(ringColor(1.06))!;
    expect(a[1]).toBeGreaterThan(110); // ainda quase verde
    const mid = rgb(ringColor(1.1))!;
    const red = rgb(ringColor(1.3))!;
    expect(mid[0]).toBeGreaterThan(a[0]);
    expect(red).toEqual([180, 35, 24]);
  });
  it('quanto mais passa, mais escuro, até o vinho', () => {
    const lum = (c: number[]) => c[0] + c[1] + c[2];
    const l = [1.2, 1.3, 1.45, 1.6, 2].map((r) => lum(rgb(ringColor(r))!));
    for (let i = 1; i < l.length; i++) expect(l[i]).toBeLessThanOrEqual(l[i - 1]);
    expect(rgb(ringColor(2))).toEqual([74, 12, 8]);
  });
});
