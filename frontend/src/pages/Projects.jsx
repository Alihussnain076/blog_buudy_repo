import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FolderKanban, Plus } from "lucide-react";
import { api } from "../api.js";
import { Magnetic, Tilt } from "../components/fx/index.js";
import { Alert, Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Skeleton, stagger, useToast } from "../components/ui/index.js";

export default function Projects() {
  const [projects, setProjects] = useState(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", siteUrl: "", seoGoals: "" });
  const [err, setErr] = useState({});
  const nav = useNavigate();
  const toast = useToast();
  useEffect(() => { api("/projects").then((d) => setProjects(d.projects)); }, []);

  async function create(e) {
    e.preventDefault();
    setErr({});
    try {
      const d = await api("/projects", { method: "POST", body: form });
      toast("Project created");
      nav(`/projects/${d.project._id}`);
    } catch (x) { setErr({ [x.data?.field || "form"]: x.message }); }
  }

  const newButton = <Magnetic><Button variant="primary" leadingIcon={<Plus className="size-4" aria-hidden="true" />} onClick={() => setOpen(true)}>New project</Button></Magnetic>;
  return (
    <>
      <PageHeader title="Projects" description="Each project is one website with its own settings, style, drafts and history." actions={newButton} />
      {!projects ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : projects.length === 0 ? (
        <Card><EmptyState title="No projects yet" action={newButton}>Create your first project to start writing.</EmptyState></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p, i) => (
            <Link key={p._id} to={`/projects/${p._id}`} className="group block animate-rise rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" style={stagger(i)}>
              <Tilt max={5} className="h-full rounded-lg">
                <Card tilt={false} className="fx-border h-full transition-shadow duration-200 ease-enter group-hover:shadow-glow">
                  <span className="mb-3 grid size-10 place-items-center rounded-xl bg-gradient-to-br from-accent to-[#d946ef] text-white shadow-glow [transform:translateZ(26px)]" aria-hidden="true"><FolderKanban className="size-5" /></span>
                  <h3 className="text-base font-semibold text-fg [transform:translateZ(14px)]">{p.name}</h3>
                  <p className="mb-3 mt-0.5 truncate text-13 text-muted">{p.siteUrl || "No site URL"} {p.connection && <>· {p.connection.platform}</>}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge>{p.counts.posts} posts</Badge>
                    <Badge tone="warning">{p.counts.drafts} drafts</Badge>
                    <Badge tone="accent">{p.counts.scheduled} scheduled</Badge>
                    <Badge tone="success">{p.counts.published} live</Badge>
                    {p.counts.alerts > 0 && <Badge tone="danger">{p.counts.alerts} alerts</Badge>}
                  </div>
                </Card>
              </Tilt>
            </Link>
          ))}
        </div>
      )}
      {open && (
        <Modal title="New project" onClose={() => setOpen(false)}>
          <form onSubmit={create} noValidate>
            {err.form && <Alert tone="error" className="mb-4">{err.form}</Alert>}
            <Field label="Project name" error={err.name}><Input data-autofocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="My company blog" /></Field>
            <Field label="Site URL (optional)" error={err.siteUrl}><Input value={form.siteUrl} onChange={(e) => setForm({ ...form, siteUrl: e.target.value })} placeholder="https://example.com" /></Field>
            <Field label="Default SEO goals (optional)"><Input value={form.seoGoals} onChange={(e) => setForm({ ...form, seoGoals: e.target.value })} placeholder="rank for beginner guides" /></Field>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" variant="primary">Create project</Button></div>
          </form>
        </Modal>
      )}
    </>
  );
}
