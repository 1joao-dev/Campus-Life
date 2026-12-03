import Phaser from 'phaser';
import { CAMPUS_GRID } from '../world/campus-layout';
import type { GridPoint, ScreenPoint } from '../world/isometric';

export interface BenchDefinition {
  tile: GridPoint;
  seatTile: GridPoint;
}

export const CAMPUS_BENCHES: BenchDefinition[] = [
  { tile: { col: 5, row: 10 }, seatTile: { col: 5, row: 11 } },
  { tile: { col: 15, row: 10 }, seatTile: { col: 15, row: 11 } },
  { tile: { col: 8, row: 12 }, seatTile: { col: 9, row: 12 } },
  { tile: { col: 4, row: 7 }, seatTile: { col: 5, row: 7 } },
  { tile: { col: 17, row: 7 }, seatTile: { col: 16, row: 7 } }
];

const TREE_TILES: GridPoint[] = [
  { col: 2, row: 7 }, { col: 19, row: 7 },
  { col: 3, row: 13 }, { col: 18, row: 13 },
  { col: 1, row: 5 }, { col: 20, row: 5 },
  { col: 20, row: 11 }, { col: 3, row: 8 }, { col: 18, row: 8 }
];
const PLANTER_TILES: GridPoint[] = [
  { col: 2, row: 5 }, { col: 18, row: 5 },
  { col: 5, row: 6 }, { col: 16, row: 6 },
  { col: 6, row: 12 }, { col: 15, row: 13 }
];
const LAMP_TILES: GridPoint[] = [{ col: 4, row: 6 }, { col: 17, row: 6 }];
const TRASH_TILES: GridPoint[] = [{ col: 1, row: 11 }, { col: 18, row: 11 }];
const CAFE_TABLE_TILES: GridPoint[] = [{ col: 10, row: 8 }, { col: 13, row: 8 }];
const TILE_WIDTH = 56;
const TILE_HEIGHT = 28;

export function createCampusEnvironment(
  scene: Phaser.Scene,
  tileToScreen: (tile: GridPoint) => ScreenPoint
): void {
  createSky(scene);
  createGround(scene, tileToScreen);
  createMainBuilding(scene, tileToScreen);
  TREE_TILES.forEach((tile, index) => createTree(scene, tileToScreen(tile), index % 3));
  PLANTER_TILES.forEach((tile, index) => createPlanter(scene, tileToScreen(tile), index));
  LAMP_TILES.forEach((tile) => createLamp(scene, tileToScreen(tile)));
  TRASH_TILES.forEach((tile) => createTrashBin(scene, tileToScreen(tile)));
  CAMPUS_BENCHES.forEach((bench, index) => createBench(scene, tileToScreen(bench.tile), index));
  CAFE_TABLE_TILES.forEach((tile, index) => createCafeTable(scene, tileToScreen(tile), index));
  createCampusSigns(scene, tileToScreen);
}

function createSky(scene: Phaser.Scene): void {
  const clouds = [{ x: 205, y: 105, scale: 1 }, { x: 1040, y: 92, scale: 0.82 }];
  for (const cloud of clouds) {
    const group = scene.add.container(cloud.x, cloud.y).setDepth(-2000);
    group.add([
      scene.add.rectangle(-25, 5, 42, 20, 0xffffff, 0.82),
      scene.add.rectangle(0, -4, 38, 30, 0xffffff, 0.9),
      scene.add.rectangle(28, 5, 42, 20, 0xffffff, 0.82),
      scene.add.rectangle(0, 12, 78, 12, 0xffffff, 0.9)
    ]);
    group.setScale(cloud.scale);
  }
  scene.add.circle(scene.scale.width - 125, 100, 42, 0xffefb0, 0.82).setDepth(-2001);
  scene.add.circle(scene.scale.width - 125, 100, 57, 0xffefb0, 0.14).setDepth(-2002);
}

