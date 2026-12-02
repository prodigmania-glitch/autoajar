/* AutoAjar · bersama untuk semua halaman: klien Supabase, tema, util */
(function () {
  try { if (localStorage.getItem("autoajar-theme") === "dark") document.documentElement.dataset.theme = "dark"; } catch (e) {}
})();
/* Ukuran tampilan: di laptop/PC dibuat seukuran zoom browser 80–90% agar pas di layar;
   bisa diubah per perangkat lewat menu akun → Ukuran tampilan. HP/tablet tidak diubah. */
const AA_UI_OPTS = [["auto", "Otomatis"], ["0.8", "80%"], ["0.9", "90%"], ["1", "100%"], ["1.1", "110%"]];
function aaUiPref() { try { return localStorage.getItem("aa-ui") || "auto"; } catch (e) { return "auto"; } }
function aaUiScale() {
  const v = aaUiPref();
  if (v !== "auto" && isFinite(+v) && +v > 0) return Math.min(1.5, Math.max(0.5, +v));
  const w = window.innerWidth || 1366;   // innerWidth tidak terpengaruh zoom CSS
  return w < 1024 ? 1 : w < 1600 ? 0.8 : 0.9;
}
function aaUiApply() {
  const z = aaUiScale(), r = document.documentElement;
  r.style.zoom = z === 1 ? "" : String(z);
  r.style.setProperty("--uiz", String(z));   // dipakai CSS untuk mengoreksi satuan vh
  return z;
}
function aaUiSet(v) { try { if (!v || v === "auto") localStorage.removeItem("aa-ui"); else localStorage.setItem("aa-ui", v); } catch (e) {} return aaUiApply(); }
aaUiApply();
window.addEventListener("resize", aaUiApply);
const AA_LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
function aaConfigOk() {
  const c = window.AA_CONFIG || {};
  return /^https?:\/\/[^/]+$/.test(String(c.url || "").replace(/\/$/, "")) && c.url.indexOf("GANTI") < 0 && c.anonKey && c.anonKey.indexOf("GANTI") < 0;
}
/** "Ingat saya": sesi di localStorage (bertahan) atau sessionStorage (hilang saat browser ditutup). */
function aaStore() {
  const remember = AA_LS.get("aa-remember") !== "0";
  try { return remember ? window.localStorage : window.sessionStorage; } catch (e) { return undefined; }
}
let _sb = null;
function aaSb() {
  if (_sb) return _sb;
  const c = window.AA_CONFIG;
  _sb = window.supabase.createClient(c.url.replace(/\/$/, ""), c.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: aaStore(), storageKey: "autoajar-auth" }
  });
  return _sb;
}
function aaEsc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function aaWaLink(num, text) {
  let n = String(num || "").replace(/\D/g, ""); if (!n) return "";
  if (n.startsWith("0")) n = "62" + n.slice(1);
  return "https://wa.me/" + n + (text ? "?text=" + encodeURIComponent(text) : "");
}
/** Terjemahkan pesan galat Supabase ke Bahasa Indonesia. */
function aaErr(e) {
  const m = String((e && (e.message || e.error_description || e.msg)) || e || "");
  const map = [
    [/invalid login credentials/i, "Email atau password salah."],
    [/already registered|already been registered|user_already_exists/i, "Email ini sudah terdaftar. Silakan masuk."],
    [/email not confirmed/i, "Email belum dikonfirmasi. Buka tautan konfirmasi di kotak masuk email Anda (cek juga folder Spam)."],
    [/password should be at least|weak.?password/i, "Password terlalu lemah. Gunakan minimal 8 karakter."],
    [/rate limit|security purposes|too many/i, "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi."],
    [/invalid.*email|email.*invalid|unable to validate email/i, "Format email belum benar."],
    [/signups? not allowed|signup.*disabled/i, "Pendaftaran akun baru sedang ditutup di pengaturan Supabase."],
    [/failed to fetch|network|load failed/i, "Tidak bisa menghubungi server. Periksa internet lalu coba lagi."],
    [/JWT|jwt expired|not authenticated/i, "Sesi berakhir. Silakan masuk lagi."],
    [/relation .* does not exist|could not find the (table|function)|schema cache/i, "Database belum disiapkan: jalankan supabase/schema.sql di SQL Editor Supabase."]
  ];
  for (const [re, t] of map) if (re.test(m)) return t;
  return m || "Terjadi kesalahan.";
}
function aaSetupScreen(msg) {
  document.body.innerHTML = `<main class="lg-wrap"><div class="lg-card"><div class="lg-logo">⚙</div><h2>AutoAjar belum terhubung</h2>
    <p class="lg-sub">${msg || "Isi <code>url</code> dan <code>anonKey</code> Supabase di berkas <code>config.js</code>, lalu deploy ulang."}</p>
    <p class="lg-hint">Panduan lengkap ada di README.md.</p></div></main>`;
}
