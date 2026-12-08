/* ============================================================
   提示词档案室 — App Logic
   Zero dependencies. GitHub Contents API + localStorage.
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- Constants ---------------- */
  const STORE_KEY = 'prompt-vault-config-v1';
  const LOCAL_KEY = 'prompt-vault-data-v1';
  const PERSONAL_KEY = 'prompt-vault-personal-v1';
  const THEME_KEY = 'prompt-vault-theme';
  const REPO_PATH = 'data/prompts.json';
  const API = 'https://api.github.com';

  const PLATFORMS = ['抖音', '快手', '淘宝', '小红书', '视频号', '通用'];
  const TYPES = ['口播讲解', '产品展示', '剧情种草', 'UGC 实拍', '氛围混剪', '开箱测评'];
  const TOOLS = ['可灵', '即梦', '海螺', 'Sora', 'Runway', 'Pika', 'Midjourney', '通用'];

  /* ---------------- Seed data ---------------- */
  const SEED = [
    {
      id: 'seed-01',
      title: '服装口播 · 亲切导购',
      prompt: '竖屏 9:16，中近景，{{性别}}模特身穿{{服装款式}}，站在{{场景}}中面向镜头自然讲解。表情亲切，手势自然，偶尔低头看衣服细节。光线{{光线}}，色调{{色调}}，背景轻微景深虚化。整体呈现{{风格}}氛围，画面干净，适合{{平台}}带货。',
      platform: ['抖音', '视频号'], type: ['口播讲解'], tools: ['可灵', '即梦'],
      tags: ['服装', '带货', '人像'],
      note: '变量按实际商品填，模特动作描述越具体越稳。想更真实可加"轻微手持抖动"。',
      author: '档案室', createdAt: '2026-12-01T09:00:00Z', updatedAt: '2026-12-06T14:20:00Z'
    },
    {
      id: 'seed-02',
      title: '大健康产品 · 质感特写',
      prompt: '微距特写，镜头缓慢推进展示{{产品名称}}的质地细节。{{颜色}}液体在{{容器}}中轻微流动，柔和侧光打出细腻高光。背景{{背景色}}纯色，无多余元素。画面高级干净，色调克制，产品居中构图，适合{{平台}}信息流。',
      platform: ['抖音', '小红书'], type: ['产品展示'], tools: ['可灵', 'Runway'],
      tags: ['大健康', '质感', '微距'],
      note: '液体类产品用"缓慢推进+侧光"最出质感。避免描述功效，只描述画面。',
      author: '档案室', createdAt: '2026-12-02T10:30:00Z', updatedAt: '2026-12-05T11:00:00Z'
    },
    {
      id: 'seed-03',
      title: 'UGC 种草 · 真实生活感',
      prompt: '第一人称视角，手持{{产品}}，在{{真实场景}}中自然展示使用过程。画面有轻微手持抖动，营造真实生活感。自然光，暖色调，节奏轻快，时长{{时长}}秒。画面下方预留字幕位置，竖屏 9:16。',
      platform: ['抖音', '小红书', '快手'], type: ['UGC 实拍'], tools: ['即梦', '海螺'],
      tags: ['种草', '生活感', '通用'],
      note: '关键在"轻微手持抖动"和"自然光"，别写太精致，否则失去真实感。',
      author: '档案室', createdAt: '2026-12-03T16:00:00Z', updatedAt: '2026-12-04T09:15:00Z'
    },
    {
      id: 'seed-04',
      title: '氛围混剪 · 季节上新',
      prompt: '快速剪辑，{{季节}}氛围，多场景切换：{{场景1}}、{{场景2}}、{{场景3}}。每个镜头 1-2 秒，转场流畅。柔和自然光，暖色调，画面有胶片颗粒质感。背景音乐节奏轻快，整体传达{{情绪}}感。竖屏 9:16。',
      platform: ['抖音', '小红书'], type: ['氛围混剪'], tools: ['可灵', 'Pika'],
      tags: ['上新', '氛围', '服装'],
      note: '场景写 3 个就够，多了模型容易乱。情绪词用具体的，比如"松弛""清冷"。',
      author: '档案室', createdAt: '2026-11-28T08:00:00Z', updatedAt: '2026-12-03T18:40:00Z'
    },
    {
      id: 'seed-05',
      title: '开箱测评 · 悬念开场',
      prompt: '俯拍视角，未拆封的{{产品}}放在{{桌面材质}}桌面上，双手进入画面缓慢拆开包装。镜头跟随开箱动作轻微移动，特写产品露出瞬间。光线{{光线}}，色调干净，节奏前慢后快，前 3 秒制造悬念。竖屏 9:16，适合{{平台}}。',
      platform: ['抖音', '快手', '淘宝'], type: ['开箱测评'], tools: ['可灵', '即梦'],
      tags: ['开箱', '悬念', '通用'],
      note: '前 3 秒悬念是完播率关键，别在提示词里把产品全貌写死。',
      author: '档案室', createdAt: '2026-11-25T12:00:00Z', updatedAt: '2026-12-01T10:00:00Z'
    }
  ];

  /* ---------------- State ---------------- */
  let items = [];
  let config = loadJSON(STORE_KEY, { owner: '', repo: '', branch: 'main', token: '' });
  let personal = loadJSON(PERSONAL_KEY, { favs: [], uses: {} });
  let filters = { platform: '', type: '', tool: '', tag: '', favOnly: false, query: '', sort: 'updated' };
  let editingId = null;
  let currentDetailId = null;
  let varTarget = null;
  let syncState = 'local';

  /* ---------------- Elements ---------------- */
  const $ = (s) => document.querySelector(s);
  const el = {
    cards: $('#cards'), countBadge: $('#countBadge'), contentSub: $('#contentSub'),
    emptyState: $('#emptyState'), emptyText: $('#emptyText'), activeFilters: $('#activeFilters'),
    searchInput: $('#searchInput'), sortSelect: $('#sortSelect'), favOnly: $('#favOnly'),
    filterPlatform: $('#filterPlatform'), filterType: $('#filterType'),
    filterTool: $('#filterTool'), filterTags: $('#filterTags'),
    syncStrip: $('#syncStrip'), syncLabel: $('#syncLabel'), syncMeta: $('#syncMeta'), syncAction: $('#syncAction'),
    drawer: $('#drawer'), drawerOverlay: $('#drawerOverlay'), drawerBody: $('#drawerBody'),
    drawerFoot: $('#drawerFoot'), drawerTitle: $('#drawerTitle'), drawerEyebrow: $('#drawerEyebrow'),
    varOverlay: $('#varOverlay'), varModal: $('#varModal'), varBody: $('#varBody'), varCopy: $('#varCopy'),
    setupOverlay: $('#setupOverlay'), setupModal: $('#setupModal'),
    setupNote: $('#setupNote'), toastStack: $('#toastStack')
  };

  /* ---------------- Utils ---------------- */
  function loadJSON(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* quota */ }
  }
  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function highlightVars(text) {
    return escapeHtml(text).replace(/\{\{([^}]+)\}\}/g, '<span class="var">{{$1}}</span>');
  }
  function extractVars(text) {
    const out = [];
    const re = /\{\{([^}]+)\}\}/g;
    let m;
    while ((m = re.exec(text)) !== null) if (!out.includes(m[1])) out.push(m[1]);
    return out;
  }
  function uid() { return 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const now = new Date();
    const diff = (now - d) / 1000;
    if (diff < 60) return '刚刚';
    if (diff < 3600) return Math.floor(diff / 60) + ' 分钟前';
    if (diff < 86400) return Math.floor(diff / 3600) + ' 小时前';
    if (diff < 604800) return Math.floor(diff / 86400) + ' 天前';
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  }
  function initials(name) {
    if (!name) return '?';
    return String(name).trim().slice(0, 1).toUpperCase();
  }
  function debounce(fn, ms) { let t; return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms); }; }

  function toast(msg, kind) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.dataset.kind = kind || 'ok';
    const icon = kind === 'err'
      ? '<svg viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.5"/><path d="M10 6v5m0 3v.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.5"/><path d="m6.5 10.2 2.3 2.3 4.7-4.9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    t.innerHTML = icon + '<span>' + escapeHtml(msg) + '</span>';
    el.toastStack.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, 2600);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  /* ---------------- GitHub API ---------------- */
  function b64encode(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }
  function b64decode(b64) {
    const bin = atob(b64.replace(/\s/g, ''));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  function ghHeaders() {
    const h = { 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    if (config.token) h['Authorization'] = 'Bearer ' + config.token;
    return h;
  }
  function ghUrl() { return API + '/repos/' + encodeURIComponent(config.owner) + '/' + encodeURIComponent(config.repo) + '/contents/' + REPO_PATH + '?ref=' + encodeURIComponent(config.branch); }
  function isConnected() { return !!(config.owner && config.repo && config.token); }

  async function githubFetch() {
    const res = await fetch(ghUrl(), { headers: ghHeaders() });
    if (res.status === 404) return { items: [], sha: null, missing: true };
    if (!res.ok) {
      let detail = '';
      try { const j = await res.json(); detail = j.message || ''; } catch (e) {}
      throw new Error('读取失败 (' + res.status + ')' + (detail ? '：' + detail : ''));
    }
    const j = await res.json();
    const content = b64decode(j.content || '');
    const parsed = JSON.parse(content);
    return { items: Array.isArray(parsed) ? parsed : (parsed.items || []), sha: j.sha, missing: false };
  }

  async function githubPush(nextItems, sha, message) {
    if (!isConnected()) return;
    const body = {
      message: message || 'update prompt library',
      content: b64encode(JSON.stringify(nextItems, null, 2) + '\n'),
      branch: config.branch
    };
    if (sha) body.sha = sha;
    const url = API + '/repos/' + encodeURIComponent(config.owner) + '/' + encodeURIComponent(config.repo) + '/contents/' + REPO_PATH;
    const res = await fetch(url, {
      method: 'PUT',
      headers: { ...ghHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      let detail = '';
      try { const j = await res.json(); detail = j.message || ''; } catch (e) {}
      throw new Error('提交失败 (' + res.status + ')' + (detail ? '：' + detail : ''));
    }
  }

  let currentSha = null;
  let saveTimer = null;
  function queueSave(message) {
    saveJSON(LOCAL_KEY, items);
    render();
    if (!isConnected()) return;
    setSync('syncing');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        await githubPush(items, currentSha, message);
        setSync('github');
      } catch (e) {
        setSync('error', e.message);
        toast(e.message, 'err');
      }
    }, 500);
  }

  async function loadData() {
    if (isConnected()) {
      setSync('syncing');
      try {
        const r = await githubFetch();
        items = r.items;
        currentSha = r.sha;
        if (r.missing) {
          items = loadJSON(LOCAL_KEY, SEED);
          await githubPush(items, null, 'initialize prompt library');
          const r2 = await githubFetch();
          currentSha = r2.sha;
          toast('仓库已初始化，示例提示词已写入');
        }
        setSync('github');
        return;
      } catch (e) {
        setSync('error', e.message);
        toast('GitHub 读取失败，已加载本地数据：' + e.message, 'err');
      }
    }
    const local = loadJSON(LOCAL_KEY, null);
    items = Array.isArray(local) ? local : JSON.parse(JSON.stringify(SEED));
    setSync('local');
  }

  function setSync(state, detail) {
    syncState = state;
    el.syncStrip.dataset.state = state;
    if (state === 'github') {
      el.syncLabel.textContent = '已连接 GitHub · 团队共享';
      el.syncMeta.textContent = config.owner + '/' + config.repo;
      el.syncAction.textContent = '设置';
    } else if (state === 'syncing') {
      el.syncLabel.textContent = '正在同步到 GitHub…';
      el.syncMeta.textContent = '';
      el.syncAction.textContent = '';
    } else if (state === 'error') {
      el.syncLabel.textContent = '同步异常 · 数据仍保存在本机';
      el.syncMeta.textContent = detail || '';
      el.syncAction.textContent = '检查设置';
    } else {
      el.syncLabel.textContent = '本地模式 · 数据只保存在这台设备';
      el.syncMeta.textContent = '';
      el.syncAction.textContent = '连接 GitHub';
    }
  }

  /* ---------------- Rendering ---------------- */
  function buildFilters() {
    const counts = (field) => {
      const m = {};
      items.forEach((it) => {
        const v = it[field];
        (Array.isArray(v) ? v : [v]).forEach((x) => { if (x) m[x] = (m[x] || 0) + 1; });
      });
      return m;
    };
    const renderList = (host, values, field, countsMap) => {
      host.innerHTML = '<button class="filter-item" data-field="' + field + '" data-value="" aria-pressed="' + (filters[field] === '' ) + '"><span>全部</span></button>' +
        values.map((v) => '<button class="filter-item" data-field="' + field + '" data-value="' + escapeHtml(v) + '" aria-pressed="' + (filters[field] === v) + '"><span>' + escapeHtml(v) + '</span><span class="filter-count">' + (countsMap[v] || 0) + '</span></button>').join('');
    };
    renderList(el.filterPlatform, PLATFORMS, 'platform', counts('platform'));
    renderList(el.filterType, TYPES, 'type', counts('type'));
    renderList(el.filterTool, TOOLS, 'tool', counts('tools'));

    const tagCount = counts('tags');
    const tags = Object.keys(tagCount).sort((a, b) => tagCount[b] - tagCount[a]);
    el.filterTags.innerHTML = tags.map((v) => '<button class="filter-item" data-field="tag" data-value="' + escapeHtml(v) + '" aria-pressed="' + (filters.tag === v) + '">' + escapeHtml(v) + '</button>').join('');
  }

  function getFiltered() {
    let list = items.filter((it) => {
      if (filters.favOnly && !personal.favs.includes(it.id)) return false;
      if (filters.platform && !(it.platform || []).includes(filters.platform)) return false;
      if (filters.type && !(it.type || []).includes(filters.type)) return false;
      if (filters.tool && !(it.tools || []).includes(filters.tool)) return false;
      if (filters.tag && !(it.tags || []).includes(filters.tag)) return false;
      if (filters.query) {
        const q = filters.query.toLowerCase();
        const hay = [it.title, it.prompt, it.note || '', (it.tags || []).join(' '), (it.platform || []).join(' '), (it.type || []).join(' ')].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const s = filters.sort;
    list.sort((a, b) => {
      if (s === 'title') return (a.title || '').localeCompare(b.title || '', 'zh-CN');
      if (s === 'uses') return (personal.uses[b.id] || 0) - (personal.uses[a.id] || 0);
      if (s === 'created') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
    });
    return list;
  }

  function renderActiveFilters() {
    const chips = [];
    [['platform', '平台'], ['type', '类型'], ['tool', '工具'], ['tag', '标签']].forEach(([k, label]) => {
      if (filters[k]) chips.push('<span class="chip-removable">' + label + '：' + escapeHtml(filters[k]) + '<button data-clear-field="' + k + '" aria-label="移除">×</button></span>');
    });
    if (filters.favOnly) chips.push('<span class="chip-removable">只看收藏<button data-clear-field="favOnly" aria-label="移除">×</button></span>');
    if (filters.query) chips.push('<span class="chip-removable">搜索：' + escapeHtml(filters.query) + '<button data-clear-field="query" aria-label="移除">×</button></span>');
    el.activeFilters.innerHTML = chips.join('');
    el.activeFilters.hidden = chips.length === 0;
  }

  function render() {
    buildFilters();
    renderActiveFilters();
    const list = getFiltered();
    el.countBadge.textContent = list.length;
    el.cards.innerHTML = list.map((it, i) => cardHTML(it, i)).join('');
    const isEmpty = list.length === 0;
    el.emptyState.hidden = !isEmpty;
    el.cards.hidden = isEmpty;
    if (isEmpty) {
      el.emptyText.textContent = items.length === 0
        ? '还没有提示词。点「存下第一条」开始积累。'
        : '没有符合条件的提示词。换个关键词或清除筛选试试。';
      $('#emptyNewBtn').hidden = items.length !== 0;
    }
    el.contentSub.textContent = isConnected()
      ? '团队共享 · 点击卡片查看完整内容'
      : '按更新时间排序 · 点击卡片查看完整内容';
  }

  function cardHTML(it, i) {
    const fav = personal.favs.includes(it.id);
    const tags = [
      (it.platform || []).map((x) => '<span class="tag tag-platform">' + escapeHtml(x) + '</span>').join(''),
      (it.type || []).map((x) => '<span class="tag">' + escapeHtml(x) + '</span>').join(''),
      (it.tools || []).map((x) => '<span class="tag tag-tool">' + escapeHtml(x) + '</span>').join(''),
      (it.tags || []).map((x) => '<span class="tag">' + escapeHtml(x) + '</span>').join('')
    ].join('');
    return '<article class="card" data-id="' + escapeHtml(it.id) + '" tabindex="0" role="button" aria-label="查看 ' + escapeHtml(it.title) + '" style="animation-delay:' + Math.min(i * 18, 240) + 'ms">' +
      '<div class="card-top">' +
        '<span class="card-index">NO. ' + String(i + 1).padStart(2, '0') + '</span>' +
        '<div class="card-actions">' +
          '<button class="mini-btn' + (fav ? ' is-fav' : '') + '" data-act="fav" title="' + (fav ? '取消收藏' : '收藏') + '" aria-label="' + (fav ? '取消收藏' : '收藏') + '">' +
            '<svg viewBox="0 0 20 20" fill="none"><path d="m10 2.5 2.3 4.7 5.2.8-3.8 3.7.9 5.2-4.6-2.4-4.6 2.4.9-5.2-3.8-3.7 5.2-.8L10 2.5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></button>' +
          '<button class="mini-btn" data-act="copy" title="直接复制" aria-label="直接复制">' +
            '<svg viewBox="0 0 20 20" fill="none"><rect x="7" y="7" width="10" height="10" rx="1.5" stroke="currentColor" stroke-width="1.4"/><path d="M13 7V5a1.5 1.5 0 0 0-1.5-1.5h-7A1.5 1.5 0 0 0 3 5v7A1.5 1.5 0 0 0 4.5 13.5H7" stroke="currentColor" stroke-width="1.4"/></svg></button>' +
        '</div>' +
      '</div>' +
      '<h3 class="card-title">' + escapeHtml(it.title) + '</h3>' +
      '<p class="card-preview">' + highlightVars(it.prompt || '') + '</p>' +
      '<div class="card-tags">' + tags + '</div>' +
      '<div class="card-foot">' +
        '<span class="card-author"><span class="avatar">' + escapeHtml(initials(it.author)) + '</span>' + escapeHtml(it.author || '匿名') + '</span>' +
        '<span>' + formatDate(it.updatedAt || it.createdAt) + '</span>' +
        '<span class="card-uses">' + (personal.uses[it.id] || 0) + ' 次使用</span>' +
      '</div>' +
    '</article>';
  }

  /* ---------------- Drawer ---------------- */
  function openDrawer() { el.drawer.hidden = false; el.drawerOverlay.hidden = false; document.body.style.overflow = 'hidden'; }
  function closeDrawer() { el.drawer.hidden = true; el.drawerOverlay.hidden = true; document.body.style.overflow = ''; editingId = null; currentDetailId = null; }

  function showDetail(id) {
    const it = items.find((x) => x.id === id);
    if (!it) return;
    editingId = null;
    currentDetailId = id;
    el.drawerEyebrow.textContent = '提示词详情';
    el.drawerTitle.textContent = it.title;
    const vars = extractVars(it.prompt || '');
    el.drawerBody.innerHTML =
      '<div class="detail-meta">' +
        (it.platform || []).map((x) => '<span class="tag tag-platform">' + escapeHtml(x) + '</span>').join('') +
        (it.type || []).map((x) => '<span class="tag">' + escapeHtml(x) + '</span>').join('') +
        (it.tools || []).map((x) => '<span class="tag tag-tool">' + escapeHtml(x) + '</span>').join('') +
        (it.tags || []).map((x) => '<span class="tag">' + escapeHtml(x) + '</span>').join('') +
      '</div>' +
      (vars.length ? '<div class="detail-hint"><svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.3"/><path d="M8 7v4m0-6v.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><span>含 ' + vars.length + ' 个变量（' + vars.map(escapeHtml).join('、') + '）。点「填变量并复制」可生成最终提示词。</span></div>' : '') +
      '<p class="detail-section-label">提示词正文</p>' +
      '<pre class="prompt-block">' + highlightVars(it.prompt || '') + '</pre>' +
      (it.note ? '<p class="detail-section-label">使用笔记</p><div class="detail-note">' + escapeHtml(it.note) + '</div>' : '') +
      '<dl class="detail-info-grid">' +
        '<div class="detail-info-item"><dt>作者</dt><dd>' + escapeHtml(it.author || '匿名') + '</dd></div>' +
        '<div class="detail-info-item"><dt>更新于</dt><dd>' + formatDate(it.updatedAt || it.createdAt) + '</dd></div>' +
      '</dl>';
    el.drawerFoot.innerHTML =
      '<button class="btn btn-danger" data-drawer-act="delete">删除</button>' +
      '<button class="btn btn-ghost" data-drawer-act="edit">编辑</button>' +
      '<button class="btn btn-primary" data-drawer-act="copy">' + (vars.length ? '填变量并复制' : '一键复制') + '</button>';
    el.drawerBody.dataset.detailId = id;
    openDrawer();
  }

  function multiSelectHTML(name, values, selected) {
    return values.map((v) =>
      '<label class="check-chip"><input type="checkbox" name="' + name + '" value="' + escapeHtml(v) + '"' + ((selected || []).includes(v) ? ' checked' : '') + '><span>' + escapeHtml(v) + '</span></label>'
    ).join('');
  }

  function showForm(id) {
    const it = id ? items.find((x) => x.id === id) : null;
    editingId = it ? it.id : null;
    el.drawerEyebrow.textContent = it ? '编辑提示词' : '新增提示词';
    el.drawerTitle.textContent = it ? '编辑' : '存一条新提示词';
    el.drawerBody.innerHTML =
      '<div class="form-grid">' +
        '<label class="field field-full"><span class="field-label">标题 <em>title</em></span><input class="input" id="fTitle" placeholder="例：服装口播 · 亲切导购" value="' + escapeHtml(it ? it.title : '') + '"></label>' +
        '<label class="field field-full"><span class="field-label">提示词正文 <em>prompt</em></span><textarea class="textarea" id="fPrompt" placeholder="描述画面、镜头、光线、构图… 用 {{变量名}} 标记每次要改的地方">' + escapeHtml(it ? it.prompt : '') + '</textarea></label>' +
        '<div class="var-tip">小技巧：用 <code>{{产品}}</code>、<code>{{场景}}</code> 这样的占位符做模板，用的时候填参数直接生成最终提示词，不用每次改全文。</div>' +
        '<div class="form-section-title">分类</div>' +
        '<div class="field"><span class="field-label">应用平台</span><div class="check-group">' + multiSelectHTML('platform', PLATFORMS, it ? it.platform : []) + '</div></div>' +
        '<div class="field"><span class="field-label">视频类型</span><div class="check-group">' + multiSelectHTML('type', TYPES, it ? it.type : []) + '</div></div>' +
        '<div class="field"><span class="field-label">生成工具</span><div class="check-group">' + multiSelectHTML('tools', TOOLS, it ? it.tools : []) + '</div></div>' +
        '<label class="field"><span class="field-label">标签 <em>用逗号分隔</em></span><input class="input" id="fTags" placeholder="服装, 带货, 人像" value="' + escapeHtml(it ? (it.tags || []).join(', ') : '') + '"></label>' +
        '<label class="field field-full"><span class="field-label">使用笔记 <em>可选</em></span><textarea class="input" id="fNote" style="min-height:72px;resize:vertical" placeholder="记录踩坑、调参经验、适用条件…">' + escapeHtml(it ? it.note || '' : '') + '</textarea></label>' +
        '<label class="field field-full"><span class="field-label">署名 <em>author</em></span><input class="input" id="fAuthor" placeholder="你的名字，团队里方便认领" value="' + escapeHtml(it ? it.author : (loadJSON(PERSONAL_KEY, {}).author || '')) + '"></label>' +
      '</div>';
    el.drawerFoot.innerHTML =
      '<button class="btn btn-ghost" data-drawer-act="cancel">取消</button>' +
      '<button class="btn btn-primary" data-drawer-act="save">' + (it ? '保存修改' : '保存并同步') + '</button>';
    openDrawer();
    setTimeout(() => $('#fTitle').focus(), 120);
  }

  function collectForm() {
    const title = $('#fTitle').value.trim();
    const prompt = $('#fPrompt').value.trim();
    if (!title || !prompt) { toast('标题和提示词正文不能为空', 'err'); return null; }
    const checked = (name) => Array.from(document.querySelectorAll('input[name="' + name + '"]:checked')).map((x) => x.value);
    const author = $('#fAuthor').value.trim() || '匿名';
    personal.author = author;
    saveJSON(PERSONAL_KEY, personal);
    return {
      title, prompt,
      platform: checked('platform'), type: checked('type'), tools: checked('tools'),
      tags: $('#fTags').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
      note: $('#fNote').value.trim(),
      author
    };
  }

  function saveForm() {
    const data = collectForm();
    if (!data) return;
    const now = new Date().toISOString();
    if (editingId) {
      const idx = items.findIndex((x) => x.id === editingId);
      if (idx >= 0) items[idx] = { ...items[idx], ...data, updatedAt: now, author: data.author };
      queueSave('edit: ' + data.title);
      toast('已保存修改');
    } else {
      items.unshift({ id: uid(), ...data, createdAt: now, updatedAt: now });
      queueSave('add: ' + data.title);
      toast('已保存，正在同步');
    }
    closeDrawer();
  }

  function deleteItem(id) {
    const it = items.find((x) => x.id === id);
    if (!it) return;
    if (!confirm('确定删除「' + it.title + '」？团队里所有人都会看到删除。')) return;
    items = items.filter((x) => x.id !== id);
    personal.favs = personal.favs.filter((x) => x !== id);
    delete personal.uses[id];
    saveJSON(PERSONAL_KEY, personal);
    queueSave('delete: ' + it.title);
    closeDrawer();
    toast('已删除');
  }

  /* ---------------- Variable modal ---------------- */
  function openVarModal(id) {
    const it = items.find((x) => x.id === id);
    if (!it) return;
    varTarget = it;
    const vars = extractVars(it.prompt || '');
    if (!vars.length) { directCopy(it); return; }
    el.varBody.innerHTML =
      vars.map((v) => '<div class="var-field"><label for="vf-' + escapeHtml(v) + '">' + escapeHtml(v) + '</label><input class="input" id="vf-' + escapeHtml(v) + '" data-var="' + escapeHtml(v) + '" placeholder="输入本次的' + escapeHtml(v) + '"></div>').join('') +
      '<div class="var-preview-label">实时预览</div>' +
      '<div class="var-preview" id="varPreview">' + highlightVars(it.prompt || '') + '</div>';
    el.varOverlay.hidden = false; el.varModal.hidden = false;
    document.body.style.overflow = 'hidden';
    updateVarPreview();
    setTimeout(() => { const first = el.varBody.querySelector('input'); if (first) first.focus(); }, 100);
  }
  function closeVarModal() {
    el.varOverlay.hidden = true; el.varModal.hidden = true;
    document.body.style.overflow = ''; varTarget = null;
  }
  function updateVarPreview() {
    if (!varTarget) return;
    let text = varTarget.prompt || '';
    el.varBody.querySelectorAll('input[data-var]').forEach((inp) => {
      const v = inp.dataset.var;
      const val = inp.value.trim() || '{{' + v + '}}';
      text = text.replace(new RegExp('\\{\\{' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\}\\}', 'g'), val);
    });
    $('#varPreview').innerHTML = escapeHtml(text).replace(/\{\{([^}]+)\}\}/g, '<span class="var">{{$1}}</span>');
  }
  function buildVarText() {
    let text = varTarget.prompt || '';
    const missing = [];
    el.varBody.querySelectorAll('input[data-var]').forEach((inp) => {
      const v = inp.dataset.var;
      const val = inp.value.trim();
      if (!val) { missing.push(v); return; }
      text = text.replace(new RegExp('\\{\\{' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\}\\}', 'g'), val);
    });
    if (missing.length) { toast('还有 ' + missing.length + ' 个变量没填', 'err'); return null; }
    return text;
  }
  async function directCopy(it) {
    const ok = await copyText(it.prompt || '');
    if (ok) { personal.uses[it.id] = (personal.uses[it.id] || 0) + 1; saveJSON(PERSONAL_KEY, personal); render(); toast('已复制到剪贴板'); }
    else toast('复制失败，请手动选择文本', 'err');
  }

  /* ---------------- Setup modal ---------------- */
  function openSetup() {
    $('#cfgOwner').value = config.owner || '';
    $('#cfgRepo').value = config.repo || '';
    $('#cfgBranch').value = config.branch || 'main';
    $('#cfgToken').value = config.token || '';
    el.setupNote.hidden = true;
    el.setupOverlay.hidden = false; el.setupModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeSetup() {
    el.setupOverlay.hidden = true;
    el.setupModal.hidden = true;
    document.body.style.overflow = '';
  }
  function readConfig() {
    return {
      owner: $('#cfgOwner').value.trim(),
      repo: $('#cfgRepo').value.trim(),
      branch: $('#cfgBranch').value.trim() || 'main',
      token: $('#cfgToken').value.trim()
    };
  }
  async function testConnection() {
    const c = readConfig();
    if (!c.owner || !c.repo || !c.token) {
      el.setupNote.hidden = false; el.setupNote.dataset.kind = 'err';
      el.setupNote.textContent = '请填写 owner、仓库名和 token。';
      return;
    }
    const prev = config; config = c;
    setSync('syncing');
    try {
      await githubFetch();
      el.setupNote.hidden = false; el.setupNote.dataset.kind = 'ok';
      el.setupNote.textContent = '连接成功，可以读取仓库。点「保存并同步」完成配置。';
    } catch (e) {
      el.setupNote.hidden = false; el.setupNote.dataset.kind = 'err';
      el.setupNote.textContent = e.message + '（检查 owner/repo 是否正确、token 是否授权了该仓库的 Contents 读写权限）';
      config = prev;
      setSync(syncState === 'syncing' ? 'error' : syncState, e.message);
    }
  }
  async function saveSetup() {
    const c = readConfig();
    if (!c.owner || !c.repo || !c.token) {
      el.setupNote.hidden = false; el.setupNote.dataset.kind = 'err';
      el.setupNote.textContent = '请填写 owner、仓库名和 token。';
      return;
    }
    config = c; saveJSON(STORE_KEY, config);
    closeSetup();
    await loadData();
    render();
    toast(syncState === 'github' ? 'GitHub 已连接' : '配置已保存，但连接失败', syncState === 'github' ? 'ok' : 'err');
  }

  /* ---------------- Events ---------------- */
  el.searchInput.addEventListener('input', debounce((e) => { filters.query = e.target.value.trim(); render(); }, 160));
  el.sortSelect.addEventListener('change', (e) => { filters.sort = e.target.value; render(); });
  el.favOnly.addEventListener('change', (e) => { filters.favOnly = e.target.checked; render(); });

  document.addEventListener('click', (e) => {
    const filterItem = e.target.closest('.filter-item');
    if (filterItem) {
      const field = filterItem.dataset.field;
      const value = filterItem.dataset.value;
      filters[field] = (field === 'favOnly') ? !filters.favOnly : (filters[field] === value ? '' : value);
      if (field === 'tag') filters.tag = filters.tag === value ? '' : value;
      render();
      return;
    }
    const clearField = e.target.closest('[data-clear-field]');
    if (clearField) {
      const f = clearField.dataset.clearField;
      if (f === 'favOnly') { filters.favOnly = false; el.favOnly.checked = false; }
      else if (f === 'query') { filters.query = ''; el.searchInput.value = ''; }
      else filters[f] = '';
      render();
      return;
    }
    if (e.target.closest('#clearFilters')) {
      filters = { platform: '', type: '', tool: '', tag: '', favOnly: false, query: filters.query, sort: filters.sort };
      el.favOnly.checked = false; render(); return;
    }
    if (e.target.closest('#syncAction')) { openSetup(); return; }
    if (e.target.closest('#settingsBtn')) { openSetup(); return; }
    if (e.target.closest('#newBtn') || e.target.closest('#emptyNewBtn')) { showForm(); return; }

    const mini = e.target.closest('.mini-btn');
    if (mini) {
      e.stopPropagation();
      const card = mini.closest('.card'); const id = card.dataset.id;
      if (mini.dataset.act === 'fav') {
        const idx = personal.favs.indexOf(id);
        if (idx >= 0) personal.favs.splice(idx, 1); else personal.favs.push(id);
        saveJSON(PERSONAL_KEY, personal); render();
      } else if (mini.dataset.act === 'copy') {
        const it = items.find((x) => x.id === id);
        if (it) openVarModal(id);
      }
      return;
    }

    const drawerAct = e.target.closest('[data-drawer-act]');
    if (drawerAct) {
      const act = drawerAct.dataset.drawerAct;
      const id = editingId || currentDetailId || el.drawerBody.dataset.detailId;
      if (act === 'cancel') closeDrawer();
      else if (act === 'save') saveForm();
      else if (act === 'edit') showForm(id);
      else if (act === 'delete') deleteItem(id);
      else if (act === 'copy') openVarModal(id);
      return;
    }

    const card = e.target.closest('.card');
    if (card && !drawerAct) { showDetail(card.dataset.id); return; }
  });

  el.cards.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('card')) {
      e.preventDefault(); showDetail(e.target.dataset.id);
    }
  });

  el.drawerOverlay.addEventListener('click', closeDrawer);
  $('#drawerClose').addEventListener('click', closeDrawer);
  el.varOverlay.addEventListener('click', closeVarModal);
  $('#varClose').addEventListener('click', closeVarModal);
  $('#varCancel').addEventListener('click', closeVarModal);
  el.varCopy.addEventListener('click', async () => {
    const text = buildVarText(); if (!text) return;
    const ok = await copyText(text);
    if (ok) {
      personal.uses[varTarget.id] = (personal.uses[varTarget.id] || 0) + 1;
      saveJSON(PERSONAL_KEY, personal);
      closeVarModal(); render(); toast('已生成并复制');
    } else toast('复制失败，请手动选择文本', 'err');
  });
  el.varBody.addEventListener('input', updateVarPreview);

  el.setupOverlay.addEventListener('click', closeSetup);
  $('#setupClose').addEventListener('click', closeSetup);
  $('#setupTest').addEventListener('click', testConnection);
  $('#setupSave').addEventListener('click', saveSetup);

  $('#themeBtn').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem(THEME_KEY, next);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!el.varModal.hidden) closeVarModal();
      else if (!el.setupModal.hidden) closeSetup();
      else if (!el.drawer.hidden) closeDrawer();
    }
    if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
      e.preventDefault(); el.searchInput.focus();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 's' && !el.drawer.hidden) {
      e.preventDefault(); saveForm();
    }
  });

  /* ---------------- Init ---------------- */
  async function init() {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme) document.documentElement.dataset.theme = savedTheme;
    else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.dataset.theme = 'dark';
    await loadData();
    render();
  }
  init();
})();
