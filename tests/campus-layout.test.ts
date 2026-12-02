import { describe, expect, it } from 'vitest';
import { CAMPUS_GRID, isWalkableTile, PLAYER_START } from '../src/game/world/campus-layout';

describe('campus walkability', () => {
  it('allows the configured player start tile', () => {
    expect(isWalkableTile(PLAYER_START)).toBe(true);
  });

  it('blocks the academic building footprint', () => {
    expect(isWalkableTile({ col: 3, row: 6 })).toBe(false);
    expect(isWalkableTile({ col: 18, row: 4 })).toBe(false);
    expect(isWalkableTile({ col: 4, row: 14 })).toBe(false);
  });

  it('blocks trees, benches and campus furniture', () => {
    expect(isWalkableTile({ col: 1, row: 8 })).toBe(false);
    expect(isWalkableTile({ col: 10, row: 11 })).toBe(false);
    expect(isWalkableTile({ col: 18, row: 9 })).toBe(false);
  });

  it('rejects coordinates outside the expanded map', () => {
    expect(isWalkableTile({ col: -1, row: 2 })).toBe(false);
    expect(isWalkableTile({ col: CAMPUS_GRID.columns, row: 2 })).toBe(false);
    expect(isWalkableTile({ col: 2, row: CAMPUS_GRID.rows })).toBe(false);
  });
});
