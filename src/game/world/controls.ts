import type { GridPoint } from './isometric';

export type AvatarEmote = 'wave' | 'dance' | 'stop';
export const MOVEMENT_KEYS=new Set(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright']);
/** Translate screen-relative arrows to the rotated campus grid. */
export function movementDirection(keys:ReadonlySet<string>):GridPoint|null{
  const east=keys.has('d')||keys.has('arrowright'),west=keys.has('a')||keys.has('arrowleft');
  const north=keys.has('w')||keys.has('arrowup'),south=keys.has('s')||keys.has('arrowdown');
  const x=Number(east)-Number(west),y=Number(south)-Number(north);
  if(!x&&!y)return null;
  return {col:Math.sign(x+y),row:Math.sign(y-x)};
}
