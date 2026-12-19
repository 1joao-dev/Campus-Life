import type { AvatarFacing, AvatarPalette } from '../world/avatar';

export type AvatarPose = 'idle' | 'blink' | 'stride-a' | 'stride-b' | 'passing-a' | 'passing-b' | 'seated' | 'wave-a' | 'wave-b' | 'dance-a' | 'dance-b';
export const AVATAR_PIXEL_WIDTH = 40;
export const AVATAR_PIXEL_HEIGHT = 52;
export const AVATAR_SCALE = 1.75;
type V = [number, number, number];
type Axes = [V,V,V];
type Material = { base: number; lights: number[] };
type Solid = { center: V; radii: V; axes: Axes; material: Material; kind: 'round' | 'bevel' };
type View = { right: V; up: V; near: V; light: V };
const X: V=[1,0,0],Y: V=[0,1,0],Z: V=[0,0,1];
const AXES: Axes=[X,Y,Z];
const add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a:V,k:number):V=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=(a:V):V=>mul(a,1/(Math.hypot(...a)||1));
function color(base:number,factor:number):number {
  const channel=(shift:number)=>Math.min(255,Math.round(((base>>shift)&255)*factor+(factor>1?3:0)));
  return (channel(16)<<16)|(channel(8)<<8)|channel(0);
}
const MATERIAL_CACHE=new Map<number,Material>();
const material=(base:number):Material=>{
  let m=MATERIAL_CACHE.get(base);
  if(!m){m={base,lights:[.64,.79,.92,1.04,1.16,1.29].map(k=>color(base,k))};MATERIAL_CACHE.set(base,m);}
  return m;
};
const YAW: Record<AvatarFacing,number>={east:45,south:-45,north:135,west:-135,'south-east':0,'north-east':90,'south-west':-90,'north-west':180};
function view(facing:AvatarFacing):View{
  const a=YAW[facing]*Math.PI/180,e=20*Math.PI/180;
  const right:V=[Math.cos(a),0,Math.sin(a)];
  const up:V=[Math.sin(a)*Math.sin(e),Math.cos(e),-Math.cos(a)*Math.sin(e)];
  const near:V=[-Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)];
  return {right,up,near,light:unit(add(add(mul(right,-.55),mul(up,.84)),mul(near,.63)))};
}
const planes: [V,number][]=[];
for(let k=0;k<3;k++)for(const s of [-1,1]){const v:V=[0,0,0];v[k]=s;planes.push([v,1]);}
for(const [a,b] of [[0,1],[0,2],[1,2]] as const)for(const s of [-1,1])for(const t of [-1,1]){
  const v:V=[0,0,0];v[a]=s;v[b]=t;planes.push([v,1.72]);
}
function buildAvatar(palette:AvatarPalette,pose:AvatarPose):Solid[]{
  const solids:Solid[]=[];
  const round=(center:V,radii:V,c:number,axes=AXES):void=>{solids.push({center,radii,axes,material:material(c),kind:'round'});};
  const box=(center:V,radii:V,c:number,axes=AXES):void=>{solids.push({center,radii,axes,material:material(c),kind:'bevel'});};
  const link=(a:V,b:V,r:number,d:number,c:number):void=>{
    const delta=sub(b,a),axis=unit(delta);
    const across=unit(cross(axis,Z)),forward=unit(cross(across,axis));
    round(mul(add(a,b),.5),[r,Math.hypot(...delta)*.5+r*.64,d],c,[across,axis,forward]);
  };
  const {skin,hair,shirt,pants,accent,backpack}=palette;
  const trim=0x34323b,shoe=0x343747,sole=0xe1dfd5;
  const sit=pose==='seated',dance=pose.startsWith('dance'),wave=pose.startsWith('wave');
  const motion=pose==='stride-a'?1:pose==='stride-b'?-1:pose==='passing-a'?.28:pose==='passing-b'?-.28:0;
  const passing=pose.startsWith('passing');
  const sway=dance?(pose==='dance-a'?-1.4:1.4):0;
  const low=sit?-9.5:passing?-.8:dance?-1.4:0;
  const body=(x:number,y:number,z:number):V=>[x+sway,y+low,z];
  // Compact student silhouette: short legs, oversized expressive head and broad sneakers.
  for(const side of [-1,1]){
    const phase=motion*side;
    const hip=body(side*3.05,23,0);
    const knee:V=sit?[side*3.2,13,7.6]:[side*3.3+sway/2,13-Math.max(0,phase)*1.1,phase*3.2];
    const foot:V=sit?[side*3.4,4,10]:[side*3.5,3.7+(passing&&phase>0?1.9:0),phase*5.4];
    link(hip,knee,3.7,3.2,pants);
    link(knee,foot,3.0,2.6,color(pants,.9));
    box([foot[0],foot[1]-2.5,foot[2]+1.8],[3.65,1.2,4.9],sole);
    box([foot[0],foot[1]-.6,foot[2]+1.5],[3.55,2.0,4.8],shoe);
    box([foot[0],foot[1]+.6,foot[2]+2.7],[2.55,.5,2.25],color(shoe,1.65));
  }
  box(body(0,22.5,0),[6.1,3.25,3.7],pants);
  // Torso with softly bevelled shoulders / jacket hem, fabric seams, pocket and logo.
  box(body(0,29.3,0),[6.6,8.4,4.05],shirt);
  box(body(0,23.2,.1),[6.55,1.35,4.05],color(shirt,.8));
  if(palette.shirtStyle==='hoodie'){
    round(body(0,35,-1.9),[5.75,3.3,3.8],color(shirt,.84));
    box(body(0,25,4),[3.6,2.0,.65],color(shirt,.83));
    for(const side of [-1,1])box(body(side*1.75,32,4.05),[.5,2.2,.4],accent);
  }else if(palette.shirtStyle==='coat'){
    box(body(0,29,4.0),[1.45,6.4,.45],accent);
    box(body(-3.6,31.7,4.08),[1.35,2.6,.48],color(shirt,.8));
    box(body(3.7,31.7,4.08),[1.35,2.6,.48],color(shirt,1.16));
    box(body(4,27.1,4.05),[1.65,1.55,.38],color(shirt,.79));
    box(body(3.8,32.2,4.5),[1.23,.74,.3],0xcf2673);
  }else if(palette.shirtStyle==='varsity'){
    box(body(0,29,4.14),[.65,6.5,.42],accent);
    for(const y of [26.5,30.2,33.6])round(body(0,y,4.6),[.48,.48,.42],color(accent,.75));
    box(body(3.5,32.1,4.12),[1.6,1.26,.4],accent);
    box(body(0,23.2,4.18),[6.15,.65,.22],accent);
  }else if(palette.shirtStyle==='scrubs'){
    box(body(0,34.5,3.83),[2.4,1.35,.46],color(shirt,.58));
    box(body(3.7,30,4.03),[1.8,1.7,.37],color(shirt,.84));
    box(body(3.8,31.5,4.4),[1.15,.76,.24],accent);
  }else if(palette.shirtStyle==='polo'){
    box(body(0,34.5,3.95),[3.1,1.15,.50],color(shirt,.73));
    box(body(0,32.4,4.06),[.61,1.4,.37],accent);
    round(body(0,32.1,4.5),[.48,.48,.34],0xf0e9d8);
  }else{
    box(body(0,34.5,3.2),[2.9,1.2,1.1],color(shirt,.72));
    box(body(3.3,31.8,4.12),[1.9,1.1,.35],accent);
  }
  if(palette.shirtStyle!=='coat'&&palette.shirtStyle!=='scrubs'){
    box(body(0,29.4,-4.15),[5.25,5.9,2.3],backpack);
    box(body(0,27.8,-6.1),[3.9,2.9,.8],color(backpack,.79));
    box(body(0,31.5,-6.2),[3.5,.6,.55],accent);
    for(const side of [-1,1])box(body(side*5.2,32.6,3.85),[.75,3.6,.36],color(backpack,.73));
  }
  for(const side of [-1,1]){
    const phase=-motion*side,shoulder=body(side*6.6,34,0);
    const raised=wave&&side===-1;
    const elbow=raised?body(-11.5,32.4,1.7):dance?body(side*12.8,31.6,2.1):body(side*7.85,27,phase*2.4+.3);
    const hand=raised?body(pose==='wave-a'?-14.8:-10.8,41.1,2.1):dance?body(side*15,37+side*sway,2.8):sit?body(side*6.6,24,6):body(side*8.0,21.7,phase*4.6+1);
    const sleeve=palette.shirtStyle==='varsity'?accent:shirt;
    const shortSleeve=['tee','polo','scrubs'].includes(palette.shirtStyle);
    link(shoulder,elbow,3.0,2.75,sleeve);
    link(elbow,hand,2.3,2.35,shortSleeve?skin:sleeve);
    round(hand,[2.55,2.75,2.15],skin);
    if(raised)round(add(hand,[1.65,-.45,1]),[1,1.6,.9],skin);
  }
  round(body(0,37.3,0),[3.2,3.5,3],skin);
  const faceStart=solids.length;
  // Original toy-like portrait, with readable eyes and rounded geometric cheeks.
  const H=body(0,45,.2);
  const head=(x:number,y:number,z:number):V=>add(H,[x,y,z]);
  round(H,[9.4,9.0,7.55],skin);
  round(head(0,-4.15,1.3),[8.0,5.7,6.65],skin);
  for(const side of [-1,1]){ round(head(side*8.65,-1.7,.1),[1.9,2.75,2.1],skin);round(head(side*9.05,-1.6,1.18),[.78,1.5,.87],color(skin,.78)); }
  // Softly angular side-swept hair, not an imported game sprite.
  if(palette.hairStyle==='long'||palette.hairStyle==='bun'||palette.hairStyle==='braids'||palette.hairStyle==='wavy'){
    round(head(0,1.0,-3.3),[9.5,9,5.9],hair);
    if(palette.hairStyle==='long'){
      for(const side of [-1,1]){round(head(side*7.25,-4.1,-2.1),[3.1,12.7,4.4],hair);round(head(side*5.9,-9.2,-3.6),[3.7,7.4,3.7],hair);}
    }else if(palette.hairStyle==='braids'){
      for(const side of [-1,1])for(let i=0;i<5;i++){
        round(head(side*(7.3-i*.25),-2.6-i*2.9,-2.5+i*.45),[2.2,2.0,2.4],color(hair,i%2?1.2:1));
        if(i===4)round(head(side*6.3,-14.5,-.7),[1.8,1.45,1.7],accent);
      }
    }else if(palette.hairStyle==='wavy'){
      for(const side of [-1,1])for(let i=0;i<4;i++)round(head(side*(7.4+(i%2)*.45),1.8-i*3.45,-2),[3.5,3.4,3.7],color(hair,1+(i%2)*.16));
    }else round(head(0,10.1,-2.6),[4.5,4.45,4.5],hair);
  }
  if(palette.hairStyle==='curly'){
    round(head(0,4.5,-.7),[9.3,6.6,7.25],hair);
    for(const [x,y,z,r] of [[-7,4,2.2,4],[-6,7,-1,4.4],[-2,8,1.5,4.5],[3,8,0,4.4],[7,5,1.5,4.2],[-4,5,5.1,4.1],[1,5.6,5.1,4.2],[5.5,4.2,4.2,3.7],[-6,4,-4,4],[4,5,-4,4]] as const)round(head(x,y,z),[r,r*.85,r],hair);
  }else if(palette.hairStyle==='buzz'){
    round(head(0,4.9,-.7),[9.15,5.5,7.55],hair);
    round(head(0,1.05,-4),[8.95,4.9,4.4],hair);
  }else if(palette.hairStyle==='cap'){
    round(head(0,4.5,-.35),[9.6,6.35,8.0],shirt);
    box(head(0,2.4,7.1),[8.4,1.05,4.45],shirt);
    box(head(0,4.8,7.20),[2.1,1.45,.65],accent);
    round(head(0,1.2,-4.7),[8.9,3.3,3.4],hair);
  }else{
    round(head(0,4.85,-.75),[9.55,6.1,7.9],hair);
    round(head(0,1.25,-3.9),[9.05,5.8,4.8],hair);
    round(head(-5.2,3.8,3.7),[4.2,4.4,4.3],hair);
    round(head(-1.8,5,4.4),[5.1,3.65,4],hair);
    round(head(4.35,5.6,3.3),[4.9,3.0,4.2],hair);
    for(const side of [-1,1])round(head(side*7.8,1.1,-.3),[1.55,2.9,4.5],hair);
  }
  // Portrait details follow the rounded front surface, making all eight views coherent.
  for(const side of [-1,1]){
    const x=side*3.5,z=6.98;
    if(pose==='blink')box(head(x,.0,z+.2),[1.65,.38,.42],0x332831);
    else{
      box(head(x,.15,z),[1.75,1.85,.83],0xfff4e8);
      box(head(x+.18,.05,z+.84),[.92,1.42,.46],0x302936);
      box(head(x-.19,.67,z+1.17),[.43,.5,.20],0xffffff);
    }
    round(head(x,2.24,z-.42),[1.95,.43,.53],hair);
  }
  for(const side of [-1,1])round(head(side*5.7,-2.6,7.1),[1.45,.68,.55],color(skin,.96));
  round(head(0,-1.65,7.55),[1.1,.9,1.14],skin);
  round(head(0,-4.4,7.17),[2.05,.46,.54],color(skin,.57));
  round(head(.1,-4.88,6.97),[1.5,.35,.38],color(skin,1.13));
  if(palette.accessory==='glasses'||palette.accessory==='sunglasses'){
    for(const side of [-1,1]){
      const x=side*3.5;
      if(palette.accessory==='sunglasses')box(head(x,.12,8.15),[2.6,1.92,.68],0x323740);
      for(const y of [-1.75,2.0])box(head(x,y,8.04),[2.65,.42,.46],trim);
      for(const dx of [-2.52,2.52])box(head(x+dx,.12,8.04),[.39,2.0,.46],trim);
      box(head(side*6.8,.1,5.75),[.48,.42,2.5],trim);
    }
    box(head(0,.65,8.2),[1.4,.38,.36],trim);
  }else if(palette.accessory==='earrings'){
    for(const side of [-1,1])round(head(side*9.1,-3.2,1.07),[.8,1.2,.9],0xe8bb65);
  }else if(palette.accessory==='headphones'){
    for(const side of [-1,1]){
      box(head(side*9.25,-.55,0),[1.6,3.9,3.1],trim);
      box(head(side*10.12,-.55,0),[1.0,3.15,2.5],accent);
    }
    for(let i=0;i<=8;i++){const a=Math.PI*i/8;round(head(Math.cos(a)*9.5,Math.sin(a)*11,-.8),[1.0,1.0,1.7],trim);}
  }
  // Sculpt compact proportions without flattening the face or changing the poses.
  const pivot=37+low;
  for(const [i,solid] of solids.entries()){
    const facial=i>=faceStart;
    const factors:V=facial?[1.10,.99,1.06]:[1.04,.69,1.04];
    solid.center=facial
      ? [sway+(solid.center[0]-sway)*factors[0],pivot*.69+(solid.center[1]-pivot)*factors[1],solid.center[2]*factors[2]]
      : [solid.center[0]*factors[0],solid.center[1]*factors[1],solid.center[2]*factors[2]];
    for(let k=0;k<3;k++){
      const a=solid.axes[k]!;
      const scaled:V=[a[0]*factors[0],a[1]*factors[1],a[2]*factors[2]];
      solid.radii=[...solid.radii] as V;
      solid.radii[k]=solid.radii[k]!*Math.hypot(...scaled);
    }
    // Horizontal / vertical axes stay orthogonal; tilted limbs keep their original solid basis.
  }
  return solids;
}

