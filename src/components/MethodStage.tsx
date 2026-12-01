import { Component, Suspense, lazy, useRef, useState, type ReactNode } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { dur, ease } from './kinetics';
import { Glyph, type GlyphName } from './Glyph';

/* The 3D scene (three.js) is a separate chunk, fetched only when the stage is near the viewport. */
const MethodScene = lazy(() => import('./MethodScene'));

type Move = {
  glyph: GlyphName;
  letter: string;
  title: string;
  body: string;
  cue: string;
  figure: string;
  readout: string;
};

const MOVES: Move[] = [
  {
    glyph: 'inbound',
    letter: 'A',
    title: 'Listen',
    body: 'Sit in the discovery call and hear the business outcome underneath the feature request.',
    cue: 'Signal in, nothing sorted yet',
    figure: 'Signal, unsorted',
    readout: '4,096 points · unordered',
  },
  {
    glyph: 'convert',
    letter: 'B',
    title: 'Translate',
    body: 'Turn that outcome into an architecture, a scope and a number somebody can sign off.',
    cue: 'Same signal, now in tiers',
    figure: 'Signal, structured',
    readout: '4 tiers · 32 × 32 lattice',
  },
  {
    glyph: 'build',
    letter: 'C',
    title: 'Build',
    body: 'Stay on past the handover and ship the thing, from front end and API to cloud and all.',
    cue: 'Tiers become modules, then a release',
    figure: 'Structure, delivered',
    readout: '4 tiers · assembled',
  },
];

/** Scroll fractions where the story changes beat, and where each beat's deep link lands. */
const BEATS = [0.22, 0.6] as const;
const ANCHORS = [0.08, 0.42, 0.84] as const;

const beatAt = (progress: number) => (progress < BEATS[0] ? 0 : progress < BEATS[1] ? 1 : 2);

/**
 * WebGL can be missing or blocked. The copy still works without the scene, so a
 * failure here must never take the page down with it.
 */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function IndexLink({
  move,
  index,
  current,
  progress,
}: {
  move: Move;
  index: number;
  current: boolean;
  progress: MotionValue<number>;
}) {
  // Each segment fills while the scroll is inside its third of the story.
  const fill = useTransform(progress, (value) => `${Math.min(1, Math.max(0, value * 3 - index)) * 100}%`);
  return (
    <li>
      <a
        href={`#method-move-${index + 1}`}
        className="method-index-link"
        aria-current={current ? 'step' : undefined}
      >
        <span className="method-index-bar" aria-hidden="true">
          <motion.i style={{ width: fill }} />
        </span>
        <span className="method-index-label">
          <Glyph name={move.glyph} size={22} active={current} />
          <b>{move.letter}</b>
          <span>{move.title}</span>
        </span>
      </a>
    </li>
  );
}

export function MethodStage() {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const near = useInView(ref, { margin: '800px 0px 800px 0px', once: true });
  const live = useInView(ref, { margin: '120px 0px 120px 0px' });
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [beat, setBeat] = useState(0);
  const meter = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    const next = beatAt(value);
    setBeat((previous) => (previous === next ? previous : next));
  });

  const move = MOVES[beat];

  return (
    <div className="method" id="method" ref={ref}>
      {/* Deep-link waypoints, parked mid-band for each beat. Real anchors so they
          route through the same smooth-scroll handler as every other link. */}
      {ANCHORS.map((at, i) => (
        <i
          key={i}
          id={`method-move-${i + 1}`}
          className="method-anchor"
          style={{ top: `calc((100% - 100vh) * ${at})` }}
          aria-hidden="true"
        />
      ))}

      <div className="method-sticky">
        <div className="method-copy">
          <div className="method-register">
            <span>How I work</span>
            <span className="method-rule" aria-hidden="true" />
            <span>Three moves, in order</span>
          </div>

          <div className="method-beat-wrap">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={`letter-${move.letter}`}
                className="method-letter"
                aria-hidden="true"
                initial={reduceMotion ? false : { opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -28 }}
                transition={{ duration: dur.base, ease: ease.settle }}
              >
                {move.letter}
              </motion.span>
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={move.title}
                className="method-beat"
                initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: dur.base, ease: ease.settle }}
              >
                <span className="method-step">
                  Move {move.letter} / 03
                </span>
                <h3>{move.title}</h3>
                <p>{move.body}</p>
                <span className="method-cue">
                  <i aria-hidden="true" />
                  {move.cue}
                </span>
              </motion.div>
            </AnimatePresence>
          </div>

          <ol className="method-index">
            {MOVES.map((item, i) => (
              <IndexLink key={item.title} move={item} index={i} current={i === beat} progress={scrollYProgress} />
            ))}
          </ol>
        </div>

        <figure className="method-view">
          <div className="method-canvas">
            {near && (
              <SceneBoundary>
                <Suspense fallback={null}>
                  <MethodScene progress={scrollYProgress} active={live} still={reduceMotion} />
                </Suspense>
              </SceneBoundary>
            )}
          </div>

          <figcaption className="method-hud">
            <span className="method-hud-fig">
              Fig. 01.{beat + 1} <b>{move.figure}</b>
            </span>
            <span className="method-hud-readout">{move.readout}</span>
          </figcaption>

          <div className="method-meter" aria-hidden="true">
            <motion.i style={{ width: meter }} />
          </div>
        </figure>
      </div>
    </div>
  );
}
