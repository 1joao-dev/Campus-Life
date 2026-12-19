import type { GridPoint } from './isometric';

export type HairStyle = 'curly' | 'long' | 'cap' | 'short' | 'bun' | 'buzz' | 'wavy' | 'braids';
export type ShirtStyle = 'hoodie' | 'coat' | 'tee' | 'varsity' | 'scrubs' | 'polo';
export type AvatarAccessory = 'glasses' | 'headphones' | 'none' | 'sunglasses' | 'earrings';
export type AvatarFacing = 'north' | 'east' | 'south' | 'west' | 'north-east' | 'south-east' | 'south-west' | 'north-west';
export const AVATAR_FACINGS: readonly AvatarFacing[] = ['south-east','east','north-east','north','north-west','west','south-west','south'];
export type AvatarColorKey = 'skin' | 'hair' | 'shirt' | 'pants' | 'accent';

export interface AvatarPalette {
  shirt: number;
  pants: number;
  hair: number;
  skin: number;
  accent: number;
  hairStyle: HairStyle;
  shirtStyle: ShirtStyle;
  accessory: AvatarAccessory;
  backpack: number;
}

export interface AvatarColorOption {
  label: string;
  value: number;
}

export const AVATAR_COLOR_OPTIONS: Record<AvatarColorKey, AvatarColorOption[]> = {
  skin: [
    { label: 'Pêssego', value: 0xc98763 },
    { label: 'Claro', value: 0xf0c9aa },
    { label: 'Dourado', value: 0xd49a75 },
    { label: 'Moreno', value: 0x9b6049 },
    { label: 'Retinto', value: 0x704633 }
  ],
  hair: [
    { label: 'Preto', value: 0x211d23 },
    { label: 'Chocolate', value: 0x30211d },
    { label: 'Castanho', value: 0x4a2d24 },
    { label: 'Caramelo', value: 0x9b6038 },
    { label: 'Loiro', value: 0xd7b46a }
  ],
  shirt: [
    { label: 'Rosa', value: 0xd5006d },
    { label: 'Ameixa', value: 0x8b0047 },
    { label: 'Azul', value: 0x315c73 },
    { label: 'Branco', value: 0xf3f3f3 },
    { label: 'Verde', value: 0x477e55 },
    { label: 'Preto', value: 0x33303d },
    { label: 'Lavanda', value: 0x9373b1 },
    { label: 'Terracota', value: 0xca754e },
    { label: 'Turquesa', value: 0x489c9c }
  ],
  pants: [
    { label: 'Marinho', value: 0x29384d },
    { label: 'Azul', value: 0x33465d },
    { label: 'Vinho', value: 0x56384b },
    { label: 'Cinza', value: 0x62616c },
    { label: 'Bege', value: 0x9e8b74 },
    { label: 'Preto', value: 0x262634 }
  ],
  accent: [
    { label: 'Branco', value: 0xf3f3f3 },
    { label: 'Rosa', value: 0xd5006d },
    { label: 'Dourado', value: 0xf0c76c },
    { label: 'Turquesa', value: 0x5fc2c0 }
  ]
};

export const HAIR_STYLE_OPTIONS: { label: string; value: HairStyle }[] = [
  { label: 'Curto', value: 'short' },
  { label: 'Cacheado', value: 'curly' },
  { label: 'Longo', value: 'long' },
  { label: 'Coque', value: 'bun' },
  { label: 'Boné', value: 'cap' },
  { label: 'Raspado', value: 'buzz' },
  { label: 'Ondulado', value: 'wavy' },
  { label: 'Tranças', value: 'braids' }
];

export const SHIRT_STYLE_OPTIONS: { label: string; value: ShirtStyle }[] = [
  { label: 'Moletom', value: 'hoodie' },
  { label: 'Camiseta', value: 'tee' },
  { label: 'Jaleco', value: 'coat' },
  { label: 'Jaqueta universitária', value: 'varsity' },
  { label: 'Roupa de laboratório', value: 'scrubs' },
  { label: 'Polo', value: 'polo' }
];

export const ACCESSORY_OPTIONS: { label: string; value: AvatarAccessory }[] = [
  { label: 'Sem acessório', value: 'none' },
  { label: 'Óculos', value: 'glasses' },
  { label: 'Fone de ouvido', value: 'headphones' },
  { label: 'Óculos de sol', value: 'sunglasses' },
  { label: 'Brincos', value: 'earrings' }
];

export const DEFAULT_AVATAR_PALETTE: AvatarPalette = {
  shirt: 0xd5006d,
  pants: 0x29384d,
  hair: 0x30211d,
  skin: 0xc98763,
  accent: 0xf3f3f3,
  hairStyle: 'short',
  shirtStyle: 'hoodie',
  accessory: 'none',
  backpack: 0x8b0047
};

