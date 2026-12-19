import type { AvatarFacing, AvatarPalette } from '../world/avatar';

export type AvatarPose = 'idle' | 'stride-a' | 'stride-b' | 'seated';
export const AVATAR_PIXEL_WIDTH = 36;
export const AVATAR_PIXEL_HEIGHT = 52;
export const AVATAR_SCALE = 1.8;

function shade(color: number, factor: number): string {
  const channel = (shift: number): number => Math.min(255, Math.round(((color >> shift) & 255) * factor));
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
}

type Pixel = readonly [number, number];

/** Original pixel sprites with a three-quarter silhouette, articulated limbs and hand-drawn pixel clusters. */
export function drawAvatarCanvas(palette: AvatarPalette, facing: AvatarFacing = 'east', pose: AvatarPose = 'idle'): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_PIXEL_WIDTH; canvas.height = AVATAR_PIXEL_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;
  const ink = '#302631', skin = shade(palette.skin, 1), skinDark = shade(palette.skin, .72), skinLight = shade(palette.skin, 1.19);
  const hair = shade(palette.hair, 1), hairDark = shade(palette.hair, .62), hairLight = shade(palette.hair, 1.55);
  const shirt = shade(palette.shirt, 1), shirtDark = shade(palette.shirt, .66), shirtLight = shade(palette.shirt, 1.24);
  const pants = shade(palette.pants, 1), pantsDark = shade(palette.pants, .68), pantsLight = shade(palette.pants, 1.33);
  const accent = shade(palette.accent, 1), bag = shade(palette.backpack, 1);
  const back = facing === 'north' || facing === 'west';
  if (facing === 'south' || facing === 'west') { ctx.translate(36, 0); ctx.scale(-1, 1); }
  const sit = pose === 'seated';
  const stride = pose === 'stride-a' ? 1 : pose === 'stride-b' ? -1 : 0;
  if (sit) ctx.translate(0, 6);
  const rect = (x: number,y: number,w: number,h: number,c: string): void => { ctx.fillStyle=c; ctx.fillRect(x,y,w,h); };
  // Integer scanlines, not anti-aliased vector contours.
  const poly = (points: readonly Pixel[], color: string, dx=0, dy=0): void => {
    const ys=points.map(p=>p[1]); ctx.fillStyle=color;
    for(let y=Math.min(...ys);y<Math.max(...ys);y++){
      const cross:number[]=[];
      for(let i=0;i<points.length;i++){const a=points[i]!,b=points[(i+1)%points.length]!;
        if((a[1]<=y+.5 && b[1]>y+.5)||(b[1]<=y+.5 && a[1]>y+.5)) cross.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));
      }
      cross.sort((a,b)=>a-b);
      for(let i=0;i+1<cross.length;i+=2){const l=Math.ceil(cross[i]!-.5),r=Math.ceil(cross[i+1]!-.5);if(r>l)ctx.fillRect(l+dx,y+dy,r-l,1);}
    }
  };
  const limb = (x:number,y:number,front:boolean,step:number):void=>{
    if(sit){
      poly([[x,y],[x+7,y],[x+12,y+5],[x+11,y+9],[x+5,y+9],[x+1,y+5]],ink);
      poly([[x+1,y+1],[x+6,y+1],[x+11,y+5],[x+10,y+7],[x+5,y+7]],front?pants:pantsDark);
      rect(x+9,y+7,6,3,ink);rect(x+10,y+8,4,1,'#e8e8e7');
    } else {
      const off=step*2;
      poly([[x,y],[x+7,y],[x+6+off,y+9],[x+5+off,y+14],[x+off,y+14],[x-1+off,y+8]],ink);
      poly([[x+1,y+1],[x+6,y+1],[x+5+off,y+9],[x+4+off,y+13],[x+off+1,y+13],[x+off,y+8]],front?pants:pantsDark);
      poly([[x+2,y+1],[x+4,y+1],[x+2+off,y+11],[x+1+off,y+11]],front?pantsLight:pants);
      poly([[x+off-1,y+12],[x+off+5,y+12],[x+off+8,y+15],[x+off+8,y+17],[x+off-2,y+17],[x+off-2,y+15]],ink);
      rect(x+off,y+14,5,1,'#50535a');rect(x+off-1,y+16,8,1,'#dedbd7');
    }
  };
  // Far arm, articulated pants and angled shoes.
  const arm = (x:number,y:number,front:boolean,step:number):void=>{
    poly([[x,y],[x+5,y],[x+6,y+7],[x+5+step,y+13],[x+1+step,y+13],[x-1,y+8]],ink);
    poly([[x+1,y+1],[x+4,y+1],[x+5,y+7],[x+4+step,y+11],[x+2+step,y+11],[x,y+7]],front?shirt:shirtDark);
    poly([[x+step,y+10],[x+5+step,y+10],[x+5+step,y+14],[x+3+step,y+15],[x+step,y+14]],ink);
    rect(x+1+step,y+11,3,3,front?skin:skinDark);rect(x+1+step,y+11,1,2,skinLight);
  };
  arm(8,25,false,-stride); limb(13,34,false,-stride); limb(20,34,true,stride);
  // Slim torso, shoulder line and layered garments.
  poly([[11,24],[16,21],[22,22],[27,25],[27,35],[24,39],[12,39],[10,34]],ink);
  poly([[12,25],[16,22],[22,23],[26,26],[25,35],[23,38],[13,38],[11,34]],shirt);
  poly([[12,26],[15,24],[15,35],[13,36],[12,33]],shirtLight);
  poly([[23,24],[26,26],[25,35],[23,38],[21,38],[23,30]],shirtDark);
  rect(14,37,9,1,shirtDark);
  if(back){
    poly([[12,24],[18,23],[23,26],[23,35],[21,37],[12,36]],ink);
    poly([[13,25],[18,24],[22,27],[22,34],[20,36],[13,35]],bag);
    rect(14,26,5,2,shade(palette.backpack,1.3));rect(14,32,6,2,accent);
  }else if(palette.shirtStyle==='hoodie'){
    poly([[14,24],[17,25],[22,24],[21,28],[17,29]],shirtDark);rect(17,28,1,4,accent);rect(21,28,1,4,accent);
    poly([[15,33],[22,33],[23,36],[14,36]],shirtDark);rect(16,34,5,1,shirtLight);
  }else if(palette.shirtStyle==='coat'){
    poly([[15,24],[18,27],[17,31],[14,27]],shirtDark);poly([[22,24],[19,28],[20,31],[23,27]],shirtLight);
    rect(18,27,2,10,accent);rect(21,32,3,2,shirtDark);rect(22,29,2,2,'#e04b98');
  }else{
    rect(16,24,6,2,shirtDark);rect(22,29,3,2,accent);
    if(!back){rect(12,25,2,9,bag);rect(13,26,1,5,shade(palette.backpack,1.3));}
  }
  arm(24,26,true,stride);
  // Neck and hair fall behind the face.
  rect(17,20,6,5,ink);rect(18,21,4,3,skinDark);
  if(palette.hairStyle==='long'){
    poly([[9,8],[14,3],[24,4],[28,9],[29,24],[25,29],[21,26],[12,27],[8,22]],ink);
    poly([[10,8],[14,4],[24,5],[27,10],[28,23],[25,27],[22,25],[13,26],[9,21]],hair);
    poly([[10,12],[12,11],[13,23],[11,24]],hairLight);
  }
  if(palette.hairStyle==='bun'){
    poly([[12,6],[12,3],[15,0],[21,0],[24,3],[24,7]],ink);
    poly([[13,5],[13,3],[16,1],[20,1],[23,4],[22,6]],hair);rect(15,2,5,1,hairLight);
  }
  // Cheek, jaw and a small profile nose; dark edges follow the contour rather than boxes.
  poly([[12,5],[22,4],[27,7],[29,11],[29,16],[31,18],[29,20],[28,23],[24,25],[17,24],[12,21],[10,17],[10,10]],ink);
  poly([[13,6],[22,5],[26,8],[28,12],[28,16],[29,18],[28,19],[27,22],[24,24],[17,23],[13,20],[11,16],[11,11]],skin);
  poly([[12,10],[15,9],[15,19],[18,22],[24,23],[23,24],[17,23],[13,20],[11,16]],skinDark);
  poly([[17,8],[24,8],[27,11],[27,14],[24,13],[18,13]],skinLight);
  if(back){
    poly([[11,8],[14,5],[23,5],[28,9],[29,17],[26,22],[17,23],[12,20],[10,14]],ink);
    poly([[12,9],[15,6],[23,6],[27,10],[28,17],[25,21],[17,22],[13,19],[11,14]],hair);
    poly([[13,10],[16,7],[22,7],[20,10],[15,13],[14,18],[12,16]],hairLight);
    poly([[25,9],[27,11],[27,17],[25,20],[22,21],[24,16]],hairDark);
    rect(26,18,2,3,skinDark);
  }else{
    rect(18,13,4,1,hairDark);rect(26,13,2,1,hairDark);
    rect(19,15,3,3,'#f8f2e9');rect(26,15,2,3,'#f8f2e9');
    rect(20,15,2,3,ink);rect(27,15,1,3,ink);rect(20,15,1,1,'#ffffff');
    rect(24,18,2,1,skinDark);rect(23,21,4,1,'#8d5050');rect(24,22,2,1,skinLight);
    rect(13,16,3,4,skinDark);rect(14,16,2,3,skin);
  }
  // Distinct hair silhouettes. Front hair is asymmetrical and sits over the forehead.
  if(!back){
    poly([[10,11],[10,7],[14,4],[21,3],[26,5],[29,8],[29,11],[25,10],[23,12],[18,10],[15,13],[12,14]],ink);
    poly([[11,10],[11,7],[15,5],[21,4],[26,6],[28,9],[25,9],[23,11],[18,9],[15,12],[12,13]],hair);
    poly([[13,7],[16,5],[21,5],[24,7],[19,7],[15,9]],hairLight);
  }
  if(palette.hairStyle==='curly'){
    for(const [x,y] of [[10,7],[13,4],[17,2],[22,3],[26,6],[9,11],[15,8]] as const){
      poly([[x,y+2],[x+2,y],[x+5,y],[x+7,y+3],[x+6,y+6],[x+1,y+6]],ink);
      poly([[x+1,y+2],[x+2,y+1],[x+5,y+1],[x+6,y+3],[x+5,y+5],[x+2,y+5]],hair);rect(x+2,y+1,3,1,hairLight);
    }
  }else if(palette.hairStyle==='cap'){
    poly([[10,9],[11,5],[16,2],[23,3],[28,6],[29,10],[23,12],[11,12]],ink);
    poly([[11,9],[12,6],[16,3],[23,4],[27,7],[28,10],[23,11],[12,11]],shirt);
    rect(15,5,6,2,shirtLight);rect(23,6,3,3,accent);
    if(!back){poly([[22,10],[29,9],[34,12],[33,14],[27,14],[22,12]],ink);poly([[23,10],[29,10],[33,12],[28,13],[23,12]],shirtDark);}
  }else if(palette.hairStyle==='long' && !back){
    poly([[11,10],[15,9],[15,16],[13,22],[11,22],[9,18]],hairDark);rect(11,12,2,7,hairLight);
  }
  if(palette.accessory==='glasses' && !back){
    rect(17,14,6,1,ink);rect(17,15,1,5,ink);rect(22,15,1,5,ink);rect(17,19,6,1,ink);
    rect(25,14,5,1,ink);rect(25,15,1,5,ink);rect(29,15,1,5,ink);rect(25,19,5,1,ink);rect(23,16,2,1,ink);rect(14,15,3,1,ink);rect(18,15,3,1,'#b8e2e3');
  }else if(palette.accessory==='headphones'){
    poly([[10,15],[10,6],[15,2],[23,2],[28,6],[29,14],[27,14],[26,7],[22,4],[16,4],[12,7],[12,15]],ink);
    rect(10,13,5,8,ink);rect(11,14,3,6,accent);rect(27,13,4,7,ink);rect(28,14,2,5,accent);
  }
  return canvas;
}
