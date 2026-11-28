import { Router } from "express";
import { db, oid } from "../db.js";
import { ai } from "../ai.js";
import { encrypt } from "../lib/crypto.js";
import { getAdapter, PLATFORMS } from "../adapters/index.js";
import { processingPost, startGeneration } from "../services/generation.js";
import { publicPost } from "../lib/post.js";

const router = Router();

export async function ownProject(req, res) {
  const id = oid(req.params.id);
  const project = id && (await db.collection("projects").findOne({ _id: id, userId: req.user._id }));
  if (!project) {
    res.status(404).json({ error: "Project not found." });
    return null;
  }
  return project;
}

// The browser never receives the stored secret (SEC-04)
const view = (p) => {
  const { connection, ...rest } = p;
  return { ...rest, connection: connection ? { platform: connection.platform, baseUrl: connection.baseUrl, username: connection.username, status: connection.status, testedAt: connection.testedAt, hasSecret: !!connection.secretEnc } : null };
};

router.get("/platforms", (req, res) => res.json({ platforms: PLATFORMS }));

router.get("/", async (req, res) => {
  const projects = await db.collection("projects").find({ userId: req.user._id }).sort({ createdAt: -1 }).toArray();
  const out = [];
  for (const p of projects) {
    const posts = db.collection("posts");
    out.push({
      ...view(p),
      counts: {
        posts: await posts.countDocuments({ projectId: p._id }),
        drafts: await posts.countDocuments({ projectId: p._id, status: { $in: ["Draft", "Researching", "Indexing", "Generating", "Verifying", "SEO Analysis", "In Review", "Approved", "Failed"] } }),
        scheduled: await posts.countDocuments({ projectId: p._id, status: "Scheduled" }),
        published: await posts.countDocuments({ projectId: p._id, status: { $in: ["Published", "Update Pending", "Updating"] } }),
        alerts: await db.collection("alerts").countDocuments({ projectId: p._id, status: "open" }),
      },
    });
  }
  res.json({ projects: out });
});

router.post("/", async (req, res) => {
  const name = String(req.body.name || "").trim();
  if (name.length < 2) return res.status(400).json({ error: "Please enter a project name.", field: "name" });
  const siteUrl = String(req.body.siteUrl || "").trim();
  if (siteUrl && !/^https?:\/\/.+\..+/.test(siteUrl)) return res.status(400).json({ error: "Please enter a valid site URL (https://...).", field: "siteUrl" });
  const doc = { userId: req.user._id, name, siteUrl, seoGoals: String(req.body.seoGoals || "").trim(), connection: null, style: null, styleEnabled: true, createdAt: new Date() };
  const { insertedId } = await db.collection("projects").insertOne(doc);
  res.status(201).json({ project: view({ ...doc, _id: insertedId }) });
});

router.get("/:id", async (req, res) => {
  const p = await ownProject(req, res);
  if (!p) return;
  const posts = await db.collection("posts").find({ projectId: p._id }, { projection: { sections: 0, sectionVersions: 0, jobLog: 0, sources: 0 } }).sort({ createdAt: -1 }).toArray();
  res.json({ project: view(p), posts });
});

router.put("/:id", async (req, res) => {
  const p = await ownProject(req, res);
  if (!p) return;
  const set = {};
  if (req.body.name !== undefined) {
    if (String(req.body.name).trim().length < 2) return res.status(400).json({ error: "Please enter a project name.", field: "name" });
    set.name = String(req.body.name).trim();
  }
  if (req.body.siteUrl !== undefined) {
    const u = String(req.body.siteUrl).trim();
    if (u && !/^https?:\/\/.+\..+/.test(u)) return res.status(400).json({ error: "Please enter a valid site URL (https://...).", field: "siteUrl" });
    set.siteUrl = u;
  }
  if (req.body.seoGoals !== undefined) set.seoGoals = String(req.body.seoGoals).trim();
  if (req.body.styleEnabled !== undefined) set.styleEnabled = !!req.body.styleEnabled;
  await db.collection("projects").updateOne({ _id: p._id }, { $set: set });
  res.json({ project: view({ ...p, ...set }) });
});

