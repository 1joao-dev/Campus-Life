import type { GridPoint } from './isometric';

export const CAMPUS_GRID = {
  columns: 22,
  rows: 16
} as const;

export const PLAYER_START: GridPoint = { col: 10, row: 13 };

const BLOCKED_TILES = new Set([
  '2,7', '19,7', '3,13', '18,13',
  '1,5', '2,5', '18,5', '19,5',
  '1,11', '2,11', '18,11', '19,11',
  '5,10', '15,10', '8,12',
  '4,7', '17,7',
  '3,8', '18,8',
  '5,6', '16,6', '6,12', '15,13',
  '20,5', '20,11', '4,6', '17,6', '10,8', '13,8'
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

  const insideMainBuilding =
    tile.col >= 6 &&
    tile.col <= 16 &&
    tile.row >= 0 &&
    tile.row <= 4;

  return !insideMainBuilding && !BLOCKED_TILES.has(tile.col + ',' + tile.row);
}
