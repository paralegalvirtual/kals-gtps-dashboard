'use strict';

/* ================= Menu (struktur sama seperti dashboard contoh) ================= */
const MENU = [
  { group: 'General', items: [
    { id: 'home', title: 'Home', icon: '⌂' },
    { id: 'team', title: 'Team Members', icon: '◉' },
    { id: 'marketplace', title: 'Marketplace', icon: '▣' },
    { id: 'statistics', title: 'Statistics', icon: '▦' },
    { id: 'console', title: 'Console', icon: '>_' },
    { id: 'action-logs', title: 'Action Logs', icon: '☰' },
    { id: 'logs', title: 'Logs', icon: '≡', badge: 'Live' },
    { id: 'import-logs', title: 'Import Log BETESTERS', icon: '⇩' },
  ]},
  { group: 'Premium', items: [
    { id: 'server-addons', title: 'Server Addons', icon: '+' },
    { id: 'upgrade-tier', title: 'Upgrade Tier', icon: '▲' },
  ]},
  { group: 'Databases', items: [
    { id: 'player-database', title: 'Player Database', icon: '◎' },
    { id: 'world-manager', title: 'World Manager', icon: '▤' },
    { id: 'shop-manager', title: 'Shop Manager', icon: '▭' },
    { id: 'file-manager', title: 'File Manager', icon: '▥' },
  ]},
  { group: 'Roles & Security', items: [
    { id: 'role-manager', title: 'Role Manager', icon: '♜' },
    { id: 'title-manager', title: 'Title Manager', icon: 'T' },
    { id: 'custom-items', title: 'Custom Items', icon: '✦' },
  ]},
  { group: 'Resource Manager', items: [
    { id: 'item-manager', title: 'Item Manager', icon: '▣' },
    { id: 'item-effects', title: 'Item Effects', icon: '✧' },
    { id: 'weather-manager', title: 'Weather Manager', icon: '☁' },
    { id: 'machine-capacities', title: 'Machine Capacities', icon: '⚙' },
  ]},
  { group: 'Settings', items: [
    { id: 'feature-manager', title: 'Feature Manager', icon: '⚡' },
    { id: 'configuration', title: 'Configuration', icon: '☰' },
  ]},
  { group: 'Development', items: [
    { id: 'lua-scripts', title: 'Lua Scripts', icon: '{ }' },
    { id: 'blueprints', title: 'Blueprints', icon: '▧' },
    { id: 'lua-performance', title: 'Lua Performance', icon: '~' },
    { id: 'recipes', title: 'Recipes', icon: '≣' },
    { id: 'combiner', title: 'Combiner', icon: '+' },
    { id: 'provider', title: 'Provider', icon: '◈' },
    { id: 'consumable', title: 'Consumable', icon: '●' },
    { id: 'geiger', title: 'Geiger', icon: '☢' },
    { id: 'combustion', title: 'Combustion', icon: '♨' },
    { id: 'surgery', title: 'Surgery', icon: '✚' },
    { id: 'startopia', title: 'Startopia', icon: '★' },
    { id: 'crime', title: 'Crime', icon: '⚠' },
  ]},
  { group: 'Extra Stuff', items: [
    { id: 'grow-clash', title: 'Grow Clash', icon: '⚔' },
    { id: 'discord-bot', title: 'Discord Bot', icon: '◉' },
    { id: 'redeem-codes', title: 'Redeem Codes', icon: '⌗' },
    { id: 'server-templates', title: 'Server Templates', icon: '▦' },
  ]},
  { group: 'Update', items: [
    { id: 'update', title: 'Update', icon: '↑' },
  ]},
  { group: 'Tutorials', items: [
    { id: 'how-to-play', title: 'How-to-play', icon: '?' },
  ]},
  { group: 'Miscellaneous', items: [
    { id: 'misc-discord', title: 'Join Discord', icon: '◉' },
    { id: 'misc-leave', title: 'Leave', icon: '⎋' },
  ]},
];

const ALL_ITEMS = MENU.flatMap((g) => g.items);
const ITEM_BY_ID = Object.fromEntries(ALL_ITEMS.map((i) => [i.id, i]));

const TYPE_LABELS = {
  growid: 'GrowID Created',
  enter_world: 'Entered World',
  login: 'Login',
  leave_world: 'Left World',
  logout: 'Logout',
  chat: 'Chat',
  other: 'Other',
};
const TYPE_BADGE = {
  growid: 'badge-green',
  enter_world: 'badge-cyan',
  login: 'badge-purple',
  leave_world: 'badge-amber',
  logout: 'badge-amber',
  chat: 'badge-pink',
  other: '',
};

/* ================= Helpers ================= */
function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function loadLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function saveLS(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

let toastTimer = null;
function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

async function api(pathName, options) {
  const res = await fetch(pathName, options);
  if (res.status === 401) {
    window.location.href = '/login.html';
    throw new Error('Unauthorized');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || ('HTTP ' + res.status));
  }
  return data;
}

function pageHead(title, subtitle) {
  return `<div class="page-head"><h1>${esc(title)}</h1><p>${subtitle}</p></div>`;
}

function loadingHtml() {
  return `<div class="card empty"><div class="empty-icon">◌</div><strong>Memuat data server…</strong>Satu momen ya, dashboard sedang membaca log Kal's.</div>`;
}

function errorHtml(err) {
  return `<div class="notice">Gagal memuat data: ${esc(err.message)}. Pastikan server dashboard sedang berjalan.</div>`;
}

function logSourceNotice(sourceText) {
  if (!sourceText) return '';
  return `<div class="notice mb">Belum ada log masuk. File yang dicek server: <code>${esc(sourceText)}</code>. Server Kal's di panel <strong>BETESTERS</strong> — masukkan log-nya lewat menu <a href="#/import-logs"><strong>Import Log BETESTERS</strong></a>, atau lewat forwarder dari PC yang menjalankan game server.</div>`;
}

/* ================= Sidebar ================= */
function renderMenu(activeId) {
  const menu = document.getElementById('menu');
  menu.innerHTML = MENU.map((group) => `
    <div class="menu-group-title">${esc(group.group)}</div>
    ${group.items.map((item) => `
      <a class="nav-item ${item.id === activeId ? 'active' : ''}" href="#/${item.id}" data-route="${item.id}">
        <span class="nav-ic">${esc(item.icon)}</span>
        <span>${esc(item.title)}</span>
        ${item.badge ? `<span class="badge badge-green nav-badge">${esc(item.badge)}</span>` : ''}
      </a>`).join('')}
  `).join('');
}

/* ================= Home ================= */
async function pageHome() {
  try {
    const s = (await api('/api/stats')).stats;
    const recent = (await api('/api/logs?limit=5')).logs;
    return `
      ${pageHead('Home', 'Selamat datang di dashboard <strong>Kal\'s GTPS</strong> — pantau server kamu: pemain dari log, GrowID baru, dan aktivitas world secara real-time, dari mana saja.')}
      ${logSourceNotice(s.logFileExists ? '' : s.logFile)}
      <div class="grid grid-4 mb">
        <div class="card stat-card"><div class="stat-label">Total Log</div><div class="stat-value">${s.totalLogs}</div><div class="stat-sub">termasuk log dari forwarder PC</div></div>
        <div class="card stat-card"><div class="stat-label">Pemain Unik</div><div class="stat-value">${s.uniquePlayers}</div><div class="stat-sub">terdeteksi dari log</div></div>
        <div class="card stat-card"><div class="stat-label">GrowID Baru</div><div class="stat-value">${s.growidCreated}</div><div class="stat-sub">pendaftaran pemain baru</div></div>
        <div class="card stat-card"><div class="stat-label">Masuk World</div><div class="stat-value">${s.worldEntries}</div><div class="stat-sub">${s.uniqueWorlds} world berbeda</div></div>
      </div>
      <div class="grid grid-2">
        <div class="card">
          <h3>Aktivitas Terakhir</h3>
          ${recent.length ? recent.map((l) => `
            <div class="list-row">
              <span class="badge ${TYPE_BADGE[l.type] || ''}">${esc(l.typeLabel)}</span>
              <div class="grow"><strong>${esc(l.player || 'Server')}</strong><small class="mono">${esc(l.timestamp || '')}</small></div>
              <a class="btn btn-sm" href="#/logs">Logs</a>
            </div>`).join('') : '<p>Belum ada log. Pastikan forwarder di PC kamu sudah berjalan dan server game sedang online.</p>'}
        </div>
        <div class="stack">
          <div class="card">
            <h3>Fitur Kal's</h3>
            <div class="chips">
              <span class="chip">Trading</span><span class="chip">Lock Baru</span>
              <span class="chip">Custom Item</span><span class="chip">Roles Baru</span>
              <span class="chip">Giveaway @Mods</span>
            </div>
            <p class="mt">Kelola fitur-fiturnya di <a href="#/feature-manager"><strong>Feature Manager</strong></a> dan role-nya di <a href="#/role-manager"><strong>Role Manager</strong></a>.</p>
          </div>
          <div class="card">
            <h3>Status Server</h3>
            <div class="list-row"><span class="status-dot online"></span><div class="grow"><strong>Dashboard API</strong><small>Terhubung — ${esc(location.host)}</small></div><span class="badge badge-green">Online</span></div>
            <div class="list-row"><span class="status-dot ${s.logFileExists ? 'online' : ''}"></span><div class="grow"><strong>Sumber Log</strong><small>Import BETESTERS + forwarder + log lokal bila ada</small></div><span class="badge ${s.logFileExists ? 'badge-green' : 'badge-amber'}">${s.logFileExists ? 'Aktif' : 'Menunggu'}</span></div>
            <div class="list-row"><span class="status-dot"></span><div class="grow"><strong>Terakhir terlihat</strong><small>${esc(s.lastLog || '-')}</small></div></div>
            <div class="toolbar mt">
              <a class="btn btn-primary" href="#/logs">Buka Logs</a>
              <a class="btn" href="#/player-database">Player Database</a>
              <a class="btn" href="#/console">Console</a>
            </div>
          </div>
        </div>
      </div>`;
  } catch (err) {
    return pageHead('Home', 'Ringkasan server Kal\'s.') + errorHtml(err);
  }
}

