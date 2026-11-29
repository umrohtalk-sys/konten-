/* Jadwal Konten — kalender, preview Threads/IG, skor potensi FYP dari data asli */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1).replace(".", ",") + " jt" : n >= 1000 ? (n / 1000).toFixed(n >= 1e4 ? 0 : 1).replace(".", ",") + " rb" : String(Math.round(n)));
const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const tglLabel = (t, long) => { const d = new Date(t + "T00:00:00"); return d.toLocaleDateString("id-ID", long ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "short" }); };
const JENIS = { Sharing: "jn-share", Opini: "jn-opini", Curhat: "jn-curhat", "Tanya Bun": "jn-tanya", "Soft selling": "jn-jual" };
const LBL = { Tinggi: "ok", Sedang: "", Rendah: "warn" };

let D = null, ST = {}, view = "ringkasan", Q = "", hariSel = null, F = { akun: "all", jenis: "all", label: "all" };
const keyOf = (j) => [j.tgl, j.jam, j.platform, j.akun].join("|");
const akunKey = (j) => j.platform + " " + j.akun;
const AK = () => D.akun.map((a) => ({ ...a, id: a.platform + " " + a.akun }));
const akunInfo = (j) => AK().find((a) => a.id === akunKey(j)) || {};
const pfIc = (p) => ic(p === "video" ? "play" : p);
const initials = (s) => (s || "?").replace(/[@_.]/g, " ").trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

// MODE "server" = localhost (status disimpan server); "statis" = Netlify (status otomatis dari data/status.json + tanda manual di browser)
let MODE = "server";
const LOCAL_KEY = "jk-status-manual";
async function load() {
  const r = await fetch("/api/data", { cache: "no-store" }).catch(() => null);
  if (r && r.ok && (r.headers.get("content-type") || "").includes("json")) { D = await r.json(); ST = D.status || {}; }
  else {
    MODE = "statis";
    D = await (await fetch("data/jadwal.json", { cache: "no-store" })).json();
    const auto = await fetch("data/status.json", { cache: "no-store" }).then((x) => (x.ok ? x.json() : {})).catch(() => ({}));
    const man = JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}");
    ST = { ...auto, ...man }; for (const k in ST) if (!ST[k]) delete ST[k];
  }
  $("#dibuat").textContent = "Dianalisa ulang " + new Date(D.dibuat).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) + (ST._diperbarui ? " · posting otomatis terakhir " + new Date(ST._diperbarui).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "");
  $("#nav-n").textContent = D.jadwal.length;
  hariSel ??= D.periode[0] <= today() && today() <= D.periode[1] ? today() : D.periode[0];
  renderSide(); go(location.hash.slice(1) || "ringkasan");
}
const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

function renderSide() {
  const n = (id) => D.jadwal.filter((j) => akunKey(j) === id).length;
  $("#accs").innerHTML = AK().map((a) => `<div class="acc-row ${F.akun === a.id ? "on" : ""}" data-akun="${esc(a.id)}">${avatar(a, 26)}<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(a.akun)}<small class="acc-pf">${pfIc(a.platform)}${a.platform === "video" ? "Reels/TikTok" : a.platform === "instagram" ? "Instagram" : "Threads"}</small></span><em class="num">${n(a.id)}</em></div>`).join("");
  const done = D.jadwal.filter((j) => ST[keyOf(j)]).length;
  $("#progress").textContent = `${done}/${D.jadwal.length} sudah dijadwalkan`;
}
function avatar(a, s = 36) {
  return `<span class="th-av" style="width:${s}px;height:${s}px;background:${a.warna || "#1E5BFF"}">${initials(a.akun)}${a.pic ? `<img src="${esc(a.pic)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}</span>`;
}
const filtered = () => {
  const q = Q.toLowerCase();
  return D.jadwal.filter((j) => (F.akun === "all" || akunKey(j) === F.akun) && (F.jenis === "all" || j.jenis === F.jenis) && (F.label === "all" || j.fyp.label === F.label) && (!q || (j.judul + " " + (j.posts || []).join(" ") + " " + (j.caption || "")).toLowerCase().includes(q)));
};
function kpi(d, icon, label, val, foot) { return `<div class="card kpi rv" style="--d:${d}"><div class="kpi-top"><span class="kpi-ic">${ic(icon)}</span>${label}</div><div class="kpi-val">${val}</div><div class="kpi-foot">${foot}</div></div>`; }
const badge = (j) => `<span class="fyp-b ${LBL[j.fyp.label]}" title="Potensi FYP">${j.fyp.skor}</span>`;
const jenisChip = (j) => `<span class="jn ${JENIS[j.jenis] || ""}">${esc(j.jenis)}</span>`;

