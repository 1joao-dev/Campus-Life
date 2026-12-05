import Phaser from 'phaser';
import { CAMPUS_GRID, isWalkableTile, PLAYER_START } from '../world/campus-layout';
import { CAMPUS_BENCHES, createCampusEnvironment } from './CampusEnvironment';
import type { CampusPlayer } from '../world/campus-player';
import { findPath } from '../world/pathfinding';
import {
  DEFAULT_AVATAR_PALETTE,
  getAvatarFacing,
  type AvatarFacing,
  type AvatarPalette
} from '../world/avatar';
import {
  isoToScreen,
  roundToTile,
  screenToIso,
  type GridPoint,
  type ScreenPoint
} from '../world/isometric';

const TILE_WIDTH = 56.1;
const TILE_HEIGHT = 28.7;
const HALF_TILE_WIDTH = TILE_WIDTH / 2;

type CharacterPalette = AvatarPalette;

interface CharacterAnimationParts {
  body: Phaser.GameObjects.Container;
  leftLeg: Phaser.GameObjects.Container;
  rightLeg: Phaser.GameObjects.Container;
  leftArm: Phaser.GameObjects.Container;
  rightArm: Phaser.GameObjects.Container;
}

interface Student {
  tile: GridPoint;
  name: string;
  palette: CharacterPalette;
  bubble?: string;
}

const STUDENTS: Student[] = [
  {
    tile: { col: 4, row: 10 },
    name: 'MARINA',
    palette: {
      shirt: 0xd5006d, pants: 0x33465d, hair: 0x5b3828, skin: 0xe3b18c,
      accent: 0xf4e7d5, hairStyle: 'long', shirtStyle: 'hoodie',
      accessory: 'glasses', backpack: 0x8b0047
    },
    bubble: 'Bora pra aula?'
  },
  {
    tile: { col: 14, row: 13 },
    name: 'CAIO',
    palette: {
      shirt: 0x26242d, pants: 0x34475d, hair: 0x292329, skin: 0x9b6049,
      accent: 0xd5006d, hairStyle: 'curly', shirtStyle: 'tee',
      accessory: 'headphones', backpack: 0xd5006d
    },
    bubble: 'Partiu cantina!'
  },
  {
    tile: { col: 17, row: 11 },
    name: 'LIA',
    palette: {
      shirt: 0xf3f3f3, pants: 0x4d5369, hair: 0x32241e, skin: 0xc98763,
      accent: 0xd5006d, hairStyle: 'long', shirtStyle: 'coat',
      accessory: 'none', backpack: 0x315c73
    }
  },
  {
    tile: { col: 8, row: 14 },
    name: 'RAFAEL',
    palette: {
      shirt: 0x315c73, pants: 0x303b4b, hair: 0x3b2922, skin: 0xb87d5c,
      accent: 0xf0c76c, hairStyle: 'cap', shirtStyle: 'hoodie',
      accessory: 'none', backpack: 0x8b0047
    }
  },
  {
    tile: { col: 2, row: 13 },
    name: 'BIA',
    palette: {
      shirt: 0xf3f3f3, pants: 0x56384b, hair: 0x4a2d24, skin: 0xe5b38f,
      accent: 0xd5006d, hairStyle: 'bun', shirtStyle: 'coat',
      accessory: 'glasses', backpack: 0x8b0047
    },
    bubble: 'Oi, gente! ✨'
  },
  {
    tile: { col: 20, row: 13 },
    name: 'MATEUS',
    palette: {
      shirt: 0x8b0047, pants: 0x27384c, hair: 0x211d23, skin: 0x704633,
      accent: 0xf3f3f3, hairStyle: 'short', shirtStyle: 'tee',
      accessory: 'none', backpack: 0x315c73
    }
  }
];

