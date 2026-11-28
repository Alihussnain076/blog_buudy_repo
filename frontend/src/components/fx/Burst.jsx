import { useEffect, useMemo } from "react";
import { useEffects } from "../../hooks/useEffects.jsx";

const COLORS = ["var(--accent)", "#22d3ee", "#f472b6", "var(--success-fill)", "#fbbf24"];

/**
 * One-shot confetti burst (CSS particles, transform and opacity only). Place inside a `relative` parent.
 * Renders nothing when effects are reduced. Calls onDone after about 1.1s.
 * @param {{ onDone?: () => void }} props
 */
export function Burst({ onDone }) {
  const { level } = useEffects();
  const parts = useMemo(
    () => Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2 + Math.random() * 0.3;
      const d = 70 + Math.random() * 100;
      return { dx: Math.cos(a) * d, dy: Math.sin(a) * d - 24, rot: Math.random() * 540, c: COLORS[i % COLORS.length], s: 6 + Math.random() * 7 };
    }),
    []
  );
  useEffect(() => {
    const t = setTimeout(() => onDone?.(), 1100);
    return () => clearTimeout(t);
  }, [onDone]);
  if (level !== "full") return null;
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 grid place-items-center overflow-visible">
      {parts.map((p, i) => (
        <span key={i} className="absolute animate-burst rounded-[2px]" style={{ width: p.s, height: p.s * 0.55, background: p.c, "--dx": `${p.dx}px`, "--dy": `${p.dy}px`, "--rot": `${p.rot}deg` }} />
      ))}
    </span>
  );
}
