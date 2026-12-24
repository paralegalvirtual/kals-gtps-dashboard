const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { URL } = require('node:url');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const CONFIG_PATH = path.join(ROOT, 'config.json');
const INGEST_FILE = path.join(ROOT, 'data', 'logs.jsonl');
const ITEMS_FILE = path.join(ROOT, 'data', 'items.json');

/* ---------- .env sederhana (tanpa dependensi) ---------- */
function loadDotEnv() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}
loadDotEnv();

const HOST = process.env.KALS_DASHBOARD_HOST || '0.0.0.0';
const PORT = Number(process.env.KALS_DASHBOARD_PORT || process.env.PORT || 3000);
const ADMIN_USER = process.env.KALS_ADMIN_USER || 'admin';
const USING_DEFAULT_PASSWORD = !process.env.KALS_ADMIN_PASSWORD;
const ADMIN_PASSWORD = process.env.KALS_ADMIN_PASSWORD || 'kals123';
const INGEST_TOKEN = process.env.KALS_INGEST_TOKEN || '';

const sessions = new Map(); // token -> expiry timestamp
const loginAttempts = new Map(); // ip -> { count, windowStart, blockedUntil }

/* IP klien asli: di belakang Cloudflare Tunnel headernya CF-Connecting-IP */
function getClientIp(req) {
  const cf = req.headers['cf-connecting-ip'];
  if (cf) return String(cf).trim();
  const xff = req.headers['x-forwarded-for'];
  if (xff) return String(xff).split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

function loginBlocked(ip) {
  const rec = loginAttempts.get(ip);
  if (!rec) return false;
  if (rec.blockedUntil && Date.now() < rec.blockedUntil) return true;
  if (rec.blockedUntil && Date.now() >= rec.blockedUntil) loginAttempts.delete(ip);
  return false;
}

function recordFailedLogin(ip) {
  const now = Date.now();
  let rec = loginAttempts.get(ip);
  if (!rec || now - rec.windowStart > 5 * 60 * 1000) {
    rec = { count: 0, windowStart: now, blockedUntil: 0 };
  }
  rec.count += 1;
  if (rec.count >= 10) rec.blockedUntil = now + 5 * 60 * 1000;
  loginAttempts.set(ip, rec);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

/* ---------- Auth ---------- */
function secureEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function parseCookies(req) {
  const cookies = {};
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(value);
  }
  return cookies;
}

function getSessionUser(req) {
  const token = parseCookies(req).kals_session;
  if (!token) return null;
  const expiry = sessions.get(token);
  if (!expiry) return null;
  if (Date.now() > expiry) {
    sessions.delete(token);
    return null;
  }
  return ADMIN_USER;
}

function sessionCookie(req, token) {
  const secure = req.headers['x-forwarded-proto'] === 'https' || req.socket.encrypted;
  return `kals_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800${secure ? '; Secure' : ''}`;
}

/* ---------- Config & file log ---------- */
function readConfig() {
  try {
    const parsed = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    return {
      serverName: String(parsed.serverName || "Kal's"),
      logFile: String(parsed.logFile || ''),
    };
  } catch {
    return { serverName: process.env.KALS_SERVER_NAME || "Kal's", logFile: '' };
  }
}

function resolveLogFile(config) {
  const configured = process.env.KALS_LOG_FILE || config.logFile;
  if (configured) {
    return path.isAbsolute(configured) ? configured : path.join(ROOT, configured);
  }
  return path.join(ROOT, 'data', 'server.log');
}

function readLines(file) {
  try {
    if (!fs.existsSync(file)) return [];
    return fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.trim().length > 0);
  } catch {
    return [];
  }
}

/* ---------- Parsing log ---------- */
function classify(message) {
  const text = message.toLowerCase();
  if (text.includes('created growid')) return 'growid';
  if (text.includes('entered world')) return 'enter_world';
  if (text.includes('logged into')) return 'login';
  if (text.includes('left world') || text.includes('exited world')) return 'leave_world';
  if (text.includes('logged out') || text.includes('disconnected')) return 'logout';
  if (text.includes('broadcast') || text.includes('said') || text.includes('chat')) return 'chat';
  return 'other';
}

const TYPE_LABELS = {
  growid: 'GrowID Created',
  enter_world: 'Entered World',
  login: 'Login',
  leave_world: 'Left World',
  logout: 'Logout',
  chat: 'Chat',
  other: 'Other',
};

