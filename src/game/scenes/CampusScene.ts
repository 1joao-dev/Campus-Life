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

const TILE_WIDTH = 64;
const TILE_HEIGHT = 32;
const WALL_HEIGHT = 138;

interface CharacterPalette {
  shirt: number;
  pants: number;
  hair: number;
  skin: number;
  accent: number;
}

interface CuboidSpec {
  col: number;
  row: number;
  width: number;
  depth: number;
  height: number;
  top: number;
  front: number;
  side: number;
  outline?: number;
}

const STUDENT_PALETTES: CharacterPalette[] = [
  { shirt: 0x2e8f7c, pants: 0x344b67, hair: 0x34241e, skin: 0xc98763, accent: 0xf3c76b },
  { shirt: 0xe7a34c, pants: 0x51436c, hair: 0x5a3526, skin: 0xe2ad82, accent: 0xf7e5c7 },
  { shirt: 0x6b78b9, pants: 0x35445b, hair: 0x29232b, skin: 0x9a6047, accent: 0xf3c76b }
];

export class CampusScene extends Phaser.Scene {
  private origin: ScreenPoint = { x: 576, y: 205 };
  private playerTile: GridPoint = { ...PLAYER_START };
  private player!: Phaser.GameObjects.Container;

  constructor() {
    super('CampusScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#18202a');
    this.origin = {
      x: this.scale.width / 2 - (CAMPUS_GRID.columns - CAMPUS_GRID.rows) * TILE_WIDTH / 4,
      y: Math.max(175, this.scale.height * 0.285)
    };

    this.drawRoomWalls();
    this.drawRoomFloor();
    this.drawFloorDecor();
    this.drawFurniture();
    this.createStudents();
    this.createPlayer();
    this.createRoomHeading();

    this.input.on('pointerdown', this.handlePointer, this);
    this.input.keyboard?.on('keydown', this.handleKeyboard, this);
  }

  private tileToScreen(tile: GridPoint): ScreenPoint {
    return isoToScreen(tile, this.origin, TILE_WIDTH, TILE_HEIGHT);
  }

  private roomVertex(col: number, row: number): ScreenPoint {
    return isoToScreen(
      { col: col - 0.5, row: row - 0.5 },
      this.origin,
      TILE_WIDTH,
      TILE_HEIGHT
    );
  }

  private tilePoints(tile: GridPoint): Phaser.Geom.Point[] {
    const p = this.tileToScreen(tile);
    return [
      new Phaser.Geom.Point(p.x, p.y - TILE_HEIGHT / 2),
      new Phaser.Geom.Point(p.x + TILE_WIDTH / 2, p.y),
      new Phaser.Geom.Point(p.x, p.y + TILE_HEIGHT / 2),
      new Phaser.Geom.Point(p.x - TILE_WIDTH / 2, p.y)
    ];
  }

