import { db, ObjectId } from "../db.js";
import { ai } from "../ai.js";
import { recheckAt, updateLive } from "./publisher.js";
import { loadChunks, regenerateSection } from "./sections.js";
import { recomputeSeo, renumber } from "../lib/post.js";

const MAX_CLAIMS = 40;

// REQ-LIV-02/03/04: re-read the cited sources, re-verify the claims, and raise freshness alerts
export async function runRecheck(post, project) {
  const posts = db.collection("posts");
  const alerts = db.collection("alerts");
  const claims = [];
  for (const sec of post.sections) {
    sec.sentences.forEach((s, i) => {
      if (s.label === "verified" && s.ref && claims.length < MAX_CLAIMS) {
        claims.push({ id: `${sec.id}:${i}`, text: s.text, url: post.references.find((r) => r.n === s.ref).url, evidence: s.evidence, source_id: s.source_id });
      }
    });
  }
  let created = 0;
  if (claims.length) {
    const { results } = await ai("/recheck", { method: "POST", body: { claims } });
    const seenBroken = new Set();
    for (const r of results) {
      if (r.status === "unchanged") continue;
      const claim = claims.find((c) => c.id === r.id);
      const [sectionId] = r.id.split(":");
      const type = r.status === "unreachable" ? "broken-source" : "changed";
      if (type === "broken-source") {
        if (seenBroken.has(claim.url)) continue;
        seenBroken.add(claim.url);
      }
      const key = type === "broken-source" ? `url:${claim.url}` : r.id;
      const exists = await alerts.findOne({ postId: post._id, key, status: "open" });
      if (exists) continue;
      await alerts.insertOne({
        userId: post.userId, projectId: post.projectId, postId: post._id, postTitle: post.title, sectionId, key, type,
        status: "open", result: r.status, detail: r.detail, claimText: claim.text, oldEvidence: claim.evidence || "",
        newEvidence: r.new_evidence || "", newNumbers: r.new_numbers || [], url: claim.url, sourceId: claim.source_id, createdAt: new Date(),
      });
      created++;
    }
  }
  const open = await alerts.countDocuments({ postId: post._id, status: "open" });
  await posts.updateOne(
    { _id: post._id },
    { $set: { lastCheckedAt: new Date(), nextRecheckAt: post.monitoring === false ? null : recheckAt(), status: open ? "Update Pending" : "Published", updatedAt: new Date() } }
  );
  return { checked: claims.length, newAlerts: created };
}

// REQ-LIV-05/06: only after the user approves the alert: regenerate the section, re-verify, update the live post
export async function applyAlert(alert, post, project) {
  const posts = db.collection("posts");
  const alerts = db.collection("alerts");
  await posts.updateOne({ _id: post._id }, { $set: { status: "Updating" } });
  try {
    const sec = post.sections.find((s) => s.id === alert.sectionId);
    if (!sec) throw new Error("The section of this alert no longer exists.");
    // add the newer evidence to the index so the regenerated text can be verified against it
    if (alert.newEvidence) {
      const { vectors } = await ai("/embed", { method: "POST", body: { texts: [alert.newEvidence] } });
      const count = await db.collection("chunks").countDocuments({ postId: post._id });
      await db.collection("chunks").insertOne({ postId: post._id, source_id: alert.sourceId, text: alert.newEvidence, vector: vectors[0], position: count, addedBy: "living-content" });
    }
    const note =
      `The cited source has changed. Update this section so it matches the newest evidence. ` +
      `Replace outdated figures. Newest evidence: ${alert.newEvidence || "(none)"}`;
    await regenerateSection(post, sec, project, note);
    renumber(post);
    await recomputeSeo(post);
    const reason = `Living Content update: ${alert.detail}`;
    await updateLive(post, project);
    await alerts.updateMany({ postId: post._id, sectionId: alert.sectionId, status: "open" }, { $set: { status: "approved", decidedAt: new Date() } });
    const open = await alerts.countDocuments({ postId: post._id, status: "open" });
    await posts.updateOne(
      { _id: post._id },
      { $set: { sections: post.sections, sectionVersions: post.sectionVersions, references: post.references, claimCounts: post.claimCounts, seo: post.seo, status: open ? "Update Pending" : "Published", versionNote: reason, updatedAt: new Date(), nextRecheckAt: recheckAt() } }
    );
  } catch (e) {
    await posts.updateOne({ _id: post._id }, { $set: { status: "Update Pending", error: e.message } });
    throw e;
  }
}

export { ObjectId };
