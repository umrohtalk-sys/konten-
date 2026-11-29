# MULAI DI SINI · Jadwal Konten otomatis

Folder ini sudah lengkap. Anda cukup:
**(1) push folder ini ke repo `umrohtalk-sys/konten-`, (2) pasang tugas harian di Claude Code Cloud.**
Setelah itu setiap pagi 05:00 WIB Claude Cloud menjadwalkan 3 thread per akun Threads + 1 materi per grup WhatsApp ke Repliz, lalu memperbarui website. Laptop tidak perlu menyala.

---

## 1. Push folder ini ke GitHub (pilih satu cara)

### Cara A · Lewat browser (paling mudah, tanpa Terminal)
1. Login GitHub sebagai **umrohtalk-sys**, buka https://github.com/umrohtalk-sys/konten-
2. Klik link **uploading an existing file** (atau **Add file → Upload files**).
3. Di Finder, buka folder ini, tekan **Cmd + A** (pilih semua), lalu SERET ke halaman GitHub.
   Pastikan folder `site` dan `otomasi` ikut terunggah (GitHub mempertahankan isi foldernya).
4. Di bawah, tulis pesan "Isi awal Jadwal Konten", pilih **Commit directly to the main branch**, klik **Commit changes**.

### Cara B · Lewat Terminal (komputer yang login GitHub umrohtalk-sys)
```bash
cd "<lokasi folder ini>"
git init -b main
git add -A
git commit -m "Isi awal Jadwal Konten"
git remote add origin https://github.com/umrohtalk-sys/konten-.git
git push -u origin main
```

### Cara C · Suruh Claude Code (di komputer yang login GitHub umrohtalk-sys)
Buka Claude Code di folder ini, lalu tempel:
```text
Push seluruh isi folder ini ke https://github.com/umrohtalk-sys/konten- branch main (repo kosong). Jangan ubah file apa pun. Kalau belum ada git, init dulu dengan branch main.
```

Cek berhasil: di https://github.com/umrohtalk-sys/konten- tampak `site/`, `otomasi/`, `MULAI-DI-SINI.md`, `RUTIN-CLAUDE-CLOUD.md`, `netlify.toml`.

---

## 2. Pasang di Claude Code Cloud (sekali saja, ±10 menit)

Langkah lengkapnya (dengan prompt siap salin) ada di **RUTIN-CLAUDE-CLOUD.md**. Ringkasnya:

| # | Di mana | Apa |
|---|---|---|
| 1 | https://app.netlify.com/projects/jadwal-konten-edugamelabs → Project configuration → Build & deploy → **Link repository** | GitHub → `umrohtalk-sys/konten-` → branch `main`, Build command kosong, Publish directory `site` |
| 2 | https://claude.ai/code | Pasang **Claude GitHub App** di akun umrohtalk-sys, beri akses ke repo `konten-` |
| 3 | https://claude.ai/code → pengaturan environment | Network access **Limited** + domain `api.repliz.com`; Environment variables `REPLIZ_AUTH=Basic ...` (kunci dari Repliz → Settings → Public API); nama `jadwal-konten` |
| 4 | https://claude.ai/code/routines → New task → Set up manually | Repo `umrohtalk-sys/konten-`, environment `jadwal-konten`, cron `CRON_TZ=Asia/Jakarta 0 5 * * *`, prompt dari RUTIN-CLAUDE-CLOUD.md Langkah 5 |
| 5 | Halaman tugas itu | Klik **Run now** sekali, buka **History** untuk membaca laporan |

---

## 3. Sudah jalan? Cek 3 tempat

- **Repliz → Schedule:** ada 12 thread + 4 pesan WA untuk hari ini.
- **Website** https://jadwal-konten-edugamelabs.netlify.app: konten yang terjadwal tampil bertanda, sidebar menulis "posting otomatis terakhir …".
- **Repo:** file baru `otomasi/log/<tanggal>.json` dan `site/data/status.json` berubah.

## Isi folder

| File | Fungsi |
|---|---|
| `site/` | Website jadwal (434 konten + 62 materi WA + konten web), sudah live di Netlify |
| `otomasi/posting-harian.mjs` | Skrip yang dijalankan Claude Cloud tiap pagi |
| `otomasi/config.json` | ID akun Repliz & grup WA, saklar aktif/nonaktif per akun |
| `RUTIN-CLAUDE-CLOUD.md` | Panduan lengkap + prompt tugas harian |
| `netlify.toml` | Pengaturan website (folder `site`, tidak diindeks Google) |

**Tidak ada kunci/password di folder ini.** Kunci Repliz hanya dipasang di environment Claude Cloud.
Instagram dan video Bidan Virda tetap manual. Matikan `@bidanvirdaa` di `otomasi/config.json` bila isi Bidan Virda belum dicek Virda.
