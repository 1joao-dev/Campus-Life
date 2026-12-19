import Phaser from 'phaser';
import { CAMPUS_BENCHES, CAMPUS_GRID, CAMPUS_PROPS, TILE_WIDTH, TILE_HEIGHT } from '../world/campus-layout';
import type { GridPoint, ScreenPoint } from '../world/isometric';

type Point = ScreenPoint;
type Project = (tile: GridPoint) => Point;
type Graphics = Phaser.GameObjects.Graphics;
const PINK = 0xd7006e;
const INK = 0x4b3b48;

const pt = (x: number, y: number): Point => ({ x: Math.round(x), y: Math.round(y) });
const lift = (p: Point, z: number): Point => pt(p.x, p.y - z);
const mix = (a: Point, b: Point, t: number): Point => pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
const diamond = (p: Point, w: number, h: number): Point[] => [pt(p.x, p.y - h / 2), pt(p.x + w / 2, p.y), pt(p.x, p.y + h / 2), pt(p.x - w / 2, p.y)];

function poly(g: Graphics, points: Point[], fill: number, stroke?: number, width = 1): void {
  const vertices = points.map(p => new Phaser.Geom.Point(p.x, p.y));
  g.fillStyle(fill, 1).fillPoints(vertices, true);
  if (stroke !== undefined) g.lineStyle(width, stroke, 1).strokePoints(vertices, true);
}
function line(g: Graphics, a: Point, b: Point, color: number, width = 1, alpha = 1): void {
  g.lineStyle(width, color, alpha).lineBetween(a.x, a.y, b.x, b.y);
}
function box(g: Graphics, x: number, y: number, w: number, h: number, color: number): void {
  g.fillStyle(color, 1).fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function face(g: Graphics, a: Point, b: Point, left: number, right: number, low: number, high: number, color: number, stroke?: number): void {
  const p = mix(a, b, left); const q = mix(a, b, right);
  poly(g, [lift(p, low), lift(q, low), lift(q, high), lift(p, high)], color, stroke);
}
function shadow(g: Graphics, x: number, y: number, w: number, h: number): void {
  g.fillStyle(0x293d3b, .22).fillEllipse(x + 3, y + 4, w, h);
}

export function createCampusEnvironment(scene: Phaser.Scene, project: Project): void {
  createBackdrop(scene);
  createGround(scene, project);
  createMainBuilding(scene, project);
  CAMPUS_PROPS.palms.forEach((tile, i) => createPalm(scene, project(tile), i));
  CAMPUS_PROPS.trees.forEach((tile, i) => createTree(scene, project(tile), i));
  CAMPUS_PROPS.planters.forEach((tile, i) => createPlanter(scene, project(tile), i));
  CAMPUS_PROPS.lamps.forEach(tile => createLamp(scene, project(tile)));
  CAMPUS_PROPS.bins.forEach(tile => createBin(scene, project(tile)));
  CAMPUS_BENCHES.forEach(bench => createBench(scene, project(bench.tile), project(bench.seatTile)));
  CAMPUS_PROPS.tables.forEach((tile, i) => createTable(scene, project(tile), i));
  CAMPUS_PROPS.signs.forEach((tile, i) => createSign(scene, project(tile), i === 0 ? 'BLOCOS' : 'CANTINA'));
}

function createBackdrop(scene: Phaser.Scene): void {
  const g = scene.add.graphics().setDepth(-3000);
  const w = 1280, h = 720;
  // A soft, muted dusk backdrop keeps the 3D-like diorama readable at any size.
  const bands = 32;
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const r = Math.round(34 + t * 23), green = Math.round(48 + t * 25), b = Math.round(65 + t * 23);
    box(g, 0, i * h / bands, w, h / bands + 1, (r << 16) | (green << 8) | b);
  }
  g.fillStyle(0xeecb9c, .06).fillCircle(w * .82, 138, 79);
  g.fillStyle(0xf4dca8, .22).fillCircle(w * .82, 138, 48);
  // A restrained horizon silhouette; the interactive world remains a separate modular map.
  for (let i = 0; i < 25; i++) {
    const x = i * 58 - 30, height = 26 + (i * 43 % 64);
    g.fillStyle(0x1a2836, .25).fillRect(x, 263 - height, 46, height);
  }
}