/* ================= Logs ================= */
let pageTimer = null;
let expandedLogIndex = null;

function logDetailRow(log, colspan) {
  const rows = [
    ['Timestamp', log.timestamp || '-'],
    ['Player', log.player ? `${log.player} (ID ${log.playerId})` : '-'],
    ['World', log.world ? `${log.world} (ID ${log.worldId})` : '-'],
    ['Tipe', log.typeLabel],
    ['Email', log.email || '-'],
    ['IP', log.ip || '-'],
    ['RID', log.rid || '-'],
  ];
  return `<tr class="log-detail"><td colspan="${colspan}">
    <dl class="detail-grid">
      ${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd class="mono">${esc(v)}</dd></div>`).join('')}
    </dl>
    <div class="mono mt" style="color:var(--muted); word-break:break-word;">${esc(log.raw)}</div>
  </td></tr>`;
}

async function renderLogsTable() {
  const tbody = document.getElementById('logRows');
  const countEl = document.getElementById('logCount');
  if (!tbody) return;
  const q = document.getElementById('logSearch').value.trim();
  const type = document.getElementById('logType').value;
  try {
    const data = await api(`/api/logs?limit=500&type=${encodeURIComponent(type)}&q=${encodeURIComponent(q)}`);
    if (countEl) countEl.textContent = `${data.total} log`;
    if (!data.logs.length) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty"><div class="empty-icon">◎</div><strong>Tidak ada log yang cocok</strong>Belum ada log masuk dari forwarder, atau kata kunci/filter tidak ditemukan.</div></td></tr>`;
      return;
    }
    tbody.innerHTML = data.logs.map((log) => {
      const expanded = expandedLogIndex === log.index;
      const main = `<tr>
        <td class="log-time mono">${esc(log.timestamp || '-')}</td>
        <td>${log.player ? `<strong>${esc(log.player)}</strong> <span class="badge">ID ${esc(log.playerId)}</span>` : '<span style="color:var(--faint)">—</span>'}</td>
        <td><span class="badge ${TYPE_BADGE[log.type] || ''}">${esc(log.typeLabel)}</span></td>
        <td>${log.world ? `${esc(log.world)} <span class="badge">ID ${esc(log.worldId)}</span>` : '<span style="color:var(--faint)">—</span>'}</td>
        <td class="mono log-raw">${esc(log.raw)}</td>
        <td style="white-space:nowrap">
          <button class="btn btn-sm" type="button" data-copy="${esc(log.raw)}">Salin</button>
          <button class="btn btn-sm" type="button" data-expand="${log.index}">${expanded ? 'Tutup' : 'Detail'}</button>
        </td>
      </tr>`;
      return main + (expanded ? logDetailRow(log, 6) : '');
    }).join('');
    tbody.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(btn.getAttribute('data-copy')); toast('Baris log disalin'); }
        catch { toast('Gagal menyalin log'); }
      });
    });
    tbody.querySelectorAll('[data-expand]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-expand'));
        expandedLogIndex = expandedLogIndex === idx ? null : idx;
        renderLogsTable();
      });
    });
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty"><strong>Gagal memuat log</strong>${esc(err.message)}</div></td></tr>`;
  }
}

async function pageLogs() {
  return `
    ${pageHead('Logs', 'These logs are directly from your server, monitor what your players do, new players registering and much more. Sumber log Kal\'s: panel BETESTERS (menu Import Log BETESTERS) dan forwarder PC.')}
    <div class="card">
      <div class="toolbar mb">
        <div class="grow"><input id="logSearch" class="input" type="search" placeholder="Search logs…" autocomplete="off" /></div>
        <select id="logType" class="select" style="width:auto; min-width:180px">
          <option value="all">Semua tipe</option>
          <option value="growid">GrowID Created</option>
          <option value="enter_world">Entered World</option>
          <option value="login">Login</option>
          <option value="leave_world">Left World</option>
          <option value="logout">Logout</option>
          <option value="chat">Chat</option>
          <option value="other">Other</option>
        </select>
        <label class="check-inline"><input type="checkbox" id="logAuto" checked /> Auto-refresh</label>
        <button class="btn" id="logRefresh" type="button">↻ Refresh</button>
        <a class="btn btn-primary" href="#/import-logs">⇩ Import dari BETESTERS</a>
        <span class="badge badge-cyan" id="logCount">…</span>
      </div>
      <div class="table-wrap" style="border:0; background:transparent">
        <table class="table">
          <thead><tr><th>Waktu</th><th>Player</th><th>Tipe</th><th>World</th><th>Log</th><th></th></tr></thead>
          <tbody id="logRows"><tr><td colspan="6"><div class="empty"><strong>Memuat log…</strong></div></td></tr></tbody>
        </table>
      </div>
    </div>`;
}

function bindLogs() {
  const search = document.getElementById('logSearch');
  const type = document.getElementById('logType');
  const auto = document.getElementById('logAuto');
  let debounce = null;
  search.addEventListener('input', () => { clearTimeout(debounce); debounce = setTimeout(renderLogsTable, 280); });
  type.addEventListener('change', renderLogsTable);
  document.getElementById('logRefresh').addEventListener('click', renderLogsTable);
  auto.addEventListener('change', () => {
    clearInterval(pageTimer);
    if (auto.checked) pageTimer = setInterval(renderLogsTable, 3000);
  });
  pageTimer = setInterval(renderLogsTable, 3000);
  renderLogsTable();
}

/* ================= Action Logs ================= */
async function pageActionLogs() {
  try {
    const data = await api('/api/logs?limit=500');
    const actions = data.logs.filter((l) => l.type !== 'other' && l.type !== 'chat');
    return `
      ${pageHead('Action Logs', 'Semua aksi pemain yang tercatat di server Kal\'s: login, masuk world, keluar world, dan pendaftaran GrowID baru.')}
      <div class="card">
        ${actions.length ? actions.map((l) => `
          <div class="list-row">
            <span class="badge ${TYPE_BADGE[l.type] || ''}">${esc(l.typeLabel)}</span>
            <div class="grow"><strong>${esc(l.player || 'Server')}${l.world ? ' — ' + esc(l.world) : ''}</strong><small class="mono">${esc(l.raw)}</small></div>
            <span class="log-time mono">${esc(l.timestamp || '')}</span>
          </div>`).join('') : '<div class="empty"><div class="empty-icon">☰</div><strong>Belum ada aksi tercatat</strong>Log aksi akan muncul setelah ada pemain yang beraktivitas di server.</div>'}
      </div>`;
  } catch (err) {
    return pageHead('Action Logs', 'Aksi pemain di server Kal\'s.') + errorHtml(err);
  }
}

/* ================= Statistics ================= */
async function pageStatistics() {
  try {
    const s = (await api('/api/stats')).stats;
    const maxType = Math.max(1, ...Object.values(s.perType));
    const maxHour = Math.max(1, ...s.perHour.map((h) => h.count));
    const barRow = (label, value, max) => `
      <div class="bar-row">
        <span class="bar-label">${esc(label)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.max(2, Math.round((value / max) * 100))}%"></div></div>
        <span class="bar-count">${value}</span>
      </div>`;
    return `
      ${pageHead('Statistics', 'Statistik aktivitas server Kal\'s yang dihitung langsung dari semua log yang masuk.')}
      ${logSourceNotice(s.logFileExists ? '' : s.logFile)}
      <div class="grid grid-4 mb">
        <div class="card stat-card"><div class="stat-label">Total Log</div><div class="stat-value">${s.totalLogs}</div><div class="stat-sub">${esc(s.firstLog || '-')} s/d ${esc(s.lastLog || '-')}</div></div>
        <div class="card stat-card"><div class="stat-label">Pemain Unik</div><div class="stat-value">${s.uniquePlayers}</div></div>
        <div class="card stat-card"><div class="stat-label">Login</div><div class="stat-value">${s.logins}</div></div>
        <div class="card stat-card"><div class="stat-label">GrowID Baru</div><div class="stat-value">${s.growidCreated}</div></div>
      </div>
      <div class="grid grid-2">
        <div class="card">
          <h3>Log per Tipe Aktivitas</h3>
          ${Object.keys(s.perType).length ? Object.entries(s.perType).map(([t, c]) => barRow(TYPE_LABELS[t] || t, c, maxType)).join('') : '<p>Belum ada data.</p>'}
          <h3 class="mt">Aktivitas per Jam</h3>
          ${s.perHour.length ? s.perHour.map((h) => barRow(h.hour, h.count, maxHour)).join('') : '<p>Belum ada data.</p>'}
        </div>
        <div class="stack">
          <div class="card">
            <h3>Top World</h3>
            ${s.topWorlds.length ? s.topWorlds.map((w) => `<div class="list-row"><div class="grow"><strong>${esc(w.world)}</strong><small>ID ${esc(w.worldId)} • ${w.uniquePlayers} pemain</small></div><span class="badge badge-cyan">${w.visits} kunjungan</span></div>`).join('') : '<p>Belum ada world yang tercatat.</p>'}
          </div>
          <div class="card">
            <h3>Pemain Paling Aktif</h3>
            ${s.topPlayers.length ? s.topPlayers.map((p) => `<div class="list-row"><div class="grow"><strong>${esc(p.player)}</strong><small>ID ${esc(p.playerId)} • terakhir ${esc(p.lastSeen || '-')}</small></div><span class="badge badge-purple">${p.totalEvents} event</span></div>`).join('') : '<p>Belum ada pemain tercatat.</p>'}
          </div>
        </div>
      </div>`;
  } catch (err) {
    return pageHead('Statistics', 'Statistik server Kal\'s.') + errorHtml(err);
  }
}

