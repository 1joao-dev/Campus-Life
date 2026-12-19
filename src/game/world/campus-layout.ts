import type { GridPoint } from './isometric';

export const CAMPUS_GRID = { columns: 22, rows: 16 } as const;
export const TILE_WIDTH = 56;
export const TILE_HEIGHT = 28;
export const PLAYER_START: GridPoint = { col: 10, row: 13 };

export const CAMPUS_BENCHES = [
  { tile: { col: 8, row: 10 }, seatTile: { col: 8, row: 11 } },
  { tile: { col: 18, row: 5 }, seatTile: { col: 18, row: 6 } },
  { tile: { col: 2, row: 14 }, seatTile: { col: 3, row: 14 } }
] as const;

// Rendered furniture and collision rules share this single source of truth.
export const CAMPUS_PROPS = {
  palms: [{ col: 1, row: 7 }, { col: 20, row: 7 }, { col: 3, row: 9 }, { col: 19, row: 10 }],
  trees: [{ col: 2, row: 4 }, { col: 18, row: 2 }, { col: 1, row: 13 }, { col: 21, row: 12 }],
  planters: [{ col: 5, row: 6 }, { col: 16, row: 6 }, { col: 5, row: 13 }, { col: 16, row: 12 }, { col: 5, row: 10 }],
  lamps: [{ col: 4, row: 6 }, { col: 17, row: 6 }, { col: 3, row: 12 }, { col: 18, row: 12 }],
  bins: [{ col: 1, row: 11 }, { col: 20, row: 11 }],
  tables: [{ col: 12, row: 8 }, { col: 15, row: 9 }],
  signs: [{ col: 7, row: 7 }, { col: 17, row: 8 }]
} as const;

const blockedTiles = [...Object.values(CAMPUS_PROPS).flat(), ...CAMPUS_BENCHES.map(bench => bench.tile)];
const BLOCKED = new Set(blockedTiles.map(tile => `${tile.col},${tile.row}`));

export function isWalkableTile(tile: GridPoint): boolean {
  if (!Number.isInteger(tile.col) || !Number.isInteger(tile.row)) return false;
  if (tile.col < 0 || tile.row < 0 || tile.col >= CAMPUS_GRID.columns || tile.row >= CAMPUS_GRID.rows) return false;
  const insideMainBuilding = tile.col >= 6 && tile.col <= 16 && tile.row >= 0 && tile.row <= 4;
  return !insideMainBuilding && !BLOCKED.has(`${tile.col},${tile.row}`);
}
