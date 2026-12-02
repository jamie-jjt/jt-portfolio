import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import Lenis from 'lenis';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';

/**
 * Lenis, plus correct anchor behaviour on top of it.
 *
 * Native `scroll-behavior: smooth` and Lenis fight each other, so the global
 * rule is gone and in-page links are routed through Lenis instead. That lets us
 * do the three things the browser would otherwise have done for us: offset for
 * the fixed header (Lenis reads `scroll-padding-top` itself, so no extra offset), push a history entry, and move keyboard focus to the
 * destination so the next Tab continues from where the eye is.
 *
 * Long jumps from the header (more than ~1.5 screens) do not glide through
 * every section in between. A shutter closes from the centre line and names
 * the destination, the page jumps instantly underneath, and the shutter lifts.
 * Short jumps and in-section links keep the smooth scroll.
 *
 * With Reduced Motion on, Lenis is never constructed and the browser's own
 * instant anchor jump plus `scroll-padding-top` handles everything.
 */
const SHUTTER_EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';

export function SmoothScroll({ children }: { children: ReactNode }) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) return;

    const lenis = new Lenis({ autoRaf: true, duration: 1.05, smoothWheel: true });

    const veil = document.createElement('div');
    veil.className = 'jump-veil';
    veil.setAttribute('aria-hidden', 'true');
    const veilLabel = document.createElement('span');
    veil.appendChild(veilLabel);
    document.body.appendChild(veil);
    let jumping = false;

    const arrive = (id: string, target: HTMLElement) => {
      if (window.location.hash !== `#${id}`) {
        window.history.pushState(null, '', `#${id}`);
      }
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    };

    const shutterJump = async (id: string, target: HTMLElement, label: string) => {
      jumping = true;
      veilLabel.textContent = label;
      veil.dataset.on = 'true';
      await veil.animate(
        [{ clipPath: 'inset(50% 0 50% 0)' }, { clipPath: 'inset(0% 0 0% 0)' }],
        { duration: 340, easing: SHUTTER_EASE, fill: 'forwards' },
      ).finished;
      lenis.scrollTo(target, { offset: 0, immediate: true, force: true });
      arrive(id, target);
      // One beat for the destination to lay out and paint before it is shown.
      await new Promise((resolve) => setTimeout(resolve, 110));
      await veil.animate(
        [{ clipPath: 'inset(0% 0 0% 0)' }, { clipPath: 'inset(0% 0 100% 0)' }],
        { duration: 480, easing: SHUTTER_EASE, fill: 'forwards' },
      ).finished;
      veil.dataset.on = 'false';
      jumping = false;
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as Element | null)?.closest?.('a[href^="#"]');
      if (!(anchor instanceof HTMLAnchorElement)) return;

      const id = decodeURIComponent(anchor.hash.slice(1));
      const target = id ? document.getElementById(id) : null;
      if (!target) return;

      event.preventDefault();
      if (jumping) return;

      const fromHeader = anchor.closest('.site-header') !== null;
      const far = Math.abs(target.getBoundingClientRect().top) > window.innerHeight * 1.5;
      if (fromHeader && far) {
        void shutterJump(id, target, anchor.dataset.jumpLabel ?? anchor.textContent?.trim() ?? '');
        return;
      }

      lenis.scrollTo(target, {
        offset: 0,
        duration: 1.1,
        onComplete: () => arrive(id, target),
      });
    };

    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('click', onClick);
      veil.remove();
      lenis.destroy();
    };
  }, [reduceMotion]);

  return children;
}

function ScrollWord({
  word,
  progress,
  start,
  end,
}: {
  word: string;
  progress: MotionValue<number>;
  start: number;
  end: number;
}) {
  const opacity = useTransform(progress, [start, end], [0.16, 1]);
  const y = useTransform(progress, [start, end], ['0.3em', '0em']);
  return (
    <motion.span className="scroll-word" style={{ opacity, y }}>
      {word}&nbsp;
    </motion.span>
  );
}

/**
 * Narrative copy that resolves word by word with scroll position. Kept because
 * it earns its place: the text is the content, and the effect paces reading
 * rather than decorating it. Under Reduced Motion the words render at full
 * opacity immediately — the paragraph is simply a paragraph.
 */
export function ScrollWords({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 0.88', 'end 0.42'],
  });
  const words = text.split(' ');

  if (reduceMotion) {
    return (
      <p ref={ref} className={`scroll-words ${className}`}>
        {text}
      </p>
    );
  }

  return (
    <p ref={ref} className={`scroll-words ${className}`}>
      {words.map((word, index) => {
        const start = index / Math.max(words.length, 1);
        return (
          <ScrollWord
            key={`${word}-${index}`}
            word={word}
            progress={scrollYProgress}
            start={start}
            end={Math.min(start + 0.12, 1)}
          />
        );
      })}
    </p>
  );
}

export function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 42 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.85, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function MagneticLink({
  children,
  href,
  className = '',
  target,
}: {
  children: ReactNode;
  href: string;
  className?: string;
  target?: string;
}) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 260, damping: 19, mass: 0.5 });
  const y = useSpring(my, { stiffness: 260, damping: 19, mass: 0.5 });
  const reduceMotion = useReducedMotion();

  const move = (event: PointerEvent<HTMLAnchorElement>) => {
    if (reduceMotion || event.pointerType === 'touch') return;
    const rect = event.currentTarget.getBoundingClientRect();
    mx.set((event.clientX - rect.left - rect.width / 2) * 0.18);
    my.set((event.clientY - rect.top - rect.height / 2) * 0.18);
  };

  const reset = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <motion.a
      href={href}
      target={target}
      rel={target ? 'noopener noreferrer' : undefined}
      className={className}
      style={{ x, y }}
      onPointerMove={move}
      onPointerLeave={reset}
    >
      {children}
    </motion.a>
  );
}
