import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { clip, dur, ease, spring } from './kinetics';
import { CountUp, VizFrame } from './ServiceKit';
import { ScopeConsole, ServiceBuilder } from './ServiceLive';

/* ================================================================== */
/* Demos — one demo, re-cut for the room                               */
/* ================================================================== */

const LENSES = {
  executive: {
    label: 'Executive',
    room: 'CFO, programme lead',
    line: 'Outcome, cost and timeline. No jargon.',
    hero: { value: 28, prefix: '-', suffix: '%', caption: 'cost vs. today' },
    rows: [
      { name: 'Time to value', value: 72, text: '6 weeks' },
      { name: 'Delivery risk', value: 24, text: 'Low' },
      { name: 'Budget confidence', value: 88, text: 'High' },
    ],
  },
  engineering: {
    label: 'Engineering',
    room: 'Architects, platform team',
    line: 'Live walkthrough, trade-offs, the hard questions.',
    hero: { value: 9, prefix: '', suffix: '/12', caption: 'failure modes shown live' },
    rows: [
      { name: 'Throughput headroom', value: 84, text: 'Scales linearly' },
      { name: 'Integration effort', value: 38, text: 'Two connectors' },
      { name: 'Operational load', value: 30, text: 'Mostly managed' },
    ],
  },
} as const;

