/**
 * Glyph — the authored icon system.
 *
 * THE SPEC (every glyph obeys all seven rules):
 *  1. Grid        28 x 28 viewBox, live area inset to 3..25, keys on whole units.
 *  2. Stroke      1.5 units, square caps, miter joins. No fills except the accent.
 *  3. Corners     drafted, not rounded. A radius is allowed only where a real
 *                 object would have one (a device shell), never for softness.
 *  4. Accent      exactly one electric-blue element per glyph: either a filled
 *                 pin dot (.glyph-pin) or one accented stroke (.glyph-accent).
 *  5. Mechanism   exactly one moving part, inside <g class="glyph-mech">, whose
 *                 movement states what the icon means — not a generic wiggle.
 *  6. Entrance    every stroke carries pathLength="1" so it line-draws from a
 *                 unitless dash offset, with no JS measurement.
 *  7. Optical     authored to read at 20px, used at 20-64px, stroke scales with
 *                 the box so weight stays constant relative to the drawing.
 *
 * Animation is pure CSS, driven by two data attributes. That keeps icons off
 * both animation engines, so there is no possible conflict with Motion or
 * anime.js, and it costs nothing per frame beyond a compositor transform.
 */
import { useRef, type ReactNode } from 'react';
import { useInView } from 'motion/react';

export type GlyphName =
  // 02 / services
  | 'scope'
  | 'map'
  | 'demo'
  | 'enable'
  | 'bom'
  | 'gtm'
  // 04 / capabilities
  | 'convert'
  | 'dial'
  | 'track'
  | 'chart'
  | 'cart'
  | 'loop'
  | 'queue'
  // 05 / journey
  | 'signal'
  | 'terminal'
  | 'shield'
  // 06 / toolkit
  | 'layers'
  // 08 / contact
  | 'mail'
  | 'phone'
  | 'profile'
  | 'pin'
  // 01 / about method
  | 'inbound'
  | 'build'
  // utility
  | 'arrow'
  | 'check'
  | 'chevron';

