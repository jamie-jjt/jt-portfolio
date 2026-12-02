/**
 * The "How I work" scene. One cloud of 6,400 points holds three arrangements
 * and scroll progress blends between them:
 *
 *   A  Listen     six tangled voices, and one clean saffron line cutting through
 *   B  Translate  the same points snapped into four ordered tiers
 *   C  Build      the tiers rise into a stepped tower of modules
 *
 * The saffron points are one story thread. They are the business outcome in
 * Listen, the top tier in Translate and the cap of the tower in Build.
 *
 * Every point owns one position per arrangement (attributes position, aB, aC)
 * and the vertex shader mixes them, so the morph costs one draw call and no
 * CPU work per frame beyond a few uniforms. Drawn additively on a dark ground,
 * so dense areas glow.
 *
 * Loaded lazily; nothing here ships in the initial bundle.
 */
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  ShaderMaterial,
  type Group,
} from 'three';
import type { MotionValue } from 'motion/react';

const TIERS = 4;
const PER_TIER = 1600;
const COUNT = TIERS * PER_TIER;
const GRID = 40;
const PLANE = 3.2;
/** y of each lattice tier in arrangement B, bottom to top */
const LAYER_Y = [-1.05, -0.35, 0.35, 1.05];
/** The saffron tier, which carries the outcome through all three moves. */
const OUTCOME_TIER = 3;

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

/** Six voices in the room: how loud, how fast they change, how fast they drift. */
const VOICES = [
  { amp: 0.9, freq: 1.1, speed: 0.6, y: 0.3, z: -1.0 },
  { amp: 0.7, freq: 1.9, speed: -0.8, y: -0.4, z: 0.6 },
  { amp: 1.1, freq: 0.8, speed: 0.45, y: 0.55, z: -0.4 },
  { amp: 0.55, freq: 2.6, speed: -0.55, y: -0.2, z: 1.1 },
  { amp: 0.8, freq: 1.5, speed: 0.7, y: -0.65, z: 0.1 },
  { amp: 1.0, freq: 2.2, speed: -0.4, y: 0.05, z: -0.8 },
];
const PER_VOICE = (OUTCOME_TIER * PER_TIER) / VOICES.length;
const HALF_WIDTH = 3.3;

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
  const strand = new Float32Array(COUNT * 4);

  for (let i = 0; i < COUNT; i++) {
    const t = Math.floor(i / PER_TIER);
    const j = i % PER_TIER;

    // A: tiers 0 to 2 are six noisy voices; tier 3 is one clean line through the middle.
    // The shader adds the waveform to y, so `position.y` here is only the voice's
    // resting height plus a little thickness.
    const x = (rnd() * 2 - 1) * HALF_WIDTH;
    if (t < OUTCOME_TIER) {
      const voice = VOICES[Math.floor(i / PER_VOICE)];
      a[i * 3] = x;
      a[i * 3 + 1] = voice.y + (rnd() - 0.5) * 0.14;
      a[i * 3 + 2] = voice.z + (rnd() - 0.5) * 0.3;
      strand[i * 4] = voice.amp;
      strand[i * 4 + 1] = voice.freq;
      strand[i * 4 + 2] = 0; // phase is shared per voice, set below
      strand[i * 4 + 3] = voice.speed;
    } else {
      a[i * 3] = x;
      a[i * 3 + 1] = (rnd() - 0.5) * 0.02;
      a[i * 3 + 2] = 0.2 + (rnd() - 0.5) * 0.05;
      strand[i * 4] = 0.6;
      strand[i * 4 + 1] = 1.45;
      strand[i * 4 + 2] = 0;
      strand[i * 4 + 3] = 0.8;
    }

    // B: four 40 x 40 lattices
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

  // Each voice keeps one phase for its whole length so it reads as a single line.
  const phases = VOICES.map((_, k) => 0.9 + k * 1.7);
  for (let i = 0; i < OUTCOME_TIER * PER_TIER; i++) {
    strand[i * 4 + 2] = phases[Math.floor(i / PER_VOICE)];
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(a, 3));
  geometry.setAttribute('aB', new Float32BufferAttribute(b, 3));
  geometry.setAttribute('aC', new Float32BufferAttribute(c, 3));
  geometry.setAttribute('aSeed', new Float32BufferAttribute(seed, 1));
  geometry.setAttribute('aTier', new Float32BufferAttribute(tier, 1));
  geometry.setAttribute('aStrand', new Float32BufferAttribute(strand, 4));
  return geometry;
}

