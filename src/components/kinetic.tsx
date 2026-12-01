/**
 * Kinetic ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â the reusable motion primitives. Every reveal on this site is one
 * of these, varied by amplitude, delay and direction rather than reinvented.
 *
 * The language, in one line each:
 *   Aperture   a clip window opens. Content never reflows, only the mask moves.
 *   MaskLines  display type rises out of its own baseline mask, line by line.
 *   Converge   grid children arrive inward from the edges of the composition.
 *   Swap       outgoing content shuts, incoming content opens. Used by tabs.
 *   Rail       a hairline fills with scroll progress. Shared page-wide spine.
 *   PlateLink  a full-width destination plate. The primary call to action.
 */
import { useRef, type ReactNode, type RefObject } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  type Variants,
} from 'motion/react';
import { clip, dur, ease, spring, stagger, type ApertureMode } from './kinetics';

/* ------------------------------------------------------------------ */

type ApertureProps = {
  children: ReactNode;
  /** which way the mask opens */
  mode?: ApertureMode;
  delay?: number;
  duration?: number;
  /** fraction of the element that must be visible before it opens */
  amount?: number;
  className?: string;
};

/**
 * The signature reveal: a clip window that opens. Because the element is
 * painted at full size throughout, this costs no layout and never shifts text.
 */
/**
 * THE TRIGGER, AND WHY IT IS ON A WRAPPER
 *
 * An IntersectionObserver reports the intersection of a target's *clipped*
 * box. A shutter that starts at `inset(50% 0 50% 0)` therefore has zero
 * visible area, reports `intersectionRatio: 0` forever, never registers as in
 * view, and never opens. The reveal deadlocks itself, and the section renders
 * as a blank band ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â which is exactly what it did.
 *
 * So the sensor goes on an unclipped wrapper and the clip goes on the child.
 * The caller's className stays on the clipped element, so a grid container
 * passed in as `className` is still the element holding the real children.
 *
 * `amount` is also clamped: a threshold above ~0.3 is unreachable for a block
 * taller than the viewport once the fixed header takes its share.
 */
export function Aperture({
  children,
  mode = 'shutter',
  delay = 0,
  duration = dur.slow,
  amount = 0.15,
  className = '',
}: ApertureProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: Math.min(amount, 0.3) });
  const reduceMotion = useReducedMotion();

  // Reduced motion gets no entrance at all, not a faster one. Content that
  // only appears once you scroll to it is itself motion, and gating it on an
  // observer is what left stray elements transparent.
  if (reduceMotion) {
    return (
      <div className="aperture" data-revealed="true">
        <div className={className}>{children}</div>
      </div>
    );
  }

  return (
    // `data-revealed` lets the subtree react in CSS once the shutter is up. Icons
    // nested in here cannot rely on their own IntersectionObserver: while this
    // element is clipped shut they have zero visible area, so they never get a
    // usable sample and would stay undrawn.
    <div className="aperture" ref={ref} data-revealed={inView ? 'true' : 'false'}>
      <motion.div
        className={className}
        initial={{ clipPath: clip[mode], scale: 1.035 }}
        animate={inView ? { clipPath: clip.open, scale: 1 } : { clipPath: clip[mode], scale: 1.035 }}
        transition={{
          clipPath: { duration, delay, ease: ease.aperture },
          scale: { duration: duration * 1.15, delay, ease: ease.settle },
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

type MaskLinesProps = {
  lines: ReactNode[];
  className?: string;
  delay?: number;
  step?: number;
  /** pass a boolean to drive the reveal externally (the hero gates on preload) */
  trigger?: boolean;
  amount?: number;
  /** per-line rise duration in seconds; defaults to dur.slow */
  duration?: number;
};

/**
 * Display type rising out of per-line masks. The accessible text stays a single
 * contiguous element tree; only presentation spans are added.
 */
export function MaskLines({
  lines,
  className = '',
  delay = 0,
  step = stagger.panel,
  trigger,
  amount = 0.35,
  duration = dur.slow,
}: MaskLinesProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount });
  const reduceMotion = useReducedMotion();
  const shown = trigger ?? inView;

  if (reduceMotion) {
    return (
      <span className={`mask-lines ${className}`}>
        {lines.map((content, index) => (
          <span className="mask-line" key={index}>
            <span className="mask-line-inner">{content}</span>
          </span>
        ))}
      </span>
    );
  }

  const container: Variants = {
    hidden: {},
    shown: { transition: { staggerChildren: step, delayChildren: delay } },
  };
  const line: Variants = {
    hidden: { y: '118%' },
    shown: { y: '0%', transition: { duration, ease: ease.settle } },
  };

  return (
    <motion.span
      ref={ref}
      className={`mask-lines ${className}`}
      variants={container}
      initial="hidden"
      animate={shown ? 'shown' : 'hidden'}
    >
      {lines.map((content, index) => (
        <span className="mask-line" key={index}>
          <motion.span className="mask-line-inner" variants={line}>
            {content}
          </motion.span>
        </span>
      ))}
    </motion.span>
  );
}

/* ------------------------------------------------------------------ */

/** Container for inward-arriving children. Stagger reads centre-outward. */
export function Converge({
  children,
  className = '',
  step = stagger.grid,
  delay = 0.05,
  amount = 0.2,
}: {
  children: ReactNode;
  className?: string;
  step?: number;
  delay?: number;
  amount?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: Math.min(amount, 0.3) });
  const reduceMotion = useReducedMotion();

  if (reduceMotion) return <div className={className}>{children}</div>;

  const container: Variants = {
    hidden: {},
    shown: { transition: { staggerChildren: step, delayChildren: delay } },
  };

  return (
    <motion.div
      ref={ref}
      className={className}
      variants={container}
      initial="hidden"
      animate={inView ? 'shown' : 'hidden'}
    >
      {children}
    </motion.div>
  );
}

