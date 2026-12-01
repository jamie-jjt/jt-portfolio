import { Fragment, memo, useEffect, useMemo, useRef, type RefObject } from 'react';
import { ShaderMount, getShaderColorFromString } from '@paper-design/shaders-react';
import {
  ShaderFitOptions,
  defaultObjectSizing,
  meshGradientFragmentShader,
  type PaperShaderElement,
} from '@paper-design/shaders';

/**
 * The hero mesh gradient, plus a water surface the pointer travels through.
 *
 * Two layers, one set of ripples:
 *
 * 1. BACKGROUND — Paper's own MeshGradient fragment shader with one addition:
 *    before the gradient is sampled, its coordinates are pushed by ripples
 *    dropped along the pointer's path, and each crest catches a little light.
 *
 * 2. FOREGROUND — the hero content (name, meta, statement, entry plate, guide
 *    lines) sits in `contentRef`. While any ripple is alive it gets an SVG
 *    displacement filter whose map is built from the same ripples: one
 *    pre-rendered ring image per ripple, placed and scaled to match the
 *    shader's ring, faded through its alpha. When the water is still the
 *    filter is removed entirely, so the text is rendered normally and costs
 *    nothing.
 *
 * At rest neither layer contributes anything: the idle hero is
 * pixel-identical to the stock MeshGradient with plain content above it.
 * Pointer movement never re-renders React.
 */

const MAX_DROPS = 16; // shader ripples
const FG_SLOTS = 6; // foreground ripples (most recent N), keeps the filter light
const LIFE = 1.8; // seconds a ripple stays alive
const SPACING = 22; // css px of travel between dropped ripples
const FG_SCALE = 24; // px of displacement at full strength (max offset = half)
const FILTER_ID = 'hero-water-fg';
const REGION_PAD = 24; // px around the live rings; > max displacement (FG_SCALE / 2)

/* Ring radius as a function of age, in units of the canvas height. The shader
   and the foreground both use it so the two layers ripple in register. */
const RING_R0 = 0.02;
const RING_SPEED = 0.2;
/* Where the ring sits inside the foreground map image (0..1 of half-size). */
const MAP_RING = 0.6;

const WATER_GLSL = /* glsl */ `
uniform vec2 u_resolution;
uniform vec4 u_drops[${MAX_DROPS}]; // x, y in canvas 0..1 (y up), age (s), strength
float g_crest;

vec2 waterOffset() {
  vec2 frag = gl_FragCoord.xy / u_resolution;
  float aspect = u_resolution.x / u_resolution.y;
  vec2 offset = vec2(0.);
  g_crest = 0.;
  for (int i = 0; i < ${MAX_DROPS}; i++) {
    vec4 drop = u_drops[i];
    if (drop.w <= 0.) continue;
    vec2 d = frag - drop.xy;
    d.x *= aspect;
    float r = length(d);
    float age = drop.z;
    // The ring's front travels outward; the wave packet rides on it.
    float band = r - (${RING_R0.toFixed(3)} + age * ${RING_SPEED.toFixed(3)});
    // Beyond this the packet is < 0.03% of peak (under 0.05px of push), so
    // skip the exp/sin for pixels the ring is nowhere near.
    if (abs(band) > .14) continue;
    float packet = exp(-band * band * 420.);
    float wave = sin(band * 95.) * packet;
    float fade = exp(-age * 2.2) * drop.w;
    offset += (d / max(r, 1e-4)) * wave * fade * 0.085;
    g_crest += wave * fade;
  }
  return offset;
}
`;

/* Inject the water term into the stock shader. If a future Paper release
   changes the anchors, fall back to the untouched shader rather than break. */
function buildShader() {
  const src = meshGradientFragmentShader;
  const uvAnchor = 'uv += .5;';
  const colorAnchor = 'opacity = clamp(opacity, 0., 1.);';
  const declAnchor = 'out vec4 fragColor;';
  if (!src.includes(uvAnchor) || !src.includes(colorAnchor) || !src.includes(declAnchor)) {
    return { shader: src, ok: false };
  }
  const shader = src
    .replace(declAnchor, `${declAnchor}\n${WATER_GLSL}`)
    .replace(uvAnchor, `${uvAnchor}\n  uv += waterOffset();`)
    // Crests catch light, troughs fall into shade, so the ring reads as a
    // surface wave rather than a blur.
    .replace(
      colorAnchor,
      `${colorAnchor}\n  color = mix(color, vec3(1.), clamp(g_crest * .22, 0., .3));\n  color *= 1. - clamp(-g_crest * .12, 0., .15);`,
    );
  return { shader, ok: true };
}

