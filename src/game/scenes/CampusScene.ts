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

const TILE_WIDTH = 58;
const TILE_HEIGHT = 29;

interface BuildingSpec {
  col: number;
  row: number;
  width: number;
  depth: number;
  height: number;
  title: string;
  subtitle: string;
  roof: number;
  front: number;
  side: number;
  trim: number;
}

interface CharacterPalette {
  shirt: number;
  pants: number;
  hair: number;
  skin: number;
  accent: number;
}

const BUILDINGS: BuildingSpec[] = [
  {
    col: 2, row: 2, width: 6, depth: 4, height: 116,
    title: 'BLOCO ACADÊMICO', subtitle: 'SALAS DE AULA',
    roof: 0x667b82, front: 0xd9c5a8, side: 0xb9a184, trim: 0x705b4a
  },
  {
    col: 16, row: 2, width: 5, depth: 4, height: 104,
    title: 'BIBLIOTECA', subtitle: 'ESTUDE E DESCUBRA',
    roof: 0x59747b, front: 0xe1d2b8, side: 0xc4b397, trim: 0x685947
  },
  {
    col: 2, row: 12, width: 5, depth: 4, height: 92,
    title: 'CANTINA', subtitle: 'PAUSA PARA UM LANCHE',
    roof: 0xb76d4a, front: 0xe8d3ad, side: 0xc7aa83, trim: 0x79543b
  },
  {
    col: 17, row: 12, width: 5, depth: 4, height: 100,
    title: 'CENTRO DE SIMULAÇÃO', subtitle: 'APRENDER NA PRÁTICA',
    roof: 0x647e82, front: 0xd6c9b2, side: 0xb8a991, trim: 0x675b4b
  }
];

const CHARACTER_PALETTES: CharacterPalette[] = [
  { shirt: 0x2e8f7c, pants: 0x344b67, hair: 0x34241e, skin: 0xc98763, accent: 0xf3c76b },
  { shirt: 0xe7a34c, pants: 0x51436c, hair: 0x5a3526, skin: 0xe2ad82, accent: 0xf7e5c7 },
  { shirt: 0x6b78b9, pants: 0x35445b, hair: 0x29232b, skin: 0x9a6047, accent: 0xf3c76b }
];

export class CampusScene extends Phaser.Scene {
  private origin: ScreenPoint = { x: 640, y: 100 };
  private playerTile: GridPoint = { ...PLAYER_START };
  private player!: Phaser.GameObjects.Container;
  private playerBody!: Phaser.GameObjects.Container;

  constructor() {
    super('CampusScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#18202a');
    this.origin = {
      x: this.scale.width / 2,
      y: Math.max(82, this.scale.height * 0.115)
    };

    this.drawGround();
    this.drawWalkwayDetails();
    this.drawBuildings();
    this.drawLandscaping();
    this.drawCampusFurniture();
    this.createStudents();
    this.createPlayer();

    this.input.on('pointerdown', this.handlePointer, this);
    this.input.keyboard?.on('keydown', this.handleKeyboard, this);
  }

