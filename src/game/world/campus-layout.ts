import type { GridPoint } from './isometric';

export const CAMPUS_GRID = {
  columns: 22,
  rows: 16
} as const;

export const PLAYER_START: GridPoint = { col: 10, row: 13 };

const BLOCKED_TILES = new Set([
  // Bancos, palmeiras e postes do pátio da arte de referência.
  '8,10', '18,5', '2,14',
  '3,9', '19,10',
  '5,13', '16,12',
  '1,7', '20,7'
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
