'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const BALANCE_CACHE_MS = 60_000;
const QUERY_TIMEOUT_MS = 8_000;
const balanceCache = new Map();

function parseConfig(text) {
  const withoutComments = text.replace(/"(?:\\.|[^"\\])*"|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g, (part) =>
    part.startsWith('"') ? part : '',
  );
  return JSON.parse(withoutComments.replace(/"(?:\\.|[^"\\])*"|,\s*(?=[}\]])/g, (part) =>
    part.startsWith('"') ? part : '',
  ));
}

function resolveValue(value, directory) {
  if (typeof value !== 'string') return '';
  return value.replace(/\{(env|file):([^}]+)\}/g, (_, type, name) => {
    if (type === 'env') return process.env[name] || '';
    try {
      const file = name.startsWith('~/') ? path.join(os.homedir(), name.slice(2)) : path.resolve(directory, name);
      return fs.readFileSync(file, 'utf8').trim();
    } catch {
      return '';
    }
  });
}

function readProviders(directory) {
  const candidates = [];
  const addDirectory = (dir) => {
    candidates.push(path.join(dir, 'opencode.json'), path.join(dir, 'opencode.jsonc'));
  };
  addDirectory(path.join(os.homedir(), 'Library', 'Application Support', 'opencode'));
  addDirectory(path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'opencode'));
  if (directory && path.isAbsolute(directory)) {
    const ancestors = [];
    for (let dir = directory; ; dir = path.dirname(dir)) {
      ancestors.unshift(dir);
      if (path.dirname(dir) === dir) break;
    }
    for (const dir of ancestors) addDirectory(dir);
    for (const dir of ancestors) addDirectory(path.join(dir, '.opencode'));
  }
  if (process.env.OPENCODE_CONFIG_DIR) addDirectory(process.env.OPENCODE_CONFIG_DIR);
  if (process.env.OPENCODE_CONFIG) {
    const configured = process.env.OPENCODE_CONFIG;
    try {
      if (fs.statSync(configured).isDirectory()) addDirectory(configured);
      else candidates.push(configured);
    } catch {
      // A missing override does not hide the global configuration.
    }
  }

  const providers = Object.create(null);
  function merge(config, configDirectory) {
    for (const [id, raw] of Object.entries(config?.providers || config?.provider || {})) {
      if (!raw || typeof raw !== 'object') continue;
      const previous = providers[id] || {};
      const settings = { ...raw.options, ...raw.settings };
      const next = { ...previous };
      if (typeof raw.name === 'string') next.name = raw.name.trim();
      for (const field of ['baseURL', 'apiKey', 'accessToken']) {
        if (typeof settings[field] === 'string') next[field] = resolveValue(settings[field], configDirectory);
      }
      const userId = settings.userId ?? raw.userId;
      if (typeof userId === 'number' && Number.isFinite(userId)) next.userId = String(userId);
      else if (typeof userId === 'string' && userId.trim()) {
        next.userId = resolveValue(userId.trim(), configDirectory);
      }
      if (Array.isArray(raw.env)) next.env = raw.env.filter((name) => typeof name === 'string');
      const headers = { ...previous.headers };
      for (const [name, value] of Object.entries({ ...settings.headers, ...raw.headers })) {
        if (typeof value === 'string') headers[name] = resolveValue(value, configDirectory);
      }
      next.headers = headers;
      const models = { ...previous.models };
      for (const [modelID, model] of Object.entries(raw.models || {})) {
        const cost = model && typeof model === 'object' ? model.cost : null;
        if (!cost || typeof cost !== 'object') continue;
        const cacheRead = cost.cache?.read ?? cost.cacheRead ?? cost.cache_read;
        const cacheWrite = cost.cache?.write ?? cost.cacheWrite ?? cost.cache_write;
        models[modelID] = {
          input: balanceNumber(cost.input) ?? 0,
          output: balanceNumber(cost.output) ?? 0,
          cacheRead: balanceNumber(cacheRead) ?? 0,
          cacheWrite: balanceNumber(cacheWrite) ?? 0,
        };
      }
      next.models = models;
      if (raw.models && typeof raw.models === 'object') next.modelCount = Object.keys(raw.models).length;
      providers[id] = next;
    }
  }
  for (const candidate of new Set(candidates)) {
    try {
      merge(parseConfig(fs.readFileSync(candidate, 'utf8')), path.dirname(candidate));
    } catch {
      // Keep looking when a configuration file is absent or invalid.
    }
  }
  if (process.env.OPENCODE_CONFIG_CONTENT) {
    try {
      merge(parseConfig(process.env.OPENCODE_CONFIG_CONTENT), directory || process.cwd());
    } catch {
      // Keep the file-based configuration if the inline override is invalid.
    }
  }
  return providers;
}

