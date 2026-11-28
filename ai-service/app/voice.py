"""Writing style (voice) profile of a website's existing posts, measured with spaCy."""
import re
from collections import Counter

_nlp = None

CONTRACTIONS = re.compile(r"\b\w+'(?:s|t|re|ve|ll|d|m)\b", re.I)
FORMAL_MARKERS = {"therefore", "furthermore", "moreover", "consequently", "thus", "hence", "whereas",
                  "nevertheless", "regarding", "additionally", "however"}
INFORMAL_MARKERS = {"you", "your", "yours", "we", "let's", "really", "pretty", "super", "awesome", "great",
                    "easy", "simple", "stuff", "things", "get", "got"}


def nlp():
    global _nlp
    if _nlp is None:
        try:
            import spacy
            _nlp = spacy.load("en_core_web_sm", disable=["ner", "lemmatizer"])
        except Exception:  # spaCy or its model is missing: fall back to a rule-based splitter
            _nlp = False
    return _nlp


def _sentences(text):
    model = nlp()
    if model:
        doc = model(text[:200000])
        sents = [s for s in doc.sents if len(s) > 2]
        words = [t.text.lower() for s in sents for t in s if t.is_alpha and not t.is_stop and len(t.text) > 3]
        lengths = [sum(1 for t in s if t.is_alpha) for s in sents]
        return lengths, words, "spaCy"
    parts = [p for p in re.split(r"(?<=[.!?])\s+", text) if len(p.split()) > 2]
    words = [w for w in re.findall(r"[a-z]{4,}", text.lower())]
    return [len(p.split()) for p in parts], words, "rule-based"


def analyze(texts):
    """texts: list of plain-text posts. Returns a style profile dict."""
    text = "\n".join(t for t in texts if t and t.strip())
    if len(text.split()) < 50:
        raise ValueError("Not enough text to measure a writing style (need at least 50 words).")
    lengths, words, engine = _sentences(text)
    lengths = [l for l in lengths if l > 0]
    avg = round(sum(lengths) / max(1, len(lengths)), 1)
    freq = [w for w, _ in Counter(words).most_common(12)]
    lower = re.findall(r"[a-z']+", text.lower())
    total = max(1, len(lower))
    formal = sum(w in FORMAL_MARKERS for w in lower)
    informal = sum(w in INFORMAL_MARKERS for w in lower) + len(CONTRACTIONS.findall(text))
    score = round(max(0.0, min(1.0, 0.5 + (formal - informal) * 6 / total)), 2)
    label = "formal" if score >= 0.62 else "conversational" if score <= 0.4 else "neutral"
    return {
        "avg_sentence_length": avg,
        "frequent_words": freq,
        "formality_score": score,
        "formality_label": label,
        "sample_count": len(texts),
        "word_count": len(text.split()),
        "engine": engine,
    }
