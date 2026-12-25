import * as THREE from "three";

/**
 * Colours of a person. Every point knows where it was on the body before the
 * pose was applied, so skin, hair, beard, socks and boots are painted by place.
 */
export interface Skin {
  skin: number;
  hair: number;
  /** How far the hair stands off the head, in metres. */
  volume?: number;
  beard?: number;
  boots: number;
  sole: number;
  tattoo?: boolean;
}

const NOISE = `
  float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z);
  }`;

const HAIR = `
  float hairAt(vec3 p){
    float line = 1.63 + 0.112 * smoothstep(-0.045, 0.075, p.z);
    return step(1.6, p.y) * smoothstep(line, line + 0.012, p.y + 0.012 * sin(p.x * 90.0));
  }`;

const RIM = `
  float edge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 4.0);
  totalEmissiveRadiance += vec3(1.0, 0.62, 0.36) * edge * uRim;`;

interface Shader {
  uniforms: Record<string, { value: unknown }>;
  vertexShader: string;
  fragmentShader: string;
}

export function skinOf(look: Skin) {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.52 });
  material.onBeforeCompile = (shader: Shader) => {
    Object.assign(shader.uniforms, {
      uSkin: { value: new THREE.Color(look.skin) },
      uHair: { value: new THREE.Color(look.hair) },
      uVolume: { value: look.volume ?? 0.008 },
      uBeard: { value: look.beard ?? 0 },
      uBoots: { value: new THREE.Color(look.boots) },
      uSole: { value: new THREE.Color(look.sole) },
      uTattoo: { value: look.tattoo ? 1 : 0 },
      uRim: { value: 0.16 },
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vRest; uniform float uVolume;${NOISE}${HAIR}`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vRest = position;
        transformed += normal * hairAt(position) * uVolume * (0.55 + 0.9 * noise(position * 75.0));`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vRest; uniform vec3 uSkin, uHair, uBoots, uSole;
        uniform float uBeard, uRim, uTattoo;${NOISE}${HAIR}`,
      )
      .replace(
        "#include <color_fragment>",
        `vec3 p = vRest; vec3 q = vec3(abs(p.x), p.yz);
        float grain = noise(p * 42.0);
        vec3 tone = uSkin * (0.92 + 0.12 * grain);
        // Warmer cheeks, elbows and knees.
        tone = mix(tone, uSkin * vec3(1.06, 0.82, 0.76),
          0.5 * smoothstep(0.045, 0.0, distance(q, vec3(0.045, 1.675, 0.075))));
        if (p.z > 0.05 && p.y > 1.6) {
          vec2 gaze = q.xy - vec2(0.031, 1.706);
          tone = mix(tone, tone * 0.72, smoothstep(1.5, 0.6, length(gaze / vec2(0.022, 0.014))));
          tone = mix(tone, vec3(0.72), smoothstep(1.1, 0.85, length(gaze / vec2(0.0135, 0.0068))));
          tone = mix(tone, vec3(0.03, 0.02, 0.015), smoothstep(1.1, 0.8, length(gaze / vec2(0.0062, 0.0068))));
          float brow = length((q.xy - vec2(0.033, 1.728 - q.x * 0.06)) / vec2(0.02, 0.0045));
          tone = mix(tone, uHair, 0.85 * smoothstep(1.2, 0.7, brow));
          float mouth = length((q.xy - vec2(0.0, 1.638)) / vec2(0.02, 0.0035));
          tone = mix(tone, uSkin * vec3(0.62, 0.36, 0.34), smoothstep(1.3, 0.6, mouth));
        }
        float jaw = smoothstep(0.0, 0.014, p.z - 0.012 + (q.x - 0.055) * 0.5)
          * smoothstep(1.565, 1.58, p.y) * smoothstep(1.672, 1.655, p.y - q.x * 0.35)
          * (1.0 - smoothstep(1.25, 0.85, length((q.xy - vec2(0.0, 1.638)) / vec2(0.022, 0.0055))));
        tone = mix(tone, uHair * (0.7 + 0.5 * grain), uBeard * jaw * step(p.y, 1.7));
        float inked = smoothstep(0.5, 0.66, noise(p * 34.0)) * uTattoo;
        inked *= max(step(1.02, p.y) * step(p.y, 1.2) * step(0.3, p.x), step(0.2, p.y) * step(p.y, 0.6) * step(0.0, p.x));
        tone = mix(tone, vec3(0.09, 0.1, 0.12), inked * 0.6);
        tone = mix(tone, uHair * (0.55 + 0.75 * noise(p * vec3(160.0, 60.0, 160.0))), hairAt(p));
        float sock = step(p.y, 0.27);
        tone = mix(tone, vec3(0.8), sock);
        float boot = step(p.y, 0.215 + 0.02 * p.z);
        vec3 leather = uBoots * (0.9 + 0.1 * grain);
        leather = mix(leather, uSole, step(abs(p.y - 0.085 - p.z * 0.25), 0.012) * step(0.0, p.z));
        leather = mix(leather, vec3(0.12), step(abs(fract(p.y * 42.0) - 0.5), 0.16) * step(0.03, p.z) * step(0.075, p.y) * step(q.x, 0.225) * step(0.165, q.x));
        leather = mix(leather, uSole, step(p.y, 0.014));
        tone = mix(tone, leather, boot);
        diffuseColor.rgb *= tone;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.85, hairAt(vRest));",
      )
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>${RIM}`);
  };
  material.customProgramCacheKey = () => "person-skin";
  return material;
}

/** Fabric with folds, a side stripe and an optional print on the chest and the back. */
export function cloth(color: number, options: { stripe?: number; print?: THREE.Texture } = {}) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.82 });
  const { print } = options;
  material.onBeforeCompile = (shader: Shader) => {
    Object.assign(shader.uniforms, {
      uStripe: { value: new THREE.Color(options.stripe ?? color) },
      uPrint: { value: print ?? null },
      uRim: { value: 0.14 },
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vRest; uniform vec3 uStripe; uniform float uRim;
        ${print ? "uniform sampler2D uPrint;" : ""}${NOISE}`,
      )
      .replace(
        "#include <color_fragment>",
        `vec3 p = vRest;
        diffuseColor.rgb *= 0.9 + 0.14 * noise(p * vec3(20.0, 9.0, 20.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, uStripe, step(abs(p.z + 0.005), 0.017) * step(0.12, abs(p.x)) * step(p.y, 1.05));
        ${
          print
            ? `float back = step(p.z, 0.0);
        vec2 size = mix(vec2(0.12, 0.022), vec2(0.27, 0.05), back);
        vec2 at = vec2((p.x - mix(0.075, 0.0, back)) * mix(1.0, -1.0, back), p.y - mix(1.36, 1.35, back)) / size + 0.5;
        if (all(greaterThan(at, vec2(0.0))) && all(lessThan(at, vec2(1.0)))) {
          vec4 ink = texture2D(uPrint, at);
          diffuseColor.rgb = mix(diffuseColor.rgb, ink.rgb, ink.a);
        }`
            : ""
        }`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        float fold = noise(vRest * vec3(24.0, 7.0, 24.0) + vRest.y * 5.0);
        normal = normalize(normal + 0.17 * vec3(dFdx(fold), dFdy(fold), 0.0) / max(0.0015, length(fwidth(vRest))) * 0.028);`,
      )
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>${RIM}`);
  };
  material.customProgramCacheKey = () => (print ? "person-cloth-print" : "person-cloth");
  return material;
}
