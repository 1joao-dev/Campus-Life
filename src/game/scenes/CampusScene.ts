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

export class CampusScene extends Phaser.Scene {
  private origin: ScreenPoint = { x: 640, y: 110 };
  private playerTile: GridPoint = { ...PLAYER_START };
  private player!: Phaser.GameObjects.Container;

  constructor() {
    super('CampusScene');
  }

  create(): void {
    this.origin = {
      x: this.scale.width / 2,
      y: Math.max(82, this.scale.height * 0.14)
    };

    this.drawGround();
    this.drawMainBuilding();
    this.drawDecorations();
    this.drawLocationLabels();
    this.createPlayer();
    this.createCanvasHints();

    this.input.on('pointerdown', this.handlePointer, this);
    this.input.keyboard?.on('keydown', this.handleKeyboard, this);
  }

  private tileToScreen(tile: GridPoint): ScreenPoint {
    return isoToScreen(tile, this.origin, TILE_WIDTH, TILE_HEIGHT);
  }

  private drawGround(): void {
    const graphics = this.add.graphics().setDepth(0);

    for (let row = 0; row < CAMPUS_GRID.rows; row += 1) {
      for (let col = 0; col < CAMPUS_GRID.columns; col += 1) {
        const position = this.tileToScreen({ col, row });
        const isPlaza = col >= 7 && col <= 12 && row >= 6 && row <= 10;
        const isPath =
          col === 9 ||
          row === 9 ||
          (row === 6 && col >= 6 && col <= 13);

        let color: number;
        if (isPlaza) {
          color = (col + row) % 2 === 0 ? 0xd6c5a7 : 0xcdbb9b;
        } else if (isPath) {
          color = (col + row) % 2 === 0 ? 0xc6a980 : 0xbfa078;
        } else {
          color = (col + row) % 2 === 0 ? 0x477e50 : 0x407448;
        }

        const points = [
          new Phaser.Geom.Point(position.x, position.y - TILE_HEIGHT / 2),
          new Phaser.Geom.Point(position.x + TILE_WIDTH / 2, position.y),
          new Phaser.Geom.Point(position.x, position.y + TILE_HEIGHT / 2),
          new Phaser.Geom.Point(position.x - TILE_WIDTH / 2, position.y)
        ];

        graphics.fillStyle(color, 1);
        graphics.fillPoints(points, true);
        graphics.lineStyle(1, isPlaza || isPath ? 0x8e795f : 0x315e3b, 0.32);
        graphics.strokePoints(points, true);
      }
    }
  }

