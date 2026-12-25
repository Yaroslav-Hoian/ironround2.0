import * as THREE from "three";
import { ARM_REST, BONES, LEG_REST, REST, type BodyParts } from "@/components/film/body";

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

export interface FigureLook {
  body: THREE.Material;
  shorts: THREE.Material;
  /** Without gloves the fists stay bare. */
  hands?: THREE.Material;
  pads?: boolean;
}

/** 0→1 that starts and stops without any jerk. */
const soft = (x: number) => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * k * (k * (k * 6 - 15) + 10);
};

const turn = new THREE.Quaternion();
const euler = new THREE.Euler();
const Z = new THREE.Vector3(0, 0, 1);
/** The larger of the two, without a jerk when they swap. */
const larger = (a: number, b: number) => (a + b + Math.hypot(a - b, 0.03)) / 2;

export class Figure {
  readonly root = new THREE.Group();
  private readonly bones = new Map<string, THREE.Bone>();
  private readonly rest: Record<string, THREE.Quaternion> = {};
  /** Focus mitts, which the coach keeps upright whatever the arms do. */
  private readonly mitts: Partial<Record<"L" | "R", THREE.Object3D>> = {};

  constructor(parts: BodyParts, look: FigureLook, scale = 1) {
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
      for (const joint of ["shoulder", "elbow", "hip", "knee"]) {
        joints[`${joint}Half${name}`] = joints[joint + name]!;
      }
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
      mesh.frustumCulled = false;
      this.root.add(mesh);
      mesh.bind(skeleton, new THREE.Matrix4());
    }

    for (const [name, sign] of [
      ["L", 1],
      ["R", -1],
    ] as const) {
      if (!look.hands) break;
      const hand = new THREE.Mesh(look.pads ? parts.pad : parts.glove, look.hands);
      hand.position.set(
        (REST.wrist[0] - REST.elbow[0]) * sign,
        REST.wrist[1] - REST.elbow[1],
        REST.wrist[2] - REST.elbow[2],
      );
      hand.quaternion.copy(this.rest[`arm${name}`]!);
      if (look.pads) {
        hand.scale.setScalar(1.12);
        this.mitts[name] = hand;
      }
      this.bones.get(`elbow${name}`)!.add(hand);
    }
    this.root.scale.setScalar(scale);
  }

  /** Turns a joint as if the limb hung straight down, whatever pose it was modelled in. */
  private bend(name: string, side: string, limb: string, x: number, z: number, first: boolean) {
    const rest = this.rest[limb + side]!;
    const apply = (bone: THREE.Bone | undefined, part: number) => {
      if (!bone) return;
      bone.quaternion.setFromEuler(euler.set(x * part, 0, z * part));
      if (first) turn.identity().slerp(rest, part);
      else {
        bone.quaternion.premultiply(rest);
        turn.copy(rest);
      }
      bone.quaternion.multiply(turn.invert());
    };
    apply(this.bones.get(name + side), 1);
    // The helper in the joint turns half-way: the skin bends in an arc instead of a crease.
    apply(this.bones.get(`${name}Half${side}`), 0.5);
  }

  set(p: Pose) {
    const at = (key: keyof typeof J) => p[J[key]] ?? 0;
    const half = [at("lean") / 2, at("twist") / 2, at("side") / 2] as const;
    this.bones.get("spine")!.rotation.set(...half);
    this.bones.get("chest")!.rotation.set(...half);
    this.bones.get("head")!.rotation.set(at("head"), -at("twist") * 0.7, 0);
    const lift = at("lift");

    const arm = (side: "L" | "R", x: number, z: number, elbow: number) => {
      this.bend("shoulder", side, "arm", x, z, true);
      this.bend("elbow", side, "arm", elbow, 0, false);
      const mitt = this.mitts[side];
      if (!mitt) return;
      const pitch = -(x + elbow + at("lean"));
      const raised = soft((pitch - 0.9) / 0.8);
      turn.setFromEuler(euler.set((pitch - Math.PI) * raised, 0, 0));
      mitt.quaternion.copy(this.rest[`arm${side}`]!).multiply(turn);
    };
    arm("L", at("lSx"), at("lSz"), at("lE"));
    arm("R", at("rSx"), at("rSz"), at("rE"));

    const leg = (side: "L" | "R", x: number, z: number, k: number) => {
      this.bend("hip", side, "leg", x, z, true);
      this.bend("knee", side, "leg", k, 0, false);
      // Soles stay level with the floor; in a jump the toes point down.
      const flat = Math.max(-0.9, Math.min(0.9, -(x + k))) + lift * 4;
      this.bend("ankle", side, "leg", flat, 0, false);
      return (THIGH * Math.cos(x) + SHIN * Math.cos(x + k)) * Math.cos(z);
    };
    const left = leg("L", at("lHx"), at("lHz"), at("lK"));
    const right = leg("R", at("rHx"), at("rHz"), at("rK"));
    // Whichever foot is lower stands on the floor.
    this.bones.get("hips")!.position.y = larger(left, right) + 0.06 + lift;
  }

  /** Where a joint is in the scene. Correct after the figure has been drawn or updated. */
  place(joint: (typeof BONES)[number], out: THREE.Vector3) {
    return out.setFromMatrixPosition(this.bones.get(joint)!.matrixWorld);
  }

  /** The middle of a fist, measured from the figure's own feet. */
  fist(side: "L" | "R", out: THREE.Vector3) {
    this.root.updateMatrixWorld(true);
    const s = side === "L" ? 1 : -1;
    out.set(
      (REST.wrist[0] - REST.elbow[0]) * 1.16 * s,
      (REST.wrist[1] - REST.elbow[1]) * 1.16,
      REST.wrist[2] - REST.elbow[2],
    );
    return this.root.worldToLocal(this.bones.get(`elbow${side}`)!.localToWorld(out));
  }
}

