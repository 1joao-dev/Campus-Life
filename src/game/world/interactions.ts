import type { GridPoint } from './isometric';
import { findPath, isoDistance, type WalkabilityCheck } from './pathfinding';
import type { AvatarPalette } from './avatar';

export interface CharacterCard {
  name: string;
  palette: AvatarPalette;
  kind: 'self' | 'demo' | 'online';
}

/** Pick a walkable spot beside someone without walking directly onto their tile. */
export function approachTile(start: GridPoint, target: GridPoint, canWalk: WalkabilityCheck): GridPoint | null {
  const candidates: { tile: GridPoint; cost: number }[] = [];
  for (const [col, row] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]] as const) {
    const tile = { col: target.col + col, row: target.row + row };
    const path = findPath(start, tile, point => canWalk(point) && (point.col !== target.col || point.row !== target.row || (point.col===start.col&&point.row===start.row)), true);
    if (!path) continue;
    const cost = path.reduce((sum, point, i) => sum + isoDistance(i ? path[i-1]! : start, point), 0);
    candidates.push({ tile, cost: cost + (col && row ? .35 : 0) });
  }
  return candidates.sort((a,b)=>a.cost-b.cost)[0]?.tile ?? null;
}
