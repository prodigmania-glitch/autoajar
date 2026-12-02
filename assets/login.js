/* AutoAjar · halaman masuk & daftar (Supabase Auth) */
(async function () {
  if (!aaConfigOk()) return aaSetupScreen();
  const $ = s => document.querySelector(s);
  const view = $("#view");
  const q = new URLSearchParams(location.search);
  let SET = { register_mode: "approval", wa_admin: "" };
  let msg = q.has("keluar") ? ["ok", "Anda sudah keluar."] : q.has("sesi") ? ["warn", "Sesi berakhir. Silakan masuk lagi."] : null;
  let mode = q.has("daftar") ? "daftar" : "masuk";
  let busy = false, pendNote = null;
  /** Format kode lisensi lama: AJAR-XXXX-XXXX (sama seperti versi lama). */
  const fmtKode = s => { const c = String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); const b = c.startsWith("AJAR") ? c.slice(4) : c; return b ? ("AJAR-" + b.match(/.{1,4}/g).join("-")).slice(0, 14) : ""; };
  const kodeInput = () => `<input class="in" id="kode" autocomplete="off" spellcheck="false" maxlength="20" placeholder="AJAR-XXXX-XXXX">`;
  const bindKode = () => { const k = $("#kode"); if (k) k.addEventListener("input", () => { k.value = fmtKode(k.value) || k.value.toUpperCase(); }); };
  /** Simpan & pulihkan isian form saat tampilan digambar ulang. */
  const FIELDS = ["name", "email", "wa", "kode"];
  const snap = () => { const v = {}; FIELDS.forEach(id => { const el = $("#" + id); if (el) v[id] = el.value; }); return v; };
  const restore = v => { FIELDS.forEach(id => { const el = $("#" + id); if (el && v[id] != null) el.value = v[id]; }); };

  try {
    const { data, error } = await aaSb().from("app_settings").select("k,v");
    if (error) throw error;
    (data || []).forEach(r => SET[r.k] = r.v);
  } catch (e) { msg = ["", aaErr(e)]; }

  const pwField = (id, ac, extra = "") => `<div class="pw"><input class="in" id="${id}" type="password" autocomplete="${ac}" required ${extra}><button type="button" class="pw-eye" data-eye="${id}" aria-label="Tampilkan password">👁</button></div>`;
  const msgHtml = () => msg ? `<div class="lg-msg ${msg[0]}">${aaEsc(msg[1])}</div>` : "";
  const forgot = () => { const wl = aaWaLink(SET.wa_admin, "Halo admin AutoAjar, saya lupa password akun saya.\nEmail: "); return wl ? `<a class="lg-link" href="${aaEsc(wl)}" target="_blank" rel="noopener">Lupa password? Hubungi admin</a>` : `<p class="lg-hint">Lupa password? Minta admin AutoAjar untuk mengatur ulang.</p>`; };

  function render() {
    if (mode === "masuk") {
      view.innerHTML = `<p class="lg-sub">Perangkat ajar lengkap untuk sekolah, madrasah, PAUD &amp; SLB. Masuk untuk melanjutkan pekerjaan Anda.</p>${msgHtml()}
        <form id="f" autocomplete="on">
          <label class="lg-lbl" for="email">Email</label><input class="in" id="email" type="email" inputmode="email" autocomplete="username" required>
          <label class="lg-lbl" for="pw">Password</label>${pwField("pw", "current-password")}
          <label class="lg-check"><input type="checkbox" id="ingat" ${AA_LS.get("aa-remember") === "0" ? "" : "checked"}> Ingat saya di perangkat ini</label>
          <button class="btn pri lg-btn" type="submit" ${busy ? "disabled" : ""}>${busy ? "Memeriksa…" : "Masuk"}</button>
        </form>
        <div class="lg-or">Belum punya akun?</div><button class="btn lg-btn" data-go="daftar" type="button">Daftar akun baru</button>${forgot()}`;
    } else if (mode === "daftar") {
      view.innerHTML = `<p class="lg-sub">${SET.register_mode === "open" ? "Buat akun untuk menyimpan pekerjaan Anda di server — bisa dibuka dari perangkat mana pun." : "Setelah mendaftar, akun perlu <b>disetujui admin</b> sebelum bisa dipakai."}</p>${msgHtml()}
        <form id="f">
          <label class="lg-lbl" for="name">Nama lengkap (dengan gelar)</label><input class="in" id="name" required maxlength="120" autocomplete="name">
          <label class="lg-lbl" for="email">Email</label><input class="in" id="email" type="email" required maxlength="190" autocomplete="email">
          <label class="lg-lbl" for="wa">No. WhatsApp <span class="opt">(untuk dihubungi admin)</span></label><input class="in" id="wa" inputmode="tel" maxlength="20" autocomplete="tel" placeholder="08…">
          <div class="lg-box"><b>Sudah beli AutoAjar versi lama?</b> Isi kode lisensi Anda, <i>atau</i> pakai email &amp; No. WhatsApp yang sama dengan saat pembelian. Akun langsung aktif tanpa menunggu admin.
            <label class="lg-lbl" for="kode">Kode lisensi <span class="opt">(opsional)</span></label>${kodeInput()}</div>
          <label class="lg-lbl" for="pw">Password <span class="opt">(min. 8 karakter)</span></label>${pwField("pw", "new-password", 'minlength="8"')}
          <label class="lg-lbl" for="pw2">Ulangi password</label><input class="in" id="pw2" type="password" required minlength="8" autocomplete="new-password">
          <button class="btn pri lg-btn" type="submit" ${busy ? "disabled" : ""}>${busy ? "Mendaftarkan…" : "Daftar"}</button>
        </form>
        <a class="lg-link" href="#" data-go="masuk">Sudah punya akun? Masuk</a>`;
    }
    bindKode();
    const first = view.querySelector("input"); if (first) setTimeout(() => first.focus(), 30);
  }
  function pending(p, note) {
    const wl = aaWaLink(SET.wa_admin, `Halo admin AutoAjar, mohon aktifkan akun saya.\nNama: ${p.name}\nEmail: ${p.email}`);
    view.innerHTML = `<p class="lg-sub">Halo <b>${aaEsc(p.name || p.email)}</b>, akun Anda <b>menunggu persetujuan admin</b>. Setelah disetujui, klik "Cek lagi".</p>
      ${note ? `<div class="lg-msg ${note[0]}">${aaEsc(note[1])}</div>` : ""}
      <div class="lg-box"><b>Sudah beli AutoAjar versi lama?</b> Masukkan kode lisensi Anda agar akun langsung aktif.
        ${kodeInput()}<button class="btn pri lg-btn" type="button" id="klaim">Aktifkan dengan kode</button></div>
      ${wl ? `<a class="btn lg-btn wa" href="${aaEsc(wl)}" target="_blank" rel="noopener">💬 Hubungi admin (WhatsApp)</a>` : ""}
      <button class="btn lg-btn" type="button" id="cek">⟳ Cek lagi</button>
      <a class="lg-link" href="#" id="out">Keluar</a>`;
    bindKode();
    const claim = async kode => { try { const r = await aaSb().rpc("aa_claim", { p_kode: kode }); return r.error ? { error: aaErr(r.error) } : (r.data || {}); } catch (e) { return { error: aaErr(e) }; } };
    $("#klaim").onclick = async () => {
      const k = fmtKode($("#kode").value);
      if (k.length < 14) return pending(p, ["", "Kode belum lengkap. Formatnya AJAR-XXXX-XXXX."]);
      $("#klaim").disabled = true; $("#klaim").textContent = "Memeriksa…";
      const r = await claim(k);
      if (r.active) { location.replace("./"); return; }
      pending(p, ["", r.error || "Kode lisensi tidak ditemukan."]);
    };
    // "Cek lagi": coba juga cocokkan email + WA dengan daftar pembeli (bila admin baru mengimpornya)
    $("#cek").onclick = async () => { $("#cek").disabled = true; await claim(""); route(true); };
    $("#out").onclick = async e => { e.preventDefault(); await aaSb().auth.signOut(); msg = null; mode = "masuk"; render(); };
  }

  /** Arahkan sesuai status akun. */
  async function route(again) {
    const sb = aaSb(); const { data: { session } } = await sb.auth.getSession();
    if (!session) { render(); return; }
    const { data: p, error } = await sb.from("profiles").select("name,email,status").eq("id", session.user.id).maybeSingle();
    if (error) { msg = ["", aaErr(error)]; render(); return; }
    if (!p) { msg = ["", "Profil akun belum ada. Admin perlu menjalankan ulang supabase/schema.sql di SQL Editor Supabase, lalu coba masuk lagi."]; await sb.auth.signOut(); render(); return; }
    if (p.status === "active") { location.replace("./"); return; }
    if (p.status === "disabled") { await sb.auth.signOut(); msg = ["", "Akun ini dinonaktifkan admin."]; mode = "masuk"; render(); return; }
    const n = pendNote || (again ? ["warn", "Akun belum disetujui admin. Coba lagi nanti."] : null); pendNote = null;
    pending(p, n);
  }

  view.addEventListener("click", e => {
    const eye = e.target.closest("[data-eye]"); if (eye) { const i = $("#" + eye.dataset.eye); i.type = i.type === "password" ? "text" : "password"; return; }
    const go = e.target.closest("[data-go]"); if (go) { e.preventDefault(); mode = go.dataset.go; msg = null; render(); }
  });
  view.addEventListener("submit", async e => {
    e.preventDefault(); if (busy) return;
    const email = $("#email").value.trim().toLowerCase(), pw = $("#pw").value;
    msg = null;
    if (mode === "masuk") {
      AA_LS.set("aa-remember", $("#ingat").checked ? "1" : "0");
      busy = true; render(); $("#email").value = email;
      // klien dibuat ulang agar pilihan "ingat saya" berlaku
      _sb = null; const c = aaSb();
      const { error } = await c.auth.signInWithPassword({ email, password: pw });
      busy = false;
      if (error) { msg = ["", aaErr(error)]; render(); $("#email").value = email; return; }
      return route();
    }
    const v = snap(); v.email = email;
    const name = $("#name").value.trim(), wa = $("#wa").value.trim(), pw2 = $("#pw2").value, kode = fmtKode($("#kode").value);
    if (name.length < 3) msg = ["", "Isi nama lengkap (minimal 3 karakter)."];
    else if (pw.length < 8) msg = ["", "Password minimal 8 karakter."];
    else if (pw !== pw2) msg = ["", "Ulangi password belum sama."];
    else if (kode && kode.length < 14) msg = ["", "Kode lisensi belum lengkap. Formatnya AJAR-XXXX-XXXX (atau kosongkan)."];
    if (msg) { render(); restore(v); return; }
    busy = true; render(); restore(v);
    AA_LS.set("aa-remember", "1"); _sb = null;
    const meta = { name, wa }; if (kode) meta.kode = kode;
    const { data, error } = await aaSb().auth.signUp({ email, password: pw, options: { data: meta, emailRedirectTo: location.origin + location.pathname.replace(/[^/]*$/, "") + "login.html" } });
    busy = false;
    if (error) { msg = ["", aaErr(error)]; render(); restore(v); return; }
    if (kode) pendNote = ["warn", "Kode lisensi tidak cocok atau sudah dipakai akun lain. Periksa lagi kodenya di bawah, atau hubungi admin."];
    if (!data.session) { mode = "masuk"; msg = ["ok", "Pendaftaran berhasil. Buka email dari Supabase lalu klik tautan konfirmasi, kemudian masuk di sini."]; render(); return; }
    route();
  });

  route();
})();
