// 03 - Stack (1280x264): 8 square tiles per row, flipping in one by one.
import { animate, SHOWN } from '../anim.mjs';
import { cardBg, kicker, n } from '../svg.mjs';
import { resolveIcon } from '../icons.mjs';
import { mix, contrast, iconOn, readableOn } from '../theme.mjs';

const W = 1280;
const H = 264;
const T = 11;

export async function stackCard(ctx, { config }) {
  const t = ctx.t;
  const body = [cardBg(t, W, H)];
  const items = config.stack || [];
  const tile = 136;
  const gap = (1192 - 8 * tile) / 7;
  const tileX = (i) => 44 + i * (tile + gap);
  const tileY = 98;
  const tileFill = mix(t.bg, t.empty, 0.5);

  // Heading.
  body.push(kicker(ctx, 44, 38, 'STACK'));
  body.push(ctx.text(1236, 38, `${String(items.length).padStart(2, '0')} tools / one row`, { size: 16, weight: 700, fill: t.muted, anchor: 'end', ls: 1.2 }));
  body.push(ctx.text(44, 78, 'Tools in the toolbox', { size: 31, weight: 700, fill: t.text }));

  const count = Math.min(items.length, 8);
  for (let i = 0; i < count; i++) {
    const item = items[i];
    const inStart = 0.22 + i * 0.15;
    const clear = 9.95 + i * 0.025;
    animate(ctx, T, `st${i}`, [
      [0, 'opacity:0;transform:scaleX(.06) scaleY(.86)'],
      [inStart, 'opacity:0;transform:scaleX(.06) scaleY(.86)'],
      [inStart + 0.24, 'opacity:1;transform:scaleX(1.06) scaleY(1.02)'],
      [inStart + 0.42, SHOWN],
      [clear, SHOWN],
      [clear + 0.25, 'opacity:0;transform:scaleX(.08) scaleY(.88)'],
      [T, 'opacity:0;transform:scaleX(.08) scaleY(.88)'],
    ]);

    const icon = resolveIcon(item.icon, '#FFFFFF');
    const wellFill = icon.hex || t.accent;
    let ink;
    let mark;
    const scale = 28 / 24;
    const ix = 54;
    const iy = 38;
    if (icon.kind === 'simple') {
      ink = iconOn(wellFill);
      mark = `<g transform="translate(${n(ix)} ${n(iy)}) scale(${n(scale, 4)})" fill="${ink}"><path d="${icon.path}"/></g>`;
    } else {
      ink = iconOn(wellFill);
      const line = resolveIcon(item.icon, ink);
      mark = `<g transform="translate(${n(ix)} ${n(iy)}) scale(${n(scale, 4)})">${line.svg}</g>`;
    }
    const wellStroke = contrast(wellFill, tileFill) < 1.45
      ? ` stroke="${t.muted}" stroke-opacity=".65" stroke-width="1.5"`
      : '';

    const parts = [
      `<rect x="0" y="0" width="${tile}" height="${tile}" rx="18" fill="${tileFill}" stroke="${t.border}" stroke-width="2"/>`,
      ctx.text(14, 21, String(i + 1).padStart(2, '0'), { size: 14, weight: 700, fill: t.muted }),
      `<rect x="114" y="12" width="8" height="8" rx="2" fill="${readableOn(wellFill, tileFill, 1.6)}"/>`,
      `<rect x="43" y="27" width="52" height="52" rx="13" fill="${wellFill}"${wellStroke}/>`,
      mark,
      ctx.text(68, 110, item.name, { size: 18, weight: 700, fill: t.text, anchor: 'middle' }),
    ];
    body.push(`<g transform="translate(${n(tileX(i))} ${tileY})"><g class="a st${i}">${parts.join('')}</g></g>`);
  }
  return ctx.finish(body.join('\n'));
}