  private tileToScreen(tile: GridPoint): ScreenPoint {
    return isoToScreen(tile, this.origin, TILE_WIDTH, TILE_HEIGHT);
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

  private drawGround(): void {
    const graphics = this.add.graphics().setDepth(0);

    for (let row = 0; row < CAMPUS_GRID.rows; row += 1) {
      for (let col = 0; col < CAMPUS_GRID.columns; col += 1) {
        const plaza = col >= 8 && col <= 15 && row >= 6 && row <= 12;
        const mainWalkway =
          (row >= 8 && row <= 10 && col >= 5 && col <= 18) ||
          (col >= 11 && col <= 13 && row >= 4 && row <= 14);
        const sideWalkway =
          (row >= 6 && row <= 8 && col >= 7 && col <= 9) ||
          (row >= 6 && row <= 8 && col >= 14 && col <= 17) ||
          (row >= 10 && row <= 12 && col >= 7 && col <= 9) ||
          (row >= 10 && row <= 12 && col >= 15 && col <= 18);

        let color: number;
        if (plaza) {
          color = (col + row) % 2 === 0 ? 0xd9c7a8 : 0xcfbb99;
        } else if (mainWalkway || sideWalkway) {
          color = (col + row) % 2 === 0 ? 0xc9ad85 : 0xbfa17a;
        } else {
          color = (col + row) % 2 === 0 ? 0x4c8957 : 0x447d50;
        }

        graphics.fillStyle(color, 1);
        graphics.fillPoints(this.tilePoints({ col, row }), true);
        graphics.lineStyle(1, plaza || mainWalkway || sideWalkway ? 0x9d896c : 0x315f3d, 0.34);
        graphics.strokePoints(this.tilePoints({ col, row }), true);

        if (!plaza && !mainWalkway && !sideWalkway && (col * 7 + row * 11) % 19 === 0) {
          const p = this.tileToScreen({ col, row });
          graphics.fillStyle(0x80a86a, 0.8);
          graphics.fillRect(p.x - 10, p.y - 2, 3, 3);
          graphics.fillRect(p.x + 4, p.y + 3, 2, 2);
        }
      }
    }
  }

  private drawWalkwayDetails(): void {
    const graphics = this.add.graphics().setDepth(2);

    for (let col = 8; col <= 15; col += 1) {
      const p = this.tileToScreen({ col, row: 9 });
      if (col % 2 === 0) {
        graphics.fillStyle(0xe8d9bd, 0.5);
        graphics.fillRect(p.x - 3, p.y - 2, 6, 3);
      }
    }

    const center = this.tileToScreen({ col: 12, row: 9 });
    graphics.fillStyle(0x9c8060, 0.28);
    graphics.fillCircle(center.x, center.y + 3, 24);
    graphics.fillStyle(0x8bcee0, 1);
    graphics.fillEllipse(center.x, center.y - 1, 32, 15);
    graphics.lineStyle(2, 0xf1e6d2, 0.9);
    graphics.strokeEllipse(center.x, center.y - 1, 32, 15);
    graphics.fillStyle(0xffffff, 0.75);
    graphics.fillCircle(center.x - 7, center.y - 3, 3);
    graphics.fillCircle(center.x + 6, center.y + 1, 2);
  }

  private drawBuildings(): void {
    for (const building of BUILDINGS) {
      this.drawBuilding(building);
    }
  }

  private drawBuilding(spec: BuildingSpec): void {
    const p0 = this.tileToScreen({ col: spec.col, row: spec.row });
    const p1 = this.tileToScreen({ col: spec.col + spec.width, row: spec.row });
    const p2 = this.tileToScreen({ col: spec.col + spec.width, row: spec.row + spec.depth });
    const p3 = this.tileToScreen({ col: spec.col, row: spec.row + spec.depth });
    const down = (p: ScreenPoint): Phaser.Geom.Point =>
      new Phaser.Geom.Point(p.x, p.y + spec.height);
    const p1b = down(p1);
    const p2b = down(p2);
    const p3b = down(p3);
    const depth = Math.max(p1b.y, p2b.y, p3b.y) + 4;
    const graphics = this.add.graphics().setDepth(depth);

    graphics.fillStyle(spec.front, 1);
    graphics.fillPoints([p1, p2, p2b, p1b], true);
    graphics.fillStyle(spec.side, 1);
    graphics.fillPoints([p2, p3, p3b, p2b], true);
    graphics.fillStyle(spec.roof, 1);
    graphics.fillPoints([p0, p1, p2, p3], true);

    graphics.lineStyle(3, 0x463b38, 1);
    graphics.strokePoints([p0, p1, p2, p3, p0], true);
    graphics.lineStyle(2, spec.trim, 1);
    graphics.strokePoints([p1, p2, p2b, p1b], true);
    graphics.strokePoints([p2, p3, p3b, p2b], true);

    graphics.lineStyle(2, 0xffffff, 0.14);
    graphics.lineBetween(p0.x + 8, p0.y + 8, p1.x - 8, p1.y + 8);
    graphics.lineBetween(p0.x - 8, p0.y + 10, p3.x + 8, p3.y - 10);

    this.drawFacadeWindows(graphics, p1, p2, spec.height, 3);
    this.drawFacadeWindows(graphics, p3, p2, spec.height, 2);
    this.drawFacadeDoor(graphics, p3, p2, spec.height, spec.trim);

    const signPoint = this.interpolate(p3, p2, 0.5);
    this.add.rectangle(
      signPoint.x,
      signPoint.y + spec.height * 0.53,
      Math.min(176, spec.width * 25),
      29,
      0xd5006d
    ).setStrokeStyle(2, 0xffe5f1).setDepth(depth + 2);

    this.add.text(
      signPoint.x,
      signPoint.y + spec.height * 0.53 - 1,
      spec.title,
      {
        fontFamily: 'Montserrat, sans-serif',
        fontSize: spec.title.length > 16 ? '9px' : '11px',
        fontStyle: 'bold',
        color: '#ffffff',
        align: 'center',
        letterSpacing: 0.4
      }
    ).setOrigin(0.5).setDepth(depth + 3);

    this.add.text(
      signPoint.x,
      signPoint.y + spec.height * 0.53 + 20,
      spec.subtitle,
      {
        fontFamily: 'Inter, sans-serif',
        fontSize: '7px',
        fontStyle: 'bold',
        color: '#fff4f8',
        align: 'center',
        letterSpacing: 0.7
      }
    ).setOrigin(0.5).setDepth(depth + 3);
  }

  private drawFacadeWindows(
    graphics: Phaser.GameObjects.Graphics,
    start: ScreenPoint,
    end: ScreenPoint,
    height: number,
    count: number
  ): void {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / length;
    const uy = dy / length;

    for (let index = 0; index < count; index += 1) {
      const t = (index + 1) / (count + 1);
      const cx = start.x + dx * t;
      const cy = start.y + dy * t + height * 0.48;
      const halfWidth = Math.min(12, length / (count * 3));
      const top = cy - 18;
      const points = [
        new Phaser.Geom.Point(cx - ux * halfWidth, top - uy * halfWidth),
        new Phaser.Geom.Point(cx + ux * halfWidth, top + uy * halfWidth),
        new Phaser.Geom.Point(cx + ux * halfWidth, top + 22 + uy * halfWidth),
        new Phaser.Geom.Point(cx - ux * halfWidth, top + 22 - uy * halfWidth)
      ];

      graphics.fillStyle(0x83b9c1, 1);
      graphics.fillPoints(points, true);
      graphics.lineStyle(2, 0x5b4b3e, 1);
      graphics.strokePoints(points, true);
      graphics.lineStyle(1, 0xe5f4e9, 0.55);
      graphics.lineBetween(points[0].x + 2, points[0].y + 2, points[3].x + 2, points[3].y + 2);
    }
  }

  private drawFacadeDoor(
    graphics: Phaser.GameObjects.Graphics,
    start: ScreenPoint,
    end: ScreenPoint,
    height: number,
    trim: number
  ): void {
    const center = this.interpolate(start, end, 0.78);
    const y = center.y + height * 0.72;
    graphics.fillStyle(0x634632, 1);
    graphics.fillRect(center.x - 13, y - 25, 26, 54);
    graphics.lineStyle(3, trim, 1);
    graphics.strokeRect(center.x - 13, y - 25, 26, 54);
    graphics.fillStyle(0xf0c96e, 1);
    graphics.fillRect(center.x + 7, y + 1, 3, 3);
    graphics.fillStyle(0xc99a65, 1);
    graphics.fillRect(center.x - 18, y + 28, 36, 5);
    graphics.fillStyle(0xb88c5e, 1);
    graphics.fillRect(center.x - 22, y + 33, 44, 5);
  }

  private interpolate(a: ScreenPoint, b: ScreenPoint, t: number): ScreenPoint {
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t
    };
  }

