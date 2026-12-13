import * as T from "three";
import type { PaintBatch } from "./malibu";

type P = [number, number, number];
const { sin, cos, PI } = Math;
const stone = 0xf4eadb, stoneShade = 0xe3d6c4, trim = 0xfffaf0, milk = 0xfffaf2;
const roadAsphalt = 0xe8ded0;

/**
 * Re-anchored coastal sea bridge:
 *  - t = 0 starts cleanly on DRY island land at (-7.35, 0.05, -13.30) (inside shore r = 16.45)
 *  - t = 1 lands cleanly on DRY far-shore hillside at (-24.0, 0.58, -77.5)
 */
export function bridgePoint(t: number, offset = 0, lift = 0): P {
  const dz = 64.2;
  const dx = -5.2 * PI * cos(PI * t) - 16.65;
  const k = offset / Math.hypot(dx, dz);
  return [
    -7.35 - 5.2 * sin(PI * t) - 16.65 * t + k * dz,
    0.05 + 0.53 * t + 1.52 * sin(PI * t) ** 1.45 + lift,
    -13.30 - dz * t + k * dx,
  ];
}

/** Smooth dry-land island approach connecting north-west courtyard road (-5.2, -7.6) to bridgehead (-7.35, -13.30). */
function approachPoint(s: number, offset = 0, lift = 0): P {
  // Cubic Hermite matching bridgePoint(0) position (-7.35, 0.05, -13.30) and tangent (-32.98, -64.2) scaled
  const p0x = -5.20, p0z = -7.60;
  const p1x = -7.35, p1z = -13.30;
  const t0x = -1.60, t0z = -5.60;
  const t1x = -2.85, t1z = -5.55;
  const s2 = s * s, s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;
  const x = h00 * p0x + h10 * t0x + h01 * p1x + h11 * t1x;
  const z = h00 * p0z + h10 * t0z + h01 * p1z + h11 * t1z;
  const dh00 = 6 * s2 - 6 * s;
  const dh10 = 3 * s2 - 4 * s + 1;
  const dh01 = -6 * s2 + 6 * s;
  const dh11 = 3 * s2 - 2 * s;
  const dx = dh00 * p0x + dh10 * t0x + dh01 * p1x + dh11 * t1x;
  const dz = -(dh00 * p0z + dh10 * t0z + dh01 * p1z + dh11 * t1z); // positive toward -z
  const k = offset / Math.hypot(dx, dz);
  return [x + k * dz, 0.04 + 0.01 * s + lift, z + k * dx];
}

/** Continuous road curve for vehicles: u in [0, 0.14] island approach, [0.14, 0.92] sea bridge, [0.92, 1] far-shore hill road. */
export function coastalRoadPoint(u: number, offset = 0, lift = 0): P {
  const clamped = Math.max(0, Math.min(1, u));
  if (clamped < 0.14) {
    return approachPoint(clamped / 0.14, offset, lift);
  }
  if (clamped <= 0.92) {
    return bridgePoint((clamped - 0.14) / 0.78, offset, lift);
  }
  // Short uphill extension from bridgePoint(1) into the far coastal hillside tunnel
  const r = (clamped - 0.92) / 0.08;
  const [bx, by, bz] = bridgePoint(1, offset, lift);
  return [bx - 0.95 * r, by + 0.24 * r, bz - 4.4 * r];
}

