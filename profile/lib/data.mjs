// Config + GitHub data loading, sample fallback, streaks, languages, helpers.
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '../..');
export const CONFIG_PATH = path.join(ROOT, 'profile/config.json');
export const DATA_PATH = path.join(ROOT, 'profile/data/github.json');

export const utcToIso = (d) => d.toISOString().slice(0, 10);
export const isoToUtc = (iso) => new Date(`${iso}T00:00:00.000Z`);
export const addDays = (iso, delta) => {
  const d = isoToUtc(iso);
  d.setUTCDate(d.getUTCDate() + delta);
  return utcToIso(d);
};
export const dayDiff = (a, b) => Math.round((isoToUtc(b) - isoToUtc(a)) / 86400000);

export function hashString(str) {
  return createHash('sha1').update(String(str)).digest('hex');
}
export const shortHash = (text) => hashString(text).slice(0, 7);

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function loadConfig() {
  const raw = await readFile(CONFIG_PATH, 'utf8');
  return JSON.parse(raw);
}

function validateData(obj) {
  if (!obj || obj.schemaVersion !== 1) return false;
  if (!obj.stats || !obj.calendar || !Array.isArray(obj.calendar.weeks)) return false;
  for (const key of ['commits', 'pullRequests', 'issues', 'stars', 'repos', 'followers']) {
    if (typeof obj.stats[key] !== 'number' || !Number.isFinite(obj.stats[key])) return false;
  }
  if (!Array.isArray(obj.languages)) return false;
  for (const week of obj.calendar.weeks) {
    if (!Array.isArray(week.days)) return false;
  }
  return true;
}

/** Build deterministic sample data (used only when no fetched data exists). */
export function buildSampleData(config, now = new Date()) {
  const login = config.github.username;
  const today = utcToIso(now);
  const todayUtc = isoToUtc(today);
  const dow = todayUtc.getUTCDay(); // 0 Sun
  // Sunday of the current week, then 52 weeks back = 53 columns.
  const currentSunday = addDays(today, -dow);
  const start = addDays(currentSunday, -52 * 7);
  const totalDays = 53 * 7;
  const todayIndex = dayDiff(start, today);

  const rnd = mulberry32(0x5a48494c); // "SAHIL"
  const streakStart = 192;
  const streakEnd = 215; // 24-day longest run, breaks added around it
  const currentLen = 5;
  const forcedZero = new Set([streakStart - 1, streakEnd + 1, todayIndex - currentLen - 1]);
  const days = [];
  for (let i = 0; i < totalDays; i++) {
    const date = addDays(start, i);
    if (i > todayIndex) {
      days.push({ date, count: 0, level: 0 });
      continue;
    }
    const weekday = isoToUtc(date).getUTCDay();
    let count = 0;
    const inLongest = i >= streakStart && i <= streakEnd;
    const inCurrent = i > todayIndex - currentLen && i <= todayIndex;
    if (inLongest || inCurrent) {
      count = 2 + Math.floor(rnd() * 5) + (weekday === 0 || weekday === 6 ? 1 : 0);
    } else if (!forcedZero.has(i)) {
      const wave = 0.5 + 0.5 * Math.sin(i / 23);
      const chance = weekday === 0 || weekday === 6 ? 0.48 : 0.82;
      if (rnd() < chance * (0.65 + 0.35 * wave)) {
        const base = weekday === 0 || weekday === 6 ? 1.2 : 2.6;
        count = Math.max(1, Math.round(base + rnd() * (2 + wave * 3)));
      }
    }
    const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 4 ? 2 : count <= 6 ? 3 : 4;
    days.push({ date, count, level });
  }
  const weeks = [];
  for (let w = 0; w < 53; w++) weeks.push({ days: days.slice(w * 7, w * 7 + 7) });

  return {
    schemaVersion: 1,
    source: 'sample',
    fetchedAt: null,
    login,
    stats: { commits: 742, pullRequests: 86, issues: 47, stars: 128, repos: 19, followers: 64 },
    calendar: { totalContributions: days.reduce((s, d) => s + d.count, 0), weeks },
    languages: [
      { name: 'JavaScript', size: 42000, color: '#F7DF1E' },
      { name: 'Python', size: 27000, color: '#3776AB' },
      { name: 'CSS', size: 13000, color: '#663399' },
      { name: 'TypeScript', size: 8000, color: '#3178C6' },
      { name: 'HTML', size: 6000, color: '#E34F26' },
      { name: 'Shell', size: 4000, color: '#4EAA25' },
    ],
    repositories: [],
  };
}

