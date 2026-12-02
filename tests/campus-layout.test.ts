import { describe, expect, it } from 'vitest';
import { isWalkableTile, PLAYER_START } from '../src/game/world/campus-layout';

describe('campus walkability', () => {
  it('allows the configured player start tile', () => {
    expect(isWalkableTile(PLAYER_START)).toBe(true);
  });

  it('blocks the academic building footprint', () => {
    expect(isWalkableTile({ col: 3, row: 6 })).toBe(false);
  });

  it('blocks trees and benches', () => {
    expect(isWalkableTile({ col: 1, row: 10 })).toBe(false);
    expect(isWalkableTile({ col: 11, row: 10 })).toBe(false);
  });

  it('rejects coordinates outside the map', () => {
    expect(isWalkableTile({ col: -1, row: 2 })).toBe(false);
    expect(isWalkableTile({ col: 18, row: 2 })).toBe(false);
    expect(isWalkableTile({ col: 2, row: 14 })).toBe(false);
  });
});