function createGround(
  scene: Phaser.Scene,
  tileToScreen: (tile: GridPoint) => ScreenPoint
): void {
  const shadow = scene.add.graphics().setDepth(-1500);
  const corners = [
    tileToScreen({ col: 0, row: 0 }),
    tileToScreen({ col: CAMPUS_GRID.columns, row: 0 }),
    tileToScreen({ col: CAMPUS_GRID.columns, row: CAMPUS_GRID.rows }),
    tileToScreen({ col: 0, row: CAMPUS_GRID.rows })
  ];
  shadow.fillStyle(0x3e5d47, 0.18);
  shadow.fillPoints(corners.map((point) => new Phaser.Geom.Point(point.x + 5, point.y + 12)), true);

  const floor = scene.add.graphics().setDepth(-1200);
  for (let row = 0; row < CAMPUS_GRID.rows; row += 1) {
    for (let col = 0; col < CAMPUS_GRID.columns; col += 1) {
      const center = tileToScreen({ col, row });
      const grass = isGrassTile(col, row);
      const palette = grass
        ? [0x69a85e, 0x72b267, 0x5e9c55, 0x78b86d]
        : [0xe1d2b5, 0xd8c6a5, 0xe8dbc2, 0xd4c09c];
      const color = palette[(col * 3 + row * 5) % palette.length] ?? 0xe1d2b5;
      const points = [
        new Phaser.Geom.Point(center.x, center.y - TILE_HEIGHT / 2),
        new Phaser.Geom.Point(center.x + TILE_WIDTH / 2, center.y),
        new Phaser.Geom.Point(center.x, center.y + TILE_HEIGHT / 2),
        new Phaser.Geom.Point(center.x - TILE_WIDTH / 2, center.y)
      ];
      floor.fillStyle(color, 1);
      floor.lineStyle(1, grass ? 0x4c8549 : 0xb6a17f, 0.72);
      floor.fillPoints(points, true);
      floor.strokePoints(points, true);
      if (grass && (col + row) % 4 === 0) {
        floor.fillStyle(0x91c878, 0.75);
        floor.fillRect(center.x - 6, center.y - 2, 3, 2);
        floor.fillStyle(0x477e45, 0.7);
        floor.fillRect(center.x + 8, center.y + 3, 2, 2);
      }
    }
  }
}

function isGrassTile(col: number, row: number): boolean {
  return ((col <= 2 || col >= 19) && row >= 4 && row <= 13)
    || row >= 14 || (col <= 3 && row <= 3) || (col >= 18 && row <= 3);
}

function createMainBuilding(
  scene: Phaser.Scene,
  tileToScreen: (tile: GridPoint) => ScreenPoint
): void {
  const base = { col: 6, row: 0 };
  const height = 126;
  const a = tileToScreen(base);
  const b = tileToScreen({ col: 16, row: 0 });
  const c = tileToScreen({ col: 16, row: 5 });
  const d = tileToScreen({ col: 6, row: 5 });
  const lift = (point: ScreenPoint): ScreenPoint => ({ x: point.x, y: point.y - height });
  const at = lift(a);
  const bt = lift(b);
  const ct = lift(c);
  const dt = lift(d);

  drawPolygon(scene, [d, c, ct, dt], 0xa94d36, 0x60372e, 5, c.y + 1);
  drawPolygon(scene, [b, c, ct, bt], 0x87402f, 0x60372e, 5, c.y + 2);
  drawPolygon(scene, [at, bt, ct, dt], 0x176e70, 0x173e46, 5, c.y - height);

  const roof = scene.add.graphics().setDepth(c.y - height + 1);
  roof.lineStyle(3, 0x8ccbc2, 0.8);
  roof.lineBetween(at.x + 38, at.y + 32, bt.x - 35, bt.y + 32);
  roof.lineBetween(dt.x + 36, dt.y - 27, ct.x - 38, ct.y - 27);
  roof.lineStyle(2, 0x0d4b55, 0.75);
  roof.lineBetween(at.x + 125, at.y + 18, ct.x - 125, ct.y - 18);

  drawBuildingWindows(scene, d, c, 0.22, 4, height, c.y + 3);
  drawBuildingWindows(scene, d, c, 0.58, 4, height, c.y + 3);
  drawBuildingWindows(scene, b, c, 0.24, 3, height, c.y + 3);
  drawBuildingWindows(scene, b, c, 0.62, 3, height, c.y + 3);

  const sign = interpolate(d, c, 0.52);
  scene.add.rectangle(sign.x, sign.y - 93, 150, 36, 0xd7006e)
    .setStrokeStyle(4, 0xf3f3f3, 1).setDepth(c.y + 4);
  scene.add.text(sign.x, sign.y - 94, 'Afya', {
    fontFamily: 'Georgia, serif', fontSize: '21px', fontStyle: 'italic', color: '#ffffff'
  }).setOrigin(0.5).setDepth(c.y + 5);
  scene.add.text(sign.x, sign.y - 78, 'UNINOVAFAPI', {
    fontFamily: 'Montserrat, sans-serif', fontSize: '8px', fontStyle: 'bold',
    color: '#ffffff', letterSpacing: 1.1
  }).setOrigin(0.5).setDepth(c.y + 5);

  const door = interpolate(d, c, 0.18);
  scene.add.rectangle(door.x, door.y - 42, 34, 74, 0x6c3829)
    .setStrokeStyle(4, 0xe0c79f, 1).setDepth(c.y + 4);
  scene.add.rectangle(door.x, door.y - 42, 25, 64, 0x4d7e85)
    .setStrokeStyle(2, 0x1f4a57, 1).setDepth(c.y + 5);
}

