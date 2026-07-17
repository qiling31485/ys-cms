import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { jwtSign, jwtVerify } from '../workers/auth.mjs';

const SECRET = 'test-secret-key';
const ALT_SECRET = 'another-secret-123';

// ─── jwtSign ──────────────────────────────────────────────

describe('jwtSign', () => {
  it('returns a string with three base64url parts', async () => {
    const token = await jwtSign({ sub: 'u1' }, SECRET);
    assert.strictEqual(typeof token, 'string');
    const parts = token.split('.');
    assert.strictEqual(parts.length, 3, 'token should have header.payload.signature');
    // base64url 字符集: A-Za-z0-9_-
    for (const part of parts) {
      assert.ok(/^[A-Za-z0-9_-]+$/.test(part), `part "${part}" is not base64url`);
    }
  });

  it('encodes header as { alg: "HS256", typ: "JWT" }', async () => {
    const token = await jwtSign({ sub: 'u1' }, SECRET);
    const header = JSON.parse(atob(token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/')));
    assert.strictEqual(header.alg, 'HS256');
    assert.strictEqual(header.typ, 'JWT');
  });

  it('includes iat and exp in payload', async () => {
    const token = await jwtSign({ sub: 'u1' }, SECRET);
    const decoded = await jwtVerify(token, SECRET);
    assert.ok(Number.isInteger(decoded.iat), 'iat should be integer');
    assert.ok(Number.isInteger(decoded.exp), 'exp should be integer');
  });

  it('sets exp to iat + 7 days (604800 seconds)', async () => {
    const token = await jwtSign({ sub: 'u1' }, SECRET);
    const decoded = await jwtVerify(token, SECRET);
    assert.strictEqual(decoded.exp - decoded.iat, 604800);
  });

  it('preserves custom payload fields', async () => {
    const payload = { sub: 'user-42', role: 'admin', org: 'ys-cms' };
    const token = await jwtSign(payload, SECRET);
    const decoded = await jwtVerify(token, SECRET);
    assert.strictEqual(decoded.sub, 'user-42');
    assert.strictEqual(decoded.role, 'admin');
    assert.strictEqual(decoded.org, 'ys-cms');
  });

  it('iat is within 2 seconds of current time', async () => {
    const before = Math.floor(Date.now() / 1000);
    const token = await jwtSign({ sub: 'u1' }, SECRET);
    const after = Math.floor(Date.now() / 1000);
    const decoded = await jwtVerify(token, SECRET);
    assert.ok(decoded.iat >= before && decoded.iat <= after);
  });

  it('rejects Unicode payload values (btoa limitation)', async () => {
    // workers/auth.mjs 使用 btoa() 编码，不支持非 Latin1 字符
    // 这是已知限制，生产环境中 payload 通常只有 ASCII 字段（sub, role 等）
    const payload = { sub: 'u1', name: '中文用户' };
    await assert.rejects(
      () => jwtSign(payload, SECRET),
      Error,
    );
  });

  it('handles special ASCII payload values', async () => {
    const payload = { sub: 'u1', note: 'hello & <world>' };
    const token = await jwtSign(payload, SECRET);
    const decoded = await jwtVerify(token, SECRET);
    assert.strictEqual(decoded.note, 'hello & <world>');
  });

  it('produces different tokens for different secrets', async () => {
    const t1 = await jwtSign({ sub: 'u1' }, SECRET);
    const t2 = await jwtSign({ sub: 'u1' }, ALT_SECRET);
    assert.notStrictEqual(t1, t2);
  });

  it('produces different tokens across calls (iat differs)', async () => {
    const t1 = await jwtSign({ sub: 'u1' }, SECRET);
    // 等待 1 秒确保 iat 不同
    await new Promise(r => setTimeout(r, 1000));
    const t2 = await jwtSign({ sub: 'u1' }, SECRET);
    assert.notStrictEqual(t1, t2);
  });
});

// ─── jwtVerify ─────────────────────────────────────────────

describe('jwtVerify', () => {
  it('verifies a valid token and returns payload', async () => {
    const payload = { sub: 'user-1', role: 'author' };
    const token = await jwtSign(payload, SECRET);
    const decoded = await jwtVerify(token, SECRET);
    assert.strictEqual(decoded.sub, 'user-1');
    assert.strictEqual(decoded.role, 'author');
  });

  it('rejects token with invalid signature (tampered)', async () => {
    const token = await jwtSign({ sub: 'u1' }, SECRET);
    const parts = token.split('.');
    // 篡改 payload 部分
    const tampered = `${parts[0]}.${parts[1].slice(0, -2)}XX.${parts[2]}`;
    await assert.rejects(
      () => jwtVerify(tampered, SECRET),
      { message: 'Invalid signature' },
    );
  });

  it('rejects token signed with different secret', async () => {
    const token = await jwtSign({ sub: 'u1' }, SECRET);
    await assert.rejects(
      () => jwtVerify(token, ALT_SECRET),
      { message: 'Invalid signature' },
    );
  });

  it('rejects expired token', async () => {
    // 手动构造一个已过期的 token
    const headerB64 = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const payloadB64 = btoa(JSON.stringify({ sub: 'u1', iat: 0, exp: 1 }))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', encoder.encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(`${headerB64}.${payloadB64}`));
    const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sig)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const token = `${headerB64}.${payloadB64}.${sigB64}`;
    await assert.rejects(
      () => jwtVerify(token, SECRET),
      { message: 'Token expired' },
    );
  });

  it('rejects malformed token (not 3 parts)', async () => {
    await assert.rejects(
      () => jwtVerify('not-a-token', SECRET),
      { message: 'Invalid token' },
    );
  });

  it('rejects token with only 2 parts', async () => {
    await assert.rejects(
      () => jwtVerify('part1.part2', SECRET),
      { message: 'Invalid token' },
    );
  });

  it('rejects token with 4 parts', async () => {
    await assert.rejects(
      () => jwtVerify('a.b.c.d', SECRET),
      { message: 'Invalid token' },
    );
  });

  it('rejects empty string', async () => {
    await assert.rejects(
      () => jwtVerify('', SECRET),
      { message: 'Invalid token' },
    );
  });

  it('rejects token with completely wrong signature', async () => {
    const token = await jwtSign({ sub: 'u1' }, SECRET);
    const parts = token.split('.');
    const fakeToken = `${parts[0]}.${parts[1]}.ZmFrZS1zaWduYXR1cmU`;
    await assert.rejects(
      () => jwtVerify(fakeToken, SECRET),
      { message: 'Invalid signature' },
    );
  });
});

// ─── Sign → Verify 往返测试 ───────────────────────────────

describe('JWT round-trip: sign → verify', () => {
  it('preserves all custom fields through sign+verify', async () => {
    const payload = { sub: 'user-99', role: 'editor', department: 'engineering' };
    const token = await jwtSign(payload, SECRET);
    const decoded = await jwtVerify(token, SECRET);
    assert.strictEqual(decoded.sub, payload.sub);
    assert.strictEqual(decoded.role, payload.role);
    assert.strictEqual(decoded.department, payload.department);
  });

  it('works with minimal payload { sub }', async () => {
    const token = await jwtSign({ sub: 'u1' }, SECRET);
    const decoded = await jwtVerify(token, SECRET);
    assert.strictEqual(decoded.sub, 'u1');
  });

  it('works with empty payload object (only iat/exp added)', async () => {
    const token = await jwtSign({}, SECRET);
    const decoded = await jwtVerify(token, SECRET);
    assert.ok(decoded.iat !== undefined);
    assert.ok(decoded.exp !== undefined);
  });

  it('multiple sequential sign+verify cycles', async () => {
    for (let i = 0; i < 5; i++) {
      const payload = { sub: `user-${i}`, index: i };
      const token = await jwtSign(payload, SECRET);
      const decoded = await jwtVerify(token, SECRET);
      assert.strictEqual(decoded.sub, `user-${i}`);
      assert.strictEqual(decoded.index, i);
    }
  });
});
