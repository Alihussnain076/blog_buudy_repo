import { cn } from "./cn.js";

/**
 * Small loading spinner. Motion is removed under prefers-reduced-motion (a static ring remains).
 * @param {{ className?: string, label?: string }} props
 */
export function Spinner({ className, label }) {
  return (
    <span className="inline-flex items-center gap-2 text-muted" role={label ? "status" : undefined}>
      <svg className={cn("size-4 animate-spin motion-reduce:animate-none", className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" className="opacity-25" />
        <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
      {label}
    </span>
  );
}