function drawBuildingWindows(
  scene: Phaser.Scene,
  start: ScreenPoint,
  end: ScreenPoint,
  offset: number,
  count: number,
  height: number,
  layerDepth: number
): void {
  for (let index = 0; index < count; index += 1) {
    const t = offset + index * 0.16;
    const p1 = interpolate(start, end, t);
    const p2 = interpolate(start, end, t + 0.065);
    const top = height * 0.68;
    const bottom = height * 0.34;
    drawPolygon(scene, [
      { x: p1.x, y: p1.y - top },
      { x: p2.x, y: p2.y - top },
      { x: p2.x, y: p2.y - bottom },
      { x: p1.x, y: p1.y - bottom }
    ], 0x72c4cf, 0x264b56, 4, layerDepth);
    const center = interpolate(p1, p2, 0.5);
    scene.add.line(center.x, center.y - (top + bottom) / 2, 0, 0, 0, (top - bottom) * 0.78, 0xdef8f1, 1)
      .setLineWidth(2).setDepth(layerDepth + 1);
  }
}

function createTree(scene: Phaser.Scene, position: ScreenPoint, variant: number): void {
  const tree = scene.add.container(position.x, position.y).setDepth(position.y + 30);
  const trunk = variant === 1 ? 0x805035 : 0x925c38;
  const leaves = variant === 2
    ? [0x2e804b, 0x459b57, 0x6dbb6a]
    : [0x2f854c, 0x4da45b, 0x75bf6d];
  tree.add([
    scene.add.ellipse(0, 5, 46, 14, 0x355a3b, 0.2),
    scene.add.rectangle(0, -18, 15, 42, trunk).setStrokeStyle(2, 0x5c3d2e, 1),
    scene.add.rectangle(-12, -59, 32, 31, leaves[0] ?? 0x2f854c).setStrokeStyle(2, 0x285d3d, 1),
    scene.add.rectangle(12, -68, 35, 36, leaves[1] ?? 0x4da45b).setStrokeStyle(2, 0x285d3d, 1),
    scene.add.rectangle(0, -91, 27, 29, leaves[2] ?? 0x75bf6d).setStrokeStyle(2, 0x285d3d, 1),
    scene.add.rectangle(-22, -76, 17, 21, leaves[1] ?? 0x4da45b),
    scene.add.rectangle(22, -52, 16, 24, leaves[0] ?? 0x2f854c),
    scene.add.rectangle(-4, -101, 7, 7, 0x9bd27a)
  ]);
}

function createPlanter(scene: Phaser.Scene, position: ScreenPoint, variant: number): void {
  const planter = scene.add.container(position.x, position.y).setDepth(position.y + 16);
  const pot = scene.add.polygon(0, -7, [0, -12, 26, 0, 0, 12, -26, 0], 0x9c6042)
    .setStrokeStyle(2, 0x5e3c31, 1);
  const soil = scene.add.polygon(0, -17, [0, -10, 21, 0, 0, 10, -21, 0], 0x4d392b)
    .setStrokeStyle(2, 0x72503b, 1);
  planter.add([pot, soil]);
  const flowers = [0xf3d9b7, 0xd7006e, 0xffdf87];
  for (let index = 0; index < 5; index += 1) {
    const x = -16 + index * 8;
    planter.add(scene.add.rectangle(x, -24 - (index % 2) * 4, 5, 8, 0x3b8b4b));
    planter.add(scene.add.rectangle(x, -31 - (index % 2) * 4, 6, 6, flowers[(index + variant) % flowers.length] ?? 0xf3d9b7));
  }
}

function createLamp(scene: Phaser.Scene, position: ScreenPoint): void {
  const lamp = scene.add.container(position.x, position.y).setDepth(position.y + 35);
  lamp.add([
    scene.add.ellipse(0, 4, 27, 9, 0x354d3b, 0.22),
    scene.add.rectangle(0, -37, 5, 72, 0x3b4142).setStrokeStyle(1, 0x24282b, 1),
    scene.add.rectangle(0, -76, 21, 19, 0x30383b).setStrokeStyle(2, 0x1c2429, 1),
    scene.add.rectangle(0, -77, 13, 10, 0xffe6a4).setStrokeStyle(1, 0xb89c67, 1),
    scene.add.circle(0, -76, 17, 0xffe7a0, 0.1)
  ]);
}

