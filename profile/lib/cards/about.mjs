// 02 - About (1280x340): git log --graph panel.
import { animate, HIDDEN, SHOWN } from '../anim.mjs';
import { cardBg, n, charW } from '../svg.mjs';
import { shortHash } from '../data.mjs';

const W = 1280;
const H = 340;
const T = 12;

export async function aboutCard(ctx, { config }) {
  const t = ctx.t;
  const body = [cardBg(t, W, H)];
  const entries = config.about.entries;
  const command = config.about.command || 'git log --graph --decorate --oneline';

  // Window bar.
  body.push(`<rect x="32" y="32" width="1216" height="56" rx="14" fill="${t.levels[0]}"/>`);
  body.push(`<rect x="52" y="55" width="10" height="10" rx="2.2" fill="${t.accent}"/>`);
  body.push(`<rect x="68" y="55" width="10" height="10" rx="2.2" fill="${t.levels[2]}"/>`);
  body.push(`<rect x="84" y="55" width="10" height="10" rx="2.2" fill="${t.levels[1]}"/>`);
  body.push(ctx.text(110, 65, command, { size: 19, weight: 700, fill: t.text }));
  body.push(ctx.text(1228, 65, `main / ${String(entries.length).padStart(2, '0')} commits`, { size: 17, fill: t.muted, anchor: 'end' }));

  ctx.addBase('.line{transform-box:fill-box;transform-origin:top center}');

  const rowY = (i) => 106 + i * 46;
  const hashX = 86;
  const decorator = '(HEAD -> main)';
  const chipTextSize = 18;
  const chipW = decorator.length * charW(chipTextSize) + 20;
  const chipX = hashX + 7 * charW(21) + 12;
  const msgX0 = chipX + chipW + 14;
  const msgXOther = hashX + 7 * charW(21) + 16;
  const dateX = 1236;

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const cy = rowY(i);
    const inStart = i === 0 ? 0.18 : 0.56 + (i - 1) * 0.38;
    const clear = 10.9 + i * 0.04;

    // Node (HEAD gets a soft square halo).
    const nodeIn = i === 0 ? 0.16 : inStart;
    animate(ctx, T, `nd${i}`, [
      [0, HIDDEN], [nodeIn, HIDDEN],
      [nodeIn + 0.22, 'opacity:1;transform:scale(1.16)'],
      [nodeIn + 0.32, SHOWN],
      [clear, SHOWN],
      [clear + 0.22, HIDDEN],
      [T, HIDDEN],
    ]);
    const node = i === 0
      ? `<rect x="46" y="${cy - 12}" width="24" height="24" rx="6" fill="${t.accent}" opacity=".14"/>`
      : '';
    body.push(`<g class="a nd${i}">${node}<rect x="52" y="${cy - 6}" width="12" height="12" rx="2.5" fill="${t.accent}"/></g>`);

    // Message row.
    animate(ctx, T, `rw${i}`, [
      [0, 'opacity:0;transform:translateX(-10px)'],
      [inStart, 'opacity:0;transform:translateX(-10px)'],
      [inStart + 0.3, 'opacity:1;transform:translateX(0)'],
      [clear, 'opacity:1;transform:translateX(0)'],
      [clear + 0.24, 'opacity:0;transform:translateX(-8px)'],
      [T, 'opacity:0;transform:translateX(-8px)'],
    ]);
    const baseline = cy + 7.2;
    const parts = [
      ctx.text(hashX, baseline, shortHash(e.message), { size: 21, weight: 700, fill: t.accent }),
    ];
    let msgX = msgXOther;
    if (i === 0) {
      parts.push(`<rect x="${n(chipX)}" y="${cy - 14}" width="${n(chipW)}" height="28" rx="7" fill="${t.levels[1]}"/>`);
      parts.push(ctx.text(chipX + 10, cy + 6, decorator, { size: chipTextSize, weight: 700, fill: t.chipText }));
      msgX = msgX0;
    }
    const msgSize = Math.min(21, (dateX - 28 - msgX) / (e.message.length * 0.6));
    parts.push(ctx.text(msgX, baseline, e.message, { size: msgSize, fill: t.text }));
    parts.push(ctx.text(dateX, baseline, e.date, { size: 18, fill: t.muted, anchor: 'end' }));
    body.push(`<g class="a rw${i}">${parts.join('')}</g>`);

    // Branch segment down to the next commit.
    if (i < entries.length - 1) {
      const lineIn = 0.31 + i * 0.38;
      animate(ctx, T, `ln${i}`, [
        [0, 'transform:scaleY(0);opacity:1'],
        [lineIn, 'transform:scaleY(0);opacity:1'],
        [lineIn + 0.25, 'transform:scaleY(1);opacity:1'],
        [clear, 'transform:scaleY(1);opacity:1'],
        [clear + 0.2, 'transform:scaleY(0);opacity:1'],
        [T, 'transform:scaleY(0);opacity:1'],
      ]);
      body.push(`<rect class="a line ln${i}" x="57" y="${cy + 6}" width="2" height="34" fill="${t.accent}" opacity=".34"/>`);
    }
  }
  return ctx.finish(body.join('\n'));
}