/* ================= Player Database & World Manager ================= */
let playersCache = [];

async function pagePlayerDatabase() {
  try {
    const data = await api('/api/players');
    playersCache = data.players;
    return `
      ${pageHead('Player Database', 'Semua pemain yang terdeteksi dari log server Kal\'s, lengkap dengan world yang dikunjungi dan aktivitas terakhirnya.')}
      ${logSourceNotice(data.logFileExists ? '' : data.logFile)}
      <div class="toolbar mb">
        <div class="grow"><input id="playerSearch" class="input" type="search" placeholder="Cari nama pemain atau ID…" /></div>
        <span class="badge badge-cyan">${playersCache.length} pemain</span>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>ID</th><th>Player</th><th>GrowID</th><th>Login</th><th>Masuk World</th><th>World yang Dikunjungi</th><th>Terakhir Terlihat</th></tr></thead>
          <tbody id="playerRows"></tbody>
        </table>
      </div>`;
  } catch (err) {
    return pageHead('Player Database', 'Database pemain Kal\'s.') + errorHtml(err);
  }
}

function renderPlayerRows() {
  const tbody = document.getElementById('playerRows');
  if (!tbody) return;
  const q = (document.getElementById('playerSearch').value || '').toLowerCase();
  const rows = playersCache.filter((p) => !q || p.player.toLowerCase().includes(q) || String(p.playerId).includes(q));
  tbody.innerHTML = rows.length ? rows.map((p) => `
    <tr>
      <td class="mono">${esc(p.playerId)}</td>
      <td><strong>${esc(p.player)}</strong></td>
      <td>${p.growidCreated ? '<span class="badge badge-green">Terdaftar</span>' : '<span class="badge">Belum</span>'}</td>
      <td>${p.logins}</td>
      <td>${p.worldEntries}</td>
      <td>${p.worlds.length ? p.worlds.map((w) => `<span class="chip" style="margin-right:4px">${esc(w)}</span>`).join('') : '-'}</td>
      <td class="mono log-time">${esc(p.lastSeen || '-')}</td>
    </tr>`).join('')
    : `<tr><td colspan="7"><div class="empty"><strong>Tidak ada pemain yang cocok</strong>Belum ada pemain tercatat di log, atau kata kunci pencarian tidak ditemukan.</div></td></tr>`;
}

function bindPlayerDatabase() {
  document.getElementById('playerSearch').addEventListener('input', renderPlayerRows);
  renderPlayerRows();
}

async function pageWorldManager() {
  try {
    const data = await api('/api/worlds');
    return `
      ${pageHead('World Manager', 'World-world yang tercatat di server Kal\'s beserta jumlah kunjungan dan pemain yang pernah memasukinya.')}
      ${logSourceNotice(data.logFileExists ? '' : data.logFile)}
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>ID</th><th>World</th><th>Kunjungan</th><th>Total Event</th><th>Pemain Unik</th><th>Terakhir Aktif</th></tr></thead>
          <tbody>
            ${data.worlds.length ? data.worlds.map((w) => `
              <tr>
                <td class="mono">${esc(w.worldId)}</td>
                <td><strong>${esc(w.world)}</strong></td>
                <td>${w.visits}</td>
                <td>${w.mentions}</td>
                <td>${esc(w.uniquePlayers)}</td>
                <td class="mono log-time">${esc(w.lastSeen || '-')}</td>
              </tr>`).join('')
            : '<tr><td colspan="6"><div class="empty"><strong>Belum ada world tercatat</strong>Masuk ke world mana pun di server, lalu refresh halaman ini.</div></td></tr>'}
          </tbody>
        </table>
      </div>`;
  } catch (err) {
    return pageHead('World Manager', 'Daftar world Kal\'s.') + errorHtml(err);
  }
}

/* ================= Console ================= */
function pageConsole() {
  return `
    ${pageHead('Console', 'Konsol dashboard Kal\'s. Ketik <span class="kbd">help</span> untuk melihat perintah. Perintah di sini membaca data dari API dashboard — bukan perintah langsung ke game server.')}
    <div class="console-box">
      <div class="console-head"><span class="console-dots"><span style="background:#ef4444"></span><span style="background:#f59e0b"></span><span style="background:#22c55e"></span></span> kals@dashboard:~$</div>
      <div class="console-output" id="consoleOut">
        <div class="out-sys">Kal's GTPS Dashboard Console v1.1</div>
        <div style="color:var(--muted)">Ketik "help" lalu Enter untuk daftar perintah.</div>
      </div>
      <form class="console-input-row" id="consoleForm">
        <span>&gt;</span>
        <input id="consoleInput" autocomplete="off" spellcheck="false" placeholder="help" />
      </form>
    </div>`;
}

function bindConsole() {
  const out = document.getElementById('consoleOut');
  const form = document.getElementById('consoleForm');
  const input = document.getElementById('consoleInput');
  function print(text, cls) {
    const div = document.createElement('div');
    if (cls) div.className = cls;
    div.textContent = text;
    out.appendChild(div);
    out.scrollTop = out.scrollHeight;
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const raw = input.value.trim();
    input.value = '';
    if (!raw) return;
    print('> ' + raw);
    const parts = raw.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ');
    try {
      if (cmd === 'help') {
        ['Perintah yang tersedia:',
         '  help                 Tampilkan bantuan ini',
         '  status               Cek koneksi API dashboard',
         '  stats                Ringkasan statistik log',
         '  logs [n]             Tampilkan n log terakhir (default 5)',
         '  players              Daftar pemain dari log',
         '  echo <teks>          Ulangi teks',
         '  broadcast <pesan>    Pratinjau pesan broadcast (belum terkirim ke game)',
         '  clear                Bersihkan konsol',
         '  date                 Tampilkan waktu sekarang',
        ].forEach((l) => print(l));
      } else if (cmd === 'clear') {
        out.innerHTML = '';
      } else if (cmd === 'date') {
        print(new Date().toLocaleString('id-ID'));
      } else if (cmd === 'echo') {
        print(arg);
      } else if (cmd === 'status') {
        const h = await api('/api/health');
        print(`OK — dashboard terhubung. Total log: ${h.totalLogs}.`, 'out-ok');
      } else if (cmd === 'stats') {
        const s = (await api('/api/stats')).stats;
        print(`Total log: ${s.totalLogs} | Pemain unik: ${s.uniquePlayers} | Login: ${s.logins} | GrowID baru: ${s.growidCreated} | Masuk world: ${s.worldEntries} | World unik: ${s.uniqueWorlds}`);
      } else if (cmd === 'logs') {
        const n = Math.min(Math.max(parseInt(arg, 10) || 5, 1), 50);
        const d = await api('/api/logs?limit=' + n);
        if (!d.logs.length) print('Belum ada log.', 'out-err');
        d.logs.forEach((l) => print(l.raw));
      } else if (cmd === 'players') {
        const d = await api('/api/players');
        if (!d.players.length) print('Belum ada pemain tercatat.', 'out-err');
        d.players.forEach((p) => print(`#${p.playerId} ${p.player} — login ${p.logins}x, masuk world ${p.worldEntries}x, terakhir ${p.lastSeen || '-'}`));
      } else if (cmd === 'broadcast') {
        if (!arg) print('Pakai: broadcast <pesan>', 'out-err');
        else print(`[PRATINJAU broadcast] "${arg}" — hubungkan ke game server untuk benar-benar mengirim.`, 'out-sys');
      } else {
        print(`Perintah tidak dikenal: "${cmd}". Ketik "help".`, 'out-err');
      }
    } catch (err) {
      print('Error: ' + err.message, 'out-err');
    }
    input.focus();
  });
  input.focus();
}

