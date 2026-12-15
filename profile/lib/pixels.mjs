// 5x7 pixel alphabet used for the header wordmark.
const GLYPHS = {
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
};

/**
 * Lay a name out in 5x7 glyphs, skipping blank columns between letters and
 * rows between words. Returns { cols, rows, cells:Set<"c,r"> }.
 */
export function pixelName(text, { letterGap = 2, wordGap = 5, lineGap = 2 } = {}) {
  const words = String(text).toUpperCase().split(/\s+/).filter(Boolean);
  const cells = new Set();
  let y = 0;
  let cols = 0;
  for (const word of words) {
    let x = 0;
    for (const ch of word) {
      const glyph = GLYPHS[ch];
      if (!glyph) throw new Error(`No 5x7 pixel glyph for "${ch}"`);
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 5; c++) {
          if (glyph[r][c] === '1') cells.add(`${x + c},${y + r}`);
        }
      }
      x += 5 + letterGap;
    }
    cols = Math.max(cols, x - letterGap);
    y += 7 + lineGap;
  }
  const rows = y - lineGap;
  return { cols, rows, cells };
}
