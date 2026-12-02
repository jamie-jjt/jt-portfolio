/**
 * SkillRack — the toolkit section's stage: the 3D rack plus everything that
 * has to be real DOM (the focus panel, keyboard handling, an accessible list).
 *
 * The 3D scene is lazy, loaded when the section gets near and only animated
 * while it is on screen. Every tool is also a real button in a visually
 * hidden list, so keyboard and screen-reader users get the same "open a tool"
 * action without the canvas.
 *
 * The panel's text and live visual come from rackTools.ts, keyed by tool name.
 */
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { dur, ease } from './kinetics';
import type { RackTool } from './SkillRackScene';
import { RackVisual } from './RackVisual';
import { rackTools } from './rackTools';

const SkillRackScene = lazy(() => import('./SkillRackScene'));

type Group = { category: string; items: readonly string[] };

export function SkillRack({
  groups,
  active,
  onActive,
}: {
  groups: readonly Group[];
  active: number;
  onActive: (index: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const near = useInView(ref, { margin: '900px 0px 900px 0px', once: true });
  const live = useInView(ref, { margin: '80px 0px 80px 0px' });
  const [pageVisible, setPageVisible] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  useEffect(() => {
    const onChange = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  const tools = useMemo<RackTool[]>(() => {
    const list: RackTool[] = [];
    groups.forEach((group, column) =>
      group.items.forEach((name, row) => list.push({ name, column, row, index: list.length })),
    );
    return list;
  }, [groups]);

  const labels = useMemo(() => groups.map((g) => g.category), [groups]);

  const select = useCallback(
    (index: number | null) => {
      setSelected(index);
      if (index !== null && tools[index].column !== active) onActive(tools[index].column);
    },
    [tools, active, onActive],
  );

  // Switching group from the tabs puts the module back.
  const lastActive = useRef(active);
  useEffect(() => {
    if (lastActive.current !== active && selected !== null && tools[selected].column !== active) {
      setSelected(null);
    }
    lastActive.current = active;
  }, [active, selected, tools]);

  // Esc returns the module; arrows step through the tools while one is out.
  useEffect(() => {
    if (selected === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') select(null);
      else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        select((selected + 1) % tools.length);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        select((selected - 1 + tools.length) % tools.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, select, tools.length]);

  const tool = selected !== null ? tools[selected] : null;
  const hoverTool = hovered !== null && selected === null ? tools[hovered] : null;
  const info = tool ? rackTools[tool.name] : undefined;

  return (
    <div
      className="rack-stage"
      ref={ref}
      data-live={live && pageVisible ? 'true' : 'false'}
      data-focus={tool ? 'true' : 'false'}
      data-hover={hoverTool ? 'true' : 'false'}
    >
      {/* Backdrop: a receding floor grid, a back wall of rails and a slow scan. */}
      <div className="rack-bg" aria-hidden="true">
        <div className="rack-wall" />
        <div className="rack-floor" />
        <div className="rack-scan" />
      </div>

      <div className="rack-canvas">
        {near && (
          <Suspense fallback={null}>
            <SkillRackScene
              tools={tools}
              columns={groups.length}
              labels={labels}
              activeColumn={active}
              selected={selected}
              onSelect={select}
              onHover={setHovered}
              still={reduceMotion}
              active={live && pageVisible}
            />
          </Suspense>
        )}
      </div>

      {/* Reading line under the rack: what is under the pointer, or the hint. */}
      <p className="rack-readout" aria-hidden="true">
        <span>Fig. 06 — tool rack</span>
        <strong>
          {hoverTool
            ? `${groups[hoverTool.column].category} / ${String(hoverTool.row + 1).padStart(2, '0')} — ${hoverTool.name}`
            : `${groups[active].category} · ${groups[active].items.length} modules · select one to pull it out`}
        </strong>
      </p>

      <AnimatePresence>
        {tool && (
          <motion.aside
            key="panel"
            className="rack-panel"
            aria-live="polite"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 28 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 18 }}
            transition={{ duration: dur.base, ease: ease.settle, delay: reduceMotion ? 0 : 0.34 }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={tool.index}
                className="rack-panel-body"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: dur.micro }}
              >
                <span className="rack-panel-index">
                  {groups[tool.column].category} / {String(tool.row + 1).padStart(2, '0')}
                </span>
                <h3>{tool.name}</h3>

                {info && (
                  <dl className="rack-panel-facts">
                    <div>
                      <dt>What it is</dt>
                      <dd>{info.what}</dd>
                    </div>
                    <div>
                      <dt>How I use it</dt>
                      <dd>{info.use}</dd>
                    </div>
                  </dl>
                )}

                {info && (
                  <figure className="rack-visual">
                    <div className="rack-visual-frame">
                      <RackVisual spec={info.visual} still={reduceMotion} />
                    </div>
                    <figcaption>
                      Fig. 06.{String(tool.index + 1).padStart(2, '0')} — {info.visual.kind}
                    </figcaption>
                  </figure>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="rack-panel-nav">
              <button type="button" onClick={() => select((tool.index - 1 + tools.length) % tools.length)}>
                ← Prev
              </button>
              <button type="button" data-cursor="Back" onClick={() => select(null)}>
                Back to rack
              </button>
              <button type="button" onClick={() => select((tool.index + 1) % tools.length)}>
                Next →
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* The same action without the canvas. */}
      <ul className="sr-only" aria-label={`${groups[active].category} tools`}>
        {tools
          .filter((t) => t.column === active)
          .map((t) => (
            <li key={t.name}>
              <button type="button" aria-pressed={selected === t.index} onClick={() => select(t.index)}>
                {t.name}
              </button>
            </li>
          ))}
      </ul>
    </div>
  );
}
