import { jwtVerify, jwtSign } from "./auth.mjs";

// D1 Schema
// CREATE TABLE users (
//   id TEXT PRIMARY KEY,
//   email TEXT UNIQUE,
//   github_id TEXT UNIQUE,
//   name TEXT NOT NULL,
//   avatar TEXT,
//   role TEXT NOT NULL DEFAULT 'author' CHECK(role IN ('admin','editor','author')),
//   password_hash TEXT,
//   created_at TEXT DEFAULT (datetime('now'))
// );
//
// CREATE TABLE sessions (
//   id TEXT PRIMARY KEY,
//   user_id TEXT NOT NULL,
//   expires_at TEXT NOT NULL,
//   created_at TEXT DEFAULT (datetime('now')),
//   FOREIGN KEY (user_id) REFERENCES users(id)
// );
//
// CREATE TABLE comments (
//   id TEXT PRIMARY KEY,
//   post_slug TEXT NOT NULL,
//   author_name TEXT NOT NULL,
//   content TEXT NOT NULL,
//   created_at TEXT DEFAULT (datetime('now')),
//   approved INTEGER DEFAULT 0
// );

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE",
      "Access-Control-Allow-Headers": "Content-Type,Authorization",
      "Content-Type": "application/json",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    try {
      // Auth routes
      if (url.pathname === "/api/auth/register" && request.method === "POST")
        return handleRegister(request, env, headers);
      if (url.pathname === "/api/auth/login" && request.method === "POST")
        return handleLogin(request, env, headers);
      if (url.pathname === "/api/auth/github" && request.method === "GET")
        return handleGitHubAuth(url, env, headers);
      if (url.pathname === "/api/auth/github/callback" && request.method === "GET")
        return handleGitHubCallback(url, env, headers);
      if (url.pathname === "/api/auth/me" && request.method === "GET")
        return handleGetMe(request, env, headers);

      // Protected routes
      const user = await authenticate(request, env);
      if (!user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers });
      }

      // Post routes
      if (url.pathname === "/api/posts" && request.method === "GET")
        return handleListPosts(env, headers, user);
      if (url.pathname === "/api/posts" && request.method === "POST")
        return handleSavePost(request, env, headers, user);
      if (url.pathname.startsWith("/api/posts/") && request.method === "GET")
        return handleGetPost(url, env, headers, user);

      // Stats
      if (url.pathname === "/api/stats" && request.method === "GET")
        return handleStats(env, headers, user);

      // Comments
      if (url.pathname === "/api/comments" && request.method === "GET")
        return handleListComments(env, headers, user);
      if (url.pathname === "/api/comments" && request.method === "POST")
        return handleCreateComment(request, env, headers);
      if (url.pathname.startsWith("/api/comments/") && request.method === "PUT")
        return handleApproveComment(url, request, env, headers, user);

      return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers });
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), { status: 500, headers });
    }
  },
};

async function authenticate(request, env) {
  const auth = request.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  try {
    const payload = await jwtVerify(auth.slice(7), env.JWT_SECRET);
    const user = await env.DB.prepare("SELECT id, name, email, role, avatar FROM users WHERE id = ?")
      .bind(payload.sub).first();
    return user;
  } catch { return null; }
}

async function handleRegister(request, env, headers) {
  const { email, password, name } = await request.json();
  if (!email || !password || !name) {
    return new Response(JSON.stringify({ error: "Missing fields" }), { status: 400, headers });
  }
  const id = crypto.randomUUID();
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, key, 256);
  const passwordHash = btoa(String.fromCharCode(...salt)) + ":" + btoa(String.fromCharCode(...new Uint8Array(hash)));

  try {
    await env.DB.prepare("INSERT INTO users (id, email, name, password_hash, role) VALUES (?, ?, ?, ?, 'author')")
      .bind(id, email, name, passwordHash).run();
    const token = await jwtSign({ sub: id, role: "author" }, env.JWT_SECRET);
    return new Response(JSON.stringify({ token, user: { id, name, email, role: "author" } }), { status: 201, headers });
  } catch (e) {
    return new Response(JSON.stringify({ error: "Email already exists" }), { status: 409, headers });
  }
}

