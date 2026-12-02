/* =====================================================================
   AutoAjar (Vercel + Supabase) — modul server (ditulis tangan; tidak ditimpa build).
   - Simpan otomatis ke Supabase + cache lokal per akun
   - Deteksi bentrok bila data diubah dari perangkat/tab lain
   - Riwayat versi & pemulihan
   - Menu akun (profil, password, keluar), Panel Admin
   - Pengaturan AI: API key Gemini (Google AI Studio) milik guru
   ===================================================================== */
const AA = window.AA_BOOT || {};

/* ---------- panggilan ke Supabase (dibungkus agar sisa modul tetap sederhana) ---------- */
const SB = aaSb();
const secs = ts => ts ? Math.floor(Date.parse(ts) / 1000) : 0;
function sbErr(r) {
  if (!r.error) return r.data;
  const m = r.error.message || "";
  if (r.status === 401 || /JWT|jwt|not authenticated|refresh token/i.test(m)) { aaSessionGone(); const e = new Error("sesi berakhir"); e.session = true; throw e; }
  throw new Error(aaErr(r.error));
}
async function aaApi(action, body = {}) {
  const uid = AA.user.id;
  switch (action) {
    case "me": {
      const d = sbErr(await SB.from("profiles").select("name,email,wa").eq("id", uid).single());
      return { ok: true, user: d };
    }
    case "meta": case "load": {
      const cols = action === "meta" ? "t,size,ringkas,updated_at" : "t,z,d,size,ringkas,updated_at";
      const d = sbErr(await SB.from("user_data").select(cols).eq("user_id", uid).maybeSingle());
      return d ? { ok: true, ada: true, t: +d.t, z: d.z, d: d.d, size: d.size, ringkas: d.ringkas, at: secs(d.updated_at) } : { ok: true, ada: false };
    }
    case "save": case "restore": {
      const r = action === "save"
        ? await SB.rpc("aa_save", { p_t: body.t, p_base: body.base, p_force: !!body.force, p_z: body.z, p_d: body.d, p_size: body.size, p_sid: body.sid, p_ringkas: body.ringkas })
        : await SB.rpc("aa_restore", { p_id: body.id });
      const j = sbErr(r);
      if (j && j.login) { aaSessionGone(); const e = new Error(j.error || "sesi berakhir"); e.session = true; throw e; }
      if (!j || !j.ok) { const e = new Error((j && j.error) || "server menolak"); e.data = j; throw e; }
      if (j.t) j.t = +j.t;
      return j;
    }
    case "history": {
      const d = sbErr(await SB.from("user_history").select("id,t,size,ringkas,alasan,created_at").eq("user_id", uid).order("created_at", { ascending: false }));
      return { ok: true, list: (d || []).map(h => ({ id: h.id, t: +h.t, size: h.size, ringkas: h.ringkas, alasan: h.alasan, at: secs(h.created_at) })) };
    }
    case "aikey": {
      const k = String(body.key || "").trim();
      if (k && (k.length > 300 || !/^[\x21-\x7E]+$/.test(k))) throw new Error("Format API key tidak valid.");
      sbErr(await SB.from("profiles").update({ ai_key: k || null }).eq("id", uid));
      return { ok: true, hasKey: !!k };
    }
    case "profile": {
      const name = String(body.name || "").trim(), wa = String(body.wa || "").replace(/[^\d+]/g, "").slice(0, 30);
      if (name.length < 3 || name.length > 120) throw new Error("Isi nama lengkap (3–120 karakter).");
      sbErr(await SB.from("profiles").update({ name, wa }).eq("id", uid));
      return { ok: true };
    }
    case "password": {
      if (String(body.new || "").length < 8) throw new Error("Password baru minimal 8 karakter.");
      const chk = await SB.auth.signInWithPassword({ email: AA.user.email, password: body.old || "" });
      if (chk.error) throw new Error(/invalid login/i.test(chk.error.message) ? "Password lama salah." : aaErr(chk.error));
      const up = await SB.auth.updateUser({ password: body.new });
      if (up.error) throw new Error(aaErr(up.error));
      await SB.auth.signOut({ scope: "others" }).catch(() => {});   // keluarkan perangkat lain
      return { ok: true };
    }
  }
  throw new Error("Aksi tidak dikenal: " + action);
}
let aaLeaving = false;
SB.auth.onAuthStateChange(ev => { if (ev === "SIGNED_OUT" && !aaLeaving) aaSessionGone(); });
let aaGoneShown = false;
function aaSessionGone() {
  if (aaGoneShown) return; aaGoneShown = true;
  CLOUD.st = "err"; CLOUD.err = "Sesi login berakhir"; updPill();
  openModal(`<div class="modal-h"><h3>Sesi berakhir</h3></div><div class="modal-b">
    <p>Sesi login Anda sudah berakhir, atau akun sedang dinonaktifkan admin. Perubahan terakhir tetap aman di browser ini dan akan dikirim ke server setelah Anda masuk lagi.</p></div>
    <div class="modal-f"><a class="btn pri" href="login.html?sesi=1">Masuk lagi</a></div>`, "sm");
}

