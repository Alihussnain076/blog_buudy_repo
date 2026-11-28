import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Check, Download, ExternalLink, X } from "lucide-react";
import { api, download, fmtDate } from "../api.js";
import {
  Alert, Button, Card, Chip, Confirm, DD, DT, DescriptionList, Field, Input, Modal, PageHeader, PageSkeleton, ScoreRing, Spinner,
  StatusBadge, Textarea, cn, useToast, usePoll,
} from "../components/ui/index.js";
import { Burst, BrandLoader, PipelineBeam } from "../components/fx/index.js";

const PROCESSING = ["Draft", "Researching", "Indexing", "Generating", "Verifying", "SEO Analysis"];
const EDITABLE = ["In Review", "Approved", "Failed"];

export default function PostPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = () => api(`/posts/${id}`).then(setData).catch((e) => setError(e.message));
  useEffect(() => { setData(null); load(); }, [id]);
  const status = data?.post.status;
  const live = !data || PROCESSING.includes(status) || ["Publishing", "Updating"].includes(status);
  usePoll(load, 3000, live || ["Published", "Update Pending", "Scheduled"].includes(status), [status]);

  if (error) return <Alert tone="error">{error}</Alert>;
  if (!data) return <PageSkeleton />;
  const { post } = data;
  if (!post.sections?.length) return <Progress post={post} reload={load} />;
  return <Editor data={data} reload={load} />;
}

// ------------------------------------------------------------------ progress while the AI is working
function Progress({ post, reload }) {
  const nav = useNavigate();
  const toast = useToast();
  const failed = post.status === "Failed";
  async function retry() {
    try { await api(`/posts/${post._id}/retry`, { method: "POST" }); reload(); } catch (e) { toast(e.message, "error"); }
  }
  return (
    <>
      <PageHeader title={post.topic} description="BlogBuddy is researching and writing. This runs in the background on your computer." actions={<StatusBadge status={post.status} />} />
      {!failed && (
        <Card className="fx-border mb-4 overflow-hidden">
          <div className="flex flex-wrap items-center gap-4">
            <BrandLoader label="AI at work" />
            <div className="min-w-0"><h3 className="text-base font-semibold text-fg">AI at work</h3><p className="text-13 text-muted">Each step lights up for real as the pipeline finishes it.</p></div>
          </div>
          <PipelineBeam status={post.status} size="lg" className="mx-auto mt-2 max-w-3xl" />
        </Card>
      )}
      {failed && (
        <Alert tone="error" className="mb-4">
          <strong className="font-semibold">Generation failed.</strong> {post.error}
          <div className="mt-2 flex gap-2"><Button size="sm" variant="primary" onClick={retry}>Retry</Button><Button size="sm" onClick={() => api(`/posts/${post._id}`, { method: "DELETE" }).then(() => nav("/history"))}>Discard</Button></div>
        </Alert>
      )}
      <Card>
        <h3 className="mb-3 text-sm font-semibold text-fg">{failed ? "What happened" : <Spinner label="Working..." />}</h3>
        <div className="max-h-64 overflow-auto rounded-md border border-line bg-surface-2 p-3 font-mono text-13 text-muted" aria-live="polite">
          {(post.jobLog || []).map((l, i) => <div key={i} className="py-0.5">› {l}</div>)}{!post.jobLog?.length && <div>Starting...</div>}
        </div>
        <p className="mt-4 border-t border-line pt-3 text-xs text-muted">Steps: web research and cleaning → BGE-small embeddings → outline and sections written by the local Qwen model from the evidence only → DeBERTa-v3 checks every claim → SEO and readability scoring. Then it is yours to review.</p>
      </Card>
    </>
  );
}

