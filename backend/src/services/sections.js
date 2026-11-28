import { db } from "../db.js";
import { ai } from "../ai.js";
import { headingList, renumber, recomputeSeo, sectionText } from "../lib/post.js";

export async function loadChunks(postId) {
  const rows = await db.collection("chunks").find({ postId }).sort({ position: 1 }).toArray();
  return rows.map((c) => ({ source_id: c.source_id, text: c.text, vector: c.vector }));
}

const styleOf = (project) => (project?.styleEnabled !== false && project?.style ? project.style : null);

function saveVersion(post, sec) {
  post.sectionVersions = post.sectionVersions || [];
  post.sectionVersions.push({ sectionId: sec.id, version: sec.version, sentences: sec.sentences, at: new Date() });
  sec.version += 1;
}

// REQ-REV-04: re-verify and re-score after every edit
export async function editSection(post, sec, text) {
  const chunks = await loadChunks(post._id);
  const { sentences } = await ai("/sections/verify", { method: "POST", body: { heading: sec.heading, text, chunks } });
  saveVersion(post, sec);
  sec.sentences = sentences;
  renumber(post);
  await recomputeSeo(post);
}

// REQ-GEN-09 / REQ-REV-03: regenerate a single section, optionally with editor instructions
export async function regenerateSection(post, sec, project, instructions = "") {
  const chunks = await loadChunks(post._id);
  const { sentences } = await ai("/sections/regenerate", {
    method: "POST",
    body: {
      topic: post.topic, heading: sec.heading, keyword: post.keyword, audience: post.audience, tone: post.tone,
      instructions, is_intro: sec.kind === "intro", is_conclusion: sec.kind === "conclusion",
      headings: headingList(post), style: styleOf(project), chunks,
    },
  });
  saveVersion(post, sec);
  sec.sentences = sentences;
  renumber(post);
  await recomputeSeo(post);
}

export function restoreVersion(post, sec, version) {
  const old = (post.sectionVersions || []).find((v) => v.sectionId === sec.id && v.version === version);
  if (!old) return false;
  saveVersion(post, sec);
  sec.sentences = old.sentences;
  renumber(post);
  return true;
}

export { sectionText };
