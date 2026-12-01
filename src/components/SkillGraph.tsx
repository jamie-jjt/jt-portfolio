/**
 * SkillGraph â€” an honest constellation.
 *
 * The old version positioned pills with hardcoded nth-of-type offsets and drew
 * a decorative polygon that connected nothing, so the "graph" was a lie that
 * fell apart at any width. Here the node positions are computed once, and the
 * connecting lines are generated from those same coordinates, so every line
 * actually joins the two things it appears to join.
 *
 * Below 760px the composition is redesigned rather than shrunk: a radial web of
 * floating pills is unreadable on a phone, so it becomes a spine-and-branch
 * list. Same data, same meaning, a layout that suits the viewport.
 */
import { useMemo, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { dur, ease, useMeasuredSize, usePlateDraw } from './kinetics';
import { Glyph } from './Glyph';

/**
 * A coordinate space, not a pixel size. Node positions are emitted as
 * percentages of this box, and the convergence vectors are converted with the
 * field's measured width and height separately, so CSS stays free to choose
 * the field's proportions. That matters: pinning an aspect ratio here reserved
 * roughly 860px of height for eight pills on a wide screen, which is precisely
 * the kind of reserved-but-unfilled space that reads as a void.
 */
const VIEW = { w: 1000, h: 460, cx: 500, cy: 230 };

type Node = { x: number; y: number };

/**
 * Two interleaved radii on one ring. Even spacing alone collides long labels;
 * alternating the radius opens a gap between neighbours without randomness,
 * so the layout is organic-looking but completely stable between renders.
 */
function radialLayout(count: number): Node[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI / 2 + (i / count) * Math.PI * 2 + 0.34;
    const pull = i % 2 === 0 ? 1 : 0.62;
    return {
      x: VIEW.cx + Math.cos(angle) * 368 * pull,
      y: VIEW.cy + Math.sin(angle) * 168 * pull,
    };
  });
}

export function SkillGraph({
  items,
  category,
  swapKey,
}: {
  items: readonly string[];
  category: string;
  swapKey: number;
}) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const webRef = useRef<SVGSVGElement>(null);
  const { width, height } = useMeasuredSize(fieldRef);
  const reduceMotion = useReducedMotion();

  // Width 0 means we have not measured yet; assume the richer layout so the
  // first paint is not the mobile one on desktop.
  const mode = width > 0 && width < 760 ? 'spine' : 'radial';
  const nodes = useMemo(() => radialLayout(items.length), [items.length]);

  usePlateDraw(webRef, { replayKey: `${swapKey}-${mode}`, delay: 240, step: 55, duration: 620 });

  const toPxX = (units: number) => (width ? (units / VIEW.w) * width : 0);
  const toPxY = (units: number) => (height ? (units / VIEW.h) * height : 0);

  const spokes = nodes
    .map((node) => `M${VIEW.cx} ${VIEW.cy}L${node.x.toFixed(1)} ${node.y.toFixed(1)}`)
    .join('');
  const chords = nodes
    .map((node, i) => {
      const next = nodes[(i + 1) % nodes.length];
      return `M${node.x.toFixed(1)} ${node.y.toFixed(1)}L${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
    })
    .join('');

  return (
    <div className="skill-field" data-mode={mode} ref={fieldRef}>
      <svg
        ref={webRef}
        className="skill-web"
        viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <path data-draw pathLength="1" className="skill-chord" d={chords} />
        <path data-draw pathLength="1" className="skill-spoke" d={spokes} />
      </svg>

      <div className="skill-hub" aria-hidden="true">
        <Glyph name="layers" size={30} active />
        <strong>{category}</strong>
        <span>{items.length} in rotation</span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.ul className="skill-nodes" key={swapKey}>
          {items.map((item, index) => {
            const node = nodes[index];
            // enter from the hub, leave outward past the node's own position
            const inward = { x: toPxX(VIEW.cx - node.x), y: toPxY(VIEW.cy - node.y) };
            const outward = {
              x: toPxX(node.x - VIEW.cx) * 0.34,
              y: toPxY(node.y - VIEW.cy) * 0.34,
            };
            const positioned = mode === 'radial';

            return (
              <motion.li
                key={item}
                className="skill-node"
                style={
                  positioned
                    ? { left: `${node.x / 10}%`, top: `${(node.y / VIEW.h) * 100}%` }
                    : undefined
                }
                initial={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.4, x: positioned ? inward.x : 0, y: positioned ? inward.y : 18 }
                }
                animate={
                  reduceMotion
                    ? { opacity: 1 }
                    : { opacity: 1, scale: 1, x: 0, y: 0 }
                }
                exit={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.45, x: positioned ? outward.x : 0, y: positioned ? outward.y : -14 }
                }
                transition={
                  reduceMotion
                    ? { duration: dur.micro, delay: index * 0.012 }
                    : {
                        duration: dur.base,
                        ease: ease.settle,
                        delay: index * 0.045,
                      }
                }
              >
                <i aria-hidden="true" />
                {item}
              </motion.li>
            );
          })}
        </motion.ul>
      </AnimatePresence>
    </div>
  );
}
