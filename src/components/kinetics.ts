/**
 * Kinetics — the single source of truth for motion tokens and the shared
 * animation plumbing used from section 02 ("What I do") onward.
 *
 * Engine ownership (never animate the same element property from two engines):
 *   CSS       — icon line-draw + icon mechanisms, hairline rules, hover/focus affordance.
 *   Motion    — layout, presence, gesture, scroll-linked, everything React-state driven.
 *   anime.js  — decorative SVG "plate" line-draw timelines and motion-path pulses only.
 *               Lives exclusively inside aria-hidden SVG and is never gesture driven.
 */
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { useInView, useReducedMotion } from 'motion/react';

export type Cubic = [number, number, number, number];

/** Four curves, each with a job. Do not add a fifth without a reason. */
export const ease: Record<'aperture' | 'settle' | 'mech' | 'exit', Cubic> = {
  /** expo in-out — things closing in and opening out. The signature curve. */
  aperture: [0.76, 0, 0.24, 1],
  /** expo out — arrivals, entrances, anything that should land and stop. */
  settle: [0.16, 1, 0.3, 1],
  /** symmetric — mechanical parts of an icon engaging. */
  mech: [0.65, 0, 0.35, 1],
  /** quart in — departures, which should accelerate away. */
  exit: [0.5, 0, 0.75, 0],
};

/** Duration ladder. Amplitude follows importance: micro controls, epic hero moments. */
export const dur = {
  micro: 0.18,
  fast: 0.32,
  base: 0.55,
  slow: 0.9,
  epic: 1.4,
} as const;

export const spring = {
  /** direct manipulation / press feedback */
  press: { type: 'spring', stiffness: 420, damping: 32, mass: 0.6 },
  /** elements arriving at rest with a little weight */
  settle: { type: 'spring', stiffness: 240, damping: 24, mass: 0.7 },
  /** scroll-linked smoothing (passed to useSpring, so no `type`) */
  rail: { stiffness: 90, damping: 26, mass: 0.4 },
} as const;

/** Stagger communicates reading order and causality, not decoration. */
export const stagger = {
  row: 0.045,
  grid: 0.055,
  glyph: 0.07,
  panel: 0.09,
} as const;

/**
 * Aperture geometry. Content is always painted at full size; only the clip
 * window moves, so a reveal never reflows text or shifts layout.
 */
export const clip = {
  /** two bands meeting at the horizontal centre line */
  shutter: 'inset(50% 0% 50% 0%)',
  /** two bands meeting at the vertical centre line */
  curtain: 'inset(0% 50% 0% 50%)',
  /** a small central window that opens on all four sides */
  iris: 'inset(34% 22% 34% 22%)',
  /** single top-down wipe */
  blade: 'inset(0% 0% 100% 0%)',
  /** opens from the leading edge — used for list rows */
  edge: 'inset(0% 100% 0% 0%)',
  open: 'inset(0% 0% 0% 0%)',
} as const;

export type ApertureMode = Exclude<keyof typeof clip, 'open'>;

/* ------------------------------------------------------------------ */
/* anime.js bridge — lazy loaded so it never costs anything on paint. */
/* ------------------------------------------------------------------ */

type AnimeModule = typeof import('animejs');

/**
 * Only the five functions this site actually uses. Destructuring named exports
 * in the dynamic import (rather than holding the whole namespace and reaching
 * into it) gives Rollup static bindings it can tree-shake, which is worth
 * roughly a third of the chunk.
 */
type AnimeKit = {
  createTimeline: AnimeModule['createTimeline'];
  createDrawable: AnimeModule['createDrawable'];
  createMotionPath: AnimeModule['createMotionPath'];
  stagger: AnimeModule['stagger'];
  animate: AnimeModule['animate'];
};

let animePromise: Promise<AnimeKit> | null = null;

