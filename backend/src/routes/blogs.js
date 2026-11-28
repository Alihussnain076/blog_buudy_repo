import { Router } from "express";

const router = Router();
const AI_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

async function forward(res, path, options = {}) {
  try {
    const response = await fetch(`${AI_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(502).json({ error: "AI service is not reachable" });
  }
}

// Start a new blog job: research -> generate -> verify -> SEO
router.post("/", (req, res) => {
  const { topic, keyword, audience, tone } = req.body;
  if (!topic || !topic.trim()) {
    return res.status(400).json({ error: "topic is required" });
  }
  forward(res, "/blogs", {
    method: "POST",
    body: JSON.stringify({ topic, keyword, audience, tone }),
  });
});

// Progress and result of a blog job
router.get("/jobs/:id", (req, res) => {
  forward(res, `/blogs/${encodeURIComponent(req.params.id)}`);
});

export default router;