function readApiKey(providerID, db) {
  try {
    const row = db?.prepare(
      'SELECT value FROM credential WHERE integration_id = ? AND active = 1 ORDER BY time_updated DESC LIMIT 1',
    ).get(providerID);
    if (row) {
      const value = JSON.parse(row.value);
      return ['key', 'api'].includes(value.type) && typeof value.key === 'string' ? value.key : '';
    }
  } catch {
    // Older OpenCode databases store API keys in auth.json.
  }
  const dirs = [
    process.env.OPENCODE_DATA_DIR,
    process.env.XDG_DATA_HOME && path.join(process.env.XDG_DATA_HOME, 'opencode'),
    path.join(os.homedir(), '.local', 'share', 'opencode'),
  ];
  for (const dir of dirs.filter(Boolean)) {
    try {
      const value = JSON.parse(fs.readFileSync(path.join(dir, 'auth.json'), 'utf8'))[providerID];
      if (['key', 'api'].includes(value?.type) && typeof value.key === 'string') return value.key;
    } catch {
      // Try the next legacy data directory.
    }
  }
  return '';
}

function balanceNumber(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

async function requestJson(url, headers, signal) {
  try {
    const response = await fetch(url, { headers, signal, redirect: 'error' });
    if (!response.ok) {
      await response.body?.cancel();
      return null;
    }
    // Billing replies are small. Bound unexpected HTML or streaming responses.
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > 128 * 1024) return null;
      chunks.push(chunk);
    }
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!data || data.error || data.success === false || data.code === false) return null;
    return data;
  } catch {
    return null;
  }
}

function quotaToAmount(quota, status) {
  const perUnit = balanceNumber(status?.quota_per_unit) || 500000;
  const displayType = status?.quota_display_type;
  if (displayType === 'TOKENS') return { amount: quota, currency: 'tokens' };
  if (displayType === 'CNY') {
    // New-API displays CNY with usd_exchange_rate; price is the top-up rate.
    const rate = balanceNumber(status?.usd_exchange_rate) ?? balanceNumber(status?.price) ?? 1;
    return { amount: (quota / perUnit) * rate, currency: 'CNY' };
  }
  if (displayType === 'CUSTOM') {
    const rate = balanceNumber(status?.custom_currency_exchange_rate) ?? 1;
    const symbol = typeof status?.custom_currency_symbol === 'string' && status.custom_currency_symbol.trim()
      ? status.custom_currency_symbol.trim()
      : 'CUSTOM';
    return { amount: (quota / perUnit) * rate, currency: symbol };
  }
  return { amount: quota / perUnit, currency: 'USD' };
}

