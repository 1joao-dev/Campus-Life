import { describe, expect, it } from 'vitest';
import { CAMPUS_GRID, isWalkableTile, PLAYER_START } from '../src/game/world/campus-layout';

describe('campus walkability', () => {
  it('allows the configured player start tile', () => {
    expect(isWalkableTile(PLAYER_START)).toBe(true);
  });

  it('blocks furniture footprints', () => {
    expect(isWalkableTile({ col: 3, row: 1 })).toBe(false);
    expect(isWalkableTile({ col: 4, row: 3 })).toBe(false);
    expect(isWalkableTile({ col: 14, row: 5 })).toBe(false);
  });

  it('blocks shelves, plants and benches', () => {
    expect(isWalkableTile({ col: 1, row: 5 })).toBe(false);
    expect(isWalkableTile({ col: 2, row: 9 })).toBe(false);
    expect(isWalkableTile({ col: 6, row: 8 })).toBe(false);
  });

  it('rejects coordinates outside the room', () => {
    expect(isWalkableTile({ col: -1, row: 2 })).toBe(false);
    expect(isWalkableTile({ col: CAMPUS_GRID.columns, row: 2 })).toBe(false);
    expect(isWalkableTile({ col: 2, row: CAMPUS_GRID.rows })).toBe(false);
  });
});
