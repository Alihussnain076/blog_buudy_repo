import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "../db.js";
import { rateLimit, requireAuth, signToken } from "../middleware/auth.js";

const router = Router();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (u) => ({ id: String(u._id), name: u.name, email: u.email, role: u.role });

router.post("/register", rateLimit({ max: 10 }), async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (name.length < 2) return res.status(400).json({ error: "Please enter your name.", field: "name" });
  if (!EMAIL.test(email)) return res.status(400).json({ error: "Please enter a valid email address.", field: "email" });
  if (password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters.", field: "password" });
  if (!req.body.acceptTerms) return res.status(400).json({ error: "Please accept the notice that BlogBuddy supports writers and does not replace human review.", field: "acceptTerms" });
  if (await db.collection("users").findOne({ email })) {
    return res.status(409).json({ error: "Account already exists. Please log in.", field: "email" });
  }
  const user = { name, email, passwordHash: await bcrypt.hash(password, 10), role: "user", createdAt: new Date() };
  const { insertedId } = await db.collection("users").insertOne(user);
  user._id = insertedId;
  res.status(201).json({ token: signToken(user), user: clean(user) });
});

router.post("/login", rateLimit({ max: 10 }), async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const user = await db.collection("users").findOne({ email });
  // same message for unknown email and wrong password (REQ-AUTH-05)
  if (!user || !(await bcrypt.compare(String(req.body.password || ""), user.passwordHash))) {
    return res.status(401).json({ error: "Email or password is not correct." });
  }
  res.json({ token: signToken(user), user: clean(user) });
});

router.get("/me", requireAuth, (req, res) => res.json({ user: clean(req.user) }));

router.put("/me", requireAuth, async (req, res) => {
  const set = {};
  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (name.length < 2) return res.status(400).json({ error: "Please enter your name." });
    set.name = name;
  }
  if (req.body.newPassword) {
    if (String(req.body.newPassword).length < 8) return res.status(400).json({ error: "Password must be at least 8 characters." });
    const full = await db.collection("users").findOne({ _id: req.user._id });
    if (!(await bcrypt.compare(String(req.body.currentPassword || ""), full.passwordHash))) {
      return res.status(400).json({ error: "Current password is not correct." });
    }
    set.passwordHash = await bcrypt.hash(String(req.body.newPassword), 10);
  }
  if (Object.keys(set).length) await db.collection("users").updateOne({ _id: req.user._id }, { $set: set });
  const user = await db.collection("users").findOne({ _id: req.user._id });
  res.json({ user: clean(user) });
});

// SEC-10: the user can delete the account and all stored data
router.delete("/me", requireAuth, async (req, res) => {
  const uid = req.user._id;
  const posts = await db.collection("posts").find({ userId: uid }, { projection: { _id: 1 } }).toArray();
  const ids = posts.map((p) => p._id);
  await db.collection("chunks").deleteMany({ postId: { $in: ids } });
  for (const c of ["posts", "projects", "alerts", "jobs", "publish_logs"]) await db.collection(c).deleteMany({ userId: uid });
  await db.collection("users").deleteOne({ _id: uid });
  res.json({ ok: true });
});

export default router;
