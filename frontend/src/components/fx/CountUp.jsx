import { useEffect, useRef } from "react";
import { animate } from "motion/react";
import { useEffects } from "../../hooks/useEffects.jsx";

/**
 * Number that counts up (and between values) without re-rendering React on every frame.
 * @param {{ value: number|string, duration?: number }} props
 */
export function CountUp({ value, duration = 0.9 }) {
  const { level } = useEffects();
  const ref = useRef(null);
  const from = useRef(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const target = Number(value) || 0;
    if (level !== "full") { el.textContent = String(target); from.current = target; return; }
    const ctl = animate(from.current, target, { duration, ease: [0.2, 0, 0, 1], onUpdate: (v) => { el.textContent = String(Math.round(v)); } });
    from.current = target;
    return () => ctl.stop();
  }, [value, level, duration]);
  return <span ref={ref}>{level === "full" ? 0 : value}</span>;
}
