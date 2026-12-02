import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { dur, ease } from './kinetics';

/**
 * 03 / Work: one request, traced end to end.
 *
 * The section follows a single (invented) agency request through the
 * platform as you scroll: request, pricing, approval, the workload file,
 * fulfillment. Each station is one of the things I built, and the card on
 * the right shows that code doing its job. The last station multiplies the
 * one request into many and lands on the forecast.
 *
 * Everything on the card is sample data: no real agency, contract or screen.
 */

type Station = {
  label: string;
  status: string;
  kicker: string;
  title: ReactNode;
  body: string;
  tools: string[];
  /** What I built at this station, shown on the card when 'my part' is on. */
  mine: string;
};

const STATIONS: Station[] = [
  {
    label: 'Request',
    status: 'Submitted',
    kicker: '01 · Core business logic',
    title: (
      <>
        An agency <em>asks.</em>
      </>
    ),
    body: 'A government agency requests cloud services. The request enters the workflow I built, with its owner, scope and status tracked from the first minute.',
    tools: ['React', 'TypeScript', 'React Router', 'Tailwind CSS'],
    mine: 'Request intake and tracking',
  },
  {
    label: 'Price',
    status: 'Pricing',
    kicker: '02 · Pricing & computation',
    title: (
      <>
        The price <em>works itself out.</em>
      </>
    ),
    body: 'Rule-based pricing applies the government rate, VAT and the exchange rate, one visible step at a time, in more than one currency.',
    tools: ['PHP', 'Laravel'],
    mine: 'Pricing engine',
  },
  {
    label: 'Approve',
    status: 'In approval',
    kicker: '03 · Core business logic',
    title: (
      <>
        The partner <em>checks the quote.</em>
      </>
    ),
    body: 'The platform sends the quotation to the partner fulfiller, who checks it and approves. Their sign-off moves the request straight on to the next step.',
    tools: ['Laravel', 'MongoDB'],
    mine: 'Approval routing',
  },
  {
    label: 'Parse',
    status: 'Validating',
    kicker: '04 · Data processing',
    title: (
      <>
        A spreadsheet <em>becomes data.</em>
      </>
    ),
    body: 'The agency uploads its server list. The platform parses it on the server and shows a clean preview before anything is saved.',
    tools: ['Laravel', 'React'],
    mine: 'Server-side file parser',
  },
  {
    label: 'Fulfill',
    status: 'Fulfilled',
    kicker: '05 · Full-stack delivery',
    title: (
      <>
        Then it's <em>delivered.</em>
      </>
    ),
    body: 'The approved, priced request is provisioned in the cloud and handed back to the agency, with every step on record.',
    tools: ['AWS'],
    mine: 'Provisioning hand-off',
  },
  {
    label: 'Scale',
    status: 'Fulfilled',
    kicker: 'Forecasted first-year revenue',
    title: null,
    body: 'Now repeat that across agencies. This is the value the platform is projected to unlock in its first year.',
    tools: ['React', 'TypeScript', 'React Router', 'Tailwind CSS', 'PHP / Laravel', 'MongoDB', 'AWS'],
    mine: '',
  },
];

const S = STATIONS.length;
const SCALE = S - 1;
const SWARM = 96;

const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 });
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

/** A figure that eases to its next value; settles instantly under reduced motion. */
function Count({ value, format }: { value: number; format: Intl.NumberFormat }) {
  const still = useReducedMotion();
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => format.format(Math.round(v)));
  useEffect(() => {
    if (still) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration: 1.1, ease: ease.settle });
    return () => controls.stop();
  }, [value, still, mv]);
  return <motion.span>{text}</motion.span>;
}

const order = (i: number) => ({ '--i': i }) as CSSProperties;

