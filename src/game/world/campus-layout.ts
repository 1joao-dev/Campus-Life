import type { GridPoint } from './isometric';

export const CAMPUS_GRID = {
  columns: 16,
  rows: 12
} as const;

export const PLAYER_START: GridPoint = { col: 7, row: 9 };

const BLOCKED_TILES = new Set([
  '2,1', '3,1', '4,1',
  '4,3', '5,3', '4,4', '5,4',
  '8,3', '9,3', '8,4', '9,4',
  '11,4', '12,4',
  '1,5', '1,7',
  '14,5',
  '2,9', '13,9', '14,10',
  '6,8', '10,8'
]);

export function isWalkableTile(tile: GridPoint): boolean {
  if (!Number.isInteger(tile.col) || !Number.isInteger(tile.row)) {
    return false;
  }

  if (
    tile.col < 0 ||
    tile.row < 0 ||
    tile.col >= CAMPUS_GRID.columns ||
    tile.row >= CAMPUS_GRID.rows
  ) {
    return false;
  }

  return !BLOCKED_TILES.has(tile.col + ',' + tile.row);
}
