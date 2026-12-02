import type { GridPoint } from './isometric';

export const CAMPUS_GRID = {
  columns: 24,
  rows: 18
} as const;

export const PLAYER_START: GridPoint = { col: 12, row: 10 };

const BUILDING_FOOTPRINTS = [
  { left: 2, top: 2, right: 9, bottom: 7 },
  { left: 16, top: 2, right: 22, bottom: 7 },
  { left: 2, top: 12, right: 8, bottom: 17 },
  { left: 17, top: 12, right: 23, bottom: 17 }
] as const;

const BLOCKED_TILES = new Set([
  '1,8',
  '8,3',
  '14,3',
  '22,8',
  '8,15',
  '14,15',
  '22,11',
  '9,5',
  '15,5',
  '9,13',
  '15,13',
  '7,7',
  '17,7',
  '7,12',
  '18,12',
  '10,11',
  '14,11',
  '18,9',
  '12,8'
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

  const insideBuilding = BUILDING_FOOTPRINTS.some(
    (building) =>
      tile.col >= building.left &&
      tile.col < building.right &&
      tile.row >= building.top &&
      tile.row < building.bottom
  );

  if (insideBuilding) return false;

  return !BLOCKED_TILES.has(tile.col + ',' + tile.row);
}
