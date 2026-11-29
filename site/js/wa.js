/* Konten WhatsApp (materi grup harian BM/ID) + Konten Web (preview halaman website & tools) */
const WA = { grup: localStorage.getItem("wa-grup") || "ms", tgl: null };
const GRUP = { ms: { nama: "Komuniti Cikgu Malaysia", bhs: "Bahasa Melayu" }, id: { nama: "Komunitas Guru Indonesia", bhs: "Bahasa Indonesia" } };

function waFmt(t) {
  const blocks = [];
  let s = esc(t).replace(/```([\s\S]*?)```/g, (_, c) => { blocks.push(c.replace(/^\n/, "")); return `\u0000${blocks.length - 1}\u0000`; });
  s = s.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,!?:)]|$)/gm, "$1<b>$2</b>")
       .replace(/(^|[\s(])_([^_\n]+)_(?=[\s.,!?:)]|$)/gm, "$1<i>$2</i>")
       .replace(/(^|[\s(])~([^~\n]+)~(?=[\s.,!?:)]|$)/gm, "$1<s>$2</s>")
       .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
       .replace(/\n/g, "<br>");
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<pre>${blocks[+i]}</pre>`);
}
const waKey = (tgl, g) => `wa|${tgl}|${g}`;

function vWa() {
  const L = D.wa || [];
  WA.tgl ??= L.find((x) => x.tgl === today())?.tgl || L[0]?.tgl;
  const r = L.find((x) => x.tgl === WA.tgl) || L[0];
  const isi = r?.[WA.grup];
  const siap = { ms: L.filter((x) => x.ms).length, id: L.filter((x) => x.id).length };
  const sent = L.filter((x) => ST[waKey(x.tgl, WA.grup)]).length;
  const idx = L.indexOf(r);
  const q = Q.toLowerCase();
  $("#view").innerHTML = `
  <div class="head"><div><h1>Konten WhatsApp</h1><p>Satu materi sharing tiap hari untuk grup komunitas: insight + step by step membuat game, efek game, apps dan video, lalu link website dan tools yang runtut. Dua bubble per hari supaya enak dibaca.</p></div>
    <div class="actions"><div class="seg" id="wa-grup">${Object.entries(GRUP).map(([k, g]) => `<button data-wg="${k}" class="${WA.grup === k ? "on" : ""}">${ic("whatsapp")}${k === "ms" ? "Malaysia" : "Indonesia"}</button>`).join("")}</div></div></div>
  <div class="grid g-4">
    ${kpi(0, "whatsapp", "Materi siap", `<span class="num">${siap[WA.grup]}</span><small class="gd-of">/ ${L.length}</small>`, `<span class="chip">${GRUP[WA.grup].bhs}</span>`)}
    ${kpi(1, "check", "Sudah dikirim", `<span class="num">${sent}</span>`, `<span class="chip ghost">tandai setelah kirim</span>`)}
    ${kpi(2, "clock", "Jam kirim disarankan", `<span class="num" style="font-size:20px">${WA.grup === "ms" ? "20:30 MYT" : "19:30 WIB"}</span>`, `<span class="chip ghost">waktu guru selesai urusan rumah</span>`)}
    ${kpi(3, "book", "Sumber materi", `<span class="num">${(D.web || []).length}</span>`, `<span class="chip ghost">halaman website & tools</span>`)}
  </div>
  <div class="day-strip mt">${L.map((x) => `<button data-wt="${x.tgl}" class="${x.tgl === r.tgl ? "on" : ""} ${ST[waKey(x.tgl, WA.grup)] ? "sent" : ""}"><small>${HARI[new Date(x.tgl + "T00:00:00").getDay()]}</small><b>${+x.tgl.slice(8)}</b></button>`).join("")}</div>
  <div class="wa-wrap">
    <div class="wa-phone">
      <div class="wa-top">${ic("whatsapp")}<div><b>${GRUP[WA.grup].nama}</b><small>${tglLabel(r.tgl, true)} · ${WA.grup === "ms" ? "20:30" : "19:30"}</small></div></div>
      <div class="wa-chat">
        <div class="wa-date">${tglLabel(r.tgl, true)}</div>
        ${isi ? isi.pesan.map((p, i) => `<div class="wa-bub"><div class="wa-txt">${waFmt(p)}</div><div class="wa-meta">${WA.grup === "ms" ? "20:3" + i : "19:3" + i} ✓✓</div></div>`).join("")
          : `<div class="wa-empty">${ic("clock")}Materi hari ini sedang ditulis. Muat ulang halaman sebentar lagi.</div>`}
      </div>
    </div>
    <div class="wa-side">
      <div class="card"><span class="jn ${({ "Step by step": "jn-share", Insight: "jn-opini", "Efek game": "jn-curhat", "Membuat apps": "jn-tanya", Video: "jn-jual" })[r.jenis] || ""}">${esc(r.jenis)}</span>
        <h3 style="margin-top:8px">${esc(isi?.judul || r.judul)}</h3><p class="sub" style="margin-top:6px">${esc(r.fokus)}</p>
        ${isi ? `<div class="wa-len">${isi.pesan.map((p, i) => `<span>Bubble ${i + 1}: <b class="num">${p.length.toLocaleString("id-ID")}</b> huruf</span>`).join("")}</div>` : ""}
        <div class="dr-acts" style="margin-top:12px">${isi ? isi.pesan.map((_, i) => `<button class="btn ${i ? "" : "pri"}" data-wcopy="${i}">${ic("copy")}Salin bubble ${i + 1}</button>`).join("") : ""}
          <button class="btn" data-wsent>${ic("check")}${ST[waKey(r.tgl, WA.grup)] ? "Sudah dikirim (batalkan)" : "Tandai sudah dikirim"}</button></div>
        <div class="dr-acts" style="margin-top:8px"><button class="btn sm" data-wnav="${L[idx - 1]?.tgl || ""}" ${idx <= 0 ? "disabled" : ""}>‹ Kemarin</button><button class="btn sm" data-wnav="${L[idx + 1]?.tgl || ""}" ${idx >= L.length - 1 ? "disabled" : ""}>Besok ›</button></div>
      </div>
      <div class="card"><h4>${ic("link")}Link di materi ini, urut</h4>
        <ol class="wa-links">
          <li><b>Website</b><a href="${esc(r.web[WA.grup])}" target="_blank" rel="noopener">${esc(r.web[WA.grup].replace("https://", ""))}</a><small>${esc(r.web.judul)}</small></li>
          ${r.game ? `<li><b>Contoh game</b><a href="${esc(r.game.url)}" target="_blank" rel="noopener">${esc(r.game.slug)}</a></li>` : ""}
          <li><b>Galeri prompt gratis</b><a href="${esc(D.link[WA.grup].galeri_game_percuma)}" target="_blank" rel="noopener">${esc(D.link[WA.grup].galeri_game_percuma.replace("https://", ""))}</a></li>
          <li><b>Pro game & app</b><a href="${esc(D.link[WA.grup].pro_game_app)}" target="_blank" rel="noopener">${esc(D.link[WA.grup].pro_game_app.replace("https://", ""))}</a></li>
          <li><b>Tools video</b><a href="${esc(D.link[WA.grup].pro_video)}" target="_blank" rel="noopener">${esc(D.link[WA.grup].pro_video.replace("https://", ""))}</a></li>
        </ol></div>
      <div class="card wa-web"><h4>${ic("globe")}Preview website hari ini</h4>
        <div class="frame-box"><iframe src="${esc(r.web[WA.grup])}" loading="lazy" title="Preview website"></iframe></div></div>
      ${r.game ? `<div class="card wa-web"><h4>${ic("play")}Preview contoh game</h4><div class="frame-box"><iframe src="${esc(r.game.url)}" loading="lazy" title="Preview game"></iframe></div></div>` : ""}
    </div>
  </div>
  <div class="card mt rv"><div class="card-head"><div><h3>${ic("calendar")}Kurikulum 31 hari</h3><div class="sub">Klik untuk membuka materinya</div></div></div>
    <div class="list">${L.filter((x) => !q || (x.judul + " " + (x[WA.grup]?.pesan || []).join(" ")).toLowerCase().includes(q)).map((x) => `<div class="jrow wa-row ${ST[waKey(x.tgl, WA.grup)] ? "done" : ""}" data-wt="${x.tgl}"><span class="jr-date"><b>${tglLabel(x.tgl)}</b><small>${HARI[new Date(x.tgl + "T00:00:00").getDay()]}</small></span><span class="kpi-ic">${ic(x.jenis === "Video" ? "play" : x.jenis === "Membuat apps" ? "grid" : x.jenis === "Insight" ? "spark" : "flame")}</span><div class="jr-main"><b>${esc(x[WA.grup]?.judul || x.judul)}</b><small>${esc(x.jenis)} · ${esc(x.web.judul)}${x.game ? " · game " + esc(x.game.slug) : ""}</small></div><span class="chip ${x[WA.grup] ? "ok" : "warn"}">${x[WA.grup] ? "siap" : "ditulis"}</span></div>`).join("")}</div></div>`;
  $(".day-strip .on")?.scrollIntoView({ inline: "center", block: "nearest" });
}

function vWeb() {
  const W = D.web || [], g = WA.grup;
  $("#view").innerHTML = `
  <div class="head"><div><h1>Konten Web</h1><p>Halaman website dan tools Anda yang jadi sumber materi. Setiap kartu menampilkan preview langsung, isi bagian-bagiannya, dan tanggal materi WhatsApp yang memakainya.</p></div>
    <div class="actions"><div class="seg" id="web-grup">${["ms", "id"].map((k) => `<button data-wg="${k}" class="${g === k ? "on" : ""}">${k === "ms" ? "Versi Malaysia" : "Versi Indonesia"}</button>`).join("")}</div></div></div>
  <div class="web-grid">${W.map((w, i) => `<div class="card web-card rv" style="--d:${i}">
    <div class="frame-box tall"><iframe src="${esc(w[g])}" loading="lazy" title="${esc(w.judul)}"></iframe><a class="frame-open" href="${esc(w[g])}" target="_blank" rel="noopener">${ic("ext")}Buka</a></div>
    <div class="web-b"><span class="jn ${w.jenis === "Tools Pro" ? "jn-jual" : w.jenis === "Tools gratis" ? "jn-tanya" : "jn-share"}">${esc(w.jenis)}</span>
      <h3>${esc(w.judul)}</h3><a class="web-url" href="${esc(w[g])}" target="_blank" rel="noopener">${esc(w[g].replace("https://", ""))}</a>
      ${w.ringkas[g] ? `<p>${esc(w.ringkas[g].slice(0, 220))}</p>` : ""}
      ${w.bagian[g].length ? `<details><summary>${w.bagian[g].length} bagian di halaman ini</summary><ol>${w.bagian[g].map((b) => `<li>${esc(b)}</li>`).join("")}</ol></details>` : ""}
      <div class="web-days">${w.dipakai.length ? `<small>Dipakai di materi WA:</small>${w.dipakai.slice(0, 12).map((t) => `<button data-wt="${t}">${tglLabel(t)}</button>`).join("")}${w.dipakai.length > 12 ? `<small>+${w.dipakai.length - 12} lagi (link di setiap materi)</small>` : ""}` : `<small>Belum dipakai bulan ini</small>`}</div>
    </div></div>`).join("")}</div>
  <div class="card mt rv"><div class="card-head"><div><h3>${ic("play")}Contoh game yang dipakai di materi</h3><div class="sub">Preview game live di preview.edugamelabs.com</div></div></div>
    <div class="web-grid sm">${(D.games || []).map((x) => `<div class="web-card"><div class="frame-box"><iframe src="${esc(x.url)}" loading="lazy" title="${esc(x.slug)}"></iframe><a class="frame-open" href="${esc(x.url)}" target="_blank" rel="noopener">${ic("ext")}Main</a></div><div class="web-b"><b>${esc(x.slug)}</b><div class="web-days">${x.tgl.map((t) => `<button data-wt="${t}">${tglLabel(t)}</button>`).join("")}</div></div></div>`).join("")}</div></div>`;
}

VIEWS.wa = vWa; VIEWS.web = vWeb;
document.addEventListener("click", async (e) => {
  const t = e.target;
  const wg = t.closest("[data-wg]"); if (wg) { WA.grup = wg.dataset.wg; localStorage.setItem("wa-grup", WA.grup); return VIEWS[view](); }
  const wt = t.closest("[data-wt]"); if (wt) { WA.tgl = wt.dataset.wt; if (view !== "wa") go("wa"); else vWa(); return window.scrollTo({ top: 0, behavior: "smooth" }); }
  const wn = t.closest("[data-wnav]"); if (wn && wn.dataset.wnav) { WA.tgl = wn.dataset.wnav; return vWa(); }
  const wc = t.closest("[data-wcopy]"); if (wc) { const r = D.wa.find((x) => x.tgl === WA.tgl); try { await navigator.clipboard.writeText(r[WA.grup].pesan[+wc.dataset.wcopy]); toast("Bubble " + (+wc.dataset.wcopy + 1) + " disalin, tinggal tempel di WhatsApp"); } catch { toast("Gagal menyalin"); } return; }
  if (t.closest("[data-wsent]")) { const k = waKey(WA.tgl, WA.grup), done = !ST[k]; await saveStatus(k, done); if (done) ST[k] = Date.now(); else delete ST[k]; vWa(); toast(done ? "Ditandai sudah dikirim" : "Tanda dibatalkan"); }
});
