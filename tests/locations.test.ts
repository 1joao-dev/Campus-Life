import { describe, expect, it } from 'vitest';
import { PLACE_LIST, canWalkInPlace } from '../src/game/world/locations';
import { findPath } from '../src/game/world/pathfinding';

describe('campus destinations',()=>{
  it('has seven distinct playable destinations',()=>expect(new Set(PLACE_LIST.map(p=>p.id)).size).toBe(7));
  for(const place of PLACE_LIST) it(place.name+' has reachable entrances, actors and seats',()=>{
    const canWalk=(tile:{col:number;row:number})=>canWalkInPlace(place.id,tile);
    expect(canWalk(place.start)).toBe(true);
    for(const tile of [...place.students,...place.seats.map(s=>s.seatTile)]) {
      expect(canWalk(tile),JSON.stringify(tile)).toBe(true);
      expect(findPath(place.start,tile,canWalk),JSON.stringify(tile)).not.toBeNull();
    }
    for(const fixture of place.fixtures)for(let row=fixture.row;row<fixture.row+fixture.d;row++)for(let col=fixture.col;col<fixture.col+fixture.w;col++)expect(canWalk({col,row})).toBe(false);
    expect(canWalk({col:-1,row:1})).toBe(false);
    expect(canWalk({col:place.columns,row:1})).toBe(false);
  });
});
