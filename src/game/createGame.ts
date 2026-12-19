import Phaser from 'phaser';
import type { PlaceId } from './world/locations';
import type { CharacterCard } from './world/interactions';
import type { GridPoint } from './world/isometric';
import { DEFAULT_AVATAR_PALETTE, type AvatarPalette } from './world/avatar';
import { CampusScene, type BenchAction } from './scenes/CampusScene';

export interface CampusGameHandle {
  game: Phaser.Game;
  scene: CampusScene;
}

export function createCampusGame(
  parent: HTMLElement,
  displayName: string,
  onLocalMove?: (tile: GridPoint) => void,
  avatarPalette: AvatarPalette = DEFAULT_AVATAR_PALETTE,
  onBenchAction?: (action: BenchAction) => void,
  onPlaceReady?: (id: PlaceId, count: number) => void,
  onCharacterSelected?: (card: CharacterCard | null) => void
): CampusGameHandle {
  const scene = new CampusScene(displayName, onLocalMove, avatarPalette, onBenchAction, onPlaceReady, onCharacterSelected);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#3b304a',
    width: 1280,
    height: 720,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 1280,
      height: 720
    },
    render: {
      pixelArt: true,
      antialias: false,
      roundPixels: true
    },
    scene: [scene]
  });

  return { game, scene };
}
