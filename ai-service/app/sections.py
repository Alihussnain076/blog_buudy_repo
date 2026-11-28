"""Section-level operations used by the review editor and Living Content:
re-verify an edited section, regenerate one section, and re-check published claims against their sources."""
import re

import numpy as np

from . import embedder, research, verifier, writer
from .embedder import EvidenceIndex

NUM = re.compile(r"\d[\d,]*(?:\.\d+)?")


def _index(chunks):
    return EvidenceIndex.from_stored(chunks)


def verify_text(heading, text, chunks):
    """Verify one section's text. Returns its sentences with labels."""
    block = verifier.verify([{"heading": heading, "text": text}], _index(chunks))[0]
    return block["sentences"]


def regenerate(req):
    """Write a new version of one section from the stored evidence, then verify it."""
    index = _index(req["chunks"])
    heading = req["heading"]
    if req.get("is_intro"):
        text = writer.write_intro(req["topic"], req["keyword"], req["audience"], req["tone"], index, req.get("style"))
    elif req.get("is_conclusion"):
        text = writer.write_conclusion(req["topic"], req["keyword"], req.get("headings", []))
    else:
        text = writer.write_section(req["topic"], heading, req["keyword"], req["audience"], req["tone"], index,
                                    req.get("style"), req.get("instructions", ""))
    block = verifier.verify([{"heading": heading, "text": text}], index)[0]
    return block["sentences"]


def numbers(text):
    return {n.replace(",", "") for n in NUM.findall(text)}


def recheck(claims):
    """claims: [{id, text, url, evidence}] -> status per claim after re-reading each cited source.

    status: unchanged | changed | conflicted | unreachable
    """
    by_url = {}
    for c in claims:
        by_url.setdefault(c["url"], []).append(c)
    results = []
    for url, group in by_url.items():
        page = research.fetch_page(url)
        if not page:
            results += [{"id": c["id"], "status": "unreachable", "detail": "The source could not be reached or has no readable text now."} for c in group]
            continue
        chunks = [{"source_id": 0, "text": t} for t in research.chunk_text(page["text"])[:60]]
        index = EvidenceIndex(chunks)
        page_numbers = numbers(page["text"])
        for c in group:
            hits = index.search(c["text"], k=3)
            pairs = [(h["text"], c["text"]) for h in hits]
            probs = verifier.score_pairs(pairs)
            best_e = max(range(len(probs)), key=lambda i: probs[i].get("entailment", 0))
            best_c = max(range(len(probs)), key=lambda i: probs[i].get("contradiction", 0))
            claim_nums = numbers(c["text"])
            missing = sorted(claim_nums - page_numbers)
            new_nums = sorted(numbers(hits[best_e]["text"]) - claim_nums) if hits else []
            if missing:
                status, detail = "changed", f"The figure(s) {', '.join(missing)} no longer appear in the source."
                snippet = hits[best_e]["text"] if hits else ""
            elif probs[best_c].get("contradiction", 0) >= verifier.CONTRA_MIN:
                status, detail = "conflicted", "The source now says something that contradicts this statement."
                snippet = hits[best_c]["text"]
            elif probs[best_e].get("entailment", 0) >= verifier.ENTAIL_MIN:
                status, detail, snippet = "unchanged", "The source still supports this statement.", hits[best_e]["text"]
            else:
                status, detail = "changed", "The source no longer clearly supports this statement."
                snippet = hits[best_e]["text"] if hits else ""
            results.append({"id": c["id"], "status": status, "detail": detail, "new_evidence": snippet,
                            "new_numbers": new_nums, "page_title": page["title"]})
    return results
