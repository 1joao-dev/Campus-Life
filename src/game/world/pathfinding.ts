import type { GridPoint } from './isometric';
export type WalkabilityCheck = (tile: GridPoint) => boolean;
const key=(p:GridPoint):string=>p.col+','+p.row;
const equal=(a:GridPoint,b:GridPoint):boolean=>a.col===b.col&&a.row===b.row;
const CARDINAL: GridPoint[]=[{col:1,row:0},{col:-1,row:0},{col:0,row:1},{col:0,row:-1}];
const DIAGONAL: GridPoint[]=[{col:1,row:1},{col:1,row:-1},{col:-1,row:1},{col:-1,row:-1}];
/** Distância na tela isométrica, em unidades de meia altura de um tile. */
export const isoDistance=(a:GridPoint,b:GridPoint):number=>{
  const dc=b.col-a.col,dr=b.row-a.row;
  return Math.hypot((dc-dr)*2,dc+dr);
};
/** A* com custo por distância isométrica e proteção contra cortar cantos de móveis. */
export function findPath(start:GridPoint,goal:GridPoint,canWalk:WalkabilityCheck,allowDiagonal=false):GridPoint[]|null{
  if(!canWalk(start)||!canWalk(goal))return null;
  if(equal(start,goal))return [];
  const startKey=key(start),goalKey=key(goal);
  const open=new Map<string,GridPoint>([[startKey,start]]);
  const parent=new Map<string,string|null>([[startKey,null]]);
  const points=new Map<string,GridPoint>([[startKey,start]]);
  const cost=new Map<string,number>([[startKey,0]]);
  const directions=allowDiagonal?[...CARDINAL,...DIAGONAL]:CARDINAL;
  const heuristic=(p:GridPoint):number=>allowDiagonal?isoDistance(p,goal):Math.abs(p.col-goal.col)+Math.abs(p.row-goal.row);
  while(open.size){
    let current:GridPoint|undefined,currentKey='',priority=Infinity;
    for(const [id,p] of open){
      const total=cost.get(id)!+heuristic(p);
      if(total<priority){priority=total;current=p;currentKey=id;}
    }
    if(!current)break;
    if(currentKey===goalKey){
      const path:GridPoint[]=[];
      let cursor:string|null=goalKey;
      while(cursor&&cursor!==startKey){path.push(points.get(cursor)!);cursor=parent.get(cursor)??null;}
      return path.reverse();
    }
    open.delete(currentKey);
    for(const d of directions){
      const next={col:current.col+d.col,row:current.row+d.row};
      if(!canWalk(next))continue;
      if(d.col&&d.row&&(!canWalk({col:current.col+d.col,row:current.row})||!canWalk({col:current.col,row:current.row+d.row})))continue;
      const id=key(next),candidate=cost.get(currentKey)!+(allowDiagonal?isoDistance(current,next):1);
      if(candidate>= (cost.get(id)??Infinity))continue;
      cost.set(id,candidate);parent.set(id,currentKey);points.set(id,next);open.set(id,next);
    }
  }
  return null;
}
