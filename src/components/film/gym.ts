import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

/**
 * The real gym, rebuilt from its photos: a floor-level ring with white ropes and
 * V'NOKS corner pads, orange and slate walls, striped beams, the GBROTEAM banner,
 * BOOSTER bags, the octagon and the mirror wall.
 */

export const ORANGE = 0xff6a1a;
/** Half of the ring's side, in metres. */
export const HALF = 3;
export const MAT_Y = 0.04;
export const ROPES = [0.48, 0.88, 1.28];
const CEILING = 3.9;
const ROOM = { left: -12, right: 12, back: -9, front: 16.5 };

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

export interface Gym {
  /** hall: 0 = only the ring is lit, 1 = every lamp is on */
  light: (hall: number, power: number, seconds: number) => void;
  /** Redraws the reflection less often, for slow computers. */
  calmMirror: () => void;
  frontRopes: THREE.Object3D[];
  bags: THREE.Group[];
  /** Panels, chains and the like are shared, so textures are listed for disposal. */
  dispose: () => void;
}

/** IRON + ROUND in the site's lettering. */
export function wordmark(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  iron: string,
) {
  c.font = `700 ${Math.round(size)}px Sora, sans-serif`;
  c.textBaseline = "middle";
  c.textAlign = "left";
  const width = c.measureText("IRON").width;
  const start = x - (width + c.measureText("ROUND").width) / 2;
  c.fillStyle = iron;
  c.fillText("IRON", start, y);
  c.fillStyle = "#ff6a1a";
  c.fillText("ROUND", start + width, y);
}

export function painter() {
  const made: THREE.Texture[] = [];
  const paint = (w: number, h: number, draw: Draw, repeat?: [number, number]) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext("2d");
    if (c) draw(c, w, h);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    if (repeat) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(...repeat);
    }
    made.push(texture);
    return texture;
  };
  return { paint, dispose: () => made.forEach((texture) => texture.dispose()) };
}

const speckle = (c: CanvasRenderingContext2D, w: number, h: number, n: number, alpha: number) => {
  for (let i = 0; i < n; i += 1) {
    c.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,255,255"},${Math.random() * alpha})`;
    const r = 1 + Math.random() * 5;
    c.fillRect(Math.random() * w, Math.random() * h, r * 2, r);
  }
};

/** Text running down a vertical pad, as on the real ones. */
const vertical = (
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  font: string,
  color: string,
  dx = 0,
) => {
  c.save();
  c.translate(w / 2 + dx, h / 2);
  c.rotate(-Math.PI / 2);
  c.font = font;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = color;
  c.fillText(text, 0, 0);
  c.restore();
};

