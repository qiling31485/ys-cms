// ============================================================
// ys-cms 本地管理服务器
// 运行: node server.mjs
// 提供后台编辑功能，保存文章到本地 .md 文件
// ============================================================

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const POSTS_DIR = path.resolve(__dirname, "src/content/posts");
const PUBLIC_DIR = path.resolve(__dirname, "public/uploads");
const USERS_FILE = path.resolve(__dirname, "data/users.json");
const PORT = 3000;

fs.mkdirSync(POSTS_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_DIR, { recursive: true });
fs.mkdirSync(path.dirname(USERS_FILE), { recursive: true });

// User management
function getUsers() {
  try { return JSON.parse(fs.readFileSync(USERS_FILE, "utf-8")); }
  catch { return []; }
}
function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}
const JWT_SECRET = process.env.JWT_SECRET || "ys-cms-dev-secret";

function createToken(userId) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ sub: userId, iat: Math.floor(Date.now()/1000), exp: Math.floor(Date.now()/1000) + 86400 * 7 })).toString("base64url");
  const sig = crypto.createHmac("sha256", JWT_SECRET).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${sig}`;
}
function verifyToken(token) {
  try {
    const [header, payload, sig] = token.split(".");
    const expected = crypto.createHmac("sha256", JWT_SECRET).update(`${header}.${payload}`).digest("base64url");
    if (sig !== expected) return null;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (data.exp < Math.floor(Date.now()/1000)) return null;
    return data;
  } catch { return null; }
}
function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 32, "sha256");
  return salt.toString("base64") + ":" + hash.toString("base64");
}
function verifyPassword(password, stored) {
  const [saltB64, hashB64] = stored.split(":");
  const salt = Buffer.from(saltB64, "base64");
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 32, "sha256");
  return hash.toString("base64") === hashB64;
}

function parseBody(req) {
	return new Promise((resolve, reject) => {
		let body = "";
		req.on("data", (chunk) => (body += chunk));
		req.on("end", () => {
			try { resolve(JSON.parse(body)); }
			catch { reject(new Error("Invalid JSON")); }
		});
	});
}

function parseFormData(req) {
	return new Promise((resolve, reject) => {
		const boundary = req.headers["content-type"]?.split("boundary=")[1];
		if (!boundary) return reject(new Error("No boundary"));
		let raw = Buffer.alloc(0);
		req.on("data", (chunk) => raw = Buffer.concat([raw, chunk]));
		req.on("end", () => {
			const parts = [];
			const sections = raw.toString("latin1").split(`--${boundary}`);
			for (const section of sections) {
				const match = section.match(/name="([^"]+)"(?:; filename="([^"]*)")?\r\n\r\n([\s\S]*?)\r\n--$/);
				if (match) {
					parts.push({ name: match[1], filename: match[2], data: match[3] });
				}
			}
			resolve(parts);
		});
	});
}

function slugify(text) {
	return text.toLowerCase()
		.replace(/[^\w\u4e00-\u9fa5]+/g, "-")
		.replace(/^-|-$/g, "").substring(0, 80) || "post";
}

function gitCommit(message) {
  if (/[^\w\u4e00-\u9fa5\s\-_,.。，、！!?？:：()（）]/.test(message)) return false;
  try {
    execSync(`git add -A`, { cwd: __dirname, stdio: "pipe" });
    execSync(`git commit -m "${message.replace(/"/g, '\\"')}"`, { cwd: __dirname, stdio: "pipe" });
		return true;
	} catch {
		return false; // 不是 git 仓库或没有变更
	}
}

function stripHtml(str) {
  return String(str).replace(/<[^>]*>/g, "").trim();
}

function getGitInfo() {
	try {
		const hash = execSync("git rev-parse --short=7 HEAD", { cwd: __dirname, stdio: "pipe" }).toString().trim();
		const count = execSync("git rev-list --count HEAD", { cwd: __dirname, stdio: "pipe" }).toString().trim();
		return { hash, count };
	} catch {
		return { hash: "unknown", count: "0" };
	}
}