export function loadAnime(): Promise<AnimeKit> {
  animePromise ??= import('animejs').then(
    ({ createTimeline, createDrawable, createMotionPath, stagger, animate }) => ({
      createTimeline,
      createDrawable,
      createMotionPath,
      stagger,
      animate,
    }),
  );
  return animePromise;
}

type IdleWindow = Window & {
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
};

/** Warm the anime.js chunk during idle time, after the first paint. */
export function prefetchAnime(): void {
  if (typeof window === 'undefined') return;
  const run = () => {
    void loadAnime();
  };
  const idle = (window as IdleWindow).requestIdleCallback;
  if (idle) idle(run, { timeout: 2500 });
  else window.setTimeout(run, 1400);
}

type PlateDrawOptions = {
  /** change this to replay the draw (e.g. the active tab index) */
  replayKey?: string | number;
  /** milliseconds before the first line starts */
  delay?: number;
  /** milliseconds per line */
  duration?: number;
  /** milliseconds between lines */
  step?: number;
  /** "columns x rows" to stagger a 2D grid outward from its centre */
  gridKey?: string;
};

/**
 * Draws every `[data-draw]` geometry inside a decorative SVG once it scrolls
 * into view, and redraws when `replayKey` changes.
 *
 * Fails safe: the geometry is fully stroked in markup, so if anime.js never
 * loads, or reduced motion is on, the plate simply renders finished.
 *
 * @returns whether the plate is in view, for the CSS-driven accent pops.
 */
export function usePlateDraw(
  ref: RefObject<SVGSVGElement | null>,
  options: PlateDrawOptions = {},
): boolean {
  const { replayKey = 0, delay = 0, duration = 720, step = 46, gridKey } = options;
  const reduceMotion = useReducedMotion();
  // Latched on purpose. This flag also drives the CSS accent pops, so an
  // unlatched observer made labels and dots vanish again whenever a plate was
  // only partly on screen. Replays still work: `replayKey` is an effect dep.
  const inView = useInView(ref, { once: true, amount: 0.2 });

  useEffect(() => {
    const root = ref.current;
    if (!root || reduceMotion || !inView) return;

    let cancelled = false;
    let timeline: { revert: () => void } | null = null;

    void loadAnime().then((anime) => {
      if (cancelled || ref.current !== root) return;
      const lines = Array.from(root.querySelectorAll<SVGGeometryElement>('[data-draw]'));
      if (!lines.length) return;

      const parsed = gridKey?.split('x').map(Number);
      const grid =
        parsed && parsed.length === 2 && parsed.every((n) => Number.isFinite(n))
          ? ([parsed[0], parsed[1]] as [number, number])
          : undefined;

      const drawables = lines.flatMap((line) => anime.createDrawable(line));
      const tl = anime.createTimeline({ defaults: { ease: 'outQuart' } });
      tl.add(
        drawables,
        {
          draw: ['0 0', '0 1'],
          duration,
          delay: grid
            ? anime.stagger(step, { grid, from: 'center' })
            : anime.stagger(step),
        },
        delay,
      );
      timeline = tl;
    });

    return () => {
      cancelled = true;
      timeline?.revert();
    };
  }, [ref, reduceMotion, inView, replayKey, delay, duration, step, gridKey]);

  return inView;
}

/**
 * Sends a dot travelling along a decorative SVG path, forever, while visible.
 * anime.js owns this because Motion has no motion-path helper.
 */
