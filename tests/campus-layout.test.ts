import { describe, expect, it } from 'vitest';
import { findPath } from '../src/game/world/pathfinding';
import { CAMPUS_BENCHES, CAMPUS_GRID, CAMPUS_PROPS, isWalkableTile, PLAYER_START } from '../src/game/world/campus-layout';

describe('campus walkability', () => {
  it('allows the configured player start tile', () => {
    expect(isWalkableTile(PLAYER_START)).toBe(true);
  });

  it('blocks the main campus building footprint', () => {
    expect(isWalkableTile({ col: 6, row: 0 })).toBe(false);
    expect(isWalkableTile({ col: 11, row: 3 })).toBe(false);
    expect(isWalkableTile({ col: 16, row: 4 })).toBe(false);
  });

  it('blocks the illustrated courtyard furniture', () => {
    expect(isWalkableTile({ col: 8, row: 10 })).toBe(false);
    expect(isWalkableTile({ col: 18, row: 5 })).toBe(false);
    expect(isWalkableTile({ col: 2, row: 14 })).toBe(false);
  });

  it('blocks the illustrated trees and lamp posts', () => {
    expect(isWalkableTile({ col: 3, row: 9 })).toBe(false);
    expect(isWalkableTile({ col: 19, row: 10 })).toBe(false);
    expect(isWalkableTile({ col: 5, row: 13 })).toBe(false);
    expect(isWalkableTile({ col: 16, row: 12 })).toBe(false);
    expect(isWalkableTile({ col: 1, row: 7 })).toBe(false);
    expect(isWalkableTile({ col: 20, row: 7 })).toBe(false);
  });

  it('keeps bench seating tiles accessible', () => {
    expect(isWalkableTile({ col: 8, row: 11 })).toBe(true);
    expect(isWalkableTile({ col: 18, row: 6 })).toBe(true);
    expect(isWalkableTile({ col: 3, row: 14 })).toBe(true);
  });

  it('allows the paved social plaza', () => {
    expect(isWalkableTile({ col: 10, row: 11 })).toBe(true);
    expect(isWalkableTile({ col: 13, row: 13 })).toBe(true);
  });

  it('blocks every visible prop and keeps all seating reachable', () => {
    for (const prop of Object.values(CAMPUS_PROPS).flat()) expect(isWalkableTile(prop)).toBe(false);
    for (const bench of CAMPUS_BENCHES) {
      expect(isWalkableTile(bench.tile)).toBe(false);
      expect(isWalkableTile(bench.seatTile)).toBe(true);
      expect(findPath(PLAYER_START, bench.seatTile, isWalkableTile)).not.toBeNull();
    }
  });

  it('rejects coordinates outside the campus map', () => {
    expect(isWalkableTile({ col: -1, row: 2 })).toBe(false);
    expect(isWalkableTile({ col: CAMPUS_GRID.columns, row: 2 })).toBe(false);
    expect(isWalkableTile({ col: 2, row: CAMPUS_GRID.rows })).toBe(false);
  });
});
