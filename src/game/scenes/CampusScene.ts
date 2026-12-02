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
const BUILDING_HEIGHT = 142;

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

  create(): void {
    this.cameras.main.setBackgroundColor('#8cccf0');
    this.origin = { x: this.scale.width / 2, y: 185 };

    this.drawSky();
    this.drawCampusGround();
    this.drawMainBuilding();
    this.drawLandscaping();
    this.drawCampusFurniture();
    this.createStudents();
    this.createPlayer();
    this.drawWorldLabels();

    this.input.on('pointerdown', this.handlePointer, this);
    this.input.keyboard?.on('keydown', this.handleKeyboard, this);
  }

  private tileToScreen(tile: GridPoint): ScreenPoint {
    return isoToScreen(tile, this.origin, TILE_WIDTH, TILE_HEIGHT);
  }

  private roomVertex(col: number, row: number): ScreenPoint {
    return isoToScreen({ col, row }, this.origin, TILE_WIDTH, TILE_HEIGHT);
  }

  private interpolate(a: ScreenPoint, b: ScreenPoint, t: number): ScreenPoint {
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  private points(points: ScreenPoint[]): Phaser.Geom.Point[] {
    return points.map((point) => new Phaser.Geom.Point(point.x, point.y));
  }

  private tilePoints(tile: GridPoint): Phaser.Geom.Point[] {
    const p = this.tileToScreen(tile);
    return this.points([
      { x: p.x, y: p.y - TILE_HEIGHT / 2 },
      { x: p.x + TILE_WIDTH / 2, y: p.y },
      { x: p.x, y: p.y + TILE_HEIGHT / 2 },
      { x: p.x - TILE_WIDTH / 2, y: p.y }
    ]);
  }

  private drawSky(): void {
    const sky = this.add.graphics().setDepth(-500);
    sky.fillGradientStyle(0x78bfe9, 0x78bfe9, 0xb9e4f7, 0xb9e4f7, 1);
    sky.fillRect(0, 0, this.scale.width, this.scale.height);

    const cloud = (x: number, y: number, scale: number): void => {
      const group = this.add.container(x, y).setDepth(-400);
      group.add([
        this.add.ellipse(-18 * scale, 3 * scale, 54 * scale, 24 * scale, 0xffffff, 0.7),
        this.add.ellipse(8 * scale, -5 * scale, 48 * scale, 30 * scale, 0xffffff, 0.82),
        this.add.ellipse(34 * scale, 4 * scale, 42 * scale, 22 * scale, 0xffffff, 0.68)
      ]);
    };

    cloud(240, 145, 0.72);
    cloud(1010, 115, 0.9);
    cloud(1150, 260, 0.55);

    const skyline = this.add.graphics().setDepth(-350);
    skyline.fillStyle(0x6da98a, 0.42);
    skyline.fillRect(0, 180, 1280, 72);
    for (let index = 0; index < 22; index += 1) {
      const x = index * 62 - 12;
      const height = 20 + (index % 4) * 11;
      skyline.fillStyle(index % 2 === 0 ? 0x4f946d : 0x78b27d, 0.52);
      skyline.fillRect(x, 185 - height, 40, height + 70);
      skyline.fillCircle(x + 18, 180 - height, 24 + (index % 3) * 4);
    }
  }

  private drawCampusGround(): void {
    const ground = this.add.graphics().setDepth(-100);
    const centerPath = (col: number, row: number): boolean => col >= 6 && col <= 15 && row >= 5;
    const garden = (col: number, row: number): boolean =>
      (col <= 3 || col >= 18) && row >= 4 && row <= 14;

    for (let row = 0; row < CAMPUS_GRID.rows; row += 1) {
      for (let col = 0; col < CAMPUS_GRID.columns; col += 1) {
        const isGarden = garden(col, row);
        const isPath = centerPath(col, row);
        const checker = (col + row) % 2 === 0;
        const color = isGarden
          ? (checker ? 0x62a75a : 0x57994f)
          : isPath
            ? (checker ? 0xe2cfaa : 0xd8c39b)
            : (checker ? 0xcbb994 : 0xc3ad88);

        ground.fillStyle(color, 1);
        ground.fillPoints(this.tilePoints({ col, row }), true);
        ground.lineStyle(1, isGarden ? 0x478a48 : 0xa58f70, 0.5);
        ground.strokePoints(this.tilePoints({ col, row }), true);

        if (isGarden && (col + row) % 3 === 0) {
          const p = this.tileToScreen({ col, row });
          ground.fillStyle(0x80bd68, 0.75);
          ground.fillCircle(p.x - 7, p.y - 2, 2);
          ground.fillCircle(p.x + 6, p.y + 2, 2);
        }
      }
    }

    const edge = this.add.graphics().setDepth(-90);
    const a = this.roomVertex(0, 0);
    const b = this.roomVertex(CAMPUS_GRID.columns, 0);
    const c = this.roomVertex(CAMPUS_GRID.columns, CAMPUS_GRID.rows);
    const d = this.roomVertex(0, CAMPUS_GRID.rows);
    edge.lineStyle(5, 0x427d4c, 0.9);
    edge.strokePoints(this.points([a, b, c, d, a]), false);

    const walkway = this.add.graphics().setDepth(-80);
    const p0 = this.roomVertex(8, 5);
    const p1 = this.roomVertex(14, 5);
    const p2 = this.roomVertex(14, 15);
    const p3 = this.roomVertex(8, 15);
    walkway.lineStyle(3, 0xf4e2bd, 0.5);
    walkway.strokePoints(this.points([p0, p1, p2, p3, p0]), false);
  }

  private drawMainBuilding(): void {
    const col = 6;
    const row = 0;
    const width = 11;
    const depth = 5;
    const p0 = this.roomVertex(col, row);
    const p1 = this.roomVertex(col + width, row);
    const p2 = this.roomVertex(col + width, row + depth);
    const p3 = this.roomVertex(col, row + depth);
    const lower = (point: ScreenPoint): ScreenPoint => ({ x: point.x, y: point.y + BUILDING_HEIGHT });
    const p1b = lower(p1);
    const p2b = lower(p2);
    const p3b = lower(p3);
    const walls = this.add.graphics().setDepth(35);

    walls.fillStyle(0x9e482f, 1);
    walls.fillPoints(this.points([p2, p3, p3b, p2b]), true);
    walls.fillStyle(0x7f382b, 1);
    walls.fillPoints(this.points([p1, p2, p2b, p1b]), true);
    walls.fillStyle(0x247c78, 1);
    walls.fillPoints(this.points([p0, p1, p2, p3]), true);

    walls.lineStyle(5, 0x30343a, 1);
    walls.strokePoints(this.points([p0, p1, p2, p3, p0]), false);
    walls.lineStyle(4, 0xe1d6c7, 1);
    walls.strokePoints(this.points([p0, p3, p2]), false);

    const roof = this.add.graphics().setDepth(38);
    for (let index = 0; index < 8; index += 1) {
      const t = index / 8;
      const start = this.interpolate(p0, p1, t);
      const end = this.interpolate(p3, p2, t);
      roof.lineStyle(2, 0x8fc6b8, 0.7);
      roof.lineBetween(start.x, start.y, end.x, end.y);
    }
    roof.fillStyle(0x174f58, 0.22);
    roof.fillPoints(this.points([
      { x: p0.x + 28, y: p0.y + 20 },
      { x: p1.x - 28, y: p1.y + 20 },
      { x: p2.x - 28, y: p2.y - 20 },
      { x: p3.x + 28, y: p3.y - 20 }
    ]), true);

    const brick = this.add.graphics().setDepth(48);
    for (let y = 24; y < BUILDING_HEIGHT - 8; y += 18) {
      const left = { x: p3.x, y: p3.y + y };
      const right = { x: p2.x, y: p2.y + y };
      brick.lineStyle(1, 0x633528, 0.28);
      brick.lineBetween(left.x, left.y, right.x, right.y);
    }
    for (let index = 1; index < 16; index += 1) {
      const t = index / 16;
      const top = this.interpolate(p3, p2, t);
      brick.lineStyle(1, 0x633528, 0.22);
      brick.lineBetween(top.x, top.y + 18, top.x, top.y + BUILDING_HEIGHT);
    }

    for (const t of [0.12, 0.29, 0.72, 0.89]) {
      this.drawBuildingWindow(p3, p2, t, 78, 58);
    }
    this.drawEntrance(p3, p2, 0.52);

    const signCenter = this.interpolate(p3, p2, 0.52);
    this.add.rectangle(signCenter.x, signCenter.y - 129, 218, 46, 0xd5006d)
      .setStrokeStyle(4, 0xf3f3f3)
      .setDepth(120);
    this.add.text(signCenter.x, signCenter.y - 132, 'Afya UNINOVAFAPI', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: 0.3
    }).setOrigin(0.5).setDepth(121);

    const canopy = this.add.graphics().setDepth(115);
    const canopyCenter = this.interpolate(p3, p2, 0.52);
    canopy.fillStyle(0x1f555a, 1);
    canopy.fillPoints(this.points([
      { x: canopyCenter.x - 125, y: canopyCenter.y - 91 },
      { x: canopyCenter.x + 125, y: canopyCenter.y - 91 },
      { x: canopyCenter.x + 144, y: canopyCenter.y - 73 },
      { x: canopyCenter.x - 106, y: canopyCenter.y - 73 }
    ]), true);
    canopy.lineStyle(3, 0x202b31, 1);
    canopy.strokePoints(this.points([
      { x: canopyCenter.x - 125, y: canopyCenter.y - 91 },
      { x: canopyCenter.x + 125, y: canopyCenter.y - 91 },
      { x: canopyCenter.x + 144, y: canopyCenter.y - 73 },
      { x: canopyCenter.x - 106, y: canopyCenter.y - 73 },
      { x: canopyCenter.x - 125, y: canopyCenter.y - 91 }
    ]), false);
    canopy.lineStyle(2, 0x78b6ae, 0.8);
    canopy.lineBetween(canopyCenter.x - 92, canopyCenter.y - 88, canopyCenter.x - 72, canopyCenter.y - 75);
    canopy.lineBetween(canopyCenter.x + 18, canopyCenter.y - 88, canopyCenter.x + 38, canopyCenter.y - 75);

    for (const t of [0.28, 0.62]) {
      const center = this.interpolate(p1, p2, t);
      this.add.rectangle(center.x - 1, center.y - 81, 35, 54, 0x263c49)
        .setStrokeStyle(3, 0xe0d4c4).setDepth(105);
      this.add.rectangle(center.x - 1, center.y - 81, 27, 45, 0x74b9c5)
        .setStrokeStyle(1, 0x375e6b).setDepth(106);
      this.add.rectangle(center.x - 1, center.y - 81, 2, 45, 0xe2eee8).setDepth(107);
    }

    const steps = this.add.graphics().setDepth(130);
    const stepBase = this.interpolate(p3, p2, 0.52);
    steps.fillStyle(0x9d9b92, 1);
    steps.fillPoints(this.points([
      { x: stepBase.x - 72, y: stepBase.y + 7 },
      { x: stepBase.x + 72, y: stepBase.y + 7 },
      { x: stepBase.x + 85, y: stepBase.y + 18 },
      { x: stepBase.x - 59, y: stepBase.y + 18 }
    ]), true);
    steps.fillStyle(0xb9b5aa, 1);
    steps.fillPoints(this.points([
      { x: stepBase.x - 58, y: stepBase.y + 19 },
      { x: stepBase.x + 84, y: stepBase.y + 19 },
      { x: stepBase.x + 94, y: stepBase.y + 29 },
      { x: stepBase.x - 48, y: stepBase.y + 29 }
    ]), true);
    this.add.rectangle(stepBase.x, stepBase.y + 25, 52, 7, 0x8b0047)
      .setStrokeStyle(1, 0xf3f3f3).setDepth(132);
  }

  private drawBuildingWindow(
    start: ScreenPoint,
    end: ScreenPoint,
    position: number,
    yOffset: number,
    height: number
  ): void {
    const center = this.interpolate(start, end, position);
    this.add.rectangle(center.x, center.y - yOffset, 46, height + 8, 0x26343c)
      .setStrokeStyle(3, 0xe6d8c5).setDepth(105);
    this.add.rectangle(center.x, center.y - yOffset, 37, height, 0x7fc3cf)
      .setStrokeStyle(2, 0x456f78).setDepth(106);
    this.add.rectangle(center.x, center.y - yOffset, 3, height, 0xe5f2e9).setDepth(107);
    this.add.rectangle(center.x, center.y - yOffset, 37, 2, 0xe5f2e9).setDepth(107);
  }

  private drawEntrance(start: ScreenPoint, end: ScreenPoint, position: number): void {
    const center = this.interpolate(start, end, position);
    this.add.rectangle(center.x, center.y - 48, 62, 104, 0x2c343c)
      .setStrokeStyle(4, 0xe8d9c6).setDepth(108);
    this.add.rectangle(center.x - 15, center.y - 48, 24, 91, 0x78b9c7)
      .setStrokeStyle(2, 0x315a66).setDepth(109);
    this.add.rectangle(center.x + 15, center.y - 48, 24, 91, 0x78b9c7)
      .setStrokeStyle(2, 0x315a66).setDepth(109);
    this.add.rectangle(center.x, center.y - 48, 3, 91, 0xe8eee8).setDepth(110);
    this.add.rectangle(center.x + 24, center.y - 39, 4, 4, 0xf7cf76).setDepth(111);
    this.add.rectangle(center.x, center.y - 105, 80, 14, 0xd5006d)
      .setStrokeStyle(2, 0xf3f3f3).setDepth(112);
    this.add.text(center.x, center.y - 105, 'ENTRADA', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '8px',
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: 1
    }).setOrigin(0.5).setDepth(113);
  }

  private drawLandscaping(): void {
    this.drawPalm({ col: 2, row: 7 }, 1.0);
    this.drawPalm({ col: 19, row: 7 }, 0.92);
    this.drawPalm({ col: 3, row: 13 }, 0.78);
    this.drawPalm({ col: 18, row: 13 }, 0.82);
    this.drawFlowerBed({ col: 1, row: 5 }, 2, 1);
    this.drawFlowerBed({ col: 18, row: 5 }, 2, 1);
    this.drawFlowerBed({ col: 1, row: 11 }, 2, 1);
    this.drawFlowerBed({ col: 18, row: 11 }, 2, 1);
    this.drawBush({ col: 5, row: 6 });
    this.drawBush({ col: 16, row: 6 });
    this.drawBush({ col: 6, row: 12 });
    this.drawBush({ col: 15, row: 13 });
  }

  private drawPalm(tile: GridPoint, scale: number): void {
    const p = this.tileToScreen(tile);
    const palm = this.add.container(p.x, p.y).setDepth(p.y + 28);
    const s = scale;
    const shadow = this.add.ellipse(0, 4, 58 * s, 16 * s, 0x24462d, 0.24);
    const trunk = this.add.graphics();
    trunk.fillStyle(0x9b613c, 1);
    trunk.fillPoints(this.points([
      { x: -7 * s, y: -4 * s },
      { x: 5 * s, y: -4 * s },
      { x: 10 * s, y: -79 * s },
      { x: -2 * s, y: -82 * s }
    ]), true);
    trunk.lineStyle(2, 0x68432f, 1);
    trunk.lineBetween(-3 * s, -18 * s, 6 * s, -18 * s);
    trunk.lineBetween(-2 * s, -35 * s, 7 * s, -35 * s);
    trunk.lineBetween(-1 * s, -52 * s, 8 * s, -52 * s);
    const leaves = this.add.graphics();
    const crownY = -82 * s;
    const fronds: Array<{ x: number; y: number; color: number }> = [
      { x: -45, y: -25, color: 0x2f7b43 },
      { x: -35, y: -48, color: 0x398c4b },
      { x: -8, y: -56, color: 0x4d9c4f },
      { x: 28, y: -51, color: 0x367f43 },
      { x: 49, y: -24, color: 0x2e7340 },
      { x: 12, y: -18, color: 0x5aa653 }
    ];
    for (const frond of fronds) {
      const tipX = frond.x * s;
      const tipY = (crownY + frond.y) * s;
      leaves.fillStyle(frond.color, 1);
      leaves.fillPoints(this.points([
        { x: 0, y: crownY },
        { x: tipX * 0.42, y: crownY + (tipY - crownY) * 0.35 - 7 * s },
        { x: tipX, y: tipY },
        { x: tipX * 0.62, y: tipY + 8 * s },
        { x: tipX * 0.22, y: crownY + 5 * s }
      ]), true);
      leaves.lineStyle(2, 0x28643a, 0.9);
      leaves.lineBetween(0, crownY, tipX, tipY);
    }
    palm.add([shadow, trunk, leaves]);
  }

  private drawFlowerBed(tile: GridPoint, width: number, depth: number): void {
    const p0 = this.roomVertex(tile.col, tile.row);
    const p1 = this.roomVertex(tile.col + width, tile.row);
    const p2 = this.roomVertex(tile.col + width, tile.row + depth);
    const p3 = this.roomVertex(tile.col, tile.row + depth);
    const bed = this.add.graphics().setDepth(Math.max(p2.y, p3.y) + 8);
    bed.fillStyle(0x8c573b, 1);
    bed.fillPoints(this.points([
      { x: p0.x, y: p0.y + 5 }, { x: p1.x, y: p1.y + 5 },
      { x: p2.x, y: p2.y + 5 }, { x: p3.x, y: p3.y + 5 }
    ]), true);
    bed.fillStyle(0x355b35, 1);
    bed.fillPoints(this.points([
      { x: p0.x, y: p0.y - 3 }, { x: p1.x, y: p1.y - 3 },
      { x: p2.x, y: p2.y - 3 }, { x: p3.x, y: p3.y - 3 }
    ]), true);
    bed.lineStyle(2, 0xd1a477, 1);
    bed.strokePoints(this.points([p0, p1, p2, p3, p0]), false);

    const flowers = [0xf4d5e5, 0xd5006d, 0xf5c65e, 0xffffff];
    for (let index = 0; index < 9; index += 1) {
      const t = (index + 0.5) / 9;
      const point = this.interpolate(p0, p1, t);
      bed.fillStyle(0x4e984f, 1);
      bed.fillCircle(point.x, point.y - 7, 5);
      bed.fillStyle(flowers[index % flowers.length]!, 1);
      bed.fillCircle(point.x + (index % 2 === 0 ? 2 : -2), point.y - 13, 3);
    }
  }

  private drawBush(tile: GridPoint): void {
    const p = this.tileToScreen(tile);
    const bush = this.add.container(p.x, p.y).setDepth(p.y + 18);
    bush.add([
      this.add.ellipse(0, 2, 38, 12, 0x24462d, 0.22),
      this.add.rectangle(-9, -13, 19, 19, 0x4e9650).setStrokeStyle(1, 0x347340),
      this.add.rectangle(7, -17, 20, 22, 0x61a75b).setStrokeStyle(1, 0x347340),
      this.add.rectangle(0, -27, 17, 17, 0x75b868).setStrokeStyle(1, 0x347340),
      this.add.rectangle(-14, -23, 9, 10, 0x3c8046)
    ]);
  }

  private drawCampusFurniture(): void {
    this.drawBench({ col: 5, row: 10 });
    this.drawBench({ col: 15, row: 10 });
    this.drawBench({ col: 8, row: 12 });
    this.drawLamp({ col: 4, row: 7 });
    this.drawLamp({ col: 17, row: 7 });
    this.drawCampusSign({ col: 3, row: 8 }, 'BIBLIOTECA');
    this.drawCampusSign({ col: 18, row: 8 }, 'CANTINA');
  }

  private drawBench(tile: GridPoint): void {
    const p = this.tileToScreen(tile);
    const bench = this.add.container(p.x, p.y).setDepth(p.y + 20);
    const legs = this.add.graphics();
    legs.fillStyle(0x4b392c, 1);
    legs.fillRect(-17, -13, 5, 17);
    legs.fillRect(14, -13, 5, 17);
    legs.fillStyle(0xb66c3d, 1);
    legs.fillRect(-24, -25, 48, 12);
    legs.fillRect(-24, -39, 48, 10);
    legs.lineStyle(2, 0x75462f, 1);
    legs.strokeRect(-24, -25, 48, 12);
    legs.strokeRect(-24, -39, 48, 10);
    bench.add([
      this.add.ellipse(0, 3, 48, 10, 0x29442b, 0.18),
      legs,
      this.add.rectangle(0, -34, 39, 3, 0xd28b52)
    ]);
  }

  private drawLamp(tile: GridPoint): void {
    const p = this.tileToScreen(tile);
    const lamp = this.add.container(p.x, p.y).setDepth(p.y + 22);
    const post = this.add.graphics();
    post.fillStyle(0x353b42, 1);
    post.fillRect(-3, -69, 6, 68);
    post.fillRect(-10, -73, 20, 4);
    post.fillStyle(0x252b32, 1);
    post.fillRect(-11, -89, 22, 17);
    post.fillStyle(0xffe6a0, 1);
    post.fillRect(-7, -86, 14, 10);
    post.fillStyle(0xffdf91, 0.12);
    post.fillCircle(0, -79, 21);
    lamp.add([this.add.ellipse(0, 3, 19, 7, 0x243f2c, 0.18), post]);
  }

  private drawCampusSign(tile: GridPoint, label: string): void {
    const p = this.tileToScreen(tile);
    const sign = this.add.container(p.x, p.y).setDepth(p.y + 30);
    sign.add([
      this.add.rectangle(0, -35, 64, 24, 0x8b0047).setStrokeStyle(2, 0xf3f3f3),
      this.add.text(0, -35, label, {
        fontFamily: 'Montserrat, sans-serif',
        fontSize: '7px',
        fontStyle: 'bold',
        color: '#ffffff',
        letterSpacing: 0.3
      }).setOrigin(0.5),
      this.add.rectangle(0, -15, 4, 17, 0x684a39)
    ]);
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
      const bubbleTail = this.add.triangle(-29, 14, 0, 0, 9, 0, 7, 9, 0x7a5260)
        .setStrokeStyle(1, 0x7a5260);
      bubbleContainer.add([bubbleShape, bubbleText, bubbleTail]);
      character.add(bubbleContainer);
    }

    return character;
  }

  private drawWorldLabels(): void {
    const plaza = this.tileToScreen({ col: 11, row: 11 });
    this.add.text(plaza.x, plaza.y - 18, 'PÁTIO PRINCIPAL', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: '#8b0047',
      padding: { x: 10, y: 5 },
      letterSpacing: 1
    }).setOrigin(0.5).setDepth(plaza.y + 5);

    const welcome = this.tileToScreen({ col: 10, row: 5 });
    this.add.text(welcome.x, welcome.y + 35, 'BEM-VINDO À AFYA', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '8px',
      fontStyle: 'bold',
      color: '#fff7ed',
      backgroundColor: '#8b0047',
      padding: { x: 7, y: 4 },
      letterSpacing: 0.7
    }).setOrigin(0.5).setDepth(welcome.y + 6);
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
