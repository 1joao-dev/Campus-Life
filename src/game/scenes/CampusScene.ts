import Phaser from 'phaser';
import { CAMPUS_GRID, isWalkableTile, PLAYER_START } from '../world/campus-layout';
import { findPath } from '../world/pathfinding';
import {
  isoToScreen,
  roundToTile,
  screenToIso,
  type GridPoint,
  type ScreenPoint
} from '../world/isometric';

const TILE_WIDTH = 56;
const TILE_HEIGHT = 28;

interface CharacterPalette {
  shirt: number;
  pants: number;
  hair: number;
  skin: number;
  accent: number;
  hairStyle: 'curly' | 'long' | 'cap' | 'short';
  accessory?: 'glasses' | 'headphones' | 'none';
}

const STUDENTS: Array<{ tile: GridPoint; name: string; palette: CharacterPalette; bubble?: string }> = [
  {
    tile: { col: 4, row: 10 },
    name: 'MARINA',
    palette: { shirt: 0xd5006d, pants: 0x33465d, hair: 0x5b3828, skin: 0xe3b18c, accent: 0xf4e7d5, hairStyle: 'long', accessory: 'glasses' },
    bubble: 'Bora pra aula?'
  },
  {
    tile: { col: 11, row: 8 },
    name: 'CAIO',
    palette: { shirt: 0x252630, pants: 0x34475d, hair: 0x292329, skin: 0x9b6049, accent: 0xd5006d, hairStyle: 'curly', accessory: 'headphones' },
    bubble: 'Partiu cantina!'
  },
  {
    tile: { col: 17, row: 11 },
    name: 'LIA',
    palette: { shirt: 0xf3f3f3, pants: 0x4d5369, hair: 0x32241e, skin: 0xc98763, accent: 0xd5006d, hairStyle: 'long', accessory: 'none' }
  },
  {
    tile: { col: 8, row: 14 },
    name: 'RAFAEL',
    palette: { shirt: 0x315c73, pants: 0x303b4b, hair: 0x3b2922, skin: 0xb87d5c, accent: 0xf0c76c, hairStyle: 'cap', accessory: 'none' }
  }
];

export class CampusScene extends Phaser.Scene {
  private origin: ScreenPoint = { x: 640, y: 185 };
  private playerTile: GridPoint = { ...PLAYER_START };
  private player!: Phaser.GameObjects.Container;
  private readonly displayName: string;

  constructor(displayName: string) {
    super('CampusScene');
    this.displayName = displayName;
  }

  preload(): void {
    this.load.svg('campus-world', '/assets/world/campus-plaza.svg', {
      width: 1280,
      height: 720
    });
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#8cccf0');
    this.origin = { x: this.scale.width / 2, y: 185 };
    this.add.image(640, 360, 'campus-world').setOrigin(0.5).setDepth(-1000);

    this.createStudents();
    this.createPlayer();

    this.input.on('pointerdown', this.handlePointer, this);
    this.input.keyboard?.on('keydown', this.handleKeyboard, this);
  }

  private tileToScreen(tile: GridPoint): ScreenPoint {
    return isoToScreen(tile, this.origin, TILE_WIDTH, TILE_HEIGHT);
  }

  private createStudents(): void {
    for (const student of STUDENTS) {
      this.createCharacter(student.tile, student.name, student.palette, false, student.bubble);
    }
  }

  private createPlayer(): void {
    this.player = this.createCharacter(
      this.playerTile,
      this.displayName.toUpperCase(),
      {
        shirt: 0xd5006d,
        pants: 0x29384d,
        hair: 0x30211d,
        skin: 0xc98763,
        accent: 0xf3f3f3,
        hairStyle: 'short',
        accessory: 'none'
      },
      true
    );
  }

  private createCharacter(
    tile: GridPoint,
    name: string,
    palette: CharacterPalette,
    isPlayer: boolean,
    bubble?: string
  ): Phaser.GameObjects.Container {
    const p = this.tileToScreen(tile);
    const character = this.add.container(p.x, p.y).setDepth(p.y + 35);
    const body = this.add.container(0, 0);
    const shadow = this.add.ellipse(0, 5, 28, 10, 0x25412b, 0.28);
    const backpack = this.add.rectangle(12, -26, 8, 22, palette.accent)
      .setStrokeStyle(1, 0x44313a);
    const leftLeg = this.add.rectangle(-5, -3, 8, 17, palette.pants)
      .setStrokeStyle(1, 0x263243);
    const rightLeg = this.add.rectangle(5, -3, 8, 17, palette.pants)
      .setStrokeStyle(1, 0x263243);
    const leftShoe = this.add.rectangle(-6, 7, 11, 5, 0x29252a);
    const rightShoe = this.add.rectangle(6, 7, 11, 5, 0x29252a);
    const leftArm = this.add.rectangle(-13, -25, 7, 19, palette.skin)
      .setStrokeStyle(1, 0x825944);
    const rightArm = this.add.rectangle(13, -25, 7, 19, palette.skin)
      .setStrokeStyle(1, 0x825944);
    const torso = this.add.rectangle(0, -27, 22, 23, palette.shirt)
      .setStrokeStyle(2, 0x3b3440);
    const collar = this.add.rectangle(0, -39, 8, 4, palette.accent);
    const neck = this.add.rectangle(0, -42, 7, 7, palette.skin);
    const face = this.add.rectangle(0, -54, 19, 20, palette.skin)
      .setStrokeStyle(1, 0x805641);
    const hairTop = this.add.rectangle(0, -64, 22, 8, palette.hair);
    const hairSide = this.add.rectangle(-9, -57, 5, 13, palette.hair);
    const hairDetails = this.add.graphics();
    const eyeLeft = this.add.rectangle(-4, -54, 2, 3, 0x29232a);
    const eyeRight = this.add.rectangle(4, -54, 2, 3, 0x29232a);
    const mouth = this.add.rectangle(0, -47, 4, 1, 0x8c4d4a);
    const shirtMark = this.add.text(0, -28, 'A', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#' + palette.accent.toString(16).padStart(6, '0')
    }).setOrigin(0.5);

