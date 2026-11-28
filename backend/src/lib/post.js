import crypto from "crypto";
import { ai } from "../ai.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const newId = () => crypto.randomBytes(5).toString("hex");

export const PROCESSING = ["Researching", "Indexing", "Generating", "Verifying", "SEO Analysis"];
export const STEP_STATUS = {
  queued: "Researching", research: "Researching", embedding: "Indexing", outline: "Generating",
  writing: "Generating", verification: "Verifying", seo: "SEO Analysis", done: "In Review",
};

// Turns the AI blocks (heading + verified sentences) into the sections stored with the post
export function buildSections(blocks) {
  return blocks.map((b, i) => ({
    id: newId(),
    heading: b.heading,
    kind: i === 0 ? "intro" : b.heading === "Conclusion" ? "conclusion" : "section",
    version: 1,
    sentences: b.sentences,
  }));
}

export const sectionText = (s) => s.sentences.map((x) => x.text).join(" ");
export const bodyText = (post) => post.sections.map(sectionText).join(" ");
export const headingList = (post) => post.sections.filter((s) => s.kind === "section").map((s) => s.heading);

// Numbers the sources that back a verified claim, in order of first use (REQ-VER-04: only verified claims are cited)
export function renumber(post) {
  const numbers = new Map();
  const refs = [];
  for (const sec of post.sections) {
    for (const s of sec.sentences) {
      delete s.ref;
      if (s.label !== "verified" || s.source_id == null) continue;
      const src = post.sources.find((x) => x.id === s.source_id);
      if (!src) continue;
      if (!numbers.has(s.source_id)) {
        numbers.set(s.source_id, refs.length + 1);
        refs.push({ n: refs.length + 1, title: src.title, url: src.url, site: src.site, date: src.date });
      }
      s.ref = numbers.get(s.source_id);
    }
  }
  post.references = refs;
  post.claimCounts = countClaims(post);
}

export function countClaims(post) {
  const c = { verified: 0, conflicted: 0, unverified: 0 };
  for (const sec of post.sections) for (const s of sec.sentences) if (c[s.label] !== undefined) c[s.label]++;
  return c;
}

export async function recomputeSeo(post) {
  const report = await ai("/seo", {
    method: "POST",
    timeoutMs: 120000,
    body: { title: post.title, meta: post.metaDescription, headings: headingList(post), body: bodyText(post), keyword: post.keyword },
  });
  post.seo = report;
}

function sentenceHtml(s, refs) {
  let t = esc(s.text);
  if (s.ref) {
    const r = refs.find((x) => x.n === s.ref);
    const link = `<sup><a href="${esc(r.url)}" rel="noopener nofollow" target="_blank">[${s.ref}]</a></sup>`;
    t = /[.!?]$/.test(t) ? t.slice(0, -1) + link + t.slice(-1) : t + link;
  }
  return t;
}

// HTML that is sent to the website (REQ-PUB-05)
export function toHtml(post) {
  const out = [];
  for (const sec of post.sections) {
    if (sec.heading) out.push(`<h2>${esc(sec.heading)}</h2>`);
    out.push(`<p>${sec.sentences.map((s) => sentenceHtml(s, post.references)).join(" ")}</p>`);
  }
  if (post.references.length) {
    out.push("<h2>References</h2><ol>");
    for (const r of post.references) {
      out.push(`<li><a href="${esc(r.url)}" rel="noopener nofollow" target="_blank">${esc(r.title)}</a> (${esc(r.site)}${r.date ? ", " + esc(r.date) : ""})</li>`);
    }
    out.push("</ol>");
  }
  return out.join("\n");
}

export function toMarkdown(post) {
  const lines = [`# ${post.title}`, ""];
  for (const sec of post.sections) {
    if (sec.heading) lines.push(`## ${sec.heading}`, "");
    lines.push(
      sec.sentences
        .map((s) => {
          if (!s.ref) return s.text;
          const url = post.references.find((r) => r.n === s.ref).url;
          return /[.!?]$/.test(s.text) ? `${s.text.slice(0, -1)} [[${s.ref}]](${url})${s.text.slice(-1)}` : `${s.text} [[${s.ref}]](${url})`;
        })
        .join(" "),
      ""
    );
  }
  if (post.references.length) {
    lines.push("## References", "");
    for (const r of post.references) lines.push(`${r.n}. [${r.title}](${r.url}) (${r.site}${r.date ? ", " + r.date : ""})`);
  }
  return lines.join("\n");
}

export const slugify = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "post";

// Never send secrets or heavy data to the browser
export function publicPost(post) {
  const { jobLog, ...rest } = post;
  return { ...rest, jobLog: (jobLog || []).slice(-30) };
}
