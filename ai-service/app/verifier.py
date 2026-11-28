"""Claim verification with DeBERTa-v3 NLI. Only verified claims get a citation."""
import re

from . import config  # noqa: F401  (sets HF_HOME first)
from .config import NLI_MODEL

SENT_SPLIT = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9\"'])")
CITE = re.compile(r"\s*\[(\d+(?:\s*,\s*\d+)*)\]")
ENTAIL_MIN = 0.6
CONTRA_MIN = 0.6
MIN_CLAIM_WORDS = 6

_nli = None


def nli():
    global _nli
    if _nli is None:
        from transformers import AutoModelForSequenceClassification, AutoTokenizer
        tok = AutoTokenizer.from_pretrained(NLI_MODEL)
        mdl = AutoModelForSequenceClassification.from_pretrained(NLI_MODEL).eval()
        labels = {i: l.lower() for i, l in mdl.config.id2label.items()}
        _nli = (tok, mdl, labels)
    return _nli


def score_pairs(pairs, batch_size=8):
    """Return entailment / neutral / contradiction probabilities for (evidence, claim) pairs."""
    import torch
    tok, mdl, labels = nli()
    out = []
    for i in range(0, len(pairs), batch_size):
        batch = pairs[i:i + batch_size]
        enc = tok([p for p, _ in batch], [h for _, h in batch], truncation="only_first",
                  max_length=512, padding=True, return_tensors="pt")
        with torch.no_grad():
            probs = torch.softmax(mdl(**enc).logits, dim=-1).tolist()
        out += [{labels[j]: p for j, p in enumerate(row)} for row in probs]
    return out


def split_sentences(paragraph):
    """Split a paragraph into sentences and pull out the [n] markers the writer added."""
    result = []
    for s in SENT_SPLIT.split(paragraph.strip()):
        cited = {int(n) - 1 for m in CITE.findall(s) for n in m.split(",")}
        clean = re.sub(r"\s+([.,!?])", r"\1", CITE.sub("", s)).strip()
        if clean:
            result.append({"text": clean, "cited": cited})
    return result


def verify(blocks, index):
    """blocks: [{"heading", "text"}]. Labels every claim as verified, conflicted or unverified."""
    pairs, owners = [], []
    for block in blocks:
        block["sentences"] = split_sentences(block.pop("text"))
        for sent in block["sentences"]:
            if len(sent["text"].split()) < MIN_CLAIM_WORDS:
                sent["label"] = "none"
                continue
            hits = index.search(sent["text"], k=3)
            if sent["cited"]:
                hits += index.search(sent["text"], k=2, source_ids=sent["cited"])
            seen = set()
            for h in hits:
                if h["text"] not in seen:
                    seen.add(h["text"])
                    pairs.append((h["text"], sent["text"]))
                    owners.append((sent, h))

    for (sent, hit), probs in zip(owners, score_pairs(pairs)):
        best = sent.setdefault("_best", {"entail": (0, None), "contra": (0, None)})
        if probs.get("entailment", 0) > best["entail"][0]:
            best["entail"] = (probs["entailment"], hit)
        if probs.get("contradiction", 0) > best["contra"][0]:
            best["contra"] = (probs["contradiction"], hit)

    for block in blocks:
        for sent in block["sentences"]:
            best = sent.pop("_best", None)
            sent.pop("cited", None)
            if sent.get("label") == "none":
                continue
            entail, e_hit = best["entail"] if best else (0, None)
            contra, c_hit = best["contra"] if best else (0, None)
            if entail >= ENTAIL_MIN:
                sent.update(label="verified", confidence=round(entail, 2),
                            source_id=e_hit["source_id"], evidence=e_hit["text"])
            elif contra >= CONTRA_MIN:
                sent.update(label="conflicted", confidence=round(contra, 2),
                            source_id=c_hit["source_id"], evidence=c_hit["text"])
            else:
                sent.update(label="unverified", confidence=round(entail, 2))
    return blocks


def attach_citations(blocks, sources):
    """Number only the sources that back a verified claim, in order of first use."""
    numbers, references = {}, []
    for block in blocks:
        for sent in block["sentences"]:
            if sent.get("label") != "verified":
                continue
            sid = sent["source_id"]
            if sid not in numbers:
                numbers[sid] = len(references) + 1
                src = sources[sid]
                references.append({"n": numbers[sid], "title": src["title"], "url": src["url"],
                                   "site": src["site"], "date": src["date"]})
            sent["ref"] = numbers[sid]
    return references
