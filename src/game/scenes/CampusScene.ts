import Phaser from 'phaser';
import { AVATAR_PIXEL_HEIGHT, AVATAR_PIXEL_WIDTH, AVATAR_SCALE, drawAvatarCanvas, type AvatarPose } from '../art/avatar-art';
import { PLAYER_START, TILE_WIDTH, TILE_HEIGHT } from '../world/campus-layout';
import { createCampusEnvironment } from './CampusEnvironment';
import { createIndoorEnvironment } from './IndoorEnvironment';
import { PLACES, canWalkInPlace, type PlaceId } from '../world/locations';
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


type CharacterPalette = AvatarPalette;

interface CharacterAnimationParts {
  sprite: Phaser.GameObjects.Image;
  palette: CharacterPalette;
  facing: AvatarFacing;
  pose: AvatarPose;
  walkTimer?: Phaser.Time.TimerEvent;
  bubble?: Phaser.GameObjects.Container;
  bubbleTimer?: Phaser.Time.TimerEvent;
}

export type BenchAction = 'sit' | 'stand' | null;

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
  private origin: ScreenPoint = { x: 556, y: 176 };
  private playerTile: GridPoint = { ...PLAYER_START };
  private player!: Phaser.GameObjects.Container;
  private readonly displayName: string;
  private readonly onLocalMove?: (tile: GridPoint) => void;
  private readonly onBenchAction?: (action: BenchAction) => void;
  private lastBenchAction: BenchAction = null;
  private readonly remotePlayers = new Map<string, Phaser.GameObjects.Container>();
  private readonly remoteTiles = new Map<string, GridPoint>();
  private readonly remoteAvatarKeys = new Map<string, string>();
  private readonly characterParts = new WeakMap<Phaser.GameObjects.Container, CharacterAnimationParts>();
  private actionHint!: Phaser.GameObjects.Text;
  private isSeated = false;
  private isWalking = false;
  private currentFacing: AvatarFacing = 'south';
  private avatarPalette: AvatarPalette;
  private placeId: PlaceId = 'patio';
  private changingPlace = false;
  private isReady = false;
  private readonly onPlaceReady?: (id: PlaceId, count: number) => void;
  private canWalk = (tile: GridPoint): boolean => canWalkInPlace(this.placeId, tile);
  private cameraLevel = 1;
  private cameraFollowing = false;

  constructor(
    displayName: string,
    onLocalMove?: (tile: GridPoint) => void,
    avatarPalette: AvatarPalette = DEFAULT_AVATAR_PALETTE,
    onBenchAction?: (action: BenchAction) => void,
    onPlaceReady?: (id: PlaceId, count: number) => void
  ) {
    super('CampusScene');
    this.displayName = displayName;
    this.onLocalMove = onLocalMove;
    this.onBenchAction = onBenchAction;
    this.onPlaceReady = onPlaceReady;
    this.avatarPalette = { ...avatarPalette };
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#251b36');
    const place = PLACES[this.placeId];
    this.isReady = false;
    this.playerTile = { ...place.start };
    this.isWalking = false;
    this.isSeated = false;
    this.lastBenchAction = null;
    this.onBenchAction?.(null);
    this.currentFacing = 'south';
    this.remotePlayers.clear(); this.remoteTiles.clear(); this.remoteAvatarKeys.clear();
    this.origin = this.placeId === 'patio' ? { x: 556, y: 176 } : { x: 584, y: 188 };
    if (this.placeId === 'patio') createCampusEnvironment(this, (tile) => this.tileToScreen(tile));
    else {
      createIndoorEnvironment(this, (tile) => this.tileToScreen(tile), place);
      const exit = this.tileToScreen({ col: -.5, row: place.rows - .95 });
      this.add.zone(exit.x, exit.y - 38, 55, 83).setDepth(9000).setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.travelTo('patio'));
    }

    this.createStudents();
    this.createPlayer();
    this.cameraLevel = this.scale.width < 680 ? 1.75 : 1;
    this.cameraFollowing = this.cameraLevel > 1;
    this.updateCamera();
    this.scale.on('resize', this.updateCamera, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.updateCamera, this));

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
    this.events.once('shutdown', () => {
      this.isReady = false;
      this.input.off('pointerdown', this.handlePointer, this);
      this.input.keyboard?.off('keydown', this.handleKeyboard, this);
    });
    this.changingPlace = false;
    this.isReady = true;
    this.cameras.main.fadeIn(220, 38, 27, 48);
    this.onPlaceReady?.(this.placeId, (this.placeId === 'patio' ? STUDENTS.length : place.students.length) + 1);
  }

  public travelTo(id: PlaceId): boolean {
    if (!this.isReady || this.changingPlace || id === this.placeId || !Object.hasOwn(PLACES,id)) return false;
    this.changingPlace = true;
    this.placeId = id;
    this.scene.restart();
    return true;
  }

  public changeZoom(delta: number): void {
    this.cameraLevel = delta === 0 ? 1 : Phaser.Math.Clamp(this.cameraLevel + delta, 1, 3.5);
    this.cameraFollowing = this.cameraLevel > 1;
    this.updateCamera();
  }

  private updateCamera(): void {
    const zoom = Math.min(this.scale.width / 1280, this.scale.height / 720) * this.cameraLevel;
    const camera = this.cameras.main;
    camera.setZoom(zoom);
    if (this.cameraFollowing && this.player) camera.startFollow(this.player, true, .12, .12, 0, 40);
    else { camera.stopFollow(); camera.centerOn(640, 360); }
  }

  update(): void {
    const nearbyBench = PLACES[this.placeId].seats.some((bench) => {
      const distance = Math.abs(this.playerTile.col - bench.seatTile.col)
        + Math.abs(this.playerTile.row - bench.seatTile.row);
      return distance <= 1;
    });
    const action: BenchAction = this.isSeated ? 'stand' : nearbyBench ? 'sit' : null;
    if (action !== this.lastBenchAction) { this.lastBenchAction = action; this.onBenchAction?.(action); }
    const showHint = action !== null;
    this.actionHint.setVisible(showHint);
    if (!showHint) return;
    this.actionHint.setText(this.isSeated ? 'LEVANTAR · E' : 'SENTAR · E');
    this.actionHint.setPosition(this.player.x, this.player.y - AVATAR_PIXEL_HEIGHT * AVATAR_SCALE - 18);
    this.actionHint.setDepth(this.player.depth + 1000);
  }

  private tileToScreen(tile: GridPoint): ScreenPoint {
    return isoToScreen(tile, this.origin, TILE_WIDTH, TILE_HEIGHT);
  }

  private createStudents(): void {
    if (this.placeId !== 'patio') {
      const place = PLACES[this.placeId];
      place.students.forEach((tile,index) => {
        const student=STUDENTS[index]!;
        const character=this.createCharacter(tile,student.name,student.palette,false,index===0 ? 'Bem-vindo!' : undefined);
        const target=place.students[(index+1)%place.students.length]!;
        if(index % 2 === 0) this.animateDemoStudent(character,tile,target,index);
      });
      return;
    }
    const destinations: (GridPoint | null)[] = [{ col: 8, row: 7 }, { col: 11, row: 12 }, null, { col: 6, row: 11 }, null, { col: 17, row: 13 }];
    for (const [index, student] of STUDENTS.entries()) {
      const character = this.createCharacter(student.tile, student.name, student.palette, false, student.bubble);
      const destination = destinations[index];
      if (destination) this.animateDemoStudent(character, student.tile, destination, index);
    }
  }

  private animateDemoStudent(character: Phaser.GameObjects.Container, start: GridPoint, end: GridPoint, index: number): void {
    let current = start;
    let destination = end;
    const stroll = (): void => {
      const path = findPath(current, destination, this.canWalk);
      if (!path?.length) { this.time.delayedCall(4000, stroll); return; }
      let step = 0;
      const move = (): void => {
        const tile = path[step];
        if (!tile) {
          this.stopWalkAnimation(character);
          destination = destination === end ? start : end;
          this.time.delayedCall(4500 + index * 550, stroll);
          return;
        }
        // Demonstration students politely wait if the visitor occupies their next tile.
        if (this.playerTile.col === tile.col && this.playerTile.row === tile.row) {
          this.stopWalkAnimation(character);
          this.time.delayedCall(1200, move);
          return;
        }
        const facing = getAvatarFacing(current, tile);
        this.startWalkAnimation(character, facing);
        const point = this.tileToScreen(tile);
        this.tweens.add({ targets: character, x: point.x, y: point.y, duration: 380, ease: 'Linear',
          onUpdate: () => character.setDepth(character.y + 3),
          onComplete: () => { current = tile; step++; move(); } });
      };
      move();
    };
    this.time.delayedCall(1800 + index * 570, stroll);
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
    if (!this.player || !this.isReady || this.changingPlace) return;

    this.tweens.killTweensOf(this.player);
    this.stopWalkAnimation(this.player, false);
    this.destroyCharacter(this.player);
    this.player = this.createCharacter(
      this.playerTile,
      this.displayName.toUpperCase(),
      this.avatarPalette,
      true
    );
    this.setCharacterFacing(this.player, this.currentFacing);
    if (this.isSeated) this.sitDown();
    else this.stopWalkAnimation(this.player);
    this.updateCamera();
  }

  private avatarTexture(palette: CharacterPalette, facing: AvatarFacing, pose: AvatarPose): string {
    const key = 'student:' + Object.values(palette).join(':') + ':' + facing + ':' + pose;
    if (!this.textures.exists(key)) {
      this.textures.addCanvas(key, drawAvatarCanvas(palette, facing, pose));
    }
    return key;
  }

  private setPose(parts: CharacterAnimationParts, pose: AvatarPose): void {
    parts.pose = pose;
    parts.sprite.setTexture(this.avatarTexture(parts.palette, parts.facing, pose));
  }

  private setCharacterFacing(character: Phaser.GameObjects.Container, facing: AvatarFacing): void {
    const parts = this.characterParts.get(character);
    if (!parts || parts.facing === facing) return;
    parts.facing = facing;
    this.setPose(parts, parts.pose);
  }

  private startWalkAnimation(character: Phaser.GameObjects.Container, facing: AvatarFacing): void {
    const parts = this.characterParts.get(character);
    if (!parts) return;
    this.setCharacterFacing(character, facing);
    parts.walkTimer?.remove(false);
    this.setPose(parts, 'stride-a');
    parts.walkTimer = this.time.addEvent({ delay: 115, loop: true, callback: () => {
      this.setPose(parts, parts.pose === 'stride-a' ? 'stride-b' : 'stride-a');
    } });
    if (character === this.player) this.isWalking = true;
  }

  private stopWalkAnimation(character: Phaser.GameObjects.Container, idle = true): void {
    const parts = this.characterParts.get(character);
    if (!parts) return;
    parts.walkTimer?.remove(false);
    parts.walkTimer = undefined;
    if (idle || parts.pose !== 'idle') this.setPose(parts, 'idle');
    if (character === this.player) this.isWalking = false;
  }

  private destroyCharacter(character: Phaser.GameObjects.Container): void {
    const parts = this.characterParts.get(character);
    parts?.walkTimer?.remove(false);
    parts?.bubbleTimer?.remove(false);
    this.characterParts.delete(character);
    character.destroy();
  }

  private createCharacter(
    tile: GridPoint,
    name: string,
    palette: CharacterPalette,
    isPlayer: boolean,
    bubble?: string
  ): Phaser.GameObjects.Container {
    const position = this.tileToScreen(tile);
    const character = this.add.container(position.x, position.y).setDepth(position.y + 3);
    const shadow = this.add.ellipse(0, 1, 32, 13, 0x2c383b, 0.23);
    if (isPlayer) character.add(this.add.ellipse(0, 1, 40, 18, 0xffd5e7, 0.4).setStrokeStyle(2, 0xd7006e, 0.95));
    const facing: AvatarFacing = isPlayer ? this.currentFacing : 'east';
    const sprite = this.add.image(0, 0, this.avatarTexture(palette, facing, 'idle'))
      .setOrigin(0.5, 1).setDisplaySize(AVATAR_PIXEL_WIDTH * AVATAR_SCALE, AVATAR_PIXEL_HEIGHT * AVATAR_SCALE);
    character.add([shadow, sprite]);
    this.characterParts.set(character, { sprite, palette, facing, pose: 'idle' });
    const nameTag = this.add.text(0, -AVATAR_PIXEL_HEIGHT * AVATAR_SCALE - 7, name, {
      fontFamily: 'Inter, sans-serif', fontSize: '11px', fontStyle: 'bold', color: '#ffffff',
      backgroundColor: isPlayer ? '#d7006e' : '#382c43', padding: { x: 5, y: 3 }
    }).setOrigin(0.5);
    character.add(nameTag);
    if (bubble) this.addSpeechBubble(character, bubble, 4200 + name.length * 350);
    return character;
  }

  private addSpeechBubble(character: Phaser.GameObjects.Container, message: string, duration = 5000): void {
    const parts = this.characterParts.get(character);
    if (!parts) return;
    parts.bubbleTimer?.remove(false);
    parts.bubble?.destroy();
    const text = this.add.text(0, 0, message, {
      fontFamily: 'Inter, sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#342b3d',
      align: 'center', wordWrap: { width: 162, useAdvancedWrap: true }
    }).setOrigin(0.5);
    const w = Math.max(60, text.width + 18);
    const h = text.height + 16;
    const bubble = this.add.container(0, -AVATAR_PIXEL_HEIGHT * AVATAR_SCALE - 25 - h / 2);
    const frame = this.add.graphics();
    frame.fillStyle(0xfffcf1, 1).lineStyle(2, 0x85536b, 1);
    frame.fillRoundedRect(-w / 2, -h / 2, w, h, 8).strokeRoundedRect(-w / 2, -h / 2, w, h, 8);
    frame.fillTriangle(-6, h / 2 - 1, 6, h / 2 - 1, 0, h / 2 + 6);
    bubble.add([frame, text]);
    character.add(bubble);
    parts.bubble = bubble;
    parts.bubbleTimer = this.time.delayedCall(duration, () => { bubble.destroy(); parts.bubble = undefined; });
  }

  public showChatBubble(message: string, remoteUserId?: string): void {
    const character = remoteUserId ? this.remotePlayers.get(remoteUserId) : this.player;
    if (character) this.addSpeechBubble(character, message);
  }

  public syncRemotePlayers(players: CampusPlayer[]): void {
    if (!this.isReady || this.placeId !== 'patio') return;
    const visibleUsers = new Set(players.map((player) => player.userId));

    for (const [userId, character] of this.remotePlayers) {
      if (visibleUsers.has(userId)) continue;
      this.tweens.killTweensOf(character);
      this.destroyCharacter(character);
      this.remotePlayers.delete(userId);
      this.remoteTiles.delete(userId);
      this.remoteAvatarKeys.delete(userId);
    }

    for (const player of players) this.upsertRemotePlayer(player);
  }

  private upsertRemotePlayer(player: CampusPlayer): void {
    if (!this.canWalk(player.tile)) return;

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
      this.destroyCharacter(existing);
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
      onUpdate: () => existing.setDepth(existing.y + 3),
      onComplete: () => {
        existing.setDepth(target.y + 3);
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
    if (!this.isReady || this.changingPlace) return;
    if (this.isSeated) this.standUp();
    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const fractionalTile = screenToIso(worldPoint, this.origin, TILE_WIDTH, TILE_HEIGHT);
    const target = roundToTile(fractionalTile);
    const bench = PLACES[this.placeId].seats.find(item => item.tile.col === target.col && item.tile.row === target.row);
    if (bench) { this.moveTo(bench.seatTile, () => this.sitDown()); return; }
    if (!this.canWalk(target)) return;
    const mark = this.tileToScreen(target);
    const indicator = this.add.graphics().setDepth(-1100);
    indicator.lineStyle(3, 0xe13390, 0.9).fillStyle(0xffcee7, 0.52);
    const diamond = [new Phaser.Geom.Point(mark.x, mark.y - TILE_HEIGHT / 2 + 2), new Phaser.Geom.Point(mark.x + TILE_WIDTH / 2 - 3, mark.y), new Phaser.Geom.Point(mark.x, mark.y + TILE_HEIGHT / 2 - 2), new Phaser.Geom.Point(mark.x - TILE_WIDTH / 2 + 3, mark.y)];
    indicator.fillPoints(diamond, true).strokePoints(diamond, true);
    this.tweens.add({ targets: indicator, alpha: 0, duration: 650, onComplete: () => indicator.destroy() });
    this.moveTo(target);
  }

  private handleKeyboard(event: KeyboardEvent): void {
    if (!this.isReady || this.changingPlace) return;
    if (event.target instanceof HTMLElement && (event.target.matches('input, textarea, select, [contenteditable="true"]'))) return;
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

  public toggleBenchSeat(): void {
    if (this.isSeated) {
      this.standUp();
      return;
    }
    const bench = PLACES[this.placeId].seats.find((item) => {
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
    this.setPose(parts, 'seated');
  }

  private standUp(): void {
    if (!this.isSeated) return;
    this.isSeated = false;
    this.setCharacterFacing(this.player, this.currentFacing);
    this.stopWalkAnimation(this.player);
  }

  private moveTo(target: GridPoint, onComplete?: () => void): void {
    const path = findPath(this.playerTile, target, this.canWalk);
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
        onUpdate: () => this.player.setDepth(this.player.y + 3),
        onComplete: () => {
          this.playerTile = nextTile;
          if (this.placeId === 'patio') this.onLocalMove?.({ col: nextTile.col, row: nextTile.row });
          this.player.setDepth(nextPosition.y + 3);
          stepIndex += 1;
          moveNext();
        }
      });
    };
    moveNext();
  }
}
