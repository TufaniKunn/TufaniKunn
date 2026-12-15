// 11 - Link button (300x132): brand well + label + handle + arrow, one per link.
import { animate, SHOWN } from '../anim.mjs';
import { cardBg, n, charW } from '../svg.mjs';
import { resolveIcon } from '../icons.mjs';
import { iconOn, contrast } from '../theme.mjs';

const W = 300;
const H = 132;
const T = 11;

export async function linkCard(ctx, { link, index = 0 }) {
  const t = ctx.t;
  const body = [cardBg(t, W, H, 22)];
  const s = index * 0.09;
  const clear = 10.16 + index * 0.035;

  // ---- Logo well -----------------------------------------------------------
  const well = { x: 22, y: 18, size: 48, rx: 13 };
  const icon = resolveIcon(link.icon, '#FFFFFF');
  const wellFill = icon.hex || (index % 2 === 0 ? t.accent : t.accentDeep);
  const ink = iconOn(wellFill);
  const scale = 26 / 24;
  const ix = well.x + (well.size - 26) / 2;
  const iy = well.y + (well.size - 26) / 2;
  let mark;
  if (icon.kind === 'simple') {
    mark = `<g transform="translate(${n(ix)} ${n(iy)}) scale(${n(scale, 4)})" fill="${ink}"><path d="${icon.path}"/></g>`;
  } else {
    const line = resolveIcon(link.icon, ink);
    mark = `<g transform="translate(${n(ix)} ${n(iy)}) scale(${n(scale, 4)})">${line.svg}</g>`;
  }
  const ring = contrast(wellFill, t.bg) < 1.5
    ? ` stroke="${t.muted}" stroke-opacity=".55" stroke-width="1.6"`
    : '';

  const wellIn = 0.1 + s;
  animate(ctx, T, 'lk-w', [
    [0, 'opacity:0;transform:scale(.3) rotate(-12deg)'],
    [wellIn, 'opacity:0;transform:scale(.3) rotate(-12deg)'],
    [wellIn + 0.24, 'opacity:1;transform:scale(1.1) rotate(3deg)'],
    [wellIn + 0.36, SHOWN],
    [clear, SHOWN],
    [clear + 0.22, 'opacity:0;transform:scale(.3) rotate(8deg)'],
    [T, 'opacity:0;transform:scale(.3) rotate(8deg)'],
  ]);
  const iconIn = 0.2 + s;
  animate(ctx, T, 'lk-i', [
    [0, 'opacity:0;transform:scale(.4) rotate(-25deg)'],
    [iconIn, 'opacity:0;transform:scale(.4) rotate(-25deg)'],
    [iconIn + 0.22, 'opacity:1;transform:scale(1.12) rotate(4deg)'],
    [iconIn + 0.34, SHOWN],
    [clear + 0.04, SHOWN],
    [clear + 0.24, 'opacity:0;transform:scale(.4) rotate(12deg)'],
    [T, 'opacity:0;transform:scale(.4) rotate(12deg)'],
  ]);
  body.push(`<g class="a lk-w"><rect x="${well.x}" y="${well.y}" width="${well.size}" height="${well.size}" rx="${well.rx}" fill="${wellFill}"${ring}/><g class="a lk-i">${mark}</g></g>`);

  // ---- Label + handle ------------------------------------------------------
  const label = String(link.label || 'Link');
  const labelSize = Math.min(26, (278 - 84) / (0.6 * Math.max(1, label.length)));
  animate(ctx, T, 'lk-t', [
    [0, 'opacity:0;transform:translateY(10px)'],
    [0.18 + s, 'opacity:0;transform:translateY(10px)'],
    [0.48 + s, 'opacity:1;transform:translateY(0)'],
    [clear + 0.03, 'opacity:1;transform:translateY(0)'],
    [clear + 0.25, 'opacity:0;transform:translateY(-5px)'],
    [T, 'opacity:0;transform:translateY(-5px)'],
  ]);
  body.push(`<g class="a lk-t">${ctx.text(84, 51, label, { size: labelSize, weight: 700, fill: t.text })}</g>`);

  const handle = String(link.handle || link.url || '');
  // Bottom row: 22 -> 248 is reserved for the handle; arrow sits at 256..276.
  const handleSize = Math.min(15.5, (226 - 18) / (0.6 * Math.max(1, handle.length)));
  animate(ctx, T, 'lk-h', [
    [0, 'opacity:0;transform:translateX(-8px)'],
    [0.26 + s, 'opacity:0;transform:translateX(-8px)'],
    [0.56 + s, 'opacity:1;transform:translateX(0)'],
    [clear + 0.06, 'opacity:1;transform:translateX(0)'],
    [clear + 0.26, 'opacity:0;transform:translateX(-6px)'],
    [T, 'opacity:0;transform:translateX(-6px)'],
  ]);
  body.push(`<g class="a lk-h">${ctx.text(22, 110, handle, { size: handleSize, fill: t.muted })}</g>`);

  // Small arrow bottom-right: arrives, nudges up-right, clears outward.
  const arrow = resolveIcon('line:arrow', t.muted);
  const aIn = 0.34 + s;
  const nudge = aIn + 0.62;
  animate(ctx, T, 'lk-a', [
    [0, 'opacity:0;transform:translate(-5px,5px)'],
    [aIn, 'opacity:0;transform:translate(-5px,5px)'],
    [aIn + 0.28, SHOWN],
    [nudge, SHOWN],
    [nudge + 0.16, 'opacity:1;transform:translate(3px,-3px)'],
    [nudge + 0.34, SHOWN],
    [clear + 0.1, SHOWN],
    [clear + 0.28, 'opacity:0;transform:translate(5px,-5px)'],
    [T, 'opacity:0;transform:translate(5px,-5px)'],
  ]);
  body.push(`<g class="a lk-a"><g transform="translate(256 96) scale(${n(20 / 24, 4)})" opacity=".9">${arrow.svg}</g></g>`);

  return ctx.finish(body.join('\n'));
}
