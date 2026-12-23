/** The two old tricks in this case, written out in full so the game and its tests agree on them. */
export const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
/** Move every letter along the alphabet. Anything that is not a capital letter stays put. */
export const caesar = (text: string, by: number): string => [...text].map((c) => { const i = ABC.indexOf(c); return i < 0 ? c : ABC[(((i + by) % 26) + 26) % 26]!; }).join('');

export const SIGNS = `${ABC}${ABC.toLowerCase()}0123456789+/`;
/** Lamps for each sign, with whatever width the machine has been set to. Too few lamps lose part of the number. */
export const lamps = (text: string, perSign: number): string => [...text].map((c) => { const i = SIGNS.indexOf(c); return i < 0 ? '' : i.toString(2).padStart(perSign, '0').slice(-perSign); }).join('');
/** Cut a row of lamps into letters. Patterns that are not a printable character show as a dot. */
export function letters(row: string, perLetter: number): string {
  let out = '';
  for (let i = 0; i + perLetter <= row.length; i += perLetter) { const n = parseInt(row.slice(i, i + perLetter), 2); out += n >= 32 && n < 127 ? String.fromCharCode(n) : '\u00b7'; }
  return out;
}
export const PER_SIGN = 6, PER_LETTER = 8;
export const decode = (text: string): string => letters(lamps(text, PER_SIGN), PER_LETTER);
export function encode(text: string): string {
  const row = [...text].map((c) => c.charCodeAt(0).toString(2).padStart(PER_LETTER, '0')).join('');
  let out = '';
  for (let i = 0; i < row.length; i += PER_SIGN) out += SIGNS[parseInt(row.slice(i, i + PER_SIGN).padEnd(PER_SIGN, '0'), 2)];
  return out.padEnd(Math.ceil(out.length / 4) * 4, '=');
}
