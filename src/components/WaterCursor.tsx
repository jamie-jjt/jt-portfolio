import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';

/**
 * Water cursor: a transparent ring locked to the pointer, plus a focus
 * bracket that snaps onto whatever interactive thing it is over.
 *
 * States
 * - idle   — the ring.
 * - read   — over running text: the ring shrinks so it never covers words.
 * - locked — over a link, tab or button: four corner ticks leave the
 *            pointer and frame the element's box, with a short mono action
 *            label (Jump, Open ↗, Mail, View…) on the top-left tick. The
 *            language is the site's own: register marks on a plate.
 * - text   — over a text field: hidden, the native caret takes over.
 *
 * Labels name the action, never repeat the element's text. Override or
 * suppress per element with `data-cursor="Label"` / `data-cursor="none"`
 * (on the element or any ancestor).
 *
 * Performance notes
 * - No spring and no React state: the pointer position is written to one
 *   transform at most once per frame, only while the pointer is moving.
 * - Hover state is resolved on `pointerover` (fires when the element under
 *   the pointer changes), not on every move. Locking reads one
 *   getBoundingClientRect; while locked it is re-read only on scroll/resize,
 *   so brackets stay glued to moving targets (the Work track, sticky nav).
 * - Brackets move with transform transitions on the compositor.
 *
 * Inside the hero, the water distortion itself lives in HeroWater.tsx.
 */

const INTERACTIVE =
  'a, button, [role="tab"], [role="button"], summary, label, select, input[type="checkbox"], input[type="radio"], input[type="range"]';
const TEXT_FIELD =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, [contenteditable="true"]';
const READING = 'p, h1, h2, h3, h4, h5, blockquote, dd, figcaption';
const MAX_RIPPLES = 6;
const PAD = 6; // px between the element and its brackets
const TICK = 10; // corner tick size, matches the CSS
const MIN_BOX = 30; // tiny targets still get a readable frame
const MAX_AREA = 0.45; // targets larger than this share of the viewport keep the ring

function labelFor(target: Element): string | null {
  const override = target.closest('[data-cursor]')?.getAttribute('data-cursor');
  if (override === 'none') return null;
  if (override) return override;

  if (target.getAttribute('role') === 'tab') {
    return target.getAttribute('aria-selected') === 'true' ? 'Active' : 'View';
  }
  if (target instanceof HTMLAnchorElement) {
    const href = target.getAttribute('href') ?? '';
    if (href.startsWith('mailto:')) return 'Mail';
    if (href.startsWith('tel:')) return 'Call';
    if (target.hasAttribute('download')) return 'Download';
    if (href.startsWith('#')) return 'Jump';
    if (target.target === '_blank' || (target.host && target.host !== location.host)) return 'Open ↗';
    return 'Go';
  }
  if (target.hasAttribute('aria-expanded')) {
    return target.getAttribute('aria-expanded') === 'true' ? 'Close' : 'Open';
  }
  if (target.hasAttribute('aria-pressed')) {
    return target.getAttribute('aria-pressed') === 'true' ? 'On' : 'Toggle';
  }
  if (target.matches('input[type="range"]')) return 'Drag';
  return 'Select';
}

