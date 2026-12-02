import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { buildDomains } from '../data';
import { MaskLines } from './kinetic';
import { dur, ease } from './kinetics';
import {
  ArchPage,
  BattlePage,
  DevPathPage,
  GamePage,
  GravitonPage,
  HearthPage,
  PulsePage,
  SignalPage,
  type PageProps,
} from './RangePages';

/**
 * 04 / Range: an octagonal drum of front pages.
 *
 * Eight domains sit on the eight faces. The drum turns by drag, arrows,
 * the name strip or a click on a side page, and steps on its own every few
 * seconds until someone takes over. Hovering (or pressing) the front page
 * runs its three-beat demo; only the front page ever animates.
 */

const PAGES: Record<string, ComponentType<PageProps>> = {
  games: GamePage,
  architecture: ArchPage,
  business: BattlePage,
  dashboards: PulsePage,
  commerce: HearthPage,
  learning: DevPathPage,
  devtools: GravitonPage,
  data: SignalPage,
};

const N = buildDomains.length;
/** The face the drum opens on. */
const START = Math.max(0, buildDomains.findIndex((d) => d.id === 'business'));
const FACE = 360 / N;
const AUTO_MS = 4200;
const ARTBOARD = 640;
const TURN = { type: 'spring', stiffness: 70, damping: 17, mass: 1 } as const;

const mod = (n: number, m: number) => ((n % m) + m) % m;
const pad = (n: number) => String(n).padStart(2, '0');

/** Walks 0 → 1 → 2 → 3 → (rest) → 1 … while `play` is on. */
function useStory(play: boolean, still: boolean, times: readonly number[]) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!play || still) return;
    let current = 0;
    let timer = 0;
    const next = () => {
      current = current >= times.length ? 0 : current + 1;
      setStep(current);
      timer = window.setTimeout(next, current === 0 ? 650 : times[current - 1]);
    };
    timer = window.setTimeout(() => {
      setStep(0);
      timer = window.setTimeout(next, 220);
    }, 0);
    return () => clearTimeout(timer);
  }, [play, still, times]);
  if (!play) return 0;
  return still ? times.length : step;
}

