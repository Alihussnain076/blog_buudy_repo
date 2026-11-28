import "express-async-errors";
import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDb } from "./db.js";
import { rateLimit, requireAuth } from "./middleware/auth.js";
import aiRoutes from "./routes/ai.js";
import blogRoutes from "./routes/blogs.js";
import authRoutes from "./routes/auth.js";
import projectRoutes from "./routes/projects.js";
import postRoutes from "./routes/posts.js";
import alertRoutes from "./routes/alerts.js";
import siteRoutes from "./routes/site.js";
import { health, dashboard } from "./routes/misc.js";
import { resumeJobs } from "./services/generation.js";
import { startScheduler } from "./scheduler.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/], exposedHeaders: ["x-refresh-token"] })); // SEC-11
app.use(express.json({ limit: "2mb" }));

app.get("/hello", (req, res) => res.json({ message: "Hello from BlogBuddy backend" }));

app.use("/api/health", health);
app.use("/api/auth", authRoutes);
app.use("/api/projects", rateLimit({ max: 120 }), requireAuth, projectRoutes);
app.use("/api/posts", rateLimit({ max: 120 }), requireAuth, postRoutes);
app.use("/api/alerts", requireAuth, alertRoutes);
app.use("/api", dashboard);
app.use("/demo-site", siteRoutes);

// first prototype routes (kept for quick tests; need a login)
app.use("/api/ai", requireAuth, aiRoutes);
app.use("/api/blogs", requireAuth, blogRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

try {
  await connectDb();
  console.log("MongoDB connected");
  await resumeJobs();
  await startScheduler();
} catch (e) {
  console.error("Could not start (is MongoDB running?):", e.message);
  process.exit(1);
}

app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
