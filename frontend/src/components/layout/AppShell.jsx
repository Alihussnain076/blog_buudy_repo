import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { BellRing, Clock3, FolderKanban, LayoutDashboard, LogOut, Menu, Monitor, Moon, PanelLeftClose, PanelLeftOpen, Settings, Sun } from "lucide-react";
import { api } from "../../api.js";
import { useAuth } from "../../auth.jsx";
import { useTheme } from "../../hooks/useTheme.js";
import { useEffects } from "../../hooks/useEffects.jsx";
import { cn, Drawer, IconButton, Tooltip, usePoll } from "../ui/index.js";
import { Aurora, NetworkBackdrop } from "../fx/index.js";

// iconFx = tiny hover micro-animation of the icon (transform only)
const GROUPS = [
  { label: "Workspace", items: [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, tone: "from-[#8b5cf6] to-[#d946ef]", end: true, iconFx: "group-hover:scale-110" },
    { to: "/projects", label: "Projects", icon: FolderKanban, tone: "from-[#06b6d4] to-[#3b82f6]", iconFx: "group-hover:-rotate-6 group-hover:scale-110" },
    { to: "/history", label: "History", icon: Clock3, tone: "from-[#f59e0b] to-[#f97316]", iconFx: "group-hover:-rotate-[25deg]" }] },
  { label: "Monitor", items: [{ to: "/alerts", label: "Freshness alerts", icon: BellRing, tone: "from-[#f43f5e] to-[#ec4899]", badge: true, iconFx: "group-hover:animate-wiggle" }] },
  { label: "Account", items: [{ to: "/settings", label: "Settings", icon: Settings, tone: "from-[#10b981] to-[#14b8a6]", iconFx: "group-hover:rotate-90" }] },
];

function NavItem({ item, collapsed, alerts, onNavigate, touch }) {
  const Icon = item.icon;
  const count = item.badge ? alerts : 0;
  return (
    <Tooltip label={item.label} disabled={!collapsed}>
      <NavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        aria-label={collapsed ? item.label : undefined}
        className={cn(
          "group relative flex w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-muted transition-colors duration-150 ease-enter",
          "hover:bg-surface-2 hover:text-fg aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent-text",
          "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent",
          touch ? "min-h-11" : "h-9"
        )}
      >
        <span className={cn("relative grid size-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br text-white opacity-80 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-[opacity,box-shadow] duration-200 ease-enter group-hover:opacity-100 group-aria-[current=page]:opacity-100 group-aria-[current=page]:shadow-[inset_0_1px_0_rgb(255_255_255/0.4),0_4px_14px_-2px_var(--color-accent)]", item.tone)}>
          <Icon className={cn("size-4 transition-transform duration-200 ease-spring", item.iconFx)} strokeWidth={2.1} aria-hidden="true" />
          {count > 0 && collapsed && <span className="absolute -right-1 -top-1 size-2 rounded-full bg-danger-fill ring-2 ring-surface" aria-hidden="true" />}
        </span>
        <span className={cn("min-w-0 flex-1 truncate transition-opacity duration-150 ease-enter", collapsed && "opacity-0")}>{item.label}</span>
        {count > 0 && !collapsed && (
          <span className="rounded-full bg-danger-fill px-1.5 text-xs leading-5 font-semibold text-white" aria-label={`${count} open`}>{count}</span>
        )}
      </NavLink>
    </Tooltip>
  );
}

