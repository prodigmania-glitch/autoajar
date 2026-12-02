#!/usr/bin/env node
/* =====================================================================
   AutoAjar (Vercel + Supabase) — pemecah berkas HTML tunggal menjadi aset web.

   Pakai:  node tools/build-from-html.mjs path/ke/autoajar.html --cp-key=KUNCI_CP

   --cp-key : nilai KUNCI_CP dari AutoAjar_Lisensi.gs. Dipakai untuk membuka database CP
              resmi sekali saat build, lalu disimpan TERBUKA (gzip) agar semua guru langsung
              bisa memakai CP tanpa kunci. Boleh dihilangkan bila assets/cpdb.js sudah terbuka
              dan database CP di HTML baru tidak berubah.

   Hasil (ditimpa):
     assets/app.css   — gaya tampilan
     assets/app.js    — inti aplikasi (sudah ditambal untuk versi web)
     assets/cpdb.js   — database CP resmi (terbuka, gzip+base64)
     index.html       — halaman aplikasi (kerangka <body> + pemuat)

   Bagian lisensi Apps Script, Firestore/Canvas, dan pengaturan AI lama
   dibuang; penggantinya ada di assets/sync.js (ditulis tangan, tidak ditimpa).
   Bila Anda memperbarui AutoAjar versi HTML, jalankan ulang skrip ini.
   Skrip berhenti dengan pesan jelas bila ada bagian yang tidak ditemukan.
   ===================================================================== */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
import zlib from "node:zlib";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = process.argv[2];
if (!src) { console.error("Pakai: node tools/build-from-html.mjs <autoajar.html>"); process.exit(1); }
const html = fs.readFileSync(src, "utf8");

function fail(msg) { console.error("✗ " + msg); process.exit(2); }
function between(s, a, b, from = 0) {
  const i = s.indexOf(a, from); if (i < 0) fail("Tidak ditemukan: " + a.slice(0, 60));
  const j = s.indexOf(b, i + a.length); if (j < 0) fail("Tidak ditemukan: " + b.slice(0, 60));
  return [s.slice(i + a.length, j), i, j + b.length];
}
/** ganti tepat satu kemunculan */
function rep(s, from, to, label) {
  const n = s.split(from).length - 1;
  if (n !== 1) fail(`${label || from.slice(0, 60)} — ditemukan ${n}× (harus tepat 1×)`);
  return s.replace(from, () => to);
}
/** potong dari penanda awal sampai sebelum penanda akhir (akhir boleh null = sampai habis) */
function cut(s, startMark, endMark, label) {
  const i = s.indexOf(startMark); if (i < 0) fail("Awal potongan tidak ditemukan: " + label);
  const j = endMark ? s.indexOf(endMark, i) : s.length; if (j < 0) fail("Akhir potongan tidak ditemukan: " + label);
  return s.slice(0, i) + s.slice(j);
}

/* ---------- 1. CSS ---------- */
const [css] = between(html, "<style>", "</style>");

/* ---------- 2. kerangka body ---------- */
const [bodyAll] = between(html, "<body>", "<script>");
let shell = bodyAll.trim() + "\n";

/* ---------- 3. skrip ---------- */
const sIdx = html.lastIndexOf("<script>"), eIdx = html.lastIndexOf("</script>");
if (sIdx < 0 || eIdx < sIdx) fail("Blok <script> utama tidak ditemukan");
let js = html.slice(sIdx + "<script>".length, eIdx);