export default function WaterCursor() {
  const reduceMotion = useReducedMotion();
  const ringRef = useRef<HTMLDivElement>(null);
  const focusRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const html = document.documentElement;
    const ring = ringRef.current;
    const focus = focusRef.current;
    const layer = layerRef.current;
    if (!ring || !focus || !layer) return;

    const [tl, tr, bl, br] = Array.from(focus.querySelectorAll<HTMLElement>('i'));
    const label = focus.querySelector<HTMLElement>('span');
    if (!tl || !tr || !bl || !br || !label) return;

    html.classList.add('has-water-cursor');

    let x = 0;
    let y = 0;
    let raf = 0;
    let visible = false;
    let locked: Element | null = null;
    let measureRaf = 0;
    let trackTimer = 0;

    const write = () => {
      raf = 0;
      ring.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    /* ---- focus bracket ---- */
    const place = (l: number, t: number, r: number, b: number) => {
      tl.style.transform = `translate3d(${l}px, ${t}px, 0)`;
      tr.style.transform = `translate3d(${r - TICK}px, ${t}px, 0)`;
      bl.style.transform = `translate3d(${l}px, ${b - TICK}px, 0)`;
      br.style.transform = `translate3d(${r - TICK}px, ${b - TICK}px, 0)`;
      label.style.transform = `translate3d(${l}px, ${t - 15}px, 0)`;
    };

    const collapseToPointer = () => {
      const s = TICK - 1;
      place(x - s, y - s, x + s, y + s);
    };

    /** Frame the target. Returns false when it should not be framed. */
    const frame = (target: Element) => {
      if (!target.isConnected) return false;
      const box = target.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) return false;
      if ((box.width * box.height) / (innerWidth * innerHeight) > MAX_AREA) return false;
      let l = box.left - PAD;
      let t = box.top - PAD;
      let r = box.right + PAD;
      let b = box.bottom + PAD;
      if (r - l < MIN_BOX) {
        const c = (l + r) / 2;
        l = c - MIN_BOX / 2;
        r = c + MIN_BOX / 2;
      }
      if (b - t < MIN_BOX) {
        const c = (t + b) / 2;
        t = c - MIN_BOX / 2;
        b = c + MIN_BOX / 2;
      }
      place(l, t, r, b);
      return true;
    };

    const lock = (target: Element) => {
      if (locked === target) return;
      const wasLocked = locked !== null;
      if (!wasLocked) {
        // Start from the pointer with no transition, so the corners visibly
        // leave the cursor instead of flying in from their last target.
        focus.dataset.snap = 'true';
        collapseToPointer();
        void focus.offsetWidth;
        delete focus.dataset.snap;
      }
      if (!frame(target)) {
        unlock();
        ring.dataset.state = 'hot';
        return;
      }
      locked = target;
      const text = labelFor(target);
      label.textContent = text ?? '';
      focus.dataset.label = text ? 'true' : 'false';
      focus.dataset.on = 'true';
      ring.dataset.state = 'locked';
    };

    const unlock = () => {
      if (!locked) return;
      locked = null;
      collapseToPointer();
      focus.dataset.on = 'false';
    };

    // While locked, keep the frame on its target as the page scrolls. The
    // transition is suspended so it tracks rigidly instead of trailing.
    const track = () => {
      if (!locked || measureRaf) return;
      measureRaf = requestAnimationFrame(() => {
        measureRaf = 0;
        if (!locked) return;
        focus.dataset.snap = 'true';
        if (!frame(locked)) {
          delete focus.dataset.snap;
          unlock();
          ring.dataset.state = 'idle';
          return;
        }
        clearTimeout(trackTimer);
        trackTimer = window.setTimeout(() => delete focus.dataset.snap, 120);
      });
    };

    /* ---- pointer ---- */
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      x = event.clientX;
      y = event.clientY;
      if (!visible) {
        visible = true;
        write(); // place it before showing, so it never slides in from 0,0
        ring.dataset.visible = 'true';
        focus.dataset.visible = 'true';
        return;
      }
      if (!raf) raf = requestAnimationFrame(write);
      // Dragging a locked target (the Services builder nodes) moves it, so
      // keep the frame on it while the button is held.
      if (locked && event.buttons & 1) track();
    };

    const onOver = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const el = event.target instanceof Element ? event.target : null;
      if (!el || el.closest(TEXT_FIELD)) {
        unlock();
        ring.dataset.state = el ? 'text' : 'idle';
        return;
      }
      const target = el.closest(INTERACTIVE);
      if (target && target.closest('[data-cursor="none"]') === null) {
        lock(target);
        return;
      }
      unlock();
      const state = target ? 'hot' : el.closest(READING) ? 'read' : 'idle';
      if (ring.dataset.state !== state) ring.dataset.state = state;
    };

    const onLeave = () => {
      visible = false;
      unlock();
      ring.dataset.visible = 'false';
      focus.dataset.visible = 'false';
    };

    const onDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || event.button !== 0) return;
      ring.dataset.pressed = 'true';
      focus.dataset.pressed = 'true';
      spawnRipple(event.clientX, event.clientY);
    };
    const onUp = () => {
      ring.dataset.pressed = 'false';
      focus.dataset.pressed = 'false';
      // A click often changes the target's state (tab becomes active, menu
      // opens) or moves it, so re-read both a beat later.
      if (locked) {
        const target = locked;
        requestAnimationFrame(() => {
          if (locked !== target) return;
          const text = labelFor(target);
          label.textContent = text ?? '';
          focus.dataset.label = text ? 'true' : 'false';
          track();
        });
      }
    };

    const spawnRipple = (px: number, py: number) => {
      while (layer.childElementCount >= MAX_RIPPLES) layer.firstElementChild?.remove();
      [0, 0.1].forEach((delay, i) => {
        const size = 120 + i * 60;
        const node = document.createElement('div');
        node.className = 'water-ripple';
        node.style.cssText = `width:${size}px;height:${size}px;left:${px - size / 2}px;top:${py - size / 2}px`;
        layer.appendChild(node);
        animate(
          node,
          { transform: ['scale(0.2)', 'scale(1)'], opacity: [0.8, 0] },
          { duration: reduceMotion ? 0.3 : 0.9 + i * 0.15, delay, ease: [0.16, 1, 0.3, 1] },
        ).finished.then(
          () => node.remove(),
          () => node.remove(),
        );
      });
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('scroll', track, { passive: true });
    window.addEventListener('resize', track, { passive: true });
    html.addEventListener('mouseleave', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(measureRaf);
      clearTimeout(trackTimer);
      html.classList.remove('has-water-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('scroll', track);
      window.removeEventListener('resize', track);
      html.removeEventListener('mouseleave', onLeave);
    };
  }, [reduceMotion]);

  return (
    <>
      <div className="water-layer" ref={layerRef} aria-hidden="true" />
      <div className="water-focus" ref={focusRef} data-on="false" data-visible="false" aria-hidden="true">
        <i className="water-focus-tl" />
        <i className="water-focus-tr" />
        <i className="water-focus-bl" />
        <i className="water-focus-br" />
        <span className="water-focus-label" />
      </div>
      <div className="water-cursor" ref={ringRef} data-state="idle" data-visible="false" aria-hidden="true">
        <i className="water-cursor-ring" />
      </div>
    </>
  );
}
