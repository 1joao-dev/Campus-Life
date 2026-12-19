import Phaser from 'phaser';
import type { GridPoint, ScreenPoint } from '../world/isometric';
import type { Fixture, Place } from '../world/locations';

type P=ScreenPoint;
type G=Phaser.GameObjects.Graphics;
type Project=(tile:GridPoint)=>P;
const ink=0x45404c;
const p=(x:number,y:number):P=>({x:Math.round(x),y:Math.round(y)});
const up=(a:P,z:number):P=>p(a.x,a.y-z);
const tint=(c:number,k:number):number=>[16,8,0].reduce((n,s)=>n|(Math.min(255,Math.round(((c>>s)&255)*k))<<s),0);
function poly(g:G,points:P[],color:number,stroke?:number,width=1):void{
  const v=points.map(q=>new Phaser.Geom.Point(q.x,q.y));
  g.fillStyle(color,1).fillPoints(v,true);
  if(stroke!==undefined)g.lineStyle(width,stroke,1).strokePoints(v,true);
}
const line=(g:G,a:P,b:P,c:number,w=1):void=>{g.lineStyle(w,c,1).lineBetween(a.x,a.y,b.x,b.y);};
const rect=(g:G,x:number,y:number,w:number,h:number,c:number):void=>{g.fillStyle(c,1).fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
function area(project:Project,c:number,r:number,w:number,d:number,z=0):P[]{
  return [up(project({col:c,row:r}),z),up(project({col:c+w,row:r}),z),up(project({col:c+w,row:r+d}),z),up(project({col:c,row:r+d}),z)];
}
function slab(g:G,project:Project,c:number,r:number,w:number,d:number,base:number,h:number,color:number,top?:number):void{
  const a=area(project,c,r,w,d,base),b=area(project,c,r,w,d,base+h);
  poly(g,[a[3]!,a[2]!,b[2]!,b[3]!],tint(color,.77),ink);
  poly(g,[a[1]!,a[2]!,b[2]!,b[1]!],tint(color,.58),ink);
  poly(g,b,top??tint(color,1.18),ink);
  line(g,b[0]!,b[1]!,tint(top??color,1.35));
}
function surface(g:G,project:Project,c:number,r:number,w:number,d:number,z:number,color:number,edge?:number):void{
  poly(g,area(project,c,r,w,d,z),color,edge);
}
function sign(scene:Phaser.Scene,a:P,content:string,depth:number,background=0x533a57,size=13):void{
  scene.add.text(a.x,a.y,content,{fontFamily:'Inter, sans-serif',fontSize:String(size)+'px',fontStyle:'bold',color:'#fff',backgroundColor:'#'+background.toString(16).padStart(6,'0'),padding:{x:8,y:5}}).setOrigin(.5).setDepth(depth);
}
function wallPanel(g:G,a:P,b:P,h:number,color:number):void{
  poly(g,[a,b,up(b,h),up(a,h)],color,ink,2);
  poly(g,[a,b,up(b,23),up(a,23)],tint(color,.84));
  line(g,up(a,24),up(b,24),tint(color,.70),2);
  line(g,up(a,6),up(b,6),tint(color,.62),4);
  line(g,up(a,27),up(b,27),tint(color,1.12),2);
  line(g,up(a,h),up(b,h),tint(color,1.16),3);
}
function window(g:G,a:P,b:P):void{
  poly(g,[up(a,38),up(b,38),up(b,93),up(a,93)],0xe8e7dd,ink,2);
  poly(g,[up(a,43),up(b,43),up(b,88),up(a,88)],0x609aa6,0x385b6b);
  const m=p((a.x+b.x)/2,(a.y+b.y)/2);
  line(g,up(m,43),up(m,88),0xd6e7e9,2);
  line(g,up(a,67),up(b,67),0xb9d8d8,2);
  line(g,up(a,82),up(m,57),0x91c4cd,3);
}
function createFloor(scene:Phaser.Scene,project:Project,place:Place):void{
  const bg=scene.add.graphics().setDepth(-4000);
  for(let y=0;y<720;y+=18)rect(bg,0,y,1280,19,tint(0x32414c,.80+y/1650));
  bg.fillStyle(0x121d28,.24).fillEllipse(645,477,1080,435);
  bg.fillStyle(place.accent,.06).fillEllipse(645,380,1050,580);
  const g=scene.add.graphics().setDepth(-1400);
  slab(g,project,-.5,-.5,place.columns,place.rows,-18,18,0x8e7f82,0xb2a4a6);
  for(let r=0;r<place.rows;r++)for(let c=0;c<place.columns;c++){
    const col=place.floor[(c*7+r*13+c*r)%place.floor.length]!;
    surface(g,project,c-.5,r-.5,1,1,0,col,tint(col,.76));
    const a0=project({col:c-.46,row:r-.46}),b0=project({col:c+.46,row:r-.46});line(g,a0,b0,tint(col,1.10));
    if(place.id==='biblioteca'||place.id==='ginasio'||place.id==='convivencia'){
      const a=project({col:c-.5,row:r-.18}),b=project({col:c+.5,row:r-.18});line(g,a,b,tint(col,.89));
    }
  }
  if(place.id==='ginasio'){
    surface(g,project,1.5,2.5,14,9,1,0xb77b4b,0xeeeece);
    surface(g,project,1.5,4.5,3,5,2,0x6e9ba0,0xf2efd5);surface(g,project,12.5,4.5,3,5,2,0x6e9ba0,0xf2efd5);
    for(let r=3;r<=11;r++)for(let c=2;c<=15;c++){
      const a=up(project({col:c-.48,row:r-.4}),3),b=up(project({col:c+.48,row:r-.4}),3);line(g,a,b,0xa97550);
    }
    const court=area(project,1.5,2.5,14,9,4);g.lineStyle(3,0xfff5df,1).strokePoints(court.map(q=>new Phaser.Geom.Point(q.x,q.y)),true);
    line(g,up(project({col:8.5,row:2.5}),4),up(project({col:8.5,row:11.5}),4),0xfff5df,3);
    const center=up(project({col:8.5,row:7}),4);g.lineStyle(3,0xfff5df,1).strokeEllipse(center.x,center.y,106,53);
  }else if(place.id==='auditorio'){
    surface(g,project,7,3,2,10,1,0x6f294d,0xae6689);
    surface(g,project,1,11,15,1,1,0x6f294d,0xae6689);
  }else if(place.id==='recepcao'){
    surface(g,project,5.5,3,6,3,1,0xaa5a78,0x7d3d60);
    const rug=area(project,5.8,3.2,5.4,2.6,2);g.lineStyle(2,0xf5dfcc,1).strokePoints(rug.map(q=>new Phaser.Geom.Point(q.x,q.y)),true);
  }else if(place.id==='convivencia'){
    surface(g,project,2.5,4.5,11,4.7,1,0x996d98,0x70506f);
    const points=area(project,2.8,4.8,10.4,4.1,2);g.lineStyle(2,0xe2b7ca,1).strokePoints(points.map(q=>new Phaser.Geom.Point(q.x,q.y)),true);
  }else if(place.id==='biblioteca'){
    surface(g,project,4,3,10,5,1,0x8aaca0,0x66887c);
    const points=area(project,4.2,3.2,9.6,4.6,2);g.lineStyle(2,0xdce4c7,1).strokePoints(points.map(q=>new Phaser.Geom.Point(q.x,q.y)),true);
  }
  // Cutaway walls leave both foreground edges open.
  const walls=scene.add.graphics().setDepth(-1250);
  const corner=project({col:-.5,row:-.5}),right=project({col:place.columns-.5,row:-.5}),left=project({col:-.5,row:place.rows-.5});
  wallPanel(walls,corner,left,117,tint(place.wall,.77));wallPanel(walls,corner,right,117,place.wall);
  for(let i=1;i<place.columns-1;i+=4){
    const a=project({col:i-.35,row:-.5}),b=project({col:i+2.8,row:-.5});
    if(place.id==='sala'||place.id==='convivencia'||place.id==='laboratorio'){if(i<5||i>10)window(walls,a,b);}
    else window(walls,a,b);
  }
  for(let i=1;i<place.rows-1;i+=4){const a=project({col:-.5,row:i-.35}),b=project({col:-.5,row:i+2.5});window(walls,a,b);}
  const tag=up(project({col:8,row:-.5}),132);sign(scene,tag,place.name.toUpperCase(),5000,place.accent,12);
  const door=project({col:-.5,row:place.rows-1.6}),door2=project({col:-.5,row:place.rows-.35});
  poly(walls,[door,door2,up(door2,76),up(door,76)],0x574852,ink,2);
  poly(walls,[up(door,5),up(door2,5),up(door2,70),up(door,70)],0x745e6b,ink);
  const handle=p((door.x+door2.x)/2,(door.y+door2.y)/2-32);rect(walls,handle.x,handle.y,5,3,0xe4bd6e);
  const exit=up(project({col:-.5,row:place.rows-.95}),84);sign(scene,exit,'SAÍDA',-1248,0x45806f,8);
}
const books=[0xb94f72,0x6f9b8f,0xb8a35d,0x6b87b3,0xd7bc8d,0x855e8e];
function createFixture(scene:Phaser.Scene,project:Project,item:Fixture):void{
  const {kind,col,row,w,d}=item;const c=col-.42,r=row-.42;const ww=w-.16,dd=d-.16;
  const g=scene.add.graphics().setDepth(project({col:col+w-1,row:row+d-1}).y+2);
  const center=project({col:col+(w-1)/2,row:row+(d-1)/2});
  const color=item.color??0xb98c66;
  const box=(z:number,h:number,colr:number,top?:number)=>slab(g,project,c,r,ww,dd,z,h,colr,top);
  const legs=(height:number):void=>{for(const x of [c+.06,c+ww-.17])for(const y of [r+.06,r+dd-.17])slab(g,project,x,y,.11,.11,0,height,0x5d575c);};
  g.fillStyle(0x382f36,.15).fillEllipse(center.x+3,center.y+5,Math.max(34,w*30+d*22),Math.max(14,(w+d)*10));
  switch(kind){
    case 'shelf':{
      box(0,92,0x9d7359,0xd5ad84);
      for(let z=10;z<90;z+=25){
        const a=up(project({col:c+.06,row:r+dd+.01}),z),b=up(project({col:c+ww-.06,row:r+dd+.01}),z);
        const a2=up(a,19),b2=up(b,19);poly(g,[a,b,b2,a2],0x543e39);
        for(let j=0;j<w*6;j++){
          const v=j/(w*6),v2=(j+.73)/(w*6);
          const q=p(a.x+(b.x-a.x)*v,a.y+(b.y-a.y)*v),q2=p(a.x+(b.x-a.x)*v2,a.y+(b.y-a.y)*v2);
          poly(g,[q,q2,up(q2,12+j%5),up(q,12+j%5)],books[(j+z)%books.length]!);
          line(g,up(q,4),up(q2,4),0xeadfc7);
        }
        line(g,a,b,0xd5ad84,3);
      }break;
    }
    case 'cabinet':{
      box(0,52,color,0xe3dfd3);
      for(let x=col;x<col+w;x++){
        const a=project({col:x-.34,row:r+dd+.01}),b=project({col:x+.34,row:r+dd+.01});
        poly(g,[up(a,5),up(b,5),up(b,43),up(a,43)],tint(color,.89),ink);
        line(g,up(b,24),up(b,30),0xece4d7,3);
      }break;
    }
    case 'screen':{
      box(0,6,0x978575);box(6,50,0x51494f,item.color??0x273c4e);
      const a=up(project({col:c+.08,row:r+dd+.03}),13),b=up(project({col:c+ww-.08,row:r+dd+.03}),13);
      poly(g,[a,b,up(b,38),up(a,38)],item.color??0x385c6e,ink,2);
      if(item.color){line(g,up(a,28),up(p((a.x+b.x)/2,(a.y+b.y)/2),28),0xe5e3cf,2);line(g,up(a,18),up(p((a.x+b.x)*.5,(a.y+b.y)*.5),18),0xc3d8c3,2);}
      else{line(g,up(a,36),up(b,36),0x75aeb5,2);}
      break;
    }
    case 'plant':{
      box(0,16,0xaf7865,0xd3ab89);
      const x=center.x,y=center.y-16;g.fillStyle(0x735344,1).fillEllipse(x,y,35,18);
      for(const [dx,dy] of [[-17,-30],[-7,-43],[10,-43],[19,-28],[0,-30],[14,-15],[-16,-14]] as const){
        line(g,p(x,y),p(x+dx,y+dy),0x477a56,2);
        poly(g,[p(x+dx/2,y+dy/2),p(x+dx-4,y+dy-6),p(x+dx+6,y+dy),p(x+dx+5,y+dy+9)],0x6ca269,0x416b54);
      }break;
    }
    case 'sofa':{
      box(0,12,0x694c5c);box(12,15,color,tint(color,1.18));
      slab(g,project,c,r,ww,.2,27,28,color,tint(color,1.22));
      for(const x of [c,c+ww-.22])slab(g,project,x,r,.22,dd,25,14,color,tint(color,1.18));
      for(let i=1;i<w;i++){const a=up(project({col:c+i,row:r+.22}),28),b=up(project({col:c+i,row:r+dd}),28);line(g,a,b,tint(color,.7),2);}
      break;
    }
    case 'counter':{
      box(0,36,color,tint(color,1.15));box(36,5,0xe8d6c3,0xf2e8d7);
      for(let i=0;i<w;i++){const a=up(project({col:col+i,row:r+d-.05}),14);line(g,p(a.x-8,a.y+3),p(a.x+8,a.y-5),0xe9d4c4,2);}
      for(let i=0;i<Math.min(3,w);i++){const a=project({col:col+i+.25,row:row+.2});rect(g,a.x-5,a.y-57,12,15,0x3b4f57);rect(g,a.x-3,a.y-54,8,7,0x8bbdc1);}
      break;
    }
    case 'lab':{
      box(0,30,0x789b9d,0xc3d7d4);box(30,5,0xdce7e3,0xf9f7eb);
      for(let i=0;i<w-1;i++){const a=up(project({col:col+i+.25,row:row+.2}),35);rect(g,a.x-9,a.y-16,16,16,0x586d73);rect(g,a.x-7,a.y-14,12,8,0x96babe);rect(g,a.x-2,a.y-23,5,16,0xf1ead9);rect(g,a.x+1,a.y-25,6,5,0x435a62);rect(g,a.x-8,a.y-2,16,3,0x3b5058);}
      const s=up(project({col:col+w-1,row:row+.4}),36);g.fillStyle(0x86a6aa,1).fillEllipse(s.x,s.y,26,13);g.lineStyle(2,0xe9f0e9,1).strokeEllipse(s.x,s.y,26,13);line(g,p(s.x,s.y),p(s.x,s.y-13),0x526e72,3);line(g,p(s.x,s.y-13),p(s.x+6,s.y-13),0x526e72,3);
      break;
    }
    case 'cafe':{
      legs(28);box(26,5,color,0xf2cfaf);
      const a=up(center,33);rect(g,a.x-12,a.y-8,8,8,0xfff9ee);rect(g,a.x-4,a.y-6,3,3,0xfff9ee);rect(g,a.x+6,a.y-4,10,4,0xa5634d);rect(g,a.x+7,a.y-6,8,3,0xd8b580);break;
    }
    case 'desk':case 'study':case 'teacher':{
      legs(29);box(27,5,color,tint(color,1.24));
      for(let i=0;i<w;i++){const a=up(project({col:col+i,row:row+(d-1)/2}),34);surface(g,project,col+i-.25,row+.02,.36,.32,33,books[i%books.length]!);rect(g,a.x-3,a.y-4,8,5,0xf7eee1);rect(g,a.x-1,a.y-3,5,1,0xb8bbc0);}
      if(kind==='teacher'){const a=up(center,33);rect(g,a.x-18,a.y-18,22,15,0x445762);rect(g,a.x-16,a.y-16,18,11,0x98c2c4);rect(g,a.x-10,a.y-3,4,4,0x445762);}
      break;
    }
    case 'bleacher':{
      box(0,13,color);slab(g,project,c,r,ww,dd*.66,13,14,color);slab(g,project,c,r,ww,dd*.31,27,13,color);break;
    }
    case 'hoop':{
      const a=center;rect(g,a.x-4,a.y-105,8,105,0x526675);rect(g,a.x-28,a.y-110,56,34,0xf4eee2);rect(g,a.x-14,a.y-102,28,19,0xf4eee2);g.lineStyle(2,0x845e55,1).strokeRect(a.x-14,a.y-102,28,19);g.lineStyle(3,0xd76f48,1).strokeEllipse(a.x,a.y-80,29,12);
      for(const x of [-12,-6,0,6,12])line(g,p(a.x+x,a.y-77),p(a.x+x*.45,a.y-61),0xe7e3e1);
      line(g,p(a.x-7,a.y-61),p(a.x+7,a.y-61),0xe7e3e1);break;
    }
    case 'computer':{
      legs(29);box(27,5,color,0xe4d6c1);
      for(let i=0;i<w;i++){
        const a=up(project({col:col+i,row}),32);
        rect(g,a.x-12,a.y-24,24,17,0x323e4e);rect(g,a.x-10,a.y-22,20,13,0x7cc2cc);
        rect(g,a.x-9,a.y-21,18,3,0x456784);rect(g,a.x-7,a.y-16,7,5,0xc0e2e3);
        rect(g,a.x-2,a.y-7,4,5,0x3e4650);rect(g,a.x-6,a.y-2,12,2,0x3e4650);
        surface(g,project,col+i-.22,row+.14,.42,.24,33,0xd7dfe1,0x586575);
      }break;
    }
    case 'stage':{
      // A long stage is built in depth-sorted wooden sections so it cannot hide
      // students standing in front of its left side.
      g.clear();
      for(let i=0;i<w;i++){
        const segment=scene.add.graphics().setDepth(project({col:col+i,row:row+d-1}).y+2);
        const start=c+i,span=i===w-1?.84:1;
        slab(segment,project,start,r,span,dd,0,18,color,i%2?0xc7a78f:0xc4a38c);
        if(i===Math.floor(w/2)){
          const a=up(project({col:col+i,row:row+d-.55}),19);
          rect(segment,a.x-10,a.y-40,20,40,0x614552);rect(segment,a.x-13,a.y-45,26,7,0xa56b86);
          rect(segment,a.x-1,a.y-55,2,12,0x352d39);rect(segment,a.x-2,a.y-57,8,3,0x352d39);
        }
      }break;
    }
    case 'theater':{
      for(let i=0;i<w;i++){
        slab(g,project,col+i-.37,r,.74,dd,0,13,0x67354f);
        slab(g,project,col+i-.37,r,.74,dd,13,9,color,tint(color,1.25));
        slab(g,project,col+i-.37,r,.74,.16,22,21,color,tint(color,1.16));
        for(const x of [col+i-.37,col+i+.28])slab(g,project,x,r,.08,dd,20,9,0x68485f);
      }break;
    }
    case 'reception':{
      box(0,36,color,tint(color,1.2));box(36,6,0xe5d1c3,0xffefdf);
      const a=up(project({col:col+3,row:row+d-.05}),15);rect(g,a.x-21,a.y-8,42,18,0xb11b64);rect(g,a.x-15,a.y-3,30,3,0xffb5d2);rect(g,a.x-10,a.y+3,20,2,0xf9e4ed);
      for(const i of [1,w-2]){const q=up(project({col:col+i,row}),42);rect(g,q.x-13,q.y-20,26,15,0x364a59);rect(g,q.x-11,q.y-18,22,11,0x82c7c8);rect(g,q.x-2,q.y-5,4,5,0x364a59);}
      break;
    }
    case 'chair':box(0,13,color);break;
  }
}
export function createIndoorEnvironment(scene:Phaser.Scene,project:Project,place:Place):void{
  createFloor(scene,project,place);
  place.fixtures.forEach(item=>createFixture(scene,project,item));
  // Seat tiles are walkable; their low chairs deliberately sit behind the student's feet.
  if(place.id!=='ginasio'){
    for(const {seatTile} of place.seats){
      const a=project(seatTile),g=scene.add.graphics().setDepth(a.y-1);
      for(const x of [-.24,.2])for(const y of [-.24,.2])slab(g,project,seatTile.col+x,seatTile.row+y,.07,.07,0,10,0x514652);
      slab(g,project,seatTile.col-.31,seatTile.row-.31,.62,.62,10,5,place.accent,tint(place.accent,1.35));
      line(g,p(a.x-9,a.y-10),p(a.x-9,a.y+3),ink,2);line(g,p(a.x+9,a.y-10),p(a.x+9,a.y+3),ink,2);
    }
  }
}