const vertexShader = /* glsl */ `
  attribute vec3 aB;
  attribute vec3 aC;
  attribute float aSeed;
  attribute float aTier;
  attribute vec4 aStrand; // amplitude, frequency, phase, speed
  uniform float uP;
  uniform float uTime;
  uniform float uPx;
  uniform float uSize;
  uniform vec2 uToB;
  uniform vec2 uToC;
  varying float vT1;
  varying float vOutcome;
  varying float vDepth;
  varying float vEdge;

  float ease(float x) { return x * x * (3.0 - 2.0 * x); }

  void main() {
    float r1 = clamp((uP - uToB.x) / (uToB.y - uToB.x), 0.0, 1.0);
    float r2 = clamp((uP - uToC.x) / (uToC.y - uToC.x), 0.0, 1.0);

    // A to B: every point leaves at its own moment, so the voices settle like rain.
    float w1 = 0.55;
    float t1 = ease(clamp((r1 * (1.0 + w1) - aSeed) / w1, 0.0, 1.0));

    // B to C: tiers build from the bottom up, each with a little scatter.
    float w2 = 0.5;
    float delay = aTier * 0.25 + aSeed * 0.25;
    float t2 = ease(clamp((r2 * (1.0 + w2) - delay) / w2, 0.0, 1.0));

    // The waveform. Voices carry a second, faster harmonic, which is what makes
    // them noisy; the outcome line has none and stays clean.
    float outcome = step(2.5, aTier);
    float harmonic = (1.0 - outcome) * 0.35;
    float phase = aStrand.z + uTime * aStrand.w;
    float wave = aStrand.x * (
      sin(aStrand.y * position.x + phase) +
      harmonic * sin(2.7 * aStrand.y * position.x + aStrand.z * 1.7 - uTime * aStrand.w * 1.3)
    );
    vec3 A = vec3(position.x, position.y + wave, position.z);

    vec3 p = mix(A, aB, t1);
    p.y += sin(t1 * 3.14159) * (aSeed - 0.5) * 0.7;
    p = mix(p, aC, t2);
    p.y += sin(t2 * 3.14159) * 0.18 * (1.0 + aTier * 0.35);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float jitter = 0.78 + 0.44 * fract(aSeed * 91.7);
    gl_PointSize = uSize * uPx * jitter * (9.0 / -mv.z) * mix(1.25, 1.05, t1) * (1.0 + 0.35 * outcome);

    vT1 = t1;
    vOutcome = outcome;
    vDepth = smoothstep(12.5, 6.5, -mv.z);
    // The voices fade out toward the panel edges instead of being cut off.
    vEdge = mix(smoothstep(HALF_W, HALF_W - 0.9, abs(position.x)), 1.0, t1);
  }
`.replace(/HALF_W/g, HALF_WIDTH.toFixed(2));

// Colours are authored in sRGB and written straight out (ShaderMaterial skips the
// renderer's output conversion). Blue and sky are lifted for a dark ground; the
// saffron is --pop #ff9e1b. Blending is additive, so intensity is brightness.
const fragmentShader = /* glsl */ `
  varying float vT1;
  varying float vOutcome;
  varying float vDepth;
  varying float vEdge;

  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float glow = pow(1.0 - d, 1.7);
    float core = smoothstep(0.5, 0.0, d);
    float shape = glow * 0.62 + core * 0.55;

    vec3 voice = vec3(0.45, 0.66, 0.96);
    vec3 built = vec3(0.30, 0.60, 1.0);
    vec3 pop = vec3(1.0, 0.62, 0.11);

    vec3 col = mix(voice, built, vT1);
    col = mix(col, pop, vOutcome);

    float level = mix(1.0, 1.55, vT1);
    level = mix(level, 1.0, vOutcome);
    float intensity = shape * level * vEdge * mix(0.6, 1.0, vDepth);
    gl_FragColor = vec4(col, intensity);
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
        blending: AdditiveBlending,
        uniforms: {
          uP: { value: 0 },
          uTime: { value: 0 },
          uPx: { value: 1 },
          uSize: { value: 3.2 },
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
    const p = smooth.current;
    // Reduced motion keeps the scroll-driven morph and drops everything autonomous.
    const t = still ? 0 : state.clock.elapsedTime;

    material.uniforms.uP.value = p;
    material.uniforms.uTime.value = t;
    material.uniforms.uPx.value = state.gl.getPixelRatio();

    // Face-on while the voices read as waves, easing round to a three-quarter view
    // of the tower. The camera also moves in a little over the whole story.
    state.camera.position.z = 9.6 - p * 0.9;
    const g = group.current;
    if (g) {
      g.rotation.x = 0.12 + p * 0.2;
      g.rotation.y = -0.18 + p * 0.85 + t * 0.03;
    }
  });

  return (
    <group ref={group}>
      <points geometry={geometry} material={material} frustumCulled={false} />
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
      camera={{ position: [0, 0, 9.6], fov: 34 }}
      gl={{ alpha: true, antialias: true }}
      frameloop={active ? 'always' : 'never'}
      aria-hidden="true"
    >
      <Cloud progress={progress} still={still} />
    </Canvas>
  );
}
