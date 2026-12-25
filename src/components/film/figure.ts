import * as THREE from "three";
import { ARM_REST, BONES, buildBody, LEG_REST, REST } from "@/components/film/body";

/**
 * A pose is a flat list of joint angles, so any two poses can be blended.
 * Figures face +Z. Negative X swings a limb forward.
 */
export type Pose = number[];

// prettier-ignore
export const J = {
  lean: 0, twist: 1, side: 2, head: 3,
  lSx: 4, lSz: 5, lE: 6,
  rSx: 7, rSz: 8, rE: 9,
  lHx: 10, lHz: 11, lK: 12,
  rHx: 13, rHz: 14, rK: 15,
  lift: 16,
} as const;

export const pose = (values: Partial<Record<keyof typeof J, number>>): Pose => {
  const p = new Array<number>(17).fill(0);
  for (const key of Object.keys(values) as (keyof typeof J)[]) p[J[key]] = values[key] ?? 0;
  return p;
};

export const blend = (a: Pose, b: Pose, k: number): Pose =>
  a.map((v, i) => v + ((b[i] ?? 0) - v) * k);

const THIGH = 0.45;
const SHIN = 0.42;

let parts: ReturnType<typeof buildBody> | null = null;

export interface FigureLook {
  body: THREE.Material;
  shorts: THREE.Material;
  hands: THREE.Material;
  pads?: boolean;
}

/** step: how finely the body is sculpted, in metres */
export function prepareFigures(step: number) {
  parts = buildBody(step);
}

const turn = new THREE.Quaternion();
const euler = new THREE.Euler();
const Z = new THREE.Vector3(0, 0, 1);

export class Figure {
  readonly root = new THREE.Group();
  private readonly bones = new Map<string, THREE.Bone>();
  private readonly rest: Record<string, THREE.Quaternion> = {};

  constructor(look: FigureLook, scale = 1) {
    parts ??= buildBody(0.024);
    const joints: Record<string, [parent: string | null, x: number, y: number, z: number]> = {
      hips: [null, 0, 0.94, 0],
      spine: ["hips", 0, 1.02, 0],
      chest: ["spine", 0, 1.18, 0],
      head: ["chest", 0, 1.56, 0],
    };
    for (const [name, sign] of [
      ["L", 1],
      ["R", -1],
    ] as const) {
      const put = (joint: string, parent: string, at: readonly number[]) => {
        joints[joint + name] = [parent, (at[0] ?? 0) * sign, at[1] ?? 0, at[2] ?? 0];
      };
      put("shoulder", "chest", REST.shoulder);
      put("elbow", `shoulder${name}`, REST.elbow);
      put("hip", "hips", REST.hip);
      put("knee", `hip${name}`, REST.knee);
      put("ankle", `knee${name}`, REST.ankle);
      this.rest[`arm${name}`] = new THREE.Quaternion().setFromAxisAngle(Z, ARM_REST * sign);
      this.rest[`leg${name}`] = new THREE.Quaternion().setFromAxisAngle(Z, LEG_REST * sign);
    }

    const ordered = BONES.map((name) => {
      const bone = new THREE.Bone();
      const [parent, x, y, z] = joints[name]!;
      const [, px, py, pz] = parent ? joints[parent]! : [null, 0, 0, 0];
      bone.position.set(x - px, y - py, z - pz);
      (parent ? this.bones.get(parent)! : this.root).add(bone);
      this.bones.set(name, bone);
      return bone;
    });
    this.root.updateMatrixWorld(true);
    const skeleton = new THREE.Skeleton(ordered);

    for (const [geometry, material] of [
      [parts.body, look.body],
      [parts.shorts, look.shorts],
    ] as const) {
      const mesh = new THREE.SkinnedMesh(geometry, material);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      this.root.add(mesh);
      mesh.bind(skeleton, new THREE.Matrix4());
    }

    for (const [name, sign] of [
      ["L", 1],
      ["R", -1],
    ] as const) {
      const hand = new THREE.Mesh(look.pads ? parts.pad : parts.glove, look.hands);
      hand.castShadow = true;
      hand.position.set(
        (REST.wrist[0] - REST.elbow[0]) * sign,
        REST.wrist[1] - REST.elbow[1],
        REST.wrist[2] - REST.elbow[2],
      );
      hand.quaternion.copy(this.rest[`arm${name}`]!);
      if (look.pads) hand.scale.setScalar(1.12);
      this.bones.get(`elbow${name}`)!.add(hand);
    }
    this.root.scale.setScalar(scale);
  }

