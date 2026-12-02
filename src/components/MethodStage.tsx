import { Suspense, lazy, useRef, useState } from 'react';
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
import { SceneBoundary } from './SceneBoundary';

/* The 3D scene (three.js) is a separate chunk, fetched only when the stage is near the viewport. */
const MethodScene = lazy(() => import('./MethodScene'));

type Move = {
  title: string;
  body: string;
  cue: string;
  figure: string;
  readout: string;
  /** what the two colours in the scene mean during this move */
  legend: [string, string];
};

const MOVES: Move[] = [
  {
    title: 'Listen',
    body: 'I start with discovery. I talk to the business and technical teams to find the real goal behind the request, not just the feature they asked for.',
    cue: 'Many requests, one real business goal',
    figure: 'Finding the real goal',
    readout: 'Discovery · requirements',
    legend: ['Requests', 'Business goal'],
  },
  {
    title: 'Design',
    body: 'I map that goal to the right cloud, data and AI services, then turn it into a clear scope, architecture and cost estimate the customer can approve.',
    cue: 'The requests become a plan, with the goal at the top',
    figure: 'Goal, turned into a plan',
    readout: 'Architecture · scope · BOM',
    legend: ['Plan', 'Business goal'],
  },
  {
    title: 'Build',
    body: 'I stay through delivery: demos and proofs of concept, enablement for the team, and hands-on builds across web, cloud and data.',
    cue: 'The plan becomes working software',
    figure: 'Plan, delivered',
    readout: 'Demo · enablement · build',
    legend: ['Components', 'Release'],
  },
];

/** Scroll fractions where each move starts and ends. The story changes beat at the joins. */
const BANDS = [0, 0.22, 0.6, 1] as const;
/** Deep-link waypoints, parked mid-band for each beat. */
const ANCHORS = [0.08, 0.42, 0.84] as const;

const beatAt = (progress: number) => (progress < BANDS[1] ? 0 : progress < BANDS[2] ? 1 : 2);
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** One step of the process. The active step opens in place; the rail between steps fills as you scroll. */
function MoveRow({
  move,
  index,
  state,
  last,
  progress,
}: {
  move: Move;
  index: number;
  state: 'done' | 'active' | 'idle';
  last: boolean;
  progress: MotionValue<number>;
}) {
  const reduceMotion = useReducedMotion() ?? false;
  const start = BANDS[index];
  const end = BANDS[index + 1];
  const fill = useTransform(progress, (value) => `${clamp01((value - start) / (end - start)) * 100}%`);

  return (
    <li className="method-row" data-state={state}>
      <a
        href={`#method-move-${index + 1}`}
        className="method-row-head"
        aria-current={state === 'active' ? 'step' : undefined}
      >
        <span className="method-node" aria-hidden="true" />
        <span className="method-row-no">{String(index + 1).padStart(2, '0')}</span>
        <span className="method-row-title">{move.title}</span>
      </a>

      <AnimatePresence initial={false}>
        {state === 'active' && (
          <motion.div
            key="body"
            className="method-row-body"
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: dur.base, ease: ease.aperture }}
          >
            <p>{move.body}</p>
            <span className="method-cue">
              <i aria-hidden="true" />
              {move.cue}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {!last && (
        <span className="method-link" aria-hidden="true">
          <motion.i style={{ height: fill }} />
        </span>
      )}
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
      {/* Real anchors so the deep links route through the same smooth-scroll
          handler as every other link on the page. */}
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
            <span>Three steps, in order</span>
          </div>

          <ol className="method-track">
            {MOVES.map((item, i) => (
              <MoveRow
                key={item.title}
                move={item}
                index={i}
                state={i < beat ? 'done' : i === beat ? 'active' : 'idle'}
                last={i === MOVES.length - 1}
                progress={scrollYProgress}
              />
            ))}
          </ol>

          <p className="method-count" aria-hidden="true">
            <b>{String(beat + 1).padStart(2, '0')}</b> / 03 · scroll to move on
          </p>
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

            <div className="method-legend" aria-hidden="true">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={beat}
                  initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: dur.fast, ease: ease.settle }}
                >
                  <i data-k="voice" />
                  {move.legend[0]}
                  <i data-k="outcome" />
                  {move.legend[1]}
                </motion.span>
              </AnimatePresence>
            </div>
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