/* ================= Simple-list pages ================= */
const SIMPLE_PAGES = {
  team: {
    title: 'Team Members',
    subtitle: 'Kelola tim pengelola server Kal\'s — owner, moderator (@Mods), developer, dan helper.',
    storageKey: 'kals_team',
    defaults: [{ id: 'seed1', name: 'Kalz', role: 'Owner / @Mods', note: 'Pemilik server Kal\'s' }],
    fieldsHtml: `
      <div><label class="label">Nama</label><input class="input" name="name" required placeholder="cth: Kalz" /></div>
      <div><label class="label">Role</label>
        <select class="select" name="role">
          <option>Owner / @Mods</option><option>@Mods</option><option>Developer</option>
          <option>Admin</option><option>Helper</option><option>Builder</option>
        </select></div>
      <div><label class="label">Catatan</label><input class="input" name="note" placeholder="Opsional" /></div>`,
    rowHtml: (i) => `<div class="list-row"><div class="avatar" style="width:34px;height:34px;font-size:13px">${esc((i.name || '?').slice(0, 1).toUpperCase())}</div><div class="grow"><strong>${esc(i.name)}</strong><small>${esc(i.role)}${i.note ? ' • ' + esc(i.note) : ''}</small></div><span class="badge badge-purple">${esc(i.role)}</span><button class="btn btn-sm btn-danger" data-del="${esc(i.id)}">Hapus</button></div>`,
    emptyText: 'Belum ada anggota tim',
  },
  'role-manager': {
    title: 'Role Manager',
    subtitle: 'Kelola role-role baru di server Kal\'s. Role <strong>@Mods</strong> adalah role giveaway yang sedang berjalan.',
    storageKey: 'kals_roles',
    defaults: [
      { id: 'r1', name: '@Mods', desc: 'Role giveaway Kal\'s — didapat lewat event/giveaway di video & komunitas.' },
      { id: 'r2', name: 'Owner', desc: 'Pemilik server.' },
      { id: 'r3', name: 'Developer', desc: 'Mengembangkan server dan fitur.' },
      { id: 'r4', name: 'Player', desc: 'Role dasar semua pemain.' },
    ],
    fieldsHtml: `
      <div><label class="label">Nama Role</label><input class="input" name="name" required placeholder="cth: @Super Developer" /></div>
      <div><label class="label">Deskripsi / Keuntungan</label><textarea class="input" name="desc" rows="3" placeholder="Jelaskan keuntungan role ini…"></textarea></div>`,
    rowHtml: (i) => `<div class="list-row"><span class="nav-ic">♜</span><div class="grow"><strong>${esc(i.name)}</strong><small>${esc(i.desc || '')}</small></div>${i.name === '@Mods' ? '<span class="badge badge-amber">Giveaway</span>' : ''}<button class="btn btn-sm btn-danger" data-del="${esc(i.id)}">Hapus</button></div>`,
    emptyText: 'Belum ada role',
  },
  'title-manager': {
    title: 'Title Manager',
    subtitle: 'Kelola title/gelar tampilan untuk role dan pemain spesial di Kal\'s.',
    storageKey: 'kals_titles',
    defaults: [
      { id: 't1', name: 'Owner', forRole: 'Owner' },
      { id: 't2', name: 'Moderator', forRole: '@Mods' },
    ],
    fieldsHtml: `
      <div><label class="label">Nama Title</label><input class="input" name="name" required placeholder="cth: Legend" /></div>
      <div><label class="label">Untuk Role</label><input class="input" name="forRole" placeholder="cth: @Mods" /></div>`,
    rowHtml: (i) => `<div class="list-row"><span class="nav-ic">T</span><div class="grow"><strong>${esc(i.name)}</strong><small>${esc(i.forRole || 'Semua pemain')}</small></div><button class="btn btn-sm btn-danger" data-del="${esc(i.id)}">Hapus</button></div>`,
    emptyText: 'Belum ada title',
  },
  'custom-items': {
    title: 'Custom Items',
    subtitle: 'Katalog <strong>Custom Item</strong> dan <strong>Lock Baru</strong> khas Kal\'s. Tambahkan item baru di sini, lalu hubungkan ke Item Manager saat database server sudah tersambung.',
    storageKey: 'kals_custom_items',
    defaults: [
      { id: 'c1', name: 'Lock Baru Kal\'s', category: 'Lock Baru', desc: 'Lock baru khas server Kal\'s untuk mengamankan world dan item berharga.' },
      { id: 'c2', name: 'Custom Item Kal\'s', category: 'Custom Item', desc: 'Item custom spesial yang hanya bisa didapatkan di server Kal\'s.' },
    ],
    fieldsHtml: `
      <div><label class="label">Nama Item</label><input class="input" name="name" required placeholder="cth: Golden Lock Kal's" /></div>
      <div><label class="label">Kategori</label>
        <select class="select" name="category"><option>Custom Item</option><option>Lock Baru</option><option>Role Item</option><option>Lainnya</option></select></div>
      <div><label class="label">Deskripsi</label><textarea class="input" name="desc" rows="3" placeholder="Cara mendapatkannya, efek, keunikan…"></textarea></div>`,
    rowHtml: (i) => `<div class="list-row"><span class="nav-ic">✦</span><div class="grow"><strong>${esc(i.name)}</strong><small>${esc(i.desc || '')}</small></div><span class="badge badge-cyan">${esc(i.category)}</span><button class="btn btn-sm btn-danger" data-del="${esc(i.id)}">Hapus</button></div>`,
    emptyText: 'Belum ada custom item',
  },
};

function loadSimpleItems(cfg) {
  let items = loadLS(cfg.storageKey, null);
  if (!items) {
    items = cfg.defaults;
    saveLS(cfg.storageKey, items);
  }
  return items;
}

async function pageSimpleList(routeId) {
  const cfg = SIMPLE_PAGES[routeId];
  const items = loadSimpleItems(cfg);
  return `
    ${pageHead(cfg.title, cfg.subtitle)}
    <div class="grid grid-2">
      <div class="card">
        <h3>Tambah Baru</h3>
        <form id="simpleForm">
          <div class="stack" style="gap:12px">${cfg.fieldsHtml}</div>
          <button class="btn btn-primary mt" type="submit">+ Tambah</button>
        </form>
        <p class="mt">Data tersimpan di browser ini (localStorage) dan bisa langsung diubah kapan saja.</p>
      </div>
      <div class="card">
        <h3>Daftar (${items.length})</h3>
        <div id="simpleList">
          ${items.length ? items.map((i) => cfg.rowHtml(i)).join('') : `<div class="empty"><div class="empty-icon">▤</div><strong>${esc(cfg.emptyText)}</strong></div>`}
        </div>
      </div>
    </div>`;
}

function bindSimpleList(routeId) {
  const cfg = SIMPLE_PAGES[routeId];
  const form = document.getElementById('simpleForm');
  const list = document.getElementById('simpleList');
  if (!form || !list) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = {};
    let valid = true;
    form.querySelectorAll('[name]').forEach((el) => {
      data[el.name] = el.value.trim();
      if (el.required && !el.value.trim()) valid = false;
    });
    if (!valid) { toast('Lengkapi dulu semua kolom'); return; }
    const items = loadSimpleItems(cfg);
    items.unshift({ id: uid(), ...data, createdAt: new Date().toISOString().slice(0, 10) });
    saveLS(cfg.storageKey, items);
    toast('Berhasil ditambahkan');
    render(routeId);
  });
  list.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const items = loadSimpleItems(cfg).filter((i) => i.id !== btn.getAttribute('data-del'));
      saveLS(cfg.storageKey, items);
      toast('Item dihapus');
      render(routeId);
    });
  });
}

/* ================= Item Manager (Custom Item + Lock Baru) ================= */
let itemsCache = [];
let editingItemId = null;

const ITEM_STATUS_BADGE = { 'Rancangan': 'badge-amber', 'Siap Panel': 'badge-cyan', 'Dipakai di Server': 'badge-green' };

function luaTemplate(item) {
  const q = (s) => '"' + String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\s*\n\s*/g, ' ') + '"';
  const id = item.proposedId || 21000;
  const lines = [
    '-- ' + item.name + ' (usulan ID ' + id + ', kategori ' + item.category + ')',
    '-- TEMPLATE Type0 GTPS Cloud — salin field texture/enum dari item sejenis di panel',
    '-- (Small/Big/World Lock untuk lock, consumable vanilla untuk consumable) sebelum dipakai.',
    '-- Semua field di bawah wajib ada menurut dokumentasi registerLuaItem.',
    'registerLuaItem({',
    '  id = ' + id + ', -- TODO: pastikan genap 21000-24999 dan belum dipakai item lain di panel',
    '  effect_id = 0, -- TODO dari cloning',
    '  editable_type = 0, -- TODO dari cloning',
    '  item_category = 0, -- TODO dari cloning',
    '  action_type = 0, -- TODO dari cloning (perilaku lock/consumable berasal dari sini)',
    '  name = ' + q(item.name) + ',',
    '  texture = ' + q(item.texture || 'TODO_TEXTURE_RTEX') + ',',
    '  texture_hash = 0, -- TODO dari cloning',
    '  item_kind = 0, -- TODO dari cloning',
    '  texture_x = 0, texture_y = 0, -- TODO dari cloning',
    '  collision_type = 0, -- TODO dari cloning',
    '  extra_file = "", -- TODO dari cloning',
    '  break_hits = 0, -- TODO dari cloning',
    '  reset_time = 0, grow_time = 0, -- TODO dari cloning',
    '  clothing_type = 0, -- TODO dari cloning (sayap untuk clothing sayap)',
    '  rarity = ' + (Number(item.rarity) || 0) + ',',
    '  description = ' + q(item.description) + ',',
    '  on_equip = "", on_remove = "", playmod = "",',
    '  chi = "other", is_farmable = ' + (item.kind === 'block' ? 1 : 0) + ',',
    '  hit_sound_type = 0, extra_options = "", extra_options_2 = "", punch_options = "",',
    '  audio_volume = 0, seed_base = 0, seed_overlay = 0, tree_base = 0, tree_leaves = 0,',
    '  seed_color_r = 0, seed_color_g = 0, seed_color_b = 0, seed_color_a = 0,',
    '  tree_color_r = 0, tree_color_g = 0, tree_color_b = 0, tree_color_a = 0,',
    '})',
  ];
  return lines.join('\n');
}