/**
 * A child that converges from its own outward direction, so a row of items
 * closes in on the centre rather than all sliding the same way.
 */
export function ConvergeItem({
  children,
  className = '',
  index = 0,
  count = 1,
  axis = 'x',
  distance = 38,
}: {
  children: ReactNode;
  className?: string;
  index?: number;
  count?: number;
  axis?: 'x' | 'y' | 'none';
  distance?: number;
}) {
  const reduceMotion = useReducedMotion();
  const half = (count - 1) / 2;
  const spread = half > 0 ? (index - half) / half : 0;
  const offset = spread * distance;

  if (reduceMotion) return <div className={`cell ${className}`}>{children}</div>;

  const variants: Variants = {
    hidden: {
      opacity: 0,
      scale: 0.93,
      x: axis === 'x' ? offset : 0,
      y: axis === 'y' ? offset : 14,
    },
    shown: {
      opacity: 1,
      scale: 1,
      x: 0,
      y: 0,
      transition: { duration: dur.base, ease: ease.settle },
    },
  };

  // Every ConvergeItem is a cell in a grid or flex track, and the wrapper this
  // adds would otherwise collapse the child's height, so `cell` is built in
  // rather than left for each caller to remember.
  return (
    <motion.div className={`cell ${className}`} variants={variants}>
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */

/**
 * Tab-panel exchange. The outgoing panel shuts, the incoming one opens ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â the
 * same aperture language as the page reveals, at component scale.
 */
export function Swap({
  swapKey,
  children,
  className = '',
  mode = 'curtain',
}: {
  swapKey: string | number;
  children: ReactNode;
  className?: string;
  mode?: ApertureMode;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={swapKey}
        className={className}
        initial={reduceMotion ? { opacity: 0 } : { clipPath: clip[mode], opacity: 0.5 }}
        animate={reduceMotion ? { opacity: 1 } : { clipPath: clip.open, opacity: 1 }}
        exit={reduceMotion ? { opacity: 0 } : { clipPath: clip[mode], opacity: 0 }}
        transition={{
          duration: reduceMotion ? dur.micro : dur.base,
          ease: ease.aperture,
        }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */

/**
 * The page spine. Every section carries one at the same gutter offset, so the
 * eye reads a single continuous blue line running the length of the document
 * even though each section draws its own segment on its own background.
 */
export function Rail({
  targetRef,
  className = '',
}: {
  targetRef: RefObject<HTMLElement | null>;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start 0.9', 'end 0.4'],
  });
  const scaleY = useSpring(scrollYProgress, spring.rail);

  return (
    <div className={`rail ${className}`} aria-hidden="true">
      <motion.i style={{ scaleY: reduceMotion ? 1 : scaleY }} />
    </div>
  );
}

/* ------------------------------------------------------------------ */

type PlateLinkProps = {
  href: string;
  index: string;
  title: ReactNode;
  meta?: ReactNode;
  external?: boolean;
  className?: string;
  tone?: 'ink' | 'light';
};

/**
 * The primary forward affordance. A full-bleed plate rather than a circular
 * magnetic button: it names its destination, spans the composition so it reads
 * as architecture instead of a floating sticker, and gives touch users a target
 * the width of the screen. All feedback is CSS, so it responds on the first frame.
 */
export function PlateLink({
  href,
  index,
  title,
  meta,
  external = false,
  className = '',
  tone = 'ink',
}: PlateLinkProps) {
  return (
    <a
      className={`plate-link plate-link-${tone} ${className}`}
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
    >
      <span className="plate-link-wipe" aria-hidden="true" />
      <span className="plate-link-index">{index}</span>
      <strong className="plate-link-title">{title}</strong>
      <span className="plate-link-track" aria-hidden="true">
        <svg viewBox="0 0 120 12">
          <path className="track-line" d="M0 6h104" />
          <path className="track-head" d="M100 1.5l5.5 4.5-5.5 4.5" />
        </svg>
      </span>
      {meta && <span className="plate-link-meta">{meta}</span>}
    </a>
  );
}

/* ------------------------------------------------------------------ */

/**
 * The section header, used by every chapter from 01 onward so the page has one
 * masthead rhythm: a mono register line that draws itself, then the title
 * rising out of per-line masks.
 *
 * `title` is an array of lines rather than a string with <br>, because the
 * mask has to wrap each line separately and the line breaks are an art
 * direction decision, not a side effect of the measure.
 */
export function PlateHead({
  number,
  label,
  title,
  plate,
  className = '',
}: {
  number: string;
  label: string;
  title: ReactNode[];
  plate?: string;
  className?: string;
}) {
  return (
    <header className={`plate-head ${className}`}>
      <div className="plate-head-register">
        <span className="plate-head-no">{number}</span>
        <span className="plate-head-label">{label}</span>
        <span className="plate-head-rule" aria-hidden="true" />
        {plate && <span className="plate-head-plate">{plate}</span>}
      </div>
      <h2>
        <MaskLines lines={title} step={0.085} />
      </h2>
    </header>
  );
}