/* ---------- kompresi ---------- */
async function gz64(str) {
  if (typeof CompressionStream === "undefined") return { z: 0, d: str };
  const s = new Blob([str]).stream().pipeThrough(new CompressionStream("gzip")); const u = new Uint8Array(await new Response(s).arrayBuffer());
  let bin = ""; for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return { z: 1, d: btoa(bin) };
}
async function ungz64(d, z) {
  if (!z) return d; const bin = atob(d); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
}

/* ---------- status sinkron ---------- */
var CLOUD = { on: true, srv: true, ready: false, st: "connect", sid: uid() + uid(), t: 0, pend: false, busy: false, again: false, fail: 0, rev: 0, timer: null, savedAt: 0, size: 0, err: "", applying: false, conflictOpen: false };
const BOOT_T = Date.now();
const ringkas = () => { const p = P(); return `${S.profil.guru || "-"} · ${S.profil.sekolah || "-"} · ${S.paket.length} paket${p && p.mapel ? " · " + p.mapel : ""}`; };

/* kaitkan ke persistensi bawaan */
const _touchOld = touch; touch = function () { S.editedAt = Date.now(); if (CLOUD.ready) { CLOUD.pend = true; if (CLOUD.st === "ok") CLOUD.st = "saving"; } _touchOld(); };
const _saveLocalOld = saveLocal; saveLocal = function () { _saveLocalOld(); if (CLOUD.ready && !CLOUD.applying) cloudQueue(); };
const _updPillOld = updPill;
updPill = function () {
  const el = $("#savePill"); if (!el) return; const h = $("#jsonHint");
  if (h) h.textContent = "Cadangan manual (opsional) — data sudah tersimpan otomatis di server";
  el.setAttribute("data-act", "cloudInfo"); el.style.cursor = "pointer";
  const M = {
    connect: ["pill", "Memuat data…", "Mengambil data Anda dari server"],
    saving: ["pill", "Menyimpan…", "Perubahan sedang dikirim ke server"],
    ok: ["pill ok", "Tersimpan", CLOUD.savedAt ? "Tersimpan di server " + new Date(CLOUD.savedAt).toLocaleString("id-ID") : "Data tersimpan di server"],
    err: ["pill warn", "Belum tersimpan · klik", "Perubahan aman di browser ini, tetapi belum masuk ke server. Klik untuk detail."]
  }[CLOUD.st] || ["pill", "…", ""];
  el.className = M[0]; el.innerHTML = `<span class="dot"></span><span>${M[1]}</span>`; el.title = M[2];
};

function cloudQueue(delay = 1500) { CLOUD.rev++; CLOUD.pend = true; if (CLOUD.st !== "err" || CLOUD.fail === 0) CLOUD.st = "saving"; updPill(); clearTimeout(CLOUD.timer); CLOUD.timer = setTimeout(cloudPush, delay); }

