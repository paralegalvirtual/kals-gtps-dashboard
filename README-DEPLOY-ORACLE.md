# Panduan Deploy — Dashboard Kal's di Oracle Cloud Always Free

Target akhir: dashboard Kal's online 24 jam di VPS gratis Oracle, dan log dari
game server di PC kamu terkirim otomatis ke sana lewat forwarder.

Yang kamu kerjakan sendiri (butuh akun & verifikasi milikmu): **langkah 1 dan 2**.
Sisanya tinggal copy-paste perintah yang sudah disiapkan.

---

## Langkah 1 — Push kode ke GitHub kamu

Kode dashboard sudah disiapkan sebagai repo git lokal di folder ini.
Di GitHub, buat repo baru kosong (tanpa README/LICENSE agar tidak konflik):

- Nama repo disarankan: `kals-gtps-dashboard`
- Visibilitas: **Private** lebih aman (kode dashboardmu tidak untuk publik)

Lalu dari folder ini di PC kamu (PowerShell):

```powershell
cd C:\Users\DISPARBUD\kals-dashboard
git remote add origin https://github.com/<username-github-kamu>/kals-gtps-dashboard.git
git push -u origin main
```

(Repo lokal sudah di-init dan di-commit; `.env`, token forwarder, dan data log asli otomatis tidak ikut ter-push karena .gitignore.)

## Langkah 2 — Buat VM Always Free di Oracle Cloud

1. Daftar di <https://www.oracle.com/cloud/free/> → pilih region terdekat dari rumahmu (mis. **Singapore**). Region tidak bisa diganti setelah akun jadi — pilih yang benar.
2. Selesaikan verifikasi (Oracle kadang meminta verifikasi kartu untuk Always Free — tier gratis tidak didebit).
3. Console → **Compute → Instances → Create instance**:
   - Name: `kals-dashboard`
   - Image: **Ubuntu 22.04** (atau 24.04)
   - Shape: centang yang bertanda **Always Free eligible**:
     - Pilihan A (disarankan): `VM.Standard.A1.Flex` — ARM, **2 OCPU / 12 GB RAM** (kuota gratis Always Free A1 per 2026: 1.500 OCPU-hours & 9.000 GB-hours/bulan — jangan lebih besar dari ini agar tetap gratis).
     - Pilihan B: `VM.Standard.E2.1.Micro` — AMD x86 kecil (1 OCPU / 1 GB), selalu ada kuotanya.
   - Networking: **Assign a public IPv4 address** (centang).
   - SSH key: **Generate a key pair** → **Download private key** (.key) dan simpan baik-baik. Ini kunci masuk VM-mu.
4. Instance jadi → catat **IP publik**-nya (mis. `129.123.x.x`).

> Catatan kapasitas: kadang muncul error "out of host capacity" untuk shape A1 di region tertentu. Coba lagi nanti, coba shape E2.1.Micro, atau coba region terdekat lain yang masih masuk Always Free. Ini masalah kuota Oracle, bukan error kode.

## Langkah 3 — Buka port 3000 di Security List Oracle

Port 3000 diblokir Oracle secara default meskipun di VM sudah dibuka. Dari detail instance:

1. **Networking → Virtual Cloud Network** (klik nama VCN-nya) → **Security Lists** → klik security list default.
2. **Add Ingress Rules**:
   - Source CIDR: `0.0.0.0/0`
   - IP Protocol: TCP
   - Destination Port Range: `3000`
3. Simpan. (Port 22/SSH biasanya sudah terbuka default.)

## Langkah 4 — Masuk VM via SSH dari PC kamu

Di PowerShell (Windows punya OpenSSH bawaan). Ganti IP dan path file .key kamu:

```powershell
ssh -i "C:\Users\DISPARBUD\Downloads\<file-private-key>.key" ubuntu@<IP_PUBLIK_VM>
```

Pertama kali akan ditanya `Are you sure you want to continue connecting?` → ketik `yes`.

## Langkah 5 — Install dashboard di VM (1 perintah)

Di dalam SSH:

```bash
git clone https://github.com/<username-github-kamu>/kals-gtps-dashboard.git
cd kals-gtps-dashboard
bash deploy/oracle-setup.sh
```

Script akan: install Node.js 22 bila belum ada, membuat `.env` berisi
**password dashboard acak + ingest token acak**, memasang service systemd
(`kals-dashboard`, otomatis hidup lagi setelah VM restart), dan membuka
port 3000 di firewall VM (ufw).

**Catat username, password, dan ingest token yang dicetak script** — simpan di tempat aman, jangan dibagikan. Password & token juga tersimpan di `~/kals-dashboard/.env` (chmod 600) bila suatu saat perlu dilihat lagi:

```bash
cat ~/kals-dashboard/.env
```

Cek service:

```bash
sudo systemctl status kals-dashboard
curl http://127.0.0.1:3000/api/health
```

