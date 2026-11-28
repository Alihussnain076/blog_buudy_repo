# Connecting a site whose blogs only exist in a seed file

**The problem.** A seed file (for example `seedBlogs.js` or `blogs.json`) is just a script that fills the database once, or a
fixed list inside the code. A deployed site cannot add posts to it: files on a hosting server are read-only or are reset on every
deploy, and a seed only runs when someone runs it. So BlogBuddy cannot "publish into the seed file".

**The fix (about 30 minutes, done once by your friend).** Give the site a real blog: blogs are stored as documents in MongoDB, the
site reads them from the database, and BlogBuddy writes new ones through a small API. The old seed posts are moved into the
database once, so nothing is lost.

```
BlogBuddy (your PC)  --HTTPS + secret key-->  friend's Express API  -->  MongoDB "blogposts"  -->  React blog pages
```

## Step 1: a blog model in the backend

If the seed already inserts into a Mongo collection, reuse that model and just add the fields that are missing
(`slug`, `content`, `excerpt`, `published`). Otherwise create `models/BlogPost.js`:

```js
const mongoose = require("mongoose");

const BlogPostSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    excerpt: { type: String, default: "" },
    content: { type: String, required: true },   // HTML
    markdown: { type: String, default: "" },
    image: { type: String, default: "" },
    author: { type: String, default: "Admin" },
    published: { type: Boolean, default: true },
    source: { type: String, default: "seed" },    // "seed" or "blogbuddy"
  },
  { timestamps: true }
);

module.exports = mongoose.model("BlogPost", BlogPostSchema);
```

## Step 2: move the old seed posts into the database (one time)

Keep the seed file, but make it insert only posts that are missing, and run it once on the server (or locally against the
production database URL):

```js
// scripts/importSeedBlogs.js   run:  node scripts/importSeedBlogs.js
require("dotenv").config();
const mongoose = require("mongoose");
const BlogPost = require("../models/BlogPost");
const seedBlogs = require("../data/blogs");   // <- your existing seed array: [{ title, content/description, image, ... }]

const slugify = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  for (const b of seedBlogs) {
    const slug = b.slug || slugify(b.title);
    await BlogPost.updateOne(
      { slug },
      { $setOnInsert: { title: b.title, slug, excerpt: b.excerpt || "", content: b.content || b.description || "", image: b.image || "", source: "seed" } },
      { upsert: true }
    );
  }
  console.log("done:", await BlogPost.countDocuments(), "posts in database");
  process.exit(0);
})();
```

Adjust the field names (`content`, `description`, ...) to what your seed array really uses. It is safe to run twice.

## Step 3: public routes for the website + the 4 BlogBuddy routes

`routes/blog.js`:

```js
const express = require("express");
const BlogPost = require("../models/BlogPost");
const router = express.Router();

/* ---------- public: used by your React blog pages ---------- */
router.get("/blogs", async (req, res) => {
  const posts = await BlogPost.find({ published: true }).sort({ createdAt: -1 }).select("-markdown");
  res.json(posts);
});
router.get("/blogs/:slug", async (req, res) => {
  const post = await BlogPost.findOne({ slug: req.params.slug, published: true });
  if (!post) return res.status(404).json({ error: "not found" });
  res.json(post);
});

/* ---------- private: only BlogBuddy (needs the secret key) ---------- */
const auth = (req, res, next) => {
  const key = (req.headers.authorization || "").replace("Bearer ", "") || req.headers["x-blogbuddy-key"];
  if (!process.env.BLOGBUDDY_KEY || key !== process.env.BLOGBUDDY_KEY) return res.status(401).json({ error: "bad key" });
  next();
};
const SITE = process.env.SITE_URL || "https://yoursite.com";
const urlFor = (p) => `${SITE}/blog/${p.slug}`;                // must match your React route (Step 4)

router.get("/blogbuddy/ping", auth, (req, res) => res.json({ ok: true, site: SITE }));

router.post("/blogbuddy/posts", auth, async (req, res) => {
  const { title, html, markdown, excerpt, slug } = req.body;
  let unique = slug, n = 1;
  while (await BlogPost.findOne({ slug: unique })) unique = `${slug}-${++n}`;
  const post = await BlogPost.create({ title, slug: unique, excerpt, content: html, markdown, source: "blogbuddy" });
  res.status(201).json({ id: post._id, url: urlFor(post) });
});

router.put("/blogbuddy/posts/:id", auth, async (req, res) => {
  const { title, html, markdown, excerpt } = req.body;
  const post = await BlogPost.findByIdAndUpdate(req.params.id, { title, content: html, markdown, excerpt }, { new: true });
  if (!post) return res.status(404).json({ error: "not found" });
  res.json({ id: post._id, url: urlFor(post) });
});

router.get("/blogbuddy/posts", auth, async (req, res) => {
  const posts = await BlogPost.find().sort({ createdAt: -1 }).limit(Number(req.query.limit) || 20);
  res.json(posts.map((p) => ({ title: p.title, text: p.markdown || p.content, url: urlFor(p) })));
});

module.exports = router;
```

