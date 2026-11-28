import "file:///E:/blogbuddy/backend/node_modules/dotenv/config.js";
import http from "http";
import { custom } from "file:///E:/blogbuddy/backend/src/adapters/custom.js";
import { encrypt } from "file:///E:/blogbuddy/backend/src/lib/crypto.js";
const KEY = "test-key-123"; const posts = [];
const srv = http.createServer((req, res) => {
  let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
    const auth = (req.headers.authorization || "").replace("Bearer ", "");
    const send = (c, o) => { res.writeHead(c, { "Content-Type": "application/json" }); res.end(JSON.stringify(o)); };
    if (auth !== KEY) return send(401, { error: "bad key" });
    if (req.url === "/api/blogbuddy/ping") return send(200, { ok: true, site: "mock-mern" });
    if (req.method === "POST" && req.url === "/api/blogbuddy/posts") { const p = JSON.parse(b); posts.push(p); return send(201, { id: posts.length, url: "https://mock/blog/" + p.slug }); }
    if (req.method === "PUT") { const p = JSON.parse(b); posts[0] = p; return send(200, { id: 1, url: "https://mock/blog/" + p.slug }); }
    if (req.url.startsWith("/api/blogbuddy/posts")) return send(200, posts.map((p) => ({ title: p.title, text: p.markdown, url: "u" })));
    send(404, {});
  });
});
await new Promise((r) => srv.listen(4999, r));
const conn = { platform: "custom", baseUrl: "http://localhost:4999/api/blogbuddy", secretEnc: encrypt(KEY) };
console.log("connect:", (await custom.connect(conn)).message);
const r = await custom.createPost(conn, { title: "T", html: "<p>x</p>", markdown: "x", excerpt: "e", slug: "t" });
console.log("create:", r);
console.log("update:", await custom.updatePost(conn, r.remoteId, { title: "T2", html: "<p>y</p>", markdown: "y", excerpt: "e", slug: "t" }));
console.log("getPosts:", await custom.getPosts(conn));
try { await custom.connect({ ...conn, secretEnc: encrypt("wrong") }); } catch (e) { console.log("wrong key ->", e.message); }
try { await custom.connect({ ...conn, baseUrl: "http://localhost:4999/nope" }); } catch (e) { console.log("wrong path ->", e.message); }
srv.close(); process.exit(0);