// REQ-PRJ-05: deleting a project removes drafts, sources, chunks, vectors, reports and schedules
router.delete("/:id", async (req, res) => {
  const p = await ownProject(req, res);
  if (!p) return;
  const posts = await db.collection("posts").find({ projectId: p._id }, { projection: { _id: 1 } }).toArray();
  const ids = posts.map((x) => x._id);
  await db.collection("chunks").deleteMany({ postId: { $in: ids } });
  await db.collection("jobs").deleteMany({ postId: { $in: ids } });
  await db.collection("alerts").deleteMany({ projectId: p._id });
  await db.collection("publish_logs").deleteMany({ postId: { $in: ids } });
  await db.collection("posts").deleteMany({ projectId: p._id });
  await db.collection("site_posts").deleteMany({ projectId: String(p._id) });
  await db.collection("projects").deleteOne({ _id: p._id });
  res.json({ ok: true });
});

// ----- website connection (REQ-PUB-03/06)
router.put("/:id/connection", async (req, res) => {
  const p = await ownProject(req, res);
  if (!p) return;
  const platform = String(req.body.platform || "");
  if (!PLATFORMS.find((x) => x.id === platform)) return res.status(400).json({ error: "Please choose a website type.", field: "platform" });
  const conn = { platform, baseUrl: "", username: "", status: "not tested", secretEnc: p.connection?.secretEnc || null };
  if (platform === "wordpress") {
    const baseUrl = String(req.body.baseUrl || "").trim();
    if (!/^https?:\/\/.+\..+/.test(baseUrl) && !/^https?:\/\/localhost/.test(baseUrl)) return res.status(400).json({ error: "Please enter the website address (https://...).", field: "baseUrl" });
    const username = String(req.body.username || "").trim();
    if (!username) return res.status(400).json({ error: "Please enter the WordPress username.", field: "username" });
    conn.baseUrl = baseUrl;
    conn.username = username;
    if (req.body.secret) conn.secretEnc = encrypt(String(req.body.secret).replace(/\s+/g, " ").trim());
    if (!conn.secretEnc) return res.status(400).json({ error: "Please enter the Application Password.", field: "secret" });
  } else if (platform === "custom") {
    const baseUrl = String(req.body.baseUrl || "").trim().replace(/\/+$/, "");
    if (!/^https?:\/\/.+/.test(baseUrl)) return res.status(400).json({ error: "Please enter the BlogBuddy API address of your site (https://yoursite.com/api/blogbuddy).", field: "baseUrl" });
    conn.baseUrl = baseUrl;
    if (req.body.secret) conn.secretEnc = encrypt(String(req.body.secret).trim());
    if (!conn.secretEnc) return res.status(400).json({ error: "Please enter the secret key you set on your site.", field: "secret" });
  } else {
    conn.baseUrl = `${process.env.PUBLIC_URL || "http://localhost:5000"}/demo-site/${p._id}`;
    conn.secretEnc = null;
  }
  await db.collection("projects").updateOne({ _id: p._id }, { $set: { connection: conn } });
  res.json({ project: view({ ...p, connection: conn }) });
});

router.post("/:id/connection/test", async (req, res) => {
  const p = await ownProject(req, res);
  if (!p) return;
  if (!p.connection) return res.status(400).json({ error: "Save the connection first." });
  try {
    const r = await getAdapter(p.connection.platform).connect({ ...p.connection, projectId: String(p._id) });
    await db.collection("projects").updateOne({ _id: p._id }, { $set: { "connection.status": "connected", "connection.testedAt": new Date() } });
    res.json({ ok: true, message: r.message });
  } catch (e) {
    await db.collection("projects").updateOne({ _id: p._id }, { $set: { "connection.status": "failed", "connection.testedAt": new Date() } });
    res.status(400).json({ error: `Connection failed: ${e.message}` });
  }
});

