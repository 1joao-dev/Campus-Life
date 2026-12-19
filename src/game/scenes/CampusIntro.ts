import Phaser from 'phaser';
import { AVATAR_PIXEL_HEIGHT, AVATAR_PIXEL_WIDTH, AVATAR_SCALE, drawAvatarCanvas, type AvatarPose } from '../art/avatar-art';
import { DEFAULT_AVATAR_PALETTE, getAvatarFacing, type AvatarFacing, type AvatarPalette } from '../world/avatar';
import { TILE_WIDTH, TILE_HEIGHT, isWalkableTile } from '../world/campus-layout';
import { isoToScreen, type GridPoint } from '../world/isometric';
import { findPath } from '../world/pathfinding';
import { createCampusEnvironment } from './CampusEnvironment';

interface TourStudent {
  start: GridPoint;
  destination: GridPoint;
  palette: AvatarPalette;
  delay: number;
}
const ACTORS: TourStudent[] = [
  { start: { col: 4, row: 10 }, destination: { col: 10, row: 7 }, delay: 350,
    palette: { ...DEFAULT_AVATAR_PALETTE, skin: 0xf0c9aa, hair: 0x4a2d24, hairStyle: 'bun', shirt: 0xf3f3f3, shirtStyle: 'coat', accessory: 'glasses' } },
  { start: { col: 10, row: 13 }, destination: { col: 6, row: 11 }, delay: 950,
    palette: { ...DEFAULT_AVATAR_PALETTE, hairStyle: 'curly', accessory: 'headphones', skin: 0x9b6049, shirt: 0x315c73, backpack: 0xd5006d } },
  { start: { col: 17, row: 11 }, destination: { col: 12, row: 12 }, delay: 1550,
    palette: { ...DEFAULT_AVATAR_PALETTE, skin: 0x704633, hairStyle: 'cap', shirt: 0x8b0047, shirtStyle: 'tee', accent: 0xf0c76c } },
  { start: { col: 20, row: 13 }, destination: { col: 17, row: 13 }, delay: 2100,
    palette: { ...DEFAULT_AVATAR_PALETTE, skin: 0xd49a75, hairStyle: 'long', shirt: 0x477e55, accessory: 'glasses' } }
];

class CampusIntroScene extends Phaser.Scene {
  private readonly ready: () => void;
  constructor(ready: () => void) { super('CampusIntroScene'); this.ready = ready; }

  create(): void {
    const project = (tile: GridPoint) => isoToScreen(tile, { x: 556, y: 130 }, TILE_WIDTH, TILE_HEIGHT);
    this.cameras.main.setBackgroundColor('#24182e');
    createCampusEnvironment(this, project);
    ACTORS.forEach((actor, index) => {
      const point = project(actor.start);
      const person = this.add.container(point.x, point.y).setDepth(point.y + 3);
      const shadow = this.add.ellipse(0, 0, 32, 13, 0x293d3b, .22);
      const texture = (facing: AvatarFacing, pose: AvatarPose): string => {
        const key = `intro-student-${index}-${facing}-${pose}`;
        if (!this.textures.exists(key)) this.textures.addCanvas(key, drawAvatarCanvas(actor.palette, facing, pose));
        return key;
      };
      const sprite = this.add.image(0, 0, texture('east','idle')).setOrigin(.5,.965).setDisplaySize(AVATAR_PIXEL_WIDTH * AVATAR_SCALE, AVATAR_PIXEL_HEIGHT * AVATAR_SCALE);
      person.add([shadow,sprite]);
      let tile = actor.start;
      let destination = actor.destination;
      let facing: AvatarFacing = 'east';
      let stride = false;
      const stroll = (): void => {
        const path = findPath(tile, destination, isWalkableTile, true);
        if (!path?.length) return;
        let step = 0;
        const move = (): void => {
          const nextTile = path[step];
          if (!nextTile) {
            sprite.setTexture(texture(facing,'idle'));
            destination = destination === actor.destination ? actor.start : actor.destination;
            this.time.delayedCall(1050 + index * 260, stroll);
            return;
          }
          facing = getAvatarFacing(tile,nextTile);
          stride = !stride;
          sprite.setTexture(texture(facing,stride?'stride-a':'stride-b'));
          const p = project(nextTile);
          this.tweens.add({ targets: person, x: p.x, y: p.y, duration: 310, ease: 'Linear',
            onUpdate: () => person.setDepth(person.y + 3),
            onComplete: () => { tile = nextTile; step++; move(); } });
        };
        move();
      };
      this.time.delayedCall(actor.delay, stroll);
    });
    this.ready();
  }
}

export interface CampusIntroHandle { setPaused: (paused: boolean) => void; destroy: () => void }

/** Uses the same world and student art as gameplay, without entering the multiplayer room. */
export function createCampusIntro(parent: HTMLElement, onReady: () => void): CampusIntroHandle {
  let paused = false;
  let destroyed = false;
  const scene = new CampusIntroScene(() => {
    if (destroyed) return;
    onReady();
    if (paused) scene.scene.pause();
  });
  const game = new Phaser.Game({
    type: Phaser.CANVAS, parent, width: 1280, height: 720,
    backgroundColor: '#2a2038', banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: 1280, height: 720 },
    render: { pixelArt: true, antialias: false, roundPixels: true },
    input: { keyboard: false, mouse: false, touch: false },
    fps: { target: 30, forceSetTimeOut: false }, scene: [scene]
  });
  return {
    setPaused(value) {
      paused = value;
      if (!destroyed && scene.sys.isActive() && value) scene.scene.pause();
      else if (!destroyed && scene.sys.isPaused() && !value) scene.scene.resume();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      game.destroy(true);
    }
  };
}
