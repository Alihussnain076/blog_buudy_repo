import fs from "fs";
const { MongoClient, ObjectId } = await import("file:///E:/blogbuddy/backend/node_modules/mongodb/lib/index.js");
const c = new MongoClient("mongodb://localhost:27017"); await c.connect();
const p = await c.db("blogbuddy").collection("posts").findOne({ _id: new ObjectId("6b05b449b2eb658b6e26fc67") });
const s = p.sections[1].sentences.find((x) => x.label === "verified" && x.ref);
const url = p.references.find((r) => r.n === s.ref).url;
fs.writeFileSync("E:/blogbuddy/scripts/one.json", JSON.stringify({ claims: [{ id: "a", text: s.text, url, evidence: s.evidence }] }));
console.log(url, "|", s.text); await c.close();
