import { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { dur, ease } from './kinetics';
import { CountUp, VizFrame } from './ServiceKit';

/* ================================================================== */
/* Scope console — a short, typed discovery-to-scope script per service */
/* ================================================================== */

type ScriptLine = { kind: 'cmd' | 'note' | 'done'; text: string };

/** Illustrative scripts, in the same order as `services` in data.ts. */
const SCRIPTS: ScriptLine[][] = [
  [
    { kind: 'cmd', text: 'discovery --customer "public-sector agency"' },
    { kind: 'note', text: 'pain: legacy storage, three silos, slow reporting' },
    { kind: 'note', text: 'env: on-prem estate + AWS landing zone' },
    { kind: 'note', text: 'outcome: one searchable data platform' },
    { kind: 'done', text: 'scope agreed: 3 workstreams, phased delivery' },
  ],
];

const MARK: Record<ScriptLine['kind'], string> = { cmd: '$', note: '>', done: '✓' };

/**
 * Reveals the script one character at a time, with a beat between lines.
 * Reduced motion starts (and stays) fully revealed.
 */
function useTyped(lines: ScriptLine[], run: boolean, instant: boolean, nonce: number): number {
  const total = lines.reduce((sum, line) => sum + line.text.length, 0);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (instant || !run) return;
    let cancelled = false;
    let timer = 0;
    const ends = new Set<number>();
    lines.reduce((sum, line) => {
      ends.add(sum + line.text.length);
      return sum + line.text.length;
    }, 0);

    const tick = (next: number) => {
      if (cancelled) return;
      setCount(next);
      if (next >= total) return;
      timer = window.setTimeout(() => tick(next + 1), ends.has(next) ? 380 : 17);
    };
    setCount(0);
    timer = window.setTimeout(() => tick(1), 260);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [lines, run, instant, total, nonce]);

  return instant ? total : count;
}

