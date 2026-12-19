import { describe, expect, it } from 'vitest';
import {
  DEFAULT_AVATAR_PALETTE,
  getAvatarFacing,
  normalizeAvatarPalette
} from '../src/game/world/avatar';

describe('avatar customization', () => {
  it('uses the default look when there is no saved appearance', () => {
    expect(normalizeAvatarPalette(null)).toEqual(DEFAULT_AVATAR_PALETTE);
  });

  it('keeps supported appearance choices', () => {
    const palette = normalizeAvatarPalette({
      shirt: 0x315c73, pants: 0x56384b, hair: 0xd7b46a,
      skin: 0x704633, accent: 0x5fc2c0,
      hairStyle: 'bun', shirtStyle: 'coat', accessory: 'glasses'
    });
    expect(palette).toMatchObject({
      shirt: 0x315c73, pants: 0x56384b, hair: 0xd7b46a,
      skin: 0x704633, accent: 0x5fc2c0,
      hairStyle: 'bun', shirtStyle: 'coat', accessory: 'glasses'
    });
  });

  it('rejects unsupported colors and styles', () => {
    const palette = normalizeAvatarPalette({
      shirt: 0xffffff, hairStyle: 'dragon',
      shirtStyle: 'armor', accessory: 'sword'
    });
    expect(palette.shirt).toBe(DEFAULT_AVATAR_PALETTE.shirt);
    expect(palette.hairStyle).toBe(DEFAULT_AVATAR_PALETTE.hairStyle);
    expect(palette.shirtStyle).toBe(DEFAULT_AVATAR_PALETTE.shirtStyle);
    expect(palette.accessory).toBe(DEFAULT_AVATAR_PALETTE.accessory);
  });
});

describe('avatar direction', () => {
  it('maps the four isometric movement axes to a facing direction', () => {
    const center = { col: 8, row: 8 };
    expect(getAvatarFacing(center, { col: 9, row: 8 })).toBe('east');
    expect(getAvatarFacing(center, { col: 7, row: 8 })).toBe('west');
    expect(getAvatarFacing(center, { col: 8, row: 9 })).toBe('south');
    expect(getAvatarFacing(center, { col: 8, row: 7 })).toBe('north');
  });
});

it('maps diagonal paths to four additional facing directions',()=>{
  const start={col:8,row:8};
  expect(getAvatarFacing(start,{col:9,row:9})).toBe('south-east');
  expect(getAvatarFacing(start,{col:9,row:7})).toBe('north-east');
  expect(getAvatarFacing(start,{col:7,row:9})).toBe('south-west');
  expect(getAvatarFacing(start,{col:7,row:7})).toBe('north-west');
});