// ---------- RINGKASAN ----------
function vRingkasan() {
  const J = D.jadwal, est = J.reduce((a, j) => a + j.fyp.est, 0);
  const per = AK().map((a) => { const L = J.filter((j) => akunKey(j) === a.id); return { a, L, est: L.reduce((s, j) => s + j.fyp.est, 0), skor: Math.round(L.reduce((s, j) => s + j.fyp.skor, 0) / (L.length || 1)) }; });
  const jen = {}; J.forEach((j) => (jen[j.jenis] = (jen[j.jenis] || 0) + 1));
  const lab = { Tinggi: 0, Sedang: 0, Rendah: 0 }; J.forEach((j) => lab[j.fyp.label]++);
  const top = [...J].sort((a, b) => b.fyp.skor - a.fyp.skor).slice(0, 8);
  const tot = J.length;
  $("#view").innerHTML = `
  <div class="head"><div><h1>Jadwal konten 31 hari</h1><p>3 thread per hari di setiap akun Threads, 1 Reels Instagram @auzan_hasfi, dan 3 thread + 1 video Bidan Virda per hari. Klik judul mana pun untuk melihat preview dan alasan skornya.</p></div>
    <div class="actions"><button class="btn pri" data-go="hari">${ic("calendar")}Lihat hari ini</button></div></div>
  <div class="grid g-4">
    ${kpi(0, "file", "Total konten", `<span class="num">${tot}</span>`, `<span class="chip">${D.periode.map((t) => tglLabel(t)).join(" – ")}</span>`)}
    ${kpi(1, "eye", "Perkiraan tayangan", `<span class="num">${fmt(est)}</span>`, `<span class="chip ghost">dari median tayangan asli tiap akun</span>`)}
    ${kpi(2, "flame", "Potensi FYP tinggi", `<span class="num">${lab.Tinggi}</span>`, `<span class="chip ok">${lab.Sedang} sedang</span><span class="chip warn">${lab.Rendah} rendah</span>`)}
    ${kpi(3, "check", "Sudah dijadwalkan", `<span class="num">${J.filter((j) => ST[keyOf(j)]).length}</span>`, `<span class="chip ghost">centang di preview</span>`)}
  </div>
  <div class="grid g-2 mt">
    <div class="card rv" style="--d:4"><div class="card-head"><div><h3>${ic("users")}Per akun</h3><div class="sub">Jumlah konten, rata-rata skor, dan perkiraan tayangan sebulan</div></div></div>
      <div class="per-akun">${per.map((p) => `<div class="pa-row" data-akun="${esc(p.a.id)}">${avatar(p.a, 34)}<div><b>${esc(p.a.akun)}</b><small>${pfIc(p.a.platform)}${p.a.platform === "video" ? "Reels + TikTok" : p.a.platform} · ${esc(p.a.bahasa)}</small></div><span class="num">${p.L.length}</span><span class="fyp-b ${p.skor >= 72 ? "ok" : p.skor >= 52 ? "" : "warn"}">${p.skor}</span><span class="num pa-est">${fmt(p.est)}</span></div>`).join("")}</div>
    </div>
    <div class="card rv" style="--d:5"><div class="card-head"><div><h3>${ic("target")}Campuran jenis konten</h3><div class="sub">Sharing, opini, curhat/cerita, tanya jawab, dan soft selling dicampur tiap hari</div></div></div>
      <div class="mix">${Object.entries(jen).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="mix-row"><span class="jn ${JENIS[k] || ""}">${k}</span><div class="mix-bar"><i class="${JENIS[k] || ""}" style="width:${(v / tot) * 100}%"></i></div><span class="num">${v}</span><small>${Math.round((v / tot) * 100)}%</small></div>`).join("")}</div>
      <p class="note">Soft selling dibatasi sekitar 3 kali seminggu per akun. Data IG Anda: konten promo produk hanya ±1,5% tayangan, perbandingan negara ±46%.</p>
    </div>
  </div>
  <div class="card mt rv" style="--d:6"><div class="card-head"><div><h3>${ic("flame")}Potensi FYP tertinggi bulan ini</h3><div class="sub">Klik untuk preview</div></div></div>
    <div class="list">${top.map(row).join("")}</div></div>`;
}
function row(j) {
  const a = akunInfo(j);
  return `<div class="jrow ${ST[keyOf(j)] ? "done" : ""}" data-open="${esc(keyOf(j))}">
    <span class="jr-date"><b>${tglLabel(j.tgl)}</b><small>${j.jam} WIB</small></span>
    ${avatar(a, 30)}
    <div class="jr-main"><b>${esc(j.judul)}</b><small>${pfIc(j.platform)}${esc(j.akun)} ${jenisChip(j)} ${j.posts ? `<span>${j.posts.length} post</span>` : `<span>${esc(j.format || "video")}</span>`}</small></div>
    <span class="jr-est"><b class="num">${fmt(j.fyp.est)}</b><small>perkiraan tayangan</small></span>${badge(j)}
  </div>`;
}

// ---------- KALENDER ----------
function vKalender() {
  const L = filtered(), byDay = {};
  L.forEach((j) => (byDay[j.tgl] ??= []).push(j));
  const start = new Date(D.periode[0] + "T00:00:00"), end = new Date(D.periode[1] + "T00:00:00");
  const s0 = new Date(start); s0.setDate(s0.getDate() - ((s0.getDay() + 6) % 7));
  let cells = "";
  for (let d = new Date(s0); d <= end || d.getDay() !== 1; d.setDate(d.getDate() + 1)) {
    const t = d.toLocaleDateString("en-CA"), list = byDay[t] || [], inR = d >= start && d <= end;
    const avg = list.length ? Math.round(list.reduce((s, j) => s + j.fyp.skor, 0) / list.length) : 0;
    const done = list.filter((j) => ST[keyOf(j)]).length;
    cells += `<div class="cal-c ${inR ? "" : "out"} ${t === today() ? "today" : ""}" ${inR ? `data-day="${t}"` : ""}>
      <div class="cal-h"><b>${d.getDate()}</b>${inR && list.length ? `<span class="fyp-b sm ${avg >= 72 ? "ok" : avg >= 52 ? "" : "warn"}">${avg}</span>` : ""}</div>
      ${inR ? `<div class="cal-dots">${AK().map((a) => { const n = list.filter((j) => akunKey(j) === a.id).length; return n ? `<span title="${esc(a.akun)}" style="--c:${a.warna}">${pfIc(a.platform)}${n}</span>` : ""; }).join("")}</div>
      <div class="cal-t">${list.slice(0, 3).map((j) => `<small>${esc(j.judul)}</small>`).join("")}${list.length > 3 ? `<small class="more">+${list.length - 3} lagi</small>` : ""}</div>
      ${list.length ? `<div class="cal-p"><i style="width:${(done / list.length) * 100}%"></i></div>` : ""}` : ""}
    </div>`;
    if (d > end && d.getDay() === 0) break;
  }
  $("#view").innerHTML = `<div class="head"><div><h1>Kalender</h1><p>Angka di pojok = rata-rata potensi FYP hari itu. Klik tanggal untuk melihat semua judul + preview.</p></div></div>
  ${filters()}
  <div class="card rv cal" style="--d:1"><div class="cal-g">${["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((h) => `<div class="cal-wd">${h}</div>`).join("")}${cells}</div></div>`;
}
function filters() {
  const jen = [...new Set(D.jadwal.map((j) => j.jenis))];
  return `<div class="filters"><div class="seg" data-f="akun"><button data-v="all" class="${F.akun === "all" ? "on" : ""}">Semua akun</button>${AK().map((a) => `<button data-v="${esc(a.id)}" class="${F.akun === a.id ? "on" : ""}">${pfIc(a.platform)}${esc(a.akun.replace("Bidan Virda (IG + TikTok)", "Video Bidan"))}</button>`).join("")}</div>
  <div class="seg" data-f="jenis"><button data-v="all" class="${F.jenis === "all" ? "on" : ""}">Semua jenis</button>${jen.map((k) => `<button data-v="${k}" class="${F.jenis === k ? "on" : ""}">${k}</button>`).join("")}</div>
  <div class="seg" data-f="label"><button data-v="all" class="${F.label === "all" ? "on" : ""}">Semua skor</button>${["Tinggi", "Sedang", "Rendah"].map((k) => `<button data-v="${k}" class="${F.label === k ? "on" : ""}">${k}</button>`).join("")}</div></div>`;
}

// ---------- PER HARI ----------
function vHari() {
  const days = [...new Set(D.jadwal.map((j) => j.tgl))].sort();
  const L = filtered().filter((j) => j.tgl === hariSel);
  const idx = days.indexOf(hariSel);
  const cols = AK().filter((a) => L.some((j) => akunKey(j) === a.id));
  $("#view").innerHTML = `<div class="head"><div><h1>${tglLabel(hariSel, true)}</h1><p>${L.length} konten · perkiraan ${fmt(L.reduce((s, j) => s + j.fyp.est, 0))} tayangan · jam dalam WIB (Malaysia = WIB + 1 jam)</p></div>
    <div class="actions"><button class="btn" data-day="${days[idx - 1] || ""}" ${idx <= 0 ? "disabled" : ""}>‹ Sebelumnya</button><button class="btn" data-day="${days[idx + 1] || ""}" ${idx >= days.length - 1 ? "disabled" : ""}>Berikutnya ›</button></div></div>
  <div class="day-strip">${days.map((t) => `<button data-day="${t}" class="${t === hariSel ? "on" : ""}"><small>${HARI[new Date(t + "T00:00:00").getDay()]}</small><b>${+t.slice(8)}</b></button>`).join("")}</div>
  ${filters()}
  <div class="day-cols">${cols.map((a, i) => `<div class="card day-col rv" style="--d:${i}"><div class="dc-h">${avatar(a, 34)}<div><b>${esc(a.akun)}</b><small>${pfIc(a.platform)}${a.platform === "video" ? "Reels + TikTok" : a.platform === "instagram" ? "Instagram Reels" : "Threads"} · ${esc(a.bahasa)}</small></div></div>
    ${L.filter((j) => akunKey(j) === a.id).map((j) => `<div class="dc-item ${ST[keyOf(j)] ? "done" : ""}" data-open="${esc(keyOf(j))}">
      <div class="dc-t"><span class="num">${j.jam}</span>${jenisChip(j)}${badge(j)}</div>
      <b>${esc(j.judul)}</b>
      <p>${esc(((j.posts || [])[0] || j.hook || "").slice(0, 150))}…</p>
      <small>${ic("eye")}≈ ${fmt(j.fyp.est)} tayangan${j.posts ? ` · ${j.posts.length} post` : ""}${ST[keyOf(j)] ? ` · <span class="ok-t">${ic("check")}dijadwalkan</span>` : ""}</small>
    </div>`).join("")}</div>`).join("") || `<div class="card"><div class="empty">Tidak ada konten untuk filter ini.</div></div>`}</div>`;
  $(".day-strip .on")?.scrollIntoView({ inline: "center", block: "nearest" });
}

// ---------- DAFTAR ----------
let lim = 60;
function vDaftar() {
  const L = filtered();
  $("#view").innerHTML = `<div class="head"><div><h1>Semua judul</h1><p>${L.length} dari ${D.jadwal.length} konten. Urut tanggal dan jam.</p></div></div>
  ${filters()}<div class="card rv"><div class="list">${L.slice(0, lim).map(row).join("") || `<div class="empty">Tidak ada yang cocok.</div>`}</div>
  ${L.length > lim ? `<div style="text-align:center;margin-top:12px"><button class="btn" id="more">Tampilkan lagi (${L.length - lim})</button></div>` : ""}</div>`;
}

// ---------- KONTEN FYP ----------
let fypAkun = null;
function vFyp() {
  const keys = Object.keys(D.fyp).sort((a, b) => D.fyp[b].max - D.fyp[a].max);
  fypAkun ??= keys[0];
  const F2 = D.fyp[fypAkun], a = D.akun.find((x) => x.key === fypAkun) || { akun: F2.akun, warna: "#1E5BFF" };
  const jam = Object.entries(F2.jam).map(([h, v]) => ({ h: +h, ...v })).sort((x, y) => x.h - y.h);
  const mx = Math.max(...jam.map((j) => j.med), 1);
  $("#view").innerHTML = `<div class="head"><div><h1>Konten FYP Anda</h1><p>Post lama dengan tayangan terbesar, ditarik dari data Comment Center (Repliz + Zernio). Pola dari post inilah yang dipakai untuk memilih isi bank konten dan menghitung skor.</p></div></div>
  <div class="seg mb">${keys.map((k) => `<button data-fyp="${k}" class="${k === fypAkun ? "on" : ""}">${ic(k.split(":")[0])}${esc(D.fyp[k].akun)}</button>`).join("")}</div>
  <div class="grid g-4 mt">
    ${kpi(0, "eye", "Post dianalisa", `<span class="num">${F2.n}</span>`, `<span class="chip ghost">total ${fmt(F2.total)} tayangan</span>`)}
    ${kpi(1, "trend", "Median tayangan", `<span class="num">${fmt(F2.median)}</span>`, `<span class="chip">25% teratas ≥ ${fmt(F2.p75)}</span>`)}
    ${kpi(2, "flame", "Tayangan tertinggi", `<span class="num">${fmt(F2.max)}</span>`, `<span class="chip ok">post FYP terbaik</span>`)}
    ${kpi(3, "clock", "Jam terbaik (WIB)", `<span class="num" style="font-size:20px">${F2.jamTerbaik.map((h) => String(h).padStart(2, "0") + ".00").join(" · ")}</span>`, `<span class="chip ghost">dipakai di jadwal</span>`)}
  </div>
  <div class="grid g-2 mt">
    <div class="card rv" style="--d:4"><div class="card-head"><div><h3>${ic("spark")}Pola yang menaikkan / menurunkan tayangan</h3><div class="sub">Median tayangan post DENGAN pola vs TANPA pola di baris pertama</div></div></div>
      <div class="lift">${Object.entries(F2.lift).map(([k, v]) => `<div class="lf-row"><span>${esc(D.fitur[k])}</span><span class="num">${fmt(v.dengan)} <small>vs ${fmt(v.tanpa)}</small></span><b class="${v.pts > 0 ? "up" : v.pts < 0 ? "dn" : ""}">${v.n < 2 ? "data kurang" : v.pts > 0 ? "+" + v.pts : v.pts || "netral"}</b></div>`).join("")}</div></div>
    <div class="card rv" style="--d:5"><div class="card-head"><div><h3>${ic("clock")}Median tayangan per jam posting (WIB)</h3><div class="sub">Angka kecil = jumlah post di jam itu</div></div></div>
      <div class="hours">${jam.map((j) => `<div class="hr ${F2.jamTerbaik.includes(j.h) ? "best" : ""}" title="${fmt(j.med)} tayangan, ${j.n} post"><i style="height:${Math.max(3, (j.med / mx) * 100)}%"></i><small>${j.h}</small><em>${j.n}</em></div>`).join("")}</div></div>
  </div>
  <div class="card mt rv" style="--d:6"><div class="card-head"><div><h3>${ic("flame")}15 post dengan tayangan terbesar</h3><div class="sub">Preview seperti di aplikasi</div></div></div>
    <div class="fyp-grid">${F2.top.map((p, i) => `<div class="fyp-card"><div class="fyp-rank"><b>#${i + 1}</b><span class="num">${fmt(p.views)} tayangan</span><small>${new Date(p.at).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} · ${p.jam}.00 WIB</small></div>
      ${fypAkun.startsWith("instagram") ? igMini(p, a) : `<div class="phone sm">${thPost(a, p.text, true, "")}</div>`}
      <div class="fyp-m"><span>${ic("heart")}${fmt(p.like || 0)}</span><span>${ic("msg")}${fmt(p.replies || 0)}</span><span>${ic("repeat")}${fmt(p.repost || 0)}</span><span>${ic("share")}${fmt(p.share || 0)}</span>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${ic("ext")}buka</a>` : ""}</div></div>`).join("")}</div></div>`;
}
function igMini(p, a) {
  return `<div class="ig-mini">${p.thumb ? `<img src="${esc(p.thumb)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}<div class="ig-mini-c"><b>${esc((p.text || "").split("\n")[0].slice(0, 120))}</b></div></div>`;
}

