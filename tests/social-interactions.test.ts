import {describe,expect,it} from 'vitest';
import {approachTile} from '../src/game/world/interactions';
import {matchingPlaces} from '../src/ui/room-navigator';
import type { PlaceId } from '../src/game/world/locations';
const valid=(p:{col:number;row:number})=>p.col>=0&&p.row>=0&&p.col<5&&p.row<5;
describe('social room interactions',()=>{
  it('finds a nearby tile, without using a character tile as the destination',()=>{
    const target={col:3,row:3};
    const result=approachTile({col:0,row:0},target,valid);
    expect(result).not.toBeNull();
    expect(result).not.toEqual(target);
    expect(Math.abs(result!.col-target.col)).toBeLessThanOrEqual(1);
    expect(Math.abs(result!.row-target.row)).toBeLessThanOrEqual(1);
  });
  it('cannot approach a completely blocked target',()=>{
    expect(approachTile({col:0,row:0},{col:4,row:4},p=>p.col===0&&p.row===0)).toBeNull();
  });
  it('stays in position when already adjacent',()=>{
    const start={col:2,row:3};
    expect(approachTile(start,{col:3,row:3},valid)).toEqual(start);
  });
  it('searches with or without Portuguese accents and filters by room status',()=>{
    const visited=new Set<PlaceId>(['patio','auditorio']);
    const favorites=new Set<PlaceId>(['biblioteca','informatica']);
    expect(matchingPlaces('informatica','all',visited,favorites).map(p=>p.id)).toEqual(['informatica']);
    expect(matchingPlaces('auditorio','favorites',visited,favorites)).toHaveLength(0);
    expect(matchingPlaces('','favorites',visited,favorites).map(p=>p.id)).toEqual(['biblioteca','informatica']);
    expect(matchingPlaces('','visited',visited,favorites).map(p=>p.id)).toEqual(['patio','auditorio']);
  });
});