  private drawLandscaping(): void {
    const trees: GridPoint[] = [
      { col: 1, row: 8 },
      { col: 8, row: 3 },
      { col: 14, row: 3 },
      { col: 22, row: 8 },
      { col: 8, row: 15 },
      { col: 14, row: 15 },
      { col: 22, row: 11 }
    ];

    for (const tile of trees) {
      this.drawTree(tile);
    }

    const flowerBeds: GridPoint[] = [
      { col: 9, row: 5 },
      { col: 15, row: 5 },
      { col: 9, row: 13 },
      { col: 15, row: 13 }
    ];

    for (const tile of flowerBeds) {
      this.drawFlowerBed(tile);
    }

    this.drawLamp({ col: 7, row: 7 });
    this.drawLamp({ col: 17, row: 7 });
    this.drawLamp({ col: 7, row: 12 });
    this.drawLamp({ col: 18, row: 12 });
  }

  private drawTree(tile: GridPoint): void {
    const p = this.tileToScreen(tile);
    const tree = this.add.container(p.x, p.y).setDepth(p.y + 12);
    const shadow = this.add.ellipse(0, 7, 43, 13, 0x1c3327, 0.34);
    const trunk = this.add.rectangle(0, -16, 13, 34, 0x88552f).setStrokeStyle(2, 0x573923);
    const leaves = [
      this.add.rectangle(-12, -43, 27, 23, 0x367849).setStrokeStyle(1, 0x285d3b),
      this.add.rectangle(12, -43, 27, 23, 0x438d4e).setStrokeStyle(1, 0x285d3b),
      this.add.rectangle(0, -61, 28, 25, 0x4c9b57).setStrokeStyle(1, 0x285d3b),
      this.add.rectangle(-1, -30, 33, 18, 0x3c8148).setStrokeStyle(1, 0x285d3b),
      this.add.rectangle(0, -76, 15, 13, 0x65ad60).setStrokeStyle(1, 0x397546)
    ];
    tree.add([shadow, trunk, ...leaves]);
  }

