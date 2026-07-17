import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { jwtSign, jwtVerify } from '../workers/auth.mjs';

const SECRET = 'test-secret-key';

describe('JWT — jwtSign / jwtVerify', () => {
  it('signs and verifies a valid token', async () => {
    const payload = { sub: 'user-1', role: 'author' };
    const token = await jwtSign(payload, SECRET);
    const decoded = await jwtVerify(token, SECRET);
    assert.strictEqual(decoded.sub, 'user-1');
    assert.strictEqual(decoded.role, 'author');
  });

  it('rejects token with invalid signature', async () => {
    const token = await jwtSign({ sub: 'u1' }, SECRET);
    const parts = token.split('.');
    parts[2] = btoa('fake-signature');
    await assert.rejects(
      () => jwtVerify(parts.join('.'), SECRET),
      { message: 'Invalid signature' },
    );
  });

  it('rejects expired token', async () => {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const body = btoa(JSON.stringify({ sub: 'u1', iat: 0, exp: 1 }));
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', encoder.encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(`${header}.${body}`));
    const sigStr = btoa(String.fromCharCode(...new Uint8Array(sig)));
    const token = `${header}.${body}.${sigStr}`;
    await assert.rejects(
      () => jwtVerify(token, SECRET),
      { message: 'Token expired' },
    );
  });

  it('rejects token with different secret', async () => {
    const token = await jwtSign({ sub: 'u1' }, 'secret-a');
    await assert.rejects(
      () => jwtVerify(token, 'secret-b'),
      { message: 'Invalid signature' },
    );
  });

  it('rejects malformed token', async () => {
    await assert.rejects(
      () => jwtVerify('not-a-token', SECRET),
      { message: 'Invalid token' },
    );
  });

  it('includes iat and exp in payload', async () => {
    const token = await jwtSign({ sub: 'u1' }, SECRET);
    const decoded = await jwtVerify(token, SECRET);
    assert.ok(decoded.iat !== undefined);
    assert.ok(decoded.exp !== undefined);
    assert.ok(decoded.exp > decoded.iat);
  });
});