function parseLine(raw, index) {
  const tsMatch = raw.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})\s+(.*)$/);
  const timestamp = tsMatch ? `${tsMatch[1]} ${tsMatch[2]}` : null;
  const message = tsMatch ? tsMatch[3].trim() : raw.trim();

  const playerMatch = message.match(/Player\s+(.+?)\s+\(ID\s+(\d+)\)/i);
  const worldMatch = message.match(/\bworld\s+(.+?)\s+\(ID\s+(\d+)\)/i);
  const emailMatch = message.match(/Email\s+([^\s)]+)/i);
  const ipMatch = message.match(/\(IP\s+([0-9.]+)\)/i);
  const ridMatch = message.match(/RID\s+([0-9A-Fa-f]+)/i);
  const type = classify(message);

  return {
    index,
    timestamp,
    raw,
    message,
    type,
    typeLabel: TYPE_LABELS[type] || 'Other',
    player: playerMatch ? playerMatch[1].trim() : null,
    playerId: playerMatch ? Number(playerMatch[2]) : null,
    world: worldMatch ? worldMatch[1].trim() : null,
    worldId: worldMatch ? Number(worldMatch[2]) : null,
    email: emailMatch ? emailMatch[1] : null,
    ip: ipMatch ? ipMatch[1] : null,
    rid: ridMatch ? ridMatch[1] : null,
  };
}

function readLogs() {
  const config = readConfig();
  const localFile = resolveLogFile(config);
  const files = [];
  for (const file of [localFile, INGEST_FILE]) {
    if (!files.includes(path.resolve(file))) files.push(path.resolve(file));
  }
  let lines = [];
  let exists = false;
  for (const file of files) {
    if (fs.existsSync(file)) exists = true;
    lines = lines.concat(readLines(file));
  }
  const parsed = lines.map((line, i) => parseLine(line, i));
  parsed.sort((a, b) => {
    if (a.timestamp && b.timestamp) return b.timestamp.localeCompare(a.timestamp);
    return b.index - a.index;
  });
  return { config, logFile: localFile, ingestFile: INGEST_FILE, exists, logs: parsed };
}

/* ---------- Agregasi: players, worlds, stats ---------- */
function buildPlayers(logs) {
  const map = new Map();
  for (const log of logs) {
    if (!log.player) continue;
    const key = log.playerId != null ? `id:${log.playerId}` : `name:${log.player}`;
    if (!map.has(key)) {
      map.set(key, {
        player: log.player, playerId: log.playerId, worlds: new Set(),
        worldEntries: 0, logins: 0, growidCreated: false, totalEvents: 0, lastSeen: null, lastIp: null,
      });
    }
    const p = map.get(key);
    p.totalEvents += 1;
    if (log.world) p.worlds.add(log.world);
    if (log.type === 'enter_world') p.worldEntries += 1;
    if (log.type === 'login') p.logins += 1;
    if (log.type === 'growid') p.growidCreated = true;
    if (log.ip) p.lastIp = log.ip;
    if (log.timestamp && (!p.lastSeen || log.timestamp > p.lastSeen)) p.lastSeen = log.timestamp;
  }
  return [...map.values()]
    .map((p) => ({ ...p, worlds: [...p.worlds] }))
    .sort((a, b) => (b.lastSeen || '').localeCompare(a.lastSeen || ''));
}

function buildWorlds(logs) {
  const map = new Map();
  for (const log of logs) {
    if (!log.world) continue;
    const key = log.worldId != null ? `id:${log.worldId}` : `name:${log.world}`;
    if (!map.has(key)) {
      map.set(key, {
        world: log.world, worldId: log.worldId, visits: 0, mentions: 0, players: new Set(), lastSeen: null,
      });
    }
    const w = map.get(key);
    w.mentions += 1;
    if (log.type === 'enter_world') w.visits += 1;
    if (log.player) w.players.add(log.player);
    if (log.timestamp && (!w.lastSeen || log.timestamp > w.lastSeen)) w.lastSeen = log.timestamp;
  }
  return [...map.values()]
    .map((w) => ({ ...w, uniquePlayers: w.players.size, players: [...w.players] }))
    .sort((a, b) => b.visits - a.visits || b.mentions - a.mentions);
}

