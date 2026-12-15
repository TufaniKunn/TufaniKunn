// Palette, colour maths and brand tokens shared by every card.

export const BASE = {
  light: {
    mode: 'light',
    bg: '#F2F8FE',
    border: '#CFE2F4',
    text: '#0B2136',
    muted: '#4F6B86',
    levels: ['#DCEAF7', '#B5D8F5', '#7BB9EC', '#2B87DE', '#135EA9'],
    // 7 accent shades, pale -> deep, for the photo portrait.
    face: ['#B5D8F5', '#9CCBF2', '#7FBDF0', '#57A8EC', '#2E8AE2', '#1C6DC8', '#0F4B8F'],
    // Six distinguishable language fills, light -> high contrast order.
    lang: ['#2B87DE', '#135EA9', '#7BB9EC', '#B5D8F5', '#4F6B86', '#57A8EC'],
    chipText: '#135EA9',
    onAccent: '#F5FAFF',
  },
  dark: {
    mode: 'dark',
    bg: '#0A1320',
    border: '#1C2E46',
    text: '#F2F8FE',
    muted: '#8FA7C2',
    levels: ['#111E2F', '#17395F', '#1C5CA6', '#2F8EE8', '#74BDFF'],
    // Natural-luminance ramp for dark mode (same order as light): face
    // highlights glow pale ice and hair/shadows stay deep blue against the dark card.
    face: ['#EAF6FF', '#C4E5FF', '#97D1FF', '#68BAFC', '#3C98EA', '#246FBF', '#163F72'],
    lang: ['#74BDFF', '#1C5CA6', '#A8D8FF', '#17395F', '#8FA7C2', '#2F8EE8'],
    chipText: '#CFE7FF',
    onAccent: '#0A1320',
  },
};

export function themeFor(mode) {
  const t = BASE[mode];
  const c = t.levels;
  return {
    ...t,
    accent: mode === 'light' ? c[3] : c[4],
    accentDeep: mode === 'light' ? c[4] : c[2],
    accentSoft: c[2],
    accentPale: c[1],
    empty: c[0],
  };
}

export function hexToRgb(hex) {
  const h = String(hex).replace('#', '');
  const full = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
}

export function rgbToHex(rgb) {
  return '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function mix(hexA, hexB, amount) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(a.map((v, i) => v + (b[i] - v) * amount));
}

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** Pick white or near-black for a logo mark sitting on a brand-coloured well. */
export function iconOn(bg) {
  return contrast('#FFFFFF', bg) >= 2.2 ? '#FFFFFF' : '#0B1622';
}

/** Nudge a brand colour until it is legible on the card surface. */
export function readableOn(brand, bg, min = 2.6) {
  if (contrast(brand, bg) >= min) return brand;
  const toward = luminance(bg) < 0.4 ? '#FFFFFF' : '#0B2136';
  for (let i = 1; i <= 20; i++) {
    const c = mix(brand, toward, i / 20);
    if (contrast(c, bg) >= min) return c;
  }
  return toward;
}
