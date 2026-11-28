"""Research module: web search, page cleaning and chunking."""
import json
import re
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse

import httpx
import trafilatura
from ddgs import DDGS

# Social and video sites have little article text to verify against
BLOCKED = ("youtube.com", "facebook.com", "instagram.com", "tiktok.com", "pinterest.com",
           "twitter.com", "x.com", "linkedin.com", "quora.com", "reddit.com",
           # search engines: their links in results are ads or redirects
           "bing.com", "duckduckgo.com", "google.com")
HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) BlogBuddy/0.1"}
MAX_CHUNKS_PER_SOURCE = 40


def _blocked(host):
    return any(host == b or host.endswith("." + b) for b in BLOCKED)


def search(topic, max_results=10):
    with DDGS() as ddgs:
        results = ddgs.text(topic, max_results=max_results * 2)
    urls = []
    for r in results:
        url = r.get("href", "")
        host = urlparse(url).netloc.lower()
        if url.startswith("http") and not _blocked(host) and url not in urls:
            urls.append(url)
    return urls[:max_results]


def fetch_page(url):
    """Download a page and keep only the main article text (no menus or adverts)."""
    try:
        r = httpx.get(url, headers=HEADERS, timeout=12, follow_redirects=True)
        r.raise_for_status()
        raw = trafilatura.extract(r.text, url=url, output_format="json", with_metadata=True,
                                  include_comments=False, include_tables=False)
    except Exception:
        return None
    if not raw:
        return None
    data = json.loads(raw)
    text = data.get("text") or ""
    if len(text.split()) < 150:
        return None
    return {
        "url": url,
        "title": data.get("title") or urlparse(url).netloc,
        "site": urlparse(url).netloc.replace("www.", ""),
        "date": data.get("date"),
        "text": text,
    }


def chunk_text(text, size=130, overlap=30):
    """Split text into overlapping chunks of about `size` words."""
    words = re.sub(r"\s+", " ", text).split(" ")
    chunks, start = [], 0
    while start < len(words):
        chunks.append(" ".join(words[start:start + size]))
        start += size - overlap
    return chunks


def collect_sources(topic, max_sources=6, extra_urls=None, exclude_urls=None):
    exclude = {u.rstrip("/") for u in (exclude_urls or [])}
    extra = [u for u in (extra_urls or []) if u.startswith("http")]
    try:
        found = search(topic, max_results=max_sources + 4)
    except Exception:
        found = []
    urls = list(dict.fromkeys(extra + found))
    urls = [u for u in urls if u.rstrip("/") not in exclude]
    with ThreadPoolExecutor(max_workers=6) as pool:
        pages = [p for p in pool.map(fetch_page, urls) if p]
    sources, chunks = [], []
    for page in pages[:max_sources + len(extra)]:
        sid = len(sources)
        sources.append({k: page[k] for k in ("url", "title", "site", "date")} | {"id": sid})
        for c in chunk_text(page["text"])[:MAX_CHUNKS_PER_SOURCE]:
            chunks.append({"source_id": sid, "text": c})
    return sources, chunks