async function pageItemManager() {
  let loadError = '';
  try {
    itemsCache = (await api('/api/items')).items;
  } catch (err) {
    itemsCache = [];
    loadError = err.message;
  }
  return `
    ${pageHead('Item Manager', 'Database desain <strong>Custom Item</strong> dan <strong>Lock Baru</strong> Kal\'s. Ini rancangan konten server — setelah statusnya <strong>Siap Panel</strong>, masukkan ke panel BETESTERS (Item Manager / Lua Scripts) memakai template dari tombol <strong>Template Lua</strong>. Item di sini belum otomatis ada di dalam game.')}
    ${loadError ? `<div class="notice mb">Gagal memuat item: ${esc(loadError)}</div>` : ''}
    <div class="grid grid-4 mb">
      <div class="card stat-card"><div class="stat-label">Total Desain</div><div class="stat-value" id="imStatTotal">0</div></div>
      <div class="card stat-card"><div class="stat-label">Lock Baru</div><div class="stat-value" id="imStatLocks">0</div></div>
      <div class="card stat-card"><div class="stat-label">Custom Item</div><div class="stat-value" id="imStatCustom">0</div></div>
      <div class="card stat-card"><div class="stat-label">Siap Panel</div><div class="stat-value" id="imStatReady">0</div></div>
    </div>
    <div class="grid grid-2">
      <div class="card">
        <h3 id="imFormTitle">Tambah Item / Lock Baru</h3>
        <form id="itemForm" class="stack" style="gap:12px">
          <div><label class="label">Nama Item</label><input class="input" id="imName" required maxlength="80" placeholder="cth: Kal's Vault Lock" /></div>
          <div class="form-grid">
            <div><label class="label">Kategori</label>
              <select class="select" id="imCategory"><option>Custom Item</option><option>Lock Baru</option><option>Role Item</option><option>Lainnya</option></select></div>
            <div><label class="label">Jenis</label>
              <select class="select" id="imKind"><option value="lock">Lock</option><option value="consumable">Consumable</option><option value="clothing">Clothing</option><option value="block">Block</option><option value="lainnya">Lainnya</option></select></div>
          </div>
          <div class="form-grid">
            <div><label class="label">Rarity</label><input class="input" id="imRarity" type="number" min="0" max="9999" value="0" /></div>
            <div><label class="label">ID Usulan (Type0)</label><input class="input" id="imProposedId" type="number" min="21000" max="24999" step="2" placeholder="kosong = belum ditentukan" /></div>
          </div>
          <div><label class="label">Texture (opsional, salin dari item sejenis di panel)</label><input class="input mono" id="imTexture" maxlength="200" placeholder="cth: nama file rttex dari cloning" /></div>
          <div><label class="label">Deskripsi</label><textarea class="input" id="imDescription" rows="2" maxlength="500"></textarea></div>
          <div><label class="label">Efek / Perilaku</label><textarea class="input" id="imEffect" rows="2" maxlength="500"></textarea></div>
          <div><label class="label">Cara Mendapatkan</label><textarea class="input" id="imObtain" rows="2" maxlength="500"></textarea></div>
          <div><label class="label">Resep (rancangan)</label><textarea class="input" id="imRecipe" rows="2" maxlength="500"></textarea></div>
          <div><label class="label">Status</label>
            <select class="select" id="imStatus"><option>Rancangan</option><option>Siap Panel</option><option>Dipakai di Server</option></select></div>
          <div><label class="label">Catatan Panel</label><textarea class="input" id="imNotes" rows="2" maxlength="500" placeholder="cth: cloning target Small Lock; cek ID belum dipakai"></textarea></div>
          <div class="toolbar">
            <button class="btn btn-primary" type="submit" id="imSubmit">+ Tambah Item</button>
            <button class="btn" type="button" id="imCancel" style="display:none">Batal Edit</button>
          </div>
        </form>
        <p id="itemResult" class="mt"></p>
      </div>
      <div class="card">
        <h3>Daftar Desain (<span id="imCount">0</span>)</h3>
        <div class="toolbar mb">
          <div class="grow"><input class="input" id="imSearch" type="search" placeholder="Cari nama item…" /></div>
          <select class="select" id="imFilter" style="width:auto; min-width:160px">
            <option value="all">Semua kategori</option><option>Custom Item</option><option>Lock Baru</option><option>Role Item</option><option>Lainnya</option>
          </select>
          <button class="btn" type="button" id="imExport">⇩ Export JSON</button>
        </div>
        <div id="itemList"></div>
        <p class="mt" style="color:var(--muted)">Alur pakai: rancang di sini → ubah status ke <strong>Siap Panel</strong> → salin <strong>Template Lua</strong> ke panel BETESTERS (atau isi form Item Manager panel) → uji di world test → baru tandai <strong>Dipakai di Server</strong>.</p>
      </div>
    </div>`;
}

function renderItemRows() {
  const list = document.getElementById('itemList');
  if (!list) return;
  const q = (document.getElementById('imSearch').value || '').toLowerCase();
  const cat = document.getElementById('imFilter').value;
  const rows = itemsCache.filter((i) => (cat === 'all' || i.category === cat) && (!q || i.name.toLowerCase().includes(q)));
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('imStatTotal', itemsCache.length);
  set('imStatLocks', itemsCache.filter((i) => i.category === 'Lock Baru').length);
  set('imStatCustom', itemsCache.filter((i) => i.category === 'Custom Item').length);
  set('imStatReady', itemsCache.filter((i) => i.status === 'Siap Panel').length);
  set('imCount', rows.length);
  list.innerHTML = rows.length ? rows.map((i) => `
    <div class="list-row">
      <span class="nav-ic">▣</span>
      <div class="grow">
        <strong>${esc(i.name)}${i.proposedId ? ` <span class="badge">ID ${esc(i.proposedId)}</span>` : ''}</strong>
        <small>${esc(i.category)} • ${esc(i.kind)} • rarity ${esc(i.rarity)}${i.effect ? ' • ' + esc(i.effect) : ''}</small>
        ${i.obtain || i.recipe ? `<small style="display:block">Dapat: ${esc(i.obtain || '-')}${i.recipe ? ' • Resep: ' + esc(i.recipe) : ''}</small>` : ''}
      </div>
      <span class="badge ${ITEM_STATUS_BADGE[i.status] || ''}">${esc(i.status)}</span>
      <button class="btn btn-sm" type="button" data-lua="${esc(i.id)}">Template Lua</button>
      <button class="btn btn-sm" type="button" data-edit="${esc(i.id)}">Edit</button>
      <button class="btn btn-sm btn-danger" type="button" data-del="${esc(i.id)}">Hapus</button>
    </div>`).join('')
    : '<div class="empty"><div class="empty-icon">▣</div><strong>Belum ada desain yang cocok</strong>Tambah item/lock baru di form sebelah kiri.</div>';
  list.querySelectorAll('[data-lua]').forEach((btn) => btn.addEventListener('click', async () => {
    const item = itemsCache.find((i) => i.id === btn.getAttribute('data-lua'));
    if (!item) return;
    try { await navigator.clipboard.writeText(luaTemplate(item)); toast('Template Lua tersalin — lengkapi TODO dari panel sebelum dipakai'); }
    catch { toast('Gagal menyalin template'); }
  }));
  list.querySelectorAll('[data-edit]').forEach((btn) => btn.addEventListener('click', () => startEditItem(btn.getAttribute('data-edit'))));
  list.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', async () => {
    const item = itemsCache.find((i) => i.id === btn.getAttribute('data-del'));
    if (!item || !confirm('Hapus desain "' + item.name + '"?')) return;
    try {
      await api('/api/items/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: item.id }) });
      itemsCache = itemsCache.filter((i) => i.id !== item.id);
      if (editingItemId === item.id) cancelEditItem();
      renderItemRows();
      toast('Item dihapus');
    } catch (err) { toast('Gagal menghapus: ' + err.message); }
  }));
}

