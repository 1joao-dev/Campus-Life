import { describe, expect, it } from 'vitest';
import { isoToScreen, roundToTile, screenToIso } from '../src/game/world/isometric';

describe('isometric coordinate helpers', () => {
  const origin = { x: 640, y: 110 };
  const tileWidth = 64;
  const tileHeight = 32;

  it('converts a grid tile to screen coordinates and back', () => {
    const original = { col: 7, row: 9 };
    const screen = isoToScreen(original, origin, tileWidth, tileHeight);
    const restored = roundToTile(screenToIso(screen, origin, tileWidth, tileHeight));
    expect(restored).toEqual(original);
  });

  it('rounds fractional coordinates to the nearest tile', () => {
    expect(roundToTile({ col: 4.49, row: 8.7 })).toEqual({ col: 4, row: 9 });
  });
});