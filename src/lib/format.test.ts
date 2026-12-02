import { describe, expect, it } from 'vitest';
import { fmt, fmtSigned, fmtTrim, parseNumber } from './format';

describe('formatação pt-BR', () => {
  it('milhar e decimal', () => {
    expect(fmt(1234.5, 1)).toBe('1.234,5');
    expect(fmt(0)).toBe('0');
  });
  it('sem zeros inúteis', () => {
    expect(fmtTrim(175)).toBe('175');
    expect(fmtTrim(12.5)).toBe('12,5');
    expect(fmtTrim(0.25, 2)).toBe('0,25');
  });
  it('sinal explícito neutro', () => {
    expect(fmtSigned(12)).toBe('+12');
    expect(fmtSigned(-3)).toBe('−3');
    expect(fmtSigned(0.2)).toBe('0');
  });
  it('aceita vírgula, ponto e vazio', () => {
    expect(parseNumber('86,5')).toBe(86.5);
    expect(parseNumber(' 86.5 ')).toBe(86.5);
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
  });
});
