// simple-icons lookup + the hand-drawn fallback line icons.
import * as simpleIcons from 'simple-icons';

/** Draw a simple line icon in a 24x24 box when simple-icons has no logo. */
export const LINE_ICONS = {
  arrow: (stroke) => `
    <g fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="miter">
      <rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/>
      <path d="M8.5 15.5 L15.5 8.5 M9 8.5 H15.5 V15"/>
    </g>`,
  folder: (stroke) => `
    <g fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="miter">
      <path d="M3.5 6.5 H9 L11.2 9 H20.5 V18.5 H3.5 Z"/>
      <path d="M3.5 12.5 H20.5"/>
    </g>`,
  square: (stroke) => `
    <g fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="square">
      <rect x="4" y="4" width="7" height="7"/>
      <rect x="13" y="4" width="7" height="7"/>
      <rect x="4" y="13" width="7" height="7"/>
      <rect x="13" y="13" width="7" height="7"/>
    </g>`,
};

/**
 * @param {string} key  simple-icons export name (e.g. "siReact") or "line:folder".
 * @param {string} bg   surface the icon sits on (chooses line-icon ink).
 */
export function resolveIcon(key, bg = '#FFFFFF') {
  if (key && key.startsWith('line:')) {
    const name = key.slice(5);
    const draw = LINE_ICONS[name] || LINE_ICONS.square;
    return { kind: 'line', svg: draw(bg), title: name, hex: null };
  }
  const icon = key ? simpleIcons[key] : undefined;
  if (icon && icon.path) {
    return { kind: 'simple', path: icon.path, title: icon.title, hex: `#${icon.hex}` };
  }
  return { kind: 'line', svg: LINE_ICONS.square(bg), title: key || 'icon', hex: null };
}

export function hasIcon(key) {
  return Boolean(key && simpleIcons[key]?.path);
}
