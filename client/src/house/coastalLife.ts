import * as T from "three";
import type { PaintBatch } from "./malibu";
import { MALIBU_LIGHTHOUSE } from "./malibuSceneryHills";
import { coastalRoadPoint } from "./malibuSeaBridge";
import { MALIBU_VILLAGE_PIER } from "./malibuVillagePier";
import { SHOP_PLAZA } from "./malibuVillageShops";

type P = [number, number, number];
const cos = Math.cos, sin = Math.sin, tau = Math.PI * 2;
const lerp = T.MathUtils.lerp;
const WATER_Y = -0.141;

const CREAM = 0xfffaf0;
const BERRY = 0xe86b92;
const SKY = 0x6cbce0;
const MINT = 0x7bc8a4;
const BUTTER = 0xfcd57c;
const CORAL = 0xf69679;
const LAVENDER = 0xb89ce0;
const WARM_BULB = 0xffdf9a;
const SKIN = 0xffdfc4;
const HAT = 0xf4dca8;

/**
 * 静态海湾人气生活布景：合批进 Malibu 现有 earth / night batch（零额外 draw call）。
 * 包含海滩条纹遮阳伞与沙滩毯、商业广场与栈桥彩旗＆暖光串灯、以及 14 位悠闲海滨游客。
 */
