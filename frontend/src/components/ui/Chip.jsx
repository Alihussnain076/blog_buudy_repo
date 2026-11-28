import { X } from "lucide-react";
import { cn } from "./cn.js";

/**
 * Chip. Static by default; pass `onClick` to make it a toggle (aria-pressed) and `onRemove` for a removable chip.
 * @param {{ selected?: boolean, onClick?: () => void, onRemove?: () => void, label?: string, className?: string, children: import('react').ReactNode }} props
 */
export function Chip({ selected = false, onClick, onRemove, label, className, children }) {
  const text = label || (typeof children === "string" ? children : "");
  const tone = selected ? "border-accent-line bg-accent-soft text-accent-text" : "border-line bg-surface text-muted";
  const shape = "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-13 font-medium";
  if (!onClick && !onRemove) {
    return <span className={cn(shape, "border-accent-line bg-accent-soft text-accent-text", className)}>{children}</span>;
  }
  return (
    <span className={cn(shape, "transition-[color,background-color,border-color] duration-150 ease-enter", tone, onClick && !selected && "hover:bg-surface-2 hover:text-fg", onRemove && "pr-1", className)}>
      {onClick ? (
        <button type="button" aria-pressed={selected} onClick={onClick} className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          {children}
        </button>
      ) : (
        children
      )}
      {onRemove && (
        <button type="button" aria-label={`Remove ${text}`} onClick={onRemove} className="grid size-5 place-items-center rounded-full hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-accent">
          <X className="size-3" aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