function createGround(scene: Phaser.Scene, project: Project): void {
  const g = scene.add.graphics().setDepth(-1400);
  g.fillStyle(0x14232e,.24).fillEllipse(618,532,1160,340);
  const a = project({ col: -.5, row: -.5 }), b = project({ col: CAMPUS_GRID.columns - .5, row: -.5 });
  const c = project({ col: CAMPUS_GRID.columns - .5, row: CAMPUS_GRID.rows - .5 }), d = project({ col: -.5, row: CAMPUS_GRID.rows - .5 });
  const down = (p: Point, y: number): Point => pt(p.x, p.y + y);
  // Stone foundation and two visible sides at the edge of the playable campus.
  poly(g, [down(a, 17), down(b, 17), down(c, 17), down(d, 17)], 0x38283d);
  poly(g, [d, c, down(c, 19), down(d, 19)], 0x514a50, 0x2c2939, 2);
  poly(g, [b, c, down(c, 19), down(b, 19)], 0x765f5b, 0x2c2939, 2);
  line(g, down(d, 5), down(c, 5), 0xbca99c, 2);
  line(g, down(c, 5), down(b, 5), 0xbca99c, 2);
  for (let row = 0; row < CAMPUS_GRID.rows; row++) for (let col = 0; col < CAMPUS_GRID.columns; col++) {
    const p = project({ col, row });
    const grass = col <= 2 || col >= 19 || row >= 14 || (row <= 3 && (col < 6 || col > 16));
    const stripe = (row === 6 && col > 3 && col < 19) || (col === 10 && row >= 5 && row < 14);
    const index = (col * 31 + row * 17 + col * row) % 5;
    const colors = grass ? [0x719456, 0x7ea261, 0x789d58, 0x8eac69, 0x6e9155] : stripe ? [0xc8a48c, 0xd5b69b, 0xc9a890, 0xd0b39b, 0xdebea4] : [0xe3d7bf, 0xe9dfcd, 0xded0b9, 0xe6d9c3, 0xd8cab1];
    poly(g, diamond(p, TILE_WIDTH, TILE_HEIGHT), colors[index]!, grass ? 0x587f4d : 0xb7a58d);
    line(g, pt(p.x - 25, p.y), pt(p.x, p.y - 12), grass ? 0x9db976 : 0xf4ebda, 1, .65);
    if (grass && index % 2 === 0) {
      box(g, p.x - 10, p.y - 3, 3, 2, 0x9dbb76); box(g, p.x + 11, p.y + 2, 2, 3, 0x527947);
      box(g, p.x + 8, p.y + 5, 2, 1, 0xabc586);
    } else if (!grass && index === 1) {
      box(g, p.x + 5, p.y - 2, 3, 1, 0xd0bda5); box(g, p.x - 10, p.y + 3, 2, 1, 0xbfa98f);
    }
  }
  // Border caps around the diorama.
  line(g, d, c, 0xd8caba, 3); line(g, c, b, 0xa98b7b, 3);
  line(g, a, b, 0x9fb580, 2); line(g, a, d, 0x9fb580, 2);
}