const BUILT = buildShader();

/**
 * One ring, drawn once into a displacement map. R/G carry the push direction
 * (128 = none), alpha carries the wave's magnitude so overlapping ripples
 * composite over the neutral base instead of stamping squares on each other.
 */
let mapUrl: string | null = null;
function ringMap() {
  if (mapUrl) return mapUrl;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const image = ctx.createImageData(size, size);
  const half = size / 2;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const dx = (px + 0.5 - half) / half;
      const dy = (py + 0.5 - half) / half;
      const r = Math.hypot(dx, dy);
      const band = r - MAP_RING;
      const envelope = r < 0.98 ? Math.exp(-(band * band) / (2 * 0.13 * 0.13)) : 0;
      const wave = Math.sin(band * 19) * envelope;
      const nx = r > 1e-4 ? dx / r : 0;
      const ny = r > 1e-4 ? dy / r : 0;
      const i = (py * size + px) * 4;
      // Magnitude lives in the colour, alpha stays opaque: encoding it in
      // alpha quantised badly and tore the glyph edges.
      image.data[i] = Math.round(128 + nx * wave * 127);
      image.data[i + 1] = Math.round(128 + ny * wave * 127);
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  mapUrl = canvas.toDataURL('image/png');
  return mapUrl;
}

type Props = {
  colors: string[];
  distortion: number;
  swirl: number;
  grainMixer: number;
  grainOverlay: number;
  speed: number;
  scale: number;
  maxPixelCount: number;
  /** Stop listening to the pointer (offscreen, reduced motion). */
  interactive: boolean;
  /** Hero content that should refract with the water. */
  contentRef?: RefObject<HTMLElement | null>;
};

type Drop = {
  /** Shader coords, canvas 0..1, y up. */
  u: number;
  v: number;
  /** Foreground coords, css px inside the content box. */
  fx: number;
  fy: number;
  /** Canvas height in css px at birth, to size the foreground ring. */
  h: number;
  born: number;
  strength: number;
};

