import { forwardRef } from "react";
import { cn } from "./cn.js";
import { Spinner } from "./Spinner.jsx";

const base =
  "relative inline-flex shrink-0 items-center justify-center gap-2 rounded-md border font-medium whitespace-nowrap select-none " +
  "transition-[color,background-color,border-color,transform] duration-150 ease-enter active:scale-[0.98] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent " +
  "disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-55";

const variants = {
  primary: "border-transparent bg-accent text-accent-fg hover:bg-accent-hover",
  secondary: "border-transparent bg-surface-2 text-fg hover:bg-surface-3",
  outline: "border-line-strong bg-surface text-fg hover:bg-surface-2",
  ghost: "border-transparent bg-transparent text-muted hover:bg-surface-2 hover:text-fg",
  destructive: "border-transparent bg-danger-fill text-white hover:bg-danger-hover",
  success: "border-transparent bg-success-fill text-white hover:brightness-95",
};

const sizes = {
  sm: "h-8 px-3 text-13",
  md: "h-9 px-3.5 text-sm",
  lg: "h-11 px-5 text-base",
};

/**
 * @typedef {Object} ButtonProps
 * @property {'primary'|'secondary'|'outline'|'ghost'|'destructive'|'success'} [variant]
 * @property {'sm'|'md'|'lg'} [size]
 * @property {import('react').ReactNode} [leadingIcon]   icon shown before the label
 * @property {import('react').ReactNode} [trailingIcon]  icon shown after the label
 * @property {boolean} [loading]  shows a spinner, keeps the button width, sets aria-busy and blocks clicks
 * @property {import('react').ElementType} [as]  render as another component (for example react-router Link)
 * @property {boolean} [block]  full width
 */
export const Button = forwardRef(function Button(
  /** @type {ButtonProps & Record<string, any>} */
  { variant = "outline", size = "md", leadingIcon, trailingIcon, loading = false, as: Comp = "button", block, className, children, disabled, type, ...rest },
  ref
) {
  const isButton = Comp === "button";
  const off = disabled || loading;
  return (
    <Comp
      ref={ref}
      type={isButton ? type || "button" : undefined}
      disabled={isButton ? off : undefined}
      aria-disabled={!isButton && off ? true : undefined}
      aria-busy={loading || undefined}
      className={cn(base, variants[variant], sizes[size], block && "w-full", className)}
      {...rest}
    >
      <span className={cn("inline-flex items-center justify-center gap-2", loading && "invisible")}>
        {leadingIcon}
        {children}
        {trailingIcon}
      </span>
      {loading && (
        <span className="absolute inset-0 grid place-items-center">
          <Spinner />
        </span>
      )}
    </Comp>
  );
});

/** Square icon-only button. `label` becomes the accessible name. */
export const IconButton = forwardRef(function IconButton({ label, variant = "ghost", size = "md", className, children, ...rest }, ref) {
  const dims = { sm: "size-8", md: "size-9", lg: "size-11" }[size];
  return (
    <Button ref={ref} variant={variant} size={size} aria-label={label} className={cn("px-0", dims, className)} {...rest}>
      {children}
    </Button>
  );
});
