import type { GridPoint } from './isometric';

export const CAMPUS_GRID = {
  columns: 18,
  rows: 14
} as const;

export const PLAYER_START: GridPoint = { col: 9, row: 8 };

const BLOCKED_TILES = new Set([
  '1,10',
  '3,12',
  '13,3',
  '16,6',
  '15,11',
  '6,12',
  '11,10',
  '13,8'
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

  // Área ocupada pelo bloco acadêmico principal no protótipo.
  if (tile.col >= 1 && tile.col <= 5 && tile.row >= 4 && tile.row <= 8) {
    return false;
  }

  // Árvores e bancos também ocupam espaço físico no mapa.
  return !BLOCKED_TILES.has(tile.col + ',' + tile.row);
}