async function queryBalance(provider) {
  let base;
  try {
    base = new URL(provider.baseURL);
    if (!['https:', 'http:'].includes(base.protocol) || base.username || base.password) return null;
  } catch {
    return null;
  }
  const headers = new Headers(provider.headers);
  headers.set('accept', 'application/json');
  if (!headers.has('authorization') && provider.apiKey) headers.set('authorization', `Bearer ${provider.apiKey}`);
  const hasApiKey = headers.has('authorization') || headers.has('x-api-key');
  if (!hasApiKey && !provider.accessToken) return null;

  base.search = '';
  base.hash = '';
  const basePath = base.pathname.replace(/\/+$/, '');
  const parentPath = basePath.replace(/\/v\d+(?:beta\d*)?$/, '');
  const prefixes = [...new Set([basePath, parentPath])];
  const signal = AbortSignal.timeout(QUERY_TIMEOUT_MS);
  const get = (endpoint, requestHeaders = headers) => {
    const url = new URL(base);
    url.pathname = endpoint;
    return requestJson(url, requestHeaders, signal);
  };

  // Probe the supported protocols together within one shared timeout.
  const results = await Promise.all([
    (async () => {
      // New-API accounts with a monthly plan expose the real balance only to a
      // user access token; the relay API key reports an unlimited-token sentinel.
      if (!provider.accessToken) return null;
      const authHeaders = new Headers({ accept: 'application/json' });
      authHeaders.set('authorization', `Bearer ${provider.accessToken}`);
      if (provider.userId) authHeaders.set('new-api-user', provider.userId);
      const [self, status] = await Promise.all([
        get(`${parentPath}/api/user/self`, authHeaders),
        get(`${parentPath}/api/status`, new Headers({ accept: 'application/json' })),
      ]);
      const quota = balanceNumber(self?.data?.quota);
      if (quota === null || quota >= 1e8) return null;
      return quotaToAmount(quota, status?.data);
    })(),
    ...(hasApiKey ? prefixes.flatMap((prefix) => [
      (async () => {
        const [subscription, usage, status, token] = await Promise.all([
          get(`${prefix}/dashboard/billing/subscription`),
          get(`${prefix}/dashboard/billing/usage`),
          get(`${parentPath}/api/status`, { accept: 'application/json' }),
          get(`${parentPath}/api/usage/token/`),
        ]);
        const total = balanceNumber(subscription?.hard_limit_usd);
        const used = balanceNumber(usage?.total_usage);
        if (total === null || used === null) return null;
        // One-API/New-API relays report a huge quota as an "unlimited" sentinel.
        if (total >= 1e7) return null;
        if (token?.code === true && token.data?.unlimited_quota === true && !token.data.user_quota) return null;
        const displayType = status?.data?.quota_display_type;
        const currency = displayType === 'TOKENS' ? 'tokens' : displayType === 'CNY' ? 'CNY' :
          displayType === 'CUSTOM' ? (status.data.custom_currency_symbol || '') : 'USD';
        return { amount: total - used / 100, currency };
      })(),
      (async () => {
        const data = await get(`${prefix}/user/balance`);
        const balances = (Array.isArray(data?.balance_infos) ? data.balance_infos : [])
          .filter((item) => /^[A-Z]{3}$/.test(item?.currency) && balanceNumber(item.total_balance) !== null)
          .map((item) => ({ amount: balanceNumber(item.total_balance), currency: item.currency }));
        return balances.length ? { ...balances[0], balances } : null;
      })(),
      (async () => {
        const data = await get(`${prefix}/user/info`);
        const amount = balanceNumber(data?.data?.totalBalance);
        return amount === null ? null : { amount, currency: 'CNY' };
      })(),
      (async () => {
        // Sub2API gateways (e.g. Hualong) expose the key's wallet through /usage.
        const data = await get(`${prefix}/usage`);
        const amount = balanceNumber(data?.balance ?? data?.remaining);
        if (amount === null) return null;
        const unit = typeof data?.unit === 'string' && data.unit.trim() ? data.unit.trim().toUpperCase() : 'USD';
        return { amount, currency: unit };
      })(),
    ]) : []),
  ]);
  return results.find((result) => result && Number.isFinite(result.amount)) || null;
}

async function providerBalances(providers, providerIDs, db, { force = false } = {}) {
  const results = await Promise.all([...new Set(providerIDs)].map(async (id) => {
    const provider = providers[id];
    if (!provider?.baseURL) return [id, { status: 'unavailable' }];
    const apiKey = provider.apiKey || readApiKey(id, db) ||
      (provider.env || []).map((name) => process.env[name]).find(Boolean) || '';
    const configured = { ...provider, apiKey };
    // The cache is local to this service and is invalidated when credentials change.
    const signature = JSON.stringify([configured.baseURL, apiKey, configured.accessToken, configured.userId, configured.headers]);
    let entry = balanceCache.get(id);
    if (!entry || entry.signature !== signature) {
      entry = { signature, checkedAt: 0, value: null, pending: null };
      balanceCache.set(id, entry);
    }
    if (!entry.pending && (force || Date.now() - entry.checkedAt >= BALANCE_CACHE_MS)) {
      entry.pending = (async () => {
        let balance = null;
        try {
          balance = await queryBalance(configured);
        } catch {
          // Invalid provider headers or a failed query only affect this balance.
        }
        entry.checkedAt = Date.now();
        if (balance) entry.value = { status: 'ok', ...balance, updatedAt: entry.checkedAt };
        else if (entry.value) entry.value = { ...entry.value, status: 'stale' };
        else entry.value = { status: 'unavailable' };
      })().finally(() => { entry.pending = null; });
    }
    await entry.pending;
    return [id, entry.value];
  }));
  return Object.fromEntries(results);
}

module.exports = { readProviders, providerBalances, readApiKey };