function Step({
  n,
  phase,
  title,
  summary,
  hands,
  children,
}: {
  n: number;
  phase: number;
  title: string;
  summary: string;
  hands: boolean;
  children: ReactNode;
}) {
  const state = phase > n ? 'done' : phase === n ? 'open' : 'todo';
  return (
    <div className="tr-step" data-state={state}>
      <div className="tr-step-head">
        <i>{state === 'done' ? '✓' : n + 1}</i>
        <b>{title}</b>
        <span>{state === 'done' ? summary : state !== 'open' ? 'Pending' : hands ? `My part · ${STATIONS[n].mine}` : 'In progress'}</span>
      </div>
      <div className="tr-step-body">
        <div>
          <div className="tr-step-inner">{children}</div>
        </div>
      </div>
    </div>
  );
}

function RequestCard({ phase, hands }: { phase: number; hands: boolean }) {
  const station = STATIONS[Math.min(phase, 4)];
  return (
    <div className="tr-card" data-hands={hands && phase < SCALE}>
      <div className="tr-card-head">
        <div>
          <small>Service request · sample</small>
          <b>REQ-2026-0418</b>
        </div>
        <span className="tr-status" key={station.status} data-done={phase >= 4}>
          {station.status}
        </span>
      </div>

      <Step n={0} phase={phase} hands={hands} title="Request" summary="Region IV-A · 12 months">
        <dl className="tr-rows">
          <div className="tr-r" style={order(0)}>
            <dt>Agency</dt>
            <dd>National government agency</dd>
          </div>
          <div className="tr-r" style={order(1)}>
            <dt>Office</dt>
            <dd>Records Division · Region IV-A</dd>
          </div>
          <div className="tr-r" style={order(2)}>
            <dt>Service</dt>
            <dd>Cloud compute + storage · 12 months</dd>
          </div>
        </dl>
      </Step>

      <Step n={1} phase={phase} hands={hands} title="Pricing" summary={peso.format(819958)}>
        <div className="tr-lines">
          <div className="tr-r" style={order(0)}>
            <span>Base · 12 months</span>
            <b>{usd.format(14160)}</b>
          </div>
          <div className="tr-r" style={order(1)}>
            <span>Government rate −8%</span>
            <b>−{usd.format(1133)}</b>
          </div>
          <div className="tr-r" style={order(2)}>
            <span>VAT 12%</span>
            <b>+{usd.format(1563)}</b>
          </div>
          <div className="tr-r tr-total" style={order(3)}>
            <span>USD → PHP at 56.20</span>
            <b>
              <Count value={phase >= 1 ? 819958 : 0} format={peso} />
            </b>
          </div>
        </div>
      </Step>

      <Step n={2} phase={phase} hands={hands} title="Approval" summary="Quote approved">
        <ul className="tr-signs">
          {[
            ['PF', 'Partner fulfiller', 'Quotation checked 09:14'],
          ].map(([initials, role, when], i) => (
            <li key={role} className="tr-r" style={order(i)}>
              <i>{initials}</i>
              <span>
                <b>{role}</b>
                {when}
              </span>
              <em>✓ Approved</em>
            </li>
          ))}
        </ul>
      </Step>

      <Step n={3} phase={phase} hands={hands} title="Workload file" summary="3 servers · valid">
        <div className="tr-file tr-r" style={order(0)}>
          <i>XLSX</i>
          <span>
            <b>workloads.xlsx</b>
            Parsed on the server
          </span>
          <em>3 rows</em>
        </div>
        <div className="tr-table">
          <div className="tr-th">
            <span>Server</span>
            <span>vCPU</span>
            <span>RAM</span>
            <span>Disk</span>
          </div>
          {[
            ['records-app', '4', '16 GB', '200 GB'],
            ['records-db', '8', '32 GB', '1 TB'],
            ['file-share', '2', '8 GB', '2 TB'],
          ].map((row, i) => (
            <div key={row[0]} className="tr-r" style={order(i + 1)}>
              {row.map((cell) => (
                <span key={cell}>{cell}</span>
              ))}
            </div>
          ))}
        </div>
      </Step>

      <Step n={4} phase={phase} hands={hands} title="Fulfillment" summary="Handed over">
        <div className="tr-lines">
          <div className="tr-r" style={order(0)}>
            <span>Provisioned</span>
            <b>Cloud · ap-southeast-1</b>
          </div>
          <div className="tr-r" style={order(1)}>
            <span>Handed over</span>
            <b>Records Division</b>
          </div>
        </div>
        <div className="tr-bar tr-r" style={order(1)}>
          <i />
        </div>
      </Step>

      <span className="tr-stamp" aria-hidden="true">
        Fulfilled
      </span>
    </div>
  );
}