/** Load fetched data, or sample fallback. */
export async function loadData(config, now = new Date()) {
  try {
    await access(DATA_PATH);
    const raw = await readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (!validateData(parsed)) {
      console.warn('profile/data/github.json is not in the expected shape - using sample data.');
      return { data: buildSampleData(config, now), sample: true };
    }
    return { data: parsed, sample: parsed.source === 'sample' };
  } catch (err) {
    if (err?.code !== 'ENOENT') console.warn(`Could not read profile/data/github.json: ${err.message}`);
    return { data: buildSampleData(config, now), sample: true };
  }
}

export function calendarDays(calendar) {
  const out = [];
  for (const week of calendar.weeks) {
    for (const day of week.days) {
      if (day && typeof day.date === 'string') out.push(day);
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Current + longest streak and total contributions from the calendar. */
export function computeStreaks(calendar, todayIso) {
  const all = calendarDays(calendar);
  const days = all.filter((d) => d.date <= todayIso);
  const total = days.reduce((s, d) => s + (Number(d.count) || 0), 0);
  const range = { start: days[0]?.date ?? todayIso, end: days.at(-1)?.date ?? todayIso };
  const n = days.length;

  let current = { length: 0, start: null, end: null };
  if (n > 0) {
    let endIdx = -1;
    if ((days[n - 1].count || 0) > 0) endIdx = n - 1;
    else if (n > 1 && (days[n - 2].count || 0) > 0) endIdx = n - 2;
    if (endIdx >= 0) {
      let i = endIdx;
      while (i > 0 && (days[i - 1].count || 0) > 0) i--;
      current = { length: endIdx - i + 1, start: days[i].date, end: days[endIdx].date };
    }
  }

  let longest = { length: 0, start: null, end: null };
  let runStart = -1;
  for (let i = 0; i < n; i++) {
    const active = (days[i].count || 0) > 0;
    if (active && runStart === -1) runStart = i;
    if ((!active || i === n - 1) && runStart !== -1) {
      const runEnd = active ? i : i - 1;
      const length = runEnd - runStart + 1;
      if (length > longest.length) {
        longest = { length, start: days[runStart].date, end: days[runEnd].date };
      }
      runStart = -1;
    }
  }
  return { total, range, current, longest };
}

/** Language legend + 100 square allocation (largest remainder, each square 1%). */
export function buildLanguages(languages, maxItems = 6) {
  const valid = (languages || [])
    .filter((l) => l && Number(l.size) > 256)
    .map((l) => ({ name: String(l.name || 'Unknown'), size: Number(l.size) }))
    .sort((a, b) => b.size - a.size);
  if (valid.length === 0) return { items: [], squares: [], totalBytes: 0 };
  let groups = valid;
  if (valid.length > maxItems) {
    groups = valid.slice(0, maxItems - 1).map((g) => ({ ...g }));
    const rest = valid.slice(maxItems - 1);
    groups.push({ name: 'Other', size: rest.reduce((s, g) => s + g.size, 0) });
  }
  const totalBytes = groups.reduce((s, g) => s + g.size, 0);
  const raw = groups.map((g) => (g.size / totalBytes) * 100);
  const counts = raw.map((r) => Math.floor(r + 1e-12));
  let left = 100 - counts.reduce((s, c) => s + c, 0);
  const order = raw.map((r, i) => ({ i, frac: r - counts[i] })).sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; left > 0; k++, left--) counts[order[k % order.length].i] += 1;
  const items = groups
    .map((g, i) => ({ ...g, percent: counts[i], token: i }))
    .filter((g) => g.percent > 0);
  // If any zero-count group was dropped, its squares are zero so total stays 100.
  const squares = [];
  for (const item of items) {
    for (let k = 0; k < item.percent; k++) squares.push(item.token);
  }
  return { items, squares, totalBytes };
}

/** Log-scale tower height: 0 for 0, otherwise 1..maxBlocks. */
export function blocksFor(value, maxValue = 0, maxBlocks = 12) {
  const v = Number(value) || 0;
  if (v <= 0) return 0;
  const domain = Math.max(1000, Number(maxValue) || 0, v);
  const raw = (maxBlocks * Math.log10(v + 1)) / Math.log10(domain + 1);
  return Math.min(maxBlocks, Math.max(1, Math.ceil(raw - 1e-9)));
}

const fmt = new Intl.NumberFormat('en-US');
export const formatNumber = (v) => fmt.format(Math.round(Number(v) || 0));

/** Greedy word wrap for monospace text; ellipsizes when it overflows maxLines. */
export function wrapText(text, maxChars, maxLines) {
  const words = String(text).replace(/\s+/g, ' ').trim().split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (!line) {
      if (word.length <= maxChars) line = word;
      else {
        let w = word;
        while (w.length > maxChars) {
          lines.push(w.slice(0, maxChars));
          w = w.slice(maxChars);
        }
        line = w;
      }
    } else if (line.length + 1 + word.length <= maxChars) {
      line += ` ${word}`;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = kept[maxLines - 1].replace(/.{0,3}$/, '...');
  return kept;
}