  private drawMainBuilding(): void {
    const anchor = this.tileToScreen({ col: 3, row: 6 });
    const left = new Phaser.Geom.Point(anchor.x - 155, anchor.y - 48);
    const peak = new Phaser.Geom.Point(anchor.x, anchor.y - 112);
    const right = new Phaser.Geom.Point(anchor.x + 155, anchor.y - 48);
    const front = new Phaser.Geom.Point(anchor.x, anchor.y + 18);
    const leftBottom = new Phaser.Geom.Point(anchor.x - 155, anchor.y + 34);
    const frontBottom = new Phaser.Geom.Point(anchor.x, anchor.y + 102);
    const rightBottom = new Phaser.Geom.Point(anchor.x + 155, anchor.y + 34);
    const buildingDepth = anchor.y + 104;

    const building = this.add.graphics().setDepth(buildingDepth);
    building.fillStyle(0x87462f, 1);
    building.fillPoints([left, front, frontBottom, leftBottom], true);
    building.fillStyle(0x6f382b, 1);
    building.fillPoints([front, right, rightBottom, frontBottom], true);
    building.fillStyle(0x315b56, 1);
    building.fillPoints([left, peak, right, front], true);

    building.lineStyle(3, 0x1b1025, 0.85);
    building.strokePoints([left, peak, right, front, frontBottom, leftBottom, left], false);
    building.lineStyle(2, 0x1b1025, 0.75);
    building.strokePoints([front, right, rightBottom, frontBottom], false);

    const windowY = anchor.y + 4;
    for (let index = 0; index < 3; index += 1) {
      this.add.rectangle(anchor.x - 105 + index * 48, windowY + 18, 25, 34, 0x8fc1c3)
        .setStrokeStyle(3, 0x4c3029)
        .setDepth(buildingDepth + 1);
      this.add.rectangle(anchor.x + 34 + index * 38, windowY + 18, 22, 32, 0x8fc1c3)
        .setStrokeStyle(3, 0x4c3029)
        .setDepth(buildingDepth + 1);
    }

    this.add.rectangle(anchor.x + 8, anchor.y - 4, 132, 35, 0xd5006d)
      .setStrokeStyle(2, 0xf6f6f6)
      .setDepth(buildingDepth + 2);

    this.add.text(anchor.x + 8, anchor.y - 13, 'Afya', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5).setDepth(buildingDepth + 3);

    this.add.text(anchor.x + 8, anchor.y + 1, 'UNINOVAFAPI', {
      fontFamily: 'Inter, sans-serif',
      fontSize: '8px',
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: 1
    }).setOrigin(0.5).setDepth(buildingDepth + 3);

    this.add.rectangle(anchor.x, anchor.y + 104, 58, 7, 0x39251f)
      .setDepth(buildingDepth + 1);
  }

  private drawDecorations(): void {
    const trees: GridPoint[] = [
      { col: 1, row: 10 },
      { col: 3, row: 12 },
      { col: 13, row: 3 },
      { col: 16, row: 6 },
      { col: 15, row: 11 },
      { col: 6, row: 12 }
    ];

    for (const tile of trees) {
      this.drawTree(tile);
    }

    this.drawBench({ col: 11, row: 10 });
    this.drawBench({ col: 13, row: 8 });
  }

  private drawTree(tile: GridPoint): void {
    const position = this.tileToScreen(tile);
    const tree = this.add.container(position.x, position.y).setDepth(position.y + 10);
    const shadow = this.add.ellipse(0, 7, 43, 14, 0x17271b, 0.25);
    const trunk = this.add.rectangle(0, -15, 12, 30, 0x80502f).setStrokeStyle(2, 0x4d3426);
    const leaves = [
      this.add.rectangle(-10, -43, 25, 22, 0x2f713f),
      this.add.rectangle(10, -45, 25, 24, 0x39874b),
      this.add.rectangle(0, -61, 25, 24, 0x4c9850),
      this.add.rectangle(-1, -34, 31, 18, 0x43894a),
      this.add.rectangle(0, -73, 14, 12, 0x62a957)
    ];

    tree.add([shadow, trunk, ...leaves]);
  }

  private drawBench(tile: GridPoint): void {
    const position = this.tileToScreen(tile);
    const bench = this.add.container(position.x, position.y + 2).setDepth(position.y + 8);
    const shadow = this.add.ellipse(0, 8, 47, 10, 0x17271b, 0.2);
    const seat = this.add.rectangle(0, -3, 42, 8, 0x9a542d).setStrokeStyle(2, 0x54301f);
    const back = this.add.rectangle(0, -13, 42, 8, 0xb66b37).setStrokeStyle(2, 0x54301f);
    const legLeft = this.add.rectangle(-14, 5, 4, 13, 0x424047);
    const legRight = this.add.rectangle(14, 5, 4, 13, 0x424047);

    bench.add([shadow, seat, back, legLeft, legRight]);
  }