export class CampusScene extends Phaser.Scene {
  private origin: ScreenPoint = { x: 640, y: 185 };
  private playerTile: GridPoint = { ...PLAYER_START };
  private player!: Phaser.GameObjects.Container;
  private readonly displayName: string;
  private readonly onLocalMove?: (tile: GridPoint) => void;
  private readonly remotePlayers = new Map<string, Phaser.GameObjects.Container>();
  private readonly remoteTiles = new Map<string, GridPoint>();
  private readonly remoteAvatarKeys = new Map<string, string>();
  private readonly characterParts = new WeakMap<Phaser.GameObjects.Container, CharacterAnimationParts>();
  private actionHint!: Phaser.GameObjects.Text;
  private isSeated = false;
  private isWalking = false;
  private currentFacing: AvatarFacing = 'south';
  private avatarPalette: AvatarPalette;

  constructor(
    displayName: string,
    onLocalMove?: (tile: GridPoint) => void,
    avatarPalette: AvatarPalette = DEFAULT_AVATAR_PALETTE
  ) {
    super('CampusScene');
    this.displayName = displayName;
    this.onLocalMove = onLocalMove;
    this.avatarPalette = { ...avatarPalette };
  }

  preload(): void {
    this.load.svg('campus-plaza', '/assets/world/campus-plaza.svg', {
      width: 1280,
      height: 720
    });
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#a9d7e9');
    // Os pontos da grade representam o centro dos tiles da praça ilustrada.
    // O cenário SVG é a arte oficial do conceito; a grade e os avatares continuam interativos.
    this.origin = { x: this.scale.width / 2, y: 178 };

    if (this.textures.exists('campus-plaza')) {
      this.add.image(0, 0, 'campus-plaza')
        .setOrigin(0, 0)
        .setDisplaySize(1280, 720)
        .setDepth(-2000);
    } else {
      createCampusEnvironment(this, (tile) => this.tileToScreen(tile));
    }
    this.createStudents();
    this.createPlayer();

    this.actionHint = this.add.text(0, 0, '', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: '#8b0047',
      padding: { x: 10, y: 7 },
      stroke: '#1b1026',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(10000).setVisible(false);

    this.input.on('pointerdown', this.handlePointer, this);
    this.input.keyboard?.on('keydown', this.handleKeyboard, this);
  }

  update(): void {
    const nearbyBench = CAMPUS_BENCHES.some((bench) => {
      const distance = Math.abs(this.playerTile.col - bench.seatTile.col)
        + Math.abs(this.playerTile.row - bench.seatTile.row);
      return distance <= 1;
    });
    const showHint = this.isSeated || nearbyBench;
    this.actionHint.setVisible(showHint);
    if (!showHint) return;
    this.actionHint.setText(this.isSeated ? 'E  ·  LEVANTAR' : 'E  ·  SENTAR');
    this.actionHint.setPosition(this.player.x, this.player.y - 145);
    this.actionHint.setDepth(this.player.depth + 1000);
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
      this.avatarPalette,
      true
    );
    this.setCharacterFacing(this.player, this.currentFacing);
  }

  public setAvatarPalette(palette: AvatarPalette): void {
    this.avatarPalette = { ...palette };
    if (!this.player) return;

    this.tweens.killTweensOf(this.player);
    this.stopWalkAnimation(this.player, false);
    this.player.destroy();
    this.player = this.createCharacter(
      this.playerTile,
      this.displayName.toUpperCase(),
      this.avatarPalette,
      true
    );
    this.setCharacterFacing(this.player, this.currentFacing);
    if (this.isSeated) this.sitDown();
    else this.stopWalkAnimation(this.player);
  }

  private setCharacterFacing(character: Phaser.GameObjects.Container, facing: AvatarFacing): void {
    const parts = this.characterParts.get(character);
    if (!parts) return;
    switch (facing) {
      case 'north': parts.body.setScale(0.88, 0.98).setAngle(-4); break;
      case 'east': parts.body.setScale(1, 1).setAngle(0); break;
      case 'south': parts.body.setScale(0.94, 1).setAngle(4); break;
      case 'west': parts.body.setScale(-1, 1).setAngle(0); break;
    }
  }

