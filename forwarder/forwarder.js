#!/usr/bin/env node
/*
 * Kal's GTPS Log Forwarder (jalan di PC kamu, bersebelahan dengan game server)
 *
 * Cara pakai:
 *   1. Salin config.example.json menjadi config.json di folder ini.
 *   2. Isi dashboardUrl (alamat dashboard online kamu, contoh http://IP_VPS:3000),
 *      token (sama persis dengan KALS_INGEST_TOKEN di .env server),
 *      dan logFile (path file log asli server game Kal's di PC ini).
 *   3. Jalankan:  node forwarder.js     (atau klik run-forwarder.ps1)
 *
 * Script ini membaca baris log baru dari file log dan mengirimnya ke
 * dashboard tiap beberapa detik. Posisi terakhir disimpan di state.json,
 * jadi tidak ada baris yang terkirim dua kali / terlewat setelah restart.
 */
const fs = require('node:fs');
const path = require('node:path');

const DIR = __dirname;
const CONFIG_PATH = path.join(DIR, 'config.json');

if (!fs.existsSync(CONFIG_PATH)) {
  console.error('config.json belum ada. Salin config.example.json menjadi config.json lalu isi token & path log-nya.');
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
const dashboardUrl = String(config.dashboardUrl || '').replace(/\/$/, '');
const token = String(config.token || '');
const logFile = String(config.logFile || '');
const stateFile = config.stateFile ? path.resolve(DIR, config.stateFile) : path.join(DIR, 'state.json');
const intervalMs = Math.max(500, Number(config.intervalMs || 2000));

if (!dashboardUrl || dashboardUrl.includes('SERVER_IP') || dashboardUrl.includes('GANTI')) {
  console.error('dashboardUrl belum diisi dengan benar di config.json (contoh: http://123.45.67.89:3000).');
  process.exit(1);
}
if (!token || token.includes('GANTI')) {
  console.error('token belum diisi. Samakan dengan KALS_INGEST_TOKEN di .env server dashboard.');
  process.exit(1);
}
if (!logFile) {
  console.error("logFile belum diisi. Isi dengan path file log server game Kal's di PC ini.");
  process.exit(1);
}

function loadState() {
  try {
    const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    if (state.logFile !== logFile) return { logFile, offset: 0 };
    return state;
  } catch {
    return { logFile, offset: 0 };
  }
}

function saveState(state) {
  const tmp = stateFile + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmp, stateFile);
}

let state = loadState();
let ticking = false;
let missingWarned = false;

async function postLines(lines) {
  const res = await fetch(`${dashboardUrl}/api/logs/ingest`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ lines }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(`Server menolak (${res.status}): ${data.error || 'tidak diketahui'}`);
  }
  return data;
}

function readChunk(offset, size) {
  const length = size - offset;
  const buffer = Buffer.alloc(length);
  const fd = fs.openSync(logFile, 'r');
  try {
    fs.readSync(fd, buffer, 0, length, offset);
  } finally {
    fs.closeSync(fd);
  }
  return buffer;
}

async function tick() {
  if (ticking) return;
  ticking = true;
  try {
    if (!fs.existsSync(logFile)) {
      if (!missingWarned) {
        console.log(`Menunggu file log: ${logFile}`);
        missingWarned = true;
      }
      return;
    }
    missingWarned = false;
    const { size } = fs.statSync(logFile);

    if (size < state.offset) {
      console.log('File log terlihat ter-reset/terotasi — mulai membaca dari awal.');
      state.offset = 0;
    }
    if (size === state.offset) return;

    const chunkStart = state.offset;
    const buffer = readChunk(state.offset, size);
    const text = buffer.toString('utf8');

    // Hanya proses baris utuh (diakhiri newline). Sisanya menunggu tick berikutnya,
    // supaya baris yang sedang ditulis game server tidak terpotong.
    const segments = text.match(/[^\r\n]*(?:\r\n|\n)/g) || [];
    if (segments.length === 0) return;

    let consumed = 0;
    for (let i = 0; i < segments.length; i += 100) {
      const batchSegments = segments.slice(i, i + 100);
      const batchLines = batchSegments.map((s) => s.replace(/\r?\n$/, '')).filter((l) => l.trim().length > 0);
      const batchBytes = batchSegments.reduce((sum, s) => sum + Buffer.byteLength(s, 'utf8'), 0);
      if (batchLines.length > 0) {
        const result = await postLines(batchLines);
        console.log(`Terkirim ${result.accepted} baris log ke dashboard.`);
      }
      consumed += batchBytes;
      state.offset = chunkStart + consumed;
      saveState(state);
    }
  } catch (err) {
    console.error(`[forwarder] ${err.message} — coba lagi sebentar lagi…`);
  } finally {
    ticking = false;
  }
}

console.log("Kal's Log Forwarder berjalan.");
console.log(`  Dashboard : ${dashboardUrl}`);
console.log(`  Log file  : ${logFile}`);
console.log(`  Posisi    : byte ${state.offset}`);
console.log('Tekan Ctrl+C untuk berhenti.');

tick();
setInterval(tick, intervalMs);

process.on('SIGINT', () => {
  saveState(state);
  console.log('\nForwarder berhenti. Posisi terakhir tersimpan.');
  process.exit(0);
});
process.on('SIGTERM', () => {
  saveState(state);
  process.exit(0);
});
