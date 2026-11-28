import { Router } from "express";

const router = Router();
const AI_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

// Sends a prompt to the AI service and returns its answer
router.post("/ask", async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) {
    return res.status(400).json({ error: "prompt is required" });
  }

  try {
    const response = await fetch(`${AI_URL}/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(502).json({ error: "AI service is not reachable" });
  }
});

export default router;
