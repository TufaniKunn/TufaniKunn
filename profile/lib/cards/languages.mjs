// 05 - Languages (630x500): 10x10 grid where each square is 1%, plus legend.
import { animate } from '../anim.mjs';
import { cardBg, kicker, sampleChip, n } from '../svg.mjs';
import { buildLanguages } from '../data.mjs';

const W = 630;
const H = 500;
const T = 12;
const CELL = 27;
const GAP = 4.8;
const PITCH = CELL + GAP;
const GRID_X = 36;
const GRID_Y = 124;

export async function languagesCard(ctx, { data }) {
  const t = ctx.t;
  const body = [cardBg(t, W, H)];
  const legend = buildLanguages(data.languages, 6);
  const tokens = t.lang;

  // Heading.
  body.push(kicker(ctx, 36, 42, 'LANGUAGES'));
  body.push(sampleChip(ctx, 594, 24));
  body.push(ctx.text(36, 84, 'What I write in', { size: 31, weight: 700, fill: t.text }));
  body.push(ctx.text(594, 81, 'public repos / by bytes', { size: 16, fill: t.muted, anchor: 'end' }));

  // Empty grid scaffold, always visible.
  for (let s = 0; s < 100; s++) {
    const col = s % 10;
    const row = Math.floor(s / 10);
    body.push(`<rect x="${n(GRID_X + col * PITCH)}" y="${n(GRID_Y + row * PITCH)}" width="${CELL}" height="${CELL}" rx="4.5" fill="${t.empty}"/>`);
  }

  if (legend.items.length === 0) {
    body.push(ctx.text(384, 164, 'No public', { size: 22, weight: 700, fill: t.text }));
    body.push(ctx.text(384, 194, 'language data', { size: 22, weight: 700, fill: t.text }));
    body.push(ctx.text(384, 224, 'yet.', { size: 22, fill: t.muted }));
    return ctx.finish(body.join('\n'));
  }

  // Filled squares pop in row-major order, four squares per timing wave.
  const waves = Math.ceil(legend.squares.length / 4);
  for (let w = 0; w < waves; w++) {
    const start = 0.12 + w * 0.07;
    const clear = 10.9 + w * 0.012;
    animate(ctx, T, `fq${w}`, [
      [0, 'opacity:0;transform:scale(.2)'],
      [start, 'opacity:0;transform:scale(.2)'],
      [start + 0.18, 'opacity:1;transform:scale(1.12)'],
      [start + 0.28, 'opacity:1;transform:scale(1)'],
      [clear, 'opacity:1;transform:scale(1)'],
      [clear + 0.2, 'opacity:0;transform:scale(.2)'],
      [T, 'opacity:0;transform:scale(.2)'],
    ]);
  }
  for (let s = 0; s < legend.squares.length; s++) {
    const col = s % 10;
    const row = Math.floor(s / 10);
    const w = Math.min(waves - 1, Math.floor(s / 4));
    body.push(`<rect class="a fq${w}" x="${n(GRID_X + col * PITCH)}" y="${n(GRID_Y + row * PITCH)}" width="${CELL}" height="${CELL}" rx="4.5" fill="${tokens[legend.squares[s] % tokens.length]}"/>`);
  }

  // Legend.
  const lx = 384;
  legend.items.forEach((item, i) => {
    const base = 154 + i * 44;
    const inStart = 0.3 + i * 0.08;
    const clear = 10.92 + i * 0.03;
    animate(ctx, T, `lg${i}`, [
      [0, 'opacity:0;transform:translateY(8px)'],
      [inStart, 'opacity:0;transform:translateY(8px)'],
      [inStart + 0.3, 'opacity:1;transform:translateY(0)'],
      [clear, 'opacity:1;transform:translateY(0)'],
      [clear + 0.24, 'opacity:0;transform:translateY(8px)'],
      [T, 'opacity:0;transform:translateY(8px)'],
    ]);
    const swatch = `<rect x="${lx}" y="${base - 15}" width="16" height="16" rx="3.5" fill="${tokens[item.token % tokens.length]}"/>`;
    const name = ctx.text(lx + 26, base, item.name, { size: 19, weight: 700, fill: t.text });
    const pct = ctx.text(594, base, `${item.percent}%`, { size: 19, weight: 700, fill: t.text, anchor: 'end' });
    body.push(`<g class="a lg${i}">${swatch}${name}${pct}</g>`);
  });
  body.push(ctx.text(lx, 431, '1 square = 1%', { size: 15, fill: t.muted }));
  return ctx.finish(body.join('\n'));
}
