import { db } from "../db.js";
import { getAdapter } from "../adapters/index.js";
import { renumber, toHtml, toMarkdown } from "../lib/post.js";

const recheckAt = () => new Date(Date.now() + Number(process.env.RECHECK_HOURS || 168) * 3600 * 1000);

async function log(post, action, ok, message, extra = {}) {
  await db.collection("publish_logs").insertOne({ postId: post._id, userId: post.userId, action, ok, message, at: new Date(), ...extra });
}

function payload(post) {
  renumber(post);
  return { title: post.title, html: toHtml(post), markdown: toMarkdown(post), excerpt: post.metaDescription, slug: post.slug };
}

// REQ-PUB-04/05/07: publish an approved post; if it was already created on the site, update it (no duplicate)
export async function publishPost(post, project) {
  const posts = db.collection("posts");
  const conn = project.connection;
  if (!conn) throw new Error("Connect a website in the project settings first.");
  const adapter = getAdapter(conn.platform);
  await posts.updateOne({ _id: post._id }, { $set: { status: "Publishing", error: null, updatedAt: new Date() } });
  try {
    const c = { ...conn, projectId: String(project._id) };
    const body = payload(post);
    const res = post.remoteId ? await adapter.updatePost(c, post.remoteId, body) : await adapter.createPost(c, body);
    await posts.updateOne(
      { _id: post._id },
      {
        $set: {
          status: "Published", remoteId: res.remoteId, publishedUrl: res.url, publishedAt: new Date(), error: null, failedStep: null,
          scheduledAt: null, nextRecheckAt: post.monitoring === false ? null : recheckAt(), updatedAt: new Date(), references: post.references,
          claimCounts: post.claimCounts, sections: post.sections,
        },
      }
    );
    await log(post, post.remoteId ? "update" : "publish", true, `Published to ${adapter.name}`, { url: res.url });
    return res;
  } catch (e) {
    await posts.updateOne({ _id: post._id }, { $set: { status: "Failed", failedStep: "publish", error: e.message, updatedAt: new Date() } });
    await log(post, "publish", false, e.message);
    throw e;
  }
}

// Updates the live post after a Living Content change (REQ-LIV-06)
export async function updateLive(post, project) {
  const conn = project.connection;
  if (!conn || !post.remoteId) return null;
  const adapter = getAdapter(conn.platform);
  const res = await adapter.updatePost({ ...conn, projectId: String(project._id) }, post.remoteId, payload(post));
  await log(post, "update", true, "Live post updated after approved source change", { url: res.url });
  return res;
}

export { recheckAt };
