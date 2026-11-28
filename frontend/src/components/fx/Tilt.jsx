import { m, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffects } from "../../hooks/useEffects.jsx";
import { cn } from "../ui/cn.js";

/**
 * Pointer-driven 3D tilt with a specular highlight that follows the cursor.
 * Children may use `translate-z-*` (preserve-3d) for parallax depth. Flat when effects are reduced.
 * @param {{ max?: number, glare?: boolean, depth?: boolean, className?: string, children: import('react').ReactNode }} props  (depth=false keeps children flat, needed for backdrop-filter glass)
 */
export function Tilt({ children, max = 7, glare = true, depth = true, className, ...rest }) {
  const { level } = useEffects();
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const spring = { stiffness: 220, damping: 22, mass: 0.6 };
  const rx = useSpring(useTransform(my, [0, 1], [max, -max]), spring);
  const ry = useSpring(useTransform(mx, [0, 1], [-max, max]), spring);
  const gx = useTransform(mx, (v) => `${v * 100}%`);
  const gy = useTransform(my, (v) => `${v * 100}%`);
  const glareBg = useMotionTemplate`radial-gradient(380px circle at ${gx} ${gy}, rgb(255 255 255 / 0.18), transparent 62%)`;

  if (level !== "full") return <div className={className} {...rest}>{children}</div>;

  const move = (e) => {
    if (e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
  };
  const leave = () => { mx.set(0.5); my.set(0.5); };

  return (
    <m.div
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900, transformStyle: depth ? "preserve-3d" : "flat" }}
      onPointerMove={move}
      onPointerLeave={leave}
      className={cn("group/tilt relative will-change-transform", className)}
      {...rest}
    >
      {children}
      {glare && <m.span aria-hidden="true" style={{ background: glareBg }} className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-200 group-hover/tilt:opacity-100" />}
    </m.div>
  );
}
