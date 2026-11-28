import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, download, fmtDate } from "../api.js";
import { Button, Card, Confirm, EmptyState, Input, PageHeader, Select, Skeleton, StatusBadge, Table, TableWrap, Td, Th, Tr, stagger, useToast } from "../components/ui/index.js";

const STATUSES = ["Draft", "In Review", "Approved", "Scheduled", "Published", "Update Pending", "Failed", "Archived"];

export default function History() {
  const [posts, setPosts] = useState(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [del, setDel] = useState(null);
  const toast = useToast();
  const load = () => api(`/posts?status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}`).then((d) => setPosts(d.posts));
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [q, status]);

  async function remove(p) {
    try { await api(`/posts/${p._id}`, { method: "DELETE" }); toast("Post deleted"); load(); } catch (e) { toast(e.message, "error"); }
  }
  const canExport = (p) => p.sections?.length !== 0 && p.status !== "Researching";
  const exportMd = (p) => download(`/posts/${p._id}/export?format=md`, "post.md").catch((e) => toast(e.message, "error"));

  return (
    <>
      <PageHeader title="History" description="All posts, newest first." />
      <Card className="p-0 md:p-0">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row md:px-5">
          <Input className="sm:max-w-72" placeholder="Search topics..." aria-label="Search topics" value={q} onChange={(e) => setQ(e.target.value)} />
          <Select className="sm:max-w-52" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</Select>
        </div>
        {!posts ? <div className="space-y-3 p-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10" />)}</div> : posts.length === 0 ? <EmptyState title="Nothing here">No posts match. Create one from a project.</EmptyState> : (
          <>
            {/* wide screens: table */}
            <TableWrap className="hidden md:block">
              <Table>
                <thead><tr><Th>Post</Th><Th>Project</Th><Th>Status</Th><Th>SEO</Th><Th>Published</Th><Th><span className="sr-only">Actions</span></Th></tr></thead>
                <tbody>
                  {posts.map((p, i) => (
                    <Tr key={p._id} index={i}>
                      <Td><Link to={`/posts/${p._id}`} className="font-medium text-accent-text hover:underline">{p.title || p.topic}</Link></Td>
                      <Td className="text-13 text-muted">{p.projectName}</Td>
                      <Td><StatusBadge status={p.status} /></Td>
                      <Td className="tabular-nums">{p.seo ? `${p.seo.score}/100` : "-"}</Td>
                      <Td className="text-13">{p.publishedUrl ? <a className="text-accent-text hover:underline" href={p.publishedUrl} target="_blank" rel="noreferrer">{fmtDate(p.publishedAt)}</a> : "-"}</Td>
                      <Td><div className="flex justify-end gap-2">
                        {canExport(p) && <Button size="sm" onClick={() => exportMd(p)}>Export</Button>}
                        <Button size="sm" variant="ghost" onClick={() => setDel(p)}>Delete</Button>
                      </div></Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </TableWrap>
            {/* phones: stacked cards (a 6-column table does not fit) */}
            <ul className="divide-y divide-line md:hidden">
              {posts.map((p, i) => (
                <li key={p._id} className="animate-rise space-y-2 p-4" style={stagger(i)}>
                  <Link to={`/posts/${p._id}`} className="block font-medium text-accent-text hover:underline">{p.title || p.topic}</Link>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-13 text-muted">
                    <StatusBadge status={p.status} /><span>{p.projectName}</span>{p.seo && <span className="tabular-nums">SEO {p.seo.score}/100</span>}
                  </div>
                  {p.publishedUrl && <a className="block text-13 text-accent-text hover:underline" href={p.publishedUrl} target="_blank" rel="noreferrer">Published {fmtDate(p.publishedAt)}</a>}
                  <div className="flex gap-2">
                    {canExport(p) && <Button size="sm" onClick={() => exportMd(p)}>Export</Button>}
                    <Button size="sm" variant="ghost" onClick={() => setDel(p)}>Delete</Button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
      {del && <Confirm danger title="Delete this post?" message={`"${del.title || del.topic}" will be removed from BlogBuddy (a copy already published on your website is not touched).`} confirmLabel="Delete" onClose={() => setDel(null)} onConfirm={() => remove(del)} />}
    </>
  );
}
