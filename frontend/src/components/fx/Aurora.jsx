import { cn } from "../ui/cn.js";

/**
 * Soft animated gradient mesh (three slowly drifting colour pools + film grain). Pure CSS, transform-only motion.
 * `variant="app"` is very faint (behind content); `"auth"` is stronger.
 * @param {{ variant?: 'app'|'auth', className?: string }} props
 */
export function Aurora({ variant = "app", className }) {
  const strong = variant === "auth";
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className={cn(strong ? "size-[100vmax]" : "size-[70vmax]", "fx-loop absolute -left-[20%] -top-[30%] animate-drift rounded-full bg-[radial-gradient(closest-side,var(--aurora-1),transparent)]", strong ? "opacity-100" : "opacity-70")} />
      <div className={cn(strong ? "size-[90vmax]" : "size-[60vmax]", "fx-loop absolute -right-[25%] top-[10%] animate-drift rounded-full bg-[radial-gradient(closest-side,var(--aurora-2),transparent)] [animation-delay:-8s] [animation-direction:alternate-reverse]", strong ? "opacity-100" : "opacity-60")} />
      <div className={cn(strong ? "size-[95vmax]" : "size-[65vmax]", "fx-loop absolute -bottom-[35%] left-[15%] animate-drift rounded-full bg-[radial-gradient(closest-side,var(--aurora-3),transparent)] [animation-delay:-14s]", strong ? "opacity-100" : "opacity-60")} />
      <div className="fx-noise absolute inset-0" />
    </div>
  );
}