export function usePathPulse(
  ref: RefObject<SVGSVGElement | null>,
  options: {
    enabled?: boolean;
    pathSelector?: string;
    pulseSelector?: string;
    duration?: number;
  } = {},
): void {
  const {
    enabled = true,
    pathSelector = '[data-pulse-path]',
    pulseSelector = '[data-pulse]',
    duration = 3200,
  } = options;
  const reduceMotion = useReducedMotion();
  const inView = useInView(ref, { amount: 0.2 });

  useEffect(() => {
    const root = ref.current;
    if (!root || !enabled || reduceMotion || !inView) return;

    let cancelled = false;
    let animation: { revert: () => void } | null = null;

    void loadAnime().then((anime) => {
      if (cancelled || ref.current !== root) return;
      const path = root.querySelector<SVGPathElement>(pathSelector);
      const pulse = root.querySelector<SVGElement>(pulseSelector);
      if (!path || !pulse) return;
      const motionPath = anime.createMotionPath(path);
      animation = anime.animate(pulse, {
        translateX: motionPath.translateX,
        translateY: motionPath.translateY,
        duration,
        ease: 'inOutSine',
        loop: true,
      });
    });

    return () => {
      cancelled = true;
      animation?.revert();
    };
  }, [ref, enabled, reduceMotion, inView, pathSelector, pulseSelector, duration]);
}

/* ------------------------------------------------------------------ */
/* Layout measurement                                                 */
/* ------------------------------------------------------------------ */

/**
 * Observed box of an element, for layouts that must recompose rather than
 * shrink. Both axes are reported so a coordinate-space layout can map onto a
 * box of any proportion — which means CSS stays free to choose the height
 * instead of being locked to an aspect ratio the maths depends on.
 */
export function useMeasuredSize(ref: RefObject<Element | null>): {
  width: number;
  height: number;
} {
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const read = (width: number, height: number) =>
      setSize((previous) =>
        Math.abs(previous.width - width) < 1 && Math.abs(previous.height - height) < 1
          ? previous
          : { width, height },
      );
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) read(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(element);
    const box = element.getBoundingClientRect();
    read(box.width, box.height);
    return () => observer.disconnect();
  }, [ref]);

  return size;
}

/* ------------------------------------------------------------------ */
/* Tabs — one WAI-ARIA APG implementation, shared by every switcher.   */
/* ------------------------------------------------------------------ */

type TabRailOptions = {
  id: string;
  label: string;
  count: number;
  active: number;
  onChange: (index: number) => void;
  orientation?: 'vertical' | 'horizontal';
};

/**
 * Roving-tabindex tabs with arrow/Home/End support and automatic activation
 * on focus. Panels are cheap here, so following focus is the right APG default.
 */
export function useTabRail({
  id,
  label,
  count,
  active,
  onChange,
  orientation = 'vertical',
}: TabRailOptions) {
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const moveTo = (next: number) => {
    const index = ((next % count) + count) % count;
    onChange(index);
    tabs.current[index]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const back = orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
    const forward = orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight';
    if (event.key === forward) moveTo(active + 1);
    else if (event.key === back) moveTo(active - 1);
    else if (event.key === 'Home') moveTo(0);
    else if (event.key === 'End') moveTo(count - 1);
    else return;
    event.preventDefault();
  };

  return {
    railProps: {
      role: 'tablist' as const,
      'aria-label': label,
      'aria-orientation': orientation,
      onKeyDown,
    },
    tabProps: (index: number) => ({
      ref: (element: HTMLButtonElement | null) => {
        tabs.current[index] = element;
      },
      type: 'button' as const,
      role: 'tab' as const,
      id: `${id}-tab-${index}`,
      'aria-selected': index === active,
      'aria-controls': `${id}-panel`,
      tabIndex: index === active ? 0 : -1,
      onClick: () => onChange(index),
    }),
    panelProps: {
      role: 'tabpanel' as const,
      id: `${id}-panel`,
      'aria-labelledby': `${id}-tab-${active}`,
      tabIndex: -1,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Small content helpers                                              */
/* ------------------------------------------------------------------ */

export type Metric = { figure: string | null; label: string };

/**
 * Splits a "40+ sessions · 25+ partners" highlight string into metric chips.
 * Degrades to a single label chip when there is no leading figure.
 */
export function parseMetrics(highlight: string): Metric[] {
  return highlight
    .split('·')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = /^([\d][\d\s+\u2013\u2014/.,-]*)\s+(.+)$/.exec(part);
      if (!match) return { figure: null, label: part };
      return { figure: match[1].trim(), label: match[2].trim() };
    });
}
