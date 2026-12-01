import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import Nav from './components/Nav';
import Preloader from './components/Preloader';
import { ScrollWords, SmoothScroll } from './components/motion';
import {
  Aperture,
  Converge,
  ConvergeItem,
  MaskLines,
  PlateHead,
  PlateLink,
  Rail,
  Swap,
} from './components/kinetic';
import { dur, ease, parseMetrics, prefetchAnime, useTabRail } from './components/kinetics';
import { Glyph, type GlyphName } from './components/Glyph';
import {
  ApertureIris,
  CredentialSeal,
  IdentityPlate,
  Plate,
} from './components/plates';
import {
  CAPABILITY_VIEWBOX,
  SERVICE_VIEWBOX,
  WORK_VIEWBOX,
  capabilityPlates,
  methodDiagram,
  serviceSchematics,
  workBlueprint,
} from './components/plate-data';
import { SkillGraph } from './components/SkillGraph';
import {
  capabilities,
  certifications,
  contactLinks,
  experience,
  services,
  skillGroups,
  training,
  workFeatures,
} from './data';

/* The shader is the heaviest thing on the page, so it is not in the initial
   bundle. The preloader covers its arrival. */
const MeshGradient = lazy(() =>
  import('@paper-design/shaders-react').then((module) => ({ default: module.MeshGradient })),
);

/** One icon per service, in data order. */
const SERVICE_GLYPHS: GlyphName[] = ['scope', 'map', 'demo', 'enable', 'bom', 'gtm'];
const CAPABILITY_GLYPHS: GlyphName[] = ['convert', 'dial', 'track', 'chart', 'cart', 'loop', 'queue'];
const JOURNEY_GLYPHS: GlyphName[] = ['signal', 'terminal', 'shield'];
const CONTACT_GLYPHS: GlyphName[] = ['mail', 'phone', 'profile', 'pin'];

/** Issuer seals use initials, never a reproduced logo. */
const ISSUER_MARKS: Record<string, string> = {
  'Amazon Web Services': 'AWS',
  'VAST Data': 'VAST',
  SAS: 'SAS',
};

/**
 * Keeps expensive always-on visuals (the shader) idle whenever they cannot be
 * seen — offscreen, or in a backgrounded tab.
 */
function usePageVisible() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const onChange = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  return visible;
}

/* ================================================================== */
/* 00 / Hero                                                           */
/* ================================================================== */

