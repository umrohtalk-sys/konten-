#!/usr/bin/env node
// Cek ulang posting yang GAGAL di Repliz (status "error") lalu jadwalkan ulang 5 menit dari sekarang.
// Menyentuh post dari site/data/jadwal.json, plus post lain di akun Threads yang aktif di config.json dan WA
// sejak awal periode (termasuk yang diedit di Repliz). Akun nonaktif (mis. template @bidanvirdaa 06:19) tidak disentuh.
//
// Pakai:
//   node otomasi/cek-ulang.mjs --uji     lihat saja, tidak mengubah apa pun
//   node otomasi/cek-ulang.mjs           jadwalkan ulang yang gagal, hapus salinan gagalnya
//
// Butuh env REPLIZ_AUTH = "Basic xxxxx". Setiap percobaan dicatat di site/data/status.json (_ulang) dan
// otomasi/log/cek-ulang.json. Tidak ada batas percobaan: dijalankan terus tiap kali sampai berhasil.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UJI = process.argv.includes('--uji');
const AUTH = process.env.REPLIZ_AUTH || '';
if (!/^Basic\s+\S+/.test(AUTH)) { console.error('REPLIZ_AUTH belum diisi (harus "Basic ...").'); process.exit(2); }
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'otomasi/config.json'), 'utf8'));
const J = JSON.parse(fs.readFileSync(path.join(ROOT, 'site/data/jadwal.json'), 'utf8'));
const STATUS_F = path.join(ROOT, 'site/data/status.json');
const ST = fs.existsSync(STATUS_F) ? JSON.parse(fs.readFileSync(STATUS_F, 'utf8')) : {};
const API = CFG.repliz_api;
const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

