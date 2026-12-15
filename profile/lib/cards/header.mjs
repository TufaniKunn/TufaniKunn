// 01 - Header (1280x420): 40x40 portrait made of squares + pixel name grid.
import { animate, HIDDEN, SHOWN } from '../anim.mjs';
import { cardBg, n, charW } from '../svg.mjs';
import { pixelName } from '../pixels.mjs';
import { mulberry32, hashString } from '../data.mjs';

const W = 1280;
const H = 420;
const T = 12.5;

export async function headerCard(ctx, { config, photo }) {
  const t = ctx.t;
  const body = [cardBg(t, W, H)];

  // ---- Portrait grid -------------------------------------------------------
  const pg = photo.grid || 40;
  const px = 46;
  const py = 26;
  const pw = 368;
  const pgap = 1.4;
  const pcell = (pw - pgap * (pg - 1)) / pg;
  const ppitch = pcell + pgap;
  const pWave = (x, y) => Math.min(14, Math.floor(((x * 0.55 + y * 0.45) / (pg - 1)) * 15));

  for (let q = 0; q <= 14; q++) {
    const start = 0.05 + q * 0.075;
    const clear = 11.08 + q * 0.02;
    animate(ctx, T, `ph${q}`, [
      [0, HIDDEN], [start, HIDDEN],
      [start + 0.24, 'opacity:1;transform:scale(1.12)'],
      [start + 0.38, SHOWN],
      [clear, SHOWN],
      [clear + 0.24, HIDDEN],
      [T, HIDDEN],
    ]);
  }
  body.push('<g>');
  for (const c of photo.cells) {
    const fill = c.shade === 0 ? t.empty : t.face[c.shade - 1];
    const q = pWave(c.x, c.y);
    const x = px + c.x * ppitch;
    const y = py + c.y * ppitch;
    body.push(`<rect class="a ph${q}" x="${n(x)}" y="${n(y)}" width="${n(pcell)}" height="${n(pcell)}" rx="1.8" fill="${fill}"/>`);
  }
  body.push('</g>');

  // ---- Name grid -----------------------------------------------------------
  const gridX = 468;
  const gridY = 26;
  const gridW = 760;
  const pixel = pixelName(config.name);
  const cols = pixel.cols;
  const rows = pixel.rows;
  const gap = 3.2;
  const pitch = (gridW + gap) / cols;
  const cell = pitch - gap;
  const gridH = rows * pitch - gap;
  const cellX = (c) => gridX + c * pitch;
  const cellY = (r) => gridY + r * pitch;
  const isName = (c, r) => pixel.cells.has(`${c},${r}`);

  // Empty scaffold + accent name cells. Non-name cells stay faint; name cells
  // pop in column by column as the random overlay clears.
  for (let c = 0; c < cols; c++) {
    const reveal = 1.0 + c * 0.026;
    const clear = 11.1 + c * 0.012;
    animate(ctx, T, `nc${c}`, [
      [0, HIDDEN], [reveal, HIDDEN],
      [reveal + 0.2, 'opacity:1;transform:scale(1.12)'],
      [reveal + 0.32, SHOWN],
      [clear, SHOWN],
      [clear + 0.22, HIDDEN],
      [T, HIDDEN],
    ]);
  }
  const overlayRnd = mulberry32(parseInt(hashString(`header:${config.github.username}`).slice(0, 8), 16));
  const weights = [0.18, 0.22, 0.22, 0.19, 0.19];
  const randomLevel = () => {
    const v = overlayRnd();
    let acc = 0;
    for (let i = 0; i < weights.length; i++) {
      acc += weights[i];
      if (v < acc) return i;
    }
    return weights.length - 1;
  };
  for (let c = 0; c < cols; c++) {
    const pop = 0.06 + c * 0.012;
    const reveal = 1.0 + c * 0.026;
    animate(ctx, T, `ov${c}`, [
      [0, HIDDEN], [pop, HIDDEN],
      [pop + 0.2, 'opacity:1;transform:scale(1.1)'],
      [pop + 0.28, SHOWN],
      [reveal - 0.05, SHOWN],
      [reveal + 0.22, 'opacity:0;transform:scale(.15)'],
      [T, 'opacity:0;transform:scale(.15)'],
    ]);
  }
  body.push('<g>');
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = cellX(c);
      const y = cellY(r);
      if (isName(c, r)) {
        body.push(`<rect class="a nc${c}" x="${n(x)}" y="${n(y)}" width="${n(cell)}" height="${n(cell)}" rx="3" fill="${t.accent}"/>`);
      } else {
        body.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(cell)}" height="${n(cell)}" rx="3" fill="${t.empty}"/>`);
      }
    }
  }
  // Random contribution overlay, hidden in the resting/reduced-motion card.
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const lvl = randomLevel();
      body.push(`<rect class="a ov${c}" opacity="0" x="${n(cellX(c))}" y="${n(cellY(r))}" width="${n(cell)}" height="${n(cell)}" rx="3" fill="${t.levels[lvl]}"/>`);
    }
  }
  body.push('</g>');

  // Soft sweep clipped to the name cells.
  const clipRects = [];
  for (const key of pixel.cells) {
    const [c, r] = key.split(',').map(Number);
    clipRects.push(`<rect x="${n(cellX(c))}" y="${n(cellY(r))}" width="${n(cell)}" height="${n(cell)}" rx="3"/>`);
  }
  ctx.addDef(`<clipPath id="name-clip">${clipRects.join('')}</clipPath>`);
  ctx.addDef('<linearGradient id="sweep-grad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".45" stop-color="#F2F9FF" stop-opacity=".92"/><stop offset=".62" stop-color="#CFE8FF" stop-opacity=".58"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>');
  animate(ctx, T, 'sw', [
    [0, 'opacity:0;transform:translateX(-30px)'],
    [2.45, 'opacity:0;transform:translateX(-30px)'],
    [2.58, 'opacity:1;transform:translateX(-30px)'],
    [3.86, 'opacity:1;transform:translateX(1220px)'],
    [3.98, 'opacity:0;transform:translateX(1220px)'],
    [T, 'opacity:0;transform:translateX(1220px)'],
  ], 'linear');
  body.push(`<g clip-path="url(#name-clip)"><g class="a sw" opacity="0"><g transform="skewX(-18)"><rect x="${n(gridX - 380)}" y="${n(gridY - 40)}" width="170" height="${n(gridH + 80)}" fill="url(#sweep-grad)"/></g></g></g>`);

  // ---- Role, handle and location ------------------------------------------
  animate(ctx, T, 'meta', [
    [0, 'opacity:0;transform:translateY(10px)'],
    [1.92, 'opacity:0;transform:translateY(10px)'],
    [2.26, 'opacity:1;transform:translateY(0)'],
    [11.05, 'opacity:1;transform:translateY(0)'],
    [11.35, 'opacity:0;transform:translateY(8px)'],
    [T, 'opacity:0;transform:translateY(8px)'],
  ]);
  const roleSize = 29;
  const roleBase = 369;
  const roleMid = roleBase - (roleSize * 0.73) / 2;
  const locSize = 19;
  const locBase = 399;
  const locMid = locBase - (locSize * 0.73) / 2;
  const roleFits = config.role.length * charW(roleSize) < gridW - 22;
  const metaMarkup = [
    `<rect x="${gridX}" y="${n(roleMid - 6)}" width="12" height="12" rx="2.6" fill="${t.accent}"/>`,
    ctx.text(gridX + 22, roleBase, config.role, { size: roleFits ? roleSize : 24, weight: 700, fill: t.text }),
    ctx.text(gridX + gridW, roleBase - 1, `@${config.github.username}`, { size: 19, fill: t.muted, anchor: 'end' }),
    `<rect x="${gridX + 1}" y="${n(locMid - 5)}" width="10" height="10" rx="2.2" fill="none" stroke="${t.muted}" stroke-width="2"/>`,
    ctx.text(gridX + 22, locBase, config.location, { size: locSize, fill: t.muted }),
  ].join('');
  body.push(`<g class="a meta">${metaMarkup}</g>`);
  return ctx.finish(body.join('\n'));
}
