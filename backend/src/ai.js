import { Agent, fetch } from "undici";

// Long AI jobs (re-checks, regenerating sections on a CPU) can take many minutes: no header/body timeout here,
// the per-call AbortSignal below is the only limit.
const agent = new Agent({ headersTimeout: 0, bodyTimeout: 0, connectTimeout: 10000 });

// Client for the Python AI service (BGE-small, DeBERTa-v3, spaCy, KeyBERT, Ollama/Qwen2.5)
const AI_URL = () => process.env.AI_SERVICE_URL || "http://localhost:8000";

export class AiError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

export async function ai(path, { method = "GET", body, timeoutMs = 900000 } = {}) {
  let response;
  try {
    response = await fetch(`${AI_URL()}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
      dispatcher: agent,
    });
  } catch {
    throw new AiError("The AI service is not reachable. Please start it and try again.", 502);
  }
  let data = null;
  try {
    data = await response.json();
  } catch {
    /* empty body */
  }
  if (!response.ok) {
    throw new AiError(data?.detail || data?.error || `AI service error (${response.status})`, response.status === 400 ? 400 : 502);
  }
  return data;
}
