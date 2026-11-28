import { cn } from "./cn.js";

/**
 * Tab list (role=tablist) with arrow-key navigation. Render the matching panel yourself with role="tabpanel" and aria-labelledby={`tab-${key}`}.
 * @param {{ tabs: { key: string, label: string }[], value: string, onChange: (key: string) => void, className?: string }} props
 */
export function Tabs({ tabs, value, onChange, className }) {
  const move = (e, i) => {
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const t = tabs[(next + tabs.length) % tabs.length];
    onChange(t.key);
    document.getElementById(`tab-${t.key}`)?.focus();
  };
  return (
    <div role="tablist" className={cn("mb-5 flex gap-1 overflow-x-auto border-b border-line", className)}>
      {tabs.map((t, i) => {
        const on = t.key === value;
        return (
          <button
            key={t.key}
            id={`tab-${t.key}`}
            role="tab"
            type="button"
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.key)}
            onKeyDown={(e) => move(e, i)}
            className={cn(
              "relative -mb-px shrink-0 px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 ease-enter",
              "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:origin-center after:rounded-full after:bg-accent after:transition-transform after:duration-200 after:ease-enter",
              "focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent",
              on ? "text-fg after:scale-x-100" : "text-muted after:scale-x-0 hover:text-fg"
            )}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
