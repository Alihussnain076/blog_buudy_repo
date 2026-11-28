import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { api, fmtDate } from "../api.js";
import {
  Alert, Button, Card, CardHeader, Chip, Confirm, DD, DT, DescriptionList, EmptyState, Field, Input, PageHeader, PageSkeleton, Select, StatusBadge,
  Table, TableWrap, Tabs, Td, Textarea, Th, Tr, cn, useToast,
} from "../components/ui/index.js";

const TABS = [{ key: "posts", label: "Posts" }, { key: "website", label: "Website" }, { key: "style", label: "Writing style" }, { key: "settings", label: "Settings" }];

export default function ProjectPage() {
  const { id } = useParams();
  const [tab, setTab] = useState("posts");
  const [data, setData] = useState(null);
  const load = () => api(`/projects/${id}`).then(setData);
  useEffect(() => { load(); }, [id]);
  if (!data) return <PageSkeleton />;
  const { project, posts } = data;
  return (
    <>
      <PageHeader
        title={project.name}
        description={`${project.siteUrl || "No site URL set"} · ${project.connection ? `connected to ${project.connection.platform}` : "no website connected yet"}`}
        actions={<Button as={Link} to={`/projects/${id}/new`} variant="primary" leadingIcon={<Plus className="size-4" aria-hidden="true" />}>New blog post</Button>}
      />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      <div role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === "posts" && <PostsTab posts={posts} id={id} />}
        {tab === "website" && <WebsiteTab project={project} reload={load} />}
        {tab === "style" && <StyleTab project={project} reload={load} />}
        {tab === "settings" && <SettingsTab project={project} reload={load} />}
      </div>
    </>
  );
}

