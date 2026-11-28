"""SEO and readability report: KeyBERT keywords, textstat readability and the
custom rule-based scorer from the proposal:
Title(20) + Meta(20) + Headings(20) + Density(15) + Readability(15) + First 100 words(10) = 100.
"""
import re

import textstat

from . import embedder

_kw_model = None


def keybert():
    global _kw_model
    if _kw_model is None:
        from keybert import KeyBERT
        _kw_model = KeyBERT(model=embedder.model())  # reuses BGE-small
    return _kw_model


def related_keywords(text, n=8):
    found = keybert().extract_keywords(text, keyphrase_ngram_range=(1, 3), stop_words="english",
                                       top_n=n, use_mmr=True, diversity=0.5)
    return [k for k, _ in found]


def pick_focus_keyword(topic, research_text):
    """Use the topic itself when it is short, otherwise the best KeyBERT phrase for it."""
    topic = topic.strip().rstrip("?.!")
    if len(topic.split()) <= 4:
        return topic.lower()
    found = keybert().extract_keywords(topic + ". " + research_text[:3000],
                                       keyphrase_ngram_range=(2, 3), stop_words="english", top_n=1)
    return found[0][0] if found else topic.lower()


def _words(text):
    return re.findall(r"[a-z0-9']+", text.lower())


def keyword_density(text, keyword):
    """Share of the article's words that belong to the focus keyword, in %."""
    words, kw = _words(text), _words(keyword)
    if not words or not kw:
        return 0.0
    hits = sum(1 for i in range(len(words) - len(kw) + 1) if words[i:i + len(kw)] == kw)
    return round(hits * len(kw) / len(words) * 100, 2)


def slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:70]


def _has(text, keyword):
    return keyword.lower() in text.lower()


def score(title, meta, headings, body, keyword):
    first_100 = " ".join(body.split()[:100])
    density = keyword_density(body, keyword)
    flesch = round(textstat.flesch_reading_ease(body), 1)
    kw_words = [w for w in _words(keyword) if len(w) > 3]
    checks = []

    def add(name, points, max_points, tip):
        checks.append({"name": name, "points": points, "max": max_points,
                       "ok": points == max_points, "tip": "" if points == max_points else tip})

    add("Keyword in title", 10 if _has(title, keyword) else 0, 10,
        f'Put "{keyword}" in the title.')
    n = len(title)
    add("Title length (40-60)", 10 if 40 <= n <= 60 else 5 if 30 <= n <= 70 else 0, 10,
        f"Title is {n} characters; aim for 40-60.")
    add("Keyword in meta description", 10 if _has(meta, keyword) else 0, 10,
        f'Put "{keyword}" in the meta description.')
    n = len(meta)
    add("Meta length (120-160)", 10 if 120 <= n <= 160 else 5 if 90 <= n <= 180 else 0, 10,
        f"Meta description is {n} characters; aim for 120-160.")
    add("At least 3 H2 headings", 10 if len(headings) >= 3 else 0, 10, "Add more H2 sections.")
    in_heading = any(_has(h, keyword) or any(w in h.lower() for w in kw_words) for h in headings)
    add("Keyword in a heading", 10 if in_heading else 0, 10,
        f'Use "{keyword}" (or its main word) in at least one H2.')
    add("Keyword density (1-2.5%)",
        15 if 1 <= density <= 2.5 else 8 if 0.5 <= density < 1 or 2.5 < density <= 3.5 else 0, 15,
        f"Density is {density}%. " + ("Use the keyword a few more times." if density < 1
                                      else "Use the keyword less often to avoid stuffing."))
    add("Readability (Flesch > 60)", 15 if flesch >= 60 else 10 if flesch >= 50 else 5 if flesch >= 30 else 0, 15,
        f"Flesch score is {flesch}. Use shorter sentences and simpler words.")
    add("Keyword in first 100 words", 10 if _has(first_100, keyword) else 0, 10,
        f'Mention "{keyword}" in the introduction.')

    return {
        "score": sum(c["points"] for c in checks),
        "focus_keyword": keyword,
        "density": density,
        "flesch": flesch,
        "word_count": len(body.split()),
        "checks": checks,
    }
