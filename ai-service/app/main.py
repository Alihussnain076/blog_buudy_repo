from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from . import config  # loads .env and HF_HOME first
from . import llm, pipeline, sections, seo, voice

app = FastAPI(title="BlogBuddy AI Service")


class PromptIn(BaseModel):
    prompt: str


class BlogIn(BaseModel):
    topic: str
    keyword: str | None = None
    audience: str | None = None
    tone: str | None = None
    max_sources: int | None = 6
    extra_urls: list[str] | None = None
    exclude_urls: list[str] | None = None
    style: dict | None = None


class VerifyIn(BaseModel):
    heading: str | None = None
    text: str
    chunks: list[dict]


class RegenIn(BaseModel):
    topic: str
    heading: str | None = None
    keyword: str
    audience: str = "general readers"
    tone: str = "friendly and informative"
    instructions: str = ""
    is_intro: bool = False
    is_conclusion: bool = False
    headings: list[str] = []
    style: dict | None = None
    chunks: list[dict]


class SeoIn(BaseModel):
    title: str
    meta: str
    headings: list[str]
    body: str
    keyword: str


class VoiceIn(BaseModel):
    texts: list[str]


class EmbedIn(BaseModel):
    texts: list[str]


class RecheckIn(BaseModel):
    claims: list[dict]


@app.get("/hello")
def hello():
    return {"message": "Hello from BlogBuddy AI service"}


@app.get("/health")
def health():
    import httpx
    ollama = {"ok": False, "model": config.OLLAMA_MODEL, "has_model": False}
    try:
        r = httpx.get(f"{config.OLLAMA_URL}/api/tags", timeout=3)
        names = [m["name"] for m in r.json().get("models", [])]
        ollama.update(ok=True, has_model=config.OLLAMA_MODEL in names)
    except Exception:
        pass
    return {"ok": True, "ollama": ollama, "embedding_model": config.EMBED_MODEL, "nli_model": config.NLI_MODEL,
            "busy": pipeline.active_job() is not None}


@app.post("/generate")
def generate(body: PromptIn):
    try:
        return {"model": config.OLLAMA_MODEL, "answer": llm.generate(body.prompt)}
    except Exception:
        raise HTTPException(status_code=502, detail="Ollama is not reachable")


# Starts the full pipeline: research, generate, verify, SEO
@app.post("/blogs")
def create_blog(body: BlogIn):
    if len(body.topic.strip()) < 3:
        raise HTTPException(status_code=400, detail="Please enter a topic")
    return {"job_id": pipeline.start(body.model_dump())}


@app.get("/blogs/{job_id}")
def blog_status(job_id: str):
    job = pipeline.JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@app.post("/sections/verify")
def verify_section(body: VerifyIn):
    with pipeline._lock:
        return {"sentences": sections.verify_text(body.heading, body.text, body.chunks)}


@app.post("/sections/regenerate")
def regenerate_section(body: RegenIn):
    try:
        with pipeline._lock:
            return {"sentences": sections.regenerate(body.model_dump())}
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Text generation is not available right now ({e})")


@app.post("/seo")
def seo_report(body: SeoIn):
    report = seo.score(body.title, body.meta, body.headings, body.body, body.keyword)
    try:
        report["related_keywords"] = seo.related_keywords(body.body)
    except Exception:
        report["related_keywords"] = []
    return report


@app.post("/voice")
def voice_profile(body: VoiceIn):
    try:
        return voice.analyze(body.texts)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/recheck")
def recheck(body: RecheckIn):
    with pipeline._lock:
        return {"results": sections.recheck(body.claims)}


@app.post("/embed")
def embed_texts(body: EmbedIn):
    from . import embedder
    vecs = embedder.embed(body.texts)
    return {"vectors": [[round(float(x), 5) for x in v] for v in vecs]}