// ---------- PREVIEW ----------
function thPost(a, text, last, meta) {
  return `<div class="th-post ${last ? "last" : ""}"><div class="th-left">${avatar(a, 36)}<div class="th-line"></div></div>
    <div class="th-body"><div class="th-name"><b>${esc(a.akun.replace("@", ""))}</b>${a.centang ? `<span class="vf">${ic("check")}</span>` : ""}<small>${meta}</small><span class="th-more">···</span></div>
    <div class="th-text">${esc(text).replace(/\n/g, "<br>").replace(/(https?:\/\/[^\s<]+|[a-z0-9.-]+\.(?:com|app|id)\/[^\s<]*)/gi, '<span class="lnk">$1</span>')}</div>
    <div class="th-acts">${ic("heart")}${ic("msg")}${ic("repeat")}${ic("send")}</div></div></div>`;
}
function preview(j) {
  const a = akunInfo(j), k = keyOf(j);
  let mock = "";
  if (j.platform === "threads") {
    mock = `<div class="phone">${j.posts.map((p, i) => thPost(a, p, i === j.posts.length - 1, i ? `${i + 1}/${j.posts.length}` : "baru")).join("")}
      ${j.lampiran ? `<div class="th-att"><b>Lampiran teks</b><p>${esc(j.lampiran.slice(0, 200))}…</p></div>` : ""}</div>`;
  } else {
    mock = `<div class="ig-phone"><div class="ig-reel ${j.platform === "video" ? "bidan" : ""}">
      <div class="ig-top">${avatar(a, 28)}<b>${esc(a.akun.startsWith("@") ? a.akun.slice(1) : "bidanvirda")}</b><span>Ikuti</span></div>
      <div class="ig-hook"><small>${j.platform === "video" ? "Hook 0–3 detik" : "Judul cover"}</small><b>${esc(j.hook || j.judul)}</b></div>
      <div class="ig-side">${ic("heart")}${ic("msg")}${ic("send")}</div>
      <div class="ig-cap"><b>${esc(a.akun.startsWith("@") ? a.akun.slice(1) : "bidanvirda")}</b> ${esc((j.caption || "").slice(0, 160))}${(j.caption || "").length > 160 ? "… <span>selengkapnya</span>" : ""}</div></div>
      ${j.caption ? `<div class="card cap-full"><h4>Caption lengkap</h4><p>${esc(j.caption).replace(/\n/g, "<br>")}</p>${j.cta ? `<p class="cta-l">Komen <b>${esc(j.cta)}</b> untuk dapat link (automasi DM Zernio)</p>` : ""}</div>` : ""}</div>`;
  }
  const f = j.fyp, C = 2 * Math.PI * 46;
  $("#drawer-panel").innerHTML = `
  <div class="dr-head"><div>${jenisChip(j)}<h2>${esc(j.judul)}</h2><p>${pfIc(j.platform)}${esc(j.akun)} · ${tglLabel(j.tgl, true)} · ${j.jam} WIB${j.akun.includes("auzan") && j.platform === "threads" ? ` (${String((+j.jam.slice(0, 2) + 1) % 24).padStart(2, "0")}:00 Malaysia)` : ""}</p></div><button class="icon-btn" data-close>${ic("plus")}</button></div>
  <div class="dr-body">
    <div class="dr-prev">${mock}</div>
    <div class="dr-side">
      <div class="card fyp-card2"><div class="fyp-ring"><svg viewBox="0 0 108 108"><circle cx="54" cy="54" r="46" class="bg"/><circle cx="54" cy="54" r="46" class="fg ${LBL[f.label]}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - f.skor / 100)}"/></svg><div><b class="num">${f.skor}</b><small>${f.label}</small></div></div>
        <div><small>Perkiraan tayangan</small><b class="num big">${fmt(f.est)}</b><small>rentang ${fmt(f.min)} – ${fmt(f.maks)}</small></div></div>
      <div class="card"><h4>${ic("spark")}Kenapa skornya segini</h4><ul class="why">${f.why.map(([t, p, d]) => `<li><b class="${p > 0 ? "up" : "dn"}">${p > 0 ? "+" : ""}${p}</b><div><span>${esc(t)}</span><small>${esc(d)}</small></div></li>`).join("") || "<li><div><span>Tidak ada pola khusus</span><small>skor dasar akun</small></div></li>"}</ul>
        <p class="note">Skor dasar 42. Angka dihitung dari tayangan asli post lama di akun ini, bukan tebakan.</p></div>
      ${f.ref ? `<div class="card"><h4>${ic("flame")}Mirip post FYP Anda</h4><p class="ref">"${esc(f.ref.text.slice(0, 160))}"</p><small class="num">${fmt(f.ref.views)} tayangan</small></div>` : ""}
      <div class="card"><h4>${ic("file")}Detail</h4><div class="kv">
        <span>Sumber</span><b>${esc(j.sumber)}</b>
        ${j.formula ? `<span>Formula</span><b>${esc(j.formula)}</b>` : ""}${j.pilar ? `<span>Pilar</span><b>${esc(j.pilar)}</b>` : ""}
        ${j.cta ? `<span>CTA</span><b>Komen ${esc(j.cta)}</b>` : ""}${j.artikel ? `<span>Artikel</span><b><a href="${esc(j.artikel)}" target="_blank" rel="noopener">${esc(j.artikel.replace("https://", ""))}</a></b>` : ""}
        ${j.posts ? `<span>Panjang post</span><b>${j.posts.map((p) => p.length).join(" · ")} huruf (maks 500)</b>` : ""}
        ${j.sumberData ? `<span>Sumber data</span><b>${esc(j.sumberData)}</b>` : ""}</div></div>
      <div class="dr-acts"><button class="btn ${ST[k] ? "" : "pri"}" data-done="${esc(k)}">${ic("check")}${ST[k] ? "Sudah dijadwalkan (batalkan)" : "Tandai sudah dijadwalkan"}</button><button class="btn" data-copy="${esc(k)}">${ic("copy")}Salin teks</button></div>
    </div></div>`;
  $("#drawer").classList.add("on");
}

