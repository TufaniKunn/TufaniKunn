// Tiny SVG authoring context: text bookkeeping, subset fonts, keyframes.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FONT_DIR = path.resolve(HERE, '../assets/fonts');
const FONT_FILES = {
  400: path.join(FONT_DIR, 'JetBrainsMono-Regular.ttf'),
  700: path.join(FONT_DIR, 'JetBrainsMono-Bold.ttf'),
};
const fontCache = new Map();
const subsetCache = new Map();

export const esc = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

export const n = (v, digits = 2) => {
  const f = 10 ** digits;
  const r = Math.round(Number(v) * f) / f;
  return Object.is(r, -0) ? '0' : String(r);
};

export const charW = (size) => size * 0.6; // JetBrains Mono advance width

export const pct = (t, T) => `${Number(((t / T) * 100).toFixed(3))}%`;

/** Build one @keyframes block from [seconds, declarations] stops. */
export function keyframes(T, name, stops) {
  const body = stops.map(([t, css]) => `${pct(t, T)}{${css}}`).join('');
  return `@keyframes ${name}{${body}}`;
}

/** Simple rule + keyframes inside the reduced-motion-safe block. */
export function animRule(T, cls, name, keyframeText, ease = 'cubic-bezier(.22,.85,.3,1)') {
  return `.${cls}{animation:${name} ${n(T, 3)}s ${ease} infinite both}${keyframeText}`;
}

async function loadFont(weight) {
  if (!fontCache.has(weight)) fontCache.set(weight, await readFile(FONT_FILES[weight]));
  return fontCache.get(weight);
}

async function subset(weight, chars) {
  const text = Array.from(new Set([...chars])).sort().join('');
  const key = `${weight}:${text}`;
  if (!subsetCache.has(key)) {
    const font = await loadFont(weight);
    const buf = await subsetFont(font, text, { targetFormat: 'woff2', keepFeatures: [], noHinting: true });
    subsetCache.set(key, buf.toString('base64'));
  }
  return subsetCache.get(key);
}

export function createCard({ slug, width, height, title, desc, theme, today }) {
  const chars = { 400: new Set([' ']), 700: new Set([' ']) };
  const defs = [];
  const anims = [];
  const baseExtra = [];
  const t = theme;

  const ctx = {
    slug, width, height, title, desc, t, mode: t.mode, today, sample: false,
    defs,
    addDef(markup) { defs.push(markup); },
    animate(css) { anims.push(css); },
    addBase(css) { baseExtra.push(css); },

    text(x, y, str, opts = {}) {
      const {
        size = 20, weight = 400, fill = t.text, anchor = 'start', ls = 0,
        cls = '', opacity = null, extra = '',
      } = opts;
      const value = String(str);
      const bucket = weight >= 600 ? 700 : 400;
      for (const ch of value) chars[bucket].add(ch);
      const a = [
        `x="${n(x)}"`, `y="${n(y)}"`, `font-size="${n(size)}"`,
        weight >= 600 ? 'font-weight="700"' : '',
        `fill="${fill}"`,
        anchor !== 'start' ? `text-anchor="${anchor}"` : '',
        ls ? `letter-spacing="${n(ls)}"` : '',
        opacity !== null ? `opacity="${n(opacity, 3)}"` : '',
        cls ? `class="${cls}"` : '',
        extra,
      ].filter(Boolean).join(' ');
      return `<text ${a}>${esc(value)}</text>`;
    },

  };
  ctx.finish = async (body) => {
    const faces = [];
    for (const weight of [400, 700]) {
      const bucket = chars[weight];
      const real = [...bucket].filter((c) => c !== ' ');
      if (real.length === 0) continue;
      const b64 = await subset(weight, bucket);
      faces.push(`@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${b64}) format('woff2')}`);
    }
    const baseCss = [
      ...faces,
      `text{font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-variant-ligatures:none;font-kerning:none;text-rendering:geometricPrecision}`,
      '.a{transform-box:fill-box;transform-origin:center}',
      ...baseExtra,
    ].join('');
    const motionCss = anims.length
      ? `@media (prefers-reduced-motion:no-preference){${anims.join('')}}`
      : '';
    const defsBlock = defs.length ? `<defs>${defs.join('')}</defs>` : '';
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="card-title card-desc">`,
      `<title id="card-title">${esc(title)}</title>`,
      `<desc id="card-desc">${esc(desc)}</desc>`,
      `<style>${baseCss}${motionCss}</style>`,
      defsBlock,
      body,
      '</svg>',
      '',
    ].join('\n');
  };
  return ctx;
}

/** Standard card background + border. */
export function cardBg(t, w, h, rx = 26) {
  return `<rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="${rx}" fill="${t.bg}" stroke="${t.border}" stroke-width="3"/>`;
}

/** 2x2 mosaic + uppercase monospace label. */
export function kicker(ctx, x, y, label, opts = {}) {
  const { size = 16, fill = ctx.t.muted, ls = 2, weight = 700 } = opts;
  const t = ctx.t;
  const m = [
    `<rect x="${n(x)}" y="${n(y - 12)}" width="6" height="6" rx="1" fill="${t.accent}"/>`,
    `<rect x="${n(x + 8)}" y="${n(y - 12)}" width="6" height="6" rx="1" fill="${t.empty}"/>`,
    `<rect x="${n(x)}" y="${n(y - 4)}" width="6" height="6" rx="1" fill="${t.accentPale}"/>`,
    `<rect x="${n(x + 8)}" y="${n(y - 4)}" width="6" height="6" rx="1" fill="${t.accentDeep}"/>`,
  ].join('');
  return `${m}${ctx.text(x + 23, y, label.toUpperCase(), { size, weight, fill, ls })}`;
}

/** Small "Sample data" pill, right-aligned to rightX. */
export function sampleChip(ctx, rightX, top = 24) {
  if (!ctx.sample) return '';
  const t = ctx.t;
  const label = 'SAMPLE DATA';
  const size = 15;
  const w = 10 + 8 + 6 + label.length * charW(size) + 10;
  const x = rightX - w;
  return [
    `<rect x="${n(x)}" y="${n(top)}" width="${n(w)}" height="26" rx="7" fill="${t.levels[1]}"/>`,
    `<rect x="${n(x + 10)}" y="${n(top + 9)}" width="8" height="8" rx="1.5" fill="${t.accent}"/>`,
    ctx.text(x + 24, top + 18, label, { size, weight: 700, fill: t.chipText }),
  ].join('');
}

export function roundRect(x, y, w, h, rx, fill, extra = '') {
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}" fill="${fill}" ${extra}/>`;
}
