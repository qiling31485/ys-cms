import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile, writeFile, unlink, mkdir, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.resolve(ROOT, 'data');
const USERS_FILE = path.resolve(DATA_DIR, 'users.json');
const COMMENTS_FILE = path.resolve(DATA_DIR, 'comments.json');
const POSTS_DIR = path.resolve(ROOT, 'src/content/posts');
const UPLOADS_DIR = path.resolve(ROOT, 'public/uploads');
const BASE = 'http://localhost:3000';

// 使用时间戳保证唯一性
const TS = Date.now();
const TEST_EMAIL = `test-${TS}@example.com`;
const TEST_PASS = 'TestPass123!';
const TEST_NAME = 'Test User';

let serverProcess;
let testSlugs = [];
let originalUsers = null;
let originalComments = null;

// ─── 辅助函数 ────────────────────────────────────────────

function isPortInUse(port) {
  return new Promise((resolve) => {
    const srv = createServer();
    srv.once('error', () => resolve(true));
    srv.once('listening', () => { srv.close(); resolve(false); });
    srv.listen(port);
  });
}

function startServer() {
  return new Promise((resolve, reject) => {
    serverProcess = spawn('node', ['server.mjs'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
    const timer = setTimeout(() => {
      stopServer();
      reject(new Error('Server start timeout (15s)'));
    }, 15000);
    serverProcess.stdout.on('data', (d) => {
      if (d.toString().includes('启动')) { clearTimeout(timer); resolve(); }
    });
    serverProcess.stderr.on('data', (d) => {
      const msg = d.toString();
      if (msg.includes('EADDRINUSE')) {
        clearTimeout(timer);
        reject(new Error('Port 3000 already in use'));
      }
    });
    serverProcess.on('error', (e) => { clearTimeout(timer); reject(e); });
    serverProcess.on('exit', (c) => { clearTimeout(timer); reject(new Error(`Server exit code ${c}`)); });
  });
}

function stopServer() {
  if (serverProcess) {
    try { serverProcess.kill('SIGTERM'); } catch {}
    serverProcess = null;
  }
}

async function backupData() {
  try { originalUsers = await readFile(USERS_FILE, 'utf-8'); } catch { originalUsers = null; }
  try { originalComments = await readFile(COMMENTS_FILE, 'utf-8'); } catch { originalComments = null; }
}

async function restoreData() {
  if (originalUsers !== null) {
    try { await writeFile(USERS_FILE, originalUsers, 'utf-8'); } catch {}
  } else {
    try { await rm(USERS_FILE); } catch {}
  }
  if (originalComments !== null) {
    try { await writeFile(COMMENTS_FILE, originalComments, 'utf-8'); } catch {}
  } else {
    try { await rm(COMMENTS_FILE); } catch {}
  }
  // 清理测试创建的文章
  for (const slug of testSlugs) {
    try { await unlink(path.join(POSTS_DIR, `${slug}.md`)); } catch {}
  }
}

async function api(method, pathname, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${pathname}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, headers: Object.fromEntries(res.headers.entries()) };
}

// ─── 检查端口并运行 ─────────────────────────────────────

const portInUse = await isPortInUse(3000);

if (portInUse) {
  describe('Server API (skipped)', () => {
    it('端口 3000 被占用，跳过所有 server 测试');
  });
} else {
  describe('Server HTTP API', () => {
    let token;
    let registeredUser;

    before(async () => {
      await backupData();
      await startServer();
    });

    after(async () => {
      stopServer();
      await restoreData();
    });

    // ─── CORS 预检 ──────────────────────────────────

    describe('CORS & Preflight', () => {
      it('OPTIONS returns 204 with CORS headers', async () => {
        const res = await fetch(`${BASE}/api/posts`, { method: 'OPTIONS' });
        assert.strictEqual(res.status, 204);
        assert.strictEqual(res.headers.get('access-control-allow-origin'), '*');
        assert.ok(res.headers.get('access-control-allow-methods'));
      });
    });

    // ─── 注册 ──────────────────────────────────────

    describe('POST /api/auth/register', () => {
      it('201 — 注册成功', async () => {
        const r = await api('POST', '/api/auth/register', {
          email: TEST_EMAIL, password: TEST_PASS, name: TEST_NAME,
        });
        assert.strictEqual(r.status, 201);
        assert.ok(r.data.token, '应返回 token');
        assert.ok(r.data.user, '应返回 user 对象');
        assert.strictEqual(r.data.user.email, TEST_EMAIL);
        assert.strictEqual(r.data.user.name, TEST_NAME);
        assert.strictEqual(r.data.user.role, 'author');
        assert.ok(r.data.user.id, 'user 应有 id');
        token = r.data.token;
        registeredUser = r.data.user;
      });

      it('409 — 重复邮箱', async () => {
        const r = await api('POST', '/api/auth/register', {
          email: TEST_EMAIL, password: TEST_PASS, name: 'Dupe',
        });
        assert.strictEqual(r.status, 409);
        assert.strictEqual(r.data.error, 'Email already exists');
      });

      it('400 — 缺少 email', async () => {
        const r = await api('POST', '/api/auth/register', { password: 'x', name: 'x' });
        assert.strictEqual(r.status, 400);
      });

      it('400 — 缺少 password', async () => {
        const r = await api('POST', '/api/auth/register', { email: 'a@b.com', name: 'x' });
        assert.strictEqual(r.status, 400);
      });

      it('400 — 缺少 name', async () => {
        const r = await api('POST', '/api/auth/register', { email: 'a@b.com', password: 'x' });
        assert.strictEqual(r.status, 400);
      });

      it('400 — 空请求体', async () => {
        const r = await api('POST', '/api/auth/register', {});
        assert.strictEqual(r.status, 400);
      });

      it('201 — 响应包含 CORS 头', async () => {
        const r = await api('POST', '/api/auth/register', {
          email: `cors-${TS}@example.com`, password: TEST_PASS, name: 'CORS',
        });
        assert.strictEqual(r.status, 201);
        assert.strictEqual(r.headers['access-control-allow-origin'], '*');
      });
    });

    // ─── 登录 ──────────────────────────────────────

    describe('POST /api/auth/login', () => {
      it('200 — 正确凭据登录成功', async () => {
        const r = await api('POST', '/api/auth/login', {
          email: TEST_EMAIL, password: TEST_PASS,
        });
        assert.strictEqual(r.status, 200);
        assert.ok(r.data.token);
        assert.strictEqual(r.data.user.email, TEST_EMAIL);
        token = r.data.token;
      });

      it('401 — 错误密码', async () => {
        const r = await api('POST', '/api/auth/login', {
          email: TEST_EMAIL, password: 'WrongPassword!',
        });
        assert.strictEqual(r.status, 401);
        assert.strictEqual(r.data.error, 'Invalid credentials');
      });

      it('401 — 不存在的用户', async () => {
        const r = await api('POST', '/api/auth/login', {
          email: 'nonexistent@test.com', password: 'anything',
        });
        assert.strictEqual(r.status, 401);
      });

      it('200 — token 可用于后续请求', async () => {
        const loginR = await api('POST', '/api/auth/login', {
          email: TEST_EMAIL, password: TEST_PASS,
        });
        const meR = await api('GET', '/api/auth/me', undefined, loginR.data.token);
        assert.strictEqual(meR.status, 200);
        assert.strictEqual(meR.data.email, TEST_EMAIL);
      });
    });

    // ─── 当前用户 ──────────────────────────────────

    describe('GET /api/auth/me', () => {
      it('200 — 返回当前用户信息', async () => {
        const r = await api('GET', '/api/auth/me', undefined, token);
        assert.strictEqual(r.status, 200);
        assert.strictEqual(r.data.id, registeredUser.id);
        assert.strictEqual(r.data.email, TEST_EMAIL);
        assert.strictEqual(r.data.name, TEST_NAME);
        assert.strictEqual(r.data.role, 'author');
      });

      it('401 — 无 Authorization 头', async () => {
        const r = await api('GET', '/api/auth/me');
        assert.strictEqual(r.status, 401);
      });

      it('401 — 无效 token', async () => {
        const r = await api('GET', '/api/auth/me', undefined, 'invalid-token-value');
        assert.strictEqual(r.status, 401);
      });

      it('401 — 篡改的 token', async () => {
        const parts = token.split('.');
        parts[1] = parts[1].slice(0, -4) + 'XXXX';
        const r = await api('GET', '/api/auth/me', undefined, parts.join('.'));
        assert.strictEqual(r.status, 401);
      });
    });

    // ─── 404 ────────────────────────────────────────

    describe('Unknown routes', () => {
      it('returns 401 for unknown /api/ path without auth', async () => {
        const r = await api('GET', '/api/unknown-route');
        assert.strictEqual(r.status, 401);
      });

      it('returns 404 for unknown /api/ path with auth', async () => {
        const r = await api('GET', '/api/unknown-route', undefined, token);
        assert.strictEqual(r.status, 404);
        assert.strictEqual(r.data.error, 'Not found');
      });

      it('returns 404 for non-API path', async () => {
        const res = await fetch(`${BASE}/nonexistent-path`);
        assert.strictEqual(res.status, 404);
      });
    });

    // ─── 文章 CRUD ────────────────────────────────

    describe('Posts', () => {
      it('401 — 未登录访问 /api/posts', async () => {
        const r = await api('GET', '/api/posts');
        assert.strictEqual(r.status, 401);
      });

      it('POST /api/posts — 创建文章', async () => {
        const r = await api('POST', '/api/posts', {
          title: 'Test Article', content: '# Hello\n\nWorld', draft: false,
        }, token);
        assert.strictEqual(r.status, 200);
        assert.strictEqual(r.data.success, true);
        assert.ok(r.data.slug);
        testSlugs.push(r.data.slug);
      });

      it('POST /api/posts — 创建草稿', async () => {
        const r = await api('POST', '/api/posts', {
          title: 'Draft Article', content: 'Draft content', draft: true,
        }, token);
        assert.strictEqual(r.status, 200);
        assert.strictEqual(r.data.success, true);
        testSlugs.push(r.data.slug);
      });

      it('POST /api/posts — 带标签和描述', async () => {
        const r = await api('POST', '/api/posts', {
          title: 'Tagged Post', content: 'Content here', draft: false,
          tags: ['javascript', 'node'], description: 'A test post with tags',
        }, token);
        assert.strictEqual(r.status, 200);
        assert.strictEqual(r.data.success, true);
        testSlugs.push(r.data.slug);
      });

      it('POST /api/posts — 自定义 slug', async () => {
        const customSlug = `custom-slug-${TS}`;
        const r = await api('POST', '/api/posts', {
          slug: customSlug, title: 'Custom Slug Post', content: 'Content', draft: false,
        }, token);
        assert.strictEqual(r.status, 200);
        assert.strictEqual(r.data.slug, customSlug);
        testSlugs.push(customSlug);
      });

      it('GET /api/posts — 返回文章列表', async () => {
        const r = await api('GET', '/api/posts', undefined, token);
        assert.strictEqual(r.status, 200);
        assert.ok(Array.isArray(r.data));
        assert.ok(r.data.length >= testSlugs.length);
        // 每篇文章应有必要字段
        const post = r.data.find(p => testSlugs.includes(p.slug));
        assert.ok(post, '应包含刚创建的文章');
        assert.ok(post.title);
        assert.ok('draft' in post);
      });

      it('GET /api/posts/:slug — 获取单篇文章', async () => {
        const slug = testSlugs[0];
        const r = await api('GET', `/api/posts/${slug}`, undefined, token);
        assert.strictEqual(r.status, 200);
        assert.strictEqual(r.data.slug, slug);
        assert.ok(r.data.title);
        assert.ok(r.data.content);
      });

      it('GET /api/posts/:slug — 404 不存在的文章', async () => {
        const r = await api('GET', '/api/posts/nonexistent-xyz', undefined, token);
        assert.strictEqual(r.status, 404);
        assert.strictEqual(r.data.error, 'Not found');
      });

      it('POST /api/posts — 更新已有文章', async () => {
        const slug = testSlugs[0];
        const r = await api('POST', '/api/posts', {
          slug, title: 'Updated Title', content: '# Updated Content', draft: false,
        }, token);
        assert.strictEqual(r.status, 200);
        assert.strictEqual(r.data.success, true);

        // 验证更新生效
        const g = await api('GET', `/api/posts/${slug}`, undefined, token);
        assert.strictEqual(g.data.title, 'Updated Title');
        assert.ok(g.data.content.includes('Updated Content'));
      });

      it('GET /api/posts — 列表按发布时间倒序', async () => {
        const r = await api('GET', '/api/posts', undefined, token);
        assert.strictEqual(r.status, 200);
        if (r.data.length >= 2) {
          const dates = r.data.map(p => p.published).filter(Boolean);
          for (let i = 1; i < dates.length; i++) {
            assert.ok(dates[i - 1] >= dates[i], '列表应按发布时间倒序');
          }
        }
      });
    });

    // ─── 评论 ──────────────────────────────────────

    describe('Comments', () => {
      it('POST /api/comments — 无需登录即可创建评论', async () => {
        const slug = testSlugs[0] || 'test-post';
        const r = await api('POST', '/api/comments', {
          post_slug: slug, author_name: 'Commenter', content: 'Nice post!',
        });
        // 评论接口不需要认证
        assert.ok(r.status === 201 || r.status === 200, `expected 201 or 200, got ${r.status}`);
      });

      it('POST /api/comments — 带认证创建评论', async () => {
        const slug = testSlugs[0] || 'test-post';
        const r = await api('POST', '/api/comments', {
          post_slug: slug, author_name: 'Auth User', content: 'Auth comment',
        }, token);
        assert.strictEqual(r.status, 201);
        assert.strictEqual(r.data.success, true);
        assert.ok(r.data.id);
      });

      it('POST /api/comments — 400 缺少必填字段', async () => {
        const r = await api('POST', '/api/comments', { post_slug: 'x' }, token);
        assert.strictEqual(r.status, 400);
      });

      it('POST /api/comments — 400 缺少 content', async () => {
        const r = await api('POST', '/api/comments', {
          post_slug: 'x', author_name: 'A',
        }, token);
        assert.strictEqual(r.status, 400);
      });

      it('GET /api/comments — 返回评论列表', async () => {
        const r = await api('GET', '/api/comments', undefined, token);
        assert.strictEqual(r.status, 200);
        assert.ok(Array.isArray(r.data));
      });

      it('GET /api/comments?post_slug= — 按文章筛选', async () => {
        const slug = testSlugs[0] || 'test-post';
        const r = await api('GET', `/api/comments?post_slug=${slug}`, undefined, token);
        assert.strictEqual(r.status, 200);
        assert.ok(Array.isArray(r.data));
        // 所有返回的评论应属于指定文章
        for (const c of r.data) {
          assert.strictEqual(c.post_slug, slug);
        }
      });
    });

    // ─── 统计 ──────────────────────────────────────

    describe('GET /api/stats', () => {
      it('返回统计对象', async () => {
        const r = await api('GET', '/api/stats', undefined, token);
        assert.strictEqual(r.status, 200);
        assert.ok(typeof r.data.total === 'number', 'total 应为数字');
        assert.ok(typeof r.data.published === 'number', 'published 应为数字');
        assert.ok(typeof r.data.drafts === 'number', 'drafts 应为数字');
        assert.ok(typeof r.data.totalWords === 'number', 'totalWords 应为数字');
      });

      it('total = published + drafts', async () => {
        const r = await api('GET', '/api/stats', undefined, token);
        assert.strictEqual(r.data.total, r.data.published + r.data.drafts);
      });

      it('total >= 测试创建的文章数', async () => {
        const r = await api('GET', '/api/stats', undefined, token);
        assert.ok(r.data.total >= testSlugs.length,
          `total (${r.data.total}) should >= test slugs (${testSlugs.length})`);
      });

      it('包含 git 信息', async () => {
        const r = await api('GET', '/api/stats', undefined, token);
        assert.ok('gitHash' in r.data, '应包含 gitHash');
        assert.ok('gitCount' in r.data, '应包含 gitCount');
      });

      it('包含 imgCount', async () => {
        const r = await api('GET', '/api/stats', undefined, token);
        assert.ok(typeof r.data.imgCount === 'number', 'imgCount 应为数字');
      });

      it('401 — 未登录', async () => {
        const r = await api('GET', '/api/stats');
        assert.strictEqual(r.status, 401);
      });
    });
  });
}