function PostsTab({ posts, id }) {
  if (!posts.length) {
    return (
      <Card>
        <EmptyState title="No posts in this project" action={<Button as={Link} to={`/projects/${id}/new`} variant="primary">Create the first post</Button>}>
          Start your first article: BlogBuddy researches, writes, verifies and scores it.
        </EmptyState>
      </Card>
    );
  }
  return (
    <Card className="p-0 md:p-0">
      <TableWrap>
        <Table>
          <thead><tr><Th>Post</Th><Th>Status</Th><Th>Claims</Th><Th>SEO</Th><Th>Updated</Th></tr></thead>
          <tbody>
            {posts.map((p, i) => (
              <Tr key={p._id} index={i}>
                <Td><Link to={`/posts/${p._id}`} className="font-medium text-accent-text hover:underline">{p.title || p.topic}</Link></Td>
                <Td><StatusBadge status={p.status} /></Td>
                <Td className="text-13 whitespace-nowrap">{p.claimCounts ? `${p.claimCounts.verified} ✓ · ${p.claimCounts.conflicted} ✗ · ${p.claimCounts.unverified} ?` : "-"}</Td>
                <Td className="tabular-nums">{p.seo ? `${p.seo.score}/100` : "-"}</Td>
                <Td className="text-13 whitespace-nowrap text-muted">{fmtDate(p.updatedAt)}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </TableWrap>
    </Card>
  );
}

function WebsiteTab({ project, reload }) {
  const toast = useToast();
  const [platforms, setPlatforms] = useState([]);
  const c = project.connection;
  const [f, setF] = useState({ platform: c?.platform || "demo", baseUrl: c?.baseUrl || "", username: c?.username || "", secret: "" });
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState(null);
  useEffect(() => { api("/projects/platforms").then((d) => setPlatforms(d.platforms)); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setBusy("save"); setErr({}); setMsg(null);
    try { await api(`/projects/${project._id}/connection`, { method: "PUT", body: f }); setF({ ...f, secret: "" }); await reload(); toast("Connection saved. Press Test connection."); }
    catch (x) { setErr({ [x.data?.field || "form"]: x.message }); } finally { setBusy(""); }
  }
  async function test() {
    setBusy("test"); setMsg(null);
    try { const d = await api(`/projects/${project._id}/connection/test`, { method: "POST" }); setMsg({ ok: true, text: d.message }); }
    catch (x) { setMsg({ ok: false, text: x.message }); } finally { setBusy(""); reload(); }
  }
  async function remove() { await api(`/projects/${project._id}/connection`, { method: "DELETE" }); await reload(); toast("Website disconnected"); }
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card>
        <form onSubmit={save} noValidate>
          <CardHeader title="Connect your website" description="BlogBuddy publishes only to sites that expose an API and that you authorise. WordPress is supported first; the built-in demo site lets you try publishing without any account." />
          {err.form && <Alert tone="error" className="mb-4">{err.form}</Alert>}
          <Field label="Website type"><Select value={f.platform} onChange={set("platform")}>{platforms.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</Select></Field>
          {f.platform === "wordpress" && <>
            <Field label="Website address" error={err.baseUrl} hint="Example: https://myblog.com"><Input value={f.baseUrl} onChange={set("baseUrl")} /></Field>
            <Field label="WordPress username" error={err.username}><Input value={f.username} onChange={set("username")} autoComplete="off" /></Field>
            <Field label="Application Password" error={err.secret} hint={c?.hasSecret ? "A password is saved (hidden). Type a new one only to replace it." : "Create it in WordPress: Users > Profile > Application Passwords"}><Input type="password" value={f.secret} onChange={set("secret")} autoComplete="new-password" /></Field>
          </>}
          {f.platform === "custom" && <>
            <Alert tone="info" className="mb-4">Works with any deployed site (MERN, Next.js, Django...). Add the 4 small BlogBuddy endpoints to your site first: see <strong>docs/connect-mern-site.md</strong> in the BlogBuddy folder (copy-paste code included).</Alert>
            <Field label="BlogBuddy API address of your site" error={err.baseUrl} hint="Example: https://mysite.com/api/blogbuddy"><Input value={f.baseUrl} onChange={set("baseUrl")} placeholder="https://mysite.com/api/blogbuddy" /></Field>
            <Field label="Secret key" error={err.secret} hint={c?.hasSecret ? "A key is saved (hidden). Type a new one only to replace it." : "The same value as BLOGBUDDY_KEY in your site's environment"}><Input type="password" value={f.secret} onChange={set("secret")} autoComplete="new-password" /></Field>
          </>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="primary" loading={busy === "save"} disabled={!!busy}>Save connection</Button>
            {c && <Button onClick={test} loading={busy === "test"} disabled={!!busy}>Test connection</Button>}
            {c && <Button variant="ghost" onClick={remove}>Disconnect</Button>}
          </div>
          {msg && <Alert tone={msg.ok ? "ok" : "error"} className="mt-4">{msg.text}</Alert>}
          <p className="mt-4 border-t border-line pt-3 text-xs text-muted">Credentials are stored encrypted on this computer and are never shown again or written to logs.</p>
        </form>
      </Card>
      <Card>
        <CardHeader title="Status" />
        {c ? (
          <DescriptionList>
            <DT>Type</DT><DD>{c.platform}</DD><DT>Address</DT><DD>{c.baseUrl}</DD>{c.username && <><DT>User</DT><DD>{c.username}</DD></>}
            <DT>Status</DT><DD><span className="inline-flex items-center gap-1.5"><span className={cn("size-2 rounded-full", c.status === "connected" ? "bg-success-fill" : "bg-danger-fill")} aria-hidden="true" />{c.status}</span></DD>
            <DT>Last test</DT><DD>{fmtDate(c.testedAt)}</DD>
          </DescriptionList>
        ) : <p className="text-sm text-muted">No website connected.</p>}
        {c?.platform === "demo" && <p className="mt-4 text-13">Your published posts appear at <a className="text-accent-text hover:underline" href={c.baseUrl} target="_blank" rel="noreferrer">{c.baseUrl}</a></p>}
      </Card>
    </div>
  );
}

function StyleTab({ project, reload }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const s = project.style;
  async function analyze(source) {
    setBusy(source); setErr("");
    try { await api(`/projects/${project._id}/style/analyze`, { method: "POST", body: { source, text } }); await reload(); toast("Style profile saved"); }
    catch (x) { setErr(x.message); } finally { setBusy(""); }
  }
  async function toggle() { await api(`/projects/${project._id}`, { method: "PUT", body: { styleEnabled: project.styleEnabled === false } }); reload(); }
  async function remove() { await api(`/projects/${project._id}/style`, { method: "DELETE" }); reload(); toast("Style profile removed"); }
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader title="Analyse your writing style" description="BlogBuddy measures sentence length, frequent words and formality (spaCy) and adds the result to the writing prompt so new posts sound like your site." />
        {err && <Alert tone="error" className="mb-4">{err}</Alert>}
        <Button variant="primary" onClick={() => analyze("site")} loading={busy === "site"} disabled={!!busy || !project.connection}>Analyse my site's existing posts</Button>
        {!project.connection && <p className="mt-1.5 text-xs text-subtle">Connect a website first, or paste sample text below.</p>}
        <hr className="my-5 border-line" />
        <Field label="Or paste sample text of your writing" hint="At least 50 words (a few of your articles is best)"><Textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} /></Field>
        <Button onClick={() => analyze("text")} loading={busy === "text"} disabled={!!busy || text.trim().split(/\s+/).length < 50}>Analyse pasted text</Button>
      </Card>
      <Card>
        <CardHeader title="Current style profile" />
        {!s ? <p className="text-sm text-muted">No profile yet. Without one, BlogBuddy uses the writing style you pick for each post.</p> : (
          <>
            <DescriptionList className="grid-cols-[8.5rem_1fr]">
              <DT>Average sentence</DT><DD>{s.avg_sentence_length} words</DD>
              <DT>Formality</DT><DD>{s.formality_label} ({s.formality_score})</DD>
              <DT>Frequent words</DT><DD><div className="flex flex-wrap gap-1.5">{s.frequent_words.map((w) => <Chip key={w}>{w}</Chip>)}</div></DD>
              <DT>Based on</DT><DD>{s.origin} · {s.word_count} words · {s.engine}</DD>
              <DT>Analysed</DT><DD>{fmtDate(s.analyzedAt)}</DD>
            </DescriptionList>
            <div className="mt-4 flex gap-2"><Button onClick={toggle}>{project.styleEnabled === false ? "Turn on" : "Turn off"}</Button><Button variant="ghost" onClick={remove}>Remove profile</Button></div>
            <p className={cn("mt-3 text-13", project.styleEnabled === false && "text-muted")}>{project.styleEnabled === false ? "The profile is currently turned off." : "The profile is applied to new posts."}</p>
          </>
        )}
      </Card>
    </div>
  );
}

function SettingsTab({ project, reload }) {
  const toast = useToast();
  const nav = useNavigate();
  const [f, setF] = useState({ name: project.name, siteUrl: project.siteUrl || "", seoGoals: project.seoGoals || "" });
  const [err, setErr] = useState({});
  const [del, setDel] = useState(false);
  async function save(e) {
    e.preventDefault(); setErr({});
    try { await api(`/projects/${project._id}`, { method: "PUT", body: f }); await reload(); toast("Saved"); } catch (x) { setErr({ [x.data?.field || "form"]: x.message }); }
  }
  return (
    <div className="max-w-xl space-y-4">
      <Card>
        <form onSubmit={save} noValidate>
          <CardHeader title="Project settings" />
          {err.form && <Alert tone="error" className="mb-4">{err.form}</Alert>}
          <Field label="Name" error={err.name}><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Site URL" error={err.siteUrl}><Input value={f.siteUrl} onChange={(e) => setF({ ...f, siteUrl: e.target.value })} /></Field>
          <Field label="Default SEO goals"><Input value={f.seoGoals} onChange={(e) => setF({ ...f, seoGoals: e.target.value })} /></Field>
          <Button type="submit" variant="primary">Save</Button>
        </form>
      </Card>
      <Card>
        <CardHeader title="Delete project" description="Removes all drafts, sources, embeddings, reports and schedules of this project. Posts already published on your website are not touched." />
        <Button variant="destructive" onClick={() => setDel(true)}>Delete project</Button>
      </Card>
      {del && <Confirm danger title="Delete this project?" message="This permanently deletes everything in the project inside BlogBuddy." confirmLabel="Delete" onClose={() => setDel(false)} onConfirm={async () => { await api(`/projects/${project._id}`, { method: "DELETE" }); toast("Project deleted"); nav("/projects"); }} />}
    </div>
  );
}
