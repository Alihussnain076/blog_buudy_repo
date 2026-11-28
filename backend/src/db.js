import { MongoClient, ObjectId } from "mongodb";

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017";
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
export let db;

export async function connectDb() {
  await client.connect();
  db = client.db(process.env.MONGODB_DB || "blogbuddy");
  await db.collection("users").createIndex({ email: 1 }, { unique: true });
  await db.collection("projects").createIndex({ userId: 1 });
  await db.collection("posts").createIndex({ userId: 1, projectId: 1, createdAt: -1 });
  await db.collection("chunks").createIndex({ postId: 1 });
  await db.collection("alerts").createIndex({ userId: 1, status: 1 });
  await db.collection("jobs").createIndex({ status: 1, runAt: 1 });
  await db.collection("publish_logs").createIndex({ postId: 1, at: -1 });
  await db.collection("site_posts").createIndex({ projectId: 1, slug: 1 });
  return db;
}

export async function dbPing() {
  try {
    await db.command({ ping: 1 });
    return true;
  } catch {
    return false;
  }
}

// Accepts a string and returns an ObjectId, or null when it is not a valid id
export function oid(id) {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

export { ObjectId };