async function cloudPush(force) {
  if (!CLOUD.ready && !force) return; if (CLOUD.conflictOpen) return;
  if (CLOUD.busy) { CLOUD.again = true; return; } CLOUD.busy = true; clearTimeout(CLOUD.timer);
  try {
    const t = Math.max(Date.now(), CLOUD.t + 1), rev = CLOUD.rev; if (!S.editedAt) S.editedAt = t;
    const str = JSON.stringify(S); const g = await gz64(str);
    const r = await aaApi("save", { t, base: CLOUD.t, force: !!force, z: g.z, d: g.d, size: str.length, sid: CLOUD.sid, ringkas: ringkas() });
    CLOUD.t = r.t; CLOUD.size = str.length; CLOUD.savedAt = Date.now(); CLOUD.fail = 0; CLOUD.err = "";
    CLOUD.pend = CLOUD.rev !== rev; CLOUD.st = CLOUD.pend ? "saving" : "ok";
    if (!CLOUD.pend) { dirty = false; CLOUD.applying = true; saveLocal(); CLOUD.applying = false; }
  } catch (e) {
    if (e.data && e.data.conflict) { CLOUD.busy = false; return cloudConflict(e.data); }
    CLOUD.fail++; CLOUD.st = "err"; CLOUD.err = String(e && e.message || e); console.warn("AutoAjar simpan:", e);
    if (!e.session) { clearTimeout(CLOUD.timer); CLOUD.timer = setTimeout(cloudPush, Math.min(60000, 3000 * 2 ** Math.min(CLOUD.fail, 5))); }
  } finally { CLOUD.busy = false; updPill(); if (CLOUD.again) { CLOUD.again = false; cloudQueue(400); } }
}

async function cloudConflict(info) {
  if (CLOUD.conflictOpen) return; CLOUD.conflictOpen = true; clearTimeout(CLOUD.timer);
  CLOUD.st = "err"; CLOUD.err = "Data diubah dari perangkat/tab lain"; updPill();
  const pick = await new Promise(res => {
    openModal(`<div class="modal-h"><h3>Data diubah di tempat lain</h3></div><div class="modal-b">
      <p>Data akun Anda baru saja disimpan dari <b>perangkat atau tab lain</b> (${new Date((info.at || 0) * 1000).toLocaleString("id-ID")} · ${esc(info.ringkas || "")}).</p>
      <p>Pilih data yang ingin dipakai. Versi yang tidak dipakai tetap disimpan di <b>Riwayat versi</b>.</p></div>
      <div class="modal-f"><button class="btn" id="cfSrv">Pakai data server</button><button class="btn pri" id="cfMine">Pakai data di layar ini</button></div>`, "sm");
    $("#cfSrv").onclick = () => { closeModal(); res("srv"); }; $("#cfMine").onclick = () => { closeModal(); res("mine"); };
  });
  CLOUD.conflictOpen = false;
  if (pick === "mine") { await cloudPush(true); toast(CLOUD.st === "ok" ? "Data di layar ini disimpan ke server" : "Belum tersimpan, dicoba ulang otomatis", CLOUD.st === "ok" ? "good" : "bad"); }
  else { try { const r = await cloudRead(); if (r) { cloudApply(r, true); toast("Data dari server dimuat", "good"); } } catch (e) { toast("Gagal memuat: " + e.message, "bad"); } }
}

async function cloudRead() {
  const r = await aaApi("load");
  if (!r.ada) return null;
  const o = JSON.parse(await ungz64(r.d, r.z));
  return { m: { t: r.t || 0, at: (r.at || 0) * 1000, size: r.size || 0, ringkas: r.ringkas || "" }, o };
}
function cloudApply(r, keepStep) {
  const st = S.step; CLOUD.applying = true;
  S = migrate(r.o); if (keepStep && st) S.step = st; ensurePaket(); dirty = false; saveLocal(); CLOUD.applying = false;
  CLOUD.t = r.m.t; CLOUD.size = r.m.size || 0; CLOUD.savedAt = r.m.at || Date.now(); CLOUD.pend = false; CLOUD.st = "ok"; render();
}
async function cloudPull(first) {
  const r = await cloudRead();
  if (!r) { // akun masih kosong → unggah data yang ada (mis. dari cache browser)
    if (S.paket.some(p => p.mapel) || S.profil.guru || S.profil.sekolah) { await cloudPush(true); if (first) toast("Data di browser ini disimpan ke akun Anda.", "good"); }
    return;
  }
  const localT = S.editedAt || 0;
  if (first && localT > r.m.t) {
    CLOUD.t = r.m.t;
    if (localT >= BOOT_T) { // guru sudah mengetik sebelum data server selesai dimuat
      const useSrv = await ask("Pakai data yang mana?", `Server punya data tersimpan <b>${new Date(r.m.at || r.m.t).toLocaleString("id-ID")}</b> (${esc(r.m.ringkas || "")}). Anda juga baru mengubah data di layar sebelum data server selesai dimuat.`, "Pakai data server");
      if (useSrv) { cloudApply(r, false); toast("Data server dimuat", "good"); } else await cloudPush(true);
    } else { await cloudPush(true); toast("Perubahan yang belum terkirim dari browser ini disimpan ke server.", "good"); } // cache lokal lebih baru (mis. sempat offline)
    return;
  }
  if (first || r.m.t > CLOUD.t) { cloudApply(r, !first); if (!first) toast("Data diperbarui dari perangkat lain", "good"); }
}