function HeroWater({
  colors,
  distortion,
  swirl,
  grainMixer,
  grainOverlay,
  speed,
  scale,
  maxPixelCount,
  interactive,
  contentRef,
}: Props) {
  const mountRef = useRef<PaperShaderElement>(null);
  const filterRef = useRef<SVGFilterElement>(null);
  const colorKey = colors.join(',');

  const uniforms = useMemo(
    () => ({
      u_colors: colorKey.split(',').map(getShaderColorFromString),
      u_colorsCount: colorKey.split(',').length,
      u_distortion: distortion,
      u_swirl: swirl,
      u_grainMixer: grainMixer,
      u_grainOverlay: grainOverlay,
      u_fit: ShaderFitOptions[defaultObjectSizing.fit],
      u_rotation: defaultObjectSizing.rotation,
      u_scale: scale,
      u_offsetX: defaultObjectSizing.offsetX,
      u_offsetY: defaultObjectSizing.offsetY,
      u_originX: defaultObjectSizing.originX,
      u_originY: defaultObjectSizing.originY,
      u_worldWidth: defaultObjectSizing.worldWidth,
      u_worldHeight: defaultObjectSizing.worldHeight,
      ...(BUILT.ok ? { u_drops: Array.from({ length: MAX_DROPS }, () => [0, 0, 0, 0]) } : {}),
    }),
    [colorKey, distortion, swirl, grainMixer, grainOverlay, scale],
  );

  useEffect(() => {
    if (!BUILT.ok || !interactive) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const el = mountRef.current;
    if (!el) return;

    /* ---- foreground filter wiring ---- */
    const content = contentRef?.current ?? null;
    const filter = filterRef.current;
    const url = content && filter ? ringMap() : null;
    const images: SVGFEImageElement[] = [];
    const alphas: SVGFEColorMatrixElement[] = [];
    if (url && filter) {
      filter.querySelectorAll('feImage').forEach((node) => {
        node.setAttribute('href', url);
        images.push(node);
      });
      filter.querySelectorAll('feColorMatrix').forEach((node) => alphas.push(node));
    }
    const fgOn = !!content && images.length === FG_SLOTS;
    const fgCache: string[] = new Array(FG_SLOTS).fill('');
    const regionNodes = filter ? Array.from(filter.querySelectorAll('[data-region]')) : [];
    let lastRegion = '';
    let filterApplied = false;

    const setFilter = (on: boolean) => {
      if (!content || on === filterApplied) return;
      filterApplied = on;
      content.style.filter = on ? `url(#${FILTER_ID})` : '';
    };

    /* ---- ripple state ---- */
    const drops: (Drop | undefined)[] = [];
    let head = 0;
    let lastX = NaN;
    let lastY = NaN;
    let lastT = 0;
    let raf = 0;
    let rect = el.getBoundingClientRect();
    let contentRect = content?.getBoundingClientRect() ?? null;
    let rectStale = false;

    const markStale = () => {
      rectStale = true;
    };

    const push = (clientX: number, clientY: number, strength: number) => {
      if (rectStale) {
        rect = el.getBoundingClientRect();
        contentRect = content?.getBoundingClientRect() ?? null;
        rectStale = false;
      }
      const u = (clientX - rect.left) / rect.width;
      const v = 1 - (clientY - rect.top) / rect.height;
      if (u < -0.05 || u > 1.05 || v < -0.05 || v > 1.05) return;
      drops[head] = {
        u,
        v,
        fx: contentRect ? clientX - contentRect.left : 0,
        fy: contentRect ? clientY - contentRect.top : 0,
        h: rect.height,
        born: performance.now(),
        strength,
      };
      head = (head + 1) % MAX_DROPS;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const flat: number[][] = Array.from({ length: MAX_DROPS }, () => [0, 0, 0, 0]);

    const tick = () => {
      const now = performance.now();
      let alive = 0;
      for (let i = 0; i < MAX_DROPS; i++) {
        const drop = drops[i];
        const slot = flat[i];
        const age = drop ? (now - drop.born) / 1000 : LIFE;
        if (drop && age < LIFE) {
          slot[0] = drop.u;
          slot[1] = drop.v;
          slot[2] = age;
          slot[3] = drop.strength;
          alive++;
        } else {
          slot[3] = 0;
          drops[i] = undefined;
        }
      }
      // Fresh arrays: the mount caches by value and compares deeply.
      el.paperShaderMount?.setUniforms({ u_drops: flat.map((slot) => slot.slice()) });

      if (fgOn) {
        let fgAlive = 0;
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        // Newest first, so a long stroke keeps the freshest rings.
        for (let k = 0; k < FG_SLOTS; k++) {
          const drop = drops[(head - 1 - k + MAX_DROPS * 2) % MAX_DROPS];
          const image = images[k];
          const alpha = alphas[k];
          let key = 'off';
          let x = -9999;
          let y = -9999;
          let size = 1;
          let a = 0;
          if (drop) {
            const age = (now - drop.born) / 1000;
            const fade = Math.exp(-age * 2.2) * drop.strength;
            a = Math.min(1, fade * 0.75);
            if (a > 0.01) {
              const radius = (RING_R0 + age * RING_SPEED) * drop.h;
              size = (radius / MAP_RING) * 2;
              x = drop.fx - size / 2;
              y = drop.fy - size / 2;
              key = `${x.toFixed(1)},${y.toFixed(1)},${size.toFixed(1)},${a.toFixed(3)}`;
              fgAlive++;
              minX = Math.min(minX, x);
              minY = Math.min(minY, y);
              maxX = Math.max(maxX, x + size);
              maxY = Math.max(maxY, y + size);
            }
          }
          if (fgCache[k] === key) continue;
          fgCache[k] = key;
          image.setAttribute('x', x.toFixed(1));
          image.setAttribute('y', y.toFixed(1));
          image.setAttribute('width', size.toFixed(1));
          image.setAttribute('height', size.toFixed(1));
          // Fade by pulling R/G toward neutral 0.5, not by alpha.
          const o = ((1 - a) * 0.5).toFixed(4);
          const f = a.toFixed(3);
          alpha.setAttribute('values', `${f} 0 0 0 ${o}  0 ${f} 0 0 ${o}  0 0 1 0 0  0 0 0 1 0`);
        }
        if (fgAlive > 0) {
          // Every map primitive only runs over the box the live rings cover
          // (plus a margin larger than the max displacement). Outside it the
          // filter passes the content through untouched, which is exactly
          // what full-region processing produced there anyway.
          const rx = Math.floor(minX - REGION_PAD);
          const ry = Math.floor(minY - REGION_PAD);
          const rw = Math.ceil(maxX - minX + REGION_PAD * 2);
          const rh = Math.ceil(maxY - minY + REGION_PAD * 2);
          const regionKey = `${rx},${ry},${rw},${rh}`;
          if (regionKey !== lastRegion) {
            lastRegion = regionKey;
            for (const node of regionNodes) {
              node.setAttribute('x', String(rx));
              node.setAttribute('y', String(ry));
              node.setAttribute('width', String(rw));
              node.setAttribute('height', String(rh));
            }
          }
        }
        setFilter(fgAlive > 0);
      }

      raf = alive ? requestAnimationFrame(tick) : 0;
      if (!alive) setFilter(false);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const { clientX, clientY, timeStamp } = event;
      if (Number.isNaN(lastX)) {
        lastX = clientX;
        lastY = clientY;
        lastT = timeStamp;
        return;
      }
      const dist = Math.hypot(clientX - lastX, clientY - lastY);
      if (dist < SPACING) return;
      const dt = Math.max(timeStamp - lastT, 1);
      // Faster strokes make bigger waves, capped so a flick does not tear it.
      const strength = Math.min(0.35 + (dist / dt) * 0.35, 1);
      lastX = clientX;
      lastY = clientY;
      lastT = timeStamp;
      push(clientX, clientY, strength);
    };

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      push(event.clientX, event.clientY, 2.2);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('scroll', markStale, { passive: true });
    window.addEventListener('resize', markStale, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      setFilter(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', markStale);
      window.removeEventListener('resize', markStale);
    };
  }, [interactive, contentRef]);

  return (
    <>
      <ShaderMount
        ref={mountRef}
        width="100%"
        height="100%"
        fragmentShader={BUILT.shader}
        uniforms={uniforms}
        speed={speed}
        maxPixelCount={maxPixelCount}
      />
      {contentRef && (
        <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
          <filter
            ref={filterRef}
            id={FILTER_ID}
            x="0"
            y="0"
            width="1"
            height="1"
            filterUnits="objectBoundingBox"
            primitiveUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feFlood data-region floodColor="rgb(128,128,128)" result="flat" />
            {Array.from({ length: FG_SLOTS }, (_, i) => (
              // Primitives must be direct children of <filter>, so no <g>.
              <Fragment key={i}>
                <feImage x="-9999" y="-9999" width="1" height="1" preserveAspectRatio="none" result={`ring${i}`} />
                <feColorMatrix
                  data-region
                  in={`ring${i}`}
                  type="matrix"
                  values="0 0 0 0 .5  0 0 0 0 .5  0 0 1 0 0  0 0 0 1 0"
                  result={`fade${i}`}
                />
                {/* Outside its square the image is transparent; put it on
                    the neutral base so it reads as "no push" there. */}
                <feMerge data-region result={`layer${i}`}>
                  <feMergeNode in="flat" />
                  <feMergeNode in={`fade${i}`} />
                </feMerge>
                {/* Add this ripple's push onto the running sum (centred on
                    0.5), so overlapping rings combine instead of occluding. */}
                <feComposite
                  data-region
                  in={i === 0 ? 'flat' : `sum${i - 1}`}
                  in2={`layer${i}`}
                  operator="arithmetic"
                  k1="0"
                  k2="1"
                  k3="1"
                  k4="-0.5"
                  result={`sum${i}`}
                />
              </Fragment>
            ))}
            {/* Soften the map so the push varies smoothly pixel to pixel;
                without it glyph edges come out stair-stepped. */}
            <feGaussianBlur data-region in={`sum${FG_SLOTS - 1}`} stdDeviation="2.5" result="map" />
            <feDisplacementMap
              data-region
              in="SourceGraphic"
              in2="map"
              scale={FG_SCALE}
              xChannelSelector="R"
              yChannelSelector="G"
              result="bent"
            />
            {/* Splice: untouched content outside the ring box, bent content
                inside it. `flat` covers exactly the box, so it is the mask. */}
            <feComposite in="SourceGraphic" in2="flat" operator="out" result="rest" />
            <feMerge>
              <feMergeNode in="rest" />
              <feMergeNode in="bent" />
            </feMerge>
          </filter>
        </svg>
      )}
    </>
  );
}

export default memo(HeroWater);
