// 04 - Now (1280x200): short "what I'm up to" strip with three tiny tiles.
import { animate } from '../anim.mjs';
import { cardBg, kicker, n } from '../svg.mjs';
import { mix } from '../theme.mjs';

const W = 1280;
const H = 200;
const T = 11;

/** Resolve the editable "now" block from config, with safe fallbacks. */
export function resolveNow(config) {
  const raw = config.now || {};
  const portfolio = (config.links || []).find((link) => String(link.label || '').toLowerCase() === 'portfolio');
  const fallback = [
    {
      label: 'BUILDING',
      value: (config.projects || []).slice(0, 3).map((project) => project.name).join(', ') || 'Open source',
    },
    { label: 'FOCUS', value: 'Agent skills, full-stack & UI' },
    { label: 'PORTFOLIO', value: String(portfolio?.handle || 'designcraft.website') },
  ];
  const given = Array.isArray(raw.items) ? raw.items : [];
  const items = fallback.map((base, i) => {
    const item = given[i] || {};
    return {
      label: String(item.label || base.label).toUpperCase(),
      value: String(item.value ?? base.value),
    };
  });
  return {
    title: String(raw.title || "What I'm up to"),
    command: String(raw.command || 'cat now.txt').replace(/^\$\s*/, ''),
    items,
  };
}

export async function nowCard(ctx, { config }) {
  const t = ctx.t;
  const info = resolveNow(config);
  const body = [cardBg(t, W, H)];

  // ---- Kicker + prompt-style command ---------------------------------------
  animate(ctx, T, 'nw-k', [
    [0, 'opacity:0;transform:translateX(-14px)'],
    [0.06, 'opacity:0;transform:translateX(-14px)'],
    [0.42, 'opacity:1;transform:translateX(0)'],
    [9.56, 'opacity:1;transform:translateX(0)'],
    [9.86, 'opacity:0;transform:translateX(-8px)'],
    [T, 'opacity:0;transform:translateX(-8px)'],
  ]);
  body.push(`<g class="a nw-k">${kicker(ctx, 44, 36, 'NOW')}</g>`);

  animate(ctx, T, 'nw-c', [
    [0, 'opacity:0;transform:translateX(10px)'],
    [0.18, 'opacity:0;transform:translateX(10px)'],
    [0.5, 'opacity:1;transform:translateX(0)'],
    [9.6, 'opacity:1;transform:translateX(0)'],
    [9.9, 'opacity:0;transform:translateX(8px)'],
    [T, 'opacity:0;transform:translateX(8px)'],
  ]);
  body.push(`<g class="a nw-c">${ctx.text(1236, 36, `$ ${info.command}`, { size: 19, weight: 700, fill: t.accent, anchor: 'end' })}</g>`);

  // ---- Headline ------------------------------------------------------------
  const titleSize = Math.min(31, 1192 / (0.6 * Math.max(1, info.title.length)));
  animate(ctx, T, 'nw-t', [
    [0, 'opacity:0;transform:translateY(8px)'],
    [0.24, 'opacity:0;transform:translateY(8px)'],
    [0.58, 'opacity:1;transform:translateY(0)'],
    [9.64, 'opacity:1;transform:translateY(0)'],
    [9.94, 'opacity:0;transform:translateY(6px)'],
    [T, 'opacity:0;transform:translateY(6px)'],
  ]);
  body.push(`<g class="a nw-t">${ctx.text(44, 78, info.title, { size: titleSize, weight: 700, fill: t.text })}</g>`);

  // ---- Three short tiles ---------------------------------------------------
  const gap = 16;
  const tileW = (1192 - gap * 2) / 3;
  const tileH = 74;
  const tileY = 98;
  const tileFill = mix(t.bg, t.empty, 0.62);
  const markers = ctx.mode === 'light'
    ? [t.accent, t.accentDeep, t.levels[2]]
    : [t.accent, t.levels[3], t.levels[2]];

  info.items.forEach((item, i) => {
    const x = 44 + i * (tileW + gap);
    const inStart = 0.44 + i * 0.14;
    const clear = 9.68 + i * 0.05;
    animate(ctx, T, `nw${i}`, [
      [0, 'opacity:0;transform:translateY(12px)'],
      [inStart, 'opacity:0;transform:translateY(12px)'],
      [inStart + 0.32, 'opacity:1;transform:translateY(0)'],
      [clear, 'opacity:1;transform:translateY(0)'],
      [clear + 0.24, 'opacity:0;transform:translateY(8px)'],
      [T, 'opacity:0;transform:translateY(8px)'],
    ]);
    const valueSize = Math.min(19, (tileW - 40) / (0.6 * Math.max(1, item.value.length)));
    const parts = [
      `<rect x="${n(x)}" y="${tileY}" width="${n(tileW)}" height="${tileH}" rx="15" fill="${tileFill}" stroke="${t.border}" stroke-width="2"/>`,
      `<rect x="${n(x + 20)}" y="${tileY + 19}" width="10" height="10" rx="2.4" fill="${markers[i]}"/>`,
      ctx.text(x + 37, tileY + 28, item.label, { size: 13, weight: 700, fill: t.muted, ls: 1.3 }),
      ctx.text(x + 20, tileY + 57, item.value, { size: valueSize, weight: 700, fill: t.text }),
    ];
    body.push(`<g class="a nw${i}">${parts.join('')}</g>`);
  });

  return ctx.finish(body.join('\n'));
}
