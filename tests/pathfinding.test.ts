import { describe, expect, it } from 'vitest';
import { findPath } from '../src/game/world/pathfinding';

const canWalk = (tile: { col: number; row: number }): boolean =>
  tile.col >= 0 &&
  tile.col < 5 &&
  tile.row >= 0 &&
  tile.row < 5 &&
  !(tile.col === 2 && tile.row === 1);

describe('grid pathfinding', () => {
  it('finds a valid route around blocked tiles', () => {
    const start = { col: 2, row: 0 };
    const goal = { col: 2, row: 2 };
    const path = findPath(start, goal, canWalk);

    expect(path).not.toBeNull();
    expect(path).toContainEqual(goal);
    expect(path).not.toContainEqual({ col: 2, row: 1 });

    for (const tile of path ?? []) {
      expect(canWalk(tile)).toBe(true);
    }
  });

  it('returns an empty path when start and destination are equal', () => {
    expect(findPath({ col: 1, row: 1 }, { col: 1, row: 1 }, canWalk)).toEqual([]);
  });

  it('returns null when the destination is blocked', () => {
    expect(findPath({ col: 1, row: 1 }, { col: 2, row: 1 }, canWalk)).toBeNull();
  });

  it('returns null when no route exists', () => {
    const enclosed = (tile: { col: number; row: number }): boolean =>
      tile.col === 0 && tile.row === 0;
    expect(findPath({ col: 0, row: 0 }, { col: 3, row: 3 }, enclosed)).toBeNull();
  });
});