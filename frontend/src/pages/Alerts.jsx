import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { api, fmtDate } from "../api.js";
import { Badge, Button, Card, Chip, EmptyState, PageHeader, Skeleton, stagger, useToast } from "../components/ui/index.js";

const FILTERS = ["open", "approved", "dismissed", "all"];

// wraps the figures of a sentence so old and new numbers stand out
function Marked({ text, nums = [], tone }) {
  const parts = text.split(/(\d[\d,]*(?:\.\d+)?)/g);
  return parts.map((p, i) => {
    const isNum = /^\d/.test(p);
    if (!isNum) return <span key={i}>{p}</span>;
    const hot = tone === "new" ? nums.includes(p.replace(/,/g, "")) : true;
    return <mark key={i} className={hot ? (tone === "new" ? "animate-tick rounded-sm bg-success-fill/25 px-0.5 font-semibold text-fg" : "rounded-sm bg-danger-fill/20 px-0.5 font-semibold text-fg line-through decoration-danger") : "bg-transparent text-inherit"}>{p}</mark>;
  });
}

export default function Alerts() {
  const [alerts, setAlerts] = useState(null);
  const [filter, setFilter] = useState("open");
  const [busy, setBusy] = useState("");
  const toast = useToast();
  const load = () => api(`/alerts${filter === "all" ? "" : `?status=${filter}`}`).then((d) => setAlerts(d.alerts));
  useEffect(() => { load(); const t = setInterval(load, 6000); return () => clearInterval(t); }, [filter]);

  async function act(a, what) {
    setBusy(a._id + what);
    try {
      const d = await api(`/alerts/${a._id}/${what}`, { method: "POST" });
      toast(d.started ? "Update started: the section is being rewritten, re-verified and republished. Follow it on the post page." : what === "dismiss" ? "Alert dismissed" : "Done");
      load();
    } catch (e) { toast(e.message, "error"); } finally { setBusy(""); }
  }
  return (
    <>
      <PageHeader title="Freshness alerts" description="Living Content re-checks the sources of your published posts. Nothing changes on your live site until you approve." />
      <div role="group" aria-label="Filter alerts" className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((s) => <Chip key={s} selected={filter === s} onClick={() => setFilter(s)}>{s[0].toUpperCase() + s.slice(1)}</Chip>)}
      </div>
      {!alerts ? <div className="space-y-3">{[0, 1].map((i) => <Skeleton key={i} className="h-32" />)}</div> : alerts.length === 0 ? <Card><EmptyState title="No alerts">When a cited source changes or disappears you will see it here.</EmptyState></Card> : (
        <div className="space-y-4">
          {alerts.map((a, i) => (
            <Card key={a._id} className="animate-rise" style={stagger(i)}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/posts/${a.postId}`} className="font-semibold text-fg hover:text-accent-text">{a.postTitle}</Link>
                  <Badge tone={a.status === "open" ? "warning" : "neutral"}>{a.status}</Badge>
                  <Badge tone="accent">{a.type === "broken-source" ? "source unreachable" : a.result}</Badge>
                </div>
                <span className="text-13 text-muted">{fmtDate(a.createdAt)}</span>
              </div>
              <p className="mt-2 text-sm text-fg">{a.detail}</p>
              {a.type === "changed" && (
                <div className="mt-3 grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]">
                  <div className="rounded-md border border-danger-line bg-danger-soft p-3 text-13"><strong className="font-semibold">Your statement</strong><br /><Marked text={a.claimText} tone="old" /></div>
                  <div className="hidden place-items-center md:grid" aria-hidden="true"><span className="fx-loop grid size-9 animate-float place-items-center rounded-full bg-gradient-to-br from-accent to-[#d946ef] text-white shadow-glow"><ArrowRight className="size-4" /></span></div>
                  <div className="rounded-md border border-success-line bg-success-soft p-3 text-13"><strong className="font-semibold">Source now says</strong><br />{a.newEvidence ? <Marked text={a.newEvidence.slice(0, 380) + (a.newEvidence.length > 380 ? "..." : "")} nums={a.newNumbers || []} tone="new" /> : "(no matching passage)"}{a.newNumbers?.length > 0 && <div className="mt-1.5 text-xs">New figures: {a.newNumbers.join(", ")}</div>}</div>
                </div>
              )}
              <div className="mt-3 break-all text-13 text-muted">Source: <a className="text-accent-text hover:underline" href={a.url} target="_blank" rel="noreferrer">{a.url}</a></div>
              {a.status === "open" && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {a.type === "changed" ? <Button variant="primary" loading={busy === a._id + "approve"} disabled={!!busy} onClick={() => act(a, "approve")}>Approve update</Button> : <Button loading={busy === a._id + "approve"} disabled={!!busy} onClick={() => act(a, "approve")}>Acknowledge</Button>}
                  <Button variant="ghost" disabled={!!busy} onClick={() => act(a, "dismiss")}>Dismiss</Button>
                  <span className="text-13 text-muted">Approving rewrites only the affected section, re-verifies it and updates the live post.</span>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
