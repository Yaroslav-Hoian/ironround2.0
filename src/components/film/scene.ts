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
  THROUGH_ROPES,
  VICTORY,
  walking,
  type Pose,
} from "@/components/film/figure";
import {
  buildGym,
  buildLightbox,
  HALF,
  MAT_Y,
  ORANGE,
  painter,
  ROPES,
  wordmark,
} from "@/components/film/gym";
import { cloth, skinOf, type Skin } from "@/components/film/people";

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
  [0, [0.5, 1.85, 11.6], [0, 1.45, 0]],
  [0.1, [-3.4, 1.6, 10.4], [-1.6, 1.2, 2.5]],
  [0.2, [-7, 1.6, 6.2], [-1.9, 1.15, 3.4]],
  [0.3, [-3.9, 1.8, 6], [-0.9, 1.1, 1]],
  [0.37, [-1.9, 1.75, 4.9], [0, 1.12, 0]],
  [0.5, [3.9, 1.75, 4.4], [0, 1.08, 0]],
  [0.57, [10.2, 2.1, 8.4], [1.2, 1, 0.4]],
  [0.67, [4.4, 2.7, 13.2], [0.4, 0.9, 0.6]],
  [0.77, [-8, 2.3, 10.2], [-0.2, 1, 0.4]],
  [0.88, [-0.5, 1.8, 5.8], [0, 1.4, 0]],
  [1, [0, 1.72, 5.1], [0, 1.45, 0]],
];

/** Frees what the video card holds for everything in the scene. */
function release(scene: THREE.Scene) {
  scene.traverse((node) => {
    if (node instanceof THREE.SkinnedMesh) node.skeleton.dispose();
    if (!(
      node instanceof THREE.Mesh ||
      node instanceof THREE.Points ||
      node instanceof THREE.Sprite
    ))
      return;
    (node.geometry as THREE.BufferGeometry).dispose();
    for (const material of [node.material as THREE.Material].flat()) material.dispose();
  });
}

export interface Film {
  /** Trades sharpness for speed. Returns false when there is nothing left to give up. */
  simplify: () => boolean;
  render: (progress: number, seconds: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

export async function createFilm(canvas: HTMLCanvasElement, small: boolean): Promise<Film> {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !small,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070708);
  scene.fog = new THREE.FogExp2(0x0b0a0a, 0.02);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);

  const gym = buildGym(scene, small);
  const { paint, dispose: disposePaint } = painter();

  /* ---------------- light ---------------- */

  const pmrem = new THREE.PMREMGenerator(renderer);
  const lightbox = buildLightbox();
  const room = pmrem.fromScene(lightbox, 0.01, 0.1, 60, {
    position: new THREE.Vector3(0, 1.7, 1),
  });
  pmrem.dispose();
  release(lightbox);
  scene.environment = room.texture;
  scene.add(new THREE.HemisphereLight(0xc9d2dc, 0x4a3a2c, 0.25));

  // The key light hangs above the ceiling plane, which casts no shadow.
  const key = new THREE.SpotLight(0xfff8f0, 260, 26, 0.66, 0.75, 1.7);
  key.position.set(0.4, 8.6, 0.9);
  key.castShadow = !small;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0012;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  scene.add(key, key.target);
  const back = new THREE.SpotLight(0xffc89a, 90, 30, 0.9, 0.9, 1.6);
  scene.add(back, back.target);
  const fills = [
    [-8.4, 3.2, 0.5],
    [8.6, 3.2, -1.5],
    [0, 3.3, 8],
  ].map(([x = 0, y = 0, z = 0]) => {
    const fill = new THREE.PointLight(0xfff0dd, 0, 14, 1.5);
    fill.position.set(x, y, z);
    scene.add(fill);
    return fill;
  });