/* ------------------------------- movements ------------------------------- */

/** Rises to 1 and comes back while x goes from 0 to 1. */
const bump = (x: number, peak = 0.42) => (x < peak ? soft(x / peak) : soft((1 - x) / (1 - peak)));
/** Soft version of Math.max(0, x). */
const above = (x: number, edge = 0.012) => (x + Math.hypot(x, edge)) / 2;

/** Bends both legs so that the hips drop by the given number of metres. */
function crouch(p: Pose, drop: number) {
  const knee = 2 * Math.acos(1 - Math.min(0.8, drop) / (THIGH + SHIN));
  p[J.lHx] = (p[J.lHx] ?? 0) - knee / 2;
  p[J.rHx] = (p[J.rHx] ?? 0) - knee / 2;
  p[J.lK] = (p[J.lK] ?? 0) + knee;
  p[J.rK] = (p[J.rK] ?? 0) + knee;
  return p;
}

/** The body travels along a pure wave: above zero it flies, below zero the knees absorb it. */
function bounce(p: Pose, height: number) {
  const air = above(height);
  p[J.lift] = air;
  return crouch(p, 0.025 + air - height);
}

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

export interface Beat {
  pose: Pose;
  /** 0 at rest, 1 at full extension */
  hit: number;
}

const ROUND = 3.2;
const TURN = (Math.PI * 2) / ROUND;

/** Jab, cross, hook, breathe, jab. Every wave fits the round, so the loop has no seam. */
export function boxing(t: number): Beat {
  const loop = ((t % ROUND) + ROUND) % ROUND;
  const jab = bump((loop - 0.1) / 0.56);
  const cross = bump((loop - 0.52) / 0.62);
  const hook = bump((loop - 1) / 0.72);
  const jab2 = bump((loop - 2.2) / 0.58);
  let p = blend(GUARD, JAB, 1 - (1 - jab) * (1 - jab2));
  p = blend(p, CROSS, cross);
  p = blend(p, HOOK, hook);
  p[J.side] = Math.sin(t * TURN) * 0.05;
  p[J.lean] = (p[J.lean] ?? 0) + Math.sin(t * TURN * 2) * 0.03;
  crouch(p, 0.014 + Math.sin(t * TURN * 4) * 0.013);
  return { pose: p, hit: 1 - (1 - jab) * (1 - cross) * (1 - hook) * (1 - jab2) };
}

/** Coach catching punches on the pads. */
export function padWork(t: number): Pose {
  const { hit } = boxing(t - 0.03);
  const give = hit * 0.16;
  const p = pose({
    lean: 0.1 - hit * 0.05, twist: Math.sin(t * TURN) * 0.12, head: 0.08,
    lSx: -0.85 + give, lSz: 0.1, lE: -1.08 - give * 1.6,
    rSx: -0.85 + give, rSz: -0.1, rE: -1.08 - give * 1.6,
    lHx: -0.32, lHz: 0.12, lK: 0.36,
    rHx: 0.2, rHz: -0.14, rK: 0.36,
  }); // prettier-ignore
  return crouch(p, 0.014 + Math.sin(t * TURN * 4 + 1) * 0.013);
}

