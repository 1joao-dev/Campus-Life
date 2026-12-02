import type { GridPoint } from './isometric';

export type WalkabilityCheck = (tile: GridPoint) => boolean;

function pointKey(point: GridPoint): string {
  return point.col + ',' + point.row;
}

function areEqual(a: GridPoint, b: GridPoint): boolean {
  return a.col === b.col && a.row === b.row;
}

/** Busca em largura para encontrar um caminho curto em uma grade sem pesos. */
export function findPath(
  start: GridPoint,
  goal: GridPoint,
  canWalk: WalkabilityCheck
): GridPoint[] | null {
  if (!canWalk(start) || !canWalk(goal)) {
    return null;
  }

  if (areEqual(start, goal)) {
    return [];
  }

  const queue: GridPoint[] = [start];
  const cameFrom = new Map<string, string | null>();
  const points = new Map<string, GridPoint>();
  const startKey = pointKey(start);
  const goalKey = pointKey(goal);

  cameFrom.set(startKey, null);
  points.set(startKey, start);

  const directions: GridPoint[] = [
    { col: 1, row: 0 },
    { col: -1, row: 0 },
    { col: 0, row: 1 },
    { col: 0, row: -1 }
  ];

  let head = 0;
  while (head < queue.length) {
    const current = queue[head];
    head += 1;

    if (!current) continue;
    const currentKey = pointKey(current);
    if (currentKey === goalKey) break;

    for (const direction of directions) {
      const next = {
        col: current.col + direction.col,
        row: current.row + direction.row
      };
      const nextKey = pointKey(next);

      if (cameFrom.has(nextKey) || !canWalk(next)) continue;
      cameFrom.set(nextKey, currentKey);
      points.set(nextKey, next);
      queue.push(next);
    }
  }

  if (!cameFrom.has(goalKey)) return null;

  const path: GridPoint[] = [];
  let cursor: string | null = goalKey;

  while (cursor && cursor !== startKey) {
    const point = points.get(cursor);
    if (!point) return null;
    path.push(point);
    cursor = cameFrom.get(cursor) ?? null;
  }

  return path.reverse();
}