  const shaft = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uPower: { value: 0.1 } },
    vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){ vY = uv.y; vec4 mv = modelViewMatrix*vec4(position,1.0);
      vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uPower; varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){ float soft = pow(abs(dot(vN,vV)), 2.2);
      gl_FragColor = vec4(vec3(1.0,0.9,0.76), soft*pow(vY,1.6)*uPower); }`,
  });
  const shaftGeometry = new THREE.CylinderGeometry(0.62, 1.7, 3.7, 28, 1, true);
  for (const x of [-1.9, 1.9]) {
    for (const z of [-1.4, 1.9]) {
      const beam = new THREE.Mesh(shaftGeometry, shaft);
      beam.position.set(x, 2, z);
      scene.add(beam);
    }
  }

  // Dust and chalk drifting through the light.
  const specks = small ? 90 : 220;
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      Array.from({ length: specks }, () => [
        (Math.random() - 0.5) * 9,
        Math.random() * 3.6,
        (Math.random() - 0.5) * 11 + 1.5,
      ]).flat(),
      3,
    ),
  );
  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({
      color: 0xffe6c8,
      size: 0.017,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(dust);

  /* ---------------- people ---------------- */

  const print = paint(512, 96, (c, w, h) => wordmark(c, w / 2, h / 2, 74, "#f3efe9"));
  const glove = (color: number) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.02 });
  const redGlove = glove(0xb5161a);
  const blackGlove = glove(0x17181c);
  const blackShorts = cloth(0x15161a, { stripe: 0xe9e6e0 });
  const teamShirt = cloth(0x131417, { print });

  prepareFigures(small ? 0.027 : 0.018);
  const fighter = new Figure({
    body: skinOf({ skin: 0xc68e6c, hair: 0x1c1410, boots: 0xdedbd5, sole: ORANGE }),
    shorts: blackShorts,
    shirt: cloth(0xdd4a0c),
    hands: redGlove,
  });
  // The coach as on the photos: curly hair, beard, the studio's black T-shirt.
  const coach = new Figure(
    {
      body: skinOf({
        skin: 0xcb9675,
        hair: 0x4a2c18,
        volume: 0.03,
        beard: 1,
        boots: 0xe6e3dd,
        sole: 0xa51518,
        tattoo: true,
      }),
      shorts: cloth(0xcfccc5, { stripe: 0x17181c }),
      shirt: teamShirt,
      hands: blackGlove,
      pads: true,
    },
    1.03,
  );
  scene.add(fighter.root, coach.root);

  const people: Skin[] = [
    { skin: 0xd0a083, hair: 0x2a1c14, boots: 0x1d1e22, sole: 0xd8d5cf },
    { skin: 0xbb8463, hair: 0x120e0c, boots: 0xdcd9d3, sole: 0xa51518, beard: 0.8 },
    { skin: 0xd9ad90, hair: 0x7a5530, volume: 0.016, boots: 0x24427f, sole: 0xe8e5df },
    { skin: 0xc48f70, hair: 0x35231a, volume: 0.012, boots: 0x1d1e22, sole: ORANGE },
  ];
  const skins = people.map(skinOf);
  const shirts = [cloth(0x24489a), teamShirt, cloth(0x7e1719), cloth(0x39493a), cloth(0xc9c6bf)];
  const shorts = [
    blackShorts,
    cloth(0x24489a, { stripe: 0xe9e6e0 }),
    cloth(0x3c4148),
    cloth(0x7e1719, { stripe: 0xe9e6e0 }),
  ];
  const gloves = [blackGlove, redGlove, glove(0xe6e3dd), glove(0x47237f)];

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
    const n = mates.length;
    const figure = new Figure(
      {
        body: skins[n % skins.length]!,
        shorts: shorts[(n * 3) % shorts.length]!,
        shirt: shirts[n % shirts.length]!,
        hands: gloves[(n * 3 + 1) % gloves.length]!,
      },
      scale,
    );
    figure.root.position.set(x, 0, z);
    figure.root.rotation.y = facing;
    crowd.add(figure.root);
    mates.push({ figure, offset: mates.length * 0.83, move, ...(extra ? { extra } : {}) });
  };

  const swing = (n: number, scale: number) => {
    const bag = gym.bags[n];
    if (!bag) return;
    join(
      bag.position.x + 0.86,
      bag.position.z,
      -Math.PI / 2,
      (t) => boxing(t).pose,
      scale,
      (t) => {
        bag.rotation.z = -(boxing(t - 0.06).hit * 0.1 + Math.sin(t * 2.7) * 0.025);
      },
    );
  };
  swing(3, 1);
  swing(2, 0.97);
  if (!small) swing(1, 1.02);
  // Shadow boxing in front of the mirror.
  join(9.6, 1.6, Math.PI / 2, (t) => boxing(t).pose, 1);
  if (!small) join(9.4, 4, Math.PI / 2, (t) => boxing(t).pose, 0.97);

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
  const ropeMaterial = new THREE.MeshStandardMaterial({ color: 0xe9e6e0, roughness: 0.5 });
  const skipGeometry = new THREE.TubeGeometry(ropeCurve, 36, 0.011, 5);
  const skipper = (x: number, z: number, facing: number, scale: number) => {
    const rope = new THREE.Mesh(skipGeometry, ropeMaterial);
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
    if (s < 0.6) {
      const k = s / 0.6;
      const yaw = mix(Math.PI - 0.8, Math.PI, ease(k, 0.75, 1));
      return { x: mix(-6.2, -1.8, k), y: 0, z: mix(9, 3.75, k), yaw, pose: walking(k * 26) };
    }
    const still = walking(26);
    if (s < 0.84) {
      const k = (s - 0.6) / 0.24;
      const p = blend(still, THROUGH_ROPES, Math.sin(k * Math.PI));
      return { x: -1.8, y: MAT_Y, z: mix(3.75, 2.4, k), yaw: Math.PI, pose: p };
    }
    const k = (s - 0.84) / 0.16;
    const yaw = mix(Math.PI, Math.PI / 2, k);
    const pose = walking(26 + k * 9);
    return { x: mix(-1.8, -0.56, k), y: MAT_Y, z: mix(2.4, 0, k), yaw, pose };
  }

  function render(progress: number, seconds: number, draw = true) {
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
    // A phone stands further back, but never behind a wall.
    position.x = clamp(position.x, -11.2, 11.2);
    position.y = Math.min(position.y, 3.1);
    position.z = Math.min(position.z, 15.8);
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
    back.position.copy(target).addScaledVector(away, -6.5);
    back.position.y = 4.6;
    back.target.position.copy(target);

    /* light: ring wakes up, then the whole hall */
    const wake = ease(p, 0.02, 0.28);
    const together = ease(p, 0.46, 0.58);
    const final = ease(p, 0.84, 0.95);
    const flicker = 1 + Math.sin(seconds * 2.1) * 0.03;
    key.intensity = mix(150, 235, wake) * flicker * (1 + final * 0.15);
    back.intensity = 45 + 45 * final;
    gym.light(together, mix(0.7, 1, wake) * flicker, seconds);
    scene.environmentIntensity = mix(0.5, 0.62, wake) + 0.4 * together - 0.2 * final;
    for (const fill of fills) fill.intensity = 3 + 17 * together;
    shaft.uniforms["uPower"]!.value = mix(0.06, 0.1, wake) * flicker;
    dust.rotation.y = seconds * 0.012;
    dust.position.y = Math.sin(seconds * 0.2) * 0.12;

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
    coach.root.position.set(mix(0.58, 0.42, win), MAT_Y, mix(0, 0.4, win));
    coach.root.rotation.y = mix(-Math.PI / 2, 0, win);
    const waiting = padWork(0);
    waiting[0] = (waiting[0] ?? 0) + breathe;
    coach.set(blend(blend(waiting, padWork(seconds), start), RAISING, win));

    const gap = Math.sin(clamp((s - 0.6) / 0.24) * Math.PI);
    gym.frontRopes.forEach((rope, n) => {
      rope.position.y = MAT_Y + (ROPES[n] ?? 0) + (n === 1 ? -0.22 : n === 2 ? 0.3 : 0) * gap;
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

    if (draw) renderer.render(scene, camera);
  }

  // Shaders are prepared in the background, so the page stays responsive meanwhile.
  render(0.6, 0, false);
  await renderer.compileAsync(scene, camera);

  let sharpness = small ? 1.4 : 1.6;
  return {
    render: (progress, seconds) => render(progress, seconds),
    simplify() {
      if (sharpness <= 0.75) return false;
      sharpness = Math.min(sharpness, window.devicePixelRatio) * 0.75;
      renderer.setPixelRatio(sharpness);
      renderer.setSize(view.width, view.height, false);
      gym.calmMirror();
      return sharpness > 0.75;
    },
    resize(width, height) {
      aspect = width / height;
      view = { width, height };
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, sharpness));
      renderer.setSize(width, height, false);
      camera.aspect = aspect;
      camera.fov = aspect < 1 ? 46 : 38;
      camera.updateProjectionMatrix();
    },
    dispose() {
      release(scene);
      dustGeometry.dispose();
      room.dispose();
      disposePaint();
      gym.dispose();
      renderer.dispose();
    },
  };
}
