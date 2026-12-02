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

  let users = [], SET = {}, cpSet = false, flash = null, filt = "all", q = "";
  const fmtT = t => t ? new Date(t).toLocaleString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
  const fmtB = b => b >= 1048576 ? (b / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.round(b / 1024) + " KB";
  const badge = { active: ["ok", "Aktif"], pending: ["warn", "Menunggu"], disabled: ["bad", "Nonaktif"] };

  async function load() {
    const [u, s, c] = await Promise.all([sb.rpc("aa_admin_users"), sb.from("app_settings").select("k,v"), sb.from("app_secrets").select("v").eq("k", "cp_key").maybeSingle()]);
    if (u.error) { flash = [aaErr(u.error), true]; users = []; } else users = u.data || [];
    SET = {}; (s.data || []).forEach(r => SET[r.k] = r.v);
    cpSet = !!(c.data && c.data.v);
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
      ${cpSet ? "" : `<div class="flash bad">Database CP resmi masih terkunci untuk semua guru. Pasang <b>kunci database CP</b> di bagian Pengaturan di bawah.</div>`}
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
      <section class="ad-card">
        <h3>Pengaturan</h3>
        <label class="lg-lbl">Pendaftaran akun baru</label>
        ${[["approval", "Perlu persetujuan admin", "Siapa pun bisa mendaftar, tetapi baru bisa dipakai setelah Anda setujui. Cocok untuk penjualan akses."], ["open", "Terbuka", "Akun langsung aktif setelah mendaftar."]].map(([k, l, d]) => `<label class="radio"><input type="radio" name="rm" value="${k}" ${SET.register_mode === k ? "checked" : ""}><span><b>${l}</b><small>${d}</small></span></label>`).join("")}
        <label class="lg-lbl" style="margin-top:16px">No. WhatsApp admin</label>
        <input class="in" id="wa" value="${aaEsc(SET.wa_admin || "")}" placeholder="6281234567890" style="max-width:320px">
        <div class="mini" style="margin-top:4px">Dipakai untuk tombol "Hubungi admin" (lupa password, menunggu persetujuan).</div>
        <label class="lg-lbl" style="margin-top:16px">Kunci database CP resmi ${cpSet ? '<span class="badge ok">Terpasang ✓</span>' : '<span class="badge bad">Belum dipasang</span>'}</label>
        <input class="in mono" id="cp" autocomplete="off" spellcheck="false" placeholder="${cpSet ? "Terpasang — isi hanya bila ingin mengganti" : "Tempel kunci (base64) di sini"}">
        <div class="mini" style="margin-top:4px">Kunci AES untuk membuka CP resmi 046/H/KR/2025 di AutoAjar — sama dengan nilai <code>kunci</code> dari server lisensi Apps Script lama Anda. Kunci diuji dulu sebelum disimpan.</div>
        ${cpSet ? `<label class="lg-check"><input type="checkbox" id="cpClear"> Hapus kunci yang terpasang</label>` : ""}
        <button class="btn pri" style="margin-top:16px" id="saveSet">Simpan pengaturan</button>
      </section>`;
    const qi = $("#q"); qi.oninput = () => { q = qi.value; const pos = qi.selectionStart; render(); const n = $("#q"); n.focus(); n.setSelectionRange(pos, pos); };
  }

  /** Uji kunci terhadap database CP terenkripsi (sama seperti cara aplikasi membukanya). */
  async function cpTest(keyB64) {
    try {
      const raw = Uint8Array.from(atob(CP046_ENC), c => c.charCodeAt(0));
      const key = await crypto.subtle.importKey("raw", Uint8Array.from(atob(keyB64.trim()), c => c.charCodeAt(0)), "AES-GCM", false, ["decrypt"]);
      const gz = await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(0, 12), additionalData: new TextEncoder().encode("autoajar-cp") }, key, raw.slice(12));
      const txt = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
      return { ok: true, n: JSON.parse(txt).length };
    } catch (e) { return { ok: false, msg: e.name === "OperationError" ? "kunci tidak cocok dengan database CP" : "format kunci tidak valid (" + (e.message || e.name) + ")" }; }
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
    const b = e.target.closest("[data-act]");
    if (b) { b.disabled = true; try { await act(b.dataset.act, b.dataset.id); } finally { b.disabled = false; } return; }
    if (e.target.id === "saveSet") {
      const rm = (document.querySelector('input[name=rm]:checked') || {}).value || "approval";
      const cp = $("#cp").value.trim(), clear = !!($("#cpClear") && $("#cpClear").checked);
      let extra = "";
      if (cp && !clear) { const t = await cpTest(cp); if (!t.ok) return say("Pengaturan TIDAK disimpan: " + t.msg + ".", true); extra = ` Kunci cocok — ${t.n} mapel/program CP terbuka.`; }
      const r = await sb.rpc("aa_admin_settings", { p_register_mode: rm, p_wa: $("#wa").value, p_cp_key: clear ? "" : cp, p_clear_cp: clear });
      if (r.error) return say(aaErr(r.error), true);
      flash = ["Pengaturan disimpan." + extra + (clear ? " Kunci database CP dihapus." : ""), false];
      await load();
    }
  });

  load();
})();
