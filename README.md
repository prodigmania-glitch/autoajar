# AutoAjar · Vercel + Supabase

Versi web AutoAjar **tanpa server sendiri**:

- **Vercel** menyajikan halaman (gratis, HTTPS otomatis).
- **Supabase** menyediakan login dan database Postgres (gratis 500 MB).
- **AI Gemini** memakai API key Google AI Studio milik masing-masing guru, jadi Anda tidak menanggung kuota maupun biaya AI.

## Fitur

| | |
|---|---|
| **Akun** | Daftar, masuk, "ingat saya", ganti nama & password (perangkat lain otomatis keluar) |
| **Penyimpanan** | Otomatis ke Supabase ±1,5 detik setelah mengetik, bisa dibuka dari perangkat mana pun |
| **Aman dari bentrok** | Bila data diubah di 2 perangkat/tab, guru memilih data mana yang dipakai |
| **Riwayat versi** | Cadangan otomatis tiap ≥30 menit (maks. 10 versi per guru), bisa dipulihkan sendiri |
| **AI** | API key Gemini milik guru, dipanggil langsung dari browser guru ke Google |
| **Panel Admin** | Setujui pendaftar, nonaktifkan, reset password, jadikan admin, catatan, hapus akun, pengaturan |
| **Database CP resmi** | Tetap terenkripsi; kuncinya dipasang admin sekali dan hanya bisa dibaca akun aktif |
| **Cadangan .json** | Menu Berkas tetap ada, jadi data dari AutoAjar versi HTML bisa diimpor |

## Pemasangan (±15 menit, tanpa coding)

### 1. Buat project Supabase
1. Daftar/masuk di **supabase.com**, lalu klik **New project**. Pilih region **Southeast Asia (Singapore)** dan simpan password database di tempat aman.
2. Buka **SQL Editor** → **New query** → tempel **seluruh isi** `supabase/schema.sql` → **Run**. Hasil yang benar: `Success. No rows returned`.
3. Buka **Authentication → Sign In / Providers → Email**, lalu **matikan "Confirm email"** dan simpan.
   > Pengirim email bawaan Supabase sangat terbatas (hanya ke alamat anggota tim project). Bila "Confirm email" tetap aktif, guru tidak menerima email konfirmasi dan tidak bisa masuk. Persetujuan akun sudah ditangani lewat Panel Admin.
4. Buka **Project Settings → API Keys** (atau tombol **Connect** di atas), lalu salin:
   - **Project URL**, mis. `https://abcdefghijkl.supabase.co`
   - **anon public** key (di project baru namanya **publishable key**, diawali `sb_publishable_`)

   ⚠️ **Jangan** memakai `service_role` / `secret` key.

### 2. Isi `config.js`
Buka `config.js` lalu ganti dua nilai berikut:
```js
window.AA_CONFIG = {
  url: "https://abcdefghijkl.supabase.co",
  anonKey: "eyJhbGciOi...  atau  sb_publishable_..."
};
```
Anon/publishable key memang dirancang untuk ditaruh di browser. Semua akses dibatasi aturan keamanan (Row Level Security) di `schema.sql`.

### 3. Deploy ke Vercel
**Cara A: lewat GitHub (disarankan, pembaruan berikutnya cukup upload ulang)**
1. Buat repository baru di github.com (boleh *Private*), lalu **Add file → Upload files** dan seret semua isi folder ini.
2. Di **vercel.com**: **Add New… → Project → Import** repository tadi.
3. Pilih *Framework Preset*: **Other**, kosongkan *Build Command*, lalu klik **Deploy**.

**Cara B: lewat terminal**
```bash
npx vercel --prod
```

**Cara C: Cloudflare Pages (gratis & boleh komersial, tanpa GitHub)**
1. Masuk ke **dash.cloudflare.com**, lalu buka **Workers & Pages → Create → Pages → Upload assets** (bila yang muncul tab *Workers*, cari tautan *Pages* / "Looking to deploy Pages?").
2. Beri nama project (mis. `autoajar`), lalu seret **folder ini** atau ZIP-nya → **Deploy site**.
3. Alamat Anda menjadi `https://autoajar.pages.dev`. Untuk pembaruan: buka project → **Create deployment** → upload ulang.

Bisa juga lewat GitHub: **Connect to Git**, *Framework preset* **None**, *Build command* dikosongkan, *Build output directory* `/`.
Berkas `_headers` dipakai Cloudflare untuk header keamanan & cache (padanan `vercel.json`). Cloudflare otomatis memendekkan alamat `login.html` menjadi `/login`; ini normal dan semua tautan tetap berfungsi.

