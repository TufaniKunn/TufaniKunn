// 04 - Stats (630x500): commits, PRs, issues, stars, repos as log-scale towers.
import { animate, SHOWN } from '../anim.mjs';
import { cardBg, kicker, sampleChip, n } from '../svg.mjs';
import { blocksFor, formatNumber } from '../data.mjs';

const W = 630;
const H = 500;
const T = 12;

const TOWERS = [
  { key: 'commits', label: 'COMMITS' },
  { key: 'pullRequests', label: 'PRS' },
  { key: 'issues', label: 'ISSUES' },
  { key: 'stars', label: 'STARS' },
  { key: 'repos', label: 'REPOS' },
];

export async function statsCard(ctx, { data }) {
  const t = ctx.t;
  const body = [cardBg(t, W, H)];
  const stats = data.stats || {};
  const values = TOWERS.map((tw) => Number(stats[tw.key]) || 0);
  const maxVal = Math.max(0, ...values);
  const counts = values.map((v) => blocksFor(v, maxVal));

  // Heading.
  body.push(kicker(ctx, 36, 42, 'STATS'));
  body.push(sampleChip(ctx, 594, 24));
  body.push(ctx.text(36, 84, 'By the numbers', { size: 31, weight: 700, fill: t.text }));
  body.push(ctx.text(594, 81, 'log scale', { size: 17, fill: t.muted, anchor: 'end' }));

  const baselineY = 410;
  const blockW = 62;
  const blockH = 18;
  const blockGap = 4;
  const colGap = 19.5;
  const cx = (i) => 36 + i * (96 + colGap) + 48;

  // Baseline rail.
  body.push(`<line x1="36" y1="${baselineY + 5}" x2="594" y2="${baselineY + 5}" stroke="${t.levels[0]}" stroke-width="2"/>`);

  for (let i = 0; i < TOWERS.length; i++) {
    const tw = TOWERS[i];
    const value = values[i];
    const blocks = counts[i];
    const towerStart = 0.08 + i * 0.16;
    const fill = i % 2 === 0 ? t.accent : t.accentDeep;

    // Blocks drop in from the bottom of the tower upward.
    for (let k = 0; k < blocks; k++) {
      const dropStart = towerStart + k * 0.065;
      const clear = 10.92 + i * 0.035 + k * 0.015;
      animate(ctx, T, `bl${i}_${k}`, [
        [0, 'opacity:0;transform:translateY(-46px) scale(.92)'],
        [dropStart, 'opacity:0;transform:translateY(-46px) scale(.92)'],
        [dropStart + 0.2, 'opacity:1;transform:translateY(3px) scale(1.02)'],
        [dropStart + 0.34, SHOWN],
        [clear, SHOWN],
        [clear + 0.18, 'opacity:0;transform:translateY(-14px) scale(.9)'],
        [T, 'opacity:0;transform:translateY(-14px) scale(.9)'],
      ]);
      const bx = cx(i) - blockW / 2;
      const by = baselineY - (k + 1) * blockH - k * blockGap;
      body.push(`<rect class="a bl${i}_${k}" x="${n(bx)}" y="${n(by)}" width="${blockW}" height="${blockH}" rx="3.5" fill="${fill}"/>`);
    }

    // Number on top of the tower (pops after its top block lands).
    const numText = formatNumber(value);
    const numSize = Math.min(40, 96 / (0.6 * Math.max(1, numText.length)));
    const topBlock = blocks > 0 ? baselineY - blocks * blockH - (blocks - 1) * blockGap : baselineY;
    const numBase = topBlock - 14;
    const numIn = (blocks > 0 ? towerStart + (blocks - 1) * 0.065 + 0.34 : 0.16) + 0.02;
    animate(ctx, T, `nm${i}`, [
      [0, 'opacity:0;transform:translateY(8px) scale(.7)'],
      [numIn, 'opacity:0;transform:translateY(8px) scale(.7)'],
      [numIn + 0.24, 'opacity:1;transform:translateY(0) scale(1.08)'],
      [numIn + 0.36, SHOWN],
      [10.9, SHOWN],
      [11.15, 'opacity:0;transform:translateY(6px) scale(.92)'],
      [T, 'opacity:0;transform:translateY(6px) scale(.92)'],
    ]);
    body.push(`<g class="a nm${i}">${ctx.text(cx(i), numBase, numText, { size: numSize, weight: 700, fill: t.text, anchor: 'middle' })}</g>`);

    // Label.
    const labIn = 0.14 + i * 0.06;
    animate(ctx, T, `lb${i}`, [
      [0, 'opacity:0;transform:translateY(6px)'],
      [labIn, 'opacity:0;transform:translateY(6px)'],
      [labIn + 0.28, 'opacity:1;transform:translateY(0)'],
      [10.9, 'opacity:1;transform:translateY(0)'],
      [11.15, 'opacity:0;transform:translateY(6px)'],
      [T, 'opacity:0;transform:translateY(6px)'],
    ]);
    body.push(`<g class="a lb${i}">${ctx.text(cx(i), 446, tw.label, { size: 17, weight: 700, fill: t.muted, anchor: 'middle', ls: 0.7 })}</g>`);
  }

  body.push(ctx.text(315, 482, 'log scale / commits, PRs, issues = last 12 months', { size: 14, fill: t.muted, anchor: 'middle', opacity: 0.9 }));
  return ctx.finish(body.join('\n'));
}
