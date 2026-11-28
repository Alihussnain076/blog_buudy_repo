import { cn } from "./cn.js";
import { CountUp } from "../fx/CountUp.jsx";
import { Tilt } from "../fx/Tilt.jsx";

/** Surface container with the BlogBuddy 3D feel: gentle pointer tilt, moving highlight, glowing gradient edge and a floating accent orb. `tilt={false}` when a parent already tilts it. @param {{ className?: string, tilt?: boolean, children: import('react').ReactNode }} props */
export function Card({ className, tilt = true, children, ...rest }) {
  const cls = cn("fx-card relative overflow-hidden backdrop-blur-md rounded-lg border border-line bg-surface p-4 shadow-1 transition-shadow duration-200 ease-enter hover:shadow-glow md:p-5", className);
  const inner = (
    <>
      <span className="fx-card-orb pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-accent/15 blur-2xl" aria-hidden="true" />
      <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" aria-hidden="true" />
      {children}
    </>
  );
  return tilt ? <Tilt max={2.5} depth={false} className={cls} {...rest}>{inner}</Tilt> : <div className={cls} {...rest}>{inner}</div>;
}

/** Card title row with optional actions on the right. */
export function CardHeader({ title, description, actions, className }) {
  return (
    <div className={cn("mb-3 flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-fg">{title}</h2>
        {description && <p className="mt-0.5 text-13 text-muted">{description}</p>}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  );
}

/** Small section title inside a card. */
export function SectionTitle({ children, className }) {
  return <h3 className={cn("mb-2 text-sm font-semibold text-fg", className)}>{children}</h3>;
}

/** Page title block with optional description and actions. */
export function PageHeader({ title, description, actions, className }) {
  return (
    <div className={cn("mb-6 flex flex-wrap items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-fg">{title}</h1>
        {description && <div className="mt-1 text-sm text-muted">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Stat tile: 3D tilt with a moving highlight, a floating icon chip and an animated number. @param {{ label: string, value: number|string, icon?: import('react').ComponentType<{className?: string}> }} props */
export function Stat({ label, value, icon: Icon }) {
  return (
    <Tilt max={6} className="rounded-lg">
      <Card tilt={false} className="p-4">
        <div className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-accent/10 blur-2xl" aria-hidden="true" />
        {Icon && (
          <span className="mb-3 grid size-9 place-items-center rounded-lg bg-gradient-to-br from-accent to-[#d946ef] text-white shadow-glow [transform:translateZ(28px)]" aria-hidden="true">
            <Icon className="size-[18px]" />
          </span>
        )}
        <div className="font-display text-3xl font-semibold tracking-tight text-fg tabular-nums [transform:translateZ(18px)]"><CountUp value={value} /></div>
        <div className="mt-1 text-13 text-muted">{label}</div>
      </Card>
    </Tilt>
  );
}

/** Label/value list. */
export function DescriptionList({ children, className }) {
  return <dl className={cn("grid grid-cols-[7.5rem_1fr] gap-x-3 gap-y-2 text-sm", className)}>{children}</dl>;
}
export const DT = ({ children }) => <dt className="text-muted">{children}</dt>;
export const DD = ({ children, className }) => <dd className={cn("min-w-0 break-words text-fg", className)}>{children}</dd>;