    if (palette.hairStyle === 'curly') {
      hairDetails.fillStyle(palette.hair, 1);
      for (const [x, y] of [[-9, -67], [-3, -72], [4, -70], [10, -66], [0, -65]] as const) {
        hairDetails.fillRect(x, y, 7, 7);
      }
    } else if (palette.hairStyle === 'long') {
      hairDetails.fillStyle(palette.hair, 1);
      hairDetails.fillRect(7, -62, 5, 28);
      hairDetails.fillRect(-11, -61, 5, 25);
      hairDetails.fillRect(-7, -69, 14, 5);
    } else if (palette.hairStyle === 'cap') {
      hairDetails.fillStyle(0xd5006d, 1);
      hairDetails.fillRect(-12, -69, 24, 6);
      hairDetails.fillRect(-6, -75, 14, 7);
      hairDetails.fillStyle(0xf3f3f3, 1);
      hairDetails.fillRect(-2, -73, 5, 3);
    } else {
      hairDetails.fillStyle(palette.hair, 1);
      hairDetails.fillRect(-8, -67, 16, 4);
      hairDetails.fillRect(5, -64, 7, 5);
    }

    body.add([
      shadow, backpack, leftLeg, rightLeg, leftShoe, rightShoe,
      leftArm, rightArm, torso, collar, neck, face,
      hairTop, hairSide, hairDetails, eyeLeft, eyeRight, mouth, shirtMark
    ]);

    if (palette.accessory === 'glasses') {
      const glasses = this.add.graphics();
      glasses.lineStyle(2, 0x35313a, 1);
      glasses.strokeRect(-8, -59, 8, 7);
      glasses.strokeRect(1, -59, 8, 7);
      glasses.lineBetween(0, -56, 1, -56);
      body.add(glasses);
    }

    if (palette.accessory === 'headphones') {
      const headphones = this.add.graphics();
      headphones.lineStyle(3, 0x30333c, 1);
      headphones.beginPath();
      headphones.arc(0, -57, 13, Math.PI, Math.PI * 2, false);
      headphones.strokePath();
      headphones.fillStyle(0xd5006d, 1);
      headphones.fillRect(-14, -59, 4, 10);
      headphones.fillRect(10, -59, 4, 10);
      body.add(headphones);
    }

    character.add(body);

    const nameTag = this.add.text(0, -91, name, {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: isPlayer ? '#8b0047' : '#24182c',
      padding: { x: 7, y: 4 },
      letterSpacing: 0.6
    }).setOrigin(0.5).setStroke('#f3f3f3', isPlayer ? 1 : 0);
    character.add(nameTag);

    this.tweens.add({
      targets: body,
      y: -1.2,
      duration: 760 + (name.length * 17),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });

    if (bubble) {
      const bubbleContainer = this.add.container(31, -82);
      const bubbleShape = this.add.rectangle(0, 0, Math.max(94, bubble.length * 6.4 + 24), 27, 0xfff8ed)
        .setStrokeStyle(2, 0x7a5260);
      const bubbleText = this.add.text(0, 0, bubble, {
        fontFamily: 'Inter, sans-serif',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#382b36'
      }).setOrigin(0.5);
      const tail = this.add.graphics();
      tail.fillStyle(0xfff8ed, 1);
      tail.fillTriangle(-34, 10, -23, 10, -30, 19);
      tail.lineStyle(1, 0x7a5260, 1);
      tail.lineBetween(-34, 10, -30, 19);
      tail.lineBetween(-30, 19, -23, 10);
      bubbleContainer.add([bubbleShape, bubbleText, tail]);
      character.add(bubbleContainer);
    }

    return character;
  }

  private handlePointer(pointer: Phaser.Input.Pointer): void {
    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const fractionalTile = screenToIso(worldPoint, this.origin, TILE_WIDTH, TILE_HEIGHT);
    const target = roundToTile(fractionalTile);
    if (!isWalkableTile(target)) return;
    this.moveTo(target);
  }

  private handleKeyboard(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
    const directions: Record<string, GridPoint> = {
      arrowup: { col: 0, row: -1 },
      w: { col: 0, row: -1 },
      arrowright: { col: 1, row: 0 },
      d: { col: 1, row: 0 },
      arrowdown: { col: 0, row: 1 },
      s: { col: 0, row: 1 },
      arrowleft: { col: -1, row: 0 },
      a: { col: -1, row: 0 }
    };
    const direction = directions[key];
    if (!direction) return;
    event.preventDefault();
    this.moveTo({
      col: this.playerTile.col + direction.col,
      row: this.playerTile.row + direction.row
    });
  }

  private moveTo(target: GridPoint): void {
    const path = findPath(this.playerTile, target, isWalkableTile);
    if (!path || path.length === 0) return;

    this.tweens.killTweensOf(this.player);
    let stepIndex = 0;
    const moveNext = (): void => {
      const nextTile = path[stepIndex];
      if (!nextTile) return;
      const nextPosition = this.tileToScreen(nextTile);
      this.tweens.add({
        targets: this.player,
        x: nextPosition.x,
        y: nextPosition.y,
        duration: 135,
        ease: 'Linear',
        onComplete: () => {
          this.playerTile = nextTile;
          this.player.setDepth(nextPosition.y + 35);
          stepIndex += 1;
          moveNext();
        }
      });
    };
    moveNext();
  }
}