// ------------------------------------------------------------------ review editor
function Editor({ data, reload }) {
  const { post, project, alerts, logs } = data;
  const toast = useToast();
  const nav = useNavigate();
  const editable = EDITABLE.includes(post.status);
  const [meta, setMeta] = useState({ title: post.title, metaDescription: post.metaDescription, keyword: post.keyword });
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState("");
  const [sel, setSel] = useState(null);
  const [modal, setModal] = useState(null);
  const [burst, setBurst] = useState(false);
  const prevStatus = useRef(post.status);
  useEffect(() => {
    if (post.status === "Published" && ["Approved", "Publishing", "Scheduled"].includes(prevStatus.current)) setBurst(true);
    prevStatus.current = post.status;
  }, [post.status]);

  useEffect(() => { if (!dirty) setMeta({ title: post.title, metaDescription: post.metaDescription, keyword: post.keyword }); }, [post.title, post.metaDescription, post.keyword]);

  const run = async (key, fn, okMsg) => {
    setBusy(key);
    try { const r = await fn(); await reload(); if (okMsg) toast(okMsg); return r; }
    catch (e) { toast(e.message, "error"); throw e; } finally { setBusy(""); }
  };
  const call = (path, method = "POST", body) => api(`/posts/${post._id}${path}`, { method, body });
  const saveMeta = () => run("meta", () => call("/meta", "PUT", meta), "Saved and SEO re-scored").then(() => setDirty(false)).catch(() => {});
  const approve = async (confirm) => {
    try { await run("approve", () => call("/approve", "POST", { confirm }), "Approved. You can now publish or schedule it."); }
    catch (e) { /* handled by needsConfirm below */ }
  };
  async function tryApprove() {
    try { await call("/approve", "POST", {}); await reload(); toast("Approved. You can now publish or schedule it."); }
    catch (e) { if (e.data?.needsConfirm) setModal({ type: "approve", counts: e.data.counts }); else toast(e.message, "error"); }
  }

  const c = post.claimCounts || { verified: 0, conflicted: 0, unverified: 0 };
  const total = c.verified + c.conflicted + c.unverified || 1;
  const busyAI = ["Publishing", "Updating"].includes(post.status);
  const canEdit = editable && !busyAI;
  const edit = (k) => (e) => { setMeta({ ...meta, [k]: e.target.value }); setDirty(true); };
  const descLen = meta.metaDescription.length;

  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-x-3 gap-y-1">{post.topic}<StatusBadge status={post.status} /></span>}
        description={<><Link to={`/projects/${project._id}`} className="text-accent-text hover:underline">{project.name}</Link> · created {fmtDate(post.createdAt)}{post.versionNote ? ` · ${post.versionNote}` : ""}</>}
        actions={<>
          <Button size="sm" leadingIcon={<Download className="size-3.5" aria-hidden="true" />} onClick={() => download(`/posts/${post._id}/export?format=md`, `${post.slug || "post"}.md`)}>Export .md</Button>
          <Button size="sm" leadingIcon={<Download className="size-3.5" aria-hidden="true" />} onClick={() => download(`/posts/${post._id}/export?format=html`, `${post.slug || "post"}.html`)}>Export .html</Button>
        </>}
      />
      <div className="mb-4 space-y-3 empty:hidden">
        {post.status === "Failed" && <Alert tone="error"><strong className="font-semibold">{post.failedStep === "publish" ? "Publishing failed" : "Something failed"}:</strong> {post.error} Your article is safe.</Alert>}
        {post.warnings?.map((w, i) => <Alert tone="warn" key={i}>{w}</Alert>)}
        {post.status === "Update Pending" && <Alert tone="warn">A source of this post has changed. <Link to="/alerts">Review the freshness alert</Link>. The live post stays unchanged until you approve.</Alert>}
        {post.status === "Updating" && <Alert tone="info"><Spinner label="Updating the section, re-verifying it and republishing..." /></Alert>}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21.5rem]">
        <div className="min-w-0">
          <Card className="p-5 md:p-7">
            <div className="mb-5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5"><i className="size-3 rounded-sm bg-success-soft ring-1 ring-success-line" />Verified (cited)</span>
              <span className="inline-flex items-center gap-1.5"><i className="size-3 rounded-sm bg-danger-soft ring-1 ring-danger-line" />Conflicted</span>
              <span className="inline-flex items-center gap-1.5"><i className="size-3 rounded-sm bg-warning-soft ring-1 ring-warning-line" />Unverified</span>
              <span>Click a highlighted sentence to see its evidence.</span>
            </div>
            <input aria-label="Title" value={meta.title} disabled={!canEdit} onChange={edit("title")} className="-ml-1.5 w-full rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xl font-semibold tracking-tight text-fg transition-colors duration-150 md:text-2xl hover:border-line focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-accent disabled:hover:border-transparent" />
            <div className="mb-4 mt-2 rounded-md border border-line bg-surface-2 p-3">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 text-13">
                <label htmlFor="meta-desc" className="font-medium text-fg">Meta description</label>
                <span className={descLen >= 120 && descLen <= 160 ? "text-muted" : "text-danger"}>{descLen} characters (aim for 120-160)</span>
              </div>
              <Textarea id="meta-desc" rows={2} value={meta.metaDescription} disabled={!canEdit} onChange={edit("metaDescription")} />
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <label htmlFor="focus-kw" className="text-13 font-medium text-fg">Focus keyword</label>
                <Input id="focus-kw" className="max-w-64" value={meta.keyword || ""} disabled={!canEdit} onChange={edit("keyword")} />
                {dirty && <Button size="sm" variant="primary" loading={busy === "meta"} disabled={!!busy} onClick={saveMeta}>Save &amp; re-score</Button>}
              </div>
            </div>
            {post.sections.map((s) => <Section key={s.id} s={s} post={post} canEdit={canEdit} sel={sel} setSel={setSel} run={run} call={call} busy={busy} setModal={setModal} />)}
            {post.references.length > 0 && (
              <div className="mt-2 border-t border-line pt-4">
                <h2 className="mb-2 text-xl font-semibold text-fg">References</h2>
                <ol className="list-decimal space-y-1.5 pl-5 text-sm">{post.references.map((r) => <li key={r.n}><a href={r.url} target="_blank" rel="noreferrer" className="text-accent-text hover:underline">{r.title}</a> <span className="text-muted">({r.site}{r.date ? `, ${r.date}` : ""})</span></li>)}</ol>
              </div>
            )}
            <p className="mt-6 border-t border-line pt-3 text-xs text-muted">Labels are produced by an AI model (DeBERTa-v3). They help you check the text but can be wrong with numbers, long sentences and claims that need several sources. You remain responsible for everything you publish.</p>
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-6">
          <PublishPanel post={post} project={project} canEdit={canEdit} busy={busy} run={run} call={call} tryApprove={tryApprove} setModal={setModal} burst={burst} onBurstDone={() => setBurst(false)} />
          <Card>
            <h3 className="mb-3 text-sm font-semibold text-fg">Claim check</h3>
            <div className="mb-3 flex h-2 origin-left animate-bar-in overflow-hidden rounded-full bg-surface-3" role="img" aria-label={`${c.verified} verified, ${c.conflicted} conflicted, ${c.unverified} unverified`}>
              <span className="bg-success-fill" style={{ width: `${(c.verified / total) * 100}%` }} /><span className="bg-danger-fill" style={{ width: `${(c.conflicted / total) * 100}%` }} /><span className="bg-warning" style={{ width: `${(c.unverified / total) * 100}%` }} />
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 text-13"><span>✓ {c.verified} verified</span><span>✗ {c.conflicted} conflicted</span><span>? {c.unverified} unverified</span></div>
            <p className="mt-2 text-13 text-muted">{Math.round((c.verified / total) * 100)}% of checkable claims are verified. Only verified claims carry a citation.</p>
          </Card>
          {post.seo && <SeoCard seo={post.seo} />}
          <Card>
            <h3 className="mb-3 text-sm font-semibold text-fg">Sources researched ({post.sources.length})</h3>
            <ul className="list-disc space-y-1.5 pl-4 text-13">{post.sources.map((s) => <li key={s.id}><a href={s.url} target="_blank" rel="noreferrer" className="text-accent-text hover:underline">{s.title}</a> <span className="text-xs text-muted">{s.site}</span></li>)}</ul>
          </Card>
          {project.styleActive && <Card className="text-13"><strong className="font-semibold">Writing style</strong><br />The style profile of this project was applied when this post was written.</Card>}
          {["Published", "Update Pending", "Updating"].includes(post.status) && <LivingCard post={post} alerts={alerts} call={call} reload={reload} />}
          {logs.length > 0 && (
            <Card>
              <h3 className="mb-3 text-sm font-semibold text-fg">Publishing log</h3>
              <ul className="space-y-3">{logs.map((l) => <li key={l._id} className="text-13"><span className="inline-flex items-center gap-1.5"><span className={cn("size-2 rounded-full", l.ok ? "bg-success-fill" : "bg-danger-fill")} aria-hidden="true" />{l.action}: {l.message}</span><div className="text-xs text-muted">{fmtDate(l.at)}</div></li>)}</ul>
            </Card>
          )}
        </div>
      </div>

      {modal?.type === "approve" && (
        <Modal title="Approve with open warnings?" onClose={() => setModal(null)}>
          <p className="mb-2 text-sm">This article still has <strong>{modal.counts.conflicted}</strong> conflicted and <strong>{modal.counts.unverified}</strong> unverified claim(s). Conflicted claims contradict a source.</p>
          <p className="mb-5 text-13 text-muted">You can go back and edit or regenerate those sentences, or approve anyway because you checked them yourself.</p>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setModal(null)}>Go back and fix</Button><Button variant="primary" onClick={() => { setModal(null); approve(true); }}>Approve anyway</Button></div>
        </Modal>
      )}
      {modal?.type === "schedule" && <ScheduleModal post={post} onClose={() => setModal(null)} run={run} call={call} />}
      {modal?.type === "versions" && <VersionsModal post={post} sec={modal.sec} onClose={() => setModal(null)} run={run} call={call} />}
      {modal?.type === "discard" && <Confirm danger title="Discard this draft?" message="The draft, its sources and embeddings are removed from BlogBuddy." confirmLabel="Discard" onClose={() => setModal(null)} onConfirm={async () => { await call("", "DELETE"); toast("Draft discarded"); nav(`/projects/${project._id}`); }} />}
      {modal?.type === "archive" && <Confirm title="Archive this post?" message="It is hidden from active lists and no longer re-checked. A copy on your website stays online." confirmLabel="Archive" onClose={() => setModal(null)} onConfirm={async () => { await call("/archive"); toast("Archived"); nav("/history"); }} />}
    </>
  );
}