function Nav({ collapsed, alerts, onNavigate, touch }) {
  const navRef = useRef(null);
  const loc = useLocation();
  const [bar, setBar] = useState({ y: 0, h: 0, on: false });
  // one glowing indicator that slides (spring) to the active item
  useLayoutEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector("[aria-current=page]");
    if (!nav || !active) return setBar((b) => ({ ...b, on: false }));
    const a = active.getBoundingClientRect(), n = nav.getBoundingClientRect();
    setBar({ y: a.top - n.top + nav.scrollTop + 6, h: a.height - 12, on: true });
  }, [loc.pathname, collapsed, touch]);
  return (
    <nav ref={navRef} aria-label="Main" className="relative flex-1 overflow-y-auto overflow-x-hidden px-2 pb-2">
      <span
        aria-hidden="true"
        className={cn("pointer-events-none absolute left-0 top-0 w-[3px] rounded-r-full bg-accent shadow-[0_0_14px_var(--accent)] transition-[transform,height,opacity] duration-400 ease-spring", bar.on ? "opacity-100" : "opacity-0")}
        style={{ transform: `translateY(${bar.y}px)`, height: bar.h }}
      />
      {GROUPS.map((g) => (
        <div key={g.label} className="mt-4 first:mt-1">
          <div className={cn("mb-1 h-5 px-3 text-xs font-medium tracking-wide text-subtle uppercase transition-opacity duration-150", collapsed && "opacity-0")} aria-hidden={collapsed}>{g.label}</div>
          <ul className="space-y-0.5">
            {g.items.map((it) => (
              <li key={it.to}><NavItem item={it} collapsed={collapsed} alerts={alerts} onNavigate={onNavigate} touch={touch} /></li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function ThemeToggle({ collapsed }) {
  const { mode, cycle } = useTheme();
  const Icon = mode === "dark" ? Moon : mode === "light" ? Sun : Monitor;
  const next = mode === "system" ? "light" : mode === "light" ? "dark" : "system";
  return (
    <Tooltip label={`Theme: ${mode} (click for ${next})`} disabled={!collapsed} side="right">
      <IconButton label={`Theme: ${mode}. Switch to ${next}`} onClick={cycle}><Icon className="size-4" aria-hidden="true" /></IconButton>
    </Tooltip>
  );
}

function UserBlock({ collapsed, touch }) {
  const { user, logout } = useAuth();
  return (
    <div className="border-t border-line p-2">
      <div className={cn("flex items-center gap-3 px-1.5 py-1.5", collapsed && "justify-center")}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent to-[#d946ef] text-13 font-semibold text-white shadow-2" aria-hidden="true">{(user.name || "?").slice(0, 1).toUpperCase()}</span>
        {!collapsed && (
          <div className="min-w-0">
            <div className="truncate text-13 font-medium text-fg">{user.name}</div>
            <div className="truncate text-xs text-muted">{user.email}</div>
          </div>
        )}
      </div>
      <div className={cn("mt-1 flex gap-1", collapsed ? "flex-col items-center" : "items-center")}>
        <ThemeToggle collapsed={collapsed} />
        <Tooltip label="Sign out" disabled={!collapsed}>
          {collapsed ? (
            <IconButton label="Sign out" onClick={() => logout()}><LogOut className="size-4" aria-hidden="true" /></IconButton>
          ) : (
            <button type="button" onClick={() => logout()} className={cn("inline-flex items-center gap-2 rounded-md px-2.5 text-13 font-medium text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent", touch ? "h-11" : "h-9")}>
              <LogOut className="size-4" aria-hidden="true" /> Sign out
            </button>
          )}
        </Tooltip>
      </div>
    </div>
  );
}

const Brand = ({ collapsed }) => (
  <div className={cn("flex items-center gap-2.5", collapsed && "justify-center")}>
    <img src="/logo.svg" alt="" className="size-8 shrink-0 rounded-lg shadow-2" />
    {!collapsed && <span className="font-display text-lg font-semibold tracking-tight text-fg">BlogBuddy</span>}
  </div>
);

/** App chrome: collapsible sidebar on desktop, slide-in drawer on phones, soft aurora behind the content. */
export default function AppShell({ children }) {
  const [alerts, setAlerts] = useState(0);
  const { setAiBusy } = useEffects();
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem("bb-sidebar") === "1"; } catch { return false; }
  });
  const [drawer, setDrawer] = useState(false);
  const loc = useLocation();
  const load = () => api("/dashboard").then((d) => { setAlerts(d.stats.openAlerts); setAiBusy(!!d.running); }).catch(() => {});
  useEffect(() => { load(); }, [loc.pathname]);
  usePoll(load, 15000);
  useEffect(() => { setDrawer(false); }, [loc.pathname]);
  const toggle = () => {
    setCollapsed((c) => {
      try { localStorage.setItem("bb-sidebar", c ? "0" : "1"); } catch { /* storage blocked */ }
      return !c;
    });
  };

  return (
    <div className="relative min-h-dvh bg-canvas text-fg md:flex">
      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true"><Aurora variant="app" /><NetworkBackdrop /></div>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:shadow-2">Skip to content</a>

      {/* desktop sidebar: layered surface (gradient + highlight edge), spring width */}
      <aside className={cn("sticky top-0 z-20 hidden h-dvh shrink-0 flex-col border-r border-line bg-gradient-to-b from-surface via-surface to-surface-2 shadow-[inset_-1px_0_0_rgb(255_255_255/0.04)] transition-[width] duration-400 ease-spring md:flex", collapsed ? "w-16" : "w-60")}>
        <div className={cn("flex h-14 items-center px-3", collapsed ? "justify-center" : "justify-between")}>
          {!collapsed && <Brand collapsed={false} />}
          {collapsed && (
            <Tooltip label="Expand sidebar">
              <IconButton label="Expand sidebar" aria-expanded={false} onClick={toggle}><PanelLeftOpen className="size-5" aria-hidden="true" /></IconButton>
            </Tooltip>
          )}
          {!collapsed && <IconButton label="Collapse sidebar" aria-expanded={true} onClick={toggle}><PanelLeftClose className="size-5" aria-hidden="true" /></IconButton>}
        </div>
        <Nav collapsed={collapsed} alerts={alerts} />
        <UserBlock collapsed={collapsed} />
      </aside>

      {/* mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-surface/85 px-2 backdrop-blur md:hidden">
        <IconButton label="Open menu" size="lg" aria-expanded={drawer} onClick={() => setDrawer(true)}><Menu className="size-5" aria-hidden="true" /></IconButton>
        <Brand collapsed={false} />
      </header>
      {drawer && (
        <Drawer label="Menu" onClose={() => setDrawer(false)}>
          {(close) => (
            <>
              <div className="px-4 pb-2"><Brand collapsed={false} /></div>
              <Nav collapsed={false} alerts={alerts} onNavigate={close} touch />
              <UserBlock collapsed={false} touch />
            </>
          )}
        </Drawer>
      )}

      <main id="main" tabIndex={-1} className="relative z-10 min-w-0 flex-1 outline-none">
        {/* one shared route transition: fade + slight rise (remounts per route) */}
        <div key={loc.pathname} className="mx-auto w-full max-w-[1280px] animate-page-in px-4 py-6 md:px-8 md:py-8">{children}</div>
      </main>
    </div>
  );
}
