/**
 * Plates — the authored graphic layer.
 *
 * Everywhere the old layout was text-only or flat, a "plate" goes in: a
 * drafted schematic in the same line language as the icon system. They are
 * built from one small vocabulary (box, line, dot, ring, bar, text) so seven
 * very different sections still look like they came out of the same drawing
 * office, and so adding a composition means adding data, not another one-off.
 *
 * anime.js owns the line-draw and the travelling pulses here, and nothing else
 * on the site. Every plate is aria-hidden: the information it illustrates is
 * always present as real text beside it.
 */
import { useRef, type RefObject } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import { spring, usePathPulse, usePlateDraw } from './kinetics';
import type { Shape } from './plate-data';

/* ------------------------------------------------------------------ */
/* Rendering the drawing vocabulary                                    */
/* ------------------------------------------------------------------ */

function strokeClass(accent?: boolean) {
  return accent ? 'plate-stroke plate-accent' : 'plate-stroke';
}

function Shapes({ shapes }: { shapes: Shape[] }) {
  return (
    <>
      {shapes.map((shape, index) => {
        const key = `${shape.k}-${index}`;
        switch (shape.k) {
          case 'box':
            return (
              <g key={key}>
                <rect
                  data-draw
                  pathLength="1"
                  className={strokeClass(shape.accent)}
                  x={shape.x}
                  y={shape.y}
                  width={shape.w}
                  height={shape.h}
                  rx={shape.r}
                />
                {shape.label && (
                  <text
                    data-pop
                    className="plate-text"
                    x={shape.x + shape.w / 2}
                    y={shape.y + shape.h / 2}
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {shape.label}
                  </text>
                )}
              </g>
            );
          case 'line':
            // Dashed guide lines are deliberately not drawn: anime.js has to
            // own stroke-dasharray to draw a path, which would wipe out the
            // dash pattern. They fade in from CSS instead.
            return (
              <path
                key={key}
                data-draw={shape.dash ? undefined : true}
                pathLength={shape.dash ? undefined : '1'}
                data-pulse-path={shape.pulse ? '' : undefined}
                className={`${strokeClass(shape.accent)}${shape.dash ? ' plate-dash' : ''}`}
                d={shape.d}
              />
            );
          case 'dot':
            return (
              <circle
                key={key}
                data-pop
                className={shape.accent ? 'plate-dot plate-dot-accent' : 'plate-dot'}
                cx={shape.x}
                cy={shape.y}
                r={shape.r ?? 4}
              />
            );
          case 'ring':
            return (
              <circle
                key={key}
                data-draw
                pathLength="1"
                className={strokeClass(shape.accent)}
                cx={shape.x}
                cy={shape.y}
                r={shape.r}
              />
            );
          case 'bar':
            return (
              <rect
                key={key}
                data-pop
                className={shape.accent ? 'plate-bar plate-bar-accent' : 'plate-bar'}
                x={shape.x}
                y={shape.y}
                width={shape.w}
                height={shape.h}
              />
            );
          case 'text':
            return (
              <text
                key={key}
                data-pop
                className={shape.accent ? 'plate-text plate-text-accent' : 'plate-text'}
                x={shape.x}
                y={shape.y}
                fontSize={shape.s}
                textAnchor={shape.anchor ?? 'start'}
                dominantBaseline="central"
              >
                {shape.t}
              </text>
            );
        }
      })}
    </>
  );
}

/**
 * Renders a plate and wires its entrance. `replayKey` redraws it — used by the
 * tab panels so switching service or capability re-runs the schematic.
 */
