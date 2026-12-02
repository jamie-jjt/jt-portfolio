/**
 * The front pages on the Range carousel.
 *
 * Each card is the above-the-fold homepage of a product: nav, hero, calls
 * to action, a product visual and a feature strip, drawn on a fixed 640x420
 * artboard that the carousel scales. Every page shares one homepage kit
 * (`hp-*`) and sets its own brand through CSS variables.
 *
 * At rest (step 0) it is a finished homepage. On hover the carousel walks
 * `step` through 1, 2, 3 and the hero visual plays one short story with a
 * clear cause and effect. Pages are pure: everything is derived from
 * `step`, and CSS does the moving.
 */
import type { CSSProperties, ReactNode } from 'react';
import { CountUp } from './ServiceKit';

export type PageProps = { step: number };

const cssVars = (vars: Record<string, string | number>) => vars as CSSProperties;

/* ------------------------------------------------------------------ */
/* Shared homepage kit                                                 */
/* ------------------------------------------------------------------ */

function Nav({
  brand,
  mark,
  links,
  cta,
  signin = 'Sign in',
}: {
  brand: ReactNode;
  mark?: ReactNode;
  links: string[];
  cta: string;
  signin?: string | null;
}) {
  return (
    <header className="hp-nav">
      <span className="hp-brand">
        {mark && <span className="hp-mark">{mark}</span>}
        {brand}
      </span>
      <nav className="hp-links">
        {links.map((link) => (
          <span key={link}>{link}</span>
        ))}
      </nav>
      <span className="hp-nav-end">
        {signin && <span>{signin}</span>}
        <span className="hp-btn hp-btn-sm">{cta}</span>
      </span>
    </header>
  );
}

function Strip({ items }: { items: [string, string][] }) {
  return (
    <div className="hp-strip">
      {items.map(([head, line]) => (
        <span key={head}>
          <b>{head}</b>
          {line}
        </span>
      ))}
    </div>
  );
}

