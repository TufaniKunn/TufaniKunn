// 07 - Projects heading (1280x148): small full-width chapter card.
import { animate } from '../anim.mjs';
import { cardBg, kicker, n } from '../svg.mjs';

const W = 1280;
const H = 148;
const T = 10.5;

export async function projectsHeadingCard(ctx, { config }) {
  const t = ctx.t;
  const count = config.projects?.length || 0;
  const body = [cardBg(t, W, H)];

  animate(ctx, T, 'phh', [
    [0, 'opacity:0;transform:translateX(-14px)'],
    [0.06, 'opacity:0;transform:translateX(-14px)'],
    [0.42, 'opacity:1;transform:translateX(0)'],
    [9.35, 'opacity:1;transform:translateX(0)'],
    [9.65, 'opacity:0;transform:translateX(-8px)'],
    [T, 'opacity:0;transform:translateX(-8px)'],
  ]);
  body.push(`<g class="a phh">${kicker(ctx, 40, 42, `PROJECTS / ${String(count).padStart(2, '0')}`)}${ctx.text(40, 98, "Things I've been building", { size: 38, weight: 700, fill: t.text })}</g>`);

  animate(ctx, T, 'phm', [
    [0, 'opacity:0;transform:translateY(8px)'],
    [0.22, 'opacity:0;transform:translateY(8px)'],
    [0.55, 'opacity:1;transform:translateY(0)'],
    [9.4, 'opacity:1;transform:translateY(0)'],
    [9.7, 'opacity:0;transform:translateY(6px)'],
    [T, 'opacity:0;transform:translateY(6px)'],
  ]);
  const meta = [
    ctx.text(1240, 72, '$ ls ./projects', { size: 21, weight: 700, fill: t.accent, anchor: 'end' }),
    ctx.text(1240, 101, 'open source / agent skills / experiments', { size: 17, fill: t.muted, anchor: 'end' }),
  ].join('');
  body.push(`<g class="a phm">${meta}</g>`);

  // Four small marker squares, one per project, along the lower right.
  const sx = 1240 - 4 * 18 + 6;
  for (let i = 0; i < Math.min(count, 4); i++) {
    body.push(`<rect x="${n(sx + i * 18)}" y="120" width="10" height="10" rx="2.2" fill="${i === 0 ? t.accent : i === 1 ? t.levels[2] : i === 2 ? t.levels[1] : t.levels[0]}"/>`);
  }
  return ctx.finish(body.join('\n'));
}
