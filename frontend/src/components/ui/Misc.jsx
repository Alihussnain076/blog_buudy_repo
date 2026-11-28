import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useEffects } from "../../hooks/useEffects.jsx";
import { cn } from "./cn.js";

/** Loading placeholder with a light shimmer sweep (static with reduced effects). @param {{ className?: string }} props */
export function Skeleton({ className }) {
  return <div className={cn("fx-skeleton rounded-md bg-surface-3", className)} aria-hidden="true" />;
}

/** Skeleton block for a whole page while data loads. */
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-80 max-w-full" />
      <div className="grid gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}
      </div>
      <Skeleton className="h-48" />
    </div>
  );
}

/**
 * Empty state with a small illustration and one clear action.
 * @param {{ title: string, children?: import('react').ReactNode, action?: import('react').ReactNode }} props
 */
export function EmptyState({ title, children, action, className }) {
  return (
    <div className={cn("flex flex-col items-center px-4 py-10 text-center", className)}>
      <svg width="96" height="80" viewBox="0 0 96 80" fill="none" aria-hidden="true" className="fx-loop mb-4 animate-float">
        <rect x="14" y="14" width="52" height="58" rx="8" className="fill-surface-2 stroke-line-strong" strokeWidth="1.5" />
        <rect x="26" y="28" width="28" height="4" rx="2" className="fill-line-strong" />
        <rect x="26" y="38" width="20" height="4" rx="2" className="fill-line" />
        <rect x="26" y="48" width="24" height="4" rx="2" className="fill-line" />
        <circle cx="68" cy="26" r="14" className="fx-loop animate-pulse-ring fill-accent" style={{ transformBox: "fill-box", transformOrigin: "center" }} opacity="0.25" />
        <circle cx="68" cy="26" r="14" className="fill-accent-soft stroke-accent-line" strokeWidth="1.5" />
        <path d="M68 19v14M61 26h14" className="stroke-accent-text" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <h3 className="text-base font-semibold text-fg">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** SEO score ring: fills with a glow on mount (colour plus the number, never colour alone). @param {{ score: number, size?: number }} props */
export function ScoreRing({ score, size = 88 }) {
  const { level } = useEffects();
  const [v, setV] = useState(level === "full" ? 0 : score);
  useEffect(() => {
    if (level !== "full") { setV(score); return; }
    const id = requestAnimationFrame(() => setV(score));
    return () => cancelAnimationFrame(id);
  }, [score, level]);
  const r = 38, c = 2 * Math.PI * r;
  const tone = score >= 80 ? "text-success" : score >= 60 ? "text-warning" : "text-danger";
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`SEO score ${score} of 100`} className="shrink-0 overflow-visible">
      <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" className="stroke-surface-3" />
      <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} transform="rotate(-90 50 50)" className={cn("stroke-current transition-[stroke-dasharray] duration-[900ms] ease-enter", tone)} style={{ filter: "drop-shadow(0 0 5px currentColor)" }} />
      <text x="50" y="57" textAnchor="middle" fontSize="26" fontWeight="700" className="fill-fg">{score}</text>
    </svg>
  );
}

/** Pipeline steps (research to review). Same states as the SRS state machine. */
export const STEPS = [["Researching", "Research"], ["Indexing", "Embed"], ["Generating", "Write"], ["Verifying", "Verify"], ["SEO Analysis", "SEO"], ["In Review", "Review"]];

export function Stepper({ status }) {
  const idx = STEPS.findIndex(([s]) => s === status);
  const past = ["In Review", "Approved", "Scheduled", "Publishing", "Published", "Update Pending", "Updating"].includes(status);
  return (
    <ol className="mb-5 flex flex-wrap gap-1.5" aria-label="Progress">
      {STEPS.map(([s, label], i) => {
        const done = past || i < idx, active = !done && i === idx;
        return (
          <li key={s} aria-current={active ? "step" : undefined} className={cn("flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-13 font-medium", done ? "border-success-line bg-success-soft text-success" : active ? "border-info-line bg-info-soft text-info" : "border-line bg-surface-2 text-muted")}>
            <span className={cn("grid size-5 place-items-center rounded-full text-xs text-white", done ? "bg-success-fill" : active ? "bg-info" : "bg-subtle")}>
              {done ? <Check className="size-3" aria-hidden="true" /> : i + 1}
            </span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}

/** Entrance animation for list / grid items. Delay is capped so the whole effect stays under 300ms. */
export const stagger = (i) => ({ animationDelay: `${Math.min(i, 3) * 30}ms` });
