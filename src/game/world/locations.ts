import type { GridPoint } from './isometric';
import { CAMPUS_BENCHES, CAMPUS_GRID, PLAYER_START, isWalkableTile } from './campus-layout';

export type PlaceId = 'patio' | 'biblioteca' | 'cantina' | 'convivencia' | 'laboratorio' | 'sala' | 'ginasio';
export type FurnitureKind = 'shelf' | 'study' | 'chair' | 'counter' | 'cafe' | 'sofa' | 'plant' | 'lab' | 'cabinet' | 'desk' | 'teacher' | 'bleacher' | 'hoop' | 'screen';
export interface Fixture { kind: FurnitureKind; col: number; row: number; w: number; d: number; color?: number }
export interface Seat { tile: GridPoint; seatTile: GridPoint }
export interface Place {
  id: PlaceId; name: string; icon: string; description: string; columns: number; rows: number;
  floor: number[]; wall: number; accent: number; fixtures: Fixture[]; seats: readonly Seat[];
  start: GridPoint; students: GridPoint[];
}
const f=(kind:FurnitureKind,col:number,row:number,w=1,d=1,color?:number):Fixture=>({kind,col,row,w,d,color});
const t=(col:number,row:number):GridPoint=>({col,row});
const seat=(col:number,row:number,sc:number,sr:number):Seat=>({tile:t(col,row),seatTile:t(sc,sr)});
const common={columns:17,rows:13,start:t(8,10),students:[t(6,10),t(11,10),t(12,6),t(4,7)]};
export const PLACES: Record<PlaceId,Place>={
  patio: {id:'patio',name:'Pátio principal',icon:'⌖',description:'Encontros ao ar livre',...CAMPUS_GRID,start:PLAYER_START,floor:[],wall:0,accent:0xd7006e,fixtures:[],seats:CAMPUS_BENCHES,students:[]},
  biblioteca:{...common,id:'biblioteca',name:'Biblioteca',icon:'▤',description:'Livros, estudo e pesquisa',floor:[0xc4a37e,0xc8aa84,0xd2b18d,0xc9a780],wall:0xe5d9ca,accent:0x517c79,
    fixtures:[f('shelf',1,0,3,1),f('shelf',5,0,3,1),f('shelf',9,0,3,1),f('shelf',13,0,3,1),f('shelf',1,3,2,1),f('shelf',1,6,2,1),f('study',5,4,3,2),f('study',10,4,3,2),f('counter',1,10,3,1,0x537e80),f('plant',15,2),f('plant',2,2),f('plant',15,10)],
    seats:[seat(5,5,5,6),seat(7,5,7,6),seat(10,5,10,6),seat(12,5,12,6)]},
  cantina:{...common,id:'cantina',name:'Cantina',icon:'☕',description:'Pausa para um café',floor:[0xe4d9ba,0xeae0c8,0xd6c9a9,0xe9dfc9],wall:0xece0d4,accent:0xd7006e,
    fixtures:[f('counter',1,1,7,2,0xa35464),f('cabinet',1,0,7,1),f('cafe',5,5,2,2,0xd36c91),f('cafe',10,5,2,2,0x73a99c),f('cafe',5,9,2,1,0x73a99c),f('cafe',12,9,2,1,0xd36c91),f('plant',14,1),f('plant',1,8),f('plant',15,11)],
    seats:[seat(5,6,5,7),seat(6,6,7,6),seat(10,6,10,7),seat(11,6,12,6),seat(5,9,5,10),seat(12,9,12,10)]},
  convivencia:{...common,id:'convivencia',name:'Centro de convivência',icon:'◎',description:'Amigos, descanso e encontros',students:[t(6,10),t(11,10),t(13,7),t(4,7)],floor:[0xb2a9bc,0xbbaec4,0xc4b8cd,0xbbaabd],wall:0xe4dae5,accent:0x9f487b,
    fixtures:[f('sofa',2,3,4,1,0xa54870),f('sofa',10,3,4,1,0x518c88),f('study',5,6,2,1,0xad8769),f('study',11,6,2,1,0xad8769),f('screen',6,0,5,1),f('plant',1,0),f('plant',15,0),f('plant',2,11),f('plant',15,11),f('sofa',2,9,3,1,0x467b83)],
    seats:[seat(3,3,3,4),seat(5,3,5,4),seat(11,3,11,4),seat(13,3,13,4),seat(3,9,3,10)]},
  laboratorio:{...common,id:'laboratorio',name:'Laboratórios',icon:'✚',description:'Ciência e práticas de saúde',floor:[0xd4e2e1,0xddebe8,0xc2d5d7,0xd9e7e6],wall:0xe8efed,accent:0x319b9b,
    fixtures:[f('cabinet',1,0,5,1,0x659b9c),f('cabinet',10,0,5,1,0x659b9c),f('lab',2,3,4,2),f('lab',10,3,4,2),f('lab',2,7,4,2),f('lab',10,7,4,2),f('plant',15,11)],
    seats:[seat(3,4,3,5),seat(11,4,11,5),seat(3,8,3,9),seat(11,8,11,9)],students:[t(6,5),t(9,5),t(9,10),t(14,7)]},
  sala:{...common,id:'sala',name:'Sala de aula',icon:'▦',description:'Aulas, trabalhos e projetos',floor:[0xd6cebf,0xe1d9c8,0xdad1c3,0xe5ddcf],wall:0xf1e5d8,accent:0xa75c75,
    fixtures:[f('screen',4,0,8,1,0x386759),f('teacher',6,2,3,1),...([4,7,9].flatMap(row=>[f('desk',2,row,2,1),f('desk',6,row,2,1),f('desk',11,row,2,1)])),f('plant',15,1),f('cabinet',1,0,2,1)],
    seats:[seat(2,4,2,5),seat(6,4,6,5),seat(11,4,11,5),seat(2,7,2,8),seat(6,7,6,8),seat(11,7,11,8),seat(2,9,2,10),seat(6,9,6,10),seat(11,9,11,10)],students:[t(4,6),t(9,6),t(13,7),t(13,10)]},
  ginasio:{...common,id:'ginasio',name:'Ginásio',icon:'◉',description:'Esporte e atléticas',floor:[0xbe966b,0xc9a477,0xd7b27d,0xc8a477],wall:0xd6dfda,accent:0x3d7b87,
    fixtures:[f('bleacher',2,0,5,2,0x4b7f95),f('bleacher',10,0,5,2,0x4b7f95),f('hoop',0,6),f('hoop',16,6),f('plant',1,11),f('plant',15,11)],
    seats:[seat(4,1,4,2),seat(12,1,12,2)]}
};
export const PLACE_LIST=Object.values(PLACES);
export function canWalkInPlace(id:PlaceId,tile:GridPoint):boolean{
  if(id==='patio')return isWalkableTile(tile);
  const place=PLACES[id];
  if(!Number.isInteger(tile.col)||!Number.isInteger(tile.row)||tile.col<0||tile.row<0||tile.col>=place.columns||tile.row>=place.rows)return false;
  return !place.fixtures.some(item=>tile.col>=item.col && tile.col<item.col+item.w && tile.row>=item.row && tile.row<item.row+item.d);
}