function createTrashBin(scene: Phaser.Scene, position: ScreenPoint): void {
  const bin = scene.add.container(position.x, position.y).setDepth(position.y + 20);
  bin.add([
    scene.add.ellipse(0, 3, 27, 8, 0x354d3b, 0.18),
    scene.add.rectangle(0, -17, 21, 31, 0x315c73).setStrokeStyle(2, 0x1c394b, 1),
    scene.add.rectangle(0, -34, 25, 6, 0x27313b).setStrokeStyle(2, 0x1c2429, 1),
    scene.add.rectangle(0, -17, 3, 20, 0x78a6b0, 0.75)
  ]);
}

function createBench(scene: Phaser.Scene, position: ScreenPoint, index: number): void {
  const bench = scene.add.container(position.x, position.y).setDepth(position.y + 24);
  const wood = index % 2 === 0 ? 0x9b5b32 : 0x8a4e2e;
  bench.add([
    scene.add.ellipse(0, 4, 50, 12, 0x344a37, 0.2),
    scene.add.rectangle(-15, -4, 5, 24, 0x343b3b),
    scene.add.rectangle(15, -4, 5, 24, 0x343b3b),
    scene.add.rectangle(0, -19, 47, 10, wood).setStrokeStyle(2, 0x573725, 1),
    scene.add.rectangle(0, -32, 47, 9, wood).setStrokeStyle(2, 0x573725, 1),
    scene.add.rectangle(0, -32, 34, 2, 0xc88a55, 0.65)
  ]);
}

function createCafeTable(scene: Phaser.Scene, position: ScreenPoint, index: number): void {
  const table = scene.add.container(position.x, position.y).setDepth(position.y + 22);
  const wood = index === 0 ? 0x9b5b32 : 0x87502f;
  table.add([
    scene.add.ellipse(0, 5, 49, 13, 0x354d3b, 0.18),
    scene.add.rectangle(-10, -10, 6, 25, 0x49352c),
    scene.add.rectangle(10, -10, 6, 25, 0x49352c),
    scene.add.polygon(0, -26, [0, -13, 30, 0, 0, 13, -30, 0], wood).setStrokeStyle(3, 0x553624, 1),
    scene.add.rectangle(0, -39, 14, 3, 0x343b42),
    scene.add.rectangle(0, -43, 11, 5, 0x6bc2d2).setStrokeStyle(1, 0x283d49, 1),
    scene.add.rectangle(-39, -8, 5, 21, 0x373d42),
    scene.add.rectangle(-39, -20, 24, 6, 0x8b0047).setStrokeStyle(2, 0x4d2638, 1),
    scene.add.rectangle(39, -8, 5, 21, 0x373d42),
    scene.add.rectangle(39, -20, 24, 6, 0x8b0047).setStrokeStyle(2, 0x4d2638, 1)
  ]);
}

function createCampusSigns(
  scene: Phaser.Scene,
  tileToScreen: (tile: GridPoint) => ScreenPoint
): void {
  const cafe = tileToScreen({ col: 12, row: 6 });
  scene.add.rectangle(cafe.x, cafe.y - 42, 104, 25, 0xd7006e)
    .setStrokeStyle(3, 0xf3f3f3, 1).setDepth(cafe.y + 10);
  scene.add.text(cafe.x, cafe.y - 43, 'CANTINA', {
    fontFamily: 'Montserrat, sans-serif', fontSize: '10px', fontStyle: 'bold',
    color: '#ffffff', letterSpacing: 1
  }).setOrigin(0.5).setDepth(cafe.y + 11);
}

function interpolate(start: ScreenPoint, end: ScreenPoint, t: number): ScreenPoint {
  return {
    x: start.x + (end.x - start.x) * t,
    y: start.y + (end.y - start.y) * t
  };
}

function drawPolygon(
  scene: Phaser.Scene,
  points: ScreenPoint[],
  fillColor: number,
  strokeColor: number,
  lineWidth: number,
  depth: number
): Phaser.GameObjects.Graphics {
  const graphics = scene.add.graphics().setDepth(depth);
  const first = points[0];
  if (!first) return graphics;
  graphics.fillStyle(fillColor, 1);
  graphics.lineStyle(lineWidth, strokeColor, 1);
  graphics.beginPath();
  graphics.moveTo(first.x, first.y);
  for (const point of points.slice(1)) graphics.lineTo(point.x, point.y);
  graphics.closePath();
  graphics.fillPath();
  graphics.strokePath();
  return graphics;
}
