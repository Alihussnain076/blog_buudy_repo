import { db, ObjectId } from "../db.js";
import { ai } from "../ai.js";
import { PROCESSING, STEP_STATUS, buildSections, renumber, slugify } from "../lib/post.js";

const watching = new Set();

export async function processingPost() {
  return db.collection("posts").findOne({ status: { $in: PROCESSING } });
}

// Starts the AI pipeline for a post (research -> embed -> outline -> write -> verify -> SEO)
export async function startGeneration(post, project) {
  const style = project.styleEnabled !== false && project.style ? project.style : null;
  const { job_id } = await ai("/blogs", {
    method: "POST",
    timeoutMs: 30000,
    body: {
      topic: post.topic, keyword: post.keyword || null, audience: post.audience || null, tone: post.tone || null,
      max_sources: post.maxSources || 6, extra_urls: post.extraUrls || [], exclude_urls: post.excludeUrls || [], style,
    },
  });
  await db.collection("posts").updateOne(
    { _id: post._id },
    { $set: { jobId: job_id, status: "Researching", jobStep: "queued", jobLog: [], error: null, updatedAt: new Date() } }
  );
  watch(post._id, job_id);
  return job_id;
}

export function watch(postId, jobId) {
  const key = String(postId);
  if (watching.has(key)) return;
  watching.add(key);
  (async () => {
    const posts = db.collection("posts");
    let misses = 0;
    try {
      for (;;) {
        await new Promise((r) => setTimeout(r, 2500));
        let job;
        try {
          job = await ai(`/blogs/${jobId}`, { timeoutMs: 15000 });
          misses = 0;
        } catch (e) {
          if (++misses < 8) continue; // AI service busy loading models: keep waiting
          await posts.updateOne({ _id: postId }, { $set: { status: "Failed", failedStep: "generation", error: e.message, updatedAt: new Date() } });
          return;
        }
        if (job.status === "done") {
          await saveResult(postId, job.result);
          return;
        }
        if (job.status === "failed") {
          await posts.updateOne({ _id: postId }, { $set: { status: "Failed", failedStep: "generation", error: job.error || "Generation failed", jobLog: job.log, updatedAt: new Date() } });
          return;
        }
        await posts.updateOne({ _id: postId }, { $set: { status: STEP_STATUS[job.step] || "Researching", jobStep: job.step, jobLog: job.log, updatedAt: new Date() } });
      }
    } finally {
      watching.delete(key);
    }
  })();
}

async function saveResult(postId, r) {
  const posts = db.collection("posts");
  const post = await posts.findOne({ _id: postId });
  const sources = (r.sources_checked || []).map((s) => ({ id: s.id, url: s.url, title: s.title, site: s.site, date: s.date }));
  await db.collection("chunks").deleteMany({ postId });
  if (r.chunks?.length) {
    await db.collection("chunks").insertMany(r.chunks.map((c, i) => ({ postId, source_id: c.source_id, text: c.text, vector: c.vector, position: i })));
  }
  Object.assign(post, {
    keyword: r.keyword, audience: r.audience, tone: r.tone, title: r.title, metaDescription: r.meta_description,
    slug: slugify(r.slug || r.keyword), sources, sections: buildSections(r.blocks), seo: r.seo, warnings: r.warnings || [],
    status: "In Review", jobStep: "done", error: null, sectionVersions: [], versionNote: "First draft",
    finishedAt: new Date(), updatedAt: new Date(),
  });
  renumber(post);
  await posts.replaceOne({ _id: postId }, post);
}

// On start-up: re-attach to jobs that were running (or mark them failed if the AI service lost them)
export async function resumeJobs() {
  const rows = await db.collection("posts").find({ status: { $in: PROCESSING }, jobId: { $ne: null } }).toArray();
  for (const p of rows) watch(p._id, p.jobId);
}

export { ObjectId };
