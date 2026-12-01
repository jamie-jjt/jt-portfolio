import { useEffect, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { dur, ease } from './kinetics';

/**
 * Shared pieces for the "What I do" visuals.
 *
 * Motion rules for every visual in this section:
 *   1. Motion shows cause and effect (a line connecting, a packet arriving).
 *   2. Motion shows value (a figure counting, a bar resizing, a ring filling).
 *   3. Motion marks one completion moment, once.
 *   4. Content that swaps, crossfades or opens. It never just pops.
 *   Hover changes colour and outline only. Nothing follows the cursor.
 */

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

/** A figure that eases to its next value; settles instantly under reduced motion. */
export function CountUp({
  value,
  prefix = '',
  suffix = '',
  money = false,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  money?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) =>
    money ? usd.format(Math.round(v)) : `${prefix}${Math.round(v)}${suffix}`,
  );
  useEffect(() => {
    if (reduceMotion) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration: dur.slow, ease: ease.settle });
    return () => controls.stop();
  }, [value, reduceMotion, mv]);
  return <motion.span>{text}</motion.span>;
}

/** The common instrument frame: title, live status chip, optional hint, footnote. */
export function VizFrame({
  title,
  hint,
  chip,
  note,
  children,
}: {
  title: string;
  hint?: ReactNode;
  chip?: { text: string; done?: boolean };
  note?: string;
  children: ReactNode;
}) {
  return (
    <div className="viz">
      <div className="viz-head">
        <span className="viz-title">
          <i aria-hidden="true" />
          {title}
        </span>
        <span className="viz-head-end">
          {hint && <span className="viz-hint">{hint}</span>}
          {chip && (
            <span className="viz-chip" data-done={chip.done ? 'true' : 'false'}>
              {chip.text}
            </span>
          )}
        </span>
      </div>
      {children}
      {note && <span className="viz-note">{note}</span>}
    </div>
  );
}
