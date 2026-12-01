import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';

/**
 * Water cursor: a transparent ring locked to the pointer.
 *
 * Performance notes
 * - No spring and no React state: the latest pointer position is written to
 *   one transform, at most once per frame, inside a rAF that only runs while
 *   the pointer is actually moving.
 * - Hover state is resolved on `pointerover` (fires when the element under
 *   the pointer changes), not on every move.
 * - Click ripples are plain DOM rings animated on the compositor
 *   (transform + opacity only).
 *
 * Inside the hero, the water distortion itself lives in the shader
 * (HeroWater.tsx); this component only draws the ring.
 */

const INTERACTIVE =
  'a, button, [role="tab"], [role="button"], summary, label, select, input[type="checkbox"], input[type="radio"]';
const TEXT_FIELD = 'input:not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]';
const MAX_RIPPLES = 6;

export default function WaterCursor() {
  const reduceMotion = useReducedMotion();
  const ringRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const html = document.documentElement;
    const ring = ringRef.current;
    const layer = layerRef.current;
    if (!ring || !layer) return;

    html.classList.add('has-water-cursor');

    let x = 0;
    let y = 0;
    let raf = 0;
    let visible = false;

    const write = () => {
      raf = 0;
      ring.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      x = event.clientX;
      y = event.clientY;
      if (!visible) {
        visible = true;
        write(); // place it before showing, so it never slides in from 0,0
        ring.dataset.visible = 'true';
        return;
      }
      if (!raf) raf = requestAnimationFrame(write);
    };

    const onOver = (event: PointerEvent) => {
      const el = event.target instanceof Element ? event.target : null;
      const state = el?.closest(TEXT_FIELD) ? 'text' : el?.closest(INTERACTIVE) ? 'hot' : 'idle';
      if (ring.dataset.state !== state) ring.dataset.state = state;
    };

    const onLeave = () => {
      visible = false;
      ring.dataset.visible = 'false';
    };

    const onDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || event.button !== 0) return;
      ring.dataset.pressed = 'true';
      spawnRipple(event.clientX, event.clientY);
    };
    const onUp = () => {
      ring.dataset.pressed = 'false';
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
    html.addEventListener('mouseleave', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      html.classList.remove('has-water-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      html.removeEventListener('mouseleave', onLeave);
    };
  }, [reduceMotion]);

  return (
    <>
      <div className="water-layer" ref={layerRef} aria-hidden="true" />
      <div className="water-cursor" ref={ringRef} data-state="idle" data-visible="false" aria-hidden="true">
        <i className="water-cursor-ring" />
      </div>
    </>
  );
}