function fillItemForm(item) {
  const set = (id, v) => { document.getElementById(id).value = v == null ? '' : v; };
  set('imName', item.name); set('imCategory', item.category); set('imKind', item.kind);
  set('imRarity', item.rarity); set('imProposedId', item.proposedId || '');
  set('imTexture', item.texture); set('imDescription', item.description); set('imEffect', item.effect);
  set('imObtain', item.obtain); set('imRecipe', item.recipe); set('imStatus', item.status); set('imNotes', item.notes);
}
function startEditItem(id) {
  const item = itemsCache.find((i) => i.id === id);
  if (!item) return;
  editingItemId = id;
  fillItemForm(item);
  document.getElementById('imFormTitle').textContent = 'Edit: ' + item.name;
  document.getElementById('imSubmit').textContent = 'Simpan Perubahan';
  document.getElementById('imCancel').style.display = '';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function cancelEditItem() {
  editingItemId = null;
  document.getElementById('itemForm').reset();
  document.getElementById('imFormTitle').textContent = 'Tambah Item / Lock Baru';
  const submit = document.getElementById('imSubmit');
  if (submit) submit.textContent = '+ Tambah Item';
  const cancel = document.getElementById('imCancel');
  if (cancel) cancel.style.display = 'none';
}

function bindItemManager() {
  renderItemRows();
  document.getElementById('imSearch').addEventListener('input', renderItemRows);
  document.getElementById('imFilter').addEventListener('change', renderItemRows);
  document.getElementById('imCancel').addEventListener('click', cancelEditItem);
  document.getElementById('imExport').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(itemsCache, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'kals-items.json';
    a.click();
    URL.revokeObjectURL(a.href);
    toast('JSON item diekspor');
  });
  document.getElementById('itemForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const result = document.getElementById('itemResult');
    const val = (id) => document.getElementById(id).value.trim();
    const payload = {
      item: {
        name: val('imName'), category: val('imCategory'), kind: val('imKind'),
        rarity: val('imRarity'), proposedId: val('imProposedId'), texture: val('imTexture'),
        description: val('imDescription'), effect: val('imEffect'), obtain: val('imObtain'),
        recipe: val('imRecipe'), status: val('imStatus'), notes: val('imNotes'),
      },
    };
    const wasEditing = Boolean(editingItemId);
    try {
      if (editingItemId) {
        const data = await api('/api/items/update', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: editingItemId, ...payload }) });
        itemsCache = itemsCache.map((i) => (i.id === data.item.id ? data.item : i));
        result.innerHTML = 'Perubahan tersimpan untuk <strong>' + esc(data.item.name) + '</strong>.';
        cancelEditItem();
      } else {
        const data = await api('/api/items', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        itemsCache.unshift(data.item);
        e.target.reset();
        result.innerHTML = 'Item <strong>' + esc(data.item.name) + '</strong> ditambahkan sebagai rancangan.';
      }
      renderItemRows();
      toast(wasEditing ? 'Item diperbarui' : 'Item ditambahkan');
    } catch (err) {
      result.textContent = 'Gagal menyimpan: ' + err.message;
    }
  });
}

/* ================= Feature Manager ================= */
const FEATURES = [
  { id: 'trading', name: 'Trading', desc: 'Jual beli item antar-pemain di Kal\'s.' },
  { id: 'lock-baru', name: 'Lock Baru', desc: 'Lock-lock baru untuk world dan item berharga.' },
  { id: 'custom-items', name: 'Custom Items', desc: 'Item custom khas Kal\'s yang tidak pasaran.' },
  { id: 'roles-baru', name: 'Roles Baru', desc: 'Role-role baru, termasuk giveaway @Mods.' },
  { id: 'marketplace', name: 'Marketplace', desc: 'Pasar pemain untuk jual beli item.' },
  { id: 'redeem-codes', name: 'Redeem Codes', desc: 'Kode redeem hadiah untuk pemain.' },
  { id: 'discord-bot', name: 'Discord Bot', desc: 'Bot Discord komunitas Kal\'s.' },
  { id: 'lua-scripts', name: 'Lua Scripts', desc: 'Script Lua untuk pengembangan server.' },
];

async function pageFeatureManager() {
  const state = loadLS('kals_features', null);
  const toggles = Object.fromEntries(FEATURES.map((f) => [f.id, state ? state[f.id] !== false : true]));
  return `
    ${pageHead('Feature Manager', 'Aktif/nonaktifkan fitur unggulan Kal\'s. Pengaturan ini tersimpan di browser dashboard kamu.')}
    <div class="card">
      ${FEATURES.map((f) => `
        <div class="toggle-row">
          <div class="toggle-meta"><strong>${esc(f.name)}</strong><small>${esc(f.desc)}</small></div>
          <span class="badge ${toggles[f.id] ? 'badge-green' : ''}" id="feat-badge-${f.id}">${toggles[f.id] ? 'Aktif' : 'Nonaktif'}</span>
          <label class="switch"><input type="checkbox" data-feature="${f.id}" ${toggles[f.id] ? 'checked' : ''} /><span class="slider"></span></label>
        </div>`).join('')}
    </div>`;
}
function bindFeatureManager() {
  const state = loadLS('kals_features', {});
  document.querySelectorAll('[data-feature]').forEach((input) => {
    input.addEventListener('change', () => {
      state[input.getAttribute('data-feature')] = input.checked;
      saveLS('kals_features', state);
      const badge = document.getElementById('feat-badge-' + input.getAttribute('data-feature'));
      badge.textContent = input.checked ? 'Aktif' : 'Nonaktif';
      badge.className = 'badge ' + (input.checked ? 'badge-green' : '');
      toast('Pengaturan fitur disimpan');
    });
  });
}