  private drawRoomWalls(): void {
    const top = this.roomVertex(0, 0);
    const right = this.roomVertex(CAMPUS_GRID.columns, 0);
    const left = this.roomVertex(0, CAMPUS_GRID.rows);
    const topUp = { x: top.x, y: top.y - WALL_HEIGHT };
    const rightUp = { x: right.x, y: right.y - WALL_HEIGHT };
    const leftUp = { x: left.x, y: left.y - WALL_HEIGHT };
    const walls = this.add.graphics().setDepth(-20);

    walls.fillStyle(0xb6a58d, 1);
    walls.fillPoints([
      new Phaser.Geom.Point(top.x, top.y),
      new Phaser.Geom.Point(right.x, right.y),
      new Phaser.Geom.Point(rightUp.x, rightUp.y),
      new Phaser.Geom.Point(topUp.x, topUp.y)
    ], true);

    walls.fillStyle(0x9b8b78, 1);
    walls.fillPoints([
      new Phaser.Geom.Point(top.x, top.y),
      new Phaser.Geom.Point(left.x, left.y),
      new Phaser.Geom.Point(leftUp.x, leftUp.y),
      new Phaser.Geom.Point(topUp.x, topUp.y)
    ], true);

    walls.lineStyle(4, 0x64594f, 1);
    walls.strokePoints([
      new Phaser.Geom.Point(topUp.x, topUp.y),
      new Phaser.Geom.Point(rightUp.x, rightUp.y),
      new Phaser.Geom.Point(right.x, right.y),
      new Phaser.Geom.Point(left.x, left.y),
      new Phaser.Geom.Point(leftUp.x, leftUp.y),
      new Phaser.Geom.Point(topUp.x, topUp.y)
    ], false);

    walls.lineStyle(3, 0xe1d2b8, 0.8);
    walls.lineBetween(top.x, top.y - 7, right.x, right.y - 7);
    walls.lineBetween(top.x, top.y - 7, left.x, left.y - 7);

    for (let index = 1; index < CAMPUS_GRID.columns; index += 1) {
      const t = index / CAMPUS_GRID.columns;
      const floorPoint = this.interpolate(top, right, t);
      walls.lineStyle(1, 0x786c5c, 0.45);
      walls.lineBetween(floorPoint.x, floorPoint.y, floorPoint.x, floorPoint.y - WALL_HEIGHT);
    }

    for (let index = 1; index < CAMPUS_GRID.rows; index += 1) {
      const t = index / CAMPUS_GRID.rows;
      const floorPoint = this.interpolate(top, left, t);
      walls.lineStyle(1, 0x75695c, 0.42);
      walls.lineBetween(floorPoint.x, floorPoint.y, floorPoint.x, floorPoint.y - WALL_HEIGHT);
    }

    this.drawWallWindow(walls, top, right, 0.18, 0.34);
    this.drawWallWindow(walls, top, right, 0.43, 0.34);
    this.drawWallWindow(walls, top, right, 0.68, 0.34);
    this.drawWallDoor(walls, top, right, 0.88);

    const board = this.interpolate(top, right, 0.48);
    this.add.rectangle(board.x, board.y - 83, 164, 54, 0x6b4936)
      .setStrokeStyle(3, 0x47362c)
      .setDepth(-9);
    this.add.rectangle(board.x, board.y - 83, 152, 42, 0xf0dfbd)
      .setStrokeStyle(2, 0x98795b)
      .setDepth(-8);
    this.add.text(board.x, board.y - 91, 'MURAL DO CAMPUS', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#554231',
      letterSpacing: 0.8
    }).setOrigin(0.5).setDepth(-7);
    this.add.rectangle(board.x - 40, board.y - 72, 18, 3, 0xd5006d).setDepth(-7);
    this.add.rectangle(board.x - 10, board.y - 72, 28, 3, 0x4b8c85).setDepth(-7);
    this.add.rectangle(board.x + 29, board.y - 72, 23, 3, 0xdca34e).setDepth(-7);

