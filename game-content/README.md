# Paket Konten Game Kal's — Custom Item + Lock Baru

Paket rancangan pengembangan server Kal's. Enam desain di sini **sama persis**
dengan seed awal di dashboard Kal's menu **Item Manager**
(`data/items.json`, dibuat pertama kali dari `server.js: defaultItems()`).

## Status kejujuran paket ini

- Item berikut **belum ada di dalam game**. Ini rancangan + template, bukan
  item yang sudah terpasang di server BETESTERS.
- Tidak ada kode server/lua game Kal's di PC ini, jadi pemasangan dilakukan
  lewat panel BETESTERS oleh pemilik server, lalu diuji di world test.
- Dashboard Kal's hanya mencatat desainnya. Mengubah status di dashboard
  menjadi "Dipakai di Server" hanya boleh setelah benar-benar terpasang
  dan teruji di panel.

## Dua jalur resmi di dokumentasi GTPS Cloud

Dokumentasi: https://dash.gtps.cloud/docs

1. **Type0 (panel/Lua asli)** — `registerLuaItem(config)` di Lua Scripts.
   - `id` wajib **genap 21000–24999**, item dan seed-nya (ID+1) terdaftar.
   - **Semua** field wajib ada: `id, effect_id, editable_type, item_category,
     action_type, name, texture, texture_hash, item_kind, texture_x,
     texture_y, collision_type, extra_file, break_hits, reset_time, grow_time,
     clothing_type, rarity, description, on_equip, on_remove, playmod, chi,
     is_farmable, hit_sound_type, extra_options, extra_options_2,
     punch_options, audio_volume, seed_base, seed_overlay, tree_base,
     tree_leaves, seed_color_r/g/b/a, tree_color_r/g/b/a`.
   - Nilai enum/texture yang benar **tidak ditebak** di paket ini. Cara
     resminya: clone/lihat item sejenis yang sudah ada di panel
     (Small/Big/World Lock untuk lock, consumable vanilla untuk consumable,
     sayap vanilla untuk wings), salin nilai field selain
     `id/name/rarity/description`, baru ganti identitas Kal's-nya.
2. **Type1 / GrowBuildo** — item katalog diterbitkan panel, Lua hanya membaca
   (`gt.items.get/search`) dan mendaftarkan handler pemakaian
   (`gt.consumable.register`, ID 1–65535, item harus `TYPE_CONSUMABLE`).
   Lock Type1 dibaca/diubah lewat `gt.lock.get/set_access/transfer/remove`;
   perilaku lock-nya melekat di definisi katalog item lock native.

Panel BETESTERS Kal's memiliki menu Item Manager dan Lua Scripts seperti
dashboard Type0. Sebelum memakai template Lua di paket ini, pastikan di
panel: Lua editor Kal's memakai gaya Type0 (`registerLuaItem`) atau Type1
(`@Server` + `gt.*`). Screenshot form Item Manager/Lua editor akan
menentukan jalur finalnya.

## Checklist pasang (per item)

1. Di panel BETESTERS → Item Manager, cari ID usulan paket ini
   (21000, 21002, 21004, 21006, 21008, 21010). Jika sudah dipakai item lain,
   **pilih ID genap lain** dan ubah di dashboard Kal's — jangan ditimpa.
2. Buka item sejenis (target cloning di `item-designs.md`), catat semua
   field wajibnya selain id/nama/rarity/deskripsi.
3. Isi nilai TODO di `kals-custom-items.lua`, atau isi form Item Manager
   panel dengan data dari `item-designs.md`.
4. Simpan/aktifkan script atau item di panel, reload items bila panel
   menyediakan tombolnya.
5. Uji di world test dengan akun uji: ambil item, pasang/tempatkan,
   untuk lock uji kunci, daftar akses, dan transfer; untuk consumable uji
   pemakaian ke diri sendiri dan ke pemain lain; untuk wings uji equip.
6. Baru ubah status item di dashboard Kal's menjadi "Dipakai di Server",
   catat tanggal/hasil uji di kolom catatan.

Referensi dokumentasi yang dipakai menyusun paket ini:

- Global Functions (Type0), `registerLuaItem`:
  https://dash.gtps.cloud/docs/globals
- Item class (Type0): https://dash.gtps.cloud/docs/item
- Item definitions & name search (Type1):
  https://dash.gtps.cloud/docs/type1/reference/server/lua-items-api
- Custom consumable use (Type1):
  https://dash.gtps.cloud/docs/type1/reference/server/lua-consumable-api
- World and area locks (Type1):
  https://dash.gtps.cloud/docs/type1/reference/server/lua-lock-api
