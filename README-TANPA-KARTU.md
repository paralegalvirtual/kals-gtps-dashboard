# Dashboard Kal's Tanpa Kartu Kredit — Tunnel di PC Sendiri

Jalur ini untuk kondisi **tidak punya kartu kredit/debit sama sekali**.
Oracle Cloud ditinggalkan (daftarnya wajib verifikasi kartu), lalu dashboard
dijalankan di PC yang sama dengan game server dan dibuka ke internet lewat
**Cloudflare Quick Tunnel** — gratis, tanpa kartu, tanpa akun Cloudflare,
tanpa domain.

```
PC kamu (game server + dashboard di 127.0.0.1:3000)
        |
        +-- cloudflared tunnel --url http://127.0.0.1:3000
        |
        v
https://<kata-acak>.trycloudflare.com  (kamu buka dari HP/browser mana saja)
```

## Yang berubah dibanding jalur Oracle

| | Oracle VPS | Tanpa kartu (ini) |
|---|---|---|
| Kartu kredit/debit | Wajib verifikasi | **Tidak perlu** |
| Biaya | Gratis (Always Free) | Gratis |
| PC rumah harus menyala | Tidak (di VPS) | **Ya** — tapi game server juga di PC ini, jadi selama server main menyala dashboard ikut menyala |
| URL | IP VPS tetap | URL trycloudflare **berubah setiap tunnel restart** |
| Data log | File di VPS | File di PC ini (aman, tidak hilang saat restart) |

## Cara menjalankan

Syarat: Node.js sudah terpasang (dashboard ini tanpa dependensi npm).

```powershell
cd C:\Users\DISPARBUD\kals-dashboard

# 1) File .env lokal (password + token acak, gitignored)
copy .env.example .env
# edit .env: KALS_ADMIN_PASSWORD dan KALS_INGEST_TOKEN wajib diganti

# 2) (Sekali saja) unduh cloudflared resmi ke folder tools\
#    https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe
#    simpan sebagai tools\cloudflared.exe

# 3) Jalankan dashboard + tunnel sekaligus
powershell -ExecutionPolicy Bypass -File .\run-tunnel-quick.ps1
```

Output yang dicari:

```
https://xxx-yyy-zzz.trycloudflare.com
```

Buka URL itu dari browser/HP, login dengan username/password dari `.env`.
URL terakhir juga tersimpan di `data\cloudflared.log`.

## Menghubungkan log game server asli (BETESTERS)

Server game Kal's di-host di panel **BETESTERS GTPS Cloud**, jadi log
aslinya bukan file di PC ini (sudah diverifikasi: tidak ada file log
server maupun proses server game lokal). Jalur resminya sekarang:

1. Buka dashboard Kal's → menu **Import Log BETESTERS**.
2. Buka panel BETESTERS → **Logs**, salin baris log-nya
   (`Ctrl+C`), tempel di kotak import — atau pilih file `.log/.txt`
   salinanmu.
3. Klik **Import Log**. Baris masuk ke `data\logs.jsonl` dan langsung
   muncul di Logs / Player Database / World Manager / Statistics.
   Import bersifat **anti-duplikat** (baris yang persis sama dilewati),
   jadi aman mengulang salinan yang tumpang-tindih berkali-kali.

Catatan: nomor player/world dan email/IP/RID di data asal BETESTERS
akan tampil apa adanya — itu memang isi log servernya.

Alternatif lama tetap tersedia untuk masa depan bila game server
berjalan di PC ini: isi `config.json` → `logFile` dengan path file log
lokal, atau jalankan forwarder dengan
`forwarder/config.json` berisi `dashboardUrl: http://127.0.0.1:3000` dan
token yang sama dengan `KALS_INGEST_TOKEN` di `.env` (log masuk lewat
`POST /api/logs/ingest`). `data\server.log` yang dulu berisi contoh
tersensor telah dikosongkan supaya tidak tercampur dengan data asli;
salinannya tersimpan di `data\server.example.log`.

## Nyalakan otomatis saat PC/login menyala (opsional)

Buat shortcut ke dua script ini di folder Startup
(Win+R → `shell:startup`), atau buat Task Scheduler "At log on":

1. `start-dashboard.ps1` — menyalakan dashboard lokal.
2. `run-tunnel-quick.ps1` — menyalakan tunnel (URL baru akan tercetak di
   `data\cloudflared.log`; URL lama tidak berlaku lagi).

## Keamanan (penting, karena URL-nya publik)

- Login dashboard adalah satu-satunya pengaman. Password dari `.env` wajib kuat dan rahasia.
- Percobaan login dibatasi: 10x gagal dalam 5 menit → diblokir 5 menit (429).
- URL trycloudflare bersifat acak, tapi **perlakukan sebagai rahasia** — jangan bagikan ke publik. Log dashboard berisi email/IP/RID pemain.
- Tunnel hanya meneruskan `127.0.0.1:3000`; dashboard tidak terbuka langsung ke LAN/internet tanpa tunnel.
- Kalau nanti punya domain sendiri, Cloudflare Tunnel named bisa dipakai supaya URL-nya tetap — akun Cloudflare gratis tanpa kartu tetap cukup.

## Alternatif lebih privat: Tailscale (tanpa kartu juga)

Kalau hanya kamu sendiri yang perlu membuka dashboard (dari HP/laptopmu),
Tailscale gratis tanpa kartu lebih aman: dashboard tidak dipublikasikan ke
internet sama sekali, hanya bisa dibuka perangkat yang login ke tailnet-mu
(`tailscale serve`/https). URL publik tidak ada sama sekali sehingga tidak
ada risiko brute-force login dari orang asing.