export function addSeaBridge(land: PaintBatch, night: PaintBatch) {
  const outer = 0.58, edge = 0.52;

  // 1. Dry-land paved island approach road from NW garden edge into the bridgehead
  const appSegs = 8;
  const apt = (i: number, x = 0, y = 0) => approachPoint(i / appSegs, x, y);
  for (let i = 0; i < appSegs; i++) {
    const n = i + 1;
    land.quad(apt(i, -outer), apt(i, outer), apt(n, outer), apt(n, -outer), roadAsphalt);
    // Crisp low stone curbs along both sides of the dry-land road
    for (const side of [-1, 1]) {
      const a = side === 1 ? i : n, b = side === 1 ? n : i;
      land.quad(apt(a, side * outer, 0.04), apt(a, side * outer, -0.05), apt(b, side * outer, -0.05), apt(b, side * outer, 0.04), trim);
      land.quad(apt(a, side * (outer + 0.08), 0.04), apt(a, side * outer, 0.04), apt(b, side * outer, 0.04), apt(b, side * (outer + 0.08), 0.04), stone);
    }
    if (i === 3) {
      for (const side of [-1, 1]) {
        const postBase = apt(i, side * (outer + 0.14), 0.02);
        const postTop = apt(i, side * (outer + 0.14), 0.72);
        land.tube(postBase, postTop, 0.036, 0.026, trim, 5, true);
        night.geo(new T.OctahedronGeometry(0.085).translate(postTop[0], postTop[1] + 0.06, postTop[2]), 0xffe4aa);
      }
    }
  }

  // 2. Main arched sea bridge spanning dry shore to dry far coast
  const segments = 46;
  const pt = (i: number, x = 0, y = 0) => bridgePoint(i / segments, x, y);

  // Grounded stone bridgehead abutment at near dry shore (t = 0)
  const [ax, ay, az] = pt(0);
  land.box(ax, ay - 0.02, az, 1.56, 0.24, 1.15, stoneShade, 0.44);
  for (const side of [-1, 1]) {
    const [px, py, pz] = pt(0, side * 0.68, 0);
    land.box(px, py + 0.28, pz, 0.24, 0.56, 0.24, stone, 0.44);
    night.geo(new T.OctahedronGeometry(0.105).translate(px, py + 0.64, pz), 0xffe2a8);
  }

  for (let i = 0; i < segments; i++) {
    const n = i + 1;
    land.quad(pt(i, -outer), pt(i, outer), pt(n, outer), pt(n, -outer), stone);
    land.quad(pt(i, outer, -0.18), pt(i, -outer, -0.18), pt(n, -outer, -0.18), pt(n, outer, -0.18), stoneShade);
    for (const side of [-1, 1]) {
      const a = side === 1 ? i : n, b = side === 1 ? n : i;
      land.quad(pt(a, side * outer), pt(a, side * outer, -0.18), pt(b, side * outer, -0.18), pt(b, side * outer), trim);
      const rail = (j: number) => pt(j, side * edge, 0.40);
      land.tube(rail(i), rail(n), 0.034, 0.034, trim, 4, true);
      land.tube(pt(i, side * edge), rail(i), 0.024, 0.022, stone, 3, true);
      if (i % 5 === 2 && i < segments - 1) {
        const lamp = pt(i, side * edge, 0.48);
        land.tube(rail(i), lamp, 0.046, 0.052, trim, 4, true);
        night.geo(new T.OctahedronGeometry(0.092).translate(...lamp), 0xffe4aa);
      }
    }
    // Graceful French stone multi-arch piers with flared voussoir shoulders (skip first/last on dry land)
    if (i >= 3 && i <= segments - 3 && i % 5 === 3) {
      const [x, y, z] = pt(i);
      if (y <= 0.24) land.tube([x, -0.32, z], [x, y - 0.15, z], 0.17, 0.22, stoneShade, 6, true);
      else {
        land.tube([x, -0.32, z], [x, y - 0.34, z], 0.20, 0.14, stoneShade, 6, true);
        land.tube([x, y - 0.34, z], [x, y - 0.15, z], 0.14, 0.46, stone, 6, true);
      }
    }
  }

  for (const side of [-1, 1]) {
    land.tube(pt(segments, side * edge), pt(segments, side * edge, 0.40), 0.024, 0.022, stone, 3, true);
  }

  // 3. Far-shore grounded stone abutment, hillside road continuation & coastal stone archway portal
  const [fx, fy, fz] = pt(segments);
  land.box(fx - 0.35, fy - 0.06, fz - 1.6, 1.56, 0.34, 3.6, stoneShade, 0.20);
  land.box(fx - 0.35, fy + 0.12, fz - 1.6, 1.24, 0.08, 3.6, roadAsphalt, 0.20);
  for (const side of [-1, 1]) {
    const [px, py, pz] = pt(segments, side * 0.68, 0);
    land.box(px, py + 0.30, pz, 0.26, 0.62, 0.26, stone, 0.20);
    night.geo(new T.OctahedronGeometry(0.11).translate(px, py + 0.68, pz), 0xffe2a8);
  }
  // Coastal hillside tunnel portal so cars disappear naturally into the mainland coast
  const portalX = fx - 0.72, portalY = fy + 0.18, portalZ = fz - 3.35;
  land.box(portalX - 0.72, portalY + 0.48, portalZ, 0.32, 0.96, 0.56, stone, 0.20);
  land.box(portalX + 0.72, portalY + 0.48, portalZ, 0.32, 0.96, 0.56, stone, 0.20);
  land.box(portalX, portalY + 1.02, portalZ, 1.82, 0.28, 0.64, trim, 0.20);
  land.box(portalX, portalY + 0.44, portalZ - 0.22, 1.12, 0.86, 0.16, 0x5c6d82, 0.20);

  // One small double-sided white sail and jib in the northwest bay.
  const p = (u: number, y: number, v = 0): P => [-5.45 + u * 0.966 - v * 0.259, y, -39 + u * 0.259 + v * 0.966];
  land.tube(p(-0.095, 0.03), p(-0.095, 2.13), 0.019, 0.011, milk, 4, true);
  for (const side of [-1, 1]) {
    const sail = [p(-0.095, side > 0 ? 2.07 : 1.74), p(-0.095, 0.235), p(side * 0.86, 0.28, 0.07)] as const;
    land.tri(...sail, milk);
    land.tri(sail[0], sail[2], sail[1], milk);
    const q = (x: number, y: number, w: number) => p(side * x, y, side * w);
    land.quad(q(-0.97, 0.098, 0.25), q(-0.78, -0.207, 0.14), q(0.78, -0.207, 0.14), q(0.97, 0.098, 0.25), milk);
    land.quad(q(0.97, 0.098, 0.25), q(0.78, -0.207, 0.14), q(0.78, -0.207, -0.14), q(0.97, 0.098, -0.25), milk);
  }
  land.quad(p(-0.97, 0.098, 0.25), p(0.97, 0.098, 0.25), p(0.97, 0.098, -0.25), p(-0.97, 0.098, -0.25), milk);
}