async function handleLogin(request, env, headers) {
  const { email, password } = await request.json();
  if (!email || !password) {
    return new Response(JSON.stringify({ error: "Missing fields" }), { status: 400, headers });
  }
  const user = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
  if (!user) {
    return new Response(JSON.stringify({ error: "Invalid credentials" }), { status: 401, headers });
  }

  if (user.password_hash) {
    const [saltB64, hashB64] = user.password_hash.split(":");
    const salt = Uint8Array.from(atob(saltB64), c => c.charCodeAt(0));
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const hash = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, key, 256);
    const hashStr = btoa(String.fromCharCode(...new Uint8Array(hash)));
    if (hashStr !== hashB64) {
      return new Response(JSON.stringify({ error: "Invalid credentials" }), { status: 401, headers });
    }
  } else {
    return new Response(JSON.stringify({ error: "Use GitHub login" }), { status: 401, headers });
  }

  const token = await jwtSign({ sub: user.id, role: user.role }, env.JWT_SECRET);
  return new Response(JSON.stringify({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar } }), { headers });
}

async function handleGitHubAuth(url, env, headers) {
  const redirect = `${url.origin}/api/auth/github/callback`;
  const ghUrl = `https://github.com/login/oauth/authorize?client_id=${env.GITHUB_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirect)}&scope=user:email`;
  return Response.redirect(ghUrl, 302);
}

async function handleGitHubCallback(url, env, headers) {
  const code = url.searchParams.get("code");
  if (!code) {
    return new Response(JSON.stringify({ error: "No code" }), { status: 400, headers });
  }

  // Exchange code for token
  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code }),
  });
  const tokenData = await tokenRes.json();
  if (!tokenData.access_token) {
    return new Response(JSON.stringify({ error: "Failed to get token" }), { status: 400, headers });
  }

  // Get user info
  const userRes = await fetch("https://api.github.com/user", {
    headers: { "Authorization": `Bearer ${tokenData.access_token}` },
  });
  const ghUser = await userRes.json();

  // Get email
  const emailRes = await fetch("https://api.github.com/user/emails", {
    headers: { "Authorization": `Bearer ${tokenData.access_token}` },
  });
  const emails = await emailRes.json();
  const primaryEmail = emails.find(e => e.primary)?.email || ghUser.email || `${ghUser.login}@github.com`;

  // Find or create user
  let user = await env.DB.prepare("SELECT * FROM users WHERE github_id = ? OR email = ?")
    .bind(String(ghUser.id), primaryEmail).first();

  if (user) {
    await env.DB.prepare("UPDATE users SET github_id = ?, avatar = ?, name = ? WHERE id = ?")
      .bind(String(ghUser.id), ghUser.avatar_url, ghUser.login, user.id).run();
  } else {
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO users (id, email, github_id, name, avatar, role) VALUES (?, ?, ?, ?, ?, 'author')")
      .bind(id, primaryEmail, String(ghUser.id), ghUser.login, ghUser.avatar_url).run();
    user = { id, role: "author" };
  }

  const token = await jwtSign({ sub: user.id, role: user.role }, env.JWT_SECRET);
  return new Response(`<script>window.opener.postMessage({type:"github-auth",token:"${token}"},"${url.origin}");window.close();</script>`,
    { headers: { "Content-Type": "text/html" } });
}

async function handleGetMe(request, env, headers) {
  const user = await authenticate(request, env);
  if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers });
  return new Response(JSON.stringify(user), { headers });
}

