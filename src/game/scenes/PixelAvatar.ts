import Phaser from 'phaser';
import type { AvatarPalette } from '../world/avatar';

const OUTLINE = 0x241a2a;
const SHOE = 0x25212c;

function shade(color: number, amount: number): number {
  const red = Math.max(0, Math.min(255, ((color >> 16) & 0xff) + amount));
  const green = Math.max(0, Math.min(255, ((color >> 8) & 0xff) + amount));
  const blue = Math.max(0, Math.min(255, (color & 0xff) + amount));
  return (red << 16) | (green << 8) | blue;
}

/**
 * Desenha um avatar pixel art diretamente no Phaser.
 * Assim o personagem não depende de um atlas externo para aparecer.
 */
export function createPixelAvatar(
  scene: Phaser.Scene,
  palette: AvatarPalette
): Phaser.GameObjects.Container {
  const avatar = scene.add.container(0, 0);

  const block = (x: number, y: number, width: number, height: number, color: number) => {
    const part = scene.add.rectangle(x, y, width, height, color);
    avatar.add(part);
    return part;
  };

  const outlined = (
    x: number,
    y: number,
    width: number,
    height: number,
    color: number,
    stroke = OUTLINE
  ) => {
    const part = scene.add.rectangle(x, y, width, height, color)
      .setStrokeStyle(1, stroke, 1);
    avatar.add(part);
    return part;
  };

  const shirtShadow = shade(palette.shirt, -34);
  const shirtHighlight = shade(palette.shirt, 28);
  const pantsShadow = shade(palette.pants, -28);
  const hairShadow = shade(palette.hair, -22);
  const skinShadow = shade(palette.skin, -24);

  // Cabelo de trás e mochila ficam atrás do corpo.
  if (palette.hairStyle === 'long') {
    outlined(-11, -75, 7, 30, palette.hair);
    outlined(11, -75, 7, 30, palette.hair);
    block(-11, -66, 4, 17, hairShadow);
    block(11, -66, 4, 17, hairShadow);
  }

  if (palette.backpack) {
    outlined(-17, -43, 11, 23, palette.backpack);
    block(-17, -50, 7, 3, shade(palette.backpack, 35));
    block(-17, -35, 7, 2, shade(palette.backpack, -24));
  }

  // Pernas, barras e tênis.
  outlined(-7, -17, 11, 24, palette.pants);
  outlined(7, -17, 11, 24, palette.pants);
  block(-7, -17, 3, 17, pantsShadow);
  block(7, -17, 3, 17, pantsShadow);
  outlined(-7, -4, 14, 7, SHOE);
  outlined(7, -4, 14, 7, SHOE);
  block(-7, -5, 7, 2, 0x77717c);
  block(7, -5, 7, 2, 0x77717c);

  // Mochila, braços e tronco.
  outlined(-18, -43, 8, 23, palette.shirt);
  outlined(18, -43, 8, 23, palette.shirt);
  block(-18, -34, 6, 8, palette.skin);
  block(18, -34, 6, 8, palette.skin);
  outlined(0, -45, 29, 33, palette.shirt);
  block(-10, -46, 3, 25, shirtShadow);
  block(10, -46, 3, 25, shirtHighlight);

  if (palette.shirtStyle === 'hoodie') {
    outlined(0, -61, 17, 8, shirtShadow);
    block(-4, -61, 2, 8, palette.accent);
    block(4, -61, 2, 8, palette.accent);
    outlined(0, -35, 13, 7, shirtShadow);
    block(-3, -35, 2, 3, palette.accent);
    block(3, -35, 2, 3, palette.accent);
  } else if (palette.shirtStyle === 'coat') {
    block(0, -44, 5, 29, 0xf3f3f3);
    block(-5, -56, 5, 8, shade(palette.shirt, 22));
    block(5, -56, 5, 8, shade(palette.shirt, 22));
    block(0, -42, 2, 3, palette.accent);
    block(0, -34, 2, 3, palette.accent);
  } else {
    block(0, -59, 9, 3, palette.accent);
  }

  // Pescoço, orelhas e rosto.
  outlined(0, -66, 9, 8, palette.skin);
  outlined(-13, -80, 5, 9, skinShadow);
  outlined(13, -80, 5, 9, skinShadow);
  outlined(0, -81, 25, 25, palette.skin);
  block(-9, -83, 3, 8, shade(palette.skin, 18));
  block(9, -83, 3, 8, skinShadow);
  block(-5, -80, 2, 3, OUTLINE);
  block(5, -80, 2, 3, OUTLINE);
  block(0, -74, 2, 3, skinShadow);
  block(0, -70, 5, 2, 0x713f43);

  // Penteados em blocos para manter o acabamento pixel art.
  switch (palette.hairStyle) {
    case 'curly':
      outlined(-9, -94, 10, 8, palette.hair);
      outlined(0, -97, 10, 9, palette.hair);
      outlined(9, -93, 9, 8, palette.hair);
      outlined(-12, -86, 6, 9, palette.hair);
      block(-4, -98, 4, 3, shade(palette.hair, 28));
      block(5, -99, 4, 3, shade(palette.hair, 28));
      break;
    case 'long':
      outlined(0, -94, 25, 8, palette.hair);
      outlined(-10, -87, 6, 11, palette.hair);
      outlined(10, -87, 6, 11, palette.hair);
      block(0, -97, 11, 3, shade(palette.hair, 25));
      break;
    case 'bun':
      outlined(0, -99, 12, 10, palette.hair);
      outlined(0, -92, 24, 8, palette.hair);
      outlined(-11, -85, 5, 8, palette.hair);
      block(0, -102, 5, 3, shade(palette.hair, 25));
      break;
    case 'cap':
      outlined(0, -94, 25, 9, palette.hair);
      outlined(3, -89, 29, 4, palette.accent);
      block(0, -97, 9, 3, shade(palette.hair, 24));
      break;
    case 'short':
      outlined(0, -94, 24, 8, palette.hair);
      outlined(-10, -87, 5, 7, palette.hair);
      block(-4, -97, 8, 3, shade(palette.hair, 25));
      break;
  }

  // Acessórios e pequenos detalhes do rosto/roupa.
  if (palette.accessory === 'glasses') {
    const leftLens = scene.add.rectangle(-5, -79, 9, 7, 0x000000, 0)
      .setStrokeStyle(1, OUTLINE, 1);
    const rightLens = scene.add.rectangle(5, -79, 9, 7, 0x000000, 0)
      .setStrokeStyle(1, OUTLINE, 1);
    avatar.add([leftLens, rightLens]);
    block(0, -79, 3, 1, OUTLINE);
  } else if (palette.accessory === 'headphones') {
    outlined(-15, -80, 5, 13, OUTLINE);
    outlined(15, -80, 5, 13, OUTLINE);
    block(0, -95, 19, 3, OUTLINE);
    block(-15, -80, 3, 7, palette.accent);
    block(15, -80, 3, 7, palette.accent);
  }

  // Identificação universitária.
  outlined(10, -49, 7, 10, 0xf3f3f3, 0x514353);
  block(10, -51, 3, 2, palette.accent);
  block(10, -47, 4, 1, 0x8b8790);

  return avatar;
}
