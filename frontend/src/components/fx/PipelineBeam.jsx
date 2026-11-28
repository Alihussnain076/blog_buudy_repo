import { cn } from "../ui/cn.js";
import { STEPS } from "../ui/Misc.jsx";

const PAST = ["In Review", "Approved", "Scheduled", "Publishing", "Published", "Update Pending", "Updating"];
// A faint "evidence graph" behind the large variant (fixed points so it never jumps)
const GRAPH = [[30, 30], [110, 160], [190, 40], [270, 175], [350, 25], [430, 165], [510, 45], [570, 150], [70, 95], [310, 100], [470, 100]];
const EDGES = [[0, 8], [8, 1], [8, 2], [2, 9], [9, 3], [9, 4], [4, 10], [10, 5], [10, 6], [6, 7], [3, 5], [1, 3]];

/**
 * Live pipeline: research > embed > write > verify > SEO > review. Driven by the REAL job status (no timers).
 * Done nodes show a check, the active node pulses and a light beam travels along its outgoing line.
 * @param {{ status: string, size?: 'sm'|'lg', className?: string }} props
 */
export function PipelineBeam({ status, size = "sm", className }) {
  const idx = STEPS.findIndex(([s]) => s === status);
  const allDone = PAST.includes(status);
  const lg = size === "lg";
  const H = lg ? 200 : 88;
  const cy = lg ? 100 : 34;
  const nodeX = (i) => 50 + i * 100;
  const stateOf = (i) => (allDone || i < idx ? "done" : i === idx ? "active" : "todo");
  const current = allDone ? STEPS.length : Math.max(idx + 1, 0);

  return (
    <svg viewBox={`0 0 600 ${H}`} role="img" aria-label={`Pipeline progress: ${current} of ${STEPS.length} steps`} className={cn("w-full overflow-visible", className)}>
      <defs>
        <linearGradient id={`beam-${size}`} x1="0" x2="1">
          <stop offset="0" stopColor="#22d3ee" /><stop offset="1" stopColor="#a855f7" />
        </linearGradient>
      </defs>

      {lg && (
        <g className="fx-loop animate-float-slow opacity-35" aria-hidden="true">
          {EDGES.map(([a, b], i) => <line key={i} x1={GRAPH[a][0]} y1={GRAPH[a][1]} x2={GRAPH[b][0]} y2={GRAPH[b][1]} className="stroke-line-strong" strokeWidth="1" />)}
          {GRAPH.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 4 : 2.5} className={i % 4 === 0 ? "fill-accent" : "fill-line-strong"} />)}
        </g>
      )}

      {/* connecting lines */}
      {STEPS.slice(0, -1).map((_, i) => {
        const x1 = nodeX(i) + 18, x2 = nodeX(i + 1) - 18;
        const st = stateOf(i);
        return (
          <g key={i}>
            <line x1={x1} y1={cy} x2={x2} y2={cy} strokeWidth="3" strokeLinecap="round" className={st === "done" ? "stroke-success-fill" : "stroke-line-strong"} />
            {st === "active" && (
              <line x1={x1} y1={cy} x2={x2} y2={cy} strokeWidth="4" strokeLinecap="round" stroke={`url(#beam-${size})`} strokeDasharray="26 200" className="fx-loop animate-beam" style={{ filter: "drop-shadow(0 0 5px #a855f7)" }} />
            )}
          </g>
        );
      })}

      {/* nodes */}
      {STEPS.map(([, label], i) => {
        const st = stateOf(i);
        const x = nodeX(i);
        return (
          <g key={label}>
            {st === "active" && <circle cx={x} cy={cy} r="16" className="fx-loop animate-pulse-ring fill-accent" style={{ transformBox: "fill-box", transformOrigin: "center" }} />}
            <circle cx={x} cy={cy} r="16" strokeWidth="2.5" className={cn(st === "done" ? "fill-success-fill stroke-success-fill" : st === "active" ? "fill-accent stroke-accent-text" : "fill-surface-2 stroke-line-strong")} />
            {st === "done" ? (
              <path d={`M${x - 6} ${cy} l4.5 4.5 l8 -9`} fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="stroke-white" />
            ) : (
              <text x={x} y={cy + 4.5} textAnchor="middle" fontSize="13" fontWeight="600" className={st === "active" ? "fill-white" : "fill-subtle"}>{i + 1}</text>
            )}
            <text x={x} y={cy + 38} textAnchor="middle" fontSize="13" fontWeight={st === "active" ? 700 : 500} className={st === "todo" ? "fill-subtle" : "fill-fg"}>{label}</text>
          </g>
        );
      })}
    </svg>
  );
}
