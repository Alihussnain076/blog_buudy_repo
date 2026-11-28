import { useEffect, useRef } from "react";
import { useEffects } from "../../hooks/useEffects.jsx";

/**
 * Drifting node-and-link network (same look as the 3D login scene) drawn on a light 2D canvas.
 * Pointer attracts nearby nodes. Paused when the tab is hidden; stops itself if frames are slow.
 * Renders nothing when effects are reduced.
 */
export function NetworkBackdrop() {
  const ref = useRef(null);
  const { level } = useEffects();
  useEffect(() => {
    if (level !== "full") return undefined;
    const cv = ref.current;
    const ctx = cv.getContext("2d");
    let w = 0, h = 0, raf = 0, last = performance.now(), slow = 0, dead = false;
    const ptr = { x: -999, y: -999 };
    const N = 46;
    const pts = Array.from({ length: N }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.00007, vy: (Math.random() - 0.5) * 0.00007, r: 2 + Math.random() * 3.5, hue: Math.random() < 0.25 ? "217,70,239" : Math.random() < 0.5 ? "6,182,212" : "139,92,246" }));
    const size = () => { w = cv.clientWidth; h = cv.clientHeight; cv.width = w; cv.height = h; };
    size();
    const onMove = (e) => { ptr.x = e.clientX; ptr.y = e.clientY; };
    const onResize = () => size();
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("resize", onResize);
    const frame = (t) => {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(t - last, 64); last = t;
      slow = slow * 0.95 + dt * 0.05;
      if (t > 4000 && slow > 40) { dead = true; cv.style.display = "none"; return; }
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < 0 || p.x > 1) p.vx *= -1;
        if (p.y < 0 || p.y > 1) p.vy *= -1;
      }
      const px = pts.map((p) => [p.x * w, p.y * h]);
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const d = Math.hypot(px[i][0] - px[j][0], px[i][1] - px[j][1]);
          if (d < 170) { ctx.strokeStyle = `rgba(139,92,246,${(1 - d / 170) * 0.5})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px[i][0], px[i][1]); ctx.lineTo(px[j][0], px[j][1]); ctx.stroke(); }
        }
        const dp = Math.hypot(px[i][0] - ptr.x, px[i][1] - ptr.y);
        if (dp < 220) { ctx.strokeStyle = `rgba(6,182,212,${(1 - dp / 220) * 0.7})`; ctx.beginPath(); ctx.moveTo(px[i][0], px[i][1]); ctx.lineTo(ptr.x, ptr.y); ctx.stroke(); }
      }
      pts.forEach((p, i) => {
        const g = ctx.createRadialGradient(px[i][0], px[i][1], 0, px[i][0], px[i][1], p.r * 3.2);
        g.addColorStop(0, `rgba(${p.hue},0.95)`); g.addColorStop(1, `rgba(${p.hue},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px[i][0], px[i][1], p.r * 3.2, 0, 6.283); ctx.fill();
      });
    };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !dead) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    document.addEventListener("visibilitychange", vis);
    raf = requestAnimationFrame(frame);
    return () => { dead = true; cancelAnimationFrame(raf); removeEventListener("pointermove", onMove); removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", vis); };
  }, [level]);
  if (level !== "full") return null;
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full opacity-60 dark:opacity-80" />;
}