In `server.js`:

```js
app.use(express.json({ limit: "2mb" }));
app.use("/api", require("./routes/blog"));
```

Add to the production environment variables (Render / Railway / VPS): `BLOGBUDDY_KEY` (a long random string) and
`SITE_URL` (the public address of the site). Create the key with
`node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"`.

## Step 4: show the blogs in the React frontend

Replace the code that imported the seed array with calls to the API.

```jsx
// pages/Blogs.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function Blogs() {
  const [posts, setPosts] = useState([]);
  useEffect(() => { fetch("/api/blogs").then((r) => r.json()).then(setPosts); }, []);
  return posts.map((p) => (
    <article key={p._id}>
      <h2><Link to={`/blog/${p.slug}`}>{p.title}</Link></h2>
      <p>{p.excerpt}</p>
    </article>
  ));
}

// pages/BlogDetail.jsx
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

export default function BlogDetail() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  useEffect(() => { fetch(`/api/blogs/${slug}`).then((r) => r.json()).then(setPost); }, [slug]);
  if (!post) return null;
  return (
    <article>
      <h1>{post.title}</h1>
      <div dangerouslySetInnerHTML={{ __html: post.content }} />
    </article>
  );
}
```

Routes: `<Route path="/blogs" element={<Blogs />} />` and `<Route path="/blog/:slug" element={<BlogDetail />} />`.
Use the full backend address instead of `/api/...` if the frontend and backend are on different domains (for example
`import.meta.env.VITE_API_URL` or `process.env.REACT_APP_API_URL`).

Old posts that were plain text in the seed can stay as they are; new BlogBuddy posts are HTML and are shown with
`dangerouslySetInnerHTML`.

## Step 5: connect in BlogBuddy

1. Deploy the backend and frontend.
2. Check `https://yoursite.com/api/blogs` returns the old posts, then run the import script once if it is empty.
3. BlogBuddy > project > **Website** tab > **Custom website API**.
4. **API address:** `https://yoursite.com/api/blogbuddy`   **Secret key:** the value of `BLOGBUDDY_KEY`.
5. **Save connection**, **Test connection** (should say "Connected to ..."), then **Analyse my site's existing posts** in the
   Writing style tab: BlogBuddy learns the style from the imported seed posts.
6. Write a blog, approve it, **Publish now**. It appears at `https://yoursite.com/blog/<slug>`.

## If the friend cannot change the code

Then there is no way to publish to the live site from BlogBuddy: the site has no place that accepts new posts. The only
alternatives are (a) the friend publishes the exported article by hand (BlogBuddy: **Export .md / .html** on the post page), or
(b) the posts live on a separate blog (for example a free WordPress site) that the main site links to; BlogBuddy connects to
that WordPress blog directly.
