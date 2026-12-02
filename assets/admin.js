/* AutoAjar · Panel Admin (Supabase) */
(async function () {
  if (!aaConfigOk()) { location.replace("login.html"); return; }
  const $ = s => document.querySelector(s);
  const main = $("#main");
  const sb = aaSb();
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { location.replace("login.html"); return; }
  const meId = session.user.id;
  const me = (await sb.from("profiles").select("email,role,status").eq("id", meId).maybeSingle()).data;
  if (!me || me.status !== "active" || me.role !== "admin") {
    main.innerHTML = `<div class="lg-card" style="margin:40px auto"><h2>Khusus admin</h2><p class="lg-sub">Halaman ini hanya untuk admin.</p><a class="btn pri lg-btn" href="./">Kembali ke AutoAjar</a></div>`;
    return;
  }
  $("#me").textContent = me.email;
  $("#logout").onclick = async () => { await sb.auth.signOut(); location.href = "login.html?keluar=1"; };

  let users = [], SET = {}, flash = null, filt = "all", q = "";
  let buyers = [], buyErr = "", bq = "", paste = "";
  const fmtT = t => t ? new Date(t).toLocaleString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
  const fmtB = b => b >= 1048576 ? (b / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.round(b / 1024) + " KB";
  const badge = { active: ["ok", "Aktif"], pending: ["warn", "Menunggu"], disabled: ["bad", "Nonaktif"] };

  async function load() {
    const [u, s, b] = await Promise.all([sb.rpc("aa_admin_users"), sb.from("app_settings").select("k,v"), sb.rpc("aa_admin_buyers")]);
    if (u.error) { flash = [aaErr(u.error), true]; users = []; } else users = u.data || [];
    if (b.error) { buyers = []; buyErr = /could not find|schema cache|does not exist/i.test(b.error.message || "") ? "Fitur pembeli lama belum aktif: jalankan ulang seluruh isi supabase/schema.sql di SQL Editor Supabase." : aaErr(b.error); }
    else { buyers = b.data || []; buyErr = ""; }
    SET = {}; (s.data || []).forEach(r => SET[r.k] = r.v);
    render();
  }
  function say(t, bad = false) { flash = [t, bad]; render(); window.scrollTo({ top: 0, behavior: "smooth" }); }

  function render() {
    const cnt = { active: 0, pending: 0, disabled: 0 }; users.forEach(u => cnt[u.status] = (cnt[u.status] || 0) + 1);
    const week = Date.now() - 7 * 864e5;
    const aktif7 = users.filter(u => u.dat && Date.parse(u.dat) > week).length;
    const total = users.reduce((a, u) => a + (+u.dbytes || 0) + (+u.hbytes || 0), 0);
    const ql = q.toLowerCase();
    const list = users.filter(u => (filt === "all" || (filt === "admin" ? u.role === "admin" : u.status === filt)) && (!ql || [u.email, u.name, u.wa].some(x => String(x || "").toLowerCase().includes(ql))));
    const B = (act, id, label, cls = "btn sm") => `<button class="${cls}" data-act="${act}" data-id="${id}">${label}</button>`;
    main.innerHTML = `
      ${flash ? `<div class="flash ${flash[1] ? "bad" : ""}">${aaEsc(flash[0])}</div>` : ""}
      <div class="stats">
        <div class="stat"><b>${users.length}</b><span>Total akun</span></div>
        <div class="stat"><b>${cnt.active}</b><span>Aktif</span></div>
        <div class="stat"><b style="color:var(--warn)">${cnt.pending}</b><span>Menunggu persetujuan</span></div>
        <div class="stat"><b>${aktif7}</b><span>Menyimpan data 7 hari terakhir</span></div>
        <div class="stat"><b>${fmtB(total)}</b><span>Total data + riwayat (kuota gratis Supabase 500 MB)</span></div>
      </div>
      <section class="ad-card">
        <h3>Pengguna</h3>
        <p class="mini">Setujui pendaftar baru, nonaktifkan akun, atur ulang password, atau jadikan admin.</p>
        <div class="filter">
          ${[["all", "Semua"], ["pending", `Menunggu (${cnt.pending})`], ["active", "Aktif"], ["disabled", "Nonaktif"], ["admin", "Admin"]].map(([k, l]) => `<a href="#" class="${filt === k ? "on" : ""}" data-filt="${k}">${l}</a>`).join("")}
          <input class="in" id="q" value="${aaEsc(q)}" placeholder="Cari nama / email / WA…">
        </div>
        <div class="tbl-wrap"><table class="tb">
          <thead><tr><th>Guru</th><th>Status</th><th>Terdaftar / Terakhir buka</th><th>Data</th><th>Aksi</th></tr></thead>
          <tbody>${list.length ? list.map(u => { const self = u.id === meId; const [bc, bl] = badge[u.status] || ["", u.status]; return `<tr>
            <td><b>${aaEsc(u.name || "-")}</b>${self ? ' <span class="mini">(Anda)</span>' : ""}<div class="mini">${aaEsc(u.email)}${u.wa ? ` · <a href="${aaEsc(aaWaLink(u.wa))}" target="_blank" rel="noopener">WA ${aaEsc(u.wa)}</a>` : ""}</div>${u.note ? `<div class="mini">📝 ${aaEsc(u.note)}</div>` : ""}</td>
            <td><span class="badge ${bc}">${bl}</span>${u.role === "admin" ? ' <span class="badge or">Admin</span>' : ""}<div class="mini" style="margin-top:4px">${u.has_key ? "✦ API key terisi" : "Belum isi API key"}</div></td>
            <td class="mini">${fmtT(u.created_at)}<br>Buka: ${fmtT(u.last_seen)}</td>
            <td class="mini">${u.dsize ? `${fmtB(+u.dbytes)}<br>${fmtT(u.dat)}<br>${aaEsc(u.dring || "")}` : "—"}</td>
            <td class="act"><div class="row">
              ${u.status === "pending" ? B("approve", u.id, "✓ Setujui", "btn sm pri") : ""}
              ${u.status === "disabled" ? B("enable", u.id, "Aktifkan") : ""}
              ${u.status !== "disabled" && !self ? B("disable", u.id, "Nonaktifkan") : ""}
              ${!self ? B("reset", u.id, "Reset password") : ""}
              ${!self ? B("role", u.id, u.role === "admin" ? "Jadikan pengguna" : "Jadikan admin") : ""}
              ${B("note", u.id, "Catatan")}
              ${!self ? B("del", u.id, "Hapus", "btn sm danger") : ""}
            </div></td></tr>`; }).join("") : `<tr><td colspan="5" class="mini">Tidak ada pengguna.</td></tr>`}</tbody>
        </table></div>
      </section>
      ${buyersHtml()}
      <section class="ad-card">
        <h3>Pengaturan</h3>
        <label class="lg-lbl">Pendaftaran akun baru</label>
        ${[["approval", "Perlu persetujuan admin", "Siapa pun bisa mendaftar, tetapi baru bisa dipakai setelah Anda setujui. Cocok untuk penjualan akses."], ["open", "Terbuka", "Akun langsung aktif setelah mendaftar."]].map(([k, l, d]) => `<label class="radio"><input type="radio" name="rm" value="${k}" ${SET.register_mode === k ? "checked" : ""}><span><b>${l}</b><small>${d}</small></span></label>`).join("")}
        <label class="lg-lbl" style="margin-top:16px">No. WhatsApp admin</label>
        <input class="in" id="wa" value="${aaEsc(SET.wa_admin || "")}" placeholder="6281234567890" style="max-width:320px">
        <div class="mini" style="margin-top:4px">Dipakai untuk tombol "Hubungi admin" (lupa password, menunggu persetujuan).</div>
        <button class="btn pri" style="margin-top:16px" id="saveSet">Simpan pengaturan</button>
      </section>`;
    const qi = $("#q"); qi.oninput = () => { q = qi.value; const pos = qi.selectionStart; render(); const n = $("#q"); n.focus(); n.setSelectionRange(pos, pos); };
    const bi = $("#bq"); if (bi) bi.oninput = () => { bq = bi.value; const pos = bi.selectionStart; render(); const n = $("#bq"); n.focus(); n.setSelectionRange(pos, pos); };
    const ta = $("#buyPaste"); if (ta) ta.oninput = () => { paste = ta.value; buyPreview(); };
    buyPreview();
  }

  /* ---------- pembeli versi lama ---------- */
  /** Baca tempelan dari Google Sheet (tab), CSV (, atau ;). Kolom dikenali dari judul, atau dari isinya. */
  function parseBuyers(txt) {
    const lines = String(txt || "").split(/\r?\n/).filter(l => l.trim());
    if (!lines.length) return { rows: [], cols: [], bad: 0 };
    const sep = lines[0].includes("\t") ? "\t" : lines[0].includes(";") ? ";" : ",";
    const split = l => l.split(sep).map(c => c.trim().replace(/^"(.*)"$/, "$1").trim());
    const H = { email: /e-?mail|surel/i, kode: /kode|lisensi|licen[sc]e|\bcode\b|serial/i, wa: /whats|\bwa\b|\bhp\b|telp|telepon|phone|ponsel/i, nama: /nama|\bname\b/i };
    const idx = {};
    split(lines[0]).forEach((h, i) => { for (const k in H) if (idx[k] == null && H[k].test(h)) { idx[k] = i; break; } });
    const hasHead = idx.email != null || idx.kode != null;
    const isMail = c => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);
    const guess = cells => { const o = {}; cells.forEach(c => {
      if (!o.email && isMail(c)) o.email = c;
      else if (!o.kode && /^AJAR[-\s]?[A-Z0-9]{4}/i.test(c)) o.kode = c;
      else if (!o.wa && /^\+?[\d\s().-]+$/.test(c) && c.replace(/\D/g, "").length >= 9) o.wa = c;
      else if (!o.nama && /[a-z]/i.test(c) && c.length <= 120) o.nama = c; }); return o; };
    const rows = []; let bad = 0;
    (hasHead ? lines.slice(1) : lines).forEach(l => {
      const c = split(l);
      const o = hasHead ? { email: c[idx.email] || "", wa: c[idx.wa] || "", kode: c[idx.kode] || "", nama: c[idx.nama] || "" } : guess(c);
      const ok = (o.kode && o.kode.replace(/[^A-Z0-9]/gi, "").length >= 6) || (isMail(o.email || "") && String(o.wa || "").replace(/\D/g, "").length >= 9);
      if (ok) rows.push({ email: o.email || "", wa: o.wa || "", kode: o.kode || "", nama: o.nama || "" }); else bad++;
    });
    const cols = hasHead ? Object.keys(idx) : ["dikenali dari isi"];
    return { rows, cols, bad };
  }
  function buyPreview() {
    const el = $("#buyPrev"); if (!el) return;
    if (!paste.trim()) { el.textContent = ""; return; }
    const r = parseBuyers(paste);
    el.textContent = `Terbaca ${r.rows.length} pembeli${r.bad ? `, ${r.bad} baris dilewati (tanpa kode & tanpa email+WA)` : ""} · kolom: ${r.cols.join(", ")}`;
  }
  function buyersHtml() {
    const claimed = buyers.filter(b => b.claimed_by).length;
    const ql = bq.toLowerCase();
    const list = buyers.filter(b => !ql || [b.email, b.wa, b.kode, b.nama, b.claimed_email].some(x => String(x || "").toLowerCase().includes(ql)));
    const shown = list.slice(0, 100);
    const B = (act, id, label, cls = "btn sm") => `<button class="${cls}" data-bact="${act}" data-id="${id}">${label}</button>`;
    return `<section class="ad-card" id="pembeli">
      <h3>Pembeli versi lama</h3>
      <p class="mini">Pembeli yang mendaftar dengan <b>kode lisensi</b> atau <b>email + No. WhatsApp</b> yang sama dengan daftar ini langsung aktif tanpa perlu Anda setujui. Satu lisensi untuk satu akun. Pendaftar yang sudah menunggu dan cocok ikut diaktifkan saat impor.</p>
      ${buyErr ? `<div class="flash bad">${aaEsc(buyErr)}</div>` : `
      <textarea class="in mono" id="buyPaste" rows="5" spellcheck="false" placeholder="Di Google Sheet lisensi: blok kolom Email, WhatsApp, Kode, Nama (ikutkan baris judul) → Ctrl+C → tempel di sini (Ctrl+V)">${aaEsc(paste)}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn pri" id="buyImport">Impor pembeli</button><span class="mini" id="buyPrev"></span></div>
      <div class="filter" style="margin:18px 0 10px;align-items:center"><span class="mini"><b>${buyers.length}</b> pembeli · <b>${claimed}</b> sudah punya akun · <b>${buyers.length - claimed}</b> belum daftar</span>
        ${buyers.length ? `<input class="in" id="bq" value="${aaEsc(bq)}" placeholder="Cari nama / email / WA / kode…">` : ""}</div>
      ${buyers.length ? `<div class="tbl-wrap"><table class="tb">
        <thead><tr><th>Pembeli</th><th>Kode lisensi</th><th>Akun web</th><th>Aksi</th></tr></thead>
        <tbody>${shown.length ? shown.map(b => `<tr>
          <td><b>${aaEsc(b.nama || "-")}</b><div class="mini">${aaEsc(b.email || "—")}${b.wa ? " · WA " + aaEsc(b.wa) : ""}</div></td>
          <td class="mono">${aaEsc(b.kode || "—")}</td>
          <td>${b.claimed_by ? `<span class="badge ok">Sudah daftar</span><div class="mini">${aaEsc(b.claimed_email || "")}<br>${fmtT(b.claimed_at)}</div>` : `<span class="badge">Belum daftar</span>`}</td>
          <td class="act"><div class="row">${b.claimed_by ? B("unclaim", b.id, "Lepas dari akun") : ""}${B("bdel", b.id, "Hapus", "btn sm danger")}</div></td></tr>`).join("") : `<tr><td colspan="4" class="mini">Tidak ditemukan.</td></tr>`}</tbody>
      </table></div>${list.length > shown.length ? `<div class="mini" style="margin-top:8px">Menampilkan 100 dari ${list.length}. Gunakan pencarian untuk menemukan pembeli lain.</div>` : ""}` : ""}`}
    </section>`;
  }
  async function buyAct(a, id) {
    const b = buyers.find(x => String(x.id) === String(id)); if (!b) return;
    const who = b.nama || b.email || b.kode;
    if (a === "unclaim" && !confirm(`Lepas lisensi ${who} dari akun ${b.claimed_email}?\n\nAkun tersebut TETAP aktif. Lisensi ini bisa dipakai lagi untuk mendaftar akun lain (mis. pembeli ganti email).`)) return;
    if (a === "bdel" && !confirm(`Hapus ${who} dari daftar pembeli?${b.claimed_by ? "\n\nAkun web yang sudah terdaftar tetap aktif." : ""}`)) return;
    const r = await sb.rpc("aa_admin_buyer_set", { p_id: b.id, p_action: a === "bdel" ? "delete" : "unclaim" });
    if (r.error) return say(aaErr(r.error), true);
    flash = [a === "bdel" ? `${who} dihapus dari daftar pembeli.` : `Lisensi ${who} dilepas dan bisa dipakai lagi.`, false];
    await load();
  }

  async function act(a, id) {
    const u = users.find(x => x.id === id); if (!u) return;
    let r;
    if (a === "approve" || a === "enable") r = await sb.rpc("aa_admin_set", { p_id: id, p_field: "status", p_value: "active" });
    else if (a === "disable") { if (!confirm(`Nonaktifkan akun ${u.email}? Guru tidak bisa masuk sampai diaktifkan lagi. Datanya tetap aman.`)) return; r = await sb.rpc("aa_admin_set", { p_id: id, p_field: "status", p_value: "disabled" }); }
    else if (a === "role") { if (!confirm(u.role === "admin" ? `Cabut hak admin ${u.email}?` : `Jadikan ${u.email} admin? Admin bisa mengelola semua akun.`)) return; r = await sb.rpc("aa_admin_set", { p_id: id, p_field: "role", p_value: u.role === "admin" ? "user" : "admin" }); }
    else if (a === "note") { const n = prompt("Catatan admin untuk " + u.email + " (mis. no. pesanan):", u.note || ""); if (n === null) return; r = await sb.rpc("aa_admin_set", { p_id: id, p_field: "note", p_value: n }); }
    else if (a === "reset") {
      if (!confirm(`Buat password baru untuk ${u.email}? Guru akan dikeluarkan dari semua perangkat.`)) return;
      r = await sb.rpc("aa_admin_reset_password", { p_id: id });
      if (!r.error) { await load(); return say(`Password baru untuk ${u.email}: ${r.data} — kirimkan ke guru tersebut dan minta ia menggantinya lewat menu Akun saya.`); }
    }
    else if (a === "del") {
      const c = prompt(`Hapus PERMANEN akun ${u.email} beserta SEMUA datanya? Tidak bisa dibatalkan.\n\nKetik email akun untuk konfirmasi:`);
      if (c === null) return; if (c.trim().toLowerCase() !== u.email.toLowerCase()) return say("Penghapusan dibatalkan: email konfirmasi tidak cocok.", true);
      r = await sb.rpc("aa_admin_delete", { p_id: id });
    }
    if (r && r.error) return say(aaErr(r.error), true);
    flash = [{ approve: `Akun ${u.email} aktif.`, enable: `Akun ${u.email} aktif.`, disable: `Akun ${u.email} dinonaktifkan.`, role: "Peran diperbarui.", note: "Catatan disimpan.", del: `Akun ${u.email} beserta datanya dihapus.` }[a], false];
    await load();
  }

  main.addEventListener("click", async e => {
    const f = e.target.closest("[data-filt]"); if (f) { e.preventDefault(); filt = f.dataset.filt; render(); return; }
    const ba = e.target.closest("[data-bact]");
    if (ba) { ba.disabled = true; try { await buyAct(ba.dataset.bact, ba.dataset.id); } finally { ba.disabled = false; } return; }
    if (e.target.id === "buyImport") {
      const { rows } = parseBuyers(paste);
      if (!rows.length) return say("Tidak ada pembeli yang terbaca. Setiap baris perlu kode lisensi, atau email + No. WhatsApp.", true);
      if (!confirm(`Impor ${rows.length} pembeli ke daftar?`)) return;
      e.target.disabled = true;
      const r = await sb.rpc("aa_admin_buyers_import", { p_rows: rows });
      e.target.disabled = false;
      if (r.error) return say(aaErr(r.error), true);
      const d = r.data || {}; paste = "";
      flash = [`Impor selesai: ${d.added || 0} pembeli ditambahkan, ${d.skipped || 0} dilewati (sudah ada di daftar)${d.activated ? `, ${d.activated} pendaftar yang menunggu langsung diaktifkan` : ""}.`, false];
      await load(); return;
    }
    const b = e.target.closest("[data-act]");
    if (b) { b.disabled = true; try { await act(b.dataset.act, b.dataset.id); } finally { b.disabled = false; } return; }
    if (e.target.id === "saveSet") {
      const rm = (document.querySelector('input[name=rm]:checked') || {}).value || "approval";
      const r = await sb.rpc("aa_admin_settings", { p_register_mode: rm, p_wa: $("#wa").value, p_cp_key: "", p_clear_cp: false });
      if (r.error) return say(aaErr(r.error), true);
      flash = ["Pengaturan disimpan.", false];
      await load();
    }
  });

  load();
})();
