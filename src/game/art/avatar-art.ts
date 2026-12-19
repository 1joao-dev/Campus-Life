import type { AvatarFacing, AvatarPalette } from '../world/avatar';

export type AvatarPose = 'idle' | 'stride-a' | 'stride-b' | 'seated';
export const AVATAR_PIXEL_WIDTH = 32;
export const AVATAR_PIXEL_HEIGHT = 52;

function shade(color: number, factor: number): string {
  const channel = (shift: number): number => Math.min(255, Math.round(((color >> shift) & 255) * factor));
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
}

/** Original Campus Life student art. All parts use a shared, crisp pixel grid. */
export function drawAvatarCanvas(palette: AvatarPalette, facing: AvatarFacing = 'east', pose: AvatarPose = 'idle'): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_PIXEL_WIDTH;
  canvas.height = AVATAR_PIXEL_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;
  const outline = '#29202c';
  const skin = shade(palette.skin, 1);
  const skinShadow = shade(palette.skin, .77);
  const skinLight = shade(palette.skin, 1.16);
  const hair = shade(palette.hair, 1);
  const hairLight = shade(palette.hair, 1.55);
  const shirt = shade(palette.shirt, 1);
  const shirtShadow = shade(palette.shirt, .69);
  const shirtLight = shade(palette.shirt, 1.21);
  const pants = shade(palette.pants, 1);
  const pantLight = shade(palette.pants, 1.23);
  const accent = shade(palette.accent, 1);
  const backpack = shade(palette.backpack, 1);
  const back = facing === 'west' || facing === 'north';
  if (facing === 'south' || facing === 'west') { ctx.translate(32, 0); ctx.scale(-1, 1); }
  const seated = pose === 'seated';
  if (seated) ctx.translate(0, 5);
  const step = pose === 'stride-a' ? 1 : pose === 'stride-b' ? -1 : 0;
  const rect = (x: number, y: number, w: number, h: number, color: string): void => {
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  };
  const block = (x: number, y: number, w: number, h: number, color: string, edge = outline): void => {
    rect(x, y, w, h, edge); rect(x + 1, y + 1, w - 2, h - 2, color);
  };
  // Far arm, shoe and leg sit behind the body.
  block(7, 28 - step, 6, 12, shirtShadow);
  block(7, 36 - step, 5, 5, skinShadow);
  if (seated) {
    block(10, 37, 10, 7, pants); block(17, 40, 9, 5, outline); rect(18, 41, 6, 2, '#f4eee5');
  } else {
    block(11 - step, 38, 7, 10 - step, pants); rect(12 - step, 40, 2, 5, pantLight);
    block(10 - step, 46 - step, 9, 5, '#33333b'); rect(11 - step, 48 - step, 7, 1, '#e2e4e5');
    block(18 + step, 38, 8, 11 + step, pants); rect(19 + step, 40, 2, 6, pantLight);
    block(18 + step, 47 + step, 10, 5 - Math.max(0, step), '#36343e'); rect(19 + step, 49 + step, 8, 1, '#f2eee9');
  }
  // Backpack and jacket volume.
  block(back ? 17 : 7, 25, back ? 12 : 10, 15, backpack);
  rect(back ? 19 : 9, 27, 3, 9, shade(palette.backpack, 1.3));
  block(11, 25, 14, 16, shirt);
  rect(12, 27, 3, 12, shirtLight); rect(22, 27, 2, 12, shirtShadow);
  rect(15, 25, 6, 3, skinShadow);
  if (back) {
    block(12, 27, 13, 12, backpack);
    rect(15, 29, 7, 2, shade(palette.backpack, 1.35)); rect(16, 35, 5, 2, accent);
  } else if (palette.shirtStyle === 'coat') {
    rect(16, 28, 3, 12, accent); rect(14, 28, 2, 5, shirtShadow);
    rect(20, 29, 2, 4, '#f5f0e2'); rect(21, 34, 3, 2, shirtShadow);
  } else if (palette.shirtStyle === 'hoodie') {
    rect(15, 27, 6, 3, shirtShadow); rect(16, 30, 1, 4, accent); rect(20, 30, 1, 4, accent);
    rect(15, 36, 6, 3, shirtShadow);
  } else {
    rect(15, 27, 6, 2, shirtShadow); rect(20, 31, 2, 3, accent);
  }
  block(23, 28 + step, 7, 11, shirtShadow); rect(24, 29 + step, 3, 5, shirt);
  block(24, 36 + step, 5, 6, skin); rect(25, 37 + step, 1, 3, skinLight);
  // Head, shaded from above and the left; a distinct angular student silhouette.
  if (palette.hairStyle === 'long') {
    block(7, 7, 7, 22, hair); block(22, 8, 6, 21, hair); rect(9, 11, 2, 14, hairLight);
  }
  if (palette.hairStyle === 'bun') { block(10, 1, 11, 8, hair); rect(12, 2, 6, 2, hairLight); }
  rect(11, 5, 13, 2, outline); rect(8, 7, 19, 14, outline); rect(10, 21, 15, 4, outline);
  rect(11, 7, 13, 3, skinShadow); rect(9, 10, 17, 11, skin); rect(11, 21, 13, 3, skin);
  rect(10, 11, 4, 9, skinShadow); rect(14, 10, 8, 3, skinLight);
  rect(25, 15, 2, 5, skinShadow); rect(23, 22, 1, 1, skinShadow);
  rect(10, 6, 15, 4, hair); rect(8, 9, 5, 7, hair); rect(12, 6, 10, 2, hairLight);
  if (back) {
    rect(10, 9, 16, 12, hair); rect(12, 21, 12, 2, hair); rect(13, 9, 3, 8, hairLight);
    rect(23, 12, 2, 9, shade(palette.hair, .65));
  } else {
    rect(15, 14, 2, 3, outline); rect(23, 14, 2, 3, outline);
    rect(15, 13, 3, 1, hair); rect(22, 13, 3, 1, hair);
    rect(20, 17, 2, 2, skinShadow); rect(19, 21, 4, 1, '#864349');
    rect(13, 18, 2, 1, skinLight);
  }
  switch (palette.hairStyle) {
    case 'curly':
      for (const [x, y] of [[8, 6], [12, 4], [17, 3], [22, 5], [25, 8], [7, 10], [11, 9]] as const) {
        block(x, y, 6, 6, hair); rect(x + 1, y + 1, 3, 2, hairLight);
      } break;
    case 'cap':
      block(8, 4, 19, 7, shirt); rect(10, 5, 11, 2, shirtLight); rect(20, 6, 3, 3, accent);
      if (!back) { rect(22, 10, 9, 3, outline); rect(22, 10, 7, 1, shirtLight); } break;
    case 'short': rect(14, 9, 6, 3, hair); rect(21, 8, 4, 2, hair); break;
    case 'long': rect(11, 9, 5, 4, hair); break;
    case 'bun': rect(12, 9, 5, 3, hair); break;
  }
  if (palette.accessory === 'glasses' && !back) {
    rect(13, 13, 6, 1, outline); rect(13, 14, 1, 4, outline); rect(18, 14, 1, 4, outline); rect(13, 18, 6, 1, outline);
    rect(21, 13, 6, 1, outline); rect(21, 14, 1, 4, outline); rect(26, 14, 1, 4, outline); rect(21, 18, 6, 1, outline);
    rect(19, 15, 2, 1, outline); rect(14, 14, 3, 1, '#b9e6ec');
  } else if (palette.accessory === 'headphones') {
    rect(8, 7, 3, 10, outline); rect(9, 5, 17, 2, outline); rect(26, 7, 2, 10, outline);
    block(7, 13, 5, 8, accent); block(25, 13, 5, 8, accent);
  }
  return canvas;
}