/* ================= Redeem Codes ================= */
function pageRedeemCodes() {
  const codes = loadLS('kals_redeem_codes', []);
  return `
    ${pageHead('Redeem Codes', 'Buat dan kelola kode redeem hadiah untuk pemain Kal\'s. Kode tersimpan di browser dashboard ini.')}
    <div class="card mb">
      <h3>Buat Kode Baru</h3>
      <form id="codeForm" class="toolbar">
        <div class="grow"><input class="input" id="codeReward" required placeholder="Hadiah, cth: 1000 Custom Item / Role @Mods" /></div>
        <button class="btn btn-primary" type="submit">+ Generate Kode</button>
      </form>
    </div>
    <div class="card">
      <h3>Kode Aktif (<span id="codeCount">${codes.filter((c) => !c.used).length}</span>)</h3>
      <div id="codeList"></div>
    </div>`;
}
function renderCodes() {
  const codes = loadLS('kals_redeem_codes', []);
  const list = document.getElementById('codeList');
  const count = document.getElementById('codeCount');
  if (!list) return;
  count.textContent = codes.filter((c) => !c.used).length;
  list.innerHTML = codes.length ? codes.map((c) => `
    <div class="list-row">
      <span class="nav-ic">⌗</span>
      <div class="grow"><strong class="mono">${esc(c.code)}</strong><small>${esc(c.reward)} • dibuat ${esc(c.createdAt)}</small></div>
      ${c.used ? '<span class="badge">Terpakai</span>' : `<button class="btn btn-sm" data-copy-code="${esc(c.code)}">Salin</button><button class="btn btn-sm" data-use-code="${esc(c.id)}">Tandai Terpakai</button>`}
      <button class="btn btn-sm btn-danger" data-del-code="${esc(c.id)}">Hapus</button>
    </div>`).join('')
    : '<div class="empty"><strong>Belum ada kode</strong>Generate kode redeem pertamamu di atas.</div>';
  list.querySelectorAll('[data-copy-code]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.getAttribute('data-copy-code')); toast('Kode disalin'); } catch { toast('Gagal menyalin'); }
  }));
  list.querySelectorAll('[data-use-code]').forEach((b) => b.addEventListener('click', () => {
    const all = loadLS('kals_redeem_codes', []).map((c) => c.id === b.getAttribute('data-use-code') ? { ...c, used: true } : c);
    saveLS('kals_redeem_codes', all); renderCodes(); toast('Kode ditandai terpakai');
  }));
  list.querySelectorAll('[data-del-code]').forEach((b) => b.addEventListener('click', () => {
    saveLS('kals_redeem_codes', loadLS('kals_redeem_codes', []).filter((c) => c.id !== b.getAttribute('data-del-code')));
    renderCodes(); toast('Kode dihapus');
  }));
}
function bindRedeemCodes() {
  renderCodes();
  document.getElementById('codeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const reward = document.getElementById('codeReward').value.trim();
    if (!reward) return;
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const rand = Array.from({ length: 8 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
    const codes = loadLS('kals_redeem_codes', []);
    codes.unshift({ id: uid(), code: 'KALS-' + rand, reward, used: false, createdAt: new Date().toISOString().slice(0, 10) });
    saveLS('kals_redeem_codes', codes);
    document.getElementById('codeReward').value = '';
    renderCodes();
    toast('Kode redeem dibuat');
  });
}

/* ================= Import Log BETESTERS ================= */
async function pageImportLogs() {
  let total = null;
  try { total = (await api('/api/stats')).stats.totalLogs; } catch { /* abaikan */ }
  return `
    ${pageHead('Import Log BETESTERS', 'Server Kal\'s di-host di panel <strong>BETESTERS GTPS Cloud</strong>, jadi log aslinya bukan file di PC ini. Salin baris log dari panel BETESTERS lalu tempel di sini — baris baru langsung masuk ke Logs, Player Database, World Manager, dan Statistics.')}
    <div class="card mb">
      <h3>Cara menyalin dari BETESTERS</h3>
      <p>1. Buka panel BETESTERS kamu, menu <strong>Logs</strong>.<br>
      2. Blok baris log yang mau diambil lalu <span class="kbd">Ctrl+C</span> (atau pilih file <span class="mono">.log/.txt</span> hasil salinanmu di kotak file bawah).<br>
      3. Tempel di kotak ini, klik <strong>Import Log</strong>. Baris yang sudah pernah masuk otomatis dilewati (anti-duplikat), jadi rentang yang tumpang-tindih aman diimpor berkali-kali.</p>
    </div>
    <div class="card">
      <div class="toolbar mb">
        <div class="grow"><input class="input" id="importFile" type="file" accept=".log,.txt,text/plain" /></div>
        <span class="badge badge-cyan" id="importTotal">${total == null ? '…' : total + ' log saat ini'}</span>
      </div>
      <label class="label" for="importText">Baris log BETESTERS (satu baris per event)</label>
      <textarea class="input mono" id="importText" rows="14" spellcheck="false" placeholder="2026-12-24 12:44:09&#9;Player Nama (ID 1) logged into the server"></textarea>
      <div class="toolbar mt">
        <button class="btn btn-primary" id="importBtn" type="button">⇩ Import Log</button>
        <button class="btn" id="importClear" type="button">Bersihkan Kotak</button>
        <a class="btn" href="#/logs">Lihat Hasil di Logs</a>
      </div>
      <p id="importResult" class="mt"></p>
    </div>
    <div class="notice mt">
      <strong>Catatan:</strong> log BETESTERS berisi email, IP, dan RID pemain. Antarmuka ini hanya bisa dibuka setelah login, tapi URL tunnel dashboard tetap harus dirahasiakan — jangan bagikan ke publik.
    </div>`;
}

function bindImportLogs() {
  const textEl = document.getElementById('importText');
  const fileEl = document.getElementById('importFile');
  const btn = document.getElementById('importBtn');
  const result = document.getElementById('importResult');
  const totalEl = document.getElementById('importTotal');
  if (!textEl || !btn || !fileEl) return;
  fileEl.addEventListener('change', () => {
    const file = fileEl.files && fileEl.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { result.textContent = 'File terlalu besar (maksimal 5 MB) — bagi jadi beberapa file yang lebih kecil.'; return; }
    const reader = new FileReader();
    reader.onload = () => {
      textEl.value = String(reader.result || '');
      result.textContent = `File ${file.name} dimuat — klik Import Log untuk memasukkannya.`;
    };
    reader.onerror = () => { result.textContent = 'Gagal membaca file.'; };
    reader.readAsText(file);
  });
  document.getElementById('importClear').addEventListener('click', () => {
    textEl.value = '';
    fileEl.value = '';
    result.textContent = '';
  });
  btn.addEventListener('click', async () => {
    const lines = textEl.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) { result.textContent = 'Tempel dulu baris log dari panel BETESTERS di kotak atas.'; return; }
    btn.disabled = true;
    let accepted = 0;
    let duplicates = 0;
    let totalLogs = null;
    try {
      for (let i = 0; i < lines.length; i += 100) {
        const data = await api('/api/logs/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lines: lines.slice(i, i + 100) }),
        });
        accepted += data.accepted || 0;
        duplicates += data.duplicates || 0;
        totalLogs = data.totalLogs;
        result.textContent = `Mengimpor… ${Math.min(i + 100, lines.length)}/${lines.length} baris (${accepted} baru, ${duplicates} duplikat dilewati).`;
      }
      result.innerHTML = `Selesai. <strong>${accepted} baris baru</strong> masuk, ${duplicates} duplikat dilewati. Total log sekarang: <strong>${totalLogs}</strong>.`;
      if (totalEl) totalEl.textContent = totalLogs + ' log saat ini';
      toast('Import log selesai');
    } catch (err) {
      result.textContent = `Import berhenti di tengah: ${err.message} (${accepted} baris baru sudah masuk sebelum gagal — impor ulang aman, baris yang sudah masuk akan dilewati sebagai duplikat.)`;
    } finally {
      btn.disabled = false;
    }
  });
}

/* ================= Configuration ================= */
async function pageConfiguration() {
  let cfg = { serverName: "Kal's", logFile: '', logFileExists: false };
  try { cfg = await api('/api/config'); } catch { /* tampilkan default */ }
  return `
    ${pageHead('Configuration', 'Atur koneksi dashboard ke server Kal\'s kamu. Server game Kal\'s berada di panel <strong>BETESTERS</strong> — log masuk lewat menu <a href="#/import-logs"><strong>Import Log BETESTERS</strong></a>, bukan dari file di PC ini.')}
    <div class="grid grid-2">
      <div class="card">
        <h3>Pengaturan Server</h3>
        <form id="configForm" class="stack" style="gap:14px">
          <div><label class="label">Nama Server</label><input class="input" id="cfgName" value="${esc(cfg.serverName)}" required /></div>
          <div>
            <label class="label">Path File Log Lokal (opsional)</label>
            <input class="input mono" id="cfgLog" value="${esc(cfg.logFile || '')}" placeholder="data/server.log  atau  C:\\path\\ke\\server.log" />
            <small style="color:var(--muted); display:block; margin-top:6px; line-height:1.55">Hanya dipakai kalau game server jalan di mesin yang sama dengan dashboard ini. Untuk Kal's saat ini (server di BETESTERS), kosongkan saja dan pakai menu Import Log BETESTERS.</small>
          </div>
          <div class="toolbar">
            <button class="btn btn-primary" type="submit">Simpan Konfigurasi</button>
            <a class="btn" href="#/logs">Tes di Logs</a>
          </div>
        </form>
        <p id="configResult" class="mt"></p>
      </div>
      <div class="stack">
        <div class="card">
          <h3>Status Koneksi Saat Ini</h3>
          <div class="list-row"><div class="grow"><strong>Log file lokal</strong><small class="mono">${esc(cfg.logFile || '(tidak diatur)')}</small></div><span class="badge ${cfg.logFileExists ? 'badge-green' : 'badge-amber'}">${cfg.logFileExists ? 'Ditemukan' : 'Tidak ada'}</span></div>
          <div class="list-row"><div class="grow"><strong>Dashboard listen</strong><small class="mono">${esc(location.host)}</small></div><span class="badge badge-cyan">Cloud</span></div>
          <div class="list-row"><div class="grow"><strong>Import BETESTERS (paste dari panel)</strong><small class="mono">Menu Import Log BETESTERS → POST /api/logs/import</small></div><a class="btn btn-sm" href="#/import-logs">Buka</a></div>
          <div class="list-row"><div class="grow"><strong>Endpoint ingest (forwarder)</strong><small class="mono">POST /api/logs/ingest</small></div></div>
          <div class="list-row"><div class="grow"><strong>API</strong><small class="mono">/api/logs • /api/stats • /api/players • /api/worlds</small></div></div>
        </div>
        <div class="notice">
          <strong>Keamanan:</strong> dashboard ini diproteksi password login. Token ingest (<span class="mono">KALS_INGEST_TOKEN</span> di file <span class="mono">.env</span> server) hanya boleh disimpan di server dan di forwarder PC kamu — jangan pernah tampilkan ke publik. Log berisi email, IP, dan RID pemain.
        </div>
      </div>
    </div>`;
}
function bindConfiguration() {
  document.getElementById('configForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const result = document.getElementById('configResult');
    try {
      const data = await api('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serverName: document.getElementById('cfgName').value.trim(),
          logFile: document.getElementById('cfgLog').value.trim(),
        }),
      });
      result.innerHTML = `Tersimpan. Log lokal: <span class="mono">${esc(data.logFile)}</span> — ${data.logFileExists ? '<span style="color:#4ade80">ditemukan, ' + data.totalLogs + ' baris log terbaca</span>' : '<span style="color:#fbbf24">tidak ada (normal di cloud — log datang dari forwarder)</span>'}`;
      toast('Konfigurasi disimpan');
      loadBrand();
    } catch (err) {
      result.textContent = 'Gagal menyimpan: ' + err.message;
    }
  });
}

