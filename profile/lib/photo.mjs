// Read the portrait with sharp, crop it to the face and boil it down to a
// square grid of 0 (plain background) or 1..7 (accent shade, light -> deep).
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from './data.mjs';

export async function readPhotoGrid(cropConfig, photoRel = 'profile/assets/avatar.jpg') {
  const { left, top, width, height, grid = 40 } = cropConfig;
  const file = path.resolve(ROOT, photoRel);
  const { data, info } = await sharp(file)
    .extract({ left, top, width, height })
    .resize(grid, grid, { fit: 'fill', kernel: 'lanczos3' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const ch = info.channels;

  const cell = (x, y) => {
    const i = (y * grid + x) * ch;
    return [data[i], data[i + 1], data[i + 2]];
  };

  // Estimate the plain backdrop from the 2x2 cells in each corner.
  const corners = [];
  for (const [cx, cy] of [[0, 0], [grid - 2, 0], [0, grid - 2], [grid - 2, grid - 2]]) {
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) corners.push(cell(cx + dx, cy + dy));
  }
  const bg = [0, 1, 2].map((k) => corners.reduce((s, c) => s + c[k], 0) / corners.length);
  const bgLum = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];

  const cells = [];
  let filled = 0;
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const [r, g, b] = cell(x, y);
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      const dist = Math.hypot(r - bg[0], g - bg[1], b - bg[2]) / Math.sqrt(3);
      const empty = (dist < 27 && sat < 0.13) || (lum > bgLum - 8 && sat < 0.07);
      if (empty) {
        cells.push({ x, y, shade: 0 });
        continue;
      }
      filled++;
      const darkness = Math.max(0, Math.min(1, (bgLum - lum) / Math.max(60, bgLum - 28)));
      const stretched = Math.max(0, Math.min(1, (darkness - 0.055) / (0.9 - 0.055)));
      const shade = Math.max(1, Math.min(7, Math.ceil(stretched * 7 - 1e-9)));
      cells.push({ x, y, shade });
    }
  }
  return { grid, cells, filled, bg };
}
