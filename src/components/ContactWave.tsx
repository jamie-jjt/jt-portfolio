/**
 * The contact section's "listening line": the same glowing points as the Listen
 * scene in How I Work, laid across the full width of the page.
 *
 * Six voices and one clean saffron line. When the visitor engages (hovers the
 * email button, or picks a time) the voices settle and only the line is left,
 * which is the point: the noise stops and the message gets through. Sending
 * runs a single flare along the line.
 *
 * Loaded lazily. Shares the three.js chunk with MethodScene.
 */
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, ShaderMaterial } from 'three';

const PER_VOICE = 900;
const OUTCOME_COUNT = 1800;

/** Same six voices as the Listen scene, with frequencies scaled for a much wider field. */
const VOICES = [
  { amp: 0.9, freq: 1.1, speed: 0.6, y: 0.3, z: -1.0 },
  { amp: 0.7, freq: 1.9, speed: -0.8, y: -0.4, z: 0.6 },
  { amp: 1.1, freq: 0.8, speed: 0.45, y: 0.55, z: -0.4 },
  { amp: 0.55, freq: 2.6, speed: -0.55, y: -0.2, z: 1.1 },
  { amp: 0.8, freq: 1.5, speed: 0.7, y: -0.65, z: 0.1 },
  { amp: 1.0, freq: 2.2, speed: -0.4, y: 0.05, z: -0.8 },
];
const FREQ_SCALE = 0.55;
const COUNT = VOICES.length * PER_VOICE + OUTCOME_COUNT;
const CAMERA_Z = 9.6;
const FOV = 34;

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

