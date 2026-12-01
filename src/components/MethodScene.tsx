/**
 * The "How I work" scene. One cloud of 4,096 points holds three arrangements
 * and scroll progress blends between them:
 *
 *   A  Listen     loose signal, with rings closing in on it
 *   B  Translate  the same points snapped into four ordered tiers
 *   C  Build      the tiers rise into a stepped tower of modules, capped in saffron
 *
 * Every point owns one position per arrangement (attributes position, aB, aC)
 * and the vertex shader mixes them, so the morph costs one draw call and no
 * CPU work per frame beyond three uniforms.
 *
 * Loaded lazily; nothing here ships in the initial bundle.
 */
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  BufferGeometry,
  Float32BufferAttribute,
  ShaderMaterial,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from 'three';
import type { MotionValue } from 'motion/react';

const TIERS = 4;
const PER_TIER = 1600;
const COUNT = TIERS * PER_TIER;
const GRID = 40;
const PLANE = 3.2;
/** y of each lattice tier in arrangement B, bottom to top */
const LAYER_Y = [-1.05, -0.35, 0.35, 1.05];

/** Scroll windows (0..1) in which each morph runs. Plateaus sit between them. */
const MORPH = {
  toB: [0.14, 0.4],
  toC: [0.54, 0.8],
} as const;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Box = { c: [number, number, number]; s: [number, number, number] };

/** The tower, bottom tier first. Tier n's points settle onto tier n's boxes. */
const TOWER: Box[][] = [
  [{ c: [0, 0.2, 0], s: [3.0, 0.4, 3.0] }],
  [
    { c: [-0.75, 0.9, -0.75], s: [1.2, 1.0, 1.2] },
    { c: [0.75, 0.9, -0.75], s: [1.2, 1.0, 1.2] },
    { c: [-0.75, 0.9, 0.75], s: [1.2, 1.0, 1.2] },
    { c: [0.75, 0.9, 0.75], s: [1.2, 1.0, 1.2] },
  ],
  [
    { c: [-0.75, 1.85, 0], s: [1.2, 0.9, 2.7] },
    { c: [0.75, 1.85, 0], s: [1.2, 0.9, 2.7] },
  ],
  [{ c: [0, 2.6, 0], s: [2.7, 0.6, 1.1] }],
];
/** Centres the tower on the origin (it spans 0 to 2.9 as authored). */
const TOWER_LIFT = -1.45;
const area = (b: Box) => {
  const [x, y, z] = b.s;
  return 2 * (x * y + y * z + x * z);
};

/** A point on a box: mostly faces, with a share on the edges so the form reads crisply. */
function onBox(box: Box, rnd: () => number): [number, number, number] {
  const { c, s } = box;
  const p = [0, 0, 0];
  if (rnd() < 0.45) {
    const free = Math.floor(rnd() * 3);
    for (let k = 0; k < 3; k++) p[k] = k === free ? (rnd() - 0.5) * s[k] : (rnd() < 0.5 ? -0.5 : 0.5) * s[k];
  } else {
    const faces = [s[1] * s[2], s[0] * s[2], s[0] * s[1]];
    let r = rnd() * (faces[0] + faces[1] + faces[2]);
    let axis = 0;
    if (r > faces[0]) {
      r -= faces[0];
      axis = r > faces[1] ? 2 : 1;
    }
    for (let k = 0; k < 3; k++) p[k] = k === axis ? (rnd() < 0.5 ? -0.5 : 0.5) * s[k] : (rnd() - 0.5) * s[k];
  }
  return [p[0] + c[0], p[1] + c[1] + TOWER_LIFT, p[2] + c[2]];
}

function buildGeometry(): BufferGeometry {
  const rnd = mulberry32(20261201);
  const a = new Float32Array(COUNT * 3);
  const b = new Float32Array(COUNT * 3);
  const c = new Float32Array(COUNT * 3);
  const seed = new Float32Array(COUNT);
  const tier = new Float32Array(COUNT);

  for (let i = 0; i < COUNT; i++) {
    const t = Math.floor(i / PER_TIER);
    const j = i % PER_TIER;

    // A: a loose shell of signal
    const u = rnd() * 2 - 1;
    const theta = rnd() * Math.PI * 2;
    const r = 0.9 + 1.2 * Math.cbrt(rnd());
    const ring = Math.sqrt(1 - u * u);
    a[i * 3] = r * ring * Math.cos(theta);
    a[i * 3 + 1] = r * u * 0.85;
    a[i * 3 + 2] = r * ring * Math.sin(theta);

    // B: four 32 x 32 lattices
    b[i * 3] = ((j % GRID) / (GRID - 1) - 0.5) * PLANE;
    b[i * 3 + 1] = LAYER_Y[t];
    b[i * 3 + 2] = (Math.floor(j / GRID) / (GRID - 1) - 0.5) * PLANE;

    // C: a point on one of this tier's boxes, chosen by surface area
    const boxes = TOWER[t];
    const total = boxes.reduce((sum, box) => sum + area(box), 0);
    let pick = rnd() * total;
    let box = boxes[0];
    for (const candidate of boxes) {
      pick -= area(candidate);
      box = candidate;
      if (pick <= 0) break;
    }
    const placed = onBox(box, rnd);
    c[i * 3] = placed[0];
    c[i * 3 + 1] = placed[1];
    c[i * 3 + 2] = placed[2];

    seed[i] = rnd();
    tier[i] = t;
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(a, 3));
  geometry.setAttribute('aB', new Float32BufferAttribute(b, 3));
  geometry.setAttribute('aC', new Float32BufferAttribute(c, 3));
  geometry.setAttribute('aSeed', new Float32BufferAttribute(seed, 1));
  geometry.setAttribute('aTier', new Float32BufferAttribute(tier, 1));
  return geometry;
}