const isOneOf = <T extends string>(value: unknown, options: readonly { value: T }[]): value is T =>
  typeof value === 'string' && options.some((option) => option.value === value);

const safeColor = (value: unknown, key: AvatarColorKey, fallback: number): number =>
  typeof value === 'number' && AVATAR_COLOR_OPTIONS[key].some((option) => option.value === value)
    ? value
    : fallback;

export function normalizeAvatarPalette(value: unknown): AvatarPalette {
  const candidate = typeof value === 'object' && value !== null
    ? value as Record<string, unknown>
    : {};
  const shirt = safeColor(candidate.shirt, 'shirt', DEFAULT_AVATAR_PALETTE.shirt);
  const accent = safeColor(candidate.accent, 'accent', DEFAULT_AVATAR_PALETTE.accent);

  return {
    shirt,
    pants: safeColor(candidate.pants, 'pants', DEFAULT_AVATAR_PALETTE.pants),
    hair: safeColor(candidate.hair, 'hair', DEFAULT_AVATAR_PALETTE.hair),
    skin: safeColor(candidate.skin, 'skin', DEFAULT_AVATAR_PALETTE.skin),
    accent,
    hairStyle: isOneOf(candidate.hairStyle, HAIR_STYLE_OPTIONS)
      ? candidate.hairStyle
      : DEFAULT_AVATAR_PALETTE.hairStyle,
    shirtStyle: isOneOf(candidate.shirtStyle, SHIRT_STYLE_OPTIONS)
      ? candidate.shirtStyle
      : DEFAULT_AVATAR_PALETTE.shirtStyle,
    accessory: isOneOf(candidate.accessory, ACCESSORY_OPTIONS)
      ? candidate.accessory
      : DEFAULT_AVATAR_PALETTE.accessory,
    backpack: safeColor(candidate.backpack, 'shirt', DEFAULT_AVATAR_PALETTE.backpack)
  };
}

export function getAvatarFacing(from: GridPoint, to: GridPoint): AvatarFacing {
  const columnDelta = to.col - from.col;
  const rowDelta = to.row - from.row;
  if (columnDelta !== 0 && rowDelta !== 0 && Math.min(Math.abs(columnDelta),Math.abs(rowDelta)) / Math.max(Math.abs(columnDelta),Math.abs(rowDelta)) >= .4) {
    if (rowDelta > 0) return columnDelta > 0 ? 'south-east' : 'south-west';
    return columnDelta > 0 ? 'north-east' : 'north-west';
  }
  if (Math.abs(columnDelta) >= Math.abs(rowDelta) && columnDelta !== 0) {
    return columnDelta > 0 ? 'east' : 'west';
  }
  return rowDelta > 0 ? 'south' : 'north';
}

export interface AvatarPreset {label:string;palette:AvatarPalette}
export const AVATAR_PRESETS:readonly AvatarPreset[]=[
  {label:'Campus',palette:{...DEFAULT_AVATAR_PALETTE,shirtStyle:'varsity',accent:0xf3f3f3}},
  {label:'Saúde',palette:{...DEFAULT_AVATAR_PALETTE,shirt:0xf3f3f3,shirtStyle:'coat',hairStyle:'bun',skin:0xd49a75,accessory:'glasses',accent:0xd5006d,backpack:0x315c73}},
  {label:'Tecnologia',palette:{...DEFAULT_AVATAR_PALETTE,shirt:0x315c73,shirtStyle:'hoodie',hairStyle:'curly',skin:0x9b6049,accessory:'headphones',accent:0x5fc2c0,backpack:0x33303d}},
  {label:'Esporte',palette:{...DEFAULT_AVATAR_PALETTE,shirt:0x477e55,shirtStyle:'polo',hairStyle:'cap',skin:0x704633,pants:0x62616c,accent:0xf0c76c,backpack:0x477e55}}
];
export function randomAvatar(random:()=>number=Math.random):AvatarPalette{
  const pick=<T>(values:readonly T[]):T=>values[Math.min(values.length-1,Math.floor(random()*values.length))]!;
  return normalizeAvatarPalette({
    skin:pick(AVATAR_COLOR_OPTIONS.skin).value,hair:pick(AVATAR_COLOR_OPTIONS.hair).value,
    shirt:pick(AVATAR_COLOR_OPTIONS.shirt).value,pants:pick(AVATAR_COLOR_OPTIONS.pants).value,
    accent:pick(AVATAR_COLOR_OPTIONS.accent).value,backpack:pick(AVATAR_COLOR_OPTIONS.shirt).value,
    hairStyle:pick(HAIR_STYLE_OPTIONS).value,shirtStyle:pick(SHIRT_STYLE_OPTIONS).value,accessory:pick(ACCESSORY_OPTIONS).value
  });
}
