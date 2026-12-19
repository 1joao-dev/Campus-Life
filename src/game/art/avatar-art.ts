import type { AvatarFacing, AvatarPalette } from '../world/avatar';
import { AVATAR_PIXEL_HEIGHT, AVATAR_PIXEL_WIDTH, renderAvatarPixels, type AvatarPose } from './avatar-mesh';
export { AVATAR_PIXEL_HEIGHT, AVATAR_PIXEL_WIDTH, AVATAR_SCALE, type AvatarPose } from './avatar-mesh';

/** Project-owned pixel sprites, rendered from a custom layered avatar model. */
export function drawAvatarCanvas(palette: AvatarPalette, facing: AvatarFacing = 'east', pose: AvatarPose = 'idle'): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width=AVATAR_PIXEL_WIDTH;canvas.height=AVATAR_PIXEL_HEIGHT;
  const ctx=canvas.getContext('2d');
  if(ctx){
    ctx.imageSmoothingEnabled=false;
    const pixels=ctx.createImageData(canvas.width,canvas.height);
    pixels.data.set(renderAvatarPixels(palette,facing,pose));
    ctx.putImageData(pixels,0,0);
  }
  return canvas;
}
