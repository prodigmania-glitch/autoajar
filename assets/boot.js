/* AutoAjar · pemuat aplikasi: cek login & status akun, ambil profil + kunci CP, lalu muat aplikasi. */
(async function () {
  if (!aaConfigOk()) { location.replace("login.html"); return; }
  const fail = (t, detail) => {
    const b = document.getElementById("aaBoot");
    if (b) b.innerHTML = `<div style="max-width:420px;text-align:center"><b>${aaEsc(t)}</b><div class="mini" style="margin:8px 0 14px">${aaEsc(detail || "")}</div><button class="btn pri" onclick="location.reload()">Coba lagi</button> <a class="btn" href="login.html">Halaman masuk</a></div>`;
  };
  const sb = aaSb();
  let session;
  try { ({ data: { session } } = await sb.auth.getSession()); } catch (e) { return fail("Tidak bisa memeriksa sesi", aaErr(e)); }
  if (!session) { location.replace("login.html"); return; }
  const uid = session.user.id;

  const [prof, sec, set] = await Promise.all([
    sb.from("profiles").select("id,email,name,wa,role,status,ai_key").eq("id", uid).maybeSingle(),
    sb.from("app_secrets").select("v").eq("k", "cp_key").maybeSingle(),
    sb.from("app_settings").select("k,v")
  ]);
  if (prof.error) return fail("Gagal memuat akun", aaErr(prof.error));
  const p = prof.data;
  if (!p || p.status !== "active") { location.replace("login.html"); return; }
  const S0 = {}; (set.data || []).forEach(r => S0[r.k] = r.v);

  window.AA_BOOT = {
    user: { id: p.id, name: p.name || p.email, email: p.email, role: p.role, wa: p.wa },
    apiKey: p.ai_key || "",
    cpKey: (sec.data && sec.data.v) || "",
    wa: aaWaLink(S0.wa_admin),
    waNum: S0.wa_admin || ""
  };
  sb.from("profiles").update({ last_seen: new Date().toISOString() }).eq("id", uid).then(() => {}, () => {});

  // muat aplikasi berurutan
  for (const src of ["assets/cpdb.js", "assets/app.js", "assets/sync.js"]) {
    const ok = await new Promise(res => { const s = document.createElement("script"); s.src = src; s.onload = () => res(true); s.onerror = () => res(false); document.body.appendChild(s); });
    if (!ok) return fail("Gagal memuat " + src, "Periksa koneksi internet lalu coba lagi.");
  }
})();