const server = http.createServer(async (req, res) => {
	const url = new URL(req.url, `http://localhost:${PORT}`);
	const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE", "Access-Control-Allow-Headers": "Content-Type,Authorization" };

	if (req.method === "OPTIONS") {
		res.writeHead(204, cors); res.end(); return;
	}

	// Auth — register
	if (req.method === "POST" && url.pathname === "/api/auth/register") {
		try {
			const body = await parseBody(req);
			if (!body.email || !body.password || !body.name) {
				res.writeHead(400, cors); res.end(JSON.stringify({ error: "Missing fields" })); return;
			}
			const users = getUsers();
			if (users.find(u => u.email === body.email)) {
				res.writeHead(409, cors); res.end(JSON.stringify({ error: "Email already exists" })); return;
			}
			const user = { id: crypto.randomUUID(), email: body.email, name: body.name, role: "author", password: hashPassword(body.password), created: new Date().toISOString() };
			users.push(user);
			saveUsers(users);
			const token = createToken(user.id);
			res.writeHead(201, { ...cors, "Content-Type": "application/json" });
			res.end(JSON.stringify({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } }));
		} catch (e) { res.writeHead(400, cors); res.end(JSON.stringify({ error: e.message })); }
		return;
	}

	// Auth — login
	if (req.method === "POST" && url.pathname === "/api/auth/login") {
		try {
			const body = await parseBody(req);
			const users = getUsers();
			const user = users.find(u => u.email === body.email);
			if (!user || !user.password || !verifyPassword(body.password, user.password)) {
				res.writeHead(401, cors); res.end(JSON.stringify({ error: "Invalid credentials" })); return;
			}
			const token = createToken(user.id);
			res.writeHead(200, { ...cors, "Content-Type": "application/json" });
			res.end(JSON.stringify({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } }));
		} catch (e) { res.writeHead(400, cors); res.end(JSON.stringify({ error: e.message })); }
		return;
	}

	// Auth — me
	if (req.method === "GET" && url.pathname === "/api/auth/me") {
		const auth = req.headers.authorization;
		if (!auth?.startsWith("Bearer ")) { res.writeHead(401, cors); res.end(JSON.stringify({ error: "Unauthorized" })); return; }
		const payload = verifyToken(auth.slice(7));
		if (!payload) { res.writeHead(401, cors); res.end(JSON.stringify({ error: "Invalid token" })); return; }
		const users = getUsers();
		const user = users.find(u => u.id === payload.sub);
		if (!user) { res.writeHead(401, cors); res.end(JSON.stringify({ error: "User not found" })); return; }
		res.writeHead(200, { ...cors, "Content-Type": "application/json" });
		res.end(JSON.stringify({ id: user.id, name: user.name, email: user.email, role: user.role }));
		return;
	}

	// Auth middleware for protected routes (except comments - they're public)
	if (url.pathname.startsWith("/api/") && !url.pathname.startsWith("/api/auth/") && !url.pathname.startsWith("/api/comments")) {
		const auth = req.headers.authorization;
		if (!auth?.startsWith("Bearer ")) { res.writeHead(401, cors); res.end(JSON.stringify({ error: "Unauthorized" })); return; }
		const payload = verifyToken(auth.slice(7));
		if (!payload) { res.writeHead(401, cors); res.end(JSON.stringify({ error: "Invalid token" })); return; }
		req.user = payload;
	}

	// Users — list
	if (req.method === "GET" && url.pathname === "/api/users") {
		const users = getUsers();
		const safe = users.map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, github_id: u.github_id, created_at: u.created, avatar: u.avatar }));
		res.writeHead(200, { ...cors, "Content-Type": "application/json" });
		res.end(JSON.stringify(safe));
		return;
	}

	// Users — change role
	if (req.method === "PUT" && url.pathname.startsWith("/api/users/") && url.pathname.endsWith("/role")) {
		try {
			const body = await parseBody(req);
			const userId = url.pathname.split("/")[3];
			const users = getUsers();
			const user = users.find(u => u.id === userId);
			if (!user) { res.writeHead(404, cors); res.end(JSON.stringify({ error: "Not found" })); return; }
			user.role = body.role;
			saveUsers(users);
			res.writeHead(200, { ...cors, "Content-Type": "application/json" });
			res.end(JSON.stringify({ success: true }));
		} catch (e) { res.writeHead(400, cors); res.end(JSON.stringify({ error: e.message })); }
		return;
	}

	// Settings — get
	if (req.method === "GET" && url.pathname === "/api/settings") {
		res.writeHead(200, { ...cors, "Content-Type": "application/json" });
		res.end(JSON.stringify({
			title: "云深不知处",
			description: "行到水穷处，坐看云起时。",
			url: "https://ys.wiki",
			author: "云深不知处",
			pageSize: 10,
		}));
		return;
	}

	// Settings — save
	if (req.method === "PUT" && url.pathname === "/api/settings") {
		try {
			const body = await parseBody(req);
			// Settings are stored in src/config.ts, just confirm receipt
			res.writeHead(200, { ...cors, "Content-Type": "application/json" });
			res.end(JSON.stringify({ success: true, message: "请手动修改 src/config.ts 更新配置" }));
		} catch (e) { res.writeHead(400, cors); res.end(JSON.stringify({ error: e.message })); }
		return;
	}

	// 统计信息（给仪表盘用）
	if (req.method === "GET" && url.pathname === "/api/stats") {
		const files = fs.existsSync(POSTS_DIR) ? fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith(".md")) : [];
		const published = [], drafts = [];
		let totalWords = 0;
		for (const f of files) {
			const raw = fs.readFileSync(path.join(POSTS_DIR, f), "utf-8");
			const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
			const isDraft = match?.[1]?.includes("draft: true");
			const content = match?.[2]?.trim() || "";
			totalWords += content.replace(/<[^>]*>/g, "").length;
			(isDraft ? drafts : published).push(f);
		}
		const imgCount = fs.existsSync(PUBLIC_DIR) ? fs.readdirSync(PUBLIC_DIR).filter(f => /\.(png|jpg|jpeg|gif|webp|svg)$/i.test(f)).length : 0;
		const git = getGitInfo();
		res.writeHead(200, { ...cors, "Content-Type": "application/json" });
		res.end(JSON.stringify({
			total: files.length, published: published.length, drafts: drafts.length,
			totalWords, imgCount, gitHash: git.hash, gitCount: git.count,
		}));
		return;
	}

	// 获取所有文章（含封面）
	if (req.method === "GET" && url.pathname === "/api/posts") {
		const files = fs.existsSync(POSTS_DIR) ? fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith(".md")) : [];
		const posts = files.map((f) => {
			const slug = f.replace(/\.md$/, "");
			const raw = fs.readFileSync(path.join(POSTS_DIR, f), "utf-8");
			const match = raw.match(/^---\n([\s\S]*?)\n---/);
			const meta = {};
			if (match) {
				for (const line of match[1].split("\n")) {
					const kv = line.match(/^(\w+):\s*(.+)$/);
					if (kv) meta[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1");
				}
			}
			return { slug, title: meta.title || slug, published: meta.published || "", draft: meta.draft === "true", image: meta.image || "" };
		});
		posts.sort((a, b) => (a.published > b.published ? -1 : 1));
		res.writeHead(200, { ...cors, "Content-Type": "application/json" });
		res.end(JSON.stringify(posts));
		return;
	}

	// 获取单篇文章
	if (req.method === "GET" && url.pathname.startsWith("/api/posts/")) {
		const slug = decodeURIComponent(url.pathname.replace("/api/posts/", "").replace(/\/$/, ""));
		const filePath = path.join(POSTS_DIR, `${slug}.md`);
		if (!fs.existsSync(filePath)) {
			res.writeHead(404, cors); res.end(JSON.stringify({ error: "Not found" })); return;
		}
		const raw = fs.readFileSync(filePath, "utf-8");
		const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
		const data = { slug, title: "", published: "", description: "", tags: [], draft: false, image: "", content: "" };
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
		res.writeHead(200, { ...cors, "Content-Type": "application/json" });
		res.end(JSON.stringify(data));
		return;
	}

	// 上传图片
	if (req.method === "POST" && url.pathname === "/api/upload") {
		try {
			const parts = await parseFormData(req);
			const file = parts.find(p => p.filename);
			if (!file) { res.writeHead(400, cors); res.end(JSON.stringify({ error: "No file" })); return; }

			const ext = path.extname(file.filename) || ".png";
			const name = `${Date.now()}${ext}`;
			const buffer = Buffer.from(file.data, "latin1");
			fs.writeFileSync(path.join(PUBLIC_DIR, name), buffer);

			const imgUrl = `/uploads/${name}`;
			res.writeHead(200, { ...cors, "Content-Type": "application/json" });
			res.end(JSON.stringify({ url: imgUrl }));
		} catch (e) {
			res.writeHead(400, cors); res.end(JSON.stringify({ error: e.message }));
		}
		return;
	}

	// 获取已上传图片列表
	if (req.method === "GET" && url.pathname === "/api/uploads") {
		const files = fs.existsSync(PUBLIC_DIR) ? fs.readdirSync(PUBLIC_DIR) : [];
		const images = files.filter(f => /\.(png|jpg|jpeg|gif|webp|svg)$/i.test(f))
			.map(f => ({ name: f, url: "/uploads/" + f, time: fs.statSync(path.join(PUBLIC_DIR, f)).mtimeMs }))
			.sort((a, b) => b.time - a.time);
		res.writeHead(200, { ...cors, "Content-Type": "application/json" });
		res.end(JSON.stringify(images));
		return;
	}

	// 保存文章（含封面图、自动 git 提交）
	if (req.method === "POST" && url.pathname === "/api/posts") {
		try {
			const body = await parseBody(req);
			const slug = body.slug || slugify(body.title);
			const date = body.published ? body.published.split("T")[0] : new Date().toISOString().split("T")[0];
			const tags = Array.isArray(body.tags) ? body.tags.map((t) => `"${t}"`).join(", ") : "";
			const now = new Date().toISOString().split("T")[0];

			const frontmatter = [
				"---",
				`title: "${body.title.replace(/"/g, '\\"')}"`,
				`published: ${date}`,
				body.description ? `description: "${body.description.replace(/"/g, '\\"')}"` : "",
				tags ? `tags: [${tags}]` : "",
				body.image ? `image: "${body.image}"` : "",
				body.draft ? "draft: true" : "",
				"---",
			].filter(Boolean).join("\n");

			const markdown = `${frontmatter}\n\n${body.content}`;
			fs.writeFileSync(path.join(POSTS_DIR, `${slug}.md`), markdown, "utf-8");

			// 自动 Git 提交
			const action = body.draft ? "保存草稿" : "发布文章";
			const committed = gitCommit(`${action}: ${body.title}`);

			res.writeHead(200, { ...cors, "Content-Type": "application/json" });
			res.end(JSON.stringify({ success: true, slug, committed }));
		} catch (e) {
			res.writeHead(400, cors); res.end(JSON.stringify({ error: e.message }));
		}
		return;
	}

	// Comments — list by post
	if (req.method === "GET" && url.pathname === "/api/comments") {
		const postSlug = url.searchParams.get("post_slug") || "";
		const commentsFile = path.resolve(__dirname, "data/comments.json");
		try {
			const all = JSON.parse(fs.readFileSync(commentsFile, "utf-8"));
			const filtered = postSlug ? all.filter(c => c.post_slug === postSlug) : all;
			filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
			res.writeHead(200, { ...cors, "Content-Type": "application/json" });
			res.end(JSON.stringify(filtered));
		} catch { res.end(JSON.stringify([])); }
		return;
	}

	// Comments — create
	if (req.method === "POST" && url.pathname === "/api/comments") {
		try {
			const body = await parseBody(req);
			if (!body.post_slug || !body.author_name || !body.content) {
				res.writeHead(400, cors); res.end(JSON.stringify({ error: "Missing fields" })); return;
			}
			const commentsFile = path.resolve(__dirname, "data/comments.json");
			const all = fs.existsSync(commentsFile) ? JSON.parse(fs.readFileSync(commentsFile, "utf-8")) : [];
			const comment = {
				id: crypto.randomUUID(), post_slug: body.post_slug,
				author_name: stripHtml(body.author_name).substring(0, 50),
				content: stripHtml(body.content).substring(0, 2000),
				created_at: new Date().toISOString(), approved: 0,
			};
			all.push(comment);
			fs.writeFileSync(commentsFile, JSON.stringify(all, null, 2));
			res.writeHead(201, { ...cors, "Content-Type": "application/json" });
			res.end(JSON.stringify({ success: true, id: comment.id }));
		} catch (e) { res.writeHead(400, cors); res.end(JSON.stringify({ error: e.message })); }
		return;
	}

	// Comments — approve
	if (req.method === "PUT" && url.pathname.startsWith("/api/comments/")) {
		try {
			const body = await parseBody(req);
			const id = url.pathname.split("/").pop();
			const commentsFile = path.resolve(__dirname, "data/comments.json");
			const all = JSON.parse(fs.readFileSync(commentsFile, "utf-8"));
			const idx = all.findIndex(c => c.id === id);
			if (idx === -1) { res.writeHead(404, cors); res.end(JSON.stringify({ error: "Not found" })); return; }
			all[idx].approved = body.approved ? 1 : 0;
			fs.writeFileSync(commentsFile, JSON.stringify(all, null, 2));
			res.writeHead(200, { ...cors, "Content-Type": "application/json" });
			res.end(JSON.stringify({ success: true }));
		} catch (e) { res.writeHead(400, cors); res.end(JSON.stringify({ error: e.message })); }
		return;
	}

	// Comments — delete
	if (req.method === "DELETE" && url.pathname.startsWith("/api/comments/")) {
		try {
			const id = url.pathname.split("/").pop();
			const commentsFile = path.resolve(__dirname, "data/comments.json");
			const all = JSON.parse(fs.readFileSync(commentsFile, "utf-8"));
			const filtered = all.filter(c => c.id !== id);
			fs.writeFileSync(commentsFile, JSON.stringify(filtered, null, 2));
			res.writeHead(200, { ...cors, "Content-Type": "application/json" });
			res.end(JSON.stringify({ success: true }));
		} catch (e) { res.writeHead(400, cors); res.end(JSON.stringify({ error: e.message })); }
		return;
	}

	res.writeHead(404, cors);
	res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, () => {
	const git = getGitInfo();
	console.log(`\n  📝 ys-cms 管理后台已启动`);
	console.log(`  ───────────────────────────`);
	console.log(`  🌐 打开: http://localhost:${PORT}/admin`);
	console.log(`  📁 文章目录: ${POSTS_DIR}`);
	console.log(`  🖼  上传目录: ${PUBLIC_DIR}`);
	console.log(`  🔖 Git: ${git.count} commits @ ${git.hash}\n`);
});
