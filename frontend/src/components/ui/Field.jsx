import { Children, cloneElement, forwardRef, isValidElement, useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, CircleAlert, Upload } from "lucide-react";
import { cn } from "./cn.js";

const control =
  "w-full rounded-md border border-line-strong bg-surface text-sm text-fg placeholder:text-subtle " +
  "transition-[border-color,box-shadow] duration-150 ease-enter " +
  "hover:border-subtle focus-visible:border-accent focus-visible:shadow-focus focus-visible:outline-none " +
  "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-muted aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:outline-danger";

/**
 * Form field: top-aligned label, optional hint, inline validation message with an icon.
 * The message is linked to the control with aria-describedby (the child control receives id / aria-* automatically).
 * @param {{ label: string, hint?: string, error?: string|false, required?: boolean, className?: string, children: import('react').ReactElement }} props
 */
export function Field({ label, hint, error, required, className, children }) {
  const uid = useId();
  const child = Children.only(children);
  const id = (isValidElement(child) && child.props.id) || uid;
  const descId = `${uid}-desc`;
  const message = typeof error === "string" ? error.trim() : "";
  const hasDesc = !!(message || hint);
  const el = isValidElement(child)
    ? cloneElement(child, { id, "aria-describedby": hasDesc ? descId : undefined, "aria-invalid": error ? true : undefined })
    : child;
  return (
    <div className={cn("mb-4 block", className)}>
      <label htmlFor={id} className="mb-1.5 block text-13 font-medium text-fg">
        {label}
        {required && <span className="ml-0.5 text-danger" aria-hidden="true">*</span>}
      </label>
      {el}
      {hasDesc && (
        <p id={descId} className={cn("mt-1.5 flex items-start gap-1.5 text-xs", message ? "text-danger" : "text-subtle")}>
          {message && <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />}
          <span>{message || hint}</span>
        </p>
      )}
    </div>
  );
}

export const Input = forwardRef(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cn(control, "h-9 px-3", className)} {...rest} />;
});

export const Textarea = forwardRef(function Textarea({ className, ...rest }, ref) {
  return <textarea ref={ref} className={cn(control, "min-h-20 resize-y px-3 py-2", className)} {...rest} />;
});

export const Select = forwardRef(function Select({ className, children, ...rest }, ref) {
  return (
    <div className="relative">
      <select ref={ref} className={cn(control, "h-9 appearance-none pl-3 pr-9", className)} {...rest}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden="true" />
    </div>
  );
});

/** Checkbox with an inline label. @param {{ label: import('react').ReactNode, className?: string }} props */
export const Checkbox = forwardRef(function Checkbox({ label, className, ...rest }, ref) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-2.5 text-13 text-fg", className)}>
      <input ref={ref} type="checkbox" className="mt-0.5 size-4 shrink-0 cursor-pointer rounded-sm border-line-strong accent-accent" {...rest} />
      <span>{label}</span>
    </label>
  );
});

/** Toggle switch (role=switch). @param {{ checked: boolean, onChange: (v: boolean) => void, label: string }} props */
export function Switch({ checked, onChange, label, className, ...rest }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-5 w-9 shrink-0 rounded-full border border-transparent transition-colors duration-150 ease-enter",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        checked ? "bg-accent" : "bg-line-strong",
        className
      )}
      {...rest}
    >
      <span className={cn("absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow-1 transition-transform duration-200 ease-enter", checked && "translate-x-4")} />
    </button>
  );
}

/** Selectable card with a radio input. @param {{ title: string, description?: string, className?: string }} props */
export const RadioCard = forwardRef(function RadioCard({ title, description, className, ...rest }, ref) {
  return (
    <label className={cn("relative block cursor-pointer", className)}>
      <input ref={ref} type="radio" className="peer sr-only" {...rest} />
      <span className="block rounded-lg border border-line-strong bg-surface p-3 transition-[border-color,background-color] duration-150 ease-enter hover:bg-surface-2 peer-checked:border-accent peer-checked:bg-accent-soft peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
        <span className="block text-sm font-medium text-fg">{title}</span>
        {description && <span className="mt-0.5 block text-13 text-muted">{description}</span>}
      </span>
      <Check className="absolute right-3 top-3 size-4 text-accent-text opacity-0 transition-opacity duration-150 peer-checked:opacity-100" aria-hidden="true" />
    </label>
  );
});

/** File dropzone: click or drop. @param {{ onFiles: (files: File[]) => void, accept?: string, multiple?: boolean, label?: string }} props */
export function FileDropzone({ onFiles, accept, multiple, label = "Drop a file here or click to browse", className }) {
  const [over, setOver] = useState(false);
  const [names, setNames] = useState([]);
  const take = (list) => {
    const files = Array.from(list || []);
    setNames(files.map((f) => f.name));
    onFiles?.(files);
  };
  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
      className={cn(
        "flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-dashed border-line-strong bg-surface-2 px-4 py-6 text-center text-13 text-muted",
        "transition-[border-color,background-color] duration-150 ease-enter hover:bg-surface-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
        over && "border-accent bg-accent-soft",
        className
      )}
    >
      <Upload className="size-5" aria-hidden="true" />
      <span>{names.length ? names.join(", ") : label}</span>
      <input type="file" accept={accept} multiple={multiple} className="sr-only" onChange={(e) => take(e.target.files)} />
    </label>
  );
}

/**
 * Multi-select with checkboxes in a popover.
 * @param {{ label: string, options: { value: string, label: string }[], value: string[], onChange: (v: string[]) => void }} props
 */
export function MultiSelect({ label, options, value, onChange, className }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <div ref={ref} className={cn("relative", className)}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className={cn(control, "flex h-9 items-center justify-between px-3 text-left")}>
        <span className={value.length ? "text-fg" : "text-subtle"}>{value.length ? `${value.length} selected` : label}</span>
        <ChevronDown className="size-4 text-subtle" aria-hidden="true" />
      </button>
      {open && (
        <ul id={id} role="listbox" aria-multiselectable="true" aria-label={label} className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-md border border-line bg-surface p-1 shadow-2 animate-pop-in">
          {options.map((o) => (
            <li key={o.value} role="option" aria-selected={value.includes(o.value)}>
              <label className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-surface-2">
                <input type="checkbox" checked={value.includes(o.value)} onChange={() => toggle(o.value)} className="size-4 accent-accent" />
                {o.label}
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