// Colour plus a second cue (underline style), so the label never depends on colour alone
const SENT = {
  verified: "bg-success-soft",
  conflicted: "bg-danger-soft underline decoration-danger decoration-wavy underline-offset-4",
  unverified: "bg-warning-soft underline decoration-warning decoration-dotted underline-offset-4",
  none: "",
};

// ------------------------------------------------------------------ one section
function Section({ s, post, canEdit, sel, setSel, run, call, busy, setModal }) {
  const [mode, setMode] = useState(null); // edit | regen
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const body = s.sentences.map((x) => x.text).join(" ");
  const working = busy === "e" + s.id || busy === "r" + s.id;
  const selected = sel && sel.sec === s.id ? s.sentences[sel.i] : null;
  const label = s.heading || "Introduction";
  const pick = (i, x) => x.label !== "none" && setSel(sel && sel.sec === s.id && sel.i === i ? null : { sec: s.id, i });

  return (
    <div className="border-t border-line py-4 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {s.heading ? <h2 className="text-xl font-semibold text-fg">{s.heading}</h2> : <h3 className="text-sm font-medium text-muted">Introduction</h3>}
        <div className="flex flex-wrap items-center gap-1.5">
          {working && <Spinner label={busy === "r" + s.id ? "Rewriting..." : "Re-verifying..."} />}
          {canEdit && !working && <>
            <Button size="sm" onClick={() => { setText(body); setMode(mode === "edit" ? null : "edit"); }}>Edit</Button>
            <Button size="sm" onClick={() => setMode(mode === "regen" ? null : "regen")}>Regenerate</Button>
            {s.version > 1 && <Button size="sm" variant="ghost" onClick={() => setModal({ type: "versions", sec: s })}>v{s.version} history</Button>}
          </>}
        </div>
      </div>
      {mode === "edit" ? (
        <div className="mt-2">
          <Textarea rows={7} aria-label={`Edit ${label}`} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="mt-2 flex gap-2"><Button size="sm" variant="primary" disabled={!!busy || text.trim().length < 10} onClick={() => run("e" + s.id, () => call(`/sections/${s.id}`, "PUT", { text }), "Saved, re-verified and re-scored").then(() => setMode(null)).catch(() => {})}>Save &amp; re-verify</Button><Button size="sm" variant="ghost" onClick={() => setMode(null)}>Cancel</Button></div>
        </div>
      ) : (
        <p className="my-2 text-base leading-8 text-fg">
          {s.sentences.map((x, i) => {
            const interactive = x.label !== "none";
            return (
              <span key={i}>
                <span
                  role={interactive ? "button" : undefined}
                  tabIndex={interactive ? 0 : undefined}
                  aria-pressed={interactive ? !!(sel && sel.sec === s.id && sel.i === i) : undefined}
                  title={interactive ? `${x.label} - show evidence` : undefined}
                  onClick={() => pick(i, x)}
                  onKeyDown={(e) => interactive && (e.key === "Enter" || e.key === " ") && (e.preventDefault(), pick(i, x))}
                  className={cn("rounded-sm px-0.5 transition-colors duration-150", SENT[x.label || "none"], interactive && "cursor-pointer hover:brightness-95 focus-visible:outline-2 focus-visible:outline-accent", sel && sel.sec === s.id && sel.i === i && "outline-2 outline-accent")}
                >{x.text}</span>
                {x.ref && <a className="ml-px align-super text-xs font-bold text-accent-text" href={post.references.find((r) => r.n === x.ref)?.url} target="_blank" rel="noreferrer" aria-label={`Reference ${x.ref}`}>[{x.ref}]</a>}{" "}
              </span>
            );
          })}
        </p>
      )}
      {mode === "regen" && (
        <div className="mt-2 rounded-md border border-line bg-surface-2 p-3">
          <Field label={`Rewrite "${label}" from the evidence`} hint="Optional instructions, e.g. make it shorter, add a practical example, simpler words"><Input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          <div className="flex gap-2"><Button size="sm" variant="primary" disabled={!!busy} onClick={() => run("r" + s.id, () => call(`/sections/${s.id}/regenerate`, "POST", { instructions: note }), "Section rewritten and re-verified").then(() => { setMode(null); setNote(""); }).catch(() => {})}>Regenerate this section</Button>
            <Button size="sm" variant="ghost" onClick={() => setMode(null)}>Cancel</Button></div>
        </div>
      )}
      {selected && (
        <div key={`${sel.sec}-${sel.i}`} className={cn("my-3 animate-pop-in rounded-r-md border-l-4 bg-surface-2 px-4 py-3 text-13", selected.label === "verified" ? "border-success-fill" : selected.label === "conflicted" ? "border-danger-fill" : "border-warning")}>
          <div className="flex items-center justify-between gap-2"><strong className="inline-flex items-center gap-1.5 font-semibold">{selected.label === "verified" && <Check className="size-4 animate-tick text-success" aria-hidden="true" />}{selected.label === "verified" ? "Verified" : selected.label === "conflicted" ? "Conflicted" : "Unverified"}</strong><span className="text-xs text-muted">confidence {Math.round((selected.confidence || 0) * 100)}%</span></div>
          {selected.evidence ? <><div className="mt-1.5 text-xs text-muted">{selected.label === "conflicted" ? "This source passage contradicts the sentence:" : "Best matching passage:"}</div><div className="mt-0.5">“{selected.evidence.length > 420 ? selected.evidence.slice(0, 420) + "..." : selected.evidence}”</div>
            {selected.source_id != null && <div className="mt-1.5 text-xs">Source: <a className="text-accent-text hover:underline" href={post.sources.find((x) => x.id === selected.source_id)?.url} target="_blank" rel="noreferrer">{post.sources.find((x) => x.id === selected.source_id)?.title}</a></div>}</>
            : <div className="mt-1.5 text-xs">No source passage clearly supports this sentence. Edit it, remove it, or regenerate the section.</div>}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ publish / approve panel
function PublishPanel({ post, project, canEdit, busy, run, call, tryApprove, setModal, burst, onBurstDone }) {
  const st = post.status;
  const noSite = !project.platform;
  return (
    <Card className="relative">
      {burst && <Burst onDone={onBurstDone} />}
      <h3 className="mb-3 text-sm font-semibold text-fg">Publish</h3>
      {st === "In Review" && <>
        <p className="mb-3 text-13 text-muted">Read the labels, citations and SEO report. Nothing goes live until you approve.</p>
        <Button variant="success" block disabled={!!busy} onClick={tryApprove}>Approve article</Button>
      </>}
      {st === "Approved" && <>
        <Alert tone="ok" className="mb-3">Approved {fmtDate(post.approvedAt)}</Alert>
        {noSite && <Alert tone="warn" className="mb-3">No website connected. <Link to={`/projects/${project._id}`}>Connect one</Link> to publish.</Alert>}
        <div className="flex flex-col gap-2">
          <Button variant="primary" block loading={busy === "publish"} disabled={!!busy || noSite} onClick={() => run("publish", () => call("/publish"), "Published!")}>Publish now</Button>
          <Button block disabled={!!busy || noSite} onClick={() => setModal({ type: "schedule" })}>Schedule...</Button>
          <Button variant="ghost" block onClick={() => run("un", () => call("/unapprove"))}>Back to review</Button>
        </div>
      </>}
      {st === "Scheduled" && <>
        <Alert tone="info" className="mb-3">Scheduled for <strong>{fmtDate(post.scheduledAt)}</strong>. BlogBuddy publishes it automatically (even late, if the computer was off).</Alert>
        <Button block onClick={() => run("sch", () => call("/schedule", "DELETE"), "Schedule cancelled")}>Cancel schedule</Button>
      </>}
      {st === "Publishing" && <Spinner label="Sending to your website..." />}
      {["Published", "Update Pending", "Updating"].includes(st) && <>
        <Alert tone="ok" className="mb-3">Live since {fmtDate(post.publishedAt)}{post.publishedLate ? " (published late: the computer was off at the scheduled time)" : ""}</Alert>
        {post.publishedUrl && <Button as="a" href={post.publishedUrl} target="_blank" rel="noreferrer" block trailingIcon={<ExternalLink className="size-3.5" aria-hidden="true" />}>Open live post</Button>}
        <p className="mt-3 text-13 text-muted">Edits are disabled on live posts. Changes arrive through approved freshness alerts.</p>
      </>}
      {st === "Failed" && post.failedStep === "publish" && <Button variant="primary" block loading={busy === "retry"} disabled={!!busy} onClick={() => run("retry", () => call("/retry"), "Published!")}>Retry publishing</Button>}
      {st === "Failed" && post.failedStep !== "publish" && <Button variant="primary" block onClick={() => run("retry", () => call("/retry"))}>Retry</Button>}
      <div className="mt-4 flex flex-wrap gap-2">
        {canEdit && <Button size="sm" variant="ghost" onClick={() => setModal({ type: "discard" })}>Discard draft</Button>}
        {["Published", "Update Pending", "Approved", "Scheduled"].includes(st) && <Button size="sm" variant="ghost" onClick={() => setModal({ type: "archive" })}>Archive</Button>}
      </div>
    </Card>
  );
}

function ScheduleModal({ post, onClose, run, call }) {
  const def = new Date(Date.now() + 10 * 60000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const [at, setAt] = useState(def);
  const [err, setErr] = useState("");
  async function go() {
    try { await run("sched", () => call("/schedule", "POST", { at: new Date(at).toISOString() }), "Scheduled"); onClose(); } catch (e) { setErr(e.message); }
  }
  return (
    <Modal title="Schedule publishing" onClose={onClose}>
      {err && <Alert tone="error" className="mb-4">{err}</Alert>}
      <Field label="Publish at (your local time)"><Input data-autofocus type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} /></Field>
      <p className="mb-5 text-13 text-muted">BlogBuddy must be running at that time. If the computer was off, the post is published as soon as BlogBuddy starts again and you are told.</p>
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={go}>Schedule</Button></div>
    </Modal>
  );
}

function VersionsModal({ post, sec, onClose, run, call }) {
  const [v, setV] = useState(null);
  useEffect(() => { call(`/sections/${sec.id}/versions`, "GET").then(setV); }, []);
  return (
    <Modal title={`Versions of "${sec.heading || "Introduction"}"`} onClose={onClose} wide>
      {!v ? <Spinner label="Loading..." /> : v.versions.length === 0 ? <p className="text-sm text-muted">No earlier versions.</p> : (
        <div className="space-y-3">
          {v.versions.map((x) => (
            <Card key={x.version} className="shadow-none">
              <div className="flex items-center justify-between gap-2"><strong className="text-sm font-semibold">Version {x.version}</strong><span className="text-13 text-muted">{fmtDate(x.at)}</span></div>
              <p className="my-2 text-13">{x.text}</p>
              <Button size="sm" onClick={async () => { await run("restore", () => call(`/sections/${sec.id}/restore`, "POST", { version: x.version }), `Version ${x.version} restored`); onClose(); }}>Restore this version</Button>
            </Card>
          ))}
        </div>
      )}
    </Modal>
  );
}

// ------------------------------------------------------------------ SEO and Living Content cards
function SeoCard({ seo }) {
  return (
    <Card>
      <div className="flex items-center gap-3">
        <ScoreRing score={seo.score} />
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-fg">SEO score</h3>
          <div className="text-13 text-muted">{seo.word_count} words · Flesch {seo.flesch} · density {seo.density}%</div>
          <div className="text-13 text-muted">Keyword: <strong className="font-semibold text-fg">{seo.focus_keyword}</strong></div>
        </div>
      </div>
      <ul className="mt-4">
        {seo.checks.map((c) => (
          <li key={c.name} className="flex items-start gap-2 border-b border-line py-2 text-13 last:border-b-0">
            {c.ok ? <Check className="mt-0.5 size-4 shrink-0 text-success" aria-label="Passed" /> : <X className="mt-0.5 size-4 shrink-0 text-danger" aria-label="Needs work" />}
            <div className="min-w-0 flex-1">{c.name}{!c.ok && <div className="text-xs text-muted">{c.tip}</div>}</div>
            <span className="shrink-0 text-xs text-muted tabular-nums">{c.points}/{c.max}</span>
          </li>
        ))}
      </ul>
      {seo.related_keywords?.length > 0 && <div className="mt-4"><div className="mb-2 text-xs text-muted">Related keywords (KeyBERT)</div><div className="flex flex-wrap gap-1.5">{seo.related_keywords.map((k) => <Chip key={k}>{k}</Chip>)}</div></div>}
    </Card>
  );
}

function LivingCard({ post, alerts, call, reload }) {
  const toast = useToast();
  const open = alerts.filter((a) => a.status === "open");
  const on = post.monitoring !== false;
  return (
    <Card>
      <h3 className="mb-3 text-sm font-semibold text-fg">Living Content</h3>
      <DescriptionList className="grid-cols-[6.5rem_1fr]">
        <DT>Monitoring</DT><DD>{on ? "on" : "off"}</DD><DT>Last check</DT><DD>{fmtDate(post.lastCheckedAt)}</DD><DT>Next check</DT><DD>{on ? fmtDate(post.nextRecheckAt) : "-"}</DD><DT>Open alerts</DT><DD>{open.length}</DD>
      </DescriptionList>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" onClick={async () => { try { await call("/recheck"); toast("Re-check queued. This can take a few minutes."); setTimeout(reload, 4000); } catch (e) { toast(e.message, "error"); } }}>Re-check sources now</Button>
        <Button size="sm" variant="ghost" onClick={async () => { await call("/monitoring", "POST", { enabled: !on }); reload(); }}>{on ? "Turn off" : "Turn on"}</Button>
      </div>
      {open.length > 0 && <div className="mt-3"><Link to="/alerts" className="text-13 text-accent-text hover:underline">Review {open.length} open alert(s) →</Link></div>}
    </Card>
  );
}
