import { m, useMotionValue, useSpring } from "motion/react";
import { useEffects } from "../../hooks/useEffects.jsx";
import { cn } from "../ui/cn.js";

/**
 * Makes its child lean a few pixels towards the cursor (spring physics). No effect with reduced effects or touch.
 * @param {{ strength?: number, className?: string, children: import('react').ReactNode }} props
 */
export function Magnetic({ children, strength = 0.28, className }) {
  const { level } = useEffects();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 14, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 220, damping: 14, mass: 0.5 });
  if (level !== "full") return <span className={cn("inline-flex", className)}>{children}</span>;
  return (
    <m.span
      style={{ x: sx, y: sy }}
      className={cn("inline-flex", className)}
      onPointerMove={(e) => {
        if (e.pointerType === "touch") return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => { x.set(0); y.set(0); }}
    >
      {children}
    </m.span>
  );
}
