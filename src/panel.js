/**
 * Token 用量 —— OpenChamber 面板
 *
 * 展示本会话 / 今天 / 近 7 天 / 近 30 天 / 历史累计的 token 与费用。
 * 费用由本地服务按用户填写、保存在扩展存储里的价格表估算：
 *   - 每个模型可单独定价（输入 / 输出 / 缓存读取 / 缓存写入，每百万 tokens）
 *   - 可选长上下文分段（超过阈值后使用另一组单价）
 *   - 可选峰谷时段（谷时使用另一组单价，按本机时区）
 */
import { connectHost } from '@openchamber/sdk';
import { applyHostReady } from '@openchamber/sdk/ui';

const host = connectHost();

const ICON_MARK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="6" rx="6.5" ry="2.6"/><path d="M5.5 6v5.2c0 1.44 2.91 2.6 6.5 2.6s6.5-1.16 6.5-2.6V6"/><path d="M5.5 11.2V16c0 1.44 2.91 2.6 6.5 2.6s6.5-1.16 6.5-2.6v-4.8"/></svg>`;
const ICON_REFRESH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.34 5.66"/><path d="M20 4v7h-7"/></svg>`;
const ICON_EDIT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
const ICON_CHEVRON = `<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>`;

const CURRENCIES = {
  CNY: '¥',
  USD: '$',
  EUR: '€',
  JPY: '¥',
  GBP: '£',
};

const COPY = {
  zh: {
    title: 'Token 用量',
    tagline: '本地统计 · 手动定价',
    refresh: '刷新',
    tabOverview: '概览',
    tabProviders: '提供商',
    tabPrices: '价格',
    providerTitle: '所有提供商',
    providerHint: '以下列表来自 OpenCode 的提供商配置，余额逐个查询，不受当前会话限制。',
    providerRefresh: '刷新余额',
    providerLoading: '正在查询提供商余额…',
    providerEmpty: '没有找到提供商配置',
    providerNoBase: '未配置接口地址',
    providerNoKey: '未配置密钥',
    providerNoBalance: '不可查询',
    providerNone: '未设置',
    providerModels: (count) => `${count} 个模型`,
    providerUsage: '累计',
    providerNoUsage: '暂无调用记录',
    providerUpdated: (time) => `查询于 ${time}`,
    providerError: '读取提供商失败',
    balance: '余额',
    balanceEmpty: '当前会话暂无提供商',
    balanceProviders: '各提供商余额',
    balanceAuto: '接口查询',
    balanceStale: '上次查询结果',
    balanceManual: '手动估算',
    balanceManualEmpty: '可手动填写',
    genericProvider: '通用',
    edit: '编辑',
    save: '保存',
    cancel: '取消',
    unset: '未设置',
    wSession: '本会话',
    wToday: '今天',
    wWeek: '近 7 天',
    wMonth: '近 30 天',
    wAll: '历史累计',
    noSession: '未打开会话',
    cache: '缓存命中',
    chartTitle: '近 14 天',
    chartEmpty: '暂无用量',
    tipCost: '费用',
    modelsTitle: '按模型',
    modelsEmpty: '还没有可统计的调用',
    unpriced: '未定价',
    fromProvider: '来自提供商',
    providerHint: '基础价读取自提供商配置；修改基础价后按手动价，谷价仍单独设置。',
    unpricedHint: '以下模型还没有价格，费用按 0 计算。',
    priceTitle: '价格设置',
    currency: '货币',
    priceHint: '单价单位为每百万 tokens；费用按每次调用的 token 明细估算。',
    addDefault: '添加默认单价',
    defaultRule: '默认单价（所有未匹配的模型）',
    addModel: '添加模型',
    addModelPlaceholder: 'provider/model，例如 cnit/deepseek-chat',
    add: '添加',
    remove: '删除单价',
    single: '单独定价',
    priceInput: '输入',
    priceOutput: '输出',
    priceCacheRead: '缓存读取',
    priceCacheWrite: '缓存写入',
    unit: '每百万 tokens',
    longContext: '长上下文分段',
    over: '超过',
    tokensAfter: 'tokens 后',
    offPeak: '峰谷时段',
    valley: '谷时',
    peak: '峰时',
    localTime: '按本机时区',
    weekendValley: '周末全天谷价',
    holidayValley: '节假日全天谷价',
    holidayHint: '日期用逗号分隔，例如 2026-10-01, 2026-10-02',
    longWins: '长上下文与谷时同时命中时，按长上下文价格计算。',
    following: '未单独定价，使用',
    useFallback: '用',
    defaultShort: '默认单价',
    noRule: '未设置单价',
    dbPath: '数据库路径（可选）',
    dbPathHint: '留空自动查找 ~/.local/share/opencode/opencode.db',
    savePath: '保存路径',
    usage: '用量',
    historyTitle: '历史统计',
    historyAll: '统计全部历史',
    historySince: (time) => `统计自 ${time} 起`,
    clearHistory: '清空历史统计',
    restoreHistory: '恢复完整历史',
    historyHint: '只清空本扩展的统计，不删除 OpenCode 数据；可随时恢复。',
    updated: (time) => `更新于 ${time}`,
    source: (count) => `OpenCode · ${count.toLocaleString('zh-CN')} 条调用`,
    loading: '读取中…',
    errorTitle: '无法读取用量',
    errNoService: '扩展的本地服务还没有启动。请在 设置 → 扩展 中允许它运行本地服务，然后重试。',
    errServiceFailed: '扩展的本地服务启动失败。重新加载扩展或重启 OpenChamber 后再试。',
    errTimeout: '本地服务响应超时，请重试。',
    errGeneric: '无法读取用量，请重试。',
    errDbMissing: '找不到 OpenCode 数据库。请确认 OpenCode 已在本机运行过，或手动填写数据库路径。',
    errDbFailed: '读取 OpenCode 数据库失败。',
    errSqlite: '当前运行环境不支持 node:sqlite，无法读取数据库。',
    hidden: '已隐藏',
  },
  en: {
    title: 'Token Usage',
    tagline: 'Local stats · your own prices',
    refresh: 'Refresh',
    tabOverview: 'Overview',
    tabProviders: 'Providers',
    tabPrices: 'Prices',
    providerTitle: 'All providers',
    providerHint: 'Every provider in the OpenCode configuration, with each balance queried independently of this session.',
    providerRefresh: 'Refresh balances',
    providerLoading: 'Querying provider balances…',
    providerEmpty: 'No provider configuration found',
    providerNoBase: 'No base URL',
    providerNoKey: 'No API key',
    providerNoBalance: 'Not queryable',
    providerNone: 'Not set',
    providerModels: (count) => `${count} model${count === 1 ? '' : 's'}`,
    providerUsage: 'All time',
    providerNoUsage: 'No calls yet',
    providerUpdated: (time) => `Checked ${time}`,
    providerError: 'Could not read providers',
    balance: 'Balance',
    balanceEmpty: 'No provider in this session',
    balanceProviders: 'Provider balances',
    balanceAuto: 'From provider',
    balanceStale: 'Last successful result',
    balanceManual: 'Manual estimate',
    balanceManualEmpty: 'Set manually',
    genericProvider: 'General',
    edit: 'Edit',
    save: 'Save',
    cancel: 'Cancel',
    unset: 'Not set',
    wSession: 'This session',
    wToday: 'Today',
    wWeek: 'Last 7 days',
    wMonth: 'Last 30 days',
    wAll: 'All time',
    noSession: 'No session open',
    cache: 'cache hit',
    chartTitle: 'Last 14 days',
    chartEmpty: 'No usage yet',
    tipCost: 'Cost',
    modelsTitle: 'By model',
    modelsEmpty: 'No calls recorded yet',
    unpriced: 'Unpriced',
    fromProvider: 'From provider',
    providerHint: 'Base prices come from the provider config; editing one switches to a manual price. Off-peak prices stay separate.',
    unpricedHint: 'These models have no price yet; their cost counts as 0.',
    priceTitle: 'Pricing',
    currency: 'Currency',
    priceHint: 'Prices are per million tokens. Cost is estimated from each call’s token usage.',
    addDefault: 'Add default price',
    defaultRule: 'Default price (every model without its own)',
    addModel: 'Add model',
    addModelPlaceholder: 'provider/model, e.g. cnit/deepseek-chat',
    add: 'Add',
    remove: 'Remove price',
    single: 'Set price',
    priceInput: 'Input',
    priceOutput: 'Output',
    priceCacheRead: 'Cache read',
    priceCacheWrite: 'Cache write',
    unit: 'per 1M tokens',
    longContext: 'Long-context tier',
    over: 'Over',
    tokensAfter: 'tokens',
    offPeak: 'Peak / off-peak',
    valley: 'Off-peak',
    peak: 'Peak',
    localTime: 'local time',
    weekendValley: 'All weekend at off-peak',
    holidayValley: 'All holidays at off-peak',
    holidayHint: 'Comma-separated dates, e.g. 2026-10-01, 2026-10-02',
    longWins: 'When a call matches both, the long-context price applies.',
    following: 'Falls back to',
    useFallback: 'Uses',
    defaultShort: 'Default',
    noRule: 'No price set',
    dbPath: 'Database path (optional)',
    dbPathHint: 'Leave empty to use ~/.local/share/opencode/opencode.db',
    savePath: 'Save path',
    usage: 'Usage',
    historyTitle: 'History',
    historyAll: 'Counting all history',
    historySince: (time) => `Counting since ${time}`,
    clearHistory: 'Clear history',
    restoreHistory: 'Restore full history',
    historyHint: 'Clears this extension’s stats only; OpenCode data is untouched and can be restored.',
    updated: (time) => `Updated ${time}`,
    source: (count) => `OpenCode · ${count.toLocaleString('en-US')} calls`,
    loading: 'Reading…',
    errorTitle: 'Could not read usage',
    errNoService:
      'The extension’s local service has not started. Allow it to run a local service in Settings → Extensions, then retry.',
    errServiceFailed: 'The local service failed to start. Reload the extension or restart OpenChamber.',
    errTimeout: 'The local service timed out. Try again.',
    errGeneric: 'Could not read usage. Try again.',
    errDbMissing: 'OpenCode’s database was not found. Run OpenCode on this machine once, or set the path manually.',
    errDbFailed: 'Reading the OpenCode database failed.',
    errSqlite: 'This runtime has no node:sqlite support, so the database cannot be read.',
    hidden: 'Hidden',
  },
};

