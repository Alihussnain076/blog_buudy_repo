import json

import httpx

from .config import OLLAMA_MODEL, OLLAMA_URL


def generate(prompt, system="", as_json=False, temperature=0.4):
    """Ask the local Qwen model through Ollama and return its text (or parsed JSON)."""
    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "system": system,
        "stream": False,
        "options": {"temperature": temperature, "num_ctx": 4096},
    }
    if as_json:
        payload["format"] = "json"
    r = httpx.post(f"{OLLAMA_URL}/api/generate", json=payload, timeout=600)
    r.raise_for_status()
    text = r.json()["response"].strip()
    return json.loads(text) if as_json else text