    const leftSign = this.interpolate(top, left, 0.45);
    this.add.text(leftSign.x + 25, leftSign.y - 82, 'AFYA  •  UNINOVAFAPI', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#fff8eb',
      backgroundColor: '#a90056',
      padding: { x: 8, y: 5 },
      letterSpacing: 0.8
    }).setOrigin(0.5).setDepth(-7);
  }

  private drawWallWindow(
    graphics: Phaser.GameObjects.Graphics,
    start: ScreenPoint,
    end: ScreenPoint,
    position: number,
    heightRatio: number
  ): void {
    const center = this.interpolate(start, end, position);
    const width = 31;
    const y = center.y - WALL_HEIGHT * heightRatio;
    graphics.fillStyle(0x47616b, 1);
    graphics.fillRect(center.x - width / 2, y - 26, width, 46);
    graphics.lineStyle(3, 0x5a5147, 1);
    graphics.strokeRect(center.x - width / 2, y - 26, width, 46);
    graphics.fillStyle(0x9fc9c8, 0.95);
    graphics.fillRect(center.x - width / 2 + 4, y - 22, width - 8, 38);
    graphics.lineStyle(2, 0x647e80, 1);
    graphics.lineBetween(center.x, y - 21, center.x, y + 14);
  }

  private drawWallDoor(
    graphics: Phaser.GameObjects.Graphics,
    start: ScreenPoint,
    end: ScreenPoint,
    position: number
  ): void {
    const center = this.interpolate(start, end, position);
    const y = center.y - 48;
    graphics.fillStyle(0x4d382c, 1);
    graphics.fillRect(center.x - 20, y - 42, 40, 84);
    graphics.lineStyle(4, 0x6c503a, 1);
    graphics.strokeRect(center.x - 20, y - 42, 40, 84);
    graphics.fillStyle(0x9b6845, 1);
    graphics.fillRect(center.x - 14, y - 36, 28, 76);
    graphics.fillStyle(0xf0c66d, 1);
    graphics.fillRect(center.x + 8, y + 2, 4, 4);
    graphics.fillStyle(0xd5006d, 1);
    graphics.fillRect(center.x - 25, y - 52, 50, 7);
  }

  private drawRoomFloor(): void {
    const graphics = this.add.graphics().setDepth(0);

    for (let row = 0; row < CAMPUS_GRID.rows; row += 1) {
      for (let col = 0; col < CAMPUS_GRID.columns; col += 1) {
        const accent = col >= 5 && col <= 10 && row >= 4 && row <= 8;
        const edge = col === 0 || row === 0 || col === CAMPUS_GRID.columns - 1 || row === CAMPUS_GRID.rows - 1;
        const color = accent
          ? ((col + row) % 2 === 0 ? 0xd9b9a9 : 0xcda99a)
          : edge
            ? ((col + row) % 2 === 0 ? 0xb7a58e : 0xac9a83)
            : ((col + row) % 2 === 0 ? 0xe3d5bd : 0xd9c9ad);

        graphics.fillStyle(color, 1);
        graphics.fillPoints(this.tilePoints({ col, row }), true);
        graphics.lineStyle(1, 0x9d8c75, 0.62);
        graphics.strokePoints(this.tilePoints({ col, row }), true);
      }
    }
  }

  private drawFloorDecor(): void {
    const rug = this.add.graphics().setDepth(1);
    const p0 = this.roomVertex(5, 4);
    const p1 = this.roomVertex(11, 4);
    const p2 = this.roomVertex(11, 8);
    const p3 = this.roomVertex(5, 8);
    rug.fillStyle(0x9b315f, 1);
    rug.fillPoints([
      new Phaser.Geom.Point(p0.x, p0.y),
      new Phaser.Geom.Point(p1.x, p1.y),
      new Phaser.Geom.Point(p2.x, p2.y),
      new Phaser.Geom.Point(p3.x, p3.y)
    ], true);
    rug.lineStyle(4, 0xe6b9a0, 1);
    rug.strokePoints([
      new Phaser.Geom.Point(p0.x + 8, p0.y + 8),
      new Phaser.Geom.Point(p1.x - 8, p1.y + 8),
      new Phaser.Geom.Point(p2.x - 8, p2.y - 8),
      new Phaser.Geom.Point(p3.x + 8, p3.y - 8)
    ], true);

    const label = this.tileToScreen({ col: 8, row: 6 });
    this.add.text(label.x, label.y, 'CENTRO DE CONVIVÊNCIA', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#fff4e8',
      letterSpacing: 1,
      backgroundColor: '#7e294f',
      padding: { x: 8, y: 4 }
    }).setOrigin(0.5).setDepth(3);
  }

  private drawFurniture(): void {
    this.drawCounter({ col: 2, row: 1 });
    this.drawStudyDesk({ col: 4, row: 3 });
    this.drawStudyDesk({ col: 8, row: 3 });
    this.drawSofa({ col: 11, row: 4 });
    this.drawBookshelf({ col: 1, row: 5 });
    this.drawBookshelf({ col: 1, row: 7 });
    this.drawVendingMachine({ col: 14, row: 5 });
    this.drawPlant({ col: 2, row: 9 });
    this.drawPlant({ col: 13, row: 9 });
    this.drawBench({ col: 6, row: 8 });
    this.drawBench({ col: 10, row: 8 });
    this.drawPlant({ col: 14, row: 10 });
  }

  private drawCuboid(spec: CuboidSpec): number {
    const p0 = this.roomVertex(spec.col, spec.row);
    const p1 = this.roomVertex(spec.col + spec.width, spec.row);
    const p2 = this.roomVertex(spec.col + spec.width, spec.row + spec.depth);
    const p3 = this.roomVertex(spec.col, spec.row + spec.depth);
    const lower = (p: ScreenPoint): Phaser.Geom.Point =>
      new Phaser.Geom.Point(p.x, p.y + spec.height);
    const p1b = lower(p1);
    const p2b = lower(p2);
    const p3b = lower(p3);
    const depth = Math.max(p1b.y, p2b.y, p3b.y) + 2;
    const graphics = this.add.graphics().setDepth(depth);

    graphics.fillStyle(spec.front, 1);
    graphics.fillPoints([p1, p2, p2b, p1b], true);
    graphics.fillStyle(spec.side, 1);
    graphics.fillPoints([p2, p3, p3b, p2b], true);
    graphics.fillStyle(spec.top, 1);
    graphics.fillPoints([p0, p1, p2, p3], true);
    graphics.lineStyle(2, spec.outline ?? 0x5a493c, 1);
    graphics.strokePoints([p0, p1, p2, p3, p0], true);
    graphics.strokePoints([p1, p2, p2b, p1b], true);
    graphics.strokePoints([p2, p3, p3b, p2b], true);
    return depth;
  }

  private drawCounter(tile: GridPoint): void {
    const depth = this.drawCuboid({
      ...tile, width: 3, depth: 1, height: 34,
      top: 0x9a5739, front: 0x77432f, side: 0x603a2c
    });
    const p = this.tileToScreen({ col: tile.col + 1, row: tile.row });
    this.add.rectangle(p.x, p.y - 43, 70, 18, 0xd5006d)
      .setStrokeStyle(2, 0xf7e7d5).setDepth(depth + 2);
    this.add.text(p.x, p.y - 43, 'CAFÉ AFYA', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '8px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5).setDepth(depth + 3);
    this.add.rectangle(p.x - 27, p.y - 24, 10, 6, 0xe7c37b).setDepth(depth + 2);
    this.add.rectangle(p.x, p.y - 24, 10, 6, 0xe7c37b).setDepth(depth + 2);
    this.add.rectangle(p.x + 27, p.y - 24, 10, 6, 0xe7c37b).setDepth(depth + 2);
  }

  private drawStudyDesk(tile: GridPoint): void {
    const depth = this.drawCuboid({
      ...tile, width: 2, depth: 1, height: 17,
      top: 0xb77a4b, front: 0x8b5839, side: 0x70452f
    });
    const p = this.tileToScreen({ col: tile.col + 1, row: tile.row });
    this.add.rectangle(p.x + 1, p.y - 39, 23, 17, 0x263642)
      .setStrokeStyle(2, 0x171f28).setDepth(depth + 2);
    this.add.rectangle(p.x + 1, p.y - 38, 17, 10, 0x75a7a9).setDepth(depth + 3);
    this.add.rectangle(p.x + 1, p.y - 27, 28, 3, 0x454b51).setDepth(depth + 3);
    this.add.rectangle(p.x - 20, p.y - 22, 7, 5, 0xf1e4c9).setDepth(depth + 3);
    this.drawChair({ col: tile.col, row: tile.row + 1 });
  }

  private drawChair(tile: GridPoint): void {
    const depth = this.drawCuboid({
      ...tile, width: 1, depth: 1, height: 12,
      top: 0x668c91, front: 0x476d73, side: 0x36575e
    });
    const p = this.tileToScreen(tile);
    this.add.rectangle(p.x, p.y - 26, 19, 16, 0x668c91)
      .setStrokeStyle(2, 0x36575e).setDepth(depth + 2);
  }

  private drawSofa(tile: GridPoint): void {
    const depth = this.drawCuboid({
      ...tile, width: 2, depth: 1, height: 18,
      top: 0x9e4d67, front: 0x71394f, side: 0x5c3045
    });
    const p = this.tileToScreen({ col: tile.col + 1, row: tile.row });
    this.add.rectangle(p.x, p.y - 24, 56, 12, 0xc36b83)
      .setStrokeStyle(2, 0x69364c).setDepth(depth + 2);
    this.add.rectangle(p.x - 17, p.y - 31, 18, 10, 0xe4b58e)
      .setStrokeStyle(1, 0x835b4a).setDepth(depth + 3);
    this.add.rectangle(p.x + 17, p.y - 31, 18, 10, 0xe4b58e)
      .setStrokeStyle(1, 0x835b4a).setDepth(depth + 3);
  }

  private drawBookshelf(tile: GridPoint): void {
    const depth = this.drawCuboid({
      ...tile, width: 1, depth: 1, height: 68,
      top: 0x9c6b48, front: 0x765039, side: 0x60402f
    });
    const p = this.tileToScreen(tile);
    const bookColors = [0xd85b6a, 0x5e91a0, 0xe4b45d, 0x6e9b72, 0x9a78aa];
    for (let shelf = 0; shelf < 3; shelf += 1) {
      for (let book = 0; book < 4; book += 1) {
        this.add.rectangle(
          p.x + 7 + book * 6,
          p.y - 16 - shelf * 18,
          4,
          13,
          bookColors[(book + shelf) % bookColors.length]!
        ).setDepth(depth + 2);
      }
      this.add.rectangle(p.x + 17, p.y - 8 - shelf * 18, 30, 3, 0xe0b77d).setDepth(depth + 3);
    }
  }

  private drawVendingMachine(tile: GridPoint): void {
    const depth = this.drawCuboid({
      ...tile, width: 1, depth: 1, height: 76,
      top: 0x6b8791, front: 0x425f6d, side: 0x334c58
    });
    const p = this.tileToScreen(tile);
    this.add.rectangle(p.x + 7, p.y - 47, 25, 31, 0x213440)
      .setStrokeStyle(2, 0x1a2932).setDepth(depth + 2);
    const snacks = [0xe6a54e, 0xd85d6a, 0x80b6a0, 0xe4d08a, 0x9d83b4, 0xe58a57];
    for (let index = 0; index < snacks.length; index += 1) {
      this.add.rectangle(
        p.x + (index % 2) * 10 + 2,
        p.y - 56 + Math.floor(index / 2) * 9,
        6,
        6,
        snacks[index]!
      ).setDepth(depth + 3);
    }
    this.add.rectangle(p.x + 8, p.y - 8, 5, 5, 0xffe08a).setDepth(depth + 3);
  }

  private drawPlant(tile: GridPoint): void {
    const p = this.tileToScreen(tile);
    const plant = this.add.container(p.x, p.y).setDepth(p.y + 28);
    const shadow = this.add.ellipse(0, 6, 33, 10, 0x18251f, 0.25);
    const pot = this.add.rectangle(0, -5, 23, 19, 0xa45e42).setStrokeStyle(2, 0x633e31);
    const rim = this.add.rectangle(0, -15, 27, 5, 0xc17a50).setStrokeStyle(1, 0x704631);
    const leaves = [
      this.add.rectangle(-9, -29, 14, 17, 0x4b8d56).setStrokeStyle(1, 0x2f633b),
      this.add.rectangle(8, -31, 14, 18, 0x5ca463).setStrokeStyle(1, 0x2f633b),
      this.add.rectangle(0, -42, 15, 18, 0x6eae68).setStrokeStyle(1, 0x3e7947),
      this.add.rectangle(0, -26, 19, 10, 0x3e7947)
    ];
    plant.add([shadow, pot, rim, ...leaves]);
  }

  private drawBench(tile: GridPoint): void {
    const depth = this.drawCuboid({
      ...tile, width: 1, depth: 1, height: 12,
      top: 0xb77a4b, front: 0x8b5839, side: 0x70452f
    });
    const p = this.tileToScreen(tile);
    this.add.rectangle(p.x, p.y - 25, 34, 8, 0xc58b55)
      .setStrokeStyle(2, 0x70452f).setDepth(depth + 2);
    this.add.rectangle(p.x, p.y - 15, 34, 6, 0x9a613b)
      .setStrokeStyle(1, 0x70452f).setDepth(depth + 2);
  }

  private createStudents(): void {
    this.createCharacter({ col: 4, row: 7 }, 'MARINA', STUDENT_PALETTES[0]!, false);
    this.createCharacter({ col: 9, row: 6 }, 'CAIO', STUDENT_PALETTES[1]!, false);
    this.createCharacter({ col: 12, row: 8 }, 'LIA', STUDENT_PALETTES[2]!, false);
  }

  private createPlayer(): void {
    this.player = this.createCharacter(
      this.playerTile,
      'VOCÊ',
      { shirt: 0xd5006d, pants: 0x293b57, hair: 0x30211d, skin: 0xc98763, accent: 0xffffff },
      true
    );
  }

  private createCharacter(
    tile: GridPoint,
    name: string,
    palette: CharacterPalette,
    isPlayer: boolean
  ): Phaser.GameObjects.Container {
    const p = this.tileToScreen(tile);
    const character = this.add.container(p.x, p.y).setDepth(p.y + 20);
    const body = this.add.container(0, 0);
    const shadow = this.add.ellipse(0, 7, 27, 10, 0x18221d, 0.34);
    const leftLeg = this.add.rectangle(-5, 1, 7, 13, palette.pants).setStrokeStyle(1, 0x202c3a);
    const rightLeg = this.add.rectangle(5, 1, 7, 13, palette.pants).setStrokeStyle(1, 0x202c3a);
    const leftShoe = this.add.rectangle(-6, 9, 10, 5, 0x25232a);
    const rightShoe = this.add.rectangle(6, 9, 10, 5, 0x25232a);
    const leftArm = this.add.rectangle(-12, -13, 6, 17, palette.skin).setStrokeStyle(1, 0x805744);
    const rightArm = this.add.rectangle(12, -13, 6, 17, palette.skin).setStrokeStyle(1, 0x805744);
    const torso = this.add.rectangle(0, -15, 20, 20, palette.shirt).setStrokeStyle(2, 0x433449);
    const shirtDetail = this.add.rectangle(0, -15, 4, 9, palette.accent);
    const neck = this.add.rectangle(0, -27, 7, 7, palette.skin);
    const face = this.add.rectangle(0, -37, 17, 17, palette.skin).setStrokeStyle(1, 0x704c3c);
    const hairTop = this.add.rectangle(0, -45, 19, 8, palette.hair);
    const hairSide = this.add.rectangle(-8, -40, 4, 10, palette.hair);
    const eyeLeft = this.add.rectangle(-4, -37, 2, 2, 0x24212a);
    const eyeRight = this.add.rectangle(4, -37, 2, 2, 0x24212a);
    const mouth = this.add.rectangle(0, -31, 4, 1, 0x8c4d4a);
    const backpack = this.add.rectangle(12, -18, 6, 15, palette.accent).setStrokeStyle(1, 0x4d3b3d);

    body.add([
      shadow, backpack, leftLeg, rightLeg, leftShoe, rightShoe,
      leftArm, rightArm, torso, shirtDetail, neck, face,
      hairTop, hairSide, eyeLeft, eyeRight, mouth
    ]);
    character.add(body);

    const nameTag = this.add.text(0, -68, name, {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: isPlayer ? '#a90056' : '#34434a',
      padding: { x: 6, y: 3 },
      letterSpacing: 0.6
    }).setOrigin(0.5);
    character.add(nameTag);

    this.tweens.add({
      targets: body,
      y: -1.5,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });

    if (!isPlayer && name === 'MARINA') {
      const bubble = this.add.container(26, -67);
      const bubbleShape = this.add.rectangle(0, 0, 86, 25, 0xfff5df).setStrokeStyle(2, 0x6d5b4b);
      const bubbleText = this.add.text(0, 0, 'Oi! 👋', {
        fontFamily: 'Inter, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#4b3d35'
      }).setOrigin(0.5);
      bubble.add([bubbleShape, bubbleText]);
      character.add(bubble);
    }

    return character;
  }

  private createRoomHeading(): void {
    this.add.text(24, 78, 'CAMPUS LIFE  /  PÁTIO PRINCIPAL', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: '#26313b',
      padding: { x: 11, y: 7 },
      letterSpacing: 1
    }).setScrollFactor(0).setDepth(1000);

    this.add.text(25, 108, 'CENTRO DE CONVIVÊNCIA  •  AFYA UNINOVAFAPI', {
      fontFamily: 'Inter, sans-serif',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#eadcc6',
      backgroundColor: '#26313b',
      padding: { x: 8, y: 5 },
      letterSpacing: 0.7
    }).setScrollFactor(0).setDepth(1000);
  }

  private interpolate(a: ScreenPoint, b: ScreenPoint, t: number): ScreenPoint {
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t
    };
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
        duration: 145,
        ease: 'Linear',
        onComplete: () => {
          this.playerTile = nextTile;
          this.player.setDepth(nextPosition.y + 20);
          stepIndex += 1;
          moveNext();
        }
      });
    };

    moveNext();
  }
}
