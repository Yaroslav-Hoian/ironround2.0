/**
 * Sculpts the body of the figures in the opening film and saves it to src/assets/body.bin,
 * so visitors download a ready shape instead of computing it.
 * Run after changing the shape: node --experimental-strip-types scripts/bake-body.ts
 *
 * Simple volumes are melted together into a single surface, and every point of it
 * is tied to the nearest bones. Joint positions must match src/components/film/body.ts.
 */
import { writeFileSync } from "node:fs";

type V3 = [number, number, number];
type Field = (x: number, y: number, z: number) => number;

/** Angles between the modelled pose and limbs hanging straight down. */
const ARM_REST = 0.7;
const LEG_REST = 0.1;

const along = (from: V3, angle: number, length: number): V3 => [
  from[0] + Math.sin(angle) * length,
  from[1] - Math.cos(angle) * length,
  from[2],
];

const shoulder: V3 = [0.195, 1.42, -0.01];
const elbow = along(shoulder, ARM_REST, 0.29);
const wrist = along(elbow, ARM_REST, 0.25);
const hip: V3 = [0.095, 0.94, 0];
const knee = along(hip, LEG_REST, 0.45);
const ankle = along(knee, LEG_REST, 0.42);

const ellipsoid =
  (c: V3, r: V3): Field =>
  (x, y, z) => {
    const [px, py, pz] = [x - c[0], y - c[1], z - c[2]];
    const k0 = Math.hypot(px / r[0], py / r[1], pz / r[2]);
    const k1 = Math.hypot(px / r[0] ** 2, py / r[1] ** 2, pz / r[2] ** 2);
    return k1 === 0 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
  };

const cone = (a: V3, b: V3, ra: number, rb: number): Field => {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const dd = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return (x, y, z) => {
    const [px, py, pz] = [x - a[0], y - a[1], z - a[2]];
    const t = dd === 0 ? 0 : Math.max(0, Math.min(1, (px * d[0] + py * d[1] + pz * d[2]) / dd));
    return Math.hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - (ra + (rb - ra) * t);
  };
};

const melt =
  (parts: Field[], k: number): Field =>
  (x, y, z) => {
    let d = 10;
    for (const part of parts) {
      const e = part(x, y, z);
      const h = Math.max(k - Math.abs(d - e), 0) / k;
      d = Math.min(d, e) - (h * h * k) / 4;
    }
    return d;
  };

const lerp3 = (a: V3, b: V3, t: number, dz = 0): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t + dz,
];

/** Everything on the left (+x) is mirrored to the right. */
const mirrored =
  (field: Field): Field =>
  (x, y, z) =>
    field(Math.abs(x), y, z);

/** Like Math.max, but the edge between the two is rounded. */
const softMax = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + (h * h * k) / 4;
};

const [foot] = ankle;
const skin = melt(
  [
    // hips, waist, ribs: a wide back over a narrow waist
    ellipsoid([0, 0.98, -0.005], [0.138, 0.105, 0.1]),
    ellipsoid([0, 1.11, 0], [0.112, 0.17, 0.084]),
    ellipsoid([0, 1.29, -0.005], [0.156, 0.165, 0.106]),
    ellipsoid([0.08, 1.35, 0.056], [0.085, 0.06, 0.044]),
    ellipsoid([0.115, 1.3, -0.04], [0.07, 0.13, 0.056]),
    // neck and head
    cone([0, 1.53, -0.025], [0.17, 1.45, -0.015], 0.044, 0.048),
    cone([0, 1.44, -0.012], [0, 1.62, 0.01], 0.06, 0.054),
    ellipsoid([0, 1.712, 0.006], [0.077, 0.104, 0.096]),
    ellipsoid([0, 1.645, 0.042], [0.053, 0.05, 0.054]),
    // arm
    ellipsoid([0.2, 1.412, -0.006], [0.07, 0.08, 0.07]),
    cone(shoulder, elbow, 0.057, 0.043),
    ellipsoid(lerp3(shoulder, elbow, 0.55, 0.016), [0.045, 0.085, 0.043]),
    ellipsoid(lerp3(shoulder, elbow, 0.45, -0.02), [0.044, 0.09, 0.042]),
    cone(elbow, lerp3(elbow, wrist, 0.35), 0.043, 0.047),
    cone(lerp3(elbow, wrist, 0.3), wrist, 0.046, 0.032),
    ellipsoid(lerp3(elbow, wrist, 1.16), [0.036, 0.046, 0.042]),
    // leg
    cone(hip, knee, 0.09, 0.059),
    ellipsoid(lerp3(hip, knee, 0.42, 0.024), [0.076, 0.19, 0.068]),
    ellipsoid([0.075, 0.95, -0.055], [0.085, 0.09, 0.075]),
    cone(knee, ankle, 0.056, 0.042),
    ellipsoid(lerp3(knee, ankle, 0.3, -0.026), [0.051, 0.13, 0.051]),
    // boxing boot: shaft, heel, instep, toe
    cone(ankle, lerp3(ankle, knee, 0.33), 0.047, 0.054),
    ellipsoid([foot, 0.045, -0.035], [0.043, 0.055, 0.055]),
    cone([foot, 0.062, 0.01], [foot + 0.008, 0.04, 0.11], 0.044, 0.04),
    ellipsoid([foot + 0.008, 0.034, 0.12], [0.049, 0.042, 0.066]),
  ],
  0.07,
);
/** The boots get a flat sole. */
const bodyField = mirrored((x, y, z) => softMax(skin(x, y, z), 0.004 - y, 0.016));