async function cloudInit() {
  CLOUD.st = "connect"; updPill();
  try { await cloudPull(true); if (CLOUD.st !== "err") CLOUD.st = CLOUD.pend ? "saving" : "ok"; }
  catch (e) { console.warn("AutoAjar muat:", e); CLOUD.st = "err"; CLOUD.err = String(e && e.message || e); if (!e.session) setTimeout(() => { if (!CLOUD.ready) return; cloudPull(false).catch(() => {}); }, 15000); }
  CLOUD.ready = true; updPill();
  if (CLOUD.pend && CLOUD.st !== "err") cloudQueue(300);
}

/* ---------- jendela status & riwayat versi ---------- */
A.cloudInfo = async () => {
  const st = { connect: "Memuat…", saving: "Menyimpan perubahan…", ok: "Tersimpan di server", err: "Belum tersimpan" }[CLOUD.st] || "-";
  openModal(`<div class="modal-h"><h3>Penyimpanan Otomatis</h3><button class="btn ghost icon" data-act="closeModal">✕</button></div><div class="modal-b">
    <div class="note ${CLOUD.st === "err" ? "warn" : "good"}"><span>${CLOUD.st === "err" ? "⚠" : "☁"}</span><div class="grow"><b>${st}</b><br>${CLOUD.st === "err" ? `Perubahan tetap ada di browser ini dan dicoba kirim ulang otomatis. Detail: <code>${esc(CLOUD.err)}</code>` : "Setiap perubahan disimpan otomatis ke server beberapa detik setelah mengetik. Masuk dari perangkat mana pun — data langsung dimuat."}</div></div>
    <table class="tb" style="margin-top:10px"><tbody>
      <tr><td>Akun</td><td>${esc(AA.user?.name || "-")}<div class="mini">${esc(AA.user?.email || "")}</div></td></tr>
      <tr><td>Terakhir tersimpan</td><td>${CLOUD.savedAt ? new Date(CLOUD.savedAt).toLocaleString("id-ID") : "-"}</td></tr>
      <tr><td>Ukuran data</td><td>${CLOUD.size ? (CLOUD.size / 1024).toFixed(0) + " KB (dikompres sebelum dikirim)" : "-"}</td></tr>
    </tbody></table>
    <h4 style="margin:18px 0 6px">Riwayat versi</h4>
    <p class="mini" style="margin:0 0 8px">Server menyimpan cadangan otomatis (paling sering tiap 30 menit, maksimal 10 versi). Pulihkan bila ada data yang tidak sengaja terhapus.</p>
    <div id="histBox" class="mini">Memuat riwayat…</div>
    <div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn" data-act="cloudReload">⟳ Muat ulang dari server</button><button class="btn pri" data-act="cloudNow">☁ Simpan sekarang</button></div>
    <p class="mini" style="margin-top:10px">Berkas .json di menu Berkas tetap tersedia sebagai cadangan manual atau untuk memindahkan data dari AutoAjar versi HTML.</p></div>`);
  try {
    const r = await aaApi("history"); const box = $("#histBox"); if (!box) return;
    box.innerHTML = r.list.length ? `<table class="tb"><thead><tr><th>Waktu cadangan</th><th>Isi</th><th></th></tr></thead><tbody>${r.list.map(h => `<tr><td style="white-space:nowrap">${new Date(h.at * 1000).toLocaleString("id-ID")}<div class="mini">${esc(h.alasan)}</div></td><td>${esc(h.ringkas)}<div class="mini">${(h.size / 1024).toFixed(0)} KB</div></td><td><button class="btn sm" data-act="cloudRestore" data-arg="${h.id}">Pulihkan</button></td></tr>`).join("")}</tbody></table>` : "Belum ada cadangan. Cadangan pertama dibuat saat Anda menyimpan perubahan berikutnya (paling cepat 30 menit setelah simpan pertama).";
  } catch (e) { const box = $("#histBox"); if (box) box.textContent = "Gagal memuat riwayat: " + e.message; }
};
A.cloudNow = async () => { await cloudPush(true); closeModal(); toast(CLOUD.st === "ok" ? "Tersimpan di server" : "Belum berhasil, dicoba ulang otomatis", CLOUD.st === "ok" ? "good" : "bad"); };
A.cloudReload = async () => {
  if (CLOUD.pend && !await ask("Muat ulang dari server?", "Ada perubahan yang belum terkirim ke server dan akan hilang.", "Muat ulang", true)) return;
  try { const r = await cloudRead(); closeModal(); if (!r) return toast("Server belum punya data tersimpan"); cloudApply(r, true); toast("Data dimuat ulang dari server", "good"); } catch (e) { toast("Gagal memuat: " + e.message, "bad"); }
};
A.cloudRestore = async id => {
  if (!await ask("Pulihkan versi ini?", "Data saat ini diganti dengan versi cadangan yang dipilih. Data saat ini tetap disimpan dulu di riwayat versi, jadi bisa dikembalikan.", "Pulihkan")) return;
  try {
    if (CLOUD.pend) await cloudPush(true);
    await aaApi("restore", { id: +id }); const r = await cloudRead(); if (r) cloudApply(r, true); toast("Versi cadangan dipulihkan", "good");
  } catch (e) { toast("Gagal memulihkan: " + e.message, "bad"); }
};