export function Work() {
  const ref = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState(0);
  const [hands, setHands] = useState(false);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const meter = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    setPhase(Math.min(S - 1, Math.max(0, Math.floor(value * S))));
  });

  const station = STATIONS[phase];

  return (
    <section id="work" className="work-section">
      <header className="work-intro">
        <span className="work-kicker">03 / Selected work</span>
        <h2>
          Cloud Service <em>Fulfillment Platform</em>
        </h2>
        <p>
          A platform Philippine government agencies use to get cloud services. An agency files a request, the price is
          worked out, a partner fulfiller checks the quotation, and the service is provisioned and handed back,
          all in one place with every step on record.
        </p>
        <dl className="work-intro-meta">
          <div>
            <dt>Clients</dt>
            <dd>Philippine government agencies</dd>
          </div>
          <div>
            <dt>Role</dt>
            <dd>Full-Stack Engineer &amp; Solution Analyst</dd>
          </div>
          <div>
            <dt>Year</dt>
            <dd>2026</dd>
          </div>
        </dl>
        <p className="work-intro-cue">Below, one sample request goes through it, station by station. Scroll to follow it.</p>
      </header>

      <div className="work-track" ref={ref}>
      {/* Scroll waypoints at the centre of each station's band. The rail links
          target these, so jumps go through the same smooth-scroll handler as
          every other anchor, and each station is deep-linkable. */}
      {STATIONS.map((s, index) => (
        <i
          key={s.label}
          id={`work-scene-${index + 1}`}
          className="work-anchor"
          style={{ top: `calc((100% - 100vh) * ${(index + 0.5) / S})` }}
          aria-hidden="true"
        />
      ))}

      <div className="work-sticky">

        <div className="work-progress">
          <motion.i style={{ width: meter }} />
        </div>

        <ol className="tr-rail" aria-label="Stations">
          {STATIONS.map((s, index) => (
            <li key={s.label}>
              <a
                href={`#work-scene-${index + 1}`}
                aria-current={phase === index ? 'step' : undefined}
                data-state={phase > index ? 'done' : phase === index ? 'open' : 'todo'}
              >
                <span>{phase > index ? '✓' : index + 1}</span>
                <b>{s.label}</b>
              </a>
            </li>
          ))}
        </ol>

        <div className="tr-body">
          <motion.div
            key={phase}
            className="tr-copy"
            aria-live="polite"
            initial={still ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: dur.base, ease: ease.settle }}
          >
            <span className="work-kicker">{station.kicker}</span>
            {phase === SCALE ? (
              <strong className="tr-figure">
                $14M<small>forecast</small>
              </strong>
            ) : (
              <h3>{station.title}</h3>
            )}
            <p>{station.body}</p>
            <div className="tr-tools">
              <span>{phase === SCALE ? 'Built with' : 'My code here'}</span>
              {station.tools.map((tool) => (
                <i key={tool}>{tool}</i>
              ))}
              {phase !== SCALE && (
                <button
                  type="button"
                  className="tr-hands"
                  aria-pressed={hands}
                  aria-label="Show my part on the card"
                  onClick={() => setHands((on) => !on)}
                >
                  <i aria-hidden="true" />
                  My part
                </button>
              )}
            </div>
            {hands && phase !== SCALE && <p className="sr-only">My part here: {station.mine}.</p>}
          </motion.div>

          <div className="tr-stage" data-phase={phase} aria-hidden="true">
            <div className="tr-swarm">
              {Array.from({ length: SWARM }, (_, i) => (
                <i key={i} style={order(i)} />
              ))}
            </div>
            <RequestCard phase={phase} hands={hands} />
          </div>
        </div>

        <p className="work-hint">Scroll to move the request</p>
      </div>
      </div>
    </section>
  );
}
