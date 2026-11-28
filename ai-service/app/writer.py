"""Outline and section writing with Qwen, using only retrieved evidence."""
import re

from . import llm

SYSTEM = ("You are BlogBuddy, a careful blog writer. You only state facts that appear in the "
          "evidence you are given, and you never invent numbers, names or links.")


def style_line(style):
    """Turn a stored style profile into one prompt sentence."""
    if not style:
        return ""
    words = ", ".join(style.get("frequent_words", [])[:8])
    return (f"\nMatch the existing writing style of the website: sentences of about "
            f"{style.get('avg_sentence_length', 16)} words on average, {style.get('formality_label', 'neutral')} tone"
            + (f", and where natural use words such as: {words}." if words else "."))


def _evidence_block(hits):
    return "\n\n".join(f"[{h['source_id'] + 1}] {h['text']}" for h in hits)


def _clean(text):
    lines = [l for l in text.splitlines() if not l.strip().startswith("#")]
    text = " ".join(l.strip() for l in lines if l.strip())
    return re.sub(r"\*\*|__", "", text).strip()


def make_outline(topic, keyword, audience, tone, index, style=None):
    notes = "\n".join(f"- {h['text'][:300]}" for h in index.search(topic, k=6))
    prompt = f"""Plan a blog post.
Topic: {topic}
Focus keyword: {keyword}
Audience: {audience}
Tone: {tone}{style_line(style)}

Research notes:
{notes}

Return JSON with these keys:
"title": an SEO title of 45 to 60 characters that contains the exact focus keyword,
"meta_description": 130 to 155 characters that contains the exact focus keyword,
"sections": a list of 4 section headings that follow the research notes (no Introduction or Conclusion). At least one heading must contain the focus keyword."""
    data = llm.generate(prompt, system=SYSTEM, as_json=True)
    sections = [s for s in data.get("sections", []) if isinstance(s, str) and s.strip()]
    if len(sections) < 3:
        sections = [f"What Is {topic}", f"Key Facts About {topic}", f"Benefits of {topic}", "Practical Tips"]
    return {
        "title": str(data.get("title") or topic).strip(),
        "meta_description": str(data.get("meta_description") or "").strip(),
        "sections": sections[:5],
    }


def write_section(topic, heading, keyword, audience, tone, index, style=None, instructions=""):
    hits = index.search(f"{topic}: {heading}", k=4)
    prompt = f"""Write the section "{heading}" of a blog post about "{topic}".
Audience: {audience}. Tone: {tone}.{style_line(style)}
{("Extra instructions from the editor: " + instructions) if instructions else ""}

Evidence:
{_evidence_block(hits)}

Rules:
- Use only facts from the evidence above.
- After every fact, write its evidence number in brackets, for example [2].
- Keep sentences short (under 20 words) and simple.
- Write 110 to 160 words as plain paragraphs. No heading, no lists, no markdown.
- Mention "{keyword}" once if it fits naturally."""
    return _clean(llm.generate(prompt, system=SYSTEM))


def write_intro(topic, keyword, audience, tone, index, style=None):
    hits = index.search(topic, k=3)
    prompt = f"""Write the introduction of a blog post about "{topic}".
Audience: {audience}. Tone: {tone}.{style_line(style)}

Evidence:
{_evidence_block(hits)}

Rules:
- The first sentence must contain the exact phrase "{keyword}".
- 70 to 100 words, short simple sentences, plain text, no heading.
- If you use a fact, put its evidence number in brackets, for example [1]."""
    return _clean(llm.generate(prompt, system=SYSTEM))


def write_conclusion(topic, keyword, headings):
    prompt = f"""Write a short conclusion for a blog post about "{topic}".
The post covered: {", ".join(headings)}.
Rules: 50 to 80 words, mention "{keyword}" once, no new facts or numbers, plain text, no heading."""
    return _clean(llm.generate(prompt, system=SYSTEM))


def fix_title_meta(topic, keyword, title, meta, problems):
    prompt = f"""Rewrite the title and meta description of a blog post about "{topic}".
Current title: {title}
Current meta description: {meta}
Problems: {"; ".join(problems)}

Return JSON with "title" (45 to 60 characters, contains the exact phrase "{keyword}") and
"meta_description" (130 to 155 characters, contains the exact phrase "{keyword}")."""
    data = llm.generate(prompt, system=SYSTEM, as_json=True, temperature=0.3)
    return str(data.get("title") or title).strip(), str(data.get("meta_description") or meta).strip()