  /** Turns a joint as if the limb hung straight down, whatever pose it was modelled in. */
  private bend(joint: string, limb: string, x: number, z: number, first: boolean) {
    const rest = this.rest[limb]!;
    const bone = this.bones.get(joint)!;
    turn.setFromEuler(euler.set(x, 0, z));
    if (first) bone.quaternion.copy(turn);
    else bone.quaternion.copy(rest).multiply(turn);
    bone.quaternion.multiply(turn.copy(rest).invert());
  }

  set(p: Pose) {
    const at = (key: keyof typeof J) => p[J[key]] ?? 0;
    const half = [at("lean") / 2, at("twist") / 2, at("side") / 2] as const;
    this.bones.get("spine")!.rotation.set(...half);
    this.bones.get("chest")!.rotation.set(...half);
    this.bones.get("head")!.rotation.set(at("head"), -at("twist") * 0.7, 0);
    this.bend("shoulderL", "armL", at("lSx"), at("lSz"), true);
    this.bend("shoulderR", "armR", at("rSx"), at("rSz"), true);
    this.bend("elbowL", "armL", at("lE"), 0, false);
    this.bend("elbowR", "armR", at("rE"), 0, false);

    let reach = 0;
    const leg = (side: "L" | "R", x: number, z: number, k: number) => {
      this.bend(`hip${side}`, `leg${side}`, x, z, true);
      this.bend(`knee${side}`, `leg${side}`, k, 0, false);
      const flat = Math.max(-0.7, Math.min(0.7, -(x + k)));
      this.bend(`ankle${side}`, `leg${side}`, flat, 0, false);
      reach = Math.max(reach, (THIGH * Math.cos(x) + SHIN * Math.cos(x + k)) * Math.cos(z));
    };
    leg("L", at("lHx"), at("lHz"), at("lK"));
    leg("R", at("rHx"), at("rHz"), at("rK"));
    // Whichever foot is lower stands on the floor.
    this.bones.get("hips")!.position.y = reach + 0.075 + at("lift");
  }
}

/* ------------------------------- movements ------------------------------- */

const GUARD = pose({
  lean: 0.2, twist: -0.35, head: 0.12,
  lSx: -0.85, lSz: 0.12, lE: -2.05,
  rSx: -0.6, rSz: -0.14, rE: -2.3,
  lHx: -0.42, lHz: 0.1, lK: 0.42,
  rHx: 0.2, rHz: -0.12, rK: 0.42,
}); // prettier-ignore

const JAB = [...GUARD];
JAB[J.twist] = -0.8;
JAB[J.lSx] = -1.62;
JAB[J.lE] = -0.04;

const CROSS = [...GUARD];
CROSS[J.twist] = 0.55;
CROSS[J.lean] = 0.3;
CROSS[J.rSx] = -1.62;
CROSS[J.rE] = -0.04;
CROSS[J.rHx] = 0.38;
CROSS[J.rK] = 0.3;

const HOOK = [...GUARD];
HOOK[J.twist] = 0.5;
HOOK[J.lSx] = -1.35;
HOOK[J.lSz] = 0.75;
HOOK[J.lE] = -1.45;

const snap = (x: number) => (x < 0 || x > 1 ? 0 : Math.sin(Math.PI * Math.pow(x, 0.6)));

export interface Beat {
  pose: Pose;
  /** 0 at rest, 1 at full extension */
  hit: number;
}

/** Jab, cross, hook, breathe. */
export function boxing(t: number): Beat {
  const loop = ((t % 2.6) + 2.6) % 2.6;
  const jab = snap((loop - 0.1) / 0.36);
  const cross = snap((loop - 0.5) / 0.4);
  const hook = snap((loop - 0.98) / 0.44);
  const jab2 = snap((loop - 1.8) / 0.36);
  let p = blend(GUARD, JAB, Math.max(jab, jab2));
  p = blend(p, CROSS, cross);
  p = blend(p, HOOK, hook);
  const bob = Math.sin(t * 7.2);
  p[J.lK] = (p[J.lK] ?? 0) + bob * 0.06;
  p[J.rK] = (p[J.rK] ?? 0) + bob * 0.06;
  p[J.side] = Math.sin(t * 2.4) * 0.05;
  return { pose: p, hit: Math.max(jab, cross, hook, jab2) };
}

