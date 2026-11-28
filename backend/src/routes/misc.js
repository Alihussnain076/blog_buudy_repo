import { Router } from "express";
import { db, dbPing } from "../db.js";
import { ai } from "../ai.js";
import { requireAuth } from "../middleware/auth.js";

export const health = Router();
export const dashboard = Router();

// REQ-SVC-02: status of every local service
health.get("/", async (req, res) => {
  const out = { backend: { ok: true }, mongodb: { ok: await dbPing() }, ai: { ok: false }, ollama: { ok: false }, scheduler: { ok: true }, redis: { ok: false, note: "Redis is optional: the job queue is stored in MongoDB." } };
  try {
    const h = await ai("/health", { timeoutMs: 5000 });
    out.ai = { ok: true, busy: h.busy, embedding_model: h.embedding_model, nli_model: h.nli_model };
    out.ollama = h.ollama;
  } catch (e) {
    out.ai = { ok: false, error: e.message };
  }
  res.json(out);
});

dashboard.use(requireAuth);

// REQ-DASH-01
dashboard.get("/dashboard", async (req, res) => {
  const uid = req.user._id;
  const posts = db.collection("posts");
  const lite = { projection: { sections: 0, sectionVersions: 0, jobLog: 0, sources: 0, references: 0 } };
  const running = await posts.findOne({ userId: uid, status: { $in: ["Researching", "Indexing", "Generating", "Verifying", "SEO Analysis"] } }, lite);
  res.json({
    stats: {
      projects: await db.collection("projects").countDocuments({ userId: uid }),
      inProgress: await posts.countDocuments({ userId: uid, status: { $in: ["Researching", "Indexing", "Generating", "Verifying", "SEO Analysis"] } }),
      inReview: await posts.countDocuments({ userId: uid, status: { $in: ["In Review", "Approved"] } }),
      scheduled: await posts.countDocuments({ userId: uid, status: "Scheduled" }),
      published: await posts.countDocuments({ userId: uid, status: { $in: ["Published", "Update Pending", "Updating"] } }),
      openAlerts: await db.collection("alerts").countDocuments({ userId: uid, status: "open" }),
    },
    running,
    scheduled: await posts.find({ userId: uid, status: "Scheduled" }, lite).sort({ scheduledAt: 1 }).limit(8).toArray(),
    alerts: await db.collection("alerts").find({ userId: uid, status: "open" }).sort({ createdAt: -1 }).limit(6).toArray(),
    recent: await posts.find({ userId: uid }, lite).sort({ updatedAt: -1 }).limit(8).toArray(),
    failedJobs: await db.collection("jobs").countDocuments({ userId: uid, status: "failed" }),
  });
});

// REQ-EVL-02: data needed to compute accuracy / precision / recall / F1 for claim verification
dashboard.get("/evaluation/claims", async (req, res) => {
  const posts = await db.collection("posts").find({ userId: req.user._id, "sections.0": { $exists: true } }).toArray();
  const rows = [];
  for (const p of posts) {
    for (const s of p.sections) {
      for (const [i, c] of s.sentences.entries()) {
        if (c.label === "none") continue;
        rows.push({ postId: String(p._id), topic: p.topic, section: s.heading || "Introduction", index: i, claim: c.text, label: c.label, confidence: c.confidence ?? null, evidence: c.evidence || "", humanLabel: "" });
      }
    }
  }
  if (req.query.format === "csv") {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const cols = ["postId", "topic", "section", "index", "claim", "label", "confidence", "evidence", "humanLabel"];
    res.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="blogbuddy-claims.csv"' });
    return res.send([cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n"));
  }
  res.json({ count: rows.length, rows });
});