## Langkah 6 — Buka dashboardnya

Browser kamu:

```
http://<IP_PUBLIK_VM>:3000
```

Login dengan username/password dari langkah 5. Halaman harus tampil normal
(kosong untuk log ingest, sampai forwarder menyala).

## Langkah 7 — Nyalakan forwarder di PC kamu (pengirim log)

Di PC yang menjalankan game server Kal's:

1. Buka folder `kals-dashboard\forwarder\`.
2. Salin `config.example.json` menjadi `config.json`, lalu isi:

```json
{
  "dashboardUrl": "http://<IP_PUBLIK_VM>:3000",
  "token": "<KALS_INGEST_TOKEN dari .env server>",
  "logFile": "C:\\path\\ke\\folder\\server\\kals\\server.log",
  "stateFile": "state.json",
  "intervalMs": 2000
}
```

`logFile` = path **file log asli game server Kal's** di PC ini (file teks yang
berisi baris seperti `... Player Kalz ... logged into the server`). Kalau tidak
tahu file log servermu di mana, lihat folder tempat executable server Kal's
berada — biasanya log tersimpan di folder yang sama.

3. Jalankan:

```powershell
cd C:\Users\DISPARBUD\kals-dashboard\forwarder
powershell -ExecutionPolicy Bypass -File .\run-forwarder.ps1
```

Output benar terlihat seperti:

```
Kal's Log Forwarder berjalan.
Terkirim 3 baris log ke dashboard.
```

4. **Tes:** login ke game Kal's (mastinya akun Kalz), tunggu ±5 detik, lalu
   refresh halaman **Logs** di dashboard online. Baris login / masuk world /
   GrowID harus muncul. Player Database & Statistics ikut terisi otomatis.

Posisi baca terakhir disimpan di `forwarder\state.json`, jadi forwarder boleh
dimatikan/dinyalakan lagi tanpa mengirim log yang sama dua kali. Hapus
`state.json` hanya bila ingin mengirim ulang seluruh isi file log dari awal.

**Opsional — nyala otomatis saat PC dinyalakan:** buat shortcut
`run-forwarder.ps1` di folder Startup (Win+R → `shell:startup`), atau buat
Task Scheduler trigger "At log on". Forwarder harus berjalan selama game
server menyala; kalau PC mati, game server juga mati — dashboard di Oracle
tetap online dan log terakhir tetap tersimpan di sana.

## Langkah 8 — (Opsional, nanti) Domain & HTTPS gratis

Dashboard via `http://IP:3000` sudah berfungsi dan terproteksi password.
Kalau nanti mau rapi (`https://dashboard.kals.<domain>`), cara termudah dan
tetap gratis:

- **Cloudflare Tunnel** (cloudflared) — tidak perlu buka port, HTTPS otomatis, IP VM tidak terekspos.
- Atau nginx reverse-proxy + Certbot (butuh domain).

Minta saja nanti, saya buatkan panduannya sesuai kondisimu.

---

## Troubleshooting

| Gejala | Penyebab & perbaikan |
|---|---|
| Browser timeout / tidak bisa dibuka | Security List Oracle belum membuka TCP 3000 (langkah 3), atau ufw belum dibuka. Cek `sudo systemctl status kals-dashboard` dan `sudo ufw status`. |
| Login ditolak | Username/password salah. Lihat lagi `cat ~/kals-dashboard/.env`. Ganti password sengaja: edit `.env` lalu `sudo systemctl restart kals-dashboard`. |
| Forwarder: `Server menolak (401): Token salah` | Token di `forwarder\config.json` tidak sama dengan `KALS_INGEST_TOKEN` di `.env` server. |
| Forwarder: `Server menolak (503)` | Token ingest belum diset di server. Cek `.env` di VM, restart service. |
| Logs kosong padahal forwarder jalan | `logFile` salah path, atau game server menulis log ke file/cara lain. Bandingkan dengan file yang benar-benar bertambah isinya saat kamu login game. |
| Logs masuk tapi dobel | `state.json` terhapus / forwarder restart dari offset 0. Biarkan state.json apa adanya; hapus state hanya bila memang mau kirim ulang dari awal. |
| Dashboard lambat/mati sesaat | VM Always Free E2.1.Micro (RAM 1 GB) memang kecil. Shape A1.Flex lebih lega. Cek `htop` di VM. |
| VM tidak bisa dibuat ("out of host capacity") | Kuota region penuh. Coba jam lain, shape E2.1.Micro, atau region Always Free lain. |

## Keamanan ringkas

- `.env` berisi password + token: **jangan pernah** dibagikan / di-commit.
- Port 3000 terbuka ke internet, tapi semua halaman & API (selain health dasar)
  wajib login. Endpoint ingest wajib token.
- Log yang tersimpan di VM berisi email/IP/RID pemain — perlakukan file
  `data/logs.jsonl` di VM sebagai data sensitif.
