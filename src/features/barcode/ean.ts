/** Normaliza o que o usuário digitou ou o scanner leu: só dígitos. */
export function normalizeBarcode(raw: string): string {
  return raw.replace(/\D/g, '');
}

/**
 * Valida o dígito verificador de GTIN (EAN-8, UPC-A de 12, EAN-13 e GTIN-14).
 * Pega erro de digitação antes de consultar a rede.
 */
export function isValidGtin(code: string): boolean {
  if (!/^\d+$/.test(code) || ![8, 12, 13, 14].includes(code.length)) return false;
  const digits = code.split('').map(Number);
  const check = digits.pop() as number;
  let sum = 0;
  digits.reverse().forEach((d, i) => {
    sum += d * (i % 2 === 0 ? 3 : 1);
  });
  return (10 - (sum % 10)) % 10 === check;
}
