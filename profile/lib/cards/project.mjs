// 08 - Project card (630x300): repo name, description, language dot, tags.
import { animate, SHOWN } from '../anim.mjs';
import { cardBg, n, charW } from '../svg.mjs';
import { wrapText } from '../data.mjs';
import { readableOn, mix } from '../theme.mjs';

const W = 630;
const H = 300;
const T = 12;

const LANG_COLORS = {
  Python: '#3776AB',
  JavaScript: '#F7DF1E',
  TypeScript: '#3178C6',
  HTML: '#E34F26',
  CSS: '#663399',
  Shell: '#4EAA25',
  Rust: '#CE422B',
  Go: '#00ADD8',
  C: '#A8B9CC',
  'C++': '#00599C',
  Java: '#ED8B00',
  Ruby: '#CC342D',
  PHP: '#777BB4',
  Swift: '#F05138',
  Kotlin: '#7F52FF',
  Dart: '#0175C2',
  Markdown: '#4F6B86',
};

export async function projectCard(ctx, { project, index = 0 }) {
  const t = ctx.t;
  const body = [cardBg(t, W, H)];
  const left = 36;
  const right = 594;
  const num = String(index + 1).padStart(2, '0');

  // Meta row: index + language dot/name.
  animate(ctx, T, 'pj-top', [
    [0, 'opacity:0;transform:translateY(-6px)'],
    [0.05, 'opacity:0;transform:translateY(-6px)'],
    [0.3, 'opacity:1;transform:translateY(0)'],
    [10.7, 'opacity:1;transform:translateY(0)'],
    [10.95, 'opacity:0;transform:translateY(-6px)'],
    [T, 'opacity:0;transform:translateY(-6px)'],
  ]);
  const lang = project.language || 'Code';
  const langColor = readableOn(LANG_COLORS[lang] || t.accent, t.bg, 2.6);
  const langW = lang.length * charW(18);
  const dotCx = right - langW - 15;
  const dotCy = 40;
  const topParts = [
    ctx.text(left, 46, num, { size: 17, weight: 700, fill: t.accent }),
    ctx.text(left + 26, 46, '/ PROJECT', { size: 15, weight: 700, fill: t.muted, ls: 1.0 }),
    `<circle cx="${n(dotCx)}" cy="${dotCy}" r="5.6" fill="${langColor}"/>`,
    ctx.text(right, 46, lang, { size: 18, weight: 700, fill: t.text, anchor: 'end' }),
  ];
  body.push(`<g class="a pj-top">${topParts.join('')}</g>`);

  // Repo name.
  const titleSize = Math.min(36, (558) / (0.6 * Math.max(1, project.name.length)));
  animate(ctx, T, 'pj-ttl', [
    [0, 'opacity:0;transform:translateY(10px)'],
    [0.14, 'opacity:0;transform:translateY(10px)'],
    [0.5, 'opacity:1;transform:translateY(0)'],
    [10.72, 'opacity:1;transform:translateY(0)'],
    [10.98, 'opacity:0;transform:translateY(8px)'],
    [T, 'opacity:0;transform:translateY(8px)'],
  ]);
  body.push(`<g class="a pj-ttl">${ctx.text(left, 102, project.name, { size: titleSize, weight: 700, fill: t.text })}</g>`);

  // Description: up to three lines of monospace text.
  const descSize = 21;
  const lineH = 29;
  const maxChars = Math.floor((right - left) / charW(descSize));
  const lines = wrapText(project.description || '', maxChars, 3);
  lines.forEach((line, i) => {
    const inStart = 0.34 + i * 0.08;
    const clear = 10.76 + i * 0.02;
    animate(ctx, T, `pj-d${i}`, [
      [0, 'opacity:0;transform:translateY(8px)'],
      [inStart, 'opacity:0;transform:translateY(8px)'],
      [inStart + 0.3, 'opacity:1;transform:translateY(0)'],
      [clear, 'opacity:1;transform:translateY(0)'],
      [clear + 0.22, 'opacity:0;transform:translateY(6px)'],
      [T, 'opacity:0;transform:translateY(6px)'],
    ]);
    body.push(`<g class="a pj-d${i}">${ctx.text(left, 144 + i * lineH, line, { size: descSize, fill: t.muted })}</g>`);
  });

  // Tags as square-ish chips; shrink slightly only if a row would overflow.
  const tags = (project.tags || []).map((tag) => `#${String(tag).replace(/^#/, '')}`);
  let tagSize = 16;
  const pad = 10;
  const chipGap = 10;
  const chipW = (tag) => tag.length * charW(tagSize) + pad * 2;
  let total = tags.reduce((s, tag) => s + chipW(tag), 0) + Math.max(0, tags.length - 1) * chipGap;
  if (total > 558) {
    tagSize = Math.max(11, tagSize * (558 / total));
    total = tags.reduce((s, tag) => s + chipW(tag), 0) + Math.max(0, tags.length - 1) * chipGap;
  }
  const chipY = 236;
  const chipH = 32;
  const chipFill = mix(t.bg, t.empty, 0.62);
  let tx = left;
  tags.forEach((tag, i) => {
    const w = chipW(tag);
    const inStart = 0.62 + i * 0.09;
    const clear = 10.82 + i * 0.025;
    animate(ctx, T, `pj-g${i}`, [
      [0, 'opacity:0;transform:scaleX(.1)'],
      [inStart, 'opacity:0;transform:scaleX(.1)'],
      [inStart + 0.2, 'opacity:1;transform:scaleX(1.08)'],
      [inStart + 0.3, SHOWN],
      [clear, SHOWN],
      [clear + 0.2, 'opacity:0;transform:scaleX(.1)'],
      [T, 'opacity:0;transform:scaleX(.1)'],
    ]);
    const chip = `<rect x="${n(tx)}" y="${chipY}" width="${n(w)}" height="${chipH}" rx="7" fill="${chipFill}"/>${ctx.text(tx + pad, chipY + 21.5, tag, { size: tagSize, weight: 700, fill: t.text })}`;
    body.push(`<g class="a pj-g${i}">${chip}</g>`);
    tx += w + chipGap;
  });

  return ctx.finish(body.join('\n'));
}