const vertexShader = /* glsl */ `
  attribute vec3 aB;
  attribute vec3 aC;
  attribute float aSeed;
  attribute float aTier;
  uniform float uP;
  uniform float uTime;
  uniform float uPx;
  uniform float uSize;
  uniform vec2 uToB;
  uniform vec2 uToC;
  varying float vT1;
  varying float vT2;
  varying float vTop;
  varying float vDepth;

  float ease(float x) { return x * x * (3.0 - 2.0 * x); }

  void main() {
    float r1 = clamp((uP - uToB.x) / (uToB.y - uToB.x), 0.0, 1.0);
    float r2 = clamp((uP - uToC.x) / (uToC.y - uToC.x), 0.0, 1.0);

    // A to B: every point leaves at its own moment, so the cloud settles like rain.
    float w1 = 0.55;
    float t1 = ease(clamp((r1 * (1.0 + w1) - aSeed) / w1, 0.0, 1.0));

    // B to C: tiers build from the bottom up, each with a little scatter.
    float w2 = 0.5;
    float delay = aTier * 0.25 + aSeed * 0.25;
    float t2 = ease(clamp((r2 * (1.0 + w2) - delay) / w2, 0.0, 1.0));

    // Signal drifts only while it is still unordered.
    float loose = 1.0 - t1;
    vec3 drift = vec3(
      sin(uTime * 0.6 + aSeed * 40.0),
      cos(uTime * 0.5 + aSeed * 31.0),
      sin(uTime * 0.4 + aSeed * 17.0)
    ) * 0.1 * loose;

    vec3 p = mix(position + drift, aB, t1);
    p.y += sin(t1 * 3.14159) * (aSeed - 0.5) * 0.7;
    p = mix(p, aC, t2);
    p.y += sin(t2 * 3.14159) * 0.18 * (1.0 + aTier * 0.35);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float jitter = 0.78 + 0.44 * fract(aSeed * 91.7);
    gl_PointSize = uSize * uPx * jitter * (8.0 / -mv.z) * mix(1.15, 0.95, t1);

    vT1 = t1;
    vT2 = t2;
    vTop = step(2.5, aTier);
    vDepth = smoothstep(11.0, 5.2, -mv.z);
  }
`;

// Colours are authored in sRGB and written straight out (ShaderMaterial skips
// the renderer's output conversion), matching --blue #0757d9 and --pop #ff9e1b.
const fragmentShader = /* glsl */ `
  varying float vT1;
  varying float vT2;
  varying float vTop;
  varying float vDepth;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.18, d);

    vec3 signal = vec3(0.42, 0.60, 0.86);
    vec3 blue = vec3(0.027, 0.341, 0.851);
    vec3 pop = vec3(1.0, 0.62, 0.106);

    vec3 col = mix(signal, blue, vT1);
    col = mix(col, pop, vTop * vT2);

    float alpha = mix(0.55, 0.95, vT1) * soft * mix(0.45, 1.0, vDepth);
    gl_FragColor = vec4(col, alpha);
  }
`;

type SceneProps = { progress: MotionValue<number>; still: boolean };

function Cloud({ progress, still }: SceneProps) {
  const group = useRef<Group>(null);
  const smooth = useRef(0);
  const geometry = useMemo(buildGeometry, []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uP: { value: 0 },
          uTime: { value: 0 },
          uPx: { value: 1 },
          uSize: { value: 2.8 },
          uToB: { value: [...MORPH.toB] },
          uToC: { value: [...MORPH.toC] },
        },
      }),
    [],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state, delta) => {
    // Scroll is already smoothed upstream; this takes the last of the steps out.
    smooth.current += (progress.get() - smooth.current) * (1 - Math.exp(-7 * delta));
    // Reduced motion keeps the scroll-driven morph and drops everything autonomous.
    const t = still ? 0 : state.clock.elapsedTime;

    material.uniforms.uP.value = smooth.current;
    material.uniforms.uTime.value = t;
    material.uniforms.uPx.value = state.gl.getPixelRatio();

    const g = group.current;
    if (g) {
      g.rotation.x = 0.26;
      g.rotation.y = -0.75 + smooth.current * 1.3 + t * 0.04;
    }
  });

  return (
    <group ref={group}>
      <points geometry={geometry} material={material} frustumCulled={false} />
    </group>
  );
}

/** Three rings closing in on the cloud while it is still unsorted. */
function Signal({ progress, still }: SceneProps) {
  const rings = useRef<(Mesh | null)[]>([]);

  useFrame((state) => {
    const t = still ? 0 : state.clock.elapsedTime;
    const fade = Math.min(1, Math.max(0, (progress.get() - 0.05) / 0.12));
    rings.current.forEach((mesh, i) => {
      if (!mesh) return;
      const phase = (t * 0.2 + i / 3) % 1;
      mesh.scale.setScalar(0.7 + 3.1 * (1 - phase));
      (mesh.material as MeshBasicMaterial).opacity = Math.sin(phase * Math.PI) * 0.42 * (1 - fade);
    });
  });

  return (
    <group>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            rings.current[i] = mesh;
          }}
        >
          <ringGeometry args={[0.992, 1, 128]} />
          <meshBasicMaterial color="#0757d9" transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

export default function MethodScene({
  progress,
  active,
  still,
}: SceneProps & { active: boolean }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 8], fov: 34 }}
      gl={{ alpha: true, antialias: true }}
      frameloop={active ? 'always' : 'never'}
      aria-hidden="true"
    >
      <Signal progress={progress} still={still} />
      <Cloud progress={progress} still={still} />
    </Canvas>
  );
}
