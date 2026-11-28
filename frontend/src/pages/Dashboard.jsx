import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, FileSearch, FolderKanban, Plus, Rocket } from "lucide-react";
import { api, fmtDate } from "../api.js";
import { Alert, Button, Card, CardHeader, EmptyState, PageHeader, PageSkeleton, Stat, StatusBadge, Table, TableWrap, Td, Th, Tr, stagger, usePoll } from "../components/ui/index.js";
import { Magnetic, PipelineBeam } from "../components/fx/index.js";

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const load = () => api("/dashboard").then(setD).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  usePoll(load, 5000, true);
  if (err) return <Alert tone="error">{err}</Alert>;
  if (!d) return <PageSkeleton />;
  const s = d.stats;
  return (
    <>
      <PageHeader title="Dashboard" description="Your projects, drafts, schedules and freshness alerts at a glance." actions={<Magnetic><Button as={Link} to="/projects" variant="primary" leadingIcon={<Plus className="size-4" aria-hidden="true" />}>New blog</Button></Magnetic>} />
      {d.running && (
        <Card className="fx-border mb-4 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-sm"><strong className="font-semibold">Writing in progress:</strong> {d.running.topic} <StatusBadge status={d.running.status} /></div>
            <Button as={Link} to={`/posts/${d.running._id}`} size="sm">Watch progress</Button>
          </div>
          <PipelineBeam status={d.running.status} className="mx-auto mt-3 max-w-2xl" />
        </Card>
      )}
      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[["Projects", s.projects, FolderKanban], ["In review", s.inReview, FileSearch], ["Scheduled", s.scheduled, CalendarClock], ["Published", s.published, Rocket]].map(([l, n, Icon], i) => (
          <div key={l} className="animate-rise" style={stagger(i)}><Stat label={l} value={n} icon={Icon} /></div>
        ))}
      </div>
      {d.failedJobs > 0 && <Alert tone="warn" className="mb-4">{d.failedJobs} background job(s) failed. Open the post to see the reason and retry.</Alert>}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader title="Freshness alerts" actions={<Link to="/alerts" className="text-13 font-medium text-accent-text hover:underline">View all</Link>} />
          {d.alerts.length === 0 ? <p className="text-sm text-muted">No alerts. Published posts are re-checked automatically.</p> : (
            <ul className="space-y-3">
              {d.alerts.map((a) => (
                <li key={a._id}>
                  <Link to={`/posts/${a.postId}`} className="font-medium text-fg hover:text-accent-text">{a.postTitle}</Link>
                  <div className="text-13 text-muted">{a.detail}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Scheduled posts" />
          {d.scheduled.length === 0 ? <p className="text-sm text-muted">Nothing scheduled.</p> : (
            <ul className="space-y-3">
              {d.scheduled.map((p) => (
                <li key={p._id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                  <Link to={`/posts/${p._id}`} className="min-w-0 truncate font-medium text-fg hover:text-accent-text">{p.title}</Link>
                  <span className="text-13 text-muted">{fmtDate(p.scheduledAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card className="mt-4 p-0 md:p-0">
        <div className="px-4 pt-4 md:px-5 md:pt-5"><CardHeader title="Recent activity" className="mb-1" /></div>
        {d.recent.length === 0 ? <EmptyState title="No blogs yet">Create a project, then start your first evidence-grounded article.</EmptyState> : (
          <TableWrap>
            <Table>
              <thead><tr><Th>Topic</Th><Th>Status</Th><Th>SEO</Th><Th>Updated</Th></tr></thead>
              <tbody>
                {d.recent.map((p, i) => (
                  <Tr key={p._id} index={i}>
                    <Td><Link to={`/posts/${p._id}`} className="font-medium text-accent-text hover:underline">{p.title || p.topic}</Link></Td>
                    <Td><StatusBadge status={p.status} /></Td>
                    <Td className="tabular-nums">{p.seo ? `${p.seo.score}/100` : "-"}</Td>
                    <Td className="text-13 text-muted">{fmtDate(p.updatedAt)}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </TableWrap>
        )}
      </Card>
    </>
  );
}