function buildStats(logs, extra) {
  const players = buildPlayers(logs);
  const worlds = buildWorlds(logs);
  const perType = {};
  const perHour = {};
  for (const log of logs) {
    perType[log.type] = (perType[log.type] || 0) + 1;
    if (log.timestamp) {
      const hour = log.timestamp.slice(0, 13) + ':00';
      perHour[hour] = (perHour[hour] || 0) + 1;
    }
  }
  const timestamps = logs.map((l) => l.timestamp).filter(Boolean).sort();
  return {
    totalLogs: logs.length,
    uniquePlayers: players.length,
    uniqueWorlds: worlds.length,
    growidCreated: perType.growid || 0,
    logins: perType.login || 0,
    worldEntries: perType.enter_world || 0,
    firstLog: timestamps[0] || null,
    lastLog: timestamps[timestamps.length - 1] || null,
    perType,
    perHour: Object.entries(perHour).map(([hour, count]) => ({ hour, count })).sort((a, b) => a.hour.localeCompare(b.hour)),
    topPlayers: players.slice(0, 10),
    topWorlds: worlds.slice(0, 10),
    ...extra,
  };
}

/* ---------- Database desain item/lock Kal's (Item Manager) ---------- */
const ITEM_CATEGORIES = new Set(['Custom Item', 'Lock Baru', 'Role Item', 'Lainnya']);
const ITEM_STATUSES = new Set(['Rancangan', 'Siap Panel', 'Dipakai di Server']);

function defaultItems() {
  const seed = (item) => ({ id: crypto.randomBytes(6).toString('hex'), createdAt: '2026-12-24', ...item });
  return [
    seed({ name: "Kal's Starter Lock", category: 'Lock Baru', kind: 'lock', rarity: 10, proposedId: 21000, status: 'Rancangan', texture: '', description: 'Lock area kecil untuk pemain baru Kal\'s.', effect: 'Mengunci area kecil seperti Small Lock (akses hanya owner + daftar akses).', obtain: 'Klaim sekali per GrowID lewat /starter (rancangan).', recipe: 'Tidak dicraft — hadiah pemain baru.', notes: 'Cloning target Type0/Type1: Small Lock. Cek ID 21000 belum dipakai di panel.' }),
    seed({ name: "Kal's Vault Lock", category: 'Lock Baru', kind: 'lock', rarity: 50, proposedId: 21002, status: 'Rancangan', texture: '', description: 'Lock area besar untuk rumah/vault veteran Kal\'s.', effect: 'Mengunci area besar seperti Big Lock.', obtain: 'Drop event mingguan dan toko guild (rancangan).', recipe: 'Rancangan: 10x Big Lock + 5x Diamond Lock di combiner.', notes: 'Cloning target: Big Lock.' }),
    seed({ name: "Kal's Fortress Lock", category: 'Lock Baru', kind: 'lock', rarity: 100, proposedId: 21004, status: 'Rancangan', texture: '', description: 'Lock satu world untuk guild/base besar Kal\'s.', effect: 'Mengunci satu world penuh seperti World Lock.', obtain: 'Redeem code event besar / hadiah guild (rancangan) — sengaja tidak dicraft agar langka.', recipe: 'Tidak dicraft.', notes: 'Cloning target: World Lock. Uji transfer & daftar akses sebelum dipakai pemain.' }),
    seed({ name: "Kal's Blessing Charm", category: 'Custom Item', kind: 'consumable', rarity: 40, proposedId: 21006, status: 'Rancangan', texture: '', description: 'Jimat berkah Kal\'s. Dipakai ke pemain lain untuk memberi ucapan berkah.', effect: 'Consumable: pemain target menerima pesan berkah + bonus XP kecil (handler script terpisah). Dipakai ke diri sendiri tidak menghabiskan item.', obtain: 'Recipe event musiman (rancangan).', recipe: 'Rancangan: 10x Starfruit + 25x Gem di oven event.', notes: 'Cloning target: consumable vanilla (mis. Valentine). Butuh handler use terpisah.' }),
    seed({ name: "Kal's Dawn Wings", category: 'Custom Item', kind: 'clothing', rarity: 80, proposedId: 21008, status: 'Rancangan', texture: '', description: 'Sayap fajar khas Kal\'s untuk pemain lama & pemenang event.', effect: 'Clothing slot sayap, tanpa bonus gameplay (kosmetik).', obtain: 'Hadiah event/papan peringkat musim (rancangan).', recipe: 'Tidak dicraft.', notes: 'Cloning target: sayap vanilla (mis. Angel Wings), clothing_type sayap.' }),
    seed({ name: "Kal's Crystal Block", category: 'Custom Item', kind: 'block', rarity: 15, proposedId: 21010, status: 'Rancangan', texture: '', description: 'Blok kristal bangunan khas Kal\'s, bisa ditanam dari seed kristal.', effect: 'Block dekorasi farmable dengan grow time standar.', obtain: 'Drop dari crystal seed (rancangan).', recipe: 'Tanam Kal\'s Crystal Seed, panen bloknya.', notes: 'Cloning target: blok/crystal vanilla. Seed ikut terdaftar ID+1 pada registerLuaItem.' }),
  ];
}