async function rz(method, p, body) {
  for (let coba = 1; coba <= 3; coba++) {
    try {
      const r = await fetch(`${API}/${p}`, { method, headers: { Authorization: AUTH, 'Content-Type': 'application/json', Accept: 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(30000) });
      const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { }
      if (r.ok) return { ok: true, status: r.status, data: j };
      if (r.status >= 500 && coba < 3) { await tidur(3000 * coba); continue; }
      return { ok: false, status: r.status, error: j?.message || t.slice(0, 300) };
    } catch (e) { if (coba === 3) return { ok: false, status: 0, error: e.message }; await tidur(3000 * coba); }
  }
}

// teks pembuka yang berasal dari jadwal kita
const milik = new Map();
for (const j of J.jadwal) if (j.platform === 'threads') milik.set(norm(j.posts[0]), `${j.tgl} ${j.jam} ${j.akun} · ${j.judul}`);
for (const w of J.wa || []) for (const g of ['ms', 'id']) (w[g]?.pesan || []).forEach((t, i) => milik.set(norm(t), `${w.tgl} WA ${g} bubble ${i + 1}`));

const semua = [];
for (let p = 1; p <= 50; p++) {
  const r = await rz('GET', `schedule?page=${p}&limit=100`);
  if (!r.ok) { console.error('Tidak bisa membaca jadwal Repliz:', r.status, r.error); process.exit(1); }
  semua.push(...(r.data?.docs || []));
  if (!r.data?.hasNextPage) break;
}
// akun yang diurus: Threads yang aktif di config + WA. Post yang isinya diedit di Repliz atau ditambah manual
// di akun-akun ini juga ikut diulang. Akun nonaktif (mis. @bidanvirdaa, template 06:19) tidak disentuh.
const akunKita = new Map(Object.entries(CFG.threads).filter(([, a]) => a.aktif).map(([n, a]) => [a.accountId, n]));
akunKita.set(CFG.whatsapp.accountId, 'WA');
const mulai = new Date(Date.parse(`${J.periode[0]}T00:00:00+07:00`)).toISOString();
// hanya akun kita; teks kosong tidak pernah dipakai untuk mencocokkan (bisa cocok dengan akun lain)
const urus = (s) => akunKita.has(s.accountId) && ((norm(s.description) !== '' && milik.has(norm(s.description))) || s.scheduleAt >= mulai);
for (const s of semua) if (!milik.has(norm(s.description)) && urus(s)) milik.set(norm(s.description), `${s.scheduleAt.slice(0, 16)}Z ${akunKita.get(s.accountId)} (diedit/manual) · ${norm(s.description).slice(0, 50)}`);
const gagal = semua.filter((s) => s.status === 'error' && urus(s));
// lewati yang sudah punya pengganti (teks + akun sama, masih pending/success)
// kunci = akun + tujuan WA + teks + media; post tanpa teks dan tanpa media tidak pernah dianggap kembar
const kunci = (s) => [s.accountId, s.additionalInfo?.channel?.id || '', norm(s.description), (s.medias || []).map((m) => m.url || m.thumbnail || JSON.stringify(m)).join(',')].join('|');
const bisaKembar = (s) => norm(s.description) !== '' || (s.medias || []).length > 0;
const aman = new Set(semua.filter((s) => s.status !== 'error' && bisaKembar(s)).map(kunci));

// akun yang terputus di Repliz: post-nya tidak diulang dulu (pasti gagal); diulang otomatis setelah disambung lagi
const akunR = await rz('GET', 'account?page=1&limit=100');
const putus = new Set((akunR.ok ? akunR.data?.docs || [] : []).filter((a) => a.isConnected === false).map((a) => a._id));

const hasil = [];
let urut = 0;
for (const s of gagal) {
  const label = milik.get(norm(s.description));
  if (bisaKembar(s) && aman.has(kunci(s))) {
    if (!UJI) await rz('DELETE', `schedule/${s._id}`);
    hasil.push({ label, status: 'sudah-ada-pengganti' }); continue;
  }
  if (putus.has(s.accountId)) {
    hasil.push({ label, status: 'akun-terputus', alasan: `sambungkan ulang akun ${s.account?.username || s.accountId} di Repliz (${(s.errorMessage || '').slice(0, 80)})` }); continue;
  }
  // WA tanpa tujuan (channel/grup kosong) tidak akan pernah berhasil walau diulang: laporkan saja
  if (s.accountId === CFG.whatsapp.accountId && !s.additionalInfo?.channel?.id) {
    hasil.push({ label, status: 'perlu-perbaikan', alasan: 'WA tanpa grup/channel tujuan; pilih tujuan di Repliz lalu jadwalkan lagi' }); continue;
  }
  const at = new Date(Date.now() + (5 + 2 * urut++) * 60e3).toISOString().replace(/\.\d+Z$/, '.000Z');
  if (UJI) { hasil.push({ label, status: 'akan-diulang', at }); continue; }
  const body = {
    accountId: s.accountId, type: s.type || 'text', title: s.title || '', description: s.description, scheduleAt: at,
    medias: s.medias || [],
    replies: (s.replies || []).map((r) => ({ type: r.type || 'text', title: r.title || '', topic: r.topic || '', description: r.description, delay: r.delay || 0, medias: r.medias || [] })),
    additionalInfo: s.additionalInfo || {},
  };
  const r = await rz('POST', 'schedule', body);
  if (r.ok) {
    await rz('DELETE', `schedule/${s._id}`);
    const k = '_ulang';
    ST[k] = ST[k] || {};
    ST[k][label] = { kali: (ST[k][label]?.kali || 0) + 1, terakhir: new Date().toISOString(), at };
    hasil.push({ label, status: 'dijadwal-ulang', at });
  } else hasil.push({ label, status: 'gagal-ulang', alasan: `HTTP ${r.status}: ${r.error}` });
  await tidur(1500);
}

const ring = hasil.reduce((m, h) => ((m[h.status] = (m[h.status] || 0) + 1), m), {});
if (!UJI && hasil.length) {
  ST._diperbarui = new Date().toISOString();
  fs.writeFileSync(STATUS_F, JSON.stringify(ST, null, 1));
  const logF = path.join(ROOT, 'otomasi/log/cek-ulang.json');
  const lama = fs.existsSync(logF) ? JSON.parse(fs.readFileSync(logF, 'utf8')) : [];
  lama.push({ jalan: new Date().toISOString(), ringkasan: ring, hasil });
  fs.writeFileSync(logF, JSON.stringify(lama.slice(-200), null, 1));
}
const jadwalKita = semua.filter((s) => urus(s) && milik.has(norm(s.description)));
const hitung = jadwalKita.reduce((m, s) => ((m[s.status] = (m[s.status] || 0) + 1), m), {});
console.log(`=== Cek ulang ${new Date().toISOString()} ${UJI ? '(UJI)' : ''} ===`);
console.log('Post dari jadwal di Repliz:', JSON.stringify(hitung));
for (const h of hasil) console.log(`${h.status.padEnd(20)} ${h.label}${h.at ? ' → ' + h.at : ''}${h.alasan ? ' · ' + h.alasan : ''}`);
console.log('Ringkasan:', JSON.stringify(ring));
process.exit(hasil.some((h) => h.status === 'gagal-ulang') ? 1 : 0);
