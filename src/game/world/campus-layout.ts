import type { GridPoint } from './isometric';

export const CAMPUS_GRID = {
  columns: 22,
  rows: 16
} as const;

export const PLAYER_START: GridPoint = { col: 10, row: 13 };

const BLOCKED_TILES = new Set([
  // Obstáculos visibles na praça ilustrada: bancos, postes, placas e palmeiras.
  '9,14', '17,13', '17,4',
  '6,9', '19,8',
  '6,12', '21,10',
  '3,13', '15,2'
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