// 3a. database CP terenkripsi → berkas terpisah (besar, jarang berubah, bisa di-cache)
const cpMatch = js.match(/\nconst CP046_ENC="[A-Za-z0-9+/=]+";\n/);
if (!cpMatch) fail("Konstanta CP046_ENC tidak ditemukan");
js = js.replace(cpMatch[0], "\n");
let cpdb;
{
  const keyArg = (process.argv.find(a => a.startsWith("--cp-key=")) || "").slice(9) || process.env.AUTOAJAR_CP_KEY || "";
  const prev = path.join(ROOT, "assets", "cpdb.js");
  const encB64 = cpMatch[0].match(/"([A-Za-z0-9+/=]+)"/)[1];
  if (keyArg) {
    const raw = Buffer.from(encB64, "base64"), key = Buffer.from(keyArg.trim(), "base64");
    if (key.length !== 32) fail("--cp-key harus kunci base64 32 byte (nilai KUNCI_CP di AutoAjar_Lisensi.gs)");
    let gz;
    try {
      const d = crypto.createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
      d.setAAD(Buffer.from("autoajar-cp")); d.setAuthTag(raw.subarray(raw.length - 16));
      gz = Buffer.concat([d.update(raw.subarray(12, raw.length - 16)), d.final()]);
    } catch (e) { fail("--cp-key tidak cocok dengan database CP di HTML ini"); }
    const n = JSON.parse(zlib.gunzipSync(gz).toString("utf8")).length;
    console.log(`✓ database CP dibuka: ${n} mapel/program`);
    const hash = crypto.createHash("sha256").update(encB64).digest("hex").slice(0, 16);
    cpdb = `/* Database CP resmi 046/H/KR/2025 dkk. (gzip + base64, terbuka). Sumber: ${hash} */\nconst CP046_GZ="${gz.toString("base64")}";\n`;
  } else if (fs.existsSync(prev) && /const CP046_GZ="/.test(fs.readFileSync(prev, "utf8"))) {
    cpdb = fs.readFileSync(prev, "utf8");
    const hash = crypto.createHash("sha256").update(encB64).digest("hex").slice(0, 16);
    if (!cpdb.includes("Sumber: " + hash)) fail("Database CP di HTML ini berbeda dari assets/cpdb.js. Jalankan dengan --cp-key=KUNCI_CP (lihat AutoAjar_Lisensi.gs).");
    console.log("✓ database CP: memakai assets/cpdb.js yang sudah terbuka");
  } else fail("Sertakan --cp-key=KUNCI_CP (nilai KUNCI_CP di AutoAjar_Lisensi.gs) untuk membuka database CP.");
}

// 3b. pengaturan penjual / lisensi Apps Script tidak dipakai lagi
js = cut(js, "/* ===================== PENGATURAN PENJUAL", "const APP_VER", "blok LISENSI");

// 3c. versi & catatan pembaruan
js = js.replace(/const APP_VER = "[^"]+";/, 'const APP_VER = "2.0.0";');
js = rep(js, "const APP_CHANGES = [\n",
  'const APP_CHANGES = [\n  ["2.0.0","Versi web: masuk dengan akun, data tersimpan otomatis di server, riwayat versi data, dan AI Gemini memakai API key Google AI Studio milik masing-masing guru."],\n',
  "APP_CHANGES");

// 3d. AI: API key milik pengguna, daftar model, kunci simpanan lokal per akun
js = rep(js,
  `   Catatan AI: berjalan di Gemini Canvas. apiKey sengaja dikosongkan;
   Canvas menyuntikkan kredensial otomatis. Ubah daftar model di bawah
   bila Canvas memakai model lain (atau isi lewat menu ⚙ Pengaturan AI).`,
  `   Catatan AI (versi web): setiap guru memakai API key Gemini dari akun
   Google AI Studio miliknya sendiri. Key disimpan terenkripsi di server
   dan dikirim hanya ke browser pemiliknya; panggilan AI langsung dari
   browser guru ke Google (server AutoAjar tidak menanggung kuota).`, "komentar AI");
js = js.replace(/\nconst apiKey = "";\n/, '\nlet apiKey = (window.AA_BOOT && AA_BOOT.apiKey) || "";\n');
js = js.replace(/\nconst AI_MODELS = \[[^\]]*\];\n/,
  '\nconst AI_MODELS = ["gemini-2.5-flash", "gemini-flash-latest", "gemini-3-flash-preview", "gemini-2.5-flash-lite"];\n');
js = js.replace(/\nconst STORE_KEY = [^\n]+\n/,
  '\nconst STORE_KEY = "autoajar-web:u" + ((window.AA_BOOT && AA_BOOT.user && AA_BOOT.user.id) || 0); // simpanan sementara di browser, terpisah per akun\n');
if (!js.includes("let apiKey = (window.AA_BOOT") || !js.includes('const STORE_KEY = "autoajar-web:u"') || !js.includes('"gemini-flash-latest"')) fail("Tambalan apiKey/AI_MODELS/STORE_KEY gagal");
js = rep(js, "/* ---------------- AI (Gemini bawaan Canvas) ---------------- */", "/* ---------------- AI (Gemini · API key milik guru) ---------------- */", "judul AI");

// 3e. callAI baru: pesan galat yang jelas (key salah, kuota habis, model tidak ada)
{
  const a = js.indexOf("async function callAI(prompt, label){");
  const b = js.indexOf("\nfunction parseJSON(", a);
  if (a < 0 || b < 0) fail("Fungsi callAI tidak ditemukan");
  js = js.slice(0, a) + fs.readFileSync(path.join(ROOT, "tools", "callai.js"), "utf8").trim() + js.slice(b);
}

