import { useCallback, useEffect, useState } from "react";

const KEY = "bb-theme"; // "light" | "dark" | "system"
const read = () => {
  try { return localStorage.getItem(KEY) || "dark"; } catch { return "dark"; }
};
const apply = (mode) => {
  const dark = mode === "dark" || (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
};

/** Theme state: dark (deep-purple) by default, can be forced light or dark (saved in localStorage). */
export function useTheme() {
  const [mode, setMode] = useState(read);
  useEffect(() => {
    apply(mode);
    if (mode !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => apply("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [mode]);
  const set = useCallback((m) => {
    try { localStorage.setItem(KEY, m); } catch { /* storage blocked */ }
    setMode(m);
  }, []);
  const cycle = useCallback(() => set(mode === "system" ? "light" : mode === "light" ? "dark" : "system"), [mode, set]);
  return { mode, set, cycle };
}
