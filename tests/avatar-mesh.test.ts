import {describe,expect,it} from 'vitest';
import {AVATAR_FACINGS,AVATAR_PRESETS,DEFAULT_AVATAR_PALETTE,normalizeAvatarPalette,randomAvatar,HAIR_STYLE_OPTIONS,SHIRT_STYLE_OPTIONS,ACCESSORY_OPTIONS} from '../src/game/world/avatar';
import {AVATAR_PIXEL_HEIGHT,AVATAR_PIXEL_WIDTH,renderAvatarPixels,type AvatarPose} from '../src/game/art/avatar-mesh';
import {movementDirection} from '../src/game/world/controls';

describe('original avatar pixel renderer',()=>{
  it('renders eight distinct, deterministic views with transparent surroundings',()=>{
    const sprites=AVATAR_FACINGS.map(facing=>renderAvatarPixels(DEFAULT_AVATAR_PALETTE,facing));
    expect(new Set(sprites.map(pixels=>pixels.toString())).size).toBe(8);
    expect(sprites[0]).toEqual(renderAvatarPixels(DEFAULT_AVATAR_PALETTE,AVATAR_FACINGS[0]));
    for(const pixels of sprites){
      expect(pixels.length).toBe(AVATAR_PIXEL_WIDTH*AVATAR_PIXEL_HEIGHT*4);
      const opaque=pixels.filter((v,i)=>i%4===3&&v===255).length;
      expect(opaque).toBeGreaterThan(320);
      expect(opaque).toBeLessThan(AVATAR_PIXEL_WIDTH*AVATAR_PIXEL_HEIGHT*.7);
      expect(pixels[3]).toBe(0);
    }
  });
  it('renders the walk cycle, gestures, blink and seated pose',()=>{
    const poses:AvatarPose[]=['idle','blink','stride-a','passing-a','stride-b','passing-b','seated','wave-a','wave-b','dance-a','dance-b'];
    expect(new Set(poses.map(pose=>renderAvatarPixels(DEFAULT_AVATAR_PALETTE,'east',pose).toString())).size).toBe(poses.length);
  });
  it('all preset styles and new clothing options normalize and render',()=>{
    for(const preset of AVATAR_PRESETS)expect(normalizeAvatarPalette(preset.palette)).toEqual(preset.palette);
    for(const {value:hairStyle} of HAIR_STYLE_OPTIONS)expect(renderAvatarPixels({...DEFAULT_AVATAR_PALETTE,hairStyle},'east').some(v=>v>0)).toBe(true);
    for(const {value:shirtStyle} of SHIRT_STYLE_OPTIONS)expect(renderAvatarPixels({...DEFAULT_AVATAR_PALETTE,shirtStyle},'east').some(v=>v>0)).toBe(true);
    for(const {value:accessory} of ACCESSORY_OPTIONS)expect(renderAvatarPixels({...DEFAULT_AVATAR_PALETTE,accessory},'east').some(v=>v>0)).toBe(true);
    const random=randomAvatar(()=>.74);expect(normalizeAvatarPalette(random)).toEqual(random);
  });
});
describe('screen-relative movement',()=>{
  it('maps arrow directions and combinations to the eight grid directions',()=>{
    expect(movementDirection(new Set(['arrowup']))).toEqual({col:-1,row:-1});
    expect(movementDirection(new Set(['d']))).toEqual({col:1,row:-1});
    expect(movementDirection(new Set(['w','d']))).toEqual({col:0,row:-1});
    expect(movementDirection(new Set(['s','a']))).toEqual({col:0,row:1});
    expect(movementDirection(new Set(['a','d']))).toBeNull();
  });
});
