import * as THREE from "three";
import file from "@/assets/body.bin?url";

/** The shape itself is sculpted ahead of time by scripts/bake-body.ts */

type V3 = [number, number, number];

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

/** The file refers to bones by their number in this list. */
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
  "shoulderHalfL",
  "elbowHalfL",
  "hipHalfL",
  "kneeHalfL",
  "shoulderR",
  "elbowR",
  "hipR",
  "kneeR",
  "ankleR",
  "shoulderHalfR",
  "elbowHalfR",
  "hipHalfR",
  "kneeHalfR",
] as const;

export interface BodyParts {
  body: THREE.BufferGeometry;
  shorts: THREE.BufferGeometry;
  glove: THREE.BufferGeometry;
  pad: THREE.BufferGeometry;
}

export async function loadBody(): Promise<BodyParts> {
  const answer = await fetch(file);
  if (!answer.ok) throw new Error(`Body file: ${answer.status}`);
  const data = await answer.arrayBuffer();
  let at = 0;
  const skip = (bytes: number) => {
    const from = at;
    at += Math.ceil(bytes / 4) * 4;
    return from;
  };
  const read = () => {
    const [count = 0, corners = 0, skinned = 0] = new Uint32Array(data, skip(12), 3);
    const geometry = new THREE.BufferGeometry();
    const points = Float32Array.from(
      new Int16Array(data, skip(count * 6), count * 3),
      (v) => v / 16384,
    );
    const normals = Float32Array.from(
      new Int8Array(data, skip(count * 3), count * 3),
      (v) => v / 127,
    );
    geometry.setAttribute("position", new THREE.BufferAttribute(points, 3));
    geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
    geometry.setIndex(
      new THREE.BufferAttribute(new Uint16Array(data, skip(corners * 2), corners), 1),
    );
    if (skinned) {
      const bones = new Uint8Array(data, skip(count * 4), count * 4);
      const pulls = new Uint8Array(data, skip(count * 4), count * 4);
      geometry.setAttribute("skinIndex", new THREE.BufferAttribute(bones, 4));
      geometry.setAttribute("skinWeight", new THREE.BufferAttribute(pulls, 4, true));
    }
    return geometry;
  };
  return { body: read(), shorts: read(), glove: read(), pad: read() };
}