function createMainBuilding(scene: Phaser.Scene, project: Project): void {
  const a = project({ col: 5.5, row: -.5 });
  const b = project({ col: 16.5, row: -.5 });
  const c = project({ col: 16.5, row: 4.5 });
  const d = project({ col: 5.5, row: 4.5 });
  const g = scene.add.graphics().setDepth(c.y);
  const height = 130;
  // The two visible facades are brick, structural concrete and deep blue glazing.
  poly(g, [d, c, lift(c, height), lift(d, height)], 0xa76850, 0x59454a, 2);
  poly(g, [b, c, lift(c, height), lift(b, height)], 0x805044, 0x59454a, 2);
  for (const [start, end, side] of [[d, c, false], [b, c, true]] as const) {
    const color = side ? 0x633d3b : 0x805444;
    for (let z = 10; z < height; z += 10) {
      line(g, lift(start, z), lift(end, z), color, 1, .72);
      const columns = side ? 8 : 17;
      for (let i = 0; i <= columns; i++) {
        const t = (i + (z % 20 ? .5 : 0)) / columns;
        if (t >= 1) continue;
        const p = mix(start, end, t); line(g, lift(p, z - 10), lift(p, z), color, 1, .55);
      }
    }
    face(g, start, end, 0, 1, 1, 11, 0x776967);
    face(g, start, end, 0, 1, 112, 126, side ? 0x9a8980 : 0xd9c5b7);
    face(g, start, end, 0, 1, 56, 62, side ? 0xa38a7b : 0xd1b9a2);
  }
  function glazing(start: Point, end: Point, low: number, high: number, segments: number, from = .05, to = .95): void {
    const space = (to - from) / segments;
    for (let i = 0; i < segments; i++) {
      const left = from + i * space, right = left + space * .88;
      face(g, start, end, left, right, low, high, 0xe4d5c3, INK);
      face(g, start, end, left + .006, right - .006, low + 4, high - 4, 0x286476, 0x2e4855);
      const endInner = left + (right - left) * .38;
      face(g, start, end, left + .011, endInner, low + 5, high - 5, 0x79b8ba);
      face(g, start, end, endInner + .004, right - .012, high - 15, high - 7, 0x6dabae);
      const center = mix(start, end, (left + right) / 2); line(g, lift(center, low + 4), lift(center, high - 4), 0xabcbd0, 1);
    }
  }
  glazing(d, c, 69, 107, 7);
  glazing(b, c, 69, 107, 4);
  glazing(b, c, 15, 49, 4);
  glazing(d, c, 15, 49, 3, .05, .48);
  glazing(d, c, 15, 49, 2, .76, .96);
  // Glass entrance with a magenta canopy and steps.
  face(g, d, c, .52, .73, 2, 57, 0xd8cdc5, INK);
  face(g, d, c, .535, .715, 3, 53, 0x376d80, 0x294651);
  face(g, d, c, .54, .597, 5, 50, 0x72acb6);
  const mid = mix(d, c, .625);
  line(g, lift(mid, 3), lift(mid, 53), 0xf1eee6, 2);
  line(g, lift(mix(d, c, .606), 22), lift(mix(d, c, .606), 30), 0xffefde, 2);
  line(g, lift(mix(d, c, .645), 22), lift(mix(d, c, .645), 30), 0xffefde, 2);
  const l = lift(mix(d, c, .48), 63), r = lift(mix(d, c, .79), 63);
  const out = (p: Point): Point => pt(p.x - 22, p.y + 11);
  poly(g, [l, r, out(r), out(l)], 0xf2539d, 0x8b0047, 2);
  poly(g, [out(l), out(r), lift(out(r), -10), lift(out(l), -10)], PINK, 0x8b0047, 2);
  const step1 = mix(d, c, .51), step2 = mix(d, c, .75);
  poly(g, [step1, step2, out(step2), out(step1)], 0xbbb1a7, 0x95897f);
  line(g, mix(step1, out(step1), .5), mix(step2, out(step2), .5), 0x8d827d, 2);
  // Roof slab and solar-panel style skylight, drawn last in front of the walls.
  const roof = [lift(a, height + 8), lift(b, height + 8), lift(c, height + 8), lift(d, height + 8)];
  poly(g, [lift(d, height), lift(c, height), roof[2]!, roof[3]!], 0xd8c9bd, INK);
  poly(g, [lift(b, height), lift(c, height), roof[2]!, roof[1]!], 0xa99990, INK);
  poly(g, roof, 0xded8cb, INK, 2);
  const roofProject = (col: number, row: number): Point => lift(project({ col, row }), height + 9);
  const border = [roofProject(6, .05), roofProject(16, .05), roofProject(16, 4), roofProject(6, 4)];
  poly(g, border, 0x566f79, 0x364959, 2);
  for (let col = 6.4; col < 15.8; col += 1.3) {
    const panel = [roofProject(col, .35), roofProject(col + 1.02, .35), roofProject(col + 1.02, 3.65), roofProject(col, 3.65)];
    poly(g, panel, 0x327686, 0x9cbab8, 1);
    line(g, roofProject(col + .48, .35), roofProject(col + .48, 3.65), 0x7aaab0, 1);
  }
  const sign = lift(mix(d, c, .34), 124);
  scene.add.rectangle(sign.x, sign.y, 143, 28, PINK).setStrokeStyle(2, 0xffe5e9).setDepth(c.y + 1);
  scene.add.text(sign.x, sign.y - 1, 'Afya  UNINOVAFAPI', { fontFamily: 'Inter, sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(.5).setDepth(c.y + 2);
}

function createPalm(scene: Phaser.Scene, p: Point, variant: number): void {
  const g = scene.add.graphics({ x: p.x, y: p.y }).setDepth(p.y + 1);
  shadow(g, 0, 0, 43, 16);
  poly(g, [pt(-7, 0), pt(3, 3), pt(11, -71), pt(0, -78)], 0xa67a50, 0x614933, 2);
  for (let y = -8; y > -72; y -= 10) line(g, pt(-3 + (-y / 14), y), pt(6 + (-y / 14), y + 4), 0x795535, 2);
  const x = 6, y = -76;
  const leaves = [0x397f54, 0x438e59, 0x529c57, 0x65a961, 0x83b66a];
  const fronds = [[-38,-14], [-31,-32], [-11,-44], [19,-43], [39,-27], [46,-4], [28,13], [-27,13]];
  fronds.forEach(([dx,dy], i) => {
    const tx = x + dx!, ty = y + dy!;
    const mid = pt(x + dx! * .6, y + dy! * .6 - 6);
    poly(g, [pt(x,y), pt(mid.x - 4,mid.y - 7), pt(tx,ty), pt(mid.x + 6,mid.y + 5)], leaves[(i + variant) % leaves.length]!, 0x305b48);
    line(g, pt(x,y), pt(tx,ty), 0x9bc17a, 1, .68);
  });
  box(g, x - 5, y - 2, 7, 5, 0x80613c); box(g,x+3,y,5,4,0xb18c51);
}

function createTree(scene: Phaser.Scene, p: Point, variant: number): void {
  const g = scene.add.graphics({ x: p.x, y: p.y }).setDepth(p.y + 1);
  shadow(g, 0, 0, 51, 20); box(g, -5, -49, 11, 51, 0x79543b); box(g,-4,-48,4,47,0xb08255);
  const greens = [0x315b4b, 0x42795a, 0x63945d, 0x8ab16d];
  for (const [x,y,r] of [[-20,-49,22],[15,-56,25],[-1,-76,29],[-23,-71,20],[19,-85,18],[0,-94,18]] as const) {
    const base = greens[(variant + r) % 3]!;
    poly(g,[pt(x-r,y-5),pt(x-r+6,y-r),pt(x-5,y-r-5),pt(x+r-4,y-r+2),pt(x+r,y-4),pt(x+r-6,y+r-5),pt(x-6,y+r),pt(x-r,y+r-8)],base,0x305445,2);
    poly(g,[pt(x-r+5,y-5),pt(x-r+10,y-r+2),pt(x-5,y-r-2),pt(x+r-7,y-r+4),pt(x+r-3,y-9),pt(x-5,y+2)],greens[3]!);
    box(g,x-9,y-r+7,7,3,0xa8c28a);
  }
}

function createPlanter(scene: Phaser.Scene, p: Point, variant: number): void {
  const g = scene.add.graphics({ x: p.x, y: p.y }).setDepth(p.y + 1);
  shadow(g,0,0,55,22); const top = diamond(pt(0,-9),53,26), bot = diamond(pt(0,2),53,26);
  poly(g,[top[3]!,top[2]!,bot[2]!,bot[3]!],0xb09585,0x80695d,2);
  poly(g,[top[2]!,top[1]!,bot[1]!,bot[2]!],0x90796d,0x80695d,2);
  poly(g,top,0xe5d3bf,0x8a7465); poly(g,diamond(pt(0,-10),43,20),0x694c37);
  const blooms=[0xf48fae,0xf8cf74,0xf5ece0,0xc95398];
  for(let i=0;i<7;i++){ const x=-17+i*5, y=-16-(i%3)*3; box(g,x-2,y,5,7,0x43805b); box(g,x-1,y-6,3,9,0x7cad65); box(g,x-3,y-7,6,5,blooms[(i+variant)%4]!); box(g,x-1,y-6,2,2,0xfff3c8); }
}

function createLamp(scene: Phaser.Scene,p: Point): void {
  const g=scene.add.graphics({x:p.x,y:p.y}).setDepth(p.y+1); shadow(g,0,0,24,10); poly(g,diamond(pt(0,0),17,9),0x7f8184,INK); box(g,-3,-73,6,72,0x3d4e54); box(g,-2,-70,2,69,0x75888c);
  box(g,-11,-82,22,19,0x263b44); box(g,-8,-79,16,12,0xf8dba0); box(g,-8,-79,8,12,0xfff0cf); box(g,-12,-84,24,3,0x4c5f62); box(g,-6,-87,12,3,0x4c5f62);
}
function createBin(scene: Phaser.Scene,p: Point): void {
  const g=scene.add.graphics({x:p.x,y:p.y}).setDepth(p.y+1); shadow(g,0,0,26,12); poly(g,[pt(-10,-26),pt(0,-32),pt(11,-26),pt(11,-1),pt(0,5),pt(-10,-1)],0x527b78,INK); poly(g,[pt(0,-20),pt(11,-26),pt(11,-1),pt(0,5)],0x345b61); poly(g,diamond(pt(0,-27),26,13),0x849c92,INK); box(g,-5,-29,9,3,0x2c4147); box(g,-5,-18,4,12,0xa3c1ae);
}
function createBench(scene: Phaser.Scene,p:Point, seat:Point): void {
  const g=scene.add.graphics({x:p.x,y:p.y}).setDepth(p.y+1); shadow(g,0,0,55,20);
  // Seat remains close to its walkable neighbouring tile; front legs are separate from the slats.
  const dir = seat.x < p.x ? -1 : 1; g.scaleX=dir;
  const wood=0xbb8556, dark=0x76553b;
  for (const x of [-20,16]) { box(g,x,-21,4,24,0x3d4950); box(g,x+2,-3,5,9,0x3d4950); }
  poly(g,[pt(-26,-18),pt(15,-38),pt(26,-32),pt(-15,-12)],wood,INK,2); line(g,pt(-23,-18),pt(16,-37),0xe0b783,2);
  poly(g,[pt(-26,-19),pt(-26,-31),pt(15,-51),pt(15,-39)],dark,INK,2); line(g,pt(-24,-29),pt(13,-48),0xe0b783,3);
}
function createTable(scene: Phaser.Scene,p:Point,variant:number): void {
  const g=scene.add.graphics({x:p.x,y:p.y}).setDepth(p.y+1); shadow(g,0,3,69,24); box(g,-3,-30,6,32,0x454c53); poly(g,diamond(pt(0,-26),54,26),0xb88759,INK,2); line(g,pt(-18,-26),pt(0,-35),0xe8c69a,2);
  box(g,-8,-37,7,9,0xf8eee1); box(g,-1,-35,3,2,0xf8eee1); box(g,7,-31,8,5,0x4c8495);
  for(const x of [-31,31]){ box(g,x-2,-10,4,12,0x414b54); poly(g,diamond(pt(x,-12),21,11),0x9d5c6f,INK); }
  box(g,-1,-91,3,65,0x716459); const canopy=variant===0 ? 0xd65c87 : 0x72a39b;
  poly(g,[pt(-43,-76),pt(-23,-100),pt(0,-110),pt(30,-100),pt(44,-76),pt(17,-66),pt(-18,-66)],canopy,INK,2);
  poly(g,[pt(-43,-76),pt(-23,-100),pt(0,-110),pt(-18,-66)],variant===0?0xf59aba:0xa8c9b8,INK);
  poly(g,[pt(0,-110),pt(30,-100),pt(44,-76),pt(17,-66)],variant===0?0xac3a6e:0x477d76,INK);
  box(g,-2,-114,5,5,0x665657);
}
function createSign(scene: Phaser.Scene,p:Point,label:string): void {
  const g=scene.add.graphics({x:p.x,y:p.y}).setDepth(p.y+1); shadow(g,0,0,20,8); box(g,-3,-43,6,45,0x54585a); box(g,-25,-49,50,20,0x765d68); box(g,-23,-47,46,16,PINK);
  scene.add.text(p.x,p.y-39,label,{fontFamily:'Inter,sans-serif',fontSize:'8px',fontStyle:'bold',color:'#fff'}).setOrigin(.5).setDepth(p.y+2);
}