export function addCoastalVillageLife(
  earth: PaintBatch,
  night: PaintBatch,
  shore: (a: number) => number,
): void {
  const buntingColors = [BERRY, BUTTER, SKY, MINT, CORAL, CREAM] as const;

  // 1. 悬垂彩旗 + 夜景暖光串灯带（悬链线自然垂弧）
  const addFestoon = (a: P, b: P, count: number, sag: number, flags = true) => {
    for (let i = 0; i < count; i++) {
      const t0 = i / count;
      const t1 = (i + 1) / count;
      const tm = (t0 + t1) * 0.5;
      const pt = (t: number): P => [
        lerp(a[0], b[0], t),
        lerp(a[1], b[1], t) - sag * Math.sin(t * Math.PI),
        lerp(a[2], b[2], t),
      ];
      const p0 = pt(t0), p1 = pt(t1), pm = pt(tm);
      // 细拉绳
      earth.tube(p0, p1, 0.008, 0.008, 0xe8d9c4, 4, true);
      // 三角彩色小旗（双面）
      if (flags) {
        const tip: P = [pm[0], pm[1] - 0.16, pm[2]];
        const col = buntingColors[i % buntingColors.length]!;
        earth.tri(p0, p1, tip, col);
        earth.tri(p1, p0, tip, col);
      }
      // 夜景暖黄小灯泡
      if (i % 2 === 0) {
        night.ball(pm[0], pm[1] - 0.03, pm[2], 0.030, 0.032, 0.030, i % 4 === 0 ? WARM_BULB : 0xffbe7a, 0);
      }
    }
  };

  // 广场彩旗串灯：冰淇淋亭 ↔ 复古咖啡餐车 ↔ 冲浪小屋
  const { ice, surf, truck } = SHOP_PLAZA;
  addFestoon([ice.x + 0.95, 1.56, ice.z - 0.55], [truck.x - 0.90, 1.52, truck.z + 0.20], 10, 0.24, true);
  addFestoon([truck.x + 1.05, 1.32, truck.z + 0.10], [surf.x - 0.92, 1.45, surf.z - 0.52], 14, 0.30, true);

  // 栈桥灯柱间彩色海港小旗与串灯
  const { angle, landBack, deckY, half, extraHead, len } = MALIBU_VILLAGE_PIER;
  const pc = cos(angle), ps = sin(angle), pRoot = shore(angle) - landBack;
  const pierP = (u: number, v: number, y: number): P => [(pRoot + u) * pc - v * ps, y, (pRoot + u) * ps + v * pc];
  const pierPosts = [1.05, 2.02, 3.01, 4.0, 5.0, 6.0, 7.08] as const;
  // 在栈桥海侧加 3 根柔和的木质灯杆，把栈桥装点成热闹海滨栈道
  for (const u of [1.05, 3.5, 6.0]) {
    const w = u > len - 1.48 ? half + extraHead * 0.3 : half - 0.07;
    earth.tube(pierP(u, -w, deckY), pierP(u, -w, deckY + 1.55), 0.030, 0.024, CREAM, 6);
    earth.ball(...pierP(u, -w, deckY + 1.58), 0.055, 0.055, 0.055, BUTTER, 0);
    night.ball(...pierP(u, -w, deckY + 1.58), 0.068, 0.068, 0.068, WARM_BULB, 0);
  }
  addFestoon(pierP(1.05, -(half - 0.07), deckY + 1.52), pierP(3.5, -(half - 0.07), deckY + 1.52), 8, 0.22, true);
  addFestoon(pierP(3.5, -(half - 0.07), deckY + 1.52), pierP(6.0, -(half - 0.07), deckY + 1.52), 8, 0.22, true);
  // 栈桥末梢小灯泡
  for (const u of pierPosts) {
    const w = u > len - 1.48 ? half + extraHead * 0.3 : half - 0.07;
    night.ball(...pierP(u, -w, deckY + 0.39), 0.032, 0.032, 0.032, WARM_BULB, 0);
  }

  // 2. 阳光沙滩条纹遮阳伞、沙滩毛巾与彩色沙滩球（分布在南湾、东湾和西湾）
  const addBeachUmbrella = (x: number, z: number, colorA: number, colorB: number, yaw: number, tilt = 0.14) => {
    const baseY = -0.02;
    const topX = x + Math.sin(yaw) * tilt * 1.1;
    const topZ = z + Math.cos(yaw) * tilt * 1.1;
    earth.tube([x, baseY, z], [topX, 1.12, topZ], 0.028, 0.024, CREAM, 6);
    earth.ball(topX, 1.15, topZ, 0.042, 0.042, 0.042, BUTTER, 0);
    const n = 8;
    const r = 0.76;
    for (let i = 0; i < n; i++) {
      const a0 = yaw + (i / n) * tau;
      const a1 = yaw + ((i + 1) / n) * tau;
      const col = i % 2 === 0 ? colorA : colorB;
      const p0: P = [topX, 1.13, topZ];
      const p1: P = [topX + cos(a0) * r, 0.89, topZ + sin(a0) * r];
      const p2: P = [topX + cos(a1) * r, 0.89, topZ + sin(a1) * r];
      earth.tri(p0, p2, p1, col);
      earth.tri(p0, p1, p2, col);
    }
    // 伞下彩色条纹沙滩毯
    const tx = x + cos(yaw) * 0.62, tz = z + sin(yaw) * 0.62;
    earth.box(tx, 0.005, tz, 0.56, 0.018, 1.05, colorA, yaw);
    earth.box(tx, 0.016, tz, 0.42, 0.014, 0.92, CREAM, yaw);
    earth.ball(tx + sin(yaw) * 0.36, 0.045, tz + cos(yaw) * 0.36, 0.16, 0.055, 0.09, BUTTER, 0, yaw);
  };

  const umbrellaSpots: readonly [number, number, number, number, number][] = [
    [1.4, 17.8, BERRY, CREAM, 0.3],
    [4.1, 17.3, SKY, CREAM, -0.4],
    [10.2, 15.6, BUTTER, CREAM, 0.5],
    [13.4, 14.5, CORAL, CREAM, -0.2],
    [-9.2, 14.4, MINT, CREAM, 0.6],
    [-12.6, 11.4, BERRY, CREAM, -0.5],
    [-15.2, 7.2, SKY, CREAM, 0.4],
    [19.4, 2.2, CORAL, CREAM, -0.3],
    [18.2, -5.8, LAVENDER, CREAM, 0.25],
    [-14.8, -6.5, BUTTER, CREAM, -0.35],
  ];
  for (const [ux, uz, cA, cB, yaw] of umbrellaSpots) {
    addBeachUmbrella(ux, uz, cA, cB, yaw);
  }
  // 沙滩边两颗活泼的彩色沙滩球
  for (const [bx, bz, col] of [[2.8, 17.4, BERRY], [-10.8, 13.0, SKY], [11.8, 15.2, BUTTER]] as const) {
    earth.ball(bx, 0.15, bz, 0.16, 0.16, 0.16, col, 1);
    earth.ball(bx + 0.05, 0.22, bz, 0.07, 0.07, 0.07, CREAM, 0);
  }

  // 3. 可爱的微缩风格海滨游客与摊主（低面数几何剪影，瞬间点亮远景人气）
  const addVisitor = (
    x: number, y: number, z: number, yaw: number,
    outfit: number, hair: number, hasHat = false, seated = false,
  ) => {
    const legH = seated ? 0.18 : 0.30;
    const bodyY = y + legH;
    // 双腿
    if (!seated) {
      earth.tube([x - cos(yaw) * 0.05, y, z + sin(yaw) * 0.05], [x - cos(yaw) * 0.04, bodyY, z + sin(yaw) * 0.04], 0.036, 0.040, SKIN, 5);
      earth.tube([x + cos(yaw) * 0.05, y, z - sin(yaw) * 0.05], [x + cos(yaw) * 0.04, bodyY, z - sin(yaw) * 0.04], 0.036, 0.040, SKIN, 5);
    }
    // 度假连衣裙/衬衫身体
    earth.geo(new T.CylinderGeometry(0.085, 0.145, 0.34, 8).translate(x, bodyY + 0.16, z), outfit);
    // 头部与发冠
    const headY = bodyY + 0.43;
    earth.ball(x, headY, z, 0.105, 0.108, 0.105, SKIN, 1);
    earth.ball(x - sin(yaw) * 0.02, headY + 0.03, z - cos(yaw) * 0.02, 0.112, 0.095, 0.112, hair, 0);
    // 草编度假遮阳帽
    if (hasHat) {
      earth.geo(new T.CylinderGeometry(0.185, 0.195, 0.022, 10).translate(x, headY + 0.085, z), HAT);
      earth.geo(new T.CylinderGeometry(0.105, 0.115, 0.068, 10).translate(x, headY + 0.125, z), HAT);
      earth.geo(new T.CylinderGeometry(0.118, 0.118, 0.018, 10).translate(x, headY + 0.102, z), BERRY);
    }
  };

  // 冰淇淋亭前排队聊天的小游客
  addVisitor(ice.x - 0.55, 0.05, ice.z - 1.25, 0.2, BERRY, 0x5d4137, true);
  addVisitor(ice.x + 0.15, 0.05, ice.z - 1.38, -0.3, SKY, 0x3b2f38, false);
  addVisitor(ice.x - 1.76, 0.25, ice.z - 0.78, 0.0, BUTTER, 0x8b5e3c, true, true);
  // 复古咖啡车旁买甜品的游客
  addVisitor(truck.x - 0.52, 0.05, truck.z - 1.15, 0.1, MINT, 0x463532, false);
  addVisitor(truck.x + 0.18, 0.05, truck.z - 1.28, -0.35, LAVENDER, 0x6f4b3a, true);
  // 冲浪小屋旁看冲浪板的游客
  addVisitor(surf.x + 0.20, 0.05, surf.z - 1.25, 0.25, CORAL, 0x3f3234, false);
  addVisitor(surf.x + 1.05, 0.05, surf.z - 1.35, -0.4, SKY, 0x7c563a, true);
  // 栈桥尽头赏海景的情侣与游艇旁游客
  const pEnd1 = pierP(6.55, -0.35, deckY);
  const pEnd2 = pierP(6.65, 0.18, deckY);
  addVisitor(pEnd1[0], pEnd1[1], pEnd1[2], angle, BERRY, 0x4f3834, true);
  addVisitor(pEnd2[0], pEnd2[1], pEnd2[2], angle - 0.3, SKY, 0x382e35, false);
  const pMid = pierP(4.25, -0.32, deckY);
  addVisitor(pMid[0], pMid[1], pMid[2], angle + 0.4, BUTTER, 0x6a4938, true);
  // 沙滩与池畔小憩游客
  addVisitor(1.9, 0.02, 16.9, -0.6, CORAL, 0x4c3733, true);
  addVisitor(-9.7, 0.02, 13.7, 0.8, MINT, 0x3c2e35, false);
  addVisitor(13.97, 0.28, 10.36, Math.PI, LAVENDER, 0x634538, false, true);
  addVisitor(-5.81, 0.26, 14.32, Math.PI / 2, BERRY, 0x4d3534, true, true);

  // 4. 南湾沙滩排球场 + 4 位活力排球玩家（给沙滩带来生动生活气息）
  {
    const vx = 7.1, vz = 16.4, vy = 0.0;
    // 两侧立柱与白色球网
    earth.tube([vx - 1.15, vy, vz], [vx - 1.15, vy + 1.05, vz], 0.026, 0.024, CREAM, 6);
    earth.tube([vx + 1.15, vy, vz], [vx + 1.15, vy + 1.05, vz], 0.026, 0.024, CREAM, 6);
    earth.tube([vx - 1.15, vy + 0.98, vz], [vx + 1.15, vy + 0.98, vz], 0.018, 0.018, CREAM, 5, true);
    earth.tube([vx - 1.15, vy + 0.60, vz], [vx + 1.15, vy + 0.60, vz], 0.012, 0.012, CREAM, 5, true);
    for (let k = -4; k <= 4; k++) {
      earth.tube([vx + k * 0.24, vy + 0.60, vz], [vx + k * 0.24, vy + 0.98, vz], 0.008, 0.008, 0xeef6f8, 4, true);
    }
    // 空中跃起的彩色排球
    earth.ball(vx + 0.14, vy + 1.38, vz - 0.10, 0.11, 0.11, 0.11, BUTTER, 1);
    // 4 位沙滩排球玩家
    addVisitor(vx - 0.55, vy, vz - 0.85, 0.1, SKY, 0x3b2f38, false);
    addVisitor(vx + 0.58, vy, vz - 0.72, -0.2, BERRY, 0x6f4b3a, false);
    addVisitor(vx - 0.42, vy, vz + 0.82, Math.PI - 0.15, MINT, 0x4d3534, false);
    addVisitor(vx + 0.52, vy, vz + 0.78, Math.PI + 0.25, CORAL, 0x7c563a, true);
  }

  // 5. 东岸海滨鲜花＆法式甜点小集市（带条纹遮阳篷、鲜花桶、暖灯与露天小茶座）
  {
    const mx = 15.6, mz = 6.2, my = 0.03;
    // 集市木质摊台与遮阳四柱
    earth.box(mx, my + 0.28, mz, 1.48, 0.56, 0.62, CREAM, -0.32);
    earth.box(mx, my + 0.57, mz, 1.56, 0.06, 0.70, 0xe8c49b, -0.32);
    for (const [dx, dz] of [[-0.68, -0.26], [0.68, -0.26], [-0.68, 0.26], [0.68, 0.26]] as const) {
      const rx = mx + dx * cos(-0.32) - dz * sin(-0.32);
      const rz = mz + dx * sin(-0.32) + dz * cos(-0.32);
      earth.tube([rx, my + 0.56, rz], [rx, my + 1.42, rz], 0.022, 0.020, CREAM, 5);
    }
    // 莓果粉×奶白条纹遮阳篷顶
    for (let s = 0; s < 6; s++) {
      const lx = -0.65 + s * 0.26;
      const rx = mx + lx * cos(-0.32);
      const rz = mz + lx * sin(-0.32);
      earth.box(rx, my + 1.44, rz, 0.26, 0.06, 0.88, s % 2 === 0 ? BERRY : CREAM, -0.32);
      if (s % 2 === 0) night.ball(rx, my + 1.38, rz + 0.34, 0.036, 0.036, 0.036, WARM_BULB, 0);
    }
    // 摊位前鲜花桶（薰衣草、玫瑰、向日葵）
    for (const [fx, fz, bloom] of [[-0.85, 0.42, LAVENDER], [-0.55, 0.54, BERRY], [0.76, 0.48, BUTTER]] as const) {
      earth.geo(new T.CylinderGeometry(0.11, 0.09, 0.24, 8).translate(mx + fx, my + 0.12, mz + fz), CREAM);
      earth.ball(mx + fx, my + 0.29, mz + fz, 0.16, 0.13, 0.16, bloom, 1);
    }
    // 集市旁两组露天法式咖啡小圆桌＋小游客
    for (const [tx, tz, cA, cB] of [
      [mx - 1.55, mz + 1.10, SKY, BUTTER],
      [mx + 1.35, mz + 1.25, LAVENDER, MINT],
    ] as const) {
      earth.geo(new T.CylinderGeometry(0.28, 0.28, 0.04, 10).translate(tx, my + 0.44, tz), CREAM);
      earth.tube([tx, my, tz], [tx, my + 0.43, tz], 0.024, 0.032, CREAM, 6);
      night.ball(tx, my + 0.50, tz, 0.038, 0.048, 0.038, WARM_BULB, 0);
      addVisitor(tx - 0.36, my + 0.14, tz + 0.18, 0.9, cA, 0x4f3834, true, true);
      addVisitor(tx + 0.36, my + 0.14, tz - 0.14, -1.1, cB, 0x3b2f38, false, true);
    }
    // 摊主
    addVisitor(mx, my, mz - 0.48, 0.2, MINT, 0x5d4137, true);
  }

  // 6. 西坡海景野餐毯＋野餐篮＋三位好友（补齐西侧草坡生活人气）
  {
    const px = -11.4, pz = 6.2, py = 0.04;
    earth.box(px, py + 0.012, pz, 1.55, 0.024, 1.35, CREAM, 0.24);
    earth.box(px, py + 0.022, pz, 1.32, 0.016, 1.12, MINT, 0.24);
    earth.box(px, py + 0.028, pz, 0.84, 0.012, 0.72, CREAM, 0.24);
    // 编织野餐篮与水果盘
    earth.box(px + 0.05, py + 0.13, pz - 0.04, 0.32, 0.22, 0.24, 0xd8a878, 0.24);
    earth.ball(px - 0.24, py + 0.07, pz + 0.15, 0.11, 0.04, 0.11, BUTTER, 0);
    addVisitor(px - 0.52, py + 0.04, pz - 0.22, 1.1, BERRY, 0x4a3532, true, true);
    addVisitor(px + 0.48, py + 0.04, pz + 0.18, -1.3, SKY, 0x6f4b3a, false, true);
    addVisitor(px - 0.08, py + 0.04, pz + 0.46, Math.PI, LAVENDER, 0x3c2e35, true, true);
  }
}