function Hero({ ready }: { ready: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const pageVisible = usePageVisible();
  const inView = useInView(ref, { amount: 0.05 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });

  /* ================================================================
     THE HERO → ABOUT HANDOFF  (pass-2 defect fix)

     What was wrong, measured rather than guessed. The hero was 190vh with a
     100vh sticky stage, so its scroll range covered 90vh of travel, and
     About's top could not enter the viewport until progress reached exactly
     1.0. But the name was fully transparent at 0.88 and the shader field had
     dropped to a 0.08 floor by 0.95, while a `clipPath` closed the stage to a
     46% slit from 0.62 onward. The result, which the user screenshotted, was a
     near-blank viewport with a faint band of leftover shader floating in the
     middle of it. Not a pacing problem — an empty frame.

     Three changes, and the reasoning for each:

     1. ABOUT NOW RISES OVER THE HERO. `--hero-overlap` pulls the About
        section up by 44vh with a negative margin, so its masthead begins
        entering at progress 0.12 and it owns the bottom 44% of the screen by
        1.0. The handoff is now a physical one: an opaque plate sliding over
        the one beneath it. This is why the gap cannot come back — the only
        thing that removes hero content from the screen is content arriving
        over it.

     2. THE STAGE CLIP IS GONE. With About doing the covering, closing the
        stage to a slit was redundant, and it was the direct cause of the
        "faint bands" artifact. One owner, one job.

     3. NOTHING FADES TO NOTHING. The name dims to 0.45 and gets covered
        rather than vanishing; the field holds at 0.3 instead of a 0.08 smear;
        the meta row never fades at all, so the band above About's edge always
        has something in it. Fades now finish *while* the incoming edge is
        passing over them, not half a screen early.
     ================================================================ */

  // The two name rows diverge as you leave, which is the same convergence
  // language as the rest of the page played in reverse.
  const rowAX = useTransform(scrollYProgress, [0, 1], ['0vw', '-9vw']);
  const rowBX = useTransform(scrollYProgress, [0, 1], ['0vw', '7vw']);
  const nameScale = useTransform(scrollYProgress, [0, 1], [1, 0.9]);
  // Dims, never disappears: About's edge is what takes it off the screen.
  const nameOpacity = useTransform(scrollYProgress, [0.58, 1], [1, 0.45]);
  // Clears as About's edge reaches it, around progress 0.7.
  const ledeOpacity = useTransform(scrollYProgress, [0.3, 0.72], [1, 0]);
  const ledeY = useTransform(scrollYProgress, [0.3, 0.72], [0, -38]);
  // The entry plate sits at the very bottom, so it tucks under the incoming
  // edge rather than being cut through the middle of its arrow track.
  const entryY = useTransform(scrollYProgress, [0, 0.34], ['0%', '72%']);
  const entryOpacity = useTransform(scrollYProgress, [0.16, 0.34], [1, 0]);
  const fieldScale = useTransform(scrollYProgress, [0, 1], [1, 1.16]);
  const fieldOpacity = useTransform(scrollYProgress, [0.5, 1], [1, 0.3]);

  const shaderIdle = reduceMotion || !inView || !pageVisible;

  return (
    <section id="home" className="hero" ref={ref}>
      <div className="hero-stage">
        <motion.div
          className="hero-open"
          data-revealed={ready || reduceMotion ? 'true' : 'false'}
          initial={reduceMotion ? { opacity: 0 } : { clipPath: 'inset(48% 0% 48% 0%)' }}
          animate={
            ready ? (reduceMotion ? { opacity: 1 } : { clipPath: 'inset(0% 0% 0% 0%)' }) : undefined
          }
          transition={{ duration: reduceMotion ? 0.3 : 0.92, ease: ease.aperture }}
        >
        <motion.div
          className="hero-field"
          style={{ scale: fieldScale, opacity: fieldOpacity }}
          aria-hidden="true"
        >
          <Suspense fallback={null}>
            <MeshGradient
              width="100%"
              height="100%"
              colors={['#F7FBFF', '#DCEEFF', '#0067FF', '#0757D9', '#A9D6FF']}
              distortion={0.78}
              swirl={0.32}
              grainMixer={0.14}
              grainOverlay={0.07}
              speed={shaderIdle ? 0 : 0.18}
              scale={1.1}
              maxPixelCount={900000}
            />
          </Suspense>
        </motion.div>

        {/* Guide lines sit on the real column positions rather than tiling a
            wallpaper grid, so the structure of the composition is visible. */}
        <div className="hero-guides" aria-hidden="true">
          <i /><i /><i /><i />
        </div>

        <motion.div
          className="hero-meta"
          initial={{ opacity: 0 }}
          animate={ready ? { opacity: 1 } : undefined}
          transition={{ duration: dur.base, delay: 0.3 }}
        >
          <p><span>Role</span>Solutions Engineer · Presales · Developer</p>
          <p><span>Based</span>Cainta, Rizal, PH · GMT+08:00</p>
          <p className="hero-live"><i aria-hidden="true" />Available for conversations</p>
        </motion.div>

        {/* The name carries the weight and the nickname is annotation. The
            previous construction set the informal "Jamie" large and light
            while the actual surname took the default weight, which inverted
            the hierarchy: it emphasised the nickname over the name. "Jamie"
            still matters for the brand, so it stays — in the register voice
            the rest of the site uses for metadata, which is what it is. */}
        <motion.div className="hero-name" style={{ scale: nameScale, opacity: nameOpacity }}>
          {/* The hero keeps the slow 0.95s rise — it is the one entrance on
              the page that should be allowed to take its time. Everything
              around it was pulled forward: the old schedule ran the last
              element in at 0.95s on top of a 1.15s stage opening, so the first
              screen took about 1.9s to finish arriving after a preloader that
              itself always burned 1.45s. The subject lands first now and the
              annotations snap in behind it. */}
          <h1>
            <motion.span className="hero-row" style={{ x: rowAX }}>
              <MaskLines
                trigger={ready}
                delay={0.06}
                duration={0.95}
                lines={[<span key="a">Jeremie</span>]}
              />
            </motion.span>
            <motion.span className="hero-row hero-row-offset" style={{ x: rowBX }}>
              <MaskLines
                trigger={ready}
                delay={0.17}
                duration={0.95}
                lines={[<span key="b">Teus</span>]}
              />
            </motion.span>
          </h1>
          <motion.p
            className="hero-alias"
            initial={{ opacity: 0 }}
            animate={ready ? { opacity: 1 } : undefined}
            transition={{ duration: dur.base, delay: 0.58 }}
          >
            {/* drawn, not typed: JetBrains Mono has no glyph for an arrow
                like U+21B3 and rendered it as tofu */}
            <i aria-hidden="true" />
            Goes by Jamie
          </motion.p>
        </motion.div>

        {/* The positioning statement, set as part of the type system instead of
            a floating panel: hung off the second guide line, under a drawn
            register mark, at a controlled measure. The discipline index fills
            the left gutter beside it — that column was reading as a hole. */}
        <motion.div className="hero-statement" style={{ opacity: ledeOpacity, y: ledeY }}>
          <ul className="hero-index">
            {[
              ['01', 'Cloud & data architecture'],
              ['02', 'Solution consulting & demos'],
              ['03', 'Full-stack delivery'],
            ].map(([number, label]) => (
              <li key={number}>
                <span>{number}</span>
                {label}
              </li>
            ))}
          </ul>
          <div className="hero-lede">
          <motion.span
            className="hero-lede-rule"
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            animate={ready ? { scaleX: 1 } : undefined}
            transition={{ duration: dur.slow, delay: 0.38, ease: ease.aperture }}
          />
          <span className="hero-lede-register">00 / Positioning</span>
          <motion.p
            initial={{ opacity: 0 }}
            animate={ready ? { opacity: 1 } : undefined}
            transition={{ duration: dur.base, delay: 0.46 }}
          >
            I turn business objectives into <strong>cloud, data and AI solutions</strong> — and{' '}
            <em>I build them too.</em> From discovery and scoping to the demo that closes the
            room, and the React/TypeScript app behind it.
            {/* Both emphases here are Satoshi. `strong` carries weight, `em`
                carries weight plus the warm accent. Neither changes typeface,
                because body copy should not. */}
          </motion.p>
          </div>
        </motion.div>

        {/* Entrance owns opacity on the outer element, the scroll-out owns y
            and opacity on the inner one. Two owners never share a property. */}
        <motion.div
          className="hero-entry"
          initial={{ opacity: 0 }}
          animate={ready ? { opacity: 1 } : undefined}
          transition={{ duration: dur.base, delay: 0.62 }}
        >
          <motion.div style={{ y: entryY, opacity: entryOpacity }}>
          <PlateLink
            href="#work"
            index="Next / 03 — Selected work"
            title="Cloud Service Fulfillment Platform"
            meta={
              <>
                Scroll
                <Glyph name="chevron" size={16} />
              </>
            }
          />
          </motion.div>
        </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ================================================================== */
/* 01 / About                                                          */
/* ================================================================== */

const METHOD: { glyph: GlyphName; step: string; title: string; body: string }[] = [
  {
    glyph: 'inbound',
    step: 'A',
    title: 'Listen',
    body: 'Sit in the discovery call and hear the business outcome underneath the feature request.',
  },
  {
    glyph: 'convert',
    step: 'B',
    title: 'Translate',
    body: 'Turn that outcome into an architecture, a scope and a number somebody can sign off.',
  },
  {
    glyph: 'build',
    step: 'C',
    title: 'Build',
    body: 'Stay on past the handover and ship the thing — frontend, API, cloud and all.',
  },
];

const EVIDENCE: { figure: string; label: string; note: string }[] = [
  { figure: '40+', label: 'Enablement sessions', note: 'Technical, sales and industry' },
  { figure: '25+', label: 'Partners supported', note: 'Across the channel' },
  { figure: '50+', label: 'Customers engaged', note: 'Discovery to delivery' },
  { figure: 'AWS', label: 'Certified practitioner', note: 'Cloud Practitioner, 2025' },
];

function About() {
  const ref = useRef<HTMLElement>(null);

  return (
    <section id="about" className="chapter about-section" ref={ref}>
      <Rail targetRef={ref} />
      <PlateHead
        number="01"
        label="The person"
        plate="Plate 01"
        title={[
          <>
            Between the <em>business problem</em>
          </>,
          <>and the technical solution.</>,
        ]}
      />

      <div className="about-grid">
        <div className="about-story">
          <ScrollWords text="I work where business questions become technical decisions. I listen for what a customer actually needs, then map it to practical cloud, data and AI solutions." />
          <ScrollWords text="I carry that thinking into demos, scoping, enablement and code — from executive conversations to hands-on delivery with React, TypeScript, Laravel and AWS." />
        </div>
        {/* Sticky stays outside the Aperture: the reveal adds a wrapper whose
            height equals its content, which would leave a sticky child no room
            to travel. */}
        <div className="about-identity">
          <Aperture mode="iris" amount={0.2}>
            <IdentityPlate />
          </Aperture>
          <p className="about-identity-caption">
            <span>Fig. 01</span>Identity plate — portrait slot
          </p>
        </div>
      </div>

      <div className="method">
        <div className="method-register">
          <span>How I work</span>
          <span className="method-rule" aria-hidden="true" />
          <span>Three moves, in order</span>
        </div>
        <Aperture mode="shutter" className="method-plate-wrap" amount={0.3}>
          <Plate shapes={methodDiagram} viewBox="0 0 900 180" className="method-plate" pulse />
        </Aperture>
        <Converge className="method-stations" step={0.09}>
          {METHOD.map((move, index) => (
            <ConvergeItem key={move.title} index={index} count={METHOD.length} axis="x">
              <article className="method-station">
                <span className="method-step">{move.step}</span>
                <Glyph name={move.glyph} size={38} />
                <h3>{move.title}</h3>
                <p>{move.body}</p>
              </article>
            </ConvergeItem>
          ))}
        </Converge>
      </div>

      <Converge className="evidence" step={0.07}>
        {EVIDENCE.map((item, index) => (
          <ConvergeItem key={item.label} index={index} count={EVIDENCE.length} axis="x">
            <div className="evidence-cell">
              <strong>{item.figure}</strong>
              <span className="evidence-label">{item.label}</span>
              <span className="evidence-note">{item.note}</span>
            </div>
          </ConvergeItem>
        ))}
      </Converge>
    </section>
  );
}

/* ================================================================== */
/* 02 / Services                                                       */
/* ================================================================== */

function Services() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const service = services[active];
  const tabs = useTabRail({
    id: 'service',
    label: 'Services',
    count: services.length,
    active,
    onChange: setActive,
    orientation: 'vertical',
  });

  // First in-scope section to need anime.js — warm the chunk on idle.
  useEffect(() => {
    prefetchAnime();
  }, []);

  return (
    <section id="services" className="chapter services-section" ref={ref}>
      <Rail targetRef={ref} />
      <PlateHead
        number="02"
        label="What I do"
        plate="Plate 02"
        title={[<>From first conversation</>, <>to the <em>solution that ships.</em></>]}
      />

      <Aperture mode="shutter" className="console" amount={0.15}>
        <div className="console-rail" {...tabs.railProps}>
          {services.map((item, index) => (
            <button
              key={item.title}
              className="console-tab"
              {...tabs.tabProps(index)}
            >
              <span className="console-tab-no">{String(index + 1).padStart(2, '0')}</span>
              <Glyph name={SERVICE_GLYPHS[index]} size={30} active={index === active} />
              <strong>{item.title}</strong>
              <span className="console-tab-mark" aria-hidden="true" />
            </button>
          ))}
        </div>

        <div className="console-panel" {...tabs.panelProps}>
          <Swap swapKey={active} mode="curtain" className="console-swap">
            <span className="console-index">Service / {String(active + 1).padStart(2, '0')}</span>
            <h3>{service.title}</h3>
            <p>{service.description}</p>
            <ul className="tag-row">
              {service.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
            <div className="console-schematic">
              <Plate
                shapes={serviceSchematics[active]}
                viewBox={SERVICE_VIEWBOX}
                replayKey={active}
                pulse
              />
              <span className="console-schematic-caption">
                Fig. 02.{String(active + 1).padStart(2, '0')} — delivery schematic
              </span>
            </div>
          </Swap>
        </div>
      </Aperture>
    </section>
  );
}

/* ================================================================== */
/* 03 / Work                                                           */
/* ================================================================== */

const SCENES = ['Overview', 'Impact', 'Contribution', 'Stack'] as const;
const WORK_FIGURE = '$14M';
const WORK_STACK = [
  'React',
  'TypeScript',
  'React Router',
  'Tailwind CSS',
  'PHP / Laravel',
  'MongoDB',
  'AWS',
];

function Work() {
  const ref = useRef<HTMLElement>(null);
  const [scene, setScene] = useState(0);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const trackX = useTransform(scrollYProgress, [0, 1], ['0%', '-75%']);
  const meter = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    setScene(Math.min(SCENES.length - 1, Math.max(0, Math.floor(value * SCENES.length))));
  });

  // Each panel irises open when its scene is live and shuts when it is not.
  const panelState = (index: number) =>
    reduceMotion
      ? { opacity: 1 }
      : scene === index
        ? { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }
        : { clipPath: 'inset(32% 0% 32% 0%)', opacity: 0.25 };

  return (
    <section id="work" className="work-section" ref={ref}>
      {/* Scene anchors, parked at the centre of each scene's scroll band.
          The jump buttons are real links so they route through the same Lenis
          handler as every other anchor — programmatic window.scrollTo loses a
          fight with Lenis's own rAF loop, and lands nowhere near the target.
          Being anchors also makes each scene deep-linkable. */}
      {SCENES.map((label, index) => (
        <i
          key={label}
          id={`work-scene-${index + 1}`}
          className="work-anchor"
          style={{ top: `calc((100% - 100vh) * ${(index + 0.5) / SCENES.length})` }}
          aria-hidden="true"
        />
      ))}
      <div className="work-sticky">
        <div className="work-topline">
          <span>03 / Selected work</span>
          <span className="work-topline-title">Cloud Service Fulfillment Platform</span>
          <span>
            Scene {String(scene + 1).padStart(2, '0')} / {String(SCENES.length).padStart(2, '0')}
          </span>
        </div>

        <div className="work-progress">
          <motion.i style={{ width: meter }} />
        </div>

        <nav className="work-scenes" aria-label="Work scenes">
          {SCENES.map((label, index) => (
            <a
              key={label}
              href={`#work-scene-${index + 1}`}
              aria-current={scene === index ? 'step' : undefined}
            >
              <span>{String(index + 1).padStart(2, '0')}</span>
              {label}
            </a>
          ))}
        </nav>

        <motion.div className="work-track" style={{ x: trackX }}>
          {/* 01 — overview */}
          <article className="work-panel work-overview">
            <motion.div
              className="work-panel-inner"
              animate={panelState(0)}
              transition={{ duration: dur.slow, ease: ease.aperture }}
            >
              <div className="work-copy">
                <span className="work-kicker">Public Sector · 2026</span>
                <h3>
                  <MaskLines lines={[<>Cloud Service</>, <em key="e">Fulfillment Platform</em>]} />
                </h3>
                <p className="work-role">Full-Stack Engineer &amp; Solution Analyst</p>
                <p className="work-summary">
                  An enterprise cloud platform for a public-sector engagement. I contributed
                  across the stack, focusing on the core business-logic workflows that power it.
                </p>
              </div>
              <div className="work-blueprint">
                <Plate shapes={workBlueprint} viewBox={WORK_VIEWBOX} pulse />
                <span className="work-fig">Fig. 03.01 — request to fulfilment</span>
              </div>
            </motion.div>
          </article>

          {/* 02 — impact */}
          <article className="work-panel work-impact">
            <motion.div
              className="work-panel-inner"
              animate={panelState(1)}
              transition={{ duration: dur.slow, ease: ease.aperture }}
            >
              <div className="impact-number">
                <span className="work-kicker">Forecasted first-year revenue</span>
                <strong className="impact-figure">
                  <span className="sr-only">14 million US dollars</span>
                  {WORK_FIGURE.split('').map((character, index) => (
                    <span className="char-mask" key={`${character}-${index}`} aria-hidden="true">
                      <motion.span
                        animate={
                          reduceMotion
                            ? { opacity: scene >= 1 ? 1 : 0 }
                            : { y: scene >= 1 ? '0%' : '115%' }
                        }
                        transition={{ duration: dur.slow, delay: index * 0.07, ease: ease.settle }}
                      >
                        {character}
                      </motion.span>
                    </span>
                  ))}
                </strong>
                <p>The value this platform is projected to unlock in year one.</p>
              </div>
              <dl className="impact-stack">
                {[
                  ['End-to-end', 'Core workflows delivered'],
                  ['Full-stack', 'Frontend & backend'],
                  ['AWS', 'Cloud-deployed & live'],
                ].map(([value, label]) => (
                  <div key={value}>
                    <dt>{value}</dt>
                    <dd>{label}</dd>
                  </div>
                ))}
              </dl>
            </motion.div>
          </article>

          {/* 03 — contribution */}
          <article className="work-panel work-features">
            <motion.div
              className="work-panel-inner"
              animate={panelState(2)}
              transition={{ duration: dur.slow, ease: ease.aperture }}
            >
              <div className="feature-intro">
                <span className="work-kicker">Contribution map</span>
                <h3>
                  <MaskLines lines={[<>What moved</>, <>through my hands.</>]} />
                </h3>
              </div>
              <div className="feature-grid">
                {workFeatures.map((feature) => (
                  <div key={feature.no} className="feature-cell">
                    <span>{feature.no}</span>
                    <h4>{feature.title}</h4>
                    <p>{feature.body}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </article>

          {/* 04 — stack */}
          <article className="work-panel work-stack-panel">
            <motion.div
              className="work-panel-inner"
              animate={panelState(3)}
              transition={{ duration: dur.slow, ease: ease.aperture }}
            >
              <span className="work-kicker">Built across the stack</span>
              <ul className="stack-list">
                {WORK_STACK.map((item, index) => (
                  <li key={item}>
                    <motion.span
                      animate={
                        reduceMotion
                          ? { opacity: scene === 3 ? 1 : 0.3 }
                          : {
                              clipPath:
                                scene === 3 ? 'inset(0% 0% 0% 0%)' : 'inset(0% 100% 0% 0%)',
                            }
                      }
                      transition={{
                        duration: dur.base,
                        delay: scene === 3 ? index * 0.07 : 0,
                        ease: ease.aperture,
                      }}
                    >
                      {item}
                    </motion.span>
                  </li>
                ))}
              </ul>
              <p className="work-end">
                <span>One platform</span>
                <i aria-hidden="true" />
                <span>Seven technologies</span>
                <i aria-hidden="true" />
                <span>End-to-end delivery</span>
              </p>
            </motion.div>
          </article>
        </motion.div>

        <p className="work-hint">
          Vertical scroll / horizontal story
          <Glyph name="arrow" size={14} />
        </p>
      </div>
    </section>
  );
}

/* ================================================================== */
/* 04 / Capabilities                                                   */
/* ================================================================== */

function Capabilities() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const current = capabilities[active];
  const tabs = useTabRail({
    id: 'capability',
    label: 'Projects and capabilities',
    count: capabilities.length,
    active,
    onChange: setActive,
    orientation: 'vertical',
  });

  return (
    <section id="capabilities" className="chapter capabilities-section" ref={ref}>
      <Rail targetRef={ref} />
      <PlateHead
        number="04"
        label="Projects & capabilities"
        plate="Plate 04"
        title={[<>Side projects and</>, <>what I can <em>build.</em></>]}
      />

      <Aperture mode="shutter" className="specimen" amount={0.15}>
        <div className="specimen-rail" {...tabs.railProps}>
          {capabilities.map((capability, index) => (
            <button key={capability.label} className="specimen-tab" {...tabs.tabProps(index)}>
              <span className="specimen-tab-no">{String(index + 1).padStart(2, '0')}</span>
              <Glyph name={CAPABILITY_GLYPHS[index]} size={28} active={index === active} />
              <strong>{capability.label}</strong>
              <span
                className={`specimen-tab-kind kind-${capability.kind.split(' ')[0].toLowerCase()}`}
              >
                {capability.kind.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>

        <div className="specimen-panel" {...tabs.panelProps}>
          <Swap swapKey={active} mode="curtain" className="specimen-swap">
            <figure className="specimen-visual">
              <Plate
                shapes={capabilityPlates[active]}
                viewBox={CAPABILITY_VIEWBOX}
                replayKey={active}
                pulse
              />
              <figcaption>
                Fig. 04.{String(active + 1).padStart(2, '0')} — {current.label}
              </figcaption>
            </figure>
            <div className="specimen-copy">
              <span className={`specimen-kind kind-${current.kind.split(' ')[0].toLowerCase()}`}>
                <i aria-hidden="true" />
                {current.kind}
              </span>
              <h3>{current.label}</h3>
              <p>{current.description}</p>
              <ul className="tag-row">
                {current.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
              {'link' in current && current.link && (
                <a
                  className="specimen-link"
                  href={current.link}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View project
                  <Glyph name="arrow" size={16} />
                </a>
              )}
            </div>
          </Swap>
        </div>
      </Aperture>
    </section>
  );
}

/* ================================================================== */
/* 05 / Experience                                                     */
/* ================================================================== */

function Experience() {
  const ref = useRef<HTMLElement>(null);

  return (
    <section id="experience" className="chapter experience-section" ref={ref}>
      <Rail targetRef={ref} />
      <PlateHead
        number="05"
        label="The journey"
        plate="Plate 05"
        title={[<>Short track record.</>, <><em>Real impact.</em></>]}
      />

      <ol className="record">
        {experience.map((entry, index) => {
          const isCurrent = 'current' in entry && entry.current;
          const metrics = parseMetrics(entry.highlight);

          return (
            <li key={entry.role} className="record-stop">
              <Aperture mode="edge" delay={index * 0.06} duration={dur.slow} amount={0.25}>
                <div className="record-row">
                  <div className="record-mark">
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    <Glyph name={JOURNEY_GLYPHS[index] ?? 'shield'} size={34} active={isCurrent} />
                  </div>
                  <div className="record-when">
                    <time>{entry.period}</time>
                    {isCurrent && (
                      <strong className="record-live">
                        <i aria-hidden="true" />
                        Now
                      </strong>
                    )}
                  </div>
                  <div className="record-what">
                    <h3>{entry.role}</h3>
                    <p className="record-org">{entry.org}</p>
                    <p className="record-summary">{entry.summary}</p>
                  </div>
                  <ul className="record-metrics">
                    {metrics.map((metric) => (
                      <li key={metric.label}>
                        {metric.figure && <strong>{metric.figure}</strong>}
                        <span>{metric.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Aperture>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ================================================================== */
/* 06 / Skills                                                         */
/* ================================================================== */

function Skills() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const group = skillGroups[active];
  const tabs = useTabRail({
    id: 'skills',
    label: 'Skill groups',
    count: skillGroups.length,
    active,
    onChange: setActive,
    orientation: 'horizontal',
  });

  return (
    <section id="skills" className="chapter skills-section" ref={ref}>
      <Rail targetRef={ref} className="rail-light" />
      <PlateHead
        number="06"
        label="Skills & stack"
        plate="Plate 06"
        title={[<>The toolkit behind</>, <>the <em>solutions.</em></>]}
      />

      <Aperture mode="shutter" className="toolkit" amount={0.15}>
        <div className="toolkit-switcher" {...tabs.railProps}>
          {skillGroups.map((item, index) => (
            <button key={item.category} className="toolkit-tab" {...tabs.tabProps(index)}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              {item.category}
              <em>{item.items.length}</em>
            </button>
          ))}
        </div>
        <div className="toolkit-panel" {...tabs.panelProps}>
          <SkillGraph items={group.items} category={group.category} swapKey={active} />
        </div>
      </Aperture>
    </section>
  );
}

/* ================================================================== */
/* 07 / Certifications                                                 */
/* ================================================================== */

function Certifications() {
  const ref = useRef<HTMLElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <section id="certifications" className="chapter certifications-section" ref={ref}>
      <Rail targetRef={ref} />
      <PlateHead
        number="07"
        label="Credentials"
        plate="Plate 07"
        title={[<>Backed by</>, <><em>verified credentials.</em></>]}
      />

      <Converge className="seal-grid" step={0.075}>
        {certifications.map((certification, index) => (
          <ConvergeItem
            key={certification.name}
            index={index}
            count={certifications.length}
            axis="x"
            distance={54}
          >
            {/* Pointer-only on purpose: the seal mechanism is decorative and
                every fact it decorates is already plain text below it, so
                adding a tab stop here would cost keyboard users a keypress and
                give them nothing. */}
            <article
              className="seal-cell"
              onPointerEnter={() => setHovered(index)}
              onPointerLeave={() => setHovered(null)}
            >
              <CredentialSeal
                initials={ISSUER_MARKS[certification.issuer] ?? certification.issuer.slice(0, 4)}
                serial={`C-${String(index + 1).padStart(2, '0')}`}
                active={hovered === index}
              />
              <h3>{certification.name}</h3>
              <p>{certification.issuer}</p>
              <span className="seal-verified">
                <Glyph name="check" size={16} active={hovered === index} />
                Verified
              </span>
            </article>
          </ConvergeItem>
        ))}
      </Converge>

      <div className="training">
        <div className="training-register">
          <span>Also trained in</span>
          <span className="training-rule" aria-hidden="true" />
        </div>
        <Converge className="training-row" step={0.05}>
          {training.map((item, index) => (
            <ConvergeItem key={item} index={index} count={training.length} axis="x" distance={28}>
              <span className="training-ticket">
                <i aria-hidden="true" />
                {item}
              </span>
            </ConvergeItem>
          ))}
        </Converge>
      </div>
    </section>
  );
}

/* ================================================================== */
/* 08 / Contact                                                        */
/* ================================================================== */

function Contact() {
  const ref = useRef<HTMLElement>(null);

  return (
    <footer id="contact" className="contact-section" ref={ref}>
      <div className="contact-iris" aria-hidden="true">
        <ApertureIris targetRef={ref} />
      </div>

      <div className="contact-inner">
        <div className="contact-register">
          <span>08</span>
          <span>Start a conversation</span>
          <span className="contact-rule" aria-hidden="true" />
        </div>

        <h2 className="contact-title">
          <MaskLines
            lines={[<>Let’s build the</>, <em key="e">right solution</em>, <>together.</>]}
            step={0.09}
          />
        </h2>

        <div className="contact-body">
          <p className="contact-intro">
            Whether it’s a discovery call, a technical deep-dive, or just a conversation about a
            problem you’re solving — I’d love to hear from you.
          </p>
          <PlateLink
            tone="light"
            href="mailto:teusjeremiejudith@gmail.com"
            index="Direct / Email"
            title="Start a conversation"
            meta="Usually replies within a day"
          />
        </div>

        <Converge className="contact-grid" step={0.06}>
          {contactLinks.map((link, index) => {
            const body = (
              <>
                <Glyph name={CONTACT_GLYPHS[index] ?? 'arrow'} size={26} />
                <span className="contact-label">{link.label}</span>
                <strong>{link.value}</strong>
                <span className="contact-action">{link.action}</span>
              </>
            );

            return (
              <ConvergeItem
                key={link.label}
                index={index}
                count={contactLinks.length}
                axis="x"
                distance={44}
              >
                {link.href ? (
                  <a
                    className="contact-cell"
                    href={link.href}
                    target={link.href.startsWith('http') ? '_blank' : undefined}
                    rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  >
                    {body}
                  </a>
                ) : (
                  <div className="contact-cell contact-cell-static">{body}</div>
                )}
              </ConvergeItem>
            );
          })}
        </Converge>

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

/* ================================================================== */

function App() {
  const [ready, setReady] = useState(false);

  return (
    <SmoothScroll>
      <Preloader onComplete={() => setReady(true)} />
      <a className="skip-link" href="#about">
        Skip to content
      </a>
      <Nav />
      <main>
        <Hero ready={ready} />
        <About />
        <Services />
        <Work />
        <Capabilities />
        <Experience />
        <Skills />
        <Certifications />
      </main>
      <Contact />
    </SmoothScroll>
  );
}

export default App;