function DemoLens() {
  const [lens, setLens] = useState<keyof typeof LENSES>('executive');
  const reduceMotion = useReducedMotion();
  const spec = LENSES[lens];

  return (
    <VizFrame
      title="One demo, two rooms"
      chip={{ text: `Room: ${spec.room}` }}
      note="Illustrative figures."
    >
      <div className="viz-switch viz-switch-wide" role="group" aria-label="Audience">
        {(Object.keys(LENSES) as (keyof typeof LENSES)[]).map((key) => (
          <button key={key} type="button" aria-pressed={lens === key} onClick={() => setLens(key)}>
            {LENSES[key].label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={lens}
          className="lens-stage"
          initial={reduceMotion ? false : { clipPath: clip.curtain, opacity: 0.4 }}
          animate={{ clipPath: clip.open, opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: dur.base, ease: ease.aperture }}
        >
          <div className="lens-hero">
            <strong>
              <CountUp value={spec.hero.value} prefix={spec.hero.prefix} suffix={spec.hero.suffix} />
            </strong>
            <span>{spec.hero.caption}</span>
          </div>

          <p className="lens-line">{spec.line}</p>

          <ul className="lens-rows">
            {spec.rows.map((row, i) => (
              <li key={row.name}>
                <div className="lens-row-top">
                  <span>{row.name}</span>
                  <strong>{row.text}</strong>
                </div>
                <div className="lens-bar">
                  <motion.i
                    initial={{ width: reduceMotion ? `${row.value}%` : '0%' }}
                    animate={{ width: `${row.value}%` }}
                    transition={reduceMotion ? { duration: 0 } : { ...spring.settle, delay: 0.12 + i * 0.07 }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </motion.div>
      </AnimatePresence>
    </VizFrame>
  );
}

/* ================================================================== */
/* Enablement — topics feed a readiness core                           */
/* ================================================================== */

const CX = 200;
const CY = 130;
const RX = 140;
const RY = 90;

const TOPICS = [
  { id: 'sales', label: 'Sales', outcome: 'Pitches the solution without you in the room.', angle: -90 },
  { id: 'tech', label: 'Technical', outcome: 'Answers architecture questions with confidence.', angle: -18 },
  { id: 'position', label: 'Positioning', outcome: 'Knows where it wins and where it does not.', angle: 54 },
  { id: 'industry', label: 'Industry', outcome: "Frames it in the customer's own sector.", angle: 126 },
  { id: 'onboard', label: 'Onboarding', outcome: 'Gets the next customer live faster.', angle: 198 },
].map((topic) => {
  const radians = (topic.angle * Math.PI) / 180;
  return {
    ...topic,
    x: Math.round((CX + RX * Math.cos(radians)) * 10) / 10,
    y: Math.round((CY + RY * Math.sin(radians)) * 10) / 10,
  };
});

/** Twenty-four ticks around the core, drawn once and never animated. */
const TICKS = Array.from({ length: 24 }, (_, k) => {
  const radians = (k * 15 * Math.PI) / 180;
  return {
    x1: CX + 47 * Math.cos(radians),
    y1: CY + 47 * Math.sin(radians),
    x2: CX + (k % 6 === 0 ? 55 : 51) * Math.cos(radians),
    y2: CY + (k % 6 === 0 ? 55 : 51) * Math.sin(radians),
  };
});

const RING = 38;

function EnableField() {
  const reduceMotion = useReducedMotion() ?? false;
  const [on, setOn] = useState<Set<string>>(() => new Set());
  const [last, setLast] = useState<string | null>(null);

  const toggle = (id: string) => {
    setOn((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setLast(id);
  };

  const count = on.size;
  const complete = count === TOPICS.length;
  const readiness = Math.round((count / TOPICS.length) * 100);
  const lastTopic = TOPICS.find((topic) => topic.id === last);
  const message = complete
    ? 'Partner ready: sells, demos and onboards on their own.'
    : lastTopic && on.has(lastTopic.id)
      ? lastTopic.outcome
      : count
        ? `${count} of ${TOPICS.length} topics enabled.`
        : 'Select a topic to enable it.';

  return (
    <VizFrame
      title="Partner readiness"
      hint="Select topics to enable them"
      chip={{ text: complete ? 'Ready' : `${count} of ${TOPICS.length}`, done: complete }}
    >
      <div className="field">
        <svg viewBox="0 0 400 260" role="group" aria-label="Enablement topics">
          <ellipse className="field-orbit" cx={CX} cy={CY} rx={RX} ry={RY} />
          <ellipse className="field-orbit field-orbit-inner" cx={CX} cy={CY} rx={RX * 0.58} ry={RY * 0.58} />

          {TICKS.map((tick, i) => (
            <line key={i} className="field-tick" {...tick} />
          ))}

          {TOPICS.map((topic) => (
            <g key={topic.id}>
              <line x1={CX} y1={CY} x2={topic.x} y2={topic.y} className="field-spoke" />
              <motion.line
                x1={CX}
                y1={CY}
                x2={topic.x}
                y2={topic.y}
                className="field-spoke-live"
                initial={false}
                animate={{ pathLength: on.has(topic.id) ? 1 : 0, opacity: on.has(topic.id) ? 1 : 0 }}
                transition={reduceMotion ? { duration: 0 } : { duration: dur.base, ease: ease.aperture }}
              />
              {/* One packet travels in each time a topic is enabled. */}
              {!reduceMotion && on.has(topic.id) && (
                <motion.circle
                  key={`packet-${topic.id}`}
                  r={3}
                  className="field-packet"
                  initial={{ cx: topic.x, cy: topic.y, opacity: 1 }}
                  animate={{ cx: CX, cy: CY, opacity: [1, 1, 0] }}
                  transition={{ duration: dur.slow, ease: ease.aperture }}
                />
              )}
            </g>
          ))}

          <circle className="field-ring-track" cx={CX} cy={CY} r={RING} />
          <motion.circle
            className="field-ring"
            cx={CX}
            cy={CY}
            r={RING}
            transform={`rotate(-90 ${CX} ${CY})`}
            initial={false}
            animate={{ pathLength: count / TOPICS.length }}
            transition={reduceMotion ? { duration: 0 } : { duration: dur.base, ease: ease.settle }}
          />
          {complete && !reduceMotion && (
            <motion.circle
              className="field-pulse"
              cx={CX}
              cy={CY}
              initial={{ r: RING, opacity: 0.6 }}
              animate={{ r: 84, opacity: 0 }}
              transition={{ duration: 1.1, ease: ease.settle }}
            />
          )}

          {TOPICS.map((topic, i) => (
            <g
              key={topic.id}
              className="field-node"
              data-on={on.has(topic.id)}
              transform={`translate(${topic.x} ${topic.y})`}
              role="button"
              tabIndex={0}
              aria-pressed={on.has(topic.id)}
              onClick={() => toggle(topic.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  toggle(topic.id);
                }
              }}
            >
              <rect x={-52} y={-15} width={104} height={30} />
              <text className="field-node-no" x={-43} y={3.5}>
                {String(i + 1).padStart(2, '0')}
              </text>
              <text className="field-node-label" x={-24} y={4.5}>
                {topic.label}
              </text>
            </g>
          ))}
        </svg>

        <div className="field-readout" aria-hidden="true">
          <strong>
            <CountUp value={readiness} suffix="%" />
          </strong>
          <small>ready</small>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={message}
          className="viz-line field-line"
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: dur.fast, ease: ease.settle }}
        >
          {message}
        </motion.p>
      </AnimatePresence>
    </VizFrame>
  );
}

/* ================================================================== */
/* BOM — a quote sheet that recalculates                               */
/* ================================================================== */

const TIERS = {
  standard: { label: 'Standard', support: 0.08 },
  premium: { label: 'Premium', support: 0.15 },
} as const;

function BomSheet() {
  const [tb, setTb] = useState(400);
  const [tier, setTier] = useState<keyof typeof TIERS>('standard');
  const reduceMotion = useReducedMotion();

  // Sample rates only. The maths has the shape of a real sizing: capacity drives
  // storage and node count, networking scales gently, support is a share.
  const nodes = Math.ceil(tb / 200);
  const storage = tb * 22;
  const compute = nodes * 6400;
  const network = 1800 + tb * 3;
  const support = Math.round((storage + compute + network) * TIERS[tier].support);
  const total = storage + compute + network + support;

  const lines = [
    { name: 'Storage', detail: `${tb} TB`, amount: storage, tone: 'a' },
    { name: 'Compute', detail: `${nodes} node${nodes > 1 ? 's' : ''}`, amount: compute, tone: 'b' },
    { name: 'Networking', detail: 'fabric + egress', amount: network, tone: 'c' },
    { name: 'Support', detail: TIERS[tier].label, amount: support, tone: 'd' },
  ];

  return (
    <VizFrame title="Quote sheet" hint="Change the sizing" note="Sample rates, illustrative only.">
      <div className="bom-total">
        <span>Estimated total</span>
        <strong>
          <CountUp value={total} money />
        </strong>
      </div>

      <div className="bom-controls">
        <label className="bom-slider">
          <span>
            Capacity <strong>{tb} TB</strong>
          </span>
          <input
            type="range"
            min={100}
            max={1000}
            step={50}
            value={tb}
            style={{ '--fill': `${((tb - 100) / 900) * 100}%` } as CSSProperties}
            onChange={(event) => setTb(Number(event.target.value))}
          />
        </label>
        <div className="viz-switch" role="group" aria-label="Support tier">
          {(Object.keys(TIERS) as (keyof typeof TIERS)[]).map((key) => (
            <button key={key} type="button" aria-pressed={tier === key} onClick={() => setTier(key)}>
              {TIERS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="bom-stack" aria-hidden="true">
        {lines.map((line) => (
          <motion.i
            key={line.name}
            data-tone={line.tone}
            initial={false}
            animate={{ width: `${(line.amount / total) * 100}%` }}
            transition={reduceMotion ? { duration: 0 } : spring.settle}
          />
        ))}
      </div>

      <table className="bom-table">
        <tbody>
          {lines.map((line) => (
            <tr key={line.name}>
              <th scope="row">
                <i data-tone={line.tone} aria-hidden="true" />
                {line.name}
              </th>
              <td>{line.detail}</td>
              <td>{Math.round((line.amount / total) * 100)}%</td>
              <td>
                <CountUp value={line.amount} money />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </VizFrame>
  );
}

/* ================================================================== */
/* GTM — scrub the year                                                */
/* ================================================================== */

const QUARTERS = [
  { q: 'Q1', title: 'Partner strategy and targets', partners: 4, sessions: 6, certs: 2 },
  { q: 'Q2', title: 'Enablement cadence goes live', partners: 9, sessions: 14, certs: 6 },
  { q: 'Q3', title: 'Joint opportunities in flight', partners: 14, sessions: 22, certs: 10 },
  { q: 'Q4', title: 'Review, then plan next year', partners: 18, sessions: 30, certs: 14 },
] as const;

const MAX = {
  partners: QUARTERS[3].partners,
  sessions: QUARTERS[3].sessions,
  certs: QUARTERS[3].certs,
};

function GtmPlanner() {
  const [step, setStep] = useState(0);
  const reduceMotion = useReducedMotion();
  const quarter = QUARTERS[step];
  const last = step === QUARTERS.length - 1;

  return (
    <VizFrame
      title="Annual plan"
      hint="Drag through the year"
      chip={{ text: last ? 'Plan complete' : quarter.q, done: last }}
      note="Sample plan targets, cumulative."
    >
      <div className="plan">
        <div className="plan-chart" aria-hidden="true">
          {QUARTERS.map((item, i) => (
            <div key={item.q} className="plan-col" data-reached={i <= step} data-current={i === step}>
              <i style={{ height: `${(item.partners / MAX.partners) * 100}%` }} />
              <i style={{ height: `${(item.sessions / MAX.sessions) * 100}%` }} />
              <i style={{ height: `${(item.certs / MAX.certs) * 100}%` }} />
            </div>
          ))}
          <motion.span
            className="plan-playhead"
            initial={false}
            animate={{ left: `${((step + 0.5) / QUARTERS.length) * 100}%` }}
            transition={reduceMotion ? { duration: 0 } : spring.settle}
          />
        </div>

        <div className="plan-labels" aria-hidden="true">
          {QUARTERS.map((item, i) => (
            <span key={item.q} data-current={i === step} data-reached={i <= step}>
              {item.q}
            </span>
          ))}
        </div>

        <input
          className="plan-input"
          type="range"
          min={0}
          max={QUARTERS.length - 1}
          step={1}
          value={step}
          aria-label="Quarter"
          aria-valuetext={`${quarter.q}: ${quarter.title}`}
          onChange={(event) => setStep(Number(event.target.value))}
        />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={quarter.q}
          className="viz-line"
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: dur.fast, ease: ease.settle }}
        >
          {quarter.title}
        </motion.p>
      </AnimatePresence>

      <dl className="plan-kpis">
        <div>
          <dt>
            <i data-bar="0" aria-hidden="true" />
            Partners active
          </dt>
          <dd>
            <CountUp value={quarter.partners} />
          </dd>
        </div>
        <div>
          <dt>
            <i data-bar="1" aria-hidden="true" />
            Sessions
          </dt>
          <dd>
            <CountUp value={quarter.sessions} />
          </dd>
        </div>
        <div>
          <dt>
            <i data-bar="2" aria-hidden="true" />
            Certifications
          </dt>
          <dd>
            <CountUp value={quarter.certs} />
          </dd>
        </div>
      </dl>
    </VizFrame>
  );
}

/* ================================================================== */
/* Engineering — the delivery pipeline, run end to end                  */
/* ================================================================== */

const STAGES = [
  {
    label: 'Plan',
    detail: 'Break the scope into small tickets, each with acceptance criteria and an owner.',
    output: 'Backlog and delivery plan',
    tools: ['Scope', 'Estimates', 'Milestones'],
  },
  {
    label: 'Build',
    detail: 'Ship in thin slices across the front end, the API and the cloud layer, with reusable, accessible UI.',
    output: 'Working increments',
    tools: ['Front end', 'APIs', 'Data', 'Cloud'],
  },
  {
    label: 'Test',
    detail: 'Run checks on every change so regressions surface before anyone reviews the code.',
    output: 'A green pipeline',
    tools: ['Unit', 'Integration', 'Automated checks'],
  },
  {
    label: 'Review',
    detail: 'Peer review, then a walkthrough with stakeholders against the original acceptance criteria.',
    output: 'Signed-off release',
    tools: ['Code review', 'Demo', 'Accessibility'],
  },
  {
    label: 'Ship',
    detail: 'Deploy in stages, watch the metrics, and stay on after handover.',
    output: 'Live and monitored',
    tools: ['Cloud', 'Staged rollout', 'Monitoring'],
  },
] as const;

const LAST = STAGES.length - 1;

/** Time each stage stays on screen before the run moves on. */
const DWELL_MS = 2500;

function DeliveryPipeline() {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const inView = useInView(ref, { amount: 0.15 });
  const [reached, setReached] = useState(reduceMotion ? LAST : 0);
  const [selected, setSelected] = useState(0);
  const [userPaused, setUserPaused] = useState(false);

  // Runs by default while the tab is open and on screen, then loops. Only an
  // explicit Pause (or opening a stage to read it) stops it.
  useEffect(() => {
    if (reduceMotion || userPaused || !inView) return;
    const timer = window.setTimeout(
      () => {
        const next = reached >= LAST ? 0 : reached + 1;
        setReached(next);
        setSelected(next);
      },
      reached >= LAST ? 1600 : DWELL_MS,
    );
    return () => window.clearTimeout(timer);
  }, [reached, userPaused, inView, reduceMotion]);

  const complete = reached === LAST;
  const stage = STAGES[selected];

  return (
    <VizFrame
      title="Delivery pipeline"
      hint={
        reduceMotion ? undefined : (
          <button
            type="button"
            className="viz-link"
            onClick={() => {
              if (userPaused) setSelected(reached);
              setUserPaused(!userPaused);
            }}
          >
            {userPaused ? 'Play' : 'Pause'}
          </button>
        )
      }
      chip={{
        text: userPaused ? 'Paused' : complete ? 'Shipped' : `Running: ${STAGES[reached].label}`,
        done: complete,
      }}
      note="How I run delivery, stage by stage. Select a stage to hold on it."
    >
      <div ref={ref}>
        <div className="pipe">
          <div className="pipe-rail" aria-hidden="true">
            <motion.i
              initial={false}
              animate={{ width: `${(reached / LAST) * 100}%` }}
              transition={reduceMotion ? { duration: 0 } : { duration: 1.1, ease: ease.aperture }}
            />
          </div>

          <ol className="pipe-stages">
            {STAGES.map((item, i) => {
              const state =
                i < reached || (i === reached && complete) ? 'done' : i === reached ? 'current' : 'idle';
              return (
                <li key={item.label}>
                  <button
                    type="button"
                    className="pipe-stage"
                    data-state={state}
                    data-selected={i === selected}
                    aria-pressed={i === selected}
                    onClick={() => {
                      setUserPaused(true);
                      setSelected(i);
                    }}
                  >
                    <span className="pipe-dot">
                      {state === 'done' ? '✓' : String(i + 1).padStart(2, '0')}
                      {complete && i === LAST && !reduceMotion && (
                        <motion.i
                          className="pipe-pulse"
                          initial={{ scale: 1, opacity: 0.6 }}
                          animate={{ scale: 2.4, opacity: 0 }}
                          transition={{ duration: 1.1, ease: ease.settle }}
                        />
                      )}
                    </span>
                    <span className="pipe-label">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={stage.label}
            className="pipe-detail"
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: dur.fast, ease: ease.settle }}
          >
            <p>{stage.detail}</p>
            <div className="pipe-output">
              <span>Output</span>
              <strong>{stage.output}</strong>
            </div>
            <ul className="pipe-tools">
              {stage.tools.map((tool) => (
                <li key={tool}>{tool}</li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence>
      </div>
    </VizFrame>
  );
}
/* ================================================================== */
/* Dispatcher                                                          */
/* ================================================================== */

/** The right visual for each service, in `services` data order. */
export function ServiceVisual({ index }: { index: number }) {
  switch (index) {
    case 0:
      return <ScopeConsole index={0} />;
    case 1:
      return <ServiceBuilder />;
    case 2:
      return <DemoLens />;
    case 3:
      return <EnableField />;
    case 4:
      return <BomSheet />;
    case 5:
      return <GtmPlanner />;
    default:
      return <DeliveryPipeline />;
  }
}