  private drawLocationLabels(): void {
    const labels: Array<{ tile: GridPoint; text: string; color: string }> = [
      { tile: { col: 10, row: 5 }, text: 'PÁTIO CENTRAL', color: '#4f3425' },
      { tile: { col: 13, row: 7 }, text: 'CANTINA', color: '#ffffff' },
      { tile: { col: 10, row: 11 }, text: 'ÁREA DE CONVIVÊNCIA', color: '#4f3425' }
    ];

    for (const label of labels) {
      const position = this.tileToScreen(label.tile);
      this.add.text(position.x, position.y - 14, label.text, {
        fontFamily: 'Montserrat, sans-serif',
        fontSize: '9px',
        fontStyle: 'bold',
        color: label.color,
        backgroundColor: label.color === '#ffffff' ? '#a00052' : '#e6d5b8',
        padding: { x: 7, y: 4 },
        letterSpacing: 1
      }).setOrigin(0.5).setDepth(position.y + 40);
    }
  }

  private createPlayer(): void {
    const position = this.tileToScreen(this.playerTile);
    this.player = this.add.container(position.x, position.y).setDepth(position.y + 8);

    const shadow = this.add.ellipse(0, 8, 25, 9, 0x101018, 0.3);
    const leftLeg = this.add.rectangle(-5, 2, 7, 13, 0x26364b);
    const rightLeg = this.add.rectangle(5, 2, 7, 13, 0x26364b);
    const leftShoe = this.add.rectangle(-6, 9, 9, 5, 0x17151c);
    const rightShoe = this.add.rectangle(6, 9, 9, 5, 0x17151c);
    const body = this.add.rectangle(0, -12, 19, 18, 0xd5006d).setStrokeStyle(2, 0x54143a);
    const shirtMark = this.add.rectangle(0, -12, 4, 8, 0xf6f6f6);
    const neck = this.add.rectangle(0, -23, 7, 6, 0xb97854);
    const face = this.add.rectangle(0, -32, 16, 15, 0xc98760).setStrokeStyle(1, 0x5b382b);
    const hair = this.add.rectangle(0, -39, 17, 7, 0x35241f);
    const hairSide = this.add.rectangle(-7, -34, 4, 8, 0x35241f);
    const eyeLeft = this.add.rectangle(-4, -31, 2, 2, 0x1b1025);
    const eyeRight = this.add.rectangle(4, -31, 2, 2, 0x1b1025);
    const nameTag = this.add.text(-22, -58, 'VOCÊ', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: '#1b1025',
      padding: { x: 5, y: 3 }
    });

    this.player.add([
      shadow, leftLeg, rightLeg, leftShoe, rightShoe, body, shirtMark,
      neck, face, hair, hairSide, eyeLeft, eyeRight, nameTag
    ]);
  }

  private createCanvasHints(): void {
    this.add.text(24, 24, 'CAMPUS LIFE  /  PÁTIO PRINCIPAL', {
      fontFamily: 'Montserrat, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: '#1b1025',
      padding: { x: 10, y: 7 },
      letterSpacing: 1
    }).setScrollFactor(0).setDepth(1000);

    this.add.text(24, 54, 'PROTÓTIPO DE MOVIMENTAÇÃO · MAPA CONCEITUAL', {
      fontFamily: 'Inter, sans-serif',
      fontSize: '9px',
      color: '#f6d6e7',
      backgroundColor: '#1b1025',
      padding: { x: 8, y: 5 }
    }).setScrollFactor(0).setDepth(1000);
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
    const currentPosition = this.tileToScreen(this.playerTile);
    this.player.setPosition(currentPosition.x, currentPosition.y);

    let stepIndex = 0;
    const moveNext = (): void => {
      const nextTile = path[stepIndex];
      if (!nextTile) return;

      const nextPosition = this.tileToScreen(nextTile);
      this.tweens.add({
        targets: this.player,
        x: nextPosition.x,
        y: nextPosition.y,
        duration: 175,
        ease: 'Linear',
        onComplete: () => {
          this.playerTile = nextTile;
          this.player.setDepth(nextPosition.y + 8);
          stepIndex += 1;
          moveNext();
        }
      });
    };

    moveNext();
  }
}