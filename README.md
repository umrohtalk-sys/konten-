# Jadwal Konten Otomatis (30 Nov – 30 Des 2026)

Website: https://jadwal-konten-edugamelabs.netlify.app

| Folder / file | Isi |
|---|---|
| `site/` | Website jadwal (statis). `site/data/jadwal.json` = 434 konten + 62 materi WA. `site/data/status.json` = apa saja yang sudah dijadwalkan otomatis. |
| `otomasi/posting-harian.mjs` | Skrip yang menjadwalkan konten HARI INI ke Repliz: 3 thread per akun Threads + 1 materi per grup WhatsApp. |
| `otomasi/config.json` | ID akun Repliz, grup WA, saklar aktif/nonaktif per akun. |
| `otomasi/log/` | Catatan setiap kali skrip jalan. |
| `RUTIN-CLAUDE-CLOUD.md` | Cara memasang di Claude Code Cloud + prompt yang tinggal disalin. |

Instagram dan video Bidan Virda tetap manual (lihat menu di website).

## Perintah
```bash
node otomasi/posting-harian.mjs --uji                  # simulasi, tidak mengirim
REPLIZ_AUTH="Basic ..." node otomasi/posting-harian.mjs   # jadwalkan hari ini (WIB)
node otomasi/posting-harian.mjs --tanggal=2026-12-05 --uji
node otomasi/posting-harian.mjs --hanya=threads          # atau --hanya=wa
```
Skrip aman dijalankan berulang: konten yang sudah tercatat atau sudah ada di Repliz dilewati.
