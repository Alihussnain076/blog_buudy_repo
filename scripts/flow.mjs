// Review -> approve -> publish -> Living Content -> schedule, on an existing In Review post
const API = "http://localhost:5000/api";
let token;
const [email, postId] = process.argv.slice(2);
async function call(path, method = "GET", body, okStatuses = []) {
  const r = await fetch(API + path, { method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: body ? JSON.stringify(body) : undefined });
  const f = r.headers.get("x-refresh-token"); if (f) token = f;
  const d = await r.json().catch(() => ({}));
  if (!r.ok && !okStatuses.includes(r.status)) throw new Error(`${method} ${path} -> ${r.status} ${d.error || ""}`);
  return { status: r.status, ...d };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toLocaleTimeString(), ...a);
token = (await (await fetch(API + "/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: "password123" }) })).json()).token;
let { post, project } = await call(`/posts/${postId}`);
const sec = post.sections.find((s) => s.kind === "section");
log("edit section:", sec.heading);
const text = sec.sentences.map((s) => s.text).join(" ") + " Drinking water is the best thing ever invented.";
let r = await call(`/posts/${postId}/sections/${sec.id}`, "PUT", { text });
log("  after edit claims", JSON.stringify(r.post.claimCounts), "version", r.post.sections.find((s) => s.id === sec.id).version);
r = await call(`/posts/${postId}/approve`, "POST", {}, [409]);
log("approve without confirm ->", r.status, r.needsConfirm ? "needs confirm" : "");
r = await call(`/posts/${postId}/approve`, "POST", { confirm: true });
log("approved:", r.post.status);
r = await call(`/posts/${postId}/publish`, "POST");
log("published:", r.post.status, r.post.publishedUrl);
const page = await (await fetch(r.post.publishedUrl)).text();
log("  demo page has title:", page.includes(r.post.title), "length", page.length, "has refs:", page.includes("References"));
// Living Content: tamper with one verified claim so it has a figure the source does not contain
const mongo = await import("mongodb");
const c = new mongo.MongoClient("mongodb://localhost:27017"); await c.connect();
const col = c.db("blogbuddy").collection("posts");
const doc = await col.findOne({ _id: new mongo.ObjectId(postId) });
let done = false;
for (const s of doc.sections) for (const x of s.sentences) if (!done && x.label === "verified" && x.ref) { x.text = x.text.replace(/\.$/, "") + " by 87 percent."; done = true; }
await col.updateOne({ _id: doc._id }, { $set: { sections: doc.sections } });
log("tampered one claim; queue recheck");
await call(`/posts/${postId}/recheck`, "POST");
for (let i = 0; i < 40; i++) { await sleep(8000); const a = await call("/alerts?status=open"); if (a.alerts.length) { log("alerts:", a.alerts.map((x) => `${x.type}/${x.result}: ${x.detail}`).join(" | ")); break; } if (i === 39) log("no alert raised"); }
const al = (await call("/alerts?status=open")).alerts.find((x) => x.type === "changed");
if (al) {
  log("approve alert -> regenerate & update live post");
  await call(`/alerts/${al._id}/approve`, "POST");
  for (let i = 0; i < 60; i++) { await sleep(8000); const p = (await call(`/posts/${postId}`)).post; if (p.status !== "Updating") { log("post status after update:", p.status, p.versionNote); break; } }
}
const live = await (await fetch(post.publishedUrl || r.post.publishedUrl)).text();
log("live page still reachable:", live.length > 500);
await c.close();
log("FLOW DONE");
