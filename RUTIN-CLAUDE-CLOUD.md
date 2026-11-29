# Jadwal Konten otomatis di Claude Code Cloud

Tujuan: setiap pagi, tanpa laptop menyala, Claude Code Cloud menjadwalkan konten hari itu ke Repliz, lalu memperbarui website.

| Apa | Berapa kali sehari | Ke mana |
|---|---|---|
| Threads | 3 thread per akun: @edugamelabs.id, @auzanhasfi, @auzan_hasfi, @bidanvirdaa | Repliz → Threads, jam sesuai jadwal (jam terbaik tiap akun) |
| WhatsApp | 1 materi per grup (2 bubble): **Edugame labs 🇲🇾** dan **Edugame labs id 🇲🇨** | Repliz → grup WA, 19:30 WIB / 20:30 Malaysia |
| Website | 1 kali (status "sudah dijadwalkan" diperbarui) | https://jadwal-konten-edugamelabs.netlify.app |
| Instagram & video Bidan Virda | manual oleh Anda | menu "Per hari + preview" di website |

Cukup **satu kali jalan per hari** (pukul 05:00 WIB). Repliz yang menerbitkan setiap post tepat di jamnya. Laptop tidak perlu menyala.

---

## Langkah 1. Isi repo GitHub

Repo: https://github.com/umrohtalk-sys/konten-
Push isi folder ini ke repo itu. Caranya ada di **MULAI-DI-SINI.md** (bisa lewat upload di browser, tanpa Terminal).
Sarankan repo **Private**: Settings → General → Danger Zone → Change visibility → Private.

## Langkah 2. Sambungkan Netlify ke repo (supaya website ikut update)

1. Buka https://app.netlify.com/projects/jadwal-konten-edugamelabs
2. **Project configuration → Build & deploy → Link repository** (atau "Link to Git").
3. Pilih GitHub. Kalau repo umrohtalk-sys belum muncul, klik **Configure Netlify on GitHub** dan beri akses ke akun umrohtalk-sys → pilih `umrohtalk-sys/konten-` → branch `main`.
4. Build command: kosongkan. Publish directory: `site`. Simpan.

Setiap kali Claude Cloud push status ke `main`, Netlify menerbitkan ulang website (±30 detik).

## Langkah 3. Sambungkan GitHub ke Claude Code Cloud (sekali saja)

