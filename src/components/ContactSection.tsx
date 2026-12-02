import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { MaskLines } from './kinetic';
import { Glyph, type GlyphName } from './Glyph';
import { SceneBoundary } from './SceneBoundary';
import { dur, ease } from './kinetics';
import { contactLinks } from '../data';

/* The wave is a three.js scene, fetched only when the section is near the viewport. */
const ContactWave = lazy(() => import('./ContactWave'));

const EMAIL = 'teusjeremiejudith@gmail.com';

/** Working hours, in the home time zone. Change these and the dial and status follow. */
const HOME = { city: 'Cainta', zone: 'Asia/Manila', offsetMin: 480, open: 9, close: 18 } as const;
const WEEKEND = new Set(['Sat', 'Sun']);
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const ROW_GLYPHS: Record<string, GlyphName> = { Phone: 'phone', LinkedIn: 'profile', Location: 'pin' };

/* ------------------------------------------------------------------ */
/* Time                                                                */
/* ------------------------------------------------------------------ */

/** 13.5 -> "1:30 PM", wrapping past midnight in either direction. */
function fmt12(hours: number) {
  const total = Math.round((((hours % 24) + 24) % 24) * 60);
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh >= 12 ? 'PM' : 'AM'}`;
}

function homeClock(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: HOME.zone,
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { hour: Number(part('hour')) % 24, minute: Number(part('minute')), weekday: part('weekday') };
}

function homeStatus(date: Date) {
  const { hour, minute, weekday } = homeClock(date);
  const t = hour + minute / 60;
  const workday = !WEEKEND.has(weekday);
  if (workday && t >= HOME.open && t < HOME.close) {
    return { online: true, label: 'Online now', detail: `until ${fmt12(HOME.close)}`, time: fmt12(t) };
  }
  const index = WEEK.indexOf(weekday);
  let ahead = workday && t < HOME.open ? 0 : 1;
  while (WEEKEND.has(WEEK[(index + ahead) % 7])) ahead += 1;
  const day = ahead === 0 ? 'today' : ahead === 1 ? 'tomorrow' : WEEK[(index + ahead) % 7];
  return { online: false, label: 'Offline', detail: `back ${day} ${fmt12(HOME.open)}`, time: fmt12(t) };
}

function gmtLabel(offsetMin: number) {
  const sign = offsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  const minutes = abs % 60;
  return `GMT${sign}${Math.floor(abs / 60)}${minutes ? `:${String(minutes).padStart(2, '0')}` : ''}`;
}

function useNow(everyMs: number) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), everyMs);
    return () => window.clearInterval(id);
  }, [everyMs]);
  return now;
}

/* ------------------------------------------------------------------ */
/* Dial: the visitor's 24 hours, with mine shaded                      */
/* ------------------------------------------------------------------ */

const CX = 170;
const R_OUT = 142;
const R_IN = 100;

const point = (r: number, angle: number) =>
  `${(CX + r * Math.cos(angle)).toFixed(2)} ${(CX + r * Math.sin(angle)).toFixed(2)}`;

function arc(k: number, rOut: number, rIn: number) {
  const a0 = ((k * 15 - 90 + 0.7) * Math.PI) / 180;
  const a1 = (((k + 1) * 15 - 90 - 0.7) * Math.PI) / 180;
  return `M ${point(rOut, a0)} A ${rOut} ${rOut} 0 0 1 ${point(rOut, a1)} L ${point(rIn, a1)} A ${rIn} ${rIn} 0 0 0 ${point(rIn, a0)} Z`;
}

const SEGMENTS = Array.from({ length: 24 }, (_, k) => arc(k, R_OUT, R_IN));
/** A thin saffron rim on the hours I am at my desk. */
const RIMS = Array.from({ length: 24 }, (_, k) => arc(k, R_OUT, R_OUT - 7));
const LABELS = [0, 6, 12, 18].map((hour) => {
  const angle = ((hour * 15 - 90) * Math.PI) / 180;
  return { hour, x: CX + 158 * Math.cos(angle), y: CX + 158 * Math.sin(angle) };
});

function TimeDial({
  now,
  selected,
  onSelect,
}: {
  now: Date;
  selected: number | null;
  onSelect: (hour: number | null) => void;
}) {
  const reduceMotion = useReducedMotion();
  const visitorOffset = -now.getTimezoneOffset();
  // Hours the visitor's clock is ahead of mine.
  const delta = (visitorOffset - HOME.offsetMin) / 60;
  const localHour = now.getHours() + now.getMinutes() / 60;
  const status = homeStatus(now);

  const homeHour = (k: number) => k - delta;
  const inMyHours = (k: number) => {
    const h = (((homeHour(k) % 24) + 24) % 24);
    return h >= HOME.open && h + 1 <= HOME.close;
  };

  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  const city = zone.split('/').pop()?.replace(/_/g, ' ') || 'your time';
  const needle = (localHour * 15 * Math.PI) / 180 - Math.PI / 2;
  const sameZone = Math.abs(delta) < 0.01;

  const readout =
    selected === null
      ? null
      : {
          you: fmt12(selected),
          me: fmt12(homeHour(selected)),
          inside: inMyHours(selected),
        };

  return (
    <div className="time">
      <div className="time-head">
        <span>Where &amp; when</span>
        <span className="time-chip" data-online={status.online}>
          <i aria-hidden="true" />
          {status.label}
        </span>
      </div>

      <div className="dial">
        <svg viewBox="0 0 340 340" aria-hidden="true">
          {SEGMENTS.map((d, k) => (
            <path
              key={k}
              d={d}
              className="dial-seg"
              data-selected={selected === k}
              onClick={() => onSelect(selected === k ? null : k)}
            />
          ))}
          {RIMS.map((d, k) => inMyHours(k) && <path key={`rim-${k}`} d={d} className="dial-rim" />)}
          {Array.from({ length: 24 }, (_, k) => {
            const a = ((k * 15 - 90) * Math.PI) / 180;
            return (
              <line
                key={k}
                className="dial-tick"
                x1={CX + (R_OUT + 3) * Math.cos(a)}
                y1={CX + (R_OUT + 3) * Math.sin(a)}
                x2={CX + (R_OUT + (k % 6 === 0 ? 10 : 6)) * Math.cos(a)}
                y2={CX + (R_OUT + (k % 6 === 0 ? 10 : 6)) * Math.sin(a)}
              />
            );
          })}
          {LABELS.map((label) => (
            <text key={label.hour} className="dial-label" x={label.x} y={label.y}>
              {String(label.hour).padStart(2, '0')}
            </text>
          ))}
          <line
            className="dial-needle"
            x1={CX + (R_IN - 8) * Math.cos(needle)}
            y1={CX + (R_IN - 8) * Math.sin(needle)}
            x2={CX + (R_OUT + 6) * Math.cos(needle)}
            y2={CX + (R_OUT + 6) * Math.sin(needle)}
          />
          <circle
            className="dial-needle-dot"
            cx={CX + (R_OUT + 6) * Math.cos(needle)}
            cy={CX + (R_OUT + 6) * Math.sin(needle)}
            r={3.5}
          />
        </svg>

        <div className="dial-core" aria-hidden="true">
          <small>{HOME.city}</small>
          <strong>{status.time}</strong>
          <span>{status.detail}</span>
        </div>

        {/* The accessible control. The segments above are the pointer surface. */}
        <input
          className="dial-input"
          type="range"
          min={0}
          max={23}
          step={1}
          value={selected ?? Math.floor(localHour)}
          aria-label="Preferred time, in your local hours"
          aria-valuetext={`${fmt12(selected ?? Math.floor(localHour))} your time, ${fmt12(homeHour(selected ?? Math.floor(localHour)))} in ${HOME.city}`}
          onChange={(event) => onSelect(Number(event.target.value))}
        />
      </div>

      <div className="time-readout" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={readout ? `${readout.you}` : 'none'}
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: dur.fast, ease: ease.settle }}
          >
            {readout ? (
              <>
                <p>
                  <span>
                    Your <b>{readout.you}</b> is my <b>{readout.me}</b>
                  </span>
                  <button type="button" className="time-clear" onClick={() => onSelect(null)}>
                    Clear
                  </button>
                </p>
                <small>
                  {readout.inside
                    ? 'Right inside my working hours.'
                    : 'Outside my usual hours, but I’m happy to try.'}
                </small>
              </>
            ) : (
              <>
                <p>Pick a time that suits you.</p>
                <small>Optional. It goes into the email for you.</small>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <p className="time-foot">
        <span>
          Me · {HOME.city} · {gmtLabel(HOME.offsetMin)} · Mon–Fri {fmt12(HOME.open)}–{fmt12(HOME.close)}
        </span>
        <span>{sameZone ? 'Same time zone as you' : `You · ${city} · ${gmtLabel(visitorOffset)}`}</span>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */

export function Contact() {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const near = useInView(ref, { margin: '600px 0px 600px 0px', once: true });
  const live = useInView(ref, { margin: '100px 0px 100px 0px' });
  const now = useNow(30_000);

  const [selected, setSelected] = useState<number | null>(null);
  const [engaged, setEngaged] = useState(false);
  const [pulse, setPulse] = useState(0);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(0);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const visitorOffset = -now.getTimezoneOffset();
  const delta = (visitorOffset - HOME.offsetMin) / 60;
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';

  const body = [
    'Hi Jeremie,',
    '',
    '',
    selected === null
      ? ''
      : `A good time to talk for me is ${fmt12(selected)}${zone ? ` (${zone.replace(/_/g, ' ')})` : ''}, which is ${fmt12(selected - delta)} in ${HOME.city} (${gmtLabel(HOME.offsetMin)}).`,
  ]
    .join('\n')
    .trimEnd();
  const subject = 'Hello from your portfolio';
  const query = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const mailto = `mailto:${EMAIL}?${query}`;
  const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${EMAIL}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const sent = () => setPulse((n) => n + 1);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch {
      /* clipboard can be blocked; the address is on screen either way */
    }
    setCopied(true);
    sent();
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 1800);
  };

  const pick = (hour: number | null) => {
    setSelected(hour);
    if (hour !== null) sent();
  };

  const rows = contactLinks.filter((link) => link.label !== 'Email');

  return (
    <footer id="contact" className="contact-section" ref={ref}>
      <div className="contact-inner">
        <div className="contact-register">
          <span>08</span>
          <span>Start a conversation</span>
          <span className="contact-rule" aria-hidden="true" />
        </div>

        <div className="contact-main">
          <div className="contact-lead">
            <h2 className="contact-title">
              <MaskLines
                lines={[<>Let’s build the</>, <em key="e">right solution</em>, <>together.</>]}
                step={0.09}
              />
            </h2>
            <p className="contact-intro">
              Whether it’s a discovery call, a technical deep-dive, a role, or just a conversation
              about a problem you’re solving, I’d love to hear from you.
            </p>

            <div
              className="contact-actions"
              onPointerEnter={() => setEngaged(true)}
              onPointerLeave={() => setEngaged(false)}
              onFocus={() => setEngaged(true)}
              onBlur={() => setEngaged(false)}
            >
              <a className="contact-cta" href={mailto} onClick={sent}>
                <span>Email me</span>
                <Glyph name="arrow" size={20} />
              </a>
              <button type="button" className="contact-ghost" onClick={copy}>
                {copied ? 'Copied' : 'Copy address'}
              </button>
              <a
                className="contact-ghost"
                href={gmail}
                target="_blank"
                rel="noopener noreferrer"
                onClick={sent}
              >
                Open in Gmail
              </a>
            </div>
            <p className="contact-address">
              {EMAIL}
              {selected !== null && ' · your preferred time is included'}
            </p>
            <span className="sr-only" aria-live="polite">
              {copied ? 'Email address copied' : ''}
            </span>
          </div>

          <TimeDial now={now} selected={selected} onSelect={pick} />
        </div>

        <ul className="contact-rows">
          {rows.map((link) => {
            const glyph = ROW_GLYPHS[link.label] ?? 'arrow';
            const content = (
              <>
                <Glyph name={glyph} size={22} />
                <span className="contact-row-text">
                  <span className="contact-label">{link.label}</span>
                  <strong>{link.value}</strong>
                </span>
                {link.href ? <Glyph name="arrow" size={16} /> : <span className="contact-tag">{link.action}</span>}
              </>
            );
            return (
              <li key={link.label}>
                {link.href ? (
                  <a
                    className="contact-row"
                    href={link.href}
                    target={link.href.startsWith('http') ? '_blank' : undefined}
                    rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  >
                    {content}
                  </a>
                ) : (
                  <div className="contact-row">{content}</div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="contact-wave" data-in={near} aria-hidden="true">
          {near && (
            <SceneBoundary>
              <Suspense fallback={null}>
                <ContactWave
                  active={live}
                  still={reduceMotion}
                  calm={engaged || selected !== null}
                  pulseKey={pulse}
                />
              </Suspense>
            </SceneBoundary>
          )}
        </div>

        <div className="footer-line">
          <span>© {new Date().getFullYear()} Jeremie Judith R. Teus</span>
          <span>Switzer · Satoshi · JetBrains Mono</span>
          <a href="#home">
            Back to top
            <Glyph name="arrow" size={14} />
          </a>
        </div>
      </div>
    </footer>
  );
}