const APP_HTML = `
<div class="wrap">
  <header class="hero">
    <div class="mark">${ICON_MARK}</div>
    <div class="titles">
      <h1 data-copy="title"></h1>
      <p class="tagline" data-copy="tagline"></p>
    </div>
    <button class="icon-btn" id="refresh" type="button">${ICON_REFRESH}</button>
  </header>

  <div class="tabs" role="tablist">
    <button class="tab" id="tab-overview" data-tab="overview" type="button" role="tab" aria-controls="view-overview" aria-selected="true" data-copy="tabOverview"></button>
    <button class="tab" id="tab-providers" data-tab="providers" type="button" role="tab" aria-controls="view-providers" aria-selected="false" tabindex="-1" data-copy="tabProviders"></button>
    <button class="tab" id="tab-prices" data-tab="prices" type="button" role="tab" aria-controls="view-prices" aria-selected="false" tabindex="-1" data-copy="tabPrices"></button>
  </div>

  <div class="notice" id="notice" role="status" hidden>
    <div class="notice-title" id="notice-title"></div>
    <div class="notice-body" id="notice-body"></div>
  </div>

  <section id="view-overview" role="tabpanel" aria-labelledby="tab-overview" tabindex="0">
    <div class="card balance" id="balance-card">
      <div class="balance-line">
        <span class="balance-word" data-copy="balance"></span>
        <button class="ghost small" id="balance-edit" type="button"></button>
      </div>
      <div class="balance-list" id="balance-list"></div>
      <form class="balance-form" id="balance-form" hidden>
        <div class="balance-fields" id="balance-fields"></div>
        <div class="balance-actions">
          <button class="primary small" id="balance-save" type="button" data-copy="save"></button>
          <button class="ghost small" id="balance-cancel" type="button" data-copy="cancel"></button>
        </div>
      </form>
    </div>

    <div class="windows" id="windows"></div>

    <div class="card chart-card">
      <div class="section-head"><span data-copy="chartTitle"></span><span class="hint" id="chart-total"></span></div>
      <div class="chart-wrap">
        <div class="chart" id="chart"></div>
        <div class="chart-tip" id="chart-tip" hidden></div>
      </div>
      <div class="chart-axis"><span id="chart-from"></span><span id="chart-to"></span></div>
    </div>

    <div class="card models-card" id="models-card">
      <button class="section-head section-toggle" id="models-toggle" type="button" aria-expanded="true" aria-controls="models">
        <span data-copy="modelsTitle"></span>
        <span class="hint" id="models-hint"></span>
        <span class="chev-wrap">${ICON_CHEVRON}</span>
      </button>
      <div id="models"></div>
    </div>

    <details class="card history-card">
      <summary class="section-head"><span data-copy="historyTitle"></span><span class="hint" id="history-hint"></span><span class="chev-wrap">${ICON_CHEVRON}</span></summary>
      <div class="history-body">
        <div class="history-actions">
          <button class="ghost small" id="clear-history" type="button" data-copy="clearHistory"></button>
          <button class="ghost small" id="restore-history" type="button" data-copy="restoreHistory" hidden></button>
        </div>
        <p class="hint" data-copy="historyHint"></p>
      </div>
    </details>

    <footer class="foot">
      <span id="updated"></span>
      <span class="foot-mark" id="source"></span>
    </footer>
  </section>

  <section id="view-providers" role="tabpanel" aria-labelledby="tab-providers" tabindex="0" hidden>
    <div class="card provider-head">
      <div class="section-head">
        <span data-copy="providerTitle"></span>
        <span class="hint" id="providers-updated"></span>
      </div>
      <p class="hint" data-copy="providerHint"></p>
      <button class="ghost small" id="providers-refresh" type="button" data-copy="providerRefresh"></button>
    </div>
    <div class="provider-list" id="provider-list"></div>
    <div class="provider-empty" id="provider-empty" hidden></div>
  </section>

  <section id="view-prices" role="tabpanel" aria-labelledby="tab-prices" tabindex="0" hidden>
    <div class="card price-head">
      <label class="field">
        <span data-copy="currency"></span>
        <select id="currency">
          <option value="CNY">CNY ¥</option>
          <option value="USD">USD $</option>
          <option value="EUR">EUR €</option>
          <option value="JPY">JPY ¥</option>
          <option value="GBP">GBP £</option>
        </select>
      </label>
      <p class="hint" data-copy="priceHint"></p>
    </div>

    <div id="rules"></div>

    <button class="ghost add-default" id="add-default" type="button" data-copy="addDefault"></button>

    <form class="add-model" id="add-model">
      <input id="new-model" type="text" spellcheck="false" autocomplete="off" />
      <button class="ghost small" type="submit" data-copy="add"></button>
    </form>

    <details class="advanced">
      <summary data-copy="dbPath"></summary>
      <div class="advanced-body">
        <p class="hint" data-copy="dbPathHint"></p>
        <form class="add-model" id="db-form">
          <input id="db-path" type="text" spellcheck="false" autocomplete="off" />
          <button class="ghost small" type="submit" data-copy="savePath"></button>
        </form>
      </div>
    </details>

    <p class="hint" id="unpriced-hint" hidden></p>
    <p class="hint" data-copy="longWins"></p>
  </section>
</div>`;

/* ------------------------------------------------------------------- state */

const state = {
  lang: 'zh',
  mounted: false,
  tab: 'overview',
  session: null,
  directory: null,
  data: null,
  providerBalances: {},
  providerNames: {},
  providers: null,
  providersLoading: false,
  providersError: null,
  providersUpdatedAt: 0,
  error: null,
  loading: true,
  refreshing: false,
  updatedAt: 0,
  settings: {
    currency: 'CNY',
    balances: {},
    balanceBaselines: {},
    rules: [],
    dbPath: '',
    historyStart: 0,
    modelsCollapsed: false,
  },
  openRules: new Set(),
  balanceEditing: false,
};

const refs = {};
let refreshTimer = null;
let saveTimer = null;
let statsTimer = null;

const t = () => COPY[state.lang];

/* ------------------------------------------------------------------- utils */

