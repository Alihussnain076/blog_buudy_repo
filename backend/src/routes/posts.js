import { Router } from "express";
import { db, oid } from "../db.js";
import { AiError } from "../ai.js";
import { PROCESSING, countClaims, publicPost, recomputeSeo, renumber, toHtml, toMarkdown } from "../lib/post.js";
import { editSection, regenerateSection, restoreVersion } from "../services/sections.js";
import { processingPost, startGeneration } from "../services/generation.js";
import { publishPost } from "../services/publisher.js";
import { cancelJobs, enqueue, tick } from "../scheduler.js";

const router = Router();
const EDITABLE = ["In Review", "Approved", "Failed"];

async function ownPost(req, res) {
  const id = oid(req.params.id);
  const post = id && (await db.collection("posts").findOne({ _id: id, userId: req.user._id }));
  if (!post) {
    res.status(404).json({ error: "Post not found." });
    return {};
  }
  const project = await db.collection("projects").findOne({ _id: post.projectId });
  return { post, project };
}

const fail = (res, e) => res.status(e.status || 500).json({ error: e.message || "Something went wrong." });
const save = (post, extra = {}) => db.collection("posts").replaceOne({ _id: post._id }, { ...post, ...extra, updatedAt: new Date() });

// History (REQ-DASH-03): newest first
router.get("/", async (req, res) => {
  const q = { userId: req.user._id };
  if (req.query.status) q.status = req.query.status;
  if (req.query.project) q.projectId = oid(req.query.project);
  if (req.query.q) q.topic = { $regex: String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  const posts = await db
    .collection("posts")
    .find(q, { projection: { sections: 0, sectionVersions: 0, jobLog: 0, sources: 0, references: 0 } })
    .sort({ createdAt: -1 })
    .limit(200)
    .toArray();
  const names = Object.fromEntries((await db.collection("projects").find({ userId: req.user._id }).toArray()).map((p) => [String(p._id), p.name]));
  res.json({ posts: posts.map((p) => ({ ...p, projectName: names[String(p.projectId)] })) });
});

router.get("/:id", async (req, res) => {
  const { post, project } = await ownPost(req, res);
  if (!post) return;
  const alerts = await db.collection("alerts").find({ postId: post._id }).sort({ createdAt: -1 }).toArray();
  const logs = await db.collection("publish_logs").find({ postId: post._id }).sort({ at: -1 }).limit(15).toArray();
  const job = await db.collection("jobs").findOne({ postId: post._id, type: "publish", status: "queued" });
  res.json({
    post: publicPost(post),
    project: { _id: project._id, name: project.name, platform: project.connection?.platform || null, styleActive: !!(project.style && project.styleEnabled !== false) },
    alerts, logs, scheduledJob: job,
  });
});

// Title, meta description and focus keyword (REQ-SEO-07)
router.put("/:id/meta", async (req, res) => {
  const { post } = await ownPost(req, res);
  if (!post) return;
  if (!EDITABLE.includes(post.status) || !post.sections.length) return res.status(409).json({ error: "This post cannot be edited right now." });
  if (req.body.title !== undefined) post.title = String(req.body.title).trim();
  if (req.body.metaDescription !== undefined) post.metaDescription = String(req.body.metaDescription).trim();
  if (req.body.keyword !== undefined && String(req.body.keyword).trim()) post.keyword = String(req.body.keyword).trim().toLowerCase();
  if (!post.title) return res.status(400).json({ error: "The title cannot be empty." });
  try {
    await recomputeSeo(post);
  } catch (e) {
    return fail(res, e);
  }
  if (post.status === "Approved") post.status = "In Review"; // REQ-REV-07
  await save(post);
  res.json({ post: publicPost(post) });
});

router.put("/:id/sections/:sid", async (req, res) => {
  const { post } = await ownPost(req, res);
  if (!post) return;
  const sec = post.sections.find((s) => s.id === req.params.sid);
  if (!sec) return res.status(404).json({ error: "Section not found." });
  if (!EDITABLE.includes(post.status)) return res.status(409).json({ error: "This post cannot be edited right now." });
  const text = String(req.body.text || "").trim();
  if (text.length < 10) return res.status(400).json({ error: "The section text is too short." });
  try {
    await editSection(post, sec, text);
  } catch (e) {
    return fail(res, e instanceof AiError ? e : Object.assign(e, { status: 502 }));
  }
  if (post.status === "Approved") post.status = "In Review";
  await save(post);
  res.json({ post: publicPost(post) });
});

router.post("/:id/sections/:sid/regenerate", async (req, res) => {
  const { post, project } = await ownPost(req, res);
  if (!post) return;
  const sec = post.sections.find((s) => s.id === req.params.sid);
  if (!sec) return res.status(404).json({ error: "Section not found." });
  if (!EDITABLE.includes(post.status)) return res.status(409).json({ error: "This post cannot be edited right now." });
  try {
    await regenerateSection(post, sec, project, String(req.body.instructions || "").slice(0, 500));
  } catch (e) {
    return fail(res, e);
  }
  if (post.status === "Approved") post.status = "In Review";
  await save(post);
  res.json({ post: publicPost(post) });
});

router.get("/:id/sections/:sid/versions", async (req, res) => {
  const { post } = await ownPost(req, res);
  if (!post) return;
  const sec = post.sections.find((s) => s.id === req.params.sid);
  if (!sec) return res.status(404).json({ error: "Section not found." });
  const versions = (post.sectionVersions || []).filter((v) => v.sectionId === sec.id).map((v) => ({ version: v.version, at: v.at, text: v.sentences.map((s) => s.text).join(" ") }));
  res.json({ current: sec.version, versions: versions.reverse() });
});

router.post("/:id/sections/:sid/restore", async (req, res) => {
  const { post } = await ownPost(req, res);
  if (!post) return;
  const sec = post.sections.find((s) => s.id === req.params.sid);
  if (!sec || !EDITABLE.includes(post.status)) return res.status(409).json({ error: "This section cannot be changed right now." });
  if (!restoreVersion(post, sec, Number(req.body.version))) return res.status(404).json({ error: "That version does not exist." });
  try {
    await recomputeSeo(post);
  } catch (e) {
    return fail(res, e);
  }
  if (post.status === "Approved") post.status = "In Review";
  await save(post);
  res.json({ post: publicPost(post) });
});

// Retry a failed step (generation or publishing)
router.post("/:id/retry", async (req, res) => {
  const { post, project } = await ownPost(req, res);
  if (!post) return;
  if (post.status !== "Failed") return res.status(409).json({ error: "Nothing to retry." });
  try {
    if (post.failedStep === "publish") {
      await publishPost(post, project);
    } else {
      if (await processingPost()) return res.status(409).json({ error: "Another blog is being written right now." });
      await startGeneration(post, project);
    }
  } catch (e) {
    return fail(res, e);
  }
  const fresh = await db.collection("posts").findOne({ _id: post._id });
  res.json({ post: publicPost(fresh) });
});

// REQ-REV-06/08: only the user can approve; warn when claims are not verified
router.post("/:id/approve", async (req, res) => {
  const { post } = await ownPost(req, res);
  if (!post) return;
  if (post.status !== "In Review") return res.status(409).json({ error: "Only a post that is in review can be approved." });
  const counts = countClaims(post);
  if (counts.conflicted + counts.unverified > 0 && !req.body.confirm) {
    return res.status(409).json({ needsConfirm: true, counts, error: `${counts.conflicted} conflicted and ${counts.unverified} unverified claim(s) remain.` });
  }
  post.status = "Approved";
  post.approvedAt = new Date();
  await save(post);
  res.json({ post: publicPost(post) });
});

router.post("/:id/unapprove", async (req, res) => {
  const { post } = await ownPost(req, res);
  if (!post) return;
  if (post.status !== "Approved") return res.status(409).json({ error: "The post is not approved." });
  post.status = "In Review";
  await save(post);
  res.json({ post: publicPost(post) });
});

router.post("/:id/publish", async (req, res) => {
  const { post, project } = await ownPost(req, res);
  if (!post) return;
  const ok = post.status === "Approved" || (post.status === "Failed" && post.failedStep === "publish" && post.approvedAt);
  if (!ok) return res.status(409).json({ error: "Approve the article before publishing." });
  try {
    await publishPost(post, project);
  } catch (e) {
    return res.status(502).json({ error: `Publishing failed: ${e.message}. Your article is safe; you can retry.` });
  }
  const fresh = await db.collection("posts").findOne({ _id: post._id });
  res.json({ post: publicPost(fresh) });
});

router.post("/:id/schedule", async (req, res) => {
  const { post, project } = await ownPost(req, res);
  if (!post) return;
  if (post.status !== "Approved") return res.status(409).json({ error: "Only an approved article can be scheduled." });
  if (!project.connection) return res.status(400).json({ error: "Connect a website in the project settings first." });
  const at = new Date(req.body.at);
  if (isNaN(at) || at.getTime() < Date.now() + 30 * 1000) return res.status(400).json({ error: "Please choose a date and time in the future.", field: "at" });
  await cancelJobs(post._id, "publish");
  await enqueue("publish", post, at);
  post.status = "Scheduled";
  post.scheduledAt = at;
  await save(post);
  res.json({ post: publicPost(post) });
});

router.delete("/:id/schedule", async (req, res) => {
  const { post } = await ownPost(req, res);
  if (!post) return;
  if (post.status !== "Scheduled") return res.status(409).json({ error: "The post is not scheduled." });
  await cancelJobs(post._id, "publish");
  post.status = "Approved";
  post.scheduledAt = null;
  await save(post);
  res.json({ post: publicPost(post) });
});

router.post("/:id/monitoring", async (req, res) => {
  const { post } = await ownPost(req, res);
  if (!post) return;
  const on = !!req.body.enabled;
  const set = { monitoring: on, nextRecheckAt: on && ["Published", "Update Pending"].includes(post.status) ? new Date(Date.now() + Number(process.env.RECHECK_HOURS || 168) * 3600000) : null };
  await db.collection("posts").updateOne({ _id: post._id }, { $set: set });
  res.json({ ok: true, ...set });
});

// "Re-check now": queued as a background job
router.post("/:id/recheck", async (req, res) => {
  const { post } = await ownPost(req, res);
  if (!post) return;
  if (!["Published", "Update Pending"].includes(post.status)) return res.status(409).json({ error: "Only published posts can be re-checked." });
  const has = await db.collection("jobs").findOne({ postId: post._id, type: "recheck", status: { $in: ["queued", "running"] } });
  if (!has) await enqueue("recheck", post);
  tick();
  res.status(202).json({ queued: true });
});

router.post("/:id/archive", async (req, res) => {
  const { post } = await ownPost(req, res);
  if (!post) return;
  if (PROCESSING.includes(post.status) || post.status === "Publishing") return res.status(409).json({ error: "Wait until the running task has finished." });
  await cancelJobs(post._id, "publish");
  await db.collection("posts").updateOne({ _id: post._id }, { $set: { status: "Archived", monitoring: false, nextRecheckAt: null, archivedAt: new Date() } });
  res.json({ ok: true });
});

router.delete("/:id", async (req, res) => {
  const { post } = await ownPost(req, res);
  if (!post) return;
  if (PROCESSING.includes(post.status) || post.status === "Publishing") return res.status(409).json({ error: "Wait until the running task has finished." });
  await db.collection("chunks").deleteMany({ postId: post._id });
  await db.collection("jobs").deleteMany({ postId: post._id });
  await db.collection("alerts").deleteMany({ postId: post._id });
  await db.collection("posts").deleteOne({ _id: post._id });
  res.json({ ok: true });
});

router.get("/:id/export", async (req, res) => {
  const { post } = await ownPost(req, res);
  if (!post) return;
  if (!post.sections.length) return res.status(409).json({ error: "Nothing to export yet." });
  renumber(post);
  const name = (post.slug || "post").replace(/[^a-z0-9-]/g, "");
  if (req.query.format === "html") {
    res.set({ "Content-Type": "text/html; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.html"` });
    return res.send(`<!doctype html><meta charset="utf-8"><title>${post.title}</title><h1>${post.title}</h1>\n${toHtml(post)}`);
  }
  res.set({ "Content-Type": "text/markdown; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.md"` });
  res.send(toMarkdown(post));
});

export default router;