export function buildGym(scene: THREE.Scene, small: boolean): Gym {
  const { paint, dispose } = painter();

  const add = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material | THREE.Material[],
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
  const shadowed = (mesh: THREE.Mesh) => {
    mesh.castShadow = mesh.receiveShadow = !small;
    return mesh;
  };
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const std = (parameters: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ roughness: 0.85, ...parameters });

  const plaster = paint(
    512,
    512,
    (c, w, h) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, w, h);
      c.filter = "blur(2px)";
      speckle(c, w, h, 1500, 0.09);
    },
    [6, 3],
  );
  const slate = std({ color: 0x5a7083, map: plaster });
  const orangeWall = std({ color: 0xf0701c, map: plaster });
  const black = std({ color: 0x0f1012, roughness: 0.6 });
  const steel = std({ color: 0x8b9096, metalness: 0.9, roughness: 0.35 });

  /* ---------------- floor ---------------- */

  const depth = ROOM.front - ROOM.back;
  const middle = (ROOM.front + ROOM.back) / 2;
  const tiles = paint(
    512,
    512,
    (c, w, h) => {
      c.fillStyle = "#a89a86";
      c.fillRect(0, 0, w, h);
      speckle(c, w, h, 500, 0.04);
      c.strokeStyle = "#4b4339";
      c.lineWidth = 5;
      c.strokeRect(0, 0, w, h);
    },
    [24 / 0.8, depth / 0.8],
  );
  const tileFloor = add(
    new THREE.PlaneGeometry(24, depth),
    std({ map: tiles, color: 0xb4aca2, roughness: 0.24 }),
    0,
    0,
    middle,
  );
  tileFloor.rotation.x = -Math.PI / 2;
  tileFloor.receiveShadow = !small;

  // Black puzzle mats, one metre each, with a toothed outer edge.
  const matArea = (x: number, z: number, w: number, d: number, y = 0.012) => {
    const texture = paint(1024, Math.round((1024 * d) / w), (c, cw, ch) => {
      const m = cw / w;
      const tooth = 0.07 * m;
      c.fillStyle = "#16181b";
      c.fillRect(tooth, tooth, cw - tooth * 2, ch - tooth * 2);
      for (let i = 0; i < cw; i += tooth * 2) {
        c.fillRect(i, 0, tooth, ch);
      }
      for (let i = 0; i < ch; i += tooth * 2) c.fillRect(0, i, cw, tooth);
      c.fillStyle = "rgba(255,255,255,.035)";
      for (let i = tooth; i < cw - tooth; i += 9)
        for (let j = tooth + ((i / 9) % 2) * 5; j < ch - tooth; j += 10) c.fillRect(i, j, 5, 3);
      c.strokeStyle = "rgba(0,0,0,.75)";
      c.lineWidth = 2.5;
      c.setLineDash([tooth, tooth * 0.5]);
      for (let i = m; i < cw - 4; i += m) {
        c.beginPath();
        c.moveTo(i, 0);
        c.lineTo(i, ch);
        c.stroke();
      }
      for (let i = m; i < ch - 4; i += m) {
        c.beginPath();
        c.moveTo(0, i);
        c.lineTo(cw, i);
        c.stroke();
      }
    });
    const mat = add(
      new THREE.PlaneGeometry(w, d),
      std({ map: texture, alphaTest: 0.5, roughness: 0.62 }),
      x,
      y,
      z,
    );
    mat.rotation.x = -Math.PI / 2;
    mat.receiveShadow = !small;
  };
  matArea(0, 0, 8, 8, MAT_Y);
  matArea(-9.2, middle, 5.6, depth);
  matArea(8.4, -5.3, 7.2, 7.4);

  // The studio's own mark in the middle of the ring.
  const mark = add(
    new THREE.PlaneGeometry(3.6, 3.6),
    std({
      map: paint(1024, 1024, (c) => {
        c.strokeStyle = "#ff6a1a";
        c.lineWidth = 20;
        c.beginPath();
        c.arc(512, 512, 480, 0, Math.PI * 2);
        c.stroke();
        c.lineWidth = 5;
        c.beginPath();
        c.arc(512, 512, 448, 0, Math.PI * 2);
        c.stroke();
        wordmark(c, 512, 520, 122, "#f1eee8");
        c.fillStyle = "#b9b4ac";
        c.font = "600 40px Manrope, Arial, sans-serif";
        c.textAlign = "center";
        c.fillText("КОЛОМИЯ", 512, 640);
        c.fillText("БОКС", 512, 404);
      }),
      transparent: true,
      roughness: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    0,
    MAT_Y + 0.004,
    0,
  );
  mark.rotation.x = -Math.PI / 2;
  mark.receiveShadow = !small;

  /* ---------------- walls, columns, ceiling ---------------- */

  const wall = (
    w: number,
    h: number,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    turn = 0,
  ) => {
    const mesh = add(new THREE.PlaneGeometry(w, h), material, x, y, z);
    mesh.rotation.y = turn;
    return mesh;
  };
  wall(24, CEILING, orangeWall, 0, CEILING / 2, ROOM.back);
  wall(depth, CEILING, slate, ROOM.left, CEILING / 2, middle, Math.PI / 2);
  wall(depth, CEILING, orangeWall, ROOM.right, CEILING / 2, middle, -Math.PI / 2);
  wall(24, CEILING, slate, 0, CEILING / 2, ROOM.front, Math.PI);

  const roof = add(
    new THREE.PlaneGeometry(24, depth),
    std({
      color: 0x5b6066,
      roughness: 0.85,
      map: plaster,
      bumpMap: plaster,
      bumpScale: 1.2,
    }),
    0,
    CEILING,
    middle,
  );
  roof.rotation.x = Math.PI / 2;

  const white = std({ color: 0xb9b5ae, map: plaster });
  const stripe = std({ color: 0xf0701c, emissive: ORANGE, emissiveIntensity: 0.12 });
  const base = std({ color: 0xa9977d });
  for (const x of [-5.3, 5.3]) {
    add(box(0.62, 0.5, depth), white, x, CEILING - 0.25, middle);
    add(box(0.66, 0.13, depth), stripe, x, CEILING - 0.52, middle);
    for (const z of [-5.6, -0.4]) {
      shadowed(add(box(0.56, CEILING - 0.5, 0.56), slate, x, (CEILING - 0.5) / 2, z));
      add(box(0.6, 0.1, 0.6), base, x, 0.05, z);
    }
  }
  add(box(24, 0.5, 0.3), white, 0, CEILING - 0.25, ROOM.back + 0.16);
  add(box(24, 0.13, 0.34), stripe, 0, CEILING - 0.52, ROOM.back + 0.17);

  /* ---------------- banner on the back wall ---------------- */

  const banner = paint(1536, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#3a3532");
    g.addColorStop(0.55, "#6b3a20");
    g.addColorStop(1, "#d4500f");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#e35a12";
    c.fillRect(0, 34, w, 74);
    c.textBaseline = "middle";
    c.fillStyle = "#f3efe9";
    c.font = "800 38px Manrope, Arial, sans-serif";
    c.fillText("КРАЩІ СПОРТСМЕНИ ШКОЛИ ЄДИНОБОРСТВ", 44, 73);
    c.fillStyle = "#16120f";
    c.font = "800 60px Sora, Arial, sans-serif";
    c.fillText("GBROTEAM", 1100, 74);
    // Team photos, only as outlines of people.
    const photo = (x: number, y: number, pw: number, ph: number, people: number, shirt: string) => {
      c.save();
      c.beginPath();
      c.roundRect(x, y, pw, ph, 16);
      c.clip();
      const p = c.createLinearGradient(0, y, 0, y + ph);
      p.addColorStop(0, "#5b5753");
      p.addColorStop(1, "#24211f");
      c.fillStyle = p;
      c.fillRect(x, y, pw, ph);
      for (let i = 0; i < people; i += 1) {
        const px = x + (pw * (i + 0.5)) / people;
        const s = ph * (0.3 + 0.05 * Math.sin(i * 2.3));
        c.fillStyle = "#b98a6d";
        c.beginPath();
        c.arc(px, y + ph - s * 2.05, s * 0.2, 0, 7);
        c.fill();
        c.fillStyle = shirt;
        c.beginPath();
        c.roundRect(px - s * 0.34, y + ph - s * 1.8, s * 0.68, s * 1.1, s * 0.16);
        c.fill();
        c.fillStyle = "#15161a";
        c.fillRect(px - s * 0.28, y + ph - s * 0.8, s * 0.56, s);
      }
      c.restore();
    };
    photo(44, 140, 760, 336, 7, "#2d56a8");
    photo(840, 140, 300, 160, 6, "#1d1d20");
    photo(1176, 140, 316, 160, 7, "#1d1d20");
    photo(840, 322, 300, 154, 5, "#8e2f1c");
    c.fillStyle = "#e9e6e0";
    c.beginPath();
    c.roundRect(1176, 322, 316, 154, 16);
    c.fill();
    wordmark(c, 1334, 400, 40, "#16120f");
  });
  wall(
    8.1,
    2.7,
    std({
      map: banner,
      roughness: 0.5,
      emissive: 0xffffff,
      emissiveMap: banner,
      emissiveIntensity: 0.16,
    }),
    0,
    1.98,
    ROOM.back + 0.06,
  );
  // Its cord and eyelets.
  add(box(8.5, 0.03, 0.03), steel, 0, 3.35, ROOM.back + 0.08);

  /* ---------------- lettering over the bags ---------------- */

  const sign = paint(1024, 200, (c, w, h) => {
    c.shadowColor = "#ff6a1a";
    c.shadowBlur = 26;
    wordmark(c, w / 2, h / 2, 130, "#fff4e8");
  });
  const signMaterial = new THREE.MeshBasicMaterial({ map: sign, transparent: true });
  wall(6, 1.17, signMaterial, ROOM.left + 0.05, 2.7, -0.6, Math.PI / 2);

  /* ---------------- ring ---------------- */

  const ropeMaterial = std({ color: 0xe9e7e2, roughness: 0.45 });
  const tape = std({ color: 0xb31515 });
  const sag = (x: number) => -0.035 * (1 - (x / HALF) ** 2);
  const ropeGeometry = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(
      [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map(
        (k) => new THREE.Vector3(k * HALF, sag(k * HALF), 0),
      ),
    ),
    32,
    0.034,
    10,
  );
  const sides = [0, 1, 2, 3].map((i) => {
    const side = new THREE.Group();
    side.rotation.y = (i * Math.PI) / 2;
    scene.add(side);
    ROPES.forEach((y, n) => {
      const rope = shadowed(add(ropeGeometry, ropeMaterial, 0, MAT_Y + y, HALF, side));
      const at = -1.1 + n * 0.8;
      const wrap = add(
        new THREE.CylinderGeometry(0.0365, 0.0365, 0.06, 10),
        tape,
        at,
        sag(at),
        0,
        rope,
      );
      wrap.rotation.z = Math.PI / 2;
    });
    return side;
  });

  const vnoks = paint(256, 832, (c, w, h) => {
    c.fillStyle = "#eceae5";
    c.fillRect(0, 0, w, h);
    speckle(c, w, h, 160, 0.05);
    vertical(c, w, h, "V'NOKS", "900 190px 'Arial Black', Impact, sans-serif", "#141416", -22);
    vertical(c, w, h, "professional gear", "italic 600 62px Georgia, serif", "#2b2b2e", 88);
    c.fillStyle = "#c01a1a";
    c.beginPath();
    c.moveTo(20, h - 24);
    c.lineTo(96, h - 96);
    c.lineTo(74, h - 24);
    c.fill();
  });
  const own = paint(256, 832, (c, w, h) => {
    c.fillStyle = "#eceae5";
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w / 2, h / 2);
    c.rotate(-Math.PI / 2);
    wordmark(c, 0, 0, 104, "#141416");
    c.restore();
    c.fillStyle = "#18181a";
    for (const y of [150, 420, 690]) c.fillRect(0, y - 16, 34, 32);
  });
  const leather = std({ color: 0xeceae5, roughness: 0.4 });
  const inner = std({ map: vnoks, roughness: 0.4 });
  const outer = std({ map: own, roughness: 0.4 });
  const padGeometry = box(0.4, 1.28, 0.13);
  for (const x of [-HALF, HALF]) {
    for (const z of [-HALF, HALF]) {
      const corner = new THREE.Group();
      corner.position.set(x, MAT_Y, z);
      // Local +Z looks at the centre of the ring.
      corner.rotation.y = Math.atan2(-x, -z);
      scene.add(corner);
      shadowed(
        add(padGeometry, [leather, leather, leather, leather, inner, outer], 0, 0.86, 0, corner),
      );
      const cap = shadowed(add(box(0.4, 0.05, 0.3), leather, 0, 1.51, -0.08, corner));
      cap.rotation.x = -0.25;
      shadowed(
        add(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 12), steel, 0, 0.75, -0.16, corner),
      );
      add(box(0.5, 0.03, 0.5), black, 0, 0.0, -0.16, corner);
    }
  }
  // A stool and a bucket wait in one corner.
  const red = std({ color: 0xb3201a, roughness: 0.4 });
  shadowed(add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 20), red, 3.75, 0.47, 3.55));
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), steel, 3.75, 0.23, 3.55);
  add(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 20), red, 3.75, 0.03, 3.55);

  /* ---------------- bags ---------------- */

  const booster = paint(1024, 1024, (c, w, h) => {
    c.fillStyle = "#121316";
    c.fillRect(0, 0, w, h);
    for (const x of [w * 0.25, w * 0.75]) {
      c.save();
      c.translate(x, h / 2 + 30);
      c.rotate(Math.PI / 2);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#ece9e4";
      c.font = "900 150px 'Arial Black', Impact, sans-serif";
      c.fillText("BOOSTER", 0, 0);
      c.font = "600 48px Georgia, serif";
      c.letterSpacing = "16px";
      c.fillText("fight gear", 60, 104);
      c.restore();
    }
  });
  const bagMaterial = std({ map: booster, roughness: 0.32 });
  const bagEnd = std({ color: 0x121316, roughness: 0.32 });
  const bagBody = new THREE.CylinderGeometry(0.19, 0.19, 1.2, 28, 1, true);
  const bagCap = new THREE.SphereGeometry(0.19, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const link = new THREE.CylinderGeometry(0.013, 0.013, 0.42, 6);
  const chain = new THREE.CylinderGeometry(0.016, 0.016, 1.05, 6);
  const bags = [-6.4, -3.8, -1.2, 1.4, 4].map((z) => {
    const pivot = new THREE.Group();
    pivot.position.set(-9.3, CEILING - 0.05, z);
    scene.add(pivot);
    add(chain, steel, 0, -0.5, 0, pivot);
    for (const [x, d] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const strap = add(link, black, x * 0.085, -1.2, d * 0.085, pivot);
      strap.rotation.set(-d * 0.4, 0, x * 0.4);
    }
    const bag = shadowed(add(bagBody, bagMaterial, 0, -2.05, 0, pivot));
    bag.rotation.y = 0.2;
    add(bagCap, bagEnd, 0, -1.45, 0, pivot).scale.y = 0.35;
    const bottom = add(bagCap, bagEnd, 0, -2.65, 0, pivot);
    bottom.rotation.x = Math.PI;
    bottom.scale.y = 0.6;
    return pivot;
  });

  /* ---------------- octagon ---------------- */

  const cage = new THREE.Group();
  cage.position.set(8.4, 0, -5.4);
  scene.add(cage);
  const R = 2.75;
  const cageFloor = add(
    new THREE.CylinderGeometry(R, R, 0.12, 8, 1, false, Math.PI / 8),
    [
      black,
      std({
        roughness: 0.3,
        map: paint(512, 512, (c, w, h) => {
          c.fillStyle = "#cfd0cf";
          c.fillRect(0, 0, w, h);
          speckle(c, w, h, 300, 0.05);
          c.fillStyle = "#1d1f22";
          c.beginPath();
          c.ellipse(w / 2, h / 2, 74, 40, -0.2, 0, 7);
          c.fill();
          c.fillStyle = "#cfd0cf";
          c.beginPath();
          c.ellipse(w / 2 + 10, h / 2 + 12, 52, 22, -0.2, 0, 7);
          c.fill();
        }),
      }),
      black,
    ],
    0,
    0.06,
    0,
    cage,
  );
  cageFloor.receiveShadow = !small;
  const mesh = paint(
    128,
    128,
    (c) => {
      c.strokeStyle = "#5d6468";
      c.lineWidth = 9;
      for (const d of [-64, 0, 64, 128]) {
        c.beginPath();
        c.moveTo(d, 0);
        c.lineTo(d + 64, 128);
        c.moveTo(d + 64, 0);
        c.lineTo(d, 128);
        c.stroke();
      }
    },
    [12, 11],
  );
  const wire = std({
    map: mesh,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    metalness: 0.5,
    roughness: 0.5,
  });
  const names = ["FESTA", "МІЖ БУД", "GBROTEAM", "IRONROUND"];
  const posts = names.map((name) =>
    std({
      roughness: 0.4,
      map: paint(128, 896, (c, w, h) => {
        c.fillStyle = "#101114";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#e2560e";
        c.fillRect(0, 0, 8, h);
        c.fillRect(w - 8, 0, 8, h);
        const color = name === "GBROTEAM" || name === "IRONROUND" ? "#ff7a22" : "#eeece7";
        vertical(c, w, h, name, "800 88px Manrope, Arial, sans-serif", color);
      }),
    }),
  );
  const rail = std({
    roughness: 0.4,
    map: paint(1024, 64, (c, w, h) => {
      c.fillStyle = "#101114";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#e2560e";
      c.fillRect(0, h / 2 - 3, w, 6);
      c.fillStyle = "#101114";
      c.fillRect(w / 2 - 170, 0, 340, h);
      c.fillStyle = "#ff7a22";
      c.font = "800 50px Manrope, Arial, sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("GBROTEAM", w / 2, h / 2 + 2);
    }),
  });
  const edge = 2 * R * Math.sin(Math.PI / 8);
  const inset = R * Math.cos(Math.PI / 8);
  for (let i = 0; i < 8; i += 1) {
    const side = new THREE.Group();
    side.rotation.y = (i * Math.PI) / 4;
    cage.add(side);
    add(new THREE.PlaneGeometry(edge, 1.9), wire, 0, 1.06, inset, side);
    add(box(edge, 0.12, 0.12), rail, 0, 2.05, inset, side);
    const post = shadowed(add(box(0.17, 2.1, 0.17), posts[i % 4]!, edge / 2, 1.06, inset, side));
    post.rotation.y = Math.PI / 8;
  }

  /* ---------------- mirror wall ---------------- */

  const mirrorSpan = { from: -1.2, to: 13 };
  const mirrorWidth = mirrorSpan.to - mirrorSpan.from;
  const mirrorZ = (mirrorSpan.from + mirrorSpan.to) / 2;
  const mirrorGeometry = new THREE.PlaneGeometry(mirrorWidth, 2.25);
  let mirror: Reflector | null = null;
  let mirrorEvery = 2;
  if (small) {
    // Phones get a cheap one that repeats the room's light instead of redrawing it.
    wall(
      mirrorWidth,
      2.25,
      std({ color: 0x9aa3ab, metalness: 1, roughness: 0.06 }),
      ROOM.right - 0.05,
      1.98,
      mirrorZ,
      -Math.PI / 2,
    );
  } else {
    mirror = new Reflector(mirrorGeometry, {
      textureWidth: 1024,
      textureHeight: 512,
      color: 0x9ea4aa,
      multisample: 2,
    });
    mirror.position.set(ROOM.right - 0.05, 1.98, mirrorZ);
    mirror.rotation.y = -Math.PI / 2;
    scene.add(mirror);
    // Half the frame rate is enough for a reflection and halves its cost.
    const redraw = mirror.onBeforeRender;
    let frame = 0;
    mirror.onBeforeRender = (...args) => {
      frame += 1;
      if (frame % mirrorEvery === 1 || mirrorEvery === 1) redraw.apply(mirror, args);
    };
  }
  for (let z = mirrorSpan.from; z <= mirrorSpan.to + 0.01; z += mirrorWidth / 7) {
    add(box(0.02, 2.25, 0.02), black, ROOM.right - 0.04, 1.98, z);
  }
  const boards = paint(2048, 128, (c, w, h) => {
    c.fillStyle = "#0f1013";
    c.fillRect(0, 0, w, h);
    c.textAlign = "center";
    c.textBaseline = "middle";
    ["GBROTEAM", "V'NOKS", "", "FESTA", "BOOSTER", ""].forEach((name, i) => {
      const x = (w * (i + 0.5)) / 6;
      if (!name) return wordmark(c, x, h / 2, 40, "#eeece7");
      c.textAlign = "center";
      c.fillStyle = "#d9d6d0";
      c.font = "800 40px Manrope, Arial, sans-serif";
      c.fillText(name, x, h / 2);
    });
  });
  wall(
    mirrorWidth,
    0.84,
    std({ map: boards, roughness: 0.5 }),
    ROOM.right - 0.06,
    0.43,
    mirrorZ,
    -Math.PI / 2,
  );

  /* ---------------- things along the walls ---------------- */

  const wood = std({
    map: paint(256, 256, (c, w, h) => {
      c.fillStyle = "#a97c4b";
      c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 5) {
        c.fillStyle = `rgba(70,40,15,${0.06 + Math.random() * 0.16})`;
        c.fillRect(0, y, w, 2 + Math.random() * 2);
      }
      c.strokeStyle = "rgba(50,28,10,.7)";
      c.lineWidth = 5;
      c.strokeRect(2, 2, w - 4, h - 4);
    }),
    roughness: 0.6,
  });
  shadowed(add(box(0.75, 0.6, 0.6), wood, 4.15, 0.3, -7.5)).rotation.y = 0.2;
  shadowed(add(box(0.6, 0.45, 0.5), wood, -4.4, 0.23, -7.8)).rotation.y = -0.3;
  // Rack with gloves, helmets and balls.
  const rack = new THREE.Group();
  rack.position.set(-7.6, 0, ROOM.back + 0.45);
  scene.add(rack);
  for (const x of [-1.4, 1.4]) add(box(0.05, 1.5, 0.5), steel, x, 0.75, 0, rack);
  const gear = [0xb3201a, 0x17181b, 0xe8e5df, 0x4d2a86, 0x2d56a8, ORANGE].map((color) =>
    std({ color, roughness: 0.35 }),
  );
  const ball = new THREE.SphereGeometry(0.13, 14, 10);
  for (const [row, y] of [0.35, 0.85, 1.35].entries()) {
    add(box(2.85, 0.04, 0.5), black, 0, y, 0, rack);
    for (let i = 0; i < 9; i += 1) {
      const item = add(
        ball,
        gear[(i * 5 + row * 2) % gear.length]!,
        -1.2 + i * 0.3,
        y + 0.13,
        0.05,
        rack,
      );
      item.scale.set(0.85, 0.8 + ((i * 7) % 4) * 0.08, 1.15);
    }
  }
  // Barbell plates against the back wall.
  for (const [x, r] of [
    [2.4, 0.26],
    [2.75, 0.22],
    [3.05, 0.18],
  ] as const) {
    const plate = add(new THREE.CylinderGeometry(r, r, 0.06, 24), black, x, r, ROOM.back + 0.25);
    plate.rotation.x = Math.PI / 2 - 0.15;
  }

  /* ---------------- lamps ---------------- */

  const glowTexture = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,246,232,.75)");
    g.addColorStop(0.25, "rgba(255,238,216,.24)");
    g.addColorStop(1, "rgba(255,230,200,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  interface Lamp {
    glass: THREE.MeshBasicMaterial;
    glow: THREE.SpriteMaterial;
    ring: boolean;
    /** When in the switching-on wave this lamp starts, 0..1 */
    turn: number;
  }
  const lamps: Lamp[] = [];
  const frame = std({ color: 0xd8d5cf });
  const lamp = (x: number, y: number, z: number, w: number, d: number, ring: boolean) => {
    const glass = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const glow = new THREE.SpriteMaterial({
      map: glowTexture,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    add(box(w + 0.08, 0.05, d + 0.08), frame, x, y + 0.012, z);
    add(box(w, 0.05, d), glass, x, y - 0.006, z);
    const halo = new THREE.Sprite(glow);
    halo.position.set(x, y - 0.12, z);
    halo.scale.set(Math.max(w, 0.7) * 3, Math.max(d, 0.7) * 2, 1);
    scene.add(halo);
    lamps.push({ glass, glow, ring, turn: ((lamps.length * 7) % 11) / 11 });
  };
  const top = CEILING - 0.03;
  for (const x of [-1.9, 1.9]) {
    for (const z of [-1.4, 1.9]) lamp(x, top, z, 1.15, 1.15, true);
    for (const z of [-6, 6.4, 11]) lamp(x, top, z, 1.15, 1.15, false);
  }
  for (const x of [-8.6, 8.6]) for (const z of [-5, 1, 7.5]) lamp(x, top, z, 1.15, 1.15, false);
  // Long tubes on the sides of the beams.
  for (const x of [-5.72, -4.88, 4.88, 5.72]) {
    for (const z of [-3, 3.6]) lamp(x, CEILING - 0.2, z, 0.1, 1.7, false);
  }

  return {
    frontRopes: sides[0]?.children ?? [],
    bags,
    light(hall, power, seconds) {
      lamps.forEach(({ glass, glow, ring, turn }, i) => {
        // Tubes blink a couple of times before they catch.
        const k = Math.max(0, Math.min(1, (hall - turn * 0.6) / 0.4));
        const catching = k > 0 && k < 0.8 && Math.sin(seconds * 47 + i * 9) > 0.1 ? 0.25 : 1;
        const on = ring ? power : 0.1 + 0.9 * k * catching;
        glass.color.setRGB(on * 5, on * 4.75, on * 4.4);
        glow.opacity = on * (ring ? 0.8 : 0.65);
      });
      signMaterial.color.setScalar(0.5 + hall * 0.9);
    },
    calmMirror() {
      mirrorEvery = 6;
    },
    dispose() {
      dispose();
      mirror?.dispose();
    },
  };
}

/**
 * A rough copy of the hall in flat colours. It is photographed once and becomes the
 * soft light and the gloss of everything in the scene.
 */
export function buildLightbox() {
  const box = new THREE.Scene();
  const flat = (r: number, g: number, b: number) =>
    new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.BackSide });
  const slate = flat(0.05, 0.07, 0.09);
  const orange = flat(0.34, 0.1, 0.02);
  const depth = ROOM.front - ROOM.back;
  const hall = new THREE.Mesh(new THREE.BoxGeometry(24, CEILING, depth), [
    orange,
    slate,
    flat(0.16, 0.16, 0.17),
    flat(0.13, 0.11, 0.09),
    slate,
    orange,
  ]);
  hall.position.set(0, CEILING / 2, (ROOM.front + ROOM.back) / 2);
  box.add(hall);
  const glass = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 6.7, 6.2) });
  const panel = new THREE.BoxGeometry(1.15, 0.06, 1.15);
  for (const x of [-8.6, -1.9, 1.9, 8.6]) {
    for (const z of [-5.5, -1.4, 1.9, 7]) {
      const lamp = new THREE.Mesh(panel, glass);
      lamp.position.set(x, CEILING - 0.05, z);
      box.add(lamp);
    }
  }
  return box;
}