function $(id) {
  return document.getElementById(id);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function money(value, currency = state.settings.currency) {
  const number = Number(value);
  const symbol = CURRENCIES[currency] || (currency === 'tokens' ? '' : currency || '');
  if (!Number.isFinite(number)) return `${symbol}0.00`;
  const abs = Math.abs(number);
  let digits = 2;
  if (abs > 0 && abs < 0.01) digits = 4;
  else if (abs < 1) digits = 3;
  return `${symbol}${number.toLocaleString(state.lang === 'zh' ? 'zh-CN' : 'en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}${currency === 'tokens' ? ' tokens' : ''}`;
}

function moneyPlain(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '0';
  return String(Math.round(number * 10000) / 10000);
}

function formatTokens(value) {
  const number = Number(value) || 0;
  if (number < 1000) return String(Math.round(number));
  if (number < 1_000_000) {
    const scaled = number / 1000;
    return `${scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(scaled >= 10 ? 1 : 2).replace(/\.0+$/, '')}k`;
  }
  if (number < 1_000_000_000) {
    const scaled = number / 1_000_000;
    return `${scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(2).replace(/\.?0+$/, '')}M`;
  }
  return `${(number / 1_000_000_000).toFixed(2)}B`;
}

function formatTime(ms) {
  try {
    return new Date(ms).toLocaleTimeString(state.lang === 'zh' ? 'zh-CN' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatDateTime(ms) {
  try {
    return new Date(ms).toLocaleString(state.lang === 'zh' ? 'zh-CN' : 'en-US', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function renderHistory() {
  if (!refs.historyHint) return;
  const start = Number(state.settings.historyStart) || 0;
  refs.historyHint.textContent = start ? t().historySince(formatDateTime(start)) : t().historyAll;
  refs.restoreHistory.hidden = start <= 0;
}

function errorText(error) {
  if (!error) return '';
  const code = typeof error.code === 'string' ? error.code : '';
  const message = error instanceof Error ? error.message : String(error);
  if (code && message) return `${code}: ${message}`;
  return code || message;
}

function humanError() {
  const error = state.error;
  if (!error) return null;
  const code = error.code || '';
  let body = '';
  if (code === 'db-missing') {
    body = t().errDbMissing;
    if (Array.isArray(error.tried) && error.tried.length) {
      body += `\n${error.tried.join('\n')}`;
    }
  } else if (code === 'NO_SERVICE') body = t().errNoService;
  else if (code === 'SERVICE_FAILED') body = t().errServiceFailed;
  else if (code === 'HOST_TIMEOUT') body = t().errTimeout;
  else if (code === 'db-read-failed') body = `${t().errDbFailed} ${error.detail || ''}`.trim();
  else if (code === 'sqlite-unavailable') body = t().errSqlite;
  else body = `${t().errGeneric}${error.message ? ` (${error.message})` : ''}`;
  return { title: t().errorTitle, body };
}

/* --------------------------------------------------------------- formatting */

function sanitizeNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function sanitizeHolidays(input) {
  const values = Array.isArray(input)
    ? input
    : typeof input === 'string'
      ? input.split(/[\s,，;；]+/)
      : [];
  const days = [];
  const seen = new Set();
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const day = value.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || seen.has(day)) continue;
    seen.add(day);
    days.push(day);
  }
  return days;
}

function sanitizeBalances(raw) {
  const balances = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [key, value] of Object.entries(raw)) {
      if (!key) continue;
      const n = Number(value);
      if (Number.isFinite(n) && n >= 0) balances[key] = n;
    }
  }
  if (!Object.keys(balances).length && typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
    balances['*'] = raw;
  }
  return balances;
}

function sanitizeRule(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const key = typeof raw.key === 'string' ? raw.key.trim() : '';
  if (!key) return null;
  const rule = {
    key,
    input: sanitizeNumber(raw.input),
    output: sanitizeNumber(raw.output),
    cacheRead: sanitizeNumber(raw.cacheRead),
    cacheWrite: sanitizeNumber(raw.cacheWrite),
  };
  if (raw.source === 'provider') rule.source = 'provider';
  if (raw.long && typeof raw.long === 'object') {
    rule.long = {
      over: sanitizeNumber(raw.long.over),
      input: sanitizeNumber(raw.long.input),
      output: sanitizeNumber(raw.long.output),
      cacheRead: sanitizeNumber(raw.long.cacheRead),
      cacheWrite: sanitizeNumber(raw.long.cacheWrite),
    };
  }
  if (raw.offPeak && typeof raw.offPeak === 'object') {
    rule.offPeak = {
      start: typeof raw.offPeak.start === 'string' ? raw.offPeak.start : '00:30',
      end: typeof raw.offPeak.end === 'string' ? raw.offPeak.end : '08:30',
      weekend: raw.offPeak.weekend === true,
      holidayMode: raw.offPeak.holidayMode === true || sanitizeHolidays(raw.offPeak.holidays).length > 0,
      holidays: sanitizeHolidays(raw.offPeak.holidays),
      input: sanitizeNumber(raw.offPeak.input),
      output: sanitizeNumber(raw.offPeak.output),
      cacheRead: sanitizeNumber(raw.offPeak.cacheRead),
      cacheWrite: sanitizeNumber(raw.offPeak.cacheWrite),
    };
  }
  return rule;
}

function sanitizeSettings(raw) {
  const settings = {
    currency: CURRENCIES[raw?.currency] ? raw.currency : 'CNY',
    balances: sanitizeBalances(raw?.balances ?? raw?.balance),
    balanceBaselines: sanitizeBalances(raw?.balanceBaselines),
    rules: [],
    dbPath: typeof raw?.dbPath === 'string' ? raw.dbPath : '',
    historyStart:
      typeof raw?.historyStart === 'number' && Number.isFinite(raw.historyStart) && raw.historyStart > 0
        ? raw.historyStart
        : 0,
    modelsCollapsed: raw?.modelsCollapsed === true,
  };
  const seen = new Set();
  if (Array.isArray(raw?.rules)) {
    for (const item of raw.rules) {
      const rule = sanitizeRule(item);
      if (!rule || seen.has(rule.key)) continue;
      seen.add(rule.key);
      settings.rules.push(rule);
    }
  }
  return settings;
}

/* ------------------------------------------------------------------ storage */

async function loadSettings() {
  try {
    const stored = await host.storage.get('settings');
    if (stored && typeof stored === 'object') state.settings = sanitizeSettings(stored);
  } catch {
    // storage may be unavailable; keep defaults
  }
}

function persistSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    host.storage.set('settings', state.settings).catch(() => {});
  }, 250);
}

function persistNow() {
  clearTimeout(saveTimer);
  return host.storage.set('settings', state.settings).catch(() => {});
}

/* -------------------------------------------------------------------- mount */

function mount() {
  $('app').innerHTML = APP_HTML;

  refs.refresh = $('refresh');
  refs.tabOverview = $('tab-overview');
  refs.tabProviders = $('tab-providers');
  refs.tabPrices = $('tab-prices');
  refs.providersList = $('provider-list');
  refs.providersEmpty = $('provider-empty');
  refs.providersUpdated = $('providers-updated');
  refs.providersRefresh = $('providers-refresh');
  refs.notice = $('notice');
  refs.noticeTitle = $('notice-title');
  refs.noticeBody = $('notice-body');
  refs.balanceEdit = $('balance-edit');
  refs.balanceForm = $('balance-form');
  refs.balanceList = $('balance-list');
  refs.balanceFields = $('balance-fields');
  refs.balanceSave = $('balance-save');
  refs.historyHint = $('history-hint');
  refs.clearHistory = $('clear-history');
  refs.restoreHistory = $('restore-history');
  refs.windows = $('windows');
  refs.chart = $('chart');
  refs.chartTip = $('chart-tip');
  refs.chartTotal = $('chart-total');
  refs.chartFrom = $('chart-from');
  refs.chartTo = $('chart-to');
  refs.models = $('models');
  refs.modelsHint = $('models-hint');
  refs.modelsCard = $('models-card');
  refs.modelsToggle = $('models-toggle');
  refs.updated = $('updated');
  refs.source = $('source');
  refs.rules = $('rules');
  refs.currency = $('currency');
  refs.addModel = $('add-model');
  refs.newModel = $('new-model');
  refs.dbForm = $('db-form');
  refs.dbPath = $('db-path');
  refs.unpricedHint = $('unpriced-hint');
  refs.addDefault = $('add-default');

  refs.refresh.addEventListener('click', () => {
    if (state.tab === 'providers') void loadProviders({ force: true });
    else void refresh();
  });
  refs.addDefault.addEventListener('click', () => addRule('*', true));
  refs.tabOverview.addEventListener('click', () => switchTab('overview'));
  refs.tabProviders.addEventListener('click', () => switchTab('providers'));
  refs.tabPrices.addEventListener('click', () => switchTab('prices'));
  refs.providersRefresh.addEventListener('click', () => void loadProviders({ force: true }));
  document.querySelector('.tabs').addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const order = ['overview', 'providers', 'prices'];
    const current = Math.max(0, order.indexOf(state.tab));
    const next = event.key === 'Home' ? 'overview'
      : event.key === 'End' ? 'prices'
        : order[(current + (event.key === 'ArrowLeft' ? order.length - 1 : 1)) % order.length];
    switchTab(next);
    tabButton(next).focus();
  });
  refs.balanceEdit.addEventListener('click', () => openBalance());
  refs.balanceForm.addEventListener('submit', (event) => {
    event.preventDefault();
    saveBalance();
  });
  refs.balanceSave.addEventListener('click', () => saveBalance());
  refs.modelsToggle.addEventListener('click', () => {
    state.settings.modelsCollapsed = !state.settings.modelsCollapsed;
    persistSettings();
    renderModelsToggle();
  });
  refs.clearHistory.addEventListener('click', () => {
    state.settings.historyStart = Date.now();
    persistNow();
    renderHistory();
    void refresh({ quiet: true });
  });
  refs.restoreHistory.addEventListener('click', () => {
    state.settings.historyStart = 0;
    persistNow();
    renderHistory();
    void refresh({ quiet: true });
  });
  refs.balanceForm.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeBalance();
  });
  $('balance-cancel').addEventListener('click', () => closeBalance());
  refs.currency.addEventListener('change', () => {
    state.settings.currency = CURRENCIES[refs.currency.value] ? refs.currency.value : 'CNY';
    persistSettings();
    renderAll();
  });
  refs.addModel.addEventListener('submit', (event) => {
    event.preventDefault();
    const key = refs.newModel.value.trim();
    if (!key) return;
    refs.newModel.value = '';
    addRule(key);
  });
  refs.dbForm.addEventListener('submit', (event) => {
    event.preventDefault();
    state.settings.dbPath = refs.dbPath.value.trim();
    persistNow();
    void refresh();
  });

  applyCopy();
  renderAll();
}

