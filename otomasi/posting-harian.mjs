#!/usr/bin/env node
// Posting harian Jadwal Konten → Repliz (Threads + grup WhatsApp). Tanpa dependensi, Node 18+.
//
// Pakai:
//   node otomasi/posting-harian.mjs --uji                 simulasi hari ini (WIB), tidak mengirim apa pun
//   node otomasi/posting-harian.mjs                       jadwalkan semua konten Threads + WA hari ini ke Repliz
//   node otomasi/posting-harian.mjs --tanggal=2026-12-01  tanggal tertentu
//   node otomasi/posting-harian.mjs --hanya=threads       hanya Threads (atau --hanya=wa)
//
// Butuh env REPLIZ_AUTH = header lengkap "Basic xxxxx" (Repliz → Settings → Public API).
// Aman dijalankan berulang: konten yang sudah tercatat di site/data/status.json, atau yang
// sudah ada di daftar jadwal Repliz dengan teks sama, dilewati (tidak dobel).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k) => process.argv.find((a) => a === `--${k}` || a.startsWith(`--${k}=`))?.split('=')[1] ?? (process.argv.includes(`--${k}`) ? true : null);
const UJI = !!arg('uji');
const HANYA = arg('hanya');
const wibHariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const TGL = arg('tanggal') || wibHariIni();

const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'otomasi/config.json'), 'utf8'));
const J = JSON.parse(fs.readFileSync(path.join(ROOT, 'site/data/jadwal.json'), 'utf8'));
const STATUS_F = path.join(ROOT, 'site/data/status.json');
const ST = fs.existsSync(STATUS_F) ? JSON.parse(fs.readFileSync(STATUS_F, 'utf8')) : {};
const AUTH = process.env.REPLIZ_AUTH || '';
const LEWAT_PROXY = process.env.REPLIZ_LEWAT_PROXY === '1'; // kunci dipasang sebagai Network secret di Claude Code Cloud
const API = CFG.repliz_api;
const len = (s) => [...(s || '')].length;
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const keyOf = (j) => [j.tgl, j.jam, j.platform, j.akun].join('|');

if (!/^\d{4}-\d{2}-\d{2}$/.test(TGL)) { console.error('Format --tanggal harus YYYY-MM-DD'); process.exit(2); }
if (!UJI && !LEWAT_PROXY && !/^Basic\s+\S+/.test(AUTH)) { console.error('REPLIZ_AUTH belum diisi (harus "Basic ..."). Isi di environment Claude Code Cloud, atau jalankan dengan --uji.'); process.exit(2); }
if (TGL < J.periode[0] || TGL > J.periode[1]) console.warn(`Peringatan: ${TGL} di luar periode jadwal (${J.periode.join(' s/d ')}). Tidak ada yang dikirim.`);

// jam WIB "HH:MM" pada TGL → ISO UTC; kalau sudah lewat, dorong ke 5 menit dari sekarang (+ urutan)
let geser = 0;
function waktu(jamWIB, jamUTC) {
  const iso = jamUTC ? `${TGL}T${jamUTC}:00.000Z` : new Date(Date.parse(`${TGL}T${jamWIB}:00+07:00`)).toISOString();
  const min = Date.now() + 5 * 60e3;
  if (Date.parse(iso) < min) return new Date(min + (geser++) * 2 * 60e3).toISOString().replace(/\.\d+Z$/, '.000Z');
  return iso;
}