/* ---------- menu akun di bilah atas ---------- */
function aaUserMenu() {
  const top = document.querySelector(".top-r"); if (!top || $("#ddUser")) return;
  const n = AA.user?.name || AA.user?.email || "Akun";
  const ini = n.replace(/^(drs?|dra|ir|hj?|prof)\.?\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "A";
  const d = document.createElement("div"); d.className = "dd"; d.id = "ddUser";
  d.innerHTML = `<button class="btn ghost aa-av-btn" data-act="toggleDD" data-arg="ddUser" title="${esc(n)}"><span class="aa-av">${esc(ini)}</span><span class="lbl aa-nm">${esc(n.split(/[\s,]+/)[0])}</span></button>
    <div class="dd-menu">
      <div class="aa-who"><b>${esc(n)}</b><small>${esc(AA.user?.email || "")}</small></div><hr>
      <button data-act="showAccount"><span>👤</span><span>Akun saya<small>Ubah nama & password</small></span></button>
      <button data-act="showSettings"><span>✦</span><span>Pengaturan AI<small>${apiKey ? "API key Gemini tersimpan" : "Belum ada API key — isi di sini"}</small></span></button>
      <button data-act="uiSize"><span>🔍</span><span>Ukuran tampilan<small>${aaUiPref() === "auto" ? "Otomatis" : Math.round(+aaUiPref() * 100) + "%"} · khusus perangkat ini</small></span></button>
      <button data-act="cloudInfo"><span>☁</span><span>Penyimpanan & riwayat versi<small>Pulihkan data versi sebelumnya</small></span></button>
      ${AA.user?.role === "admin" ? `<hr><button data-act="openAdmin"><span>🛠</span><span>Panel Admin<small>Kelola pengguna & pengaturan</small></span></button>` : ""}
      <hr><button data-act="logout"><span>⎋</span><span>Keluar</span></button>
    </div>`;
  top.appendChild(d);
}
A.openAdmin = () => { location.href = "admin.html"; };
/* ---------- ukuran tampilan (zoom), disimpan per perangkat ---------- */
A.uiSize = () => {
  closeDD();
  const cur = aaUiPref(), z = Math.round(aaUiScale() * 100);
  openModal(`<div class="modal-h"><h3>Ukuran tampilan</h3><button class="btn ghost icon" data-act="closeModal">✕</button></div><div class="modal-b">
    <p class="mini" style="margin-top:0">Atur besar-kecilnya tampilan AutoAjar di perangkat ini. <b>Otomatis</b> menyesuaikan lebar layar (laptop ±80%, monitor besar 90%, HP/tablet 100%). Sekarang: <b>${z}%</b>.</p>
    <div class="aa-ui-opts">${AA_UI_OPTS.map(([v, l]) => `<button class="btn ${cur === v ? "pri" : ""}" data-act="uiSet" data-arg="${v}">${l}</button>`).join("")}</div>
  </div>`, "sm");
};
A.uiSet = v => { aaUiSet(v); const d = $("#ddUser"); if (d) { d.remove(); aaUserMenu(); } A.uiSize(); };
A.logout = async () => {
  closeDD();
  if (CLOUD.pend || CLOUD.busy) {
    toast("Menyimpan perubahan terakhir…"); await cloudPush(true);
    if (CLOUD.st === "err" && !await ask("Keluar sekarang?", "Perubahan terakhir belum berhasil dikirim ke server. Bila keluar sekarang, perubahan itu akan hilang.", "Tetap keluar", true)) return;
  }
  try { localStorage.removeItem(STORE_KEY); } catch (e) {} // bersihkan cache di komputer bersama
  dirty = false; CLOUD.pend = false;
  aaLeaving = true;
  try { await SB.auth.signOut(); } catch (e) {}
  location.href = "login.html?keluar=1";
};
A.showAccount = async () => {
  closeDD();
  let me = { name: AA.user?.name || "", email: AA.user?.email || "", wa: "" };
  try { const r = await aaApi("me"); me = r.user; } catch (e) {}
  openModal(`<div class="modal-h"><h3>Akun saya</h3><button class="btn ghost icon" data-act="closeModal">✕</button></div><div class="modal-b">
    ${field("Email (untuk masuk)", `<input class="in" value="${esc(me.email)}" readonly>`, "Hubungi admin bila ingin mengganti email.")}
    ${field("Nama lengkap", `<input class="in" id="accName" value="${esc(me.name)}" maxlength="120">`)}
    ${field("No. WhatsApp", `<input class="in" id="accWa" value="${esc(me.wa || "")}" maxlength="20" inputmode="tel">`)}
    <div class="row" style="margin-top:10px"><button class="btn pri" data-act="saveProfile">Simpan profil</button></div>
    <hr style="border:0;border-top:1px solid var(--line-2);margin:18px 0">
    <h4 style="margin:0 0 8px">Ganti password</h4>
    ${field("Password lama", `<input class="in" id="accOld" type="password" autocomplete="current-password">`)}
    ${field("Password baru (min. 8 karakter)", `<input class="in" id="accNew" type="password" autocomplete="new-password">`)}
    <div class="row" style="margin-top:10px"><button class="btn" data-act="savePassword">Ganti password</button><span id="accRes" class="mini"></span></div></div>`, "sm");
};
A.saveProfile = async () => {
  const name = $("#accName").value.trim(), wa = $("#accWa").value.trim();
  try { await aaApi("profile", { name, wa }); AA.user.name = name; const d = $("#ddUser"); if (d) d.remove(); aaUserMenu(); toast("Profil disimpan", "good"); closeModal(); } catch (e) { toast(e.message, "bad"); }
};
A.savePassword = async () => {
  try { await aaApi("password", { old: $("#accOld").value, new: $("#accNew").value }); $("#accOld").value = $("#accNew").value = ""; $("#accRes").textContent = "✓ Password diganti. Perangkat lain perlu masuk lagi."; toast("Password diganti", "good"); }
  catch (e) { $("#accRes").textContent = "✕ " + e.message; }
};

/* ---------- Pengaturan AI: API key Google AI Studio ---------- */
const maskKey = k => k ? k.slice(0, 6) + "…" + k.slice(-4) : "";
function aiNeedKey() {
  A.showSettings(null, null, null, `<div class="note warn"><span>✦</span><div class="grow"><b>Fitur AI butuh API key Gemini.</b> Gratis — buat sekali di Google AI Studio, lalu tempel di bawah.</div></div>`);
}
A.showSettings = (_a, _b, _c, banner = "") => {
  closeDD();
  openModal(`<div class="modal-h"><h3>Pengaturan AI</h3><button class="btn ghost icon" data-act="closeModal">✕</button></div><div class="modal-b">
    ${banner}
    <p class="mini" style="margin-top:0">AutoAjar memakai <b>Gemini</b> dengan API key dari akun <b>Google AI Studio milik Anda sendiri</b>. Pemakaian AI tercatat di akun Google Anda (tersedia kuota gratis harian). Key disimpan terenkripsi di akun AutoAjar Anda dan hanya dikirim ke browser Anda.</p>
    <ol class="mini aa-steps">
      <li>Buka <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener"><b>aistudio.google.com/apikey</b></a> dan masuk dengan akun Google.</li>
      <li>Klik <b>Create API key</b> (bila diminta, pilih/buat project).</li>
      <li>Salin key (biasanya diawali <code>AIza…</code>) lalu tempel di bawah, klik <b>Simpan</b>.</li>
    </ol>
    ${field("API key Gemini", `<div class="aa-key"><input class="in" id="aiKey" type="password" autocomplete="off" spellcheck="false" placeholder="${apiKey ? "Tersimpan: " + esc(maskKey(apiKey)) + " — isi untuk mengganti" : "Tempel API key di sini"}"><button class="btn sm" type="button" data-act="aiKeyEye" title="Tampilkan">👁</button></div>`, apiKey ? `✓ Key tersimpan (${esc(maskKey(apiKey))}). Kosongkan kolom bila tidak ingin mengganti.` : "Belum ada key tersimpan.")}
    ${field("Model Gemini", `<input class="in" id="aiModel" list="aiModelList" value="${esc(S.ai.model)}" placeholder="otomatis (${AI_MODELS[0]})"><datalist id="aiModelList">${AI_MODELS.map(m => `<option value="${esc(m)}">`).join("")}</datalist>`, `Kosongkan untuk otomatis. Urutan cadangan: ${AI_MODELS.join(" → ")}. <a href="#" data-act="aiListModels">Muat daftar model dari akun Anda</a>`)}
    <div class="row" style="margin-top:14px"><button class="btn pri" data-act="saveAI">Simpan</button><button class="btn" data-act="testAI">Uji koneksi AI</button>${apiKey ? `<button class="btn danger sm" data-act="delAIKey">Hapus key</button>` : ""}<span id="aiRes" class="mini"></span></div>
    <hr style="border:0;border-top:1px solid var(--line-2);margin:18px 0">
    <p class="mini" style="margin:0">Kuota gratis terbatas per menit & per hari. Bila muncul "kuota habis", tunggu sebentar atau coba model lain (mis. <code>gemini-2.5-flash-lite</code>). Jangan bagikan API key Anda ke orang lain.</p>
    </div>`, "sm");
};
A.aiKeyEye = () => { const i = $("#aiKey"); if (i) i.type = i.type === "password" ? "text" : "password"; };
async function aiKeySave(k) { const r = await aaApi("aikey", { key: k }); apiKey = k; AA.apiKey = k; const d = $("#ddUser"); if (d) { d.remove(); aaUserMenu(); } return r; }
A.saveAI = async () => {
  const k = ($("#aiKey")?.value || "").trim(); S.ai.model = ($("#aiModel")?.value || "").trim(); saveLocal();
  try {
    if (k) { if (!/^AIza[\w-]{30,}$/.test(k) && !await ask("Format key tidak biasa", "API key Gemini biasanya diawali <code>AIza</code> dan panjangnya ±39 karakter. Tetap simpan?", "Tetap simpan")) return; await aiKeySave(k); }
    toast("Pengaturan AI disimpan", "good"); closeModal();
  } catch (e) { toast("Gagal menyimpan: " + e.message, "bad"); }
};
A.delAIKey = async () => { if (!await ask("Hapus API key?", "Fitur AI tidak bisa dipakai sampai Anda mengisi key lagi.", "Hapus", true)) return; try { await aiKeySave(""); toast("API key dihapus"); } catch (e) { toast(e.message, "bad"); } };
A.testAI = async () => {
  const k = ($("#aiKey")?.value || "").trim(); const m = ($("#aiModel")?.value || "").trim();
  const old = apiKey, oldM = S.ai.model; if (k) apiKey = k; S.ai.model = m;
  const res = $("#aiRes"); res.textContent = "Menguji…";
  try {
    const r = await callAI('Balas dengan JSON {"ok":true,"pesan":"halo guru"}', "Menguji koneksi AI…");
    res.textContent = r && r.ok ? `✓ Terhubung (model: ${S.ai.model})` : "Respons tidak sesuai";
    if (k && r && r.ok) { await aiKeySave(k); res.textContent += " · key disimpan"; $("#aiKey").value = ""; }
    saveLocal();
  } catch (e) { apiKey = old; if (!m) S.ai.model = oldM; res.textContent = "✕ " + e.message; }
};
A.aiListModels = async () => {
  const k = ($("#aiKey")?.value || "").trim() || apiKey; const res = $("#aiRes");
  if (!k) { res.textContent = "Isi API key dulu."; return; }
  res.textContent = "Memuat daftar model…";
  try {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": k } });
    const j = await r.json(); if (!r.ok) throw new Error(j?.error?.message || "HTTP " + r.status);
    const ms = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes("generateContent") && /gemini/i.test(m.name) && !/embedding|image|tts|audio|live/i.test(m.name)).map(m => m.name.replace(/^models\//, ""));
    const dl = $("#aiModelList"); if (dl) dl.innerHTML = ms.map(m => `<option value="${esc(m)}">`).join("");
    res.textContent = `✓ ${ms.length} model tersedia — klik kolom Model untuk memilih.`;
  } catch (e) { res.textContent = "✕ " + e.message; }
};
A.clearLocal = () => { try { localStorage.removeItem(STORE_KEY); } catch (e) {} toast("Cache browser dihapus (data di server & di layar tetap ada)"); };

/* ---------- pintasan Ctrl+S ---------- */
document.addEventListener("keydown", e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || String(e.key).toLowerCase() !== "s") return;
  e.preventDefault(); toast("Menyimpan…");
  cloudPush(true).then(() => toast(CLOUD.st === "ok" ? "Tersimpan ✓" : "Belum tersimpan, dicoba ulang otomatis", CLOUD.st === "ok" ? "good" : "bad"));
});

