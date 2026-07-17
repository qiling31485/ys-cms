import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile, writeFile, unlink, access } from 'node:fs/promises';
import { createServer } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.resolve(ROOT, 'data');
const USERS_FILE = path.resolve(DATA_DIR, 'users.json');
const COMMENTS_FILE = path.resolve(DATA_DIR, 'comments.json');
const POSTS_DIR = path.resolve(ROOT, 'src/content/posts');
const BASE = 'http://localhost:3000';

const TEST_EMAIL = `test-${Date.now()}@example.com`;
const TEST_PASS = 'TestPass123!';
const TEST_NAME = 'Test User';

let serverProcess;
let testSlugs = [];
let originalUsers = null;
let originalComments = null;

function isPortInUse() {
  return new Promise((resolve) => {
    const srv = createServer();
    srv.once('error', () => resolve(true));
    srv.once('listening', () => { srv.close(); resolve(false); });
    srv.listen(3000);
  });
}

function startServer() {
  return new Promise((resolve, reject) => {
    serverProcess = spawn('node', ['server.mjs'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
    const timer = setTimeout(() => reject(new Error('Server start timeout')), 15000);
    serverProcess.stdout.on('data', (d) => {
      if (d.toString().includes('启动')) { clearTimeout(timer); resolve(); }
    });
    serverProcess.on('error', (e) => { clearTimeout(timer); reject(e); });
    serverProcess.on('exit', (c) => { clearTimeout(timer); reject(new Error(`Server exit code ${c}`)); });
  });
}

function stopServer() {
  if (serverProcess) { serverProcess.kill(); serverProcess = null; }
}

async function backupData() {
  try {
    await access(USERS_FILE);
    originalUsers = await readFile(USERS_FILE, 'utf-8');
  } catch { originalUsers = null; }
  try {
    await access(COMMENTS_FILE);
    originalComments = await readFile(COMMENTS_FILE, 'utf-8');
  } catch { originalComments = null; }
}

async function restoreData() {
  if (originalUsers !== null) {
    try { await writeFile(USERS_FILE, originalUsers, 'utf-8'); } catch {}
  }
  if (originalComments !== null) {
    try { await writeFile(COMMENTS_FILE, originalComments, 'utf-8'); } catch {}
  }
  for (const slug of testSlugs) {
    try { await unlink(path.join(POSTS_DIR, `${slug}.md`)); } catch {}
  }
}

async function api(method, pathname, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${pathname}`, {
    method, headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}

const portInUse = await isPortInUse();

if (portInUse) {
  describe('Server API (skipped)', () => {
    it('端口 3000 被占用，跳过所有 server 测试');
  });
} else {
  describe('Server HTTP API', () => {
    let token;

    before(async () => {
      await backupData();
      await startServer();
    });

    after(async () => {
      stopServer();
      await restoreData();
    });

    describe('Auth', () => {
      it('POST /api/auth/register — 201', async () => {
        const r = await api('POST', '/api/auth/register', {
          email: TEST_EMAIL, password: TEST_PASS, name: TEST_NAME,
        });
        assert.strictEqual(r.status, 201);
        assert.ok(r.data.token);
        assert.strictEqual(r.data.user.email, TEST_EMAIL);
        assert.strictEqual(r.data.user.role, 'author');
        token = r.data.token;
      });

      it('POST /api/auth/register — 409 duplicate email', async () => {
        const r = await api('POST', '/api/auth/register', {
          email: TEST_EMAIL, password: TEST_PASS, name: 'Dupe',
        });
        assert.strictEqual(r.status, 409);
        assert.strictEqual(r.data.error, 'Email already exists');
      });

      it('POST /api/auth/register — 400 missing fields', async () => {
        const r = await api('POST', '/api/auth/register', { email: TEST_EMAIL });
        assert.strictEqual(r.status, 400);
      });

      it('POST /api/auth/login — 200', async () => {
        const r = await api('POST', '/api/auth/login', {
          email: TEST_EMAIL, password: TEST_PASS,
        });
        assert.strictEqual(r.status, 200);
        assert.ok(r.data.token);
        token = r.data.token;
      });

      it('POST /api/auth/login — 401 wrong password', async () => {
        const r = await api('POST', '/api/auth/login', {
          email: TEST_EMAIL, password: 'wrong',
        });
        assert.strictEqual(r.status, 401);
      });

      it('POST /api/auth/login — 401 non-existent user', async () => {
        const r = await api('POST', '/api/auth/login', {
          email: 'noone@test.com', password: 'x',
        });
        assert.strictEqual(r.status, 401);
      });

      it('GET /api/auth/me — 200', async () => {
        const r = await api('GET', '/api/auth/me', undefined, token);
        assert.strictEqual(r.status, 200);
        assert.strictEqual(r.data.email, TEST_EMAIL);
      });

      it('GET /api/auth/me — 401 no token', async () => {
        const r = await api('GET', '/api/auth/me');
        assert.strictEqual(r.status, 401);
      });

      it('GET /api/auth/me — 401 bad token', async () => {
        const r = await api('GET', '/api/auth/me', undefined, 'Bearer bad');
        assert.strictEqual(r.status, 401);
      });
    });

    describe('Posts', () => {
      before(async () => {
        if (!token) {
          const r = await api('POST', '/api/auth/login', {
            email: TEST_EMAIL, password: TEST_PASS,
          });
          token = r.data.token;
        }
      });

      it('POST /api/posts — create', async () => {
        const r = await api('POST', '/api/posts', {
          title: 'Test Article', content: '# Hello\nWorld', draft: false,
        }, token);
        assert.strictEqual(r.status, 200);
        assert.strictEqual(r.data.success, true);
        assert.ok(r.data.slug);
        testSlugs.push(r.data.slug);
      });

      it('GET /api/posts — list', async () => {
        const r = await api('GET', '/api/posts', undefined, token);
        assert.strictEqual(r.status, 200);
        assert.ok(Array.isArray(r.data));
        assert.ok(r.data.some(p => testSlugs.includes(p.slug)));
      });

      it('GET /api/posts/:slug — single', async () => {
        const slug = testSlugs[0];
        const r = await api('GET', `/api/posts/${slug}`, undefined, token);
        assert.strictEqual(r.status, 200);
        assert.strictEqual(r.data.title, 'Test Article');
        assert.ok(r.data.content.includes('# Hello'));
      });

      it('GET /api/posts/:slug — 404', async () => {
        const r = await api('GET', '/api/posts/nonexistent-slug', undefined, token);
        assert.strictEqual(r.status, 404);
      });

      it('POST /api/posts — update existing', async () => {
        const slug = testSlugs[0];
        const r = await api('POST', '/api/posts', {
          slug, title: 'Updated Title', content: '# Updated', draft: false,
        }, token);
        assert.strictEqual(r.status, 200);
        const g = await api('GET', `/api/posts/${slug}`, undefined, token);
        assert.strictEqual(g.data.title, 'Updated Title');
      });

      it('GET /api/posts — 401 without token', async () => {
        const r = await api('GET', '/api/posts');
        assert.strictEqual(r.status, 401);
      });
    });

    describe('Comments', () => {
      before(async () => {
        if (!token) {
          const r = await api('POST', '/api/auth/login', {
            email: TEST_EMAIL, password: TEST_PASS,
          });
          token = r.data.token;
        }
      });

      it('POST /api/comments — 201 with auth', async () => {
        const slug = testSlugs[0] || 'test-post';
        const r = await api('POST', '/api/comments', {
          post_slug: slug, author_name: 'Commenter', content: 'Nice post!',
        }, token);
        assert.strictEqual(r.status, 201);
        assert.strictEqual(r.data.success, true);
        assert.ok(r.data.id);
      });

      it('POST /api/comments — 400 missing fields', async () => {
        const r = await api('POST', '/api/comments', { post_slug: 'x' }, token);
        assert.strictEqual(r.status, 400);
      });

      it('GET /api/comments — list', async () => {
        const r = await api('GET', '/api/comments', undefined, token);
        assert.strictEqual(r.status, 200);
        assert.ok(Array.isArray(r.data));
      });

      it('GET /api/comments?post_slug= — filter', async () => {
        const slug = testSlugs[0] || 'test-post';
        const r = await api('GET', `/api/comments?post_slug=${slug}`, undefined, token);
        assert.strictEqual(r.status, 200);
        assert.ok(r.data.every(c => c.post_slug === slug));
      });
    });

    describe('Stats', () => {
      it('GET /api/stats — returns stats object', async () => {
        const r = await api('GET', '/api/stats', undefined, token);
        assert.strictEqual(r.status, 200);
        assert.ok(typeof r.data.total === 'number');
        assert.ok(typeof r.data.published === 'number');
      });
    });
  });
}
