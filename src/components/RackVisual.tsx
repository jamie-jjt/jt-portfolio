/**
 * RackVisual — the small live diagram in the tool rack's focus panel.
 *
 * Plain SVG with SMIL animation: no extra library, no per-frame JS, and the
 * browser stops it with the rest of the page when the tab is hidden. With
 * `still` the animation elements are not rendered and the final state shows.
 */
import type { ReactNode } from 'react';
import type { RackVisualSpec } from './rackTools';

const W = 320;
const H = 120;

function Anim({ still, children }: { still: boolean; children: ReactNode }) {
  return still ? null : <>{children}</>;
}

function Flow({ nodes, loop, still }: { nodes: string[]; loop?: boolean; still: boolean }) {
  const n = nodes.length;
  const bw = n > 3 ? 60 : 72;
  const xs = nodes.map((_, i) => 14 + bw / 2 + (i * (W - 28 - bw)) / (n - 1));
  const y = loop ? 46 : 58;
  const path = loop
    ? `M${xs[0]},${y} L${xs[n - 1]},${y} L${xs[n - 1]},${y + 44} L${xs[0]},${y + 44} Z`
    : `M${xs[0]},${y} L${xs[n - 1]},${y}`;
  const dur = loop ? 4.2 : 2.4;
  return (
    <>
      <path className="rv-wire" d={path} />
      {nodes.map((label, i) => (
        <g key={label} transform={`translate(${xs[i]},${y})`}>
          <rect className={i === n - 1 ? 'rv-node rv-node-end' : 'rv-node'} x={-bw / 2} y={-14} width={bw} height={28} />
          <text className="rv-text" y={3}>{label}</text>
          <Anim still={still}>
            <rect className="rv-hit" x={-bw / 2} y={-14} width={bw} height={28} opacity={0}>
              <animate
                attributeName="opacity"
                values="0;.9;0"
                keyTimes="0;.12;1"
                dur={`${dur}s`}
                begin={`${(loop ? i / n : i / (n - 1)) * dur * (loop ? 1 : 0.8)}s`}
                repeatCount="indefinite"
              />
            </rect>
          </Anim>
        </g>
      ))}
      {loop && <text className="rv-cap" x={W / 2} y={y + 40}>approve · repeat</text>}
      <Anim still={still}>
        {[0, 0.5].map((offset) => (
          <circle key={offset} className="rv-packet" r={3}>
            <animateMotion path={path} dur={`${dur}s`} begin={`${offset * dur}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </Anim>
    </>
  );
}

function Storage({ label, tiers, still }: { label: string; tiers: string[]; still: boolean }) {
  const cols = 12;
  return (
    <>
      {tiers.map((tier, row) => {
        const y = 16 + row * 30;
        return (
          <g key={tier}>
            <text className="rv-text rv-left" x={14} y={y + 13}>{tier}</text>
            {Array.from({ length: cols }, (_, c) => {
              const filled = c < cols - row * 3 - 2;
              return (
                <rect
                  key={c}
                  className={filled ? 'rv-block' : 'rv-block rv-block-empty'}
                  x={104 + c * 17}
                  y={y + 2}
                  width={13}
                  height={16}
                >
                  {filled && !still && (
                    <animate
                      attributeName="opacity"
                      values="0;1;1;0"
                      keyTimes="0;.1;.85;1"
                      dur="4s"
                      begin={`${(c * 0.12 + row * 0.3).toFixed(2)}s`}
                      repeatCount="indefinite"
                    />
                  )}
                </rect>
              );
            })}
          </g>
        );
      })}
      <text className="rv-cap" x={W / 2} y={H - 6}>{label}</text>
    </>
  );
}

function Compute({ label, cells, still }: { label: string; cells: number; still: boolean }) {
  const cols = 10;
  const rows = Math.ceil(cells / cols);
  return (
    <>
      {Array.from({ length: cells }, (_, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        // A load wave rolls across; instances light up as it passes.
        const begin = ((c * 0.16 + r * 0.22) % 2.4).toFixed(2);
        return (
          <rect key={i} className="rv-cell" x={22 + c * 28} y={14 + r * 26} width={20} height={18}>
            <Anim still={still}>
              <animate attributeName="fill-opacity" values=".08;.85;.08" dur="2.4s" begin={`${begin}s`} repeatCount="indefinite" />
            </Anim>
          </rect>
        );
      })}
      <text className="rv-cap" x={W / 2} y={14 + rows * 26 + 14}>{label}</text>
    </>
  );
}

function Chart({ mode, label, values, still }: { mode: 'bars' | 'line' | 'scatter'; label: string; values?: number[]; still: boolean }) {
  const base = 96;
  if (mode === 'bars') {
    const v = values ?? [0.4, 0.6, 0.5, 0.8];
    const bw = 30;
    const gap = (W - 40 - v.length * bw) / (v.length - 1);
    return (
      <>
        <line className="rv-axis" x1={14} x2={W - 14} y1={base} y2={base} />
        {v.map((h, i) => {
          const height = h * 76;
          const x = 20 + i * (bw + gap);
          return (
            <rect key={i} className={i === v.indexOf(Math.max(...v)) ? 'rv-bar rv-bar-pop' : 'rv-bar'} x={x} y={base - height} width={bw} height={height}>
              <Anim still={still}>
                <animate attributeName="height" values={`0;${height};${height}`} keyTimes="0;.3;1" dur="3.6s" begin={`${i * 0.12}s`} repeatCount="indefinite" />
                <animate attributeName="y" values={`${base};${base - height};${base - height}`} keyTimes="0;.3;1" dur="3.6s" begin={`${i * 0.12}s`} repeatCount="indefinite" />
              </Anim>
            </rect>
          );
        })}
        <text className="rv-cap" x={W / 2} y={H - 8}>{label}</text>
      </>
    );
  }
  if (mode === 'line') {
    const pts = [0.3, 0.42, 0.36, 0.58, 0.52, 0.7, 0.66, 0.84];
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${18 + (i * (W - 36)) / (pts.length - 1)},${base - p * 76}`).join(' ');
    const last = pts[pts.length - 1];
    return (
      <>
        <line className="rv-axis" x1={14} x2={W - 14} y1={base} y2={base} />
        {[0.33, 0.66].map((g) => (
          <line key={g} className="rv-grid" x1={14} x2={W - 14} y1={base - g * 76} y2={base - g * 76} />
        ))}
        <path className="rv-trend" d={d} pathLength={1} strokeDasharray="1" strokeDashoffset={0}>
          <Anim still={still}>
            <animate attributeName="stroke-dashoffset" values="1;0;0" keyTimes="0;.55;1" dur="4s" repeatCount="indefinite" />
          </Anim>
        </path>
        <circle className="rv-packet" cx={W - 18} cy={base - last * 76} r={3.5} />
        <text className="rv-cap" x={W / 2} y={H - 8}>{label}</text>
      </>
    );
  }
  // scatter: normal transactions, one flagged outlier.
  const dots = Array.from({ length: 34 }, (_, i) => {
    const a = Math.sin(i * 12.9898) * 43758.5453;
    const b = Math.sin(i * 78.233) * 12345.678;
    return [40 + (a - Math.floor(a)) * 170, 30 + (b - Math.floor(b)) * 60] as const;
  });
  const flag = [262, 30] as const;
  return (
    <>
      <line className="rv-axis" x1={14} x2={W - 14} y1={base} y2={base} />
      {dots.map(([x, y], i) => (
        <circle key={i} className="rv-dot" cx={x} cy={y} r={2.4} />
      ))}
      <circle className="rv-dot rv-dot-flag" cx={flag[0]} cy={flag[1]} r={3.5} />
      <circle className="rv-ring" cx={flag[0]} cy={flag[1]} r={10}>
        <Anim still={still}>
          <animate attributeName="r" values="4;16" dur="1.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0" dur="1.6s" repeatCount="indefinite" />
        </Anim>
      </circle>
      <text className="rv-text rv-pop-text" x={flag[0]} y={flag[1] + 26}>flagged</text>
      <text className="rv-cap" x={W / 2} y={H - 8}>{label}</text>
    </>
  );
}

function Code({ lines, still }: { lines: string[]; still: boolean }) {
  const per = 0.7;
  const total = lines.length * per + 2;
  return (
    <>
      {lines.map((line, i) => {
        const y = 24 + i * 22;
        const start = (i * per) / total;
        const shown = (start + 0.06).toFixed(3);
        return (
          <g key={i}>
            <text className="rv-ln" x={14} y={y}>{String(i + 1).padStart(2, '0')}</text>
            <text className="rv-code" x={38} y={y}>
              {line}
              <Anim still={still}>
                <animate
                  attributeName="opacity"
                  values="0;0;1;1;0"
                  keyTimes={`0;${start.toFixed(3)};${shown};.94;1`}
                  dur={`${total}s`}
                  repeatCount="indefinite"
                />
              </Anim>
            </text>
          </g>
        );
      })}
      <rect className="rv-packet" x={38} y={24 + lines.length * 22 - 10} width={6} height={12}>
        <Anim still={still}>
          <animate attributeName="opacity" values="1;0" dur="0.9s" calcMode="discrete" repeatCount="indefinite" />
        </Anim>
      </rect>
    </>
  );
}

function Agent({ prompt, steps, still }: { prompt: string; steps: string[]; still: boolean }) {
  const dur = 4.5;
  return (
    <>
      <rect className="rv-node" x={14} y={10} width={W - 28} height={24} />
      <text className="rv-code rv-left" x={24} y={26}>{`> ${prompt}`}</text>
      {steps.map((step, i) => {
        const y = 52 + i * 22;
        const at = (0.15 + i * 0.22).toFixed(2);
        return (
          <g key={step} opacity={still ? 1 : 0}>
            <Anim still={still}>
              <animate attributeName="opacity" values="0;0;1;1;0" keyTimes={`0;${at};${(Number(at) + 0.05).toFixed(2)};.92;1`} dur={`${dur}s`} repeatCount="indefinite" />
            </Anim>
            <rect className={i === steps.length - 1 ? 'rv-check rv-check-pop' : 'rv-check'} x={24} y={y - 9} width={10} height={10} />
            <text className="rv-text rv-left" x={44} y={y}>{step}</text>
          </g>
        );
      })}
    </>
  );
}

export function RackVisual({ spec, still }: { spec: RackVisualSpec; still: boolean }) {
  let body: ReactNode;
  switch (spec.kind) {
    case 'flow': body = <Flow nodes={spec.nodes} loop={spec.loop} still={still} />; break;
    case 'storage': body = <Storage label={spec.label} tiers={spec.tiers} still={still} />; break;
    case 'compute': body = <Compute label={spec.label} cells={spec.cells} still={still} />; break;
    case 'chart': body = <Chart mode={spec.mode} label={spec.label} values={spec.values} still={still} />; break;
    case 'code': body = <Code lines={spec.lines} still={still} />; break;
    case 'agent': body = <Agent prompt={spec.prompt} steps={spec.steps} still={still} />; break;
  }
  return (
    <svg className="rack-visual-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-hidden="true">
      {body}
    </svg>
  );
}