/* ---------- kirim perubahan saat tab ditutup/disembunyikan; ambil perubahan saat kembali ---------- */
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") { if (CLOUD.ready && CLOUD.pend && !CLOUD.busy) cloudPush(); return; }
  if (!CLOUD.ready || CLOUD.pend || CLOUD.busy || CLOUD.conflictOpen) return;
  const n = Date.now(); if (n - (CLOUD.lastPoll || 0) < 20000) return; CLOUD.lastPoll = n;
  aaApi("meta").then(m => { if (m.ada && m.t > CLOUD.t) return cloudPull(false); }).catch(e => console.warn(e));
});
window.addEventListener("beforeunload", e => { if (CLOUD.pend) { if (!CLOUD.busy) cloudPush(); e.preventDefault(); e.returnValue = ""; } });

/* ---------- mulai ---------- */
{ const b = document.getElementById("aaBoot"); if (b) b.remove(); }
aaUserMenu();
cpdbOpen().then(ok => { if (!ok) console.warn("Database CP tidak bisa dibuka:", CPDB_ERR); });   // database CP resmi: terbuka, tanpa kunci
updPill();
cloudInit();
if (!apiKey) setTimeout(() => toast("Tip: isi API key Gemini (gratis) di menu akun → Pengaturan AI agar fitur ✦ AI bisa dipakai."), 2500);
