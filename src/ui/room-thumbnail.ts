import type { Place, Fixture } from '../game/world/locations';
import { CAMPUS_PROPS } from '../game/world/campus-layout';

const cache = new Map<string,string>();
const shade=(color:number,k:number):string=>'#'+[16,8,0].map(s=>Math.min(255,Math.round(((color>>s)&255)*k)).toString(16).padStart(2,'0')).join('');
/** Small original pixel maps derived from the same room geometry, never stock images. */
export function roomThumbnail(place:Place):string{
  const cached=cache.get(place.id);if(cached)return cached;
  const canvas=document.createElement('canvas');canvas.width=144;canvas.height=88;
  const g=canvas.getContext('2d');if(!g)return '';
  g.imageSmoothingEnabled=false;
  g.fillStyle='#334451';g.fillRect(0,0,144,88);
  const scale=Math.min(5.6,116/(place.columns+place.rows));
  const ox=72+(place.rows-place.columns)*scale/2,oy=22;
  type P=[number,number];
  const project=(c:number,r:number,z=0):P=>[Math.round(ox+(c-r)*scale),Math.round(oy+(c+r)*scale*.50-z)];
  const polygon=(pts:P[],color:string,stroke?:string):void=>{
    g.beginPath();for(let i=0;i<pts.length;i++){const p=pts[i]!;if(i===0)g.moveTo(...p);else g.lineTo(...p);}
    g.closePath();g.fillStyle=color;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=.65;g.stroke();}
  };
  const flat=(c:number,r:number,w:number,d:number,z=0):P[]=>[project(c,r,z),project(c+w,r,z),project(c+w,r+d,z),project(c,r+d,z)];
  const box=(c:number,r:number,w:number,d:number,h:number,color:number):void=>{
    const a=flat(c,r,w,d),b=flat(c,r,w,d,h);
    polygon([a[3]!,a[2]!,b[2]!,b[3]!],shade(color,.80));
    polygon([a[1]!,a[2]!,b[2]!,b[1]!],shade(color,.60));
    polygon(b,shade(color,1.17));
  };
  const ground=flat(0,0,place.columns,place.rows);
  polygon(ground.map(([x,y])=>[x,y+3]),'#24303b');
  const floor=place.floor.length?place.floor:[0x80a45e,0x98b56b];
  for(let r=0;r<place.rows;r++)for(let c=0;c<place.columns;c++){
    const patio=place.id==='patio',grass=c<3||c>18||r>=14;
    const color=patio&&!grass?0xe4d6bc:floor[(c+r)%floor.length]!;
    polygon(flat(c,r,1,1),shade(color,1),shade(color,.88));
  }
  if(place.id==='patio'){
    box(6,0,11,5,16,0xb68878);box(6,0,11,5,18,0x689399);
    for(const p of CAMPUS_PROPS.trees)box(p.col,p.row,1,1,8,0x6b985c);
    for(const p of CAMPUS_PROPS.planters)box(p.col,p.row,1,1,3,0xc297a1);
    for(const p of CAMPUS_PROPS.tables)box(p.col,p.row,1,1,6,0xc0698c);
  }else{
    const a=project(0,0),b=project(place.columns,0),c=project(0,place.rows),wall=place.wall;
    polygon([a,c,project(0,place.rows,18),project(0,0,18)],shade(wall,.78),'#5b5965');
    polygon([a,b,project(place.columns,0,18),project(0,0,18)],shade(wall,1),'#5b5965');
    const furniture:Record<Fixture['kind'],[number,number]>={shelf:[11,0xb28a68],study:[4,0xc5a37e],chair:[3,0x9d4e72],counter:[6,0xa36688],cafe:[4,0xd0bd95],sofa:[5,0xb25881],plant:[8,0x6ca068],lab:[5,0xa5cdd0],cabinet:[7,0x75a0a3],desk:[4,0xc59c70],teacher:[5,0xc69e7a],bleacher:[5,0x7292aa],hoop:[13,0xf2eee4],screen:[11,0x31596c],computer:[6,0x678c9b],stage:[3,0xa57a7a],theater:[4,0xb34b76],reception:[7,0xad668d]};
    if(place.id==='ginasio')polygon(flat(2,3,13,8),shade(0xc38f68,1),'#f0e3c6');
    else if(place.id==='auditorio')polygon(flat(7,3,2,10),shade(0xa34676,1));
    else if(place.id==='biblioteca'||place.id==='convivencia')polygon(flat(4,4,9,5),shade(place.accent,1.2));
    for(const item of [...place.fixtures].sort((a,b)=>a.col+a.row-b.col-b.row)){
      const [height,color]=furniture[item.kind];box(item.col+.1,item.row+.1,item.w-.2,item.d-.2,height,item.color??color);
    }
    for(const {seatTile} of place.seats)box(seatTile.col+.22,seatTile.row+.22,.56,.56,2,place.accent);
  }
  const url=canvas.toDataURL('image/png');cache.set(place.id,url);return url;
}
