import { useEffect, useState } from "react";
import { api, download } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Alert, Button, Card, CardHeader, Confirm, Field, Input, PageHeader, RadioCard, SectionTitle, Skeleton, cn, useToast, usePoll } from "../components/ui/index.js";
import { useEffects } from "../hooks/useEffects.jsx";

function ServiceRow({ label, s, note }) {
  return (
    <li className="flex items-center justify-between gap-3 border-b border-line py-2.5 text-sm last:border-b-0">
      <span className="flex items-center gap-2"><span className={cn("size-2 rounded-full", s?.ok ? "bg-success-fill" : "bg-danger-fill")} aria-hidden="true" />{label}</span>
      <span className="text-13 text-muted">{s?.ok ? "running" : "not available"}{note ? ` - ${note}` : ""}</span>
    </li>
  );
}

// Live map of the local services: lines flow (animated dashes) while both ends are healthy
function Topology({ health }) {
  const ok = (x) => !!x?.ok;
  const N = [
    { id: "web", x: 6, y: 66, label: "Browser", ok: true },
    { id: "api", x: 136, y: 66, label: "Backend", ok: ok(health.backend) },
    { id: "db", x: 282, y: 8, label: "MongoDB", ok: ok(health.mongodb) },
    { id: "ai", x: 282, y: 124, label: "AI service", ok: ok(health.ai) },
    { id: "llm", x: 412, y: 124, label: "Ollama", ok: ok(health.ollama) },
  ];
  const by = Object.fromEntries(N.map((n) => [n.id, n]));
  const W = 98, H = 38;
  const L = [["web", "api"], ["api", "db"], ["api", "ai"], ["ai", "llm"]];
  return (
    <svg viewBox="0 0 520 170" role="img" aria-label="Service connections" className="mb-4 w-full">
      {L.map(([a, b]) => {
        const A = by[a], B = by[b], good = A.ok && B.ok;
        const x1 = A.x + W, y1 = A.y + H / 2, x2 = B.x, y2 = B.y + H / 2, mx = (x1 + x2) / 2;
        return <path key={a + b} d={`M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`} fill="none" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={good ? "7 6" : "2 7"} className={cn(good ? "fx-loop animate-dash stroke-success-fill" : "stroke-danger")} />;
      })}
      {N.map((n) => (
        <g key={n.id}>
          <rect x={n.x} y={n.y} width={W} height={H} rx="10" strokeWidth="1.5" className={cn("fill-surface-2", n.ok ? "stroke-success-fill" : "stroke-danger")} />
          <circle cx={n.x + 14} cy={n.y + H / 2} r="4" className={cn(n.ok ? "fill-success-fill" : "fill-danger")} />
          <text x={n.x + 26} y={n.y + H / 2 + 4.5} fontSize="13" fontWeight="600" className="fill-fg">{n.label}</text>
        </g>
      ))}
    </svg>
  );
}

const EFFECT_OPTIONS = [
  ["auto", "Auto (recommended)", "Full effects on desktop. Reduced on phones, low-power devices and while the AI is writing."],
  ["full", "Full", "3D scene, tilt, glow and looping motion everywhere (your system's reduced-motion setting still wins)."],
  ["reduced", "Reduced", "Flat and calm: no 3D scene, no looping motion. Fastest on slow computers."],
];

function EffectsCard() {
  const { mode, setMode, level, reason } = useEffects();
  return (
    <Card>
      <CardHeader title="Visual effects" description="Controls the 3D scene, tilt, glow and animation." />
      <fieldset className="grid gap-2.5">
        <legend className="sr-only">Visual effects level</legend>
        {EFFECT_OPTIONS.map(([v, title, desc]) => (
          <RadioCard key={v} name="effects" value={v} checked={mode === v} onChange={() => setMode(v)} title={title} description={desc} />
        ))}
      </fieldset>
      <p className="mt-3 text-13 text-muted">Currently: <strong className="font-semibold text-fg">{level === "full" ? "full effects" : "reduced effects"}</strong>{level === "reduced" && reason ? ` (${reason})` : ""}.</p>
    </Card>
  );
}

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [err, setErr] = useState("");
  const [health, setHealth] = useState(null);
  const [del, setDel] = useState(false);
  const load = () => api("/health").then(setHealth).catch(() => setHealth({ backend: { ok: false } }));
  useEffect(() => { load(); }, []);
  usePoll(load, 10000);

  async function saveProfile(e) {
    e.preventDefault(); setErr("");
    try {
      const body = { name };
      if (pw.newPassword) Object.assign(body, pw);
      const d = await api("/auth/me", { method: "PUT", body });
      setUser(d.user); setPw({ currentPassword: "", newPassword: "" }); toast("Profile saved");
    } catch (x) { setErr(x.message); }
  }
  return (
    <>
      <PageHeader title="Settings" description="Account, local services and data." />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <form onSubmit={saveProfile} noValidate>
            <CardHeader title="Profile" />
            {err && <Alert tone="error" className="mb-4">{err}</Alert>}
            <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Email"><Input value={user.email} disabled /></Field>
            <SectionTitle className="mt-6">Change password</SectionTitle>
            <Field label="Current password"><Input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" /></Field>
            <Field label="New password" hint="At least 8 characters"><Input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" /></Field>
            <Button type="submit" variant="primary">Save</Button>
          </form>
        </Card>
        <Card>
          <CardHeader title="Local services" />
          {health && <Topology health={health} />}
          {!health ? <div className="space-y-2" role="status" aria-label="Checking"><Skeleton className="h-8" /><Skeleton className="h-8" /><Skeleton className="h-8" /></div> : (
            <ul>
              <ServiceRow label="BlogBuddy server" s={health.backend} />
              <ServiceRow label="MongoDB (data, vector evidence)" s={health.mongodb} />
              <ServiceRow label="AI service (BGE-small, DeBERTa-v3, spaCy)" s={health.ai} note={health.ai?.busy ? "busy writing" : health.ai?.error} />
              <ServiceRow label={`Ollama (${health.ollama?.model || "qwen2.5"})`} s={health.ollama} note={health.ollama?.ok && !health.ollama?.has_model ? "model not installed" : ""} />
              <ServiceRow label="Scheduler (publishing and re-checks)" s={health.scheduler} />
            </ul>
          )}
          <p className="mt-3 border-t border-line pt-3 text-xs text-muted">{health?.redis?.note}</p>
        </Card>
      </div>
      <div className="mt-4"><EffectsCard /></div>
      <Card className="mt-4">
        <CardHeader title="Data" description="Everything stays on this computer. You can export verification results for evaluation (accuracy, precision, recall, F1) or delete your account and all stored data." />
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => download("/evaluation/claims?format=csv", "blogbuddy-claims.csv").catch((e) => toast(e.message, "error"))}>Export claim labels (CSV)</Button>
          <Button variant="destructive" onClick={() => setDel(true)}>Delete my account and data</Button>
        </div>
      </Card>
      {del && <Confirm danger title="Delete your account?" message="All projects, posts, sources and schedules inside BlogBuddy will be permanently deleted. Posts already published on your websites stay there." confirmLabel="Delete everything" onClose={() => setDel(false)} onConfirm={async () => { await api("/auth/me", { method: "DELETE" }); logout(); }} />}
    </>
  );
}
