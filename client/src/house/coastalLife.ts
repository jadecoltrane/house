import * as T from "three";
import type { PaintBatch } from "./malibu";
import { MALIBU_LIGHTHOUSE } from "./malibuSceneryHills";
import { coastalBayRoadPoint, PARKING_BAYS } from "./malibuSeaBridge";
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
 * 静态海湾生活布景（固定设施）：合批进 Malibu 现有 earth / night batch（零额外 draw call）。
 * 包含海滩条纹遮阳伞、排球网架、鲜花小集市摊位、彩旗与夜景暖光串灯。
 * 所有户外游客、沙滩排球玩家与草坪野餐毯均移至动态时段组，实现「早晚游客稀少、夜晚无野餐无沙滩人群」。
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
      earth.tube(p0, p1, 0.008, 0.008, 0xe8d9c4, 4, true);
      if (flags) {
        const tip: P = [pm[0], pm[1] - 0.16, pm[2]];
        const col = buntingColors[i % buntingColors.length]!;
        earth.tri(p0, p1, tip, col);
        earth.tri(p1, p0, tip, col);
      }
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
  for (const u of [1.05, 3.5, 6.0]) {
    const w = u > len - 1.48 ? half + extraHead * 0.3 : half - 0.07;
    earth.tube(pierP(u, -w, deckY), pierP(u, -w, deckY + 1.55), 0.030, 0.024, CREAM, 6);
    earth.ball(...pierP(u, -w, deckY + 1.58), 0.055, 0.055, 0.055, BUTTER, 0);
    night.ball(...pierP(u, -w, deckY + 1.58), 0.068, 0.068, 0.068, WARM_BULB, 0);
  }
  addFestoon(pierP(1.05, -(half - 0.07), deckY + 1.52), pierP(3.5, -(half - 0.07), deckY + 1.52), 8, 0.22, true);
  addFestoon(pierP(3.5, -(half - 0.07), deckY + 1.52), pierP(6.0, -(half - 0.07), deckY + 1.52), 8, 0.22, true);
  for (const u of pierPosts) {
    const w = u > len - 1.48 ? half + extraHead * 0.3 : half - 0.07;
    night.ball(...pierP(u, -w, deckY + 0.39), 0.032, 0.032, 0.032, WARM_BULB, 0);
  }

  // 2. 阳光沙滩条纹遮阳伞与固定沙滩躺垫（分布在南湾、东湾和西湾）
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
    const tx = x + cos(yaw) * 0.62, tz = z + sin(yaw) * 0.62;
    earth.box(tx, 0.005, tz, 0.56, 0.018, 1.05, colorA, yaw);
    earth.box(tx, 0.016, tz, 0.42, 0.014, 0.92, CREAM, yaw);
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

  // 3. 南湾沙滩排球网架（固定设施；排球与4位玩家仅在白天出现）
  {
    const vx = 7.1, vz = 16.4, vy = 0.0;
    earth.tube([vx - 1.15, vy, vz], [vx - 1.15, vy + 1.05, vz], 0.026, 0.024, CREAM, 6);
    earth.tube([vx + 1.15, vy, vz], [vx + 1.15, vy + 1.05, vz], 0.026, 0.024, CREAM, 6);
    earth.tube([vx - 1.15, vy + 0.98, vz], [vx + 1.15, vy + 0.98, vz], 0.018, 0.018, CREAM, 5, true);
    earth.tube([vx - 1.15, vy + 0.60, vz], [vx + 1.15, vy + 0.60, vz], 0.012, 0.012, CREAM, 5, true);
    for (let k = -4; k <= 4; k++) {
      earth.tube([vx + k * 0.24, vy + 0.60, vz], [vx + k * 0.24, vy + 0.98, vz], 0.008, 0.008, 0xeef6f8, 4, true);
    }
  }

  // 4. 东岸海滨鲜花＆法式甜点小集市固定摊位与露天圆桌（游客随昼夜增减）
  {
    const mx = 15.6, mz = 6.2, my = 0.03;
    earth.box(mx, my + 0.28, mz, 1.48, 0.56, 0.62, CREAM, -0.32);
    earth.box(mx, my + 0.57, mz, 1.56, 0.06, 0.70, 0xe8c49b, -0.32);
    for (const [dx, dz] of [[-0.68, -0.26], [0.68, -0.26], [-0.68, 0.26], [0.68, 0.26]] as const) {
      const rx = mx + dx * cos(-0.32) - dz * sin(-0.32);
      const rz = mz + dx * sin(-0.32) + dz * cos(-0.32);
      earth.tube([rx, my + 0.56, rz], [rx, my + 1.42, rz], 0.022, 0.020, CREAM, 5);
    }
    for (let s = 0; s < 6; s++) {
      const lx = -0.65 + s * 0.26;
      const rx = mx + lx * cos(-0.32);
      const rz = mz + lx * sin(-0.32);
      earth.box(rx, my + 1.44, rz, 0.26, 0.06, 0.88, s % 2 === 0 ? BERRY : CREAM, -0.32);
      if (s % 2 === 0) night.ball(rx, my + 1.38, rz + 0.34, 0.036, 0.036, 0.036, WARM_BULB, 0);
    }
    for (const [fx, fz, bloom] of [[-0.85, 0.42, LAVENDER], [-0.55, 0.54, BERRY], [0.76, 0.48, BUTTER]] as const) {
      earth.geo(new T.CylinderGeometry(0.11, 0.09, 0.24, 8).translate(mx + fx, my + 0.12, mz + fz), CREAM);
      earth.ball(mx + fx, my + 0.29, mz + fz, 0.16, 0.13, 0.16, bloom, 1);
    }
    for (const [tx, tz] of [
      [mx - 1.55, mz + 1.10],
      [mx + 1.35, mz + 1.25],
    ] as const) {
      earth.geo(new T.CylinderGeometry(0.28, 0.28, 0.04, 10).translate(tx, my + 0.44, tz), CREAM);
      earth.tube([tx, my, tz], [tx, my + 0.43, tz], 0.024, 0.032, CREAM, 6);
      night.ball(tx, my + 0.50, tz, 0.038, 0.048, 0.038, WARM_BULB, 0);
    }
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

interface CarStyle {
  readonly body: number;
  readonly trim: number;
  readonly outfit: number;
  readonly convertible: boolean;
}

interface RoadCarActor {
  root: T.Group;
  bay: 0 | 1;
  bodyMat: T.MeshLambertMaterial;
  driverTorsoMat: T.MeshLambertMaterial;
  roofMesh: T.Mesh;
  driverGroup: T.Group;
  headLights: T.Mesh[];
  sequence: readonly CarStyle[];
  activeStyleIdx: number;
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
 * 动态远景与分时段人气小组：
 *  - 白天：热闹沙滩排球、西坡野餐毯、海滨集市游客、皮划艇与远海单艘巡航帆船
 *  - 清晨/傍晚：静谧海湾，仅保留 4 位悠闲散步/咖啡座游客，无野餐与排球人群
 *  - 夜晚：海滩与野餐清场归零，只留温暖海湾灯光、带车灯的跨海小车、暖光夜航摆渡船与小范围灯塔微光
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

  // Shared lightweight materials for dynamic visitors & coastal props
  const skinMat = new T.MeshLambertMaterial({ color: SKIN });
  const hatMat = new T.MeshLambertMaterial({ color: HAT });
  const creamMat = new T.MeshLambertMaterial({ color: CREAM });
  const berryMat = new T.MeshLambertMaterial({ color: BERRY });
  const matCache = new Map<number, T.MeshLambertMaterial>();
  const lambert = (hex: number) => {
    let m = matCache.get(hex);
    if (!m) {
      m = new T.MeshLambertMaterial({ color: hex });
      matCache.set(hex, m);
    }
    return m;
  };

  // Lightweight visitor builder for phase-controlled outdoor crowds
  const legGeo = new T.CylinderGeometry(0.036, 0.040, 0.30, 5);
  const bodyGeo = new T.CylinderGeometry(0.085, 0.145, 0.34, 8);
  const headGeo = new T.SphereGeometry(0.105, 8, 6);
  const hairGeo = new T.SphereGeometry(0.112, 8, 6);
  const brimGeo = new T.CylinderGeometry(0.185, 0.195, 0.022, 10);
  const crownGeo = new T.CylinderGeometry(0.105, 0.115, 0.068, 10);
  const ribbonGeo = new T.CylinderGeometry(0.118, 0.118, 0.018, 10);

  const addVisitorTo = (
    parent: T.Group,
    x: number, y: number, z: number, yaw: number,
    outfit: number, hair: number, hasHat = false, seated = false,
  ) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    const legH = seated ? 0.16 : 0.30;
    if (!seated) {
      for (const sx of [-0.05, 0.05]) {
        const leg = new T.Mesh(legGeo, skinMat);
        leg.position.set(sx, 0.15, 0);
        g.add(leg);
      }
    }
    const body = new T.Mesh(bodyGeo, lambert(outfit));
    body.position.y = legH + 0.16;
    const headY = legH + 0.43;
    const head = new T.Mesh(headGeo, skinMat);
    head.position.y = headY;
    const hairMesh = new T.Mesh(hairGeo, lambert(hair));
    hairMesh.scale.set(1, 0.86, 1);
    hairMesh.position.set(0, headY + 0.03, -0.02);
    g.add(body, head, hairMesh);
    if (hasHat) {
      const brim = new T.Mesh(brimGeo, hatMat);
      brim.position.y = headY + 0.085;
      const crown = new T.Mesh(crownGeo, hatMat);
      crown.position.y = headY + 0.125;
      const band = new T.Mesh(ribbonGeo, berryMat);
      band.position.y = headY + 0.102;
      g.add(brim, crown, band);
    }
    parent.add(g);
  };

  // --- 0A. 白天专属热闹海滩/野餐/排球小组（仅正午 day 显示，早晚与夜晚自动收起） ---
  const dayPeakGroup = new T.Group();
  dayPeakGroup.name = "coastal_day_peak_life";
  const { ice, surf, truck } = SHOP_PLAZA;
  const { angle, deckY } = MALIBU_VILLAGE_PIER;
  const pc = cos(angle), ps = sin(angle);
  const pRootApprox = 19.6;
  const pierPos = (u: number, v: number, y: number): P => [(pRootApprox + u) * pc - v * ps, y, (pRootApprox + u) * ps + v * pc];

  // 1) 西坡海景野餐毯 + 编织野餐篮 + 3 位好友 (仅白天出现，夜晚彻底消失！)
  {
    const px = -11.4, pz = 6.2, py = 0.04;
    const pic = new T.Group();
    pic.position.set(px, py, pz);
    pic.rotation.y = 0.24;
    const matA = new T.Mesh(new T.BoxGeometry(1.55, 0.024, 1.35), creamMat);
    matA.position.y = 0.012;
    const matB = new T.Mesh(new T.BoxGeometry(1.32, 0.016, 1.12), lambert(MINT));
    matB.position.y = 0.022;
    const matC = new T.Mesh(new T.BoxGeometry(0.84, 0.012, 0.72), creamMat);
    matC.position.y = 0.028;
    const basket = new T.Mesh(new T.BoxGeometry(0.32, 0.22, 0.24), lambert(0xd8a878));
    basket.position.set(0.05, 0.13, -0.04);
    const fruit = new T.Mesh(new T.SphereGeometry(0.09, 7, 5), lambert(BUTTER));
    fruit.scale.set(1.2, 0.48, 1.2);
    fruit.position.set(-0.24, 0.06, 0.15);
    pic.add(matA, matB, matC, basket, fruit);
    dayPeakGroup.add(pic);
    addVisitorTo(dayPeakGroup, px - 0.52, py + 0.04, pz - 0.22, 1.1, BERRY, 0x4a3532, true, true);
    addVisitorTo(dayPeakGroup, px + 0.48, py + 0.04, pz + 0.18, -1.3, SKY, 0x6f4b3a, false, true);
    addVisitorTo(dayPeakGroup, px - 0.08, py + 0.04, pz + 0.46, Math.PI, LAVENDER, 0x3c2e35, true, true);

    // 别墅西草坪法式格子野餐垫 + 野餐篮 + 遮阳草帽 (仅白天显示!)
    const gx = -8.65, gz = 4.15;
    const ging = new T.Group();
    ging.position.set(gx, 0.036, gz);
    const tileGeo = new T.BoxGeometry(0.31, 0.016, 0.27);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const sq = new T.Mesh(tileGeo, (r + c) % 2 === 0 ? creamMat : lambert(0xecc8d2));
        sq.position.set(-0.48 + c * 0.32, 0.008, -0.42 + r * 0.28);
        ging.add(sq);
      }
    }
    const gBasket = new T.Mesh(new T.BoxGeometry(0.34, 0.22, 0.24), lambert(0xcfa87e));
    gBasket.position.set(0.26, 0.12, -0.16);
    gBasket.rotation.y = 0.22;
    const gHatBrim = new T.Mesh(brimGeo, hatMat);
    gHatBrim.position.set(-0.24, 0.045, 0.18);
    const gHatTop = new T.Mesh(crownGeo, hatMat);
    gHatTop.position.set(-0.24, 0.085, 0.18);
    ging.add(gBasket, gHatBrim, gHatTop);
    dayPeakGroup.add(ging);
  }

  // 2) 南湾沙滩排球玩家 + 排球 + 彩色沙滩球 (仅白天出现)
  {
    const vx = 7.1, vz = 16.4, vy = 0.0;
    const ball = new T.Mesh(new T.SphereGeometry(0.11, 8, 6), lambert(BUTTER));
    ball.position.set(vx + 0.14, vy + 1.38, vz - 0.10);
    dayPeakGroup.add(ball);
    addVisitorTo(dayPeakGroup, vx - 0.55, vy, vz - 0.85, 0.1, SKY, 0x3b2f38, false);
    addVisitorTo(dayPeakGroup, vx + 0.58, vy, vz - 0.72, -0.2, BERRY, 0x6f4b3a, false);
    addVisitorTo(dayPeakGroup, vx - 0.42, vy, vz + 0.82, Math.PI - 0.15, MINT, 0x4d3534, false);
    addVisitorTo(dayPeakGroup, vx + 0.52, vy, vz + 0.78, Math.PI + 0.25, CORAL, 0x7c563a, true);

    for (const [bx, bz, col] of [[2.8, 17.4, BERRY], [-10.8, 13.0, SKY], [11.8, 15.2, BUTTER]] as const) {
      const sb = new T.Mesh(new T.SphereGeometry(0.155, 8, 6), lambert(col));
      sb.position.set(bx, 0.15, bz);
      dayPeakGroup.add(sb);
    }
  }

  // 3) 白天高峰期广场＆沙滩＆花市游客
  addVisitorTo(dayPeakGroup, ice.x + 0.15, 0.05, ice.z - 1.38, -0.3, SKY, 0x3b2f38, false);
  addVisitorTo(dayPeakGroup, truck.x - 0.52, 0.05, truck.z - 1.15, 0.1, MINT, 0x463532, false);
  addVisitorTo(dayPeakGroup, surf.x + 0.20, 0.05, surf.z - 1.25, 0.25, CORAL, 0x3f3234, false);
  addVisitorTo(dayPeakGroup, surf.x + 1.05, 0.05, surf.z - 1.35, -0.4, SKY, 0x7c563a, true);
  addVisitorTo(dayPeakGroup, 1.9, 0.02, 16.9, -0.6, CORAL, 0x4c3733, true);
  addVisitorTo(dayPeakGroup, -9.7, 0.02, 13.7, 0.8, MINT, 0x3c2e35, false);
  addVisitorTo(dayPeakGroup, 15.6, 0.03, 6.2 - 0.48, 0.2, MINT, 0x5d4137, true);
  addVisitorTo(dayPeakGroup, 15.6 + 1.35 - 0.36, 0.17, 6.2 + 1.25 + 0.18, 0.9, LAVENDER, 0x4f3834, true, true);
  addVisitorTo(dayPeakGroup, 15.6 + 1.35 + 0.36, 0.17, 6.2 + 1.25 - 0.14, -1.1, MINT, 0x3b2f38, false, true);

  markNoPick(dayPeakGroup);
  root.add(dayPeakGroup);

  // --- 0B. 清晨/傍晚少量静谧游客（仅 4 人；夜晚完全隐藏！） ---
  const quietVisitorsGroup = new T.Group();
  quietVisitorsGroup.name = "coastal_quiet_hour_visitors";
  addVisitorTo(quietVisitorsGroup, ice.x - 0.55, 0.05, ice.z - 1.25, 0.2, BERRY, 0x5d4137, true);
  const pEnd = pierPos(6.1, -0.25, deckY);
  addVisitorTo(quietVisitorsGroup, pEnd[0], pEnd[1], pEnd[2], angle, BERRY, 0x4f3834, true);
  addVisitorTo(quietVisitorsGroup, 15.6 - 1.55 - 0.36, 0.17, 6.2 + 1.10 + 0.18, 0.9, SKY, 0x4f3834, false, true);
  addVisitorTo(quietVisitorsGroup, 15.6 - 1.55 + 0.36, 0.17, 6.2 + 1.10 - 0.14, -1.1, BUTTER, 0x3b2f38, false, true);
  markNoPick(quietVisitorsGroup);
  root.add(quietVisitorsGroup);

  // --- 1. 盘旋振翅海鸥（夜晚归巢隐藏） ---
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

  // --- 2. 仅保留 1 艘远海东航道悠闲巡航的马卡龙帆船（完全避开主岛、东山丘、码头与灯塔岬角，夜晚返港） ---
  const boatConfigs: readonly {
    cx: number; cz: number; rx: number; rz: number;
    speed: number; phase: number; dir: number;
    hull: number; sailA: number; sailB: number; scale: number;
  }[] = [
    { cx: 34.5, cz: -6.0, rx: 4.5, rz: 14.0, speed: 0.030, phase: 1.1, dir: -1, hull: CREAM, sailA: 0x8cd4f0, sailB: 0xfffaf2, scale: 0.96 },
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

  // --- 3. 停车场交替接力车队：始终有 1 辆车先停在车位里 → 对岸驶来新车入位 → 原车倒出车位跨海离去，6 种马卡龙车色轮换 ---
  const wheelMat = new T.MeshLambertMaterial({ color: 0x3b3540 });
  const glassMat = new T.MeshLambertMaterial({ color: 0xd8f1fb });
  const headLightMat = new T.MeshBasicMaterial({ color: 0xfff3c4 });
  const tailLightMat = new T.MeshBasicMaterial({ color: 0xf47a8e });

  const buildRelayCar = (bay: 0 | 1, sequence: readonly CarStyle[]): RoadCarActor => {
    const initial = sequence[0]!;
    const car = new T.Group();
    const bodyMat = new T.MeshLambertMaterial({ color: initial.body });
    const trimMat = new T.MeshLambertMaterial({ color: initial.trim });
    const driverTorsoMat = new T.MeshLambertMaterial({ color: initial.outfit });

    const body = new T.Mesh(new T.BoxGeometry(0.44, 0.22, 0.94), bodyMat);
    body.position.set(0, 0.19, 0);
    const hood = new T.Mesh(new T.BoxGeometry(0.40, 0.09, 0.30), trimMat);
    hood.position.set(0, 0.30, 0.26);
    const windshield = new T.Mesh(new T.BoxGeometry(0.38, 0.16, 0.04), glassMat);
    windshield.position.set(0, 0.36, 0.12);
    windshield.rotation.x = -0.32;
    car.add(body, hood, windshield);

    const roofMesh = new T.Mesh(new T.BoxGeometry(0.38, 0.18, 0.44), trimMat);
    roofMesh.position.set(0, 0.37, -0.10);
    roofMesh.visible = !initial.convertible;
    car.add(roofMesh);

    const driverGroup = new T.Group();
    const driverTorso = new T.Mesh(new T.CylinderGeometry(0.06, 0.08, 0.18, 7), driverTorsoMat);
    driverTorso.position.set(-0.08, 0.34, -0.04);
    const driverHead = new T.Mesh(new T.SphereGeometry(0.072, 7, 6), skinMat);
    driverHead.position.set(-0.08, 0.48, -0.04);
    const driverHat = new T.Mesh(new T.CylinderGeometry(0.115, 0.125, 0.025, 8), hatMat);
    driverHat.position.set(-0.08, 0.54, -0.04);
    driverGroup.add(driverTorso, driverHead, driverHat);
    driverGroup.visible = initial.convertible;
    car.add(driverGroup);

    for (const wx of [-0.23, 0.23]) {
      for (const wz of [-0.28, 0.28]) {
        const wheel = new T.Mesh(new T.CylinderGeometry(0.095, 0.095, 0.06, 10), wheelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.095, wz);
        car.add(wheel);
      }
    }
    const headLights: T.Mesh[] = [];
    for (const lx of [-0.14, 0.14]) {
      const hl = new T.Mesh(new T.SphereGeometry(0.034, 6, 5), headLightMat);
      hl.position.set(lx, 0.21, 0.47);
      const tl = new T.Mesh(new T.SphereGeometry(0.028, 6, 5), tailLightMat);
      tl.position.set(lx, 0.21, -0.47);
      car.add(hl, tl);
      headLights.push(hl);
    }
    markNoPick(car);
    root.add(car);
    return {
      root: car,
      bay,
      bodyMat,
      driverTorsoMat,
      roofMesh,
      driverGroup,
      headLights,
      sequence,
      activeStyleIdx: 0,
    };
  };

  // Disjoint pastel fleet rotations across Bay 0 and Bay 1 so two simultaneous cars never repeat colors
  const bay0Fleet: readonly CarStyle[] = [
    { body: 0x9ad8cc, trim: CREAM, outfit: BERRY, convertible: false },  // 薄荷奶绿轿跑
    { body: 0x8ccbe6, trim: CREAM, outfit: BUTTER, convertible: true },  // 天空蓝敞篷
    { body: 0xc7b2e6, trim: CREAM, outfit: CORAL, convertible: false },  // 柔和丁香紫轿跑
  ];
  const bay1Fleet: readonly CarStyle[] = [
    { body: 0xf4a8c0, trim: CREAM, outfit: BUTTER, convertible: true },  // 樱花粉敞篷
    { body: 0xf9dd8e, trim: CREAM, outfit: BERRY, convertible: false },  // 奶油柠檬黄轿跑
    { body: 0xf5b89e, trim: CREAM, outfit: SKY, convertible: true },     // 蜜桃珊瑚敞篷
  ];
  const cars: RoadCarActor[] = [
    buildRelayCar(0, bay0Fleet),
    buildRelayCar(1, bay1Fleet),
  ];

  // --- 4. 远海环湾摆渡游船（轨道更开阔，不再贴近别墅码头拥堵） ---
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
  const sCabinLamp = new T.Mesh(new T.SphereGeometry(0.065, 7, 5), headLightMat);
  sCabinLamp.position.set(0, 0.58, -0.05);
  shuttleGroup.add(sHull, sBow, sStripe, sCanopy, sCabinLamp);
  for (const px of [-0.28, 0.28]) {
    for (const pz of [-0.58, 0.36]) {
      const pole = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.48, 5), mastMat);
      pole.position.set(px, 0.42, pz);
      shuttleGroup.add(pole);
    }
  }
  for (const [px, pz, dressHex] of [[-0.14, -0.18, SKY], [0.14, 0.08, LAVENDER]] as const) {
    const pBody = new T.Mesh(new T.CylinderGeometry(0.065, 0.09, 0.22, 7), lambert(dressHex));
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

  // 开阔的南湾/东南/西南纯海面航道（完全避开主岛、西码头、村栈桥、桥墩、摩天轮岛与东北灯塔岬角）
  const shuttleCurve = new T.CatmullRomCurve3(
    [
      new T.Vector3(26.0, WATER_Y + 0.03, 24.0),
      new T.Vector3(12.0, WATER_Y + 0.03, 39.0),
      new T.Vector3(-14.0, WATER_Y + 0.03, 38.0),
      new T.Vector3(-27.0, WATER_Y + 0.03, 23.0),
      new T.Vector3(-14.0, WATER_Y + 0.03, 26.5),
      new T.Vector3(10.0, WATER_Y + 0.03, 27.5),
    ],
    true,
    "catmullrom",
    0.5,
  );
  const shuttle: ShuttleBoatActor = { root: shuttleGroup, curve: shuttleCurve, speed: 0.011, phase: 0.06 };

  // --- 5. 两艘轻划皮划艇（开阔西南/东南海湾，完全远离沙滩与码头，仅白天出现） ---
  const kayaks: KayakActor[] = [];
  const kayakSpecs = [
    { cx: -23.5, cz: 19.5, rx: 2.6, rz: 2.2, speed: 0.10, phase: 0.5, hull: CORAL, vest: CREAM },
    { cx: 26.5, cz: 18.5, rx: 2.4, rz: 2.2, speed: 0.09, phase: 2.9, hull: MINT, vest: BUTTER },
  ] as const;
  for (const k of kayakSpecs) {
    const kg = new T.Group();
    const hull = new T.Mesh(
      new T.CapsuleGeometry(0.15, 0.95, 5, 10),
      lambert(k.hull),
    );
    hull.rotation.x = Math.PI / 2;
    hull.scale.set(1.0, 1.0, 0.52);
    hull.position.y = 0.04;
    const torso = new T.Mesh(new T.CylinderGeometry(0.08, 0.10, 0.28, 7), lambert(k.vest));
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

  // --- 6. 远景灯塔小范围柔和暖光（仅黄昏与夜晚开启） ---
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

  // 分时段切换：白天满活力 → 清晨/黄昏少量静谧游客 → 夜晚零野餐零沙滩人群、只留夜航光影
  root.userData.setCoastalPhase = (phase: "morning" | "day" | "dusk" | "night") => {
    const isDay = phase === "day";
    const isNight = phase === "night";
    const activeBeacon = isNight || phase === "dusk";

    dayPeakGroup.visible = isDay;
    quietVisitorsGroup.visible = !isNight;
    for (const k of kayaks) k.root.visible = isDay;
    for (const b of boats) b.root.visible = !isNight;
    for (const g of gulls) g.root.visible = !isNight;
    sCabinLamp.visible = activeBeacon;

    if (beaconPivot) beaconPivot.visible = activeBeacon;
    beamMat.opacity = isNight ? 0.18 : phase === "dusk" ? 0.10 : 0;
    lanternCoreMat.opacity = isNight ? 0.76 : phase === "dusk" ? 0.50 : 0;
  };

  root.userData.coastalLifeState = { gulls, boats, cars, shuttle, kayaks, beaconPivot } satisfies CoastalLifeState;
  return root;
}

/** 绑定并逐帧推进远景海鸥、帆船、跨海小车、码头摆渡船与小范围灯塔动画。 */
export function bindCoastalLife(root: T.Object3D) {
  const host = root.getObjectByName("malibu_coastal_life_actors");
  const state = host?.userData.coastalLifeState as CoastalLifeState | undefined;
  if (!host || !state) return (_dt: number, _reduced: boolean) => {};

  // Offset initial clock so frame 0 opens with Car 0 already parked in Bay 0
  // while Car 1 is actively crossing the sea bridge toward Bay 1.
  let elapsed = 5.5;
  const sPos = new T.Vector3();
  const sTan = new T.Vector3();

  const smooth01 = (v: number) => {
    const x = Math.max(0, Math.min(1, v));
    return x * x * (3 - 2 * x);
  };
  const shortestAngleDelta = (from: number, to: number) => {
    let d = ((to - from + Math.PI) % tau + tau) % tau - Math.PI;
    if (d < -Math.PI) d += tau;
    return d;
  };

  const applyCarStyle = (car: RoadCarActor, tripIndex: number) => {
    const idx = ((tripIndex % car.sequence.length) + car.sequence.length) % car.sequence.length;
    if (car.activeStyleIdx === idx) return;
    car.activeStyleIdx = idx;
    const style = car.sequence[idx]!;
    car.bodyMat.color.setHex(style.body);
    car.driverTorsoMat.color.setHex(style.outfit);
    car.roofMesh.visible = !style.convertible;
    car.driverGroup.visible = style.convertible;
  };

  const CYCLE = 48.0;

  const apply = (t: number) => {
    for (const gull of state.gulls) {
      if (!gull.root.visible) continue;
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

    for (const boat of state.boats) {
      if (!boat.root.visible) continue;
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

    const localT = ((t % CYCLE) + CYCLE) % CYCLE;
    for (const car of state.cars) {
      // Bay 0: parked [0..13.5], departs [13.5..24.0], swaps at t=24 (u=1), arrives [24.0..35.0], parked [35.0..48.0]
      // Bay 1: arrives [0..11.0], parked [11.0..37.5], departs [37.5..48.0], swaps at t=48 (u=1)
      const tripIdx = car.bay === 0 ? Math.floor((t + 24.0) / CYCLE) : Math.floor(t / CYCLE);
      applyCarStyle(car, tripIdx);

      let mode: "parked" | "arriving" | "departing" = "parked";
      let seg = 0;
      if (car.bay === 0) {
        if (localT >= 13.5 && localT < 24.0) {
          mode = "departing";
          seg = (localT - 13.5) / 10.5;
        } else if (localT >= 24.0 && localT < 35.0) {
          mode = "arriving";
          seg = (localT - 24.0) / 11.0;
        }
      } else {
        if (localT < 11.0) {
          mode = "arriving";
          seg = localT / 11.0;
        } else if (localT >= 37.5) {
          mode = "departing";
          seg = (localT - 37.5) / 10.5;
        }
      }

      car.root.rotation.order = "YXZ";
      if (mode === "parked") {
        const bayPos = PARKING_BAYS[car.bay];
        car.root.position.set(bayPos.x, bayPos.y + 0.02, bayPos.z);
        car.root.rotation.y = 0;
        car.root.rotation.x = 0;
        car.root.scale.setScalar(1);
        for (const hl of car.headLights) hl.visible = false;
      } else if (mode === "arriving") {
        // Gentle deceleration as the car glides into its parking bay (u: 1 -> 0)
        const eased = seg < 0.86 ? (seg / 0.86) * 0.91 : 0.91 + 0.09 * smooth01((seg - 0.86) / 0.14);
        const u = Math.max(0, Math.min(1, 1 - eased));
        const uNext = Math.max(0, u - 0.005);
        const [x0, y0, z0] = coastalBayRoadPoint(car.bay, u, -0.25, 0.02);
        const [x1, y1, z1] = coastalBayRoadPoint(car.bay, uNext, -0.25, 0.02);
        const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
        const horiz = Math.hypot(dx, dz) || 1e-4;
        car.root.position.set(x0, y0, z0);
        car.root.rotation.y = u < 0.006 ? 0 : Math.atan2(dx, dz);
        car.root.rotation.x = -Math.atan2(dy, horiz);
        // Only fade at the far mainland horizon (u > 0.94), never inside the parking lot
        const farFade = u > 0.94 ? Math.max(0.001, (1 - u) / 0.06) : 1;
        car.root.scale.setScalar(farFade);
        for (const hl of car.headLights) hl.visible = true;
      } else {
        // Departing (u: 0 -> 1): smoothly back out of the bay, turn onto the bridge approach, then cruise away
        const u = seg < 0.15
          ? 0.09 * Math.pow(seg / 0.15, 1.55)
          : 0.09 + 0.91 * ((seg - 0.15) / 0.85);
        const uNext = Math.min(1, u + 0.005);
        const [x0, y0, z0] = coastalBayRoadPoint(car.bay, u, 0.25, 0.02);
        const [x1, y1, z1] = coastalBayRoadPoint(car.bay, uNext, 0.25, 0.02);
        const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
        const horiz = Math.hypot(dx, dz) || 1e-4;
        const fwdYaw = Math.atan2(dx, dz);
        let yaw = fwdYaw;
        if (seg < 0.07) {
          // Back straight out of the bay before turning toward the sea bridge
          yaw = 0;
        } else if (seg < 0.17) {
          const turnT = smooth01((seg - 0.07) / 0.10);
          const turnDir = car.bay === 0 ? Math.PI : -Math.PI;
          const midYaw = turnDir * turnT;
          yaw = midYaw + shortestAngleDelta(midYaw, fwdYaw) * turnT;
        }
        car.root.position.set(x0, y0, z0);
        car.root.rotation.y = yaw;
        car.root.rotation.x = seg < 0.12 ? 0 : -Math.atan2(dy, horiz);
        const farFade = u > 0.94 ? Math.max(0.001, (1 - u) / 0.06) : 1;
        car.root.scale.setScalar(farFade);
        for (const hl of car.headLights) hl.visible = true;
      }
    }

    const su = (t * state.shuttle.speed + state.shuttle.phase) % 1;
    state.shuttle.curve.getPointAt(su, sPos);
    state.shuttle.curve.getTangentAt(su, sTan);
    state.shuttle.root.position.set(sPos.x, sPos.y + sin(t * 1.6) * 0.028, sPos.z);
    state.shuttle.root.rotation.y = Math.atan2(sTan.x, sTan.z);
    state.shuttle.root.rotation.z = sin(t * 1.3) * 0.045;

    for (const k of state.kayaks) {
      if (!k.root.visible) continue;
      const a = t * k.speed + k.phase;
      const x = k.cx + cos(a) * k.rx;
      const z = k.cz + sin(a) * k.rz;
      const dx = -sin(a) * k.rx;
      const dz = cos(a) * k.rz;
      k.root.position.set(x, WATER_Y + 0.01 + sin(t * 2.1 + k.phase) * 0.022, z);
      k.root.rotation.y = Math.atan2(dx, dz);
      k.root.rotation.z = sin(t * 2.6 + k.phase) * 0.06;
    }

    if (state.beaconPivot && state.beaconPivot.visible) {
      state.beaconPivot.rotation.y = t * 0.30;
    }
  };

  apply(elapsed);

  return (dt: number, reduced: boolean) => {
    if (reduced || !(dt > 0) || !Number.isFinite(dt)) return;
    for (let p: T.Object3D | null = host; p; p = p.parent) if (!p.visible) return;
    elapsed += Math.min(dt, 0.1);
    apply(elapsed);
  };
}
