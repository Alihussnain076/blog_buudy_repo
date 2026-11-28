import { cn } from "./cn.js";

/**
 * Table wrapper: scrolls horizontally inside its own box on small screens (the page never scrolls sideways).
 * For tables with more than about 5 columns, also render a stacked card list below md (see History).
 */
export function TableWrap({ className, children }) {
  return <div className={cn("w-full overflow-x-auto", className)}>{children}</div>;
}

export function Table({ className, children }) {
  return <table className={cn("w-full min-w-[32rem] border-collapse text-left text-sm", className)}>{children}</table>;
}

export const Th = ({ className, children, ...rest }) => (
  <th scope="col" className={cn("border-b border-line px-3 py-2 text-xs font-medium tracking-wide text-muted uppercase", className)} {...rest}>
    {children}
  </th>
);

export const Td = ({ className, children, ...rest }) => (
  <td className={cn("border-b border-line px-3 py-3 align-middle text-fg", className)} {...rest}>
    {children}
  </td>
);

/** Table row with the entrance animation used for lists (stagger capped so the whole effect stays under 300ms). */
export const Tr = ({ className, index = 0, children, ...rest }) => (
  <tr
    className={cn("animate-rise transition-colors duration-150 hover:bg-surface-2 [&:last-child>td]:border-b-0", className)}
    style={{ animationDelay: `${Math.min(index, 3) * 30}ms` }}
    {...rest}
  >
    {children}
  </tr>
);