/* ================= Generic placeholder pages ================= */
const GENERIC_DESCS = {
  marketplace: 'Pasar pemain Kal\'s untuk jual beli item. Akan terhubung ke fitur Trading dan Custom Item server.',
  'server-addons': 'Addon premium untuk server Kal\'s — fitur tambahan di luar paket dasar.',
  'upgrade-tier': 'Naikkan tier dashboard/server Kal\'s untuk membuka fitur premium GTPS Cloud.',
  'shop-manager': 'Kelola isi Shop server Kal\'s: item yang dijual, harga, dan stoknya.',
  'file-manager': 'Kelola file-file server Kal\'s (config, data world, backups) dari browser.',
  'item-manager': 'Kelola seluruh item database Kal\'s: tambah, ubah, dan hapus item beserta atributnya.',
  'item-effects': 'Atur efek visual dan gameplay dari setiap item di Kal\'s.',
  'weather-manager': 'Atur cuaca aktif di world-world Kal\'s.',
  'machine-capacities': 'Atur kapasitas mesin-mesin di server Kal\'s.',
  'lua-scripts': 'Editor script Lua untuk server Kal\'s — dari perintah custom sampai sistem gameplay.',
  blueprints: 'Blueprint untuk membangun world dan struktur secara cepat di Kal\'s.',
  'lua-performance': 'Pantau performa eksekusi script Lua: script lambat, error, dan statistiknya.',
  recipes: 'Kelola resep crafting di Kal\'s: bahan, hasil, dan syaratnya.',
  combiner: 'Mesin penggabung item (combiner) server Kal\'s.',
  provider: 'Item dan mesin provider yang menghasilkan item di Kal\'s.',
  consumable: 'Item consumable beserta efek saat dipakai pemain.',
  geiger: 'Pengaturan Geiger Charger dan item radioaktif Kal\'s.',
  combustion: 'Pengaturan Combustion Tank dan bahan bakarnya.',
  surgery: 'Pengaturan minigame Surgery: alat, pasien, dan hadiahnya.',
  startopia: 'Pengaturan dunia Startopia di Kal\'s: sector, difficulty, dan reward.',
  crime: 'Fitur Crime di Kal\'s: target, risiko tertangkap, dan hadiahnya.',
  'grow-clash': 'Event Grow Clash antar-pemain Kal\'s.',
  'discord-bot': 'Hubungkan bot Discord komunitas Kal\'s: pengumuman, redeem, dan info server.',
  'server-templates': 'Template world/server siap pakai untuk Kal\'s.',
  update: 'Info versi dashboard dan changelog pembaruan Kal\'s.',
  'how-to-play': 'Tutorial untuk pemain: cara download, cara masuk server Kal\'s (termasuk hosts file PC), dan perintah dasar seperti /starter.',
  'misc-discord': 'Link komunitas Discord resmi Kal\'s akan ditampilkan di sini. Sementara itu, salin link undangan Discord kamu ke deskripsi video/forum.',
  'misc-leave': 'Untuk keluar dari dashboard, klik <strong>Leave / Logout</strong> di bawah sidebar. Sesi login kamu akan dihapus dari server.',
};

async function pageGeneric(id) {
  const item = ITEM_BY_ID[id] || { title: id, icon: '▤' };
  const desc = GENERIC_DESCS[id] || ('Halaman ' + item.title + ' untuk server Kal\'s.');
  return `
    ${pageHead(item.title, desc)}
    <div class="card">
      <div class="empty">
        <div class="empty-icon">${esc(item.icon || '▤')}</div>
        <strong>${esc(item.title)} — menunggu koneksi database server</strong>
        Kerangka halaman ${esc(item.title)} sudah siap. Bagian ini akan aktif setelah dashboard dihubungkan langsung ke database/config server Kal's.
      </div>
      <div class="toolbar" style="justify-content:center">
        <a class="btn btn-primary" href="#/logs">Buka Logs</a>
        <a class="btn" href="#/player-database">Player Database</a>
        <a class="btn" href="#/configuration">Configuration</a>
        <a class="btn" href="#/home">Home</a>
      </div>
      <p class="mt" style="text-align:center">Sudah berfungsi sekarang: <a href="#/logs"><strong>Logs</strong></a>, <a href="#/import-logs"><strong>Import Log BETESTERS</strong></a>, <a href="#/player-database"><strong>Player Database</strong></a>, <a href="#/statistics"><strong>Statistics</strong></a>, <a href="#/console"><strong>Console</strong></a>, <a href="#/feature-manager"><strong>Feature Manager</strong></a>, <a href="#/role-manager"><strong>Role Manager</strong></a>, <a href="#/custom-items"><strong>Custom Items</strong></a>, <a href="#/item-manager"><strong>Item Manager</strong></a>, dan <a href="#/redeem-codes"><strong>Redeem Codes</strong></a>.</p>
    </div>`;
}

/* ================= Router ================= */
const PAGES = {
  home: { render: pageHome },
  team: { render: () => pageSimpleList('team'), bind: () => bindSimpleList('team') },
  marketplace: { render: () => pageGeneric('marketplace') },
  statistics: { render: pageStatistics },
  console: { render: pageConsole, bind: bindConsole },
  'action-logs': { render: pageActionLogs },
  logs: { render: pageLogs, bind: bindLogs },
  'import-logs': { render: pageImportLogs, bind: bindImportLogs },
  'server-addons': { render: () => pageGeneric('server-addons') },
  'upgrade-tier': { render: () => pageGeneric('upgrade-tier') },
  'player-database': { render: pagePlayerDatabase, bind: bindPlayerDatabase },
  'world-manager': { render: pageWorldManager },
  'shop-manager': { render: () => pageGeneric('shop-manager') },
  'file-manager': { render: () => pageGeneric('file-manager') },
  'role-manager': { render: () => pageSimpleList('role-manager'), bind: () => bindSimpleList('role-manager') },
  'title-manager': { render: () => pageSimpleList('title-manager'), bind: () => bindSimpleList('title-manager') },
  'custom-items': { render: () => pageSimpleList('custom-items'), bind: () => bindSimpleList('custom-items') },
  'item-manager': { render: pageItemManager, bind: bindItemManager },
  'item-effects': { render: () => pageGeneric('item-effects') },
  'weather-manager': { render: () => pageGeneric('weather-manager') },
  'machine-capacities': { render: () => pageGeneric('machine-capacities') },
  'feature-manager': { render: pageFeatureManager, bind: bindFeatureManager },
  configuration: { render: pageConfiguration, bind: bindConfiguration },
  'lua-scripts': { render: () => pageGeneric('lua-scripts') },
  blueprints: { render: () => pageGeneric('blueprints') },
  'lua-performance': { render: () => pageGeneric('lua-performance') },
  recipes: { render: () => pageGeneric('recipes') },
  combiner: { render: () => pageGeneric('combiner') },
  provider: { render: () => pageGeneric('provider') },
  consumable: { render: () => pageGeneric('consumable') },
  geiger: { render: () => pageGeneric('geiger') },
  combustion: { render: () => pageGeneric('combustion') },
  surgery: { render: () => pageGeneric('surgery') },
  startopia: { render: () => pageGeneric('startopia') },
  crime: { render: () => pageGeneric('crime') },
  'grow-clash': { render: () => pageGeneric('grow-clash') },
  'discord-bot': { render: () => pageGeneric('discord-bot') },
  'redeem-codes': { render: pageRedeemCodes, bind: bindRedeemCodes },
  'server-templates': { render: () => pageGeneric('server-templates') },
  update: { render: () => pageGeneric('update') },
  'how-to-play': { render: () => pageGeneric('how-to-play') },
  'misc-discord': { render: () => pageGeneric('misc-discord') },
  'misc-leave': { render: () => pageGeneric('misc-leave') },
};

function currentRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '');
  return ITEM_BY_ID[hash] ? hash : 'home';
}

async function render(routeArg) {
  const route = routeArg || currentRoute();
  clearInterval(pageTimer);
  pageTimer = null;
  expandedLogIndex = null;
  renderMenu(route);
  const item = ITEM_BY_ID[route];
  document.getElementById('topbarTitle').textContent = item ? item.title : 'Home';
  document.title = (item ? item.title + ' • ' : '') + "Kal's GTPS Dashboard";
  document.body.classList.remove('sidebar-open');

  const content = document.getElementById('content');
  content.innerHTML = loadingHtml();
  const page = PAGES[route] || { render: () => pageGeneric(route) };
  try {
    content.innerHTML = await page.render();
    if (currentRoute() !== route) return;
    if (page.bind) page.bind();
    window.scrollTo({ top: 0 });
  } catch (err) {
    if (err.message !== 'Unauthorized') content.innerHTML = errorHtml(err);
  }
}

window.addEventListener('hashchange', () => render());

/* ================= Brand / status / sidebar / logout ================= */
async function loadBrand() {
  try {
    const cfg = await api('/api/config');
    if (cfg.serverName) {
      document.getElementById('brandName').textContent = cfg.serverName;
      document.getElementById('serverSub').textContent = cfg.logFileExists ? 'Log terhubung' : 'Oracle Always Free';
    }
    const health = await api('/api/health');
    document.getElementById('apiStatus').textContent = 'API Online • ' + health.totalLogs + ' logs';
  } catch {
    document.getElementById('apiStatus').textContent = 'API tidak terhubung';
  }
}

document.getElementById('sidebarOpen').addEventListener('click', () => document.body.classList.add('sidebar-open'));
document.getElementById('sidebarClose').addEventListener('click', () => document.body.classList.remove('sidebar-open'));
document.getElementById('scrim').addEventListener('click', () => document.body.classList.remove('sidebar-open'));
document.getElementById('menu').addEventListener('click', (e) => {
  if (e.target.closest('a') && window.innerWidth <= 860) document.body.classList.remove('sidebar-open');
});
document.getElementById('leaveBtn').addEventListener('click', async () => {
  try { await fetch('/api/auth/logout', { method: 'POST' }); } catch { /* abaikan */ }
  window.location.href = '/login.html';
});

loadBrand();
render();