const trunks = melt(
  [
    ellipsoid([0, 0.99, -0.005], [0.15, 0.125, 0.118]),
    cone([0.09, 0.95, -0.006], lerp3(hip, knee, 0.75), 0.113, 0.123),
  ],
  0.05,
);
const shortsField = mirrored((x, y, z) =>
  softMax(softMax(trunks(x, y, z), 0.66 - y, 0.045), y - 1.06, 0.03),
);

/* ---------------------- surface from volume (surface nets) ---------------------- */

function surface(field: Field, min: V3, max: V3, step: number) {
  const n = min.map((v, i) => Math.ceil(((max[i] ?? 0) - v) / step) + 1) as V3;
  const [nx, ny, nz] = n;
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const value = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k += 1)
    for (let j = 0; j < ny; j += 1)
      for (let i = 0; i < nx; i += 1)
        value[at(i, j, k)] = field(min[0] + i * step, min[1] + j * step, min[2] + k * step);
  const v = (i: number, j: number, k: number) => value[at(i, j, k)] ?? 1;

  const vertex = new Int32Array(nx * ny * nz).fill(-1);
  const positions: number[] = [];
  const index: number[] = [];
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, (c >> 2) & 1] as V3);

  for (let k = 0; k < nz - 1; k += 1)
    for (let j = 0; j < ny - 1; j += 1)
      for (let i = 0; i < nx - 1; i += 1) {
        const sum = [0, 0, 0];
        let crossings = 0;
        for (let a = 0; a < 8; a += 1)
          for (const bit of [1, 2, 4]) {
            if (a & bit) continue;
            const p = corners[a]!;
            const q = corners[a | bit]!;
            const va = v(i + p[0], j + p[1], k + p[2]);
            const vb = v(i + q[0], j + q[1], k + q[2]);
            if (va < 0 === vb < 0) continue;
            const t = va / (va - vb);
            for (const axis of [0, 1, 2] as const) {
              sum[axis] = (sum[axis] ?? 0) + p[axis] + (q[axis] - p[axis]) * t;
            }
            crossings += 1;
          }
        if (!crossings) continue;
        vertex[at(i, j, k)] = positions.length / 3;
        positions.push(
          min[0] + (i + sum[0]! / crossings) * step,
          min[1] + (j + sum[1]! / crossings) * step,
          min[2] + (k + sum[2]! / crossings) * step,
        );
      }

  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    const [p, q, r, s] = [a, b, c, d].map((cell) => vertex[cell] ?? -1) as [
      number,
      number,
      number,
      number,
    ];
    if (Math.min(p, q, r, s) < 0) return;
    if (flip) index.push(p, r, q, p, s, r);
    else index.push(p, q, r, p, r, s);
  };
  for (let k = 1; k < nz - 1; k += 1)
    for (let j = 1; j < ny - 1; j += 1)
      for (let i = 1; i < nx - 1; i += 1) {
        const inside = v(i, j, k) < 0;
        const here = at(i, j, k);
        const [dx, dy, dz] = [1, nx, nx * ny];
        if (inside !== v(i + 1, j, k) < 0)
          quad(here - dy - dz, here - dz, here, here - dy, !inside);
        if (inside !== v(i, j + 1, k) < 0)
          quad(here - dx - dz, here - dx, here, here - dz, !inside);
        if (inside !== v(i, j, k + 1) < 0)
          quad(here - dx - dy, here - dy, here, here - dx, !inside);
      }

  // Points are moved exactly onto the shape and take their normals from it,
  // so even a coarse net looks perfectly round.
  const normals: number[] = [];
  const e = step / 4;
  for (let i = 0; i < positions.length; i += 3) {
    let [x, y, z] = positions.slice(i, i + 3) as V3;
    let normal: V3 = [0, 1, 0];
    for (let round = 0; round < 3; round += 1) {
      const slope: V3 = [
        field(x + e, y, z) - field(x - e, y, z),
        field(x, y + e, z) - field(x, y - e, z),
        field(x, y, z + e) - field(x, y, z - e),
      ];
      const length = Math.hypot(...slope) || 1;
      normal = [slope[0] / length, slope[1] / length, slope[2] / length];
      if (round === 2) break;
      const off = Math.max(-step / 2, Math.min(step / 2, (field(x, y, z) * 2 * e) / length));
      x -= normal[0] * off;
      y -= normal[1] * off;
      z -= normal[2] * off;
    }
    positions.splice(i, 3, x, y, z);
    normals.push(...normal);
  }
  return { positions, normals, index };
}

