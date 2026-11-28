import { createContext, useCallback, useContext, useState } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { cn } from "./cn.js";

const ToastCtx = createContext(() => {});

/** @returns {(message: string, type?: 'ok'|'error') => void} */
export const useToast = () => useContext(ToastCtx);

/** Toast provider + viewport (bottom right; full width on phones). Errors stay longer. */
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const dismiss = useCallback((id) => setItems((x) => x.filter((i) => i.id !== id)), []);
  const push = useCallback(
    (message, type = "ok") => {
      const id = Math.random();
      setItems((x) => [...x, { id, message, type }]);
      setTimeout(() => dismiss(id), type === "error" ? 7000 : 3500);
    },
    [dismiss]
  );
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-3 bottom-3 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5">
        {items.map((t) => (
          <div
            key={t.id}
            role={t.type === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto flex w-full max-w-sm animate-toast-in items-start gap-2.5 rounded-lg border bg-surface p-3 text-13 shadow-3",
              t.type === "error" ? "border-danger-line" : "border-line"
            )}
          >
            <span className={`grid size-6 shrink-0 place-items-center rounded-full ${t.type === "error" ? "bg-danger-soft text-danger" : "bg-success-soft text-success"}`} aria-hidden="true">{t.type === "error" ? <CircleAlert className="size-3.5" strokeWidth={2.2} /> : <CircleCheck className="size-3.5" strokeWidth={2.2} />}</span>
            <span className="min-w-0 flex-1 text-fg">{t.message}</span>
            <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)} className="rounded-sm text-subtle hover:text-fg focus-visible:outline-2 focus-visible:outline-accent">
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