router.delete("/:id/connection", async (req, res) => {
  const p = await ownProject(req, res);
  if (!p) return;
  await db.collection("projects").updateOne({ _id: p._id }, { $set: { connection: null } });
  res.json({ ok: true });
});

// ----- writing style / voice profile (REQ-VOI-01..06)
router.post("/:id/style/analyze", async (req, res) => {
  const p = await ownProject(req, res);
  if (!p) return;
  let texts = [];
  let origin = "pasted text";
  if (req.body.source === "site") {
    if (!p.connection) return res.status(400).json({ error: "Connect a website first, or paste sample text." });
    try {
      const posts = await getAdapter(p.connection.platform).getPosts({ ...p.connection, projectId: String(p._id) }, 20);
      texts = posts.map((x) => x.text);
      origin = `${posts.length} existing post(s) of the site`;
      if (posts.length < 5) return res.status(400).json({ error: `The site has only ${posts.length} post(s); at least 5 are needed. Paste sample text instead, or skip voice analysis.` });
    } catch (e) {
      return res.status(400).json({ error: `Could not read the site's posts: ${e.message}` });
    }
  } else {
    texts = [String(req.body.text || "")];
  }
  try {
    const profile = await ai("/voice", { method: "POST", body: { texts }, timeoutMs: 120000 });
    const style = { ...profile, origin, analyzedAt: new Date() };
    await db.collection("projects").updateOne({ _id: p._id }, { $set: { style, styleEnabled: true } });
    res.json({ style });
  } catch (e) {
    res.status(e.status || 502).json({ error: e.message });
  }
});

router.delete("/:id/style", async (req, res) => {
  const p = await ownProject(req, res);
  if (!p) return;
  await db.collection("projects").updateOne({ _id: p._id }, { $set: { style: null } });
  res.json({ ok: true });
});

// ----- new post (REQ-TOP-01..08)
router.post("/:id/posts", async (req, res) => {
  const p = await ownProject(req, res);
  if (!p) return;
  const topic = String(req.body.topic || "").trim();
  if (topic.length < 3 || topic.length > 200) return res.status(400).json({ error: "The topic must be 3 to 200 characters.", field: "topic" });
  const urls = (list) => (Array.isArray(list) ? list : String(list || "").split(/\s+/)).map((u) => String(u).trim()).filter(Boolean);
  const extraUrls = urls(req.body.extraUrls);
  const excludeUrls = urls(req.body.excludeUrls);
  if ([...extraUrls, ...excludeUrls].some((u) => !/^https?:\/\/.+\..+/.test(u))) {
    return res.status(400).json({ error: "Source URLs must start with http:// or https://.", field: "extraUrls" });
  }
  if (await processingPost()) return res.status(409).json({ error: "Another blog is being written right now. BlogBuddy writes one blog at a time on this computer; please wait for it to finish." });
  const doc = {
    userId: req.user._id, projectId: p._id, topic, keyword: String(req.body.keyword || "").trim().toLowerCase(),
    secondaryKeywords: String(req.body.secondaryKeywords || "").split(",").map((s) => s.trim()).filter(Boolean),
    audience: String(req.body.audience || "").trim(), tone: String(req.body.tone || "").trim(), extraUrls, excludeUrls,
    maxSources: Math.min(10, Math.max(3, Number(req.body.maxSources) || 6)), status: "Draft", monitoring: true,
    sections: [], sources: [], references: [], createdAt: new Date(), updatedAt: new Date(),
  };
  const { insertedId } = await db.collection("posts").insertOne(doc);
  doc._id = insertedId;
  try {
    await startGeneration(doc, p);
  } catch (e) {
    await db.collection("posts").updateOne({ _id: insertedId }, { $set: { status: "Failed", failedStep: "generation", error: e.message } });
    return res.status(e.status || 502).json({ error: e.message, postId: String(insertedId) });
  }
  const fresh = await db.collection("posts").findOne({ _id: insertedId });
  res.status(202).json({ post: publicPost(fresh) });
});

export default router;