function readItems() {
  try {
    const parsed = JSON.parse(fs.readFileSync(ITEMS_FILE, 'utf8'));
    if (Array.isArray(parsed)) return parsed;
  } catch { /* file belum ada / rusak -> pakai seed */ }
  const seed = defaultItems();
  writeItems(seed);
  return seed;
}

function writeItems(items) {
  fs.mkdirSync(path.dirname(ITEMS_FILE), { recursive: true });
  fs.writeFileSync(ITEMS_FILE, JSON.stringify(items, null, 2) + '\n', 'utf8');
}

function cleanItem(input, fallback = {}) {
  const text = (key, max) => String(input[key] != null ? input[key] : (fallback[key] ?? '')).slice(0, max);
  let proposedId = input.proposedId != null && input.proposedId !== '' ? Number(input.proposedId) : (fallback.proposedId ?? null);
  if (proposedId !== null && (!Number.isInteger(proposedId) || proposedId % 2 !== 0 || proposedId < 21000 || proposedId > 24999)) {
    throw new Error('ID usulan Type0 harus genap antara 21000-24999, atau kosongkan.');
  }
  let rarity = Number(input.rarity != null ? input.rarity : (fallback.rarity ?? 0));
  if (!Number.isFinite(rarity)) rarity = 0;
  rarity = Math.min(Math.max(Math.round(rarity), 0), 9999);
  const category = text('category', 40) || 'Lainnya';
  if (!ITEM_CATEGORIES.has(category)) throw new Error('Kategori item tidak dikenal: ' + category);
  const status = text('status', 40) || 'Rancangan';
  if (!ITEM_STATUSES.has(status)) throw new Error('Status item tidak dikenal: ' + status);
  return {
    name: text('name', 80).trim(),
    category,
    kind: ['block', 'consumable', 'clothing', 'lock', 'lainnya'].includes(text('kind', 40)) ? text('kind', 40) : 'lainnya',
    rarity,
    proposedId,
    status,
    texture: text('texture', 200).trim(),
    description: text('description', 500),
    effect: text('effect', 500),
    obtain: text('obtain', 500),
    recipe: text('recipe', 500),
    notes: text('notes', 500),
  };
}

/* ---------- HTTP helpers ---------- */
function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(payload));
}