/* ---------------------------------- bones --------------------------------- */

/** Last four are joints: a bone there turns half-way, so that bends stay round. */
const limbs: [V3, V3, number][] = [
  [shoulder, elbow, 0.058],
  [elbow, lerp3(elbow, wrist, 1.3), 0.045],
  [hip, knee, 0.09],
  [knee, ankle, 0.055],
  [[foot, 0.05, 0], [foot, 0.04, 0.14], 0.045],
  [shoulder, shoulder, 0.09],
  [elbow, elbow, 0.062],
  [hip, hip, 0.115],
  [knee, knee, 0.078],
]; // prettier-ignore
const flip = ([x, y, z]: V3): V3 => [-x, y, z];
const spine: [V3, V3, number][] = [
  [[0, 0.93, 0], [0, 0.99, 0], 0.15],
  [[0, 1.06, 0], [0, 1.14, 0], 0.13],
  [[0, 1.24, 0], [0, 1.44, 0], 0.17],
  [[0, 1.6, 0], [0, 1.74, 0], 0.09],
]; // prettier-ignore
const segments = [
  ...spine,
  ...limbs,
  ...limbs.map(([a, b, r]): [V3, V3, number] => [flip(a), flip(b), r]),
];
const firstRight = spine.length + limbs.length;

/** Four bones and their pull (0..255) for every point. */
function tieToBones(positions: number[]) {
  const fields = segments.map(([a, b]) => cone(a, b, 0, 0));
  const bones: number[] = [];
  const pulls: number[] = [];
  for (let i = 0; i < positions.length; i += 3) {
    const [x, y, z] = positions.slice(i, i + 3) as V3;
    const near = fields
      .map((field, bone) => ({ bone, d: field(x, y, z) / (segments[bone]?.[2] ?? 1) }))
      // A left limb never pulls on the right one.
      .filter(({ bone }) => bone < spine.length || (bone < firstRight ? x > -0.01 : x < 0.01))
      .sort((a, b) => a.d - b.d)
      .slice(0, 4);
    const closest = near[0]?.d ?? 0;
    const raw = near.map(({ d }) => Math.exp(-4 * (d - closest)));
    const total = raw.reduce((s, w) => s + w, 0);
    const whole = raw.map((w) => Math.round((w / total) * 255));
    whole[0] = 255 - whole.slice(1).reduce((s, w) => s + w, 0);
    for (let n = 0; n < 4; n += 1) {
      bones.push(near[n]?.bone ?? 0);
      pulls.push(whole[n] ?? 0);
    }
  }
  return { bones, pulls };
}

const glove = melt(
  [
    ellipsoid([0, -0.075, 0.008], [0.062, 0.082, 0.068]),
    ellipsoid([0.048, -0.045, 0.035], [0.026, 0.05, 0.028]),
    cone([0, 0.055, 0], [0, -0.02, 0], 0.05, 0.047),
  ],
  0.03,
);
const pad = melt(
  [
    ellipsoid([0, -0.105, -0.036], [0.088, 0.142, 0.038]),
    cone([0, 0.03, 0], [0, -0.05, 0], 0.045, 0.045),
  ],
  0.04,
);
const hand: [V3, V3] = [
  [-0.14, -0.26, -0.12],
  [0.14, 0.14, 0.12],
];

/* ---------------------------------- file ---------------------------------- */

/** Layout is read back by src/components/film/body.ts */
const chunks: Buffer[] = [];
const save = (shape: ReturnType<typeof surface>, skinned: boolean) => {
  const { positions, normals, index } = shape;
  const count = positions.length / 3;
  const pack = (array: { buffer: ArrayBufferLike }) => {
    const bytes = Buffer.from(array.buffer);
    chunks.push(bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4));
  };
  pack(new Uint32Array([count, index.length, skinned ? 1 : 0]));
  pack(new Int16Array(positions.map((v) => Math.round(v * 16384))));
  pack(new Int8Array(normals.map((v) => Math.round(v * 127))));
  pack(new Uint16Array(index));
  if (skinned) {
    const { bones, pulls } = tieToBones(positions);
    pack(new Uint8Array(bones));
    pack(new Uint8Array(pulls));
  }
  console.log(`${count} points, ${index.length / 3} triangles`);
};
save(surface(bodyField, [-0.66, -0.06, -0.2], [0.66, 1.88, 0.24], 0.023), true);
save(surface(shortsField, [-0.34, 0.6, -0.2], [0.34, 1.12, 0.2], 0.023), true);
save(surface(glove, ...hand, 0.016), false);
save(surface(pad, ...hand, 0.016), false);
const file = Buffer.concat(chunks);
writeFileSync(new URL("../src/assets/body.bin", import.meta.url), file);
console.log(`${Math.round(file.length / 1024)} KB`);
