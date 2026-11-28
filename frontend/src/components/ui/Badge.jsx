import { cn } from "./cn.js";

const tones = {
  neutral: "bg-surface-2 text-muted border-line",
  accent: "bg-accent-soft text-accent-text border-accent-line",
  success: "bg-success-soft text-success border-success-line",
  warning: "bg-warning-soft text-warning border-warning-line",
  danger: "bg-danger-soft text-danger border-danger-line",
  info: "bg-info-soft text-info border-info-line",
};

/**
 * Soft tinted tag with a matching hairline border.
 * `pulse` is only for live / in-progress states.
 * @param {{ tone?: 'neutral'|'accent'|'success'|'warning'|'danger'|'info', dot?: boolean, pulse?: boolean, className?: string, children?: import('react').ReactNode }} props
 */
export function Badge({ tone = "neutral", dot, pulse, className, children }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap", tones[tone], className)}>
      {(dot || pulse) && (
        <span className="relative flex size-1.5" aria-hidden="true">
          {pulse && <span className="absolute inset-0 rounded-full bg-current opacity-60 animate-ping motion-reduce:hidden" />}
          <span className="relative size-1.5 rounded-full bg-current" />
        </span>
      )}
      {children}
    </span>
  );
}

const STATUS = {
  Draft: ["neutral"], Researching: ["info", true], Indexing: ["info", true], Generating: ["info", true], Verifying: ["info", true],
  "SEO Analysis": ["info", true], "In Review": ["warning"], Approved: ["success"], Scheduled: ["accent"], Publishing: ["info", true],
  Published: ["success"], "Update Pending": ["warning"], Updating: ["info", true], Failed: ["danger"], Archived: ["neutral"],
};

/** Post status badge. In-progress statuses get a pulsing dot (live), the rest a still dot. */
export function StatusBadge({ status, className }) {
  const [tone, live] = STATUS[status] || ["neutral"];
  return (
    <Badge tone={tone} dot pulse={!!live} className={className}>
      {status}
    </Badge>
  );
}