const WIDTH=AVATAR_PIXEL_WIDTH,HEIGHT=AVATAR_PIXEL_HEIGHT,S=1.02;
const CENTER_X=WIDTH/2,GROUND_Y=HEIGHT-5;
const toLocal=(v:V,axes:Axes,radii:V):V=>[dot(v,axes[0])/radii[0],dot(v,axes[1])/radii[1],dot(v,axes[2])/radii[2]];
function lighting(normal:V,solid:Solid,v:View):number{
  const n=unit(add(add(mul(solid.axes[0],normal[0]/solid.radii[0]),mul(solid.axes[1],normal[1]/solid.radii[1])),mul(solid.axes[2],normal[2]/solid.radii[2])));
  return Math.max(0,Math.min(5,Math.floor(2.45+dot(n,v.light)*3.3)));
}

/** Pure rasterizer: no WebGL dependency, no external assets, deterministic in tests. */
export function renderAvatarPixels(palette:AvatarPalette,facing:AvatarFacing='east',pose:AvatarPose='idle'):Uint8ClampedArray{
  const v=view(facing), solids=buildAvatar(palette,pose);
  const depths=new Float32Array(WIDTH*HEIGHT).fill(-Infinity),rgb=new Uint32Array(WIDTH*HEIGHT),owners=new Int16Array(WIDTH*HEIGHT).fill(-1);
  for(const [id,solid] of solids.entries()){
    // Conservative projected bounds keep texture generation cheap.
    const cx=CENTER_X+dot(solid.center,v.right)*S,cy=GROUND_Y-dot(solid.center,v.up)*S;
    const extent=(axis:V)=>Math.abs(dot(solid.axes[0],axis)*solid.radii[0])+Math.abs(dot(solid.axes[1],axis)*solid.radii[1])+Math.abs(dot(solid.axes[2],axis)*solid.radii[2]);
    const ex=extent(v.right)*S+1,ey=extent(v.up)*S+1;
    const dir=toLocal(v.near,solid.axes,solid.radii),dirSq=dot(dir,dir);
    for(let y=Math.max(1,Math.floor(cy-ey));y<Math.min(HEIGHT-1,Math.ceil(cy+ey));y++)for(let x=Math.max(1,Math.floor(cx-ex));x<Math.min(WIDTH-1,Math.ceil(cx+ex));x++){
      const rayBase=add(mul(v.right,(x+.5-CENTER_X)/S),mul(v.up,(GROUND_Y-y-.5)/S));
      const b=toLocal(sub(rayBase,solid.center),solid.axes,solid.radii);
      let depth:number,normal:V=[0,0,0];
      if(solid.kind==='round'){
        const qb=dot(b,dir),qc=dot(b,b)-1,disc=qb*qb-dirSq*qc;
        if(disc<0)continue;
        depth=(-qb+Math.sqrt(disc))/dirSq;normal=add(b,mul(dir,depth));
      }else{
        let lo=-Infinity,hi=Infinity,miss=false;
        for(const [n,d] of planes){
          const slope=dot(n,dir),dist=d-dot(n,b);
          if(Math.abs(slope)<1e-6){if(dist<0){miss=true;break;}continue;}
          const t=dist/slope;
          if(slope>0){if(t<hi){hi=t;normal=n;}}else lo=Math.max(lo,t);
          if(lo>hi){miss=true;break;}
        }
        if(miss)continue;depth=hi;
      }
      const i=y*WIDTH+x;
      if(depth>depths[i]!){depths[i]=depth;rgb[i]=solid.material.lights[lighting(normal,solid,v)]!;owners[i]=id;}
    }
  }
  const pixels=new Uint8ClampedArray(WIDTH*HEIGHT*4);
  for(let y=1;y<HEIGHT-1;y++)for(let x=1;x<WIDTH-1;x++){
    const i=y*WIDTH+x,j=i*4;
    const neighbors=[i-1,i+1,i-WIDTH,i+WIDTH];
    const own=owners[i]!;
    let c=rgb[i]!;
    if(own<0){
      if(!neighbors.some(n=>owners[n]!>=0))continue;
      c=0x302735;
    }else{
      const seam=neighbors.some(n=>owners[n]!>=0&&owners[n]!==own&&depths[i]!-depths[n]!>2.25&&solids[owners[n]!]!.material.base!==solids[own]!.material.base);
      if(seam)c=color(c,.77);
      if(neighbors.some(n=>owners[n]!<0))c=color(c,.79);
    }
    pixels[j]=c>>16;pixels[j+1]=(c>>8)&255;pixels[j+2]=c&255;pixels[j+3]=255;
  }
  return pixels;
}
