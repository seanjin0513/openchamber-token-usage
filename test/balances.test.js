'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { readProviders, providerBalances } = require('../src/balances');

test('reads JSONC configuration and queries, caches and locks in the last successful balance', async (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'token-balances-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec('CREATE TABLE credential (integration_id TEXT, active INTEGER, time_updated INTEGER, value TEXT)');
  db.prepare('INSERT INTO credential VALUES (?, 1, 1, ?)').run('test-provider', JSON.stringify({ type: 'key', key: 'test-key' }));
  let offline = false;
  let unlimited = false;
  let requests = 0;
  const server = http.createServer((req, res) => {
    requests += 1;
    res.setHeader('content-type', 'application/json');
    if (offline) return res.end(JSON.stringify({ error: 'offline' }));
    if (req.url === '/api/status') return res.end(JSON.stringify({ data: { quota_display_type: 'CNY' } }));
    if (req.headers.authorization !== 'Bearer test-key') {
      res.statusCode = 401;
      return res.end('{}');
    }
    if (req.url === '/api/usage/token/') return res.end(JSON.stringify({ code: true, data: { unlimited_quota: unlimited } }));
    if (req.url === '/v1/dashboard/billing/subscription') return res.end(JSON.stringify({ hard_limit_usd: 20 }));
    if (req.url === '/v1/dashboard/billing/usage') return res.end(JSON.stringify({ total_usage: 2000 }));
    res.statusCode = 404;
    return res.end('{}');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const baseURL = `http://127.0.0.1:${server.address().port}/v1`;
  fs.writeFileSync(path.join(directory, 'opencode.jsonc'), `{
    // Comments and trailing commas are valid in OpenCode JSONC.
    "providers": { "test-provider": { "name": "Test", "settings": { "baseURL": "${baseURL}", }, }, },
  }`);
  const providers = readProviders(directory);
  assert.equal(providers['test-provider'].name, 'Test');
  let result = await providerBalances(providers, ['test-provider'], db);
  assert.equal(result['test-provider'].status, 'ok');
  assert.equal(result['test-provider'].amount, 0);
  assert.equal(result['test-provider'].currency, 'CNY');
  const count = requests;
  await providerBalances(providers, ['test-provider'], db);
  assert.equal(requests, count);
  offline = true;
  result = await providerBalances(providers, ['test-provider'], db, { force: true });
  assert.equal(result['test-provider'].status, 'stale');
  assert.equal(result['test-provider'].amount, 0);
  offline = false;
  unlimited = true;
  const second = { other: { ...providers['test-provider'], apiKey: 'test-key' } };
  result = await providerBalances(second, ['other'], db);
  assert.equal(result.other.status, 'unavailable');
});
