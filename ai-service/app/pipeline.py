"""BlogBuddy pipeline: Research -> Embed -> Outline -> Write -> Verify -> SEO.

Jobs run in a background thread and report progress so the UI can show each step.
(Later the job queue moves to Redis/BullMQ.)
"""
import threading
import time
import traceback
import uuid

from . import research, seo, verifier, writer
from .embedder import EvidenceIndex

JOBS = {}
_lock = threading.Lock()  # one blog at a time; the CPU is shared by all models


def active_job():
    return next((j for j in JOBS.values() if j["status"] in ("queued", "running")), None)


def start(req):
    # Only one blog at a time: return the one already in progress
    current = active_job()
    if current:
        return current["id"]
    job_id = uuid.uuid4().hex[:12]
    JOBS[job_id] = {"id": job_id, "status": "queued", "step": "queued", "log": [], "result": None,
                    "error": None, "created": time.time()}
    threading.Thread(target=_run, args=(job_id, req), daemon=True).start()
    return job_id


def _run(job_id, req):
    job = JOBS[job_id]

    def step(name, message):
        job["step"] = name
        job["log"].append(message)

    with _lock:
        job["status"] = "running"
        try:
            job["result"] = build_blog(req, step)
            job["status"] = "done"
            step("done", "Blog is ready for review.")
        except Exception as e:
            traceback.print_exc()
            job["status"] = "failed"
            job["error"] = str(e)


def build_blog(req, step):
    topic = req["topic"].strip()
    audience = req.get("audience") or "general readers"
    tone = req.get("tone") or "friendly and informative"

    step("research", f'Searching the web for "{topic}"...')
    sources, chunks = research.collect_sources(topic, max_sources=req.get("max_sources") or 6,
                                               extra_urls=req.get("extra_urls"), exclude_urls=req.get("exclude_urls"))
    style = req.get("style")
    warnings = []
    if not chunks:
        raise RuntimeError("No usable sources were found. Try a clearer topic or check the internet connection.")
    if len(sources) < 3:
        warnings.append(f"Only {len(sources)} usable source(s) were found; the article may be thin. Add your own source URLs for better evidence.")
        step("research", warnings[-1])
    step("research", f"Collected {len(sources)} sources and split them into {len(chunks)} chunks.")

    step("embedding", "Creating BGE-small embeddings (the first run downloads the model)...")
    index = EvidenceIndex(chunks)
    keyword = (req.get("keyword") or "").strip().lower() or \
        seo.pick_focus_keyword(topic, " ".join(c["text"] for c in chunks[:20]))
    step("embedding", f'Focus keyword: "{keyword}".')

    step("outline", "Writing the outline...")
    outline = writer.make_outline(topic, keyword, audience, tone, index, style)
    step("outline", "Sections: " + " | ".join(outline["sections"]))

    blocks = [{"heading": None, "text": writer.write_intro(topic, keyword, audience, tone, index, style)}]
    for i, heading in enumerate(outline["sections"], 1):
        step("writing", f"Writing section {i} of {len(outline['sections'])}: {heading}")
        blocks.append({"heading": heading, "text": writer.write_section(topic, heading, keyword, audience, tone, index, style)})
    blocks.append({"heading": "Conclusion", "text": writer.write_conclusion(topic, keyword, outline["sections"])})

    step("verification", "Checking every claim against the sources with DeBERTa-v3...")
    blocks = verifier.verify(blocks, index)
    references = verifier.attach_citations(blocks, sources)
    counts = {k: sum(s["label"] == k for b in blocks for s in b["sentences"])
              for k in ("verified", "conflicted", "unverified")}
    step("verification", f"{counts['verified']} verified, {counts['conflicted']} conflicted, "
                         f"{counts['unverified']} unverified claims.")

    step("seo", "Scoring SEO and readability...")
    title, meta = outline["title"], outline["meta_description"]
    headings = outline["sections"]
    body = " ".join(s["text"] for b in blocks for s in b["sentences"])
    report = seo.score(title, meta, headings, body, keyword)

    # Fix title and meta when they miss the rules (up to 2 tries)
    for _ in range(2):
        problems = [c["tip"] for c in report["checks"] if not c["ok"] and ("title" in c["name"].lower()
                                                                          or "meta" in c["name"].lower())]
        if not problems:
            break
        step("seo", "Improving title and meta description...")
        title, meta = writer.fix_title_meta(topic, keyword, title, meta, problems)
        report = seo.score(title, meta, headings, body, keyword)

    report["related_keywords"] = seo.related_keywords(body)
    step("seo", f"SEO score: {report['score']}/100.")

    return {
        "topic": topic,
        "keyword": keyword,
        "audience": audience,
        "tone": tone,
        "warnings": warnings,
        "chunks": index.export(),
        "title": title,
        "meta_description": meta,
        "slug": seo.slugify(keyword),
        "blocks": blocks,
        "references": references,
        "sources_checked": sources,
        "claims": counts,
        "seo": report,
        "markdown": to_markdown(title, blocks, references),
    }


def to_markdown(title, blocks, references):
    urls = {r["n"]: r["url"] for r in references}
    lines = [f"# {title}", ""]
    for b in blocks:
        if b["heading"]:
            lines += [f"## {b['heading']}", ""]
        parts = []
        for s in b["sentences"]:
            text = s["text"]
            if s.get("ref"):
                text = text[:-1] + f" [[{s['ref']}]]({urls[s['ref']]})" + text[-1] if text[-1] in ".!?" \
                    else text + f" [[{s['ref']}]]({urls[s['ref']]})"
            parts.append(text)
        lines += [" ".join(parts), ""]
    if references:
        lines += ["## References", ""]
        for r in references:
            date = f", {r['date']}" if r.get("date") else ""
            lines.append(f"{r['n']}. [{r['title']}]({r['url']}) ({r['site']}{date})")
    return "\n".join(lines)