function serveStatic(res, pathname) {
  const requested = pathname === '/' ? 'index.html' : pathname.replace(/^\//, '');
  const filePath = path.join(PUBLIC_DIR, requested);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 262144) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

/* ---------- Server ---------- */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname = url.pathname;
  if (pathname === '/login') pathname = '/login.html';

  const publicPaths = new Set(['/login.html', '/favicon.ico']);
  const publicApis = new Set(['/api/health', '/api/auth/login', '/api/logs/ingest']);
  const authedUser = getSessionUser(req);

  if (pathname.startsWith('/api/')) {
    if (!publicApis.has(pathname) && !authedUser) {
      return sendJson(res, 401, { ok: false, error: 'Unauthorized - silakan login dulu' });
    }
    try {
      const { config, logFile, ingestFile, exists, logs } = readLogs();
      const source = { logFile, ingestFile, logFileExists: exists, serverName: config.serverName };

      if (pathname === '/api/health') {
        if (!authedUser) return sendJson(res, 200, { ok: true, service: "Kal's GTPS Dashboard" });
        return sendJson(res, 200, { ok: true, ...source, totalLogs: logs.length });
      }

      if (pathname === '/api/auth/login' && req.method === 'POST') {
        const clientIp = getClientIp(req);
        if (loginBlocked(clientIp)) {
          return sendJson(res, 429, { ok: false, error: 'Terlalu banyak percobaan login. Coba lagi dalam 5 menit.' });
        }
        const body = JSON.parse(await readBody(req) || '{}');
        const userOk = secureEqual(body.username || '', ADMIN_USER);
        const passOk = secureEqual(body.password || '', ADMIN_PASSWORD);
        if (!userOk || !passOk) {
          recordFailedLogin(clientIp);
          return sendJson(res, 401, { ok: false, error: 'Username atau password salah' });
        }
        loginAttempts.delete(clientIp);
        const token = crypto.randomBytes(32).toString('hex');
        sessions.set(token, Date.now() + 7 * 24 * 60 * 60 * 1000);
        res.setHeader('Set-Cookie', sessionCookie(req, token));
        return sendJson(res, 200, { ok: true, user: ADMIN_USER });
      }

      if (pathname === '/api/auth/logout' && req.method === 'POST') {
        const token = parseCookies(req).kals_session;
        if (token) sessions.delete(token);
        res.setHeader('Set-Cookie', 'kals_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === '/api/auth/me') {
        return sendJson(res, 200, { ok: true, user: authedUser });
      }

      if (pathname === '/api/logs/ingest' && req.method === 'POST') {
        if (!INGEST_TOKEN) {
          return sendJson(res, 503, { ok: false, error: 'Token ingest belum diset di server (.env KALS_INGEST_TOKEN)' });
        }
        const body = JSON.parse(await readBody(req) || '{}');
        const header = req.headers.authorization || '';
        const bearer = header.startsWith('Bearer ') ? header.slice(7) : '';
        const provided = bearer || String(body.token || '');
        if (!provided || !secureEqual(provided, INGEST_TOKEN)) {
          return sendJson(res, 401, { ok: false, error: 'Token salah' });
        }
        let lines = [];
        if (Array.isArray(body.lines)) lines = body.lines;
        else if (typeof body.line === 'string') lines = [body.line];
        else if (Array.isArray(body.raw)) lines = body.raw;
        lines = lines
          .filter((l) => typeof l === 'string')
          .map((l) => l.replace(/\r$/, '').slice(0, 2000))
          .filter((l) => l.trim().length > 0)
          .slice(0, 500);
        if (lines.length === 0) return sendJson(res, 400, { ok: false, error: 'Tidak ada baris log' });
        fs.mkdirSync(path.dirname(INGEST_FILE), { recursive: true });
        fs.appendFileSync(INGEST_FILE, lines.join('\n') + '\n', 'utf8');
        return sendJson(res, 200, { ok: true, accepted: lines.length });
      }

      if (pathname === '/api/logs/import' && req.method === 'POST') {
        // Import manual dari panel BETESTERS (server game di-host di sana,
        // jadi log aslinya bukan file lokal). Endpoint ini tidak termasuk
        // publicApis, jadi hanya sesi login owner yang bisa memakai.
        // Anti-duplikat: baris yang persis sama dengan yang sudah ada
        // dilewati, supaya salin/tempel yang tumpang-tindih aman diulang.
        const body = JSON.parse(await readBody(req) || '{}');
        let lines = [];
        if (Array.isArray(body.lines)) lines = body.lines;
        else if (typeof body.text === 'string') lines = body.text.split(/\r?\n/);
        else if (typeof body.line === 'string') lines = [body.line];
        lines = lines
          .filter((l) => typeof l === 'string')
          .map((l) => l.replace(/\r$/, '').slice(0, 2000))
          .filter((l) => l.trim().length > 0)
          .slice(0, 500);
        if (lines.length === 0) return sendJson(res, 400, { ok: false, error: 'Tidak ada baris log yang bisa diimpor' });
        const seen = new Set(logs.map((l) => l.raw.trim()));
        const fresh = [];
        let duplicates = 0;
        for (const line of lines) {
          const key = line.trim();
          if (seen.has(key)) { duplicates += 1; continue; }
          seen.add(key);
          fresh.push(line);
        }
        if (fresh.length > 0) {
          fs.mkdirSync(path.dirname(INGEST_FILE), { recursive: true });
          fs.appendFileSync(INGEST_FILE, fresh.join('\n') + '\n', 'utf8');
        }
        const refreshed = readLogs();
        return sendJson(res, 200, { ok: true, accepted: fresh.length, duplicates, submitted: lines.length, totalLogs: refreshed.logs.length });
      }

      if (pathname === '/api/config' && req.method === 'GET') {
        return sendJson(res, 200, { ok: true, ...source });
      }

      if (pathname === '/api/config' && req.method === 'POST') {
        const body = JSON.parse(await readBody(req) || '{}');
        const next = {
          serverName: String(body.serverName || config.serverName).slice(0, 60),
          logFile: String(body.logFile || '').slice(0, 500),
        };
        fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2) + '\n', 'utf8');
        const refreshed = readLogs();
        return sendJson(res, 200, {
          ok: true,
          serverName: next.serverName,
          logFile: refreshed.logFile,
          logFileExists: refreshed.exists,
          totalLogs: refreshed.logs.length,
        });
      }

      if (pathname === '/api/logs') {
        const q = (url.searchParams.get('q') || '').toLowerCase();
        const type = url.searchParams.get('type') || '';
        const limit = Math.min(Math.max(Number(url.searchParams.get('limit') || 200), 1), 1000);
        let filtered = logs;
        if (type && type !== 'all') filtered = filtered.filter((l) => l.type === type);
        if (q) filtered = filtered.filter((l) => l.raw.toLowerCase().includes(q));
        return sendJson(res, 200, { ok: true, ...source, total: filtered.length, logs: filtered.slice(0, limit) });
      }

      if (pathname === '/api/stats') {
        return sendJson(res, 200, { ok: true, stats: buildStats(logs, source) });
      }

      if (pathname === '/api/players') {
        return sendJson(res, 200, { ok: true, ...source, players: buildPlayers(logs) });
      }

      if (pathname === '/api/worlds') {
        return sendJson(res, 200, { ok: true, ...source, worlds: buildWorlds(logs) });
      }

      if (pathname === '/api/items' && req.method === 'GET') {
        const items = readItems();
        return sendJson(res, 200, { ok: true, items, total: items.length });
      }

      if (pathname === '/api/items' && req.method === 'POST') {
        const body = JSON.parse(await readBody(req) || '{}');
        const input = body.item && typeof body.item === 'object' ? body.item : body;
        let cleaned;
        try { cleaned = cleanItem(input); } catch (err) { return sendJson(res, 400, { ok: false, error: err.message }); }
        if (!cleaned.name) return sendJson(res, 400, { ok: false, error: 'Nama item wajib diisi' });
        const items = readItems();
        const item = { id: crypto.randomBytes(6).toString('hex'), createdAt: new Date().toISOString().slice(0, 10), ...cleaned };
        items.unshift(item);
        writeItems(items);
        return sendJson(res, 200, { ok: true, item, total: items.length });
      }

      if (pathname === '/api/items/update' && req.method === 'POST') {
        const body = JSON.parse(await readBody(req) || '{}');
        const items = readItems();
        const idx = items.findIndex((i) => i.id === String(body.id || ''));
        if (idx === -1) return sendJson(res, 404, { ok: false, error: 'Item tidak ditemukan' });
        const input = body.item && typeof body.item === 'object' ? body.item : body;
        let cleaned;
        try { cleaned = cleanItem(input, items[idx]); } catch (err) { return sendJson(res, 400, { ok: false, error: err.message }); }
        if (!cleaned.name) return sendJson(res, 400, { ok: false, error: 'Nama item wajib diisi' });
        items[idx] = { ...items[idx], ...cleaned };
        writeItems(items);
        return sendJson(res, 200, { ok: true, item: items[idx], total: items.length });
      }

      if (pathname === '/api/items/delete' && req.method === 'POST') {
        const body = JSON.parse(await readBody(req) || '{}');
        const items = readItems();
        const next = items.filter((i) => i.id !== String(body.id || ''));
        if (next.length === items.length) return sendJson(res, 404, { ok: false, error: 'Item tidak ditemukan' });
        writeItems(next);
        return sendJson(res, 200, { ok: true, total: next.length });
      }

      return sendJson(res, 404, { ok: false, error: 'API endpoint not found' });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: String(err && err.message ? err.message : err) });
    }
  }

  if (!publicPaths.has(pathname) && !authedUser) {
    if (pathname === '/' || pathname.endsWith('.html')) {
      res.writeHead(302, { Location: '/login.html' });
      return res.end();
    }
    res.writeHead(401, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Unauthorized');
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    return res.end('Method Not Allowed');
  }
  return serveStatic(res, pathname);
});

server.listen(PORT, HOST, () => {
  const config = readConfig();
  const logFile = resolveLogFile(config);
  console.log(`Kal's GTPS Dashboard berjalan di http://${HOST}:${PORT}`);
  console.log(`Log lokal: ${logFile} ${fs.existsSync(logFile) ? '(ditemukan)' : '(belum ada)'}`);
  console.log(`Log ingest: ${INGEST_FILE}`);
  if (USING_DEFAULT_PASSWORD) {
    console.log('PERINGATAN: password masih default (kals123). Ganti di file .env sebelum dashboard dibuka ke internet!');
  }
  if (!INGEST_TOKEN) {
    console.log('PERINGATAN: KALS_INGEST_TOKEN belum diset di .env — forwarder dari PC tidak akan bisa mengirim log.');
  }
});
