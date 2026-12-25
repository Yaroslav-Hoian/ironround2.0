import * as THREE from "three";

/**
 * Builds one seamless athletic body: simple volumes are melted together into a
 * single surface, and every point of it is tied to the nearest bones.
 * No model files are downloaded.
 */

type V3 = [number, number, number];
type Field = (x: number, y: number, z: number) => number;

/** Angles between the modelled pose and limbs hanging straight down. */
export const ARM_REST = 0.7;
export const LEG_REST = 0.1;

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

export const REST = { shoulder, elbow, wrist, hip, knee, ankle };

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
    const t = Math.max(0, Math.min(1, (px * d[0] + py * d[1] + pz * d[2]) / dd));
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

const bodyField = mirrored(
  melt(
    [
      ellipsoid([0, 0.98, -0.005], [0.155, 0.11, 0.105]),
      ellipsoid([0, 1.11, 0.005], [0.132, 0.14, 0.09]),
      ellipsoid([0, 1.29, -0.005], [0.158, 0.17, 0.108]),
      ellipsoid([0.075, 1.355, 0.06], [0.088, 0.062, 0.05]),
      ellipsoid([0.11, 1.3, -0.045], [0.078, 0.14, 0.062]),
      cone([0, 1.5, -0.03], [0.15, 1.44, -0.02], 0.055, 0.05),
      cone([0, 1.44, -0.015], [0, 1.6, 0.012], 0.064, 0.056),
      ellipsoid([0, 1.7, 0.012], [0.074, 0.1, 0.094]),
      ellipsoid([0, 1.638, 0.048], [0.05, 0.05, 0.055]),
      ellipsoid([0, 1.735, -0.008], [0.083, 0.078, 0.098]),
      ellipsoid([0, 1.678, 0.112], [0.011, 0.02, 0.016]),
      ellipsoid([0.081, 1.69, -0.008], [0.013, 0.03, 0.019]),
      ellipsoid([0.196, 1.415, -0.005], [0.066, 0.072, 0.066]),
      cone(shoulder, elbow, 0.055, 0.041),
      ellipsoid(lerp3(shoulder, elbow, 0.55, 0.018), [0.044, 0.07, 0.042]),
      ellipsoid(lerp3(shoulder, elbow, 0.45, -0.022), [0.042, 0.08, 0.04]),
      cone(lerp3(elbow, wrist, 0.05), lerp3(elbow, wrist, 0.35), 0.042, 0.046),
      cone(lerp3(elbow, wrist, 0.3), wrist, 0.045, 0.03),
      ellipsoid(lerp3(elbow, wrist, 1.16), [0.036, 0.046, 0.042]),
      cone(hip, knee, 0.088, 0.056),
      ellipsoid(lerp3(hip, knee, 0.42, 0.025), [0.072, 0.17, 0.066]),
      ellipsoid([0.075, 0.95, -0.055], [0.085, 0.085, 0.075]),
      cone(knee, ankle, 0.053, 0.036),
      ellipsoid(lerp3(knee, ankle, 0.3, -0.026), [0.05, 0.115, 0.05]),
      cone([ankle[0], 0.05, -0.045], [ankle[0] + 0.012, 0.035, 0.15], 0.043, 0.034),
    ],
    0.045,
  ),
);

const shortsField = mirrored((x, y, z) => {
  const cloth = Math.min(
    ellipsoid([0, 0.99, -0.005], [0.172, 0.115, 0.128])(x, y, z),
    cone([0.09, 0.95, -0.008], lerp3(hip, knee, 0.72), 0.118, 0.132)(x, y, z),
  );
  return Math.max(cloth, 0.655 - y, y - 1.06);
});

