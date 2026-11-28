import { Router } from "express";
import { db } from "../db.js";

// Public pages of the built-in BlogBuddy Demo Site (custom-site adapter target)
const router = Router();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><style>
body{font-family:Georgia,serif;max-width:720px;margin:0 auto;padding:32px 20px;color:#1f2937;line-height:1.7;background:#fff}
a{color:#4338ca}h1{font-family:system-ui,sans-serif;line-height:1.2}h2{font-family:system-ui,sans-serif;margin-top:2em}
header{border-bottom:1px solid #e5e7eb;margin-bottom:24px;padding-bottom:12px;font-family:system-ui,sans-serif}
.meta{color:#6b7280;font-size:.9em}ol{padding-left:1.2em}sup a{text-decoration:none}</style></head><body>
<header><strong>BlogBuddy Demo Site</strong> &middot; <span class="meta">custom-site adapter</span></header>${body}</body></html>`;

router.get("/:projectId", async (req, res) => {
  const rows = await db.collection("site_posts").find({ projectId: req.params.projectId }).sort({ createdAt: -1 }).toArray();
  const items = rows.map((p) => `<article><h2><a href="/demo-site/${esc(p.projectId)}/${esc(p.slug)}">${esc(p.title)}</a></h2><p>${esc(p.excerpt || "")}</p></article>`).join("");
  res.send(page("BlogBuddy Demo Site", `<h1>Latest posts</h1>${items || "<p>No posts published yet.</p>"}`));
});

router.get("/:projectId/:slug", async (req, res) => {
  const p = await db.collection("site_posts").findOne({ projectId: req.params.projectId, slug: req.params.slug });
  if (!p) return res.status(404).send(page("Not found", "<h1>Post not found</h1>"));
  res.send(page(p.title, `<p><a href="/demo-site/${esc(p.projectId)}">&larr; All posts</a></p><h1>${esc(p.title)}</h1><p class="meta">Updated ${p.updatedAt.toISOString().slice(0, 10)}</p>${p.html}`));
});

export default router;