interface GullActor {
  root: T.Group;
  wingL: T.Mesh;
  wingR: T.Mesh;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  baseY: number;
  speed: number;
  phase: number;
  flapSpeed: number;
}

interface SailboatActor {
  root: T.Group;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  speed: number;
  phase: number;
  dir: number;
}

interface RoadCarActor {
  root: T.Group;
  laneOffset: number;
  speed: number;
  phase: number;
  dir: 1 | -1;
}

interface ShuttleBoatActor {
  root: T.Group;
  curve: T.CatmullRomCurve3;
  speed: number;
  phase: number;
}

interface KayakActor {
  root: T.Group;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  speed: number;
  phase: number;
}

interface CoastalLifeState {
  gulls: GullActor[];
  boats: SailboatActor[];
  cars: RoadCarActor[];
  shuttle: ShuttleBoatActor;
  kayaks: KayakActor[];
  beaconPivot?: T.Group;
}

/**
 * 动态远景生机小组：盘旋海鸥 + 巡航马卡龙帆船 + 跨海大桥单向出岛/入岛敞篷小车 + 码头离岸摆渡游船 + 轻划皮划艇 + 仅黄昏/夜晚开启的小范围灯塔暖光。
 * 所有子物体挂载在单一 Group 下，由 scene.tsx 逐帧轻微驱动。
 */