export function Plate({
  shapes,
  viewBox,
  className = '',
  replayKey,
  gridKey,
  pulse = false,
}: {
  shapes: Shape[];
  viewBox: string;
  className?: string;
  replayKey?: string | number;
  gridKey?: string;
  pulse?: boolean;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const inView = usePlateDraw(ref, { replayKey, gridKey });
  usePathPulse(ref, { enabled: pulse });

  return (
    <svg
      ref={ref}
      className={`plate ${className}`}
      viewBox={viewBox}
      data-inview={inView ? 'true' : 'false'}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <Shapes shapes={shapes} />
      {pulse && <circle data-pulse className="plate-pulse" cx="0" cy="0" r="5" />}
    </svg>
  );
}

export function IdentityPlate() {
  const ref = useRef<SVGSVGElement>(null);
  const inView = usePlateDraw(ref, { step: 60 });

  return (
    <svg
      ref={ref}
      className="plate identity-plate"
      viewBox="0 0 320 400"
      data-inview={inView ? 'true' : 'false'}
      aria-hidden="true"
      focusable="false"
    >
      <rect data-draw pathLength="1" className="plate-stroke" x="12" y="12" width="296" height="376" />
      <path data-draw pathLength="1" className="plate-accent plate-stroke" d="M44 76V44h32" />
      <path data-draw pathLength="1" className="plate-accent plate-stroke" d="M276 76V44h-32" />
      <path data-draw pathLength="1" className="plate-accent plate-stroke" d="M44 268v32h32" />
      <path data-draw pathLength="1" className="plate-accent plate-stroke" d="M276 268v32h-32" />
      <text className="identity-monogram" data-pop x="160" y="178" textAnchor="middle">
        JT
      </text>
      <path className="plate-stroke plate-dash" d="M44 172h232" />
      <path data-draw pathLength="1" className="plate-stroke" d="M12 332h296" />
      <text className="plate-text" data-pop x="36" y="356">
        SOLUTIONS ENGINEER
      </text>
      <text className="plate-text" data-pop x="36" y="374">
        CAINTA, RIZAL, PH / GMT+08
      </text>
      <circle data-pop className="plate-dot plate-dot-accent" cx="284" cy="356" r="5" />
      <path className="plate-stroke plate-dash" d="M12 300h296" />
      <g className="identity-scan">
        <path className="plate-accent plate-stroke" d="M12 90h296" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 07 / Credentials — the issuer seal                                  */
/* ------------------------------------------------------------------ */

/** Regular octagon on a 120 box, so every seal is identical except its text. */
const OCTAGON = 'M35 4h50l31 31v50l-31 31H35L4 85V35z';
const OCTAGON_INNER = 'M40 16h40l24 24v40l-24 24H40L16 80V40z';

export function CredentialSeal({
  initials,
  serial,
  active = false,
}: {
  initials: string;
  serial: string;
  active?: boolean;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const inView = usePlateDraw(ref, { step: 70, duration: 620 });

  return (
    <svg
      ref={ref}
      className="plate seal"
      viewBox="0 0 120 120"
      data-inview={inView ? 'true' : 'false'}
      data-state={active ? 'active' : 'rest'}
      aria-hidden="true"
      focusable="false"
    >
      <g className="seal-rotor">
        <path data-draw pathLength="1" className="plate-stroke" d={OCTAGON} />
        <path className="plate-stroke plate-dash" d={OCTAGON_INNER} />
      </g>
      <text className="seal-initials" data-pop x="60" y="56" textAnchor="middle">
        {initials}
      </text>
      <text className="seal-serial" data-pop x="60" y="78" textAnchor="middle">
        {serial}
      </text>
      <g className="seal-mark">
        <path data-draw pathLength="1" className="plate-stroke plate-accent" d="M48 94l6 6 14-16" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* 08 / Contact — the aperture that closes the page                    */
/* ------------------------------------------------------------------ */

/**
 * Six blades drawn as one static plate, then scaled and counter-rotated from
 * scroll progress on the SVG element itself — one transform, one compositor
 * layer. It is the bookend to the hero shutter: the page opens through an
 * aperture and closes through one.
 */
export function ApertureIris({ targetRef }: { targetRef: RefObject<HTMLElement | null> }) {
  const { scrollYProgress } = useScroll({ target: targetRef, offset: ['start 0.9', 'end end'] });
  const smooth = useSpring(scrollYProgress, spring.rail);
  const scale = useTransform(smooth, [0, 1], [0.72, 1.18]);
  const rotate = useTransform(smooth, [0, 1], [-18, 10]);
  const opacity = useTransform(smooth, [0, 0.35, 1], [0.25, 0.7, 0.9]);

  const blades = Array.from({ length: 6 }, (_, i) => {
    const angle = (i * 60 * Math.PI) / 180;
    const next = ((i + 1) * 60 * Math.PI) / 180;
    const R = 150;
    const r = 56;
    const x1 = 160 + Math.cos(angle) * R;
    const y1 = 160 + Math.sin(angle) * R;
    const x2 = 160 + Math.cos(next) * R;
    const y2 = 160 + Math.sin(next) * R;
    const x3 = 160 + Math.cos(next) * r;
    const y3 = 160 + Math.sin(next) * r;
    return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}L${x3.toFixed(1)} ${y3.toFixed(1)}Z`;
  });

  return (
    <motion.svg
      className="plate iris"
      viewBox="0 0 320 320"
      style={{ scale, rotate, opacity }}
      aria-hidden="true"
      focusable="false"
    >
      {blades.map((blade, index) => (
        <path key={index} className="iris-blade" d={blade} />
      ))}
      <circle className="iris-ring" cx="160" cy="160" r="56" />
      <circle className="iris-ring" cx="160" cy="160" r="150" />
    </motion.svg>
  );
}
