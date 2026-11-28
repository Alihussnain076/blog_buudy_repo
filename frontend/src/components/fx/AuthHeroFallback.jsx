/**
 * CSS-only 3D hero (no WebGL): aurora, a swaying stack of glass layers around the logo, orbiting evidence dots.
 * Used on small / low-power devices, when WebGL is missing, when the 3D scene is too slow, and with reduced effects
 * (then it is a still frame: the loops stop and the stack keeps its resting pose).
 */
export function AuthHeroFallback() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 grid place-items-center [perspective:1000px] lg:translate-x-[22%]">
        <div className="fx-loop relative size-56 animate-sway [transform-style:preserve-3d] [transform:rotateX(-10deg)_rotateY(-22deg)] sm:size-64">
          <div className="absolute inset-0 rounded-[2rem] border border-white/15 bg-white/[0.04] [transform:translateZ(-70px)]" />
          <div className="absolute inset-0 rounded-[2rem] border border-white/20 bg-white/[0.06] [transform:translateZ(-30px)]" />
          <div className="absolute inset-0 grid place-items-center rounded-[2rem] border border-white/30 bg-white/10 shadow-glow [transform:translateZ(20px)]">
            <img src="/logo.svg" alt="" className="size-3/5 rounded-3xl shadow-3 [transform:translateZ(30px)]" />
          </div>
          <span className="absolute -left-10 top-6 size-3 rounded-full bg-[#22d3ee] shadow-glow [transform:translateZ(70px)]" />
          <span className="absolute -right-8 bottom-10 size-4 rounded-full bg-[#f472b6] shadow-glow [transform:translateZ(90px)]" />
          <span className="absolute -right-4 top-1/3 size-2.5 rounded-full bg-success-fill [transform:translateZ(50px)]" />
        </div>
        <div className="fx-loop absolute size-[26rem] animate-orbit rounded-full border border-dashed border-white/10 sm:size-[32rem]" />
      </div>
    </div>
  );
}
