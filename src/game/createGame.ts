import Phaser from 'phaser';
import { CampusScene } from './scenes/CampusScene';

export function createCampusGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#1B1025',
    width: 1280,
    height: 720,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 1280,
      height: 720
    },
    render: {
      pixelArt: true,
      antialias: false,
      roundPixels: true
    },
    scene: [CampusScene]
  });
}