function WindowBar({ title, end }: { title: string; end?: ReactNode }) {
  return (
    <div className="hp-wbar">
      <i />
      <i />
      <i />
      <span>{title}</span>
      {end && <em>{end}</em>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Games: Prize Wheel                                                  */
/* ------------------------------------------------------------------ */

const PRIZES = ['Coffee', 'Sticker', 'Tote', 'Try again', '10% off', 'Mystery', 'Pin', 'Snack'];
const WHEEL_TONES = ['#7c5cff', '#ff5fa2', '#ffc93c', '#2fd3a5'];
const WHEEL_BG = `conic-gradient(${PRIZES.map((_, i) => `${WHEEL_TONES[i % 4]} ${i * 45}deg ${(i + 1) * 45}deg`).join(', ')})`;

export function GamePage({ step }: PageProps) {
  return (
    <div className="hp hp-wheel" data-step={step}>
      <i className="pw-glow" />
      <Nav
        brand="Prize Wheel"
        mark={
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <circle cx="6" cy="6" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M6 1.4V6l3.2 3.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        }
        links={['How it works', 'Events', 'Pricing']}
        cta="Make a wheel"
      />
      <div className="hp-split">
        <div>
          <span className="hp-pill">
            <b>New</b> Daily spins are live
          </span>
          <h3 className="hp-h1">
            Spin the wheel.
            <br />
            <em>Win something good.</em>
          </h3>
          <p className="hp-sub">A prize wheel for events, shops and streams. Set the prizes, share the link, play.</p>
          <div className="hp-ctas">
            <span className="hp-btn">Spin now</span>
            <span className="hp-btn hp-btn-ghost">See how it works</span>
          </div>
          <div className="hp-proof">
            <span className="pw-stars">★★★★★</span>
            Played at 300+ events
          </div>
        </div>
        <div className="pw-stage">
          <div className="pw-rim">
            {Array.from({ length: 16 }, (_, i) => (
              <i key={i} className="pw-bulb" style={cssVars({ '--a': `${i * 22.5}deg` })} />
            ))}
          </div>
          <div className="pw-wheel" style={{ background: WHEEL_BG }}>
            {PRIZES.map((prize, i) => (
              <span
                key={prize}
                className="pw-label"
                data-dark={i % 4 >= 2}
                style={cssVars({ '--a': `${i * 45 + 22.5}deg` })}
              >
                {prize}
              </span>
            ))}
          </div>
          <i className="pw-win" />
          <span className="pw-hub">SPIN</span>
          <span className="pw-pointer" />
          <div className="pw-confetti">
            {Array.from({ length: 16 }, (_, i) => (
              <i key={i} style={cssVars({ '--i': i })} />
            ))}
          </div>
          <div className="pw-toast">
            <i>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2.5 7h11v7h-11zM1.5 4.5h13V7h-13zM8 4.5V14" />
                <path d="M8 4.5C6.5 1.5 3.5 2 4.5 4.5M8 4.5c1.5-3 4.5-2.5 3.5 0" />
              </svg>
            </i>
            <span>
              You won
              <b>Free coffee</b>
            </span>
          </div>
        </div>
      </div>
      <Strip
        items={[
          ['8 prizes', 'You set the odds'],
          ['One link', 'No app to install'],
          ['Live board', 'See every winner'],
        ]}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Architecture: Pricing Engine                                        */
/* ------------------------------------------------------------------ */

const ARCH_NODES = [
  { x: 10, y: 18, label: 'CDN' },
  { x: 112, y: 18, label: 'API' },
  { x: 112, y: 82, label: 'Queue' },
  { x: 214, y: 82, label: 'Workers' },
  { x: 214, y: 18, label: 'Database' },
];
const ARCH_WIRE = 'M62 34H112M138 50V82M164 98H214M240 82V50';

export function ArchPage({ step }: PageProps) {
  const region = step >= 2 ? 'ap-southeast-1' : 'us-east-1';
  return (
    <div className="hp hp-price" data-step={step}>
      <Nav
        brand="Pricing Engine"
        mark={
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M1.5 10.5h9M3 8V5.5M6 8V2M9 8V4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        }
        links={['Product', 'Regions', 'Docs', 'Pricing']}
        cta="Start free"
      />
      <div className="hp-split">
        <div>
          <span className="hp-pill">
            <b>New</b> ARM pricing is in
          </span>
          <h3 className="hp-h1">
            Know the cloud bill <em>before you build.</em>
          </h3>
          <p className="hp-sub">Sketch the architecture and see the monthly price of every service, in every region.</p>
          <div className="hp-ctas">
            <span className="hp-btn">Start an estimate</span>
            <span className="hp-btn hp-btn-ghost">See a sample</span>
          </div>
          <div className="hp-proof">
            <i className="hp-dot" />
            Prices refreshed daily
          </div>
        </div>
        <div className="pe-visual">
          <div className="hp-window">
            <WindowBar
              title="checkout-api / estimate"
              end={
                <span className="pe-region" key={region}>
                  {region}
                </span>
              }
            />
            <div className="pe-canvas">
              <svg className="pe-diagram" viewBox="0 0 276 120">
                <path className="pe-wire" d={ARCH_WIRE} />
                <path className="pe-wire pe-wire-live" d={ARCH_WIRE} pathLength={1} />
                {ARCH_NODES.map((node, i) => (
                  <g key={node.label} className="pe-node" style={cssVars({ '--i': i })}>
                    <rect x={node.x} y={node.y} width="52" height="32" rx="7" />
                    <text x={node.x + 26} y={node.y + 19.5}>
                      {node.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
            <div className="pe-foot">
              <div>
                <span className="pe-k">5 services</span>
                <span className="pe-svc">
                  <i>EC2</i>
                  <i>SQS</i>
                  <i>RDS</i>
                  <i>CDN</i>
                </span>
              </div>
              <div className="pe-total">
                <span className="pe-k">Monthly estimate</span>
                <strong>
                  <CountUp value={step >= 2 ? 1412 : 1284} money />
                  <small>/mo</small>
                </strong>
              </div>
            </div>
          </div>
          <div className="pe-save">
            <i>↓</i>
            <span>
              <b>Save 27% on ARM</b>
              $1,036/mo with the same setup
            </span>
          </div>
        </div>
      </div>
      <Strip
        items={[
          ['30+ regions', 'Priced side by side'],
          ['Every service', 'Compute to storage'],
          ['Export', 'Ready for a proposal'],
        ]}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Business apps: SAS Battle Cards                                     */
/* ------------------------------------------------------------------ */

const BC_CARDS = [
  { name: 'Databricks', kind: 'Data and ML platform', tone: '#a78bfa', win: 58 },
  { name: 'FICO', kind: 'Fraud and financial crime', tone: '#f87171', win: 71, hit: true },
  { name: 'Microsoft', kind: 'Cloud analytics', tone: '#60a5fa', win: 49 },
];

export function BattlePage({ step }: PageProps) {
  return (
    <div className="hp hp-battle" data-step={step}>
      <Nav
        brand="Battle Cards"
        mark={
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M6 1 11 3.6 6 6.2 1 3.6zM1 6.2l5 2.6 5-2.6M1 8.6l5 2.6 5-2.6" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
        }
        links={['Cards', 'Regulations', 'Scoping', 'Wizard']}
        cta="Open app"
      />
      <div className="hp-center">
        <span className="hp-pill">
          <b>SE</b> Market intelligence for the Philippines
        </span>
        <h3 className="hp-h1">
          Walk into every
          <br />
          <em>meeting prepared.</em>
        </h3>
        <p className="hp-sub">Competitor cards, regulations and win themes for every account, one search away.</p>
        <div className="bc-search">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5 14 14" />
          </svg>
          <span className="bc-q">
            <span className="bc-q-ph">Search a competitor or regulation…</span>
            <span className="bc-q-typed">fraud</span>
          </span>
          <kbd>⌘K</kbd>
          <span className="hp-btn hp-btn-sm">Quick prep</span>
        </div>
      </div>
      <div className="bc-cards">
        {BC_CARDS.map((card) => (
          <div
            key={card.name}
            className="bc-card"
            data-hit={card.hit ? 'true' : 'false'}
            style={cssVars({ '--tone': card.tone, '--m': `${card.win}%` })}
          >
            <header>
              <span className="bc-logo">{card.name[0]}</span>
              <b>{card.name}</b>
              <em>High</em>
            </header>
            <p>{card.kind}</p>
            <div className="bc-meter-k">
              <span>Win rate</span>
              <span>{card.win}%</span>
            </div>
            <div className="bc-meter">
              <i />
            </div>
          </div>
        ))}
      </div>
      <div className="bc-prep">
        <div className="bc-prep-head">
          <b>FICO · win themes</b>
          <span>Ready</span>
        </div>
        <ol>
          <li>Fraud and AML on one platform</li>
          <li>Models into production in days</li>
          <li>Mapped to BSP Circular 1213</li>
        </ol>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dashboards: Pulse (example)                                         */
/* ------------------------------------------------------------------ */

const PULSE_A = 'M0 104C40 96 70 76 110 84S180 64 220 74S300 46 340 58S388 44 400 36';
const PULSE_B = 'M0 122C40 112 70 98 110 92S170 52 210 64S280 22 320 34S380 18 400 12';

export function PulsePage({ step }: PageProps) {
  const wide = step >= 1;
  const redrawn = step >= 2;
  return (
    <div className="hp hp-pulse" data-step={step}>
      <Nav
        brand="Pulse"
        mark={
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M1 6.5h2.4L5 3l2 6 1.6-2.5H11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        }
        links={['Product', 'Integrations', 'Customers', 'Pricing']}
        cta="Try it free"
      />
      <div className="hp-center">
        <span className="hp-pill">
          <b>New</b> Alerts that explain themselves
        </span>
        <h3 className="hp-h1">
          Every number, on <em>one calm screen.</em>
        </h3>
        <p className="hp-sub">Revenue, orders and users in one live view, with the why behind it.</p>
        <div className="hp-ctas">
          <span className="hp-btn">Start free</span>
          <span className="hp-btn hp-btn-ghost">Book a demo</span>
        </div>
      </div>
      <div className="pu-window hp-window">
        <WindowBar title="app.pulse.io / overview" />
        <div className="pu-head">
          <div>
            <b>Overview</b>
            <span>Updated just now</span>
          </div>
          <div className="pu-seg" data-wide={wide}>
            <span>7d</span>
            <span>30d</span>
            <span>90d</span>
            <i />
          </div>
        </div>
        <div className="pu-kpis">
          <div>
            <span>Revenue</span>
            <strong>
              <CountUp value={redrawn ? 186 : 48} prefix="$" suffix="k" />
            </strong>
            <em>+12%</em>
          </div>
          <div>
            <span>Orders</span>
            <strong>
              <CountUp value={redrawn ? 5032 : 1284} />
            </strong>
            <em>+8%</em>
          </div>
          <div>
            <span>Active users</span>
            <strong>
              <CountUp value={redrawn ? 3480 : 912} />
            </strong>
            <em>+21%</em>
          </div>
        </div>
        <div className="pu-chart">
          <svg viewBox="0 0 400 140" preserveAspectRatio="none">
            <defs>
              <linearGradient id="pu-fade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#4f46e5" stopOpacity=".16" />
                <stop offset="1" stopColor="#4f46e5" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path className="pu-grid" d="M0 35H400M0 70H400M0 105H400" />
            <g className="pu-series" data-on={!redrawn}>
              <path className="pu-area" d={`${PULSE_A}V140H0Z`} />
              <path className="pu-line" d={PULSE_A} />
            </g>
            <g className="pu-series pu-series-b" data-on={redrawn}>
              <path className="pu-area" d={`${PULSE_B}V140H0Z`} />
              <path className="pu-line" d={PULSE_B} pathLength={1} />
            </g>
          </svg>
          <span className="pu-flag">
            <i />
            <b>Tue +18%</b> campaign launch
          </span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* E-commerce: Hearth                                                  */
/* ------------------------------------------------------------------ */

export function HearthPage({ step }: PageProps) {
  const inBag = step >= 1 ? 1 : 0;
  return (
    <div className="hp hp-hearth" data-step={step}>
      <header className="ht-nav">
        <nav>
          <span>Shop</span>
          <span>Rooms</span>
          <span>Makers</span>
          <span>Journal</span>
        </nav>
        <span className="ht-logo">HEARTH</span>
        <span className="ht-end">
          <span>Search</span>
          <span className="ht-bag">
            Bag <i key={inBag}>{inBag}</i>
          </span>
        </span>
      </header>
      <div className="ht-hero">
        <div>
          <span className="ht-eyebrow">The autumn edit</span>
          <h3 className="hp-h1">
            Made slowly.
            <br />
            <em>Kept for years.</em>
          </h3>
          <p className="hp-sub">Ceramics, linen and light from forty small studios, for the rooms you live in.</p>
          <div className="hp-ctas">
            <span className="hp-btn">Shop the edit</span>
            <span className="ht-link">Meet the makers →</span>
          </div>
        </div>
        <div className="ht-grid">
          <div className="ht-tile ht-tile-vase">
            <svg viewBox="0 0 180 268" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <defs>
                <linearGradient id="ht-vase" x1="0" x2="1">
                  <stop offset="0" stopColor="#9c4a2e" />
                  <stop offset=".45" stopColor="#c86a45" />
                  <stop offset="1" stopColor="#8a3f27" />
                </linearGradient>
              </defs>
              <rect y="196" width="180" height="72" fill="#cbb18f" />
              <ellipse cx="96" cy="204" rx="44" ry="5" fill="rgba(60,35,20,.22)" />
              <path d="M90 64C88 40 74 24 56 12M91 64C96 44 110 30 130 22M90 64c-6-14-18-20-30-22" fill="none" stroke="#5c5536" strokeWidth="1.3" />
              {[
                [62, 18, -40],
                [74, 30, -30],
                [118, 26, 30],
                [104, 36, 40],
                [66, 43, -70],
                [84, 46, -20],
              ].map(([x, y, r]) => (
                <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="7" ry="2.6" fill="#6f6a44" transform={`rotate(${r} ${x} ${y})`} />
              ))}
              <path
                d="M78 90c0-8 5-12 6-14V64c0-4 12-4 12 0v12c1 2 6 6 6 14 16 16 22 52 12 82-4 14-14 30-24 30s-20-16-24-30c-10-30-4-66 12-82z"
                fill="url(#ht-vase)"
              />
              <path d="M70 120c8 4 32 4 40 0" fill="none" stroke="rgba(255,235,215,.28)" strokeWidth="1.2" />
            </svg>
            <div className="ht-meta">
              <span>
                <b>Terracotta vase</b>
                Studio Ama · $86
              </span>
              <em className="ht-add">+</em>
            </div>
          </div>
          <div className="ht-tile ht-tile-mug" data-pick="true">
            <svg viewBox="0 0 150 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <ellipse cx="74" cy="100" rx="30" ry="4" fill="rgba(40,50,30,.2)" />
              <path d="M92 60a11 11 0 0 1 0 22" fill="none" stroke="#efe6d8" strokeWidth="6" />
              <path d="M50 50h42v36a14 14 0 0 1-14 14H64a14 14 0 0 1-14-14z" fill="#efe6d8" />
              <path d="M50 50h42v10H50z" fill="#d9cdb9" />
              <ellipse cx="71" cy="50" rx="21" ry="3" fill="#cbbfa9" />
            </svg>
            <div className="ht-meta">
              <span>
                <b>Stoneware mug</b>
                $24
              </span>
              <em className="ht-add">+</em>
            </div>
          </div>
          <div className="ht-tile ht-tile-lamp">
            <svg viewBox="0 0 150 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <defs>
                <radialGradient id="ht-glow">
                  <stop offset="0" stopColor="#fff6dc" />
                  <stop offset="1" stopColor="#fff6dc" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="ht-paper" cx=".4" cy=".35">
                  <stop offset="0" stopColor="#fffdf6" />
                  <stop offset="1" stopColor="#ead9bb" />
                </radialGradient>
              </defs>
              <circle cx="75" cy="58" r="54" fill="url(#ht-glow)" />
              <path d="M75 0v28" stroke="#3a2f26" strokeWidth="1" />
              <circle cx="75" cy="58" r="30" fill="url(#ht-paper)" />
              {[42, 50, 58, 66, 74].map((y) => (
                <path key={y} d={`M${75 - Math.sqrt(900 - (y - 58) ** 2)} ${y}h${2 * Math.sqrt(900 - (y - 58) ** 2)}`} stroke="rgba(120,90,50,.12)" />
              ))}
            </svg>
            <div className="ht-meta">
              <span>
                <b>Paper lamp</b>
                $54
              </span>
              <em className="ht-add">+</em>
            </div>
          </div>
        </div>
      </div>
      <i className="ht-fly" />
      <div className="ht-drawer">
        <div className="ht-d-cart">
          <span className="ht-d-title">Your bag</span>
          <div className="ht-d-row">
            <i />
            <span>
              Stoneware mug
              <small>Sand · 1</small>
            </span>
            <b>$24</b>
          </div>
          <span className="ht-d-btn">Checkout · $24</span>
        </div>
        <div className="ht-d-paid">
          <span className="ht-d-check">✓</span>
          <b>Order placed</b>
          <span>Arrives Thursday</span>
        </div>
      </div>
      <Strip
        items={[
          ['Free shipping', 'On orders over $80'],
          ['40 studios', 'Small-batch makers'],
          ['30-day returns', 'No questions asked'],
        ]}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Learning: DevPath                                                   */
/* ------------------------------------------------------------------ */

export function DevPathPage({ step }: PageProps) {
  const done = step >= 3 ? 4 : 3;
  return (
    <div className="hp hp-devpath" data-step={step}>
      <Nav brand="DevPath" mark={<>{'</>'}</>} links={['Tracks', 'Lessons', 'Playground']} cta="Start learning" />
      <div className="hp-split">
        <div>
          <span className="hp-pill">
            <b>Free</b> No account needed
          </span>
          <h3 className="hp-h1">
            Learn to code by <em>writing real code.</em>
          </h3>
          <p className="hp-sub">Short lessons with the code running in your browser, from first variable to machine learning.</p>
          <div className="hp-ctas">
            <span className="hp-btn">Start lesson one</span>
            <span className="hp-btn hp-btn-ghost">Browse tracks</span>
          </div>
          <div className="hp-proof">
            <span className="dp-faces">
              <i />
              <i />
              <i />
            </span>
            Learners in 40+ countries
          </div>
        </div>
        <div className="dp-visual">
          <div className="dp-ide">
            <div className="dp-tabs">
              <b>lesson-04.py</b>
              <span>notes.md</span>
              <span className="dp-run">▶ Run</span>
            </div>
            <pre className="dp-code">
              <span className="dp-ln">1</span>
              <span className="dp-k">def</span> <span className="dp-f">greet</span>(name):
              {'\n'}
              <span className="dp-ln">2</span>
              {'    '}
              <span className="dp-k">return</span> <span className="dp-s">f"Hello, {'{name}'}!"</span>
              {'\n'}
              <span className="dp-ln">3</span>
              {'\n'}
              <span className="dp-ln">4</span>
              <span className="dp-type">
                <span className="dp-f">print</span>(greet(<span className="dp-s">"Ada"</span>))
              </span>
              <i className="dp-caret" />
            </pre>
            <div className="dp-out">
              <span>Output</span>
              <code>Hello, Ada!</code>
            </div>
          </div>
          <div className="dp-progress">
            <b>Python foundations</b>
            <span>
              Lesson {done} of 5 · {done * 20}%
            </span>
            <div className="dp-bar">
              <i style={cssVars({ '--p': `${done * 20}%` })} />
            </div>
          </div>
          <div className="dp-pass">✓ Lesson complete · +20 xp</div>
        </div>
      </div>
      <Strip
        items={[
          ['12 tracks', 'From basics to ML'],
          ['In the browser', 'Nothing to install'],
          ['Progress', 'Saved as you go'],
        ]}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dev tools: Graviton Converter                                       */
/* ------------------------------------------------------------------ */

const GV_LINES: { at: number; text: string; kind: string }[] = [
  { at: 0, text: '$ graviton convert ./app', kind: 'prompt' },
  { at: 1, text: 'scanning 142 files · found 6 x86 intrinsics', kind: 'dim' },
  { at: 2, text: '- __m128 s = _mm_add_ps(a, b);', kind: 'del' },
  { at: 2, text: '+ float32x4_t s = vaddq_f32(a, b);', kind: 'add' },
  { at: 3, text: 'docker build --platform linux/arm64  ✓', kind: 'dim' },
  { at: 3, text: '✓ tests 48/48 passed · ready for ARM', kind: 'ok' },
];

export function GravitonPage({ step }: PageProps) {
  return (
    <div className="hp hp-grav" data-step={step}>
      <Nav
        brand={
          <>
            graviton<b>/</b>convert
          </>
        }
        links={['Docs', 'Rules', 'Changelog']}
        cta="Get started"
        signin="GitHub"
      />
      <div className="hp-center">
        <span className="hp-pill">
          <b>v2</b> x86_64 → arm64
        </span>
        <h3 className="hp-h1">
          Move to ARM in <em>one command.</em>
        </h3>
        <p className="hp-sub">Scans your code, rewrites the x86-only parts and proves the build on ARM before you ship.</p>
        <div className="hp-ctas">
          <span className="hp-btn">Read the docs</span>
          <span className="gv-cmd">
            <span>$</span> npx graviton convert
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <rect x="1.5" y="3.5" width="7" height="7" rx="1.5" />
              <path d="M4 1.5h5a1.5 1.5 0 0 1 1.5 1.5v5" />
            </svg>
          </span>
        </div>
      </div>
      <div className="gv-term">
        <div className="gv-term-bar">
          <i />
          <i />
          <i />
          <span>~/app</span>
          <em>
            <CountUp value={step >= 1 ? 142 : 0} /> files · <CountUp value={step >= 2 ? 6 : 0} /> rewrites
          </em>
        </div>
        <div className="gv-lines">
          {GV_LINES.map((line) => (
            <p key={line.text} className={`gv-l gv-${line.kind}`} data-on={step >= line.at}>
              {line.text}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Data & AI: Signal (example)                                         */
/* ------------------------------------------------------------------ */

const CLUSTERS = [
  { x: 68, y: 50, tone: 'a', label: 'Loyal', count: '1,020' },
  { x: 180, y: 58, tone: 'b', label: 'Growing', count: '860' },
  { x: 238, y: 136, tone: 'c', label: 'At risk', count: '520' },
];

/** Deterministic scatter, so the page renders the same every time. */
const SIGNAL_DOTS = (() => {
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 33 }, (_, i) => {
    const cluster = CLUSTERS[i % 3];
    const angle = rand() * Math.PI * 2;
    const dist = 5 + rand() * 28;
    return {
      x0: 14 + rand() * 272,
      y0: 12 + rand() * 166,
      x1: cluster.x + Math.cos(angle) * dist,
      y1: cluster.y + Math.sin(angle) * dist * 0.75,
      tone: cluster.tone,
      delay: rand() * 0.35,
    };
  });
})();

export function SignalPage({ step }: PageProps) {
  return (
    <div className="hp hp-signal" data-step={step}>
      <Nav
        brand="Signal"
        mark={
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <circle cx="3.5" cy="4" r="1.6" fill="currentColor" />
            <circle cx="8.5" cy="3.5" r="1.6" fill="currentColor" />
            <circle cx="6" cy="8.5" r="1.6" fill="currentColor" />
          </svg>
        }
        links={['Product', 'Use cases', 'Security', 'Pricing']}
        cta="Book a demo"
      />
      <div className="hp-split">
        <div>
          <span className="hp-pill">
            <b>AI</b> Segments in plain English
          </span>
          <h3 className="hp-h1">
            Find the signal in <em>your customer data.</em>
          </h3>
          <p className="hp-sub">Connect a table, get clear customer groups and the reason each one is moving.</p>
          <div className="hp-ctas">
            <span className="hp-btn">Book a demo</span>
            <span className="hp-btn hp-btn-ghost">Read the guide</span>
          </div>
          <div className="hp-proof">
            <i className="hp-dot" />
            Your data stays in your cloud
          </div>
        </div>
        <div className="sg-visual">
          <div className="hp-window">
            <div className="sg-head">
              <div>
                <b>Customer segments</b>
                <span>2,400 customers · 18 signals</span>
              </div>
              <span className="sg-load">
                <i />
              </span>
            </div>
            <svg className="sg-plot" viewBox="0 0 300 190">
              <path className="sg-grid" d="M0 48H300M0 96H300M0 144H300M75 0V190M150 0V190M225 0V190" />
              {CLUSTERS.map((c) => (
                <ellipse key={c.tone} className="sg-ring" data-tone={c.tone} cx={c.x} cy={c.y} rx="42" ry="32" />
              ))}
              {SIGNAL_DOTS.map((d, i) => (
                <circle
                  key={i}
                  className="sg-dot"
                  data-tone={d.tone}
                  r="4"
                  style={cssVars({
                    '--x0': d.x0.toFixed(1),
                    '--y0': d.y0.toFixed(1),
                    '--x1': d.x1.toFixed(1),
                    '--y1': d.y1.toFixed(1),
                    '--d': `${d.delay.toFixed(2)}s`,
                  })}
                />
              ))}
            </svg>
            <div className="sg-legend">
              {CLUSTERS.map((c) => (
                <span key={c.tone} data-tone={c.tone}>
                  {c.label}
                  <b>{c.count}</b>
                </span>
              ))}
            </div>
          </div>
          <div className="sg-insight">
            <span>Insight</span>
            <b>
              “Growing” is up <em>18%</em> since the April campaign.
            </b>
          </div>
        </div>
      </div>
      <Strip
        items={[
          ['Hourly', 'Segments stay fresh'],
          ['Plain English', 'Reasons, not just charts'],
          ['Private', 'Runs in your cloud'],
        ]}
      />
    </div>
  );
}
