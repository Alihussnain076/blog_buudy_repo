import { decrypt } from "../lib/crypto.js";

// SiteAdapter for WordPress through its REST API (authorized with an Application Password) - REQ-PUB-02
const strip = (html) => String(html || "").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();

function base(conn) {
  return conn.baseUrl.replace(/\/+$/, "");
}

function headers(conn) {
  const pass = decrypt(conn.secretEnc);
  return {
    Authorization: "Basic " + Buffer.from(`${conn.username}:${pass}`).toString("base64"),
    "Content-Type": "application/json",
  };
}

// WordPress works with pretty permalinks (/wp-json/...) or plain ones (?rest_route=...)
async function wp(conn, route, options = {}) {
  const urls = [`${base(conn)}/wp-json${route}`, `${base(conn)}/?rest_route=${route}`];
  let lastError;
  for (const url of urls) {
    try {
      const r = await fetch(url, { ...options, headers: headers(conn), signal: AbortSignal.timeout(30000) });
      if (r.status === 404 && url === urls[0]) continue;
      const text = await r.text();
      let data = null;
      try {
        data = JSON.parse(text);
      } catch {
        /* not JSON */
      }
      if (!r.ok) throw new Error(data?.message || `WordPress answered ${r.status}`);
      return data;
    } catch (e) {
      lastError = e;
      if (e.message.startsWith("WordPress answered") || url === urls[1]) break;
    }
  }
  throw new Error(lastError?.message || "WordPress is not reachable");
}

export const wordpress = {
  name: "WordPress",
  async connect(conn) {
    const me = await wp(conn, "/wp/v2/users/me?context=edit");
    return { ok: true, message: `Connected as ${me.name || me.slug}.` };
  },
  async createPost(conn, post) {
    const data = await wp(conn, "/wp/v2/posts", {
      method: "POST",
      body: JSON.stringify({ title: post.title, content: post.html, excerpt: post.excerpt, slug: post.slug, status: "publish" }),
    });
    return { remoteId: String(data.id), url: data.link };
  },
  async updatePost(conn, remoteId, post) {
    const data = await wp(conn, `/wp/v2/posts/${remoteId}`, {
      method: "POST",
      body: JSON.stringify({ title: post.title, content: post.html, excerpt: post.excerpt, status: "publish" }),
    });
    return { remoteId: String(data.id), url: data.link };
  },
  async getPosts(conn, limit = 20) {
    const data = await wp(conn, `/wp/v2/posts?per_page=${limit}&_fields=id,title,content,link`);
    return data.map((p) => ({ title: strip(p.title?.rendered), text: strip(p.content?.rendered), url: p.link }));
  },
};