/** Coach catching punches on the pads. */
export function padWork(t: number): Pose {
  const { hit } = boxing(t);
  const give = hit * 0.14;
  const p = pose({
    lean: 0.1, twist: Math.sin(t * 2.4) * 0.12, head: 0.08,
    lSx: -0.85 + give, lSz: 0.1, lE: -1.45 - give,
    rSx: -0.85 + give, rSz: -0.1, rE: -1.45 - give,
    lHx: -0.32, lHz: 0.12, lK: 0.36,
    rHx: 0.2, rHz: -0.14, rK: 0.36,
  }); // prettier-ignore
  return p;
}

export function walking(phase: number): Pose {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  return pose({
    lean: 0.1, twist: s * 0.14, head: 0.16,
    lSx: s * 0.42 - 0.1, lSz: 0.12, lE: -0.7,
    rSx: -s * 0.42 - 0.1, rSz: -0.12, rE: -0.7,
    lHx: -s * 0.5, lK: 0.12 + Math.max(0, c) * 0.75,
    rHx: s * 0.5, rK: 0.12 + Math.max(0, -c) * 0.75,
  }); // prettier-ignore
}

export const STEP_UP = pose({
  lean: 0.38, head: -0.1,
  lSx: -0.9, lSz: 0.2, lE: -0.7, rSx: 0.3, rSz: -0.2, rE: -0.9,
  lHx: -1.25, lK: 1.25, rHx: 0.08, rK: 0.1,
}); // prettier-ignore

/** Folded between the ropes: chest low, one leg through first. */
export const THROUGH_ROPES = pose({
  lean: 1.15, twist: 0.25, head: -0.5,
  lSx: -1.5, lSz: 0.4, lE: -0.4, rSx: -1.3, rSz: -0.5, rE: -0.6,
  lHx: -0.95, lHz: 0.15, lK: 0.95, rHx: 0.25, rHz: -0.15, rK: 0.75,
}); // prettier-ignore

export const VICTORY = pose({
  lean: -0.08, head: -0.12,
  lSx: -2.95, lSz: 0.22, lE: -0.12, rSx: -0.15, rSz: -0.2, rE: -0.35,
  lHz: 0.16, lK: 0.04, rHz: -0.16, rK: 0.04,
}); // prettier-ignore

/** Coach lifting the fighter's hand. */
export const RAISING = pose({
  lean: -0.04, head: -0.05,
  rSx: -2.9, rSz: -0.2, rE: -0.15, lSx: -0.05, lSz: 0.14, lE: -0.2,
  lHz: 0.13, rHz: -0.13,
}); // prettier-ignore

export function cheering(t: number): Pose {
  const k = Math.sin(t * 6);
  return pose({
    lean: -0.05, head: -0.15,
    lSx: -2.7 + k * 0.18, lSz: 0.3, lE: -0.4, rSx: -2.7 - k * 0.18, rSz: -0.3, rE: -0.4,
    lHz: 0.12, rHz: -0.12, lift: Math.max(0, k) * 0.06,
  }); // prettier-ignore
}

export function jumpingJack(t: number): Pose {
  const k = (1 - Math.cos(t * 6.4)) / 2;
  return pose({
    lSx: -0.1, lSz: 0.15 + k * 2.6, lE: -0.25, rSx: -0.1, rSz: -0.15 - k * 2.6, rE: -0.25,
    lHz: 0.04 + k * 0.42, lK: 0.08, rHz: -0.04 - k * 0.42, rK: 0.08,
    lift: Math.abs(Math.sin(t * 6.4)) * 0.09,
  }); // prettier-ignore
}

export function skipping(t: number): Pose {
  const up = Math.abs(Math.sin(t * 6.8));
  return pose({
    lean: 0.05,
    lSx: 0.05, lSz: 0.3, lE: -1.2, rSx: 0.05, rSz: -0.3, rE: -1.2,
    lHx: -0.18, lK: 0.36, rHx: -0.08, rK: 0.42, lift: up * 0.12,
  }); // prettier-ignore
}

export function squatting(t: number): Pose {
  const k = (1 - Math.cos(t * 2.6)) / 2;
  return pose({
    lean: 0.12 + k * 0.5, head: -k * 0.3,
    lSx: -0.5 - k, lSz: 0.1, lE: -1.5 + k * 0.4, rSx: -0.5 - k, rSz: -0.1, rE: -1.5 + k * 0.4,
    lHx: -k * 1.35, lHz: 0.2, lK: 0.05 + k * 1.75, rHx: -k * 1.35, rHz: -0.2, rK: 0.05 + k * 1.75,
  }); // prettier-ignore
}
