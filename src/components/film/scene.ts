import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { BodyParts } from "@/components/film/body";
import {
  blend,
  boxing,
  cheering,
  Figure,
  jumpingJack,
  padWork,
  RAISING,
  ROPE_SPEED,
  skipping,
  squatting,
  sparring,
  STEP_UP,
  STEP_UP_RIGHT,
  THROUGH_ROPES,
  VICTORY,
  walking,
  type Pose,
} from "@/components/film/figure";

const ORANGE = 0xff6a1a;
const RING_Y = 1;
const HALF = 3;
/** Where along the front side the fighter climbs in. */
const DOOR = -2.35;
/** Dots per pixel, from sharp to light. A slow device steps down this list. */
const SHARPNESS = [1.5, 1.1, 0.8];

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
  [0.5, [1.7, 2.3, 5.4], [0.1, 1.9, 0]],
  [0.57, [11, 2.5, 8.6], [1.6, 1.5, 0.6]],
  [0.67, [4.4, 3.3, 14], [0.4, 1.1, 1]],
  [0.77, [-8, 2.7, 10.4], [-0.6, 1.3, 0.8]],
  [0.88, [-0.4, 1.6, 6.1], [0, 2.1, 0]],
  [1, [0, 1.5, 5.1], [0, 2.25, 0]],
];

interface Outfit {
  boots: number;
  /** A word on the chest and the back. With it the figure wears a T-shirt. */
  print?: THREE.Texture;
}

/** Dark skin of a silhouette with light catching only its edges. */
function silhouette(rim: number, strength: number, color = 0x070708, outfit?: Outfit) {
  const material = new THREE.MeshLambertMaterial({ color });
  const print = outfit?.print;
  material.onBeforeCompile = (shader) => {
    shader.uniforms["uRim"] = { value: new THREE.Color(rim).multiplyScalar(strength) };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uRim;")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float edge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
        totalEmissiveRadiance += uRim * edge;`,
      );
    if (!outfit) return;
    // Clothes are painted on the body by the place each point had before it moved.
    shader.uniforms["uBoots"] = { value: new THREE.Color(outfit.boots) };
    shader.uniforms["uPrint"] = { value: print ?? null };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vRest; uniform vec3 uBoots; ${print ? "uniform sampler2D uPrint;" : ""}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float boot = 1.0 - smoothstep(0.235, 0.239, vRest.y);
        float sole = 1.0 - smoothstep(0.02, 0.024, vRest.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(uBoots, vec3(0.62), sole), boot);
        ${
          print
            ? `float across = abs(vRest.x);
        float sleeve = 0.15 - dot(vec2(across - 0.195, vRest.y - 1.42), vec2(0.644, -0.765));
        float neck = length(vec2(vRest.x, (vRest.y - 1.56) * 0.9)) - 0.088;
        float shirt = min(neck, max(0.2 - across, sleeve));
        shirt = smoothstep(0.0, 0.004, shirt) * step(0.95, vRest.y) * step(vRest.y, 1.53);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.075, 0.006), shirt);
        float behind = step(vRest.z, 0.0);
        vec2 at = vec2(vRest.x * mix(1.0, -1.0, behind), vRest.y - 1.31)
          / vec2(0.31, 0.1066) + 0.5;
        vec2 inside = step(vec2(0.0), at) * step(at, vec2(1.0));
        float ink = texture2D(uPrint, at).a * inside.x * inside.y;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), ink);`
            : ""
        }`,
      );
    if (!print) return;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.5, 0.47, 0.43) * ink;",
    );
  };
  const kind = print ? "coach" : outfit ? "person" : "plain";
  material.customProgramCacheKey = () => `silhouette-${kind}`;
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
  c.font = `700 ${Math.round(size * 0.64)}px Sora, sans-serif`;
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
  /** Draws with fewer dots. False when there is nothing left to give up. */
  simplify: () => boolean;
  dispose: () => void;
}

