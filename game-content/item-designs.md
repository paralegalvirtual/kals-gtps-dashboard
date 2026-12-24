# Rancangan Item + Lock Baru Kal's (Wave 1)

ID usulan adalah slot Type0 (`registerLuaItem`, genap 21000–24999).
Seed item otomatis terdaftar di ID+1. **Selalu cek ID belum dipakai di
panel sebelum memakai usulan ini.**

| ID usulan | Nama | Kategori / Jenis | Rarity | Target cloning di panel | Efek / perilaku | Cara mendapatkan (rancangan) |
|---|---|---|---|---|---|---|
| 21000 | Kal's Starter Lock | Lock Baru / lock | 10 | Small Lock | Mengunci area kecil seperti Small Lock; owner + daftar akses | Klaim sekali per GrowID lewat `/starter` (rancangan) |
| 21002 | Kal's Vault Lock | Lock Baru / lock | 50 | Big Lock | Mengunci area besar seperti Big Lock | Drop event mingguan + toko guild; alternatif craft 10x Big Lock + 5x Diamond Lock |
| 21004 | Kal's Fortress Lock | Lock Baru / lock | 100 | World Lock | Mengunci satu world penuh seperti World Lock | Redeem code event besar / hadiah guild — sengaja tidak dicraft agar langka |
| 21006 | Kal's Blessing Charm | Custom Item / consumable | 40 | Consumable vanilla (mis. Valentine) | Dipakai ke pemain lain: pesan berkah + bonus XP kecil lewat handler script; ke diri sendiri tidak terpakai | Recipe event musiman: 10x Starfruit + 25x Gem di oven event (rancangan) |
| 21008 | Kal's Dawn Wings | Custom Item / clothing | 80 | Sayap vanilla (mis. Angel Wings) | Kosmetik slot sayap, tanpa bonus gameplay | Hadiah event / papan peringkat musim (rancangan) |
| 21010 | Kal's Crystal Block | Custom Item / block | 15 | Blok/crystal vanilla | Blok dekorasi farmable; grow dari seed ID 21011 | Tanam Kal's Crystal Seed lalu panen bloknya (rancangan) |

## Prinsip desain wave 1

- Lock baru adalah **varian tampilan/identitas** di atas perilaku lock
  native (kecil/besar/world). Kekuatan gameplay tidak diubah: tidak ada
  area lock lebih besar dari tier native-nya, supaya ekonomi server aman.
- Tidak ada item yang mencetak gems/currency. Efek paling kuat di wave ini
  adalah bonus XP kecil dari Blessing Charm, sekali pakai dan habis.
- Reward berulang (Starter Lock, Wings) dibatasi per GrowID/event supaya
  tidak bisa difarm tanpa batas.

## Belum termasuk (wave berikutnya, perlu keputusan terpisah)

- Handler pemakaian Blessing Charm (Type0 script / Type1
  `gt.consumable.register`) — butuh pola efek panel Kal's yang terkonfirmasi.
- Role Item `@Mods` dan redeem code pendistribusiannya.
- Trading/Marketplace.