const geometry: Record<GlyphName, ReactNode> = {
  /* -------------------- 02 / services -------------------- */

  // A scope frame closing on a subject. Mechanism: the register ticks
  // converge into the lens — the act of narrowing down.
  scope: (
    <>
      <path data-draw pathLength="1" d="M3.5 9.5V3.5h6" />
      <path data-draw pathLength="1" d="M24.5 9.5V3.5h-6" />
      <path data-draw pathLength="1" d="M3.5 18.5v6h6" />
      <path data-draw pathLength="1" d="M24.5 18.5v6h-6" />
      <circle data-draw pathLength="1" cx="14" cy="14" r="5.5" />
      <g className="glyph-mech">
        <path data-draw pathLength="1" d="M14 6.2v2.4M14 19.4v2.4M6.2 14h2.4M19.4 14h2.4" />
      </g>
      <circle className="glyph-pin" cx="14" cy="14" r="1.8" />
    </>
  ),

  // Three systems and the orthogonal routes between them.
  // Mechanism: the pin travels the route it just drew.
  map: (
    <>
      <rect data-draw pathLength="1" x="3.5" y="4.5" width="7" height="7" />
      <rect data-draw pathLength="1" x="17.5" y="9.5" width="7" height="7" />
      <rect data-draw pathLength="1" x="7.5" y="17.5" width="7" height="7" />
      <path data-draw pathLength="1" d="M10.5 8h3.5v5h3.5" />
      <path data-draw pathLength="1" d="M7 11.5v6" />
      <path data-draw pathLength="1" d="M18.5 16.5v4h-4" />
      <g className="glyph-mech">
        <circle className="glyph-pin" cx="7" cy="8" r="1.8" />
      </g>
    </>
  ),

  // A presentation window. Mechanism: the play target grows under the cursor.
  demo: (
    <>
      <rect data-draw pathLength="1" x="3.5" y="5.5" width="21" height="14" />
      <path data-draw pathLength="1" d="M3.5 10h21" />
      <path data-draw pathLength="1" d="M11.5 23.5h5M14 19.5v4" />
      <g className="glyph-mech">
        <path data-draw pathLength="1" d="M12 11.8l5.2 2.9-5.2 2.9z" />
      </g>
      <circle className="glyph-pin" cx="6" cy="7.75" r="1.1" />
    </>
  ),

  // Two parties bracketing a transfer. Mechanism: the payload crosses over.
  enable: (
    <>
      <path data-draw pathLength="1" d="M8.5 4.5h-5v19h5" />
      <path data-draw pathLength="1" d="M19.5 4.5h5v19h-5" />
      <path data-draw pathLength="1" d="M14 6.5v2.5M14 19v2.5" />
      <g className="glyph-mech">
        <rect className="glyph-accent" data-draw pathLength="1" x="10" y="11" width="8" height="6" />
      </g>
    </>
  ),

  // A costed document. Mechanism: the line items extend and the total lands.
  bom: (
    <>
      <path data-draw pathLength="1" d="M5.5 3.5h11l6 6v15h-17z" />
      <path data-draw pathLength="1" d="M16.5 3.5v6h6" />
      <g className="glyph-mech">
        <path data-draw pathLength="1" d="M9 13.5h10" />
        <path data-draw pathLength="1" d="M9 17h10" />
        <path data-draw pathLength="1" d="M9 20.5h5.5" />
      </g>
      <circle className="glyph-pin" cx="18" cy="20.5" r="1.8" />
    </>
  ),

  // A target and the plan to reach it. Mechanism: the trajectory extends.
  gtm: (
    <>
      <circle data-draw pathLength="1" cx="11" cy="17" r="7.5" />
      <circle data-draw pathLength="1" cx="11" cy="17" r="3.8" />
      <g className="glyph-mech">
        <path data-draw pathLength="1" d="M11 17L23 5" />
        <path data-draw pathLength="1" d="M18 4.5h5.5V10" />
      </g>
      <circle className="glyph-pin" cx="11" cy="17" r="1.8" />
    </>
  ),

  /* ------------------ 04 / capabilities ------------------ */

  // Two instruction stacks and a transform gate. Mechanism: the gate advances.
  convert: (
    <>
      <rect data-draw pathLength="1" x="3.5" y="6.5" width="7" height="15" />
      <path data-draw pathLength="1" d="M3.5 11.5h7M3.5 16.5h7" />
      <rect data-draw pathLength="1" x="17.5" y="6.5" width="7" height="15" />
      <path data-draw pathLength="1" d="M17.5 11.5h7M17.5 16.5h7" />
      <g className="glyph-mech">
        <path className="glyph-accent" data-draw pathLength="1" d="M11.5 14h5M14.2 11.6l2.6 2.4-2.6 2.4" />
      </g>
    </>
  ),

  // A weighted dial. Mechanism: the segments rotate one detent.
  dial: (
    <>
      <circle data-draw pathLength="1" cx="14" cy="14" r="10" />
      <path data-draw pathLength="1" d="M14 1.8v3.2" />
      <g className="glyph-mech">
        <path data-draw pathLength="1" d="M14 4v20M4 14h20" />
      </g>
      <circle className="glyph-pin" cx="14" cy="14" r="1.8" />
    </>
  ),

  // A learning staircase with milestones. Mechanism: the milestones step up.
  track: (
    <>
      <path data-draw pathLength="1" d="M3.5 24.5h5.5v-5.5h5.5v-5.5h5.5V8h5.5" />
      <g className="glyph-mech">
        <rect data-draw pathLength="1" x="6.8" y="21.7" width="4.4" height="4.4" />
        <rect data-draw pathLength="1" x="12.3" y="16.2" width="4.4" height="4.4" />
        <rect data-draw pathLength="1" x="17.8" y="10.7" width="4.4" height="4.4" />
      </g>
      <circle className="glyph-pin" cx="24.5" cy="8" r="1.8" />
    </>
  ),

  // A reporting surface. Mechanism: the series grows from the axis.
  chart: (
    <>
      <rect data-draw pathLength="1" x="3.5" y="4.5" width="21" height="19" />
      <path data-draw pathLength="1" d="M3.5 9.5h21" />
      <path data-draw pathLength="1" d="M7 20h14" />
      <g className="glyph-mech">
        <path data-draw pathLength="1" d="M9.5 20v-4.5M14 20v-7.5M18.5 20v-2.5" />
      </g>
      <circle className="glyph-pin" cx="6" cy="7" r="1.1" />
    </>
  ),

  // Basket and approach path. Mechanism: the item drops in.
  cart: (
    <>
      <path data-draw pathLength="1" d="M3.5 6.5h3.8l3 11h11.2" />
      <path data-draw pathLength="1" d="M9.4 9.5h15l-2.2 6H10.8" />
      <circle data-draw pathLength="1" cx="12" cy="22" r="1.9" />
      <circle data-draw pathLength="1" cx="20" cy="22" r="1.9" />
      <g className="glyph-mech">
        <circle className="glyph-pin" cx="16.5" cy="5.5" r="1.8" />
      </g>
    </>
  ),

  // A controller. Mechanism: the action buttons press.
  loop: (
    <>
      <path
        data-draw
        pathLength="1"
        d="M9.5 9.5h9a6 6 0 0 1 5.6 8.1l-1 2.6a2.6 2.6 0 0 1-4.5.6L17 19.2h-6l-1.6 1.6a2.6 2.6 0 0 1-4.5-.6l-1-2.6A6 6 0 0 1 9.5 9.5Z"
      />
      <path data-draw pathLength="1" d="M8.2 14.5h4.4M10.4 12.3v4.4" />
      <g className="glyph-mech">
        <circle className="glyph-accent" data-draw pathLength="1" cx="18.3" cy="13.3" r="1.3" />
        <circle data-draw pathLength="1" cx="21" cy="16" r="1.3" />
      </g>
    </>
  ),

  // A request queue meeting an approval gate. Mechanism: the queue advances.
  queue: (
    <>
      <path data-draw pathLength="1" d="M15 4.5h9.5v19H15" />
      <path className="glyph-accent" data-draw pathLength="1" d="M17.8 14.2l2.3 2.3 4.1-4.8" />
      <g className="glyph-mech">
        <path data-draw pathLength="1" d="M3.5 7.5h8M3.5 14h8M3.5 20.5h8" />
      </g>
    </>
  ),

  /* -------------------- 05 / journey --------------------- */

  // A live transmitter. The only looping glyph on the site, because the loop
  // encodes a fact: this role is current.
  signal: (
    <>
      <g className="glyph-mech">
        <path data-draw pathLength="1" d="M9.4 16.8a6.5 6.5 0 0 1 9.2 0" />
        <path data-draw pathLength="1" d="M5.9 13.2a11.5 11.5 0 0 1 16.2 0" />
        <path data-draw pathLength="1" d="M2.6 9.7a16.3 16.3 0 0 1 22.8 0" />
      </g>
      <circle className="glyph-pin" cx="14" cy="20.5" r="2.2" />
    </>
  ),

  // A shell prompt. Mechanism: the cursor types.
  terminal: (
    <>
      <rect data-draw pathLength="1" x="3.5" y="4.5" width="21" height="19" />
      <path data-draw pathLength="1" d="M3.5 9.5h21" />
      <path data-draw pathLength="1" d="M8 13.5l2.8 2.8L8 19.1" />
      <g className="glyph-mech">
        <path data-draw pathLength="1" d="M13 19.1h6.5" />
      </g>
      <circle className="glyph-pin" cx="6" cy="7" r="1.1" />
    </>
  ),

  // A verified award. Mechanism: the mark is stamped.
  shield: (
    <>
      <path
        data-draw
        pathLength="1"
        d="M14 3.2l9.3 3.6v7.4c0 5.7-4.6 8.7-9.3 9.6-4.7-.9-9.3-3.9-9.3-9.6V6.8z"
      />
      <path data-draw pathLength="1" d="M5.4 11.2h17.2" />
      <g className="glyph-mech">
        <path className="glyph-accent" data-draw pathLength="1" d="M10 16.6l2.9 2.9 5.3-6.1" />
      </g>
    </>
  ),

  /* -------------------- 06 / toolkit --------------------- */

  // A stack of platforms. Mechanism: the lower tiers separate out.
  layers: (
    <>
      <path className="glyph-accent" data-draw pathLength="1" d="M14 3.5l10.5 5-10.5 5-10.5-5z" />
      <g className="glyph-mech">
        <path data-draw pathLength="1" d="M3.5 14l10.5 5 10.5-5" />
        <path data-draw pathLength="1" d="M3.5 19.5l10.5 5 10.5-5" />
      </g>
    </>
  ),

  /* -------------------- 08 / contact --------------------- */

  // Mechanism: the envelope opens.
  mail: (
    <>
      <rect data-draw pathLength="1" x="3.5" y="6.5" width="21" height="15" />
      <path data-draw pathLength="1" d="M3.5 20.5l7.5-5.5M24.5 20.5l-7.5-5.5" />
      <g className="glyph-mech">
        <path className="glyph-accent" data-draw pathLength="1" d="M3.5 8.2L14 15.8l10.5-7.6" />
      </g>
    </>
  ),

  // Mechanism: the call connects outward.
  phone: (
    <>
      <rect data-draw pathLength="1" x="7.5" y="3.5" width="11" height="21" rx="1.5" />
      <path data-draw pathLength="1" d="M7.5 7.5h11" />
      <path data-draw pathLength="1" d="M11 21.5h4" />
      <g className="glyph-mech">
        <path className="glyph-accent" data-draw pathLength="1" d="M21 11a5 5 0 0 1 0 6" />
        <path data-draw pathLength="1" d="M24 8.6a9.5 9.5 0 0 1 0 10.8" />
      </g>
    </>
  ),

  // A profile record. Mechanism: the record fields fill in.
  profile: (
    <>
      <rect data-draw pathLength="1" x="3.5" y="4.5" width="21" height="19" />
      <circle data-draw pathLength="1" cx="10.5" cy="11.5" r="3.2" />
      <path data-draw pathLength="1" d="M5.6 20.5c1.3-2.9 8.5-2.9 9.8 0" />
      <g className="glyph-mech">
        <path className="glyph-accent" data-draw pathLength="1" d="M18 11h4.5M18 15h3.5" />
      </g>
    </>
  ),

  // Mechanism: the marker lifts off its ground.
  pin: (
    <>
      <path
        data-draw
        pathLength="1"
        d="M14 24s7.5-8.2 7.5-13.2a7.5 7.5 0 0 0-15 0C6.5 15.8 14 24 14 24z"
      />
      <path data-draw pathLength="1" d="M9.5 25.5h9" />
      <g className="glyph-mech">
        <circle className="glyph-pin" cx="14" cy="10.8" r="2.6" />
      </g>
    </>
  ),

  /* ------------------ 01 / about method ------------------ */

  // Inbound signal arriving at a listener. Mechanism: the wavefronts close in.
  inbound: (
    <>
      <g className="glyph-mech">
        <path data-draw pathLength="1" d="M11.5 9.6a6 6 0 0 1 0 8.8" />
        <path data-draw pathLength="1" d="M16.5 6.4a11 11 0 0 1 0 15.2" />
        <path data-draw pathLength="1" d="M21.5 3.6a16 16 0 0 1 0 20.8" />
      </g>
      <circle className="glyph-pin" cx="6" cy="14" r="2.2" />
    </>
  ),

  // Modules assembling. Mechanism: the keystone drops into place.
  build: (
    <>
      <rect data-draw pathLength="1" x="3.5" y="14.5" width="9" height="9" />
      <rect data-draw pathLength="1" x="15.5" y="14.5" width="9" height="9" />
      <g className="glyph-mech">
        <rect className="glyph-accent" data-draw pathLength="1" x="9.5" y="4" width="9" height="9" />
      </g>
    </>
  ),

  /* --------------------- utility ------------------------- */

  // Replaces every stray typographic arrow on the site.
  arrow: (
    <>
      <g className="glyph-mech">
        <path data-draw pathLength="1" d="M6.5 21.5L21.5 6.5" />
        <path className="glyph-accent" data-draw pathLength="1" d="M11.5 6.5h10v10" />
      </g>
    </>
  ),

  check: (
    <>
      <circle data-draw pathLength="1" cx="14" cy="14" r="10.5" />
      <g className="glyph-mech">
        <path className="glyph-accent" data-draw pathLength="1" d="M8.8 14.2l3.6 3.6 6.8-7.6" />
      </g>
    </>
  ),

  chevron: (
    <>
      <g className="glyph-mech">
        <path className="glyph-accent" data-draw pathLength="1" d="M6.5 11L14 18.5 21.5 11" />
      </g>
    </>
  ),
};

export type GlyphProps = {
  name: GlyphName;
  /** rendered box in px — authored to stay legible from 20 up to 64 */
  size?: number;
  /** drives the mechanism; wire to selection, hover or live status */
  active?: boolean;
  className?: string;
};

/**
 * Icons are decorative by contract: every one sits beside a real text label,
 * so they are aria-hidden and never carry meaning on their own.
 */
export function Glyph({ name, size = 28, active = false, className = '' }: GlyphProps) {
  const ref = useRef<SVGSVGElement>(null);
  // A low threshold: these boxes are 20-40px, so requiring half of one to be
  // visible is a very narrow window to catch during a fast scroll, and a glyph
  // that misses its cue stays invisible.
  const inView = useInView(ref, { once: true, amount: 0.25 });

  return (
    <svg
      ref={ref}
      className={`glyph ${className}`}
      viewBox="0 0 28 28"
      width={size}
      height={size}
      data-glyph={name}
      data-inview={inView ? 'true' : 'false'}
      data-state={active ? 'active' : 'rest'}
      aria-hidden="true"
      focusable="false"
    >
      {geometry[name]}
    </svg>
  );
}