async function rz(method, p, body) {
  for (let coba = 1; coba <= 3; coba++) {
    try {
      const r = await fetch(`${API}/${p}`, { method, headers: { ...(AUTH ? { Authorization: AUTH } : {}), 'Content-Type': 'application/json', Accept: 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(30000) });
      const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { }
      if (r.ok) return { ok: true, data: j };
      if (r.status >= 500 && coba < 3) { await tidur(3000 * coba); continue; }
      return { ok: false, status: r.status, error: j?.message || j?.error || t.slice(0, 300) };
    } catch (e) { if (coba === 3) return { ok: false, status: 0, error: e.message }; await tidur(3000 * coba); }
  }
}

// jadwal yang sudah ada di Repliz (untuk cegah dobel)
async function jadwalAda() {
  const ada = [];
  if (UJI) return ada;
  for (let p = 1; p <= 30; p++) {
    const r = await rz('GET', `schedule?page=${p}&limit=100`);
    if (!r.ok) { console.warn('Tidak bisa membaca daftar jadwal Repliz:', r.status, r.error); break; }
    const docs = r.data?.docs || r.data || [];
    ada.push(...docs);
    if (!r.data?.hasNextPage) break;
  }
  return ada;
}
// akun + tanggal WIB + teks: pembuka yang sama di hari berbeda (mis. bubble 2 WA) bukan dobel
const tglWIB = (iso) => (iso ? new Date(Date.parse(iso) + 7 * 3600e3).toISOString().slice(0, 10) : '');
const sidik = (accountId, teks, at) => accountId + '|' + tglWIB(at) + '|' + (teks || '').replace(/\s+/g, ' ').trim().slice(0, 300);

const hasil = [];
async function kirim({ key, label, body }) {
  if (ST[key]) { hasil.push({ key, label, status: 'lewati', alasan: 'sudah tercatat di status.json' }); return; }
  if (SUDAH.has(sidik(body.accountId, body.description, body.scheduleAt))) {
    ST[key] = { at: body.scheduleAt, oleh: 'cloud', catatan: 'sudah ada di Repliz' };
    hasil.push({ key, label, status: 'lewati', alasan: 'teks sama sudah ada di jadwal Repliz' }); return;
  }
  const panjang = [body.description, ...(body.replies || []).map((r) => r.description)];
  const max = body._batas;
  delete body._batas;
  if (max && panjang.some((s) => len(s) > max)) { hasil.push({ key, label, status: 'gagal', alasan: `ada post > ${max} huruf (${panjang.map(len).join('/')})` }); return; }
  if (UJI) { hasil.push({ key, label, status: 'uji', at: body.scheduleAt, post: panjang.length, huruf: panjang.map(len).join('/') }); return; }
  const r = await rz('POST', 'schedule', body);
  if (r.ok) {
    const id = r.data?._id || r.data?.id || r.data?.data?._id || null;
    ST[key] = { at: body.scheduleAt, id, oleh: 'cloud', dibuat: new Date().toISOString() };
    hasil.push({ key, label, status: 'terjadwal', at: body.scheduleAt, id });
  } else hasil.push({ key, label, status: 'gagal', alasan: `HTTP ${r.status}: ${r.error}` });
  await tidur(1500);
}

const SUDAH = new Set((await jadwalAda()).map((s) => sidik(s.accountId || s.account?._id || s.acc, s.description, s.scheduleAt)));

// ---------- Threads: 3 per akun ----------
if (!HANYA || HANYA === 'threads') {
  const items = J.jadwal.filter((j) => j.tgl === TGL && j.platform === 'threads').sort((a, b) => a.jam.localeCompare(b.jam));
  for (const j of items) {
    const A = CFG.threads[j.akun];
    if (!A || !A.aktif) { hasil.push({ key: keyOf(j), label: `${j.akun} ${j.jam}`, status: 'lewati', alasan: 'akun nonaktif di config.json' }); continue; }
    const [utama, ...lanjut] = j.posts;
    await kirim({
      key: keyOf(j), label: `${j.akun} ${j.jam} WIB · ${j.judul}`,
      body: {
        accountId: A.accountId, type: 'text', title: '', description: utama, scheduleAt: waktu(j.jam), medias: [],
        replies: lanjut.map((d) => ({ type: 'text', title: '', topic: '', description: d, delay: 0, medias: [] })),
        additionalInfo: j.lampiran ? { textAttachment: { text: j.lampiran, link: '' } } : {},
        _batas: 500,
      },
    });
  }
}

// ---------- WhatsApp: 1 materi per grup (2 bubble) ----------
if (!HANYA || HANYA === 'wa') {
  const W = CFG.whatsapp, r = (J.wa || []).find((x) => x.tgl === TGL);
  if (r) for (const [g, G] of Object.entries(W.grup)) {
    const isi = r[g];
    if (!G.aktif) { hasil.push({ key: `wa|${TGL}|${g}`, label: `WA ${G.nama}`, status: 'lewati', alasan: 'grup nonaktif' }); continue; }
    if (!isi) { hasil.push({ key: `wa|${TGL}|${g}`, label: `WA ${G.nama}`, status: 'gagal', alasan: 'materi belum ada di jadwal.json' }); continue; }
    // tiap bubble = satu jadwal; kunci status hanya ditandai bila semua bubble berhasil
    const kunci = `wa|${TGL}|${g}`;
    if (ST[kunci]) { hasil.push({ key: kunci, label: `WA ${G.nama}`, status: 'lewati', alasan: 'sudah tercatat di status.json' }); continue; }
    let semua = true;
    for (const [i, teks] of isi.pesan.entries()) {
      const at = new Date(Date.parse(waktu(null, G.jamUTC)) + i * (W.jedaBubbleMenit || 1) * 60e3).toISOString();
      const k = `${kunci}|${i + 1}`;
      await kirim({ key: k, label: `WA ${G.nama} bubble ${i + 1}`, body: { accountId: W.accountId, type: 'text', title: '', description: teks, scheduleAt: at, medias: [], additionalInfo: { channel: { id: G.id, name: G.nama, type: 'group', picture: '' } } } });
      const h = hasil[hasil.length - 1];
      if (!['terjadwal', 'lewati', 'uji'].includes(h.status)) semua = false;
    }
    if (semua && !UJI) ST[kunci] = { at: new Date().toISOString(), oleh: 'cloud', bubble: isi.pesan.length };
  }
}

// ---------- simpan + ringkasan ----------
const ring = hasil.reduce((m, h) => ((m[h.status] = (m[h.status] || 0) + 1), m), {});
if (!UJI) {
  ST._diperbarui = new Date().toISOString();
  fs.writeFileSync(STATUS_F, JSON.stringify(ST, null, 1));
  const logF = path.join(ROOT, 'otomasi/log', `${TGL}.json`);
  const lama = fs.existsSync(logF) ? JSON.parse(fs.readFileSync(logF, 'utf8')) : [];
  lama.push({ jalan: new Date().toISOString(), ringkasan: ring, hasil });
  fs.writeFileSync(logF, JSON.stringify(lama, null, 1));
}
console.log(`\n=== Jadwal Konten ${TGL} ${UJI ? '(UJI, tidak ada yang dikirim)' : ''} ===`);
for (const h of hasil) console.log(`${h.status.padEnd(10)} ${h.label}${h.at ? ' → ' + h.at : ''}${h.alasan ? ' · ' + h.alasan : ''}${h.huruf ? ' · ' + h.huruf + ' huruf' : ''}`);
console.log('\nRingkasan:', JSON.stringify(ring));
process.exit(hasil.some((h) => h.status === 'gagal') ? 1 : 0);
