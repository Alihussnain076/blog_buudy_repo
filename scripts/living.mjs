// Living Content test on a Published post: tamper one verified claim, re-check, approve the alert, check the live page
const API = "http://localhost:5000/api";
const [email, postId] = process.argv.slice(2);
const { MongoClient, ObjectId } = await import("file:///E:/blogbuddy/backend/node_modules/mongodb/lib/index.js");
let token;
async function call(path, method = "GET", body) {
  const r = await fetch(API + path, { method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: body ? JSON.stringify(body) : undefined });
  const f = r.headers.get("x-refresh-token"); if (f) token = f;
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${d.error || ""}`);
  return d;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toLocaleTimeString(), ...a);
token = (await (await fetch(API + "/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: "password123" }) })).json()).token;
const c = new MongoClient("mongodb://localhost:27017"); await c.connect();
const col = c.db("blogbuddy").collection("posts");
const doc = await col.findOne({ _id: new ObjectId(postId) });
let tampered = process.env.SKIP_TAMPER ? "(already tampered)" : "";
for (const s of doc.sections) for (const x of s.sentences) if (!tampered && x.label === "verified" && x.ref) { x.text = x.text.replace(/\.$/, "") + " by 87 percent."; tampered = x.text; }
if (!process.env.SKIP_TAMPER) await col.updateOne({ _id: doc._id }, { $set: { sections: doc.sections } });
log("tampered claim:", tampered);
await call(`/posts/${postId}/recheck`, "POST");
let alert;
for (let i = 0; i < 60 && !alert; i++) { await sleep(8000); alert = (await call("/alerts?status=open")).alerts.find((x) => x.postId === postId && x.type === "changed"); }
if (!alert) { log("NO ALERT RAISED"); process.exit(1); }
log("alert:", alert.result, "-", alert.detail);
log("approve alert");
await call(`/alerts/${alert._id}/approve`, "POST");
for (let i = 0; i < 80; i++) { await sleep(8000); const p = (await call(`/posts/${postId}`)).post; if (p.status !== "Updating") { log("post status:", p.status, "|", p.versionNote); break; } }
const p = (await call(`/posts/${postId}`)).post;
const live = await (await fetch(p.publishedUrl)).text();
log("live page contains tampered text:", live.includes("87 percent"), "| section version:", p.sections.find((s) => s.id === alert.sectionId).version);
await c.close(); log("LIVING DONE");