export function ScopeConsole({ index }: { index: number }) {
  const lines = SCRIPTS[index] ?? SCRIPTS[0];
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const [nonce, setNonce] = useState(0);
  const typed = useTyped(lines, inView, reduceMotion, nonce);
  const total = lines.reduce((sum, line) => sum + line.text.length, 0);
  const finished = typed >= total;

  let remaining = typed;
  return (
    <VizFrame
      title="Discovery call"
      chip={{ text: finished ? 'Scope agreed' : 'In session', done: finished }}
      hint={
        !reduceMotion && finished ? (
          <button type="button" className="viz-link" onClick={() => setNonce((n) => n + 1)}>
            Replay
          </button>
        ) : undefined
      }
      note="Illustrative session."
    >
      <div className="scope" ref={ref}>
        <div className="scope-progress" aria-hidden="true">
          <i style={{ width: `${(typed / total) * 100}%` }} />
        </div>
        <p className="sr-only">{lines.map((line) => line.text).join('. ')}</p>
        <ol className="scope-body" aria-hidden="true">
          {lines.map((line, i) => {
            const shown = Math.max(0, Math.min(line.text.length, remaining));
            remaining -= line.text.length;
            const active = !finished && shown > 0 && shown < line.text.length;
            return (
              <li
                key={i}
                className={`scope-line scope-${line.kind}`}
                data-visible={shown > 0}
                data-complete={shown === line.text.length}
              >
                <span className="scope-mark">{MARK[line.kind]}</span>
                <span>
                  {line.text.slice(0, shown)}
                  {active && <span className="scope-caret" />}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </VizFrame>
  );
}

/* ================================================================== */
/* Builder — drop parts onto the hub, watch the sample estimate move   */
/* ================================================================== */

type BuilderNode = { id: string; label: string; cost: number; x: number; y: number };

const BUILDER_NODES: BuilderNode[] = [
  { id: 'ingest', label: 'Ingest', cost: 1200, x: 16, y: 24 },
  { id: 'store', label: 'Object store', cost: 2400, x: 16, y: 76 },
  { id: 'query', label: 'Analytics', cost: 3100, x: 84, y: 24 },
  { id: 'ai', label: 'AI / ML', cost: 4200, x: 84, y: 76 },
];

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function ServiceBuilder() {
  const nodes = BUILDER_NODES;
  const reduceMotion = useReducedMotion() ?? false;
  const hub = useRef<HTMLSpanElement>(null);
  const dragged = useRef(false);
  const [on, setOn] = useState<Set<string>>(() => new Set([nodes[0].id, nodes[2].id]));

  const target = nodes.reduce((sum, node) => sum + (on.has(node.id) ? node.cost : 0), 0);
  const complete = on.size === nodes.length;

  const set = (id: string, connected?: boolean) =>
    setOn((previous) => {
      const next = new Set(previous);
      const want = connected ?? !next.has(id);
      if (want) next.add(id);
      else next.delete(id);
      return next;
    });

  const nearHub = (clientX: number, clientY: number) => {
    const box = hub.current?.getBoundingClientRect();
    if (!box) return false;
    const pad = 36;
    return (
      clientX > box.left - pad &&
      clientX < box.right + pad &&
      clientY > box.top - pad &&
      clientY < box.bottom + pad
    );
  };

  return (
    <VizFrame
      title="Solution map"
      hint="Drag a part to the hub, or press it"
      chip={{ text: complete ? 'Full stack' : `${on.size} of ${nodes.length} parts`, done: complete }}
      note="Illustrative figures, not client pricing."
    >
      <div className="builder-stage">
        <svg className="builder-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {nodes.map((node) => (
            <g key={node.id}>
              <line x1="50" y1="50" x2={node.x} y2={node.y} className="builder-line-idle" />
              <motion.line
                x1="50"
                y1="50"
                x2={node.x}
                y2={node.y}
                className="builder-line-live"
                initial={false}
                animate={{ pathLength: on.has(node.id) ? 1 : 0, opacity: on.has(node.id) ? 1 : 0 }}
                transition={reduceMotion ? { duration: 0 } : { duration: dur.base, ease: ease.aperture }}
              />
            </g>
          ))}
        </svg>

        {/* A packet travels in once each time a part connects. */}
        {!reduceMotion &&
          nodes.map(
            (node) =>
              on.has(node.id) && (
                <motion.i
                  key={`packet-${node.id}`}
                  className="builder-packet"
                  aria-hidden="true"
                  initial={{ left: `${node.x}%`, top: `${node.y}%`, opacity: 1 }}
                  animate={{ left: '50%', top: '50%', opacity: [1, 1, 0] }}
                  transition={{ duration: dur.slow, ease: ease.aperture }}
                />
              ),
          )}

        <span className="builder-hub" ref={hub} data-full={complete}>
          <small>Solution</small>
          <strong>
            {on.size}/{nodes.length}
          </strong>
        </span>

        {nodes.map((node, i) => {
          const live = on.has(node.id);
          return (
            <motion.button
              key={node.id}
              type="button"
              className="builder-node"
              data-cursor="Drag"
              data-on={live}
              aria-pressed={live}
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
              drag={!reduceMotion}
              dragSnapToOrigin
              dragElastic={0.5}
              dragMomentum={false}
              whileDrag={{ scale: 1.05, zIndex: 3 }}
              onPointerDown={() => {
                dragged.current = false;
              }}
              onDragStart={() => {
                dragged.current = true;
              }}
              onDragEnd={(event) => {
                const point = event as PointerEvent;
                if (nearHub(point.clientX, point.clientY)) set(node.id, true);
              }}
              onClick={() => {
                if (dragged.current) {
                  dragged.current = false;
                  return;
                }
                set(node.id);
              }}
            >
              <small>{String(i + 1).padStart(2, '0')}</small>
              <strong>{node.label}</strong>
              <span>{money.format(node.cost)}</span>
            </motion.button>
          );
        })}
      </div>

      <div className="builder-total">
        <span>Sample run cost / month</span>
        <strong>
          <CountUp value={target} money />
        </strong>
      </div>
    </VizFrame>
  );
}
