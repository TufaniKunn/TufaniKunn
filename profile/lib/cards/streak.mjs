// 06 - Streak (1280x388): full-year contribution graph + streak stats.
import { animate } from '../anim.mjs';
import { cardBg, kicker, sampleChip, n, charW } from '../svg.mjs';
import { calendarDays, computeStreaks, formatNumber } from '../data.mjs';

const W = 1280;
const H = 388;
const T = 13;
const MS_DAY = 86400000;

export async function streakCard(ctx, { data, config }) {
  const t = ctx.t;
  const body = [cardBg(t, W, H)];
  const weeks = (data.calendar.weeks || []).filter((w) => Array.isArray(w.days) && w.days.length > 0);
  const streak = computeStreaks(data.calendar, ctx.today);
  const highlightFill = t.levels[4];
  const highlightRing = ctx.mode === 'light' ? t.levels[3] : t.text;

  // Heading.
  body.push(kicker(ctx, 40, 42, 'CONTRIBUTION GRAPH'));
  body.push(sampleChip(ctx, 1240, 24));
  body.push(ctx.text(40, 86, 'A year of showing up', { size: 33, weight: 700, fill: t.text }));
  body.push(ctx.text(1240, 82, `github.com/${config.github.username}`, { size: 17, fill: t.muted, anchor: 'end' }));

  // ---- Calendar grid geometry ---------------------------------------------
  const weekCount = Math.max(weeks.length, 1);
  const gridX = 86;
  const gridRight = 938;
  const gridW = gridRight - gridX;
  const colGap = 3.14;
  const pitch = (gridW + colGap) / weekCount;
  const cell = Math.max(7, pitch - colGap);
  const gridTop = 150;
  const gridH = 7 * pitch - colGap;

  // Month labels at the first week of each month.
  let lastMonth = '';
  let lastLabelX = -Infinity;
  for (let w = 0; w < weeks.length; w++) {
    const first = weeks[w].days.find(Boolean);
    if (!first) continue;
    const month = first.date.slice(0, 7);
    if (month !== lastMonth) {
      lastMonth = month;
      const x = gridX + w * pitch;
      const name = new Date(`${first.date}T00:00:00Z`).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
      if (x - lastLabelX >= 36 && x + name.length * charW(14.5) <= gridRight + 4) {
        body.push(ctx.text(x, gridTop - 12, name, { size: 14.5, fill: t.muted }));
        lastLabelX = x;
      }
    }
  }
  // Weekday labels (Mon / Wed / Fri).
  for (const [row, label] of [[1, 'Mon'], [3, 'Wed'], [5, 'Fri']]) {
    body.push(ctx.text(gridX - 14, gridTop + row * pitch + cell / 2 + 4.8, label, { size: 14.5, fill: t.muted, anchor: 'end' }));
  }

  // Base contribution cells pop in column waves; longest-streak cells get a
  // highlighted overlay that lights up one day at a time.
  const groupSize = Math.ceil(weekCount / 18);
  const waveCount = Math.ceil(weekCount / groupSize);
  for (let wv = 0; wv < waveCount; wv++) {
    const start = 0.04 + wv * 0.032;
    const clear = 11.98 + wv * 0.006;
    animate(ctx, T, `dg${wv}`, [
      [0, 'opacity:0;transform:scale(.2)'],
      [start, 'opacity:0;transform:scale(.2)'],
      [start + 0.16, 'opacity:1;transform:scale(1.12)'],
      [start + 0.26, 'opacity:1;transform:scale(1)'],
      [clear, 'opacity:1;transform:scale(1)'],
      [clear + 0.2, 'opacity:0;transform:scale(.2)'],
      [T, 'opacity:0;transform:scale(.2)'],
    ]);
  }

  const longestSet = new Set();
  if (streak.longest.length > 0 && streak.longest.start && streak.longest.end) {
    const startMs = Date.parse(`${streak.longest.start}T00:00:00Z`);
    const endMs = Date.parse(`${streak.longest.end}T00:00:00Z`);
    for (let ms = startMs; ms <= endMs; ms += MS_DAY) longestSet.add(new Date(ms).toISOString().slice(0, 10));
  }

  for (let w = 0; w < weeks.length; w++) {
    const wv = Math.min(waveCount - 1, Math.floor(w / groupSize));
    for (let d = 0; d < weeks[w].days.length; d++) {
      const day = weeks[w].days[d];
      if (!day) continue;
      const lvl = Math.max(0, Math.min(4, Number(day.level) || 0));
      const x = gridX + w * pitch;
      const y = gridTop + d * pitch;
      body.push(`<rect class="a dg${wv}" x="${n(x)}" y="${n(y)}" width="${n(cell)}" height="${n(cell)}" rx="3" fill="${t.levels[lvl]}"/>`);
    }
  }

  // Highlight overlay, day by day along the longest streak.
  const longestDays = streak.longest.length > 0 ? [...longestSet].sort() : [];
  const step = Math.min(0.055, 1.95 / Math.max(1, longestDays.length));
  for (const iso of longestDays) {
    const k = longestDays.indexOf(iso);
    for (let w = 0; w < weeks.length; w++) {
      const d = weeks[w].days.findIndex((day) => day && day.date === iso);
      if (d < 0) continue;
      const x = gridX + w * pitch;
      const y = gridTop + d * pitch;
      const start = 1.02 + k * step;
      const clear = 11.86 + (k / Math.max(1, longestDays.length)) * 0.22;
      animate(ctx, T, `hi${k}`, [
        [0, 'opacity:0;transform:scale(.2)'],
        [start, 'opacity:0;transform:scale(.2)'],
        [start + 0.15, 'opacity:1;transform:scale(1.28)'],
        [start + 0.24, 'opacity:1;transform:scale(1)'],
        [clear, 'opacity:1;transform:scale(1)'],
        [clear + 0.18, 'opacity:0;transform:scale(.3)'],
        [T, 'opacity:0;transform:scale(.3)'],
      ]);
      body.push(`<g class="a hi${k}"><rect x="${n(x - 1.8)}" y="${n(y - 1.8)}" width="${n(cell + 3.6)}" height="${n(cell + 3.6)}" rx="4.4" fill="none" stroke="${highlightRing}" stroke-width="1.8"/><rect x="${n(x)}" y="${n(y)}" width="${n(cell)}" height="${n(cell)}" rx="3" fill="${highlightFill}"/></g>`);
      break;
    }
  }

  // ---- Legend under the graph ---------------------------------------------
  const legendY = gridTop + gridH + 44;
  const sqTop = legendY - 12;
  body.push(ctx.text(gridX, legendY + 1, 'Less', { size: 15.5, fill: t.muted }));
  let lx = gridX + 44;
  for (let lvl = 0; lvl < 5; lvl++) {
    body.push(`<rect x="${n(lx)}" y="${n(sqTop)}" width="13" height="13" rx="2.6" fill="${t.levels[lvl]}"/>`);
    lx += 17;
  }
  body.push(ctx.text(lx + 5, legendY + 1, 'More', { size: 15.5, fill: t.muted }));
  lx += 5 + 4 * charW(15.5) + 28;
  body.push(`<rect x="${n(lx - 1.8)}" y="${n(sqTop - 1.8)}" width="16.6" height="16.6" rx="4.4" fill="none" stroke="${highlightRing}" stroke-width="1.8"/><rect x="${n(lx)}" y="${n(sqTop)}" width="13" height="13" rx="2.6" fill="${highlightFill}"/>`);
  body.push(ctx.text(lx + 23, legendY + 1, 'longest streak', { size: 15.5, fill: t.muted }));

  // ---- Streak stats beside the graph --------------------------------------
  const sx = 976;
  const totalTxt = formatNumber(streak.total);
  const curLen = streak.current.length;
  const lonLen = streak.longest.length;
  const curTxt = `${formatNumber(curLen)} ${curLen === 1 ? 'day' : 'days'}`;
  const lonTxt = `${formatNumber(lonLen)} ${lonLen === 1 ? 'day' : 'days'}`;
  const totalDate = `${streak.range.start} -> ${streak.range.end}`;
  const curDate = curLen > 0 ? `${streak.current.start} -> ${streak.current.end}` : 'start today';
  const lonDate = lonLen > 0 ? `${streak.longest.start} -> ${streak.longest.end}` : 'no streak yet';
  const rows = [
    { label: 'TOTAL CONTRIBUTIONS', value: totalTxt, date: totalDate },
    { label: 'CURRENT STREAK', value: curTxt, date: curDate },
    { label: 'LONGEST STREAK', value: lonTxt, date: lonDate },
  ];
  const statW = 264;
  rows.forEach((row, i) => {
    const top = 106 + i * 88;
    const inStart = 0.22 + i * 0.12;
    const clear = 11.86 + i * 0.03;
    animate(ctx, T, `sr${i}`, [
      [0, 'opacity:0;transform:translateY(8px)'],
      [inStart, 'opacity:0;transform:translateY(8px)'],
      [inStart + 0.3, 'opacity:1;transform:translateY(0)'],
      [clear, 'opacity:1;transform:translateY(0)'],
      [clear + 0.24, 'opacity:0;transform:translateY(6px)'],
      [T, 'opacity:0;transform:translateY(6px)'],
    ]);
    const valueSize = Math.min(42, statW / (0.6 * Math.max(1, row.value.length)));
    const parts = [
      ctx.text(sx, top + 16, row.label, { size: 14.5, weight: 700, fill: t.muted, ls: 1.1 }),
      ctx.text(sx, top + 56, row.value, { size: valueSize, weight: 700, fill: t.text }),
      ctx.text(sx, top + 77, row.date, { size: 15.3, fill: t.muted }),
    ];
    body.push(`<g class="a sr${i}">${parts.join('')}</g>`);
    if (i < rows.length - 1) {
      body.push(`<line x1="${sx}" y1="${top + 84}" x2="${sx + statW}" y2="${top + 84}" stroke="${t.levels[0]}" stroke-width="2"/>`);
    }
  });

  return ctx.finish(body.join('\n'));
}
