import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

/**
 * The join between two sections whose tone flips (light to dark or back).
 *
 * Placed between the two sections, it paints two side gutters plus rounded
 * inner corners in the colour of the section above, over the top of the
 * section below. The incoming section therefore reads as a sheet rising into
 * view, and as its top edge climbs the screen the gutters slide out until it
 * runs full bleed. Scroll position is the only input. Transforms only, so it
 * stays on the compositor. Under Reduced Motion it renders nothing and the
 * sections meet on a plain edge.
 */
export function Seam({ behind }: { behind: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.32'] });
  const left = useTransform(scrollYProgress, [0, 1], ['0%', '-100%']);
  const right = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  if (still) return null;

  return (
    <div ref={ref} className="seam" aria-hidden="true" style={{ ['--seam-behind' as string]: behind }}>
      <motion.i className="seam-side" data-side="left" style={{ x: left }} />
      <motion.i className="seam-side" data-side="right" style={{ x: right }} />
    </div>
  );
}
