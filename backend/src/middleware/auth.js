import jwt from "jsonwebtoken";
import { db, oid } from "../db.js";

const SESSION = "30m"; // REQ-AUTH-07: session ends after 30 minutes of inactivity (sliding)

export function signToken(user) {
  return jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: SESSION });
}

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Please log in." });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await db.collection("users").findOne({ _id: oid(payload.sub) }, { projection: { passwordHash: 0 } });
    if (!user) return res.status(401).json({ error: "Please log in." });
    req.user = user;
    // slide the session: every request issues a fresh 30 minute token
    res.setHeader("x-refresh-token", signToken(user));
    res.setHeader("Access-Control-Expose-Headers", "x-refresh-token");
    next();
  } catch {
    res.status(401).json({ error: "Your session has expired. Please log in again." });
  }
}

// Very small in-memory rate limiter (SEC-08)
const hits = new Map();
export function rateLimit({ windowMs = 60000, max = 120, key = (req) => req.ip } = {}) {
  return (req, res, next) => {
    const k = key(req) + req.baseUrl + req.path.split("/")[1];
    const now = Date.now();
    const arr = (hits.get(k) || []).filter((t) => now - t < windowMs);
    arr.push(now);
    hits.set(k, arr);
    if (arr.length > max) return res.status(429).json({ error: "Too many requests. Please wait a moment." });
    next();
  };
}