### 4. Akun admin & pengaturan
1. Buka alamat Vercel Anda (mis. `https://autoajar.vercel.app`), lalu klik **Daftar akun baru**. **Akun pertama otomatis menjadi admin.**
2. Klik lingkaran inisial di kanan atas → **Panel Admin** → **Pengaturan**:
   - **Pendaftaran**: *Perlu persetujuan admin* (disarankan bila Anda menjual akses) atau *Terbuka*.
   - **No. WhatsApp admin** untuk tombol "Hubungi admin".
   - **Kunci database CP**: lihat bagian berikut.

### Kunci database CP resmi
Database CP 046/H/KR/2025 di AutoAjar terenkripsi AES-GCM. Kuncinya **sama dengan nilai `kunci`** yang selama ini dikirim server lisensi Apps Script Anda (`AutoAjar_Lisensi.gs`) saat aktivasi berhasil. Tempel nilai itu di Panel Admin. Kunci langsung diuji di browser, dan kunci yang salah ditolak. Selama kunci belum dipasang, guru tetap bisa menempel teks CP secara manual.

## Cara kerja AI (API key milik guru)
1. Guru membuka menu akun → **Pengaturan AI** dan mengikuti petunjuk ke **aistudio.google.com/apikey** → *Create API key*.
2. Guru menempel key lalu menekan **Uji koneksi AI**. Bila berhasil, key otomatis tersimpan di akunnya dan ikut ke perangkat lain.
3. Panggilan AI berjalan **langsung dari browser guru ke Google**, tidak lewat Vercel maupun Supabase.
4. Pesan galat dibuat jelas (key salah, kuota gratis habis, model tidak tersedia). Bila kuota satu model habis, aplikasi otomatis mencoba model Gemini lain. Tombol **Muat daftar model** menampilkan model yang bisa dipakai key tersebut.

## Keamanan
- Setiap guru **hanya bisa membaca dan mengubah datanya sendiri** (Row Level Security).
- Akun *menunggu* atau *nonaktif* tidak bisa membaca/menyimpan data dan tidak bisa membaca kunci CP. Penonaktifan berlaku seketika, juga untuk guru yang sedang membuka aplikasi.
- Guru tidak bisa mengubah status atau perannya sendiri (hak kolom dibatasi). Semua aksi admin melewati fungsi yang memeriksa peran admin di database.
- Login dibatasi oleh pembatas laju bawaan Supabase Auth.
- API key Gemini guru tersimpan di tabel `profiles`. Hanya pemilik akun yang bisa membacanya lewat aplikasi; Panel Admin hanya menampilkan "terisi/belum". Pemilik project Supabase (Anda) tetap bisa melihatnya di dashboard Supabase.

## Batas paket gratis (perlu diketahui)
- **Supabase Free**: database 500 MB. Ukuran data per guru biasanya 20–300 KB (sudah dikompres), ditambah maksimal 10 versi riwayat. Panel Admin menampilkan total pemakaian. Bila mendekati batas, naik ke paket Pro.
- **Supabase Free dijeda otomatis bila 7 hari tidak ada aktivitas.** Saat guru aktif memakai, ini tidak terjadi. Bila terjeda, buka dashboard Supabase lalu klik *Restore*.
- **Vercel Hobby** gratis untuk pemakaian non-komersial. Untuk menjual akses, gunakan paket Vercel Pro, atau pakai **Cloudflare Pages** (Cara C) yang gratis, boleh komersial, dan bandwidth-nya tidak dibatasi. Tidak perlu ubah kode.

## Memperbarui
- **Kode AutoAjar dari versi HTML baru**: jalankan `node tools/build-from-html.mjs autoajar_baru.html` (Node.js 18+). Perintah ini menulis ulang `assets/app.js`, `assets/app.css`, `assets/cpdb.js`, dan `index.html`. Setelah itu upload ulang ke GitHub dan Vercel akan deploy otomatis. Data guru tidak tersentuh.
- **Skema database**: `schema.sql` aman dijalankan ulang; data yang ada tidak dihapus.

## Struktur
```
index.html            aplikasi (wajib login)        login.html   masuk & daftar
admin.html            Panel Admin                   config.js    URL & anon key Supabase
assets/boot.js        cek login → muat aplikasi     assets/sync.js  simpan otomatis, bentrok, riwayat, akun, AI key
assets/app.js         inti AutoAjar                 assets/cpdb.js  database CP terenkripsi
assets/vendor/        supabase-js 2.119.0 (disertakan, tidak bergantung CDN)
supabase/schema.sql   tabel, RLS, fungsi simpan & admin
tools/                pembangun dari versi HTML
vercel.json           header keamanan & cache (Vercel)
_headers              header keamanan & cache (Cloudflare Pages)
```

## Cadangan
- Supabase → **Database → Backups** (paket Pro: harian otomatis). Di paket Free, ekspor berkala lewat **Table Editor → user_data → Export to CSV**.
- Guru tetap bisa mengunduh cadangan `.json` dari menu **Berkas**.
