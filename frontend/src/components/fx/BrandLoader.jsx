/** Branded loader for long AI jobs: the logo with two orbiting light dots. Static (logo only) with reduced effects. */
export function BrandLoader({ label = "Working" }) {
  return (
    <span role="status" aria-label={label} className="relative inline-grid size-20 place-items-center">
      <span aria-hidden="true" className="fx-loop absolute inset-1 animate-orbit-fast"><i className="absolute left-1/2 top-0 size-2.5 -translate-x-1/2 rounded-full bg-accent shadow-glow" /></span>
      <span aria-hidden="true" className="fx-loop absolute inset-3 animate-orbit [animation-direction:reverse]"><i className="absolute left-1/2 top-0 size-2 -translate-x-1/2 rounded-full bg-[#22d3ee]" /></span>
      <img src="/logo.svg" alt="" className="size-11 rounded-xl shadow-2" />
    </span>
  );
}
