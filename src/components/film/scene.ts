import * as THREE from "three";
import {
  blend,
  boxing,
  cheering,
  Figure,
  jumpingJack,
  prepareFigures,
  padWork,
  RAISING,
  skipping,
  squatting,
  STEP_UP,
  THROUGH_ROPES,
  VICTORY,
  walking,
  type Pose,
} from "@/components/film/figure";

const ORANGE = 0xff6a1a;
const RING_Y = 1;
const HALF = 3;

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** Smooth 0→1 while p moves from a to b. */
const ease = (p: number, a: number, b: number) => {
  const k = clamp((p - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** p, camera position, look-at point */
type Shot = [number, [number, number, number], [number, number, number]];
const SHOTS: Shot[] = [
  [0, [0.6, 2.1, 12.5], [0, 1.9, 0]],
  [0.1, [-3.4, 1.7, 11], [-1.4, 1.6, 2]],
  [0.2, [-7.4, 1.8, 6.2], [-1.9, 1.7, 3.6]],
  [0.3, [-5.6, 2.5, 4.6], [-0.6, 2, 0.6]],
  [0.37, [-1.9, 2.1, 5], [0, 1.95, 0]],
  [0.5, [3.8, 2.3, 4.4], [0, 1.9, 0]],
  [0.57, [11, 2.5, 8.6], [1.6, 1.5, 0.6]],
  [0.67, [4.4, 3.3, 14], [0.4, 1.1, 1]],
  [0.77, [-8, 2.7, 10.4], [-0.6, 1.3, 0.8]],
  [0.88, [-0.4, 1.6, 6.1], [0, 2.1, 0]],
  [1, [0, 1.5, 5.1], [0, 2.25, 0]],
];

/** Dark skin of a silhouette with light catching only its edges. */
function silhouette(rim: number, strength: number, color = 0x070708) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.05 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms["uRim"] = { value: new THREE.Color(rim).multiplyScalar(strength) };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uRim;")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float edge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.6);
        totalEmissiveRadiance += uRim * edge;`,
      );
  };
  material.customProgramCacheKey = () => "silhouette";
  return material;
}

function paintLogo(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d");
  if (c) draw(c);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function wordmark(c: CanvasRenderingContext2D, x: number, y: number, size: number, iron: string) {
  c.font = `900 ${size}px "Sofia Sans XC", "Arial Narrow", sans-serif`;
  c.textBaseline = "middle";
  c.textAlign = "left";
  const a = "IRON";
  const b = "ROUND";
  const start = x - (c.measureText(a).width + c.measureText(b).width) / 2;
  c.fillStyle = iron;
  c.fillText(a, start, y);
  c.fillStyle = "#ff6a1a";
  c.fillText(b, start + c.measureText(a).width, y);
}

export interface Film {
  render: (progress: number, seconds: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

export function createFilm(canvas: HTMLCanvasElement, small: boolean): Film {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !small,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070708);
  scene.fog = new THREE.FogExp2(0x0b0a0a, 0.045);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);

  const add = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = scene,
  ) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  /* ---------------- hall ---------------- */

  const matte = (color: number, roughness = 0.9) =>
    new THREE.MeshStandardMaterial({ color, roughness });
  const black = matte(0x0d0d0f);
  const floor = add(new THREE.PlaneGeometry(60, 60), matte(0x17171a, 0.55), 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;

  const beam = new THREE.MeshStandardMaterial({
    color: ORANGE,
    emissive: ORANGE,
    emissiveIntensity: 0.22,
    roughness: 0.7,
  });
  for (const z of [-9, 9.8]) add(new THREE.BoxGeometry(36, 0.28, 0.3), beam, 0, 5.4, z);
  for (const x of [-11, 11]) {
    add(new THREE.BoxGeometry(0.3, 0.28, 19), beam, x, 5.4, 0.4);
    for (const z of [-9, -2]) add(new THREE.BoxGeometry(0.7, 5.4, 0.7), matte(0x24272b), x, 2.7, z);
  }

  /* ---------------- ring ---------------- */

  const canvasTop = paintLogo(1024, 1024, (c) => {
    c.fillStyle = "#a9aaad";
    c.fillRect(0, 0, 1024, 1024);
    const shade = c.createRadialGradient(512, 512, 120, 512, 512, 720);
    shade.addColorStop(0, "rgba(255,255,255,.22)");
    shade.addColorStop(1, "rgba(20,20,24,.5)");
    c.fillStyle = shade;
    c.fillRect(0, 0, 1024, 1024);
    c.strokeStyle = "#ff6a1a";
    c.lineWidth = 10;
    c.beginPath();
    c.arc(512, 512, 330, 0, Math.PI * 2);
    c.stroke();
    wordmark(c, 512, 520, 210, "#141416");
  });
  const apron = paintLogo(1024, 160, (c) => {
    c.fillStyle = "#0c0c0e";
    c.fillRect(0, 0, 1024, 160);
    c.fillStyle = "#ff6a1a";
    c.fillRect(0, 0, 1024, 7);
    wordmark(c, 512, 88, 118, "#f4f2ee");
  });

  const side = HALF + 0.5;
  const apronMaterial = new THREE.MeshStandardMaterial({
    map: apron,
    emissiveMap: apron,
    emissive: 0xffffff,
    emissiveIntensity: 0.16,
    roughness: 0.8,
  });
  const top = new THREE.MeshStandardMaterial({ map: canvasTop, roughness: 0.75 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(side * 2, RING_Y, side * 2), [
    apronMaterial,
    apronMaterial,
    top,
    black,
    apronMaterial,
    apronMaterial,
  ]);
  deck.position.y = RING_Y / 2;
  deck.receiveShadow = true;
  scene.add(deck);

  const ropeMaterials = [0xf2efe9, 0xf2efe9, ORANGE, 0xf2efe9].map(
    (color) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.5,
        emissive: color,
        emissiveIntensity: 0.1,
      }),
  );
  const ropeGeometry = new THREE.CylinderGeometry(0.024, 0.024, HALF * 2, 8).rotateZ(Math.PI / 2);
  const ropeGroups = [0, 1, 2, 3].map((i) => {
    const group = new THREE.Group();
    group.rotation.y = (i * Math.PI) / 2;
    scene.add(group);
    ropeMaterials.forEach((material, n) => {
      add(ropeGeometry, material, 0, RING_Y + 0.42 + n * 0.3, HALF, group);
    });
    return group;
  });
  // The front side opens a little for the fighter.
  const frontRopes = ropeGroups[0]?.children ?? [];

  const postGeometry = new THREE.CylinderGeometry(0.06, 0.06, 1.65, 12);
  const padGeometry = new THREE.BoxGeometry(0.2, 1.12, 0.2);
  for (const x of [-HALF, HALF]) {
    for (const z of [-HALF, HALF]) {
      add(postGeometry, black, x * 1.04, RING_Y + 0.8, z * 1.04);
      const pad = add(padGeometry, x * z > 0 ? beam : ropeMaterials[0]!, x, RING_Y + 0.87, z);
      pad.rotation.y = Math.PI / 4;
      pad.castShadow = !small;
    }
  }
  add(new THREE.BoxGeometry(1.1, 0.5, 0.8), black, -1.8, 0.25, side + 0.42);

  /* ---------------- light ---------------- */

  scene.add(new THREE.HemisphereLight(0x8f98a6, 0x1a0d06, 0.35));
  const key = new THREE.SpotLight(0xfff0dc, 260, 26, 0.62, 0.7, 1.7);
  key.position.set(0, 9.4, 0.6);
  key.castShadow = !small;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.002;
  scene.add(key, key.target);
  const back = new THREE.SpotLight(ORANGE, 240, 30, 0.8, 0.9, 1.6);
  scene.add(back, back.target);
  const hall = new THREE.PointLight(0xffd9b0, 0, 30, 1.4);
  hall.position.set(0, 6.5, 4.5);
  scene.add(hall);

  const shaft = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uPower: { value: 0.2 } },
    vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){ vY = uv.y; vec4 mv = modelViewMatrix*vec4(position,1.0);
      vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uPower; varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){ float soft = pow(abs(dot(vN,vV)), 1.8);
      gl_FragColor = vec4(vec3(1.0,0.86,0.68), soft*pow(vY,1.5)*uPower); }`,
  });
  const lampGeometry = new THREE.BoxGeometry(1.5, 0.07, 0.4);
  const lampMaterial = new THREE.MeshBasicMaterial({ color: 0xfff3e2 });
  for (const x of [-1.9, 0, 1.9]) {
    add(lampGeometry, lampMaterial, x, 7.6, 0);
    add(new THREE.CylinderGeometry(0.5, 2, 6.6, 28, 1, true), shaft, x, 4.3, 0);
  }

  // Haze that always sits behind the action, so the figures read as silhouettes.
  const hazeTexture = paintLogo(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255,176,112,.85)");
    g.addColorStop(0.3, "rgba(255,112,40,.38)");
    g.addColorStop(1, "rgba(255,90,20,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const haze = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: hazeTexture,
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(haze);

  /* ---------------- people ---------------- */

  const body = silhouette(0xffa566, 0.75);
  const cloth = silhouette(0xffa566, 0.5, 0x0c0c0e);
  const orangeCloth = silhouette(0xffb27a, 0.45, 0x8a3206);
  const redGlove = silhouette(0xffb08a, 0.4, 0x9c1510);
  const orangeGlove = silhouette(0xffc79c, 0.4, 0xd24a08);

  prepareFigures(small ? 0.03 : 0.022);
  const fighter = new Figure({ body, shorts: orangeCloth, hands: redGlove });
  const coach = new Figure({ body, shorts: cloth, hands: orangeGlove, pads: true }, 1.03);
  scene.add(fighter.root, coach.root);

  interface Mate {
    figure: Figure;
    offset: number;
    move: (t: number) => Pose;
    extra?: (t: number) => void;
  }
  const mates: Mate[] = [];
  const crowd = new THREE.Group();
  scene.add(crowd);
  const join = (
    x: number,
    z: number,
    facing: number,
    move: Mate["move"],
    scale: number,
    extra?: Mate["extra"],
  ) => {
    const figure = new Figure({ body, shorts: cloth, hands: redGlove }, scale);
    figure.root.position.set(x, 0, z);
    figure.root.rotation.y = facing;
    crowd.add(figure.root);
    mates.push({ figure, offset: mates.length * 0.83, move, ...(extra ? { extra } : {}) });
  };

  const bagGeometry = new THREE.CapsuleGeometry(0.19, 1.05, 6, 16);
  const strapGeometry = new THREE.CylinderGeometry(0.012, 0.012, 2.6, 6);
  const bagMaterial = silhouette(0xffa566, 0.8, 0x17171a);
  const bagSpot = (x: number, z: number, withBoxer: boolean, scale: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 5.2, z);
    scene.add(pivot);
    add(strapGeometry, black, 0, -1.3, 0, pivot);
    add(bagGeometry, bagMaterial, 0, -3.3, 0, pivot);
    add(new THREE.CylinderGeometry(0.197, 0.197, 0.26, 16), beam, 0, -3.15, 0, pivot);
    if (!withBoxer) return;
    const toward = Math.sign(x);
    join(
      x - toward * 0.82,
      z,
      (toward * Math.PI) / 2,
      (t) => boxing(t).pose,
      scale,
      (t) => {
        pivot.rotation.z = toward * (boxing(t - 0.06).hit * 0.1 + Math.sin(t * 2.7) * 0.025);
      },
    );
  };
  bagSpot(-7.2, 1.6, true, 1);
  bagSpot(-7.2, -1.4, !small, 0.97);
  bagSpot(7.2, 1.6, true, 1.02);
  bagSpot(7.2, -1.4, !small, 0.98);
  bagSpot(-7.2, -4.4, false, 1);
  bagSpot(7.2, -4.4, false, 1);

  const ropeCurve = new THREE.CatmullRomCurve3(
    [
      [-0.42, 0.98],
      [-0.5, 0.5],
      [-0.3, -0.62],
      [0, -0.93],
      [0.3, -0.62],
      [0.5, 0.5],
      [0.42, 0.98],
    ].map(([x = 0, y = 0]) => new THREE.Vector3(x, y - 0.04, 0)),
  );
  const skipGeometry = new THREE.TubeGeometry(ropeCurve, 36, 0.011, 5);
  const skipper = (x: number, z: number, facing: number, scale: number) => {
    const rope = new THREE.Mesh(skipGeometry, ropeMaterials[0]);
    const pivot = new THREE.Group();
    pivot.position.y = 0.98;
    rope.position.y = 0;
    pivot.add(rope);
    join(x, z, facing, skipping, scale, (t) => {
      pivot.rotation.x = t * 13.6;
    });
    mates[mates.length - 1]?.figure.root.add(pivot);
  };
  skipper(4.6, 5.6, 0.5, 0.96);
  if (!small) skipper(-4.9, 5.4, -0.5, 1);
  join(-2.6, 6.2, 0.1, jumpingJack, 0.98);
  join(2.2, 6.3, -0.1, jumpingJack, 1.01);
  if (!small) {
    join(0, -5.6, 0, (t) => boxing(t).pose, 1);
    join(-3.2, -5.8, 0.4, squatting, 0.97);
    join(3.2, -5.8, -0.4, squatting, 1.03);
  }

  /* ---------------- story ---------------- */

  const position = new THREE.Vector3();
  const target = new THREE.Vector3();
  let aspect = 1;
  let view = { width: 1, height: 1 };

  /** Fighter's way from the dark to the centre of the ring, s = 0..1 */
  function entrance(s: number): { x: number; y: number; z: number; yaw: number; pose: Pose } {
    if (s < 0.46) {
      const k = s / 0.46;
      const yaw = mix(Math.PI - 0.95, Math.PI, ease(k, 0.75, 1));
      return { x: mix(-6.2, -1.8, k), y: 0, z: mix(8.6, 4.95, k), yaw, pose: walking(k * 24) };
    }
    const still = walking(24);
    if (s < 0.58) {
      const k = (s - 0.46) / 0.12;
      const p = blend(still, STEP_UP, Math.sin(k * Math.PI));
      return { x: -1.8, y: 0.5 * ease(k, 0.3, 0.9), z: mix(4.95, 3.95, k), yaw: Math.PI, pose: p };
    }
    if (s < 0.69) {
      const k = (s - 0.58) / 0.11;
      const p = blend(still, STEP_UP, Math.sin(k * Math.PI));
      const y = 0.5 + 0.5 * ease(k, 0.3, 0.9);
      return { x: -1.8, y, z: mix(3.95, 3.35, k), yaw: Math.PI, pose: p };
    }
    if (s < 0.86) {
      const k = (s - 0.69) / 0.17;
      const p = blend(still, THROUGH_ROPES, Math.sin(k * Math.PI));
      return { x: -1.8, y: 1, z: mix(3.35, 2.45, k), yaw: Math.PI, pose: p };
    }
    const k = (s - 0.86) / 0.14;
    const yaw = mix(Math.PI, Math.PI / 2, k);
    return { x: mix(-1.8, -0.56, k), y: 1, z: mix(2.45, 0, k), yaw, pose: walking(24 + k * 9) };
  }

  function render(progress: number, seconds: number) {
    const p = clamp(progress);

    /* camera */
    let i = 0;
    while (i < SHOTS.length - 2 && p > (SHOTS[i + 1]?.[0] ?? 1)) i += 1;
    const a = SHOTS[i]!;
    const b = SHOTS[i + 1]!;
    const k = ease(p, a[0], b[0]);
    // Portrait screens stand further back so the whole action still fits.
    const pull = aspect < 1 ? 1.38 : 1;
    target.set(mix(a[2][0], b[2][0], k), mix(a[2][1], b[2][1], k), mix(a[2][2], b[2][2], k));
    position.set(mix(a[1][0], b[1][0], k), mix(a[1][1], b[1][1], k), mix(a[1][2], b[1][2], k));
    position.sub(target).multiplyScalar(pull).add(target);
    position.x += Math.sin(seconds * 0.35) * 0.07;
    position.y += Math.sin(seconds * 0.5) * 0.04;
    camera.position.copy(position);
    camera.lookAt(target);
    if (aspect < 1) {
      // A narrow screen needs a wider lens to fit the group around the ring.
      camera.fov = 46 + 20 * ease(p, 0.5, 0.6) * (1 - ease(p, 0.78, 0.88));
      camera.updateProjectionMatrix();
    }
    // Leave room for the captions: right half on wide screens, upper half on phones.
    const middle = ease(p, 0.84, 0.94);
    const wide = aspect > 1;
    camera.setViewOffset(
      view.width,
      view.height,
      wide ? -view.width * 0.17 * (1 - middle * 0.1) : 0,
      wide ? 0 : view.height * 0.17,
      view.width,
      view.height,
    );

    const away = position.clone().sub(target).setY(0).normalize();
    haze.position.copy(target).addScaledVector(away, -9);
    haze.position.y = 2.6;
    back.position.copy(target).addScaledVector(away, -8.5);
    back.position.y = 5.2;
    back.target.position.copy(target);

    /* light: ring wakes up, then the whole hall */
    const wake = ease(p, 0.02, 0.28);
    const together = ease(p, 0.46, 0.58);
    const final = ease(p, 0.84, 0.95);
    const flicker = 1 + Math.sin(seconds * 2.1) * 0.03;
    key.intensity = mix(150, 260, wake) * flicker * (1 + final * 0.25);
    hall.intensity = 190 * together * (1 - final * 0.8);
    haze.scale.setScalar(mix(13, 17, wake) + final * 5);
    haze.material.opacity = mix(0.5, 0.72, wake) + final * 0.15;
    shaft.uniforms["uPower"]!.value = mix(0.13, 0.2, wake) * flicker;

    /* fighter and coach */
    const s = clamp((p - 0.07) / 0.23);
    const way = entrance(s);
    const work = boxing(seconds);
    const start = ease(p, 0.29, 0.32);
    const win = ease(p, 0.8, 0.88);
    const [fx, fz, fyaw] = [mix(way.x, -0.42, win), mix(way.z, 0.4, win), mix(way.yaw, 0, win)];
    fighter.root.position.set(fx, way.y, fz);
    fighter.root.rotation.y = fyaw;
    fighter.set(blend(blend(way.pose, work.pose, start), VICTORY, win));

    const breathe = Math.sin(seconds * 1.8) * 0.02;
    coach.root.position.set(mix(0.58, 0.42, win), RING_Y, mix(0, 0.4, win));
    coach.root.rotation.y = mix(-Math.PI / 2, 0, win);
    const waiting = padWork(0);
    waiting[0] = (waiting[0] ?? 0) + breathe;
    coach.set(blend(blend(waiting, padWork(seconds), start), RAISING, win));

    const gap = Math.sin(clamp((s - 0.69) / 0.17) * Math.PI);
    frontRopes.forEach((rope, n) => {
      rope.position.y = RING_Y + 0.42 + n * 0.3 + (n === 1 ? -0.1 : n === 2 ? 0.16 : 0) * gap;
    });

    /* group */
    crowd.visible = p > 0.44;
    if (crowd.visible) {
      const cheer = ease(p, 0.79, 0.86);
      for (const mate of mates) {
        const t = seconds + mate.offset;
        const own = mate.move(t);
        mate.figure.set(cheer > 0 ? blend(own, cheering(t), cheer) : own);
        mate.extra?.(t);
      }
    }

    renderer.render(scene, camera);
  }

  return {
    render,
    resize(width, height) {
      aspect = width / height;
      view = { width, height };
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.4 : 1.6));
      renderer.setSize(width, height, false);
      camera.aspect = aspect;
      camera.fov = aspect < 1 ? 46 : 38;
      camera.updateProjectionMatrix();
    },
    dispose() {
      scene.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        materials.forEach((m: THREE.Material) => m.dispose());
        (node.geometry as THREE.BufferGeometry).dispose();
        if (node instanceof THREE.SkinnedMesh) node.skeleton.dispose();
      });
      [canvasTop, apron, hazeTexture].forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}