function tabButton(tab) {
  if (tab === 'providers') return refs.tabProviders;
  if (tab === 'prices') return refs.tabPrices;
  return refs.tabOverview;
}

function switchTab(tab) {
  state.tab = tab;
  for (const name of ['overview', 'providers', 'prices']) {
    const view = $(`view-${name}`);
    const button = tabButton(name);
    const active = name === tab;
    if (view) view.hidden = !active;
    button.setAttribute('aria-selected', active ? 'true' : 'false');
    button.tabIndex = active ? 0 : -1;
  }
  if (tab === 'prices') renderPrices();
  else if (tab === 'providers') {
    renderProviders();
    if (!state.providers && !state.providersLoading) void loadProviders();
  } else renderStats();
}

function applyCopy() {
  const copy = t();
  for (const node of document.querySelectorAll('[data-copy]')) {
    const key = node.getAttribute('data-copy');
    const value = copy[key];
    if (typeof value === 'string') node.textContent = value;
  }
  refs.refresh?.setAttribute('title', copy.refresh);
  refs.refresh?.setAttribute('aria-label', copy.refresh);
  refs.newModel?.setAttribute('placeholder', copy.addModelPlaceholder);
  refs.newModel?.setAttribute('aria-label', copy.addModel);
  refs.dbPath?.setAttribute('aria-label', copy.dbPath);
  document.querySelector('.tabs')?.setAttribute('aria-label', copy.title);
  if (refs.currency) refs.currency.value = state.settings.currency;
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
}

function renderAll() {
  if (!state.mounted) return;
  renderNotice();
  renderHistory();
  renderModelsToggle();
  if (state.tab === 'prices') renderPrices();
  else if (state.tab === 'providers') renderProviders();
  else renderStats();
  if (refs.currency) refs.currency.value = state.settings.currency;
  if (refs.dbPath && document.activeElement !== refs.dbPath) {
    refs.dbPath.value = state.settings.dbPath;
  }
  renderBalance();
}

/* -------------------------------------------------------------------- data */

async function refresh({ quiet = false } = {}) {
  if (state.refreshing) return;
  const requestedSession = state.session?.id ?? null;
  const requestedModel = state.session?.model ?? null;
  state.refreshing = true;
  if (!quiet) state.loading = !state.data;
  refs.refresh?.classList.add('busy');
  renderStats();

  try {
    const payload = {
      sessionId: state.session?.id ?? null,
      model: state.session?.model || '',
      directory: state.directory,
      refreshBalances: !quiet,
      now: Date.now(),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      dbPath: state.settings.dbPath || '',
      resetAt: state.settings.historyStart || 0,
      prices: { currency: state.settings.currency, rules: state.settings.rules },
    };
    const response = await host.serviceRequest({
      method: 'POST',
      path: '/stats',
      body: JSON.stringify(payload),
    });
    if (!response || response.status !== 200) throw new Error(`HTTP ${response?.status ?? '?'}`);
    const data = JSON.parse(response.body);
    if ((state.session?.id ?? null) !== requestedSession || (state.session?.model ?? null) !== requestedModel) return;
    if (!data || data.ok !== true) {
      state.error = {
        code: data?.error || 'ERROR',
        detail: data?.detail || '',
        tried: data?.tried || [],
        message: data?.message || '',
      };
      state.data = null;
    } else {
      state.data = data;
      state.providerNames = { ...state.providerNames, ...(data.providerNames || {}) };
      syncProviderRules();
      for (const [provider, balance] of Object.entries(data.providerBalances || {})) {
        state.providerBalances[provider] = balance;
      }
      state.error = null;
      state.updatedAt = Date.now();
    }
  } catch (error) {
    state.error = { code: error?.code || 'ERROR', message: errorText(error) };
    state.data = null;
  } finally {
    state.refreshing = false;
    state.loading = false;
    refs.refresh?.classList.remove('busy');
    // 只更新统计区域，避免在价格页输入时重建表单、打断输入焦点。
    renderStats();
    renderNotice();
    if (state.tab === 'providers') renderProviders();
    if (state.tab === 'prices') {
      const unpriced = state.data?.unpriced || [];
      if (refs.unpricedHint) {
        refs.unpricedHint.hidden = unpriced.length === 0;
        if (unpriced.length) {
          refs.unpricedHint.textContent = `${t().unpricedHint} ${unpriced.map((item) => item.key).join('、')}`;
        }
      }
    }
    if ((state.session?.id ?? null) !== requestedSession || (state.session?.model ?? null) !== requestedModel) {
      void refresh({ quiet: true });
    }
  }
}

function scheduleRefresh() {
  clearTimeout(statsTimer);
  statsTimer = setTimeout(() => void refresh({ quiet: true }), 700);
}

async function loadProviders({ force = false } = {}) {
  if (state.providersLoading) return;
  state.providersLoading = true;
  state.providersError = null;
  refs.refresh?.classList.add('busy');
  renderProviders();
  try {
    const response = await host.serviceRequest({
      method: 'POST',
      path: '/providers',
      body: JSON.stringify({
        directory: state.directory,
        dbPath: state.settings.dbPath || '',
        refreshBalances: force,
        now: Date.now(),
      }),
    });
    if (!response || response.status !== 200) throw new Error(`HTTP ${response?.status ?? '?'}`);
    const data = JSON.parse(response.body);
    if (!data || data.ok !== true) throw new Error(data?.error || 'ERROR');
    state.providers = Array.isArray(data.providers) ? data.providers : [];
    state.providerNames = { ...state.providerNames, ...(data.providerNames || {}) };
    for (const [provider, balance] of Object.entries(data.providerBalances || {})) {
      state.providerBalances[provider] = balance;
    }
    state.providersUpdatedAt = Date.now();
  } catch (error) {
    state.providersError = errorText(error);
  } finally {
    state.providersLoading = false;
    refs.refresh?.classList.remove('busy');
    renderProviders();
    renderBalance();
  }
}

/* ------------------------------------------------------------------ render */

function renderNotice() {
  if (!refs.notice) return;
  const info = humanError();
  refs.notice.hidden = !info;
  if (info) {
    refs.noticeTitle.textContent = info.title;
    refs.noticeBody.textContent = info.body;
  }
}

const KNOWN_PROVIDERS = {
  deepseek: 'DeepSeek',
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Google',
  siliconflow: 'SiliconFlow',
  'siliconflow-cn': 'SiliconFlow CN',
};

