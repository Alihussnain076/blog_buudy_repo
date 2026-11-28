import { cn } from "./cn.js";

/**
 * CSS tooltip shown on hover and on keyboard focus (used by the collapsed sidebar).
 * The wrapped control must have its own accessible name (aria-label); the tooltip is a visual hint.
 * @param {{ label: string, disabled?: boolean, side?: 'right'|'top', children: import('react').ReactNode, className?: string }} props
 */
export function Tooltip({ label, disabled, side = "right", children, className }) {
  if (disabled) return children;
  return (
    <span className={cn("group/tip relative flex", className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute z-50 rounded-md bg-fg px-2 py-1 text-xs font-medium whitespace-nowrap text-canvas opacity-0 shadow-2",
          "transition-opacity duration-150 ease-enter group-hover/tip:opacity-100 group-focus-within/tip:opacity-100",
          side === "right" ? "left-full top-1/2 ml-2 -translate-y-1/2" : "bottom-full left-1/2 mb-2 -translate-x-1/2"
        )}
      >
        {label}
      </span>
    </span>
  );
}