// Soft blue-grey silhouette at the landing. Only a low narrow strip of
// coast, with submerged edges all round, in the existing ridge haze batch.
export function addLanding(earth: PaintBatch) {
  const profile = (x: number, d: number): P => {
    const end = Math.max(0, 1 - ((x + 18) / 48) ** 2);
    const z = -86.7 + 13 * end * d + 2.6 * sin(x * 0.22);
    const h = 1.05 + 1.23 * Math.exp(-(((x + 32) / 8) ** 2))
      + 0.95 * Math.exp(-(((x + 16) / 7) ** 2)) + 1.27 * Math.exp(-(((x - 1) / 10) ** 2));
    return [x, -0.25 + h * end * (1 - d * d) ** 2, z];
  };
  const tint = ([, y]: P) => new T.Color(0x99c0d8).lerp(new T.Color(0xb7dbeb), Math.max(0, y * 0.46));
  for (let i = 0; i < 27; i++) for (let j = 0; j < 5; j++) {
    const x = -66 + 96 * i / 27, u = x + 96 / 27, v = 1 - j * 0.4, w = 1 - (j + 1) * 0.4;
    const a = profile(x, v), b = profile(u, v), c = profile(u, w), d = profile(x, w);
    if (i === 0) earth.tri(a, b, c, tint(a), tint(b), tint(c));
    else if (i === 26) earth.tri(a, c, d, tint(a), tint(c), tint(d));
    else earth.quad(a, b, c, d, tint(a), tint(b), tint(c), tint(d));
  }
}