/** A loose T-shirt that hangs over the shorts, with a round neck and short sleeves. */
const shirtVolume = melt(
  [
    ellipsoid([0, 0.9, 0], [0.235, 0.26, 0.17]),
    ellipsoid([0, 1.1, 0.002], [0.184, 0.18, 0.138]),
    ellipsoid([0, 1.28, 0], [0.188, 0.19, 0.138]),
    ellipsoid([0.075, 1.35, 0.05], [0.1, 0.08, 0.07]),
    ellipsoid([0.1, 1.3, -0.045], [0.098, 0.16, 0.084]),
    cone([0, 1.462, -0.026], [0.15, 1.436, -0.015], 0.07, 0.066),
    ellipsoid([0.197, 1.42, -0.005], [0.078, 0.082, 0.08]),
    cone(shoulder, lerp3(shoulder, elbow, 0.68), 0.068, 0.073),
  ],
  0.06,
);
const shirtField = mirrored((x, y, z) => Math.max(shirtVolume(x, y, z), 0.875 - y));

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

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/* ---------------------------------- bones --------------------------------- */

/** Order matters: Figure creates its bones in the same order. */
export const BONES = [
  "hips",
  "spine",
  "chest",
  "head",
  "shoulderL",
  "elbowL",
  "hipL",
  "kneeL",
  "ankleL",
  "shoulderR",
  "elbowR",
  "hipR",
  "kneeR",
  "ankleR",
] as const;

const limbs: [V3, V3, number][] = [
  [shoulder, elbow, 0.058],
  [elbow, lerp3(elbow, wrist, 1.3), 0.045],
  [hip, knee, 0.09],
  [knee, ankle, 0.055],
  [[ankle[0], 0.05, 0], [ankle[0], 0.04, 0.14], 0.045],
];
const flip = ([x, y, z]: V3): V3 => [-x, y, z];
const segments: [V3, V3, number][] = [
  [[0, 0.93, 0], [0, 0.99, 0], 0.15],
  [[0, 1.06, 0], [0, 1.14, 0], 0.13],
  [[0, 1.24, 0], [0, 1.44, 0], 0.17],
  [[0, 1.6, 0], [0, 1.74, 0], 0.09],
  ...limbs,
  ...limbs.map(([a, b, r]): [V3, V3, number] => [flip(a), flip(b), r]),
]; // prettier-ignore

function tieToBones(geometry: THREE.BufferGeometry) {
  const position = geometry.getAttribute("position");
  const fields = segments.map(([a, b]) => cone(a, b, 0, 0));
  const skinIndex: number[] = [];
  const skinWeight: number[] = [];
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const near = fields
      .map((field, bone) => ({ bone, d: field(x, y, z) / (segments[bone]?.[2] ?? 1) }))
      // A left limb never pulls on the right one.
      .filter(({ bone }) => bone < 4 || (bone < 9 ? x > -0.01 : x < 0.01))
      .sort((a, b) => a.d - b.d)
      .slice(0, 4);
    const closest = near[0]?.d ?? 0;
    const raw = near.map(({ d }) => Math.exp(-5 * (d - closest)));
    const total = raw.reduce((s, w) => s + w, 0);
    for (let n = 0; n < 4; n += 1) {
      skinIndex.push(near[n]?.bone ?? 0);
      skinWeight.push((raw[n] ?? 0) / total);
    }
  }
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIndex, 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(skinWeight, 4));
  return geometry;
}

export function buildBody(step: number) {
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
      ellipsoid([0, -0.1, -0.035], [0.1, 0.125, 0.04]),
      cone([0, 0.03, 0], [0, -0.05, 0], 0.045, 0.045),
    ],
    0.04,
  );
  const hand: [V3, V3] = [
    [-0.14, -0.26, -0.12],
    [0.14, 0.14, 0.12],
  ];
  return {
    body: tieToBones(surface(bodyField, [-0.66, -0.06, -0.2], [0.66, 1.88, 0.24], step)),
    shorts: tieToBones(surface(shortsField, [-0.34, 0.6, -0.2], [0.34, 1.12, 0.2], step)),
    shirt: tieToBones(surface(shirtField, [-0.46, 0.83, -0.22], [0.46, 1.6, 0.22], step)),
    glove: surface(glove, ...hand, 0.016),
    pad: surface(pad, ...hand, 0.016),
  };
}