export function createCoastalLifeActors(ridgeHeight?: (x: number, z: number) => number): T.Group {
  const root = new T.Group();
  root.name = "malibu_coastal_life_actors";
  root.userData.skipVillaPicking = true;

  const markNoPick = (obj: T.Object3D) => {
    obj.userData.skipVillaPicking = true;
    obj.traverse((child) => {
      child.userData.skipVillaPicking = true;
      if (child instanceof T.Mesh) {
        child.castShadow = false;
        child.receiveShadow = false;
      }
    });
  };

  // --- 1. 7 只盘旋振翅海鸥 ---
  const gullWhite = new T.MeshBasicMaterial({ color: 0xffffff });
  const gullTip = new T.MeshBasicMaterial({ color: 0xdce7f2 });
  const gullBodyGeo = new T.ConeGeometry(0.055, 0.34, 5).rotateX(Math.PI / 2);
  const gullWingGeo = new T.BoxGeometry(0.42, 0.022, 0.14);
  gullWingGeo.translate(0.21, 0, 0);

  const gullConfigs: readonly [number, number, number, number, number, number, number][] = [
    [2, 22, 11, 7.5, 5.2, 0.24, 0.0],
    [-12, 18, 12, 8.0, 6.4, 0.21, 1.3],
    [16, 16, 10, 9.0, 4.8, 0.26, 2.7],
    [22, -8, 13, 10.0, 5.8, 0.19, 4.1],
    [-22, -6, 12, 9.5, 6.9, 0.22, 5.0],
    [0, -20, 15, 8.5, 6.1, 0.20, 3.4],
    [10, 30, 14, 7.0, 7.4, 0.18, 0.8],
  ];

  const gulls: GullActor[] = [];
  for (const [idx, [cx, cz, rx, rz, baseY, speed, phase]] of gullConfigs.entries()) {
    const g = new T.Group();
    const body = new T.Mesh(gullBodyGeo, gullWhite);
    const wingL = new T.Mesh(gullWingGeo, idx % 2 === 0 ? gullWhite : gullTip);
    const wingR = new T.Mesh(gullWingGeo, idx % 2 === 0 ? gullWhite : gullTip);
    wingR.scale.x = -1;
    g.add(body, wingL, wingR);
    markNoPick(g);
    root.add(g);
    gulls.push({
      root: g,
      wingL,
      wingR,
      cx, cz, rx, rz, baseY, speed, phase,
      flapSpeed: 4.8 + (idx % 3) * 0.7,
    });
  }

  // --- 2. 3 艘缓慢巡航的马卡龙帆船 ---
  const boatConfigs: readonly {
    cx: number; cz: number; rx: number; rz: number;
    speed: number; phase: number; dir: number;
    hull: number; sailA: number; sailB: number; scale: number;
  }[] = [
    { cx: -6, cz: 34, rx: 14, rz: 4.2, speed: 0.042, phase: 0.4, dir: 1, hull: CREAM, sailA: 0xffb3c8, sailB: CREAM, scale: 1.05 },
    { cx: 18, cz: 29, rx: 11, rz: 5.5, speed: 0.036, phase: 2.6, dir: -1, hull: CREAM, sailA: 0x8cd4f0, sailB: 0xfff8eb, scale: 0.92 },
    { cx: -28, cz: 10, rx: 6.5, rz: 13, speed: 0.038, phase: 4.2, dir: 1, hull: 0xfff6e4, sailA: 0xffe094, sailB: 0xfffaf2, scale: 0.96 },
  ];

  const boats: SailboatActor[] = [];
  const mastMat = new T.MeshLambertMaterial({ color: 0xc8a48a });
  for (const cfg of boatConfigs) {
    const boat = new T.Group();
    boat.scale.setScalar(cfg.scale);
    const hullMat = new T.MeshLambertMaterial({ color: cfg.hull });
    const sailMatA = new T.MeshLambertMaterial({ color: cfg.sailA, side: T.DoubleSide });
    const sailMatB = new T.MeshLambertMaterial({ color: cfg.sailB, side: T.DoubleSide });

    const hull = new T.Mesh(new T.BoxGeometry(0.56, 0.24, 1.52), hullMat);
    hull.position.set(0, 0.05, 0);
    const bow = new T.Mesh(new T.ConeGeometry(0.32, 0.62, 4), hullMat);
    bow.rotation.x = Math.PI / 2;
    bow.rotation.z = Math.PI / 4;
    bow.scale.set(1.2, 1, 0.56);
    bow.position.set(0, 0.06, 0.98);
    const stripe = new T.Mesh(new T.BoxGeometry(0.58, 0.07, 1.50), sailMatA);
    stripe.position.set(0, 0.12, 0);
    const mast = new T.Mesh(new T.CylinderGeometry(0.018, 0.026, 1.85, 6), mastMat);
    mast.position.set(0, 1.0, 0.08);

    const mainShape = new T.Shape();
    mainShape.moveTo(0, 0.28);
    mainShape.lineTo(0, 1.84);
    mainShape.lineTo(-0.78, 0.30);
    mainShape.closePath();
    const mainSail = new T.Mesh(new T.ShapeGeometry(mainShape), sailMatA);
    mainSail.rotation.y = Math.PI / 2;
    mainSail.position.set(0.02, 0, 0.06);

    const jibShape = new T.Shape();
    jibShape.moveTo(0, 0.34);
    jibShape.lineTo(0, 1.64);
    jibShape.lineTo(0.68, 0.32);
    jibShape.closePath();
    const jibSail = new T.Mesh(new T.ShapeGeometry(jibShape), sailMatB);
    jibSail.rotation.y = Math.PI / 2;
    jibSail.position.set(-0.02, 0, 0.14);

    const wake = new T.Mesh(
      new T.PlaneGeometry(0.46, 1.35),
      new T.MeshBasicMaterial({ color: 0xbaf4ea, transparent: true, opacity: 0.58, depthWrite: false }),
    );
    wake.rotation.x = -Math.PI / 2;
    wake.position.set(0, 0.015, -1.35);

    boat.add(hull, bow, stripe, mast, mainSail, jibSail, wake);
    markNoPick(boat);
    root.add(boat);
    boats.push({
      root: boat,
      cx: cfg.cx, cz: cfg.cz, rx: cfg.rx, rz: cfg.rz,
      speed: cfg.speed, phase: cfg.phase, dir: cfg.dir,
    });
  }

  // --- 3. 跨海公路单向行驶的小车（告别门口来回踱步的小人：自然开车出岛进隧道 / 从对岸上岛） ---
  const skinMat = new T.MeshLambertMaterial({ color: SKIN });
  const hatMat = new T.MeshLambertMaterial({ color: HAT });
  const wheelMat = new T.MeshLambertMaterial({ color: 0x3b3540 });
  const glassMat = new T.MeshLambertMaterial({ color: 0xd8f1fb });
  const headLightMat = new T.MeshBasicMaterial({ color: 0xfff3c4 });
  const tailLightMat = new T.MeshBasicMaterial({ color: 0xf47a8e });

  const buildMiniCar = (bodyHex: number, trimHex: number, outfitHex: number, convertible: boolean) => {
    const car = new T.Group();
    const bodyMat = new T.MeshLambertMaterial({ color: bodyHex });
    const trimMat = new T.MeshLambertMaterial({ color: trimHex });
    const body = new T.Mesh(new T.BoxGeometry(0.44, 0.22, 0.94), bodyMat);
    body.position.set(0, 0.19, 0);
    const hood = new T.Mesh(new T.BoxGeometry(0.40, 0.09, 0.30), trimMat);
    hood.position.set(0, 0.30, 0.26);
    const windshield = new T.Mesh(new T.BoxGeometry(0.38, 0.16, 0.04), glassMat);
    windshield.position.set(0, 0.36, 0.12);
    windshield.rotation.x = -0.32;
    car.add(body, hood, windshield);

    if (!convertible) {
      const roof = new T.Mesh(new T.BoxGeometry(0.38, 0.18, 0.44), trimMat);
      roof.position.set(0, 0.37, -0.10);
      car.add(roof);
    } else {
      // Open-top pastel convertible with driver & straw hat
      const driverTorso = new T.Mesh(new T.CylinderGeometry(0.06, 0.08, 0.18, 7), new T.MeshLambertMaterial({ color: outfitHex }));
      driverTorso.position.set(-0.08, 0.34, -0.04);
      const driverHead = new T.Mesh(new T.SphereGeometry(0.072, 7, 6), skinMat);
      driverHead.position.set(-0.08, 0.48, -0.04);
      const driverHat = new T.Mesh(new T.CylinderGeometry(0.115, 0.125, 0.025, 8), hatMat);
      driverHat.position.set(-0.08, 0.54, -0.04);
      car.add(driverTorso, driverHead, driverHat);
    }

    for (const wx of [-0.23, 0.23]) {
      for (const wz of [-0.28, 0.28]) {
        const wheel = new T.Mesh(new T.CylinderGeometry(0.095, 0.095, 0.06, 10), wheelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.095, wz);
        car.add(wheel);
      }
    }
    for (const lx of [-0.14, 0.14]) {
      const hl = new T.Mesh(new T.SphereGeometry(0.034, 6, 5), headLightMat);
      hl.position.set(lx, 0.21, 0.47);
      const tl = new T.Mesh(new T.SphereGeometry(0.028, 6, 5), tailLightMat);
      tl.position.set(lx, 0.21, -0.47);
      car.add(hl, tl);
    }
    markNoPick(car);
    return car;
  };

  const cars: RoadCarActor[] = [];
  const carSpecs: readonly { body: number; trim: number; outfit: number; convertible: boolean; laneOffset: number; speed: number; phase: number; dir: 1 | -1 }[] = [
    // Outbound blush-rose convertible driving smoothly off the island across the sea bridge into the far coast
    { body: 0xf4a8c0, trim: CREAM, outfit: BUTTER, convertible: true, laneOffset: 0.25, speed: 0.032, phase: 0.12, dir: 1 },
    // Inbound sky-blue coastal coupe arriving from the far coast across the bridge onto the island
    { body: 0x8ccbe6, trim: CREAM, outfit: BERRY, convertible: false, laneOffset: -0.25, speed: 0.028, phase: 0.58, dir: -1 },
  ];
  for (const cfg of carSpecs) {
    const carRoot = buildMiniCar(cfg.body, cfg.trim, cfg.outfit, cfg.convertible);
    root.add(carRoot);
    cars.push({
      root: carRoot,
      laneOffset: cfg.laneOffset,
      speed: cfg.speed,
      phase: cfg.phase,
      dir: cfg.dir,
    });
  }

  // --- 4. 码头离岸/返航的海湾摆渡观光游船（载着小乘客从村镇码头开往外岛海湾，真实自然） ---
  const shuttleGroup = new T.Group();
  const sHullMat = new T.MeshLambertMaterial({ color: CREAM });
  const sTrimMat = new T.MeshLambertMaterial({ color: BERRY });
  const sCanopyMat = new T.MeshLambertMaterial({ color: 0xfff4df, side: T.DoubleSide });
  const sHull = new T.Mesh(new T.BoxGeometry(0.68, 0.26, 1.72), sHullMat);
  sHull.position.set(0, 0.08, 0);
  const sBow = new T.Mesh(new T.ConeGeometry(0.36, 0.64, 4), sHullMat);
  sBow.rotation.x = Math.PI / 2;
  sBow.rotation.z = Math.PI / 4;
  sBow.scale.set(1.22, 1.0, 0.55);
  sBow.position.set(0, 0.09, 1.12);
  const sStripe = new T.Mesh(new T.BoxGeometry(0.70, 0.08, 1.70), sTrimMat);
  sStripe.position.set(0, 0.16, 0);
  const sCanopy = new T.Mesh(new T.BoxGeometry(0.66, 0.04, 1.08), sCanopyMat);
  sCanopy.position.set(0, 0.66, -0.10);
  shuttleGroup.add(sHull, sBow, sStripe, sCanopy);
  for (const px of [-0.28, 0.28]) {
    for (const pz of [-0.58, 0.36]) {
      const pole = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.48, 5), mastMat);
      pole.position.set(px, 0.42, pz);
      shuttleGroup.add(pole);
    }
  }
  // Two seated passengers enjoying the bay ferry ride
  for (const [px, pz, dressHex] of [[-0.14, -0.18, SKY], [0.14, 0.08, LAVENDER]] as const) {
    const pBody = new T.Mesh(new T.CylinderGeometry(0.065, 0.09, 0.22, 7), new T.MeshLambertMaterial({ color: dressHex }));
    pBody.position.set(px, 0.30, pz);
    const pHead = new T.Mesh(new T.SphereGeometry(0.075, 7, 6), skinMat);
    pHead.position.set(px, 0.46, pz);
    shuttleGroup.add(pBody, pHead);
  }
  const sWake = new T.Mesh(
    new T.PlaneGeometry(0.58, 1.65),
    new T.MeshBasicMaterial({ color: 0xc2f6ee, transparent: true, opacity: 0.62, depthWrite: false }),
  );
  sWake.rotation.x = -Math.PI / 2;
  sWake.position.set(0, 0.015, -1.55);
  shuttleGroup.add(sWake);
  markNoPick(shuttleGroup);
  root.add(shuttleGroup);

  const { angle } = MALIBU_VILLAGE_PIER;
  const pierOffX = Math.cos(angle) * 26.8;
  const pierOffZ = Math.sin(angle) * 26.8;
  const shuttleCurve = new T.CatmullRomCurve3(
    [
      new T.Vector3(pierOffX, WATER_Y + 0.03, pierOffZ),
      new T.Vector3(10.0, WATER_Y + 0.03, 35.5),
      new T.Vector3(-19.5, WATER_Y + 0.03, 30.5),
      new T.Vector3(-29.5, WATER_Y + 0.03, -4.0),
      new T.Vector3(-16.0, WATER_Y + 0.03, -52.0),
      new T.Vector3(19.0, WATER_Y + 0.03, -36.0),
      new T.Vector3(28.5, WATER_Y + 0.03, 4.0),
    ],
    true,
    "catmullrom",
    0.5,
  );
  const shuttle: ShuttleBoatActor = { root: shuttleGroup, curve: shuttleCurve, speed: 0.011, phase: 0.06 };

  // --- 5. 两艘悠闲轻划的马卡龙皮划艇（点亮碧蓝近海水域） ---
  const kayaks: KayakActor[] = [];
  const kayakSpecs = [
    { cx: -19.5, cz: 17.5, rx: 3.8, rz: 2.6, speed: 0.11, phase: 0.5, hull: CORAL, vest: CREAM },
    { cx: 22.8, cz: 14.5, rx: 3.2, rz: 4.1, speed: 0.095, phase: 2.9, hull: MINT, vest: BUTTER },
  ] as const;
  for (const k of kayakSpecs) {
    const kg = new T.Group();
    const hull = new T.Mesh(
      new T.CapsuleGeometry(0.15, 0.95, 5, 10),
      new T.MeshLambertMaterial({ color: k.hull }),
    );
    hull.rotation.x = Math.PI / 2;
    hull.scale.set(1.0, 1.0, 0.52);
    hull.position.y = 0.04;
    const torso = new T.Mesh(
      new T.CylinderGeometry(0.08, 0.10, 0.28, 7),
      new T.MeshLambertMaterial({ color: k.vest }),
    );
    torso.position.y = 0.22;
    const kHead = new T.Mesh(new T.SphereGeometry(0.09, 7, 6), skinMat);
    kHead.position.y = 0.42;
    const paddle = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1.15, 5), mastMat);
    paddle.rotation.z = Math.PI / 2 - 0.18;
    paddle.position.set(0, 0.26, 0.12);
    kg.add(hull, torso, kHead, paddle);
    markNoPick(kg);
    root.add(kg);
    kayaks.push({ root: kg, cx: k.cx, cz: k.cz, rx: k.rx, rz: k.rz, speed: k.speed, phase: k.phase });
  }

  // --- 6. 远景灯塔小范围柔和暖光（仅黄昏与夜晚开启，白天完全关闭，不再大范围乱扫） ---
  let beaconPivot: T.Group | undefined;
  const beamMat = new T.MeshBasicMaterial({
    color: 0xffe8b0,
    transparent: true,
    opacity: 0.0,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const lanternCoreMat = new T.MeshBasicMaterial({
    color: 0xfff4cf,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  if (ridgeHeight) {
    const lhBaseY = ridgeHeight(MALIBU_LIGHTHOUSE.x, MALIBU_LIGHTHOUSE.z) + 0.07;
    beaconPivot = new T.Group();
    beaconPivot.name = "malibu_lighthouse_beacon";
    beaconPivot.position.set(MALIBU_LIGHTHOUSE.x, lhBaseY + 3.16, MALIBU_LIGHTHOUSE.z);
    beaconPivot.visible = false;
    // Compact, gentle single-beam warm glow (5.6m reach instead of sweeping across the whole bay)
    const coneLen = 5.6;
    const coneGeo = new T.ConeGeometry(0.82, coneLen, 14, 1, true);
    coneGeo.translate(0, -coneLen / 2, 0);
    const beam = new T.Mesh(coneGeo, beamMat);
    beam.rotation.x = Math.PI / 2 + 0.08;
    beam.renderOrder = 14;
    beaconPivot.add(beam);
    const core = new T.Mesh(new T.SphereGeometry(0.18, 10, 8), lanternCoreMat);
    beaconPivot.add(core);
    markNoPick(beaconPivot);
    root.add(beaconPivot);
  }
  root.userData.setCoastalPhase = (phase: "morning" | "day" | "dusk" | "night") => {
    const active = phase === "night" || phase === "dusk";
    if (beaconPivot) beaconPivot.visible = active;
    beamMat.opacity = phase === "night" ? 0.19 : phase === "dusk" ? 0.11 : 0;
    lanternCoreMat.opacity = phase === "night" ? 0.78 : phase === "dusk" ? 0.52 : 0;
  };

  root.userData.coastalLifeState = { gulls, boats, cars, shuttle, kayaks, beaconPivot } satisfies CoastalLifeState;
  return root;
}

/** 绑定并逐帧推进远景海鸥、帆船、跨海小车、码头摆渡船与小范围灯塔动画。 */
export function bindCoastalLife(root: T.Object3D) {
  const host = root.getObjectByName("malibu_coastal_life_actors");
  const state = host?.userData.coastalLifeState as CoastalLifeState | undefined;
  if (!host || !state) return (_dt: number, _reduced: boolean) => {};

  let elapsed = 0;
  const sPos = new T.Vector3();
  const sTan = new T.Vector3();

  const apply = (t: number) => {
    // 1. 盘旋海鸥
    for (const gull of state.gulls) {
      const a = t * gull.speed + gull.phase;
      const x = gull.cx + cos(a) * gull.rx;
      const z = gull.cz + sin(a) * gull.rz;
      const dx = -sin(a) * gull.rx;
      const dz = cos(a) * gull.rz;
      const y = gull.baseY + sin(a * 2 + gull.phase) * 0.45;
      gull.root.position.set(x, y, z);
      gull.root.rotation.y = Math.atan2(dx, dz);
      const glide = Math.max(0.25, sin(t * 0.7 + gull.phase) * 0.5 + 0.65);
      const flap = sin(t * gull.flapSpeed + gull.phase * 3) * 0.52 * glide;
      gull.wingL.rotation.z = flap;
      gull.wingR.rotation.z = -flap;
    }

    // 2. 巡航帆船
    for (const boat of state.boats) {
      const a = t * boat.speed * boat.dir + boat.phase;
      const x = boat.cx + cos(a) * boat.rx;
      const z = boat.cz + sin(a) * boat.rz;
      const dx = -sin(a) * boat.rx * boat.dir;
      const dz = cos(a) * boat.rz * boat.dir;
      const bob = sin(t * 1.45 + boat.phase) * 0.032;
      boat.root.position.set(x, WATER_Y + 0.02 + bob, z);
      boat.root.rotation.y = Math.atan2(dx, dz);
      boat.root.rotation.z = sin(t * 1.15 + boat.phase) * 0.055;
    }

    // 3. 跨海公路单向小车（平滑沿路坡度俯仰，进出起终点柔和缩隐）
    for (const car of state.cars) {
      const raw = (t * car.speed + car.phase) % 1;
      const u = car.dir === 1 ? raw : 1 - raw;
      const step = 0.008;
      const uNext = Math.max(0, Math.min(1, u + car.dir * step));
      const [x0, y0, z0] = coastalRoadPoint(u, car.laneOffset, 0.02);
      const [x1, y1, z1] = coastalRoadPoint(uNext, car.laneOffset, 0.02);
      car.root.position.set(x0, y0, z0);
      const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
      const horiz = Math.hypot(dx, dz) || 1e-4;
      car.root.rotation.order = "YXZ";
      car.root.rotation.y = Math.atan2(dx, dz);
      car.root.rotation.x = -Math.atan2(dy, horiz);
      // Smooth scale fade right at approach start and far-shore tunnel mouth
      const fade = Math.min(1, Math.min(u / 0.045, (1 - u) / 0.045));
      car.root.scale.setScalar(Math.max(0.001, fade));
    }

    // 4. 码头海湾摆渡观光船
    const su = (t * state.shuttle.speed + state.shuttle.phase) % 1;
    state.shuttle.curve.getPointAt(su, sPos);
    state.shuttle.curve.getTangentAt(su, sTan);
    state.shuttle.root.position.set(sPos.x, sPos.y + sin(t * 1.6) * 0.028, sPos.z);
    state.shuttle.root.rotation.y = Math.atan2(sTan.x, sTan.z);
    state.shuttle.root.rotation.z = sin(t * 1.3) * 0.045;

    // 5. 轻划海湾皮划艇
    for (const k of state.kayaks) {
      const a = t * k.speed + k.phase;
      const x = k.cx + cos(a) * k.rx;
      const z = k.cz + sin(a) * k.rz;
      const dx = -sin(a) * k.rx;
      const dz = cos(a) * k.rz;
      k.root.position.set(x, WATER_Y + 0.01 + sin(t * 2.1 + k.phase) * 0.022, z);
      k.root.rotation.y = Math.atan2(dx, dz);
      k.root.rotation.z = sin(t * 2.6 + k.phase) * 0.06;
    }

    // 6. 仅黄昏/夜晚可见的小范围灯塔柔和旋光
    if (state.beaconPivot && state.beaconPivot.visible) {
      state.beaconPivot.rotation.y = t * 0.30;
    }
  };

  // 初始化首帧位置，保证即使静态或减弱动效也能落在正确坐标
  apply(0);

  return (dt: number, reduced: boolean) => {
    if (reduced || !(dt > 0) || !Number.isFinite(dt)) return;
    for (let p: T.Object3D | null = host; p; p = p.parent) if (!p.visible) return;
    elapsed += Math.min(dt, 0.1);
    apply(elapsed);
  };
}
