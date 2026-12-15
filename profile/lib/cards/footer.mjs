// 13 - Footer (1280x176): terminal push line + 48-square progress bar + status.
import { animate, SHOWN } from '../anim.mjs';
import { cardBg, n, charW } from '../svg.mjs';

const W = 1280;
const H = 176;
const T = 12;
const CELL = 18;
const COUNT = 48;

export async function footerCard(ctx, { config }) {
  const t = ctx.t;
  const body = [cardBg(t, W, H)];
  const command = String(config.footer?.command || 'git push origin main');
  const done = String(config.footer?.done || 'Everything up-to-date');
  const baseY = 64;

  // ---- Command line + block cursor -----------------------------------------
  const cmdSize = 24;
  const dollar = '$ ';
  const cmdEnd = 44 + (dollar.length + command.length) * charW(cmdSize);
  const cursor = { x: cmdEnd + 10, y: 47, size: 17 };

  animate(ctx, T, 'ft-cmd', [
    [0, 'opacity:0;transform:translateX(-10px)'],
    [0.06, 'opacity:0;transform:translateX(-10px)'],
    [0.36, 'opacity:1;transform:translateX(0)'],
    [10.86, 'opacity:1;transform:translateX(0)'],
    [11.1, 'opacity:0;transform:translateX(8px)'],
    [T, 'opacity:0;transform:translateX(8px)'],
  ]);
  const cmdParts = [
    ctx.text(44, baseY, '$', { size: cmdSize, weight: 700, fill: t.accent }),
    ctx.text(44 + 2 * charW(cmdSize), baseY, command, { size: cmdSize, weight: 700, fill: t.text }),
  ];
  body.push(`<g class="a ft-cmd">${cmdParts.join('')}<g class="a cur"><rect x="${n(cursor.x)}" y="${cursor.y}" width="${cursor.size}" height="${cursor.size}" rx="3.4" fill="${t.accent}"/></g></g>`);

  // Cursor blink: toggles every 0.55s, always drawn in the resting card.
  const blinkStops = [];
  const blinkStep = 0.55;
  for (let k = 0; k * blinkStep < T - 0.001; k++) {
    blinkStops.push([k * blinkStep, `opacity:${k % 2 === 0 ? 1 : 0}`]);
  }
  animate(ctx, T, 'cur', blinkStops, 'steps(1,end)');

  // ---- 48-square progress bar ----------------------------------------------
  const gap = (1192 - COUNT * CELL) / (COUNT - 1);
  const barY = 108;
  const perWave = 4;
  const waveCount = Math.ceil(COUNT / perWave);
  // Level pattern [3, 4, 3, 2] = strong, deep, strong, soft in both modes.
  const shade = [3, 4, 3, 2];

  for (let i = 0; i < COUNT; i++) {
    const x = 44 + i * (CELL + gap);
    const w = Math.floor(i / perWave);
    const start = 0.24 + w * 0.135;
    const clear = 10.84 + (waveCount - 1 - w) * 0.018;
    animate(ctx, T, `ft${w}`, [
      [0, 'opacity:0;transform:scale(.2)'],
      [start, 'opacity:0;transform:scale(.2)'],
      [start + 0.2, 'opacity:1;transform:scale(1.16) translateY(-3px)'],
      [start + 0.32, SHOWN],
      [clear, SHOWN],
      [clear + 0.2, 'opacity:0;transform:scale(.2)'],
      [T, 'opacity:0;transform:scale(.2)'],
    ]);
    body.push(`<rect x="${n(x)}" y="${barY}" width="${CELL}" height="${CELL}" rx="4" fill="${t.levels[0]}"/>`);
    body.push(`<rect class="a ft${w}" x="${n(x)}" y="${barY}" width="${CELL}" height="${CELL}" rx="4" fill="${t.levels[shade[i % shade.length]]}"/>`);
  }

  // ---- Status: check square + "Everything up-to-date" ---------------------
  const doneSize = 22;
  const doneW = done.length * charW(doneSize);
  const doneX = 1236 - doneW;
  const box = 24;
  const boxX = doneX - 34;
  const boxY = baseY - 9 - box / 2;

  animate(ctx, T, 'ft-done', [
    [0, 'opacity:0;transform:translateY(8px) scale(.94)'],
    [2.08, 'opacity:0;transform:translateY(8px) scale(.94)'],
    [2.4, 'opacity:1;transform:translateY(0) scale(1.03)'],
    [2.5, SHOWN],
    [11.04, SHOWN],
    [11.28, 'opacity:0;transform:translateY(-5px) scale(.96)'],
    [T, 'opacity:0;transform:translateY(-5px) scale(.96)'],
  ]);
  const checkInk = t.onAccent;
  const doneMarkup = [
    `<rect x="${n(boxX)}" y="${n(boxY)}" width="${box}" height="${box}" rx="6.5" fill="${t.accent}"/>`,
    `<g transform="translate(${n(boxX)} ${n(boxY)})"><g class="a ft-ck"><path d="M6.2 12.5 L10.3 16.6 L17.8 8.4" fill="none" stroke="${checkInk}" stroke-width="2.7" stroke-linecap="square" stroke-linejoin="miter"/></g></g>`,
    ctx.text(doneX, baseY, done, { size: doneSize, weight: 700, fill: t.text }),
  ].join('');
  body.push(`<g class="a ft-done">${doneMarkup}</g>`);

  // Check mark draws itself a beat after the status lands.
  animate(ctx, T, 'ft-ck', [
    [0, 'opacity:0;transform:scale(.3)'],
    [2.3, 'opacity:0;transform:scale(.3)'],
    [2.52, 'opacity:1;transform:scale(1.28)'],
    [2.66, 'opacity:1;transform:scale(1)'],
    [11.02, 'opacity:1;transform:scale(1)'],
    [11.2, 'opacity:0;transform:scale(.5)'],
    [T, 'opacity:0;transform:scale(.5)'],
  ]);

  return ctx.finish(body.join('\n'));
}
