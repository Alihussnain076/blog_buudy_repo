// End-to-end smoke test: node scripts/smoke.mjs [topic]
const API = process.env.API || "http://localhost:5000/api";
let token = null;
async function call(path, method = "GET", body) {
  const r = await fetch(API + path, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const fresh = r.headers.get("x-refresh-token"); if (fresh) token = fresh;
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${d.error || ""}`);
  return d;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const email = `smoke${Date.now()}@test.com`;
const reg = await call("/auth/register", "POST", { name: "Smoke Test", email, password: "password123", acceptTerms: true });
token = reg.token; console.log("registered", email);
const { project } = await call("/projects", "POST", { name: "Smoke Blog" });
await call(`/projects/${project._id}/connection`, "PUT", { platform: "demo" });
console.log("connect:", (await call(`/projects/${project._id}/connection/test`, "POST")).message);
const { post } = await call(`/projects/${project._id}/posts`, "POST", { topic: process.argv[2] || "benefits of drinking water", maxSources: 4 });
console.log("post", post._id, post.status);
for (;;) {
  await sleep(6000);
  const d = await call(`/posts/${post._id}`);
  console.log(new Date().toLocaleTimeString(), d.post.status, (d.post.jobLog || []).slice(-1)[0] || "");
  if (["In Review", "Failed"].includes(d.post.status)) { console.log(JSON.stringify({ title: d.post.title, seo: d.post.seo?.score, claims: d.post.claimCounts, refs: d.post.references.length, error: d.post.error })); break; }
}
console.log("POST_ID=" + post._id + " PROJECT_ID=" + project._id);