function providerName(provider) {
  if (provider === '*') return t().genericProvider;
  const configured = state.providerNames?.[provider] || state.data?.providerNames?.[provider];
  if (typeof configured === 'string' && configured.trim()) return configured.trim();
  if (KNOWN_PROVIDERS[provider]) return KNOWN_PROVIDERS[provider];
  return String(provider || '')
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function sessionProviders() {
  const models = state.data?.windows?.session?.models || [];
  const providers = models.map((model) => model.providerID).filter(Boolean);
  if (state.session?.model?.includes('/')) providers.push(state.session.model.split('/')[0]);
  return [...new Set(providers)].sort((a, b) =>
    a.localeCompare(b),
  );
}

function providerSpent(provider) {
  const lifetime = state.data?.lifetime?.providers;
  if (Array.isArray(lifetime)) {
    const found = lifetime.find((item) => item.providerID === provider);
    return Number(found?.cost) || 0;
  }
  return (state.data?.models || [])
    .filter((model) => model.providerID === provider)
    .reduce((sum, model) => sum + (Number(model.cost) || 0), 0);
}

function ensureBalanceBaselines() {
  if (!state.data) return;
  const balances = state.settings.balances || {};
  const baselines = (state.settings.balanceBaselines ||= {});
  let changed = false;
  for (const [provider, value] of Object.entries(balances)) {
    if (!Number.isFinite(value)) continue;
    if (!Number.isFinite(baselines[provider])) {
      baselines[provider] = providerSpent(provider);
      changed = true;
    }
  }
  for (const provider of Object.keys(baselines)) {
    if (!Object.prototype.hasOwnProperty.call(balances, provider)) {
      delete baselines[provider];
      changed = true;
    }
  }
  if (changed) persistSettings();
}

function renderBalance() {
  if (!refs.balanceList) return;
  const providers = sessionProviders();
  const balances = state.settings.balances || {};

  refs.balanceEdit.innerHTML = `${ICON_EDIT}<span>${t().edit}</span>`;
  refs.balanceEdit.hidden = state.balanceEditing || !providers.some((provider) => !autoBalance(provider));
  refs.balanceForm.hidden = !state.balanceEditing;
  refs.balanceList.hidden = state.balanceEditing;
  refs.balanceList.innerHTML = '';
  if (state.balanceEditing) syncBalanceFields();

  if (!providers.length) {
    refs.balanceList.append(el('div', 'balance-empty', t().balanceEmpty));
    return;
  }
  for (const provider of providers) {
    const row = el('div', 'balance-provider');
    const info = el('div', 'balance-provider-info');
    info.append(el('span', 'name', providerName(provider)), balanceStatus(provider));
    row.append(info);
    const automatic = autoBalance(provider);
    if (automatic) {
      const values = automatic.balances || [automatic];
      const text = el('span', 'value', values.map((item) => money(item.amount, item.currency)).join('\n'));
      if (values.some((item) => item.amount < 0)) text.classList.add('negative');
      row.append(text);
      refs.balanceList.append(row);
      continue;
    }
    const balance = balances[provider];
    const baseline = state.settings.balanceBaselines?.[provider];
    const spentSince = Number.isFinite(baseline)
      ? Math.max(0, providerSpent(provider) - baseline)
      : 0;
    const remaining = Number.isFinite(balance) ? balance - spentSince : null;
    const text = el('span', 'value', Number.isFinite(remaining) ? money(remaining) : t().unset);
    if (!Number.isFinite(remaining)) text.classList.add('muted');
    else if (remaining < 0) text.classList.add('negative');
    row.append(text);
    refs.balanceList.append(row);
  }
}

function autoBalance(provider) {
  const balance = state.providerBalances[provider];
  return balance && ['ok', 'stale'].includes(balance.status) && Number.isFinite(balance.amount) ? balance : null;
}

function balanceStatus(provider) {
  const status = el('span', 'balance-status');
  const automatic = autoBalance(provider);
  if (automatic) {
    status.dataset.status = automatic.status;
    status.append(el('span', '', automatic.status === 'stale' ? t().balanceStale : t().balanceAuto));
    if (automatic.updatedAt > 0) {
      const time = el('time', '', formatDateTime(automatic.updatedAt));
      time.dateTime = new Date(automatic.updatedAt).toISOString();
      status.append(time);
    }
  } else {
    status.textContent = Number.isFinite(state.settings.balances?.[provider]) ? t().balanceManual : t().balanceManualEmpty;
  }
  return status;
}

function providerLabel(provider) {
  const name = providerName(provider.id);
  return name && name !== provider.id ? name : provider.id;
}

function providerHost(baseURL) {
  try {
    const url = new URL(baseURL);
    return `${url.host}${url.pathname.replace(/\/+$/, '')}`;
  } catch {
    return '';
  }
}

function providerUsage(providerID) {
  const lifetime = state.data?.lifetime?.providers;
  if (!Array.isArray(lifetime)) return null;
  const found = lifetime.find((item) => item.providerID === providerID);
  if (!found) return null;
  return `${formatTokens(found.tokens || 0)} tokens · ${money(found.cost || 0)}`;
}

function providerBalance(provider) {
  const automatic = autoBalance(provider.id);
  if (automatic) {
    const values = automatic.balances || [automatic];
    return {
      text: values.map((item) => money(item.amount, item.currency)).join('\n'),
      negative: values.some((item) => item.amount < 0),
      status: automatic.status === 'stale' ? t().balanceStale : t().balanceAuto,
      tone: automatic.status,
      time: automatic.updatedAt,
    };
  }
  const manual = state.settings.balances?.[provider.id];
  if (Number.isFinite(manual)) {
    const baseline = state.settings.balanceBaselines?.[provider.id];
    const spentSince = Number.isFinite(baseline)
      ? Math.max(0, providerSpent(provider.id) - baseline)
      : 0;
    const remaining = manual - spentSince;
    return { text: money(remaining), negative: remaining < 0, status: t().balanceManual, tone: '', time: 0 };
  }
  return {
    text: t().providerNone,
    muted: true,
    status: !provider.baseURL ? t().providerNoBase : provider.hasKey === false ? t().providerNoKey : t().providerNoBalance,
    tone: '',
    time: 0,
  };
}

function renderProviders() {
  if (!refs.providersList) return;
  refs.providersRefresh.disabled = state.providersLoading;
  refs.refresh.disabled = state.refreshing || state.providersLoading;
  refs.providersUpdated.textContent = state.providersLoading
    ? t().providerLoading
    : state.providersError
      ? `${t().providerError}: ${state.providersError}`
      : state.providersUpdatedAt > 0
        ? t().providerUpdated(formatDateTime(state.providersUpdatedAt))
        : '';
  refs.providersList.innerHTML = '';

  const providers = state.providers || [];
  refs.providersEmpty.hidden = providers.length > 0;
  if (!providers.length) {
    refs.providersEmpty.textContent = state.providersError
      ? `${t().providerError}: ${state.providersError}`
      : state.providersLoading
        ? t().providerLoading
        : t().providerEmpty;
  }

  for (const provider of providers) {
    const card = el('article', 'provider-card card');
    const top = el('div', 'provider-top');
    const info = el('div', 'provider-info');
    const title = el('div', 'provider-title');
    title.append(el('span', 'name', providerLabel(provider)));
    if (provider.id !== providerLabel(provider)) title.append(el('span', 'provider-id', provider.id));
    info.append(title);

    const meta = [];
    if (provider.baseURL) meta.push(providerHost(provider.baseURL) || provider.baseURL);
    else meta.push(t().providerNoBase);
    if (provider.modelCount > 0) meta.push(t().providerModels(provider.modelCount));
    info.append(el('div', 'provider-meta', meta.join(' · ')));
    top.append(info);

    const balance = providerBalance(provider);
    const value = el('span', 'value', balance.text);
    if (balance.muted) value.classList.add('muted');
    if (balance.negative) value.classList.add('negative');
    top.append(value);
    card.append(top);

    const sub = el('div', 'provider-sub');
    const status = el('span', 'balance-status');
    if (balance.tone) status.dataset.status = balance.tone;
    status.append(el('span', '', balance.status));
    if (balance.time > 0) {
      const time = el('time', '', formatDateTime(balance.time));
      time.dateTime = new Date(balance.time).toISOString();
      status.append(time);
    }
    sub.append(status);
    const usage = providerUsage(provider.id);
    if (usage) sub.append(el('span', 'provider-usage', `${t().providerUsage} · ${usage}`));
    else sub.append(el('span', 'provider-usage muted', t().providerNoUsage));
    card.append(sub);
    refs.providersList.append(card);
  }
}

function syncBalanceFields() {
  let focusDisabled = false;
  for (const input of refs.balanceFields.querySelectorAll('input[data-provider]')) {
    const provider = input.dataset.provider;
    const automatic = autoBalance(provider);
    const row = input.closest('.balance-field');
    row.querySelector('.balance-status').replaceWith(balanceStatus(provider));
    const output = row.querySelector('output');
    output.hidden = !automatic;
    input.hidden = Boolean(automatic);
    focusDisabled ||= Boolean(automatic) && document.activeElement === input;
    if (!automatic && input.disabled) {
      const value = state.settings.balances?.[provider];
      input.value = Number.isFinite(value) ? String(value) : '';
    }
    input.disabled = Boolean(automatic);
    if (automatic) {
      output.textContent = (automatic.balances || [automatic]).map((item) => money(item.amount, item.currency)).join('\n');
    }
  }
  refs.balanceSave.disabled = !refs.balanceFields.querySelector('input:not(:disabled)');
  if (focusDisabled) (refs.balanceFields.querySelector('input:not(:disabled)') || $('balance-cancel')).focus();
}

function renderBalanceFields() {
  if (!refs.balanceFields) return;
  const providers = sessionProviders();
  refs.balanceFields.innerHTML = '';
  if (!providers.length) {
    refs.balanceFields.append(el('p', 'hint', t().balanceEmpty));
    return;
  }
  for (const provider of providers) {
    const row = el('div', 'balance-field');
    const info = el('div', 'balance-provider-info');
    const label = el('label', 'name', providerName(provider));
    const fieldId = `balance-${refs.balanceFields.children.length}`;
    label.htmlFor = fieldId;
    info.append(label, balanceStatus(provider));
    row.append(info);
    const input = el('input');
    input.id = fieldId;
    input.type = 'number';
    input.min = '0';
    input.step = '0.01';
    input.inputMode = 'decimal';
    input.dataset.provider = provider;
    input.placeholder = '0';
    const value = state.settings.balances?.[provider];
    input.value = Number.isFinite(value) ? String(value) : '';
    const output = el('output', 'balance-readonly');
    output.setAttribute('aria-label', providerName(provider));
    row.append(input, output);
    refs.balanceFields.append(row);
  }
  syncBalanceFields();
  refs.balanceFields.querySelector('input:not(:disabled)')?.focus();
}

function openBalance() {
  state.balanceEditing = true;
  renderBalance();
  renderBalanceFields();
}

function closeBalance() {
  state.balanceEditing = false;
  renderBalance();
  (refs.balanceEdit.hidden ? refs.refresh : refs.balanceEdit).focus();
}

function saveBalance() {
  const next = { ...(state.settings.balances || {}) };
  const baselines = { ...(state.settings.balanceBaselines || {}) };
  for (const input of refs.balanceFields?.querySelectorAll('input[data-provider]') || []) {
    const provider = input.dataset.provider;
    if (!provider || autoBalance(provider)) continue;
    const text = input.value.trim();
    if (text === '') {
      delete next[provider];
      delete baselines[provider];
      continue;
    }
    const value = Number(text);
    if (!Number.isFinite(value) || value < 0) continue;
    const unchanged = Number.isFinite(next[provider]) && next[provider] === value;
    next[provider] = value;
    if (!unchanged || !Number.isFinite(baselines[provider])) {
      baselines[provider] = providerSpent(provider);
    }
  }
  state.settings.balances = next;
  state.settings.balanceBaselines = baselines;
  persistNow();
  closeBalance();
}

function renderStats() {
  if (!state.mounted) return;
  refs.refresh.disabled = state.refreshing || state.providersLoading;
  refs.refresh.setAttribute('aria-busy', String(state.refreshing));
  ensureBalanceBaselines();
  renderBalance();
  renderHistory();
  renderWindows();
  renderChart();
  renderModels();
  renderModelsToggle();
  if (refs.updated) {
    refs.updated.textContent = state.updatedAt ? t().updated(formatTime(state.updatedAt)) : '';
  }
  if (refs.source) {
    const count = state.data?.db?.messages;
    refs.source.textContent = typeof count === 'number' ? t().source(count) : '';
  }
}

const WINDOW_ORDER = [
  ['session', 'wSession'],
  ['today', 'wToday'],
  ['week', 'wWeek'],
  ['month', 'wMonth'],
  ['all', 'wAll'],
];

function renderWindows() {
  if (!refs.windows) return;
  refs.windows.replaceChildren();

  for (const [key, labelKey] of WINDOW_ORDER) {
    const window = state.data?.windows?.[key] || null;
    const row = el('div', 'wrow');
    if (key === 'today') row.classList.add('today');

    const main = el('div', 'wmain');
    const label = el('div', 'wlabel', t()[labelKey]);
    if (key === 'session' && state.data?.session?.title) {
      label.title = state.data.session.title;
    }
    main.append(label);

    let meta;
    if (key === 'session' && !state.data?.sessionId) meta = t().noSession;
    else if (!window) meta = state.loading ? t().loading : '—';
    else {
      meta = `${formatTokens(window.tokens?.total || 0)} tokens`;
      if (window.cacheRate > 0) meta += ` · ${t().cache} ${Math.round(window.cacheRate * 100)}%`;
    }
    main.append(el('div', 'wmeta', meta));

    const side = el('div', 'wside');
    const cost = el('div', 'wcost');
    if (!window || (key === 'session' && !state.data?.sessionId)) {
      cost.textContent = '—';
    } else {
      cost.textContent = money(window.cost || 0);
      if (window.steps === 0) cost.classList.add('muted');
      if ((window.models || []).some((model) => !model.priced) && window.steps > 0) {
        cost.append(el('span', 'star', '*'));
        cost.title = t().unpricedHint;
      }
    }
    side.append(cost);
    if (window && window.steps > 0) {
      side.append(el('div', 'wsteps', `${window.steps}`));
    }

    row.append(main, side);
    refs.windows.append(row);
  }
}

function renderChart() {
  if (!refs.chart) return;
  refs.chart.replaceChildren();
  if (refs.chartTip) refs.chartTip.hidden = true;
  const days = (state.data?.days || []).slice(-14);
  if (!days.length) {
    refs.chart.append(el('div', 'chart-empty', t().chartEmpty));
    refs.chartTotal.textContent = '';
    refs.chartFrom.textContent = '';
    refs.chartTo.textContent = '';
    return;
  }

  const max = Math.max(...days.map((day) => day.tokens || 0), 0);
  const total = days.reduce((sum, day) => sum + (day.cost || 0), 0);
  refs.chartTotal.textContent = total > 0 ? money(total) : '';

  for (const day of days) {
    const bar = el('div', 'bar');
    const ratio = max > 0 ? (day.tokens || 0) / max : 0;
    bar.style.height = `${Math.max(ratio > 0 ? 6 : 2, Math.round(ratio * 100))}%`;
    if (!day.tokens) bar.classList.add('empty');
    const label = `${day.day} · ${formatTokens(day.tokens || 0)} tokens · ${money(day.cost || 0)}`;
    bar.tabIndex = 0;
    bar.setAttribute('aria-label', label);

    const showTip = () => {
      if (!refs.chartTip) return;
      refs.chartTip.replaceChildren(
        el('div', 'tip-date', day.day),
        (() => {
          const row = el('div', 'tip-row');
          row.append(el('span', '', t().usage), el('span', '', `${formatTokens(day.tokens || 0)} tokens`));
          return row;
        })(),
        (() => {
          const row = el('div', 'tip-row');
          row.append(el('span', '', t().tipCost), el('span', '', money(day.cost || 0)));
          return row;
        })(),
      );
      refs.chartTip.hidden = false;
      const chartRect = refs.chart.getBoundingClientRect();
      const barRect = bar.getBoundingClientRect();
      const tipRect = refs.chartTip.getBoundingClientRect();
      const left = Math.max(
        0,
        Math.min(
          barRect.left - chartRect.left + barRect.width / 2 - tipRect.width / 2,
          chartRect.width - tipRect.width,
        ),
      );
      const top = Math.max(0, barRect.top - chartRect.top - tipRect.height - 4);
      refs.chartTip.style.left = `${left}px`;
      refs.chartTip.style.top = `${top}px`;
    };
    const hideTip = () => {
      if (refs.chartTip) refs.chartTip.hidden = true;
    };
    bar.addEventListener('mouseenter', showTip);
    bar.addEventListener('mouseleave', hideTip);
    bar.addEventListener('focus', showTip);
    bar.addEventListener('blur', hideTip);
    refs.chart.append(bar);
  }

  const first = days[0].day.slice(5).replace('-', '/');
  const last = days[days.length - 1].day.slice(5).replace('-', '/');
  refs.chartFrom.textContent = first;
  refs.chartTo.textContent = last;
}

function renderModelsToggle() {
  if (!refs.modelsCard || !refs.modelsToggle) return;
  const collapsed = Boolean(state.settings.modelsCollapsed);
  refs.modelsCard.classList.toggle('collapsed', collapsed);
  refs.modelsToggle.setAttribute('aria-expanded', String(!collapsed));
}

function renderModels() {
  if (!refs.models) return;
  refs.models.replaceChildren();
  const models = (state.data?.models || []).slice(0, 8);
  if (!models.length) {
    refs.models.append(el('div', 'empty-line', t().modelsEmpty));
    refs.modelsHint.textContent = '';
    return;
  }
  refs.modelsHint.textContent = `${state.data.models.length}`;

  for (const model of models) {
    const row = el('button', 'mrow');
    row.type = 'button';
    row.dataset.key = model.key;

    const left = el('div', 'mmain');
    const name = el('div', 'mname', model.modelID);
    const provider = el('div', 'mprov', providerName(model.providerID));
    left.append(name, provider);

    const right = el('div', 'mside');
    right.append(el('div', 'mcost', money(model.cost || 0)));
    right.append(
      el('div', 'mtokens', `${formatTokens(model.tokens?.total || 0)}${model.priced ? '' : ` · ${t().unpriced}`}`),
    );
    if (!model.priced) row.classList.add('unpriced');

    row.append(left, right);
    row.addEventListener('click', () => {
      switchTab('prices');
      state.openRules.add(model.key);
      renderPrices();
      const target = refs.rules.querySelector(`[data-key="${cssEscape(model.key)}"]`);
      target?.scrollIntoView({ block: 'nearest' });
    });
    refs.models.append(row);
  }
}

function cssEscape(value) {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(value);
  return String(value).replace(/["\\]/g, '\\$&');
}

/* ------------------------------------------------------------------ prices */

function matchRuleFor(key, rules) {
  const exact = rules.find((rule) => rule.key === key);
  if (exact) return { rule: exact, exact: true };
  const slash = key.indexOf('/');
  const providerID = slash >= 0 ? key.slice(0, slash) : '';
  const modelID = slash >= 0 ? key.slice(slash + 1) : key;
  const byModel = rules.find((rule) => rule.key === modelID);
  if (byModel) return { rule: byModel, exact: false };
  if (providerID) {
    const byProvider = rules.find((rule) => rule.key === `${providerID}/*`);
    if (byProvider) return { rule: byProvider, exact: false };
  }
  const fallback = rules.find((rule) => rule.key === '*');
  if (fallback) return { rule: fallback, exact: false };
  return { rule: null, exact: false };
}

function providerPrice(key) {
  const models = state.data?.providerModels;
  const prices = models && typeof models === 'object' ? models[key] : null;
  if (!prices || typeof prices !== 'object') return null;
  return {
    input: sanitizeNumber(prices.input),
    output: sanitizeNumber(prices.output),
    cacheRead: sanitizeNumber(prices.cacheRead),
    cacheWrite: sanitizeNumber(prices.cacheWrite),
  };
}

const PRICE_FIELDS = ['input', 'output', 'cacheRead', 'cacheWrite'];

function syncProviderRules() {
  const models = state.data?.providerModels;
  if (!models || typeof models !== 'object') return;
  let changed = false;

  // Observed models with a provider price get their own rule, so the pricing
  // card exposes long-context and off-peak tiers instead of staying read-only.
  for (const model of state.data?.models || []) {
    if (!model?.key || !models[model.key]) continue;
    if (state.settings.rules.some((rule) => rule.key === model.key)) continue;
    const match = matchRuleFor(model.key, state.settings.rules);
    if (match.exact || (match.rule && match.rule.key !== '*')) continue;
    const prices = providerPrice(model.key);
    if (!prices) continue;
    state.settings.rules.push({ key: model.key, ...prices, source: 'provider' });
    changed = true;
  }

  for (const rule of state.settings.rules) {
    if (rule.key === '*') continue;
    const prices = models[rule.key];
    if (!prices || typeof prices !== 'object') continue;
    const next = {
      input: sanitizeNumber(prices.input),
      output: sanitizeNumber(prices.output),
      cacheRead: sanitizeNumber(prices.cacheRead),
      cacheWrite: sanitizeNumber(prices.cacheWrite),
    };
    // Existing manual prices that already match the provider become
    // provider-sourced, so the base follows the config while off-peak stays manual.
    // An all-zero placeholder rule also adopts the provider price instead of
    // hiding it behind a manual 0.
    const blank = PRICE_FIELDS.every((field) => !Number(rule[field]));
    if (rule.source !== 'provider' && !blank && !PRICE_FIELDS.every((field) => rule[field] === next[field])) {
      continue;
    }
    if (rule.source !== 'provider') {
      rule.source = 'provider';
      changed = true;
    }
    for (const field of PRICE_FIELDS) {
      if (rule[field] !== next[field]) {
        rule[field] = next[field];
        changed = true;
      }
    }
  }
  if (changed) persistSettings();
}

function ruleEntries() {
  const observed = state.data?.models || [];
  const seen = new Set(observed.map((model) => model.key));
  const entries = [];
  const defaultRule = state.settings.rules.find((rule) => rule.key === '*');
  if (defaultRule) entries.push({ key: '*', rule: defaultRule, usage: null, exact: true, provider: null });

  for (const model of observed) {
    const match = matchRuleFor(model.key, state.settings.rules);
    const provider = providerPrice(model.key);
    const providerWins = !match.exact && provider && (!match.rule || match.rule.key === '*');
    entries.push({
      key: model.key,
      rule: match.exact ? match.rule : null,
      fallback: match.exact || providerWins ? null : match.rule,
      usage: model,
      exact: match.exact,
      provider: providerWins ? provider : null,
    });
  }

  for (const rule of state.settings.rules) {
    if (rule.key === '*' || seen.has(rule.key)) continue;
    entries.push({ key: rule.key, rule, fallback: null, usage: null, exact: true });
  }
  return entries;
}

function priceSummary(rule) {
  if (!rule) return '';
  const parts = [
    `${t().priceInput} ${moneyPlain(rule.input)}`,
    `${t().priceOutput} ${moneyPlain(rule.output)}`,
    `${t().priceCacheRead} ${moneyPlain(rule.cacheRead)}`,
  ];
  if (rule.cacheWrite > 0) parts.push(`${t().priceCacheWrite} ${moneyPlain(rule.cacheWrite)}`);
  return parts.join(' · ');
}

function renderPrices() {
  if (!refs.rules) return;
  refs.rules.replaceChildren();
  const entries = ruleEntries();

  for (const entry of entries) {
    refs.rules.append(buildRuleCard(entry));
  }

  const hasDefault = state.settings.rules.some((rule) => rule.key === '*');
  if (refs.addDefault) refs.addDefault.hidden = hasDefault;

  const unpriced = state.data?.unpriced || [];
  refs.unpricedHint.hidden = unpriced.length === 0;
  if (unpriced.length) {
    refs.unpricedHint.textContent = `${t().unpricedHint} ${unpriced.map((item) => item.key).join('、')}`;
  }
}

function buildRuleCard(entry) {
  const details = el('details', 'rule');
  details.dataset.key = entry.key;
  if (state.openRules.has(entry.key)) details.open = true;

  const summary = el('summary');
  const head = el('div', 'rule-head');
  const title = el('div', 'rule-name');
  title.textContent = entry.key === '*' ? t().defaultRule : entry.key;
  title.title = title.textContent;
  if (entry.key === '*') title.classList.add('default');
  head.append(title);

  const meta = el('div', 'rule-meta');
  const usage = entry.usage;
  if (usage) {
    meta.textContent = `${formatTokens(usage.tokens?.total || 0)} · ${money(usage.cost || 0)}`;
  } else if (entry.rule) {
    meta.textContent = priceSummary(entry.rule);
  } else if (entry.provider) {
    meta.textContent = priceSummary(entry.provider);
  } else if (!entry.fallback) {
    meta.textContent = t().noRule;
  }
  head.append(meta);

  const badge = el('div', 'rule-badge');
  if (!entry.rule && !entry.fallback && entry.provider) {
    badge.textContent = t().fromProvider;
    badge.classList.add('soft');
  } else if (!entry.rule && !entry.fallback) {
    badge.textContent = t().unpriced;
    badge.classList.add('warn');
  } else if (entry.rule?.source === 'provider') {
    badge.textContent = t().fromProvider;
    badge.classList.add('soft');
  } else if (!entry.exact && entry.fallback) {
    const full = `${t().following} ${entry.fallback.key === '*' ? t().defaultRule : entry.fallback.key}`;
    badge.textContent = `${t().useFallback} ${entry.fallback.key === '*' ? t().defaultShort : entry.fallback.key}`;
    badge.title = full;
    badge.classList.add('soft');
  } else if (entry.rule?.long) {
    badge.textContent = '长上下文';
    badge.classList.add('soft');
  } else if (entry.rule?.offPeak) {
    badge.textContent = '峰谷';
    badge.classList.add('soft');
  }
  head.append(badge, (() => {
    const chevron = document.createElement('span');
    chevron.className = 'chev-wrap';
    chevron.innerHTML = ICON_CHEVRON;
    return chevron;
  })());

  summary.append(head);
  details.append(summary);

  details.addEventListener('toggle', () => {
    if (details.open) state.openRules.add(entry.key);
    else state.openRules.delete(entry.key);
  });

  if (entry.rule) {
    details.append(buildRuleBody(entry.rule));
  } else {
    const body = el('div', 'rule-body');
    if (entry.provider) {
      body.append(el('p', 'hint', t().providerHint));
      const grid = el('div', 'grid');
      grid.append(
        readOnlyPrice(entry.provider.input, t().priceInput),
        readOnlyPrice(entry.provider.output, t().priceOutput),
        readOnlyPrice(entry.provider.cacheRead, t().priceCacheRead),
        readOnlyPrice(entry.provider.cacheWrite, t().priceCacheWrite),
      );
      body.append(grid, el('div', 'unit-hint', t().unit));
    }
    const button = el('button', 'ghost small', t().single);
    button.type = 'button';
    button.addEventListener('click', () => addRule(entry.key, true));
    body.append(button);
    details.append(body);
  }

  return details;
}

function buildRuleBody(rule) {
  const body = el('div', 'rule-body');

  const grid = el('div', 'grid');
  grid.append(
    priceField(rule, 'input', t().priceInput),
    priceField(rule, 'output', t().priceOutput),
    priceField(rule, 'cacheRead', t().priceCacheRead),
    priceField(rule, 'cacheWrite', t().priceCacheWrite),
  );
  body.append(grid, el('div', 'unit-hint', t().unit));
  if (rule.source === 'provider') body.append(el('p', 'hint', t().providerHint));

  /* long context */
  const longToggle = checkboxRow(t().longContext, Boolean(rule.long));
  body.append(longToggle.row);
  if (rule.long) {
    const box = el('div', 'extra');
    const overRow = el('label', 'field wide');
    overRow.append(document.createTextNode(`${t().over} `));
    const over = el('input');
    over.type = 'number';
    over.min = '0';
    over.step = '1000';
    over.value = String(rule.long.over || 0);
    over.addEventListener('input', () => {
      rule.long.over = sanitizeNumber(over.value);
      scheduleSave();
      scheduleRefresh();
    });
    overRow.append(over, document.createTextNode(` ${t().tokensAfter}`));
    box.append(overRow);
    const longGrid = el('div', 'grid');
    longGrid.append(
      priceField(rule.long, 'input', t().priceInput),
      priceField(rule.long, 'output', t().priceOutput),
      priceField(rule.long, 'cacheRead', t().priceCacheRead),
      priceField(rule.long, 'cacheWrite', t().priceCacheWrite),
    );
    box.append(longGrid);
    body.append(box);
  }
  longToggle.input.addEventListener('change', () => {
    if (longToggle.input.checked) {
      rule.long = {
        over: rule.long?.over || 200000,
        input: rule.long?.input ?? rule.input * 2,
        output: rule.long?.output ?? rule.output * 2,
        cacheRead: rule.long?.cacheRead ?? rule.cacheRead * 2,
        cacheWrite: rule.long?.cacheWrite ?? rule.cacheWrite * 2,
      };
      state.openRules.add(rule.key);
    } else {
      delete rule.long;
    }
    persistSettings();
    renderPrices();
    scheduleRefresh();
  });

  /* off-peak */
  const offToggle = checkboxRow(t().offPeak, Boolean(rule.offPeak));
  body.append(offToggle.row);
  if (rule.offPeak) {
    const box = el('div', 'extra');
    const timeRow = el('div', 'time-row');
    const start = timeInput(rule.offPeak.start);
    start.addEventListener('input', () => {
      rule.offPeak.start = start.value || '00:30';
      scheduleSave();
      scheduleRefresh();
    });
    const end = timeInput(rule.offPeak.end);
    end.addEventListener('input', () => {
      rule.offPeak.end = end.value || '08:30';
      scheduleSave();
      scheduleRefresh();
    });
    timeRow.append(
      el('span', 'time-label', `${t().valley} ${t().localTime}`),
      start,
      el('span', 'time-dash', '–'),
      end,
    );
    box.append(timeRow);

    const weekend = checkboxRow(t().weekendValley, Boolean(rule.offPeak.weekend));
    weekend.input.addEventListener('change', () => {
      rule.offPeak.weekend = weekend.input.checked;
      scheduleSave();
      scheduleRefresh();
    });
    box.append(weekend.row);

    const holiday = checkboxRow(t().holidayValley, Boolean(rule.offPeak.holidayMode));
    holiday.input.addEventListener('change', () => {
      rule.offPeak.holidayMode = holiday.input.checked;
      if (!holiday.input.checked) rule.offPeak.holidays = [];
      persistSettings();
      renderPrices();
      scheduleRefresh();
    });
    box.append(holiday.row);
    if (rule.offPeak.holidayMode) {
      const holidayInput = el('input', 'holiday-input');
      holidayInput.type = 'text';
      holidayInput.spellcheck = false;
      holidayInput.autocomplete = 'off';
      holidayInput.placeholder = '2026-10-01, 2026-10-02';
      holidayInput.value = (rule.offPeak.holidays || []).join(', ');
      holidayInput.addEventListener('input', () => {
        rule.offPeak.holidays = sanitizeHolidays(holidayInput.value);
        scheduleSave();
        scheduleRefresh();
      });
      box.append(holidayInput, el('p', 'hint', t().holidayHint));
    }

    const offGrid = el('div', 'grid');
    offGrid.append(
      priceField(rule.offPeak, 'input', t().priceInput),
      priceField(rule.offPeak, 'output', t().priceOutput),
      priceField(rule.offPeak, 'cacheRead', t().priceCacheRead),
      priceField(rule.offPeak, 'cacheWrite', t().priceCacheWrite),
    );
    box.append(offGrid);
    body.append(box);
  }
  offToggle.input.addEventListener('change', () => {
    if (offToggle.input.checked) {
      rule.offPeak = {
        start: rule.offPeak?.start || '00:30',
        end: rule.offPeak?.end || '08:30',
        weekend: rule.offPeak?.weekend === true,
        holidayMode: rule.offPeak?.holidayMode === true,
        holidays: rule.offPeak?.holidays || [],
        input: rule.offPeak?.input ?? roundPrice(rule.input * 0.5),
        output: rule.offPeak?.output ?? roundPrice(rule.output * 0.5),
        cacheRead: rule.offPeak?.cacheRead ?? roundPrice(rule.cacheRead * 0.5),
        cacheWrite: rule.offPeak?.cacheWrite ?? roundPrice(rule.cacheWrite * 0.5),
      };
      state.openRules.add(rule.key);
    } else {
      delete rule.offPeak;
    }
    persistSettings();
    renderPrices();
    scheduleRefresh();
  });

  const actions = el('div', 'rule-actions');
  const remove = el('button', 'ghost small danger', t().remove);
  remove.type = 'button';
  remove.addEventListener('click', () => {
    state.settings.rules = state.settings.rules.filter((item) => item.key !== rule.key);
    state.openRules.delete(rule.key);
    persistNow();
    renderPrices();
    void refresh({ quiet: true });
  });
  actions.append(remove);
  body.append(actions);

  return body;
}

function roundPrice(value) {
  return Math.round(value * 10000) / 10000;
}

function readOnlyPrice(value, label) {
  const wrap = el('label', 'field');
  wrap.append(el('span', '', label));
  const input = el('input');
  input.type = 'number';
  input.disabled = true;
  input.value = String(value ?? 0);
  wrap.append(input);
  return wrap;
}

function priceField(target, field, label) {
  const wrap = el('label', 'field');
  wrap.append(el('span', '', label));
  const input = el('input');
  input.type = 'number';
  input.min = '0';
  input.step = 'any';
  input.inputMode = 'decimal';
  input.value = target[field] === 0 ? '0' : String(target[field] ?? 0);
  input.addEventListener('input', () => {
    target[field] = sanitizeNumber(input.value);
    if (target.source === 'provider') delete target.source;
    scheduleSave();
    scheduleRefresh();
  });
  wrap.append(input);
  return wrap;
}

function checkboxRow(label, checked) {
  const row = el('label', 'check-row');
  const input = el('input');
  input.type = 'checkbox';
  input.checked = checked;
  row.append(input, el('span', '', label));
  return { row, input };
}

function timeInput(value) {
  const input = el('input', 'time-input');
  input.type = 'time';
  input.step = '60';
  input.value = value || '00:30';
  return input;
}

function addRule(key, open = true) {
  const existing = state.settings.rules.find((rule) => rule.key === key);
  if (existing) {
    if (open) {
      state.openRules.add(key);
      renderPrices();
    }
    return;
  }
  const provider = providerPrice(key);
  const fallback = matchRuleFor(key, state.settings.rules).rule;
  const rule = {
    key,
    input: provider?.input ?? fallback?.input ?? 0,
    output: provider?.output ?? fallback?.output ?? 0,
    cacheRead: provider?.cacheRead ?? fallback?.cacheRead ?? 0,
    cacheWrite: provider?.cacheWrite ?? fallback?.cacheWrite ?? 0,
  };
  if (provider) rule.source = 'provider';
  state.settings.rules.push(rule);
  state.openRules.add(key);
  persistNow();
  renderPrices();
}

function scheduleSave() {
  persistSettings();
}

/* --------------------------------------------------------------------- boot */

async function boot() {
  await loadSettings();
  applyCopy();
  renderAll();

  host.onSession((session) => {
    const previous = state.session?.id ?? null;
    const previousModel = state.session?.model ?? null;
    state.session = session;
    if ((session?.id ?? null) !== previous || (session?.model ?? null) !== previousModel) void refresh({ quiet: true });
  });

  host.onSessionLifecycle((event) => {
    if (event?.phase === 'completed' || event?.phase === 'failure') {
      void refresh({ quiet: true });
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - state.updatedAt > 20000) {
      void refresh({ quiet: true });
    }
  });

  await refresh();

  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = setInterval(() => {
    if (document.visibilityState === 'hidden') return;
    if (state.tab === 'providers' && !state.providersLoading && Date.now() - state.providersUpdatedAt > 60000) {
      void loadProviders();
    }
    if (state.refreshing) return;
    if (Date.now() - state.updatedAt < 20000) return;
    void refresh({ quiet: true });
  }, 20000);
}

host.onReady((ctx) => {
  const lang = /^zh/i.test(ctx.locale || '') ? 'zh' : 'en';
  applyHostReady(ctx, document.documentElement);
  state.session = ctx.session || null;
  state.directory = ctx.directory || null;

  if (!state.mounted) {
    state.mounted = true;
    state.lang = lang;
    mount();
    void boot();
    return;
  }

  if (lang !== state.lang) {
    state.lang = lang;
    applyCopy();
    renderAll();
  }
});
