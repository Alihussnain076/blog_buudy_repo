# BlogBuddy

Evidence-grounded AI blogging system (FYP, Lahore Garrison University): research real sources, write with a local
language model, verify every claim, score SEO, review, publish (now or scheduled) and keep posts fresh.

Documents this implements: the FYP proposal and `BlogBuddy_SRS` (feature numbers below refer to the SRS, section 4).

## Parts

| Folder | What it is | Port |
|---|---|---|
| `frontend/` | React (Vite) web app | 5173 |
| `backend/` | Node.js + Express API, MongoDB, scheduler | 5000 |
| `ai-service/` | Python FastAPI service: research, BGE-small, DeBERTa-v3, spaCy, KeyBERT, Ollama client | 8000 |

Ollama runs on port 11434 with the `qwen2.5:3b` model (the proposal names Qwen2.5-7B-Instruct; set `OLLAMA_MODEL`
in `ai-service/.env` to use it on stronger hardware). MongoDB runs on port 27017.
Hugging Face models are cached in `ai-service/.hf-cache` (on E:, not C:).

## What is in the app

| SRS feature | Where |
|---|---|
| 4.1 Accounts and projects | `backend/src/routes/auth.js`, `projects.js`; pages Login, Projects, Project |
| 4.2 Topic input and settings | `NewPost.jsx` (topic, keyword, audience, style, own/excluded source URLs) |
| 4.3 Research and embedding | `ai-service/app/research.py`, `embedder.py` (chunks and vectors are stored in MongoDB) |
| 4.4 Retrieval and generation | `ai-service/app/writer.py`, `pipeline.py` (outline, then sections, evidence only) |
| 4.5 Claim verification and citation | `ai-service/app/verifier.py` (Verified / Conflicted / Unverified, only verified claims cited) |
| 4.6 SEO and quality | `ai-service/app/seo.py` (Title 20, Meta 20, Headings 20, Density 15, Readability 15, First 100 words 10) |
| 4.7 Human review and editing | `PostPage.jsx` (edit, regenerate one section, version history, approve) |
| 4.8 Writing style (voice) | `ai-service/app/voice.py` (spaCy), project page, "Writing style" tab |
| 4.9 Website connection and publishing | `backend/src/adapters/` (`wordpress.js`, `demosite.js`; add one file per new platform) |
| 4.10 Scheduled publishing | `backend/src/scheduler.js` (persistent job queue, retries, runs late after a restart) |
| 4.11 Living Content | `backend/src/services/living.js`, page "Freshness alerts" |
| 4.12 Dashboard and history | `Dashboard.jsx`, `History.jsx` |
| 4.13 Service management | `/api/health`, Settings page |
| 4.14 Evaluation support | Settings > "Export claim labels (CSV)" |

Differences from the SRS (honest list):

* The job queue is stored in MongoDB instead of Redis (Redis is not installed here). The job format is the same, so BullMQ can replace it later.
* Evidence vectors are stored in MongoDB and searched in the AI service (cosine similarity). MongoDB Atlas Vector Search needs Atlas, which a local install does not have.
* The built-in "BlogBuddy Demo Site" is the custom-site adapter: it lets you test publishing, scheduling and Living Content without a WordPress account. Real WordPress publishing needs a WordPress site with an Application Password.
* `yoastseo` is not used; the proposal's rule-based scorer is implemented in Python.

## Run (3 terminals)

```
# 1. AI service
cd ai-service
.venv\Scripts\activate
uvicorn app.main:app --reload --port 8000

# 2. Backend (needs MongoDB running; copy .env.example to .env first)
cd backend
npm run dev

# 3. Frontend
cd frontend
npm run dev
```

Open http://localhost:5173 , create an account, create a project, connect the Demo Site (Website tab) and start a blog.
`start-all.bat` opens the three terminals for you.

If another project already uses port 8000, start the AI service on another port and set `AI_SERVICE_URL` in `backend/.env`.

## Quick test without the browser

```
node scripts/smoke.mjs "benefits of drinking water"
```

registers a test user, writes a blog end to end and prints the result.