export function Builds() {
  const still = useReducedMotion() ?? false;
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, { amount: 0.35 });

  const [pos, setPos] = useState(START); // unbounded slot, so the drum never unwinds
  const index = mod(pos, N);
  const [near, setNear] = useState(START); // the face nearest the front, live while dragging
  const [run, setRun] = useState(false);
  const [hover, setHover] = useState(false);
  const [touched, setTouched] = useState(false);
  const [paused, setPaused] = useState(false);
  const dragged = useRef(false);

  const rot = useMotionValue(-START * FACE);
  const transform = useTransform(rot, (r) => `translateZ(calc(var(--r) * -1)) rotateY(${r}deg)`);
  useMotionValueEvent(rot, 'change', (r) => setNear(mod(Math.round(-r / FACE), N)));

  const domain = buildDomains[index];
  const playing = run && near === index;
  const step = useStory(playing, still, domain.times);

  const goTo = useCallback(
    (next: number) => {
      setPos(next);
      setRun(false);
      if (still) rot.set(-next * FACE);
      else animate(rot, -next * FACE, TURN);
    },
    [rot, still],
  );
  const goToRef = useRef(goTo);
  useEffect(() => {
    goToRef.current = goTo;
  }, [goTo]);

  /** Turn to a face by the short way round. */
  const turnTo = (i: number) => {
    setTouched(true);
    goTo(pos + (mod(i - index + N / 2, N) - N / 2));
  };

  /* Auto-turn: only on screen, only until someone takes over, never mid-demo. */
  useEffect(() => {
    if (still || touched || paused || hover || run || !inView) return;
    const timer = window.setTimeout(() => goTo(pos + 1), AUTO_MS);
    return () => clearTimeout(timer);
  }, [still, touched, paused, hover, run, inView, pos, goTo]);

  /* Size: one artboard scaled to the card, card sized from the stage. */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const fit = () => {
      const width = el.clientWidth;
      const w = width < 720 ? Math.min(width * 0.82, 440) : Math.min(width * 0.44, 620);
      el.style.setProperty('--w', `${w.toFixed(1)}px`);
      el.style.setProperty('--k', (w / ARTBOARD).toFixed(4));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  /* Drag to spin, with a flick carrying it on before it settles on a face. */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let active = false;
    let startX = 0;
    let from = 0;
    let travel = 0;
    const perPx = () => FACE / ((parseFloat(el.style.getPropertyValue('--w')) || 520) * 0.9);

    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      active = true;
      startX = event.clientX;
      from = rot.get();
      travel = 0;
      dragged.current = false;
    };
    const move = (event: PointerEvent) => {
      if (!active) return;
      const dx = event.clientX - startX;
      travel = Math.max(travel, Math.abs(dx));
      if (travel < 6) return;
      if (!dragged.current) {
        dragged.current = true;
        rot.stop();
        setHover(false);
      }
      rot.set(from + dx * perPx());
    };
    const up = () => {
      if (!active) return;
      active = false;
      if (!dragged.current) return;
      setTouched(true);
      const projected = rot.get() + rot.getVelocity() * 0.16;
      goToRef.current(Math.round(-projected / FACE));
      // The click that follows this pointerup must not count as a press.
      window.setTimeout(() => {
        dragged.current = false;
      }, 0);
    };

    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [rot]);

  const press = (i: number) => {
    if (dragged.current) return;
    if (i === index) setRun((value) => !value);
    else turnTo(i);
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      turnTo(mod(index + 1, N));
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      turnTo(mod(index - 1, N));
    }
  };

  return (
    <section id="capabilities" className="rng-section">
      <div className="rng-register">
        <span>04</span>
        <span>Range</span>
        <span className="rng-rule" aria-hidden="true" />
        <span>{pad(N)} kinds of build</span>
      </div>

      <div className="rng-intro">
        <h2 className="rng-headline">
          <MaskLines lines={[<>I build</>, <em key="e">things.</em>]} step={0.09} />
        </h2>
        <p className="rng-sub">
          Examples, not limits. Each page is a front page I could ship.{' '}
          <span className="rng-hint-mouse">Hover one to watch it work.</span>
          <span className="rng-hint-touch">Tap one to watch it work.</span>
        </p>
      </div>

      <div
        className="rng-carousel"
        role="region"
        aria-roledescription="carousel"
        aria-label="Range of builds"
        onKeyDown={onKey}
      >
        <div
          className="rng-stage"
          ref={stageRef}
          onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
          onPointerLeave={() => setHover(false)}
        >
          <motion.div className="rng-drum" style={{ transform }}>
            {buildDomains.map((d, i) => {
              const Page = PAGES[d.id];
              const dist = Math.min(mod(i - near, N), mod(near - i, N));
              const front = i === index && dist === 0;
              return (
                <div
                  key={d.id}
                  className="rng-card"
                  aria-hidden="true"
                  data-dist={dist}
                  data-front={front}
                  data-playing={front && playing}
                  style={{ '--a': `${i * FACE}deg` } as CSSProperties}
                >
                  <span className="rng-page">
                    <Page step={front ? step : 0} />
                  </span>
                </div>
              );
            })}
          </motion.div>

          {/* Flat hit zones. The 3D pages are visual only: hit-testing on
              rotated faces is unreliable, and these line up exactly with
              where the front page and its neighbours sit. */}
          <button
            type="button"
            className="rng-hit rng-hit-prev"
            tabIndex={-1}
            aria-hidden="true"
            data-cursor="Turn"
            onClick={() => !dragged.current && turnTo(mod(index - 1, N))}
          />
          <button
            type="button"
            className="rng-hit rng-hit-front"
            aria-pressed={playing}
            aria-label={`${domain.page.name}: ${playing ? 'demo running' : 'run the demo'}`}
            data-cursor={playing ? 'Running' : 'Run'}
            data-playing={playing}
            onClick={() => press(index)}
            onPointerEnter={(event) => event.pointerType === 'mouse' && setRun(true)}
            onPointerLeave={(event) => event.pointerType === 'mouse' && setRun(false)}
            onFocus={(event) => event.currentTarget.matches(':focus-visible') && setRun(true)}
            onBlur={() => setRun(false)}
          />
          <button
            type="button"
            className="rng-hit rng-hit-next"
            tabIndex={-1}
            aria-hidden="true"
            data-cursor="Turn"
            onClick={() => !dragged.current && turnTo(mod(index + 1, N))}
          />
        </div>

        <div className="rng-controls">
          <button type="button" className="rng-arrow" aria-label="Previous" onClick={() => turnTo(mod(index - 1, N))}>
            ←
          </button>
          <ol className="rng-names">
            {buildDomains.map((d, i) => (
              <li key={d.id}>
                <button
                  type="button"
                  aria-current={i === index ? 'true' : undefined}
                  data-cursor={i === index ? 'Here' : 'Turn'}
                  onClick={() => turnTo(i)}
                >
                  {d.title}
                </button>
              </li>
            ))}
          </ol>
          <button type="button" className="rng-arrow" aria-label="Next" onClick={() => turnTo(mod(index + 1, N))}>
            →
          </button>
          {!still && !touched && (
            <button
              type="button"
              className="rng-pause"
              aria-pressed={paused}
              data-cursor={paused ? 'Play' : 'Pause'}
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? 'Play' : 'Pause'}
            </button>
          )}
        </div>

        <motion.div
          key={domain.id}
          className="rng-info"
          aria-live="polite"
          initial={still ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: dur.base, ease: ease.settle }}
        >
          <div className="rng-info-main">
            <span className="rng-count">
              {pad(index + 1)} / {pad(N)} · {domain.tags.join(' · ')}
            </span>
            <h3 className="rng-title">{domain.title}</h3>
            <span className="rng-tag" data-real={domain.page.real}>
              {domain.page.real ? 'Real build' : 'Example page'} · {domain.page.name}
            </span>
            <p className="rng-blurb">{domain.blurb}</p>
          </div>
          <div className="rng-steps">
            <span className="rng-label">
              <span className="rng-hint-mouse">Hover the page to run it</span>
              <span className="rng-hint-touch">Tap the page to run it</span>
            </span>
            <ol>
              {domain.steps.map((s, k) => (
                <li key={s} data-on={step >= k + 1}>
                  <span>{k + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
          <div className="rng-built">
            {domain.built.length ? (
              <>
                <span className="rng-label">Built</span>
                <ul>
                  {domain.built.map((item) => (
                    <li key={item.label}>
                      {item.href ? (
                        <a
                          href={item.href}
                          target={item.href.startsWith('http') ? '_blank' : undefined}
                          rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                        >
                          {item.label}
                          <span aria-hidden="true">{item.href.startsWith('http') ? '↗' : '→'}</span>
                        </a>
                      ) : (
                        <span className="rng-private">
                          {item.label}
                          <small>private</small>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <span className="rng-label">Example</span>
                <p className="rng-example">An example page. Happy to build the real thing.</p>
              </>
            )}
          </div>
        </motion.div>

        <a className="rng-cta" href="#contact">
          <span>Something else?</span>
          <span>Tell me what you need →</span>
        </a>
      </div>
    </section>
  );
}