1. Buka https://claude.ai/code
2. Login claude.ai dengan akun yang sama dengan langganan Claude Anda. Pasang **Claude GitHub App** (https://github.com/apps/claude) di akun GitHub **umrohtalk-sys** dan beri akses ke repo `umrohtalk-sys/konten-`.

## Langkah 4. Environment (kunci Repliz + izin jaringan)

Di https://claude.ai/code → pilih environment di bawah kotak pesan → ikon pengaturan environment:

1. **Network access**: pilih **Limited**, lalu di **Allowed domains** tambahkan satu baris:
   ```
   api.repliz.com
   ```
   (Biarkan "Allow package managers" tercentang. GitHub sudah diizinkan dari awal.)
2. **Environment variables** (pilih SALAH SATU cara):

   **Cara A (paling mudah):** isi satu baris
   ```
   REPLIZ_AUTH=Basic <kunci Repliz Anda>
   ```
   Kunci lengkapnya (yang dimulai `Basic ...`) ada di file `~/Downloads/kunci-api-20261123-0604-semua-layanan/KUNCI-API.md`, bagian "Repliz MCP", atau Repliz → Settings → Public API.

   **Cara B (lebih aman, kunci tidak pernah masuk mesin cloud):** di **Network secrets** tambah secret:
   - Allowed websites: `api.repliz.com`
   - Header name: `Authorization`, Prefix: `Basic`
   - Secret: bagian SETELAH kata `Basic ` dari kunci Anda

   lalu di **Environment variables** isi:
   ```
   REPLIZ_LEWAT_PROXY=1
   ```
3. Simpan. Beri nama environment, misalnya `jadwal-konten`.

## Langkah 5. Buat tugas terjadwal (scheduled task)

Buka https://claude.ai/code/routines → **New task** → **Set up manually**:

| Kolom | Isi |
|---|---|
| Name | `Posting harian Threads + WA` |
| Repository | `umrohtalk-sys/konten-` |
| Cloud environment | `jadwal-konten` (dari Langkah 4) |
| Trigger | Schedule → custom cron: `CRON_TZ=Asia/Jakarta 0 5 * * *` (setiap hari 05:00 WIB). Atau preset **Daily** jam 05:00 bila zona waktu akun Anda WIB. |
| Model | Sonnet (cukup, lebih hemat) |
| Prompt | salin SELURUH blok di bawah ini |

```text
Kamu menjalankan posting harian Jadwal Konten di repo ini. Kerjakan langsung tanpa bertanya.

1. Jalankan: node otomasi/posting-harian.mjs
   - Skrip ini menjadwalkan konten HARI INI (zona WIB) ke Repliz: 3 thread per akun Threads dan 1 materi (2 bubble) per grup WhatsApp, sesuai site/data/jadwal.json dan otomasi/config.json.
   - Skrip aman diulang: yang sudah tercatat di site/data/status.json atau sudah ada di Repliz dilewati.
   - JANGAN mengubah isi konten, jadwal.json, config.json, atau skrip. JANGAN memposting dengan cara lain selain skrip ini. JANGAN menyentuh Instagram.
2. Kalau skrip berhenti karena error jaringan/HTTP 5xx, tunggu 1 menit lalu jalankan sekali lagi. Kalau masih gagal, lanjut ke langkah 3 tetap dengan hasil yang ada.
   Kalau pesan error menyebut REPLIZ_AUTH belum diisi atau HTTP 401/403, berhenti dan laporkan: "Kunci Repliz di environment belum benar."
3. Simpan hasil ke website: git add site/data/status.json otomasi/log
   lalu commit dengan pesan "Posting harian <tanggal WIB>" dan push langsung ke branch main (bukan branch baru, bukan pull request). Kalau push ditolak karena main berubah, git pull --rebase lalu push lagi.
4. Laporan akhir dalam Bahasa Indonesia, singkat: berapa terjadwal, berapa dilewati, berapa gagal (beserta alasannya), dan jam posting pertama/terakhir hari ini.
```

Klik **Create**. Lalu tekan **Run now** sekali untuk mencoba, dan buka **History** untuk membaca laporannya.

---

## Cek hasil

- **Website:** https://jadwal-konten-edugamelabs.netlify.app → konten yang sudah terjadwal tampil pudar/bertanda; di sidebar tertulis "posting otomatis terakhir …".
- **Repliz:** menu Schedule menampilkan 12 thread + 4 pesan WA untuk hari itu.
- **Log rinci:** file `otomasi/log/<tanggal>.json` di repo.

## Mengatur

| Mau | Caranya |
|---|---|
| Hentikan satu akun (mis. Bidan Virda sebelum dicek bidan) | `otomasi/config.json` → `"@bidanvirdaa": { ..., "aktif": false }`, commit & push |
| Hentikan grup WA | `config.json` → `whatsapp.grup.ms.aktif` / `id.aktif` = false |
| Ubah jam kirim WA | `config.json` → `jamUTC` (WIB − 7 jam; 12:30 UTC = 19:30 WIB) |
| Hentikan semua | https://claude.ai/code/routines → pause task |
| Coba tanpa mengirim | `node otomasi/posting-harian.mjs --uji` |
| Batalkan post yang sudah terjadwal | hapus di Repliz → Schedule (atau di Threads Studio Comment Center) |

## Catatan penting

- **Batas Threads 500 huruf per post** sudah dicek; post yang lebih panjang otomatis DILEWATI (tidak dipotong) dan muncul sebagai "gagal" di laporan.
- **Isi Bidan Virda** ditulis AI dari 100 judul FYP + artikel. Sebaiknya Virda membaca dulu; matikan `@bidanvirdaa` di config.json kalau belum siap.
- **Materi WA** ditulis AI dari artikel docs.edugamelabs.com; cerita pembuka berupa skenario umum, bukan kisah nyata.
- **ID grup WA** diambil dari daftar grup Repliz: `Edugame labs 🇲🇾` (120363429920546325@g.us) dan `Edugame labs id 🇲🇨` (120363411282580589@g.us). Pastikan dua grup ini memang grup komunitas yang dimaksud.
- **Pemakaian kuota:** setiap run memakai kuota langganan Claude yang sama dengan sesi biasa (satu run ±beberapa menit).
- **Izin:** tugas terjadwal berjalan otomatis dalam *auto mode*; tindakan yang dianggap berisiko bisa tetap menunggu persetujuan di halaman run. Prompt di atas sengaja hanya menjalankan satu skrip + satu push.
- **Jadwal berakhir 30 Desember 2026.** Setelah itu skrip tidak mengirim apa pun sampai `site/data/jadwal.json` diisi periode baru.
