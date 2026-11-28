import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "./cn.js";
import { Button, IconButton } from "./Button.jsx";

const FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Focus trap for dialogs: moves focus in, keeps Tab inside, closes on Escape, restores focus on close.
 * Also locks page scroll while open.
 * @param {import('react').RefObject<HTMLElement>} ref  dialog panel
 * @param {() => void} requestClose  called on Escape
 */
export function useDialogBehavior(ref, requestClose) {
  useEffect(() => {
    const previous = document.activeElement;
    const node = ref.current;
    const first = node?.querySelector("[data-autofocus]") || node?.querySelector(FOCUSABLE);
    (first || node)?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        requestClose();
      } else if (e.key === "Tab" && node) {
        const items = Array.from(node.querySelectorAll(FOCUSABLE)).filter((el) => el.offsetParent !== null);
        if (!items.length) return e.preventDefault();
        const a = items[0], z = items[items.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = overflow;
      if (previous && previous.focus) previous.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Runs the exit animation (150ms, ease-in) before calling onClose. */
function useExit(onClose) {
  const [closing, setClosing] = useState(false);
  const close = useCallback(() => {
    setClosing(true);
    setTimeout(onClose, 140);
  }, [onClose]);
  return [closing, close];
}

/**
 * Modal dialog.
 * @param {{ title: string, onClose: () => void, wide?: boolean, children: import('react').ReactNode }} props
 */
export function Modal({ title, onClose, wide, children }) {
  const ref = useRef(null);
  const titleId = useId();
  const [closing, close] = useExit(onClose);
  useDialogBehavior(ref, close);
  return createPortal(
    <div
      className={cn("fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-overlay p-4 backdrop-blur-sm", closing ? "animate-fade-out" : "animate-fade-in")}
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn("w-full rounded-lg border border-line bg-surface p-5 shadow-3 outline-none", wide ? "max-w-3xl" : "max-w-md", closing ? "animate-pop-out" : "animate-pop-in")}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-base font-semibold text-fg">{title}</h2>
          <IconButton label="Close" size="sm" onClick={close} className="-mr-1.5 -mt-1"><X className="size-4" aria-hidden="true" /></IconButton>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

/** Confirmation dialog. */
export function Confirm({ title, message, confirmLabel = "Confirm", danger, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="mb-5 text-sm text-muted">{message}</p>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button data-autofocus variant={danger ? "destructive" : "primary"} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

/**
 * Slide-in drawer from the left (mobile navigation). Blurred backdrop, focus trap, Escape closes.
 * @param {{ label: string, onClose: () => void, children: import('react').ReactNode }} props
 */
export function Drawer({ label, onClose, children }) {
  const ref = useRef(null);
  const [closing, close] = useExit(onClose);
  useDialogBehavior(ref, close);
  return createPortal(
    <div className={cn("fixed inset-0 z-50 bg-overlay backdrop-blur-sm", closing ? "animate-fade-out" : "animate-fade-in")} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={cn("flex h-full w-72 max-w-[85vw] flex-col border-r border-line bg-surface shadow-3 outline-none", closing ? "animate-drawer-out" : "animate-drawer-in")}
      >
        <div className="flex justify-end p-2">
          <IconButton label="Close menu" size="lg" onClick={close}><X className="size-5" aria-hidden="true" /></IconButton>
        </div>
        {typeof children === "function" ? children(close) : children}
      </div>
    </div>,
    document.body
  );
}
