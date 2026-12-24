# Kal's GTPS — Snapshot Pekerjaan 24 Desember 2026

Dokumen ini untuk memanggil keadaan proyek dengan cepat pada sesi berikutnya.

## Kondisi repo

- Proyek: `C:\Users\DISPARBUD\kals-dashboard`
- Dashboard: `http://127.0.0.1:3000`
- Tunnel: Quick Cloudflare — URL bisa berubah setiap restart
- URL terakhir: `https://francis-adjacent-rating-affiliates.trycloudflare.com`
- GitHub: `https://github.com/paralegalvirtual/kals-gtps-dashboard`
- Branch: `main`
- Checkpoint commit dashboard/log/import/item: `b8e049d`

## Login dashboard

- Username: `admin`
- Password disimpan hanya di file lokal `.env` pada
  `KALS_ADMIN_PASSWORD` — jangan commit/publikasikan ke GitHub.

## Sudah selesai

1. Dashboard GTPS Cloud gaya Kal's.
2. Logs, Player Database, World Manager, Statistics, Console.
3. Import manual log dari panel BETESTERS dengan anti-duplikat.
4. Lima log asli Kalz pernah berhasil diimpor ke `data/logs.jsonl`.
5. Menu Item Manager untuk Custom Item & Lock Baru:
   - tambah/edit/hapus;
   - pencarian/filter;
   - ekspor JSON;
   - template Lua Type0.
6. Paket rancangan enam konten game:
   - Kal's Starter Lock;
   - Kal's Vault Lock;
   - Kal's Fortress Lock;
   - Kal's Blessing Charm;
   - Kal's Dawn Wings;
   - Kal's Crystal Block.

## Folder/berkas penting

- `server.js` — API dashboard, auth, import, item manager.
- `public/app.js` — halaman Item Manager dan fitur dashboard.
- `public/styles.css` — tampilan dashboard.
- `config.json` — nama server/path log lokal.
- `game-content/README.md` — panduan Type0/Type1 dan pemasangan.
- `game-content/item-designs.md` — rancangan 6 item/lock.
- `game-content/kals-custom-items.lua` — template Type0 GTPS Cloud.
- `data/logs.jsonl` — log yang diimport (privat, tidak masuk GitHub).
- `data/items.json` — database desain item (privat, tidak masuk GitHub).
- `README-TANPA-KARTU.md` — jalur Cloudflare tanpa kartu.

## Status game

**Belum terpasang otomatis di server BETESTERS.** Paket ini adalah rancangan
siap disalin. Sebelum dipakai, field cloning/texture/enum harus disalin dari
item sejenis yang sudah ada di panel BETESTERS, lalu ID harus dicek agar belum
dipakai. Jangan memindahkan status "Dipakai di Server" sebelum pengujian di
world test selesai.

## Memanggil pekerjaan ini di sesi baru

Ketik salah satu:

- `lanjutkan pekerjaan Kal's dari snapshot`
- `lanjutkan pengembangan Item Manager dan game Kal's`
- `buka proyek C:\Users\DISPARBUD\kals-dashboard`

Perintah singkat:

```powershell
cd C:\Users\DISPARBUD\kals-dashboard
powershell -ExecutionPolicy Bypass -File .\run-tunnel-quick.ps1
```

Untuk mengembalikan source dari checkpoint Git:

```powershell
git switch main
git reset --hard kals-wp-2026-12-24
git push --force-with-lease origin main
```

Perintah reset di atas bersifat destruktif terhadap source yang belum
commit. Gunakan hanya jika benar-benar ingin mengembalikan repo ke snapshot.
