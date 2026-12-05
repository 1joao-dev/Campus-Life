import { describe, expect, it } from 'vitest';
import { CAMPUS_GRID, isWalkableTile, PLAYER_START } from '../src/game/world/campus-layout';

describe('campus walkability', () => {
  it('allows the configured player start tile', () => {
    expect(isWalkableTile(PLAYER_START)).toBe(true);
  });

  it('blocks the main campus building footprint', () => {
    expect(isWalkableTile({ col: 6, row: 0 })).toBe(false);
    expect(isWalkableTile({ col: 11, row: 3 })).toBe(false);
    expect(isWalkableTile({ col: 16, row: 4 })).toBe(false);
  });

  it('blocks the illustrated campus landscaping and furniture', () => {
    expect(isWalkableTile({ col: 3, row: 13 })).toBe(false);
    expect(isWalkableTile({ col: 15, row: 2 })).toBe(false);
    expect(isWalkableTile({ col: 9, row: 14 })).toBe(false);
    expect(isWalkableTile({ col: 17, row: 13 })).toBe(false);
    expect(isWalkableTile({ col: 17, row: 4 })).toBe(false);
  });

  it('blocks the illustrated lamp posts and campus signs', () => {
    expect(isWalkableTile({ col: 6, row: 9 })).toBe(false);
    expect(isWalkableTile({ col: 19, row: 8 })).toBe(false);
    expect(isWalkableTile({ col: 6, row: 12 })).toBe(false);
    expect(isWalkableTile({ col: 21, row: 10 })).toBe(false);
  });

  it('keeps bench seating tiles accessible', () => {
    expect(isWalkableTile({ col: 8, row: 14 })).toBe(true);
    expect(isWalkableTile({ col: 17, row: 12 })).toBe(true);
    expect(isWalkableTile({ col: 18, row: 4 })).toBe(true);
  });

  it('allows the paved social plaza', () => {
    expect(isWalkableTile({ col: 10, row: 11 })).toBe(true);
    expect(isWalkableTile({ col: 13, row: 13 })).toBe(true);
  });

  it('rejects coordinates outside the campus map', () => {
    expect(isWalkableTile({ col: -1, row: 2 })).toBe(false);
    expect(isWalkableTile({ col: CAMPUS_GRID.columns, row: 2 })).toBe(false);
    expect(isWalkableTile({ col: 2, row: CAMPUS_GRID.rows })).toBe(false);
  });
});