function buildGeometry(): BufferGeometry {
  const rnd = mulberry32(20261202);
  const pos = new Float32Array(COUNT * 3);
  const strand = new Float32Array(COUNT * 4);
  const seed = new Float32Array(COUNT);
  const outcome = new Float32Array(COUNT);
  const voiceCount = VOICES.length * PER_VOICE;

  for (let i = 0; i < COUNT; i++) {
    // x is stored normalised (-1 to 1) and scaled to the visible width in the shader,
    // so the line always spans the screen whatever shape the band is.
    const x = rnd() * 2 - 1;
    if (i < voiceCount) {
      const k = Math.floor(i / PER_VOICE);
      const voice = VOICES[k];
      pos[i * 3] = x;
      pos[i * 3 + 1] = voice.y + (rnd() - 0.5) * 0.14;
      pos[i * 3 + 2] = voice.z + (rnd() - 0.5) * 0.3;
      strand[i * 4] = voice.amp;
      strand[i * 4 + 1] = voice.freq * FREQ_SCALE;
      strand[i * 4 + 2] = 0.9 + k * 1.7;
      strand[i * 4 + 3] = voice.speed;
    } else {
      pos[i * 3] = x;
      pos[i * 3 + 1] = (rnd() - 0.5) * 0.02;
      pos[i * 3 + 2] = 0.2 + (rnd() - 0.5) * 0.05;
      strand[i * 4] = 0.7;
      strand[i * 4 + 1] = 0.55;
      strand[i * 4 + 2] = 0;
      strand[i * 4 + 3] = 0.8;
      outcome[i] = 1;
    }
    seed[i] = rnd();
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geometry.setAttribute('aStrand', new Float32BufferAttribute(strand, 4));
  geometry.setAttribute('aSeed', new Float32BufferAttribute(seed, 1));
  geometry.setAttribute('aOutcome', new Float32BufferAttribute(outcome, 1));
  return geometry;
}

const vertexShader = /* glsl */ `
  attribute vec4 aStrand; // amplitude, frequency, phase, speed
  attribute float aSeed;
  attribute float aOutcome;
  uniform float uTime;
  uniform float uPx;
  uniform float uSize;
  uniform float uHalf;     // half the visible width, in world units
  uniform float uCalm;     // 0 = voices at full volume, 1 = settled
  uniform float uPulseX;   // where the flare is, in world units
  uniform float uPulseAmt;
  varying float vOutcome;
  varying float vEdge;
  varying float vBoost;

  void main() {
    float x = position.x * uHalf;
    float harmonic = (1.0 - aOutcome) * 0.35;
    float phase = aStrand.z + uTime * aStrand.w;
    float wave = aStrand.x * (
      sin(aStrand.y * x + phase) +
      harmonic * sin(2.7 * aStrand.y * x + aStrand.z * 1.7 - uTime * aStrand.w * 1.3)
    );

    float quiet = uCalm * (1.0 - aOutcome);
    float y = position.y * mix(1.0, 0.55, quiet) + wave * mix(1.0, 0.12, quiet);

    vec4 mv = modelViewMatrix * vec4(x, y, position.z, 1.0);
    gl_Position = projectionMatrix * mv;

    float d = x - uPulseX;
    float boost = uPulseAmt * exp(-d * d * 0.35) * aOutcome;
    float jitter = 0.78 + 0.44 * fract(aSeed * 91.7);
    gl_PointSize = uSize * uPx * jitter * (9.0 / -mv.z) * (1.0 + 0.35 * aOutcome + boost * 2.4);

    vOutcome = aOutcome;
    vBoost = boost;
    // Fade out toward both edges instead of being cut off.
    vEdge = smoothstep(1.0, 0.8, abs(position.x));
  }
`;

// sRGB, written straight out; additive blending means intensity is brightness.
// Voices are the same lifted sky-blue as the 3D scene, the line is --pop #ff9e1b.
const fragmentShader = /* glsl */ `
  varying float vOutcome;
  varying float vEdge;
  varying float vBoost;

  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float shape = pow(1.0 - d, 1.7) * 0.62 + smoothstep(0.5, 0.0, d) * 0.55;

    vec3 voice = vec3(0.45, 0.66, 0.96);
    vec3 pop = vec3(1.0, 0.62, 0.11);
    vec3 col = mix(voice, pop, vOutcome);
    col = mix(col, vec3(1.0, 0.92, 0.72), clamp(vBoost, 0.0, 1.0) * 0.6);

    float intensity = shape * mix(0.85, 1.0, vOutcome) * vEdge + vBoost * shape * 1.4;
    gl_FragColor = vec4(col, intensity);
  }
`;

type WaveProps = { calm: boolean; pulseKey: number; still: boolean };

function Wave({ calm, pulseKey, still }: WaveProps) {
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
          uTime: { value: 0 },
          uPx: { value: 1 },
          uSize: { value: 3.2 },
          uHalf: { value: 12 },
          uCalm: { value: 0 },
          uPulseX: { value: 0 },
          uPulseAmt: { value: 0 },
        },
      }),
    [],
  );
  const live = useRef({ calm: 0, lastKey: pulseKey, pulseStart: -100 });

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state, delta) => {
    const s = live.current;
    const now = state.clock.elapsedTime;

    // Settle quickly when asked; reduced motion jumps straight there.
    s.calm += ((calm ? 1 : 0) - s.calm) * (still ? 1 : 1 - Math.exp(-2.6 * delta));

    if (pulseKey !== s.lastKey) {
      s.lastKey = pulseKey;
      s.pulseStart = now;
    }
    const half = Math.tan((FOV * Math.PI) / 360) * CAMERA_Z * (state.size.width / Math.max(1, state.size.height));
    const travel = still ? 2 : (now - s.pulseStart) / 1.5;
    const run = Math.min(1, Math.max(0, travel));
    const eased = run * run * (3 - 2 * run);

    const u = material.uniforms;
    u.uTime.value = still ? 0 : now;
    u.uPx.value = state.gl.getPixelRatio();
    u.uHalf.value = half * 1.02;
    u.uCalm.value = s.calm;
    u.uPulseX.value = (eased * 2.4 - 1.2) * half;
    u.uPulseAmt.value = travel < 0 || travel > 1 ? 0 : Math.min(1, run * 10) * Math.min(1, (1 - run) * 6);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

export default function ContactWave({
  active,
  ...props
}: WaveProps & { active: boolean }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, CAMERA_Z], fov: FOV }}
      gl={{ alpha: true, antialias: true }}
      frameloop={active ? 'always' : 'never'}
      aria-hidden="true"
    >
      <Wave {...props} />
    </Canvas>
  );
}