  private startWalkAnimation(character: Phaser.GameObjects.Container, facing: AvatarFacing): void {
    const parts = this.characterParts.get(character);
    if (!parts) return;
    this.setCharacterFacing(character, facing);
    [parts.body, parts.leftLeg, parts.rightLeg, parts.leftArm, parts.rightArm]
      .forEach((target) => this.tweens.killTweensOf(target));
    parts.body.setY(0);
    parts.leftLeg.setAngle(0);
    parts.rightLeg.setAngle(0);
    parts.leftArm.setAngle(0);
    parts.rightArm.setAngle(0);

    this.tweens.add({ targets: parts.body, y: -3, duration: 112, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: parts.leftLeg, angle: 23, duration: 112, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: parts.rightLeg, angle: -23, duration: 112, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: parts.leftArm, angle: -17, duration: 112, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: parts.rightArm, angle: 17, duration: 112, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    if (character === this.player) this.isWalking = true;
  }

  private stopWalkAnimation(character: Phaser.GameObjects.Container, idle = true): void {
    const parts = this.characterParts.get(character);
    if (!parts) return;
    [parts.body, parts.leftLeg, parts.rightLeg, parts.leftArm, parts.rightArm]
      .forEach((target) => this.tweens.killTweensOf(target));
    parts.body.setY(0);
    parts.leftLeg.setAngle(0);
    parts.rightLeg.setAngle(0);
    parts.leftArm.setAngle(0);
    parts.rightArm.setAngle(0);
    if (idle) {
      this.tweens.add({
        targets: parts.body,
        y: -1.5,
        duration: 720 + (character === this.player ? this.displayName.length * 19 : 0),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut'
      });
    }
    if (character === this.player) this.isWalking = false;
  }

  private createCharacter(
    tile: GridPoint,
    name: string,
    palette: CharacterPalette,
    isPlayer: boolean,
    bubble?: string
  ): Phaser.GameObjects.Container {
    const position = this.tileToScreen(tile);
    const character = this.add.container(position.x, position.y).setDepth(position.y + 45);
    const body = this.add.container(0, 0);

    const rect = (
      x: number,
      y: number,
      width: number,
      height: number,
      color: number,
      outline = 0x30242d
    ): Phaser.GameObjects.Rectangle => this.add.rectangle(x, y, width, height, color)
      .setStrokeStyle(2, outline, 1);

    const shadow = this.add.ellipse(0, 5, 36, 11, 0x203c2b, 0.3)
      .setStrokeStyle(1, 0x35543a, 0.25);

    // Mochila e alças ficam atrás do corpo.
    const backpack = rect(14, -34, 13, 25, palette.backpack ?? palette.accent, 0x372832);
    const backpackPocket = rect(15, -28, 8, 9, 0x6c234d, 0x3b2632);
    const backpackTop = rect(14, -47, 9, 4, 0xd5a3bc, 0x372832);

    // Cada perna é um grupo com pivô próprio para animar o passo.
    const leftLeg = this.add.container(-6, -14);
    leftLeg.add([
      rect(0, 0, 10, 22, palette.pants, 0x242936),
      this.add.rectangle(-2, 1, 3, 16, 0x111d2b, 0.35),
      rect(-1, 13, 15, 7, 0x29252c, 0x16141a),
      this.add.rectangle(-1, 16, 14, 2, 0xf3f0e8),
      this.add.rectangle(-1, 11, 5, 2, 0xc7c2c9)
    ]);
    const rightLeg = this.add.container(6, -14);
    rightLeg.add([
      rect(0, 0, 10, 22, palette.pants, 0x242936),
      this.add.rectangle(-2, 1, 3, 16, 0x111d2b, 0.3),
      rect(1, 13, 15, 7, 0x29252c, 0x16141a),
      this.add.rectangle(1, 16, 14, 2, 0xf3f0e8),
      this.add.rectangle(1, 11, 5, 2, 0xc7c2c9)
    ]);

    // Tronco com acabamento diferente para moletom, camiseta e jaleco.
    const torsoColor = palette.shirtStyle === 'coat' ? 0xf3f3f3 : palette.shirt;
    const torso = rect(0, -35, 29, 27, torsoColor, 0x30242d);
    const shirtShadow = this.add.rectangle(0, -24, 21, 3, 0x181820, 0.2);
    const shirtCenter = rect(0, -35, 8, 24, palette.shirtStyle === 'coat' ? palette.accent : palette.shirt, 0x30242d);
    const shirtMark = this.add.text(0, -34, 'A', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#' + palette.accent.toString(16).padStart(6, '0')
    }).setOrigin(0.5);

    const sleeveColor = palette.shirtStyle === 'coat' ? 0xf3f3f3 : palette.shirt;
    const leftArm = this.add.container(-18, -34);
    leftArm.add([
      rect(0, 0, 8, 23, sleeveColor, 0x30242d),
      rect(0, 14, 7, 8, palette.skin, 0x704c42),
      this.add.rectangle(0, 9, 7, 3, palette.accent)
    ]);
    const rightArm = this.add.container(18, -34);
    rightArm.add([
      rect(0, 0, 8, 23, sleeveColor, 0x30242d),
      rect(0, 14, 7, 8, palette.skin, 0x704c42),
      this.add.rectangle(0, 9, 7, 3, palette.accent)
    ]);
    const collar = rect(0, -49, 10, 5, palette.accent, 0x30242d);
    const neck = rect(0, -53, 8, 8, palette.skin, 0x704c42);

    const coatDetails = this.add.graphics();
    if (palette.shirtStyle === 'coat') {
      coatDetails.fillStyle(0xd8dce0, 1);
      coatDetails.fillRect(-13, -45, 5, 20);
      coatDetails.fillRect(8, -45, 5, 20);
      coatDetails.fillStyle(0xffffff, 1);
      coatDetails.fillRect(-12, -44, 3, 17);
      coatDetails.fillRect(9, -44, 3, 17);
      coatDetails.fillStyle(0xd5006d, 1);
      coatDetails.fillRect(-2, -45, 4, 5);
    } else if (palette.shirtStyle === 'hoodie') {
      coatDetails.lineStyle(2, 0x27222b, 0.9);
      coatDetails.lineBetween(-9, -47, -5, -40);
      coatDetails.lineBetween(9, -47, 5, -40);
      coatDetails.fillStyle(0x27222b, 0.85);
      coatDetails.fillRect(-2, -27, 4, 7);
    } else {
      coatDetails.fillStyle(palette.accent, 1);
      coatDetails.fillRect(-10, -43, 4, 3);
      coatDetails.fillRect(6, -43, 4, 3);
    }

    // Rosto em camadas: orelhas, pele, sobrancelhas, olhos e expressão.
    const leftEar = rect(-13, -65, 6, 10, palette.skin, 0x704c42);
    const rightEar = rect(13, -65, 6, 10, palette.skin, 0x704c42);
    const face = rect(0, -66, 25, 25, palette.skin, 0x704c42);
    const faceLight = this.add.rectangle(-5, -69, 6, 10, 0xffffff, 0.11);
    const cheekLeft = this.add.rectangle(-8, -61, 4, 3, 0xe88b86, 0.38);
    const cheekRight = this.add.rectangle(8, -61, 4, 3, 0xe88b86, 0.38);
    const browLeft = this.add.rectangle(-5, -73, 5, 2, palette.hair);
    const browRight = this.add.rectangle(5, -73, 5, 2, palette.hair);
    const eyeLeft = rect(-5, -66, 3, 5, 0x25212a, 0x25212a);
    const eyeRight = rect(5, -66, 3, 5, 0x25212a, 0x25212a);
    const eyeSparkLeft = this.add.rectangle(-5, -67, 1, 1, 0xffffff);
    const eyeSparkRight = this.add.rectangle(5, -67, 1, 1, 0xffffff);
    const nose = this.add.rectangle(0, -61, 3, 3, 0xa96858);
    const mouth = this.add.rectangle(1, -56, 6, 2, 0x7e3f43);

    // Cabelo desenhado com blocos separados para dar silhuetas diferentes.
    const hairBase = rect(0, -79, 27, 9, palette.hair, 0x211c23);
    const hairDetails = this.add.graphics();
    hairDetails.fillStyle(palette.hair, 1);
    if (palette.hairStyle === 'curly') {
      hairDetails.fillRect(-14, -82, 8, 8);
      hairDetails.fillRect(-8, -88, 9, 9);
      hairDetails.fillRect(1, -89, 9, 10);
      hairDetails.fillRect(9, -83, 8, 8);
      hairDetails.fillRect(-15, -76, 6, 6);
      hairDetails.fillRect(11, -76, 6, 6);
      hairDetails.fillStyle(0x75513d, 0.7);
      hairDetails.fillRect(-6, -85, 4, 3);
      hairDetails.fillRect(5, -86, 4, 3);
    } else if (palette.hairStyle === 'long') {
      hairDetails.fillRect(-15, -80, 6, 29);
      hairDetails.fillRect(10, -80, 6, 29);
      hairDetails.fillRect(-11, -87, 22, 6);
      hairDetails.fillRect(-12, -75, 5, 18);
      hairDetails.fillRect(9, -75, 5, 18);
      hairDetails.fillStyle(0x9a7051, 0.55);
      hairDetails.fillRect(-13, -68, 2, 14);
    } else if (palette.hairStyle === 'cap') {
      hairDetails.fillStyle(0xd5006d, 1);
      hairDetails.fillRect(-15, -87, 30, 8);
      hairDetails.fillRect(-9, -94, 20, 8);
      hairDetails.fillRect(8, -81, 14, 4);
      hairDetails.fillStyle(0xf3f3f3, 1);
      hairDetails.fillRect(-3, -91, 7, 4);
    } else if (palette.hairStyle === 'bun') {
      hairDetails.fillRect(-13, -82, 8, 10);
      hairDetails.fillRect(-8, -89, 18, 9);
      hairDetails.fillRect(10, -82, 8, 9);
      hairDetails.fillRect(11, -94, 11, 11);
      hairDetails.fillStyle(0x9b6d50, 0.7);
      hairDetails.fillRect(-4, -86, 4, 3);
    } else {
      hairDetails.fillRect(-12, -85, 9, 8);
      hairDetails.fillRect(-4, -89, 13, 8);
      hairDetails.fillRect(8, -84, 8, 7);
      hairDetails.fillRect(11, -78, 5, 7);
    }

    body.add([
      shadow, backpack, backpackPocket, backpackTop,
      leftLeg, rightLeg,
      torso, shirtShadow, shirtCenter, shirtMark,
      leftArm, rightArm,
      collar, neck, coatDetails,
      leftEar, rightEar, face, faceLight, cheekLeft, cheekRight,
      browLeft, browRight, eyeLeft, eyeRight, eyeSparkLeft, eyeSparkRight,
      nose, mouth, hairBase, hairDetails
    ]);

    if (palette.accessory === 'glasses') {
      const glasses = this.add.graphics();
      glasses.lineStyle(2, 0x28242c, 1);
      glasses.strokeRect(-10, -70, 9, 8);
      glasses.strokeRect(1, -70, 9, 8);
      glasses.lineBetween(-1, -67, 1, -67);
      glasses.lineBetween(-13, -68, -16, -68);
      glasses.lineBetween(10, -68, 13, -68);
      body.add(glasses);
    }

    if (palette.accessory === 'headphones') {
      const headphones = this.add.graphics();
      headphones.lineStyle(3, 0x28252d, 1);
      headphones.beginPath();
      headphones.moveTo(-13, -67);
      headphones.lineTo(-13, -81);
      headphones.lineTo(-8, -87);
      headphones.lineTo(8, -87);
      headphones.lineTo(13, -81);
      headphones.lineTo(13, -67);
      headphones.strokePath();
      headphones.fillStyle(0xd5006d, 1);
      headphones.fillRect(-16, -70, 6, 12);
      headphones.fillRect(10, -70, 6, 12);
      headphones.fillStyle(0xff8bc1, 1);
      headphones.fillRect(-15, -68, 3, 7);
      headphones.fillRect(12, -68, 3, 7);
      body.add(headphones);
    }

    character.add(body);
    this.characterParts.set(character, { body, leftLeg, rightLeg, leftArm, rightArm });

    const nameTag = this.add.text(0, -108, name, {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: isPlayer ? '#d5006d' : '#241326',
      padding: { x: 8, y: 5 },
      letterSpacing: 0.7
    }).setOrigin(0.5).setStroke('#f3f3f3', 1);
    character.add(nameTag);

    this.tweens.add({
      targets: body,
      y: isPlayer ? -1 : -1.5,
      duration: 720 + (name.length * 19),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
      delay: name.length * 23
    });

    if (bubble) {
      const bubbleContainer = this.add.container(44, -143);
      const bubbleWidth = Math.max(100, bubble.length * 6.8 + 28);
      const bubbleShape = this.add.rectangle(0, 0, bubbleWidth, 29, 0xfff8ed)
        .setStrokeStyle(2, 0x5a3848, 1);
      const bubbleHighlight = this.add.rectangle(0, -11, bubbleWidth - 8, 2, 0xffffff, 0.72);
      const bubbleText = this.add.text(0, 0, bubble, {
        fontFamily: 'Inter, sans-serif',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#382b36'
      }).setOrigin(0.5);
      const tail = this.add.graphics();
      tail.fillStyle(0xfff8ed, 1);
      tail.fillTriangle(-38, 11, -25, 11, -33, 21);
      tail.lineStyle(2, 0x5a3848, 1);
      tail.lineBetween(-38, 11, -33, 21);
      tail.lineBetween(-33, 21, -25, 11);
      bubbleContainer.add([bubbleShape, bubbleHighlight, bubbleText, tail]);
      character.add(bubbleContainer);
    }

    return character;
  }

  public syncRemotePlayers(players: CampusPlayer[]): void {
    const visibleUsers = new Set(players.map((player) => player.userId));

    for (const [userId, character] of this.remotePlayers) {
      if (visibleUsers.has(userId)) continue;
      this.tweens.killTweensOf(character);
      character.destroy();
      this.remotePlayers.delete(userId);
      this.remoteTiles.delete(userId);
      this.remoteAvatarKeys.delete(userId);
    }

    for (const player of players) this.upsertRemotePlayer(player);
  }

  private upsertRemotePlayer(player: CampusPlayer): void {
    if (!isWalkableTile(player.tile)) return;

    const name = player.displayName.trim().slice(0, 18).toUpperCase() || 'ESTUDANTE';
    const existing = this.remotePlayers.get(player.userId);
    const palette = player.avatar ?? this.paletteForRemotePlayer(player.userId);
    const avatarKey = JSON.stringify(palette);

    if (!existing) {
      const character = this.createCharacter({ ...player.tile }, name, palette, false);
      this.remotePlayers.set(player.userId, character);
      this.remoteTiles.set(player.userId, { ...player.tile });
      this.remoteAvatarKeys.set(player.userId, avatarKey);
      return;
    }

    if (this.remoteAvatarKeys.get(player.userId) !== avatarKey) {
      this.tweens.killTweensOf(existing);
      existing.destroy();
      const updatedCharacter = this.createCharacter({ ...player.tile }, name, palette, false);
      this.remotePlayers.set(player.userId, updatedCharacter);
      this.remoteTiles.set(player.userId, { ...player.tile });
      this.remoteAvatarKeys.set(player.userId, avatarKey);
      return;
    }

    const previousTile = this.remoteTiles.get(player.userId);
    const target = this.tileToScreen(player.tile);
    if (Math.abs(existing.x - target.x) < 1 && Math.abs(existing.y - target.y) < 1) return;

    this.tweens.killTweensOf(existing);
    if (previousTile) this.startWalkAnimation(existing, getAvatarFacing(previousTile, player.tile));
    this.tweens.add({
      targets: existing,
      x: target.x,
      y: target.y,
      duration: 125,
      ease: 'Linear',
      onUpdate: () => existing.setDepth(existing.y + 45),
      onComplete: () => {
        existing.setDepth(target.y + 45);
        this.remoteTiles.set(player.userId, { ...player.tile });
        this.stopWalkAnimation(existing);
      }
    });
  }

  private paletteForRemotePlayer(userId: string): CharacterPalette {
    const hash = Array.from(userId).reduce(
      (total, character) => total + character.charCodeAt(0),
      0
    );
    const variant = hash % 3;

    if (variant === 0) {
      return {
        shirt: 0x8b0047, pants: 0x33465d, hair: 0x392820, skin: 0xd49a75,
        accent: 0xf3f3f3, hairStyle: 'curly', shirtStyle: 'hoodie',
        accessory: 'headphones', backpack: 0xd5006d
      };
    }

    if (variant === 1) {
      return {
        shirt: 0xf3f3f3, pants: 0x3b465c, hair: 0x292329, skin: 0x9b6049,
        accent: 0xd5006d, hairStyle: 'bun', shirtStyle: 'coat',
        accessory: 'glasses', backpack: 0x315c73
      };
    }

    return {
      shirt: 0x315c73, pants: 0x303b4b, hair: 0x4a2d24, skin: 0xe5b38f,
      accent: 0xf0c76c, hairStyle: 'cap', shirtStyle: 'tee',
      accessory: 'none', backpack: 0x8b0047
    };
  }

  private handlePointer(pointer: Phaser.Input.Pointer): void {
    if (this.isSeated) this.standUp();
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
    if (key === 'e') {
      event.preventDefault();
      this.toggleBenchSeat();
      return;
    }
    const direction = directions[key];
    if (!direction) return;
    event.preventDefault();
    if (this.isSeated) this.standUp();
    this.moveTo({
      col: this.playerTile.col + direction.col,
      row: this.playerTile.row + direction.row
    });
  }

  private toggleBenchSeat(): void {
    if (this.isSeated) {
      this.standUp();
      return;
    }
    const bench = CAMPUS_BENCHES.find((item) => {
      const distance = Math.abs(this.playerTile.col - item.seatTile.col)
        + Math.abs(this.playerTile.row - item.seatTile.row);
      return distance <= 1;
    });
    if (!bench) return;
    this.moveTo(bench.seatTile, () => this.sitDown());
  }

  private sitDown(): void {
    this.isSeated = true;
    this.stopWalkAnimation(this.player, false);
    const parts = this.characterParts.get(this.player);
    if (!parts) return;
    this.setCharacterFacing(this.player, this.currentFacing);
    parts.body.setY(7).setScale(parts.body.scaleX, 0.78);
    parts.leftLeg.setAngle(68);
    parts.rightLeg.setAngle(68);
    parts.leftArm.setAngle(-8);
    parts.rightArm.setAngle(8);
  }

  private standUp(): void {
    if (!this.isSeated) return;
    this.isSeated = false;
    this.setCharacterFacing(this.player, this.currentFacing);
    this.stopWalkAnimation(this.player);
  }

  private moveTo(target: GridPoint, onComplete?: () => void): void {
    const path = findPath(this.playerTile, target, isWalkableTile);
    if (!path) return;
    if (path.length === 0) {
      onComplete?.();
      return;
    }

    this.tweens.killTweensOf(this.player);
    this.stopWalkAnimation(this.player, false);
    let stepIndex = 0;
    const moveNext = (): void => {
      const nextTile = path[stepIndex];
      if (!nextTile) {
        this.stopWalkAnimation(this.player);
        onComplete?.();
        return;
      }

      const facing = getAvatarFacing(this.playerTile, nextTile);
      this.currentFacing = facing;
      this.setCharacterFacing(this.player, facing);
      if (!this.isWalking) this.startWalkAnimation(this.player, facing);

      const nextPosition = this.tileToScreen(nextTile);
      this.tweens.add({
        targets: this.player,
        x: nextPosition.x,
        y: nextPosition.y,
        duration: 125,
        ease: 'Linear',
        onComplete: () => {
          this.playerTile = nextTile;
          this.onLocalMove?.({ col: nextTile.col, row: nextTile.row });
          this.player.setDepth(nextPosition.y + 45);
          stepIndex += 1;
          moveNext();
        }
      });
    };
    moveNext();
  }
}