// 3f. database CP terbuka: dimuat otomatis tanpa kunci (pesan "terkunci" dibuang)
{
  const a = js.indexOf("let CPDB = null, CPDB_ERR = \"\", CPDB_LOCK = true;");
  const endTok = "\n  return !!CPDB;\n}";
  const e = js.indexOf(endTok, a), b = e + endTok.length;
  if (a < 0 || e < 0 || e - a > 2500) fail("Fungsi cpdbOpen tidak ditemukan");
  js = js.slice(0, a) + `let CPDB = null, CPDB_ERR = "", CPDB_LOCK = false;
/* Database CP resmi (gzip, terbuka) — dimuat otomatis saat aplikasi dibuka, tanpa kunci. */
let _cpdbP = null;
function cpdbOpen(){
  if (CPDB) return Promise.resolve(true);
  return _cpdbP || (_cpdbP = (async () => {
    try {
      if (typeof DecompressionStream === "undefined") throw new Error("Browser belum mendukung dekompresi");
      const raw = Uint8Array.from(atob(CP046_GZ), c => c.charCodeAt(0));
      const txt = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
      CPDB = JSON.parse(txt); CPDB_ERR = "";
    } catch (e) { CPDB_ERR = (e && e.message) || String(e); _cpdbP = null; }
    try { if (typeof render === "function" && S && (S.step === "cp" || S.step === "beranda")) render(); } catch (e) {}
    return !!CPDB;
  })());
}` + js.slice(b);
}
js = js.replace(/\n  if \(!CPDB && CPDB_LOCK\) return [^\n]*/, "");
js = js.replace("AES-GCM terenkripsi; kunci diberikan server lisensi setelah aktivasi", "disertakan terbuka (gzip) di assets/cpdb.js dan dimuat otomatis");
if (/CPDB_LOCK\) return|AA_BOOT\.cpKey|keyB64/.test(js)) fail("Sisa kode kunci CP masih ada");

// 3g. panduan
js = rep(js, "memakai AI bawaan Gemini Canvas. Hasil AI adalah draf",
  "memakai Gemini dengan API key Google AI Studio milik Anda sendiri (gratis dengan batas kuota; atur di ⚙ Pengaturan AI). Hasil AI adalah draf", "teks panduan");

js = js.replace("Setiap perubahan disimpan ke akun Gemini Anda dan dimuat lagi", "Setiap perubahan disimpan ke server AutoAjar dan dimuat lagi");
// 3h. buang modul Firestore/Canvas + lisensi + simpan server lisensi (diganti assets/sync.js)
js = cut(js, "/* ================= PENYIMPANAN OTOMATIS DI AKUN", "/* ===================== MODE MALAM", "modul cloud & lisensi");
js = js.replace("Data dan lisensi Anda tetap tersimpan di akun saat AutoAjar diperbarui.", "Data Anda tetap tersimpan di server saat AutoAjar diperbarui.");
// 3i. pintasan Ctrl+S → dipindah ke sync.js
js = cut(js, "/* ===================== PINTASAN Ctrl+S", null, "pintasan Ctrl+S");

// sisa rujukan lama yang tidak boleh ada
for (const bad of ["LISENSI.", "licGate(", "__firebase_config", "srvStart", "typeof LIC"]) if (js.includes(bad)) fail("Masih ada rujukan lama: " + bad);

/* ---------- 4. tulis ---------- */
const out = (p, s) => { const f = path.join(ROOT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); console.log("✓", p, (Buffer.byteLength(s) / 1024).toFixed(0) + " KB"); };
out("assets/app.css", css.trim() + "\n");
out("assets/cpdb.js", cpdb);
out("assets/app.js", "/* AutoAjar — inti aplikasi (dibangkitkan oleh tools/build-from-html.mjs; jangan sunting langsung) */\n" + js.trim() + "\n");
out("index.html", `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AutoAjar — Perangkat Ajar Lengkap untuk Sekolah, Madrasah, PAUD & SLB</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/app.css">
<link rel="stylesheet" href="assets/web.css">
<script src="assets/common.js"></script>
</head>
<body>
<!-- dibangkitkan oleh tools/build-from-html.mjs; jangan sunting langsung -->
<div id="aaBoot" class="aa-boot"><div class="spin"></div><span>Memuat AutoAjar…</span></div>
${shell}<script src="config.js"></script>
<script src="assets/vendor/supabase-2.119.0.js"></script>
<script src="assets/boot.js"></script>
</body>
</html>
`);