export async function createFilm(
  canvas: HTMLCanvasElement,
  small: boolean,
  parts: BodyParts,
): Promise<Film> {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
    // Without a video card every frame would freeze the page: the picture stays instead.
    failIfMajorPerformanceCaveat: true,
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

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

  const textures: THREE.Texture[] = [];

  /* ---------------- hall ---------------- */

  const matte = (color: number) => new THREE.MeshLambertMaterial({ color });
  const black = matte(0x0d0d0f);
  const concrete = matte(0x24272b);
  const floor = add(new THREE.PlaneGeometry(60, 60), matte(0x1b1b1f), 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;

  const glowing = (color: number, power: number) =>
    new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: power });
  const beam = glowing(ORANGE, 0.22);
  for (const z of [-9, 9.8]) add(new RoundedBoxGeometry(36, 0.3, 0.3, 3, 0.1), beam, 0, 5.6, z);
  const column = new RoundedBoxGeometry(0.8, 5.6, 0.8, 4, 0.22);
  for (const x of [-11, 11]) {
    add(new RoundedBoxGeometry(0.3, 0.3, 19, 3, 0.1), beam, x, 5.6, 0.4);
    for (const z of [-9, -2]) add(column, concrete, x, 2.8, z);
  }

  /* ---------------- ring ---------------- */

  const canvasTop = paintLogo(1024, 1024, (c) => {
    c.fillStyle = "#85868a";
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
  const paintApron = (middle: number) => (c: CanvasRenderingContext2D) => {
    c.fillStyle = "#0c0c0e";
    c.fillRect(0, 0, 1024, 160);
    c.fillStyle = "#ff6a1a";
    c.fillRect(0, 0, 1024, 7);
    wordmark(c, middle, 88, 118, "#f4f2ee");
  };
  const apron = paintLogo(1024, 160, paintApron(512));
  // On the front side the name moves aside, so the steps never cover it.
  const frontApron = paintLogo(1024, 160, paintApron(620));
  textures.push(frontApron);

  const side = HALF + 0.5;
  const [apronMaterial, frontMaterial] = [apron, frontApron].map(
    (map) =>
      new THREE.MeshLambertMaterial({
        map,
        emissiveMap: map,
        emissive: 0xffffff,
        emissiveIntensity: 0.2,
      }),
  );
  const top = new THREE.MeshLambertMaterial({ map: canvasTop });
  const deck = add(new RoundedBoxGeometry(side * 2, RING_Y, side * 2, 5, 0.12), black, 0, 0.5, 0);
  (deck as THREE.Mesh).material = [
    apronMaterial,
    apronMaterial,
    top,
    black,
    frontMaterial,
    apronMaterial,
  ] as unknown as THREE.Material;

  const white = glowing(0xf2efe9, 0.12);
  const ropeMaterials = [white, white, glowing(ORANGE, 0.16), white];
  // Ropes hang between the corners with a slight sag instead of being straight sticks.
  const ropeShape = (() => {
    const curve = new THREE.CatmullRomCurve3(
      [-1, -0.6, 0, 0.6, 1].map((x) => new THREE.Vector3(x * HALF, (x * x - 1) * 0.035, 0)),
    );
    return new THREE.TubeGeometry(curve, 40, 0.027, 10);
  })();
  const frontRopes: { geometry: THREE.BufferGeometry; rest: Float32Array; pull: number }[] = [];
  for (let i = 0; i < 4; i += 1) {
    const group = new THREE.Group();
    group.rotation.y = (i * Math.PI) / 2;
    scene.add(group);
    ropeMaterials.forEach((material, n) => {
      // The front ones bend to let the fighter in, so two of them need a shape of their own.
      const pull = i === 0 ? ([0, -0.16, 0.24, 0][n] ?? 0) : 0;
      const geometry = pull ? ropeShape.clone() : ropeShape;
      add(geometry, material, 0, RING_Y + 0.42 + n * 0.3, HALF, group);
      if (!pull) return;
      const rest = Float32Array.from(geometry.getAttribute("position").array);
      frontRopes.push({ geometry, rest, pull });
    });
  }
  let opened = 0;
  const openRopes = (gap: number) => {
    if (gap === opened) return;
    opened = gap;
    for (const { geometry, rest, pull } of frontRopes) {
      const points = geometry.getAttribute("position");
      for (let i = 0; i < points.count; i += 1) {
        const away = ((rest[i * 3] ?? 0) - DOOR) / 0.7;
        // Ends of the ropes are tied to the corners and never move.
        const free = 1 - Math.abs((rest[i * 3] ?? 0) / HALF) ** 6;
        points.setY(i, (rest[i * 3 + 1] ?? 0) + pull * gap * free * Math.exp(-away * away));
      }
      points.needsUpdate = true;
    }
  };

  const label = (text: string, color: string, back: string, repeat: number) => {
    const texture = paintLogo(512, 128, (c) => {
      c.fillStyle = back;
      c.fillRect(0, 0, 512, 128);
      c.fillStyle = color;
      c.font = "700 84px Sora, sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(text, 256, 68, 440);
    });
    texture.wrapS = THREE.RepeatWrapping;
    texture.repeat.x = repeat;
    textures.push(texture);
    return new THREE.MeshLambertMaterial({
      map: texture,
      emissiveMap: texture,
      emissive: 0x3a3a3a,
    });
  };
  const postGeometry = new THREE.CylinderGeometry(0.06, 0.06, 1.7, 14);
  const padGeometry = new THREE.CapsuleGeometry(0.13, 0.92, 8, 20);
  const knob = new THREE.SphereGeometry(0.085, 16, 12);
  for (const x of [-HALF, HALF]) {
    for (const z of [-HALF, HALF]) {
      add(postGeometry, black, x * 1.04, RING_Y + 0.8, z * 1.04);
      add(knob, white, x * 1.04, RING_Y + 1.68, z * 1.04);
      add(padGeometry, x * z > 0 ? beam : white, x, RING_Y + 0.87, z);
    }
  }
  // Two steps by the corner, each a third of the ring's height.
  add(new RoundedBoxGeometry(0.8, 0.34, 0.5, 4, 0.05), concrete, DOOR, 0.17, side + 0.68);
  add(new RoundedBoxGeometry(0.8, 0.67, 0.46, 4, 0.05), concrete, DOOR, 0.335, side + 0.22);
  for (const [height, z] of [
    [0.345, 0.88],
    [0.675, 0.4],
  ] as const) {
    add(new RoundedBoxGeometry(0.72, 0.02, 0.05, 2, 0.01), beam, DOOR, height, side + z);
  }

  /* ---------------- light ---------------- */

  scene.add(new THREE.HemisphereLight(0x8f98a6, 0x1a0d06, 0.35));
  const key = new THREE.SpotLight(0xfff0dc, 260, 26, 0.62, 0.7, 1.7);
  key.position.set(0, 9.4, 0.6);
  scene.add(key, key.target);
  const back = new THREE.SpotLight(ORANGE, 175, 30, 0.8, 0.9, 1.6);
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
  const glowTexture = paintLogo(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,.42)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  textures.push(glowTexture);

  /* Round lamps on cables. Each group is drawn in one go, whatever the number of lamps. */
  const dome = new THREE.LatheGeometry(
    [
      [0.03, 0.34],
      [0.07, 0.3],
      [0.12, 0.2],
      [0.26, 0.12],
      [0.36, 0.02],
      [0.38, -0.06],
      [0.35, -0.06],
      [0.32, 0.02],
    ].map(([x = 0, y = 0]) => new THREE.Vector2(x, y)),
    28,
  );
  const bulb = new THREE.SphereGeometry(0.3, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  bulb.scale(1, 0.4, 1);
  const cable = new THREE.CylinderGeometry(0.012, 0.012, 4, 6).translate(0, 2.3, 0);
  const pool = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shade = new THREE.MeshLambertMaterial({ color: 0x1b1b1e, side: THREE.DoubleSide });
  const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const at = new THREE.Matrix4();

  const lamps = (
    spots: [number, number, number][],
    ground: number,
    spread: number,
    strength: number,
  ) => {
    const lit = new THREE.MeshBasicMaterial({ color: 0xfff0d8 });
    const halo = new THREE.PointsMaterial({
      map: glowTexture,
      color: 0xffd9a6,
      size: 3.6,
      ...additive,
    });
    const puddle = new THREE.MeshBasicMaterial({
      map: glowTexture,
      color: 0xffb877,
      ...additive,
    });
    const batch = (geometry: THREE.BufferGeometry, material: THREE.Material, flat = false) => {
      const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
      mesh.frustumCulled = false;
      spots.forEach(([x, y, z], i) => {
        if (flat) at.makeScale(spread, 1, spread).setPosition(x, ground, z);
        else at.makeTranslation(x, y, z);
        mesh.setMatrixAt(i, at);
      });
      scene.add(mesh);
      return mesh;
    };
    batch(dome, shade);
    batch(cable, black);
    batch(bulb, lit);
    batch(pool, puddle, true).renderOrder = 1;
    const dots = new THREE.BufferGeometry().setFromPoints(
      spots.map(([x, y, z]) => new THREE.Vector3(x, y - 0.1, z)),
    );
    const halos = new THREE.Points(dots, halo);
    halos.frustumCulled = false;
    scene.add(halos);
    return (power: number) => {
      lit.color.setRGB(0.05 + 6 * power, 0.05 + 4.8 * power, 0.05 + 3.3 * power);
      halo.opacity = power;
      puddle.opacity = strength * power;
    };
  };
  const ringSpots: [number, number, number][] = [
    [-1.7, 5, -1.3],
    [1.7, 5, -1.3],
    [-1.7, 5, 1.3],
    [1.7, 5, 1.3],
  ];
  const ringLamps = lamps(ringSpots, RING_Y + 0.012, 4.2, 0.12);
  const hallLamps = lamps(
    [
      [-6.4, 4.5, 1.6],
      [6.4, 4.5, 1.6],
      [-6.4, 4.5, -2.6],
      [6.4, 4.5, -2.6],
      [-3.6, 4.5, 6],
      [3.6, 4.5, 6],
      [-3, 4.5, -6],
      [3, 4.5, -6],
    ],
    0.012,
    6,
    0.34,
  );
  const cone = new THREE.CylinderGeometry(0.34, 1.5, 3.9, 28, 1, true);
  for (const [x, y, z] of ringSpots) add(cone, shaft, x, y - 2, z).renderOrder = 2;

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

  const print = paintLogo(512, 176, (c) => {
    c.fillStyle = "#fff";
    c.font = "700 158px Manrope, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("ТРЕНЕР", 256, 94, 496);
  });
  textures.push(print);
  const body = silhouette(0xffa566, 0.75, 0x070708, { boots: 0x34343a });
  const fighterBody = silhouette(0xffa566, 0.75, 0x070708, { boots: 0xa03a08 });
  const coachBody = silhouette(0xffa566, 0.75, 0x070708, { boots: 0x34343a, print });
  const cloth = silhouette(0xffa566, 0.5, 0x0c0c0e);
  const orangeCloth = silhouette(0xffb27a, 0.45, 0x8a3206);
  const redGlove = silhouette(0xffb08a, 0.4, 0x9c1510);
  const orangeGlove = silhouette(0xffc79c, 0.4, 0xd24a08);

  const fighter = new Figure(parts, { body: fighterBody, shorts: orangeCloth, hands: redGlove });
  const coach = new Figure(
    parts,
    { body: coachBody, shorts: cloth, hands: orangeGlove, pads: true },
    1.03,
  );
  scene.add(fighter.root, coach.root);

  interface Mate {
    figure: Figure;
    offset: number;
    move: (t: number) => Pose;
    extra?: (t: number) => void;
    /** Keeps training while the others celebrate. */
    busy?: boolean;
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
    gloves = false,
  ) => {
    const look = { body, shorts: cloth, ...(gloves ? { hands: redGlove } : {}) };
    const figure = new Figure(parts, look, scale);
    figure.root.position.set(x, 0, z);
    figure.root.rotation.y = facing;
    crowd.add(figure.root);
    mates.push({ figure, offset: mates.length * 0.83, move, ...(extra ? { extra } : {}) });
    return figure;
  };

  const bagGeometry = new THREE.CapsuleGeometry(0.19, 1.02, 10, 24);
  const strapGeometry = new THREE.CylinderGeometry(0.012, 0.012, 2.6, 6);
  const bagMaterial = silhouette(0xffa566, 0.8, 0x17171a);
  const bagLabel = label("BOOSTER", "#f4f2ee", "#17171a", 2);
  const bandGeometry = new THREE.CylinderGeometry(0.194, 0.194, 0.3, 28, 1, true);
  const bagSpot = (x: number, z: number, withBoxer: boolean, scale: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 5.2, z);
    scene.add(pivot);
    add(strapGeometry, black, 0, -1.3, 0, pivot);
    add(bagGeometry, bagMaterial, 0, -3.3, 0, pivot);
    add(bandGeometry, bagLabel, 0, -3.1, 0, pivot);
    if (!withBoxer) return;
    const toward = Math.sign(x);
    join(
      x - toward * 0.82,
      z,
      (toward * Math.PI) / 2,
      (t) => boxing(t).pose,
      scale,
      (t) => {
        pivot.rotation.z = toward * (boxing(t - 0.09).hit * 0.09 + Math.sin(t * 1.96) * 0.02);
      },
      true,
    );
  };
  bagSpot(-7.2, 1.6, true, 1);
  bagSpot(-7.2, -1.4, !small, 0.97);
  bagSpot(7.2, 1.6, true, 1.02);
  bagSpot(7.2, -1.4, !small, 0.98);
  bagSpot(-7.2, -4.4, false, 1);
  bagSpot(7.2, -4.4, false, 1);

  /* Skipping rope: held in the fists and turned around the line between them. */
  const grip = new THREE.Vector3();
  const skipper = (x: number, z: number, facing: number, scale: number) => {
    const pivot = new THREE.Group();
    const figure = join(x, z, facing, skipping, scale, (t) => {
      figure.fist("L", grip);
      pivot.position.set(0, grip.y, grip.z);
      pivot.rotation.x = t * ROPE_SPEED;
    });
    figure.set(skipping(0));
    figure.fist("L", grip);
    const [hold, drop] = [grip.x, grip.y - 0.02];
    const curve = new THREE.CatmullRomCurve3(
      [
        [-hold, 0],
        [-hold - 0.1, -0.12],
        [-hold - 0.06, -drop * 0.55],
        [-hold * 0.55, -drop * 0.92],
        [0, -drop],
        [hold * 0.55, -drop * 0.92],
        [hold + 0.06, -drop * 0.55],
        [hold + 0.1, -0.12],
        [hold, 0],
      ].map(([a = 0, b = 0]) => new THREE.Vector3(a, b, 0)),
    );
    const shape = new THREE.TubeGeometry(curve, 48, 0.011, 6);
    // Fading copies behind the rope read as motion blur.
    [1, 0.3, 0.2, 0.12, 0.06].forEach((opacity, i) => {
      const material =
        i === 0
          ? white
          : new THREE.MeshBasicMaterial({
              color: 0xf2efe9,
              transparent: true,
              opacity,
              depthWrite: false,
            });
      add(shape, material, 0, 0, 0, pivot).rotation.x = -i * 0.05;
    });
    figure.root.add(pivot);
  };
  skipper(5.3, 4.9, 0.5, 0.96);
  if (!small) skipper(-4.9, 5.4, -0.5, 1);
  join(-2.6, 6.2, 0.1, jumpingJack, 0.98);
  join(3.3, 6.1, -0.1, jumpingJack, 1.01);

  /* Behind the ring, on a low stage: two box with each other, one does squats. */
  const STAGE = 0.7;
  // Where the winner and the coach do not hide them in the last shot.
  const pairAt = small ? 1.95 : 3.15;
  // A narrow screen shows them at an angle, so that both fit.
  const turned = small ? 0.9 : 0;
  add(new RoundedBoxGeometry(9, STAGE, 3.2, 4, 0.1), concrete, 0, STAGE / 2, -6);
  const onStage = (figure: Figure) => {
    figure.root.position.y = STAGE;
    const mate = mates[mates.length - 1];
    if (mate) mate.busy = true;
  };
  for (const second of [false, true]) {
    const partner = join(
      0,
      -6,
      0,
      (t) => sparring(t, second),
      second ? 1.02 : 0.99,
      (t) => {
        // They circle slowly around the point between them, always face to face.
        const angle = turned + Math.sin(t * 0.45) * (small ? 0.2 : 0.45) + (second ? Math.PI : 0);
        const reach = 0.56 + Math.sin(t * 0.9) * 0.04;
        partner.root.position.x = pairAt - Math.cos(angle) * reach;
        partner.root.position.z = -6 + Math.sin(angle) * reach;
        partner.root.rotation.y = Math.PI / 2 + angle;
      },
      true,
    );
    onStage(partner);
  }
  // Partners share one clock.
  mates[mates.length - 1]!.offset = mates[mates.length - 2]!.offset;
  onStage(join(small ? -2.1 : -2.5, -5.9, 0.25, squatting, 1.02));

  /* Soft shadows: one wide spot under the body and a darker one under each foot. */
  const people = [fighter, coach, ...mates.map((mate) => mate.figure)];
  const shadows = new THREE.InstancedMesh(
    pool,
    new THREE.MeshBasicMaterial({
      map: glowTexture,
      color: 0x000000,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    }),
    people.length * 3,
  );
  shadows.frustumCulled = false;
  shadows.renderOrder = 1;
  scene.add(shadows);
  const spot = new THREE.Vector3();
  const castShadows = (count: number) => {
    shadows.count = count * 3;
    for (let i = 0; i < count; i += 1) {
      const figure = people[i]!;
      figure.root.updateMatrixWorld(true);
      const ground = figure.root.position.y + 0.018;
      (["hips", "ankleL", "ankleR"] as const).forEach((joint, n) => {
        figure.place(joint, spot);
        const height = n ? Math.max(0, spot.y - ground - 0.06) : 0;
        const size = n ? 0.5 / (1 + height * 5) : 1.5;
        at.makeScale(size, 1, size).setPosition(spot.x, ground, spot.z);
        shadows.setMatrixAt(i * 3 + n, at);
      });
    }
    shadows.instanceMatrix.needsUpdate = true;
  };

  /* ---------------- story ---------------- */

  const position = new THREE.Vector3();
  const target = new THREE.Vector3();
  let aspect = 1;
  let view = { width: 1, height: 1 };
  let sharpness = 0;

  /** Fighter's way from the dark to the centre of the ring, s = 0..1 */
  function entrance(s: number): { x: number; y: number; z: number; yaw: number; pose: Pose } {
    if (s < 0.4) {
      const k = s / 0.4;
      const yaw = mix(Math.PI - 0.8, Math.PI, ease(k, 0.7, 1));
      return { x: mix(-6.4, DOOR, k), y: 0, z: mix(8.8, 4.75, k), yaw, pose: walking(k * 24) };
    }
    const still = walking(24);
    // Floor, first step, second step, ring: a new leg leads every time.
    const height = [0, 0.34, 0.67, RING_Y];
    const depth = [4.75, 4.2, 3.74, 3.32];
    if (s < 0.7) {
      const n = Math.min(2, Math.floor((s - 0.4) / 0.1));
      const k = (s - 0.4 - n * 0.1) / 0.1;
      const lead = n % 2 ? STEP_UP_RIGHT : STEP_UP;
      return {
        x: DOOR,
        y: mix(height[n] ?? 0, height[n + 1] ?? 0, ease(k, 0.25, 0.85)),
        z: mix(depth[n] ?? 0, depth[n + 1] ?? 0, ease(k, 0.05, 0.95)),
        yaw: Math.PI,
        pose: blend(still, lead, Math.sin(k * Math.PI) ** 2 * 0.8),
      };
    }
    if (s < 0.86) {
      const k = (s - 0.7) / 0.16;
      const p = blend(still, THROUGH_ROPES, Math.sin(k * Math.PI) ** 2);
      return { x: DOOR, y: RING_Y, z: mix(3.32, 2.4, ease(k, 0, 1)), yaw: Math.PI, pose: p };
    }
    const k = (s - 0.86) / 0.14;
    const yaw = mix(Math.PI, Math.PI / 2, ease(k, 0, 0.8));
    return {
      x: mix(DOOR, -0.56, k),
      y: RING_Y,
      z: mix(2.4, 0, k),
      yaw,
      pose: walking(24 + k * 9),
    };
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
    shaft.uniforms["uPower"]!.value = mix(0.1, 0.17, wake) * flicker;
    ringLamps(mix(0.65, 1, wake) * flicker);
    hallLamps(mix(0.3, 1, together) * (1 - final * 0.3));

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
    coach.root.position.set(mix(0.63, 0.42, win), RING_Y, mix(0, 0.4, win));
    coach.root.rotation.y = mix(-Math.PI / 2, 0, win);
    const waiting = padWork(0);
    waiting[0] = (waiting[0] ?? 0) + breathe;
    coach.set(blend(blend(waiting, padWork(seconds), start), RAISING, win));

    const gap = Math.sin(clamp((s - 0.69) / 0.18) * Math.PI) ** 2;
    openRopes(gap);

    /* group */
    crowd.visible = p > 0.44;
    if (crowd.visible) {
      const cheer = ease(p, 0.79, 0.86);
      for (const mate of mates) {
        const t = seconds + mate.offset;
        const own = mate.move(t);
        mate.figure.set(cheer > 0 && !mate.busy ? blend(own, cheering(t), cheer) : own);
        mate.extra?.(t);
      }
    }
    castShadows(crowd.visible ? people.length : 2);

    renderer.render(scene, camera);
  }

  // Shaders are prepared in the background, then one tiny frame with everybody in it
  // sends all shapes to the video card, so nothing stalls during the scroll.
  await renderer.compileAsync(scene, camera);
  renderer.setSize(8, 8, false);
  render(0.62, 0);

  const film: Film = {
    render,
    simplify() {
      if (sharpness >= SHARPNESS.length - 1) return false;
      sharpness += 1;
      film.resize(view.width, view.height);
      return true;
    },
    resize(width, height) {
      aspect = width / height;
      view = { width, height };
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, SHARPNESS[sharpness] ?? 1));
      renderer.setSize(width, height, false);
      camera.aspect = aspect;
      camera.fov = aspect < 1 ? 46 : 38;
      camera.updateProjectionMatrix();
    },
    dispose() {
      scene.traverse((node) => {
        if (!(node instanceof THREE.Mesh || node instanceof THREE.Points)) return;
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        materials.forEach((m: THREE.Material) => m.dispose());
        (node.geometry as THREE.BufferGeometry).dispose();
        if (node instanceof THREE.SkinnedMesh) node.skeleton.dispose();
      });
      [canvasTop, apron, hazeTexture, ...textures].forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
  return film;
}
