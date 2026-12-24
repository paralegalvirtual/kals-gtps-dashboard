# Kal's GTPS Dashboard — Oracle Cloud Always Free

Dashboard web untuk server **Kal's** (Growtopia Private Server di PC kamu),
di-hosting di **server gratisan Oracle Cloud Always Free** supaya online 24 jam
dan bisa dibuka dari mana saja lewat browser.

Arsitekturnya:

```
PC kamu (game server Kal's + forwarder)          Oracle Cloud (VPS gratis)
--------------------------------------          -------------------------
file log server  --(POST /api/logs/ingest)-->    dashboard + data/log
Node forwarder (token rahasia)                   login password owner
```

## Isi repo

| File/Folder | Fungsi |
|---|---|
| `server.js` | Backend Node.js tanpa dependensi: login, API logs/stats/players/worlds, endpoint ingest log dari forwarder |
| `public/` | Tampilan dashboard (sidebar GTPS Cloud: General, Premium, Databases, Roles & Security, Resource Manager, Settings, Development, Extra Stuff, Tutorials, Miscellaneous) |
| `forwarder/` | Script kecil di PC kamu yang membaca file log server game dan mengirim baris baru ke dashboard online |
| `deploy/oracle-setup.sh` | Script instalasi 1 perintah di VM Oracle (Node + systemd service + firewall + generate password & token) |
| `README-DEPLOY-ORACLE.md` | Panduan lengkap: GitHub → Oracle VM → deploy → hubungkan forwarder |

## Menjalankan lokal (tes di PC, sebelum deploy)

```powershell
# 1) Buat file .env dari contoh, isi password & token buatan sendiri
copy .env.example .env
# edit .env: KALS_ADMIN_PASSWORD dan KALS_INGEST_TOKEN

# 2) Jalankan
npm start
```

Buka `http://127.0.0.1:3000`, login dengan user/password dari `.env`.

## Halaman yang sudah berfungsi

- **Home** — ringkasan server, aktivitas terakhir, status koneksi
- **Logs** — log langsung dari server: pencarian, filter tipe (GrowID/Entered World/Login/Chat/dll), auto-refresh 3 detik, Detail (email/IP/RID/world), Salin baris
- **Import Log BETESTERS** — tempel/pilih file baris log dari panel BETESTERS (anti-duplikat); sumber log utama Kal's saat ini
- **Item Manager** — database desain Custom Item & Lock Baru Kal's (tambah/edit/hapus, cari/filter, export JSON, template Lua Type0); paket kontennya di `game-content/`
- **Action Logs**, **Statistics** (per tipe & per jam, top world/pemain)
- **Player Database**, **World Manager** — otomatis dari log
- **Console** — `help`, `status`, `stats`, `logs`, `players`, `broadcast` (pratinjau)
- **Team Members, Role Manager, Title Manager, Custom Items** (Trading/Lock Baru/Custom Item/Roles Baru Kal's) — CRUD tersimpan di browser
- **Feature Manager** — toggle fitur Kal's
- **Redeem Codes** — generate kode `KALS-XXXXXXXX`
- **Configuration** — nama server & path log lokal (opsional)

Halaman lain di menu sudah ada kerangkanya dan aktif setelah terhubung ke
database/config server Kal's.

## API

Semua endpoint dashboard diproteksi login, kecuali ingest (token) dan health dasar:

- `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me`
- `GET /api/logs?q=&type=&limit=` · `GET /api/stats` · `GET /api/players` · `GET /api/worlds`
- `POST /api/logs/ingest` — header `Authorization: Bearer <KALS_INGEST_TOKEN>`, body `{ "lines": ["...", "..."] }`
- `POST /api/logs/import` — khusus sesi login owner (menu Import Log BETESTERS), body `{ "lines": [...] }`, anti-duplikat
- `GET /api/items` · `POST /api/items` · `POST /api/items/update` · `POST /api/items/delete` — database desain item/lock (sesi login)

## Keamanan (penting)

- Log server berisi **email, IP, dan RID pemain** — dashboard diproteksi password, jangan bagikan password & token ke siapa pun.
- File `.env` (password + token) **tidak pernah** masuk GitHub (sudah di-.gitignore).
- Ganti password default sebelum VM bisa diakses internet. Script deploy meng-generate password & token acak otomatis ke `.env` di server (chmod 600).

## Deploy ke Oracle

Ikuti **README-DEPLOY-ORACLE.md** langkah demi langkah:

1. Push repo ini ke GitHub kamu.
2. Buat VM **Always Free** di Oracle Cloud, buka port **3000** di Security List.
3. SSH ke VM → `git clone` repo → `bash deploy/oracle-setup.sh` → catat password & token yang digenerate.
4. Di PC kamu: isi `forwarder/config.json` (URL dashboard + token + path log server), jalankan `forwarder\run-forwarder.ps1`.
5. Buka `http://IP_VPS:3000` — log Kal's langsung mengalir masuk.
