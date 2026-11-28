import { db } from "./db.js";
import { publishPost } from "./services/publisher.js";
import { runRecheck } from "./services/living.js";

// Persistent job queue (MongoDB). Jobs survive a restart of the application (REQ-SCH-07):
// when BlogBuddy starts again, overdue jobs are simply picked up and run late.
// (Redis/BullMQ can replace this queue later; the job format stays the same.)
const MAX_ATTEMPTS = 3;
let timer = null;
let busy = false;

export async function enqueue(type, post, runAt = new Date()) {
  await db.collection("jobs").insertOne({ type, postId: post._id, userId: post.userId, runAt, status: "queued", attempts: 0, createdAt: new Date() });
}

export async function cancelJobs(postId, type) {
  await db.collection("jobs").updateMany({ postId, type, status: "queued" }, { $set: { status: "cancelled" } });
}

async function load(job) {
  const post = await db.collection("posts").findOne({ _id: job.postId });
  const project = post && (await db.collection("projects").findOne({ _id: post.projectId }));
  return { post, project };
}

async function run(job) {
  const jobs = db.collection("jobs");
  const { post, project } = await load(job);
  if (!post || !project) return jobs.updateOne({ _id: job._id }, { $set: { status: "failed", error: "Post or project no longer exists." } });
  try {
    if (job.type === "publish") {
      if (post.status !== "Scheduled") return jobs.updateOne({ _id: job._id }, { $set: { status: "cancelled" } });
      const late = Date.now() - new Date(job.runAt).getTime() > 5 * 60 * 1000;
      await publishPost(post, project);
      await jobs.updateOne({ _id: job._id }, { $set: { status: "done", finishedAt: new Date(), late } });
      if (late) await db.collection("posts").updateOne({ _id: post._id }, { $set: { publishedLate: true } });
    } else if (job.type === "recheck") {
      if (post.status !== "Published" && post.status !== "Update Pending") return jobs.updateOne({ _id: job._id }, { $set: { status: "cancelled" } });
      const r = await runRecheck(post, project);
      await jobs.updateOne({ _id: job._id }, { $set: { status: "done", finishedAt: new Date(), result: r } });
    }
  } catch (e) {
    const attempts = (job.attempts || 0) + 1;
    if (attempts < MAX_ATTEMPTS) {
      await jobs.updateOne({ _id: job._id }, { $set: { status: "queued", attempts, error: e.message, runAt: new Date(Date.now() + 2 * 60 * 1000) } });
    } else {
      await jobs.updateOne({ _id: job._id }, { $set: { status: "failed", attempts, error: e.message } });
    }
  }
}

async function tick() {
  if (busy) return;
  busy = true;
  try {
    // periodic Living Content re-checks (REQ-LIV-01)
    const due = await db.collection("posts").find({ status: { $in: ["Published", "Update Pending"] }, monitoring: { $ne: false }, nextRecheckAt: { $lte: new Date() } }).toArray();
    for (const p of due) {
      const has = await db.collection("jobs").findOne({ postId: p._id, type: "recheck", status: { $in: ["queued", "running"] } });
      if (!has) await enqueue("recheck", p);
    }
    for (;;) {
      const job = await db.collection("jobs").findOneAndUpdate(
        { status: "queued", runAt: { $lte: new Date() } },
        { $set: { status: "running", startedAt: new Date() } },
        { sort: { runAt: 1 }, returnDocument: "after" }
      );
      if (!job) break;
      await run(job);
    }
  } catch (e) {
    console.error("scheduler:", e.message);
  } finally {
    busy = false;
  }
}

export async function startScheduler() {
  // jobs that were running when the app stopped are queued again
  await db.collection("jobs").updateMany({ status: "running" }, { $set: { status: "queued" } });
  const secs = Number(process.env.SCHEDULER_SECONDS || 20);
  timer = setInterval(tick, secs * 1000);
  tick();
}

export function stopScheduler() {
  if (timer) clearInterval(timer);
}

export { tick };
