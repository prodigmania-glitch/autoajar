/* AutoAjar · halaman masuk & daftar (Supabase Auth) */
(async function () {
  if (!aaConfigOk()) return aaSetupScreen();
  const $ = s => document.querySelector(s);
  const view = $("#view");
  const q = new URLSearchParams(location.search);
  /** Halaman ini: "masuk" (/login) atau "daftar" (/daftar). */
  const PAGE = document.body.dataset.page === "daftar" ? "daftar" : "masuk";
  if (PAGE === "masuk" && q.has("daftar")) { location.replace("daftar"); return; }
  let SET = { register_mode: "approval", wa_admin: "" };
  let msg = q.has("keluar") ? ["ok", "Anda sudah keluar."] : q.has("sesi") ? ["warn", "Sesi berakhir. Silakan masuk lagi."]
    : q.has("nonaktif") ? ["", "Akun ini dinonaktifkan admin."] : q.has("terdaftar") ? ["ok", "Pendaftaran berhasil. Buka email dari Supabase lalu klik tautan konfirmasi, kemudian masuk di sini."] : null;
  const mode = PAGE;
  /** Ke halaman masuk (dari /daftar pindah halaman; di /login cukup gambar ulang). */
  const toLogin = (qs, m) => { if (PAGE === "daftar") { location.replace("login" + (qs ? "?" + qs : "")); return; } msg = m || null; render(); };
  let busy = false, pendNote = null;
  /** Simpan & pulihkan isian form saat tampilan digambar ulang. */
  const FIELDS = ["name", "email", "wa"];
  const snap = () => { const v = {}; FIELDS.forEach(id => { const el = $("#" + id); if (el) v[id] = el.value; }); return v; };
  const restore = v => { FIELDS.forEach(id => { const el = $("#" + id); if (el && v[id] != null) el.value = v[id]; }); };

  try {
    const { data, error } = await aaSb().from("app_settings").select("k,v");
    if (error) throw error;
    (data || []).forEach(r => SET[r.k] = r.v);
  } catch (e) { msg = ["", aaErr(e)]; }

  /** Ikon mata: terbuka = password tersembunyi (klik untuk tampilkan), dicoret = password terlihat. */
  const EYE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.4 3.4"/><path d="M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7c1.9 0 3.6-.6 5-1.5"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M2 2l20 20"/></svg>';
  const pwField = (id, ac, extra = "") => `<div class="pw"><input class="in" id="${id}" type="password" autocomplete="${ac}" required ${extra}><button type="button" class="pw-eye" data-eye="${id}" aria-label="Tampilkan password" aria-pressed="false" title="Tampilkan password">${EYE}</button></div>`;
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
        <div class="lg-or">Belum punya akun?</div><a class="btn lg-btn" href="daftar">Daftar akun baru</a>${forgot()}`;
    } else if (mode === "daftar") {
      view.innerHTML = `<p class="lg-sub">${SET.register_mode === "open" ? "Buat akun untuk menyimpan pekerjaan Anda di server — bisa dibuka dari perangkat mana pun." : "Setelah mendaftar, akun perlu <b>disetujui admin</b> sebelum bisa dipakai."}</p>${msgHtml()}
        <form id="f">
          <label class="lg-lbl" for="name">Nama</label><input class="in" id="name" required maxlength="120" autocomplete="name">
          <label class="lg-lbl" for="email">Email</label><input class="in" id="email" type="email" required maxlength="190" autocomplete="email">
          <label class="lg-lbl" for="wa">No. WhatsApp <span class="opt">(untuk dihubungi admin)</span></label><input class="in" id="wa" inputmode="tel" maxlength="20" autocomplete="tel" placeholder="08…">
          <label class="lg-lbl" for="pw">Password <span class="opt">(min. 8 karakter)</span></label>${pwField("pw", "new-password", 'minlength="8"')}
          <label class="lg-lbl" for="pw2">Ulangi password</label>${pwField("pw2", "new-password", 'minlength="8"')}
          <button class="btn pri lg-btn" type="submit" ${busy ? "disabled" : ""}>${busy ? "Mendaftarkan…" : "Daftar"}</button>
        </form>
        <a class="lg-link" href="login">Sudah punya akun? Masuk</a>`;
    }
    const first = view.querySelector("input"); if (first) setTimeout(() => first.focus(), 30);
  }
  function pending(p, note) {
    const wl = aaWaLink(SET.wa_admin, `Halo admin AutoAjar, mohon aktifkan akun saya.\nNama: ${p.name}\nEmail: ${p.email}`);
    view.innerHTML = `<p class="lg-sub">Halo <b>${aaEsc(p.name || p.email)}</b>, akun Anda <b>menunggu persetujuan admin</b>. Setelah disetujui, klik "Cek lagi".</p>
      ${note ? `<div class="lg-msg ${note[0]}">${aaEsc(note[1])}</div>` : ""}
      ${wl ? `<a class="btn lg-btn wa" href="${aaEsc(wl)}" target="_blank" rel="noopener">💬 Hubungi admin (WhatsApp)</a>` : ""}
      <button class="btn lg-btn" type="button" id="cek">⟳ Cek lagi</button>
      <a class="lg-link" href="#" id="out">Keluar</a>`;
    const claim = async () => { try { const r = await aaSb().rpc("aa_claim", { p_kode: "" }); return r.error ? { error: aaErr(r.error) } : (r.data || {}); } catch (e) { return { error: aaErr(e) }; } };
    // "Cek lagi": coba juga cocokkan email + WA dengan daftar pembeli (bila admin baru mengimpornya)
    $("#cek").onclick = async () => { $("#cek").disabled = true; await claim(); route(true); };
    $("#out").onclick = async e => { e.preventDefault(); await aaSb().auth.signOut(); toLogin("keluar=1", ["ok", "Anda sudah keluar."]); };
  }

  /** Arahkan sesuai status akun. */
  async function route(again) {
    const sb = aaSb(); const { data: { session } } = await sb.auth.getSession();
    if (!session) { render(); return; }
    const { data: p, error } = await sb.from("profiles").select("name,email,status").eq("id", session.user.id).maybeSingle();
    if (error) { msg = ["", aaErr(error)]; render(); return; }
    if (!p) { msg = ["", "Profil akun belum ada. Admin perlu menjalankan ulang supabase/schema.sql di SQL Editor Supabase, lalu coba masuk lagi."]; await sb.auth.signOut(); render(); return; }
    if (p.status === "active") { location.replace("./"); return; }
    if (p.status === "disabled") { await sb.auth.signOut(); toLogin("nonaktif=1", ["", "Akun ini dinonaktifkan admin."]); return; }
    const n = pendNote || (again ? ["warn", "Akun belum disetujui admin. Coba lagi nanti."] : null); pendNote = null;
    pending(p, n);
  }

  view.addEventListener("click", e => {
    const eye = e.target.closest("[data-eye]");
    if (eye) {
      const i = $("#" + eye.dataset.eye), show = i.type === "password", t = show ? "Sembunyikan password" : "Tampilkan password";
      i.type = show ? "text" : "password"; eye.innerHTML = show ? EYE_OFF : EYE;
      eye.setAttribute("aria-pressed", String(show)); eye.setAttribute("aria-label", t); eye.title = t;
      return;
    }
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
    const name = $("#name").value.trim(), wa = $("#wa").value.trim(), pw2 = $("#pw2").value;
    if (name.length < 3) msg = ["", "Isi nama (minimal 3 karakter)."];
    else if (pw.length < 8) msg = ["", "Password minimal 8 karakter."];
    else if (pw !== pw2) msg = ["", "Ulangi password belum sama."];
    if (msg) { render(); restore(v); return; }
    busy = true; render(); restore(v);
    AA_LS.set("aa-remember", "1"); _sb = null;
    const meta = { name, wa };
    const { data, error } = await aaSb().auth.signUp({ email, password: pw, options: { data: meta, emailRedirectTo: location.origin + location.pathname.replace(/[^/]*$/, "") + "login.html" } });
    busy = false;
    if (error) { msg = ["", aaErr(error)]; render(); restore(v); return; }
    if (!data.session) { toLogin("terdaftar=1"); return; }
    route();
  });

  route();
})();