async function handleListPosts(env, headers, user) {
  const prefix = env.POSTS_DIR || "src/content/posts";
  const files = await env.POSTS.list({ prefix });
  const posts = [];
  for (const file of files.objects) {
    if (!file.name.endsWith(".md")) continue;
    const slug = file.name.replace(".md", "");
    const obj = await env.POSTS.get(file.name);
    if (!obj) continue;
    const raw = await obj.text();
    const match = raw.match(/^---\n([\s\S]*?)\n---/);
    const meta = {};
    if (match) {
      for (const line of match[1].split("\n")) {
        const kv = line.match(/^(\w+):\s*(.+)$/);
        if (kv) meta[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1");
      }
    }
    posts.push({ slug, title: meta.title || slug, published: meta.published || "", draft: meta.draft === "true" });
  }
  posts.sort((a, b) => a.published < b.published ? 1 : -1);
  return new Response(JSON.stringify(posts), { headers });
}

async function handleGetPost(url, env, headers, user) {
  const slug = decodeURIComponent(url.pathname.replace("/api/posts/", "").replace(/\/$/, ""));
  const prefix = env.POSTS_DIR || "src/content/posts";
  const obj = await env.POSTS.get(`${prefix}/${slug}.md`);
  if (!obj) return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers });
  const raw = await obj.text();
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const data = { slug, title: "", published: "", description: "", tags: [], draft: false, content: "" };
  if (match) {
    for (const line of match[1].split("\n")) {
      const kv = line.match(/^(\w+):\s*(.+)$/);
      if (kv) {
        let val = kv[2].replace(/^"(.*)"$/, "$1");
        if (kv[1] === "tags") try { val = JSON.parse(val.replace(/'/g, '"')); } catch { val = []; }
        if (kv[1] === "draft") val = val === "true";
        data[kv[1]] = val;
      }
    }
    data.content = match[2].trim();
  }
  return new Response(JSON.stringify(data), { headers });
}

async function handleSavePost(request, env, headers, user) {
  const body = await request.json();
  const slug = body.slug || body.title.toLowerCase().replace(/[^\w\u4e00-\u9fa5]+/g, "-").replace(/^-|-$/g, "").substring(0, 80) || "post";
  const date = body.published ? body.published.split("T")[0] : new Date().toISOString().split("T")[0];
  const tags = Array.isArray(body.tags) ? body.tags.map(t => `"${t}"`).join(", ") : "";

  const frontmatter = [
    "---",
    `title: "${body.title.replace(/"/g, '\\"')}"`,
    `published: ${date}`,
    body.description ? `description: "${body.description}"` : "",
    tags ? `tags: [${tags}]` : "",
    body.draft ? "draft: true" : "",
    "---",
  ].filter(Boolean).join("\n");

  const markdown = `${frontmatter}\n\n${body.content}`;
  const prefix = env.POSTS_DIR || "src/content/posts";
  await env.POSTS.put(`${prefix}/${slug}.md`, markdown);

  return new Response(JSON.stringify({ success: true, slug }), { headers });
}

async function handleStats(env, headers, user) {
  const prefix = env.POSTS_DIR || "src/content/posts";
  const files = await env.POSTS.list({ prefix });
  let total = 0, published = 0, drafts = 0, totalWords = 0;
  for (const file of files.objects) {
    if (!file.name.endsWith(".md")) continue;
    total++;
    const obj = await env.POSTS.get(file.name);
    if (!obj) continue;
    const raw = await obj.text();
    const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (match) {
      const isDraft = match[1].includes("draft: true");
      (isDraft ? drafts : published)++;
      totalWords += match[2].trim().length;
    }
  }
  return new Response(JSON.stringify({ total, published, drafts, totalWords }), { headers });
}

async function handleListComments(env, headers, user) {
  const { results } = await env.DB.prepare("SELECT * FROM comments ORDER BY created_at DESC").all();
  return new Response(JSON.stringify(results), { headers });
}

async function handleCreateComment(request, env, headers) {
  const { post_slug, author_name, content } = await request.json();
  if (!post_slug || !author_name || !content) {
    return new Response(JSON.stringify({ error: "Missing fields" }), { status: 400, headers });
  }
  const strip = s => String(s).replace(/<[^>]*>/g, "").trim();
  const id = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO comments (id, post_slug, author_name, content) VALUES (?, ?, ?, ?)")
    .bind(id, post_slug, strip(author_name).substring(0, 50), strip(content).substring(0, 2000)).run();
  return new Response(JSON.stringify({ success: true, id }), { status: 201, headers });
}

async function handleApproveComment(url, request, env, headers, user) {
  if (user.role !== "admin" && user.role !== "editor") {
    return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403, headers });
  }
  const id = url.pathname.split("/").pop();
  const { approved } = await request.json();
  await env.DB.prepare("UPDATE comments SET approved = ? WHERE id = ?").bind(approved ? 1 : 0, id).run();
  return new Response(JSON.stringify({ success: true }), { headers });
}
