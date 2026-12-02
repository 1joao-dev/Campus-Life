export interface GridPoint {
  col: number;
  row: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export function isoToScreen(
  tile: GridPoint,
  origin: ScreenPoint,
  tileWidth: number,
  tileHeight: number
): ScreenPoint {
  return {
    x: origin.x + (tile.col - tile.row) * (tileWidth / 2),
    y: origin.y + (tile.col + tile.row) * (tileHeight / 2)
  };
}

export function screenToIso(
  point: ScreenPoint,
  origin: ScreenPoint,
  tileWidth: number,
  tileHeight: number
): GridPoint {
  const dx = (point.x - origin.x) / (tileWidth / 2);
  const dy = (point.y - origin.y) / (tileHeight / 2);

  return {
    col: (dx + dy) / 2,
    row: (dy - dx) / 2
  };
}

export function roundToTile(point: GridPoint): GridPoint {
  return {
    col: Math.round(point.col),
    row: Math.round(point.row)
  };
}