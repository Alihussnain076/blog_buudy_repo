import { wordpress } from "./wordpress.js";
import { demosite } from "./demosite.js";
import { custom } from "./custom.js";

// SiteAdapter registry (REQ-PUB-01 / REQ-PUB-08): a new platform = one new adapter with the same four functions
// connect(conn), createPost(conn, post), updatePost(conn, remoteId, post), getPosts(conn)
const adapters = { wordpress, custom, demo: demosite };

export function getAdapter(platform) {
  const a = adapters[platform];
  if (!a) throw new Error("This website type is not supported yet.");
  return a;
}

export const PLATFORMS = [
  { id: "wordpress", label: "WordPress (REST API)", needsCredentials: true },
  { id: "custom", label: "Custom website API (MERN / Node / any site)", needsCredentials: true },
  { id: "demo", label: "BlogBuddy Demo Site (built-in custom site)", needsCredentials: false },
];
