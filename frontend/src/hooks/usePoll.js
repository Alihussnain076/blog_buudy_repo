import { useEffect } from "react";

/** Calls fn every `ms` milliseconds while `active` is true (pages use it to follow background jobs). */
export function usePoll(fn, ms, active = true, deps = []) {
  useEffect(() => {
    if (!active) return;
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, ms, ...deps]);
}
