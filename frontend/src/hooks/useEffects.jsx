import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const KEY = "bb-effects"; // "auto" | "reduced" | "full"

/** @typedef {'auto'|'reduced'|'full'} EffectsMode */
/** @typedef {{ level: 'full'|'reduced', mode: EffectsMode, setMode: (m: EffectsMode) => void, aiBusy: boolean, setAiBusy: (b: boolean) => void, webgl: boolean, reason: string }} EffectsValue */

const Ctx = createContext(/** @type {EffectsValue} */ ({ level: "full", mode: "auto", setMode() {}, aiBusy: false, setAiBusy() {}, webgl: false, reason: "" }));

/** Visual-effects settings: level is "full" (3D, tilt, looping motion) or "reduced" (flat, no loops). */
export const useEffects = () => useContext(Ctx);

let webglCache;
/** True when this browser can create a WebGL context (cached). */
export function hasWebGL() {
  if (webglCache !== undefined) return webglCache;
  try {
    const c = document.createElement("canvas");
    webglCache = !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    webglCache = false;
  }
  return webglCache;
}

function useMedia(query) {
  const [on, setOn] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query);
    const h = () => setOn(mq.matches);
    mq.addEventListener("change", h);
    h();
    return () => mq.removeEventListener("change", h);
  }, [query]);
  return on;
}

const read = () => {
  try { return localStorage.getItem(KEY) || "auto"; } catch { return "auto"; }
};

export function EffectsProvider({ children }) {
  const [mode, setModeState] = useState(read);
  const [aiBusy, setAiBusy] = useState(false);
  const reducedMotion = useMedia("(prefers-reduced-motion: reduce)");
  const small = useMedia("(max-width: 767px)");
  const coarse = useMedia("(pointer: coarse)");
  const lowPower = (navigator.hardwareConcurrency || 8) <= 2 || (navigator.deviceMemory || 8) <= 2;

  let level = "full";
  let reason = "";
  if (reducedMotion) { level = "reduced"; reason = "your system asks for reduced motion"; }
  else if (mode === "reduced") { level = "reduced"; reason = "you chose reduced effects"; }
  else if (mode === "auto") {
    if (small || coarse) { level = "reduced"; reason = "small or touch screen"; }
    else if (lowPower) { level = "reduced"; reason = "low-power device"; }
    else if (aiBusy) { level = "reduced"; reason = "the AI is writing and needs the computer's power"; }
  }

  useEffect(() => { document.documentElement.dataset.effects = level; }, [level]);

  const setMode = useCallback((m) => {
    try { localStorage.setItem(KEY, m); } catch { /* storage blocked */ }
    setModeState(m);
  }, []);

  const value = useMemo(() => ({ level, mode, setMode, aiBusy, setAiBusy, webgl: hasWebGL(), reason }), [level, mode, setMode, aiBusy, reason]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
