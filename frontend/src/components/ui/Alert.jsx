import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { cn } from "./cn.js";

const tones = {
  error: ["border-danger-line bg-danger-soft text-danger", CircleAlert],
  warn: ["border-warning-line bg-warning-soft text-warning", TriangleAlert],
  info: ["border-info-line bg-info-soft text-info", Info],
  ok: ["border-success-line bg-success-soft text-success", CircleCheck],
};

/**
 * Inline message banner.
 * @param {{ tone?: 'error'|'warn'|'info'|'ok', className?: string, children: import('react').ReactNode }} props
 */
export function Alert({ tone = "info", className, children }) {
  const [style, Icon] = tones[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex gap-2.5 rounded-md border px-3 py-2.5 text-13", style, className)}>
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-current/15" aria-hidden="true"><Icon className="size-3.5" strokeWidth={2.2} /></span>
      <div className="min-w-0 flex-1 text-fg [&_a]:text-accent-text [&_a]:underline">{children}</div>
    </div>
  );
}
