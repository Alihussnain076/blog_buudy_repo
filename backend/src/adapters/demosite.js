import { db, ObjectId } from "../db.js";

// SiteAdapter for the built-in "BlogBuddy Demo Site" (custom-site adapter). It lets the full publish /
// schedule / Living Content workflow run without a WordPress account. Pages are served at /demo-site/...
const PUBLIC = () => (process.env.PUBLIC_URL || "http://localhost:5000").replace(/\/+$/, "");

export const demosite = {
  name: "BlogBuddy Demo Site",
  async connect(conn) {
    return { ok: true, message: `Demo site is ready at ${PUBLIC()}/demo-site/${conn.projectId}` };
  },
  async createPost(conn, post) {
    const col = db.collection("site_posts");
    let slug = post.slug,
      n = 1;
    while (await col.findOne({ projectId: conn.projectId, slug })) slug = `${post.slug}-${++n}`;
    const doc = { projectId: conn.projectId, slug, title: post.title, html: post.html, excerpt: post.excerpt, createdAt: new Date(), updatedAt: new Date() };
    const { insertedId } = await col.insertOne(doc);
    return { remoteId: String(insertedId), url: `${PUBLIC()}/demo-site/${conn.projectId}/${slug}` };
  },
  async updatePost(conn, remoteId, post) {
    const col = db.collection("site_posts");
    const doc = await col.findOneAndUpdate(
      { _id: new ObjectId(remoteId) },
      { $set: { title: post.title, html: post.html, excerpt: post.excerpt, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!doc) throw new Error("The post no longer exists on the demo site.");
    return { remoteId, url: `${PUBLIC()}/demo-site/${conn.projectId}/${doc.slug}` };
  },
  async getPosts(conn, limit = 20) {
    const rows = await db.collection("site_posts").find({ projectId: conn.projectId }).sort({ createdAt: -1 }).limit(limit).toArray();
    return rows.map((p) => ({ title: p.title, text: p.html.replace(/<[^>]+>/g, " "), url: `${PUBLIC()}/demo-site/${conn.projectId}/${p.slug}` }));
  },
};