  private drawFlowerBed(tile: GridPoint): void {
    const p = this.tileToScreen(tile);
    const bed = this.add.container(p.x, p.y).setDepth(p.y + 6);
    const base = this.add.ellipse(0, 1, 44, 20, 0x6d523b).setStrokeStyle(2, 0x493a2e);
    const soil = this.add.ellipse(0, -2, 36, 14, 0x3f6741);
    const flowers = [
      this.add.rectangle(-11, -8, 6, 6, 0xf4b9c9),
      this.add.rectangle(0, -11, 6, 6, 0xffdf8b),
      this.add.rectangle(11, -7, 6, 6, 0xe5a7df),
      this.add.rectangle(-2, -2, 6, 6, 0xfff0d1)
    ];
    bed.add([base, soil, ...flowers]);
  }

  private drawLamp(tile: GridPoint): void {
    const p = this.tileToScreen(tile);
    const lamp = this.add.container(p.x, p.y).setDepth(p.y + 8);
    const shadow = this.add.ellipse(0, 5, 27, 9, 0x1d3327, 0.28);
    const post = this.add.rectangle(0, -31, 5, 58, 0x46515a).setStrokeStyle(1, 0x252d34);
    const foot = this.add.rectangle(0, -3, 14, 6, 0x6b7377);
    const head = this.add.rectangle(0, -62, 18, 14, 0x3b4650).setStrokeStyle(2, 0x242a30);
    const glow = this.add.rectangle(0, -61, 9, 6, 0xffe7a0);
    lamp.add([shadow, post, foot, head, glow]);
    this.tweens.add({
      targets: glow,
      alpha: 0.55,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });
  }

  private drawCampusFurniture(): void {
    this.drawBench({ col: 10, row: 11 });
    this.drawBench({ col: 14, row: 11 });
    this.drawBikeRack({ col: 18, row: 9 });
  }

  private drawBench(tile: GridPoint): void {
    const p = this.tileToScreen(tile);
    const bench = this.add.container(p.x, p.y + 2).setDepth(p.y + 9);
    const shadow = this.add.ellipse(0, 9, 48, 11, 0x1c3024, 0.28);
    const legs = [
      this.add.rectangle(-15, 1, 5, 17, 0x3f464a),
      this.add.rectangle(15, 1, 5, 17, 0x3f464a)
    ];
    const seat = this.add.rectangle(0, -8, 48, 10, 0xa75e35).setStrokeStyle(2, 0x68402c);
    const back = this.add.rectangle(0, -20, 48, 9, 0xc17a45).setStrokeStyle(2, 0x68402c);
    const slats = [
      this.add.rectangle(-14, -20, 2, 8, 0xe4a16a),
      this.add.rectangle(0, -20, 2, 8, 0xe4a16a),
      this.add.rectangle(14, -20, 2, 8, 0xe4a16a)
    ];
    bench.add([shadow, ...legs, seat, back, ...slats]);
  }

  private drawBikeRack(tile: GridPoint): void {
    const p = this.tileToScreen(tile);
    const rack = this.add.container(p.x, p.y).setDepth(p.y + 8);
    const shadow = this.add.ellipse(0, 5, 42, 9, 0x1c3024, 0.25);
    const rail = this.add.rectangle(0, -10, 42, 4, 0x68757a);
    const left = this.add.arc(-12, -11, 13, 180, 360, false, 0x9ca7aa).setStrokeStyle(3, 0x53616a).setFillStyle(0x000000, 0);
    const right = this.add.arc(12, -11, 13, 180, 360, false, 0x9ca7aa).setStrokeStyle(3, 0x53616a).setFillStyle(0x000000, 0);
    rack.add([shadow, rail, left, right]);
  }

  private createStudents(): void {
    this.createCharacter({ col: 9, row: 8 }, 'ALUNO', CHARACTER_PALETTES[0], false);
    this.createCharacter({ col: 15, row: 9 }, 'COLEGA', CHARACTER_PALETTES[1], false);
    this.createCharacter({ col: 11, row: 12 }, 'ESTUDANTE', CHARACTER_PALETTES[2], false);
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
    const character = this.add.container(p.x, p.y).setDepth(p.y + 18);
    const body = this.add.container(0, 0);
    const shadow = this.add.ellipse(0, 7, 27, 10, 0x19251f, 0.34);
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
      duration: 620 + Math.round(Math.random() * 260),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });

    if (!isPlayer && name === 'ALUNO') {
      const bubble = this.add.container(24, -67);
      const bubbleShape = this.add.rectangle(0, 0, 88, 25, 0xfff5df).setStrokeStyle(2, 0x6d5b4b);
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
        duration: 132,
        ease: 'Linear',
        onComplete: () => {
          this.playerTile = nextTile;
          this.player.setDepth(nextPosition.y + 18);
          stepIndex += 1;
          moveNext();
        }
      });
    };

    moveNext();
  }
}
