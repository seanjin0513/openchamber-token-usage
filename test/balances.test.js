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

test('reads a Sub2API gateway wallet from /usage', async (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'token-usage-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec('CREATE TABLE credential (integration_id TEXT, active INTEGER, time_updated INTEGER, value TEXT)');
  db.prepare('INSERT INTO credential VALUES (?, 1, 1, ?)').run('gateway', JSON.stringify({ type: 'key', key: 'test-key' }));
  const server = http.createServer((req, res) => {
    res.setHeader('content-type', 'application/json');
    if (req.headers.authorization === 'Bearer test-key' && req.url === '/v1/usage') {
      return res.end(JSON.stringify({ balance: 4.5, remaining: 4.5, unit: 'USD', isValid: true }));
    }
    res.statusCode = 404;
    return res.end('{}');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const baseURL = `http://127.0.0.1:${server.address().port}/v1`;
  fs.writeFileSync(
    path.join(directory, 'opencode.json'),
    JSON.stringify({ provider: { gateway: { name: 'Gateway', options: { baseURL } } } }),
  );
  const providers = readProviders(directory);
  const result = await providerBalances(providers, ['gateway'], db);
  assert.equal(result.gateway.status, 'ok');
  assert.equal(result.gateway.amount, 4.5);
  assert.equal(result.gateway.currency, 'USD');
});

test('reads model costs from provider configuration', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'token-models-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  fs.writeFileSync(
    path.join(directory, 'opencode.json'),
    JSON.stringify({
      provider: {
        example: {
          name: 'Example',
          options: { baseURL: 'https://example.test/v1' },
          models: {
            a: { cost: { input: 1, output: 2, cache: { read: 0.1, write: 0.2 } } },
            b: { cost: { input: 3, output: 4, cache_read: 0.3, cache_write: 0.4 } },
            free: { cost: { input: 0, output: 0 } },
            missing: { name: 'No cost' },
          },
        },
      },
    }),
  );
  const providers = readProviders(directory);
  assert.equal(providers.example.modelCount, 4);
  assert.deepEqual(providers.example.models.a, { input: 1, output: 2, cacheRead: 0.1, cacheWrite: 0.2 });
  assert.deepEqual(providers.example.models.b, { input: 3, output: 4, cacheRead: 0.3, cacheWrite: 0.4 });
  assert.deepEqual(providers.example.models.free, { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
  assert.equal(providers.example.models.missing, undefined);
});

test('reads a monthly account balance through a New-API user access token', async (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'token-access-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const server = http.createServer((req, res) => {
    res.setHeader('content-type', 'application/json');
    if (req.url === '/api/status') {
      return res.end(JSON.stringify({
        data: {
          quota_display_type: 'CNY',
          quota_per_unit: 500000,
          price: 7.3,
          usd_exchange_rate: 6.75,
        },
      }));
    }
    if (req.url === '/api/user/self') {
      if (req.headers.authorization !== 'Bearer test-access' || req.headers['new-api-user'] !== '42') {
        res.statusCode = 401;
        return res.end('{}');
      }
      return res.end(JSON.stringify({ success: true, data: { quota: 13500000, used_quota: 1 } }));
    }
    res.statusCode = 404;
    return res.end('{}');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const baseURL = `http://127.0.0.1:${server.address().port}/v1`;
  fs.writeFileSync(
    path.join(directory, 'opencode.json'),
    JSON.stringify({
      providers: {
        cnit: { name: 'CNIT', settings: { baseURL, accessToken: 'test-access', userId: 42 } },
      },
    }),
  );
  const providers = readProviders(directory);
  assert.equal(providers.cnit.accessToken, 'test-access');
  assert.equal(providers.cnit.userId, '42');
  const result = await providerBalances(providers, ['cnit'], null);
  assert.equal(result.cnit.status, 'ok');
  assert.equal(result.cnit.currency, 'CNY');
  assert.ok(Math.abs(result.cnit.amount - 182.25) < 0.001);
});
