import { decrypt } from "../lib/crypto.js";

// SiteAdapter for ANY website that has a small BlogBuddy API (for example a MERN app).
// The website owner adds four endpoints (see docs/connect-mern-site.md); BlogBuddy calls them with a secret key:
//   GET  {base}/ping                  -> 200 { ok: true }
//   POST {base}/posts                 -> { id, url }      body: { title, html, markdown, excerpt, slug }
//   PUT  {base}/posts/:id             -> { id, url }      same body
//   GET  {base}/posts?limit=20        -> [{ title, text, url }]   (used for writing-style analysis)
const strip = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const base = (c) => c.baseUrl.replace(/\/+$/, "");
const headers = (c) => ({ "Content-Type": "application/json", Authorization: `Bearer ${decrypt(c.secretEnc)}`, "X-BlogBuddy-Key": decrypt(c.secretEnc) });

async function req(conn, path, options = {}) {
  let r;
  try {
    r = await fetch(base(conn) + path, { ...options, headers: headers(conn), signal: AbortSignal.timeout(30000) });
  } catch {
    throw new Error("The website is not reachable. Check the address and that it is online.");
  }
  const text = await r.text();
  let data = null;
  try { data = JSON.parse(text); } catch { /* not JSON */ }
  if (r.status === 401 || r.status === 403) throw new Error("The website rejected the key. Check the secret key.");
  if (r.status === 404) throw new Error(`Endpoint ${path.split("?")[0]} was not found. Did you add the BlogBuddy routes to your site and deploy it?`);
  if (!r.ok) throw new Error(data?.error || data?.message || `The website answered ${r.status}`);
  return data;
}

const body = (post) => JSON.stringify({ title: post.title, html: post.html, markdown: post.markdown, excerpt: post.excerpt, slug: post.slug });

export const custom = {
  name: "Custom website API",
  async connect(conn) {
    const d = await req(conn, "/ping");
    if (!d || d.ok !== true) throw new Error("The /ping endpoint must return { ok: true }.");
    return { ok: true, message: `Connected to ${d.site || base(conn)}.` };
  },
  async createPost(conn, post) {
    const d = await req(conn, "/posts", { method: "POST", body: body(post) });
    if (!d?.id) throw new Error("The website did not return the new post id.");
    return { remoteId: String(d.id), url: d.url };
  },
  async updatePost(conn, remoteId, post) {
    const d = await req(conn, `/posts/${encodeURIComponent(remoteId)}`, { method: "PUT", body: body(post) });
    return { remoteId: String(d?.id || remoteId), url: d?.url };
  },
  async getPosts(conn, limit = 20) {
    const d = await req(conn, `/posts?limit=${limit}`);
    return (Array.isArray(d) ? d : d?.posts || []).map((p) => ({ title: p.title, text: p.text || strip(p.html || p.content), url: p.url }));
  },
};
