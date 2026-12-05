import Phaser from 'phaser';
import { isWalkableTile, PLAYER_START } from '../world/campus-layout';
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

const TILE_WIDTH = 56;
const TILE_HEIGHT = 20;

type CharacterPalette = AvatarPalette;

interface CharacterAnimationParts {
  body: Phaser.GameObjects.Container;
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

function avatarFrameForPalette(palette: CharacterPalette): string {
  switch (palette.hairStyle) {
    case 'curly': return 'avatar-curly';
    case 'bun': return 'avatar-bun';
    case 'cap': return 'avatar-cap';
    case 'long': return 'avatar-bun';
    case 'short': return 'avatar-headphones';
  }
}

export class CampusScene extends Phaser.Scene {
  private origin: ScreenPoint = { x: 640, y: 300 };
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
    this.load.image('campus-plaza', '/assets/world/campus-plaza.svg');
    this.load.image('campus-art-pack', '/assets/world/campus-art-pack.webp');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#1b1026');
    this.origin = { x: this.scale.width / 2, y: 300 };

    const hasAvatarAtlas = this.textures.exists('campus-art-pack');
    if (hasAvatarAtlas) {
      const art = this.textures.get('campus-art-pack');
      if (!art.has('campus-background')) {
        // O atlas mantém os sprites de avatar usados pelos personagens.
        art.add('campus-background', 0, 0, 0, 640, 360);
        art.add('avatar-curly', 0, 640, 0, 72, 160);
        art.add('avatar-bun', 0, 712, 0, 72, 160);
        art.add('avatar-headphones', 0, 784, 0, 72, 160);
        art.add('avatar-cap', 0, 856, 0, 72, 160);
      }
    }

    if (this.textures.exists('campus-plaza')) {
      // Cenário principal oficial: pátio isométrico em pixel art.
      this.add.image(0, 0, 'campus-plaza')
        .setOrigin(0, 0)
        .setDisplaySize(this.scale.width, this.scale.height)
        .setDepth(-2000);
    } else if (hasAvatarAtlas) {
      // Fallback para a arte anterior, mantendo o protótipo jogável.
      this.add.image(0, 0, 'campus-art-pack', 'campus-background')
        .setOrigin(0, 0)
        .setDisplaySize(this.scale.width, this.scale.height)
        .setDepth(-2000);
      this.add.text(this.scale.width * 0.59, this.scale.height * 0.255, 'Afya', {
        fontFamily: 'Georgia, serif',
        fontSize: '36px',
        fontStyle: 'italic',
        color: '#ffffff',
        stroke: '#8b0047',
        strokeThickness: 2
      }).setOrigin(0.5).setDepth(-1999);
      this.add.text(this.scale.width * 0.59, this.scale.height * 0.296, 'UNINOVAFAPI', {
        fontFamily: 'Montserrat, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
        letterSpacing: 1.8
      }).setOrigin(0.5).setDepth(-1999);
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
      backgroundColor: '#D7006E',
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
    this.actionHint.setPosition(this.player.x, this.player.y - 178);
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
    parts.body.setScale(facing === 'west' ? -1 : 1, 1).setAngle(0);
  }

  private startWalkAnimation(character: Phaser.GameObjects.Container, facing: AvatarFacing): void {
    const parts = this.characterParts.get(character);
    if (!parts) return;
    this.setCharacterFacing(character, facing);
    this.tweens.killTweensOf(parts.body);
    parts.body.setY(0).setAngle(0);
    this.tweens.add({
      targets: parts.body,
      y: -5,
      angle: 2,
      duration: 105,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });
    if (character === this.player) this.isWalking = true;
  }

  private stopWalkAnimation(character: Phaser.GameObjects.Container, idle = true): void {
    const parts = this.characterParts.get(character);
    if (!parts) return;
    this.tweens.killTweensOf(parts.body);
    parts.body.setY(0).setAngle(0);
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
    const selectionRing = isPlayer
      ? this.add.ellipse(0, 5, 56, 18, 0xd7006e, 0.12).setStrokeStyle(2, 0xff4da6, 0.78)
      : null;
    const shadow = this.add.ellipse(0, 5, 42, 12, 0x1a1025, 0.3);
    const body = this.add.container(0, 0);
    const spriteFrame = avatarFrameForPalette(palette);
    const sprite = this.add.image(0, 0, 'campus-art-pack', spriteFrame)
      .setOrigin(0.5, 1)
      .setDisplaySize(72, 160);
    body.add(sprite);
    character.add(selectionRing ? [selectionRing, shadow, body] : [shadow, body]);
    if (selectionRing) {
      this.tweens.add({
        targets: selectionRing,
        alpha: { from: 0.38, to: 0.82 },
        scaleX: { from: 0.94, to: 1.08 },
        duration: 1050,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut'
      });
    }
    this.characterParts.set(character, { body });

    const nameTag = this.add.text(0, -171, name, {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: isPlayer ? '#D7006E' : '#1A1025',
      padding: { x: 8, y: 4 },
      letterSpacing: 0.9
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
      const bubbleContainer = this.add.container(58, -204);
      const bubbleWidth = Math.max(112, bubble.length * 7 + 30);
      const bubbleShape = this.add.rectangle(0, 0, bubbleWidth, 31, 0xfff8ed)
        .setStrokeStyle(2, 0x5a3848, 1);
      const bubbleHighlight = this.add.rectangle(0, -12, bubbleWidth - 8, 2, 0xffffff, 0.72);
      const bubbleText = this.add.text(0, 0, bubble, {
        fontFamily: 'Inter, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#382b36'
      }).setOrigin(0.5);
      const tail = this.add.graphics();
      tail.fillStyle(0xfff8ed, 1);
      tail.fillTriangle(-42, 12, -27, 12, -35, 23);
      tail.lineStyle(2, 0x5a3848, 1);
      tail.lineBetween(-42, 12, -35, 23);
      tail.lineBetween(-35, 23, -27, 12);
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
    parts.body.setY(8).setScale(parts.body.scaleX, 0.82);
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