// ---------- router & event ----------
const VIEWS = { ringkasan: vRingkasan, kalender: vKalender, hari: vHari, daftar: vDaftar, fyp: vFyp };
function go(v) {
  if (!VIEWS[v]) v = "ringkasan"; view = v;
  document.querySelectorAll("#nav button").forEach((b) => b.classList.toggle("on", b.dataset.view === v));
  VIEWS[v](); $("#side").classList.remove("open");
  try { history.replaceState(null, "", "#" + v); } catch {}
}
const byKey = (k) => D.jadwal.find((j) => keyOf(j) === k);
document.addEventListener("click", async (e) => {
  const t = e.target;
  if (t.closest("[data-close]")) return $("#drawer").classList.remove("on");
  const n = t.closest("#nav button"); if (n) return go(n.dataset.view);
  const g = t.closest("[data-go]"); if (g) return go(g.dataset.go);
  const o = t.closest("[data-open]"); if (o) return preview(byKey(o.dataset.open));
  const dy = t.closest("[data-day]"); if (dy && dy.dataset.day) { hariSel = dy.dataset.day; return go("hari"); }
  const ak = t.closest("[data-akun]"); if (ak) { F.akun = F.akun === ak.dataset.akun ? "all" : ak.dataset.akun; renderSide(); return go(view === "ringkasan" || view === "fyp" ? "daftar" : view); }
  const sg = t.closest("[data-f] button"); if (sg) { F[sg.parentElement.dataset.f] = sg.dataset.v; lim = 60; renderSide(); return VIEWS[view](); }
  const fy = t.closest("[data-fyp]"); if (fy) { fypAkun = fy.dataset.fyp; return vFyp(); }
  if (t.closest("#more")) { lim += 80; return vDaftar(); }
  if (t.closest("#menu")) return $("#side").classList.toggle("open");
  const dn = t.closest("[data-done]"); if (dn) {
    const k = dn.dataset.done, done = !ST[k];
    await saveStatus(k, done);
    if (done) ST[k] = Date.now(); else delete ST[k];
    renderSide(); preview(byKey(k)); VIEWS[view](); toast(done ? "Ditandai sudah dijadwalkan" : "Tanda dibatalkan"); return;
  }
  const cp = t.closest("[data-copy]"); if (cp) {
    const j = byKey(cp.dataset.copy);
    const txt = j.posts ? j.posts.map((p, i) => (j.posts.length > 1 ? `[${i + 1}/${j.posts.length}]\n` : "") + p).join("\n\n") : `${j.hook || j.judul}\n\n${j.caption || ""}`;
    try { await navigator.clipboard.writeText(txt); toast("Teks disalin"); } catch { toast("Gagal menyalin"); }
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") $("#drawer").classList.remove("on");
  if (e.key === "/" && document.activeElement !== $("#q")) { e.preventDefault(); $("#q").focus(); }
});
let qT; $("#q").addEventListener("input", (e) => { clearTimeout(qT); qT = setTimeout(() => { Q = e.target.value.trim(); lim = 60; if (!["daftar", "kalender", "hari", "wa"].includes(view)) go("daftar"); else VIEWS[view](); }, 200); });
addEventListener("hashchange", () => { const v = location.hash.slice(1); if (D && VIEWS[v] && v !== view) go(v); });
async function saveStatus(k, done) {
  if (MODE === "server") return fetch("/api/status", { method: "POST", body: JSON.stringify({ key: k, done }) });
  const man = JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}"); man[k] = done ? Date.now() : 0; localStorage.setItem(LOCAL_KEY, JSON.stringify(man));
}
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("on"), 2000); }
load();