export function walking(phase: number): Pose {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  return pose({
    lean: 0.08, twist: s * 0.16, side: c * 0.03, head: 0.14,
    lSx: s * 0.4 - 0.1, lSz: 0.12, lE: -0.7 + s * 0.15,
    rSx: -s * 0.4 - 0.1, rSz: -0.12, rE: -0.7 - s * 0.15,
    lHx: -s * 0.46 - 0.05, lK: 0.14 + ((1 + c) / 2) ** 2 * 0.8,
    rHx: s * 0.46 - 0.05, rK: 0.14 + ((1 - c) / 2) ** 2 * 0.8,
  }); // prettier-ignore
}

export const STEP_UP = pose({
  lean: 0.38, head: -0.1,
  lSx: -0.9, lSz: 0.2, lE: -0.7, rSx: 0.3, rSz: -0.2, rE: -0.9,
  lHx: -1.25, lK: 1.25, rHx: 0.08, rK: 0.1,
}); // prettier-ignore

/** The same step with the other leg. */
export const STEP_UP_RIGHT = pose({
  lean: 0.38, head: -0.1,
  rSx: -0.9, rSz: -0.2, rE: -0.7, lSx: 0.3, lSz: 0.2, lE: -0.9,
  rHx: -1.25, rK: 1.25, lHx: 0.08, lK: 0.1,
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

/** Two people box by turns: while one attacks, the other hides behind the gloves and sways. */
export function sparring(t: number, second: boolean): Pose {
  const w = (Math.PI / ROUND) * t;
  const attack = soft((Math.sin(w) * (second ? -1 : 1) * 1.6 + 1) / 2);
  const sway = Math.sin(t * TURN * 2);
  const cover = [...GUARD];
  cover[J.lean] = 0.32;
  cover[J.head] = 0.24;
  cover[J.side] = sway * 0.2;
  cover[J.twist] = -0.2 + sway * 0.18;
  cover[J.lSx] = -1.05;
  cover[J.lE] = -2.2;
  cover[J.rSx] = -0.95;
  cover[J.rE] = -2.25;
  crouch(cover, 0.05 + Math.sin(t * TURN * 4) * 0.02);
  return blend(cover, boxing(t).pose, attack);
}

export function cheering(t: number): Pose {
  const k = Math.sin(t * 5);
  const p = pose({
    lean: -0.05, side: Math.sin(t * 2.5) * 0.06, head: -0.15,
    lSx: -2.7 + k * 0.16, lSz: 0.3, lE: -0.4 - k * 0.12,
    rSx: -2.7 - k * 0.16, rSz: -0.3, rE: -0.4 + k * 0.12,
    lHz: 0.12, rHz: -0.12,
  }); // prettier-ignore
  return bounce(p, Math.cos(t * 5) * 0.03);
}

/** Two light hops per swing: feet travel while the body is in the air. */
export function jumpingJack(t: number): Pose {
  const w = t * 5.2;
  const k = (1 - Math.cos(w)) / 2;
  const late = (1 - Math.cos(w - 0.25)) / 2;
  const p = pose({
    head: -0.05 * k,
    lSx: -0.12, lSz: 0.16 + k * 2.55, lE: -0.2 - late * 0.3,
    rSx: -0.12, rSz: -0.16 - k * 2.55, rE: -0.2 - late * 0.3,
    lHz: 0.05 + k * 0.38, rHz: -0.05 - k * 0.38,
  }); // prettier-ignore
  return bounce(p, -Math.cos(w * 2) * 0.045);
}

/** Turns of the skipping rope, in radians per second. The rope is under the feet at 0. */
export const ROPE_SPEED = 10.6;

export function skipping(t: number): Pose {
  const w = t * ROPE_SPEED;
  const wrist = Math.sin(w) * 0.09;
  const p = pose({
    lean: 0.05, side: Math.sin(w / 2) * 0.025, head: 0.04,
    lSx: 0.22 + Math.cos(w) * 0.04, lSz: 0.34, lE: -1.32 + wrist,
    rSx: 0.22 + Math.cos(w) * 0.04, rSz: -0.34, rE: -1.32 + wrist,
    lHz: 0.03, rHz: -0.03,
  }); // prettier-ignore
  return bounce(p, Math.cos(w) * 0.075);
}

export function squatting(t: number): Pose {
  const k = (1 - Math.cos(t * 2.1)) / 2;
  const p = pose({
    lean: 0.08 + k * 0.5, head: -k * 0.32,
    lSx: -0.5 - k * 0.95, lSz: 0.12, lE: -1.5 + k * 0.7,
    rSx: -0.5 - k * 0.95, rSz: -0.12, rE: -1.5 + k * 0.7,
    lHz: 0.2, rHz: -0.2,
  }); // prettier-ignore
  return crouch(p, 0.01 + k * 0.33);
}
