import { Router } from "express";
import { db, oid } from "../db.js";
import { applyAlert } from "../services/living.js";

const router = Router();

router.get("/", async (req, res) => {
  const q = { userId: req.user._id };
  if (req.query.status) q.status = req.query.status;
  const alerts = await db.collection("alerts").find(q).sort({ createdAt: -1 }).limit(100).toArray();
  res.json({ alerts });
});

async function own(req, res) {
  const id = oid(req.params.id);
  const alert = id && (await db.collection("alerts").findOne({ _id: id, userId: req.user._id }));
  if (!alert) {
    res.status(404).json({ error: "Alert not found." });
    return null;
  }
  return alert;
}

// REQ-LIV-05: a live post is changed only after the user approves; the work runs in the background
router.post("/:id/approve", async (req, res) => {
  const alert = await own(req, res);
  if (!alert) return;
  if (alert.status !== "open") return res.status(409).json({ error: "This alert was already handled." });
  if (alert.type === "broken-source") {
    await db.collection("alerts").updateOne({ _id: alert._id }, { $set: { status: "dismissed", decidedAt: new Date(), note: "Acknowledged: source unreachable" } });
    return res.json({ ok: true, acknowledged: true });
  }
  const post = await db.collection("posts").findOne({ _id: alert.postId, userId: req.user._id });
  const project = post && (await db.collection("projects").findOne({ _id: post.projectId }));
  if (!post || !project) return res.status(404).json({ error: "The post no longer exists." });
  if (post.status === "Updating") return res.status(409).json({ error: "An update is already running." });
  applyAlert(alert, post, project).catch((e) => console.error("applyAlert:", e.message));
  res.status(202).json({ started: true });
});

router.post("/:id/dismiss", async (req, res) => {
  const alert = await own(req, res);
  if (!alert) return;
  await db.collection("alerts").updateOne({ _id: alert._id }, { $set: { status: "dismissed", decidedAt: new Date() } });
  const open = await db.collection("alerts").countDocuments({ postId: alert.postId, status: "open" });
  if (!open) await db.collection("posts").updateOne({ _id: alert.postId, status: "Update Pending" }, { $set: { status: "Published" } });
  res.json({ ok: true });
});

export default router;
