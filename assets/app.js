/* AutoAjar — inti aplikasi (dibangkitkan oleh tools/build-from-html.mjs; jangan sunting langsung) */
const APP_VER = "2.0.0";
const APP_CHANGES = [
  ["2.0.0","Versi web: masuk dengan akun, data tersimpan otomatis di server, riwayat versi data, dan AI Gemini memakai API key Google AI Studio milik masing-masing guru."],
  ["1.5.2","Pintasan Ctrl+S (⌘+S di Mac) untuk langsung menyimpan."],
  ["1.5.1","Perbaikan: tidak lagi muncul \"Gagal sinkron\" dari penyimpanan Canvas; semua data lewat server AutoAjar."],
  ["1.5.0","Data disimpan di server AutoAjar mengikuti lisensi — tidak hilang walau link Canvas diperbarui. Pindah ke link baru cukup aktivasi ulang dengan email & WA yang sama."],
  ["1.4.0","Tanda versi & catatan pembaruan (klik label versi di samping nama AutoAjar)."],
  ["1.3.0","Mode malam (tombol 🌙 di kanan atas)."],
  ["1.2.0","Perbaikan penyimpanan akun."],
  ["1.1.0","Aktivasi lisensi dengan email pembelian, penyimpanan otomatis di akun Google."]
];
/* mode malam: pasang secepatnya agar tidak berkedip putih */
try{ if(localStorage.getItem("autoajar-theme")==="dark") document.documentElement.dataset.theme="dark"; }catch(e){}
/* =====================================================================
   AUTOAJAR — inti aplikasi
   Catatan AI (versi web): setiap guru memakai API key Gemini dari akun
   Google AI Studio miliknya sendiri. Key disimpan terenkripsi di server
   dan dikirim hanya ke browser pemiliknya; panggilan AI langsung dari
   browser guru ke Google (server AutoAjar tidak menanggung kuota).
   ===================================================================== */
let apiKey = (window.AA_BOOT && AA_BOOT.apiKey) || "";
const AI_MODELS = ["gemini-2.5-flash", "gemini-flash-latest", "gemini-3-flash-preview", "gemini-2.5-flash-lite"];
const STORE_KEY = "autoajar-web:u" + ((window.AA_BOOT && AA_BOOT.user && AA_BOOT.user.id) || 0); // simpanan sementara di browser, terpisah per akun

const HARI = ["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
const HARI_AJAR = ["Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const BLN3 = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
const DPL = ["DPL1: Keimanan dan Ketakwaan terhadap Tuhan YME","DPL2: Kewargaan","DPL3: Penalaran Kritis","DPL4: Kreativitas","DPL5: Kolaborasi","DPL6: Kemandirian","DPL7: Kesehatan","DPL8: Komunikasi"];
const JENIS_LIBUR = ["Libur Nasional","Cuti Bersama","Libur Semester/Sekolah","Asesmen/Ujian","Kegiatan Sekolah","Lainnya"];
const MAPEL = {
  SD:["Pendidikan Agama Islam dan Budi Pekerti","Pendidikan Agama Kristen dan Budi Pekerti","Pendidikan Agama Katolik dan Budi Pekerti","Pendidikan Agama Hindu dan Budi Pekerti","Pendidikan Agama Buddha dan Budi Pekerti","Pendidikan Agama Khonghucu dan Budi Pekerti","Pendidikan Pancasila","Bahasa Indonesia","Matematika","IPAS","Seni Musik","Seni Rupa","Seni Teater","Seni Tari","PJOK","Bahasa Inggris","Koding dan Kecerdasan Artifisial","Muatan Lokal"],
  SMP:["Pendidikan Agama Islam dan Budi Pekerti","Pendidikan Agama Kristen dan Budi Pekerti","Pendidikan Agama Katolik dan Budi Pekerti","Pendidikan Agama Hindu dan Budi Pekerti","Pendidikan Agama Buddha dan Budi Pekerti","Pendidikan Agama Khonghucu dan Budi Pekerti","Pendidikan Pancasila","Bahasa Indonesia","Matematika","IPA","IPS","Bahasa Inggris","PJOK","Informatika","Seni Musik","Seni Rupa","Seni Teater","Seni Tari","Prakarya","Koding dan Kecerdasan Artifisial","Muatan Lokal"],
  SMA:["Pendidikan Agama Islam dan Budi Pekerti","Pendidikan Agama Kristen dan Budi Pekerti","Pendidikan Agama Katolik dan Budi Pekerti","Pendidikan Agama Hindu dan Budi Pekerti","Pendidikan Agama Buddha dan Budi Pekerti","Pendidikan Agama Khonghucu dan Budi Pekerti","Pendidikan Pancasila","Bahasa Indonesia","Matematika","Bahasa Inggris","PJOK","Sejarah","IPA","IPS","Informatika","Fisika","Kimia","Biologi","Sosiologi","Ekonomi","Geografi","Antropologi","Matematika Tingkat Lanjut","Bahasa Indonesia Tingkat Lanjut","Bahasa Inggris Tingkat Lanjut","Bahasa Arab","Bahasa Jepang","Bahasa Mandarin","Bahasa Jerman","Bahasa Prancis","Seni Musik","Seni Rupa","Seni Teater","Seni Tari","Prakarya dan Kewirausahaan","Koding dan Kecerdasan Artifisial","Muatan Lokal"],
  SMK:["Pendidikan Agama Islam dan Budi Pekerti","Pendidikan Agama Kristen dan Budi Pekerti","Pendidikan Agama Katolik dan Budi Pekerti","Pendidikan Agama Hindu dan Budi Pekerti","Pendidikan Agama Buddha dan Budi Pekerti","Pendidikan Agama Khonghucu dan Budi Pekerti","Pendidikan Pancasila","Bahasa Indonesia","PJOK","Sejarah","Seni Budaya","Matematika","Bahasa Inggris","Informatika","Projek IPAS","Dasar-dasar Program Keahlian","Konsentrasi Keahlian","Projek Kreatif dan Kewirausahaan","Praktik Kerja Lapangan","Mata Pelajaran Pilihan","Koding dan Kecerdasan Artifisial","Muatan Lokal"]
};
const KELAS = {SD:[1,2,3,4,5,6],SMP:[7,8,9],SMA:[10,11,12],SMK:[10,11,12]};
const faseOf = k => { if(typeof S!=="undefined"&&S&&S.profil&&S.profil.mode==="paud") return "Fondasi"; k=+k; if(!k) return "-"; if(k<=2) return "A"; if(k<=4) return "B"; if(k<=6) return "C"; if(k<=9) return "D"; if(k===10) return "E"; return "F"; };
const MENIT_STD = {SD:35,SMP:40,SMA:45,SMK:45,MI:35,MTs:40,MA:45,MAK:45,SDLB:30,SMPLB:35,SMALB:40,TK:180,RA:180,KB:120,TPA:120,SPS:120};
const menitJP = j => (typeof S!=="undefined"&&S&&S.profil&&+S.profil.menitJP>0 ? +S.profil.menitJP : 0) || MENIT_STD[j] || 35;
const KKTP_LVL = ["Belum Berkembang","Layak","Cakap","Mahir"];
const SARANA = ["Proyektor / LCD","Internet / Wi-Fi","Laboratorium IPA","Laboratorium Komputer","Perpustakaan","Printer","Speaker / Audio","Lapangan / Ruang Olahraga","Kebun / Lingkungan Sekolah","Murid membawa HP/Gawai","Tablet / Chromebook Sekolah","Smart TV / Papan Interaktif"];
const CADANGAN = ["Cadangan: remedial / pengayaan / asesmen","Cadangan","Pengayaan","Review Materi","Asesmen Sumatif"];

const STEPS = [
  {id:"profil",  n:1, t:"Profil Guru & Sekolah", ph:0, tags:["code"]},
  {id:"paket",   n:2, t:"Paket Mengajar", ph:0, tags:["code"]},
  {id:"kalender",n:3, t:"Kalender & Hari Efektif", ph:0, tags:["code"]},
  {id:"cp",      n:4, t:"Capaian Pembelajaran", ph:1, tags:["code","ai"]},
  {id:"atp",     n:5, t:"Alur Tujuan Pembelajaran", ph:1, tags:["ai"]},
  {id:"prota",   n:6, t:"Program Tahunan", ph:1, tags:["code"]},
  {id:"promes",  n:7, t:"Program Semester", ph:1, tags:["code"]},
  {id:"kktp",    n:8, t:"KKTP", ph:2, tags:["ai"]},
  {id:"modul",   n:9, t:"Modul Ajar / RPM", ph:2, tags:["ai"]},
  {id:"lkpd",    n:10,t:"LKPD", ph:2, tags:["ai","opt"]},
  {id:"asesmen", n:11,t:"Rencana Asesmen", ph:3, tags:["ai"]},
  {id:"analisis",n:12,t:"Analisis Soal & Nilai Rapor", ph:3, tags:["code","ai"]},
  {id:"absensi", n:13,t:"Absensi Murid", ph:4, tags:["code"]},
  {id:"jurnal",  n:14,t:"Jurnal Mengajar", ph:4, tags:["code","opt"]}
];
const PHASES = ["I · Fondasi","II · Perencanaan","III · Pembelajaran","IV · Asesmen","V · Administrasi Kelas"];

/* ---------------- STATE ---------------- */
const uid = () => Math.random().toString(36).slice(2,9);
const defState = () => ({
  v:1,
  profil:{sekolah:"",jenjang:"SD",kota:"",tahun:"2026/2027",guru:"",nip:"",kepsek:"",nipKepsek:"",tglTtd:"",sarana:[],kondisi:"",mode:"umum",kopOn:false,kop1:"",kop2:"",alamat:""},
  kalender:{gMulai:"2026-07-13",gAkhir:"2026-12-18",hMulai:"2027-01-04",hAkhir:"2027-06-18",libur:[]},
  paket:[], kelas:{}, aktif:null, step:"beranda", ai:{model:""}, savedAt:null
});
const newPaket = (o={}) => linkAna(Object.assign({
  id:uid(), kelas:"", mapel:"", rombel:"", semester:"Ganjil", cakupan:"tahun", bab:{Ganjil:"",Genap:""},
  hari:{Senin:0,Selasa:0,Rabu:0,Kamis:0,Jumat:0,Sabtu:0}, dpl:[],
  cp:{sumber:"Keputusan Kepala BSKAP No. 046/H/KR/2025",teks:"",elemen:[]},
  atp:[], promes:null, kktp:{}, modul:{cfg:{tp:"",tema:"",pert:2,menit:0,skenario:""},data:{}}, lkpd:{cfg:{tp:"",jenis:"Kelompok / Diskusi"},data:{}},
  asesmen:{}, analisis:{nPG:10,nUr:3,batas:70,butir:[],siswa:[],rek:""}, jurnal:{}, raporDesk:{}, raporBatas:""
}, o));
/* Banyak asesmen per paket: p.anaSets = semua asesmen; p.analisis = asesmen aktif (objek yang sama).
   Setelah memuat JSON/kloning, referensi dihubungkan ulang di sini. */
const JENIS_ASES = ["Formatif","Sumatif Lingkup Materi","Sumatif Tengah Semester (ASTS)","Sumatif Akhir Semester (ASAS)","Sumatif Akhir Tahun (ASAT)","Tugas / Proyek / Praktik"];
function anaDefaults(s,n){ const d={nPG:10,nUr:3,batas:70,butir:[],siswa:[],rek:"",opsi:4,nama:`Asesmen ${n||1}`,jenis:"Sumatif Lingkup Materi",bobot:1,tgl:""}; Object.keys(d).forEach(k=>{ if(s[k]===undefined) s[k]=Array.isArray(d[k])?[]:d[k]; }); if(!s.id) s.id=uid(); return s; }
function linkAna(p){ if(!Array.isArray(p.anaSets)||!p.anaSets.length){ p.anaSets=[anaDefaults(p.analisis||{},1)]; }
  p.anaSets.forEach((s,i)=>anaDefaults(s,i+1)); const act=p.anaSets.find(s=>s.id===p.anaAktif)||p.anaSets[0]; p.anaAktif=act.id; p.analisis=act; if(!p.raporDesk) p.raporDesk={}; return p; }
let S = defState();
let dirty = false;           // ada perubahan belum diunduh (.json)
let UI = {kktpSel:[], asesSel:[], atpEl:0, modTab:"identifikasi", modEdit:"", lkpdEdit:false, kktpEdit:false, jurSem:"", sim:false, absDate:"", absMonth:"", rombel:{}, jurMonth:"", cpN:""};

const P = () => S.paket.find(p=>p.id===S.aktif) || null;
/* kelas paralel: Rombel boleh berisi beberapa nama dipisah koma (mis. "7A, 7B, 7C") */
const rombels = p => String(p&&p.rombel||"").split(/[,;\/]+/).map(x=>x.trim()).filter(Boolean);
const jKey = (p,d) => rombels(p).length>1 ? `${d}@r${Math.max(0,rombels(p).indexOf(activeRombel(p)))}` : d;
const rombelBar = p => rombels(p).length>1 ? `<div class="row" style="margin-bottom:14px"><span class="mini"><b>Kelas paralel — pilih rombel:</b></span>${rombels(p).map(r=>`<button class="btn sm ${r===activeRombel(p)?"pri":""}" data-act="setRombel" data-arg="${esc(r)}">${esc(r)}</button>`).join("")}</div>` : "";
const activeRombel = p => { const l=rombels(p); return l.includes(UI.rombel[p.id]) ? UI.rombel[p.id] : (l[0]||""); };
function ensurePaket(){ if(!S.paket.length){ const p=newPaket(); S.paket.push(p); S.aktif=p.id; } if(!P()) S.aktif=S.paket[0].id; }

/* ---------------- UTIL ---------------- */
const $ = s => document.querySelector(s);
const esc = s => String(s==null?"":s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nl2br = s => esc(s).replace(/\n/g,"<br>");
const num = v => { const n=parseFloat(String(v).replace(",",".")); return isFinite(n)?n:0; };
const fx = (n,d=2) => (isFinite(n)?n:0).toFixed(d).replace(".",",");
const sum = a => a.reduce((x,y)=>x+(+y||0),0);
const clone = o => JSON.parse(JSON.stringify(o));
function getPath(path){ let o = path.startsWith("P.") ? P() : S; const ks = path.replace(/^P\./,"").split("."); for(const k of ks){ if(o==null) return undefined; o=o[k]; } return o; }
function setPath(path,val){ let o = path.startsWith("P.") ? P() : S; const ks = path.replace(/^P\./,"").split("."); const last=ks.pop(); for(const k of ks){ if(o[k]==null) o[k]={}; o=o[k]; } o[last]=val; }

/* tanggal tanpa zona waktu */
const pd = s => { if(!s) return null; const [y,m,d]=s.split("-").map(Number); return new Date(Date.UTC(y,m-1,d)); };
const ds = d => d.toISOString().slice(0,10);
const addDay = (d,n=1) => new Date(d.getTime()+n*864e5);
const fmtTgl = s => { const d=pd(s); return d? `${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`:"-"; };
const fmtTglS = s => { const d=pd(s); return d? `${d.getUTCDate()} ${BLN3[d.getUTCMonth()]} ${d.getUTCFullYear()}`:"-"; };
const fmtHari = s => { const d=pd(s); return d? `${HARI[d.getUTCDay()]}, ${fmtTglS(s)}`:"-"; };
const pekan = s => Math.ceil(pd(s).getUTCDate()/7);
const today = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };

/* ---------------- PERSISTENSI ---------------- */
let saveT = null;
function touch(){ dirty = true; updPill(); clearTimeout(saveT); saveT=setTimeout(saveLocal,500); }
function saveLocal(){ try{ localStorage.setItem(STORE_KEY, JSON.stringify({S,dirty})); }catch(e){} }
function loadLocal(){ try{ const r=localStorage.getItem(STORE_KEY); if(!r) return false; const o=JSON.parse(r); if(o&&o.S){ S=migrate(o.S); dirty=!!o.dirty; return true; } }catch(e){} return false; }
function migrate(o){ const d=defState(); const r=Object.assign(d,o); r.profil=Object.assign(defState().profil,o.profil||{}); r.profil.sarana=r.profil.sarana||[]; r.kalender=Object.assign(defState().kalender,o.kalender||{}); r.paket=(o.paket||[]).map(p=>{ const b=newPaket(); const q=Object.assign(b,p); q.hari=Object.assign(newPaket().hari,p.hari||{}); q.cp=Object.assign(newPaket().cp,p.cp||{}); q.modul=Object.assign(newPaket().modul,p.modul||{}); q.modul.cfg=Object.assign(newPaket().modul.cfg,(p.modul||{}).cfg||{}); q.lkpd=Object.assign(newPaket().lkpd,p.lkpd||{}); q.bab=Object.assign({Ganjil:"",Genap:""},p.bab||{}); q.analisis=Object.assign(newPaket().analisis,p.analisis||{}); if(!p.anaSets){ q.anaSets=null; q.anaAktif=null; } linkAna(q); return q;}); r.ai=Object.assign({model:""},o.ai||{}); r.kelas=o.kelas||{}; return r; }
function updPill(){ const el=$("#savePill"); if(!el) return; if(dirty){ el.className="pill warn"; el.innerHTML='<span class="dot"></span><span>Belum diunduh (.json)</span>'; el.title="Pekerjaan tersimpan sementara di browser ini. Unduh berkas .json agar aman."; } else { el.className="pill ok"; el.innerHTML='<span class="dot"></span><span>Berkas aman</span>'; el.title= S.savedAt? "Terakhir diunduh: "+new Date(S.savedAt).toLocaleString("id-ID"):""; } }

/* ---------------- DOWNLOAD / CLIPBOARD ---------------- */
function download(blob, name){ const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();},1500); }
const slug = s => String(s||"").replace(/[^\w\- ]+/g,"").trim().replace(/\s+/g,"_").slice(0,60) || "dokumen";
async function copyHTML(html, plain){
  try{ if(navigator.clipboard && window.ClipboardItem){ await navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([html],{type:"text/html"}),"text/plain":new Blob([plain||""],{type:"text/plain"})})]); return true; } }catch(e){}
  try{ const d=document.createElement("div"); d.contentEditable="true"; d.style.cssText="position:fixed;left:-9999px;top:0;background:#fff"; d.innerHTML=html; document.body.appendChild(d); const r=document.createRange(); r.selectNodeContents(d); const s=getSelection(); s.removeAllRanges(); s.addRange(r); const ok=document.execCommand("copy"); s.removeAllRanges(); d.remove(); return ok; }catch(e){ return false; }
}

/* ---------------- WORD (.doc) ---------------- */
const DOC_CSS = `body{font-family:'Times New Roman',serif;font-size:12pt;color:#000}
h1{font-size:15pt;text-align:center;margin:0 0 4pt;text-transform:uppercase}h2{font-size:13pt;text-align:center;margin:0 0 10pt}h3{font-size:12pt;margin:12pt 0 5pt}
table{border-collapse:collapse;width:100%;margin:4pt 0 8pt}td,th{border:1px solid #000;padding:3pt 5pt;vertical-align:top;font-size:11pt}th{background:#FCE4D2;font-weight:bold}
table.nob td{border:none;padding:1pt 4pt}p{margin:3pt 0}.c{text-align:center}.pre{white-space:pre-wrap}.small td,.small th{font-size:9.5pt}`;
function wordWrap(title, sections){
  // sections: [{html, landscape}]
  const body = sections.map((s,i)=>`${i?'<br clear=all style="page-break-before:always">':''}<div class="${s.landscape?'SecL':'SecP'}">${s.noKop||typeof kopHTML!=="function"?"":kopHTML()}${s.html}</div>`).join("");
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(title)}</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]--><style>@page SecP{size:595.3pt 841.9pt;margin:2cm 2cm 2cm 2.5cm;mso-page-orientation:portrait}@page SecL{size:841.9pt 595.3pt;margin:1.6cm 1.8cm;mso-page-orientation:landscape}div.SecP{page:SecP}div.SecL{page:SecL}${DOC_CSS}</style></head><body>${typeof modeText==="function"?modeText(body):body}</body></html>`;
}
function downloadWord(name, sections){ download(new Blob(["﻿", wordWrap(name, sections)],{type:"application/msword"}), slug(name)+".doc"); toast("Dokumen Word diunduh: "+name,"good"); }

/* ---------------- TOAST / MODAL / BUSY ---------------- */
function toast(msg, kind=""){ const box=$("#toasts"); while(box.children.length>=3) box.firstChild.remove(); const t=document.createElement("div"); t.className="toast "+kind; t.textContent=msg; $("#toasts").appendChild(t); setTimeout(()=>t.remove(), 3800); }
function openModal(html, size=""){ const m=$("#modal"); m.className="modal "+size; m.innerHTML=html; $("#ov").classList.add("show"); }
function closeModal(){ $("#ov").classList.remove("show"); $("#modal").innerHTML=""; }
function ask(title, msg, okLabel="Ya, lanjutkan", danger=false){
  return new Promise(res=>{ openModal(`<div class="modal-h"><h3>${esc(title)}</h3></div><div class="modal-b">${msg}</div><div class="modal-f"><button class="btn" id="mNo">Batal</button><button class="btn ${danger?'danger':'pri'}" id="mYes">${esc(okLabel)}</button></div>`,"sm");
    $("#mNo").onclick=()=>{closeModal();res(false)}; $("#mYes").onclick=()=>{closeModal();res(true)}; });
}
function busy(on, t, s){ $("#busy").classList.toggle("show",!!on); if(t) $("#busyT").textContent=t; $("#busyS").textContent = s || "Biasanya 10–40 detik. Jangan tutup halaman."; }

/* ---------------- AI (Gemini · API key milik guru) ---------------- */
const SYS_AI = `Anda adalah pengembang kurikulum dan guru ahli di Indonesia yang menguasai Kurikulum Merdeka, Permendikdasmen No. 13 Tahun 2025 (pendekatan pembelajaran mendalam: berkesadaran, bermakna, menggembirakan; pengalaman belajar memahami-mengaplikasi-merefleksi), 8 Dimensi Profil Lulusan (Permendikdasmen No. 10 Tahun 2025), Standar Proses Permendikdasmen No. 1 Tahun 2026, dan Capaian Pembelajaran Keputusan Kepala BSKAP No. 046/H/KR/2025. Tulis dalam Bahasa Indonesia baku yang jelas, praktis, kontekstual, sesuai jenjang dan usia murid. Gunakan istilah "murid" untuk peserta didik. Jangan mengarang nomor regulasi lain. Selalu jawab HANYA dengan JSON valid sesuai skema yang diminta, tanpa teks tambahan dan tanpa markdown.`;
const sleep = ms => new Promise(r=>setTimeout(r,ms));
async function callAI(prompt, label){
  if(!apiKey){ if(typeof aiNeedKey==="function") aiNeedKey(); throw new Error("API key Gemini belum diisi"); }
  busy(true, label || "AI sedang menyusun…");
  const tried = [...new Set([S.ai.model, ...AI_MODELS].filter(Boolean))];
  let lastErr = "", quota = false;
  const body = JSON.stringify({contents:[{role:"user",parts:[{text:prompt}]}], systemInstruction:{parts:[{text:SYS_AI}]}, generationConfig:{responseMimeType:"application/json",temperature:0.6}});
  try{
    for(const model of tried){
      for(let att=0; att<3; att++){
        let res;
        try{
          res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{
            method:"POST", headers:{"Content-Type":"application/json","x-goog-api-key":apiKey}, body
          });
        }catch(e){ lastErr="Jaringan: "+e.message+" (periksa koneksi internet)"; await sleep(1000*2**att); continue; }
        if(res.ok){
          const j = await res.json();
          const cand = j.candidates?.[0];
          const txt = (cand?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||"").join("");
          const data = parseJSON(txt);
          if(data==null){
            lastErr = j.promptFeedback?.blockReason ? "Permintaan ditolak filter keamanan Gemini ("+j.promptFeedback.blockReason+")"
                    : cand?.finishReason && cand.finishReason!=="STOP" ? "Jawaban AI terpotong ("+cand.finishReason+")" : "Jawaban AI tidak berbentuk JSON";
            await sleep(600); continue;
          }
          if(S.ai.model!==model){ S.ai.model=model; saveLocal(); }
          return data;
        }
        let ej=null; try{ ej=await res.json(); }catch(_){}
        const msg = ej?.error?.message || "", reason = JSON.stringify(ej?.error?.details||"") + " " + (ej?.error?.status||"");
        if(/API_KEY_INVALID|API key not valid|API_KEY_.*EXPIRED|PERMISSION_DENIED.*key|key.*(expired|revoked|leaked)/i.test(reason+" "+msg) || res.status===401){
          throw new Error("API key Gemini tidak valid, kedaluwarsa, atau dinonaktifkan Google. Buat key baru di aistudio.google.com/apikey lalu simpan di ⚙ Pengaturan AI");
        }
        if(res.status===429){ quota=true; lastErr="kuota API key sedang habis"; }
        else lastErr = `HTTP ${res.status}${msg?" — "+msg.slice(0,160):""}`;
        if([400,403,404].includes(res.status)) break;      // model tidak tersedia untuk key ini → coba model berikutnya
        if(res.status===429 && att>=1) break;              // kuota per model → pindah model
        await sleep(1500*2**att);                           // 429 / 5xx → tunggu lalu ulang
      }
    }
    if(quota) throw new Error("Kuota gratis API key Gemini Anda sedang habis (batas per menit atau per hari dari Google). Tunggu 1–2 menit lalu coba lagi, atau pilih model lain di ⚙ Pengaturan AI");
    throw new Error(lastErr || "AI tidak merespons");
  } finally { busy(false); }
}
function parseJSON(t){ if(!t) return null; t=t.trim().replace(/^```(?:json)?/i,"").replace(/```$/,"").trim(); try{ return JSON.parse(t);}catch(e){ const a=t.indexOf("{"), b=t.lastIndexOf("}"), a2=t.indexOf("["), b2=t.lastIndexOf("]"); try{ if(a>-1&&(a2<0||a<a2)) return JSON.parse(t.slice(a,b+1)); if(a2>-1) return JSON.parse(t.slice(a2,b2+1)); }catch(_){} } return null; }
function aiFail(e){ toast("AI gagal: "+e.message+". Coba lagi, atau cek ⚙ Pengaturan AI.","bad"); console.error(e); }
function ctxPaket(p=P()){ const pr=S.profil; return `Jenjang: ${pr.jenjang}; Kelas: ${p.kelas} (Fase ${faseOf(p.kelas)}); Mata pelajaran: ${p.mapel}; Sekolah: ${pr.sekolah||"-"} (${pr.kota||"-"}); Dimensi Profil Lulusan yang dituju: ${(p.dpl||[]).map(x=>x.split(": ")[1]).join(", ")||"-"}; 1 JP = ${menitJP(pr.jenjang)} menit. Sarana sekolah yang tersedia: ${(pr.sarana||[]).join(", ")||"tidak dicantumkan — gunakan media sederhana yang murah dan mudah didapat (kertas, papan tulis, benda di sekitar)"}. Jangan merencanakan kegiatan yang membutuhkan sarana di luar daftar itu.${pr.kondisi?` Kondisi kelas/sekolah: ${pr.kondisi}.`:""}${rombels(p).length>1?` Diajarkan di kelas paralel: ${rombels(p).join(", ")}.`:""}${typeof modeCtx==="function"?modeCtx(p):""}${typeof isMad==="function"&&isMad()&&p.atp?"":""}`; }

/* ---------------- KALENDER & HARI EFEKTIF ---------------- */
function semRange(sem){ const k=S.kalender; return sem==="Ganjil"?[k.gMulai,k.gAkhir]:[k.hMulai,k.hAkhir]; }
function liburBad(l){ const k=S.kalender; if(!l.mulai) return "Tanggal kosong"; const b=l.sampai||l.mulai; if(b<l.mulai) return "Tanggal selesai lebih awal dari tanggal mulai"; const lo=k.gMulai||"0000", hi=k.hAkhir||"9999"; if(b<lo||l.mulai>hi) return "Di luar tahun ajaran — cek tahunnya (salah ketik?)"; return ""; }
function liburOn(dStr){ return S.kalender.libur.find(l=>{ if(liburBad(l)) return false; const b=l.sampai||l.mulai; return l.tiadakan && dStr>=l.mulai && dStr<=b; }); }
function effDates(p, sem){
  const [a,b]=semRange(sem); if(!a||!b||!p) return [];
  const out=[]; let d=pd(a); const end=pd(b); let guard=0;
  while(d<=end && guard++<400){ const hn=HARI[d.getUTCDay()]; const jp=+(p.hari[hn]||0); const s=ds(d); if(jp>0 && !liburOn(s)) out.push({date:s,jp}); d=addDay(d); }
  return out;
}
function blockedDays(p, sem){ const [a,b]=semRange(sem); if(!a||!b||!p) return 0; let d=pd(a),end=pd(b),n=0,g=0; while(d<=end&&g++<400){ const s=ds(d); if(+(p.hari[HARI[d.getUTCDay()]]||0)>0 && liburOn(s)) n++; d=addDay(d);} return n; }
/* cakupan penyusunan: setahun penuh atau semester aktif saja */
function semOnly(p=P()){ return !!p && p.cakupan==="semester"; }
function semsOf(p=P()){ return semOnly(p)?[p.semester||"Ganjil"]:["Ganjil","Genap"]; }
function otherSem(s){ return s==="Ganjil"?"Genap":"Ganjil"; }
function babOf(p,sem){ return String(p?.bab?.[sem]||"").split(/\n/).map(x=>x.replace(/^\s*(?:bab\s*[\dIVXLivxl]+\s*[.:)\-–]?|\d+\s*[.)\-–]|[-•*])\s*/i,"").trim()).filter(Boolean); }
function capSem(p,sem){ const f=effSum(p,sem).jp; return Math.max(0,f-Math.round(f*0.1)); }
function effSum(p, sem){ const e=effDates(p,sem); return {pert:e.length, jp:sum(e.map(x=>x.jp)), batal:blockedDays(p,sem)}; }
function jpWeek(p){ return sum(Object.values(p?.hari||{})); }

/* ---------------- ATP helper ---------------- */
const tpLabel = (p,id) => { const i=p.atp.findIndex(r=>r.id===id); return i<0?"TP ?":`TP ${i+1}`; };
const tpRow = (p,id) => p.atp.find(r=>r.id===id);
const tpShort = (p,r) => `${tpLabel(p,r.id)}: ${r.materi||"(tanpa lingkup materi)"}`;
function jpSem(p, sem){ return sum(p.atp.filter(r=>r.semester===sem).map(r=>r.jp)); }
function balanceJP(p, cadangan=0.1){
  ["Ganjil","Genap"].forEach(sem=>{
    const rows=p.atp.filter(r=>r.semester===sem); if(!rows.length) return;
    const full=effSum(p,sem).jp; if(!full) return;
    const avail=Math.max(rows.length, full-Math.round(full*cadangan));
    const tot=sum(rows.map(r=>+r.jp||1)) || rows.length;
    let acc=0; rows.forEach((r,i)=>{ let v=Math.max(1,Math.round((+r.jp||1)/tot*avail)); r.jp=v; acc+=v; });
    // koreksi sisa pembulatan pada baris terbesar
    let diff=avail-acc; const big=rows.slice().sort((x,y)=>y.jp-x.jp);
    let i=0; while(diff!==0 && i<500){ const r=big[i%big.length]; if(diff>0){r.jp++;diff--;} else if(r.jp>1){r.jp--;diff++;} i++; }
  });
}

/* ---------------- PROMES ---------------- */
function promesSig(p){ return JSON.stringify([S.kalender, p.hari, p.atp.map(r=>[r.id,+r.jp,r.semester]), p.promesMode||"1tp"]); }
function buildPromes(p){
  const out={sig:promesSig(p), at:Date.now(), sem:{}};
  ["Ganjil","Genap"].forEach(sem=>{
    const dates=effDates(p,sem);
    const q=p.atp.filter(r=>r.semester===sem).map(r=>({id:r.id,left:+r.jp||0}));
    const old={}; ((p.promes&&p.promes.sem&&p.promes.sem[sem]&&p.promes.sem[sem].rows)||[]).forEach(r=>{ if(r.ket) old[r.date]=r.ket; });
    let rows;
    if((p.promesMode||"1tp")==="1tp"){
      // 1 TP per pertemuan: TP berikutnya selalu mulai di pertemuan baru; sisa JP pertemuan = penguatan TP itu
      rows=dates.map(d=>({date:d.date,jp:d.jp,alloc:[],ket:old[d.date]||""})); let i=0;
      q.forEach(t=>{ let need=t.left; while(need>0 && i<rows.length){ const r=rows[i++]; const take=Math.min(need,r.jp); r.alloc.push({id:t.id,jp:take}); if(r.jp>take) r.pen=r.jp-take; need-=take; } t.left=need; });
    } else {
      rows=dates.map(d=>{ let need=d.jp; const alloc=[]; while(need>0 && q.length){ const t=q[0]; const take=Math.min(need,t.left); if(take>0){ alloc.push({id:t.id,jp:take}); t.left-=take; need-=take; } if(t.left<=0) q.shift(); } return {date:d.date,jp:d.jp,alloc,ket:old[d.date]||""}; });
    }
    const sisa=p.atp.filter(r=>r.semester===sem).map(r=>{ const used=sum(rows.flatMap(x=>x.alloc.filter(a=>a.id===r.id).map(a=>a.jp))); return {id:r.id,jp:(+r.jp||0)-used}; }).filter(x=>x.jp>0);
    out.sem[sem]={rows,sisa};
  });
  return out;
}
function promesAuto(p,row){ if(!row.alloc.length) return p.promesCad||CADANGAN[0]; return row.alloc.map(a=>{ const r=tpRow(p,a.id); return r? `${tpLabel(p,a.id)} · ${r.materi}${row.alloc.length>1?` (${a.jp} JP)`:""}`:"TP terhapus"; }).join(" + ") + (row.pen?` + penguatan ${row.pen} JP`:""); }
function promesLabel(p,row){ return row.ket || promesAuto(p,row); }
const promesStale = p => p.promes && p.promes.sig!==promesSig(p);

/* ---------------- STATUS LANGKAH ---------------- */
function stepStatus(id){
  const p=P(), pr=S.profil;
  const st=(done,part,txt)=>({done,part:part&&!done,txt});
  switch(id){
    case "profil": { const f=[pr.sekolah,pr.guru,pr.tahun,pr.kota]; const n=f.filter(Boolean).length; return st(n===4,n>0, n===4?"Lengkap":n?`${n}/4 isian wajib`:"Belum diisi"); }
    case "paket": { const ok=p&&p.kelas&&p.mapel&&jpWeek(p)>0; return st(ok, p&&(p.kelas||p.mapel), ok?`${S.paket.length} paket · ${jpWeek(p)} JP/pekan`:"Lengkapi kelas, mapel, hari"); }
    case "kalender": { const ss=semsOf(p).map(x=>effSum(p,x)); const t=sum(ss.map(x=>x.pert)); return st(ss.every(x=>x.pert>0), t>0, `${t} pertemuan efektif${semOnly(p)?" · "+p.semester:""}`); }
    case "cp": { const n=p?.cp.elemen.length||0; return st(n>0, !!p?.cp.teks, n?`${n} elemen`:"Belum ada elemen"); }
    case "atp": { const n=p?.atp.length||0; return st(n>0,false, n?`${n} TP · ${sum(p.atp.map(r=>r.jp))} JP`:"Belum ada TP"); }
    case "prota": { const n=p?.atp.length||0; if(!n) return st(false,false,"Menunggu ATP"); const ok=semsOf(p).every(x=>jpSem(p,x)<=effSum(p,x).jp); return st(ok,true, ok?"JP sesuai kalender":"JP melebihi kalender"); }
    case "promes": { if(!p?.promes) return st(false,false,"Belum disebar"); return promesStale(p)? st(false,true,"Perlu disebar ulang") : st(true,false,"Tersebar"); }
    case "kktp": { const n=p?.atp.filter(r=>p.kktp[r.id]).length||0; return st(n>0&&n===p.atp.length, n>0, `${n}/${p?.atp.length||0} TP`); }
    case "modul": { const n=p?.atp.filter(r=>modFull(p.modul.data[r.id])).length||0; const any=p&&p.atp.some(r=>modDone(p.modul.data[r.id])); return st(n>0,any, `${n} modul lengkap`); }
    case "lkpd": { const n=p?Object.keys(p.lkpd.data).length:0; return st(n>0,false, n?`${n} LKPD`:"Belum ada LKPD"); }
    case "asesmen": { const n=p?.atp.filter(r=>p.asesmen[r.id]).length||0; return st(n>0&&n===p.atp.length, n>0, `${n}/${p?.atp.length||0} TP`); }
    case "analisis": { const sets=(p&&p.anaSets)||[]; const full=sets.filter(s=>s.butir.length&&s.siswa.length); const a=p?.analisis; return st(full.length>0, sets.some(s=>s.butir.length), full.length>1?`${full.length} asesmen · rapor gabungan`:full.length?`${full[0].butir.length} butir · ${full[0].siswa.length} murid`:"Belum ada data"); }
    case "absensi": { const kd=p?KD(p,false):null; if(!kd||!kd.murid.length) return st(false,false,"Daftar murid kosong"); const td=today(); const ds_=absDates(p,p.semester); const lewat=ds_.filter(d=>d<=td); const sud=lewat.filter(d=>kd.absen[d]).length; return st(lewat.length>0&&sud===lewat.length, true, `${kd.murid.length} murid · ${sud}/${lewat.length} hari diabsen`); }
    case "jurnal": { const n=p?Object.values(p.jurnal).filter(j=>j.real||j.status).length:0; return st(n>0,false, n?`${n} entri`:"Belum ada entri"); }
  }
  return st(false,false,"");
}

/* ---------------- KERANGKA DOKUMEN ---------------- */
function docIdent(p, extra=[]){
  const pr=S.profil;
  const rows=[["Satuan Pendidikan",pr.sekolah||"-"],["Mata Pelajaran",p.mapel||"-"],["Kelas / Fase",`${p.kelas||"-"}${p.rombel?" ("+p.rombel+")":""} / ${faseOf(p.kelas)}`],["Tahun Ajaran",pr.tahun||"-"],["Penyusun",pr.guru||"-"],...extra];
  return `<table class="nob">${rows.map(r=>`<tr><td style="width:150pt">${esc(r[0])}</td><td>: ${esc(r[1])}</td></tr>`).join("")}</table>`;
}
function docSign(){
  const pr=S.profil;
  return `<br><table class="nob"><tr><td class="c" style="width:50%">Mengetahui,<br>Kepala ${esc(pr.sekolah||(typeof satuan==="function"?satuan():"Sekolah"))}<br><br><br><br><b><u>${esc(pr.kepsek||"....................................")}</u></b><br>NIP. ${esc(pr.nipKepsek||"-")}</td><td class="c">${esc(pr.kota||"..........")}, ${esc(pr.tglTtd?fmtTgl(pr.tglTtd):"....................")}<br>Guru Mata Pelajaran<br><br><br><br><b><u>${esc(pr.guru||"....................................")}</u></b><br>NIP. ${esc(pr.nip||"-")}</td></tr></table>`;
}
/* =====================================================================
   TAMPILAN LANGKAH 1–7
   ===================================================================== */
const V = {}, D = {}, A = {};
const GUIDE = {
  profil:["Pilih <b>Mode Satuan Pendidikan</b>: Sekolah Umum atau Madrasah. Mode Madrasah mengaktifkan jenjang MI/MTs/MA/MAK, mapel Kemenag, sumber CP Dirjen Pendis 9941/2025 untuk PAI & Bahasa Arab, topik Panca Cinta per TP, dan kop Kemenag.","Isi identitas sekolah, guru, dan kepala sekolah. Data ini otomatis dipakai di semua dokumen.","Tanggal tanda tangan boleh dikosongkan — dokumen akan menyisakan titik-titik untuk diisi manual."],
  paket:["Cara cepat JP: centang hari mengajar, isi <b>Total JP per pekan</b>, lalu klik <b>Bagi ke hari terpilih</b>. Perkiraan pertemuan & JP efektif per semester langsung tampil.","Kelas paralel: isi Rombel dengan koma (mis. 7A, 7B, 7C) — satu perangkat untuk semua, absensi & jurnal tetap per rombel.","Satu paket = satu mata pelajaran di satu kelas. Guru kelas SD bisa memakai tombol <b>Paket Cepat Guru Kelas</b>.","Centang hari mengajar lalu isi JP per pertemuan. Total JP/pekan dihitung otomatis.","Pilih Dimensi Profil Lulusan (DPL) yang paling relevan — AI akan menautkannya di modul ajar."],
  kalender:["Atur rentang tanggal tiap semester sesuai kalender pendidikan daerah Anda.","Tambahkan libur, asesmen, dan kegiatan sekolah. Centang <b>Tiadakan KBM</b> agar hari tersebut tidak dihitung pertemuan efektif.","Gunakan <b>Tempel Daftar</b> untuk memasukkan banyak tanggal sekaligus."],
  cp:["Opsional: klik <b>Buat Draf CP</b> agar AI menyusun draf CP per elemen. Draf ditandai DRAF sampai Anda mencocokkannya dengan dokumen resmi.","Salin teks CP resmi dari Keputusan Kepala BSKAP No. 046/H/KR/2025 untuk mapel & fase Anda.","Pisahkan tiap elemen dengan satu baris kosong; baris pertama tiap blok = nama elemen. Klik <b>Pecah per Elemen</b>.","Target JP per elemen bersifat opsional — dipakai AI sebagai acuan saat menurunkan ATP."],
  atp:["Pilih satu elemen CP lalu klik <b>Turunkan jadi ATP</b>. AI menyusun TP berurutan beserta usulan JP & semester.","Semua sel bisa diedit langsung. Urutan baris = urutan TP diajarkan (pakai tombol ↑ ↓).","Tombol <b>Seimbangkan JP</b> menyesuaikan JP secara proporsional ke jam efektif kalender dan menyisakan ±10% sebagai cadangan asesmen/remedial."],
  prota:["Prota dibaca langsung dari ATP — perubahan semester atau JP di sini ikut mengubah ATP.","Perhatikan indikator selisih: JP terpakai sebaiknya tidak melebihi JP tersedia di kalender."],
  promes:["Pilih mode: <b>1 TP per pertemuan</b> (TP baru selalu mulai di pertemuan baru; sisa JP untuk penguatan) atau <b>Padat</b>.","Teks jadwal yang Anda ubah ditandai ✏️ dan tetap dipertahankan saat menyebar ulang; tombol ↺ mengembalikan teks otomatis.","Klik <b>Sebarkan TP ke Tanggal</b>. Algoritma mengisi pertemuan efektif secara berurutan dan melewati hari libur.","Pertemuan yang tersisa ditandai sebagai cadangan (remedial/pengayaan/asesmen). Keterangan tiap pertemuan bisa diubah.","Jika ATP, jadwal, atau kalender berubah, akan muncul peringatan untuk menyebar ulang."],
  kktp:["Centang hingga 4 TP lalu klik <b>Buat KKTP</b>. AI menyusun rubrik 4 tingkat per indikator.","Semua deskripsi dapat diedit. Interval nilai ketercapaian juga disertakan di dokumen."],
  modul:["Pilih TP, atur jumlah pertemuan dan skenario khusus (opsional).","Susun bertahap: 6 klik, satu bagian per klik — Identifikasi, Desain, Pengalaman Belajar, Asesmen, Lampiran, dan Instrumen Asesmen. Bagian berikutnya memakai bagian sebelumnya agar runtut.","Komponen lengkap: identitas & tahun pelajaran, peserta didik & target murid, materi, DPL, CP, lintas disiplin, TP, pemahaman bermakna, pertanyaan pemantik, praktik pedagogis, kemitraan, lingkungan, pemanfaatan digital, media & sumber belajar, diferensiasi, kegiatan awal–inti–penutup, asesmen awal–proses–akhir, remedial, pengayaan, refleksi, bahan bacaan, glosarium, pustaka.","Pilih format dokumen: <b>RPM</b>, <b>Modul Ajar</b> (Informasi Umum–Komponen Inti–Lampiran), <b>RPP ringkas</b> (tujuan–langkah–asesmen), atau <b>Format Sekolah (kustom)</b>. LKPD, instrumen asesmen, dan rubrik KKTP otomatis dilampirkan.","<b>Format Sekolah:</b> tempel daftar komponen format sekolah Anda → klik <b>Kenali & terapkan</b>. Komponen yang dikenali otomatis diisi dari hasil AI modul; komponen khusus (mis. kearifan lokal) diisi AI dengan 1 klik atau manual. Atur urutan, nama, dan bagian di editor — berlaku untuk semua paket.","Gunakan panel <b>Sunting Komponen</b> untuk mengedit; klik bagian yang sudah ✓ untuk membuat ulang bagian itu saja."],
  lkpd:["Pilih TP dan jenis kegiatan lalu klik <b>Buat LKPD</b>.","Isian nama murid sengaja dikosongkan pada dokumen agar diisi di kertas."],
  asesmen:["Centang hingga 4 TP per klik. AI menyusun matriks asesmen awal (diagnostik), formatif, dan sumatif.","Hasil per TP tersimpan dan bisa diedit."],
  analisis:["Buat beberapa asesmen di <b>Daftar Asesmen</b> (formatif, sumatif lingkup materi, ASTS, ASAS, tugas/proyek) dan beri bobot. <b>🧾 Nilai Rapor Gabungan</b> menghitung nilai akhir berbobot, capaian per TP, deskripsi, dan remedial/pengayaan dari semua asesmen.","Atur jumlah butir PG & uraian, lalu isi kunci jawaban / skor maksimal.","Tempel jawaban murid dari Excel (pisah tab) atau format ringkas <span class='kbd'>Nama;ACBDA…</span>, lalu klik <b>Baca Data</b>.","Semua statistik (tingkat kesukaran, daya pembeda, validitas, reliabilitas, pengecoh) dihitung kode. AI hanya opsional untuk rekomendasi.","Pilih <b>TP yang diukur</b> tiap butir agar bagian <b>Nilai & Deskripsi Rapor</b> menampilkan capaian per TP, deskripsi capaian otomatis (bisa diedit), dan daftar remedial/pengayaan. Salin ke Excel/e-Rapor atau unduh Word."],
  jurnal:["Pilih tampilan per bulan atau satu semester — unduhan Word mengikuti pilihan ini. Tersedia juga <b>Jurnal kosong</b> untuk diisi tangan.","Jurnal dibentuk otomatis dari Program Semester. Isi realisasi, kehadiran, dan catatan setelah mengajar.","Kolom H/S/I/A (angka oranye) terisi otomatis bila tanggal tersebut sudah diabsen di Langkah 13.","Unduh Word untuk arsip/supervisi."]
};

function hero(st){
  const tg = st.tags.map(t=>t==="code"?'<span class="tag code">⚙ 100% kode pasti</span>':t==="ai"?'<span class="tag ai">✦ Dibantu AI</span>':'<span class="tag opt">Opsional</span>').join("");
  const s=stepStatus(st.id);
  return `<div class="hero"><div class="num">${st.n}</div><div style="flex:1">
    <div class="eyebrow">Fase ${PHASES[st.ph]} · Langkah ${st.n} dari ${STEPS.length}</div><h2>${st.t}</h2>
    <div class="tags">${tg}<span class="tag">${s.done?"✓ ":""}${esc(s.txt)}</span></div></div></div>
    <details class="guide"><summary>Petunjuk langkah ini</summary><ol>${(GUIDE[st.id]||[]).map(g=>`<li>${g}</li>`).join("")}</ol></details>`;
}
const libWarn = () => { const n=S.kalender.libur.filter(l=>liburBad(l)).length; return n?`<div class="note bad"><span>⚠</span><div class="grow"><b>${n} tanggal libur/kegiatan tidak valid</b> (mis. tahun salah ketik) sehingga tidak dihitung — pertemuan efektif bisa terlalu banyak. Perbaiki di Kalender.</div><button class="btn sm" data-act="go" data-arg="kalender">Ke Langkah 3</button></div>`:""; };
const needPaket = () => { const p=P(); if(!p||!p.kelas||!p.mapel) return `<div class="empty"><b>Paket mengajar belum lengkap</b>Lengkapi kelas & mata pelajaran di Langkah 2 terlebih dahulu.<br><br><button class="btn pri" data-act="go" data-arg="paket">Ke Langkah 2</button></div>`; return ""; };
const needATP = () => { const p=P(); const n=needPaket(); if(n) return n; if(!p.atp.length) return `<div class="empty"><b>Belum ada Tujuan Pembelajaran</b>Susun ATP di Langkah 5 terlebih dahulu.<br><br><button class="btn pri" data-act="go" data-arg="atp">Ke Langkah 5</button></div>`; return ""; };
const field = (label, inner, hint="") => `<div class="f"><label>${label}</label>${inner}${hint?`<div class="hint">${hint}</div>`:""}</div>`;
const inp = (path, ph="", type="text", extra="") => `<input class="in" type="${type}" data-b="${path}" value="${esc(getPath(path)??"")}" placeholder="${esc(ph)}" ${extra}>`;

/* ================= 1. PROFIL ================= */
V.profil = () => {
  const pr=S.profil;
  return `<div class="card"><div class="card-h"><div><h3>Identitas Satuan Pendidikan</h3><p>Dipakai di kop & identitas semua dokumen.</p></div></div>
  <div class="grid g3">
    ${field("Nama Sekolah *", inp("profil.sekolah","Contoh: SD Negeri 1 Nusantara"))}
    ${field("Jenjang *", `<select class="in" data-b="profil.jenjang" data-rr>${jenList().map(j=>`<option ${pr.jenjang===j?"selected":""}>${j}</option>`).join("")}</select>`, `1 JP = ${menitJP(pr.jenjang)} menit`)}
    ${field("Kota / Kabupaten *", inp("profil.kota","Contoh: Kabupaten Sleman"))}
    ${field("Tahun Ajaran *", inp("profil.tahun","2026/2027"))}
  </div></div>
  <div class="card"><div class="card-h"><div><h3>Penyusun & Pengesahan</h3><p>Muncul pada blok tanda tangan dokumen.</p></div></div>
  <div class="grid g2">
    ${field("Nama Guru & Gelar *", inp("profil.guru","Contoh: Budi Santoso, S.Pd."))}
    ${field("NIP / NUPTK Guru", inp("profil.nip","Opsional"))}
    ${field("Nama Kepala Sekolah", inp("profil.kepsek","Contoh: Dra. Sri Lestari, M.Pd."))}
    ${field("NIP Kepala Sekolah", inp("profil.nipKepsek","Opsional"))}
    ${field("Tanggal Tanda Tangan", inp("profil.tglTtd","","date"), "Kosongkan bila ingin diisi manual")}
  </div></div>
  <div class="card"><div class="card-h"><div><h3>Sarana & Kondisi Sekolah</h3><p>Dipakai AI agar Modul Ajar, LKPD, dan asesmen realistis. Bila tidak ada yang dicentang, AI memakai media sederhana.</p></div></div>
    <div class="chips">${SARANA.map(s=>`<label class="chip ${(pr.sarana||[]).includes(s)?"on":""}"><input type="checkbox" data-act="toggleSarana" data-arg="${esc(s)}" ${(pr.sarana||[]).includes(s)?"checked":""}>${esc(s)}</label>`).join("")}</div>
    <div class="f" style="margin-top:14px"><label>Kondisi kelas / sekolah (opsional)</label><textarea class="in" rows="2" data-b="profil.kondisi" placeholder="Mis. 32 murid per kelas, sebagian belum lancar membaca, sekolah dekat sawah & pasar">${esc(pr.kondisi||"")}</textarea></div>
  </div>`;
};
A.toggleSarana = (s,el) => { const pr=S.profil; pr.sarana = el.checked ? [...new Set([...(pr.sarana||[]),s])] : (pr.sarana||[]).filter(x=>x!==s); touch(); render(); };
D.profil = () => { const p=P(); return [{html:`<h1>Perangkat Ajar</h1><h2>${esc(p?.mapel||"")} — Kelas ${esc(p?.kelas||"")} (Fase ${faseOf(p?.kelas)})</h2><br>${docIdent(p||newPaket(),[["Kota/Kabupaten",S.profil.kota||"-"],["Kepala Sekolah",S.profil.kepsek||"-"]])}<br><p><b>Daftar isi:</b> Capaian Pembelajaran · Alur Tujuan Pembelajaran · Program Tahunan · Program Semester · KKTP · Modul Ajar · LKPD · Rencana Asesmen · Analisis Butir Soal · Jurnal Mengajar</p>${docSign()}`}]; };

/* ================= 2. PAKET ================= */
V.paket = () => {
  const p=P(), pr=S.profil;
  const kel=KELAS[pr.jenjang]||KELAS.SD;
  return `<div class="card"><div class="card-h"><div><h3>Daftar Paket Mengajar (${S.paket.length})</h3><p>Klik kartu untuk mengaktifkan. Setiap paket punya CP, ATP, modul, dan asesmennya sendiri.</p></div>
    <div class="acts"><button class="btn pri" data-act="addPaket">＋ Tambah Paket</button><button class="btn" data-act="dupPaket">Gandakan Aktif</button>${baseJen(pr.jenjang)==="SD"?'<button class="btn gold" data-act="quickSD">⚡ Paket Cepat Guru Kelas</button>':""}</div></div>
    <div class="pk-list">${S.paket.map(q=>`<div class="pk ${q.id===S.aktif?"on":""}" data-act="setPaket" data-arg="${q.id}"><div><b>${esc(q.mapel||"Mapel belum dipilih")}</b><small>Kelas ${esc(q.kelas||"-")}${q.rombel?" "+esc(q.rombel):""} · Fase ${faseOf(q.kelas)} · ${jpWeek(q)} JP/pekan</small></div>${S.paket.length>1?`<button class="btn sm danger" data-act="delPaket" data-arg="${q.id}" title="Hapus paket">✕</button>`:""}</div>`).join("")}</div></div>
  <div class="card"><div class="card-h"><div><h3>Pengaturan Paket Aktif</h3><p>${esc(p.mapel||"—")} · Kelas ${esc(p.kelas||"—")}</p></div></div>
    <div class="grid g4">
      ${field("Kelas *", `<select class="in" data-b="P.kelas" data-rr><option value="">— pilih —</option>${kel.map(k=>`<option value="${k}" ${String(p.kelas)===String(k)?"selected":""}>Kelas ${k}</option>`).join("")}</select>`)}
      ${field("Fase (otomatis)", `<input class="in" value="Fase ${faseOf(p.kelas)}" disabled>`)}
      ${field("Rombel / Kelas Paralel", `<input class="in" data-b="P.rombel" data-rr-blur value="${esc(p.rombel)}" placeholder="Mis. 7A atau 7A, 7B, 7C">`, rombels(p).length>1?`${rombels(p).length} kelas paralel — perangkat sama, absensi & jurnal per rombel`:"Pisahkan koma untuk kelas paralel")}
      ${field("Semester Aktif", `<select class="in" data-b="P.semester" data-rr>${["Ganjil","Genap"].map(s=>`<option ${p.semester===s?"selected":""}>${s}</option>`).join("")}</select>`, semOnly(p)?`Seluruh perangkat disusun untuk semester ${esc(p.semester)} saja`:"Menentukan isi dokumen Promes & Jurnal")}
    </div>
    <div class="grid g2" style="margin-top:14px">${field("Mata Pelajaran *", `<input class="in" list="mapelList" data-b="P.mapel" data-rr-blur value="${esc(p.mapel)}" placeholder="Ketik atau pilih…"><datalist id="mapelList">${(MAPEL[pr.jenjang]||[]).map(m=>`<option value="${esc(m)}">`).join("")}</datalist>`, "Boleh diketik bebas untuk mapel yang tidak ada di daftar")}</div>
    <h4 style="margin:18px 0 8px;font-size:12px;letter-spacing:.06em;text-transform:uppercase">Hari Mengajar & JP per Pertemuan · <span style="color:var(--teal)">Total ${jpWeek(p)} JP/pekan</span></h4>
    <div class="row" style="margin-bottom:12px"><span class="mini"><b>Cara cepat:</b> centang hari mengajar, isi total JP per pekan, lalu bagi otomatis</span><input class="in sm num" type="number" min="1" max="40" id="jpTotal" value="${esc(p.jpTotal||jpWeek(p)||"")}" placeholder="JP"><span class="mini">JP/pekan</span><button class="btn sm gold" data-act="splitJP">⚖ Bagi ke hari terpilih</button></div>
    <div class="days">${HARI_AJAR.map(h=>{ const v=+p.hari[h]||0; return `<div class="day ${v?"on":""}"><label><input type="checkbox" data-act="toggleDay" data-arg="${h}" ${v?"checked":""}> ${h}</label><div class="jp">${v?`<input class="in sm num" type="number" min="1" max="12" data-b="P.hari.${h}" data-num data-rr-blur value="${v}"> JP`:"Tidak mengajar"}</div></div>`; }).join("")}</div>
    ${jpWeek(p)?(()=>{ const a=effSum(p,"Ganjil"), b=effSum(p,"Genap"); return `<div class="row" style="margin-top:12px"><span class="badge info">Perkiraan Ganjil: ${a.pert} pertemuan · ${a.jp} JP efektif</span><span class="badge info">Genap: ${b.pert} pertemuan · ${b.jp} JP efektif</span><span class="mini">dari kalender Langkah 3</span></div>`; })():""}
    <h4 style="margin:18px 0 8px;font-size:12px;letter-spacing:.06em;text-transform:uppercase">Dimensi Profil Lulusan yang Dituju <span class="mini" style="text-transform:none;letter-spacing:0">(Permendikdasmen No. 10 Tahun 2025)</span></h4>
    <div class="chips">${DPL.map(d=>`<label class="chip ${p.dpl.includes(d)?"on":""}"><input type="checkbox" data-act="toggleDPL" data-arg="${esc(d)}" ${p.dpl.includes(d)?"checked":""}>${esc(d)}</label>`).join("")}</div>
  </div>${cakupanCard(p)}`;
};
function cakupanCard(p){
  const so=semOnly(p), s=p.semester||"Ganjil", o=otherSem(s), cur=p.cakupan||"tahun";
  const opt=(id,ic,t,d)=>`<button class="tpc ${cur===id?"on":""}" data-act="setCakupan" data-arg="${id}" style="flex-direction:column;align-items:flex-start;text-align:left;min-height:84px"><span style="font-size:20px">${ic}</span><b style="font-size:14px">${t}</b><p>${d}</p></button>`;
  const ph="Satu baris = satu bab. Contoh IPA Kelas 9:&#10;Ekologi&#10;Pewarisan Sifat&#10;Bioteknologi";
  const ta=(sem,label,hint)=>{ const n=babOf(p,sem).length; return `<div class="f"><label>${label}${n?` · <span style="color:var(--teal)">${n} bab</span>`:""}</label><textarea class="in" rows="5" data-b="P.bab.${sem}" data-rr-blur placeholder="${ph}">${esc(p.bab?.[sem]||"")}</textarea><div class="hint">${hint}</div></div>`; };
  const boxes = so
    ? ta(s,`Judul Bab Semester ${s}`,`Bab yang akan diajarkan semester ini, urut sesuai buku/kebijakan daerah.`) + (s==="Genap"?ta("Ganjil","Bab Semester Ganjil — sudah diajarkan (opsional)","Agar AI melanjutkan materi, bukan mengulang dari awal."):"")
    : ta("Ganjil","Judul Bab Semester Ganjil","Urut sesuai buku/kebijakan daerah.") + ta("Genap","Judul Bab Semester Genap","Urut sesuai buku/kebijakan daerah.");
  const extra = so && p.atp.some(r=>r.semester!==s) ? `<div class="note warn" style="margin:12px 0 0"><span>ℹ</span><div class="grow">Ada ${p.atp.filter(r=>r.semester!==s).length} TP semester ${o} di ATP. TP itu tetap tersimpan, tetapi tidak ditampilkan selama cakupan <b>Semester ${s} saja</b>.</div></div>`:"";
  return `<div class="card"><div class="card-h"><div><h3>Cakupan Penyusunan & Materi per Bab</h3><p>Tentukan perangkat disusun untuk setahun atau semester aktif saja, lalu tulis judul bab sesuai buku/kebijakan daerah Anda (opsional).</p></div></div>
    <div class="mode-grid" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">${opt("tahun","📅","Setahun penuh","Kalender Ganjil + Genap; ATP dibagi otomatis ke dua semester sesuai JP efektif. Cocok disusun di awal tahun ajaran.")}${opt("semester","🎯",`Semester ${s} saja`,`Kalender, ATP, Prota, dan Promes hanya untuk semester ${s}. Cocok bila mulai menyusun di tengah tahun.`)}</div>
    <div class="grid g2" style="margin-top:14px">${boxes}</div>
    <div class="note info" style="margin:12px 0 0"><span>📚</span><div class="grow">Bila daftar bab diisi, AI di Langkah ATP menyusun TP <b>per bab sesuai urutan Anda</b> dan mencocokkan tiap TP ke elemen CP resmi. Kosongkan bila ingin AI menurunkan TP langsung dari elemen CP.</div></div>${extra}</div>`;
}
A.setCakupan = v => { const p=P(); p.cakupan=v; touch(); render(); toast(v==="semester"?`Perangkat disusun untuk semester ${p.semester} saja`:"Perangkat disusun untuk setahun penuh","good"); };
A.splitJP = () => { const p=P(); const tot=Math.round(num($("#jpTotal").value)); if(!tot) return toast("Isi total JP per pekan","bad"); const days=HARI_AJAR.filter(h=>+p.hari[h]>0); if(!days.length) return toast("Centang dulu hari mengajarnya","bad"); if(tot<days.length) return toast(`Total JP minimal ${days.length} (1 JP per hari)`,"bad");
  const base=Math.floor(tot/days.length); let rem=tot-base*days.length; days.forEach(h=>{ p.hari[h]=base+(rem>0?1:0); rem--; }); p.jpTotal=tot; touch(); render(); toast(`${tot} JP dibagi ke ${days.length} hari: ${days.map(h=>h+" "+p.hari[h]).join(", ")}`,"good"); };
A.toggleDay = (h,el) => { const p=P(); p.hari[h]= el.checked ? (p.hari[h]||2) : 0; touch(); render(); };
A.toggleDPL = (d,el) => { const p=P(); p.dpl = el.checked ? [...new Set([...p.dpl,d])] : p.dpl.filter(x=>x!==d); touch(); render(); };
A.addPaket = () => { const p=newPaket(); S.paket.push(p); S.aktif=p.id; touch(); render(); toast("Paket baru dibuat"); };
A.dupPaket = () => { const c=linkAna(clone(P())); c.id=uid(); c.mapel=c.mapel+" (salinan)"; S.paket.push(c); S.aktif=c.id; touch(); render(); toast("Paket aktif digandakan"); };
A.setPaket = id => { S.aktif=id; UI.kktpSel=[]; UI.asesSel=[]; touch(); render(); };
A.delPaket = async (id,el,ev) => { ev&&ev.stopPropagation(); const q=S.paket.find(x=>x.id===id); if(!await ask("Hapus paket?",`Paket <b>${esc(q.mapel||"tanpa nama")}</b> beserta seluruh isinya akan dihapus.`, "Hapus", true)) return; S.paket=S.paket.filter(x=>x.id!==id); ensurePaket(); touch(); render(); };
A.quickSD = () => {
  const kel=KELAS.SD; const base=["Pendidikan Pancasila","Bahasa Indonesia","Matematika","IPAS","Seni Rupa","PJOK","Bahasa Inggris","Koding dan Kecerdasan Artifisial","Muatan Lokal"];
  openModal(`<div class="modal-h"><h3>⚡ Paket Cepat Guru Kelas SD</h3><button class="btn ghost icon" data-act="closeModal">✕</button></div><div class="modal-b">
    <p class="mini" style="margin-top:0">Membuat banyak paket sekaligus untuk satu kelas. Hari & JP tiap mapel diatur setelahnya.</p>
    ${field("Kelas", `<select class="in" id="qsK">${kel.map(k=>`<option ${k==5?"selected":""}>${k}</option>`).join("")}</select>`)}
    <div class="f" style="margin-top:12px"><label>Mata pelajaran</label><div class="chips">${base.map((m,i)=>`<label class="chip on"><input type="checkbox" class="qsM" value="${esc(m)}" ${i<5?"checked":""}>${esc(m)}</label>`).join("")}</div><div class="hint">IPAS diajarkan mulai kelas 3; Koding & KA mapel pilihan.</div></div>
  </div><div class="modal-f"><button class="btn" data-act="closeModal">Batal</button><button class="btn pri" data-act="quickSDgo">Buat Paket</button></div>`,"sm");
};
A.quickSDgo = () => { const k=$("#qsK").value; const ms=[...document.querySelectorAll(".qsM:checked")].map(x=>x.value); if(!ms.length) return toast("Pilih minimal satu mapel","bad");
  const prev=P(); let first=null; ms.forEach(m=>{ if(m==="IPAS"&&+k<3) return; const p=newPaket({kelas:k,mapel:m,dpl:clone(prev?.dpl||[])}); if(!first) first=p; S.paket.push(p); });
  // buang paket kosong bawaan
  S.paket=S.paket.filter(q=>q.kelas||q.mapel||q.atp.length); if(first) S.aktif=first.id; ensurePaket(); closeModal(); touch(); render(); toast(`${ms.length} paket dibuat untuk Kelas ${k}`,"good"); };
D.paket = () => { const rows=S.paket.map((q,i)=>`<tr><td class="c">${i+1}</td><td>${esc(q.mapel)}</td><td class="c">${esc(q.kelas)}${q.rombel?" "+esc(q.rombel):""}</td><td class="c">${faseOf(q.kelas)}</td><td>${HARI_AJAR.filter(h=>+q.hari[h]).map(h=>`${h} (${q.hari[h]} JP)`).join(", ")||"-"}</td><td class="c">${jpWeek(q)}</td></tr>`).join("");
  return [{html:`<h1>Jadwal & Beban Mengajar</h1><h2>Tahun Ajaran ${esc(S.profil.tahun)}</h2>${docIdent(P())}<table><tr><th>No</th><th>Mata Pelajaran</th><th>Kelas</th><th>Fase</th><th>Hari Mengajar</th><th>JP/Pekan</th></tr>${rows}<tr><td colspan="5" class="c"><b>Total beban mengajar</b></td><td class="c"><b>${sum(S.paket.map(jpWeek))}</b></td></tr></table>${docSign()}`}]; };

/* ================= 3. KALENDER ================= */
V.kalender = () => {
  const p=P(), k=S.kalender; const a=effSum(p,"Ganjil"), b=effSum(p,"Genap"); const so=semOnly(p), sa=p.semester||"Ganjil";
  const [r0,r1]=semRange(sa); const showLib=(l)=>!so||!r0||!r1||liburBad(l)||((l.sampai||l.mulai)>=r0&&l.mulai<=r1); const hidLib=k.libur.filter(l=>!showLib(l)).length;
  const stat=(sem,e)=>`<div class="stat ${so?"":sem===sa?"teal":""}"><small>Semester ${sem}${!so&&sem===sa?" · aktif":""}</small><b>${e.pert} pertemuan</b><span>${e.jp} JP tersedia · ${e.batal} hari ajar ditiadakan</span></div>`;
  const noDays = jpWeek(p)===0; const badLib = k.libur.filter(l=>liburBad(l)).length;
  return `${badLib?`<div class="note bad"><span>⚠</span><div class="grow"><b>${badLib} tanggal libur/kegiatan tidak valid</b> (mis. tahun salah ketik atau tanggal selesai lebih awal). Tanggal tersebut ditandai merah dan <b>tidak dihitung</b> sampai diperbaiki.</div></div>`:""}${noDays?`<div class="note warn"><span>⚠</span><div class="grow">Paket aktif belum punya hari mengajar, sehingga pertemuan efektif = 0. Atur di Langkah 2.</div><button class="btn sm" data-act="go" data-arg="paket">Atur hari</button></div>`:""}
  <div class="stats">
    ${so?`${stat(sa,sa==="Ganjil"?a:b)}<div class="stat teal"><small>Cakupan Penyusunan</small><b>Semester ${sa} saja</b><span>Semester ${otherSem(sa)} tidak dihitung · ubah di Langkah 2</span></div>`
      :`${stat("Ganjil",a)}${stat("Genap",b)}<div class="stat ${""}"><small>Total 1 Tahun Ajaran</small><b>${a.pert+b.pert} pertemuan</b><span>${a.jp+b.jp} JP · paket ${esc(p.mapel||"aktif")}</span></div>`}
  </div>
  <div class="card"><div class="card-h"><div><h3>Rentang Tanggal ${so?"Semester "+sa:"Semester"}</h3><p>${so?`Cakupan paket ini <b>Semester ${sa} saja</b>, jadi cukup isi rentang semester ${sa}.`:"Kalender berlaku untuk semua paket; hari efektif dihitung per paket sesuai jadwalnya."}</p></div>${so?`<button class="btn sm" data-act="go" data-arg="paket">Ubah cakupan</button>`:""}</div>
    <div class="grid ${so?"g2":"g4"}">${!so||sa==="Ganjil"?field("Mulai Ganjil",inp("kalender.gMulai","","date","data-rr-blur"))+field("Akhir Ganjil",inp("kalender.gAkhir","","date","data-rr-blur")):""}${!so||sa==="Genap"?field("Mulai Genap",inp("kalender.hMulai","","date","data-rr-blur"))+field("Akhir Genap",inp("kalender.hAkhir","","date","data-rr-blur")):""}</div></div>
  <div class="card"><div class="card-h"><div><h3>Libur, Asesmen & Kegiatan Sekolah (${k.libur.length-hidLib})</h3><p>Entri yang dicentang <b>Tiadakan KBM</b> mengurangi pertemuan efektif.${hidLib?` ${hidLib} entri di semester ${otherSem(sa)} disembunyikan.`:""}</p></div>
    <div class="acts"><button class="btn" data-act="addFixedHol">＋ Libur nasional bertanggal tetap</button><button class="btn pri" data-act="addLibur">＋ Tambah Tanggal</button></div></div>
    ${k.libur.length?`<div class="tbl-w"><table class="tb"><thead><tr><th>Mulai</th><th>Sampai</th><th style="width:38%">Keterangan</th><th>Jenis</th><th class="c">Tiadakan KBM</th><th></th></tr></thead><tbody>
    ${k.libur.map((l,i)=>{ if(!showLib(l)) return ""; const bad=liburBad(l); return `<tr style="${bad?"background:var(--rust-2)":""}"><td><input class="in sm" type="date" data-b="kalender.libur.${i}.mulai" data-rr-blur value="${l.mulai}" style="${bad?"border-color:var(--rust)":""}">${bad?`<div class="mini" style="color:var(--rust);font-weight:700;margin-top:4px">⚠ ${esc(bad)} · tidak dihitung</div>`:""}</td><td><input class="in sm" type="date" data-b="kalender.libur.${i}.sampai" data-rr-blur value="${l.sampai||""}"></td><td><input class="in sm" data-b="kalender.libur.${i}.ket" value="${esc(l.ket)}"></td><td><select class="in sm" data-b="kalender.libur.${i}.jenis">${JENIS_LIBUR.map(j=>`<option ${l.jenis===j?"selected":""}>${j}</option>`).join("")}</select></td><td class="c"><input type="checkbox" data-b="kalender.libur.${i}.tiadakan" data-rr ${l.tiadakan?"checked":""}></td><td><button class="btn sm danger" data-act="delLibur" data-arg="${i}">Hapus</button></td></tr>`; }).join("")}
    </tbody></table></div><div class="row" style="margin-top:10px"><button class="btn sm" data-act="sortLibur">Urutkan menurut tanggal</button><span class="sp"></span><button class="btn sm danger" data-act="clearLibur">Kosongkan semua</button></div>`:`<div class="empty"><b>Belum ada tanggal khusus</b>Tambahkan libur nasional, asesmen sumatif, atau kegiatan sekolah.</div>`}
    <div class="note info" style="margin-top:14px"><span>ℹ</span><div class="grow">Libur bertanggal tetap: 1 Januari, 1 Mei, 1 Juni, 17 Agustus, 25 Desember. Libur keagamaan & cuti bersama berubah tiap tahun — tambahkan sesuai SKB Menteri dan kalender pendidikan dinas setempat.</div></div>
  </div>
  <div class="card"><div class="card-h"><div><h3>Tempel Daftar Tanggal Sekaligus</h3><p>Satu baris = satu tanggal/rentang. Format: <span class="kbd">17-08-2026 HUT RI</span> atau <span class="kbd">21-09-2026 s.d. 25-09-2026 ASTS Ganjil</span></p></div></div>
    <textarea class="in mono" id="bulkLib" rows="4" placeholder="17-08-2026 Hari Kemerdekaan RI&#10;30-11-2026 s.d. 11-12-2026 Asesmen Sumatif Akhir Semester"></textarea>
    <div class="row" style="margin-top:10px"><select class="in" id="bulkJenis" style="width:auto">${JENIS_LIBUR.map(j=>`<option>${j}</option>`).join("")}</select><label class="chip"><input type="checkbox" id="bulkTiad" checked> Tiadakan KBM</label><button class="btn gold" data-act="bulkLibur">Urai & Tambahkan</button></div></div>
  ${calView(p)}`;
};
function calView(p){
  // mini kalender bulanan untuk paket aktif
  const months=[]; const k=S.kalender; const ss=semsOf(p); const c0=semRange(ss[0])[0], c1=semRange(ss[ss.length-1])[1]; if(!c0||!c1) return "";
  let d=pd(c0); d=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)); const end=pd(c1); let g=0;
  const eff=new Set(ss.flatMap(x=>effDates(p,x)).map(x=>x.date));
  while(d<=end && g++<14){ months.push(new Date(d)); d=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)); }
  const cell = s => { const lib=S.kalender.libur.find(l=>l.mulai&&s>=l.mulai&&s<=(l.sampai||l.mulai)); const e=eff.has(s); const dd=pd(s).getUTCDate();
    const bg= e?"var(--teal)":lib?(lib.tiadakan?"var(--rust-2)":"var(--gold-2)"):"transparent"; const c=e?"#fff":lib?"var(--ink)":"var(--muted)";
    return `<td title="${esc(lib?lib.ket:e?"Pertemuan efektif":"")}" style="background:${bg};color:${c};text-align:center;padding:3px;border-radius:6px;font-size:11.5px;font-weight:${e?700:400}">${dd}</td>`; };
  const html = months.map(m=>{ const y=m.getUTCFullYear(), mo=m.getUTCMonth(); const first=new Date(Date.UTC(y,mo,1)).getUTCDay(); const days=new Date(Date.UTC(y,mo+1,0)).getUTCDate();
    let cells=""; let row=[]; for(let i=0;i<first;i++) row.push("<td></td>"); for(let dd=1;dd<=days;dd++){ row.push(cell(`${y}-${String(mo+1).padStart(2,"0")}-${String(dd).padStart(2,"0")}`)); if(row.length===7){ cells+=`<tr>${row.join("")}</tr>`; row=[]; } } if(row.length) cells+=`<tr>${row.join("")}${"<td></td>".repeat(7-row.length)}</tr>`;
    return `<div style="border:1px solid var(--line);border-radius:12px;padding:8px 10px;background:var(--card)"><b style="font-size:12.5px">${BULAN[mo]} ${y}</b><table style="width:100%;border-collapse:separate;border-spacing:2px;margin-top:4px"><tr>${["M","S","S","R","K","J","S"].map(x=>`<td style="text-align:center;font-size:10.5px;color:var(--muted)">${x}</td>`).join("")}</tr>${cells}</table></div>`; }).join("");
  return `<div class="card"><div class="card-h"><div><h3>Peta Kalender Paket Aktif</h3><p><span class="badge info" style="background:var(--teal);color:#fff">■ pertemuan efektif</span> <span class="badge bad">■ KBM ditiadakan</span> <span class="badge warn">■ kegiatan tanpa meniadakan KBM</span></p></div></div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px">${html}</div></div>`;
}
A.addLibur = () => { const t=(semOnly()?semRange(P().semester)[0]:S.kalender.gMulai)||today(); S.kalender.libur.push({mulai:t,sampai:t,ket:"Kegiatan / Libur",jenis:"Libur Nasional",tiadakan:true}); touch(); render(); };
A.delLibur = i => { S.kalender.libur.splice(+i,1); touch(); render(); };
A.sortLibur = () => { S.kalender.libur.sort((a,b)=>(a.mulai||"").localeCompare(b.mulai||"")); touch(); render(); };
A.clearLibur = async () => { if(await ask("Kosongkan daftar?","Semua tanggal libur/kegiatan akan dihapus.","Kosongkan",true)){ S.kalender.libur=[]; touch(); render(); } };
A.addFixedHol = () => { const k=S.kalender; const yrs=new Set([k.gMulai,k.gAkhir,k.hMulai,k.hAkhir].filter(Boolean).map(s=>s.slice(0,4)));
  const fx=[["01-01","Tahun Baru Masehi"],["05-01","Hari Buruh Internasional"],["06-01","Hari Lahir Pancasila"],["08-17","Hari Kemerdekaan RI"],["12-25","Hari Raya Natal"]]; let n=0;
  yrs.forEach(y=>fx.forEach(([md,ket])=>{ const s=`${y}-${md}`; const inR=(s>=k.gMulai&&s<=k.gAkhir)||(s>=k.hMulai&&s<=k.hAkhir); if(inR && !k.libur.some(l=>l.mulai===s)){ k.libur.push({mulai:s,sampai:s,ket,jenis:"Libur Nasional",tiadakan:true}); n++; } }));
  A.sortLibur(); toast(n?`${n} libur nasional bertanggal tetap ditambahkan`:"Tidak ada libur tetap baru dalam rentang semester", n?"good":""); };
A.bulkLibur = () => { const raw=$("#bulkLib").value; const jenis=$("#bulkJenis").value, tiad=$("#bulkTiad").checked; const re=/^\s*(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})(?:\s*(?:s\.?\s?d\.?|sampai|hingga|–|—|-)\s*(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4}))?\s*(.*)$/i;
  const iso=(d,m,y)=>`${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`; let n=0, bad=0;
  raw.split(/\n/).map(x=>x.trim()).filter(Boolean).forEach(line=>{ const m=line.match(re); if(!m){ bad++; return; } const a=iso(m[1],m[2],m[3]); const b=m[4]?iso(m[4],m[5],m[6]):a; S.kalender.libur.push({mulai:a,sampai:b,ket:(m[7]||"Kegiatan").replace(/^[-–:,\s]+/,""),jenis,tiadakan:tiad}); n++; });
  if(n){ A.sortLibur(); } toast(`${n} tanggal ditambahkan${bad?`, ${bad} baris tidak terbaca`:""}`, bad?"bad":"good"); };
D.kalender = () => { const p=P(); const a=effSum(p,"Ganjil"), b=effSum(p,"Genap");
  const perBulan = sem => { const m={}; effDates(p,sem).forEach(e=>{ const k=e.date.slice(0,7); m[k]=m[k]||{pert:0,jp:0}; m[k].pert++; m[k].jp+=e.jp; }); return Object.entries(m).map(([k,v])=>`<tr><td>${sem}</td><td>${BULAN[+k.slice(5)-1]} ${k.slice(0,4)}</td><td class="c">${v.pert}</td><td class="c">${v.jp}</td></tr>`).join(""); };
  return [{html:`<h1>Rincian Hari & Jam Efektif</h1><h2>Tahun Ajaran ${esc(S.profil.tahun)}</h2>${docIdent(p,[["Hari Mengajar",HARI_AJAR.filter(h=>+p.hari[h]).map(h=>`${h} (${p.hari[h]} JP)`).join(", ")||"-"]])}
  <h3>A. Rentang Semester</h3><table><tr><th>Semester</th><th>Mulai</th><th>Akhir</th><th>Pertemuan Efektif</th><th>JP Efektif</th></tr>${semsOf(p).map(sm=>{ const e=sm==="Ganjil"?a:b, [m0,m1]=semRange(sm); return `<tr><td>${sm}</td><td>${fmtTgl(m0)}</td><td>${fmtTgl(m1)}</td><td class="c">${e.pert}</td><td class="c">${e.jp}</td></tr>`; }).join("")}${semOnly(p)?"":`<tr><td colspan="3" class="c"><b>Jumlah</b></td><td class="c"><b>${a.pert+b.pert}</b></td><td class="c"><b>${a.jp+b.jp}</b></td></tr>`}</table>
  <h3>B. Rincian per Bulan</h3><table><tr><th>Semester</th><th>Bulan</th><th>Pertemuan</th><th>JP</th></tr>${semsOf(p).map(perBulan).join("")}</table>
  <h3>C. Libur & Kegiatan Sekolah</h3><table><tr><th>No</th><th>Tanggal</th><th>Keterangan</th><th>Jenis</th><th>KBM</th></tr>${S.kalender.libur.filter(l=>{ if(!semOnly(p)) return true; const [m0,m1]=semRange(p.semester); return !m0||!m1||((l.sampai||l.mulai)>=m0&&l.mulai<=m1); }).map((l,i)=>`<tr><td class="c">${i+1}</td><td>${fmtTglS(l.mulai)}${l.sampai&&l.sampai!==l.mulai?" – "+fmtTglS(l.sampai):""}</td><td>${esc(l.ket)}</td><td>${esc(l.jenis)}</td><td class="c">${l.tiadakan?"Ditiadakan":"Tetap"}</td></tr>`).join("")||'<tr><td colspan="5" class="c">-</td></tr>'}</table>${docSign()}`}]; };

/* ================= 4. CP ================= */
V.cp = () => {
  const n=needPaket(); if(n) return n; const p=P();
  const bb=semsOf(p).filter(x=>babOf(p,x).length);
  return `<div class="note info"><span>🗓</span><div class="grow">CP berlaku untuk satu fase (Fase ${faseOf(p.kelas)}), tidak dibagi per semester. Pembagian semester terjadi di ATP${semOnly(p)?` — cakupan paket ini <b>Semester ${esc(p.semester)} saja</b>`:""}.${bb.length?` Bab yang akan dicocokkan ke elemen CP: ${bb.map(x=>`<b>${x}</b>: ${babOf(p,x).map(esc).join(", ")}`).join(" · ")}.`:` Tulis judul bab per semester di Langkah 2 agar ATP mengikuti materi daerah Anda.`}</div>${bb.length?"":`<button class="btn sm" data-act="go" data-arg="paket">Tulis bab</button>`}</div>`+`<div class="card"><div class="card-h"><div><span class="tag ai">✦ Opsional · 1 panggilan AI</span><h3 style="margin-top:6px">Buat Draf CP dengan AI</h3><p>AI menyusun draf CP <b>${esc(p.mapel)} Fase ${faseOf(p.kelas)}</b> berdasarkan <b>${esc(cpSrc(p))}</b>, langsung dipecah per elemen. Hasil ditandai <b>DRAF</b> sampai Anda mencocokkannya dengan dokumen resmi.</p></div><div class="acts"><button class="btn ai" data-act="genCP">✦ Buat Draf CP</button></div></div>
    <div class="f" style="margin-bottom:12px"><label>Nama elemen resmi (opsional, agar lebih tepat)</label><input class="in" data-b="P.cp.elemenHint" value="${esc(p.cp.elemenHint||"")}" placeholder="Mis. Bilangan; Aljabar; Pengukuran; Geometri; Analisis Data dan Peluang"><div class="hint">Pisahkan dengan titik koma. Bila diisi, AI wajib memakai elemen ini persis — salin dari daftar elemen di dokumen 046/H/KR/2025.</div></div>
    ${p.cp.sumber!==cpSrc(p)?`<div class="note info"><span>ℹ</span><div class="grow">Untuk <b>${esc(p.mapel)}</b>${isMad()?" di madrasah":""}, sumber CP yang berlaku adalah <b>${esc(cpSrc(p))}</b>, sedangkan terpilih saat ini "${esc(p.cp.sumber)}". Draf AI selalu memakai sumber yang berlaku.</div><button class="btn sm" data-act="cpUseSrc">Pakai sumber yang berlaku</button></div>`:""}
    <div class="note warn" style="margin-bottom:0"><span>⚠</span><div class="grow">AI tidak membaca dokumen resmi secara langsung, sehingga rumusan bisa berbeda kata atau keliru. Cara paling tepat tetap menempel teks CP dari dokumen 046/H/KR/2025.</div></div></div>
  ${p.cp.draft?`<div class="note bad"><span>📝</span><div class="grow"><b>CP masih DRAF buatan AI.</b> Cocokkan tiap elemen dengan dokumen resmi, lalu tandai sudah dicocokkan. Dokumen Word akan bertanda DRAF selama status ini aktif.</div><button class="btn sm pri" data-act="cpVerified">✓ Sudah dicocokkan</button></div>`:""}
  <div class="card"><div class="card-h"><div><h3>Sumber & Teks CP Resmi</h3><p>${esc(p.mapel)} · Fase ${faseOf(p.kelas)}</p></div></div>
    <div class="grid g2">${field("Sumber Dasar Hukum CP", `<select class="in" data-b="P.cp.sumber">${[...new Set([...Object.values(CP_SRC),p.cp.sumber,"Keputusan Kepala BSKAP No. 032/H/KR/2024 (lama)","Lainnya / dokumen sekolah"].filter(Boolean))].map(s=>`<option ${p.cp.sumber===s?"selected":""}>${s}</option>`).join("")}</select>`)}</div>
    <div class="f" style="margin-top:14px"><div class="sec-row"><label>Tempel teks CP (pisahkan tiap elemen dengan baris kosong)</label><button class="btn sm gold" data-act="splitCP">✂ Pecah per Elemen</button></div>
    <textarea class="in" rows="9" data-b="P.cp.teks" placeholder="Pemahaman IPAS&#10;Pada akhir Fase C, murid mampu …&#10;&#10;Keterampilan Proses&#10;Pada akhir Fase C, murid mampu …">${esc(p.cp.teks)}</textarea>
    <div class="hint">Aplikasi tidak mengarang CP. Salin dari dokumen resmi Kemendikdasmen agar tepat.</div></div></div>
  <div class="card"><div class="card-h"><div><h3>Daftar Elemen CP (${p.cp.elemen.length})</h3><p>ATP diturunkan per elemen agar hasil AI fokus & tidak terpotong.</p></div><div class="acts"><button class="btn pri" data-act="addEl">＋ Tambah Elemen</button></div></div>
    ${p.cp.elemen.length? p.cp.elemen.map((e,i)=>`<div style="border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px;background:var(--card)">
      <div class="row"><input class="in" style="flex:1;font-weight:600" data-b="P.cp.elemen.${i}.nama" value="${esc(e.nama)}" placeholder="Nama elemen"><span class="mini">Target JP</span><input class="in num" type="number" data-b="P.cp.elemen.${i}.jp" data-num value="${esc(e.jp||"")}" placeholder="auto"><span class="badge ${p.atp.some(r=>r.elemen===e.nama)?"good":"mute"}">${p.atp.filter(r=>r.elemen===e.nama).length} TP</span><button class="btn sm danger" data-act="delEl" data-arg="${i}">Hapus</button></div>
      <textarea class="in" rows="3" style="margin-top:8px" data-b="P.cp.elemen.${i}.teks" placeholder="Teks CP elemen ini">${esc(e.teks)}</textarea></div>`).join("") : `<div class="empty"><b>Belum ada elemen</b>Tempel teks CP lalu klik "Pecah per Elemen", atau tambah manual.</div>`}
  </div>`;
};
A.splitCP = async () => { const p=P(); const blocks=p.cp.teks.split(/\n\s*\n/).map(b=>b.trim()).filter(Boolean); if(!blocks.length) return toast("Teks CP masih kosong","bad");
  if(p.cp.elemen.length && !await ask("Ganti daftar elemen?","Daftar elemen saat ini akan diganti hasil pemecahan teks.","Ganti")) return;
  p.cp.draft=false; p.cp.elemen=blocks.map(b=>{ const ls=b.split("\n"); return {nama:ls[0].replace(/[:：]\s*$/,"").trim(), teks:ls.slice(1).join("\n").trim()||ls[0], jp:""}; }); touch(); render(); toast(`${p.cp.elemen.length} elemen terbaca`,"good"); };
A.genCP = async () => { const p=P(); if(p.cp.elemen.length && !await ask("Ganti elemen CP?","Daftar elemen saat ini akan diganti draf AI.","Buat draf")) return;
  const prompt=`${ctxPaket(p)}
Sumber CP WAJIB: ${cpSrcText(p)}
${p.cp.elemenHint?`Elemen resmi yang WAJIB dipakai persis (urutan & nama sama): ${p.cp.elemenHint}.`:""}
Tugas: tuliskan draf Capaian Pembelajaran (CP) mata pelajaran ${p.mapel} Fase ${faseOf(p.kelas)} sedekat mungkin dengan rumusan resmi pada sumber tersebut, dipecah per elemen sesuai struktur elemen mapel itu. Sertakan juga rumusan CP umum fase (paragraf pembuka) bila ada di dokumen, sebagai item pertama bernama "Capaian Umum Fase ${faseOf(p.kelas)}" hanya jika Anda yakin bagian itu ada. Setiap elemen diawali "Pada akhir Fase ${faseOf(p.kelas)}, murid ..." bila sesuai. Jangan menambah elemen yang tidak ada di kurikulum. Bila ragu dengan rumusan persisnya, tetap tulis ringkas dan akurat secara substansi.
Format JSON: {"rasional":"satu kalimat ringkas","elemen":[{"nama":"Nama elemen","teks":"rumusan CP elemen"}]}`;
  try{ const r=await callAI(prompt,"AI menyusun draf CP…"); const el=r.elemen||[]; if(!Array.isArray(el)||!el.length) throw new Error("format jawaban tidak dikenali");
    p.cp.elemen=el.map(e=>({nama:String(e.nama||"Elemen"),teks:String(e.teks||""),jp:""})); p.cp.teks=p.cp.elemen.map(e=>e.nama+"\n"+e.teks).join("\n\n"); p.cp.draft=true; p.cp.sumber=cpSrc(p); touch(); render(); toast(`Draf CP: ${el.length} elemen. Jangan lupa cocokkan dengan dokumen resmi.`,"good"); }catch(e){ aiFail(e); } };
A.cpUseSrc = () => { const p=P(); p.cp.sumber=cpSrc(p); touch(); render(); };
A.cpVerified = () => { P().cp.draft=false; touch(); render(); toast("CP ditandai sudah dicocokkan dengan dokumen resmi","good"); };
A.addEl = () => { P().cp.elemen.push({nama:`Elemen ${P().cp.elemen.length+1}`,teks:"",jp:""}); touch(); render(); };
A.delEl = i => { P().cp.elemen.splice(+i,1); touch(); render(); };
D.cp = () => { const p=P(); return [{html:`<h1>Capaian Pembelajaran</h1><h2>${esc(p.mapel)} — Fase ${faseOf(p.kelas)}</h2>${p.cp.draft?'<p class="c" style="color:#B91C1C"><b>DRAF — dibuat dengan bantuan AI, belum dicocokkan dengan dokumen resmi</b></p>':""}${docIdent(p,[["Sumber",p.cp.sumber]])}<table><tr><th style="width:30%">Elemen</th><th>Capaian Pembelajaran</th></tr>${p.cp.elemen.map(e=>`<tr><td><b>${esc(e.nama)}</b></td><td class="pre">${nl2br(e.teks)}</td></tr>`).join("")||`<tr><td colspan="2" class="pre">${nl2br(p.cp.teks)}</td></tr>`}</table>${docSign()}`}]; };

/* ================= 5. ATP ================= */
V.atp = () => {
  const n=needPaket(); if(n) return n; const p=P(); const so=semOnly(p), sa=p.semester||"Ganjil", ss=semsOf(p);
  const el=p.cp.elemen; if(UI.atpEl>=el.length) UI.atpEl=0; const cur=el[UI.atpEl];
  const babs=atpBabs(p); const mode=babs.length&&UI.atpMode!=="el"?"bab":"el"; if(!(UI.atpBab<babs.length)) UI.atpBab=0;
  const vis=p.atp.map((r,i)=>({r,i})).filter(x=>!so||x.r.semester===sa); const hid=p.atp.length-vis.length;
  const stat=sem=>{ const u=jpSem(p,sem), a=effSum(p,sem).jp; return `<div class="stat ${u>a?"bad":u===a&&u?"good":""}"><small>Semester ${sem}</small><b>${u} / ${a} JP</b><span>${u>a?"melebihi "+(u-a)+" JP":"sisa "+(a-u)+" JP"}</span></div>`; };
  const usedV=sum(vis.map(x=>x.r.jp)), availV=sum(ss.map(x=>effSum(p,x).jp));
  const placeNote = so?`Semua TP otomatis masuk <b>Semester ${sa}</b> (cakupan di Langkah 2).`:`Semester tiap TP ditentukan otomatis: ${babs.length?"mengikuti semester bab, ":""}Ganjil diisi dulu sampai jam efektifnya penuh, lalu Genap. Koreksi semester bisa di Langkah Prota.`;
  const tabs = babs.length?`<div class="row" style="margin:4px 0 12px"><button class="btn sm ${mode==="bab"?"pri":""}" data-act="atpMode" data-arg="bab">📚 Per Bab (${babs.length})</button><button class="btn sm ${mode==="el"?"pri":""}" data-act="atpMode" data-arg="el">🧩 Per Elemen CP</button></div>`:"";
  let gen;
  if(mode==="bab"){ const cb=babs[UI.atpBab]; const left=babs.filter(b=>!babDone(p,b)).length; const t=babTarget(p,cb);
    gen=`<div class="row"><select class="in" style="flex:1;min-width:220px" data-act-change="pickBab">${babs.map((b,i)=>`<option value="${i}" ${i===UI.atpBab?"selected":""}>${babDone(p,b)?"✓ ":""}${so?"":b.sem+" · "}Bab ${b.no}. ${esc(b.b)}</option>`).join("")}</select>
      <input class="in num" id="atpN" type="number" min="1" max="10" placeholder="Jml TP" title="Jumlah TP (kosong = otomatis)">
      <button class="btn ai" data-act="genBab">✦ Turunkan Bab Ini</button>${left?`<button class="btn" data-act="genBabAll" title="${left} panggilan AI, satu per bab">✦ Semua bab belum ✓ (${left})</button>`:""}</div>
      <div class="note info" style="margin-top:10px;margin-bottom:0"><span>📚</span><div class="grow"><b>Bab ${cb.no}. ${esc(cb.b)}</b> · Semester ${cb.sem} · ${babDone(p,cb)?`sudah ada ${p.atp.filter(r=>r.bab===cb.b&&r.semester===cb.sem).length} TP (klik lagi untuk menambah).`:`target ± ${t} JP.`} TP dicocokkan ke ${el.length?`${el.length} elemen CP resmi`:"elemen CP (Langkah 4 belum diisi — elemen ditulis AI)"}. ${placeNote}</div></div>`;
  } else if(el.length){
    gen=`<div class="row"><select class="in" style="flex:1;min-width:220px" data-act-change="pickEl">${el.map((e,i)=>`<option value="${i}" ${i===UI.atpEl?"selected":""}>${p.atp.some(r=>r.elemen===e.nama&&(!so||r.semester===sa))?"✓ ":""}${esc(e.nama)}</option>`).join("")}</select>
      <input class="in num" id="atpN" type="number" min="1" max="10" placeholder="Jml TP" title="Jumlah TP (kosong = otomatis)">
      <button class="btn ai" data-act="genATP">✦ Turunkan jadi ATP</button></div>
      <div class="note info" style="margin-top:10px;margin-bottom:0"><span>📄</span><div class="grow"><b>${esc(cur.nama)}:</b> ${esc((cur.teks||"").slice(0,320))}${(cur.teks||"").length>320?"…":""}<div class="mini" style="margin-top:6px">${placeNote}</div></div></div>`;
  } else gen=`<div class="note warn"><span>⚠</span><div class="grow">Belum ada elemen CP. Isi di Langkah 4, tulis daftar bab di Langkah 2, atau tambahkan baris TP secara manual.</div><button class="btn sm" data-act="go" data-arg="cp">Ke Langkah 4</button></div>`;
  return `<div class="stats">${ss.map(stat).join("")}
    <div class="stat teal"><small>Total TP${so?" · Semester "+sa:""}</small><b>${vis.length} TP</b><span>${usedV} JP dari ${availV} JP tersedia</span></div></div>
  <div class="card"><div class="card-h"><div><span class="tag ai">✦ 1 panggilan AI per klik</span><h3 style="margin-top:6px">${mode==="bab"?"Turunkan Bab menjadi ATP":"Turunkan Elemen CP menjadi ATP"}</h3><p>${mode==="bab"?"AI menyusun TP per bab sesuai urutan bab Anda, lalu mencocokkannya dengan elemen CP resmi.":"AI menulis TP (kompetensi + konten), lingkup materi, dan usulan JP sesuai sisa jam."}${babs.length?"":` Punya daftar bab dari buku/daerah? <a href="#" data-act="go" data-arg="paket">Tulis di Langkah 2</a>.`}</p></div></div>
    ${tabs}${gen}
  </div>
  <div class="card"><div class="card-h"><div><h3>Tabel Alur Tujuan Pembelajaran${so?" — Semester "+sa:""}</h3><p>Draf — wajib ditinjau guru. Urutan baris = urutan TP diajarkan.${hid?` ${hid} TP semester ${otherSem(sa)} tersimpan & disembunyikan.`:""}</p></div>
    <div class="acts"><button class="btn" data-act="balance">⚖ Seimbangkan JP</button><button class="btn" data-act="addTP">＋ Baris Manual</button>${vis.length?'<button class="btn danger" data-act="clearATP">Kosongkan</button>':""}</div></div>
    ${vis.length?`<div class="tbl-w"><table class="tb"><thead><tr><th class="c">No</th><th>Elemen</th><th>Lingkup Materi</th><th style="width:42%">Tujuan Pembelajaran</th>${isMad()?"<th>Panca Cinta</th>":""}<th class="c">JP</th>${so?"":'<th class="c">Semester</th>'}<th></th></tr></thead><tbody>
    ${vis.map(({r,i},k)=>`<tr><td class="c"><b>${so?k+1:i+1}</b></td><td><input class="in sm" list="elList" data-b="P.atp.${i}.elemen" value="${esc(r.elemen)}"></td><td>${r.bab?`<div class="mini" style="margin-bottom:4px">📚 ${esc(r.bab)}</div>`:""}<input class="in sm" data-b="P.atp.${i}.materi" value="${esc(r.materi)}"></td><td><textarea class="in sm" rows="2" data-b="P.atp.${i}.tp">${esc(r.tp)}</textarea></td>${isMad()?`<td><select class="in sm" data-b="P.atp.${i}.cinta" style="min-width:150px"><option value="">—</option>${PANCA.map(c=>`<option ${r.cinta===c?"selected":""}>${c}</option>`).join("")}</select></td>`:""}<td class="c"><input class="in sm num" type="number" min="0" data-b="P.atp.${i}.jp" data-num data-rr-blur value="${r.jp}"></td>${so?"":`<td class="c"><span class="badge ${r.semester==="Genap"?"info":""}">${r.semester}</span></td>`}<td style="white-space:nowrap"><button class="btn sm icon" data-act="mvTP" data-arg="${i}:-1" title="Naik">↑</button><button class="btn sm icon" data-act="mvTP" data-arg="${i}:1" title="Turun">↓</button><button class="btn sm icon danger" data-act="delTP" data-arg="${i}" title="Hapus">✕</button></td></tr>`).join("")}
    </tbody></table></div><datalist id="elList">${el.map(e=>`<option value="${esc(e.nama)}">`).join("")}</datalist>`:`<div class="empty"><b>Tabel masih kosong</b>Gunakan AI di atas atau tambah baris manual.</div>`}
  </div>`;
};
/* --- helper ATP: bab, semester otomatis, penempatan --- */
function atpBabs(p){ return semsOf(p).flatMap(sem=>babOf(p,sem).map((b,k)=>({sem,b,no:k+1}))); }
function babDone(p,x){ return p.atp.some(r=>r.semester===x.sem && r.bab===x.b); }
function babTarget(p,x){ const all=babOf(p,x.sem); const left=all.filter(b=>!babDone(p,{sem:x.sem,b})||b===x.b).length||1; const av=capSem(p,x.sem)-jpSem(p,x.sem); return av>0?Math.max(2,Math.round(av/left)):Math.max(2,jpWeek(p)*3); }
function autoSem(p,jp){ if(semOnly(p)) return p.semester||"Ganjil"; const cg=capSem(p,"Ganjil"); if(!cg) return "Ganjil"; return jpSem(p,"Ganjil")+jp<=cg || !capSem(p,"Genap") ? "Ganjil" : "Genap"; }
function atpInsert(p,row){ const key=r=>[r.semester==="Genap"?1:0, r.bab?Math.max(0,babOf(p,r.semester).indexOf(r.bab)):999]; const k=key(row);
  let pos=p.atp.findIndex(r=>{ const q=key(r); return q[0]>k[0]||(q[0]===k[0]&&q[1]>k[1]); }); if(pos<0) pos=p.atp.length; p.atp.splice(pos,0,row); }
function matchEl(p,name){ const el=p.cp.elemen; if(!el.length) return String(name||"").trim()||"-"; const n=String(name||"").toLowerCase().trim();
  const hit=el.find(e=>e.nama.toLowerCase()===n)||el.find(e=>n&&(e.nama.toLowerCase().includes(n)||n.includes(e.nama.toLowerCase())));
  if(hit) return hit.nama; const tok=s=>new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>2)); const t=tok(n); let best=el[0], sc=-1; el.forEach(e=>{ const v=[...tok(e.nama)].filter(w=>t.has(w)).length; if(v>sc){sc=v;best=e;} }); return best.nama; }
function cintaOf(x){ return isMad()? (PANCA.find(c=>c.toLowerCase()===String(x.cinta||"").toLowerCase()) || PANCA.find(c=>String(x.cinta||"").toLowerCase().includes(c.split(" ")[1].toLowerCase())) || "") : ""; }
function prevSemCtx(p){ if(!semOnly(p)||p.semester!=="Genap") return ""; const g=babOf(p,"Ganjil"); const old=p.atp.filter(r=>r.semester==="Ganjil").map(r=>r.materi).filter(Boolean);
  return g.length||old.length ? `Materi semester Ganjil yang SUDAH diajarkan (jangan diulang, lanjutkan dari sini): ${[...g,...old].join("; ")}.` : `Ini semester Genap: anggap bagian awal capaian kelas ${p.kelas} sudah diajarkan di semester Ganjil, jadi susun TP untuk paruh kedua tahun ajaran.`; }
const jadwalTxt = p => HARI_AJAR.filter(h=>+p.hari[h]).map(h=>h+" "+p.hari[h]+" JP").join(", ")||"-";
A.atpMode = v => { UI.atpMode=v; render(); };
A.pickBab = v => { UI.atpBab=+v; render(); };
A.pickEl = (v) => { UI.atpEl=+v; render(); };
A.addTP = () => { const p=P(); const vis=p.atp.filter(r=>!semOnly(p)||r.semester===p.semester); p.atp.push({id:uid(),elemen:p.cp.elemen[UI.atpEl]?.nama||"",materi:"",tp:"",jp:4,semester:semOnly(p)?p.semester:(vis.length?vis[vis.length-1].semester:"Ganjil")}); touch(); render(); };
A.delTP = async i => { const p=P(); const r=p.atp[+i]; if((r.tp||r.materi) && !await ask("Hapus TP?",`<b>${esc(tpLabel(p,r.id))}</b> beserta KKTP/modul/asesmennya akan dihapus.`,"Hapus",true)) return; delete p.kktp[r.id]; delete p.modul.data[r.id]; delete p.lkpd.data[r.id]; delete p.asesmen[r.id]; p.atp.splice(+i,1); touch(); render(); };
A.mvTP = arg => { const [i,d]=arg.split(":").map(Number); const p=P(); let j=i+d; if(semOnly(p)){ while(j>=0&&j<p.atp.length&&p.atp[j].semester!==p.semester) j+=d; } if(j<0||j>=p.atp.length) return; [p.atp[i],p.atp[j]]=[p.atp[j],p.atp[i]]; touch(); render(); };
A.clearATP = async () => { const p=P(); const so=semOnly(p);
  if(!await ask("Kosongkan ATP?",so?`Semua TP <b>Semester ${p.semester}</b> beserta turunannya (KKTP, modul, LKPD, asesmen, promes) akan dihapus.`:"Semua TP beserta turunan (KKTP, modul, LKPD, asesmen, promes) akan dihapus.","Kosongkan",true)) return;
  if(so){ p.atp.filter(r=>r.semester===p.semester).forEach(r=>{ delete p.kktp[r.id]; delete p.modul.data[r.id]; delete p.lkpd.data[r.id]; delete p.asesmen[r.id]; }); p.atp=p.atp.filter(r=>r.semester!==p.semester); p.promes=null; }
  else { p.atp=[]; p.kktp={}; p.modul.data={}; p.lkpd.data={}; p.asesmen={}; p.promes=null; } touch(); render(); };
A.balance = () => { const p=P(); if(!p.atp.length) return toast("Belum ada TP","bad"); balanceJP(p); touch(); render(); toast("JP diseimbangkan: ±90% jam efektif untuk TP, ±10% cadangan","good"); };
A.genATP = async () => {
  const p=P(), e=p.cp.elemen[UI.atpEl]; if(!e) return; const nTP=+$("#atpN").value||0; const so=semOnly(p), ss=semsOf(p);
  const sisa=sum(ss.map(x=>effSum(p,x).jp-jpSem(p,x)));
  const elRest=p.cp.elemen.filter(x=>!p.atp.some(r=>r.elemen===x.nama&&(!so||r.semester===p.semester))).length || 1;
  const target = +e.jp || Math.max(4, Math.round(sisa/elRest));
  const prompt = `${ctxPaket(p)}
Elemen CP: "${e.nama}"
Teks CP elemen: """${e.teks}"""
TP yang sudah ada (jangan diulang): ${p.atp.map(r=>r.tp).join(" | ")||"-"}
${so?`Cakupan: hanya semester ${p.semester}. JP tersedia tersisa semester ini: ${sisa} JP.`:`JP tersedia tersisa setahun: Ganjil ${effSum(p,"Ganjil").jp-jpSem(p,"Ganjil")} JP, Genap ${effSum(p,"Genap").jp-jpSem(p,"Genap")} JP.`} Target JP untuk elemen ini ± ${target} JP.
${prevSemCtx(p)}
Tugas: turunkan elemen CP ini menjadi ${nTP?nTP:"3–6"} Tujuan Pembelajaran (TP) yang berurutan dari konkret ke abstrak (urutan = urutan diajarkan). Setiap TP memuat kompetensi (kata kerja operasional yang terukur) + konten/lingkup materi, dan bila relevan konteks/variasi. Usulan JP per TP berupa bilangan bulat dan kelipatan JP per pertemuan bila memungkinkan (jadwal: ${jadwalTxt(p)}).
${isMad()?`Madrasah: untuk setiap TP tentukan SATU topik Panca Cinta yang paling relevan (pilih persis salah satu: ${PANCA.join("; ")}) sesuai Kurikulum Berbasis Cinta (KMA No. 1503 Tahun 2025).`:""}
Format JSON: {"tp":[{"materi":"lingkup materi singkat (2–6 kata)","tp":"rumusan TP lengkap satu kalimat","jp":8${isMad()?',"cinta":"Cinta Ilmu"':""}}]}`;
  try{ const r=await callAI(prompt,"AI menurunkan CP menjadi ATP…"); const arr=(r.tp||r.atp||r||[]); if(!Array.isArray(arr)||!arr.length) throw new Error("hasil kosong");
    arr.forEach(x=>{ const jp=Math.max(1,Math.round(+x.jp||2)); atpInsert(p,{id:uid(),elemen:e.nama,materi:x.materi||"",tp:x.tp||x.tujuan||"",jp,semester:autoSem(p,jp),cinta:cintaOf(x)}); });
    touch(); render(); toast(`${arr.length} TP ditambahkan dari elemen ${e.nama}`,"good");
  }catch(err){ aiFail(err); }
};
async function genBabOne(p,x,nTP,quiet){
  const list=babOf(p,x.sem); const t=babTarget(p,x); const el=p.cp.elemen;
  const prompt = `${ctxPaket(p)}
Semester: ${x.sem}. Daftar bab semester ini sesuai buku/kebijakan sekolah (urutan diajarkan): ${list.map((b,i)=>`${i+1}. ${b}`).join("; ")}.
${x.sem==="Genap"&&!semOnly(p)&&babOf(p,"Ganjil").length?`Bab semester Ganjil: ${babOf(p,"Ganjil").join("; ")}.`:prevSemCtx(p)}
Bab yang disusun sekarang: "${x.b}" (bab ke-${x.no} dari ${list.length}).
${el.length?`Elemen CP ${p.mapel} Fase ${faseOf(p.kelas)} (resmi). Untuk setiap TP pilih SATU elemen yang paling sesuai dan tulis namanya PERSIS:
${el.map(e=>`- ${e.nama}: ${cut(e.teks||"",420)}`).join("\n")}`:`CP belum diisi: tentukan nama elemen CP ${p.mapel} Fase ${faseOf(p.kelas)} yang sesuai menurut Kurikulum Merdeka (Kepka BSKAP 046/H/KR/2025).`}
TP yang sudah ada (jangan diulang): ${p.atp.map(r=>r.tp).join(" | ")||"-"}
Target JP untuk bab ini ± ${t} JP.
Tugas: susun ${nTP?nTP:"2–5"} Tujuan Pembelajaran untuk bab "${x.b}" saja, berurutan dari konkret ke abstrak. "materi" = sub-bab/subtopik di dalam bab ini. Rumusan TP mengacu pada CP elemen terkait (kompetensi terukur + konten), bukan sekadar menyalin daftar isi buku. Jangan mengambil materi bab lain. JP per TP bilangan bulat, kelipatan JP per pertemuan bila memungkinkan (jadwal: ${jadwalTxt(p)}).
${isMad()?`Madrasah: untuk setiap TP tentukan SATU topik Panca Cinta yang paling relevan (pilih persis salah satu: ${PANCA.join("; ")}) sesuai KMA No. 1503 Tahun 2025.`:""}
Format JSON: {"tp":[{"elemen":"nama elemen persis","materi":"subtopik singkat (2–6 kata)","tp":"rumusan TP lengkap satu kalimat","jp":4${isMad()?',"cinta":"Cinta Ilmu"':""}}]}`;
  const r=await callAI(prompt,`AI menyusun TP bab "${x.b}"…`); const arr=(r.tp||r.atp||r||[]); if(!Array.isArray(arr)||!arr.length) throw new Error("hasil kosong");
  arr.forEach(y=>atpInsert(p,{id:uid(),elemen:matchEl(p,y.elemen),materi:y.materi||x.b,tp:y.tp||y.tujuan||"",jp:Math.max(1,Math.round(+y.jp||2)),semester:x.sem,bab:x.b,cinta:cintaOf(y)}));
  touch(); render(); if(!quiet) toast(`${arr.length} TP ditambahkan dari bab ${x.b}`,"good"); return arr.length;
}
A.genBab = async () => { const p=P(); const x=atpBabs(p)[UI.atpBab]; if(!x) return; try{ await genBabOne(p,x,+($("#atpN")?.value)||0); }catch(e){ aiFail(e); } };
A.genBabAll = async () => { const p=P(); const todo=atpBabs(p).filter(x=>!babDone(p,x)); let n=0, k=0;
  for(const x of todo){ k++; try{ n+=await genBabOne(p,x,0,true); }catch(e){ aiFail(e); toast(`Berhenti di bab ${x.b}. ${k-1} bab selesai.`,"bad"); return; } }
  toast(`${n} TP dari ${todo.length} bab ditambahkan`,"good"); };
D.atp = () => { const p=P(); const so=semOnly(p); const rows=p.atp.filter(r=>!so||r.semester===p.semester); return [{landscape:true, html:`<h1>Alur Tujuan Pembelajaran (ATP)</h1><h2>${esc(p.mapel)} — Kelas ${esc(p.kelas)} / Fase ${faseOf(p.kelas)}${so?" — Semester "+esc(p.semester):""}</h2>${docIdent(p)}<table><tr><th>No</th><th>Elemen</th><th>Lingkup Materi</th><th>Tujuan Pembelajaran</th>${isMad()?"<th>Topik Panca Cinta</th>":""}<th>Alokasi JP</th><th>Semester</th></tr>${rows.map((r,i)=>`<tr><td class="c">${i+1}</td><td>${esc(r.elemen)}</td><td>${r.bab&&r.bab!==r.materi?`<i>${esc(r.bab)}</i>: `:""}${esc(r.materi)}</td><td>${esc(r.tp)}</td>${isMad()?`<td>${esc(r.cinta||"-")}</td>`:""}<td class="c">${r.jp}</td><td class="c">${r.semester}</td></tr>`).join("")}<tr><td colspan="${isMad()?5:4}" class="c"><b>Jumlah</b></td><td class="c"><b>${sum(rows.map(r=>r.jp))}</b></td><td></td></tr></table>${docSign()}`}]; };

/* ================= 6. PROTA ================= */
V.prota = () => {
  const n=needATP(); if(n) return n; const p=P();
  const blk = sem => { const rows=p.atp.map((r,i)=>({r,i})).filter(x=>x.r.semester===sem); const av=effSum(p,sem).jp, us=jpSem(p,sem); const diff=av-us;
    return `<div class="card"><div class="card-h"><div><h3>Semester ${sem}</h3><p>${rows.length} TP · ${us} JP terpakai dari ${av} JP tersedia</p></div><span class="badge ${diff<0?"bad":diff===0?"good":"warn"}">${diff<0?`Kelebihan ${-diff} JP`:diff===0?"Pas":`Cadangan ${diff} JP`}</span></div>
    ${rows.length?`<div class="tbl-w"><table class="tb"><thead><tr><th class="c">TP</th><th>Lingkup Materi</th><th style="width:50%">Tujuan Pembelajaran</th><th>Semester</th><th class="c">Alokasi JP</th></tr></thead><tbody>
    ${rows.map(({r,i},k)=>`<tr><td class="c"><b>${semOnly(p)?k+1:i+1}</b></td><td>${esc(r.materi)}</td><td>${esc(r.tp)}</td><td>${semOnly(p)?sem:`<select class="in sm" data-b="P.atp.${i}.semester" data-rr>${["Ganjil","Genap"].map(s=>`<option ${r.semester===s?"selected":""}>${s}</option>`).join("")}</select>`}</td><td class="c"><input class="in sm num" type="number" data-b="P.atp.${i}.jp" data-num data-rr-blur value="${r.jp}"></td></tr>`).join("")}
    </tbody><tfoot><tr><td colspan="4" style="text-align:right">Jumlah</td><td class="c">${us}</td></tr></tfoot></table></div>`:`<div class="empty">Tidak ada TP di semester ini.</div>`}</div>`; };
  return `${libWarn()}<div class="note info"><span>ℹ</span><div class="grow">Prota dibaca langsung dari ATP — tidak ada data ganda. JP cadangan dapat dipakai untuk asesmen sumatif, remedial, dan pengayaan.</div><button class="btn sm" data-act="balance">⚖ Seimbangkan JP</button></div>${semOnly(p)?`<div class="note warn"><span>🎯</span><div class="grow">Cakupan <b>Semester ${p.semester} saja</b>. Di dokumen Prota, semester ${otherSem(p.semester)} ditulis ${p.semester==="Genap"?"“telah dilaksanakan”":"“disusun pada semester Genap”"}${babOf(p,otherSem(p.semester)).length?` beserta daftar babnya`:""}.</div><button class="btn sm" data-act="go" data-arg="paket">Ubah cakupan</button></div>`:""}${semsOf(p).map(blk).join("")}`;
};
D.prota = () => { const p=P(); const tr = sem => { const rows=p.atp.map((r,i)=>({r,i})).filter(x=>x.r.semester===sem); return rows.map(({r,i},k)=>`<tr>${k===0?`<td rowspan="${rows.length}" class="c">${sem}</td>`:""}<td class="c">${i+1}</td><td>${esc(r.materi)}</td><td>${esc(r.tp)}</td><td class="c">${r.jp}</td></tr>`).join("") + (rows.length?`<tr><td colspan="4" style="text-align:right"><b>Jumlah Semester ${sem} (tersedia ${effSum(p,sem).jp} JP)</b></td><td class="c"><b>${jpSem(p,sem)}</b></td></tr>`:""); };
  return [{html:`<h1>Program Tahunan (Prota)</h1><h2>Tahun Ajaran ${esc(S.profil.tahun)}</h2>${docIdent(p)}<table><tr><th>Semester</th><th>TP</th><th>Lingkup Materi</th><th>Tujuan Pembelajaran</th><th>Alokasi JP</th></tr>${["Ganjil","Genap"].map(sm=>semOnly(p)&&sm!==p.semester?`<tr><td class="c">${sm}</td><td colspan="3"><i>${p.semester==="Genap"?"Telah dilaksanakan":"Disusun pada semester Genap"}</i>${babOf(p,sm).length?` — ${babOf(p,sm).map(esc).join("; ")}`:""}</td><td class="c">-</td></tr>`:tr(sm)).join("")}<tr><td colspan="4" style="text-align:right"><b>${semOnly(p)?"Jumlah Semester "+esc(p.semester):"Jumlah 1 Tahun"}</b></td><td class="c"><b>${semOnly(p)?jpSem(p,p.semester):sum(p.atp.map(r=>r.jp))}</b></td></tr></table>${docSign()}`}]; };

/* ================= 7. PROMES ================= */
V.promes = () => {
  const n=needATP(); if(n) return n; const p=P(); const pm=p.promes;
  const stale=promesStale(p);
  const semBlk = sem => { if(!pm) return ""; const s=pm.sem[sem]; const done=s.rows.filter(r=>r.alloc.length).length; const cad=s.rows.filter(r=>!r.alloc.length).length;
    return `<div class="stat ${s.sisa.length?"bad":"good"}"><small>Semester ${sem}</small><b>${s.rows.length} pertemuan</b><span>${done} terisi TP · ${cad} cadangan${s.sisa.length?` · <b>${s.sisa.length} TP belum terjadwal (${sum(s.sisa.map(x=>x.jp))} JP)</b>`:" · seluruh TP terjadwal"}</span></div>`; };
  const sem = p.semester;
  const jpChg = pm ? ["Ganjil","Genap"].reduce((n,s)=>n+pm.sem[s].rows.filter(r=>+(p.hari[HARI[pd(r.date).getUTCDay()]]||0)!==r.jp).length,0) : 0;
  return `${libWarn()}${stale?`<div class="note bad"><span>⚠</span><div class="grow">${jpChg?`<b>JP harian diubah</b> — ${jpChg} pertemuan di rincian jadwal masih memakai JP lama (ditandai merah). `:""}ATP, jadwal mengajar, atau kalender berubah sejak Promes disusun. Sebarkan ulang agar tabel & dokumen Word sesuai data terbaru. Teks yang Anda edit manual (✏) tetap dipertahankan.</div><button class="btn sm" data-act="spreadPromes">↻ Sebarkan Ulang</button></div>`:""}
  <div class="card"><div class="card-h"><div><h3>Sebaran Program Semester</h3><p>Algoritma kode mengalokasikan TP ke tanggal pertemuan efektif sesuai hari mengajar & melompati tanggal libur.</p></div>
    <div class="acts"><button class="btn pri" data-act="spreadPromes">📅 Sebarkan TP ke Tanggal</button></div></div>
    <div class="grid g2" style="margin-bottom:14px">${field("Mode sebaran", `<select class="in" data-act-change="promesMode">${[["1tp","1 TP per pertemuan — TP baru selalu di pertemuan baru (disarankan)"],["padat","Padat — sisa JP langsung dipakai TP berikutnya"]].map(([v,t])=>`<option value="${v}" ${(p.promesMode||"1tp")===v?"selected":""}>${t}</option>`).join("")}</select>`, (p.promesMode||"1tp")==="1tp"?"Sisa JP di pertemuan terakhir sebuah TP dipakai untuk penguatan TP itu.":"Satu pertemuan bisa berisi dua TP.")}
    ${field("Label pertemuan cadangan", `<select class="in" data-act-change="promesCad">${CADANGAN.map(c=>`<option ${(p.promesCad||CADANGAN[0])===c?"selected":""}>${c}</option>`).join("")}</select>`, "Untuk pertemuan sisa setelah semua TP terjadwal")}</div>
    ${pm?`<div class="stats" style="margin-bottom:0">${semBlk("Ganjil")}${semBlk("Genap")}</div>`:`<div class="empty"><b>Belum disebar</b>Klik tombol di atas untuk membuat jadwal per tanggal.</div>`}</div>
  ${pm?`<div class="card"><div class="card-h"><div><h3>Matriks TP per Bulan & Pekan — Semester ${sem}</h3><p>Angka = JP. Dokumen Word mengikuti semester aktif (ubah di Langkah 2).</p></div><div class="acts">${semsOf(P()).map(s=>`<button class="btn sm ${s===sem?"pri":""}" data-act="setSem" data-arg="${s}">${s}</button>`).join("")}</div></div>${promesMatrix(p,sem,false)}</div>
  <div class="card"><div class="card-h"><div><h3>Rincian Jadwal per Tanggal — Semester ${sem}</h3><p>Teks bisa diubah (mis. "Asesmen sumatif lingkup materi"). Baris yang diedit ditandai ✏ dan ikut ke Jurnal.</p></div>${pm.sem[sem].rows.some(r=>r.ket)?`<button class="btn sm" data-act="promesResetAll">↺ Kembalikan semua ke teks otomatis (${pm.sem[sem].rows.filter(r=>r.ket).length})</button>`:""}</div>
  <div class="tbl-w" style="max-height:560px"><table class="tb"><thead><tr><th class="c">Pert.</th><th>Bulan · Pekan</th><th>Hari, Tanggal</th><th class="c">JP</th><th style="width:58%">Alokasi TP / Keterangan</th></tr></thead><tbody>
  ${pm.sem[sem].rows.map((r,i)=>`<tr><td class="c">${i+1}</td><td>${BLN3[pd(r.date).getUTCMonth()]} · P${pekan(r.date)}</td><td>${fmtHari(r.date)}</td>${(()=>{ const cur=+(p.hari[HARI[pd(r.date).getUTCDay()]]||0); return cur!==r.jp?`<td class="c" style="background:var(--rust-2);color:var(--rust);font-weight:700" title="JP hari ini sudah diubah di Langkah 2 — sebarkan ulang">${r.jp} → ${cur}</td>`:`<td class="c">${r.jp}</td>`; })()}<td><div class="row" style="flex-wrap:nowrap">${r.ket?`<span title="Diedit manual" style="font-size:15px">✏️</span>`:""}<input class="in sm" data-b="P.promes.sem.${sem}.rows.${i}.ket" data-rr-blur value="${esc(r.ket)}" placeholder="${esc(promesAuto(p,r))}" style="${r.ket?"border-color:#FB923C;background:var(--teal-2)":r.alloc.length?"":"background:var(--gold-2)"}">${r.ket?`<button class="btn sm" title="Kembalikan teks otomatis: ${esc(promesAuto(p,r))}" data-act="promesReset" data-arg="${sem}|${i}">↺</button>`:""}</div></td></tr>`).join("")}
  </tbody></table></div></div>`:""}`;
};
A.promesMode = v => { const p=P(); p.promesMode=v; if(p.promes) p.promes=buildPromes(p); touch(); render(); toast(v==="1tp"?"Mode 1 TP per pertemuan diterapkan":"Mode Padat diterapkan","good"); };
A.promesCad = v => { P().promesCad=v; touch(); render(); };
A.promesReset = arg => { const [s,i]=arg.split("|"); P().promes.sem[s].rows[+i].ket=""; touch(); render(); };
A.promesResetAll = async () => { const p=P(); if(!await ask("Kembalikan teks otomatis?","Semua teks yang diedit manual di semester ini akan diganti teks otomatis dari ATP.","Kembalikan")) return; p.promes.sem[p.semester].rows.forEach(r=>r.ket=""); touch(); render(); };
A.setSem = s => { P().semester=s; touch(); render(); };
A.spreadPromes = () => { const p=P(); if(!effSum(p,"Ganjil").pert && !effSum(p,"Genap").pert) return toast("Tidak ada pertemuan efektif. Cek hari mengajar & kalender.","bad"); p.promes=buildPromes(p); touch(); render(); toast("TP berhasil disebar ke tanggal efektif","good"); };
function promesMatrix(p, sem, forDoc){
  const s=p.promes.sem[sem]; const months=[]; s.rows.forEach(r=>{ const k=r.date.slice(0,7); if(!months.includes(k)) months.push(k); });
  const [a,b]=semRange(sem); if(a&&b){ let d=pd(a); d=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)); let g=0; while(ds(d)<=b&&g++<8){ const k=ds(d).slice(0,7); if(!months.includes(k)) months.push(k); d=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)); } months.sort(); }
  const tps=p.atp.filter(r=>r.semester===sem);
  const cellJP=(id,mk,w)=>sum(s.rows.filter(r=>r.date.slice(0,7)===mk&&pekan(r.date)===w).flatMap(r=>r.alloc.filter(x=>x.id===id).map(x=>x.jp)));
  const bg = forDoc?' style="background:#F9C99E"':' style="background:var(--teal);color:#fff;font-weight:700"';
  const head1=months.map(m=>`<th colspan="5" class="c">${BULAN[+m.slice(5)-1]}</th>`).join(""), head2=months.map(()=>[1,2,3,4,5].map(w=>`<th class="c">${w}</th>`).join("")).join("");
  const body=tps.map(r=>`<tr><td>${tpLabel(p,r.id)}<br><span class="${forDoc?"":"mini"}">${esc(r.materi)}</span></td><td class="c">${r.jp}</td>${months.map(m=>[1,2,3,4,5].map(w=>{const v=cellJP(r.id,m,w); return `<td class="c"${v?bg:""}>${v||""}</td>`;}).join("")).join("")}</tr>`).join("");
  const libRow = `<tr><td colspan="2"><i>Libur/kegiatan (KBM ditiadakan)</i></td>${months.map(m=>[1,2,3,4,5].map(w=>{ const hit=S.kalender.libur.some(l=>l.tiadakan&&l.mulai&&[l.mulai,l.sampai||l.mulai].some(x=>x.slice(0,7)===m&&pekan(x)===w)); return `<td class="c"${hit?(forDoc?' style="background:#F3C9BD"':' style="background:var(--rust-2)"'):""}>${hit?"L":""}</td>`; }).join("")).join("")}</tr>`;
  const t=`<table class="${forDoc?"small":"tb mx"}"><thead><tr><th rowspan="2">TP / Materi</th><th rowspan="2" class="c">JP</th>${head1}</tr><tr>${head2}</tr></thead><tbody>${body}${libRow}</tbody></table>`;
  return forDoc?t:`<div class="tbl-w">${t}</div>`;
}
D.promes = () => { const p=P(); if(!p.promes) return [{html:"<p>Promes belum disebar.</p>"}]; const sem=p.semester; const s=p.promes.sem[sem]; const pb={}; s.rows.forEach(r=>{ const k=r.date.slice(0,7); pb[k]=pb[k]||{n:0,jp:0}; pb[k].n++; pb[k].jp+=r.jp; });
  return [{landscape:true, html:`<h1>Program Semester (Promes)</h1><h2>Semester ${sem} — Tahun Ajaran ${esc(S.profil.tahun)}</h2>${docIdent(p,[["Semester",sem],["Hari Mengajar",HARI_AJAR.filter(h=>+p.hari[h]).map(h=>`${h} (${p.hari[h]} JP)`).join(", ")]])}
  <h3>A. Rincian Pertemuan Efektif per Bulan</h3><table><tr><th>Bulan</th><th>Pertemuan</th><th>JP</th></tr>${Object.entries(pb).map(([k,v])=>`<tr><td>${BULAN[+k.slice(5)-1]} ${k.slice(0,4)}</td><td class="c">${v.n}</td><td class="c">${v.jp}</td></tr>`).join("")}<tr><td><b>Jumlah</b></td><td class="c"><b>${s.rows.length}</b></td><td class="c"><b>${sum(s.rows.map(r=>r.jp))}</b></td></tr></table>
  <h3>B. Matriks Sebaran TP per Bulan & Pekan (angka = JP)</h3>${promesMatrix(p,sem,true)}
  <h3>C. Rincian Jadwal per Tanggal</h3><table class="small"><tr><th>Pert.</th><th>Hari, Tanggal</th><th>Pekan</th><th>JP</th><th>Alokasi TP / Keterangan</th></tr>${s.rows.map((r,i)=>`<tr><td class="c">${i+1}</td><td>${fmtHari(r.date)}</td><td class="c">${BLN3[pd(r.date).getUTCMonth()]} P${pekan(r.date)}</td><td class="c">${r.jp}</td><td>${esc(promesLabel(p,r))}</td></tr>`).join("")}</table>
  <h3>D. Catatan</h3>${promesStale(p)?'<p><b>Perhatian:</b> ATP/jadwal/kalender berubah setelah Promes disusun — sebarkan ulang sebelum dicetak.</p>':''}<p>${s.sisa.length?`TP belum terjadwal: ${s.sisa.map(x=>`${tpLabel(p,x.id)} (${x.jp} JP)`).join(", ")}.`:"Seluruh TP semester ini terjadwal."} Mode sebaran: ${(p.promesMode||"1tp")==="1tp"?"1 TP per pertemuan (sisa JP untuk penguatan)":"padat"}. Pertemuan cadangan dimanfaatkan untuk asesmen sumatif, remedial, dan pengayaan.</p>${docSign()}`}]; };
/* =====================================================================
   TAMPILAN LANGKAH 8–13
   ===================================================================== */
function tpPicker(sel, doneFn, max, act){
  const p=P();
  return `<div class="tp-grid">${p.atp.map(r=>{ const on=sel.includes(r.id); const d=doneFn(r); return `<label class="tpc ${on?"on":""}"><input type="checkbox" data-act="${act}" data-arg="${r.id}" ${on?"checked":""}><div><b>${tpLabel(p,r.id)} · ${esc(r.materi)}</b> ${d?`<span class="badge good">✓ ${d}</span>`:""}<p>${esc(r.tp)}</p></div></label>`; }).join("")}</div>
  <div class="mini" style="margin-top:8px">${sel.length}/${max} TP dipilih</div>`;
}
function toggleSel(arr, id, el, max){ if(el.checked){ if(arr.length>=max){ el.checked=false; toast(`Maksimal ${max} TP per klik`,"bad"); return arr; } return [...arr,id]; } return arr.filter(x=>x!==id); }

/* ================= 8. KKTP ================= */
V.kktp = () => {
  const n=needATP(); if(n) return n; const p=P(); UI.kktpSel=UI.kktpSel.filter(id=>tpRow(p,id));
  const made=p.atp.filter(r=>p.kktp[r.id]);
  return `<div class="card"><div class="card-h"><div><span class="tag ai">✦ 1 panggilan AI · maks. 4 TP per klik</span><h3 style="margin-top:6px">Pilih TP untuk Dibuatkan Rubrik KKTP</h3><p>Rubrik 4 tingkat: ${KKTP_LVL.join(" · ")}.</p></div>
    <div class="acts"><button class="btn sm" data-act="kktpPickEmpty">Pilih yang belum</button><button class="btn ai" data-act="genKKTP">✦ Buat KKTP</button></div></div>
    ${tpPicker(UI.kktpSel, r=>p.kktp[r.id]?"Sudah dibuat":"", 4, "selKKTP")}</div>
  <div class="card"><div class="card-h"><div><h3>Rubrik KKTP (${made.length}/${p.atp.length} TP)</h3><p>Klik "Mode Edit" untuk mengubah isi rubrik.</p></div><div class="acts"><button class="btn ${UI.kktpEdit?"pri":""}" data-act="kktpEditT">${UI.kktpEdit?"✓ Selesai Edit":"✎ Mode Edit"}</button></div></div>
    ${made.length? made.map(r=>{ const k=p.kktp[r.id]; const i=p.atp.indexOf(r); return `<div style="margin-bottom:18px"><div class="sec-row" style="margin-bottom:6px"><b>${tpLabel(p,r.id)} · ${esc(r.materi)}</b><span><button class="btn sm" data-act="addKrit" data-arg="${r.id}">＋ Indikator</button> <button class="btn sm danger" data-act="delKKTP" data-arg="${r.id}">Hapus rubrik</button></span></div><p class="mini" style="margin:0 0 6px">${esc(r.tp)}</p>
      <div class="tbl-w"><table class="tb"><thead><tr><th style="width:22%">Indikator / Kriteria</th>${KKTP_LVL.map(l=>`<th>${l}</th>`).join("")}${UI.kktpEdit?"<th></th>":""}</tr></thead><tbody>
      ${k.kriteria.map((c,j)=>UI.kktpEdit?`<tr><td><textarea class="in sm" rows="3" data-b="P.kktp.${r.id}.kriteria.${j}.indikator">${esc(c.indikator)}</textarea></td>${["l1","l2","l3","l4"].map(f=>`<td><textarea class="in sm" rows="3" data-b="P.kktp.${r.id}.kriteria.${j}.${f}">${esc(c[f])}</textarea></td>`).join("")}<td><button class="btn sm icon danger" data-act="delKrit" data-arg="${r.id}:${j}">✕</button></td></tr>`
        :`<tr><td><b>${esc(c.indikator)}</b></td>${["l1","l2","l3","l4"].map(f=>`<td>${esc(c[f])}</td>`).join("")}</tr>`).join("")}
      </tbody></table></div></div>`; }).join("") : `<div class="empty"><b>Belum ada rubrik</b>Pilih TP di atas lalu klik "Buat KKTP".</div>`}
    <div class="note info" style="margin-top:8px;margin-bottom:0"><span>ℹ</span><div class="grow"><b>Interval nilai ketercapaian</b> (disertakan di dokumen): 0–40 belum mencapai, remedial seluruh bagian · 41–65 belum mencapai, remedial bagian yang perlu · 66–85 sudah mencapai, tidak perlu remedial · 86–100 sudah mencapai, perlu pengayaan.</div></div>
  </div>`;
};
A.selKKTP = (id,el) => { UI.kktpSel=toggleSel(UI.kktpSel,id,el,4); render(); };
A.kktpPickEmpty = () => { const p=P(); UI.kktpSel=p.atp.filter(r=>!p.kktp[r.id]).slice(0,4).map(r=>r.id); render(); };
A.kktpEditT = () => { UI.kktpEdit=!UI.kktpEdit; render(); };
A.addKrit = id => { P().kktp[id].kriteria.push({indikator:"",l1:"",l2:"",l3:"",l4:""}); UI.kktpEdit=true; touch(); render(); };
A.delKrit = arg => { const [id,j]=arg.split(":"); P().kktp[id].kriteria.splice(+j,1); touch(); render(); };
A.delKKTP = async id => { if(await ask("Hapus rubrik?","Rubrik KKTP untuk TP ini akan dihapus.","Hapus",true)){ delete P().kktp[id]; touch(); render(); } };
A.genKKTP = async () => { const p=P(); if(!UI.kktpSel.length) return toast("Pilih minimal satu TP","bad");
  const tps=UI.kktpSel.map(id=>({id, label:tpLabel(p,id), r:tpRow(p,id)}));
  const prompt=`${ctxPaket(p)}
Susun Kriteria Ketercapaian Tujuan Pembelajaran (KKTP) berbentuk rubrik untuk TP berikut:
${tps.map(t=>`- id "${t.id}" | ${t.label} | Materi: ${t.r.materi} | TP: ${t.r.tp}`).join("\n")}
Untuk setiap TP buat 3–4 indikator/kriteria yang terukur dan teramati, masing-masing dengan deskripsi 4 tingkat: l1 = ${KKTP_LVL[0]}, l2 = ${KKTP_LVL[1]}, l3 = ${KKTP_LVL[2]}, l4 = ${KKTP_LVL[3]}. Deskripsi singkat (≤ 25 kata), bertingkat jelas, sesuai usia murid kelas ${p.kelas}.
Format JSON: {"items":[{"id":"<id TP>","kriteria":[{"indikator":"...","l1":"...","l2":"...","l3":"...","l4":"..."}]}]}`;
  try{ const r=await callAI(prompt,"AI menyusun rubrik KKTP…"); const items=r.items||r; let n=0;
    (Array.isArray(items)?items:[]).forEach((it,ix)=>{ const id = tpRow(p,it.id)? it.id : tps[ix]?.id; if(!id||!Array.isArray(it.kriteria)) return; p.kktp[id]={kriteria:it.kriteria.map(c=>({indikator:c.indikator||"",l1:c.l1||"",l2:c.l2||"",l3:c.l3||"",l4:c.l4||""}))}; n++; });
    if(!n) throw new Error("format jawaban tidak dikenali"); UI.kktpSel=[]; touch(); render(); toast(`KKTP dibuat untuk ${n} TP`,"good");
  }catch(e){ aiFail(e); } };
D.kktp = () => { const p=P(); const made=p.atp.filter(r=>p.kktp[r.id]);
  return [{landscape:true, html:`<h1>Kriteria Ketercapaian Tujuan Pembelajaran (KKTP)</h1><h2>${esc(p.mapel)} — Kelas ${esc(p.kelas)}</h2>${docIdent(p)}
  ${made.map(r=>`<h3>${tpLabel(p,r.id)} · ${esc(r.materi)}</h3><p><i>${esc(r.tp)}</i></p><table><tr><th style="width:20%">Indikator</th>${KKTP_LVL.map(l=>`<th>${l}</th>`).join("")}</tr>${p.kktp[r.id].kriteria.map(c=>`<tr><td><b>${esc(c.indikator)}</b></td><td>${esc(c.l1)}</td><td>${esc(c.l2)}</td><td>${esc(c.l3)}</td><td>${esc(c.l4)}</td></tr>`).join("")}</table>`).join("")}
  <h3>Interval Nilai Ketercapaian</h3><table><tr><th>Interval</th><th>Keterangan</th><th>Tindak Lanjut</th></tr><tr><td class="c">0–40</td><td>Belum mencapai</td><td>Remedial di seluruh bagian</td></tr><tr><td class="c">41–65</td><td>Belum mencapai</td><td>Remedial di bagian yang diperlukan</td></tr><tr><td class="c">66–85</td><td>Sudah mencapai</td><td>Tidak perlu remedial</td></tr><tr><td class="c">86–100</td><td>Sudah mencapai</td><td>Perlu pengayaan atau tantangan lebih</td></tr></table>${docSign()}`}]; };

/* ================= 9. MODUL AJAR ================= */
/* Komponen disimpan dengan "key" baku sehingga satu data bisa dicetak dalam
   3 format: RPM (Pembelajaran Mendalam), Modul Ajar (Informasi Umum–Komponen
   Inti–Lampiran), dan RPP ringkas (tujuan–langkah–asesmen, syarat minimal
   Standar Proses Permendikdasmen No. 1 Tahun 2026). */
const MOD_SEC = [
  {id:"identifikasi", t:"Identifikasi", s:"Murid, materi, DPL, target murid"},
  {id:"desain", t:"Desain Pembelajaran", s:"TP, pemantik, pemahaman bermakna, media, diferensiasi"},
  {id:"pengalaman", t:"Pengalaman Belajar", s:"Awal · Inti (memahami–mengaplikasi–merefleksi) · Penutup"},
  {id:"asesmen", t:"Asesmen", s:"Awal · proses (as/for) · akhir (of)"},
  {id:"lampiran", t:"Lampiran", s:"Remedial, pengayaan, refleksi, bacaan, glosarium"},
  {id:"instrumen", t:"Instrumen Asesmen", s:"Lembar observasi, ceklis, rubrik (tanpa soal)"}
];
const MOD_KEYS = {
  identifikasi:[["murid","Peserta Didik","karakteristik, kompetensi/pengetahuan awal, minat, latar belakang, kebutuhan belajar"],["materi","Materi Pelajaran","jenis pengetahuan (faktual/konseptual/prosedural/metakognitif), relevansi dengan kehidupan nyata, tingkat kesulitan, integrasi nilai & karakter"],["dpl","Dimensi Profil Lulusan","uraikan tiap DPL yang dituju dan wujud perilakunya dalam pembelajaran ini"],["target","Target Murid","murid reguler, murid dengan kesulitan belajar, dan murid dengan pencapaian tinggi — apa yang disiapkan untuk masing-masing"]],
  desain:[["cp","Capaian Pembelajaran","kutipan ringkas CP yang relevan"],["lintas","Lintas Disiplin Ilmu","mapel/bidang lain yang terkait dan bentuk kaitannya"],["tp","Tujuan Pembelajaran","rumusan TP dan, bila perlu, tujuan per pertemuan"],["topik","Topik Pembelajaran","topik/tema kontekstual"],["pemahaman","Pemahaman Bermakna","manfaat yang diperoleh murid untuk kehidupan sehari-hari"],["pemantik","Pertanyaan Pemantik","3–5 pertanyaan terbuka yang memantik rasa ingin tahu"],["pedagogis","Praktik Pedagogis","model, strategi, dan metode (mis. PjBL, PBL, inkuiri, discovery) beserta alasannya"],["kemitraan","Kemitraan Pembelajaran","orang tua, komunitas, ahli, lingkungan sekolah"],["lingkungan","Lingkungan Pembelajaran","ruang fisik, ruang virtual, dan budaya belajar"],["digital","Pemanfaatan Digital","alat/platform digital dan cara pakainya"],["media","Media, Alat, Bahan & Sumber Belajar","sarana prasarana yang perlu disiapkan, termasuk buku/sumber"],["diferensiasi","Pembelajaran Berdiferensiasi","diferensiasi konten, proses, dan produk"]],
  asesmen:[["awal","Asesmen Awal (Diagnostik)","kognitif & nonkognitif, teknik, contoh pertanyaan"],["proses","Asesmen Proses (as & for learning)","teknik, instrumen, contoh"],["akhir","Asesmen Akhir (of learning)","teknik & bentuk tugas/produk (tanpa menuliskan butir soal lengkap)"],["kriteria","Kriteria Ketercapaian","rujuk KKTP"]],
  lampiran:[["remedial","Program Remedial",""],["pengayaan","Program Pengayaan",""],["refleksiGuru","Refleksi Guru","daftar pertanyaan"],["refleksiMurid","Refleksi Murid","daftar pertanyaan"],["bacaan","Bahan Bacaan Guru & Murid","ringkasan materi"],["glosarium","Glosarium",""],["pustaka","Daftar Pustaka","sumber umum yang lazim, tanpa mengarang URL"]]
};
const MOD_FORMATS = {
  RPM:{t:"RPM — Rencana Pembelajaran Mendalam", judul:"RENCANA PEMBELAJARAN MENDALAM (RPM)"},
  MA:{t:"Modul Ajar (Informasi Umum · Komponen Inti · Lampiran)", judul:"MODUL AJAR"},
  RPP:{t:"RPP Ringkas (tujuan · langkah · asesmen)", judul:"RENCANA PELAKSANAAN PEMBELAJARAN (RPP)"}
};
const modDone = m => m ? MOD_SEC.filter(s=> s.id==="instrumen" ? (m.instr||[]).length : (m.bag||{})[s.id]).length : 0;
const modFull = m => modDone(m)===MOD_SEC.length;

V.modul = () => {
  const n=needATP(); if(n) return n; const p=P(); const c=p.modul.cfg; if(!c.tp||!tpRow(p,c.tp)) c.tp=p.atp[0].id; if(!c.menit) c.menit=menitJP(S.profil.jenjang);
  if(!c.format) c.format="RPM"; if(c.lampLKPD===undefined) c.lampLKPD=true; if(c.lampKKTP===undefined) c.lampKKTP=true;
  const r=tpRow(p,c.tp); const m=p.modul.data[c.tp]||{bag:{}}; const nd=modDone(m);
  return `<div class="card"><div class="card-h"><div><span class="tag ai">✦ 6 klik bertahap · 1 panggilan AI per klik</span><h3 style="margin-top:6px">Konfigurasi Modul Ajar</h3><p>Satu data, tiga format dokumen. Komponen mengikuti kerangka Pembelajaran Mendalam dan struktur Modul Ajar.</p></div></div>
    <div class="grid g2">${field("1. Tujuan Pembelajaran", `<select class="in" data-b="P.modul.cfg.tp" data-rr>${p.atp.map(x=>{ const k=modDone(p.modul.data[x.id]); return `<option value="${x.id}" ${x.id===c.tp?"selected":""}>${k===MOD_SEC.length?"✓ ":k?"◐ ":""}${tpLabel(p,x.id)}: ${esc(x.materi)} (${x.jp} JP)</option>`; }).join("")}</select>`)}
    ${field("2. Tema / Topik Utama", `<input class="in" data-b="P.modul.data.${c.tp}.tema" value="${esc(m.tema??r.materi)}" placeholder="${esc(r.materi)}">`, "Kosongkan untuk memakai lingkup materi")}</div>
    <div class="grid g3" style="margin-top:14px">${field("3. Jumlah Pertemuan", `<input class="in" type="number" min="1" max="12" data-b="P.modul.cfg.pert" data-num value="${c.pert}">`, `Alokasi TP: ${r.jp} JP`)}${field("4. Menit per JP", `<input class="in" type="number" data-b="P.modul.cfg.menit" data-num value="${c.menit}">`, `Standar ${S.profil.jenjang}: ${menitJP(S.profil.jenjang)} menit`)}
    ${field("5. Skenario / Instruksi Khusus (opsional)", `<input class="in" data-b="P.modul.cfg.skenario" value="${esc(c.skenario)}" placeholder="Mis. pertemuan 1 studi kasus, pertemuan 2 membuat poster">`)}</div>
    <h4 style="margin:20px 0 8px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)">Klik bertahap untuk menyusun setiap bagian · ${nd}/${MOD_SEC.length} selesai</h4>
    <div class="sec-tabs">${MOD_SEC.map((s,i)=>{ const ok= s.id==="instrumen" ? (m.instr||[]).length : (m.bag||{})[s.id]; return `<button class="sec-tab ${ok?"done":""}" data-act="genMod" data-arg="${s.id}"><b>Klik ${i+1}: ${s.t}</b><small>${s.s}</small></button>`; }).join("")}</div>
    <div class="row"><button class="btn ai" data-act="genModAll">✦ Susun bagian yang belum ada sekaligus</button><span class="mini">Klik bagian yang sudah ✓ untuk membuat ulang bagian itu saja.</span></div>
  </div>
  ${nd?modEditor(p,c.tp,m):""}
  <div class="card"><div class="card-h"><div><h3>Pratinjau Dokumen</h3><p>Draf — wajib ditinjau & disesuaikan guru. Format & lampiran di bawah ikut dipakai saat Unduh Word.</p></div>${nd?`<button class="btn danger sm" data-act="delMod">Hapus modul TP ini</button>`:""}</div>
    <div class="row" style="margin-bottom:14px">${Object.entries(MOD_FORMATS).map(([k,v])=>`<button class="btn sm ${c.format===k?"pri":""}" data-act="modFmt" data-arg="${k}">${v.t}</button>`).join("")}</div>
    ${c.format==="KUSTOM"?tplPanel(p,c.tp,m):c.format!=="RPP"?`<div class="row" style="margin-bottom:14px"><span class="mini"><b>Lampirkan otomatis:</b></span>
      <label class="chip ${c.lampLKPD?"on":""}"><input type="checkbox" data-b="P.modul.cfg.lampLKPD" data-rr ${c.lampLKPD?"checked":""}> LKPD (Langkah 10) ${p.lkpd.data[c.tp]?"✓":"· belum dibuat"}</label>
      <label class="chip ${c.lampKKTP?"on":""}"><input type="checkbox" data-b="P.modul.cfg.lampKKTP" data-rr ${c.lampKKTP?"checked":""}> Rubrik KKTP (Langkah 8) ${p.kktp[c.tp]?"✓":"· belum dibuat"}</label></div>`:`<div class="note info"><span>ℹ</span><div class="grow">RPP ringkas memuat komponen minimal dokumen perencanaan: tujuan pembelajaran, langkah pembelajaran, dan asesmen (Permendikdasmen No. 1 Tahun 2026 tentang Standar Proses).</div></div>`}
    <div class="doc">${modulDocHTML(p,c.tp)}</div></div>`;
};
function modEditor(p,id,m){
  const sec=UI.modEdit; const opts=MOD_SEC.filter(s=> s.id==="instrumen" ? (m.instr||[]).length : (m.bag||{})[s.id]);
  let body="";
  if(sec && sec!=="instrumen" && m.bag?.[sec]) body=`<div class="tbl-w"><table class="tb"><tbody>${m.bag[sec].map((f,j)=>`<tr><td style="width:26%"><input class="in sm" data-b="P.modul.data.${id}.bag.${sec}.${j}.label" value="${esc(f.label)}"></td><td><textarea class="in sm" rows="${Math.min(14,Math.max(3,String(f.isi).split("\n").length+1))}" data-b="P.modul.data.${id}.bag.${sec}.${j}.isi">${esc(f.isi)}</textarea></td><td style="width:40px"><button class="btn sm icon danger" data-act="modDelField" data-arg="${sec}:${j}">✕</button></td></tr>`).join("")}</tbody></table></div><button class="btn sm" style="margin-top:8px" data-act="modAddField" data-arg="${sec}">＋ Komponen</button>`;
  if(sec==="instrumen" && (m.instr||[]).length) body=(m.instr).map((t,i)=>`<div style="border:1px solid var(--line);border-radius:16px;padding:12px;margin-bottom:10px"><div class="row"><input class="in sm" style="flex:1;font-weight:700" data-b="P.modul.data.${id}.instr.${i}.judul" value="${esc(t.judul)}"><button class="btn sm danger" data-act="modDelInstr" data-arg="${i}">Hapus</button></div><textarea class="in sm" rows="2" style="margin:8px 0" data-b="P.modul.data.${id}.instr.${i}.petunjuk">${esc(t.petunjuk||"")}</textarea>
    <div class="tbl-w"><table class="tb"><thead><tr>${t.kolom.map((k,ci)=>`<th style="padding:4px"><input class="in sm" data-b="P.modul.data.${id}.instr.${i}.kolom.${ci}" value="${esc(k)}"></th>`).join("")}</tr></thead><tbody>${t.baris.map((b,ri)=>`<tr>${t.kolom.map((_,ci)=>`<td style="padding:4px"><textarea class="in sm" rows="2" data-b="P.modul.data.${id}.instr.${i}.baris.${ri}.${ci}">${esc(b[ci]??"")}</textarea></td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <div class="row" style="margin-top:6px"><button class="btn sm" data-act="modInstrRow" data-arg="${i}:1">＋ Baris</button>${t.baris.length>1?`<button class="btn sm" data-act="modInstrRow" data-arg="${i}:-1">− Baris terakhir</button>`:""}</div></div>`).join("");
  return `<div class="card"><div class="card-h"><div><h3>Sunting Komponen</h3><p>Pilih bagian untuk diedit. Perubahan langsung tampil di pratinjau & dokumen Word.</p></div></div>
    <div class="row">${opts.map(s=>`<button class="btn sm ${sec===s.id?"pri":""}" data-act="editMod" data-arg="${s.id}">✎ ${s.t}</button>`).join("")}${sec?`<button class="btn sm ghost" data-act="editMod" data-arg="">Tutup editor</button>`:""}</div>
    ${body?`<div style="margin-top:14px">${body}</div>`:""}</div>`;
}
/* --- penyusun dokumen --- */
function modPick(m){ // kumpulkan komponen berdasar key; sisanya (data lama/tanpa key) per bagian
  const map={}, rest={}; Object.entries(m.bag||{}).forEach(([sec,arr])=>{ if(sec==="pengalaman") return; (arr||[]).forEach(f=>{ const k=f.key && MOD_KEYS[sec]?.some(x=>x[0]===f.key) ? f.key : null; if(k && !map[k]) map[k]=f; else (rest[sec]=rest[sec]||[]).push(f); }); });
  return {map,rest};
}
const rowF = f => `<tr><td style="width:26%"><b>${esc(f.label)}</b></td><td class="pre">${nl2br(f.isi)}</td></tr>`;
const rowsK = (pk, keys) => keys.map(k=>pk.map[k]).filter(Boolean).map(rowF).join("");
const secTable = (title, inner) => inner?`<table><tr><th colspan="2" style="text-align:left">${title}</th></tr>${inner}</table>`:"";
function instrHTML(m){ return (m.instr||[]).map(t=>`<p><b>${esc(t.judul)}</b></p>${t.petunjuk?`<p class="pre"><i>${nl2br(t.petunjuk)}</i></p>`:""}<table><tr>${t.kolom.map(k=>`<th>${esc(k)}</th>`).join("")}</tr>${t.baris.map(b=>`<tr>${t.kolom.map((_,ci)=>`<td>${nl2br(b[ci]??"")}</td>`).join("")}</tr>`).join("")}</table>`).join(""); }
function kktpHTML(p,id){ return p.kktp[id]?`<table><tr><th>Indikator</th>${KKTP_LVL.map(l=>`<th>${l}</th>`).join("")}</tr>${p.kktp[id].kriteria.map(k=>`<tr><td>${esc(k.indikator)}</td><td>${esc(k.l1)}</td><td>${esc(k.l2)}</td><td>${esc(k.l3)}</td><td>${esc(k.l4)}</td></tr>`).join("")}</table>`:""; }
function lampiranExtra(p,id,c,startNo){
  let h="", n=startNo; const m=p.modul.data[id]||{};
  if(c.lampLKPD!==false && p.lkpd.data[id]) h+=`<h3>Lampiran ${n++}. Lembar Kerja Peserta Didik (LKPD)</h3>${lkpdDocHTML(p,id).replace(/<h1>.*?<\/h1>/,"")}`;
  if((m.instr||[]).length) h+=`<h3>Lampiran ${n++}. Instrumen Asesmen</h3>${instrHTML(m)}`;
  if(c.lampKKTP!==false && p.kktp[id]) h+=`<h3>Lampiran ${n++}. Rubrik Kriteria Ketercapaian Tujuan Pembelajaran (KKTP)</h3>${kktpHTML(p,id)}`;
  return h;
}
function modulDocHTML(p, id, ui, fmtOverride){
  const c=p.modul.cfg, r=tpRow(p,id), m=p.modul.data[id]||{bag:{}}, pr=S.profil; const fmt=fmtOverride||c.format||"RPM";
  const tema=(m.tema||r.materi||""); const pert=m.pert||c.pert, menit=m.menit||c.menit, jp=r.jp;
  const pk=modPick(m); const peng=(m.bag||{}).pengalaman||[];
  const ident=`<table><tr><td style="width:50%">Satuan Pendidikan: ${esc(pr.sekolah||"-")}<br>Mata Pelajaran: ${esc(p.mapel)}<br>Fase / Kelas / Semester: ${faseOf(p.kelas)} / ${esc(p.kelas)}${p.rombel?" ("+esc(p.rombel)+")":""} / ${esc(r.semester)}<br>Tahun Pelajaran: ${esc(pr.tahun||"-")}</td><td>Materi / Topik: ${esc(tema)}<br>Alokasi Waktu: ${pert} pertemuan · ${jp} JP × ${menit} menit (total ${jp*menit} menit)<br>Penyusun: ${esc(pr.guru||"-")}</td></tr></table>`;
  const pengRows = peng.map(rowF).join("") || `<tr><td colspan="2"><i style="color:#999">Belum dibuat — susun bagian Pengalaman Belajar.</i></td></tr>`;
  const empty = !modDone(m);
  if(fmt==="KUSTOM"){ if(empty && !Object.values(m.custom||{}).some(Boolean)) return `<h1>${esc(getTpl().judul)}</h1>${ident}<p style="color:#999;text-align:center"><i>Belum ada komponen. Klik bagian di atas untuk mulai menyusun.</i></p>`; return modulKustomHTML(p,id,ident,pk,peng); }
  let h=`<h1>${MOD_FORMATS[fmt].judul}</h1>${ident}`;
  if(empty) return h+`<p style="color:#999;text-align:center"><i>Belum ada komponen. Klik bagian di atas untuk mulai menyusun.</i></p>`;
  if(fmt==="RPP"){
    const tp = pk.map.tp ? nl2br(pk.map.tp.isi) : esc(r.tp);
    const ases = ["awal","proses","akhir","kriteria"].map(k=>pk.map[k]).filter(Boolean);
    h+=`<table><tr><th style="text-align:left">A. TUJUAN PEMBELAJARAN</th></tr><tr><td class="pre">${tp}</td></tr></table>`;
    h+=`<table><tr><th colspan="2" style="text-align:left">B. LANGKAH PEMBELAJARAN</th></tr>${pengRows}</table>`;
    h+=`<table><tr><th colspan="2" style="text-align:left">C. ASESMEN PEMBELAJARAN</th></tr>${ases.length?ases.map(rowF).join(""):(pk.rest.asesmen||[]).map(rowF).join("")||'<tr><td colspan="2"><i style="color:#999">Belum dibuat.</i></td></tr>'}</table>`;
    return h;
  }
  if(fmt==="MA"){
    h+=secTable("I. INFORMASI UMUM", rowsK(pk,["murid","target","akomodasi","dpl","cinta","media","pedagogis","cp","lintas","kemitraan","lingkungan","digital"]) + (pk.rest.identifikasi||[]).map(rowF).join(""));
    h+=secTable("II. KOMPONEN INTI", rowsK(pk,["tp","topik","materi","pemahaman","pemantik"]) + (pk.rest.desain||[]).map(rowF).join("") + (peng.length?`<tr><td colspan="2"><b>Kegiatan Pembelajaran</b></td></tr>${pengRows}`:"") + rowsK(pk,["awal","proses","akhir","kriteria"]) + (pk.rest.asesmen||[]).map(rowF).join("") + rowsK(pk,["diferensiasi","refleksiGuru","refleksiMurid"]));
    const lamp = rowsK(pk,["remedial","pengayaan","bacaan","glosarium","pustaka"]) + (pk.rest.lampiran||[]).map(rowF).join("");
    h+=secTable("III. LAMPIRAN", lamp) + lampiranExtra(p,id,c,1);
    return h;
  }
  // RPM
  h+=secTable("A. IDENTIFIKASI", rowsK(pk,["murid","materi","dpl","cinta","target","akomodasi"]) + (pk.rest.identifikasi||[]).map(rowF).join(""));
  h+=secTable("B. DESAIN PEMBELAJARAN", rowsK(pk,["cp","lintas","tp","topik","pemahaman","pemantik","pedagogis","kemitraan","lingkungan","digital","media","diferensiasi"]) + (pk.rest.desain||[]).map(rowF).join(""));
  h+=`<table><tr><th colspan="2" style="text-align:left">C. PENGALAMAN BELAJAR</th></tr>${pengRows}</table>`;
  h+=secTable("D. ASESMEN", rowsK(pk,["awal","proses","akhir","kriteria"]) + (pk.rest.asesmen||[]).map(rowF).join(""));
  h+=secTable("E. LAMPIRAN", rowsK(pk,["remedial","pengayaan","refleksiGuru","refleksiMurid","bacaan","glosarium","pustaka"]) + (pk.rest.lampiran||[]).map(rowF).join("")) + lampiranExtra(p,id,c,1);
  return h;
}
A.modFmt = f => { P().modul.cfg.format=f; touch(); render(); };
A.editMod = s => { UI.modEdit = UI.modEdit===s ? "" : s; render(); };
A.modDelField = arg => { const [s,j]=arg.split(":"); const p=P(); p.modul.data[p.modul.cfg.tp].bag[s].splice(+j,1); touch(); render(); };
A.modAddField = s => { const p=P(); p.modul.data[p.modul.cfg.tp].bag[s].push({key:"",label:"Komponen baru",isi:""}); touch(); render(); };
A.modDelInstr = i => { const p=P(); p.modul.data[p.modul.cfg.tp].instr.splice(+i,1); touch(); render(); };
A.modInstrRow = arg => { const [i,d]=arg.split(":").map(Number); const p=P(); const t=p.modul.data[p.modul.cfg.tp].instr[i]; if(d>0) t.baris.push(t.kolom.map(()=>"")); else t.baris.pop(); touch(); render(); };
A.delMod = async () => { const p=P(); if(await ask("Hapus modul?","Semua bagian modul ajar untuk TP ini akan dihapus.","Hapus",true)){ delete p.modul.data[p.modul.cfg.tp]; UI.modEdit=""; touch(); render(); } };
async function genModSection(sec){
  const p=P(), c=p.modul.cfg, r=tpRow(p,c.tp); const m=p.modul.data[c.tp]=p.modul.data[c.tp]||{bag:{}}; m.bag=m.bag||{};
  m.pert=c.pert; m.menit=c.menit;
  const secT=MOD_SEC.find(s=>s.id===sec).t;
  const prev=MOD_SEC.filter(s=>s.id!==sec && s.id!=="instrumen" && m.bag[s.id]).map(s=>`[${s.t}]\n`+m.bag[s.id].map(f=>`${f.label}: ${f.isi}`).join("\n").slice(0,1600)).join("\n\n");
  const el=p.cp.elemen.find(e=>e.nama===r.elemen);
  const base=`${ctxPaket(p)}
Tujuan Pembelajaran: ${tpLabel(p,r.id)} — ${r.tp}${isMad()&&r.cinta?`\nTopik Panca Cinta TP ini: ${r.cinta} — integrasikan dalam kegiatan, refleksi, dan asesmen sikap.`:""}
Lingkup materi/tema: ${m.tema||r.materi}. Elemen CP: ${r.elemen}${el?` — ${el.teks.slice(0,600)}`:""}
Alokasi: ${c.pert} pertemuan, total ${r.jp} JP, 1 JP = ${c.menit} menit (≈ ${Math.round(r.jp/c.pert*c.menit)} menit per pertemuan).
Instruksi khusus guru: ${c.skenario||"-"}
${p.kktp[r.id]?`KKTP tersedia: ${p.kktp[r.id].kriteria.map(k=>k.indikator).join("; ")}`:""}
Bagian modul yang sudah dibuat (jaga konsistensi):\n${prev||"-"}\n`;
  let prompt;
  if(sec==="instrumen"){
    prompt = base + `
Tugas: ${(typeof instrSpec==="function"&&instrSpec())||""}buat 2–3 INSTRUMEN ASESMEN siap cetak yang selaras dengan asesmen proses & akhir modul ini: (1) lembar observasi sikap/Dimensi Profil Lulusan, (2) ceklis atau lembar penilaian diri/antarteman, (3) rubrik penilaian unjuk kerja/produk dengan 4 tingkat dan skor. JANGAN membuat butir soal/pertanyaan ujian. Setiap instrumen berupa tabel: tentukan judul kolom yang tepat (mis. "No","Aspek","Indikator","Skor 4","Skor 3","Skor 2","Skor 1"), isi 3–6 baris. Tambahkan petunjuk singkat dan rumus nilai bila ada.
Format JSON: {"instrumen":[{"judul":"...","petunjuk":"...","kolom":["No","Aspek",...],"baris":[["1","...",...]]}]}`;
    const res=await callAI(prompt,"AI menyusun instrumen asesmen…"); const arr=res.instrumen||res;
    if(!Array.isArray(arr)||!arr.length) throw new Error("format jawaban tidak dikenali");
    m.instr=arr.map(t=>{ const kolom=(t.kolom||[]).map(String); return {judul:String(t.judul||"Instrumen"),petunjuk:String(t.petunjuk||""),kolom,baris:(t.baris||[]).map(b=>kolom.map((_,i)=>String((b||[])[i]??"")))}; });
    touch(); return;
  }
  const keys = keysFor(sec);
  const spec = sec==="pengalaman"
    ? (typeof pengSpec==="function"&&pengSpec()) || `Untuk SETIAP pertemuan buat item terpisah dengan key "p": label 'Pertemuan N — Kegiatan Awal (X menit)' berisi langkah berprinsip berkesadaran/bermakna/menggembirakan (apersepsi, pertanyaan pemantik, tujuan); 'Pertemuan N — Kegiatan Inti (X menit)' berisi langkah bernomor dengan subjudul Memahami, Mengaplikasi, Merefleksi (tandai prinsip [berkesadaran]/[bermakna]/[menggembirakan]) dan perlakuan diferensiasi; 'Pertemuan N — Penutup (X menit)'. Total menit tiap pertemuan sesuai alokasi.`
    : `Isi SEMUA komponen berikut, satu item per komponen, gunakan key persis seperti ini:\n${keys.map(k=>`- key "${k[0]}" → label "${k[1]}"${k[2]?`: ${k[2]}`:""}`).join("\n")}`;
  prompt = base + `
Tugas: tulis bagian "${secT}" dari Modul Ajar / Rencana Pembelajaran Mendalam. ${spec}
Tulis konkret, operasional, siap pakai di kelas; gunakan poin bernomor/berbutir dengan baris baru (\\n) di dalam "isi". Jangan memakai markdown (**, #).
Format JSON: {"fields":[{"key":"...","label":"...","isi":"..."}]}`;
  const res=await callAI(prompt, `AI menyusun bagian ${secT}…`);
  const f=res.fields||res; if(!Array.isArray(f)||!f.length) throw new Error("format jawaban tidak dikenali");
  m.bag[sec]=f.map(x=>{ const kd=(keys||[]).find(k=>k[0]===x.key); return {key:String(x.key||""),label:String(x.label||kd?.[1]||""),isi:String(x.isi||"").replace(/\*\*/g,"")}; });
  touch();
}
A.genMod = async sec => { try{ await genModSection(sec); render(); toast("Bagian modul selesai disusun","good"); }catch(e){ aiFail(e); render(); } };
A.genModAll = async () => { const p=P(); const m=p.modul.data[p.modul.cfg.tp]||{bag:{}}; const todo=MOD_SEC.filter(s=> s.id==="instrumen" ? !(m.instr||[]).length : !m.bag?.[s.id]); if(!todo.length) return toast("Semua bagian sudah ada");
  for(const s of todo){ try{ await genModSection(s.id); render(); }catch(e){ aiFail(e); return; } } toast("Penyusunan modul selesai","good"); };
D.modul = () => { const p=P(); const ids=p.atp.filter(r=>modDone(p.modul.data[r.id])).map(r=>r.id); if(!ids.length) return [{html:"<p>Belum ada modul ajar.</p>"}];
  const cur=p.modul.cfg.tp; const list = ids.includes(cur)?[cur]:ids;
  return list.map(id=>({html: modulDocHTML(p,id,false)+docSign()})); };

/* ================= 10. LKPD ================= */
const LKPD_JENIS=["Kelompok / Diskusi","Praktik / Pengamatan","Proyek Mini","Individu"];
const LKPD_F=[["judul","Judul"],["tujuan","Tujuan Kegiatan"],["petunjuk","Petunjuk Belajar"],["alat","Alat dan Bahan"],["langkah","Langkah Kegiatan"],["pertanyaan","Pertanyaan Diskusi / Tugas"],["refleksi","Refleksi Singkat Murid"],["penilaian","Pedoman Penilaian (untuk guru)"]];
V.lkpd = () => {
  const n=needATP(); if(n) return n; const p=P(); const c=p.lkpd.cfg; if(!c.tp||!tpRow(p,c.tp)) c.tp=p.atp[0].id;
  const d=p.lkpd.data[c.tp];
  return `<div class="card"><div class="card-h"><div><span class="tag ai">✦ 1 panggilan AI · dokumen pendukung opsional</span><h3 style="margin-top:6px">Lembar Kerja Peserta Didik</h3></div></div>
    <div class="row"><select class="in" style="flex:2;min-width:220px" data-b="P.lkpd.cfg.tp" data-rr>${p.atp.map(x=>`<option value="${x.id}" ${x.id===c.tp?"selected":""}>${p.lkpd.data[x.id]?"✓ ":""}${tpLabel(p,x.id)}: ${esc(x.materi)}</option>`).join("")}</select>
    <select class="in" style="flex:1;min-width:160px" data-b="P.lkpd.cfg.jenis">${LKPD_JENIS.map(j=>`<option ${c.jenis===j?"selected":""}>${j}</option>`).join("")}</select>
    <button class="btn ai" data-act="genLKPD">✦ ${d?"Buat Ulang":"Buat"} LKPD</button></div></div>
  ${d?`<div class="card"><div class="card-h"><div><h3>${esc(d.judul)}</h3><p>Jenis kegiatan: ${esc(d.jenis)}</p></div><div class="acts"><button class="btn ${UI.lkpdEdit?"pri":""}" data-act="lkpdEditT">${UI.lkpdEdit?"✓ Selesai":"✎ Edit"}</button><button class="btn danger" data-act="delLKPD">Hapus</button></div></div>
    ${UI.lkpdEdit? `<div class="grid">${LKPD_F.map(([k,l])=>field(l, k==="judul"?`<input class="in" data-b="P.lkpd.data.${c.tp}.${k}" value="${esc(d[k])}">`:`<textarea class="in" rows="${k==="langkah"||k==="pertanyaan"?6:3}" data-b="P.lkpd.data.${c.tp}.${k}">${esc(d[k])}</textarea>`)).join("")}</div>`
      : `<div class="doc">${lkpdDocHTML(p,c.tp)}</div>`}</div>`
   : `<div class="empty"><b>LKPD untuk TP ini belum dibuat</b>Pilih jenis kegiatan lalu klik "Buat LKPD".</div>`}`;
};
function lkpdDocHTML(p,id){ const d=p.lkpd.data[id], r=tpRow(p,id); if(!d) return "";
  return `<h1>LEMBAR KERJA PESERTA DIDIK (LKPD)</h1><h2>${esc(d.judul)}</h2><table><tr><td style="width:50%">Mata Pelajaran: ${esc(p.mapel)}<br>Kelas / Fase: ${esc(p.kelas)} / ${faseOf(p.kelas)}<br>Materi: ${esc(r.materi)}</td><td>Nama / Kelompok: ..................................<br>Anggota: ..................................<br>Hari, Tanggal: ..................................</td></tr></table>
  ${LKPD_F.slice(1).map(([k,l])=>{
    if(k==="pertanyaan") return `<h3>${l}</h3>${String(d[k]||"").split("\n").filter(x=>x.trim()).map(q=>`<p>${esc(q)}</p><p style="color:#888">${"…".repeat(95)}<br>${"…".repeat(95)}<br>${"…".repeat(95)}</p>`).join("")}`;
    if(k==="refleksi") return `<h3>${l}</h3><p class="pre">${nl2br(d[k])}</p><p style="color:#888">${"…".repeat(95)}<br>${"…".repeat(95)}</p><h3>Hasil Karya / Catatan Pengamatan</h3><table><tr><td style="height:170pt;vertical-align:top;color:#999"><i>Gambar, tempel, atau tuliskan hasil kerjamu di kotak ini.</i></td></tr></table>`;
    if(k==="penilaian") return `<h3>${l}</h3><p class="pre">${nl2br(d[k])}</p><table class="nob"><tr><td style="width:60%"></td><td class="c" style="border:1px solid #000">Nilai / Paraf Guru<br><br><br></td></tr></table>`;
    return `<h3>${l}</h3><p class="pre">${nl2br(d[k])}</p>`; }).join("")}`; }
A.lkpdEditT = () => { UI.lkpdEdit=!UI.lkpdEdit; render(); };
A.delLKPD = async () => { const p=P(); if(await ask("Hapus LKPD?","LKPD untuk TP ini akan dihapus.","Hapus",true)){ delete p.lkpd.data[p.lkpd.cfg.tp]; touch(); render(); } };
A.genLKPD = async () => { const p=P(), c=p.lkpd.cfg, r=tpRow(p,c.tp);
  const prompt=`${ctxPaket(p)}
TP: ${tpLabel(p,r.id)} — ${r.tp}. Materi: ${r.materi}. Jenis kegiatan LKPD: ${c.jenis}.
${p.modul.data[r.id]?.bag?.pengalaman?`Selaraskan dengan pengalaman belajar di modul: ${p.modul.data[r.id].bag.pengalaman.map(f=>f.isi).join(" ").slice(0,1200)}`:""}
Buat LKPD yang menarik, bahasa sesuai usia murid kelas ${p.kelas}, menerapkan pembelajaran mendalam (bermakna, berkesadaran, menggembirakan). Langkah dan pertanyaan bernomor, dipisah baris baru (\\n). Pertanyaan mencakup level memahami–mengaplikasi–menalar. Pedoman penilaian berisi aspek, skor, dan rumus nilai.
Format JSON: {"judul":"...","tujuan":"...","petunjuk":"...","alat":"...","langkah":"...","pertanyaan":"...","refleksi":"...","penilaian":"..."}`;
  try{ const d=await callAI(prompt,"AI menyusun LKPD…"); if(!d||!d.judul) throw new Error("format jawaban tidak dikenali"); const o={jenis:c.jenis}; LKPD_F.forEach(([k])=>o[k]=String(d[k]||"").replace(/\*\*/g,"")); p.lkpd.data[c.tp]=o; UI.lkpdEdit=false; touch(); render(); toast("LKPD selesai disusun","good"); }catch(e){ aiFail(e); } };
D.lkpd = () => { const p=P(); const id=p.lkpd.cfg.tp; const ids = p.lkpd.data[id]?[id]:Object.keys(p.lkpd.data); if(!ids.length) return [{html:"<p>Belum ada LKPD.</p>"}]; return ids.filter(i=>tpRow(p,i)).map(i=>({html:lkpdDocHTML(p,i)})); };

/* ================= 11. ASESMEN ================= */
V.asesmen = () => {
  const n=needATP(); if(n) return n; const p=P(); UI.asesSel=UI.asesSel.filter(id=>tpRow(p,id)); const made=p.atp.filter(r=>p.asesmen[r.id]);
  const cell=(id,k)=>`<textarea class="in sm" rows="3" data-b="P.asesmen.${id}.${k}">${esc(p.asesmen[id][k])}</textarea>`;
  return `<div class="card"><div class="card-h"><div><span class="tag ai">✦ 1 panggilan AI · maks. 4 TP per klik</span><h3 style="margin-top:6px">Pilih TP untuk Matriks Rencana Asesmen</h3></div><div class="acts"><button class="btn sm" data-act="asesPickEmpty">Pilih yang belum</button><button class="btn ai" data-act="genAses">✦ Buat Rencana Asesmen</button></div></div>
    ${tpPicker(UI.asesSel, r=>p.asesmen[r.id]?"Sudah dibuat":"", 4, "selAses")}</div>
  <div class="card"><div class="card-h"><div><h3>Matriks Rencana Asesmen (${made.length}/${p.atp.length} TP)</h3><p>Setiap sel dapat diedit langsung.</p></div></div>
    ${made.length?`<div class="tbl-w"><table class="tb"><thead><tr><th>TP</th><th>Asesmen Awal (Diagnostik)</th><th>Asesmen Formatif (as/for)</th><th>Asesmen Sumatif (of)</th><th>Waktu</th><th>Tindak Lanjut</th><th></th></tr></thead><tbody>
    ${made.map(r=>`<tr><td style="min-width:150px"><b>${tpLabel(p,r.id)}</b><br><span class="mini">${esc(r.materi)}</span></td><td style="min-width:180px">${cell(r.id,"diagnostik")}</td><td style="min-width:180px">${cell(r.id,"formatif")}</td><td style="min-width:180px">${cell(r.id,"sumatif")}</td><td style="min-width:120px">${cell(r.id,"waktu")}</td><td style="min-width:160px">${cell(r.id,"tindak")}</td><td><button class="btn sm icon danger" data-act="delAses" data-arg="${r.id}">✕</button></td></tr>`).join("")}
    </tbody></table></div>`:`<div class="empty"><b>Belum ada rencana asesmen</b>Pilih TP lalu klik "Buat Rencana Asesmen".</div>`}</div>`;
};
A.selAses = (id,el) => { UI.asesSel=toggleSel(UI.asesSel,id,el,4); render(); };
A.asesPickEmpty = () => { const p=P(); UI.asesSel=p.atp.filter(r=>!p.asesmen[r.id]).slice(0,4).map(r=>r.id); render(); };
A.delAses = id => { delete P().asesmen[id]; touch(); render(); };
A.genAses = async () => { const p=P(); if(!UI.asesSel.length) return toast("Pilih minimal satu TP","bad"); const tps=UI.asesSel.map(id=>tpRow(p,id));
  const prompt=`${ctxPaket(p)}
Susun matriks rencana asesmen untuk TP berikut:
${tps.map(r=>`- id "${r.id}" | ${tpLabel(p,r.id)} | ${r.materi} | ${r.tp} | ${r.jp} JP${p.kktp[r.id]?` | KKTP: ${p.kktp[r.id].kriteria.map(k=>k.indikator).join("; ")}`:""}`).join("\n")}
Untuk tiap TP isi: diagnostik (teknik + instrumen + contoh singkat), formatif (teknik + instrumen, assessment as & for learning), sumatif (teknik + bentuk instrumen), waktu (kapan dilaksanakan, mis. awal pertemuan 1 / akhir lingkup materi), tindak (tindak lanjut: remedial & pengayaan). Ringkas (≤ 45 kata per sel), pisahkan poin dengan \\n.
Format JSON: {"items":[{"id":"<id TP>","diagnostik":"...","formatif":"...","sumatif":"...","waktu":"...","tindak":"..."}]}`;
  try{ const r=await callAI(prompt,"AI menyusun rencana asesmen…"); const items=r.items||r; let n=0;
    (Array.isArray(items)?items:[]).forEach((it,ix)=>{ const id=tpRow(p,it.id)?it.id:tps[ix]?.id; if(!id) return; p.asesmen[id]={diagnostik:it.diagnostik||"",formatif:it.formatif||"",sumatif:it.sumatif||"",waktu:it.waktu||"",tindak:it.tindak||it.tindakLanjut||""}; n++; });
    if(!n) throw new Error("format jawaban tidak dikenali"); UI.asesSel=[]; touch(); render(); toast(`Rencana asesmen dibuat untuk ${n} TP`,"good"); }catch(e){ aiFail(e); } };
D.asesmen = () => { const p=P(); const made=p.atp.filter(r=>p.asesmen[r.id]);
  return [{landscape:true, html:`<h1>Rencana Asesmen</h1><h2>${esc(p.mapel)} — Kelas ${esc(p.kelas)}</h2>${docIdent(p)}<table class="small"><tr><th>TP</th><th>Asesmen Awal (Diagnostik)</th><th>Asesmen Formatif</th><th>Asesmen Sumatif</th><th>Waktu</th><th>Tindak Lanjut</th></tr>${made.map(r=>{ const a=p.asesmen[r.id]; return `<tr><td><b>${tpLabel(p,r.id)}</b><br>${esc(r.materi)}</td><td>${nl2br(a.diagnostik)}</td><td>${nl2br(a.formatif)}</td><td>${nl2br(a.sumatif)}</td><td>${nl2br(a.waktu)}</td><td>${nl2br(a.tindak)}</td></tr>`; }).join("")}</table>${docSign()}`}]; };

/* ================= 13. JURNAL ================= */
V.jurnal = () => {
  const n=needATP(); if(n) return n; const p=P();
  if(!p.promes) return `<div class="empty"><b>Program Semester belum disebar</b>Jurnal dibentuk dari Promes.<br><br><button class="btn pri" data-act="go" data-arg="promes">Ke Langkah 7</button></div>`;
  const sem=p.semester; const all=p.promes.sem[sem].rows; const td=today();
  const months=[...new Set(all.map(r=>r.date.slice(0,7)))]; if(UI.jurMonth && !months.includes(UI.jurMonth)) UI.jurMonth="";
  const rows=all.filter(r=>!UI.jurMonth || r.date.slice(0,7)===UI.jurMonth);
  const J=r=>p.jurnal[jKey(p,r.date)]||{};
  const filled=rows.filter(r=>J(r).status==="Terlaksana").length, tidak=rows.filter(r=>J(r).status==="Tidak terlaksana").length;
  const lewat=rows.filter(r=>r.date<=td).length;
  const per = UI.jurMonth? `${BULAN[+UI.jurMonth.slice(5)-1]} ${UI.jurMonth.slice(0,4)}` : `Semester ${sem}`;
  return `${rombelBar(p)}<div class="stats"><div class="stat"><small>Pertemuan · ${per}</small><b>${rows.length}</b><span>${lewat} sudah lewat per hari ini</span></div><div class="stat good"><small>Terlaksana</small><b>${filled}</b><span>${rows.length?Math.round(filled/rows.length*100):0}% dari rencana</span></div><div class="stat ${tidak?"bad":""}"><small>Tidak terlaksana</small><b>${tidak}</b><span>perlu dijadwalkan ulang</span></div></div>
  <div class="card"><div class="card-h"><div><h3>Jurnal Mengajar — ${per}${rombels(p).length>1?" · "+esc(activeRombel(p)):""}</h3><p>Tanggal, JP, dan rencana otomatis dari Promes. Kehadiran H/S/I/A berwarna oranye = otomatis dari Absensi Murid.</p></div>
    <div class="acts">${semsOf(P()).map(s=>`<button class="btn sm ${s===sem?"pri":""}" data-act="setSem" data-arg="${s}">${s}</button>`).join("")}<button class="btn sm" data-act="jurToday">Hari ini</button><button class="btn sm gold" data-act="jurBlank" title="Jurnal dengan kolom kosong untuk diisi tangan">🖨 Jurnal kosong</button></div></div>
  <div class="row" style="margin-bottom:12px"><span class="mini"><b>Tampilkan & unduh:</b></span><button class="btn sm ${!UI.jurMonth?"pri":""}" data-act="jurMonth" data-arg="">1 Semester</button>${months.map(m=>`<button class="btn sm ${UI.jurMonth===m?"pri":""}" data-act="jurMonth" data-arg="${m}">${BLN3[+m.slice(5)-1]}</button>`).join("")}</div>
  <div class="tbl-w" style="max-height:620px"><table class="tb"><thead><tr><th class="c">Pert.</th><th>Hari, Tanggal</th><th>Rencana (Promes)</th><th style="min-width:200px">Realisasi Kegiatan</th><th class="c">H</th><th class="c">S</th><th class="c">I</th><th class="c">A</th><th>Status</th><th style="min-width:150px">Catatan Kejadian</th><th style="min-width:150px">Tindak Lanjut</th></tr></thead><tbody>
  ${rows.map(r=>{ const i=all.indexOf(r); const j=J(r); const b=`P.jurnal.${jKey(p,r.date)}`; const ac=absCount(p,r.date); return `<tr id="jr-${r.date}" style="${r.date===td?"outline:2px solid var(--gold)":""}"><td class="c">${i+1}</td><td style="white-space:nowrap">${fmtHari(r.date)}<br><span class="mini">${r.jp} JP</span></td><td class="mini" style="min-width:170px">${r.ket?"✏️ ":""}${esc(promesLabel(p,r))}</td><td><textarea class="in sm" rows="2" data-b="${b}.real">${esc(j.real||"")}</textarea></td>${["h","s","i","a"].map(k=> ac ? `<td class="c" title="Otomatis dari Absensi Murid"><b style="color:var(--teal)">${ac[k.toUpperCase()]}</b></td>` : `<td><input class="in sm" style="width:46px;text-align:center" type="number" min="0" data-b="${b}.${k}" data-num value="${esc(j[k]??"")}"></td>`).join("")}<td><select class="in sm" data-b="${b}.status" data-rr><option value="">—</option>${["Terlaksana","Tidak terlaksana","Diganti/ditukar"].map(s=>`<option ${j.status===s?"selected":""}>${s}</option>`).join("")}</select></td><td><textarea class="in sm" rows="2" data-b="${b}.cat">${esc(j.cat||"")}</textarea></td><td><textarea class="in sm" rows="2" data-b="${b}.tl" placeholder="mis. remedial, panggil ortu">${esc(j.tl||"")}</textarea></td></tr>`; }).join("")}
  </tbody></table></div></div>`;
};
A.jurMonth = m => { UI.jurMonth=m; render(); };
A.jurToday = () => { const p=P(); UI.jurMonth=""; render(); const rows=p.promes.sem[p.semester].rows; const td=today(); const r=rows.find(x=>x.date>=td)||rows[rows.length-1]; const el=r&&document.getElementById("jr-"+r.date); if(el) el.scrollIntoView({block:"center",behavior:"smooth"}); };
function jurnalDoc(p, blank){
  const sem=p.semester; const rows=p.promes.sem[sem].rows.filter(r=>!UI.jurMonth || r.date.slice(0,7)===UI.jurMonth); const all=p.promes.sem[sem].rows;
  const per = UI.jurMonth? `Bulan ${BULAN[+UI.jurMonth.slice(5)-1]} ${UI.jurMonth.slice(0,4)}` : `Semester ${sem}`;
  return {landscape:true, html:`<h1>Jurnal Mengajar Guru</h1><h2>${per} — Tahun Ajaran ${esc(S.profil.tahun)}</h2>${docIdent(p, rombels(p).length>1?[["Rombel",activeRombel(p)]]:[])}<table class="small"><tr><th>No</th><th>Hari, Tanggal</th><th>JP</th><th>Rencana Pembelajaran</th><th>Realisasi Kegiatan</th><th>H</th><th>S</th><th>I</th><th>A</th><th>Status</th><th>Catatan Kejadian</th><th>Tindak Lanjut</th><th>Paraf</th></tr>${rows.map(r=>{ const j=blank?{}:(p.jurnal[jKey(p,r.date)]||{}); const ac=blank?null:absCount(p,r.date); return `<tr><td class="c">${all.indexOf(r)+1}</td><td>${fmtHari(r.date)}</td><td class="c">${r.jp}</td><td>${esc(promesLabel(p,r))}</td><td>${blank?"<br><br>":nl2br(j.real||"")}</td>${["h","s","i","a"].map(k=>`<td class="c">${ac?ac[k.toUpperCase()]:(j[k]??"")}</td>`).join("")}<td>${esc(j.status||"")}</td><td>${nl2br(j.cat||"")}</td><td>${nl2br(j.tl||"")}</td><td></td></tr>`; }).join("")}</table>${docSign()}`};
}
A.jurBlank = () => { const p=P(); downloadWord(`Jurnal Mengajar Kosong - ${p.mapel} Kelas ${p.kelas}${rombels(p).length>1?" "+activeRombel(p):""}`, [jurnalDoc(p,true)]); };
D.jurnal = () => { const p=P(); if(!p.promes) return [{html:"<p>Promes belum disebar.</p>"}]; return [jurnalDoc(p,false)]; };
/* =====================================================================
   12. ANALISIS BUTIR SOAL — seluruh statistik dihitung kode
   ===================================================================== */
const mean = a => a.length? sum(a)/a.length : 0;
const pvar = a => { const m=mean(a); return a.length? sum(a.map(x=>(x-m)**2))/a.length : 0; };
function pearson(x,y){ const mx=mean(x), my=mean(y); let sxy=0,sx=0,sy=0; for(let i=0;i<x.length;i++){ const dx=x[i]-mx, dy=y[i]-my; sxy+=dx*dy; sx+=dx*dx; sy+=dy*dy; } return (sx===0||sy===0)? null : sxy/Math.sqrt(sx*sy); }
function lgamma(x){ const c=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7]; if(x<0.5) return Math.log(Math.PI/Math.sin(Math.PI*x))-lgamma(1-x); x-=1; let a=c[0]; const t=x+7.5; for(let i=1;i<9;i++) a+=c[i]/(x+i); return 0.5*Math.log(2*Math.PI)+(x+0.5)*Math.log(t)-t+Math.log(a); }
function betacf(a,b,x){ const FP=1e-300; let qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap; if(Math.abs(d)<FP)d=FP; d=1/d; let h=d; for(let m=1;m<=300;m++){ const m2=2*m; let aa=m*(b-m)*x/((qam+m2)*(a+m2)); d=1+aa*d; if(Math.abs(d)<FP)d=FP; c=1+aa/c; if(Math.abs(c)<FP)c=FP; d=1/d; h*=d*c; aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2)); d=1+aa*d; if(Math.abs(d)<FP)d=FP; c=1+aa/c; if(Math.abs(c)<FP)c=FP; d=1/d; const del=d*c; h*=del; if(Math.abs(del-1)<3e-12) break; } return h; }
function ibeta(x,a,b){ if(x<=0) return 0; if(x>=1) return 1; const bt=Math.exp(lgamma(a+b)-lgamma(a)-lgamma(b)+a*Math.log(x)+b*Math.log(1-x)); return x<(a+1)/(a+b+2)? bt*betacf(a,b,x)/a : 1-bt*betacf(b,a,1-x)/b; }
function tcdf(t,df){ const p=0.5*ibeta(df/(df+t*t),df/2,0.5); return t>0?1-p:p; }
function tinv(p,df){ let lo=0,hi=200; for(let i=0;i<120;i++){ const m=(lo+hi)/2; if(tcdf(m,df)<p) lo=m; else hi=m; } return (lo+hi)/2; }
function rTable(n){ const df=n-2; if(df<1) return 1; const t=tinv(0.975,df); return t/Math.sqrt(df+t*t); }
const OPS = n => "ABCDE".slice(0,n).split("");
const katP = P => P<0.30?"Sukar":P<=0.70?"Sedang":"Mudah";
const katDP = d => d<0?"Negatif":d<0.20?"Jelek":d<0.40?"Cukup":d<0.70?"Baik":"Baik sekali";
const katRel = r => r>=0.90?"Sangat tinggi":r>=0.70?"Tinggi":r>=0.50?"Sedang":r>=0.30?"Rendah":"Sangat rendah";

function anaCompute(a){
  const k=a.butir.length, n=a.siswa.length; if(!k||n<3) return null;
  const opsi=+a.opsi||4;
  const maxI=a.butir.map(b=>b.bentuk==="PG"?1:Math.max(1,+b.maks||1)); const maxT=sum(maxI);
  const raw=a.siswa.map(s=>a.butir.map((b,j)=>String(s.jaw[j]??"").trim().toUpperCase()));
  const sc=raw.map(r=>a.butir.map((b,j)=> b.bentuk==="PG" ? (r[j]&&r[j]===String(b.kunci).toUpperCase()?1:0) : Math.max(0,Math.min(maxI[j],num(r[j])))));
  const tot=sc.map(r=>sum(r)); const nilai=tot.map(t=>t/maxT*100);
  const ord=tot.map((t,i)=>i).sort((x,y)=>tot[y]-tot[x]); const g=n>=30?Math.max(1,Math.round(n*0.27)):Math.floor(n/2); const up=ord.slice(0,g), lo=ord.slice(n-g);
  const rt=rTable(n);
  const items=a.butir.map((b,j)=>{
    const col=sc.map(r=>r[j]); const P=mean(col)/maxI[j]; const DP=(mean(up.map(i=>col[i]))-mean(lo.map(i=>col[i])))/maxI[j]; const r=pearson(col,tot);
    const valid = r==null? null : r>=rt;
    let dist=null, nonF=[];
    if(b.bentuk==="PG"){ dist=OPS(opsi).map(o=>{ const c=raw.filter(x=>x[j]===o).length; const key=o===String(b.kunci).toUpperCase(); const f=key||c/n>=0.05; if(!f) nonF.push(o); return {o,c,key,f}; }); }
    const al=[]; let kep;
    if(DP<0) al.push(`daya pembeda negatif (${fx(DP)})`); else if(DP<0.20) al.push(`daya pembeda rendah (${fx(DP)})`);
    if(valid===false) al.push(`tidak valid (r = ${fx(r)} < r tabel ${fx(rt)})`); if(r==null) al.push("semua murid mendapat skor sama, validitas tidak dapat dihitung");
    if(P<0.15) al.push(`terlalu sukar (P = ${fx(P)})`); if(P>0.90) al.push(`terlalu mudah (P = ${fx(P)})`);
    if(nonF.length) al.push(`pengecoh ${nonF.join(", ")} tidak berfungsi (dipilih < 5% murid)`);
    if(DP<0 || (DP<0.20 && valid===false)) kep="Ditolak/Diganti";
    else if(DP<0.20 || valid===false || P<0.15 || P>0.90) kep="Direvisi";
    else if(nonF.length) kep="Diterima + perbaiki pengecoh";
    else kep="Diterima";
    if(!al.length) al.push("memenuhi kriteria tingkat kesukaran, daya pembeda, dan validitas");
    return {j,b,P,DP,r,valid,dist,kep,alasan:al.join("; ")};
  });
  const varI=a.butir.map((b,j)=>pvar(sc.map(r=>r[j]))); const vt=pvar(tot); const rel = k>1&&vt>0 ? k/(k-1)*(1-sum(varI)/vt) : 0;
  const allPG=a.butir.every(b=>b.bentuk==="PG");
  const batas=+a.batas||70;
  // capaian per TP (butir dikelompokkan menurut TP yang dipilih; jika kosong menurut teks materi)
  const gk=b=> b.tp ? b.tp : (b.materi ? "m:"+b.materi : "umum");
  const groups=[]; a.butir.forEach(b=>{ const k=gk(b); if(!groups.some(g=>g.key===k)) groups.push({key:k}); });
  groups.forEach(g=>{ g.idx=a.butir.map((b,j)=>gk(b)===g.key?j:-1).filter(j=>j>=0); g.max=sum(g.idx.map(j=>maxI[j])); });
  const murid=a.siswa.map((s,i)=>{ const cap={}; groups.forEach(g=>{ cap[g.key]= g.max? sum(g.idx.map(j=>sc[i][j]))/g.max*100 : 0; }); return {i, nama:s.nama, skor:tot[i], nilai:nilai[i], cap, status: nilai[i]<batas?"Remedial":nilai[i]>=86?"Pengayaan":"Tuntas"}; });
  const cnt=k=>items.filter(x=>x.kep===k).length;
  return {n,k,maxT,items,rel,relName:allPG?"KR-20":"Cronbach α",rt,g,murid,groups,batas,
    rata:mean(nilai), max:Math.max(...nilai), min:Math.min(...nilai), lulus:murid.filter(m=>m.status!=="Remedial").length,
    kep:{terima:cnt("Diterima"),pengecoh:cnt("Diterima + perbaiki pengecoh"),revisi:cnt("Direvisi"),tolak:cnt("Ditolak/Diganti")},
    kes:{sukar:items.filter(x=>katP(x.P)==="Sukar").length,sedang:items.filter(x=>katP(x.P)==="Sedang").length,mudah:items.filter(x=>katP(x.P)==="Mudah").length}};
}

V.analisis = () => {
  const n=needPaket(); if(n) return n; const p=P(); linkAna(p);
  return anaSetsCard(p) + (UI.anaView==="rapor" ? raporGabView(p) : anaSetView(p));
};
/* ---------- daftar asesmen ---------- */
function anaSetsCard(p){
  const view=UI.anaView||"set";
  return `<div class="card"><div class="card-h"><div><h3>Daftar Asesmen (${p.anaSets.length})</h3><p>Buat beberapa asesmen (formatif, sumatif lingkup materi, ASTS, ASAS, tugas/proyek). Nilai rapor digabung dengan bobot.</p></div>
    <div class="acts"><button class="btn pri" data-act="anaNew">＋ Asesmen Baru</button></div></div>
    <div class="tbl-w"><table class="tb"><thead><tr><th></th><th style="min-width:180px">Nama Asesmen</th><th>Jenis</th><th>Tanggal</th><th class="c" title="Angka relatif. 0 = tidak dihitung ke rapor">Bobot Rapor</th><th class="c">Butir</th><th class="c">Murid</th><th class="c">Rata-rata</th><th></th></tr></thead><tbody>
    ${p.anaSets.map((s,i)=>{ const R=anaCompute(s); const on=s.id===p.anaAktif; return `<tr style="${on&&view==="set"?"background:var(--teal-2)":""}"><td><button class="btn sm ${on&&view==="set"?"pri":""}" data-act="anaOpen" data-arg="${s.id}">${on&&view==="set"?"● Dibuka":"Buka"}</button></td><td><input class="in sm" data-b="P.anaSets.${i}.nama" value="${esc(s.nama)}"></td><td><select class="in sm" data-b="P.anaSets.${i}.jenis" data-rr>${JENIS_ASES.map(j=>`<option ${s.jenis===j?"selected":""}>${j}</option>`).join("")}</select></td><td><input class="in sm" type="date" data-b="P.anaSets.${i}.tgl" value="${esc(s.tgl||"")}"></td><td class="c"><input class="in sm num" type="number" min="0" step="0.5" data-b="P.anaSets.${i}.bobot" data-num data-rr-blur value="${s.bobot}"></td><td class="c">${s.butir.length}</td><td class="c">${s.siswa.length}</td><td class="c">${R?fx(R.rata,1):"–"}</td><td style="white-space:nowrap"><button class="btn sm" title="Asesmen baru dengan butir, kunci & TP yang sama (murid kosong) — mis. untuk tes remedial" data-act="anaDupStruct" data-arg="${s.id}">⧉ Salin struktur</button>${p.anaSets.length>1?`<button class="btn sm icon danger" data-act="anaDel" data-arg="${s.id}" title="Hapus asesmen">✕</button>`:""}</td></tr>`; }).join("")}
    </tbody></table></div>
    <p class="mini" style="margin:8px 0 12px">Bobot = angka relatif (mis. Sumatif Lingkup Materi 2, ASTS 1, ASAS 1). Isi <b>0</b> agar asesmen (mis. formatif) tidak dihitung ke nilai rapor. Tugas/proyek cukup dibuat 1 butir uraian skor maks 100.</p>
    <div class="row"><button class="btn ${view==="set"?"pri":""}" data-act="anaView" data-arg="set">📊 Analisis: ${esc(p.analisis.nama)}</button><button class="btn ${view==="rapor"?"pri":""}" data-act="anaView" data-arg="rapor">🧾 Nilai Rapor Gabungan</button></div></div>`;
}
A.anaView = v => { UI.anaView=v; render(); };
A.anaOpen = id => { const p=P(); p.anaAktif=id; linkAna(p); UI.anaView="set"; touch(); render(); };
A.anaNew = () => { const p=P(); const s=anaDefaults({},p.anaSets.length+1); s.batas=p.analisis.batas||70; s.jenis="Sumatif Lingkup Materi"; p.anaSets.push(s); p.anaAktif=s.id; linkAna(p); UI.anaView="set"; touch(); render(); toast(`${s.nama} dibuat — atur butir & isi jawaban murid`,"good"); };
A.anaDupStruct = id => { const p=P(); const src=p.anaSets.find(s=>s.id===id); const s=anaDefaults(clone({nPG:src.nPG,nUr:src.nUr,batas:src.batas,opsi:src.opsi,butir:src.butir,jenis:src.jenis,bobot:0}),p.anaSets.length+1); s.id=uid(); s.nama=src.nama+" (salinan)"; s.siswa=[]; p.anaSets.push(s); p.anaAktif=s.id; linkAna(p); UI.anaView="set"; touch(); render(); toast("Struktur butir disalin. Bobot diset 0 — ubah bila ingin ikut rapor.","good"); };
A.anaDel = async id => { const p=P(); const s=p.anaSets.find(x=>x.id===id); if(!await ask("Hapus asesmen?",`<b>${esc(s.nama)}</b> beserta seluruh butir & jawaban murid akan dihapus.`,"Hapus",true)) return; p.anaSets=p.anaSets.filter(x=>x.id!==id); linkAna(p); touch(); render(); };

/* ---------- rapor gabungan ---------- */
const normNama = n => String(n||"").trim().toLowerCase().replace(/\s+/g," ");
const keyNama = n => normNama(n).replace(/[^a-z0-9]+/g,"_") || "x";
function raporGab(p){
  const sets=p.anaSets.map(s=>({s,R:anaCompute(s)})).filter(x=>x.R); if(!sets.length) return null;
  const batas=+p.raporBatas||+p.analisis.batas||70;
  const allZero=sets.every(x=>!(+x.s.bobot>0)); const W=x=> allZero?1:(+x.s.bobot||0);
  const names=[]; sets.forEach(x=>x.R.murid.forEach(m=>{ if(!names.some(z=>normNama(z)===normNama(m.nama))) names.push(m.nama); }));
  const keys=[]; sets.forEach(x=>{ if(W(x)>0) x.R.groups.forEach(g=>{ if(!keys.includes(g.key)) keys.push(g.key); }); });
  const murid=names.map((nama,i)=>{
    const per=sets.map(x=>{ const m=x.R.murid.find(mm=>normNama(mm.nama)===normNama(nama)); return m?{m,w:W(x),set:x}:null; });
    const take=per.filter(t=>t&&t.w>0); const ws=sum(take.map(t=>t.w)); const nilai= ws? sum(take.map(t=>t.w*t.m.nilai))/ws : 0;
    const cap={}; keys.forEach(k=>{ const tk=take.filter(t=>t.set.R.groups.some(g=>g.key===k)); const w=sum(tk.map(t=>t.w)); if(w) cap[k]=sum(tk.map(t=>t.w*t.m.cap[k]))/w; });
    const missing=sets.filter((x,j)=>W(x)>0&&!per[j]).map(x=>x.s.nama);
    return {i,nama,nilai,cap,per,missing,key:keyNama(nama)};
  });
  const groups=keys.filter(k=>murid.some(m=>m.cap[k]!=null)).map(k=>({key:k}));
  murid.forEach(m=>groups.forEach(g=>{ if(m.cap[g.key]==null) m.cap[g.key]=undefined; }));
  return {sets,batas,groups,murid,W,allZero};
}
const gabCaps = (G,m) => G.groups.filter(g=>m.cap[g.key]!=null);
function descGab(p,G,m){ const Gm={groups:gabCaps(G,m),batas:G.batas}; return descRapor(p,Gm,m); }
function tlGab(p,G,m){ const Gm={groups:gabCaps(G,m),batas:G.batas}; return tlRapor(p,Gm,m); }
const deskGab = (p,G,m) => (p.raporDesk||{})[m.key] || descGab(p,G,m);
function raporGabView(p){
  const G=raporGab(p);
  if(!G) return `<div class="empty"><b>Belum ada asesmen yang lengkap</b>Isi butir dan jawaban murid minimal pada satu asesmen.</div>`;
  const used=G.sets.filter(x=>G.W(x)>0); const tw=sum(used.map(x=>G.W(x)));
  return `<div class="card"><div class="card-h"><div><span class="tag code">⚙ Tanpa AI</span><h3 style="margin-top:6px">Nilai Rapor Gabungan</h3><p>Nilai akhir = rata-rata berbobot dari ${used.length} asesmen: ${used.map(x=>`${esc(x.s.nama)} (${Math.round(G.W(x)/tw*100)}%)`).join(" · ")}${G.allZero?" — semua bobot 0, jadi dihitung rata-rata biasa":""}.</p></div>
    <div class="acts"><span class="mini">Batas ketercapaian</span><input class="in sm num" type="number" min="0" max="100" data-b="P.raporBatas" data-num data-rr-blur value="${esc(p.raporBatas||G.batas)}"><button class="btn sm" data-act="gabCopy">⧉ Salin ke Excel / e-Rapor</button><button class="btn sm" data-act="gabWord">⬇ Word Rapor</button>${Object.keys(p.raporDesk||{}).some(k=>p.raporDesk[k])?'<button class="btn sm" data-act="gabResetAll">↺ Deskripsi otomatis semua</button>':""}</div></div>
  <div class="stats"><div class="stat"><small>Murid</small><b>${G.murid.length}</b><span>gabungan dari semua asesmen</span></div><div class="stat teal"><small>Rata-rata nilai rapor</small><b>${fx(mean(G.murid.map(m=>m.nilai)),1)}</b></div><div class="stat warn"><small>Perlu remedial</small><b>${G.murid.filter(m=>gabCaps(G,m).some(g=>m.cap[g.key]<G.batas)).length}</b><span>ada TP di bawah ${G.batas}</span></div><div class="stat ${G.murid.some(m=>m.missing.length)?"bad":"good"}"><small>Belum lengkap</small><b>${G.murid.filter(m=>m.missing.length).length}</b><span>murid belum ikut sebagian asesmen</span></div></div>
  <div class="tbl-w" style="max-height:620px"><table class="tb"><thead><tr><th class="c">No</th><th>Murid</th>${G.sets.map(x=>`<th class="c" title="${esc(x.s.jenis)}${G.W(x)>0?"":" — tidak dihitung"}">${esc(x.s.nama.slice(0,14))}${G.W(x)>0?"":" ⊘"}</th>`).join("")}<th class="c">Nilai Rapor</th>${G.groups.map(g=>`<th class="c" title="${esc(grpName(p,g.key,true))}">${esc(grpShort(p,g.key))}</th>`).join("")}<th style="min-width:280px">Deskripsi Capaian</th><th style="min-width:140px">Tindak Lanjut</th></tr></thead><tbody>
  ${G.murid.map(m=>{ const ov=(p.raporDesk||{})[m.key]; return `<tr><td class="c">${m.i+1}</td><td style="white-space:nowrap">${esc(m.nama)}${m.missing.length?`<br><span class="badge bad" title="Belum ikut: ${esc(m.missing.join(", "))}">belum ikut ${m.missing.length}</span>`:""}</td>${m.per.map((t,j)=>`<td class="c" style="${G.W(G.sets[j])>0?"":"color:var(--faint)"}">${t?Math.round(t.m.nilai):"–"}</td>`).join("")}<td class="c"><b style="font-size:15px">${Math.round(m.nilai)}</b></td>${G.groups.map(g=>{ const v=m.cap[g.key]; return v==null?`<td class="c" style="color:var(--faint)">–</td>`:`<td class="c" style="${v<G.batas?"background:var(--rust-2);color:var(--rust);font-weight:700":""}">${Math.round(v)}</td>`; }).join("")}<td><div class="row" style="flex-wrap:nowrap;align-items:flex-start">${ov?'<span title="Diedit manual">✏️</span>':""}<textarea class="in sm" rows="3" data-b="P.raporDesk.${m.key}" data-rr-blur placeholder="${esc(descGab(p,G,m))}" style="${ov?"border-color:#FB923C":""}">${esc(ov||"")}</textarea>${ov?`<button class="btn sm" data-act="gabReset" data-arg="${m.key}" title="Kembalikan deskripsi otomatis">↺</button>`:""}</div></td><td class="mini">${esc(tlGab(p,G,m))}</td></tr>`; }).join("")}
  </tbody></table></div>
  <p class="mini" style="margin-top:8px">Murid dicocokkan berdasarkan nama di setiap asesmen — gunakan nama yang sama (paling mudah lewat tombol "Ambil nama dari Daftar Murid"). Capaian per TP digabung berbobot dari asesmen yang mengukur TP tersebut. ⊘ = bobot 0, tidak dihitung.</p></div>`;
}
A.gabReset = k => { delete P().raporDesk[k]; touch(); render(); };
A.gabResetAll = async () => { if(!await ask("Kembalikan deskripsi otomatis?","Semua deskripsi rapor gabungan yang diedit manual akan diganti teks otomatis.","Kembalikan")) return; P().raporDesk={}; touch(); render(); };
A.gabCopy = async () => { const p=P(), G=raporGab(p); if(!G) return; const head=["No","Nama Murid",...G.sets.map(x=>x.s.nama),"Nilai Rapor","Capaian Kompetensi (Deskripsi)","Tindak Lanjut"]; const rows=G.murid.map(m=>[m.i+1,m.nama,...m.per.map(t=>t?Math.round(t.m.nilai):""),Math.round(m.nilai),deskGab(p,G,m),tlGab(p,G,m)]);
  const ok=await copyHTML(`<table>${[head,...rows].map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`, [head,...rows].map(r=>r.join("\t")).join("\n")); toast(ok?"Tersalin! Tempel di Excel / templat e-Rapor.":"Browser menolak akses salin.", ok?"good":"bad"); };
function raporGabDoc(p,G){ const used=G.sets.filter(x=>G.W(x)>0); const tw=sum(used.map(x=>G.W(x)));
  return {landscape:true, html:`<h1>Daftar Nilai Rapor & Deskripsi Capaian</h1><h2>${esc(p.mapel)} — Kelas ${esc(p.kelas)}${rombels(p).length>1?" "+esc(activeRombel(p)):""} — Semester ${esc(p.semester)}</h2>${docIdent(p,[["Batas Ketercapaian",G.batas],["Komponen Nilai",used.map(x=>`${x.s.nama} (${Math.round(G.W(x)/tw*100)}%)`).join("; ")]])}
  <table class="small"><tr><th>No</th><th>Nama Murid</th>${G.sets.map(x=>`<th>${esc(x.s.nama)}</th>`).join("")}<th>Nilai Rapor</th>${G.groups.map(g=>`<th>${esc(grpShort(p,g.key))}</th>`).join("")}<th>Capaian Kompetensi</th><th>Tindak Lanjut</th></tr>${G.murid.map(m=>`<tr><td class="c">${m.i+1}</td><td>${esc(m.nama)}</td>${m.per.map(t=>`<td class="c">${t?Math.round(t.m.nilai):"-"}</td>`).join("")}<td class="c"><b>${Math.round(m.nilai)}</b></td>${G.groups.map(g=>`<td class="c">${m.cap[g.key]==null?"-":Math.round(m.cap[g.key])}</td>`).join("")}<td>${esc(deskGab(p,G,m))}</td><td>${esc(tlGab(p,G,m))}</td></tr>`).join("")}</table>
  ${G.groups.some(g=>g.key!=="umum")?`<p><b>Keterangan kolom TP:</b> ${G.groups.map(g=>`${esc(grpShort(p,g.key))} = ${esc(grpName(p,g.key,true))}`).join("; ")}.</p>`:""}${docSign()}`}; }
A.gabWord = () => { const p=P(), G=raporGab(p); if(!G) return; downloadWord(`Nilai Rapor Gabungan - ${p.mapel} Kelas ${p.kelas}`, [raporGabDoc(p,G)]); };

/* ---------- analisis satu asesmen ---------- */
function anaSetView(p){
  const a=p.analisis; if(!a.opsi) a.opsi=4;
  const R=anaCompute(a);
  const tpOpts=p.atp.map(r=>`<option value="${esc(r.materi)}">`).join("");
  return `<div class="card"><div class="card-h"><div><span class="tag code">⚙ Seluruh angka dihitung kode, bukan AI</span><h3 style="margin-top:6px">A. Daftar Butir, Kunci & Skor</h3><p>Untuk soal buatan sendiri, isi kunci PG dan skor maksimal uraian.</p></div></div>
    <div class="row">${field("Jumlah PG",`<input class="in num" type="number" min="0" max="80" data-b="P.analisis.nPG" data-num value="${a.nPG}">`)}${field("Jumlah Uraian",`<input class="in num" type="number" min="0" max="30" data-b="P.analisis.nUr" data-num value="${a.nUr}">`)}${field("Opsi PG",`<select class="in" data-b="P.analisis.opsi" data-num data-rr><option value="4" ${a.opsi==4?"selected":""}>4 (A–D)</option><option value="5" ${a.opsi==5?"selected":""}>5 (A–E)</option></select>`)}${field("Batas Ketuntasan",`<input class="in num" type="number" data-b="P.analisis.batas" data-num data-rr-blur value="${a.batas}">`)}
    <div class="f"><label>&nbsp;</label><button class="btn pri" data-act="anaMake">Buat / Sesuaikan Baris Butir</button></div></div>
    ${a.butir.length?`<div class="tbl-w" style="max-height:340px;margin-top:12px"><table class="tb"><thead><tr><th class="c">No</th><th>Bentuk</th><th>Kunci / Skor Maks</th><th style="width:55%">TP yang diukur ${P().atp.length?"":"/ materi"}</th></tr></thead><tbody>
    ${a.butir.map((b,j)=>`<tr><td class="c"><b>${j+1}</b></td><td><select class="in sm" data-b="P.analisis.butir.${j}.bentuk" data-rr><option ${b.bentuk==="PG"?"selected":""} value="PG">Pilihan Ganda</option><option ${b.bentuk==="Uraian"?"selected":""}>Uraian</option></select></td><td>${b.bentuk==="PG"?`<select class="in sm" data-b="P.analisis.butir.${j}.kunci">${OPS(a.opsi).map(o=>`<option ${b.kunci===o?"selected":""}>${o}</option>`).join("")}</select>`:`<input class="in sm num" type="number" min="1" data-b="P.analisis.butir.${j}.maks" data-num value="${b.maks||4}"> <span class="mini">skor maks</span>`}</td><td>${p.atp.length?`<select class="in sm" data-b="P.analisis.butir.${j}.tp"><option value="">— pilih TP (untuk capaian per TP di rapor) —</option>${p.atp.map(r=>`<option value="${r.id}" ${b.tp===r.id?"selected":""}>${esc(tpShort(p,r))}</option>`).join("")}</select>`:`<input class="in sm" list="anaTP" data-b="P.analisis.butir.${j}.materi" value="${esc(b.materi||"")}" placeholder="materi">`}</td></tr>`).join("")}
    </tbody></table></div><datalist id="anaTP">${tpOpts}</datalist>`:""}
  </div>
  <div class="card"><div class="card-h"><div><h3>B. Data Jawaban Murid</h3><p>Satu baris = satu murid. Kolom pertama nama/nomor absen, lalu jawaban butir 1, 2, 3 … (PG huruf, uraian angka skor).<br>Tempel langsung dari Excel (pisah tab), atau format ringkas <span class="kbd">Siswa 01;ACBDA3</span> (satu karakter per butir — skor uraian ≥10 atau desimal pisahkan dengan titik koma: <span class="kbd">Siswa 01;A;C;B;10</span>).</p></div></div>
    <textarea class="in mono" id="anaRaw" rows="5" placeholder="Siswa 01&#9;A&#9;C&#9;B&#9;D&#9;3&#10;Siswa 02;ABBDC2"></textarea>
    <div class="row" style="margin-top:10px"><button class="btn pri" data-act="anaRead">Baca Data Murid</button><button class="btn" data-act="anaHeader">Salin judul kolom (untuk Excel)</button><button class="btn" data-act="anaFromRoster">👥 Ambil nama dari Daftar Murid</button><button class="btn gold" data-act="anaSim">🎲 Isi data simulasi</button><span class="sp"></span>${a.siswa.length?'<button class="btn danger" data-act="anaClear">Hapus data murid</button>':""}</div>
    ${a.siswa.length&&a.butir.length?`<div class="row" style="margin:14px 0 8px"><b>${a.siswa.length} murid tersimpan.</b><span class="mini">Sel di bawah dapat diperbaiki langsung, lalu klik hitung ulang.</span><span class="sp"></span><button class="btn sm pri" data-act="rerender">↻ Hitung ulang analisis</button></div>
    <div class="tbl-w" style="max-height:360px"><table class="tb"><thead><tr><th>Murid</th>${a.butir.map((b,j)=>`<th class="c">${j+1}<br><span class="mini">${b.bentuk==="PG"?"kunci "+esc(b.kunci):"maks "+(b.maks||4)}</span></th>`).join("")}</tr></thead><tbody>
    ${a.siswa.map((s,i)=>`<tr><td><input class="in sm" style="min-width:110px" data-b="P.analisis.siswa.${i}.nama" value="${esc(s.nama)}"></td>${a.butir.map((b,j)=>`<td style="padding:4px"><input class="in sm" style="width:42px;text-align:center;padding:5px 2px;${b.bentuk==="PG"&&String(s.jaw[j]||"").toUpperCase()===b.kunci?"background:var(--sage-2)":""}" data-b="P.analisis.siswa.${i}.jaw.${j}" value="${esc(s.jaw[j]??"")}"></td>`).join("")}</tr>`).join("")}
    </tbody></table></div>`:""}
  </div>
  ${R?anaResult(p,R):`<div class="empty"><b>Hasil analisis akan tampil di sini</b>Butuh daftar butir dan minimal 3 data murid.</div>`}`;
}
function anaResult(p,R){
  const a=p.analisis;
  return `<div class="card"><div class="card-h"><div><h3>C. Hasil Analisis</h3><p>${R.n} murid · ${R.k} butir · skor maks ${R.maxT} · kelompok atas/bawah masing-masing ${R.g} murid${R.n>=30?" (27%)":" (50%)"} · r tabel (α 5%, n=${R.n}) = ${fx(R.rt,3)}</p></div></div>
  <div class="stats">
    <div class="stat"><small>Rata-rata nilai</small><b>${fx(R.rata,1)}</b><span>tertinggi ${fx(R.max,0)} · terendah ${fx(R.min,0)}</span></div>
    <div class="stat good"><small>Mencapai (≥ ${a.batas})</small><b>${R.lulus} murid</b><span>${fx(R.lulus/R.n*100,1)}%</span></div>
    <div class="stat warn"><small>Perlu remedial</small><b>${R.n-R.lulus} murid</b><span>${fx((R.n-R.lulus)/R.n*100,1)}%</span></div>
    <div class="stat"><small>Reliabilitas (${R.relName})</small><b>${fx(R.rel)}</b><span>${katRel(R.rel)}${R.rel>=0.70?" · reliabel":" · belum reliabel (< 0,70)"}</span></div>
  </div>
  <div class="stats">
    <div class="stat good"><small>Diterima</small><b>${R.kep.terima}</b></div><div class="stat"><small>Diterima + perbaiki pengecoh</small><b>${R.kep.pengecoh}</b></div><div class="stat warn"><small>Direvisi</small><b>${R.kep.revisi}</b></div><div class="stat bad"><small>Ditolak / diganti</small><b>${R.kep.tolak}</b></div>
  </div>
  <p class="mini">Sebaran kesukaran: ${R.kes.sukar} sukar · ${R.kes.sedang} sedang · ${R.kes.mudah} mudah.</p>
  <div class="tbl-w" style="max-height:560px"><table class="tb"><thead><tr><th class="c">No</th><th>Bentuk</th><th>Materi</th><th class="c">Kesukaran (P)</th><th class="c">Daya Pembeda</th><th class="c">Validitas (r)</th><th>Sebaran Jawaban</th><th>Keputusan</th><th style="min-width:220px">Alasan</th></tr></thead><tbody>
  ${R.items.map(x=>`<tr><td class="c"><b>${x.j+1}</b></td><td>${x.b.bentuk}</td><td class="mini">${esc(grpName(P(),x.b.tp||(x.b.materi?"m:"+x.b.materi:"umum"),true))}</td><td class="c">${fx(x.P)}<br><span class="mini">${katP(x.P)}</span></td><td class="c">${fx(x.DP)}<br><span class="mini">${katDP(x.DP)}</span></td><td class="c">${x.r==null?"–":fx(x.r)}<br><span class="mini">${x.valid==null?"tak terhitung":x.valid?"Valid":"Tidak valid"}</span></td><td class="mono" style="font-size:11.5px;white-space:nowrap">${x.dist?x.dist.map(d=>`${d.o}${d.key?"*":""}:${d.c}${d.f?"":"✗"}`).join(" · "):"–"}</td><td><span class="badge ${x.kep==="Diterima"?"good":x.kep.startsWith("Diterima")?"info":x.kep==="Direvisi"?"warn":"bad"}">${x.kep}</span></td><td class="mini">${esc(x.alasan)}</td></tr>`).join("")}
  </tbody></table></div>
  <p class="mini" style="margin-top:8px">* = kunci · ✗ = pengecoh tidak berfungsi. Keputusan: <b>Ditolak</b> bila DP negatif atau DP rendah & tidak valid; <b>Direvisi</b> bila DP rendah, tidak valid, atau P &lt; 0,15 / P &gt; 0,90; <b>Diterima + perbaiki pengecoh</b> bila lolos semua kriteria tetapi ada pengecoh tak berfungsi. Keputusan akhir tetap pertimbangan guru.</p>
  </div>
  <div class="card"><div class="card-h"><div><span class="tag code">⚙ Tanpa AI</span><h3 style="margin-top:6px">D. Nilai & Deskripsi — ${esc(a.nama)}</h3><p>Hasil asesmen ini saja. Untuk nilai rapor dari beberapa asesmen, buka <b>🧾 Nilai Rapor Gabungan</b> di atas. Batas ketercapaian ${a.batas}.</p></div>
    <div class="acts"><button class="btn sm" data-act="raporCopy">⧉ Salin ke Excel / e-Rapor</button><button class="btn sm" data-act="raporWord">⬇ Word Nilai Rapor</button>${a.siswa.some(s=>s.desk)?'<button class="btn sm" data-act="raporResetAll">↺ Deskripsi otomatis semua</button>':""}</div></div>
  ${R.groups.length===1&&R.groups[0].key==="umum"?`<div class="note info"><span>ℹ</span><div class="grow">Pilih <b>TP yang diukur</b> tiap butir di bagian A agar capaian per TP dan deskripsi rapor lebih tajam.</div></div>`:""}
  <div class="tbl-w" style="max-height:560px"><table class="tb"><thead><tr><th class="c">No</th><th>Murid</th><th class="c">Nilai</th>${R.groups.map(g=>`<th class="c" title="${esc(grpName(p,g.key,true))}">${esc(grpShort(p,g.key))}</th>`).join("")}<th style="min-width:280px">Deskripsi Capaian</th><th style="min-width:150px">Tindak Lanjut</th></tr></thead><tbody>
  ${R.murid.map(m=>{ const s=a.siswa[m.i]; const auto=descRapor(p,R,m); return `<tr><td class="c">${m.i+1}</td><td style="white-space:nowrap">${esc(m.nama)}</td><td class="c"><b>${Math.round(m.nilai)}</b></td>${R.groups.map(g=>{ const v=m.cap[g.key]; return `<td class="c" style="${v<a.batas?"background:var(--rust-2);color:var(--rust);font-weight:700":""}">${Math.round(v)}</td>`; }).join("")}<td><div class="row" style="flex-wrap:nowrap;align-items:flex-start">${s.desk?'<span title="Diedit manual">✏️</span>':""}<textarea class="in sm" rows="3" data-b="P.analisis.siswa.${m.i}.desk" data-rr-blur placeholder="${esc(auto)}" style="${s.desk?"border-color:#FB923C":""}">${esc(s.desk||"")}</textarea>${s.desk?`<button class="btn sm" title="Kembalikan deskripsi otomatis" data-act="raporReset" data-arg="${m.i}">↺</button>`:""}</div></td><td class="mini">${esc(tlRapor(p,R,m))}</td></tr>`; }).join("")}
  </tbody></table></div><p class="mini" style="margin-top:8px">Deskripsi otomatis tampil sebagai teks abu-abu; ketik untuk menggantinya. Sel merah = capaian TP di bawah batas. Nilai berasal dari asesmen ini saja.</p></div>
  <div class="card"><div class="card-h"><div><span class="tag opt">Opsional · 1 panggilan AI</span><h3 style="margin-top:6px">E. Rekomendasi Tindak Lanjut</h3><p>AI hanya menerima angka ringkasan & daftar butir bermasalah — tanpa nama murid.</p></div><button class="btn ai" data-act="anaRek">✦ Buat Rekomendasi</button></div>
  <textarea class="in" rows="${a.rek?12:4}" data-b="P.analisis.rek" placeholder="Rekomendasi perbaikan butir, remedial, dan pengayaan akan muncul di sini…">${esc(a.rek)}</textarea></div>`;
}
A.rerender = () => render();
function grpName(p,key,full){ if(key==="umum") return full?"-":"materi yang diujikan"; if(key.startsWith("m:")) return key.slice(2); const r=tpRow(p,key); return r? (full? tpShort(p,r) : r.materi) : "TP terhapus"; }
function grpShort(p,key){ if(key==="umum") return "Capaian"; if(key.startsWith("m:")) return key.slice(2).slice(0,14); const r=tpRow(p,key); return r? tpLabel(p,key) : "TP?"; }
const joinID = arr => arr.length<=1 ? (arr[0]||"") : arr.slice(0,-1).join(", ")+" serta "+arr[arr.length-1];
function descRapor(p,R,m){
  const caps=R.groups.map(g=>({key:g.key,v:m.cap[g.key]}));
  const good=caps.filter(x=>x.v>=R.batas).sort((a,b)=>b.v-a.v).slice(0,2), low=caps.filter(x=>x.v<R.batas).sort((a,b)=>a.v-b.v).slice(0,2);
  const nm=x=>grpName(p,x.key);
  let t=""; if(good.length) t+=`Menunjukkan penguasaan yang ${m.nilai>=86?"sangat baik":"baik"} dalam ${joinID(good.map(nm))}.`;
  if(low.length) t+=`${t?" ":""}Perlu bantuan dalam ${joinID(low.map(nm))}.`;
  return t || "Perlu bantuan dalam memahami materi yang diujikan.";
}
function tlRapor(p,R,m){ const low=R.groups.filter(g=>m.cap[g.key]<R.batas); if(low.length) return "Remedial: "+low.map(g=>grpShort(p,g.key)==="Capaian"?"seluruh materi":grpShort(p,g.key)).join(", "); return m.nilai>=86?"Pengayaan":"Tuntas — tidak perlu remedial"; }
const deskOf = (p,R,m) => p.analisis.siswa[m.i].desk || descRapor(p,R,m);
A.raporReset = i => { P().analisis.siswa[+i].desk=""; touch(); render(); };
A.raporResetAll = async () => { if(!await ask("Kembalikan deskripsi otomatis?","Semua deskripsi yang diedit manual akan diganti deskripsi otomatis.","Kembalikan")) return; P().analisis.siswa.forEach(s=>s.desk=""); touch(); render(); };
A.raporCopy = async () => { const p=P(), R=anaCompute(p.analisis); if(!R) return; const head=["No","Nama Murid","Nilai","Capaian Kompetensi (Deskripsi)","Tindak Lanjut"]; const rows=R.murid.map(m=>[m.i+1,m.nama,Math.round(m.nilai),deskOf(p,R,m),tlRapor(p,R,m)]);
  const tsv=[head,...rows].map(r=>r.join("\t")).join("\n"); const html=`<table>${[head,...rows].map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`;
  const ok=await copyHTML(html,tsv); toast(ok?"Tersalin! Tempel (Ctrl+V) di Excel / templat e-Rapor.":"Browser menolak akses salin.", ok?"good":"bad"); };
function raporDoc(p,R){ return {html:`<h1>Daftar Nilai & Deskripsi Capaian</h1><h2>${esc(p.mapel)} — Kelas ${esc(p.kelas)}${rombels(p).length>1?" "+esc(activeRombel(p)):""}</h2>${docIdent(p,[["Semester",p.semester],["Batas Ketercapaian",R.batas]])}<table class="small"><tr><th>No</th><th>Nama Murid</th><th>Nilai</th>${R.groups.map(g=>`<th>${esc(grpShort(p,g.key))}</th>`).join("")}<th>Capaian Kompetensi</th><th>Tindak Lanjut</th></tr>${R.murid.map(m=>`<tr><td class="c">${m.i+1}</td><td>${esc(m.nama)}</td><td class="c">${Math.round(m.nilai)}</td>${R.groups.map(g=>`<td class="c">${Math.round(m.cap[g.key])}</td>`).join("")}<td>${esc(deskOf(p,R,m))}</td><td>${esc(tlRapor(p,R,m))}</td></tr>`).join("")}</table>
  ${R.groups.some(g=>g.key!=="umum")?`<p><b>Keterangan kolom:</b> ${R.groups.map(g=>`${esc(grpShort(p,g.key))} = ${esc(grpName(p,g.key,true))}`).join("; ")}.</p>`:""}
  <h3>Daftar Remedial & Pengayaan</h3><table class="small"><tr><th>Program</th><th>Murid</th></tr><tr><td>Remedial</td><td>${R.murid.filter(m=>R.groups.some(g=>m.cap[g.key]<R.batas)).map(m=>`${esc(m.nama)} (${esc(tlRapor(p,R,m).replace("Remedial: ",""))})`).join("; ")||"-"}</td></tr><tr><td>Pengayaan</td><td>${R.murid.filter(m=>m.nilai>=86&&!R.groups.some(g=>m.cap[g.key]<R.batas)).map(m=>esc(m.nama)).join(", ")||"-"}</td></tr></table>${docSign()}`}; }
A.raporWord = () => { const p=P(), R=anaCompute(p.analisis); if(!R) return; downloadWord(`Nilai & Deskripsi Rapor - ${p.mapel} Kelas ${p.kelas}`, [raporDoc(p,R)]); };
A.anaMake = () => { const a=P().analisis; const nPG=Math.max(0,+a.nPG||0), nUr=Math.max(0,+a.nUr||0); const old=a.butir; const nb=[];
  for(let j=0;j<nPG;j++){ const o=old[j]; nb.push(o&&o.bentuk==="PG"?o:{bentuk:"PG",kunci:"A",maks:1,materi:o?.materi||""}); }
  for(let j=0;j<nUr;j++){ const o=old[nPG+j]; nb.push(o&&o.bentuk==="Uraian"?o:{bentuk:"Uraian",kunci:"",maks:4,materi:o?.materi||""}); }
  a.butir=nb; a.siswa.forEach(s=>{ s.jaw=s.jaw.slice(0,nb.length); }); touch(); render(); toast(`${nb.length} baris butir siap`,"good"); };
A.anaRead = () => { const a=P().analisis; const k=a.butir.length; if(!k) return toast("Buat baris butir terlebih dahulu (bagian A)","bad");
  const lines=$("#anaRaw").value.split(/\n/).map(x=>x.replace(/\r/,"")).filter(x=>x.trim()); let n=0;
  lines.forEach(line=>{ let nama, vals;
    if(line.includes("\t")){ const c=line.split("\t"); nama=c[0].trim(); vals=c.slice(1); }
    else if(line.includes(";")){ const c=line.split(";"); nama=c[0].trim(); if(c.length===2 && c[1].replace(/\s/g,"").length>=k-1 && !/\s/.test(c[1].trim())) vals=c[1].trim().split(""); else vals=c.slice(1); }
    else { const c=line.trim().split(/\s+/); nama=c[0]; vals=c.slice(1); }
    if(/^(nama|murid|siswa|no)$/i.test(nama) && vals.every(v=>/^\d+$/.test(v.trim()))) return; // baris judul
    a.siswa.push({nama, jaw:vals.slice(0,k).map(v=>v.trim().toUpperCase())}); n++; });
  $("#anaRaw").value=""; touch(); render(); toast(`${n} data murid terbaca`, n?"good":"bad"); };
A.anaHeader = async () => { const a=P().analisis; const t=["Nama",...a.butir.map((b,j)=>j+1)].join("\t"); const ok=await copyHTML(`<table><tr>${t.split("\t").map(x=>`<td>${x}</td>`).join("")}</tr></table>`, t); toast(ok?"Judul kolom disalin — tempel di Excel":"Gagal menyalin", ok?"good":"bad"); };
A.anaClear = async () => { if(await ask("Hapus data murid?","Semua jawaban murid akan dihapus.","Hapus",true)){ P().analisis.siswa=[]; touch(); render(); } };
A.anaSim = async () => { const p=P(), a=p.analisis; if(!a.butir.length){ a.nPG=a.nPG||10; a.nUr=a.nUr||3; A.anaMake(); }
  if(a.siswa.length && !await ask("Ganti dengan data simulasi?","Data jawaban murid saat ini akan diganti data acak.","Ganti")) return;
  const ops=OPS(+a.opsi||4); const rnd=()=>{ let u=0,v=0; while(!u)u=Math.random(); while(!v)v=Math.random(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
  const par=a.butir.map((b,j)=>({diff:(Math.random()*3-1.5), disc: j%6===5? -0.4 : 0.4+Math.random()*1.6, wts:ops.map(()=>Math.random()**2)}));
  if(a.butir.filter(b=>b.bentuk==="PG").every(b=>b.kunci==="A")) a.butir.forEach(b=>{ if(b.bentuk==="PG") b.kunci=ops[Math.floor(Math.random()*ops.length)]; });
  if(p.atp.length) a.butir.forEach((b,j)=>{ if(!b.tp){ const r=p.atp[Math.min(p.atp.length-1,Math.floor(j/a.butir.length*Math.min(p.atp.length,4)))]; b.tp=r.id; b.materi=r.materi; } });
  const ros=(KD(p,false)||{murid:[]}).murid; const nSim=ros.length||24;
  a.siswa=Array.from({length:nSim},(_,i)=>{ const th=rnd()+0.7; return {nama: ros[i]?ros[i].nama:`Murid ${String(i+1).padStart(2,"0")}`, jaw:a.butir.map((b,j)=>{ const q=par[j]; const pr=1/(1+Math.exp(-1.7*q.disc*(th-q.diff)));
    if(b.bentuk==="PG"){ if(Math.random()<0.2+0.8*pr) return b.kunci; const d=ops.filter(o=>o!==b.kunci); const w=d.map(o=>q.wts[ops.indexOf(o)]); let r=Math.random()*sum(w); for(let x=0;x<d.length;x++){ r-=w[x]; if(r<=0) return d[x]; } return d[0]; }
    return String(Math.max(0,Math.min(+b.maks||4, Math.round((+b.maks||4)*pr + rnd()*0.6)))); })}; });
  touch(); render(); toast(`Data simulasi ${nSim} murid dibuat`,"good"); };
A.anaRek = async () => { const p=P(), a=p.analisis; const R=anaCompute(a); if(!R) return toast("Data analisis belum lengkap","bad");
  const bad=R.items.filter(x=>x.kep!=="Diterima").map(x=>`No ${x.j+1} (${x.b.bentuk}, ${x.b.materi||"-"}): ${x.kep} — ${x.alasan}`).join("\n");
  const prompt=`${ctxPaket(p)}
Hasil analisis butir asesmen: ${R.n} murid, ${R.k} butir, rata-rata nilai ${fx(R.rata,1)}, nilai tertinggi ${fx(R.max,0)}, terendah ${fx(R.min,0)}, batas ketuntasan ${a.batas}, ${R.lulus} murid tuntas, ${R.n-R.lulus} perlu remedial. Reliabilitas ${R.relName} = ${fx(R.rel)} (${katRel(R.rel)}). Kesukaran: ${R.kes.sukar} sukar, ${R.kes.sedang} sedang, ${R.kes.mudah} mudah. Keputusan: ${R.kep.terima} diterima, ${R.kep.pengecoh} perbaiki pengecoh, ${R.kep.revisi} direvisi, ${R.kep.tolak} ditolak.
Butir bermasalah:\n${bad||"-"}
Tulis rekomendasi tindak lanjut ringkas & operasional dengan bagian bernomor: 1. Perbaikan Butir Soal (per nomor/kelompok butir), 2. Pembelajaran Remedial (strategi pembelajaran mendalam), 3. Pengayaan, 4. Saran Penyusunan Soal Berikutnya. Gunakan baris baru (\\n) dan tanda "-" untuk poin, tanpa markdown tebal.
Format JSON: {"rekomendasi":"..."}`;
  try{ const r=await callAI(prompt,"AI menyusun rekomendasi…"); a.rek=String(r.rekomendasi||r.text||"").replace(/\*\*/g,""); touch(); render(); toast("Rekomendasi selesai","good"); }catch(e){ aiFail(e); } };
D.analisis = () => { const p=P(), a=p.analisis; const R=anaCompute(a); if(UI.anaView==="rapor" && raporGab(p)) return [raporGabDoc(p,raporGab(p))]; if(!R){ const G=raporGab(p); return G?[raporGabDoc(p,G)]:[{html:"<p>Data analisis belum lengkap.</p>"}]; }
  return [{landscape:true, html:`<h1>Analisis Butir Soal</h1><h2>${esc(p.mapel)} — Kelas ${esc(p.kelas)}</h2>${docIdent(p,[["Jumlah Murid / Butir",`${R.n} murid / ${R.k} butir`],["Batas Ketuntasan",a.batas]])}
  <h3>A. Ringkasan</h3><table><tr><th>Rata-rata</th><th>Tertinggi</th><th>Terendah</th><th>Tuntas</th><th>Remedial</th><th>Reliabilitas (${R.relName})</th><th>r tabel</th></tr><tr><td class="c">${fx(R.rata,1)}</td><td class="c">${fx(R.max,0)}</td><td class="c">${fx(R.min,0)}</td><td class="c">${R.lulus}</td><td class="c">${R.n-R.lulus}</td><td class="c">${fx(R.rel)} (${katRel(R.rel)})</td><td class="c">${fx(R.rt,3)}</td></tr></table>
  <h3>B. Analisis per Butir</h3><table class="small"><tr><th>No</th><th>Bentuk</th><th>Materi</th><th>P</th><th>DP</th><th>r</th><th>Sebaran Jawaban</th><th>Keputusan</th><th>Alasan</th></tr>${R.items.map(x=>`<tr><td class="c">${x.j+1}</td><td>${x.b.bentuk}</td><td>${esc(grpName(P(),x.b.tp||(x.b.materi?"m:"+x.b.materi:"umum"),true))}</td><td class="c">${fx(x.P)} ${katP(x.P)}</td><td class="c">${fx(x.DP)} ${katDP(x.DP)}</td><td class="c">${x.r==null?"–":fx(x.r)} ${x.valid==null?"":x.valid?"Valid":"Tidak valid"}</td><td>${x.dist?x.dist.map(d=>`${d.o}${d.key?"*":""}:${d.c}`).join(" "):"–"}</td><td>${x.kep}</td><td>${esc(x.alasan)}</td></tr>`).join("")}</table>
  <h3>C. Rekap Nilai Murid</h3><table class="small"><tr><th>No</th><th>Nama</th><th>Skor</th><th>Nilai</th><th>Status</th></tr>${R.murid.map((m,i)=>`<tr><td class="c">${i+1}</td><td>${esc(m.nama)}</td><td class="c">${fx(m.skor,1)}</td><td class="c">${fx(m.nilai,1)}</td><td>${m.status}</td></tr>`).join("")}</table>
  ${a.rek?`<h3>D. Rekomendasi Tindak Lanjut</h3><p class="pre">${nl2br(a.rek)}</p>`:""}${docSign()}`}, raporDoc(p,R)].concat(p.anaSets.length>1&&raporGab(p)?[raporGabDoc(p,raporGab(p))]:[]); };
/* =====================================================================
   13. ABSENSI MURID — daftar murid per rombel, absensi harian, rekap
   Data disimpan per rombel (kelas + nama rombel) sehingga dipakai
   bersama oleh semua paket di rombel yang sama (cocok untuk guru kelas).
   ===================================================================== */
GUIDE.absensi = [
  "Isi <b>Daftar Murid</b> sekali per rombel (kelas + nama rombel di Langkah 2). Daftar ini dipakai bersama semua paket di rombel yang sama dan bisa diambil di Analisis Butir Soal.",
  "Pilih tanggal, lalu klik status murid: <b>H</b> hadir · <b>S</b> sakit · <b>I</b> izin · <b>A</b> alpa. Tombol <b>Tandai semua hadir</b> menyimpan tanggal itu dengan cepat — tinggal ubah yang tidak hadir.",
  "Sumber tanggal bisa mengikuti jadwal paket aktif (guru mapel) atau semua hari sekolah (guru kelas). Hari libur yang meniadakan KBM otomatis dilewati.",
  "Di <b>Rekap Bulanan</b>, klik sel untuk mengganti status secara bergilir (H → S → I → A). Jumlah H/S/I/A otomatis masuk ke Jurnal Mengajar."
];
const ABS = {H:{t:"Hadir",bg:"var(--sage-2)",fg:"var(--sage)"},S:{t:"Sakit",bg:"var(--blue-2)",fg:"var(--blue)"},I:{t:"Izin",bg:"var(--gold-2)",fg:"#8A5A10"},A:{t:"Alpa",bg:"var(--rust-2)",fg:"var(--rust)"}};
const ABS_NEXT = {H:"S",S:"I",I:"A",A:"H"};
const rKey = p => `${p.kelas||"?"}|${activeRombel(p)}`;
const rLabel = p => `Kelas ${p.kelas||"?"}${activeRombel(p)?" · "+activeRombel(p):""}`;
A.setRombel = r => { UI.rombel[P().id]=r; UI.absDate=""; render(); };
function KD(p=P(), create=true){ const k=rKey(p); S.kelas=S.kelas||{}; if(!S.kelas[k]){ if(!create) return null; S.kelas[k]={murid:[],absen:{},ket:{},src:"jadwal",batas:80}; } return S.kelas[k]; }
function absDates(p, sem){
  const kd=KD(p); const [a,b]=semRange(sem); if(!a||!b) return [];
  let list;
  if(kd.src==="jadwal") list=effDates(p,sem).map(x=>x.date);
  else { list=[]; const max=kd.src==="6"?6:5; let d=pd(a), end=pd(b), g=0; while(d<=end && g++<400){ const w=d.getUTCDay(), s=ds(d); if(w>=1&&w<=max&&!liburOn(s)) list.push(s); d=addDay(d); } }
  Object.keys(kd.absen).forEach(x=>{ if(x>=a && x<=b && !list.includes(x)) list.push(x); });
  return list.sort();
}
const stOf = (kd,d,id) => (kd.absen[d]||{})[id] || "H";
function absCount(p, d){ const kd=KD(p,false); if(!kd||!kd.absen[d]||!kd.murid.length) return null; const c={H:0,S:0,I:0,A:0}; kd.murid.forEach(m=>c[stOf(kd,d,m.id)]++); return c; }
function absRekap(p, sem, dates){
  const kd=KD(p); const ds_=(dates||absDates(p,sem)).filter(d=>kd.absen[d]);
  return {dates:ds_, rows:kd.murid.map(m=>{ const c={H:0,S:0,I:0,A:0}; ds_.forEach(d=>c[stOf(kd,d,m.id)]++); return {m,c,pct: ds_.length? c.H/ds_.length*100 : 0}; })};
}
const dayLetter = s => ["Mg","Sn","Sl","Rb","Km","Jm","Sb"][pd(s).getUTCDay()];

V.absensi = () => {
  const n=needPaket(); if(n) return n;
  const p=P(), kd=KD(p), sem=p.semester, td=today();
  const dates=absDates(p,sem);
  if(!UI.absDate || !dates.includes(UI.absDate)) UI.absDate = dates.filter(d=>d<=td).pop() || dates[0] || "";
  const months=[...new Set(dates.map(d=>d.slice(0,7)))];
  if(!months.includes(UI.absMonth)) UI.absMonth = (UI.absDate||"").slice(0,7) || months[0] || "";
  const R=absRekap(p,sem,dates); const taken=R.dates.length; const past=dates.filter(d=>d<=td).length;
  const L=kd.murid.filter(m=>m.jk==="L").length, Pr=kd.murid.filter(m=>m.jk==="P").length;
  const avg = R.rows.length&&taken ? mean(R.rows.map(r=>r.pct)) : 0;
  const warn = taken ? R.rows.filter(r=>r.pct<kd.batas || r.c.A>=3) : [];
  const shared = S.paket.filter(q=>q.kelas===p.kelas && rombels(q).includes(activeRombel(p)) || rKey(q)===rKey(p)).map(q=>q.mapel||"(tanpa mapel)"); const shared2=[...new Set(shared)];
  const pendingPast = dates.filter(d=>d<=td && !kd.absen[d]).length;

  /* --- A. daftar murid --- */
  const roster = `<details class="card" ${kd.murid.length?"":"open"} style="padding:0"><summary style="list-style:none;cursor:pointer;padding:18px 20px" class="card-h"><div><h3>👥 Daftar Murid — ${esc(rLabel(p))} <span class="badge info">${kd.murid.length} murid · L ${L} / P ${Pr}</span></h3><p>Dipakai bersama oleh paket: ${shared2.map(esc).join(", ")}. Klik untuk ${kd.murid.length?"membuka/menutup":"mengisi"}.</p></div><span class="btn sm">✎ Kelola</span></summary>
    <div style="padding:0 20px 18px">
    ${!p.rombel?`<div class="note warn"><span>⚠</span><div class="grow">Nama rombel belum diisi. Bila Anda mengajar lebih dari satu rombel di kelas yang sama (mis. 7A dan 7B), isi <b>Rombel</b> di Langkah 2 agar daftar murid terpisah.</div><button class="btn sm" data-act="go" data-arg="paket">Ke Langkah 2</button></div>`:""}
    <div class="grid g2"><div class="f"><label>Tempel daftar murid (satu baris satu murid)</label><textarea class="in mono" id="rosterRaw" rows="6" placeholder="Adi Pratama&#10;Aisyah Putri;P&#10;1234&#9;Bagas Saputra&#9;L"></textarea><div class="hint">Format: <span class="kbd">Nama</span>, <span class="kbd">Nama;L/P</span>, atau dari Excel <span class="kbd">NIS ⇥ Nama ⇥ L/P</span>.</div><div class="row" style="margin-top:8px"><button class="btn pri" data-act="rosterAdd">＋ Tambahkan ke daftar</button><button class="btn" data-act="rosterOne">＋ Satu murid</button></div></div>
    <div>${kd.murid.length?`<div class="tbl-w" style="max-height:330px"><table class="tb"><thead><tr><th class="c">No</th><th>NIS</th><th>Nama Murid</th><th>L/P</th><th></th></tr></thead><tbody>
      ${kd.murid.map((m,i)=>`<tr><td class="c">${i+1}</td><td><input class="in sm" style="width:90px" data-act-change="rosterEdit" data-arg="${m.id}|nis" value="${esc(m.nis||"")}"></td><td><input class="in sm" data-act-change="rosterEdit" data-arg="${m.id}|nama" value="${esc(m.nama)}"></td><td><select class="in sm" style="width:62px" data-act-change="rosterEdit" data-arg="${m.id}|jk"><option value="">–</option><option ${m.jk==="L"?"selected":""}>L</option><option ${m.jk==="P"?"selected":""}>P</option></select></td><td><button class="btn sm icon danger" data-act="rosterDel" data-arg="${m.id}">✕</button></td></tr>`).join("")}
      </tbody></table></div><div class="row" style="margin-top:8px"><button class="btn sm" data-act="rosterSort">Urutkan A–Z</button><span class="sp"></span><button class="btn sm danger" data-act="rosterClear">Kosongkan daftar</button></div>`:`<div class="empty"><b>Belum ada murid</b>Tempel daftar nama dari Excel/Dapodik di kolom kiri.</div>`}</div></div></div></details>`;
  if(!kd.murid.length) return rombelBar(p) + statBlock() + roster;

  function statBlock(){ return `<div class="stats">
    <div class="stat"><small>Murid ${esc(rLabel(p))}</small><b>${kd.murid.length}</b><span>L ${L} · P ${Pr}</span></div>
    <div class="stat ${pendingPast?"warn":"good"}"><small>Hari diabsen · Sem. ${sem}</small><b>${taken} / ${dates.length}</b><span>${pendingPast?`${pendingPast} tanggal lewat belum diabsen`:"semua tanggal yang lewat sudah diabsen"}</span></div>
    <div class="stat teal"><small>Rata-rata kehadiran</small><b>${taken?fx(avg,1)+"%":"–"}</b><span>dari ${taken} hari tercatat</span></div>
    <div class="stat ${warn.length?"bad":""}"><small>Perlu perhatian</small><b>${warn.length} murid</b><span>kehadiran &lt; ${kd.batas}% atau alpa ≥ 3</span></div></div>`; }

  /* --- B. input harian --- */
  const d=UI.absDate, rec=kd.absen[d], di=dates.indexOf(d);
  const cnt={H:0,S:0,I:0,A:0}; kd.murid.forEach(m=>cnt[stOf(kd,d,m.id)]++);
  const daily = `<div class="card"><div class="card-h"><div><h3>A. Absensi Harian</h3><p>Semester ${sem} · sumber tanggal: ${kd.src==="jadwal"?"jadwal paket "+esc(p.mapel):kd.src==="6"?"semua hari sekolah Senin–Sabtu":"semua hari sekolah Senin–Jumat"}</p></div>
    <div class="acts">${semsOf(P()).map(s=>`<button class="btn sm ${s===sem?"pri":""}" data-act="setSem" data-arg="${s}">${s}</button>`).join("")}
    <select class="in sm" style="width:auto" data-act-change="absSrc"><option value="jadwal" ${kd.src==="jadwal"?"selected":""}>Tanggal: jadwal paket aktif</option><option value="5" ${kd.src==="5"?"selected":""}>Tanggal: hari sekolah Sen–Jum</option><option value="6" ${kd.src==="6"?"selected":""}>Tanggal: hari sekolah Sen–Sab</option></select></div></div>
    ${dates.length?`<div class="row" style="margin-bottom:12px"><button class="btn icon" data-act="absNav" data-arg="-1" ${di<=0?"disabled":""}>‹</button>
      <select class="in" style="flex:1;min-width:220px;max-width:340px;font-weight:600" data-act-change="absPick">${dates.map(x=>`<option value="${x}" ${x===d?"selected":""}>${kd.absen[x]?"✓ ":x<=td?"• ":"  "}${fmtHari(x)}</option>`).join("")}</select>
      <button class="btn icon" data-act="absNav" data-arg="1" ${di>=dates.length-1?"disabled":""}>›</button><button class="btn sm" data-act="absToday">Hari ini</button>
      <input class="in sm" type="date" style="width:auto" title="Tambah tanggal di luar jadwal" data-act-change="absExtra">
      <span class="sp"></span>${rec?`<span class="badge good">✓ Tersimpan</span>`:`<span class="badge warn">Belum diabsen</span>`}</div>
    <div class="row" style="margin-bottom:12px">${Object.keys(ABS).map(k=>`<span class="badge" style="background:${ABS[k].bg};color:${ABS[k].fg};font-size:13px;padding:5px 12px">${ABS[k].t}: ${rec?cnt[k]:"–"}</span>`).join("")}<span class="sp"></span>
      <button class="btn pri" data-act="absAllH">✓ Tandai semua hadir</button>${rec?`<button class="btn danger sm" data-act="absDelDay">Hapus absensi tanggal ini</button>`:""}</div>
    <div class="tbl-w" style="max-height:520px"><table class="tb"><thead><tr><th class="c">No</th><th>Nama Murid</th><th class="c">L/P</th><th>Status</th><th style="width:34%">Keterangan</th></tr></thead><tbody>
    ${kd.murid.map((m,i)=>{ const st=rec?stOf(kd,d,m.id):""; return `<tr><td class="c">${i+1}</td><td><b>${esc(m.nama)}</b></td><td class="c">${esc(m.jk||"–")}</td><td style="white-space:nowrap">${Object.keys(ABS).map(k=>`<button class="btn sm" data-act="absSet" data-arg="${m.id}|${k}" title="${ABS[k].t}" style="width:34px;margin-right:3px;${st===k?`background:${ABS[k].fg};border-color:${ABS[k].fg};color:#fff`:""}">${k}</button>`).join("")}</td><td><input class="in sm" data-act-change="absKet" data-arg="${m.id}" value="${esc((kd.ket[d]||{})[m.id]||"")}" placeholder="${st&&st!=="H"?"mis. surat dokter / acara keluarga":""}"></td></tr>`; }).join("")}
    </tbody></table></div>`:`<div class="empty"><b>Tidak ada tanggal efektif</b>Atur hari mengajar (Langkah 2) dan kalender (Langkah 3), atau ganti sumber tanggal ke hari sekolah.</div>`}</div>`;

  /* --- C. rekap bulanan --- */
  const mDates=dates.filter(x=>x.slice(0,7)===UI.absMonth);
  const monthly = !dates.length ? "" : `<div class="card"><div class="card-h"><div><h3>B. Rekap Bulanan — ${UI.absMonth?BULAN[+UI.absMonth.slice(5)-1]+" "+UI.absMonth.slice(0,4):""}</h3><p>• hadir · S sakit · I izin · A alpa · – belum diabsen. Klik sel untuk mengganti status.</p></div>
    <div class="acts">${months.map(m=>`<button class="btn sm ${m===UI.absMonth?"pri":""}" data-act="absMonth" data-arg="${m}">${BLN3[+m.slice(5)-1]}</button>`).join("")}<button class="btn sm gold" data-act="absBlank" title="Daftar hadir kosong untuk dicetak">🖨 Lembar kosong</button></div></div>
    <div class="tbl-w" style="max-height:560px"><table class="tb mx"><thead><tr><th class="c">No</th><th style="text-align:left">Nama</th>${mDates.map(x=>`<th class="c" style="padding:6px 3px;min-width:30px">${pd(x).getUTCDate()}<br><span class="mini" style="text-transform:none">${dayLetter(x)}</span></th>`).join("")}<th class="c">S</th><th class="c">I</th><th class="c">A</th><th class="c">%H</th></tr></thead><tbody>
    ${kd.murid.map((m,i)=>{ const c={H:0,S:0,I:0,A:0}; let t=0; const cells=mDates.map(x=>{ if(!kd.absen[x]) return `<td class="c cl" data-act="absCycle" data-arg="${x}|${m.id}" style="color:var(--line)">–</td>`; const s=stOf(kd,x,m.id); c[s]++; t++; return `<td class="c cl" data-act="absCycle" data-arg="${x}|${m.id}" style="padding:6px 3px;${s!=="H"?`background:${ABS[s].bg};color:${ABS[s].fg};font-weight:700`:"color:var(--sage)"}">${s==="H"?"•":s}</td>`; }).join("");
      return `<tr><td class="c">${i+1}</td><td style="white-space:nowrap;text-align:left">${esc(m.nama)}</td>${cells}<td class="c">${c.S||""}</td><td class="c">${c.I||""}</td><td class="c" style="${c.A?"color:var(--rust);font-weight:700":""}">${c.A||""}</td><td class="c">${t?Math.round(c.H/t*100):"–"}</td></tr>`; }).join("")}
    </tbody><tfoot><tr><td></td><td style="text-align:left">Jumlah hadir</td>${mDates.map(x=>{ const c=absCount(p,x); return `<td class="c">${c?c.H:""}</td>`; }).join("")}<td colspan="4"></td></tr></tfoot></table></div></div>`;

  /* --- D. rekap semester --- */
  const semRek = `<div class="card"><div class="card-h"><div><h3>C. Rekap Kehadiran Semester ${sem}</h3><p>${taken} hari tercatat. Ambang perhatian dapat diubah.</p></div><div class="acts"><span class="mini">Batas kehadiran</span><input class="in sm num" type="number" min="0" max="100" value="${kd.batas}" data-act-change="absBatas"><span class="mini">%</span></div></div>
    ${taken?`<div class="tbl-w" style="max-height:520px"><table class="tb"><thead><tr><th class="c">No</th><th>Nama Murid</th><th class="c">L/P</th><th class="c">H</th><th class="c">S</th><th class="c">I</th><th class="c">A</th><th style="width:24%">Kehadiran</th><th>Keterangan</th></tr></thead><tbody>
    ${R.rows.map((r,i)=>{ const bad=r.pct<kd.batas||r.c.A>=3; return `<tr><td class="c">${i+1}</td><td>${esc(r.m.nama)}</td><td class="c">${esc(r.m.jk||"–")}</td><td class="c">${r.c.H}</td><td class="c">${r.c.S}</td><td class="c">${r.c.I}</td><td class="c" style="${r.c.A?"color:var(--rust);font-weight:700":""}">${r.c.A}</td><td><div style="display:flex;align-items:center;gap:8px"><div style="flex:1;height:7px;background:var(--line-2);border-radius:9px;overflow:hidden"><i style="display:block;height:100%;width:${r.pct}%;background:${bad?"var(--rust)":r.pct>=95?"var(--sage)":"var(--gold)"}"></i></div><b style="width:46px;text-align:right">${fx(r.pct,1)}%</b></div></td><td>${bad?`<span class="badge bad">Perlu perhatian</span>`:`<span class="badge good">Baik</span>`}</td></tr>`; }).join("")}
    </tbody><tfoot><tr><td></td><td colspan="2">Jumlah</td><td class="c">${sum(R.rows.map(r=>r.c.H))}</td><td class="c">${sum(R.rows.map(r=>r.c.S))}</td><td class="c">${sum(R.rows.map(r=>r.c.I))}</td><td class="c">${sum(R.rows.map(r=>r.c.A))}</td><td colspan="2">Rata-rata ${fx(avg,1)}%</td></tr></tfoot></table></div>
    ${warn.length?`<div class="note bad" style="margin-top:12px;margin-bottom:0"><span>⚠</span><div class="grow"><b>Perlu tindak lanjut (komunikasi dengan wali kelas/orang tua):</b> ${warn.map(r=>`${esc(r.m.nama)} (${fx(r.pct,0)}%, A ${r.c.A})`).join(", ")}.</div></div>`:""}`
    :`<div class="empty"><b>Belum ada absensi tercatat</b>Mulai dari bagian A.</div>`}</div>`;

  return rombelBar(p) + statBlock() + daily + monthly + semRek + roster;
};

/* --- aksi daftar murid --- */
function normJK(s){ s=String(s||"").trim().toUpperCase(); if(!s) return ""; if(s[0]==="L") return "L"; if(s[0]==="P") return "P"; return ""; }
A.rosterAdd = () => { const kd=KD(); const lines=$("#rosterRaw").value.split(/\n/).map(x=>x.trim()).filter(Boolean); let n=0;
  lines.forEach(line=>{ let c=line.includes("\t")?line.split("\t"):line.split(";"); c=c.map(x=>x.trim()).filter((x,i)=>x||i===0); let nis="",nama="",jk="";
    if(c.length===1) nama=c[0];
    else if(c.length===2){ if(/^\d+$/.test(c[0])){ nis=c[0]; nama=c[1]; } else { nama=c[0]; jk=normJK(c[1]); } }
    else { if(/^\d+$/.test(c[0])&&/^\d+$/.test(c[1])&&c.length>=4){ nis=c[1]; nama=c[2]; jk=normJK(c[3]); } else { nis=/^\d+$/.test(c[0])?c[0]:""; nama=nis?c[1]:c[0]; jk=normJK(c[2]); } }
    nama=nama.replace(/^\d+[.)]\s*/,""); if(!nama || /^nama( murid| siswa)?$/i.test(nama)) return;
    kd.murid.push({id:uid(),nis,nama,jk}); n++; });
  touch(); render(); toast(`${n} murid ditambahkan`, n?"good":"bad"); };
A.rosterOne = () => { KD().murid.push({id:uid(),nis:"",nama:"Murid baru",jk:""}); touch(); render(); };
A.rosterEdit = (v,el) => { const [id,f]=el.dataset.arg.split("|"); const m=KD().murid.find(x=>x.id===id); if(m){ m[f]=v; touch(); } };
A.rosterDel = async id => { const kd=KD(); const m=kd.murid.find(x=>x.id===id); if(!await ask("Hapus murid?",`<b>${esc(m.nama)}</b> dan seluruh catatan absensinya akan dihapus dari daftar.`,"Hapus",true)) return; kd.murid=kd.murid.filter(x=>x.id!==id); Object.values(kd.absen).forEach(r=>delete r[id]); touch(); render(); };
A.rosterSort = () => { KD().murid.sort((a,b)=>a.nama.localeCompare(b.nama,"id")); touch(); render(); };
A.rosterClear = async () => { if(await ask("Kosongkan daftar murid?","Daftar murid dan seluruh catatan absensi rombel ini akan dihapus.","Kosongkan",true)){ const kd=KD(); kd.murid=[]; kd.absen={}; kd.ket={}; touch(); render(); } };

/* --- aksi absensi --- */
A.absSrc = v => { KD().src=v; UI.absDate=""; touch(); render(); };
A.absPick = v => { UI.absDate=v; UI.absMonth=v.slice(0,7); render(); };
A.absNav = dlt => { const p=P(); const ds_=absDates(p,p.semester); const i=ds_.indexOf(UI.absDate)+(+dlt); if(ds_[i]){ UI.absDate=ds_[i]; UI.absMonth=ds_[i].slice(0,7); render(); } };
A.absToday = () => { const p=P(); const ds_=absDates(p,p.semester); const td=today(); const x=ds_.includes(td)?td:(ds_.filter(d=>d<=td).pop()||ds_[0]); if(x){ UI.absDate=x; UI.absMonth=x.slice(0,7); render(); if(x!==td) toast("Hari ini bukan jadwal — ditampilkan tanggal terdekat"); } };
A.absExtra = v => { if(!v) return; const p=P(); const [a,b]=semRange(p.semester); if(v<a||v>b) return toast(`Tanggal di luar rentang semester ${p.semester}`,"bad"); const kd=KD(); if(!kd.absen[v]) kd.absen[v]={}; UI.absDate=v; UI.absMonth=v.slice(0,7); touch(); render(); toast("Tanggal tambahan disimpan (semua hadir) — ubah status yang perlu","good"); };
A.absMonth = m => { UI.absMonth=m; render(); };
A.absAllH = () => { const kd=KD(); kd.absen[UI.absDate]=kd.absen[UI.absDate]||{}; touch(); render(); toast("Tanggal ini disimpan. Murid yang belum diubah dianggap hadir.","good"); };
A.absDelDay = async () => { if(!await ask("Hapus absensi?",`Catatan absensi ${fmtHari(UI.absDate)} akan dihapus.`,"Hapus",true)) return; const kd=KD(); delete kd.absen[UI.absDate]; delete kd.ket[UI.absDate]; touch(); render(); };
function absPut(d,id,s){ const kd=KD(); const r=kd.absen[d]=kd.absen[d]||{}; if(s==="H") delete r[id]; else r[id]=s; touch(); }
A.absSet = arg => { const [id,s]=arg.split("|"); absPut(UI.absDate,id,s); render(); };
A.absCycle = arg => { const [d,id]=arg.split("|"); const kd=KD(); const cur=kd.absen[d]?stOf(kd,d,id):null; absPut(d,id, cur?ABS_NEXT[cur]:"H"); render(); };
A.absKet = (v,el) => { const kd=KD(); const d=UI.absDate; kd.ket[d]=kd.ket[d]||{}; kd.ket[d][el.dataset.arg]=v; if(!kd.absen[d]) kd.absen[d]={}; touch(); };
A.absBatas = v => { KD().batas=Math.max(0,Math.min(100,num(v)||80)); touch(); render(); };

/* --- dokumen Word --- */
function absMonthDoc(p, month, blank){
  const kd=KD(p); const dates=absDates(p,p.semester).filter(x=>x.slice(0,7)===month); const nm=`${BULAN[+month.slice(5)-1]} ${month.slice(0,4)}`;
  const rows=kd.murid.map((m,i)=>{ const c={H:0,S:0,I:0,A:0}; const cells=dates.map(x=>{ if(blank||!kd.absen[x]) return "<td></td>"; const s=stOf(kd,x,m.id); c[s]++; return `<td class="c"${s!=="H"?' style="background:#F3E3C3"':""}>${s==="H"?"•":s}</td>`; }).join("");
    return `<tr><td class="c">${i+1}</td><td>${esc(m.nis||"")}</td><td>${esc(m.nama)}</td><td class="c">${esc(m.jk||"")}</td>${cells}<td class="c">${blank?"":c.S||""}</td><td class="c">${blank?"":c.I||""}</td><td class="c">${blank?"":c.A||""}</td></tr>`; }).join("");
  return {landscape:true, html:`<h1>Daftar Hadir Murid</h1><h2>Bulan ${nm} — Semester ${p.semester} ${esc(S.profil.tahun)}</h2>${docIdent(p,[["Rombel",rLabel(p)],["Jumlah Murid",`${kd.murid.length} (L ${kd.murid.filter(m=>m.jk==="L").length}, P ${kd.murid.filter(m=>m.jk==="P").length})`]])}
    <table class="small"><tr><th rowspan="2">No</th><th rowspan="2">NIS</th><th rowspan="2">Nama Murid</th><th rowspan="2">L/P</th><th colspan="${Math.max(1,dates.length)}">Tanggal</th><th colspan="3">Jumlah</th></tr><tr>${dates.map(x=>`<th>${pd(x).getUTCDate()}</th>`).join("")||"<th></th>"}<th>S</th><th>I</th><th>A</th></tr>${rows}</table>
    <p>Keterangan: • = hadir, S = sakit, I = izin, A = alpa (tanpa keterangan).</p>${docSign()}`};
}
function absSemDoc(p){ const kd=KD(p); const R=absRekap(p,p.semester);
  return {html:`<h1>Rekap Kehadiran Murid</h1><h2>Semester ${p.semester} — Tahun Ajaran ${esc(S.profil.tahun)}</h2>${docIdent(p,[["Rombel",rLabel(p)],["Hari tercatat",`${R.dates.length} hari`]])}
    <table><tr><th>No</th><th>NIS</th><th>Nama Murid</th><th>L/P</th><th>H</th><th>S</th><th>I</th><th>A</th><th>% Hadir</th><th>Keterangan</th></tr>${R.rows.map((r,i)=>`<tr><td class="c">${i+1}</td><td>${esc(r.m.nis||"")}</td><td>${esc(r.m.nama)}</td><td class="c">${esc(r.m.jk||"")}</td><td class="c">${r.c.H}</td><td class="c">${r.c.S}</td><td class="c">${r.c.I}</td><td class="c">${r.c.A}</td><td class="c">${fx(r.pct,1)}</td><td>${R.dates.length&&(r.pct<kd.batas||r.c.A>=3)?"Perlu perhatian":"Baik"}</td></tr>`).join("")}</table>${docSign()}`}; }
D.absensi = (all) => { const p=P(); const kd=KD(p); if(!kd.murid.length) return [{html:"<p>Daftar murid belum diisi.</p>"}]; const months=[...new Set(absDates(p,p.semester).filter(d=>kd.absen[d]).map(d=>d.slice(0,7)))]; const m=!all && UI.absMonth && months.includes(UI.absMonth)?[UI.absMonth]:months; return [...m.map(x=>absMonthDoc(p,x,false)), absSemDoc(p)]; };
A.absBlank = () => { const p=P(); if(!UI.absMonth) return; downloadWord(`Daftar Hadir Kosong - ${rLabel(p)} ${BULAN[+UI.absMonth.slice(5)-1]} ${UI.absMonth.slice(0,4)}`, [absMonthDoc(p,UI.absMonth,true)]); };

/* --- dipakai di Analisis Butir Soal --- */
A.anaFromRoster = () => { const p=P(), kd=KD(p), a=p.analisis; if(!kd.murid.length) return toast("Daftar murid rombel ini masih kosong (isi di Langkah 13 · Absensi Murid)","bad"); if(!a.butir.length) return toast("Buat baris butir terlebih dahulu (bagian A)","bad");
  const have=new Set(a.siswa.map(s=>s.nama)); let n=0; kd.murid.forEach(m=>{ if(!have.has(m.nama)){ a.siswa.push({nama:m.nama,jaw:[]}); n++; } }); touch(); render(); toast(n?`${n} nama murid ditambahkan — isi jawabannya di tabel`:"Semua nama sudah ada", n?"good":""); };
/* =====================================================================
   FITUR TAMBAHAN: Silabus · Administrasi Kelas · Daftar Nilai ·
   Paket Siap Supervisi · Beranda
   ===================================================================== */

/* ================= 1. SILABUS (di Langkah 6) ================= */
STEPS.find(s=>s.id==="prota").t = "Prota & Silabus";
GUIDE.prota = [...GUIDE.prota, "<b>Silabus</b> disusun otomatis dari CP, ATP, DPL, Modul Ajar, Rencana Asesmen, dan KKTP. Kolom kegiatan, asesmen, dan sumber belajar bisa diedit (✏️) — kosongkan untuk kembali ke teks otomatis."];
const cut = (s,n) => { s=String(s||"").replace(/\s+\n/g,"\n").trim(); return s.length>n ? s.slice(0,n).replace(/\s+\S*$/,"")+"…" : s; };
function modField(p,id,key){ const m=p.modul.data[id]; if(!m||!m.bag) return ""; for(const sec of Object.values(m.bag)){ const f=(sec||[]).find(x=>x.key===key); if(f) return f.isi; } return ""; }
function silAuto(p,r){
  const ped=modField(p,r.id,"pedagogis"), media=modField(p,r.id,"media");
  const a=p.asesmen[r.id], k=p.kktp[r.id];
  return {
    kegiatan: ped ? cut(ped,320) : "Pembelajaran mendalam (berkesadaran, bermakna, menggembirakan): memahami konsep, mengaplikasikan melalui diskusi/praktik/proyek, dan merefleksikan hasil belajar.",
    asesmen: a ? cut(`Awal: ${a.diagnostik}\nFormatif: ${a.formatif}\nSumatif: ${a.sumatif}`,360) : k ? `Rubrik KKTP: ${k.kriteria.map(x=>x.indikator).join("; ")}` : "Awal: tanya jawab/diagnostik singkat\nFormatif: observasi, LKPD, umpan balik\nSumatif: tes tertulis/produk/unjuk kerja",
    sumber: media ? cut(media,260) : `Buku Panduan Guru & Buku Murid ${p.mapel} Kelas ${p.kelas} (Kemendikdasmen); lingkungan sekitar; sumber digital yang relevan.`
  };
}
function silVal(p,r,f){ const o=(p.silabus||{})[r.id]||{}; return o[f] || silAuto(p,r)[f]; }
function silabusCard(p){
  p.silabus=p.silabus||{};
  const dpl=(p.dpl||[]).map(x=>x.split(": ")[1]).join(", ")||"-";
  return `<div class="card"><div class="card-h"><div><span class="tag code">⚙ Tanpa AI</span><h3 style="margin-top:6px">Silabus</h3><p>Disusun dari CP, ATP, DPL (${esc(dpl)}), Modul Ajar, Rencana Asesmen, dan KKTP. Teks abu-abu = otomatis; ketik untuk mengganti.</p></div><div class="acts"><button class="btn sm" data-act="silWord">⬇ Word Silabus</button></div></div>
  <div class="tbl-w" style="max-height:620px"><table class="tb"><thead><tr><th class="c">TP</th><th>Elemen · Lingkup Materi</th><th class="c">JP</th><th style="min-width:230px">Kegiatan Pembelajaran</th><th style="min-width:230px">Asesmen</th><th style="min-width:200px">Sumber Belajar</th></tr></thead><tbody>
  ${p.atp.map((r,i)=>{ if(semOnly(p)&&r.semester!==p.semester) return ""; const o=p.silabus[r.id]||{}; const au=silAuto(p,r); return `<tr><td class="c"><b>${i+1}</b><br><span class="mini">${r.semester}</span></td><td><span class="mini">${esc(r.elemen)}</span><br><b>${esc(r.materi)}</b><br><span class="mini">${esc(cut(r.tp,140))}</span></td><td class="c">${r.jp}</td>${["kegiatan","asesmen","sumber"].map(f=>`<td><div class="row" style="flex-wrap:nowrap;align-items:flex-start">${o[f]?'<span title="Diedit manual">✏️</span>':""}<textarea class="in sm" rows="4" data-b="P.silabus.${r.id}.${f}" data-rr-blur placeholder="${esc(au[f])}">${esc(o[f]||"")}</textarea></div></td>`).join("")}</tr>`; }).join("")}
  </tbody></table></div></div>`;
}
function silabusDoc(p){
  const el=p.cp.elemen; const dpl=(p.dpl||[]).map(x=>x.split(": ")[1]).join(", ")||"-";
  const groups=[]; p.atp.forEach(r=>{ if(semOnly(p)&&r.semester!==p.semester) return; let g=groups.find(x=>x.el===r.elemen); if(!g){ g={el:r.elemen,rows:[]}; groups.push(g); } g.rows.push(r); });
  const body=groups.map(g=>{ const cp=(el.find(e=>e.nama===g.el)||{}).teks||""; return g.rows.map((r,k)=>`<tr>${k===0?`<td rowspan="${g.rows.length}"><b>${esc(g.el||"-")}</b><br>${nl2br(cut(cp,600))}</td>`:""}<td class="c">${p.atp.indexOf(r)+1}</td><td>${esc(r.tp)}</td><td>${esc(r.materi)}</td><td>${esc(dpl)}${isMad()&&r.cinta?`<br><i>Panca Cinta: ${esc(r.cinta)}</i>`:""}</td><td>${nl2br(silVal(p,r,"kegiatan"))}</td><td>${nl2br(silVal(p,r,"asesmen"))}</td><td class="c">${r.jp} JP<br>${r.semester}</td><td>${nl2br(silVal(p,r,"sumber"))}</td></tr>`).join(""); }).join("");
  return {landscape:true, html:`<h1>Silabus</h1><h2>${esc(p.mapel)} — Kelas ${esc(p.kelas)} / Fase ${faseOf(p.kelas)} — Tahun Ajaran ${esc(S.profil.tahun)}</h2>${docIdent(p,[["Sumber CP",p.cp.sumber]])}<table class="small"><tr><th style="width:17%">Elemen & Capaian Pembelajaran</th><th>TP</th><th style="width:15%">Tujuan Pembelajaran</th><th>Lingkup Materi</th><th>Dimensi Profil Lulusan${isMad()?" & Panca Cinta":""}</th><th style="width:15%">Kegiatan Pembelajaran</th><th style="width:14%">Asesmen</th><th>Alokasi Waktu</th><th style="width:11%">Sumber Belajar</th></tr>${body}</table>${docSign()}`};
}
const _vProta=V.prota; V.prota = () => { const h=_vProta(); return needATP()? h : h + silabusCard(P()); };
const _dProta=D.prota; D.prota = () => { const p=P(); return [..._dProta(), ...(p.atp.length?[silabusDoc(p)]:[])]; };
A.silWord = () => { const p=P(); downloadWord(`Silabus - ${p.mapel} Kelas ${p.kelas}`, [silabusDoc(p)]); };

/* ================= 5. DAFTAR NILAI LENGKAP ================= */
function daftarNilaiDoc(p){
  const G=raporGab(p); if(!G) return null; const kd=KD(p,false); const ros=kd?kd.murid:[];
  const info=nama=>ros.find(m=>normNama(m.nama)===normNama(nama))||{};
  return {landscape:true, html:`<h1>Daftar Nilai</h1><h2>${esc(p.mapel)} — Kelas ${esc(p.kelas)}${activeRombel(p)?" "+esc(activeRombel(p)):""} — Semester ${esc(p.semester)} ${esc(S.profil.tahun)}</h2>${docIdent(p,[["Batas Ketercapaian",G.batas]])}
  <table class="small"><tr><th rowspan="2">No</th><th rowspan="2">NIS</th><th rowspan="2">Nama Murid</th><th rowspan="2">L/P</th><th colspan="${G.sets.length}">Nilai Asesmen</th><th rowspan="2">Rata-rata</th><th rowspan="2">Nilai Rapor (berbobot)</th><th rowspan="2">Keterangan</th></tr>
  <tr>${G.sets.map(x=>`<th>${esc(x.s.nama)}<br><span style="font-weight:normal">${esc(x.s.jenis.replace(/ \(.*\)/,""))}${x.s.tgl?"<br>"+fmtTglS(x.s.tgl):""}<br>bobot ${G.W(x)}</span></th>`).join("")}</tr>
  ${G.murid.map(m=>{ const inf=info(m.nama); const vals=m.per.filter(Boolean).map(t=>t.m.nilai); const low=gabCaps(G,m).some(g=>m.cap[g.key]<G.batas); return `<tr><td class="c">${m.i+1}</td><td>${esc(inf.nis||"")}</td><td>${esc(m.nama)}</td><td class="c">${esc(inf.jk||"")}</td>${m.per.map(t=>`<td class="c">${t?Math.round(t.m.nilai):"-"}</td>`).join("")}<td class="c">${vals.length?fx(mean(vals),1):"-"}</td><td class="c"><b>${Math.round(m.nilai)}</b></td><td>${m.missing.length?"Belum ikut: "+esc(m.missing.join(", "))+". ":""}${low?"Remedial":m.nilai>=86?"Pengayaan":"Tuntas"}</td></tr>`; }).join("")}
  <tr><td colspan="4" class="c"><b>Rata-rata kelas</b></td>${G.sets.map((x,j)=>{ const v=G.murid.map(m=>m.per[j]).filter(Boolean).map(t=>t.m.nilai); return `<td class="c">${v.length?fx(mean(v),1):"-"}</td>`; }).join("")}<td></td><td class="c"><b>${fx(mean(G.murid.map(m=>m.nilai)),1)}</b></td><td></td></tr></table>
  <p>Nilai rapor = rata-rata berbobot sesuai bobot tiap asesmen (bobot 0 tidak dihitung).</p>${docSign()}`};
}
A.dnWord = () => { const p=P(); const d=daftarNilaiDoc(p); if(!d) return toast("Belum ada asesmen yang lengkap","bad"); downloadWord(`Daftar Nilai - ${p.mapel} Kelas ${p.kelas}`, [d]); };
const _setsCard=anaSetsCard; anaSetsCard = p => _setsCard(p).replace('<button class="btn pri" data-act="anaNew">＋ Asesmen Baru</button>','<button class="btn" data-act="dnWord" title="Semua asesmen per murid dalam satu dokumen">⬇ Daftar Nilai</button><button class="btn pri" data-act="anaNew">＋ Asesmen Baru</button>');

/* ================= 2. ADMINISTRASI KELAS (di Langkah 13) ================= */
STEPS.find(s=>s.id==="absensi").t = "Absensi & Adm. Kelas";
GUIDE.absensi = [...GUIDE.absensi, "Tab <b>Administrasi Kelas</b>: jadwal piket (dibagi otomatis, seimbang L/P), denah tempat duduk (klik dua kursi untuk menukar), struktur organisasi kelas, dan tata tertib/kesepakatan kelas — semua siap unduh Word."];
const ORG_ROLES = ["Ketua Kelas","Wakil Ketua Kelas","Sekretaris 1","Sekretaris 2","Bendahara 1","Bendahara 2","Seksi Kebersihan","Seksi Keamanan & Ketertiban","Seksi Keagamaan","Seksi Olahraga & Kesehatan","Seksi Kesenian"];
const TATIB_DEF = "1. Datang tepat waktu sebelum bel masuk berbunyi.\n2. Berdoa bersama sebelum dan sesudah belajar.\n3. Mengenakan seragam sesuai ketentuan sekolah.\n4. Menjaga kebersihan kelas dan melaksanakan piket sesuai jadwal.\n5. Mendengarkan ketika guru atau teman berbicara.\n6. Mengangkat tangan sebelum bertanya atau berpendapat.\n7. Menghargai perbedaan dan tidak mengejek teman.\n8. Meminta izin ketika akan meninggalkan kelas.\n9. Menjaga barang milik sendiri, teman, dan sekolah.\n10. Menggunakan gawai hanya untuk belajar dan atas izin guru.";
const KONS_DEF = "1. Teguran lisan dan pengingat kesepakatan.\n2. Refleksi tertulis tentang perilaku dan rencana perbaikan.\n3. Tugas kebaikan untuk kelas (mis. membantu merapikan kelas).\n4. Pemberitahuan kepada wali kelas/orang tua bila berulang.";
function admKD(p){ const kd=KD(p); kd.adm=kd.adm||{}; const a=kd.adm; if(!a.piket) a.piket={hari:5,map:{}}; if(!a.denah) a.denah={kol:4,per:2,mode:"urut",order:[]}; if(!a.org) a.org={wali:S.profil.guru||"",roles:{}}; if(a.tatib==null) a.tatib=TATIB_DEF; if(a.kons==null) a.kons=KONS_DEF; return a; }
const mName = (kd,id) => (kd.murid.find(m=>m.id===id)||{}).nama || "";
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function interleaveLP(list){ const L=list.filter(m=>m.jk==="L"), Pp=list.filter(m=>m.jk==="P"), X=list.filter(m=>m.jk!=="L"&&m.jk!=="P"); const out=[]; while(L.length||Pp.length){ if(L.length) out.push(L.shift()); if(Pp.length) out.push(Pp.shift()); } return out.concat(X); }
function genPiket(kd,a,random){ const days=HARI_AJAR.slice(0,a.piket.hari); const list=interleaveLP(random?shuffle(kd.murid):kd.murid); const map={}; days.forEach(d=>map[d]=[]); list.forEach((m,i)=>map[days[i%days.length]].push(m.id)); a.piket.map=map; }
function genDenah(kd,a){ let list=kd.murid.slice(); if(a.denah.mode==="acak") list=shuffle(list); if(a.denah.mode==="lp") list=interleaveLP(shuffle(list)); a.denah.order=list.map(m=>m.id); }
function syncAdm(kd,a){ // pastikan murid baru/terhapus ikut
  const ids=kd.murid.map(m=>m.id);
  const inP=Object.values(a.piket.map||{}).flat(); if(!Object.keys(a.piket.map||{}).length || ids.some(id=>!inP.includes(id)) || inP.some(id=>!ids.includes(id))){ const days=HARI_AJAR.slice(0,a.piket.hari); const map={}; days.forEach(d=>map[d]=(a.piket.map&&a.piket.map[d]||[]).filter(id=>ids.includes(id))); ids.filter(id=>!Object.values(map).flat().includes(id)).forEach(id=>{ const d=days.reduce((x,y)=>map[y].length<map[x].length?y:x,days[0]); map[d].push(id); }); a.piket.map=map; }
  const o=(a.denah.order||[]).filter(id=>id==null||ids.includes(id)); ids.forEach(id=>{ if(!o.includes(id)) o.push(id); }); a.denah.order=o;
}
function denahGrid(kd,a,forDoc){
  const kol=Math.max(1,+a.denah.kol||4), per=Math.max(1,+a.denah.per||2); const perRow=kol*per; const n=Math.max(a.denah.order.length, kd.murid.length); const rows=Math.ceil(n/perRow)||1;
  let h=""; for(let r=0;r<rows;r++){ h+="<tr>"; for(let c=0;c<kol;c++){ let seats=""; for(let s=0;s<per;s++){ const idx=r*perRow+c*per+s; const id=a.denah.order[idx]; const nm=id?mName(kd,id):""; const no=id?kd.murid.findIndex(m=>m.id===id)+1:""; seats+= forDoc ? `<td class="c" style="height:34pt;width:${Math.floor(100/perRow)}%;font-size:9.5pt">${nm?`${no}. ${esc(nm)}`:"&nbsp;"}</td>` : `<button class="btn sm" data-act="denahPick" data-arg="${idx}" style="flex:1;min-height:52px;white-space:normal;line-height:1.2;${UI.denahSel===idx?"background:var(--teal);color:#fff;border-color:var(--teal)":nm?"":"color:var(--faint);border-style:dashed"}">${nm?`<span class="mini" style="color:inherit;opacity:.7">${no}</span><br>${esc(nm)}`:"kosong"}</button>`; }
      h+= forDoc ? seats + (c<kol-1?`<td style="border:none;width:2%"></td>`:"") : `<td style="padding:6px"><div style="display:flex;gap:4px;background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:5px">${seats}</div></td>`; }
    h+="</tr>"; }
  return h;
}
function admView(p){
  const kd=KD(p); if(!kd.murid.length) return `<div class="empty"><b>Daftar murid belum diisi</b>Isi daftar murid di tab Absensi terlebih dahulu.<br><br><button class="btn pri" data-act="absTab" data-arg="abs">Ke tab Absensi</button></div>`;
  const a=admKD(p); syncAdm(kd,a);
  const days=HARI_AJAR.slice(0,a.piket.hari); const optM=sel=>`<option value="">—</option>${kd.murid.map(m=>`<option value="${m.id}" ${m.id===sel?"selected":""}>${esc(m.nama)}</option>`).join("")}`;
  return `<div class="card"><div class="card-h"><div><h3>Jadwal Piket Kelas</h3><p>Dibagi otomatis & seimbang laki-laki/perempuan. Ubah hari tiap murid di bawah bila perlu.</p></div><div class="acts"><select class="in sm" style="width:auto" data-act-change="piketHari"><option value="5" ${a.piket.hari==5?"selected":""}>Senin–Jumat</option><option value="6" ${a.piket.hari==6?"selected":""}>Senin–Sabtu</option></select><button class="btn sm" data-act="piketGen" data-arg="urut">Urut absen</button><button class="btn sm gold" data-act="piketGen" data-arg="acak">🎲 Acak ulang</button><button class="btn sm" data-act="admWord" data-arg="piket">⬇ Word</button></div></div>
    <div style="display:grid;grid-template-columns:repeat(${days.length},minmax(0,1fr));gap:10px">${days.map(d=>`<div style="border:1px solid var(--line);border-radius:16px;padding:10px;background:var(--card)"><b style="color:var(--teal-h)">${d}</b> <span class="mini">(${a.piket.map[d].length})</span><div style="margin-top:6px">${a.piket.map[d].map(id=>{ const m=kd.murid.find(x=>x.id===id); return `<div class="row" style="flex-wrap:nowrap;gap:4px;margin:3px 0"><span style="flex:1;font-size:13px">${esc(m.nama)} <span class="mini">${m.jk||""}</span></span><select class="in sm" style="width:auto;padding:2px 4px;font-size:11px" data-act-change="piketMove" data-arg="${id}">${days.map(x=>`<option ${x===d?"selected":""}>${x}</option>`).join("")}</select></div>`; }).join("")}</div></div>`).join("")}</div></div>
  <div class="card"><div class="card-h"><div><h3>Denah Tempat Duduk</h3><p>Klik satu kursi lalu kursi lain untuk menukar posisi. Nomor = nomor absen.</p></div><div class="acts"><span class="mini">Kolom meja</span><input class="in sm num" type="number" min="1" max="8" value="${a.denah.kol}" data-act-change="denahKol"><span class="mini">Kursi/meja</span><input class="in sm num" type="number" min="1" max="3" value="${a.denah.per}" data-act-change="denahPer"><select class="in sm" style="width:auto" data-act-change="denahMode">${[["urut","Urut absen"],["acak","Acak"],["lp","Selang L/P"]].map(([v,t])=>`<option value="${v}" ${a.denah.mode===v?"selected":""}>${t}</option>`).join("")}</select><button class="btn sm gold" data-act="denahGen">↻ Susun ulang</button><button class="btn sm" data-act="admWord" data-arg="denah">⬇ Word</button></div></div>
    <div style="text-align:center;margin-bottom:10px"><span class="badge info" style="padding:7px 40px;font-size:12px">PAPAN TULIS · MEJA GURU</span></div>
    <div class="tbl-w" style="border:none;background:transparent"><table style="width:100%;border-collapse:separate">${denahGrid(kd,a,false)}</table></div></div>
  <div class="card"><div class="card-h"><div><h3>Struktur Organisasi Kelas</h3><p>Pilih murid untuk tiap jabatan.</p></div><div class="acts"><button class="btn sm" data-act="admWord" data-arg="org">⬇ Word</button></div></div>
    <div class="grid g3">${field("Wali Kelas", `<input class="in" data-act-change="orgWali" value="${esc(a.org.wali)}">`)}${ORG_ROLES.map(r=>field(r, `<select class="in" data-act-change="orgSet" data-arg="${esc(r)}">${optM(a.org.roles[r])}</select>`)).join("")}</div></div>
  <div class="card"><div class="card-h"><div><h3>Tata Tertib & Kesepakatan Kelas</h3><p>Ubah sesuai kesepakatan bersama murid.</p></div><div class="acts"><button class="btn sm" data-act="tatibReset">↺ Teks bawaan</button><button class="btn sm" data-act="admWord" data-arg="tatib">⬇ Word</button></div></div>
    <div class="grid g2">${field("Tata Tertib / Kesepakatan", `<textarea class="in" rows="11" data-act-change="tatibSet" data-arg="tatib">${esc(a.tatib)}</textarea>`)}${field("Konsekuensi Edukatif yang Disepakati", `<textarea class="in" rows="11" data-act-change="tatibSet" data-arg="kons">${esc(a.kons)}</textarea>`)}</div></div>
  <div class="row"><button class="btn pri" data-act="admWord" data-arg="all">⬇ Unduh semua administrasi kelas</button></div>`;
}
const admTitle = p => `${rLabel(p)} — Tahun Ajaran ${esc(S.profil.tahun)}`;
const signWali = (a) => `<br><table class="nob"><tr><td style="width:55%"></td><td class="c">${esc(S.profil.kota||"..........")}, ${esc(S.profil.tglTtd?fmtTgl(S.profil.tglTtd):"....................")}<br>Wali Kelas<br><br><br><br><b><u>${esc(a.org.wali||"....................................")}</u></b></td></tr></table>`;
function admDocs(p,which){
  const kd=KD(p), a=admKD(p); syncAdm(kd,a); const days=HARI_AJAR.slice(0,a.piket.hari); const out=[];
  if(which==="piket"||which==="all"){ const max=Math.max(...days.map(d=>a.piket.map[d].length)); out.push({html:`<h1>Jadwal Piket Kelas</h1><h2>${admTitle(p)}</h2><table><tr><th>No</th>${days.map(d=>`<th>${d}</th>`).join("")}</tr>${Array.from({length:max},(_,i)=>`<tr><td class="c">${i+1}</td>${days.map(d=>`<td>${esc(mName(kd,a.piket.map[d][i]))}</td>`).join("")}</tr>`).join("")}</table><p><b>Tugas piket:</b> menyapu & merapikan kelas, membersihkan papan tulis, membuang sampah, merapikan meja-kursi, dan memastikan jendela/lampu tertutup saat pulang.</p>${signWali(a)}`}); }
  if(which==="denah"||which==="all"){ out.push({landscape:true, html:`<h1>Denah Tempat Duduk</h1><h2>${admTitle(p)}</h2><table><tr><td class="c" colspan="${(+a.denah.kol)*(+a.denah.per)+(+a.denah.kol)-1}" style="background:#FCE4D2"><b>PAPAN TULIS · MEJA GURU</b></td></tr>${denahGrid(kd,a,true)}</table>${signWali(a)}`}); }
  if(which==="org"||which==="all"){ const R=r=>esc(mName(kd,a.org.roles[r])||"...................."); const box=(t,n)=>`<td class="c" style="border:1px solid #000;padding:6pt"><b>${t}</b><br>${n}</td>`;
    out.push({html:`<h1>Struktur Organisasi Kelas</h1><h2>${admTitle(p)}</h2><table class="nob"><tr><td></td>${box("Wali Kelas",esc(a.org.wali||"...................."))}<td></td></tr><tr><td colspan="3" class="c">│</td></tr><tr><td></td>${box("Ketua Kelas",R("Ketua Kelas"))}<td></td></tr><tr><td colspan="3" class="c">│</td></tr><tr><td></td>${box("Wakil Ketua Kelas",R("Wakil Ketua Kelas"))}<td></td></tr></table><br><table class="nob"><tr>${box("Sekretaris",R("Sekretaris 1")+"<br>"+R("Sekretaris 2"))}<td style="width:4%"></td>${box("Bendahara",R("Bendahara 1")+"<br>"+R("Bendahara 2"))}</tr></table><br><table><tr>${ORG_ROLES.slice(6).map(r=>`<th>${r}</th>`).join("")}</tr><tr>${ORG_ROLES.slice(6).map(r=>`<td class="c">${R(r)}</td>`).join("")}</tr></table>${signWali(a)}`}); }
  if(which==="tatib"||which==="all"){ out.push({html:`<h1>Tata Tertib & Kesepakatan Kelas</h1><h2>${admTitle(p)}</h2><h3>Kami warga kelas sepakat untuk:</h3><p class="pre">${nl2br(a.tatib)}</p><h3>Konsekuensi edukatif bila kesepakatan dilanggar:</h3><p class="pre">${nl2br(a.kons)}</p><br><p>Disepakati bersama oleh seluruh warga kelas.</p><table class="nob"><tr><td class="c" style="width:50%">Ketua Kelas<br><br><br><br><b><u>${esc(mName(kd,a.org.roles["Ketua Kelas"])||"....................")}</u></b></td><td class="c">Wali Kelas<br><br><br><br><b><u>${esc(a.org.wali||"....................")}</u></b></td></tr></table>`}); }
  return out;
}
A.admWord = w => { const p=P(); if(!KD(p).murid.length) return toast("Isi daftar murid dulu","bad"); const nm={piket:"Jadwal Piket",denah:"Denah Tempat Duduk",org:"Struktur Organisasi Kelas",tatib:"Tata Tertib Kelas",all:"Administrasi Kelas"}[w]; downloadWord(`${nm} - ${rLabel(p)}`, admDocs(p,w)); };
A.absTab = t => { UI.absTab=t; render(); };
A.piketHari = v => { const p=P(), kd=KD(p), a=admKD(p); a.piket.hari=+v; genPiket(kd,a,false); touch(); render(); };
A.piketGen = m => { const p=P(); genPiket(KD(p),admKD(p),m==="acak"); touch(); render(); };
A.piketMove = (v,el) => { const a=admKD(P()); const id=el.dataset.arg; Object.keys(a.piket.map).forEach(d=>a.piket.map[d]=a.piket.map[d].filter(x=>x!==id)); a.piket.map[v].push(id); touch(); render(); };
A.denahKol = v => { admKD(P()).denah.kol=Math.max(1,Math.min(8,+v||4)); touch(); render(); };
A.denahPer = v => { admKD(P()).denah.per=Math.max(1,Math.min(3,+v||2)); touch(); render(); };
A.denahMode = v => { const p=P(), a=admKD(p); a.denah.mode=v; genDenah(KD(p),a); touch(); render(); };
A.denahGen = () => { const p=P(); genDenah(KD(p),admKD(p)); UI.denahSel=null; touch(); render(); };
A.denahPick = idx => { idx=+idx; const a=admKD(P()); if(UI.denahSel==null){ UI.denahSel=idx; render(); return; } if(UI.denahSel!==idx){ const o=a.denah.order; [o[UI.denahSel],o[idx]]=[o[idx],o[UI.denahSel]]; touch(); } UI.denahSel=null; render(); };
A.orgWali = v => { admKD(P()).org.wali=v; touch(); };
A.orgSet = (v,el) => { admKD(P()).org.roles[el.dataset.arg]=v; touch(); };
A.tatibSet = (v,el) => { admKD(P())[el.dataset.arg]=v; touch(); };
A.tatibReset = async () => { if(!await ask("Kembalikan teks bawaan?","Tata tertib & konsekuensi akan diganti teks bawaan.","Kembalikan")) return; const a=admKD(P()); a.tatib=TATIB_DEF; a.kons=KONS_DEF; touch(); render(); };
const _vAbs=V.absensi; V.absensi = () => { const n=needPaket(); if(n) return n; const t=UI.absTab||"abs";
  return `<div class="row" style="margin-bottom:16px"><button class="btn ${t==="abs"?"pri":""}" data-act="absTab" data-arg="abs">🗓 Absensi Murid</button><button class="btn ${t==="admin"?"pri":""}" data-act="absTab" data-arg="admin">📋 Administrasi Kelas</button></div>` + (t==="admin" ? rombelBar(P())+admView(P()) : _vAbs()); };
const _dAbs=D.absensi; D.absensi = (all) => (UI.absTab==="admin" && KD(P()).murid.length) ? admDocs(P(),"all") : _dAbs(all);

/* ================= 3. PAKET SIAP SUPERVISI ================= */
function supItems(p){
  const kd=KD(p,false); const hasMod=p.atp.filter(r=>modDone(p.modul.data[r.id])); const hasLk=p.atp.filter(r=>p.lkpd.data[r.id]); const G=raporGab(p); const a1=effSum(p,"Ganjil"), a2=effSum(p,"Genap");
  const jurOk = !!p.promes;
  return [
    {id:"kal", t:"Rincian Hari & Jam Efektif", ok:a1.pert+a2.pert>0, get:()=>D.kalender()},
    {id:"cp", t:"Capaian Pembelajaran", ok:p.cp.elemen.length>0, note:p.cp.draft?"masih DRAF AI":"", get:()=>D.cp()},
    {id:"atp", t:"Alur Tujuan Pembelajaran", ok:p.atp.length>0, get:()=>D.atp()},
    {id:"prota", t:"Program Tahunan", ok:p.atp.length>0, get:()=>_dProta()},
    {id:"sil", t:"Silabus", ok:p.atp.length>0, get:()=>[silabusDoc(p)]},
    {id:"promes", t:`Program Semester (${p.semester})`, ok:!!p.promes, note:promesStale(p)?"perlu disebar ulang":"", get:()=>D.promes()},
    {id:"kktp", t:"KKTP", ok:p.atp.some(r=>p.kktp[r.id]), note:`${p.atp.filter(r=>p.kktp[r.id]).length}/${p.atp.length} TP`, get:()=>D.kktp()},
    {id:"modul", t:"Modul Ajar", ok:hasMod.length>0, note:`${hasMod.length} TP`, get:()=>hasMod.map(r=>({html:modulDocHTML(p,r.id,false)+docSign()}))},
    {id:"lkpd", t:"LKPD", ok:hasLk.length>0, note:`${hasLk.length} TP`, get:()=>hasLk.map(r=>({html:lkpdDocHTML(p,r.id)}))},
    {id:"ases", t:"Rencana Asesmen", ok:p.atp.some(r=>p.asesmen[r.id]), get:()=>D.asesmen()},
    {id:"ana", t:"Analisis Butir Soal", ok:p.anaSets.some(s=>anaCompute(s)), note:`${p.anaSets.filter(s=>anaCompute(s)).length} asesmen`, get:()=>p.anaSets.filter(s=>anaCompute(s)).flatMap(s=>{ const keep=p.anaAktif, v=UI.anaView; p.anaAktif=s.id; linkAna(p); UI.anaView="set"; const d=D.analisis().slice(0,1); p.anaAktif=keep; linkAna(p); UI.anaView=v; d[0].html=`<p class="c"><b>${esc(s.nama)} — ${esc(s.jenis)}</b></p>`+d[0].html; return d; })},
    {id:"dn", t:"Daftar Nilai", ok:!!G, get:()=>[daftarNilaiDoc(p)]},
    {id:"rapor", t:"Nilai & Deskripsi Rapor", ok:!!G, get:()=>[raporGabDoc(p,G)]},
    {id:"abs", t:"Daftar Hadir & Rekap Kehadiran", ok:!!(kd&&kd.murid.length&&Object.keys(kd.absen).length), get:()=>{ const v=UI.absTab; UI.absTab="abs"; const d=_dAbs(true); UI.absTab=v; return d; }},
    {id:"jur", t:"Jurnal Mengajar", ok:!!jurOk, get:()=>{ const m=UI.jurMonth; UI.jurMonth=""; const d=D.jurnal(); UI.jurMonth=m; return d; }},
    {id:"adm", t:"Administrasi Kelas (piket, denah, struktur, tata tertib)", ok:!!(kd&&kd.murid.length), get:()=>admDocs(p,"all")}
  ];
}
function supCover(p, list){
  const pr=S.profil;
  return [{noKop:true, html:`<br><br><p class="c" style="font-size:13pt"><b>${esc((pr.sekolah||"NAMA SEKOLAH").toUpperCase())}</b></p><br><br><br><p class="c" style="font-size:22pt"><b>PERANGKAT PEMBELAJARAN</b></p><p class="c" style="font-size:13pt">Kurikulum Merdeka · Pendekatan Pembelajaran Mendalam${isMad()?" · Kurikulum Berbasis Cinta":""}</p><br><br><br>
    <table class="nob" style="width:70%;margin:0 auto"><tr><td style="width:40%">Mata Pelajaran</td><td>: <b>${esc(p.mapel||"-")}</b></td></tr><tr><td>Kelas / Fase</td><td>: ${esc(p.kelas||"-")}${p.rombel?" ("+esc(p.rombel)+")":""} / ${faseOf(p.kelas)}</td></tr><tr><td>Semester</td><td>: ${esc(p.semester)}</td></tr><tr><td>Tahun Ajaran</td><td>: ${esc(pr.tahun||"-")}</td></tr></table>
    <br><br><br><br><p class="c">Disusun oleh:</p><p class="c" style="font-size:13pt"><b>${esc(pr.guru||"....................................")}</b><br>NIP. ${esc(pr.nip||"-")}</p><br><br><br><br><p class="c"><b>${esc((pr.sekolah||"").toUpperCase())}</b><br>${esc(pr.kota||"")}<br>${esc((pr.tahun||"").split("/")[0]||"")}</p>`},
   {html:`<h1>Lembar Pengesahan</h1><br><p style="text-align:justify">Perangkat pembelajaran mata pelajaran <b>${esc(p.mapel)}</b> Kelas ${esc(p.kelas)} Semester ${esc(p.semester)} Tahun Ajaran ${esc(pr.tahun)} di ${esc(pr.sekolah||"satuan pendidikan ini")} telah diperiksa dan disahkan untuk digunakan sebagai acuan pelaksanaan pembelajaran, sesuai Standar Proses (Permendikdasmen No. 1 Tahun 2026)${isMad()?", pedoman implementasi kurikulum madrasah (KMA No. 1503 Tahun 2025),":""} dan Kurikulum Merdeka dengan pendekatan pembelajaran mendalam.</p>${docSign()}`},
   {html:`<h1>Daftar Isi</h1><br><table><tr><th style="width:8%">No</th><th>Dokumen</th><th style="width:30%">Keterangan</th></tr>${list.map((it,i)=>`<tr><td class="c">${i+1}</td><td>${esc(it.t)}</td><td>${esc(it.note||"")}</td></tr>`).join("")}</table><br><p><i>Dokumen disusun dengan bantuan AutoAjar dan telah ditinjau oleh guru penyusun.</i></p>`}];
}
A.exportBundle = () => { closeDD(); const p=P(); const items=supItems(p); const ok=items.filter(i=>i.ok).length; UI.supSel = UI.supSel || {};
  openModal(`<div class="modal-h"><h3>📦 Paket Siap Supervisi</h3><button class="btn ghost icon" data-act="closeModal">✕</button></div><div class="modal-b">
  <div class="stats" style="margin-bottom:14px"><div class="stat ${ok===items.length?"good":"warn"}"><small>Kelengkapan dokumen</small><b>${ok} / ${items.length}</b><span>${Math.round(ok/items.length*100)}% siap · ${esc(p.mapel)} Kelas ${esc(p.kelas)}</span></div></div>
  <p class="mini" style="margin-top:0">Satu file Word berisi <b>sampul, lembar pengesahan, daftar isi</b>, lalu dokumen yang dicentang. Dokumen yang belum ada ditandai ⏳ — klik namanya untuk melengkapinya.</p>
  <div class="tbl-w"><table class="tb"><thead><tr><th class="c">Ikut</th><th>Dokumen</th><th>Status</th></tr></thead><tbody>${items.map(it=>`<tr><td class="c"><input type="checkbox" class="supChk" value="${it.id}" ${it.ok&&UI.supSel[it.id]!==false?"checked":""} ${it.ok?"":"disabled"} style="accent-color:var(--teal)"></td><td>${it.ok?esc(it.t):`<a href="#" data-act="supGo" data-arg="${it.id}">${esc(it.t)}</a>`}</td><td>${it.ok?`<span class="badge good">✓ Siap</span>`:`<span class="badge warn">⏳ Belum</span>`}${it.note?` <span class="mini">${esc(it.note)}</span>`:""}</td></tr>`).join("")}</tbody></table></div>
  </div><div class="modal-f"><button class="btn" data-act="closeModal">Tutup</button><button class="btn pri" data-act="supGoDl">⬇ Unduh Paket Siap Supervisi</button></div>`); };
const SUP_STEP = {kal:"kalender",cp:"cp",atp:"atp",prota:"prota",sil:"prota",promes:"promes",kktp:"kktp",modul:"modul",lkpd:"lkpd",ases:"asesmen",ana:"analisis",dn:"analisis",rapor:"analisis",abs:"absensi",jur:"jurnal",adm:"absensi"};
A.supGo = id => { closeModal(); if(id==="adm") UI.absTab="admin"; if(id==="abs") UI.absTab="abs"; if(id==="rapor"||id==="dn") UI.anaView="rapor"; A.go(SUP_STEP[id]); };
A.supGoDl = () => { const p=P(); const chosen=[...document.querySelectorAll(".supChk:checked")].map(x=>x.value); const items=supItems(p); items.forEach(i=>UI.supSel[i.id]=chosen.includes(i.id)); const list=items.filter(i=>i.ok&&chosen.includes(i.id)); if(!list.length) return toast("Centang minimal satu dokumen","bad");
  const parts=[...supCover(p,list)]; list.forEach(it=>{ try{ (it.get()||[]).filter(Boolean).forEach(s=>parts.push(s)); }catch(e){ console.error(it.id,e); } });
  closeModal(); downloadWord(`Paket Siap Supervisi - ${p.mapel} Kelas ${p.kelas} ${p.semester} ${S.profil.tahun}`, parts); };

/* ================= 4. BERANDA ================= */
function nextStep(){
  const st=STEPS.map(s=>({s,x:stepStatus(s.id)}));
  const main=st.find(o=>!o.x.done && !o.s.tags.includes("opt") && o.s.id!=="analisis"); if(main) return main;
  return st.find(o=>!o.x.done) || null;
}
const STEP_WHY = {profil:"Identitas sekolah & guru dipakai di kop dan tanda tangan semua dokumen.",paket:"Tentukan kelas, mapel, dan hari mengajar agar hari efektif bisa dihitung.",kalender:"Pertemuan efektif menentukan jatah JP di ATP, Prota, dan Promes.",cp:"CP adalah dasar penurunan TP.",atp:"TP menjadi tulang punggung Prota, Promes, modul, dan asesmen.",prota:"Pastikan JP tiap semester tidak melebihi jam efektif.",promes:"Sebarkan TP ke tanggal nyata agar jurnal & absensi terisi otomatis.",kktp:"Kriteria ketercapaian dipakai di modul dan penilaian.",modul:"Modul ajar adalah dokumen utama supervisi.",lkpd:"LKPD membantu murid belajar aktif.",asesmen:"Rencana asesmen melengkapi modul dan rapor.",analisis:"Nilai dan deskripsi rapor berasal dari hasil asesmen.",absensi:"Catat kehadiran agar jurnal & rekap terisi.",jurnal:"Jurnal harian diminta saat supervisi."};
V.beranda = () => {
  const p=P(), pr=S.profil; const td=today(); const dNow=pd(td);
  let done=0; STEPS.forEach(s=>{ if(stepStatus(s.id).done) done++; }); const pct=Math.round(done/STEPS.length*100);
  const ns=nextStep();
  const sem=p.semester; const es=effSum(p,sem); const mods=p.atp.filter(r=>modFull(p.modul.data[r.id])).length;
  const kd=KD(p,false); const R=kd&&kd.murid.length?absRekap(p,sem):null; const avgH=R&&R.dates.length?mean(R.rows.map(r=>r.pct)):null;
  const rows=p.promes?p.promes.sem[sem].rows:[]; const todayRow=rows.find(r=>r.date===td); const nextRow=rows.find(r=>r.date>td);
  const warns=[];
  if(dirty) warns.push(window.CLOUD&&CLOUD.on?["warn","Perubahan terakhir belum masuk ke akun (sedang dicoba ulang).","cloudInfo","","☁ Lihat status"]:["warn","Pekerjaan belum diunduh sebagai berkas .json.","saveJSON","","💾 Simpan sekarang"]);
  if(S.kalender.libur.some(l=>liburBad(l))) warns.push(["bad","Ada tanggal libur tidak valid (tahun salah ketik?).","go","kalender","Perbaiki"]);
  if(p.cp.draft) warns.push(["warn","CP masih DRAF buatan AI — cocokkan dengan dokumen 046/H/KR/2025.","go","cp","Cocokkan"]);
  if(promesStale(p)) warns.push(["bad","Jadwal/ATP berubah — Promes perlu disebar ulang.","go","promes","Buka Promes"]);
  if(p.atp.length && semsOf(p).some(x=>jpSem(p,x)>effSum(p,x).jp)) warns.push(["bad","Total JP di ATP melebihi jam efektif kalender.","go","prota","Seimbangkan"]);
  if(R && todayRow && !kd.absen[td]) warns.push(["warn","Absensi hari ini belum diisi.","berAbsen","","Absen sekarang"]);
  const hour=new Date().getHours(); const salam= hour<11?"Selamat pagi":hour<15?"Selamat siang":hour<18?"Selamat sore":"Selamat malam";
  return `<div class="hero" style="margin-bottom:20px"><div class="num">⌂</div><div style="flex:1"><div class="eyebrow">${HARI[dNow.getUTCDay()]}, ${fmtTgl(td)}</div><h2>${salam}, ${esc(pr.guru||"Bapak/Ibu Guru")} 👋</h2><div class="tags"><span class="tag">${esc(p.mapel||"Paket belum diatur")} · Kelas ${esc(p.kelas||"-")}${p.rombel?" "+esc(p.rombel):""}</span><span class="tag">Semester ${sem}</span><span class="tag code">${pct}% perangkat siap</span></div></div></div>
  ${ns?`<div class="card" style="background:linear-gradient(135deg,var(--teal-2),var(--card));border-color:var(--teal-3)"><div class="row" style="flex-wrap:nowrap;gap:16px"><div style="width:56px;height:56px;border-radius:16px;background:var(--grad);color:#fff;display:grid;place-items:center;font-size:22px;font-weight:800;flex:none">${ns.s.n}</div><div style="flex:1"><div class="eyebrow" style="color:var(--teal-h)">Langkah berikutnya</div><h3 style="margin:2px 0 4px;font-size:19px;font-weight:800">${esc(ns.s.t)}</h3><p class="mini" style="margin:0;font-size:13px">${esc(STEP_WHY[ns.s.id]||"")} <b>Status:</b> ${esc(ns.x.txt)}</p></div><button class="btn pri" data-act="go" data-arg="${ns.s.id}">Lanjutkan →</button></div></div>`:`<div class="note good"><span>🎉</span><div class="grow"><b>Semua langkah selesai!</b> Unduh Paket Siap Supervisi untuk diserahkan.</div><button class="btn sm pri" data-act="exportBundle">📦 Paket Supervisi</button></div>`}
  ${warns.map(w=>`<div class="note ${w[0]}"><span>${w[0]==="bad"?"⚠":"ℹ"}</span><div class="grow">${esc(w[1])}</div><button class="btn sm" data-act="${w[2]}" data-arg="${w[3]}">${w[4]}</button></div>`).join("")}
  <div class="stats">
    <div class="stat teal"><small>Progres perangkat</small><b>${done} / ${STEPS.length}</b><span>langkah selesai</span></div>
    <div class="stat"><small>Pertemuan efektif · ${sem}</small><b>${es.pert}</b><span>${es.jp} JP · ${jpWeek(p)} JP/pekan</span></div>
    <div class="stat"><small>Tujuan Pembelajaran</small><b>${p.atp.length} TP</b><span>${sum(p.atp.map(r=>r.jp))} JP · ${mods} modul lengkap</span></div>
    <div class="stat ${avgH!=null&&avgH<85?"warn":""}"><small>Kehadiran murid</small><b>${avgH!=null?fx(avgH,1)+"%":"–"}</b><span>${kd&&kd.murid.length?kd.murid.length+" murid":"daftar murid belum diisi"}</span></div>
  </div>
  <div class="card"><div class="card-h"><div><h3>${todayRow?"Mengajar hari ini":"Jadwal terdekat"}</h3><p>${todayRow?fmtHari(td):nextRow?fmtHari(nextRow.date):"Belum ada jadwal — sebarkan Promes di Langkah 7."}</p></div>${todayRow||nextRow?`<div class="acts"><button class="btn sm" data-act="berAbsen" data-arg="${(todayRow||nextRow).date}">🗓 Absensi</button><button class="btn sm" data-act="berJurnal" data-arg="${(todayRow||nextRow).date}">📝 Jurnal</button></div>`:""}</div>
    ${todayRow||nextRow?(()=>{ const r=todayRow||nextRow; const j=p.jurnal[jKey(p,r.date)]||{}; const ac=absCount(p,r.date); return `<div class="row" style="gap:10px"><span class="badge info" style="font-size:12.5px;padding:6px 12px">${r.jp} JP</span><b style="font-size:15px">${esc(promesLabel(p,r))}</b></div><div class="row" style="margin-top:10px"><span class="badge ${ac?"good":"warn"}">${ac?`Absensi ✓ H ${ac.H} · S ${ac.S} · I ${ac.I} · A ${ac.A}`:"Absensi belum diisi"}</span><span class="badge ${j.real||j.status?"good":"warn"}">${j.real||j.status?"Jurnal ✓":"Jurnal belum diisi"}</span></div>`; })():""}</div>
  <div class="card"><div class="card-h"><div><h3>Semua langkah</h3><p>Klik untuk membuka.</p></div><div class="acts"><button class="btn sm pri" data-act="exportBundle">📦 Paket Siap Supervisi</button></div></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px">${STEPS.map(s=>{ const x=stepStatus(s.id); return `<button class="sec-tab ${x.done?"done":""}" data-act="go" data-arg="${s.id}" style="min-width:0"><b>${s.n}. ${esc(s.t)}</b><small>${esc(x.txt)}</small></button>`; }).join("")}</div></div>
  ${!p.mapel?`<div class="note info"><span>🧪</span><div class="grow">Baru pertama kali? Coba <b>data contoh</b> untuk melihat alur lengkap.</div><button class="btn sm" data-act="loadSample">Muat data contoh</button></div>`:""}`;
};
A.berAbsen = d => { UI.absTab="abs"; if(d) { UI.absDate=d; UI.absMonth=d.slice(0,7); } A.go("absensi"); };
A.berJurnal = d => { UI.jurMonth=""; A.go("jurnal"); setTimeout(()=>{ const el=document.getElementById("jr-"+d); if(el) el.scrollIntoView({block:"center",behavior:"smooth"}); },350); };
/* =====================================================================
   FORMAT MODUL AJAR KUSTOM SEKOLAH
   Template disimpan sekali untuk semua paket (S.modTpl).
   Setiap komponen punya "sumber": komponen baku hasil AI (key), gabungan,
   lampiran (LKPD/instrumen/KKTP), identitas, atau "custom" (diisi AI/manual per TP).
   ===================================================================== */
MOD_FORMATS.KUSTOM = {t:"Format Sekolah (kustom)", judul:"MODUL AJAR"};
const ID_SRC = [["idSekolah","Nama sekolah"],["idMapel","Mata pelajaran"],["idFase","Fase / Kelas"],["idSemester","Semester"],["idTahun","Tahun pelajaran"],["idPenyusun","Penyusun"],["idAlokasi","Alokasi waktu"],["idMateri","Materi / topik"]];
const TPL_SRC = (()=>{ const o=[["identitas","Identitas modul (tabel lengkap)","Identitas"], ...ID_SRC.map(([v,l])=>[v,l+" (satu baris)","Identitas"])];
  const grp={identifikasi:"Identifikasi",desain:"Desain Pembelajaran",asesmen:"Asesmen",lampiran:"Lampiran"};
  Object.entries(MOD_KEYS).forEach(([sec,arr])=>arr.forEach(k=>o.push([k[0],k[1],grp[sec]])));
  o.push(["pengalaman","Kegiatan pembelajaran (semua pertemuan)","Pengalaman Belajar"],["asesmenAll","Asesmen awal–proses–akhir (gabungan)","Gabungan"],["refleksiAll","Refleksi guru & murid (gabungan)","Gabungan"],["lkpd","LKPD (dari Langkah 10)","Lampiran otomatis"],["instrumen","Instrumen asesmen (Klik 6)","Lampiran otomatis"],["kktp","Rubrik KKTP (dari Langkah 8)","Lampiran otomatis"],["custom","✦ Komponen khusus sekolah (diisi AI/manual)","Khusus"]);
  return o; })();
const srcLabel = s => (TPL_SRC.find(x=>x[0]===s)||[,s])[1];
const TPL_MAP = [
  [/pengayaan.*remedial|remedial.*pengayaan|\bremedial\b/,"remedial"],[/\bpengayaan\b/,"pengayaan"],
  [/identitas|informasi umum modul/,"identitas"],
  [/^nama sekolah|^satuan pendidikan|^sekolah$|^madrasah$/,"idSekolah"],[/^mata pelajaran|^mapel/,"idMapel"],[/^fase|^kelas/,"idFase"],[/^semester/,"idSemester"],
  [/^tahun (ajaran|pelajaran)/,"idTahun"],[/^penyusun|^nama (guru|penyusun)|^guru( mata pelajaran| mapel)?$/,"idPenyusun"],[/alokasi waktu|^jumlah jp|^durasi|^waktu$/,"idAlokasi"],
  [/kompetensi awal|pengetahuan awal|kesiapan (peserta didik|murid)|karakteristik (peserta didik|murid|siswa)|identifikasi (peserta didik|murid|siswa)|^peserta didik$|^murid$/,"murid"],
  [/target (peserta didik|murid|siswa)/,"target"],
  [/karakteristik materi|jenis pengetahuan/,"materi"],
  [/profil (pelajar pancasila|lulusan)|dimensi profil|\bp5\b|\bkarakter\b/,"dpl"],
  [/sarana|prasarana|\bmedia\b|alat dan bahan|alat & bahan|sumber belajar|bahan ajar/,"media"],
  [/model pembelajaran|metode|strategi|praktik pedagogis|pendekatan pembelajaran|sintaks/,"pedagogis"],
  [/capaian pembelajaran|^cp$/,"cp"],
  [/lintas disiplin|integrasi (mapel|mata pelajaran)|keterkaitan mapel/,"lintas"],
  [/tujuan pembelajaran|^tp$|indikator ketercapaian/,"tp"],
  [/pemahaman bermakna/,"pemahaman"],
  [/pertanyaan pemantik|pemantik/,"pemantik"],
  [/karakteristik materi|materi pelajaran|ringkasan materi|uraian materi|materi ajar/,"materi"],
  [/topik|materi pokok|^tema|^materi$/,"topik"],
  [/kemitraan/,"kemitraan"],
  [/lingkungan (belajar|pembelajaran)/,"lingkungan"],
  [/pemanfaatan digital|teknologi digital|digital/,"digital"],
  [/diferensiasi/,"diferensiasi"],
  [/kegiatan pembelajaran|langkah|pengalaman belajar|skenario|kegiatan (awal|inti|penutup|pendahuluan)|pertemuan/,"pengalaman"],
  [/asesmen awal|diagnostik/,"awal"],
  [/asesmen proses|formatif/,"proses"],
  [/asesmen akhir|sumatif/,"akhir"],
  [/kktp|rubrik|kriteria ketercapaian|kriteria/,"kktp"],
  [/asesmen|penilaian|evaluasi/,"asesmenAll"],
  [/refleksi guru/,"refleksiGuru"],[/refleksi (peserta didik|murid|siswa)/,"refleksiMurid"],[/refleksi/,"refleksiAll"],
  [/lkpd|lembar kerja/,"lkpd"],[/instrumen|lembar observasi|ceklis|checklist|jurnal sikap/,"instrumen"],
  [/bahan bacaan|bacaan/,"bacaan"],[/glosarium|daftar istilah/,"glosarium"],[/daftar pustaka|referensi|pustaka/,"pustaka"]
];
const guessSrc = label => { const l=String(label||"").toLowerCase().trim(); const m=TPL_MAP.find(([re])=>re.test(l)); return m?m[1]:"custom"; };
const K = (label,src) => ({id:uid(),label,src:src||guessSrc(label)});
function tplPreset(kind){
  if(kind==="RPM") return {judul:"RENCANA PEMBELAJARAN MENDALAM (RPM)", bagian:[
    {id:uid(),judul:"IDENTITAS",komp:[K("Identitas","identitas")]},
    {id:uid(),judul:"A. IDENTIFIKASI",komp:[K("Peserta Didik","murid"),K("Materi Pelajaran","materi"),K("Dimensi Profil Lulusan","dpl"),...(typeof isMad==="function"&&isMad()?[K("Integrasi Panca Cinta","cinta")]:[]),K("Target Murid","target"),...(typeof showPPI==="function"&&showPPI()?[K("Akomodasi Murid Berkebutuhan Khusus","akomodasi")]:[])]},
    {id:uid(),judul:"B. DESAIN PEMBELAJARAN",komp:[K("Capaian Pembelajaran","cp"),K("Lintas Disiplin Ilmu","lintas"),K("Tujuan Pembelajaran","tp"),K("Topik Pembelajaran","topik"),K("Pemahaman Bermakna","pemahaman"),K("Pertanyaan Pemantik","pemantik"),K("Praktik Pedagogis","pedagogis"),K("Kemitraan Pembelajaran","kemitraan"),K("Lingkungan Pembelajaran","lingkungan"),K("Pemanfaatan Digital","digital"),K("Media, Alat & Sumber Belajar","media"),K("Pembelajaran Berdiferensiasi","diferensiasi")]},
    {id:uid(),judul:"C. PENGALAMAN BELAJAR",komp:[K("Kegiatan Pembelajaran","pengalaman")]},
    {id:uid(),judul:"D. ASESMEN",komp:[K("Asesmen Awal","awal"),K("Asesmen Proses","proses"),K("Asesmen Akhir","akhir"),K("Kriteria Ketercapaian","kriteria")]},
    {id:uid(),judul:"E. LAMPIRAN",komp:[K("Program Remedial","remedial"),K("Program Pengayaan","pengayaan"),K("Refleksi Guru","refleksiGuru"),K("Refleksi Murid","refleksiMurid"),K("Bahan Bacaan","bacaan"),K("Glosarium","glosarium"),K("Daftar Pustaka","pustaka"),K("LKPD","lkpd"),K("Instrumen Asesmen","instrumen"),K("Rubrik KKTP","kktp")]}]};
  if(kind==="KOSONG") return {judul:"MODUL AJAR", bagian:[{id:uid(),judul:"IDENTITAS",komp:[K("Identitas","identitas")]},{id:uid(),judul:"BAGIAN 1",komp:[K("Tujuan Pembelajaran","tp")]}]};
  return {judul:"MODUL AJAR", bagian:[
    {id:uid(),judul:"I. INFORMASI UMUM",komp:[K("Identitas Modul","identitas"),K("Kompetensi Awal","murid"),K("Profil Lulusan","dpl"),...(typeof isMad==="function"&&isMad()?[K("Panca Cinta (KBC)","cinta")]:[]),K("Sarana dan Prasarana","media"),K("Target Peserta Didik","target"),...(typeof showPPI==="function"&&showPPI()?[K("Akomodasi Murid Berkebutuhan Khusus","akomodasi")]:[]),K("Model Pembelajaran","pedagogis")]},
    {id:uid(),judul:"II. KOMPONEN INTI",komp:[K("Tujuan Pembelajaran","tp"),K("Pemahaman Bermakna","pemahaman"),K("Pertanyaan Pemantik","pemantik"),K("Kegiatan Pembelajaran","pengalaman"),K("Asesmen","asesmenAll"),K("Pengayaan dan Remedial","remedial"),K("Refleksi Peserta Didik dan Guru","refleksiAll")]},
    {id:uid(),judul:"III. LAMPIRAN",komp:[K("Lembar Kerja Peserta Didik","lkpd"),K("Instrumen Penilaian","instrumen"),K("Rubrik KKTP","kktp"),K("Bahan Bacaan Guru & Peserta Didik","bacaan"),K("Glosarium","glosarium"),K("Daftar Pustaka","pustaka")]}]};
}
function getTpl(){ if(!S.modTpl || !Array.isArray(S.modTpl.bagian)) S.modTpl=tplPreset("MA"); return S.modTpl; }
const tplCustoms = () => getTpl().bagian.flatMap(b=>b.komp.filter(k=>k.src==="custom"));
/* pengenalan format dari teks tempelan */
function parseTpl(text){
  const lines=String(text||"").split(/\r?\n/).map(x=>x.replace(/\t/g," ").trim()).filter(Boolean); const out={judul:"MODUL AJAR",bagian:[]}; let cur=null;
  const isSec = l => /^(?:[IVX]{1,5}|[A-H])\s*[\.\)]\s+\S/.test(l) || (/^[A-Z0-9 &\/\-\.,()]{4,}$/.test(l) && /[A-Z]{3}/.test(l) && !/^\d/.test(l));
  lines.forEach((l,i)=>{
    if(i===0 && /modul ajar|rencana (pelaksanaan )?pembelajaran|rpp|rpm/i.test(l) && !/^(?:[IVX]+|[A-H])[\.\)]/.test(l)){ out.judul=l.toUpperCase(); return; }
    if(isSec(l)){ cur={id:uid(),judul:l.replace(/[:：]\s*$/,""),komp:[]}; out.bagian.push(cur); return; }
    const lab=l.replace(/^(?:\d+[\.\)]|[a-z][\.\)]|[-•*–▪●○])\s*/,"").replace(/[:：].*$/,"").trim(); if(!lab) return;
    if(!cur){ cur={id:uid(),judul:"BAGIAN 1",komp:[]}; out.bagian.push(cur); }
    cur.komp.push(K(lab));
  });
  out.bagian=out.bagian.filter(b=>b.komp.length || true);
  return out;
}
/* ---------- panel di Langkah 9 ---------- */
function tplPanel(p,id,m){
  const t=getTpl(); const customs=tplCustoms(); const n=t.bagian.reduce((a,b)=>a+b.komp.length,0);
  const filled=customs.filter(k=>(m.custom||{})[k.id]).length;
  let h=`<div class="note info"><span>🏫</span><div class="grow"><b>Format sekolah:</b> ${esc(t.judul)} · ${t.bagian.length} bagian · ${n} komponen${customs.length?` · ${customs.length} komponen khusus (${filled}/${customs.length} terisi untuk TP ini)`:""}. Format ini berlaku untuk semua paket & TP.</div><button class="btn sm ${UI.tplEdit?"pri":""}" data-act="tplToggle">${UI.tplEdit?"✓ Tutup editor":"✎ Atur format sekolah"}</button></div>`;
  if(UI.tplEdit) h+=tplEditor(t);
  if(customs.length) h+=`<div class="card" style="box-shadow:none;border-color:#FED7AA"><div class="card-h"><div><h3>Komponen Khusus Sekolah — ${esc(tpLabel(p,id))}</h3><p>Komponen ini tidak ada di kerangka baku, jadi diisi per TP. Klik AI untuk mengisi semuanya sekaligus (1 panggilan), atau ketik manual.</p></div><div class="acts"><button class="btn ai" data-act="genCustom">✦ Isi dengan AI</button></div></div>
    <div class="grid g2">${customs.map(k=>field(esc(k.label), `<textarea class="in" rows="4" data-b="P.modul.data.${id}.custom.${k.id}" data-rr-blur placeholder="Isi ${esc(k.label)} untuk TP ini…">${esc((m.custom||{})[k.id]||"")}</textarea>`)).join("")}</div></div>`;
  return h;
}
function tplEditor(t){
  const opt = sel => { let g="", o=""; TPL_SRC.forEach(([v,l,gr])=>{ if(gr!==g){ if(g) o+="</optgroup>"; o+=`<optgroup label="${esc(gr)}">`; g=gr; } o+=`<option value="${v}" ${v===sel?"selected":""}>${esc(l)}</option>`; }); return o+"</optgroup>"; };
  return `<div class="card" style="border-color:#FB923C;box-shadow:0 0 0 3px var(--or-100)"><div class="card-h"><div><h3>Editor Format Modul Ajar Sekolah</h3><p>Atur judul, bagian, urutan, dan nama komponen persis seperti format sekolah Anda. "Sumber isi" menentukan dari mana teksnya diambil.</p></div>
    <div class="acts"><span class="mini">Mulai dari:</span><button class="btn sm" data-act="tplPreset" data-arg="MA">Modul Ajar</button><button class="btn sm" data-act="tplPreset" data-arg="RPM">RPM</button><button class="btn sm" data-act="tplPreset" data-arg="KOSONG">Kosong</button></div></div>
    <div class="note warn"><span>📋</span><div class="grow"><b>Paling cepat: tempel daftar komponen format sekolah Anda</b> (salin dari Word sekolah). Tools mengenali komponen yang sudah ada otomatis; sisanya menjadi komponen khusus yang diisi AI/manual.<textarea class="in mono" id="tplRaw" rows="6" style="margin-top:8px" placeholder="MODUL AJAR&#10;A. INFORMASI UMUM&#10;1. Identitas Penyusun&#10;2. Kompetensi Awal&#10;3. Profil Pelajar Pancasila&#10;4. Sarana dan Prasarana&#10;B. KOMPONEN INTI&#10;1. Tujuan Pembelajaran&#10;2. Pertanyaan Pemantik&#10;3. Kegiatan Pembelajaran&#10;4. Nilai-nilai Kearifan Lokal&#10;C. LAMPIRAN&#10;1. LKPD&#10;2. Rubrik Penilaian"></textarea><div class="row" style="margin-top:8px"><button class="btn sm pri" data-act="tplParse">🔎 Kenali & terapkan format</button><span class="mini">Baris berawalan A./B./I./II. atau huruf kapital = bagian; baris lain = komponen.</span></div></div></div>
    ${field("Judul dokumen", `<input class="in" data-b="modTpl.judul" value="${esc(t.judul)}">`)}
    ${t.bagian.map((b,bi)=>`<div style="border:1px solid var(--line);border-radius:16px;padding:12px;margin-top:12px;background:var(--card)">
      <div class="row" style="flex-wrap:nowrap"><input class="in" style="font-weight:800;flex:1" data-b="modTpl.bagian.${bi}.judul" value="${esc(b.judul)}"><button class="btn sm icon" data-act="tplMoveB" data-arg="${bi}:-1" title="Naik">↑</button><button class="btn sm icon" data-act="tplMoveB" data-arg="${bi}:1" title="Turun">↓</button><button class="btn sm icon danger" data-act="tplDelB" data-arg="${bi}" title="Hapus bagian">✕</button></div>
      <div class="tbl-w" style="margin-top:8px"><table class="tb"><thead><tr><th style="width:42%">Nama komponen (tercetak)</th><th>Sumber isi</th><th></th></tr></thead><tbody>
      ${b.komp.map((k,ki)=>`<tr><td><input class="in sm" data-b="modTpl.bagian.${bi}.komp.${ki}.label" value="${esc(k.label)}"></td><td><select class="in sm" data-b="modTpl.bagian.${bi}.komp.${ki}.src" data-rr style="${k.src==="custom"?"border-color:#FB923C;background:var(--teal-2)":""}">${opt(k.src)}</select></td><td style="white-space:nowrap"><button class="btn sm icon" data-act="tplMoveK" data-arg="${bi}:${ki}:-1">↑</button><button class="btn sm icon" data-act="tplMoveK" data-arg="${bi}:${ki}:1">↓</button><button class="btn sm icon danger" data-act="tplDelK" data-arg="${bi}:${ki}">✕</button></td></tr>`).join("")}
      </tbody></table></div><button class="btn sm" style="margin-top:8px" data-act="tplAddK" data-arg="${bi}">＋ Komponen</button></div>`).join("")}
    <div class="row" style="margin-top:12px"><button class="btn" data-act="tplAddB">＋ Bagian</button><span class="sp"></span><span class="mini">Perubahan tersimpan otomatis & langsung terlihat di pratinjau.</span></div></div>`;
}
A.tplToggle = () => { UI.tplEdit=!UI.tplEdit; render(); };
A.tplPreset = async k => { if(!await ask("Ganti format?","Format sekolah saat ini akan diganti preset "+(k==="MA"?"Modul Ajar":k)+".","Ganti")) return; S.modTpl=tplPreset(k); touch(); render(); };
A.tplParse = async () => { const raw=$("#tplRaw").value; if(!raw.trim()) return toast("Tempel daftar komponen format sekolah dulu","bad"); const t=parseTpl(raw); const n=t.bagian.reduce((a,b)=>a+b.komp.length,0); if(!n) return toast("Tidak ada komponen yang terbaca","bad");
  if(!t.bagian.some(b=>b.komp.some(k=>k.src==="identitas"||/^id[A-Z]/.test(k.src)))) t.bagian.unshift({id:uid(),judul:"IDENTITAS",komp:[K("Identitas Modul","identitas")]});
  const cust=t.bagian.flatMap(b=>b.komp).filter(k=>k.src==="custom").length; S.modTpl=t; touch(); render(); toast(`${n} komponen dikenali: ${n-cust} otomatis terpetakan, ${cust} komponen khusus. Periksa kolom "Sumber isi".`,"good"); };
A.tplAddB = () => { getTpl().bagian.push({id:uid(),judul:"BAGIAN BARU",komp:[K("Komponen baru","custom")]}); touch(); render(); };
A.tplDelB = async bi => { if(!await ask("Hapus bagian?","Bagian ini beserta komponennya dihapus dari format.","Hapus",true)) return; getTpl().bagian.splice(+bi,1); touch(); render(); };
A.tplMoveB = arg => { const [i,d]=arg.split(":").map(Number); const b=getTpl().bagian; const j=i+d; if(j<0||j>=b.length) return; [b[i],b[j]]=[b[j],b[i]]; touch(); render(); };
A.tplAddK = bi => { getTpl().bagian[+bi].komp.push(K("Komponen baru","custom")); touch(); render(); };
A.tplDelK = arg => { const [bi,ki]=arg.split(":").map(Number); getTpl().bagian[bi].komp.splice(ki,1); touch(); render(); };
A.tplMoveK = arg => { const [bi,ki,d]=arg.split(":").map(Number); const k=getTpl().bagian[bi].komp; const j=ki+d; if(j<0||j>=k.length) return; [k[ki],k[j]]=[k[j],k[ki]]; touch(); render(); };
async function genCustomFor(p,id){
  const customs=tplCustoms(); if(!customs.length) return; const r=tpRow(p,id); const m=p.modul.data[id]=p.modul.data[id]||{bag:{}}; m.bag=m.bag||{};
  const prev=Object.entries(m.bag).map(([s,arr])=>`[${s}] `+(arr||[]).map(f=>`${f.label}: ${f.isi}`).join(" | ").slice(0,900)).join("\n");
  const prompt=`${ctxPaket(p)}
Tujuan Pembelajaran: ${tpLabel(p,id)} — ${r.tp}. Materi/tema: ${m.tema||r.materi}. Alokasi ${r.jp} JP.
Isi modul yang sudah ada (jaga konsistensi):\n${prev||"-"}
Format modul ajar sekolah ini memiliki komponen khusus berikut. Tulis isi tiap komponen secara konkret, operasional, dan sesuai nama komponennya (gunakan poin bernomor dengan \\n bila perlu, tanpa markdown):
${customs.map(k=>`- id "${k.id}": ${k.label}`).join("\n")}
Format JSON: {"items":[{"id":"...","isi":"..."}]}`;
  const res=await callAI(prompt,"AI mengisi komponen khusus sekolah…"); const items=res.items||res; if(!Array.isArray(items)) throw new Error("format jawaban tidak dikenali");
  m.custom=m.custom||{}; items.forEach((it,ix)=>{ const k=customs.find(c=>c.id===it.id)||customs[ix]; if(k) m.custom[k.id]=String(it.isi||"").replace(/\*\*/g,""); }); touch();
}
A.genCustom = async () => { const p=P(); try{ await genCustomFor(p,p.modul.cfg.tp); render(); toast("Komponen khusus terisi","good"); }catch(e){ aiFail(e); } };
const _genAll=A.genModAll; A.genModAll = async () => { await _genAll(); const p=P(); if(p.modul.cfg.format==="KUSTOM" && tplCustoms().length){ const m=p.modul.data[p.modul.cfg.tp]||{}; if(tplCustoms().some(k=>!(m.custom||{})[k.id])){ try{ await genCustomFor(p,p.modul.cfg.tp); render(); }catch(e){ aiFail(e); } } } };
/* ---------- render dokumen kustom ---------- */
function modulKustomHTML(p,id,ident,pk,peng){
  const t=getTpl(); const m=p.modul.data[id]||{bag:{}}; const c=p.modul.cfg;
  const pending = txt => `<i style="color:#999">${txt}</i>`;
  const val = k => { const f=pk.map[k]; return f? `<span class="pre">${nl2br(f.isi)}</span>` : pending("Belum dibuat — susun bagian modul di atas."); };
  const join = keys => { const fs=keys.map(k=>pk.map[k]).filter(Boolean); return fs.length? fs.map(f=>`<b>${esc(f.label)}</b><br><span class="pre">${nl2br(f.isi)}</span>`).join("<br><br>") : pending("Belum dibuat."); };
  const full = (label, html) => `<tr><td colspan="2"><b>${esc(label)}</b><br>${html}</td></tr>`;
  const row = (label, html) => `<tr><td style="width:26%"><b>${esc(label)}</b></td><td>${html}</td></tr>`;
  const r=tpRow(p,id), pr=S.profil; const IDV={idSekolah:pr.sekolah||"-",idMapel:p.mapel,idFase:`${faseOf(p.kelas)} / ${p.kelas}${p.rombel?" ("+p.rombel+")":""}`,idSemester:r.semester,idTahun:pr.tahun||"-",idPenyusun:pr.guru||"-",idAlokasi:`${m.pert||c.pert} pertemuan · ${r.jp} JP × ${m.menit||c.menit} menit`,idMateri:m.tema||r.materi};
  const cell = k => { if(IDV[k.src]!=null) return row(k.label, esc(IDV[k.src])); switch(k.src){
    case "identitas": return `<tr><td colspan="2" style="padding:0;border:none">${ident}</td></tr>`;
    case "pengalaman": return peng.length ? full(k.label, `<table>${peng.map(rowF).join("")}</table>`) : row(k.label, pending("Belum dibuat — susun bagian Pengalaman Belajar."));
    case "asesmenAll": return row(k.label, join(["awal","proses","akhir","kriteria"]));
    case "refleksiAll": return row(k.label, join(["refleksiGuru","refleksiMurid"]));
    case "remedial": return row(k.label, /pengayaan/i.test(k.label) ? join(["remedial","pengayaan"]) : val("remedial"));
    case "lkpd": return p.lkpd.data[id] ? full(k.label, lkpdDocHTML(p,id).replace(/<h1>.*?<\/h1>/,"")) : row(k.label, pending("LKPD belum dibuat (Langkah 10)."));
    case "instrumen": return (m.instr||[]).length ? full(k.label, instrHTML(m)) : row(k.label, pending("Belum dibuat — Klik 6: Instrumen Asesmen."));
    case "kktp": return p.kktp[id] ? full(k.label, kktpHTML(p,id)) : row(k.label, pending("Rubrik KKTP belum dibuat (Langkah 8)."));
    case "custom": { const v=(m.custom||{})[k.id]; return row(k.label, v? `<span class="pre">${nl2br(v)}</span>` : pending("Komponen khusus — isi dengan AI atau manual.")); }
    default: return row(k.label, val(k.src));
  } };
  const hasIdent=t.bagian.some(b=>b.komp.some(k=>k.src==="identitas"||/^id[A-Z]/.test(k.src)));
  let h=`<h1>${esc(t.judul)}</h1>${hasIdent?"":ident}`;
  t.bagian.forEach(b=>{ const onlyIdent=b.komp.length===1&&b.komp[0].src==="identitas"; h+= onlyIdent ? `${b.judul&&!/^identitas$/i.test(b.judul)?`<p><b>${esc(b.judul)}</b></p>`:""}${ident}` : `<table><tr><th colspan="2" style="text-align:left">${esc(b.judul)}</th></tr>${b.komp.map(cell).join("")}</table>`; });
  return h;
}
/* =====================================================================
   MODE SATUAN PENDIDIKAN — Sekolah Umum & Madrasah (fase 1)
   Rujukan madrasah: KMA No. 1503 Tahun 2025 (pedoman implementasi kurikulum
   RA/MI/MTs/MA/MAK), Keputusan Dirjen Pendis No. 9941 Tahun 2025 (CP PAI &
   Bahasa Arab pada madrasah), Keputusan Dirjen Pendis No. 6077 Tahun 2025
   (Panduan Kurikulum Berbasis Cinta). CP Agama & Budi Pekerti: Keputusan
   Kepala BKPDM No. 020 Tahun 2026 (perubahan atas 046/H/KR/2025).
   ===================================================================== */
const MODE = () => S.profil.mode||"umum";
const isPAUD = () => MODE()==="paud";
const isSLB = () => MODE()==="slb";
const isMad = () => MODE()==="madrasah" || (isPAUD() && S.profil.jenjang==="RA");
/* PPI & akomodasi aktif di SLB, atau di sekolah/madrasah reguler yang inklusif */
const showPPI = () => isSLB() || (!isPAUD() && !!S.profil.inklusi);
const JEN_UMUM = ["SD","SMP","SMA","SMK"], JEN_MAD = ["MI","MTs","MA","MAK"], JEN_PAUD = ["TK","KB","TPA","SPS","RA"], JEN_SLB = ["SDLB","SMPLB","SMALB"];
const JEN_MAP = {SD:"MI",SMP:"MTs",SMA:"MA",SMK:"MAK",MI:"SD",MTs:"SMP",MA:"SMA",MAK:"SMK"};
const jenList = () => ({madrasah:JEN_MAD,paud:JEN_PAUD,slb:JEN_SLB})[MODE()] || JEN_UMUM;
const baseJen = j => ({MI:"SD",MTs:"SMP",MA:"SMA",MAK:"SMK",SDLB:"SD",SMPLB:"SMP",SMALB:"SMA",TK:"PAUD",KB:"PAUD",TPA:"PAUD",SPS:"PAUD",RA:"PAUD"})[j] || j;
const satuan = () => isPAUD() ? (S.profil.jenjang==="RA"?"RA":"Lembaga") : isMad() ? "Madrasah" : "Sekolah";
const PANCA = ["Cinta Allah dan Rasul-Nya","Cinta Ilmu","Cinta Lingkungan","Cinta Diri dan Sesama","Cinta Tanah Air"];
const PAI_MAD = ["Al-Qur'an Hadis","Akidah Akhlak","Fikih","Sejarah Kebudayaan Islam","Bahasa Arab"];
const PAI_MA_LANJUT = ["Ilmu Tafsir","Ilmu Hadis","Ushul Fikih","Ilmu Kalam","Akhlak Tasawuf","Bahasa Arab Tingkat Lanjut"];
const CP_SRC = {
  umum:"Keputusan Kepala BSKAP No. 046/H/KR/2025",
  agama:"Keputusan Kepala BKPDM No. 020 Tahun 2026 (perubahan atas 046/H/KR/2025)",
  pendis:"Keputusan Dirjen Pendis No. 9941 Tahun 2025",
  diksus:"Keputusan Kepala BSKAP No. 046/H/KR/2025 — CP Pendidikan Khusus (SDLB/SMPLB/SMALB)",
  fondasi:"Keputusan Kepala BSKAP No. 046/H/KR/2025 — CP Fase Fondasi (PAUD)",
  ra:"Keputusan Dirjen Pendis No. 9941 Tahun 2025 — CP Raudlatul Athfal (RA)"
};
const isAgamaMapel = m => /agama|budi pekerti/i.test(m||"") && !/^nilai agama/i.test(m||"");
const isPaiMad = m => PAI_MAD.concat(PAI_MA_LANJUT).some(x=>x.toLowerCase()===String(m||"").trim().toLowerCase()) || /qur'?an|hadis|akidah|fikih|fiqih|sejarah kebudayaan islam|\bski\b|bahasa arab|tafsir|ushul|kalam|tasawuf/i.test(m||"");
const cpKhusus = p => !!(p && p.slb && p.slb.cpKhusus);
function cpSrc(p){
  if(isPAUD()) return S.profil.jenjang==="RA" ? CP_SRC.ra : CP_SRC.fondasi;
  if(MODE()==="madrasah" && isPaiMad(p.mapel)) return CP_SRC.pendis;
  if(isAgamaMapel(p.mapel)) return CP_SRC.agama;
  if(showPPI() && cpKhusus(p)) return CP_SRC.diksus;
  return CP_SRC.umum;
}
function cpSrcText(p){ const s=cpSrc(p);
  if(s===CP_SRC.pendis) return "Keputusan Direktur Jenderal Pendidikan Islam Nomor 9941 Tahun 2025 tentang Capaian Pembelajaran Pendidikan Agama Islam dan Bahasa Arab pada Madrasah (berlaku sejak 28 November 2025). Jangan memakai CP madrasah lama (3302/2024).";
  if(s===CP_SRC.agama) return "Keputusan Kepala Badan Kebijakan Pendidikan Dasar dan Menengah (BKPDM) Nomor 020 Tahun 2026 tentang Perubahan atas Keputusan Kepala BSKAP Nomor 046/H/KR/2025 — perubahan khusus CP mata pelajaran Pendidikan Agama dan Budi Pekerti (penguatan nilai humanis, toleransi, dan karakter). Jangan memakai rumusan CP agama sebelum perubahan ini."+(cpKhusus(p)?" Murid disertai hambatan intelektual: sederhanakan rumusan sesuai prinsip CP pendidikan khusus (fungsional, konkret, sesuai usia mental).":"");
  if(s===CP_SRC.ra) return "Keputusan Direktur Jenderal Pendidikan Islam Nomor 9941 Tahun 2025, bagian Capaian Pembelajaran Raudlatul Athfal (RA): tiga elemen stimulasi Fase Fondasi (Nilai Agama dan Budi Pekerti; Jati Diri; Dasar-Dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni) yang diwarnai nilai-nilai agama Islam.";
  if(s===CP_SRC.fondasi) return "Keputusan Kepala BSKAP Nomor 046/H/KR/2025, Lampiran CP PAUD — Capaian Pembelajaran Fase Fondasi. Fase Fondasi terdiri atas TIGA elemen yang dikembangkan terpadu: (1) Nilai Agama dan Budi Pekerti; (2) Jati Diri; (3) Dasar-dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni. Gunakan persis tiga elemen itu, rumusan diawali \"Pada akhir Fase Fondasi, murid ...\".";
  if(s===CP_SRC.diksus) return `Keputusan Kepala BSKAP Nomor 046/H/KR/2025 — Capaian Pembelajaran Pendidikan Khusus pada SDLB/SMPLB/SMALB bagi murid berkebutuhan khusus DENGAN hambatan intelektual. Fase pada CP pendidikan khusus: A kelas I–II SDLB (usia mental ≤ 7 tahun), B kelas III–IV, C kelas V–VI (usia mental ± 8 tahun), D kelas VII–IX SMPLB (± 9 tahun), E kelas X SMALB (± 10 tahun), F kelas XI–XII SMALB. Rumusan bersifat fungsional, konkret, dan dekat dengan kehidupan sehari-hari. Jangan memakai CP reguler.`;
  return "Keputusan Kepala Badan Standar, Kurikulum, dan Asesmen Pendidikan (BSKAP) Kemendikdasmen Nomor 046/H/KR/2025 tentang Capaian Pembelajaran pada PAUD, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah (menggantikan 032/H/KR/2024). Jangan memakai rumusan CP lama."+(showPPI()?" Bila ada murid berkebutuhan khusus tanpa hambatan intelektual, CP reguler ini dipakai dengan prinsip modifikasi kurikulum dan pembelajaran.":"");
}
const needDalil = p => isMad() || isAgamaMapel(p.mapel) || isPaiMad(p.mapel);
/* ---------- konstanta per jenjang ---------- */
Object.assign(KELAS,{MI:[1,2,3,4,5,6],MTs:[7,8,9],MA:[10,11,12],MAK:[10,11,12],SDLB:[1,2,3,4,5,6],SMPLB:[7,8,9],SMALB:[10,11,12],
  TK:["A","B"],RA:["A","B"],KB:["Usia 2–3","Usia 3–4"],TPA:["Usia 0–2","Usia 2–4","Usia 4–6"],SPS:["Usia 2–4","Usia 4–6"]});
const umumOf = arr => arr.filter(m=>!/^Pendidikan Agama/.test(m));
const AGAMA = MAPEL.SD.filter(m=>/^Pendidikan Agama/.test(m));
const PKK = ["Program Kebutuhan Khusus: Pengembangan Orientasi, Mobilitas, Sosial, dan Komunikasi (Netra)","Program Kebutuhan Khusus: Pengembangan Komunikasi, Persepsi Bunyi, dan Irama (Rungu)","Program Kebutuhan Khusus: Pengembangan Diri (Intelektual)","Program Kebutuhan Khusus: Pengembangan Diri dan Gerak (Fisik)","Program Kebutuhan Khusus: Pengembangan Pribadi dan Sosial (Laras)","Program Kebutuhan Khusus: Pengembangan Komunikasi, Interaksi Sosial, dan Perilaku (Autis)"];
const KETR = ["Keterampilan Tata Boga","Keterampilan Tata Busana","Keterampilan Tata Graha","Keterampilan Teknologi Informasi dan Komunikasi","Keterampilan Desain Grafis","Keterampilan Seni Lukis","Keterampilan Perbengkelan","Keterampilan Budidaya Tanaman","Keterampilan Kriya"];
const EL_PAUD = ["Nilai Agama dan Budi Pekerti","Jati Diri","Dasar-dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni"];
const MAPEL_PAUD = ["Intrakurikuler Terpadu (3 Elemen CP Fase Fondasi)","Kokurikuler / Kegiatan Bermakna",...EL_PAUD];
Object.assign(MAPEL,{
  MI:[...PAI_MAD, ...umumOf(MAPEL.SD)],
  MTs:[...PAI_MAD, ...umumOf(MAPEL.SMP)],
  MA:[...PAI_MAD, ...PAI_MA_LANJUT, ...umumOf(MAPEL.SMA)],
  MAK:[...PAI_MAD, ...umumOf(MAPEL.SMK)],
  SDLB:[...AGAMA,"Pendidikan Pancasila","Bahasa Indonesia","Matematika","IPAS","PJOK","Seni Budaya","Bahasa Inggris",...PKK,"Muatan Lokal"],
  SMPLB:[...AGAMA,"Pendidikan Pancasila","Bahasa Indonesia","Matematika","IPA","IPS","Bahasa Inggris","PJOK","Seni Budaya","Informatika",...KETR,...PKK,"Muatan Lokal"],
  SMALB:[...AGAMA,"Pendidikan Pancasila","Bahasa Indonesia","Matematika","IPA","IPS","Bahasa Inggris","PJOK","Seni Budaya","Informatika",...KETR,...PKK,"Muatan Lokal"],
  TK:MAPEL_PAUD, RA:MAPEL_PAUD, KB:MAPEL_PAUD, TPA:MAPEL_PAUD, SPS:MAPEL_PAUD
});
const HAMBATAN = [["netra","Disabilitas Netra (A)"],["rungu","Disabilitas Rungu (B)"],["intelektual","Disabilitas Intelektual (C)"],["fisik","Disabilitas Fisik / Daksa (D)"],["laras","Hambatan Emosi & Perilaku / Laras (E)"],["autis","Autis"],["ganda","Disabilitas Ganda / Majemuk"],["belajar","Kesulitan / Lamban Belajar"]];
const AKOM = {netra:"netra: braille/huruf besar, audio, benda konkret & media taktual, deskripsi verbal, orientasi mobilitas",rungu:"rungu: media visual, teks & subtitle, bahasa isyarat (BISINDO/SIBI), posisi duduk depan, cek pemahaman",intelektual:"intelektual: langkah kecil (analisis tugas), konkret–fungsional, pengulangan, contoh langsung, waktu lebih",fisik:"fisik: aksesibilitas ruang & alat, adaptasi gerak, alat tulis/pegangan khusus, waktu lebih",laras:"laras: aturan & rutinitas jelas, penguatan positif, jeda/menenangkan diri, tugas singkat bervariasi",autis:"autis: jadwal visual, rutinitas terstruktur, instruksi singkat satu-satu, minim distraksi sensorik, transisi diberi aba-aba",ganda:"ganda: gabungkan akomodasi sesuai kombinasi hambatan, fokus komunikasi & kemandirian",belajar:"kesulitan belajar: scaffolding, chunking materi, media multisensori, waktu & tugas dimodifikasi"};
if(!JENIS_ASES.includes("Asesmen Madrasah (AM)")) JENIS_ASES.push("Asesmen Madrasah (AM)");
/* ---------- konteks AI per mode ---------- */
function modeCtx(p){
  let t=""; const pr=S.profil;
  if(isPAUD()) t+=` Satuan pendidikan: PAUD (${pr.jenjang}${p&&p.kelas?`, kelompok ${p.kelas}`:""}), Fase Fondasi. Pembelajaran melalui BERMAIN yang bermakna dan terpadu; tidak membelajarkan calistung secara drill/akademik; libatkan orang tua; transisi PAUD–SD yang menyenangkan. CP Fase Fondasi terdiri atas 3 elemen: ${EL_PAUD.join("; ")}. Asesmen PAUD bersifat autentik melalui catatan anekdot, hasil karya, ceklis, dan foto berseri — tanpa nilai angka/predikat dan tanpa tes tertulis. PENTING: pada data ini satuan "JP" berarti 1 HARI kegiatan (± ${menitJP(pr.jenjang)} menit), sehingga jumlah JP = jumlah hari. Gunakan sebutan "anak" atau "murid" secara konsisten dan sesuai usia ${p&&p.kelas?p.kelas:"4–6 tahun"}.`;
  if(isMad()) t+=` Satuan pendidikan: ${isPAUD()?"RAUDHATUL ATHFAL (RA)":"MADRASAH ("+pr.jenjang+")"} di bawah Kementerian Agama — terapkan KMA No. 1503 Tahun 2025 dan Kurikulum Berbasis Cinta (Panca Cinta: ${PANCA.join(", ")}).`;
  if(isSLB()) t+=` Satuan pendidikan: PENDIDIKAN KHUSUS (${pr.jenjang}).`;
  if(showPPI() && p){ const h=((p.slb||{}).hambatan||[]); const hl=h.map(k=>(HAMBATAN.find(x=>x[0]===k)||[k,k])[1]);
    t+=` ${isSLB()?"Murid":"Di kelas ini terdapat murid"} berkebutuhan khusus${hl.length?` dengan hambatan: ${hl.join(", ")}`:""}. ${cpKhusus(p)?"Murid disertai hambatan intelektual — gunakan CP pendidikan khusus: tujuan fungsional, konkret, langkah kecil, banyak pengulangan, sesuai usia mental.":"Murid tanpa hambatan intelektual memakai CP reguler dengan prinsip modifikasi kurikulum dan pembelajaran (modifikasi, substitusi, omisi, duplikasi bila perlu)."} Sertakan akomodasi yang spesifik${h.length?": "+h.map(k=>AKOM[k]).filter(Boolean).join("; "):" sesuai hambatan murid"}.${(p.slb&&p.slb.diag)?` Catatan asesmen diagnostik kelas: ${String(p.slb.diag).slice(0,500)}.`:""}${(p.ppi&&p.ppi.list&&p.ppi.list.length)?` Ringkasan akomodasi dari PPI murid: ${p.ppi.list.filter(x=>x.akomodasi).slice(0,4).map(x=>String(x.akomodasi).replace(/\s+/g," ").slice(0,180)).join(" | ")||"-"}.`:""}`; }
  if(p && needDalil(p)) t+=` ATURAN DALIL: jangan menuliskan teks, terjemahan, maupun nomor ayat Al-Qur'an, teks hadis, nama perawi, atau tahun peristiwa sejarah Islam dari ingatan. Tuliskan penanda [Dalil: (topik singkat) — diisi & diverifikasi guru] di tempat dalil diperlukan.`;
  return t;
}
/* komponen modul khusus mode */
MOD_KEYS.identifikasi.splice(3,0,["cinta","Integrasi Panca Cinta (KBC)","topik Panca Cinta TP ini dan wujud integrasinya dalam sikap & kegiatan murid (khusus madrasah)"]);
MOD_KEYS.identifikasi.push(["akomodasi","Akomodasi Murid Berkebutuhan Khusus","jenis hambatan murid di kelas ini, akomodasi media & aksesibilitas, modifikasi materi/waktu/tugas/penilaian, peran guru pendamping, rujukan PPI"]);
const keysFor = sec => (MOD_KEYS[sec]||[]).filter(k=> (k[0]!=="cinta" || isMad()) && (k[0]!=="akomodasi" || showPPI()));
TPL_MAP.unshift([/panca cinta|kurikulum berbasis cinta|\bkbc\b|nilai cinta/,"cinta"],[/akomodasi|kebutuhan khusus|\bppi\b|\babk\b|inklusi/,"akomodasi"]);
const _tplSrcCinta = TPL_SRC.findIndex(x=>x[0]==="target"); if(!TPL_SRC.some(x=>x[0]==="cinta")) TPL_SRC.splice(_tplSrcCinta+1,0,["cinta","Integrasi Panca Cinta (KBC)","Identifikasi"],["akomodasi","Akomodasi Murid Berkebutuhan Khusus","Identifikasi"]);
/* teks kegiatan & instrumen khusus PAUD (dipakai genModSection) */
function pengSpec(){ if(!isPAUD()) return ""; return `Untuk SETIAP hari kegiatan buat item terpisah dengan key "p": label 'Hari N — Pembukaan (X menit)' berisi penyambutan, doa, circle time/pijakan sebelum main, pertanyaan pemantik; 'Hari N — Kegiatan Inti: Bermain Bermakna (X menit)' berisi pijakan lingkungan main dan kegiatan main di sentra/area/kelompok bernomor dengan subjudul Memahami, Mengaplikasi, Merefleksi (tandai prinsip [berkesadaran]/[bermakna]/[menggembirakan]), serta dukungan bagi anak yang perlu bantuan dan anak yang siap tantangan; 'Hari N — Istirahat & Makan Bersama (X menit)' bila relevan; 'Hari N — Penutup (X menit)' berisi recalling/refleksi pengalaman main, pesan, dan doa pulang. Tanpa lembar kerja calistung atau drill. Total menit tiap hari sesuai alokasi.`; }
function instrSpec(){ if(isPAUD()) return `ini satuan PAUD — buat 4 FORMAT instrumen asesmen PAUD siap cetak (bukan rubrik skor angka): (1) Catatan Anekdot dengan kolom "No","Nama Anak","Tanggal & Tempat","Peristiwa / Perilaku yang Teramati","Analisis Capaian (Elemen CP)","Umpan Balik / Tindak Lanjut"; (2) Ceklis Capaian dengan kolom "No","Indikator / Perilaku yang Diamati","Sudah Muncul","Belum Muncul","Keterangan" berisi 4–6 indikator dari TP; (3) Catatan Hasil Karya dengan kolom "No","Nama Anak","Hasil Karya","Cerita / Penjelasan Anak","Analisis Guru","Tindak Lanjut"; (4) Foto Berseri dengan kolom "Foto 1","Foto 2","Foto 3","Keterangan Proses","Analisis Capaian","Tindak Lanjut". Isi 2–3 baris contoh (nama anak: "Ananda A", "Ananda B"). Abaikan permintaan rubrik 4 tingkat di bawah. Lalu `; if(showPPI()) return `sertakan versi yang aksesibel bagi murid berkebutuhan khusus (huruf besar/gambar/lisan/praktik langsung) dan kolom akomodasi bila relevan; `; return ""; }
/* ---------- kop surat ---------- */
function kopLines(){ const pr=S.profil; const kota=(pr.kota||"").toUpperCase();
  return isMad() ? [pr.kop1||"KEMENTERIAN AGAMA REPUBLIK INDONESIA", pr.kop2||(kota?`KANTOR KEMENTERIAN AGAMA ${kota}`:"KANTOR KEMENTERIAN AGAMA KABUPATEN/KOTA")]
       : isSLB() ? [pr.kop1||"PEMERINTAH PROVINSI …", pr.kop2||"DINAS PENDIDIKAN"]
                 : [pr.kop1||(kota?`PEMERINTAH ${kota}`:"PEMERINTAH KABUPATEN/KOTA/PROVINSI"), pr.kop2||"DINAS PENDIDIKAN"]; }
function kopHTML(){ const pr=S.profil; if(!pr.kopOn) return ""; const [a,b]=kopLines();
  return `<p class="c" style="margin:0;font-size:12pt"><b>${esc(a)}</b></p><p class="c" style="margin:0;font-size:12pt"><b>${esc(b)}</b></p><p class="c" style="margin:0;font-size:15pt"><b>${esc((pr.sekolah||satuan().toUpperCase()).toUpperCase())}</b></p>${pr.alamat?`<p class="c" style="margin:0;font-size:9.5pt">${esc(pr.alamat)}</p>`:""}<hr style="border:0;border-top:3px double #000;margin:4pt 0 10pt">`; }
/* ---------- teks antarmuka & dokumen PAUD (JP = hari, Kelas = Kelompok) ---------- */
function paudFix(t){ return t.replace(/\bJP\b/g,"hari").replace(/Guru Mata Pelajaran/g,"Guru Kelompok").replace(/Mata Pelajaran/g,"Program Pembelajaran").replace(/\bmapel\b/g,"program").replace(/\bKelas\b/g,"Kelompok").replace(/\bLKPD\b/g,"Lembar Kegiatan"); }
function modeText(h){ if(!h || typeof S==="undefined" || !isPAUD()) return h; return String(h).replace(/(<textarea[\s\S]*?<\/textarea>)|>([^<]+)(?=<)/g,(m,ta,tx)=> ta ? ta : ">"+paudFix(tx)); }
/* ---------- langkah dinamis per mode ---------- */
const STEPS_MASTER = STEPS.map(s=>Object.assign({},s));
STEPS_MASTER.splice(STEPS_MASTER.findIndex(s=>s.id==="kktp"),0,{id:"ppi",n:0,t:"Profil Murid & PPI",ph:2,tags:["code","ai"]});
const GUIDE_BASE = Object.assign({},GUIDE);
const SARANA_BASE = SARANA.slice(), KKTP_BASE = KKTP_LVL.slice();
const KKTP_PAUD = ["Belum Berkembang","Mulai Berkembang","Berkembang Sesuai Harapan","Berkembang Sangat Baik"];
const T_PAUD = {paket:"Kelompok & Jadwal Kegiatan",cp:"CP Fase Fondasi",atp:"ATP & Topik Pembelajaran",kktp:"Indikator Perkembangan (KKTP)",modul:"Modul Ajar PAUD / RPPH",lkpd:"Lembar Kegiatan Anak",asesmen:"Rencana Asesmen Autentik",analisis:"Catatan Perkembangan & Rapor PAUD",jurnal:"Jurnal Harian Guru"};
let _modeSig="";
function syncMode(){
  const sig=[MODE(),S.profil.jenjang,showPPI()].join("|"); if(sig===_modeSig) return; _modeSig=sig;
  const list=STEPS_MASTER.filter(s=> (s.id!=="ppi" || showPPI()) && (s.id!=="koko" || isPAUD())).map((s,i)=>Object.assign({},s,{n:i+1}));
  if(isPAUD()) list.forEach(s=>{ if(T_PAUD[s.id]) s.t=T_PAUD[s.id]; });
  STEPS.length=0; list.forEach(s=>STEPS.push(s));
  KKTP_LVL.splice(0,KKTP_LVL.length,...(isPAUD()?KKTP_PAUD:KKTP_BASE));
  const extra = isPAUD() ? ["Alat Permainan Edukatif (APE)","Sentra / area main","Halaman & alat main luar","Bahan alam & loose parts","Buku cerita bergambar"]
              : showPPI() ? ["Ruang sumber / ruang terapi","Guru Pendamping Khusus (GPK)","Alat bantu dengar / sistem FM","Buku braille / reglet & stylus","Media taktual & audio","Jalur & toilet aksesibel"] : [];
  SARANA.splice(0,SARANA.length,...SARANA_BASE,...extra);
  Object.keys(GUIDE).forEach(k=>delete GUIDE[k]); Object.assign(GUIDE,GUIDE_BASE,isPAUD()?GUIDE_PAUD:{},showPPI()?{ppi:GUIDE_PPI}:{});
  if(isPAUD()) MOD_FORMATS.PAUD={t:"Modul Ajar PAUD (RPPH)",judul:"MODUL AJAR PAUD"}; else delete MOD_FORMATS.PAUD;
}
const GUIDE_PAUD = {
  paket:["Satu paket = satu kelompok (mis. Kelompok B). Pada mode PAUD, satuan jam pelajaran <b>dihitung sebagai 1 hari kegiatan</b>; centang hari masuk (umumnya Senin–Jumat) dengan nilai 1.","Pilih program <b>Intrakurikuler Terpadu</b> agar ketiga elemen CP dikembangkan bersama melalui topik/tema."],
  cp:["CP Fase Fondasi terdiri atas 3 elemen: Nilai Agama dan Budi Pekerti; Jati Diri; Dasar-dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni.","Klik <b>Isi 3 elemen Fase Fondasi</b> lalu tempel rumusan resmi dari Keputusan Kepala BSKAP No. 046/H/KR/2025, atau buat draf dengan AI."],
  atp:["Turunkan tiap elemen menjadi TP yang dikelompokkan dalam <b>topik</b> (mis. Diriku, Keluargaku, Tanaman). Kolom alokasi dalam <b>hari</b>: 5 hari ≈ 1 pekan.","Satu topik boleh memadukan beberapa elemen — tulis elemen utamanya."],
  kktp:["Indikator perkembangan memakai 4 tingkat deskriptif: Belum Berkembang · Mulai Berkembang · Berkembang Sesuai Harapan · Berkembang Sangat Baik.","Di PAUD tidak ada nilai angka; indikator dipakai sebagai acuan pengamatan."],
  modul:["Pilih format <b>Modul Ajar PAUD (RPPH)</b>. Kegiatan disusun per hari: Pembukaan · Kegiatan Inti (bermain bermakna) · Istirahat · Penutup.","Instrumen asesmen otomatis berbentuk format catatan anekdot, ceklis, hasil karya, dan foto berseri."],
  asesmen:["Asesmen PAUD bersifat autentik: catatan anekdot, hasil karya, ceklis, dan foto berseri. Tidak ada tes tertulis atau nilai angka."],
  analisis:["Isi daftar anak di Langkah Absensi terlebih dahulu.","Tab <b>Catatan Perkembangan</b>: catat hasil pengamatan harian per anak (teknik, elemen, TP). Matriks sebaran menunjukkan anak/elemen yang belum punya catatan.","Tab <b>Laporan Hasil Belajar</b>: AI menyusun narasi per elemen <b>hanya dari catatan Anda</b>. Lengkapi pertumbuhan & kehadiran (otomatis dari absensi), lalu unduh rapor tiap anak."]
};
const GUIDE_PPI = ["Tentukan karakteristik kelas: jenis hambatan murid dan apakah murid disertai <b>hambatan intelektual</b> (memakai CP Pendidikan Khusus) atau tidak (CP reguler dengan modifikasi).","Isi catatan asesmen diagnostik kelas — dipakai AI saat menyusun ATP, modul, dan asesmen.","Buat <b>PPI (Program Pembelajaran Individual)</b> per murid: isi hasil asesmen, lalu klik ✦ Susun draf PPI. Semua isian bisa diedit dan diunduh untuk ditandatangani orang tua."];
/* ---------- tampilan Profil ---------- */
const MODE_DEF = {umum:"SD",madrasah:"MI",paud:"TK",slb:"SDLB"};
const JEN_CONV = {
  umum:{MI:"SD",MTs:"SMP",MA:"SMA",MAK:"SMK",SDLB:"SD",SMPLB:"SMP",SMALB:"SMA"},
  madrasah:{SD:"MI",SMP:"MTs",SMA:"MA",SMK:"MAK",SDLB:"MI",SMPLB:"MTs",SMALB:"MA"},
  slb:{SD:"SDLB",MI:"SDLB",SMP:"SMPLB",MTs:"SMPLB",SMA:"SMALB",SMK:"SMALB",MA:"SMALB",MAK:"SMALB"},
  paud:{}
};
A.setMode = m => { const pr=S.profil; if((pr.mode||"umum")===m) return; pr.mode=m; pr.jenjang=JEN_CONV[m][pr.jenjang]||MODE_DEF[m]; pr.menitJP="";
  S.paket.forEach(p=>{ if(m==="paud"){ if(!p.mapel) p.mapel=MAPEL_PAUD[0]; if(!jpWeek(p)) ["Senin","Selasa","Rabu","Kamis","Jumat"].forEach(h=>p.hari[h]=1); }
    if(p.kelas && !(KELAS[pr.jenjang]||[]).map(String).includes(String(p.kelas))) p.kelas="";
    p.cp.sumber = cpSrc(p); if(p.modul&&p.modul.cfg){ p.modul.cfg.menit=0; if(m==="paud") p.modul.cfg.format="PAUD"; else if(p.modul.cfg.format==="PAUD") p.modul.cfg.format="RPM"; } });
  touch(); render(); toast({madrasah:"Mode Madrasah aktif: mapel Kemenag, Panca Cinta, kop Kemenag, istilah madrasah.",paud:"Mode PAUD aktif: Fase Fondasi, JP = hari kegiatan, asesmen autentik & rapor PAUD.",slb:"Mode SLB aktif: CP pendidikan khusus, PPI per murid, akomodasi di modul.",umum:"Mode Sekolah Umum aktif."}[m],"good"); };
function modeCard(){
  const pr=S.profil; const m=pr.mode||"umum";
  const opt=(id,ic,t,s)=>`<button class="tpc ${m===id?"on":""}" data-act="setMode" data-arg="${id}" style="flex-direction:column;align-items:flex-start;text-align:left;min-height:92px"><span style="font-size:22px">${ic}</span><b style="font-size:14px">${t}</b><p>${s}</p></button>`;
  const info = {
    madrasah:`<b>Mode Madrasah aktif</b><span>CP Al-Qur'an Hadis, Akidah Akhlak, Fikih, SKI & Bahasa Arab mengacu Keputusan Dirjen Pendis No. 9941 Tahun 2025; mapel umum mengacu 046/H/KR/2025. Setiap TP diberi topik Panca Cinta (KMA No. 1503 Tahun 2025). Dalil tidak ditulis AI — diberi penanda untuk diisi & diverifikasi guru.</span>`,
    paud:`<b>Mode PAUD aktif${pr.jenjang==="RA"?" · RA (Kemenag)":""}</b><span>Fase Fondasi dengan 3 elemen CP (046/H/KR/2025). Satuan <b>jam pelajaran dihitung per hari kegiatan</b> dan istilah kelas menjadi Kelompok. Modul Ajar PAUD (RPPH), asesmen autentik (anekdot · hasil karya · ceklis · foto berseri), dan Laporan Hasil Belajar naratif per anak.${pr.jenjang==="RA"?" RA juga memakai Panca Cinta & kop Kemenag.":""}</span>`,
    slb:`<b>Mode SLB aktif</b><span>Murid dengan hambatan intelektual memakai CP Pendidikan Khusus (046/H/KR/2025); tanpa hambatan intelektual memakai CP reguler dengan modifikasi. Ada langkah <b>Profil Murid & PPI</b>, mapel Program Kebutuhan Khusus & Keterampilan, serta akomodasi per hambatan di modul.</span>`,
    umum:""}[m];
  return `<div class="card"><div class="card-h"><div><h3>Mode Satuan Pendidikan</h3><p>Menentukan jenjang, daftar mapel, sumber CP, istilah, langkah, dan kop dokumen.</p></div></div>
    <div class="mode-grid" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px">${opt("umum","🏫","Sekolah Umum","SD · SMP · SMA · SMK")}${opt("madrasah","🕌","Madrasah","MI · MTs · MA · MAK — Panca Cinta & kop Kemenag")}${opt("paud","🧸","PAUD / TK / RA","TK · KB · TPA · SPS · RA — Fase Fondasi")}${opt("slb","🤝","SLB","SDLB · SMPLB · SMALB — PPI & akomodasi")}</div>
    ${info?`<div class="note info" style="margin:12px 0 0"><span>${{madrasah:"🕌",paud:"🧸",slb:"🤝"}[m]}</span><div class="grid" style="gap:2px;flex:1">${info}</div></div>`:""}
    <div class="row" style="margin-top:12px">${!isPAUD()&&!isSLB()?`<label class="chip ${pr.inklusi?"on":""}"><input type="checkbox" data-b="profil.inklusi" data-rr ${pr.inklusi?"checked":""}> ${satuan()} inklusif — ada murid berkebutuhan khusus (aktifkan PPI & akomodasi)</label>`:""}
      <span class="mini">Durasi 1 ${isPAUD()?"hari kegiatan":"JP"}:</span><input class="in sm num" type="number" min="5" max="600" data-b="profil.menitJP" data-num data-rr-blur value="${esc(pr.menitJP||"")}" placeholder="${MENIT_STD[pr.jenjang]||35}"><span class="mini">menit (kosong = standar ${esc(pr.jenjang)}: ${MENIT_STD[pr.jenjang]||35} menit${isSLB()?" — struktur kurikulum SLB":isPAUD()?" — PAUD usia 4–6 th min. 900 menit/pekan":""})</span></div></div>`;
}
function kopCard(){ const pr=S.profil; const [a,b]=kopLines();
  return `<div class="card"><div class="card-h"><div><h3>Kop Dokumen</h3><p>${isMad()?"Kop Kementerian Agama":"Kop instansi/dinas"} di bagian atas setiap dokumen Word & cetak.</p></div><div class="acts"><label class="chip ${pr.kopOn?"on":""}"><input type="checkbox" data-b="profil.kopOn" data-rr ${pr.kopOn?"checked":""}> Pakai kop</label></div></div>
    ${pr.kopOn?`<div class="grid g3">${field("Baris 1", `<input class="in" data-b="profil.kop1" data-rr-blur value="${esc(pr.kop1||"")}" placeholder="${esc(a)}">`)}${field("Baris 2", `<input class="in" data-b="profil.kop2" data-rr-blur value="${esc(pr.kop2||"")}" placeholder="${esc(b)}">`, isMad()?"":isSLB()?"SLB umumnya di bawah Dinas Pendidikan Provinsi":"SMA/SMK: biasanya Dinas Pendidikan Provinsi")}${field(`Alamat ${satuan()}`, `<input class="in" data-b="profil.alamat" data-rr-blur value="${esc(pr.alamat||"")}" placeholder="Jl. … Telp … Email …">`)}</div>
    <div class="doc" style="margin-top:12px;padding:16px 24px">${kopHTML()}<p class="c" style="color:#999"><i>Contoh tampilan kop</i></p></div>`:""}</div>`;
}
const _vProfil=V.profil; V.profil = () => {
  let h=_vProfil();
  if(isPAUD()){ const ra=S.profil.jenjang==="RA"; h=h.replace("Nama Sekolah *",ra?"Nama RA *":"Nama Lembaga PAUD *").replace("Contoh: SD Negeri 1 Nusantara",ra?"Contoh: RA Al-Hikmah Nusantara":"Contoh: TK Negeri Pembina Nusantara").replace("Nama Kepala Sekolah",ra?"Nama Kepala RA":"Nama Kepala TK / Lembaga").replace("NIP Kepala Sekolah",ra?"NIP Kepala RA":"NIP Kepala TK / Lembaga").replace("Sarana & Kondisi Sekolah","Sarana & Kondisi Lembaga").replace("Kondisi kelas / sekolah (opsional)","Kondisi kelompok / lembaga (opsional)").replace("Jenjang *","Bentuk Satuan PAUD *"); }
  else if(isMad()) h=h.replace("Nama Sekolah *","Nama Madrasah *").replace("Contoh: SD Negeri 1 Nusantara","Contoh: MI Negeri 1 Nusantara").replace("Nama Kepala Sekolah","Nama Kepala Madrasah").replace("NIP Kepala Sekolah","NIP Kepala Madrasah").replace("Sarana & Kondisi Sekolah","Sarana & Kondisi Madrasah").replace("Kondisi kelas / sekolah (opsional)","Kondisi kelas / madrasah (opsional)");
  else if(isSLB()) h=h.replace("Contoh: SD Negeri 1 Nusantara","Contoh: SLB Negeri 1 Nusantara").replace("Mis. 32 murid per kelas, sebagian belum lancar membaca","Mis. 6 murid per rombel, 2 murid memakai kursi roda, ada GPK");
  return modeCard() + h + kopCard();
};
const _dProfil=D.profil; D.profil = () => _dProfil();
/* ---------- label langkah ---------- */
const _stepTitle=()=>{ syncMode(); STEPS[0].t = `Profil Guru & ${satuan()}`; };
/* ---------- data contoh madrasah ---------- */
A.loadSampleMI = async () => { closeDD(); await A.loadSample(); const p=S.paket[0]; if(!p || p.mapel!=="IPAS") return;
  Object.assign(S.profil,{mode:"madrasah",jenjang:"MI",sekolah:"MI Negeri 1 Nusantara",kepsek:"Drs. H. Ahmad Fauzi, M.Pd.I.",kopOn:true,alamat:"Jl. Pendidikan No. 1, Sleman, D.I. Yogyakarta"});
  p.atp.forEach((r,i)=>r.cinta=["Cinta Allah dan Rasul-Nya","Cinta Ilmu","Cinta Ilmu","Cinta Tanah Air","Cinta Lingkungan","Cinta Lingkungan","Cinta Allah dan Rasul-Nya","Cinta Tanah Air"][i]||PANCA[i%5]);
  p.cp.sumber=cpSrc(p); touch(); render(); toast("Data contoh Madrasah dimuat (IPAS MI Kelas 5 + Panca Cinta).","good"); };
/* =====================================================================
   FASE 2 & 3 — SLB (pendidikan khusus) dan PAUD/TK/RA
   SLB : CP Pendidikan Khusus (Kepka BSKAP 046/H/KR/2025) bagi murid dengan
         hambatan intelektual; CP reguler + modifikasi bagi yang tanpa hambatan
         intelektual. Asesmen diagnostik → Program Pembelajaran Individual (PPI).
   PAUD: CP Fase Fondasi (3 elemen), asesmen autentik (catatan anekdot, hasil
         karya, ceklis, foto berseri) dan Laporan Hasil Belajar naratif.
   ===================================================================== */
GUIDE_BASE.profil[0] = "Pilih <b>Mode Satuan Pendidikan</b>: Sekolah Umum, Madrasah, PAUD/TK/RA, atau SLB. Mode menentukan jenjang, daftar mapel, sumber CP, istilah, langkah tambahan (PPI untuk SLB, Rapor PAUD), dan kop dokumen. Sekolah umum/madrasah inklusif dapat mengaktifkan PPI & akomodasi.";
STEP_WHY.ppi = "Asesmen diagnostik & PPI menentukan tujuan dan akomodasi tiap murid berkebutuhan khusus.";
SUP_STEP.ppi = "ppi"; SUP_STEP.paud = "analisis";
const TEK_PAUD = ["Catatan Anekdot","Hasil Karya","Ceklis","Foto Berseri"];
const firstName = n => String(n||"").trim().split(/\s+/)[0] || "Ananda";
function sign3(a,b,c){ const pr=S.profil; const col=(t,n,nip)=>`<td class="c" style="width:33%">${t}<br><br><br><br><b><u>${esc(n||"....................................")}</u></b>${nip!==undefined?`<br>NIP. ${esc(nip||"-")}`:""}</td>`;
  return `<br><p style="text-align:right">${esc(pr.kota||"..........")}, ${esc(pr.tglTtd?fmtTgl(pr.tglTtd):"....................")}</p><table class="nob"><tr>${col(a[0],a[1],a[2])}${col(b[0],b[1],b[2])}${col(c[0],c[1],c[2])}</tr></table>`; }

/* ---------------- status langkah ---------------- */
const _stepStatusBase = stepStatus;
stepStatus = function(id){
  const p=P(); const st=(done,part,txt)=>({done,part:part&&!done,txt});
  if(id==="ppi"){ if(!p) return st(false,false,""); const L=(p.ppi&&p.ppi.list)||[]; const ok=L.filter(x=>x.tjPendek&&x.akomodasi).length; const h=((p.slb||{}).hambatan||[]).length;
    return st(ok>0 && ok===L.length, h>0||L.length>0, L.length?`${ok}/${L.length} PPI lengkap`:h?`${h} jenis hambatan · belum ada PPI`:"Isi karakteristik murid"); }
  if(id==="analisis" && isPAUD()){ if(!p) return st(false,false,""); const d=p.paud||{obs:[],rapor:{}}; const kd=KD(p,false); const M=kd?kd.murid:[]; const ids=new Set(M.map(m=>m.id));
    const nObs=(d.obs||[]).filter(o=>ids.has(o.mid)).length; const ok=M.filter(m=>raporOk((d.rapor||{})[m.id])).length;
    return st(M.length>0 && ok===M.length, nObs>0||ok>0, !M.length?"Daftar anak kosong":`${nObs} catatan · ${ok}/${M.length} rapor`); }
  return _stepStatusBase(id);
};

/* =====================================================================
   SLB / INKLUSI — Profil Murid & PPI
   ===================================================================== */
const PPI_F = [
  ["hambatan","Jenis Hambatan / Kebutuhan Khusus",1],["usia","Usia Kronologis / Usia Mental",1],
  ["asesmen","Hasil Asesmen Diagnostik (Kondisi Saat Ini)",4],["kekuatan","Kekuatan & Minat",2],["kebutuhan","Kebutuhan Belajar",3],
  ["tjPanjang","Tujuan Jangka Panjang (1 semester)",3],["tjPendek","Tujuan Jangka Pendek (bertahap & terukur)",5],
  ["kegiatan","Materi, Kegiatan & TP Terkait",4],["akomodasi","Akomodasi & Modifikasi",4],["layanan","Layanan Pendukung",3],
  ["evaluasi","Indikator Keberhasilan & Evaluasi",4],["ortu","Peran Orang Tua di Rumah",3]];
function PPI(p=P()){ p.slb=Object.assign({hambatan:[],cpKhusus:false,diag:""},p.slb||{}); p.ppi=p.ppi||{list:[]}; p.ppi.list=p.ppi.list||[]; return p.ppi; }
const hamLabel = k => (HAMBATAN.find(x=>x[0]===k)||[k,k])[1];
V.ppi = () => {
  const n=needPaket(); if(n) return n; const p=P(); const L=PPI(p).list; const s=p.slb; const kd=KD(p);
  if(!L.find(x=>x.id===UI.ppiSel)) UI.ppiSel=(L[0]||{}).id||"";
  const cur=L.find(x=>x.id===UI.ppiSel); const free=kd.murid.filter(m=>!L.some(x=>x.mid===m.id)); const ci=L.indexOf(cur);
  return `${rombelBar(p)}<div class="card"><div class="card-h"><div><h3>Karakteristik Murid ${esc(rLabel(p))}</h3><p>Dipakai di semua prompt AI (ATP, modul, LKPD, asesmen) agar akomodasi sesuai hambatan murid.</p></div></div>
    <div class="chips">${HAMBATAN.map(([k,l])=>`<label class="chip ${s.hambatan.includes(k)?"on":""}"><input type="checkbox" data-act="slbHam" data-arg="${k}" ${s.hambatan.includes(k)?"checked":""}>${esc(l)}</label>`).join("")}</div>
    <div class="row" style="margin-top:12px"><label class="chip ${s.cpKhusus?"on":""}"><input type="checkbox" data-act="slbCPK" ${s.cpKhusus?"checked":""}> Murid disertai <b>hambatan intelektual</b> → pakai CP Pendidikan Khusus</label><span class="badge info">Sumber CP: ${esc(cpSrc(p))}</span></div>
    <div class="note info" style="margin:12px 0"><span>ℹ</span><div class="grow">Murid berkebutuhan khusus <b>tanpa</b> hambatan intelektual memakai CP reguler dengan prinsip modifikasi kurikulum & pembelajaran. Murid <b>dengan</b> hambatan intelektual memakai CP Pendidikan Khusus (fase A–F menurut kelas & usia mental).</div></div>
    ${field("Catatan asesmen diagnostik kelas (opsional)", `<textarea class="in" rows="3" data-b="P.slb.diag" placeholder="Mis. 5 murid rungu: 3 memakai BISINDO, 2 oral dengan ABD; 1 murid low vision butuh huruf ≥ 18 pt; rentang membaca: kata–kalimat sederhana">${esc(s.diag||"")}</textarea>`)}</div>
  <div class="card"><div class="card-h"><div><h3>Program Pembelajaran Individual (PPI) · ${L.length} murid</h3><p>Disusun dari asesmen diagnostik sebelum perencanaan pembelajaran. Nama murid tidak dikirim ke AI.</p></div></div>
    <div class="row">${free.length?`<select class="in" id="ppiPick" style="min-width:220px">${free.map(m=>`<option value="${m.id}">${esc(m.nama)}</option>`).join("")}</select><button class="btn pri" data-act="ppiAdd">＋ Buat PPI</button><span class="mini">atau</span>`:kd.murid.length?"":`<span class="mini">Daftar murid kosong — isi di Langkah Absensi, atau ketik nama:</span>`}
      <input class="in" id="ppiNama" style="max-width:220px" placeholder="Nama murid (manual)"><button class="btn" data-act="ppiAddManual">＋ Manual</button></div>
    ${L.length?`<div class="chips" style="margin-top:12px">${L.map(x=>`<button class="chip ${x.id===UI.ppiSel?"on":""}" data-act="ppiSel" data-arg="${x.id}">${x.tjPendek&&x.akomodasi?"✓ ":""}${esc(x.nama)}</button>`).join("")}</div>`:`<div class="empty" style="margin-top:12px"><b>Belum ada PPI</b>Pilih murid lalu klik "Buat PPI".</div>`}</div>
  ${cur?`<div class="card"><div class="card-h"><div><span class="tag ai">✦ 1 panggilan AI</span><h3 style="margin-top:6px">PPI · ${esc(cur.nama)}</h3><p>Isi hasil asesmen terlebih dahulu; AI menyusun tujuan, akomodasi, layanan, dan evaluasi hanya dari data itu.</p></div>
    <div class="acts"><button class="btn ai" data-act="ppiGen">✦ Susun draf PPI</button><button class="btn" data-act="ppiWord">⬇ Word murid ini</button><button class="btn danger sm" data-act="ppiDel">Hapus</button></div></div>
    <div class="grid g2">${field("Nama Murid", `<input class="in" data-b="P.ppi.list.${ci}.nama" data-rr-blur value="${esc(cur.nama)}">`)}${PPI_F.slice(0,2).map(([k,l])=>field(l, `<input class="in" data-b="P.ppi.list.${ci}.${k}" value="${esc(cur[k]||"")}" placeholder="${k==="hambatan"?esc(s.hambatan.map(hamLabel).join(", ")||"Mis. Disabilitas Rungu (B)"):"Mis. 10 tahun / usia mental ± 7 tahun"}">`)).join("")}
      ${field("Jadwal evaluasi PPI", `<input class="in" data-b="P.ppi.list.${ci}.jadwal" value="${esc(cur.jadwal||"")}" placeholder="Mis. Tengah & akhir semester ${esc(p.semester)}">`)}</div>
    <div class="grid g2" style="margin-top:12px">${PPI_F.slice(2).map(([k,l,r])=>field(l, `<textarea class="in" rows="${r}" data-b="P.ppi.list.${ci}.${k}">${esc(cur[k]||"")}</textarea>`)).join("")}</div></div>`:""}`;
};
A.slbHam = (k,el) => { const p=P(); PPI(p); const h=p.slb.hambatan; p.slb.hambatan = el.checked ? [...new Set([...h,k])] : h.filter(x=>x!==k);
  if(k==="intelektual" && el.checked && !p.slb.cpKhusus){ p.slb.cpKhusus=true; p.cp.sumber=cpSrc(p); toast("Hambatan intelektual dipilih → sumber CP diganti ke CP Pendidikan Khusus. Hapus centang bila tidak sesuai.","good"); }
  touch(); render(); };
A.slbCPK = (_,el) => { const p=P(); PPI(p); p.slb.cpKhusus=!!el.checked; p.cp.sumber=cpSrc(p); touch(); render(); };
A.ppiSel = id => { UI.ppiSel=id; render(); };
function ppiNew(p,mid,nama){ const x={id:uid(),mid,nama,hambatan:(p.slb.hambatan||[]).map(hamLabel).join(", ")}; PPI_F.forEach(([k])=>{ if(x[k]===undefined) x[k]=""; }); p.ppi.list.push(x); UI.ppiSel=x.id; touch(); render(); }
A.ppiAdd = () => { const p=P(); PPI(p); const id=$("#ppiPick")&&$("#ppiPick").value; const m=KD(p).murid.find(x=>x.id===id); if(!m) return toast("Pilih murid","bad"); ppiNew(p,m.id,m.nama); };
A.ppiAddManual = () => { const p=P(); PPI(p); const n=($("#ppiNama").value||"").trim(); if(!n) return toast("Ketik nama murid","bad"); ppiNew(p,"",n); };
A.ppiDel = async () => { const p=P(); const x=p.ppi.list.find(y=>y.id===UI.ppiSel); if(!x||!await ask("Hapus PPI?",`PPI <b>${esc(x.nama)}</b> akan dihapus.`,"Hapus",true)) return; p.ppi.list=p.ppi.list.filter(y=>y!==x); touch(); render(); };
A.ppiGen = async () => { const p=P(); const x=p.ppi.list.find(y=>y.id===UI.ppiSel); if(!x) return;
  if(!String(x.asesmen||"").trim()) return toast("Isi dulu Hasil Asesmen Diagnostik murid ini","bad");
  const filled=["tjPanjang","tjPendek","akomodasi","evaluasi"].some(k=>x[k]); if(filled && !await ask("Timpa isian PPI?","Tujuan, akomodasi, layanan, dan evaluasi yang sudah ada akan diganti draf AI.","Susun ulang")) return;
  const tps=p.atp.filter(r=>r.semester===p.semester).map(r=>`${tpLabel(p,r.id)}: ${r.tp}`).join("\n")||"-";
  const prompt=`${ctxPaket(p)}
Susun draf Program Pembelajaran Individual (PPI) untuk SATU murid berkebutuhan khusus pada mata pelajaran ${p.mapel} kelas ${p.kelas}, semester ${p.semester}. Nama murid sengaja tidak disebutkan; sebut "murid".
Data murid: jenis hambatan: ${x.hambatan||"-"}; usia kronologis/mental: ${x.usia||"-"}; kekuatan & minat: ${x.kekuatan||"-"}.
Hasil asesmen diagnostik (kondisi saat ini): """${x.asesmen}"""
TP mata pelajaran pada semester ini:
${tps}
Ketentuan: dasarkan HANYA pada data asesmen di atas, jangan menyimpulkan diagnosis medis baru. Tujuan jangka panjang 1–2 butir untuk satu semester. Tujuan jangka pendek 3–5 butir yang bertahap, spesifik, dapat diamati dan diukur (kondisi – perilaku – kriteria keberhasilan), terkait TP di atas yang sudah dimodifikasi sesuai kemampuan murid. Materi/kegiatan menyebut TP terkait. Akomodasi konkret per aspek (media & aksesibilitas, waktu, lingkungan/posisi duduk, cara murid merespons, cara penilaian). Layanan pendukung (Program Kebutuhan Khusus, GPK, terapi, kolaborasi). Evaluasi: indikator keberhasilan, teknik & jadwal. Peran orang tua yang praktis di rumah. Tulis poin bernomor dengan baris baru (\\n). Bila data kurang, tetap susun dan beri tanda [perlu dilengkapi guru].
Format JSON: {"kebutuhan":"...","kekuatan":"...","tjPanjang":"...","tjPendek":"...","kegiatan":"...","akomodasi":"...","layanan":"...","evaluasi":"...","ortu":"..."}`;
  try{ const r=await callAI(prompt,"AI menyusun draf PPI…"); let n=0;
    ["kebutuhan","tjPanjang","tjPendek","kegiatan","akomodasi","layanan","evaluasi","ortu"].forEach(k=>{ if(r[k]){ x[k]=String(r[k]).replace(/\*\*/g,""); n++; } });
    if(r.kekuatan && !x.kekuatan) x.kekuatan=String(r.kekuatan);
    if(!n) throw new Error("format jawaban tidak dikenali"); touch(); render(); toast("Draf PPI tersusun. Tinjau & sesuaikan bersama orang tua/GPK.","good"); }catch(e){ aiFail(e); } };
function ppiDoc(p,x){ const pr=S.profil; const kd=KD(p); const m=kd.murid.find(y=>y.id===x.mid)||{};
  const id=[["Nama Murid",x.nama],["Nomor Induk",m.nis||"-"],["Kelas / Fase",`${p.kelas}${activeRombel(p)?" ("+activeRombel(p)+")":""} / ${faseOf(p.kelas)}`],["Mata Pelajaran",p.mapel],["Semester / Tahun Ajaran",`${p.semester} / ${pr.tahun||"-"}`],["Jenis Hambatan",x.hambatan||"-"],["Usia Kronologis / Mental",x.usia||"-"],["Jadwal Evaluasi PPI",x.jadwal||"-"]];
  return {html:`<h1>Program Pembelajaran Individual (PPI)</h1><h2>${esc(pr.sekolah||"")}</h2><table class="nob">${id.map(r=>`<tr><td style="width:160pt">${esc(r[0])}</td><td>: ${esc(r[1])}</td></tr>`).join("")}</table>
  <table>${PPI_F.slice(2).map(([k,l],i)=>`<tr><td style="width:28%"><b>${String.fromCharCode(65+i)}. ${esc(l)}</b></td><td class="pre">${nl2br(x[k]||"")}</td></tr>`).join("")}</table>
  ${sign3(["Orang Tua / Wali Murid",""],["Guru"+(p.mapel?" "+esc(p.mapel).slice(0,40):""),pr.guru,pr.nip],[`Mengetahui,<br>Kepala ${esc(pr.sekolah||satuan())}`,pr.kepsek,pr.nipKepsek])}`}; }
function ppiKelasDoc(p){ const s=p.slb||{hambatan:[]}; const L=(p.ppi&&p.ppi.list)||[];
  return {html:`<h1>Profil Murid Berkebutuhan Khusus</h1><h2>${esc(p.mapel)} — Kelas ${esc(p.kelas)}</h2>${docIdent(p,[["Sumber CP",cpSrc(p)]])}
  <table><tr><th style="width:30%">Aspek</th><th>Keterangan</th></tr><tr><td>Jenis hambatan di kelas</td><td>${esc(s.hambatan.map(hamLabel).join(", ")||"-")}</td></tr><tr><td>Hambatan intelektual</td><td>${s.cpKhusus?"Ya — memakai CP Pendidikan Khusus":"Tidak — CP reguler dengan modifikasi kurikulum & pembelajaran"}</td></tr><tr><td>Catatan asesmen diagnostik</td><td class="pre">${nl2br(s.diag||"-")}</td></tr></table>
  ${L.length?`<h3>Rekap PPI</h3><table class="small"><tr><th>No</th><th>Nama Murid</th><th>Hambatan</th><th>Tujuan Jangka Pendek</th><th>Akomodasi Utama</th></tr>${L.map((x,i)=>`<tr><td class="c">${i+1}</td><td>${esc(x.nama)}</td><td>${esc(x.hambatan)}</td><td class="pre">${nl2br(String(x.tjPendek||"").slice(0,500))}</td><td class="pre">${nl2br(String(x.akomodasi||"").slice(0,400))}</td></tr>`).join("")}</table>`:""}${docSign()}`}; }
D.ppi = () => { const p=P(); PPI(p); return [ppiKelasDoc(p), ...p.ppi.list.map(x=>ppiDoc(p,x))]; };
A.ppiWord = () => { const p=P(); const x=p.ppi.list.find(y=>y.id===UI.ppiSel); if(x) downloadWord(`PPI - ${x.nama} - ${p.mapel}`, [ppiDoc(p,x)]); };

/* =====================================================================
   PAUD — CP Fase Fondasi, KKTP deskriptif, Modul Ajar PAUD
   ===================================================================== */
const _vCP = V.cp; V.cp = () => { const h=_vCP(); return isPAUD() ? h.replace("Mis. Bilangan; Aljabar; Pengukuran; Geometri; Analisis Data dan Peluang", esc(EL_PAUD.join("; "))) : h; };
A.cpPaudEl = async () => { const p=P(); if(p.cp.elemen.length && !await ask("Ganti daftar elemen?","Daftar elemen saat ini akan diganti 3 elemen Fase Fondasi (teks dikosongkan).","Ganti")) return;
  p.cp.elemen=EL_PAUD.map(nama=>({nama,teks:"",jp:""})); p.cp.elemenHint=EL_PAUD.join("; "); p.cp.sumber=cpSrc(p); touch(); render(); toast("3 elemen Fase Fondasi disiapkan","good"); };
const KKTP_NOTE_RE = /<div class="note info" style="margin-top:8px;margin-bottom:0"><span>ℹ<\/span><div class="grow"><b>Interval nilai ketercapaian<\/b>[\s\S]*?<\/div><\/div>/;
const _vKKTP = V.kktp; V.kktp = () => { const h=_vKKTP(); return isPAUD()? h.replace(KKTP_NOTE_RE,`<div class="note info" style="margin-top:8px;margin-bottom:0"><span>🧸</span><div class="grow">Di PAUD tidak ada nilai angka. Indikator dipakai sebagai acuan pengamatan (catatan anekdot, ceklis, hasil karya, foto berseri) dan bahan narasi Laporan Hasil Belajar.</div></div>`) : h; };
const _dKKTP = D.kktp; D.kktp = () => { const s=_dKKTP(); if(isPAUD()) s.forEach(x=>{ x.html=x.html.replace(/<h3>Interval Nilai Ketercapaian<\/h3><table>[\s\S]*?<\/table>/,"<p><i>Tingkat perkembangan bersifat deskriptif; tidak dikonversi menjadi nilai angka.</i></p>"); }); return s; };
const _vModul = V.modul; V.modul = () => { const p=P(); if(isPAUD() && p && p.modul && !p.modul.cfg.format) p.modul.cfg.format="PAUD";
  let h=_vModul(); if(isPAUD()){ const c=p&&p.modul.cfg; const r=c&&tpRow(p,c.tp); h=h.replace("3. Jumlah Pertemuan","3. Jumlah Hari Kegiatan").replace("4. Menit per JP","4. Menit per hari"); if(r&&+c.pert!==+r.jp) h=h.replace(/(data-b="P\.modul\.cfg\.pert"[^>]*>)/,`$1<div class="hint" style="color:var(--rust)">Alokasi TP ini ${r.jp} hari — samakan agar kegiatan tersusun per hari.</div>`); }
  else h=h.replace(/<button class="btn sm[^"]*" data-act="modFmt" data-arg="PAUD">[\s\S]*?<\/button>/,"");
  return h; };
const _modDocBase = modulDocHTML;
modulDocHTML = function(p, id, ui, fmtOverride){
  const fmt=fmtOverride||p.modul.cfg.format||"RPM";
  if(fmt!=="PAUD") return _modDocBase(p,id,ui,fmtOverride);
  const c=p.modul.cfg, r=tpRow(p,id), m=p.modul.data[id]||{bag:{}}, pr=S.profil;
  const tema=(m.tema||r.materi||""); const pert=m.pert||c.pert, menit=m.menit||c.menit||menitJP(pr.jenjang);
  const pk=modPick(m); const peng=(m.bag||{}).pengalaman||[];
  const ident=`<table><tr><td style="width:50%">Satuan PAUD: ${esc(pr.sekolah||"-")}<br>Kelompok / Usia: ${esc(p.kelas)}${p.rombel?" ("+esc(p.rombel)+")":""}<br>Fase / Semester: Fondasi / ${esc(r.semester)}<br>Tahun Ajaran: ${esc(pr.tahun||"-")}</td><td>Topik / Subtopik: ${esc(tema)}<br>Elemen CP: ${esc(r.elemen||"-")}<br>Alokasi Waktu: ${pert} hari × ${menit} menit<br>Penyusun: ${esc(pr.guru||"-")}</td></tr></table>`;
  let h=`<h1>MODUL AJAR PAUD</h1>${ident}`;
  if(!modDone(m)) return h+`<p style="color:#999;text-align:center"><i>Belum ada komponen. Klik bagian di atas untuk mulai menyusun.</i></p>`;
  const pengRows = peng.map(rowF).join("") || `<tr><td colspan="2"><i style="color:#999">Belum dibuat — susun bagian Pengalaman Belajar.</i></td></tr>`;
  h+=`<table><tr><th style="text-align:left">A. TUJUAN PEMBELAJARAN</th></tr><tr><td class="pre">${pk.map.tp?nl2br(pk.map.tp.isi):esc(r.tp)}</td></tr></table>`;
  h+=secTable("B. IDENTIFIKASI", rowsK(pk,["murid","materi","dpl","cinta","target","akomodasi"]) + (pk.rest.identifikasi||[]).map(rowF).join(""));
  h+=secTable("C. DESAIN PEMBELAJARAN", rowsK(pk,["cp","topik","pemahaman","pemantik","pedagogis","media","lingkungan","kemitraan","digital","diferensiasi","lintas"]) + (pk.rest.desain||[]).map(rowF).join(""));
  h+=`<table><tr><th colspan="2" style="text-align:left">D. KEGIATAN PEMBELAJARAN (per hari)</th></tr>${pengRows}</table>`;
  h+=secTable("E. ASESMEN AUTENTIK", rowsK(pk,["awal","proses","akhir","kriteria"]) + (pk.rest.asesmen||[]).map(rowF).join(""));
  h+=secTable("F. REFLEKSI & TINDAK LANJUT", rowsK(pk,["refleksiGuru","refleksiMurid","remedial","pengayaan","bacaan","glosarium","pustaka"]) + (pk.rest.lampiran||[]).map(rowF).join("")) + lampiranExtra(p,id,c,1);
  return h;
};

/* =====================================================================
   PAUD — Catatan Perkembangan & Laporan Hasil Belajar
   ===================================================================== */
function PDD(p=P()){ p.paud=p.paud||{}; p.paud.obs=p.paud.obs||[]; p.paud.rapor=p.paud.rapor||{}; return p.paud; }
const raporOk = r => !!r && EL_PAUD.every((_,i)=>String(r["e"+i]||"").trim());
const _vAna = V.analisis; V.analisis = () => isPAUD() ? paudView() : _vAna();
const _dAna = D.analisis; D.analisis = () => isPAUD() ? paudDocs() : _dAna();
function paudView(){
  const n=needPaket(); if(n) return n; const p=P(), d=PDD(p), kd=KD(p); const M=kd.murid;
  if(!M.length) return `${rombelBar(p)}<div class="empty"><b>Daftar anak masih kosong</b>Isi daftar anak di Langkah Absensi agar catatan perkembangan & rapor bisa dibuat per anak.<br><br><button class="btn pri" data-act="go" data-arg="absensi">Ke Langkah Absensi</button></div>`;
  const ids=new Set(M.map(m=>m.id)); const obs=d.obs.map((o,i)=>({o,i})).filter(x=>ids.has(x.o.mid));
  const ok=M.filter(m=>raporOk(d.rapor[m.id])).length; const tab=UI.pdTab||"catat";
  const cnt=(mid,e)=>obs.filter(x=>x.o.mid===mid && (e==null||x.o.el===e)).length;
  const head=`${rombelBar(p)}<div class="stats"><div class="stat teal"><small>Catatan perkembangan</small><b>${obs.length}</b><span>${M.filter(m=>cnt(m.id)).length}/${M.length} anak sudah tercatat</span></div>
    <div class="stat ${ok===M.length?"good":""}"><small>Laporan hasil belajar</small><b>${ok} / ${M.length}</b><span>narasi 3 elemen lengkap</span></div>
    <div class="stat"><small>Semester</small><b>${esc(p.semester)}</b><span>${esc(S.profil.tahun||"")}</span></div></div>
    <div class="row" style="margin-bottom:14px"><button class="btn ${tab==="catat"?"pri":""}" data-act="pdTab" data-arg="catat">📝 Catatan Perkembangan</button><button class="btn ${tab==="rapor"?"pri":""}" data-act="pdTab" data-arg="rapor">🧾 Laporan Hasil Belajar</button><span class="mini">Unduh Word mengikuti tab yang aktif.</span></div>`;
  if(tab==="rapor") return head+paudRaporView(p,d,M,obs);
  const L=UI.pdLast||{}; const fil=UI.pdFil||"";
  const rows=obs.filter(x=>!fil||x.o.mid===fil).sort((a,b)=>(b.o.tgl||"").localeCompare(a.o.tgl||""));
  const nama=id=>(M.find(m=>m.id===id)||{}).nama||"?";
  return head+`<div class="card"><div class="card-h"><div><h3>Tambah Catatan Asesmen</h3><p>Tulis yang <b>dilihat & didengar</b> secara objektif — narasi rapor disusun dari catatan ini.</p></div></div>
    <div class="grid g4">${field("Anak", `<select class="in" id="pdM">${M.map(m=>`<option value="${m.id}" ${L.mid===m.id?"selected":""}>${esc(m.nama)}</option>`).join("")}</select>`)}${field("Tanggal", `<input class="in" type="date" id="pdT" value="${esc(L.tgl||today())}">`)}${field("Teknik", `<select class="in" id="pdK">${TEK_PAUD.map(t=>`<option ${L.tek===t?"selected":""}>${t}</option>`).join("")}</select>`)}${field("Elemen CP", `<select class="in" id="pdE">${EL_PAUD.map((e,i)=>`<option value="${i}" ${+L.el===i?"selected":""}>${esc(e)}</option>`).join("")}</select>`)}</div>
    <div class="grid g2" style="margin-top:12px">${field("TP / Topik terkait (opsional)", `<select class="in" id="pdTP"><option value="">—</option>${p.atp.map(r=>`<option value="${r.id}" ${L.tp===r.id?"selected":""}>${tpLabel(p,r.id)}: ${esc(r.materi)}</option>`).join("")}</select>`)}${field("Analisis capaian / tindak lanjut (opsional)", `<input class="in" id="pdA" placeholder="Mis. mulai mampu menunggu giliran; beri kesempatan memimpin doa">`)}</div>
    ${field("Catatan pengamatan *", `<textarea class="in" rows="3" id="pdC" placeholder="Mis. Saat bermain balok, Raka menyusun menara 8 balok, menghitung 1–8 sambil menunjuk, lalu berkata 'ini rumah untuk kucing'."></textarea>`)}
    <div class="row"><button class="btn pri" data-act="pdAdd">＋ Simpan Catatan</button><span class="mini">Pilihan anak, teknik, elemen & tanggal diingat untuk catatan berikutnya.</span></div></div>
  <div class="card"><div class="card-h"><div><h3>Matriks Sebaran Catatan</h3><p>Angka = jumlah catatan per anak per elemen. Sel merah berarti belum ada data untuk narasi rapor.</p></div></div>
    <div class="tbl-w"><table class="tb"><thead><tr><th>Anak</th>${EL_PAUD.map(e=>`<th class="c">${esc(e.split(",")[0])}</th>`).join("")}<th class="c">Total</th><th></th></tr></thead><tbody>${M.map(m=>`<tr><td><b>${esc(m.nama)}</b></td>${EL_PAUD.map((_,i)=>{ const c=cnt(m.id,i); return `<td class="c"><span class="badge ${c?"good":"bad"}">${c}</span></td>`; }).join("")}<td class="c">${cnt(m.id)}</td><td><button class="btn sm ${fil===m.id?"pri":""}" data-act="pdFil" data-arg="${fil===m.id?"":m.id}">${fil===m.id?"Semua":"Lihat"}</button></td></tr>`).join("")}</tbody></table></div></div>
  <div class="card"><div class="card-h"><div><h3>Daftar Catatan ${fil?"· "+esc(nama(fil)):""} (${rows.length})</h3><p>Semua isian bisa diedit langsung.</p></div>${fil?`<button class="btn sm" data-act="pdFil" data-arg="">Tampilkan semua anak</button>`:""}</div>
    ${rows.length?`<div class="tbl-w"><table class="tb"><thead><tr><th>Tanggal</th><th>Anak</th><th>Teknik</th><th>Elemen</th><th style="width:38%">Catatan</th><th>Analisis / Tindak Lanjut</th><th></th></tr></thead><tbody>${rows.map(({o,i})=>`<tr><td><input class="in sm" type="date" data-b="P.paud.obs.${i}.tgl" value="${esc(o.tgl||"")}"></td><td>${esc(nama(o.mid))}</td><td><select class="in sm" style="min-width:140px" data-b="P.paud.obs.${i}.tek">${TEK_PAUD.map(t=>`<option ${o.tek===t?"selected":""}>${t}</option>`).join("")}</select></td><td><select class="in sm" style="min-width:150px" data-b="P.paud.obs.${i}.el" data-num data-rr>${EL_PAUD.map((e,j)=>`<option value="${j}" ${+o.el===j?"selected":""}>${esc(e.split(",")[0])}</option>`).join("")}</select></td><td><textarea class="in sm" rows="3" data-b="P.paud.obs.${i}.catatan">${esc(o.catatan||"")}</textarea></td><td><textarea class="in sm" rows="3" data-b="P.paud.obs.${i}.analisis">${esc(o.analisis||"")}</textarea></td><td><button class="btn sm icon danger" data-act="pdDel" data-arg="${i}">✕</button></td></tr>`).join("")}</tbody></table></div>`:`<div class="empty"><b>Belum ada catatan</b>Tambahkan catatan pengamatan di atas.</div>`}</div>`;
}
function paudKehadiran(p,mid){ const R=absRekap(p,p.semester); const r=R.rows.find(x=>x.m.id===mid); return r?r.c:{H:0,S:0,I:0,A:0}; }
function paudRaporView(p,d,M,obs){
  if(!M.find(m=>m.id===UI.pdAnak)) UI.pdAnak=M[0].id;
  const m=M.find(x=>x.id===UI.pdAnak); const r=d.rapor[m.id]=d.rapor[m.id]||{}; const mine=obs.filter(x=>x.o.mid===m.id); const c=paudKehadiran(p,m.id);
  const todo=M.filter(x=>!raporOk(d.rapor[x.id]) && obs.some(o=>o.o.mid===x.id)).length;
  return `<div class="card"><div class="card-h"><div><h3>Pilih Anak</h3><p>✓ = narasi 3 elemen lengkap.</p></div><div class="acts">${todo?`<button class="btn ai" data-act="pdGenAll">✦ Narasi semua anak yang belum (${todo} panggilan AI)</button>`:""}</div></div>
    <div class="chips">${M.map(x=>`<button class="chip ${x.id===m.id?"on":""}" data-act="pdAnak" data-arg="${x.id}">${raporOk(d.rapor[x.id])?"✓ ":""}${esc(x.nama)}</button>`).join("")}</div></div>
  <div class="card"><div class="card-h"><div><span class="tag ai">✦ 1 panggilan AI</span><h3 style="margin-top:6px">Laporan Hasil Belajar · ${esc(m.nama)}</h3><p>${mine.length} catatan: ${EL_PAUD.map((e,i)=>`${esc(e.split(",")[0])} ${mine.filter(x=>+x.o.el===i).length}`).join(" · ")}. AI hanya memakai catatan ini — tidak menambah fakta.</p></div>
    <div class="acts"><button class="btn ai" data-act="pdGen" data-arg="${m.id}">✦ Susun narasi dari catatan</button><button class="btn" data-act="pdWord" data-arg="${m.id}">⬇ Rapor anak ini</button></div></div>
    ${EL_PAUD.map((e,i)=>field(`${String.fromCharCode(65+i)}. ${esc(e)}`, `<textarea class="in" rows="5" data-b="P.paud.rapor.${m.id}.e${i}" placeholder="Narasi perkembangan ${esc(firstName(m.nama))} pada elemen ini">${esc(r["e"+i]||"")}</textarea>`)).join("")}
    <div class="grid g4" style="margin-top:6px">${field("Tinggi badan (cm)", `<input class="in" data-b="P.paud.rapor.${m.id}.tb" value="${esc(r.tb||"")}">`)}${field("Berat badan (kg)", `<input class="in" data-b="P.paud.rapor.${m.id}.bb" value="${esc(r.bb||"")}">`)}${field("Lingkar kepala (cm)", `<input class="in" data-b="P.paud.rapor.${m.id}.lk" value="${esc(r.lk||"")}">`)}${field("Kehadiran (dari absensi)", `<input class="in" value="Sakit ${c.S} · Izin ${c.I} · Tanpa ket. ${c.A}" disabled>`)}</div>
    ${field("Catatan guru & saran stimulasi di rumah", `<textarea class="in" rows="3" data-b="P.paud.rapor.${m.id}.saran">${esc(r.saran||"")}</textarea>`)}</div>`;
}
A.pdTab = t => { UI.pdTab=t; render(); };
A.pdFil = id => { UI.pdFil=id; render(); };
A.pdAnak = id => { UI.pdAnak=id; render(); };
A.pdAdd = () => { const p=P(), d=PDD(p); const o={id:uid(),mid:$("#pdM").value,tgl:$("#pdT").value||today(),tek:$("#pdK").value,el:+$("#pdE").value,tp:$("#pdTP").value,catatan:$("#pdC").value.trim(),analisis:$("#pdA").value.trim()};
  if(!o.catatan) return toast("Tulis catatan pengamatan terlebih dahulu","bad"); d.obs.push(o); UI.pdLast={mid:o.mid,tgl:o.tgl,tek:o.tek,el:o.el,tp:o.tp}; touch(); render(); toast("Catatan tersimpan","good"); };
A.pdDel = async i => { if(!await ask("Hapus catatan?","Catatan pengamatan ini akan dihapus.","Hapus",true)) return; PDD().obs.splice(+i,1); touch(); render(); };
async function pdGenOne(p,mid,silent){
  const d=PDD(p), m=KD(p).murid.find(x=>x.id===mid); if(!m) return false; const nm=firstName(m.nama);
  const mine=d.obs.filter(o=>o.mid===mid).sort((a,b)=>(a.tgl||"").localeCompare(b.tgl||""));
  if(!mine.length){ if(!silent) toast(`Belum ada catatan untuk ${m.nama}. Tambahkan di tab Catatan Perkembangan.`,"bad"); return false; }
  const grp=EL_PAUD.map((e,i)=>`[${e}]\n`+(mine.filter(o=>+o.el===i).map(o=>`- ${fmtTglS(o.tgl)} (${o.tek}${o.tp&&tpRow(p,o.tp)?", "+tpRow(p,o.tp).materi:""}): ${o.catatan}${o.analisis?` — analisis guru: ${o.analisis}`:""}`).join("\n")||"- (belum ada catatan)")).join("\n\n");
  const prompt=`${ctxPaket(p)}
Susun narasi Laporan Hasil Belajar PAUD Fase Fondasi semester ${p.semester} untuk anak bernama panggilan "${nm}" (sebut "Ananda ${nm}"), berdasarkan catatan asesmen guru berikut:
${grp}
Ketentuan: gunakan HANYA fakta dari catatan di atas, jangan menambah peristiwa atau kemampuan yang tidak tercatat. Tiap elemen satu paragraf 3–5 kalimat: ceritakan perkembangan nyata dengan contoh perilaku dari catatan, sebutkan kemajuan, lalu hal yang masih perlu distimulasi dengan bahasa positif yang mudah dipahami orang tua. Tanpa nilai angka, tanpa predikat (BB/MB/BSH/BSB), tanpa membandingkan dengan anak lain. Bila suatu elemen belum punya catatan, isi persis: "Belum cukup data pengamatan pada elemen ini — guru melengkapi." Bagian "saran": 2–4 saran stimulasi sederhana yang bisa dilakukan orang tua di rumah, bernomor dengan \\n.
Format JSON: {"e0":"narasi elemen Nilai Agama dan Budi Pekerti","e1":"narasi elemen Jati Diri","e2":"narasi elemen Dasar-dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni","saran":"..."}`;
  const r=await callAI(prompt,`AI menyusun narasi rapor ${nm}…`); if(!r || !(r.e0||r.e1||r.e2)) throw new Error("format jawaban tidak dikenali");
  const R=d.rapor[mid]=d.rapor[mid]||{}; ["e0","e1","e2","saran"].forEach(k=>{ if(r[k]) R[k]=String(r[k]).replace(/\*\*/g,""); }); touch(); return true; }
A.pdGen = async mid => { const p=P(), d=PDD(p); const R=d.rapor[mid]; if(R && (R.e0||R.e1||R.e2) && !await ask("Timpa narasi?","Narasi yang sudah ada untuk anak ini akan diganti draf AI.","Susun ulang")) return;
  try{ if(await pdGenOne(p,mid)){ render(); toast("Narasi tersusun. Tinjau & sesuaikan sebelum dibagikan.","good"); } }catch(e){ aiFail(e); } };
A.pdGenAll = async () => { const p=P(), d=PDD(p); const M=KD(p).murid.filter(x=>!raporOk(d.rapor[x.id]) && d.obs.some(o=>o.mid===x.id)); if(!M.length) return;
  if(!await ask("Susun narasi semua anak?",`${M.length} anak akan dibuatkan narasi (${M.length} panggilan AI, satu per anak). Narasi yang sudah lengkap tidak diubah.`,"Mulai")) return;
  let n=0; for(const m of M){ try{ if(await pdGenOne(p,m.id,true)) n++; render(); }catch(e){ aiFail(e); break; } } toast(`${n} narasi rapor tersusun`,"good"); };
function paudRaporDoc(p,m){ const pr=S.profil, r=PDD(p).rapor[m.id]||{}; const c=paudKehadiran(p,m.id);
  const id=[["Nama Anak",m.nama],["Nomor Induk",m.nis||"-"],["Kelompok",`${p.kelas}${activeRombel(p)?" ("+activeRombel(p)+")":""}`],["Fase","Fondasi"],["Semester / Tahun Ajaran",`${p.semester} / ${pr.tahun||"-"}`],[`Nama ${satuan()}`,pr.sekolah||"-"]];
  return {html:`<h1>Laporan Hasil Belajar</h1><h2>${esc(pr.sekolah||"")}</h2><table class="nob">${id.map(x=>`<tr><td style="width:150pt">${esc(x[0])}</td><td>: ${esc(x[1])}</td></tr>`).join("")}</table>
  <table><tr><th colspan="2" style="text-align:left">A. CAPAIAN PEMBELAJARAN</th></tr>${EL_PAUD.map((e,i)=>`<tr><td style="width:28%"><b>${esc(e)}</b></td><td class="pre" style="text-align:justify">${nl2br(r["e"+i]||"")}</td></tr>`).join("")}</table>
  <table><tr><th colspan="3" style="text-align:left">B. PERTUMBUHAN</th></tr><tr><td class="c">Tinggi Badan: ${esc(r.tb||"…")} cm</td><td class="c">Berat Badan: ${esc(r.bb||"…")} kg</td><td class="c">Lingkar Kepala: ${esc(r.lk||"…")} cm</td></tr></table>
  <table><tr><th colspan="3" style="text-align:left">C. KEHADIRAN</th></tr><tr><td class="c">Sakit: ${c.S} hari</td><td class="c">Izin: ${c.I} hari</td><td class="c">Tanpa Keterangan: ${c.A} hari</td></tr></table>
  <table><tr><th style="text-align:left">D. CATATAN GURU & SARAN UNTUK ORANG TUA</th></tr><tr><td class="pre">${nl2br(r.saran||"")}</td></tr></table>
  <table><tr><th style="text-align:left">E. REFLEKSI ORANG TUA</th></tr><tr><td><br>……………………………………………………………………………………………………<br><br>……………………………………………………………………………………………………<br><br></td></tr></table>
  ${sign3(["Orang Tua / Wali",""],["Guru Kelompok",pr.guru,pr.nip],[`Mengetahui,<br>Kepala ${esc(pr.sekolah||satuan())}`,pr.kepsek,pr.nipKepsek])}`}; }
function paudObsDoc(p){ const d=PDD(p), M=KD(p).murid; const fil=UI.pdFil||""; const ids=new Set(M.map(m=>m.id));
  const rows=d.obs.filter(o=>ids.has(o.mid)&&(!fil||o.mid===fil)).sort((a,b)=>(a.tgl||"").localeCompare(b.tgl||"")); const nama=id=>(M.find(m=>m.id===id)||{}).nama||"?";
  return {landscape:true, html:`<h1>Rekap Catatan Perkembangan Anak</h1><h2>Kelompok ${esc(p.kelas)} — Semester ${esc(p.semester)}${fil?" — "+esc(nama(fil)):""}</h2>${docIdent(p)}
  <table class="small"><tr><th>No</th><th>Tanggal</th><th>Nama Anak</th><th>Teknik</th><th>Elemen CP</th><th>Catatan Pengamatan</th><th>Analisis / Tindak Lanjut</th></tr>${rows.map((o,i)=>`<tr><td class="c">${i+1}</td><td>${fmtTglS(o.tgl)}</td><td>${esc(nama(o.mid))}</td><td>${esc(o.tek)}</td><td>${esc(EL_PAUD[+o.el]||"")}</td><td class="pre">${nl2br(o.catatan)}</td><td class="pre">${nl2br(o.analisis||"")}</td></tr>`).join("")||`<tr><td colspan="7" class="c"><i>Belum ada catatan.</i></td></tr>`}</table>${docSign()}`}; }
function paudDocs(){ const p=P(); if(!p||!KD(p).murid.length) return [{html:"<p>Daftar anak belum diisi.</p>"}];
  if((UI.pdTab||"catat")==="rapor"){ const d=PDD(p); const M=KD(p).murid.filter(m=>{ const r=d.rapor[m.id]; return r&&(r.e0||r.e1||r.e2); }); return M.length? M.map(m=>paudRaporDoc(p,m)) : [{html:"<p>Belum ada narasi Laporan Hasil Belajar.</p>"}]; }
  return [paudObsDoc(p)]; }
A.pdWord = mid => { const p=P(); const m=KD(p).murid.find(x=>x.id===mid); if(m) downloadWord(`Laporan Hasil Belajar - ${m.nama} - ${p.semester}`, [paudRaporDoc(p,m)]); };

/* ---------------- Paket Siap Supervisi ---------------- */
const _supItemsBase = supItems;
supItems = function(p){ let it=_supItemsBase(p);
  if(isPAUD()){ const d=PDD(p); const kd=KD(p,false); const M=kd?kd.murid:[];
    it=it.filter(x=>!["ana","dn","rapor"].includes(x.id)).map(x=>x.id==="ases"?Object.assign({},x,{t:"Rencana Asesmen Autentik"}):x);
    const at=it.findIndex(x=>x.id==="abs"); const add=[{id:"paud", t:"Rekap Catatan Perkembangan Anak", ok:d.obs.length>0, get:()=>[paudObsDoc(p)]},{id:"paudR", t:"Laporan Hasil Belajar per Anak", ok:M.some(m=>{ const r=d.rapor[m.id]; return r&&(r.e0||r.e1||r.e2); }), get:()=>M.filter(m=>{ const r=d.rapor[m.id]; return r&&(r.e0||r.e1||r.e2); }).map(m=>paudRaporDoc(p,m))}];
    it.splice(at<0?it.length:at,0,...add); SUP_STEP.paudR="analisis"; }
  if(showPPI()){ PPI(p); const at=it.findIndex(x=>x.id==="kktp"); it.splice(at<0?it.length:at,0,{id:"ppi", t:"Profil Murid & PPI", ok:p.ppi.list.length>0||(p.slb.hambatan||[]).length>0, get:()=>D.ppi()}); }
  return it; };

/* ---------------- Acuan hukum tambahan ---------------- */
function lawExtra(){ let x="";
  if(isPAUD()) x+=`<li><b>PAUD:</b> Keputusan Kepala BSKAP No. 046/H/KR/2025 — Lampiran CP PAUD (Fase Fondasi: Nilai Agama dan Budi Pekerti; Jati Diri; Dasar-dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni).</li><li><b>PAUD:</b> Struktur kurikulum PAUD pada Permendikbudristek No. 12 Tahun 2024 sebagaimana diubah Permendikdasmen No. 13 Tahun 2025 (alokasi usia 4–6 tahun paling sedikit 900 menit per pekan).</li><li><b>PAUD:</b> Panduan Laporan Hasil Belajar di Satuan PAUD (BSKAP) — asesmen melalui catatan anekdot, hasil karya, ceklis, dan foto berseri.</li>`;
  if(showPPI()) x+=`<li><b>Pendidikan khusus:</b> Keputusan Kepala BSKAP No. 046/H/KR/2025 — CP pada TKLB/SDLB/SMPLB/SMALB; murid berkebutuhan khusus dengan hambatan intelektual dapat memakai CP pendidikan khusus, yang tanpa hambatan intelektual memakai CP reguler dengan prinsip modifikasi kurikulum.</li><li><b>Pendidikan khusus:</b> Struktur kurikulum SDLB, SMPLB, dan SMALB pada Permendikdasmen No. 13 Tahun 2025 (termasuk Program Kebutuhan Khusus dan keterampilan).</li><li><b>Pendidikan khusus:</b> Permendikbud No. 157 Tahun 2014 tentang Kurikulum Pendidikan Khusus; asesmen diagnostik sebagai dasar Program Pembelajaran Individual (PPI).</li>`;
  return x; }

/* ---------------- Data contoh PAUD & SLB ---------------- */
function moveRoster(oldKey,p){ const nk=rKey(p); if(S.kelas[oldKey] && oldKey!==nk){ S.kelas[nk]=S.kelas[oldKey]; delete S.kelas[oldKey]; } return KD(p); }
A.loadSamplePAUD = async () => { closeDD(); await A.loadSample(); const p0=S.paket[0]; if(!p0 || p0.mapel!=="IPAS") return; const oldKey=rKey(p0);
  Object.assign(S.profil,{mode:"paud",jenjang:"TK",sekolah:"TK Negeri Pembina Nusantara",guru:"Siti Aminah, S.Pd.",nip:"199003142019032011",kepsek:"Hj. Ratna Dewi, S.Pd., M.Pd.",nipKepsek:"197505202000122003",kopOn:true,alamat:"Jl. Melati No. 5, Sleman, D.I. Yogyakarta",sarana:["Alat Permainan Edukatif (APE)","Sentra / area main","Halaman & alat main luar","Buku cerita bergambar"],kondisi:"15 anak, sebagian baru pertama kali sekolah"});
  const p=newPaket({kelas:"B",mapel:MAPEL_PAUD[0],rombel:"B1",semester:"Ganjil",dpl:[DPL[0],DPL[5],DPL[7]]}); ["Senin","Selasa","Rabu","Kamis","Jumat"].forEach(h=>p.hari[h]=1);
  p.cp.elemen=EL_PAUD.map(nama=>({nama,teks:"Contoh ringkas (bukan teks resmi) — tempel rumusan CP Fase Fondasi dari Keputusan Kepala BSKAP No. 046/H/KR/2025.",jp:""})); p.cp.teks=p.cp.elemen.map(e=>e.nama+"\n"+e.teks).join("\n\n"); p.cp.sumber=CP_SRC.fondasi;
  [["Aku Anak Hebat",1,"Mengenal identitas diri, menyebutkan hal yang disukai, dan menunjukkan rasa percaya diri saat bermain bersama teman.","Ganjil",15],
   ["Keluargaku Sayang",0,"Menunjukkan sikap menyayangi anggota keluarga dan terbiasa berdoa sebelum dan sesudah kegiatan sesuai agamanya.","Ganjil",15],
   ["Lingkungan Sekolahku",1,"Mematuhi aturan bermain, menunggu giliran, dan merapikan mainan setelah digunakan bersama teman.","Ganjil",20],
   ["Tanaman di Sekitarku",2,"Mengamati bagian-bagian tanaman, membandingkan ukuran daun, dan menceritakan hasil pengamatan melalui gambar.","Ganjil",20],
   ["Binatang Kesayangan",2,"Mengelompokkan binatang berdasarkan ciri, menghitung benda hingga 10, dan menirukan gerak binatang secara kreatif.","Genap",20],
   ["Kendaraan & Keselamatan",1,"Mengenal rambu sederhana, menjaga keselamatan diri, dan membangun model kendaraan dari bahan bekas.","Genap",15],
   ["Alam Semesta",2,"Mengamati cuaca dan benda langit, bereksperimen sederhana dengan air dan bayangan, serta mengomunikasikan temuannya.","Genap",15],
   ["Indonesiaku",0,"Mengenal keragaman budaya, menghargai teman yang berbeda, dan bangga menyanyikan lagu nasional.","Genap",15]
  ].forEach(([m,e,t,s,j])=>p.atp.push({id:uid(),elemen:EL_PAUD[e],materi:m,tp:t,semester:s,jp:j}));
  S.paket=[p]; S.aktif=p.id; const kd=moveRoster(oldKey,p); kd.murid=kd.murid.slice(0,15).map(m=>Object.assign(m,{nama:m.nama.split(" ")[0]+" "+(m.nama.split(" ")[1]||"")}));
  p.promes=buildPromes(p); p.modul.cfg.tp=p.atp[0].id; p.modul.cfg.format="PAUD"; p.modul.cfg.pert=5; p.modul.cfg.menit=0;
  const d=PDD(p), M=kd.murid, t1=p.atp[0].id, t3=p.atp[2].id;
  [[0,"2026-07-21","Catatan Anekdot",1,t1,"Saat circle time, Adi berdiri ke depan tanpa diminta dan berkata 'Namaku Adi, aku suka main bola'. Suaranya cukup keras dan ia tersenyum.","Percaya diri tampil; beri kesempatan memimpin lagu"],
   [0,"2026-07-28","Hasil Karya",2,t1,"Adi menggambar dirinya bersama ayah dan ibu, lalu bercerita 'ini aku lagi main bola di lapangan'. Gambar memakai 4 warna.","Mampu menceritakan karya; perluas kosakata warna"],
   [0,"2026-08-04","Ceklis",0,"","Adi berdoa sebelum makan bersama teman dengan tangan menengadah, mengikuti doa sampai selesai.","Kebiasaan berdoa mulai muncul"],
   [1,"2026-07-22","Catatan Anekdot",1,t1,"Aisyah awalnya menangis saat ditinggal ibu, setelah 10 menit mau bergabung bermain playdough dengan Bunga.","Masih beradaptasi; dampingi saat transisi pagi"],
   [1,"2026-08-12","Foto Berseri",2,t3,"Foto 1: Aisyah memilih balok; foto 2: menyusun pagar; foto 3: menunjuk 'ini taman sekolah, ada pintunya'.","Mulai merencanakan bangunan; ajak menghitung balok"],
   [2,"2026-08-05","Catatan Anekdot",1,t3,"Bagas menunggu giliran memakai perosotan sambil menghitung 'satu, dua, tiga, sekarang aku'.","Mulai memahami aturan bergiliran"],
   [2,"2026-08-19","Ceklis",0,"","Bagas membantu teman yang jatuh dan berkata 'ayo aku bantu'.","Empati muncul spontan"]
  ].forEach(([i,tgl,tek,el,tp,catatan,analisis])=>M[i]&&d.obs.push({id:uid(),mid:M[i].id,tgl,tek,el,tp,catatan,analisis}));
  d.rapor[M[0].id]={e0:"Ananda Adi mulai terbiasa berdoa sebelum makan bersama teman dan mengikuti doa sampai selesai. Kebiasaan baik ini dapat terus dikuatkan dengan memberi Ananda kesempatan memimpin doa secara bergantian.",e1:"Ananda Adi tampil percaya diri memperkenalkan diri di depan teman-teman tanpa diminta dan dapat menyampaikan hal yang ia sukai dengan suara jelas. Ananda dapat diberi kesempatan memimpin lagu atau kegiatan kecil untuk mengembangkan kepemimpinannya.",e2:"Ananda Adi menggambar dirinya bersama keluarga menggunakan beberapa warna dan menceritakan isi gambarnya dengan runtut. Kosakata Ananda tentang warna dan bentuk masih dapat diperkaya melalui kegiatan bercerita dan bermain warna.",saran:"1. Ajak Ananda berdoa bersama sebelum makan di rumah.\n2. Bacakan buku cerita bergambar dan minta Ananda menceritakan ulang.\n3. Sediakan krayon atau cat air untuk menggambar bebas.",tb:"112",bb:"19",lk:"50"};
  S.step="beranda"; touch(); render(); toast("Data contoh PAUD dimuat (TK Kelompok B · 8 topik · catatan perkembangan). Teks CP contoh bukan teks resmi.","good"); };
A.loadSampleSLB = async () => { closeDD(); await A.loadSample(); const p=S.paket[0]; if(!p || p.mapel!=="IPAS") return; const oldKey=rKey(p);
  Object.assign(S.profil,{mode:"slb",jenjang:"SDLB",sekolah:"SLB Negeri 1 Nusantara",kepsek:"Dra. Endang Wahyuni, M.Pd.",kopOn:true,kop1:"PEMERINTAH DAERAH DAERAH ISTIMEWA YOGYAKARTA",kop2:"DINAS PENDIDIKAN, PEMUDA, DAN OLAHRAGA",alamat:"Jl. Kaliurang Km 7, Sleman, D.I. Yogyakarta",kondisi:"6 murid disabilitas rungu per rombel, 3 memakai BISINDO, ada GPK",sarana:["Proyektor / LCD","Smart TV / Papan Interaktif","Ruang sumber / ruang terapi","Guru Pendamping Khusus (GPK)","Alat bantu dengar / sistem FM"]});
  p.rombel="5B"; const kd=moveRoster(oldKey,p); kd.murid=kd.murid.slice(0,6);
  p.slb={hambatan:["rungu"],cpKhusus:false,diag:"Seluruh murid disabilitas rungu tanpa hambatan intelektual. 3 murid berkomunikasi dengan BISINDO, 3 murid oral dengan alat bantu dengar. Kemampuan membaca: 4 murid lancar kalimat sederhana, 2 murid masih tingkat kata. Kosakata abstrak IPAS perlu visualisasi & isyarat."};
  p.cp.sumber=cpSrc(p); p.modul.cfg.menit=0; balanceJP(p); p.promes=buildPromes(p);
  PPI(p).list=[{id:uid(),mid:kd.murid[0].id,nama:kd.murid[0].nama,hambatan:"Disabilitas Rungu (B) — berat, memakai BISINDO",usia:"11 tahun",jadwal:"Tengah & akhir semester Ganjil",asesmen:"Memahami instruksi melalui BISINDO & gambar; membaca kalimat sederhana 4–6 kata; menulis kata benda yang sudah dikenal; belum memahami istilah abstrak (energi, sistem). Fokus perhatian ± 10 menit; sangat visual.",kekuatan:"Suka menggambar dan menyusun puzzle; teliti mengamati detail.",kebutuhan:"",tjPanjang:"",tjPendek:"",kegiatan:"",akomodasi:"",layanan:"",evaluasi:"",ortu:""},
    {id:uid(),mid:kd.murid[1].id,nama:kd.murid[1].nama,hambatan:"Disabilitas Rungu (B) — sedang, oral dengan alat bantu dengar",usia:"10 tahun",jadwal:"Tengah & akhir semester Ganjil",asesmen:"Membaca gerak bibir dengan baik pada jarak dekat; membaca lancar kalimat sederhana; kesulitan memahami penjelasan panjang secara lisan; perlu duduk di depan.",kekuatan:"Aktif bertanya, senang bekerja kelompok.",kebutuhan:"Kosakata IPAS bergambar, ringkasan tertulis setiap materi.",tjPanjang:"Murid mampu menjelaskan fungsi organ pernapasan, pencernaan, dan peredaran darah dengan bantuan gambar dan kalimat sederhana.",tjPendek:"1. Dengan kartu gambar, murid menunjuk dan menamai 5 organ tubuh dengan benar (5/5).\n2. Murid mencocokkan organ dengan fungsinya pada lembar bergambar minimal 4 dari 5 benar.\n3. Murid menjelaskan urutan makanan dicerna dengan 3–4 kalimat tertulis.",kegiatan:"TP 1 Sistem Organ Tubuh Manusia: kartu kosakata bergambar, model torso, video bersubtitle.",akomodasi:"1. Duduk di barisan depan, wajah guru terlihat jelas.\n2. Semua instruksi ditulis di papan & lembar ringkasan.\n3. Video selalu bersubtitle.\n4. Waktu tambahan 10 menit pada asesmen tertulis.",layanan:"Program Kebutuhan Khusus PKPBI 2 JP/pekan; GPK mendampingi saat diskusi kelompok.",evaluasi:"Ceklis kosakata tiap akhir subtopik; lembar kerja bergambar; observasi saat presentasi kelompok.",ortu:"Mengulang 5 kosakata baru tiap pekan memakai kartu gambar di rumah."}];
  S.step="ppi"; touch(); render(); toast("Data contoh SLB dimuat (IPAS SDLB Kelas 5 · disabilitas rungu · 2 PPI).","good"); };
/* =====================================================================
   KOKURIKULER PAUD — hanya tampil pada mode PAUD/TK/RA
   Acuan: Permendikdasmen No. 13 Tahun 2025 (kokurikuler menggantikan P5)
   dan Panduan Kokurikuler 2025: (1) pembelajaran kolaboratif lintas
   disiplin, (2) Gerakan 7 Kebiasaan Anak Indonesia Hebat, (3) cara lainnya.
   ===================================================================== */
const KOKO_BENTUK = ["Pembelajaran kolaboratif lintas disiplin","Gerakan 7 Kebiasaan Anak Indonesia Hebat","Cara lainnya (kegiatan bermakna / perayaan)"];
const KAIH = ["Bangun Pagi","Beribadah","Berolahraga","Makan Sehat dan Bergizi","Gemar Belajar","Bermasyarakat","Tidur Cepat"];
const KOKO_F = [["tp","Tujuan Pembelajaran Kokurikuler",3],["pedagogis","Praktik Pedagogis",3],["kemitraan","Kemitraan Pembelajaran (orang tua, komunitas)",3],["lingkungan","Lingkungan Pembelajaran",3],["digital","Pemanfaatan Digital (bila perlu)",2],["langkah","Langkah Kegiatan (tahap & per hari)",8],["asesmen","Asesmen (anekdot · hasil karya · ceklis · foto berseri)",4],["perayaan","Perayaan / Gelar Karya",3],["refleksi","Refleksi & Tindak Lanjut",3]];
STEPS_MASTER.splice(STEPS_MASTER.findIndex(s=>s.id==="lkpd")+1,0,{id:"koko",n:0,t:"Kokurikuler PAUD",ph:2,tags:["ai"]});
STEP_WHY.koko = "Kokurikuler menguatkan Dimensi Profil Lulusan melalui kegiatan bermakna, kebiasaan baik, dan kolaborasi dengan orang tua.";
SUP_STEP.koko = "koko";
GUIDE_PAUD.koko = ["Kokurikuler PAUD dapat berupa <b>pembelajaran kolaboratif lintas disiplin</b> (tema/projek kecil), <b>Gerakan 7 Kebiasaan Anak Indonesia Hebat</b>, atau <b>cara lainnya</b> (perayaan, kunjungan, kegiatan bermakna).","Tambah kegiatan, isi tema, alokasi, dan Dimensi Profil Lulusan, lalu klik ✦ Susun rencana. Semua isian bisa diedit.","Unduh <b>Lembar Pantau 7 Kebiasaan</b> untuk dibawa pulang dan diisi bersama orang tua."];
function KOKO(p=P()){ p.koko=p.koko||{list:[]}; p.koko.list=p.koko.list||[]; return p.koko; }
const kokoOk = x => !!(x && x.langkah && x.tp);
const _stepStatusK = stepStatus;
stepStatus = function(id){ if(id!=="koko") return _stepStatusK(id); const p=P(); if(!p) return {done:false,part:false,txt:""}; const L=KOKO(p).list; const ok=L.filter(kokoOk).length;
  return {done:ok>0&&ok===L.length, part:L.length>0&&ok<L.length, txt:L.length?`${ok}/${L.length} rencana lengkap`:"Belum ada kegiatan"}; };
V.koko = () => {
  const n=needPaket(); if(n) return n; const p=P(); const L=KOKO(p).list;
  if(!L.find(x=>x.id===UI.kokoSel)) UI.kokoSel=(L[0]||{}).id||"";
  const cur=L.find(x=>x.id===UI.kokoSel), ci=L.indexOf(cur);
  return `<div class="card"><div class="card-h"><div><h3>Program Kokurikuler ${esc(S.profil.tahun||"")} · ${L.length} kegiatan</h3><p>Kokurikuler menggantikan projek P5 dan dapat berbentuk kolaboratif lintas disiplin, Gerakan 7 Kebiasaan Anak Indonesia Hebat, atau cara lainnya.</p></div>
    <div class="acts"><button class="btn pri" data-act="kokoAdd">＋ Tambah Kegiatan</button><button class="btn" data-act="kokoKaih">⬇ Lembar Pantau 7 Kebiasaan</button></div></div>
    ${L.length?`<div class="tbl-w"><table class="tb"><thead><tr><th class="c">No</th><th>Tema</th><th>Bentuk</th><th>Semester</th><th>Alokasi</th><th>Dimensi Profil Lulusan</th><th>Status</th><th></th></tr></thead><tbody>${L.map((x,i)=>`<tr style="${x.id===UI.kokoSel?"background:var(--teal-2)":""}"><td class="c"><b>${i+1}</b></td><td><b>${esc(x.tema||"(tanpa tema)")}</b></td><td>${esc(x.bentuk)}</td><td>${esc(x.semester)}</td><td>${esc(x.alokasi||"-")}</td><td>${esc((x.dpl||[]).map(d=>d.split(": ")[1]).join(", ")||"-")}</td><td><span class="badge ${kokoOk(x)?"good":"warn"}">${kokoOk(x)?"✓ Lengkap":"Draf"}</span></td><td style="white-space:nowrap"><button class="btn sm ${x.id===UI.kokoSel?"pri":""}" data-act="kokoSel" data-arg="${x.id}">Buka</button><button class="btn sm icon danger" data-act="kokoDel" data-arg="${x.id}">✕</button></td></tr>`).join("")}</tbody></table></div>`:`<div class="empty"><b>Belum ada kegiatan kokurikuler</b>Klik "Tambah Kegiatan". Contoh tema: Gigiku Bersih, Aku Cinta Makanan Sehat, Pasar Ramadan Mini, Hari Anak Nasional.</div>`}</div>
  ${cur?`<div class="card"><div class="card-h"><div><span class="tag ai">✦ 1 panggilan AI</span><h3 style="margin-top:6px">Perencanaan Kokurikuler · ${esc(cur.tema||"Kegiatan "+(ci+1))}</h3><p>Isi tema, bentuk, alokasi, dan DPL — AI menyusun TP, praktik pedagogis, langkah, asesmen, dan perayaan.</p></div>
    <div class="acts"><button class="btn ai" data-act="kokoGen">✦ Susun rencana</button><button class="btn" data-act="kokoWord">⬇ Word kegiatan ini</button></div></div>
    <div class="grid g4">${field("Tema *", `<input class="in" data-b="P.koko.list.${ci}.tema" data-rr-blur value="${esc(cur.tema||"")}" placeholder="Mis. Gigiku Bersih">`)}
      ${field("Bentuk", `<select class="in" data-b="P.koko.list.${ci}.bentuk" data-rr>${KOKO_BENTUK.map(b=>`<option ${cur.bentuk===b?"selected":""}>${b}</option>`).join("")}</select>`)}
      ${field("Semester", `<select class="in" data-b="P.koko.list.${ci}.semester" data-rr-blur>${["Ganjil","Genap"].map(s=>`<option ${cur.semester===s?"selected":""}>${s}</option>`).join("")}</select>`)}
      ${field("Alokasi waktu", `<input class="in" data-b="P.koko.list.${ci}.alokasi" data-rr-blur value="${esc(cur.alokasi||"")}" placeholder="Mis. 2 minggu (10 hari)">`)}</div>
    <div class="grid g2" style="margin-top:12px">${field("Elemen CP yang dikuatkan (opsional)", `<input class="in" list="kokoEl" data-b="P.koko.list.${ci}.elemen" value="${esc(cur.elemen||"")}" placeholder="Boleh lebih dari satu"><datalist id="kokoEl">${EL_PAUD.map(e=>`<option value="${esc(e)}">`).join("")}</datalist>`)}${field("Ide / kondisi khusus (opsional)", `<input class="in" data-b="P.koko.list.${ci}.ide" value="${esc(cur.ide||"")}" placeholder="Mis. kerja sama puskesmas, ditutup dengan pentas kecil">`)}</div>
    <h4 style="margin:16px 0 8px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)">Dimensi Profil Lulusan yang dikuatkan</h4>
    <div class="chips">${DPL.map(d=>`<label class="chip ${(cur.dpl||[]).includes(d)?"on":""}"><input type="checkbox" data-act="kokoDPL" data-arg="${esc(d)}" ${(cur.dpl||[]).includes(d)?"checked":""}>${esc(d)}</label>`).join("")}</div>
    ${cur.bentuk===KOKO_BENTUK[1]?`<h4 style="margin:16px 0 8px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)">Kebiasaan yang difokuskan</h4><div class="chips">${KAIH.map(k=>`<label class="chip ${(cur.kaih||[]).includes(k)?"on":""}"><input type="checkbox" data-act="kokoKH" data-arg="${esc(k)}" ${(cur.kaih||[]).includes(k)?"checked":""}>${esc(k)}</label>`).join("")}</div>`:""}
    <div class="grid g2" style="margin-top:14px">${KOKO_F.map(([k,l,r])=>field(l, `<textarea class="in" rows="${r}" data-b="P.koko.list.${ci}.${k}">${esc(cur[k]||"")}</textarea>`)).join("")}</div></div>`:""}`;
};
A.kokoAdd = () => { const p=P(), K=KOKO(p); const x={id:uid(),tema:"",bentuk:KOKO_BENTUK[0],semester:p.semester||"Ganjil",alokasi:"",dpl:[],kaih:[],elemen:"",ide:""}; KOKO_F.forEach(([k])=>x[k]=""); K.list.push(x); UI.kokoSel=x.id; touch(); render(); };
A.kokoSel = id => { UI.kokoSel=id; render(); };
A.kokoDel = async id => { const p=P(); const x=KOKO(p).list.find(y=>y.id===id); if(!x||!await ask("Hapus kegiatan?",`Kegiatan kokurikuler <b>${esc(x.tema||"tanpa tema")}</b> akan dihapus.`,"Hapus",true)) return; p.koko.list=p.koko.list.filter(y=>y!==x); touch(); render(); };
const kokoCur = () => KOKO().list.find(y=>y.id===UI.kokoSel);
A.kokoDPL = (d,el) => { const x=kokoCur(); if(!x) return; x.dpl = el.checked ? [...new Set([...(x.dpl||[]),d])] : (x.dpl||[]).filter(y=>y!==d); touch(); render(); };
A.kokoKH = (k,el) => { const x=kokoCur(); if(!x) return; x.kaih = el.checked ? [...new Set([...(x.kaih||[]),k])] : (x.kaih||[]).filter(y=>y!==k); touch(); render(); };
A.kokoGen = async () => { const p=P(), x=kokoCur(); if(!x) return; if(!String(x.tema||"").trim()) return toast("Isi tema kegiatan terlebih dahulu","bad");
  if(kokoOk(x) && !await ask("Timpa rencana?","Isian rencana kegiatan ini akan diganti draf AI.","Susun ulang")) return;
  const prompt=`${ctxPaket(p)}
Susun PERENCANAAN KEGIATAN KOKURIKULER PAUD (Permendikdasmen No. 13 Tahun 2025 dan Panduan Kokurikuler 2025 — kokurikuler menggantikan projek P5).
Tema: ${x.tema}. Bentuk: ${x.bentuk}${x.bentuk===KOKO_BENTUK[1]&&(x.kaih||[]).length?` — fokus kebiasaan: ${x.kaih.join(", ")}`:""}. Semester: ${x.semester}. Alokasi waktu: ${x.alokasi||"± 2 minggu"}.
Dimensi Profil Lulusan yang dikuatkan: ${(x.dpl||[]).map(d=>d.split(": ")[1]).join(", ")||"pilih 1–2 yang paling relevan"}. Elemen CP Fase Fondasi terkait: ${x.elemen||"sesuaikan"}. Ide/kondisi guru: ${x.ide||"-"}.
Ketentuan: kegiatan berbasis bermain dan pengalaman nyata, melibatkan orang tua/komunitas, bukan drill akademik. Tujuan kokurikuler 1–3 butir yang menguatkan DPL. Langkah kegiatan bertahap (pengenalan/pemantik → eksplorasi & aksi → refleksi → perayaan) dan dirinci per hari/pertemuan sesuai alokasi. Asesmen memakai catatan anekdot, hasil karya, ceklis, dan foto berseri tanpa nilai angka. Tulis poin bernomor dengan baris baru (\\n), tanpa markdown.
Format JSON: {"tp":"...","pedagogis":"...","kemitraan":"...","lingkungan":"...","digital":"...","langkah":"...","asesmen":"...","perayaan":"...","refleksi":"..."${!(x.dpl||[]).length?',"dpl":["Kesehatan"]':""}}`;
  try{ const r=await callAI(prompt,"AI menyusun rencana kokurikuler…"); let n=0; KOKO_F.forEach(([k])=>{ if(r[k]){ x[k]=String(r[k]).replace(/\*\*/g,""); n++; } });
    if(!(x.dpl||[]).length && Array.isArray(r.dpl)) x.dpl=DPL.filter(d=>r.dpl.some(v=>d.toLowerCase().includes(String(v).toLowerCase())));
    if(!n) throw new Error("format jawaban tidak dikenali"); touch(); render(); toast("Rencana kokurikuler tersusun. Tinjau & sesuaikan.","good"); }catch(e){ aiFail(e); } };
function kokoDoc(p,x){ const pr=S.profil;
  const id=[["Nama Satuan Pendidikan",pr.sekolah||"-"],["Kelompok",`${p.kelas}${p.rombel?" ("+p.rombel+")":""}`],["Tema",x.tema||"-"],["Bentuk Kokurikuler",x.bentuk+((x.kaih||[]).length&&x.bentuk===KOKO_BENTUK[1]?` (${x.kaih.join(", ")})`:"")],["Semester / Tahun Ajaran",`${x.semester} / ${pr.tahun||"-"}`],["Alokasi Waktu",x.alokasi||"-"]];
  const rows=[["Dimensi Profil Lulusan",(x.dpl||[]).map(d=>d.split(": ")[1]).join(", ")||"-"],["Elemen CP Fase Fondasi Terkait",x.elemen||"-"],...KOKO_F.map(([k,l])=>[l,x[k]||""])];
  return {html:`<h1>Perencanaan Kegiatan Kokurikuler</h1><h2>${esc(x.tema||"")}</h2><table class="nob">${id.map(r=>`<tr><td style="width:160pt">${esc(r[0])}</td><td>: ${esc(r[1])}</td></tr>`).join("")}</table>
  <table>${rows.map((r,i)=>`<tr><td style="width:28%"><b>${String.fromCharCode(65+i)}. ${esc(r[0])}</b></td><td class="pre">${nl2br(r[1])}</td></tr>`).join("")}</table>${docSign()}`}; }
function kokoProgDoc(p){ const L=KOKO(p).list;
  return {landscape:true, html:`<h1>Program Kokurikuler</h1><h2>Kelompok ${esc(p.kelas)} — Tahun Ajaran ${esc(S.profil.tahun||"")}</h2>${docIdent(p)}<table class="small"><tr><th>No</th><th>Tema</th><th>Bentuk</th><th>Semester</th><th>Alokasi</th><th>Dimensi Profil Lulusan</th><th>Tujuan Kokurikuler</th><th>Perayaan / Gelar Karya</th></tr>${L.map((x,i)=>`<tr><td class="c">${i+1}</td><td>${esc(x.tema)}</td><td>${esc(x.bentuk)}${(x.kaih||[]).length&&x.bentuk===KOKO_BENTUK[1]?`<br><i>${esc(x.kaih.join(", "))}</i>`:""}</td><td class="c">${esc(x.semester)}</td><td>${esc(x.alokasi||"-")}</td><td>${esc((x.dpl||[]).map(d=>d.split(": ")[1]).join(", "))}</td><td class="pre">${nl2br(String(x.tp||"").slice(0,400))}</td><td class="pre">${nl2br(String(x.perayaan||"").slice(0,300))}</td></tr>`).join("")||'<tr><td colspan="8" class="c"><i>Belum ada kegiatan.</i></td></tr>'}</table>${docSign()}`}; }
function kaihDoc(p){ const hari=["Senin","Selasa","Rabu","Kamis","Jumat","Sabtu","Minggu"];
  return {landscape:true, noKop:false, html:`<h1>Lembar Pantau 7 Kebiasaan Anak Indonesia Hebat</h1><h2>${esc(S.profil.sekolah||"")} — Kelompok ${esc(p.kelas)}</h2>
  <table class="nob"><tr><td style="width:160pt">Nama Anak</td><td>: ....................................................</td><td style="width:120pt">Pekan / Bulan</td><td>: ..........................</td></tr></table>
  <p><i>Petunjuk untuk orang tua: beri tanda ✓ bila Ananda melakukan kebiasaan tersebut hari itu. Rayakan usahanya, bukan hanya hasilnya.</i></p>
  <table><tr><th style="width:4%">No</th><th style="width:26%">Kebiasaan</th>${hari.map(h=>`<th class="c">${h}</th>`).join("")}<th>Catatan Orang Tua</th></tr>${KAIH.map((k,i)=>`<tr><td class="c">${i+1}</td><td>${k}</td>${hari.map(()=>"<td></td>").join("")}<td></td></tr>`).join("")}</table>
  <table class="nob"><tr><td class="c" style="width:50%">Orang Tua / Wali<br><br><br><br>(....................................)</td><td class="c">Guru Kelompok<br><br><br><br><b><u>${esc(S.profil.guru||"....................................")}</u></b></td></tr></table>`}; }
D.koko = () => { const p=P(); const L=KOKO(p).list; return [kokoProgDoc(p), ...L.filter(x=>x.tema).map(x=>kokoDoc(p,x))]; };
A.kokoWord = () => { const p=P(), x=kokoCur(); if(x) downloadWord(`Perencanaan Kokurikuler - ${x.tema||"kegiatan"}`, [kokoDoc(p,x)]); };
A.kokoKaih = () => { const p=P(); downloadWord(`Lembar Pantau 7 Kebiasaan - Kelompok ${p.kelas}`, [kaihDoc(p)]); };
/* Paket Siap Supervisi */
const _supItemsK = supItems;
supItems = function(p){ const it=_supItemsK(p); if(!isPAUD()) return it; const L=KOKO(p).list; const at=it.findIndex(x=>x.id==="ases");
  it.splice(at<0?it.length:at+1,0,{id:"koko", t:"Program & Perencanaan Kokurikuler", ok:L.some(x=>x.tema), get:()=>D.koko()}); return it; };
/* Acuan */
const _lawExtraK = lawExtra;
lawExtra = function(){ return _lawExtraK() + (isPAUD()?`<li><b>PAUD:</b> Permendikdasmen No. 13 Tahun 2025 dan Panduan Kokurikuler 2025 (BSKAP) — kokurikuler menggantikan projek P5 dan dapat dilaksanakan melalui pembelajaran kolaboratif lintas disiplin, Gerakan 7 Kebiasaan Anak Indonesia Hebat, atau cara lainnya.</li>`:""); };
/* Data contoh PAUD: tambah kegiatan kokurikuler */
const _loadSamplePAUD = A.loadSamplePAUD;
A.loadSamplePAUD = async () => { await _loadSamplePAUD(); const p=P(); if(!isPAUD() || !p || (p.atp[0]||{}).materi!=="Aku Anak Hebat" || KOKO(p).list.length) return; const K=KOKO(p);
  const a={id:uid(),tema:"Gigiku Bersih",bentuk:KOKO_BENTUK[2],semester:"Ganjil",alokasi:"2 minggu (10 hari)",dpl:[DPL[6],DPL[0]],kaih:[],elemen:"Jati Diri",ide:"Kunjungan petugas puskesmas, ditutup sikat gigi bersama orang tua",
    tp:"1. Anak mengenal cara merawat gigi sebagai bentuk rasa syukur kepada Tuhan.\n2. Anak terbiasa menyikat gigi pagi dan sebelum tidur.",pedagogis:"Pembelajaran kontekstual melalui bermain peran dokter gigi, eksperimen telur dan cuka, serta praktik langsung.",kemitraan:"Orang tua mendampingi sikat gigi di rumah dan mengisi lembar pantau; petugas puskesmas sebagai narasumber.",lingkungan:"Sentra main peran (klinik gigi), area cuci tangan, halaman untuk sikat gigi bersama.",digital:"Video animasi singkat cara menyikat gigi (2–3 menit) diputar sekali.",
    langkah:"1. Hari 1–2: pemantik cerita 'Gigi Kiki Sakit', anak bercerita pengalamannya.\n2. Hari 3–5: eksperimen telur–cuka, bermain peran dokter gigi.\n3. Hari 6–8: kunjungan petugas puskesmas, latihan menyikat gigi dengan model gigi.\n4. Hari 9: refleksi melalui gambar 'gigiku sehat'.\n5. Hari 10: perayaan sikat gigi bersama orang tua.",
    asesmen:"Catatan anekdot saat bermain peran; ceklis langkah menyikat gigi; hasil karya gambar; foto berseri praktik sikat gigi.",perayaan:"Sikat gigi bersama orang tua dan pameran gambar 'Gigiku Sehat'.",refleksi:"Guru meninjau lembar pantau orang tua; anak yang belum terbiasa didampingi lewat pesan kepada orang tua."};
  const b={id:uid(),tema:"Anak Hebat Bangun Pagi",bentuk:KOKO_BENTUK[1],semester:"Genap",alokasi:"4 minggu (pemantauan di rumah)",dpl:[DPL[5],DPL[6]],kaih:["Bangun Pagi","Tidur Cepat","Makan Sehat dan Bergizi"],elemen:"Jati Diri",ide:""}; KOKO_F.forEach(([k])=>{ if(b[k]===undefined) b[k]=""; });
  K.list=[a,b]; touch(); render(); };
/* Database CP resmi: Kepka BSKAP 046/H/KR/2025 (Lampiran I–V; CP Agama diganti Kepka BKPDM 020/2026) + Keputusan Dirjen Pendis 9941/2025 (PAI & Bahasa Arab madrasah, RA). AES-GCM terenkripsi; kunci dikirim server AutoAjar Web setelah login */
/* =====================================================================
   CP RESMI 046/H/KR/2025 — tersimpan di dalam AutoAjar (tanpa AI)
   Data: CP046_GZ (gzip+base64) → [{t:judul, g:grup, f:[[fase, kelas, intro, [[elemen, teks],...]],...]}]
   Grup: paud · umum · smk · kesetaraan · diksus
   ===================================================================== */
const CPDB_GROUP = {paud:"PAUD (046 Lampiran I)", umum:"SD/MI · SMP/MTs · SMA/MA (046 Lampiran II; Agama: BKPDM 020/2026)", smk:"SMK/MAK (046 Lampiran III)", kesetaraan:"Pendidikan Kesetaraan (046 Lampiran IV)", diksus:"Pendidikan Khusus (046 Lampiran V; Agama: BKPDM 020/2026)", pendis:"Madrasah & RA — PAI dan Bahasa Arab (Dirjen Pendis 9941/2025)"};
const CP_PENDIS = {"AL QUR AN HADIS":"AL QUR AN HADIS MI MTS MA MAK","AKIDAH AKHLAK":"AKIDAH AKHLAK MI MTS MA MAK","FIKIH":"FIKIH MI MTS MA MAK","SEJARAH KEBUDAYAAN ISLAM":"SEJARAH KEBUDAYAAN ISLAM MI MTS MA MAK MAPK","SKI":"SEJARAH KEBUDAYAAN ISLAM MI MTS MA MAK MAPK","BAHASA ARAB":"BAHASA ARAB MI MTS MA MAK","ILMU TAFSIR":"ILMU TAFSIR MAPK","ILMU HADIS":"ILMU HADIS MAPK","USHUL FIKIH":"USHUL FIKIH MAPK","ILMU KALAM":"ILMU KALAM MAPK","AKHLAK TASAWUF":"AKHLAK TASAWUF MAPK","BAHASA ARAB TINGKAT LANJUT":"BAHASA ARAB MADRASAH ALIYAH PROGRAM KEAGAMAAN MAPK"};
let CPDB = null, CPDB_ERR = "", CPDB_LOCK = true;
/* Database terkunci (AES-GCM). Kunci dikirim server AutoAjar Web setelah login. */
async function cpdbOpen(keyB64){
  if (CPDB) return true;
  try {
    if (typeof DecompressionStream === "undefined" || !crypto?.subtle) throw new Error("Browser belum mendukung dekripsi/dekompresi");
    const raw = Uint8Array.from(atob(CP046_ENC), c => c.charCodeAt(0));
    const key = await crypto.subtle.importKey("raw", Uint8Array.from(atob(keyB64), c => c.charCodeAt(0)), "AES-GCM", false, ["decrypt"]);
    const gz = await crypto.subtle.decrypt({name:"AES-GCM", iv: raw.slice(0,12), additionalData: new TextEncoder().encode("autoajar-cp")}, key, raw.slice(12));
    const txt = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    CPDB = JSON.parse(txt); CPDB_LOCK = false; CPDB_ERR = "";
  } catch (e) { CPDB_ERR = (e && e.name === "OperationError") ? "kunci lisensi tidak cocok" : (e.message || String(e)); }
  try { if (typeof render === "function" && S && (S.step === "cp" || S.step === "beranda")) render(); } catch (e) {}
  return !!CPDB;
}
const cpNorm = s => String(s || "").toUpperCase().replace(/[^A-Z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const CP_ALIAS = {"IPAS":"ILMU PENGETAHUAN ALAM DAN SOSIAL IPAS","IPA":"ILMU PENGETAHUAN ALAM IPA","IPS":"ILMU PENGETAHUAN SOSIAL","PJOK":"PENDIDIKAN JASMANI OLAHRAGA DAN KESEHATAN","PROJEK IPAS":"PROJEK ILMU PENGETAHUAN ALAM DAN SOSIAL","SENI BUDAYA":"SENI MUSIK","PRAKARYA":"PRAKARYA KERAJINAN","PRAKARYA DAN KEWIRAUSAHAAN":"PRAKARYA DAN KEWIRAUSAHAAN KERAJINAN"};
const CP_STOP = new Set(["DAN","UNTUK","DENGAN","MURID","PESERTA","DIDIK","BERKEBUTUHAN","KHUSUS","PROGRAM","HAMBATAN","PENGEMBANGAN","NETRA","RUNGU","INTELEKTUAL","FISIK","LARAS","AUTIS","KETERAMPILAN","PENDIDIKAN"]);
function cpGroups(p){
  if (isPAUD()) return ["paud"];
  const j = S.profil.jenjang;
  if (showPPI() && cpKhusus(p)) return ["diksus","umum","smk"];
  if (isSLB()) return ["umum","diksus","smk"];
  if (j === "SMK" || j === "MAK") return ["smk","umum"];
  return ["umum","smk","diksus","kesetaraan"];
}
/* cari bagian CP yang cocok dengan mapel paket */
function cpMatch(p){
  if (!CPDB || !p || !p.mapel) return null;
  if (p.cp.dbPick){ const s = CPDB.find(x => x.t === p.cp.dbPick.t && x.g === p.cp.dbPick.g); if (s) return {s, how:"pilihan guru"}; }
  if (MODE() === "madrasah" && isPaiMad(p.mapel)) {                       // CP PAI & Bahasa Arab madrasah: Dirjen Pendis 9941/2025
    const k = CP_PENDIS[cpNorm(p.mapel).replace(/^QURAN/, "AL QUR AN")] || CP_PENDIS[cpNorm(p.mapel)];
    const s = k && CPDB.find(x => x.g === "pendis" && cpNorm(x.t) === k);
    return s ? {s, how:"otomatis"} : null;
  }
  const gs = cpGroups(p);
  if (isPAUD()) { const s = S.profil.jenjang === "RA" ? CPDB.find(x => x.g === "pendis" && /RAUDLATUL/.test(x.t)) : CPDB.find(x => x.g === "paud"); return s ? {s, how:"otomatis"} : null; }
  let m = cpNorm(p.mapel).replace(/^PROGRAM KEBUTUHAN KHUSUS\s*/, "PROGRAM KEBUTUHAN KHUSUS ");
  const keys = [CP_ALIAS[m] || m];
  if ((S.profil.jenjang === "SMK" || S.profil.jenjang === "MAK") && m === "SEJARAH") keys.unshift("SEJARAH SMK MAK");
  for (const g of gs) for (const k of keys) {
    const s = CPDB.find(x => x.g === g && (cpNorm(x.t) === k || cpNorm(x.t) === "PENDIDIKAN KHUSUS " + k));
    if (s) return {s, how:"otomatis"};
  }
  // pencocokan kata kunci (mis. Program Kebutuhan Khusus, Keterampilan SLB, konsentrasi SMK)
  const tok = new Set(cpNorm(keys[0]).split(" ").filter(w => w.length > 2 && !CP_STOP.has(w)));
  if (!tok.size) return null;
  let best = null, bs = 0;
  for (const g of gs) CPDB.filter(x => x.g === g).forEach(x => {
    const tt = new Set(cpNorm(x.t).split(" ").filter(w => w.length > 2 && !CP_STOP.has(w)));
    let hit = 0; tok.forEach(w => { if (tt.has(w)) hit++; });
    const sc = hit / tok.size + hit / Math.max(tt.size, 1) * 0.5 - gs.indexOf(g) * 0.01;
    if (hit && sc > bs) { bs = sc; best = x; }
  });
  return best && bs >= 1.15 ? {s:best, how:"perkiraan"} : null;
}
function cpFaseOf(p, s){
  const want = p.cp.dbFase || (isPAUD() ? "Fondasi" : faseOf(p.kelas));
  return s.f.find(f => f[0] === want) || null;
}
function cpOfficialSrc(s, p){
  if (s.s === "pendis") return /RAUDLATUL/.test(s.t) ? CP_SRC.ra : CP_SRC.pendis;
  if (s.s === "bkpdm") return s.g === "diksus" ? CP_SRC.agama + " — Pendidikan Khusus" : CP_SRC.agama;
  if (s.g === "paud") return CP_SRC.fondasi;
  if (s.g === "diksus") return CP_SRC.diksus;
  return CP_SRC.umum;
}
function cpFillFrom(p, s, f){
  let els = f[3].map(([nama, teks]) => ({nama, teks, jp:""}));
  if ((s.g === "paud" || /RAUDLATUL/.test(s.t)) && EL_PAUD.some(e => e.toLowerCase() === String(p.mapel).toLowerCase())) els = els.filter(e => e.nama.toLowerCase() === String(p.mapel).toLowerCase());
  const intro = f[2] || `Pada akhir Fase ${f[0]}, murid memiliki kemampuan sebagai berikut.`;
  p.cp.elemen = els;
  p.cp.teks = intro + "\n\n" + els.map(e => e.nama + "\n" + e.teks).join("\n\n");
  p.cp.elemenHint = els.map(e => e.nama).join("; ");
  p.cp.sumber = cpOfficialSrc(s, p);
  p.cp.draft = false;
  p.cp.official = {t:s.t, g:s.g, fase:f[0], kelas:f[1], tgl:today()};
}
A.cpFill = async () => { const p = P(); const m = cpMatch(p); if (!m) return toast("Mapel ini belum ditemukan di database — pilih bagian CP secara manual","bad");
  const f = cpFaseOf(p, m.s); if (!f) return toast("Fase ini tidak tersedia untuk bagian CP terpilih","bad");
  if (p.cp.elemen.length && !await ask("Ganti CP dengan teks resmi?", `Teks & daftar elemen CP saat ini akan diganti teks resmi <b>${esc(m.s.t)} · Fase ${esc(f[0])}</b>.`, "Ganti")) return;
  cpFillFrom(p, m.s, f); touch(); render(); toast(`CP resmi terisi: ${f[3].length} elemen · ${m.s.t} Fase ${f[0]}`, "good"); };
A.cpPick = (_, el) => { const p = P(); const v = el.value; if (!v) { delete p.cp.dbPick; } else { const [g, t] = v.split("||"); p.cp.dbPick = {g, t}; } delete p.cp.dbFase; touch(); render(); };
A.cpPickFase = (_, el) => { const p = P(); p.cp.dbFase = el.value || undefined; if (!el.value) delete p.cp.dbFase; touch(); render(); };
function cpDbCard(p){
  if (CPDB_ERR) return `<div class="note warn"><span>⚠</span><div class="grow">Database CP resmi tidak dapat dibuka di browser ini (${esc(CPDB_ERR)}). Gunakan Chrome/Edge versi terbaru, atau tempel teks CP secara manual.</div></div>`;
  if (!CPDB && CPDB_LOCK) return `<div class="note warn"><span>🔒</span><div class="grow"><b>Database CP resmi terkunci.</b> ${CPDB_ERR?"Kunci database tidak cocok ("+esc(CPDB_ERR)+"). ":""}${(window.AA_BOOT&&AA_BOOT.cpKey)?"":"Admin belum memasang kunci database CP di Panel Admin."} Sementara itu, CP bisa ditempel manual di bawah.</div></div>`;
  if (!CPDB) return `<div class="note info"><span>⏳</span><div class="grow">Memuat database CP resmi 046/H/KR/2025…</div></div>`;
  const m = cpMatch(p); const f = m ? cpFaseOf(p, m.s) : null;
  const opts = Object.keys(CPDB_GROUP).map(g => `<optgroup label="${CPDB_GROUP[g]}">${CPDB.filter(x => x.g === g).map(x => `<option value="${esc(g + "||" + x.t)}" ${m && m.s.t === x.t && m.s.g === g ? "selected" : ""}>${esc(x.t.charAt(0) + x.t.slice(1).toLowerCase())}</option>`).join("")}</optgroup>`).join("");
  const filled = p.cp.official && m && p.cp.official.t === m.s.t && f && p.cp.official.fase === f[0];
  let status;
  if (!m) status = `<div class="note warn" style="margin:12px 0 0"><span>🔎</span><div class="grow">Mapel <b>${esc(p.mapel)}</b> belum dikenali otomatis. Pilih bagian CP yang sesuai pada daftar di atas (mis. konsentrasi keahlian SMK atau muatan lokal tidak termuat di 046).</div></div>`;
  else if (!f) status = `<div class="note warn" style="margin:12px 0 0"><span>⚠</span><div class="grow"><b>${esc(m.s.t)}</b> tidak memiliki CP untuk Fase ${esc(isPAUD() ? "Fondasi" : faseOf(p.kelas))}. Fase yang tersedia: ${m.s.f.map(x => "Fase " + x[0]).join(", ")}. Pilih fase di samping bila memang sesuai.</div></div>`;
  else status = `<div style="margin-top:12px;border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:var(--teal-2)">
      <div class="row" style="justify-content:space-between"><div><b>${esc(m.s.t)}</b> · Fase ${esc(f[0])}${f[1] ? ` <span class="mini">(${esc(f[1])})</span>` : ""}<div class="mini">${CPDB_GROUP[m.s.g]} · dicocokkan ${m.how}${m.how === "perkiraan" ? " — periksa kembali" : ""}</div></div>
      ${filled ? `<span class="badge good">✓ Sudah terisi teks resmi</span>` : `<button class="btn pri" data-act="cpFill">📘 Isi CP Resmi Otomatis</button>`}</div>
      <div class="chips" style="margin-top:10px">${f[3].map(e => `<span class="chip">${esc(e[0])}</span>`).join("")}</div>
      ${m.s.s === "bkpdm" ? `<div class="note info" style="margin:10px 0 0"><span>⚖</span><div class="grow">CP Agama dan Budi Pekerti mengacu <b>Keputusan Kepala BKPDM No. 020 Tahun 2026</b> (perubahan atas 046/H/KR/2025). Teks dibaca dari salinan pindaian dengan OCR — periksa sekilas ejaan istilah khusus${/KHONGHUCU/.test(m.s.t) ? " dan aksara Mandarin" : ""}.</div></div>` : ""}
      ${m.s.s === "pendis" ? `<div class="mini" style="margin-top:8px">🕌 Sumber: Keputusan Dirjen Pendis No. 9941 Tahun 2025 (CP PAI & Bahasa Arab pada Madrasah).</div>` : ""}
      ${m.s.g === "diksus" ? `<div class="mini" style="margin-top:8px">CP Pendidikan Khusus untuk murid dengan hambatan intelektual — fase mengikuti usia mental.</div>` : ""}</div>`;
  const faseOpt = m ? `<select class="in" data-act-change="cpPickFase" style="max-width:150px"><option value="">Fase otomatis${isPAUD() ? "" : " (" + faseOf(p.kelas) + ")"}</option>${m.s.f.map(x => `<option value="${x[0]}" ${p.cp.dbFase === x[0] ? "selected" : ""}>Fase ${x[0]}</option>`).join("")}</select>` : "";
  return `<div class="card" style="border:2px solid #FDBA74"><div class="card-h"><div><span class="tag code">⚙ Tanpa AI · teks resmi kata per kata</span><h3 style="margin-top:6px">CP Resmi Tersimpan di AutoAjar</h3><p>${CPDB.length} mapel/program dari 3 dokumen: Kepka BSKAP 046/H/KR/2025 (PAUD, SD–SMA, SMK, kesetaraan, pendidikan khusus), Kepka BKPDM 020/2026 (CP Agama), dan Keputusan Dirjen Pendis 9941/2025 (PAI & Bahasa Arab madrasah, RA). Tidak perlu menempel teks dari dokumen.</p></div></div>
    <div class="row"><select class="in" data-act-change="cpPick" style="flex:1;min-width:240px"><option value="">— Cocokkan otomatis dari mapel "${esc(p.mapel)}" —</option>${opts}</select>${faseOpt}</div>
    ${status}</div>`;
}
const _vCPdb = V.cp;
V.cp = () => {
  const p = P(); if (!p || !p.kelas || !p.mapel) return _vCPdb();
  // isi otomatis sekali bila CP masih kosong dan cocok pasti (bukan agama)
  const sig = [MODE(), S.profil.jenjang, p.mapel, p.kelas].join("|");
  if (CPDB && !p.cp.elemen.length && !String(p.cp.teks || "").trim() && p.cp.autoTried !== sig) {
    const m = cpMatch(p); const f = m && cpFaseOf(p, m.s);
    p.cp.autoTried = sig;
    if (m && f && m.how === "otomatis") { cpFillFrom(p, m.s, f); touch(); setTimeout(() => { render(); toast(`CP resmi ${m.s.t} Fase ${f[0]} terisi otomatis (${f[3].length} elemen).`, "good"); }, 30); }
  }
  let h = _vCPdb();
  h = h.replace('<span class="tag ai">✦ Opsional · 1 panggilan AI</span><h3 style="margin-top:6px">Buat Draf CP dengan AI</h3>', '<span class="tag ai">✦ Cadangan · 1 panggilan AI</span><h3 style="margin-top:6px">Draf CP dengan AI (bila mapel tidak ada di database)</h3>');
  h = h.replace("AI tidak membaca dokumen resmi secara langsung, sehingga rumusan bisa berbeda kata atau keliru. Cara paling tepat tetap menempel teks CP dari dokumen 046/H/KR/2025.", "AI tidak membaca dokumen resmi secara langsung, sehingga rumusan bisa berbeda kata. Gunakan draf AI hanya untuk mapel yang tidak ada di database CP resmi di atas (mis. muatan lokal, konsentrasi keahlian tertentu, atau CP yang sudah diubah).");
  return cpDbCard(p) + h;
};
/* tanda sumber di dokumen CP */
const _dCPdb = D.cp;
D.cp = () => { const s = _dCPdb(); const p = P(); if (p && p.cp.official && s[0]) s[0].html = s[0].html.replace(/(<\/h2>)/, `$1<p style="font-size:9pt;color:#555"><i>Teks CP diambil dari ${esc(p.cp.sumber)} — ${esc(p.cp.official.t)}, Fase ${esc(p.cp.official.fase)}.</i></p>`); return s; };
/* Acuan */
const _lawExtraDB = lawExtra;
lawExtra = function(){ return _lawExtraDB() + `<li><b>Database CP:</b> teks CP di AutoAjar diekstrak dari salinan resmi Keputusan Kepala BSKAP No. 046/H/KR/2025 (Lampiran I–V), Keputusan Kepala BKPDM No. 020 Tahun 2026 (CP Agama dan Budi Pekerti, umum & pendidikan khusus — dibaca dari salinan pindaian dengan OCR), dan Keputusan Dirjen Pendis No. 9941 Tahun 2025 (PAI & Bahasa Arab madrasah serta RA).</li>`; };
/* =====================================================================
   SHELL: navigasi, dock, modal, berkas, data contoh, inisialisasi
   ===================================================================== */
function render(){
  ensurePaket(); if(typeof _stepTitle==="function") _stepTitle();
  const isHome=S.step==="beranda"; const st=isHome?{id:"beranda"}:(STEPS.find(s=>s.id===S.step)||STEPS[0]);
  // paket switcher
  $("#pktSel").innerHTML=modeText(S.paket.map(q=>`<option value="${q.id}" ${q.id===S.aktif?"selected":""}>${esc(q.mapel||"Paket baru")} — Kelas ${esc(q.kelas||"?")} (Fase ${faseOf(q.kelas)})</option>`).join(""));
  // rail
  let done=0; const stats=STEPS.map(s=>{ const x=stepStatus(s.id); if(x.done) done++; return x; });
  let rail=`<div class="prog"><small>Progres paket aktif</small><div><b>${done}</b> <small>/ ${STEPS.length} langkah</small></div><div class="bar"><i style="width:${done/STEPS.length*100}%"></i></div></div><button class="step ${isHome?"on":""}" data-act="go" data-arg="beranda"><span class="n">⌂</span><span><div class="t">Beranda</div><div class="s">Ringkasan & langkah berikutnya</div></span></button>`;
  PHASES.forEach((ph,pi)=>{ rail+=`<div class="phase">${ph}</div>`; STEPS.filter(s=>s.ph===pi).forEach(s=>{ const x=stats[s.n-1]; rail+=`<button class="step ${s.id===st.id?"on":""} ${x.done?"done":x.part?"part":""}" data-act="go" data-arg="${s.id}"><span class="n">${x.done?"✓":s.n}</span><span><div class="t">${s.t}</div><div class="s">${esc(x.txt)}</div></span></button>`; }); });
  $("#rail").innerHTML=modeText(rail);
  // main
  const ae=document.activeElement; const focusKey= ae&&ae.dataset&&ae.dataset.b; const selS=ae&&ae.selectionStart;
  $("#main").innerHTML = modeText(isHome ? V.beranda() : hero(st) + (V[st.id]?V[st.id]():""));
  if(focusKey){ const el=document.querySelector(`[data-b="${CSS.escape(focusKey)}"]`); if(el&&el.type!=="checkbox"&&el.tagName!=="SELECT"){ el.focus(); try{ if(selS!=null) el.setSelectionRange(selS,selS); }catch(e){} } }
  // dock
  const i=STEPS.indexOf(st), prev=STEPS[i-1], next=STEPS[i+1];
  if(isHome){ const ns=nextStep(); $("#dock").innerHTML=`<button class="btn" data-act="exportBundle">📦 <span class="lbl">Paket Siap Supervisi</span></button><button class="btn" data-act="saveJSON">💾 <span class="lbl">Simpan .json</span></button><span class="sep"></span>${ns?`<button class="btn pri" data-act="go" data-arg="${ns.s.id}"><span class="lbl">Lanjut: ${ns.s.n}. ${ns.s.t}</span> →</button>`:`<button class="btn pri" data-act="go" data-arg="profil">1. Profil →</button>`}`; updPill(); return; }
  $("#dock").innerHTML = `${i===0?`<button class="btn" data-act="go" data-arg="beranda">⌂ <span class="lbl">Beranda</span></button>`:""}${prev?`<button class="btn" data-act="go" data-arg="${prev.id}" title="${prev.t}">← <span class="lbl">${prev.n}. ${prev.t}</span></button>`:""}<span class="sep"></span>
    <button class="btn" data-act="copyWord" title="Salin isi dokumen untuk ditempel di Word">⧉ <span class="lbl">Salin untuk Word</span></button>
    <button class="btn" data-act="dlWord" title="Unduh dokumen langkah ini (.doc)">⬇ <span class="lbl">Unduh Word</span></button>
    <button class="btn" data-act="printDoc" title="Cetak atau simpan sebagai PDF (A4)">🖨 <span class="lbl">Cetak/PDF</span></button>
    <button class="btn" data-act="saveJSON" title="Simpan berkas data (.json)">💾 <span class="lbl">${window.CLOUD&&CLOUD.on?"Cadangan .json":"Simpan .json"}</span></button><span class="sep"></span>
    ${next?`<button class="btn pri" data-act="go" data-arg="${next.id}" title="${next.t}"><span class="lbl">${next.n}. ${next.t}</span> →</button>`:`<button class="btn pri" data-act="showMatrix">Lihat Progres ▦</button>`}`;
  updPill();
}
A.go = id => { S.step=id; UI.modEdit=""; saveLocal(); render(); window.scrollTo({top:0,behavior:"smooth"}); };
A.closeModal = () => closeModal();
A.toggleDD = id => { document.getElementById(id).classList.toggle("open"); };

/* ---------- Dokumen ---------- */
function stepDocs(id){ try{ return D[id]? D[id]() : null; }catch(e){ console.error(e); return null; } }
A.dlWord = async () => { const st=STEPS.find(s=>s.id===S.step);
  if(["promes","jurnal"].includes(st.id) && promesStale(P())){ if(await ask("Jadwal berubah","ATP, JP harian, atau kalender berubah sejak Promes disusun. Sebarkan ulang dulu agar dokumen sesuai jadwal terbaru? Teks yang diedit manual tetap dipertahankan.","Sebarkan ulang & unduh")){ P().promes=buildPromes(P()); touch(); render(); } else return; } const secs=stepDocs(st.id); if(!secs) return toast("Langkah ini tidak memiliki dokumen","bad"); const p=P(); downloadWord(`${st.n}. ${st.t} - ${p.mapel||""} Kelas ${p.kelas||""}`, secs); };
A.printDoc = () => { const st=STEPS.find(s=>s.id===S.step); const secs=stepDocs(st.id); if(!secs) return toast("Langkah ini tidak memiliki dokumen","bad");
  const land=secs.some(s=>s.landscape); const html=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(st.t)}</title><style>@page{size:A4 ${land?"landscape":"portrait"};margin:15mm}${DOC_CSS} body{margin:0} .pb{page-break-before:always}</style></head><body>${modeText(secs.map((s,i)=>`<div class="${i?"pb":""}">${s.noKop?"":kopHTML()}${s.html}</div>`).join(""))}</body></html>`;
  let f=document.getElementById("printFrame"); if(f) f.remove(); f=document.createElement("iframe"); f.id="printFrame"; f.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0"; document.body.appendChild(f);
  f.onload=()=>{ try{ f.contentWindow.focus(); f.contentWindow.print(); }catch(e){ toast("Browser menolak cetak dari halaman ini. Gunakan Unduh Word lalu cetak dari Word.","bad"); } };
  f.srcdoc=html; toast("Membuka dialog cetak — pilih 'Simpan sebagai PDF' untuk membuat PDF."); };
A.copyData = async () => { closeDD(); const txt=JSON.stringify({app:"autoajar",v:1,S}); const ok=await copyHTML(`<pre>${esc(txt)}</pre>`, txt);
  if(ok){ toast("Seluruh data tersalin sebagai teks. Tempel di catatan/WA ke diri sendiri sebagai cadangan.","good"); dirty=false; saveLocal(); updPill(); }
  else openModal(`<div class="modal-h"><h3>Salin data manual</h3><button class="btn ghost icon" data-act="closeModal">✕</button></div><div class="modal-b"><p class="mini" style="margin-top:0">Pilih semua teks di bawah (Ctrl+A) lalu salin (Ctrl+C).</p><textarea class="in mono" rows="12" readonly>${esc(txt)}</textarea></div>`); };
A.pasteData = () => { closeDD(); openModal(`<div class="modal-h"><h3>Tempel data dari teks</h3><button class="btn ghost icon" data-act="closeModal">✕</button></div><div class="modal-b"><p class="mini" style="margin-top:0">Tempel teks data hasil "Salin data sebagai teks". Data di layar akan diganti.</p><textarea class="in mono" id="pasteTxt" rows="12" placeholder='{"app":"autoajar", ...}'></textarea></div><div class="modal-f"><button class="btn" data-act="closeModal">Batal</button><button class="btn pri" data-act="pasteDataGo">Muat data</button></div>`); };
A.pasteDataGo = () => { try{ const o=JSON.parse($("#pasteTxt").value); const st=o.S||o; if(!st.paket||!st.profil) throw new Error("bukan data AutoAjar"); S=migrate(st); dirty=false; saveLocal(); closeModal(); render(); toast(`Data dimuat: ${S.paket.length} paket`,"good"); }catch(e){ toast("Gagal: "+e.message,"bad"); } };
A.copyWord = async () => { const st=STEPS.find(s=>s.id===S.step); const secs=stepDocs(st.id); if(!secs) return toast("Langkah ini tidak memiliki dokumen","bad"); const html=`<style>${DOC_CSS}</style>`+modeText(secs.map(s=>s.html).join("<br>")); const tmp=document.createElement("div"); tmp.innerHTML=modeText(secs.map(s=>s.html).join("\n")); const ok=await copyHTML(html, tmp.innerText); toast(ok?"Tersalin! Tempel (Ctrl+V) di Microsoft Word / Google Docs.":"Browser menolak akses salin. Gunakan Unduh Word.", ok?"good":"bad"); };
/* A.exportBundle → Paket Siap Supervisi (lihat g_extra.js) */

/* ---------- Berkas JSON ---------- */
function closeDD(){ document.querySelectorAll(".dd.open").forEach(d=>d.classList.remove("open")); }
A.saveJSON = () => { closeDD(); S.savedAt=Date.now(); const p=P(); download(new Blob([JSON.stringify({app:"autoajar",v:1,S},null,1)],{type:"application/json"}), `AutoAjar_${slug(S.profil.sekolah||"sekolah")}_${slug(p?.mapel||"")}_${today()}.json`); dirty=false; saveLocal(); updPill(); toast("Berkas data .json diunduh. Simpan baik-baik untuk dibuka lagi nanti.","good"); };
A.openJSON = () => { closeDD(); $("#fileIn").value=""; $("#fileIn").click(); };
$("#fileIn").addEventListener("change", e=>{ const f=e.target.files[0]; if(!f) return; const rd=new FileReader(); rd.onload=()=>{ try{ const o=JSON.parse(rd.result); const st=o.S||o; if(!st.paket||!st.profil) throw new Error("bukan berkas AutoAjar"); S=migrate(st); dirty=false; saveLocal(); render(); toast(`Berkas dibuka: ${S.paket.length} paket`,"good"); }catch(err){ toast("Gagal membuka berkas: "+err.message,"bad"); } }; rd.readAsText(f); });
A.resetAll = async () => { closeDD(); if(!await ask("Mulai baru?","Seluruh data di halaman ini akan dikosongkan. Pastikan Anda sudah menyimpan berkas .json bila masih diperlukan.","Kosongkan semua",true)) return; S=defState(); ensurePaket(); dirty=false; saveLocal(); render(); toast("Data dikosongkan"); };

/* ---------- Matriks progres ---------- */
A.showMatrix = () => { closeDD(); const p=P(); const a=effSum(p,"Ganjil"), b=effSum(p,"Genap");
  const pm = !p.promes?["Belum disebar","warn"]:promesStale(p)?["Perlu disebar ulang","warn"]:["Tersebar","good"];
  const cell=(ok,txt,step,id,opt)=>`<td class="cl" data-act="mxGo" data-arg="${step}:${id}"><span class="badge ${ok?"good":opt?"mute":"warn"}">${ok?"✓ ":"⏳ "}${txt}</span></td>`;
  const rows=p.atp.map(r=>{ const mb=modDone(p.modul.data[r.id]); return `<tr><td><b>${tpLabel(p,r.id)}</b>: ${esc(r.materi)}</td>${cell(!!p.kktp[r.id],p.kktp[r.id]?"Tersimpan":"Belum","kktp",r.id)}${cell(mb===MOD_SEC.length,mb?`${mb}/${MOD_SEC.length} bagian`:"Belum","modul",r.id)}${cell(!!p.lkpd.data[r.id],p.lkpd.data[r.id]?"Tersimpan":"Opsional","lkpd",r.id,true)}${cell(!!p.asesmen[r.id],p.asesmen[r.id]?"Tersimpan":"Belum","asesmen",r.id)}</tr>`; }).join("");
  openModal(`<div class="modal-h"><h3>▦ Matriks Progres — ${esc(p.mapel||"Paket")} Kelas ${esc(p.kelas||"")}</h3><button class="btn ghost icon" data-act="closeModal">✕</button></div><div class="modal-b">
  <div class="stats"><div class="stat"><small>ATP</small><b>${p.atp.length} TP</b><span>${sum(p.atp.map(r=>r.jp))} JP</span></div><div class="stat ${stepStatus("prota").done?"good":"warn"}"><small>Prota</small><b style="font-size:17px">${esc(stepStatus("prota").txt)}</b></div><div class="stat ${pm[1]}"><small>Promes</small><b style="font-size:17px">${pm[0]}</b></div><div class="stat teal"><small>Kalender efektif</small><b>${a.pert+b.pert} pert.</b><span>${a.jp+b.jp} JP</span></div></div>
  <p class="mini">Klik sel mana pun untuk langsung membuka langkah & TP terkait.</p>
  ${p.atp.length?`<div class="tbl-w"><table class="tb mx"><thead><tr><th>Tujuan Pembelajaran</th><th>8. KKTP</th><th>9. Modul Ajar</th><th>10. LKPD</th><th>11. Asesmen</th></tr></thead><tbody>${rows}</tbody></table></div>`:`<div class="empty"><b>Belum ada TP</b>Susun ATP terlebih dahulu.</div>`}
  <h4 style="margin:18px 0 8px">Status semua langkah</h4><div class="chips">${STEPS.map(s=>{ const x=stepStatus(s.id); return `<span class="chip ${x.done?"on":""}" data-act="mxGo" data-arg="${s.id}:" style="cursor:pointer">${x.done?"✓":s.n} ${s.t} · <span class="mini">${esc(x.txt)}</span></span>`; }).join("")}</div>
  </div>`); };
A.mxGo = arg => { const [step,id]=arg.split(":"); const p=P(); if(id){ if(step==="kktp") UI.kktpSel=[id]; if(step==="asesmen") UI.asesSel=[id]; if(step==="modul") p.modul.cfg.tp=id; if(step==="lkpd") p.lkpd.cfg.tp=id; } closeModal(); A.go(step); };

/* ---------- Panduan, Acuan, Pengaturan ---------- */
A.showGuide = () => openModal(`<div class="modal-h"><h3>Panduan Singkat</h3><button class="btn ghost icon" data-act="closeModal">✕</button></div><div class="modal-b">
  <div class="note good"><span>✓</span><div class="grow">${window.CLOUD&&CLOUD.on?`<b>Tersimpan otomatis di akun Anda.</b> Setiap perubahan disimpan ke server AutoAjar dan dimuat lagi saat tools dibuka, juga dari perangkat lain. Berkas .json hanya untuk cadangan manual.`:`<b>Bebas lanjut tanpa simpan.</b> Pekerjaan tersimpan otomatis di browser ini (bila diizinkan). Namun <b>wajib klik 💾 Simpan .json</b> sebelum menutup browser atau pindah perangkat — buka lagi lewat <b>Berkas → Buka berkas data</b>.`}</div></div>
  <ol style="padding-left:20px;line-height:1.7">
  <li><b>Fondasi (1–3):</b> isi profil, buat paket mapel per kelas beserta hari & JP, lalu atur kalender & libur. Hari efektif dihitung otomatis.</li>
  <li><b>Perencanaan (4–7):</b> tempel CP resmi → pecah per elemen → turunkan jadi ATP dengan AI → Prota & Promes dihitung kode dan disebar ke tanggal nyata.</li>
  <li><b>Pembelajaran (8–10):</b> buat rubrik KKTP, modul ajar Deep Learning (5 klik bertahap), dan LKPD opsional.</li>
  <li><b>Asesmen (11–12):</b> rencana asesmen dan analisis butir soal dari jawaban murid (statistik lengkap).</li><li><b>Administrasi Kelas (13–14):</b> daftar murid & absensi harian dengan rekap bulanan/semester, lalu jurnal mengajar yang otomatis mengambil data kehadiran.</li></ol>
  <h4>Tips</h4><ul style="padding-left:20px;line-height:1.7"><li>Bar bawah: <b>Salin untuk Word</b>, <b>Unduh Word</b> (.doc) per langkah, dan navigasi. Pintasan keyboard: <span class="kbd">Alt</span> + <span class="kbd">←/→</span>.</li><li><b>Beranda</b> (klik logo) menampilkan progres, peringatan, jadwal hari ini, dan <b>langkah berikutnya</b>.</li><li><b>📦 Paket Siap Supervisi</b> (menu Berkas/Beranda) menggabungkan sampul, lembar pengesahan, daftar isi, dan dokumen terpilih dalam satu file Word, lengkap dengan checklist kelengkapan. Tombol <b>🖨 Cetak/PDF</b> mencetak dokumen langkah aktif dalam ukuran A4.</li><li>Bila unduhan file diblokir, pakai <b>Berkas → Salin data sebagai teks</b> sebagai cadangan, lalu <b>Tempel data</b> untuk memulihkan.</li><li>Kelas paralel: isi Rombel dengan koma (mis. <span class="kbd">7A, 7B, 7C</span>). Perangkatnya sama, absensi & jurnal dipisah per rombel.</li><li><b>Progres</b> menampilkan matriks TP × dokumen; klik sel untuk langsung membuka bagiannya.</li><li>Langkah bertanda <span class="tag ai">✦ Dibantu AI</span> memakai Gemini dengan API key Google AI Studio milik Anda sendiri (gratis dengan batas kuota; atur di ⚙ Pengaturan AI). Hasil AI adalah draf — selalu tinjau sebelum dipakai.</li><li>Langkah bertanda <span class="tag code">⚙ kode pasti</span> dihitung algoritma, hasilnya konsisten.</li></ul>
  </div>`);
A.showLaw = () => openModal(`<div class="modal-h"><h3>Acuan Hukum & Rujukan</h3><button class="btn ghost icon" data-act="closeModal">✕</button></div><div class="modal-b">
  <ol style="padding-left:20px;line-height:1.75">
  <li>Undang-Undang No. 20 Tahun 2003 tentang Sistem Pendidikan Nasional.</li>
  <li>Permendikbudristek No. 12 Tahun 2024 tentang Kurikulum pada PAUD, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah, <b>sebagaimana diubah dengan Permendikdasmen No. 13 Tahun 2025</b> (menambahkan pendekatan pembelajaran mendalam; tidak mengganti nama kurikulum).</li>
  <li>Permendikdasmen No. 10 Tahun 2025 tentang Standar Kompetensi Lulusan — 8 Dimensi Profil Lulusan.</li>
  <li>Permendikdasmen No. 12 Tahun 2025 tentang Standar Isi (menggantikan Permendikbudristek No. 8 Tahun 2024).</li>
  <li>Keputusan Kepala BSKAP No. 046/H/KR/2025 tentang Capaian Pembelajaran pada PAUD, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah (menggantikan Keputusan No. 032/H/KR/2024).</li>
  <li>Permendikdasmen No. 1 Tahun 2026 tentang Standar Proses (mencabut Permendikbudristek No. 16 Tahun 2022) — dokumen perencanaan pembelajaran paling sedikit memuat tujuan pembelajaran, langkah pembelajaran, dan penilaian/asesmen pembelajaran.</li>
  <li>Permendikbudristek No. 21 Tahun 2022 tentang Standar Penilaian Pendidikan.</li>
  <li>Keputusan Kepala BKPDM No. 020 Tahun 2026 tentang Perubahan atas Keputusan Kepala BSKAP No. 046/H/KR/2025 — perubahan terbatas, khusus CP mata pelajaran Pendidikan Agama dan Budi Pekerti.</li>
  ${isMad()?`<li><b>Madrasah:</b> KMA No. 1503 Tahun 2025 tentang perubahan atas KMA No. 450 Tahun 2024 (Pedoman Implementasi Kurikulum pada RA, MI, MTs, MA, dan MAK).</li><li><b>Madrasah:</b> Keputusan Dirjen Pendidikan Islam No. 9941 Tahun 2025 tentang Capaian Pembelajaran PAI dan Bahasa Arab pada Madrasah.</li><li><b>Madrasah:</b> Keputusan Dirjen Pendidikan Islam No. 6077 Tahun 2025 tentang Panduan Kurikulum Berbasis Cinta (Panca Cinta).</li>`:""}
  ${typeof lawExtra==="function"?lawExtra():""}<li>Panduan Pembelajaran dan Asesmen serta naskah akademik Pembelajaran Mendalam dari Kemendikdasmen.</li></ol>
  <div class="note warn"><span>⚠</span><div class="grow">Daftar ini disusun per November 2026. Regulasi dapat berubah — cocokkan dengan dokumen resmi terbaru di laman Kemendikdasmen / JDIH sebelum dokumen ditandatangani.</div></div></div>`);
A.showSettings = () => openModal(`<div class="modal-h"><h3>Pengaturan AI</h3><button class="btn ghost icon" data-act="closeModal">✕</button></div><div class="modal-b">
  <p class="mini" style="margin-top:0">Aplikasi memakai AI bawaan Gemini Canvas — tanpa API key. Bila Canvas memakai model lain, isi ID model di bawah (kosongkan untuk otomatis).</p>
  ${field("ID model Gemini", `<input class="in" id="aiModel" value="${esc(S.ai.model)}" placeholder="${AI_MODELS[0]}">`, `Urutan otomatis: ${AI_MODELS.join(" → ")}`)}
  <div class="row" style="margin-top:14px"><button class="btn pri" data-act="saveAI">Simpan</button><button class="btn" data-act="testAI">Uji koneksi AI</button><span id="aiRes" class="mini"></span></div>
  <hr style="border:0;border-top:1px solid var(--line-2);margin:18px 0"><button class="btn danger sm" data-act="clearLocal">Hapus simpanan otomatis di browser ini</button></div>`,"sm");
A.saveAI = () => { S.ai.model=$("#aiModel").value.trim(); saveLocal(); toast("Pengaturan AI disimpan","good"); closeModal(); };
A.testAI = async () => { S.ai.model=$("#aiModel").value.trim(); try{ const r=await callAI('Balas dengan JSON {"ok":true,"pesan":"halo guru"}',"Menguji koneksi AI…"); $("#aiRes").textContent = r&&r.ok? `✓ Terhubung (model: ${S.ai.model})` : "Respons tidak sesuai"; }catch(e){ $("#aiRes").textContent="✕ Gagal: "+e.message; } };
A.clearLocal = () => { try{ localStorage.removeItem(STORE_KEY); }catch(e){} toast("Simpanan browser dihapus (data di layar tetap ada)"); };

/* ---------- Data contoh ---------- */
A.loadSample = async () => { closeDD(); if(S.paket.some(p=>p.atp.length) && !await ask("Muat data contoh?","Data saat ini akan diganti dengan contoh IPAS Kelas 5. Simpan .json dulu bila masih diperlukan.","Muat contoh")) return;
  S=defState();
  Object.assign(S.profil,{sekolah:"SD Negeri 1 Nusantara",jenjang:"SD",kota:"Kabupaten Sleman",tahun:"2026/2027",guru:"Budi Santoso, S.Pd.",nip:"198705122010011003",kepsek:"Dra. Sri Lestari, M.Pd.",nipKepsek:"197003151995122001",tglTtd:"2026-07-13"});
  S.kalender.libur=[
    {mulai:"2026-07-13",sampai:"2026-07-15",ket:"Masa Pengenalan Lingkungan Sekolah (MPLS)",jenis:"Kegiatan Sekolah",tiadakan:true},
    {mulai:"2026-08-17",sampai:"2026-08-17",ket:"Hari Kemerdekaan RI",jenis:"Libur Nasional",tiadakan:true},
    {mulai:"2026-09-21",sampai:"2026-09-25",ket:"Asesmen Sumatif Tengah Semester Ganjil",jenis:"Asesmen/Ujian",tiadakan:true},
    {mulai:"2026-11-30",sampai:"2026-12-11",ket:"Asesmen Sumatif Akhir Semester Ganjil",jenis:"Asesmen/Ujian",tiadakan:true},
    {mulai:"2026-12-14",sampai:"2026-12-18",ket:"Class meeting & pembagian rapor",jenis:"Kegiatan Sekolah",tiadakan:true},
    {mulai:"2027-03-15",sampai:"2027-03-19",ket:"Asesmen Sumatif Tengah Semester Genap",jenis:"Asesmen/Ujian",tiadakan:true},
    {mulai:"2027-06-01",sampai:"2027-06-01",ket:"Hari Lahir Pancasila",jenis:"Libur Nasional",tiadakan:true},
    {mulai:"2027-06-07",sampai:"2027-06-18",ket:"Asesmen Sumatif Akhir Tahun & rapor",jenis:"Asesmen/Ujian",tiadakan:true}];
  const p=newPaket({kelas:"5",mapel:"IPAS",rombel:"5A",semester:"Ganjil",dpl:[DPL[2],DPL[4],DPL[7]]});
  p.hari.Selasa=3; p.hari.Kamis=2;
  p.cp.teks="Pemahaman IPAS (Sains dan Sosial)\nContoh ringkas (bukan teks resmi): murid memahami sistem organ tubuh manusia, energi dan perubahannya, kelistrikan dan kemagnetan, ekosistem, tata surya, serta keragaman sosial-budaya dan sejarah perjuangan bangsa di Indonesia.\n\nKeterampilan Proses\nContoh ringkas (bukan teks resmi): murid mengamati, mempertanyakan dan memprediksi, merencanakan dan melakukan penyelidikan, memproses dan menganalisis data, mengevaluasi dan merefleksi, serta mengomunikasikan hasil.";
  p.cp.elemen=[{nama:"Pemahaman IPAS (Sains dan Sosial)",teks:"Contoh ringkas (bukan teks resmi): murid memahami sistem organ tubuh manusia, energi dan perubahannya, kelistrikan dan kemagnetan, ekosistem, tata surya, serta keragaman sosial-budaya dan sejarah perjuangan bangsa di Indonesia.",jp:""},{nama:"Keterampilan Proses",teks:"Contoh ringkas (bukan teks resmi): murid mengamati, mempertanyakan, memprediksi, menyelidiki, menganalisis data, mengevaluasi, dan mengomunikasikan hasil.",jp:""}];
  const E=p.cp.elemen[0].nama;
  [["Sistem Organ Tubuh Manusia","Menganalisis keterkaitan sistem pernapasan, pencernaan, dan peredaran darah dalam menjaga kesehatan tubuh melalui pengamatan model dan media visual secara kolaboratif.","Ganjil",24],
   ["Energi dan Perubahannya","Mengidentifikasi bentuk-bentuk energi serta melakukan percobaan sederhana untuk membuktikan transformasi energi dalam kehidupan sehari-hari.","Ganjil",18],
   ["Listrik dan Magnet","Merancang rangkaian listrik sederhana dan mendemonstrasikan prinsip kerja magnet serta pemanfaatannya dalam teknologi.","Ganjil",20],
   ["Perjuangan Bangsa Indonesia","Menceritakan kronologi perjuangan bangsa Indonesia hingga proklamasi kemerdekaan dan meneladani nilai kepahlawanan dalam kehidupan saat ini.","Ganjil",22],
   ["Ekosistem dan Keseimbangan Alam","Menganalisis interaksi komponen ekosistem serta dampak aktivitas manusia terhadap keseimbangan lingkungan melalui studi kasus di sekitar sekolah.","Genap",22],
   ["Pelestarian Lingkungan","Merumuskan solusi kreatif untuk menjaga kelestarian lingkungan sekitar sekolah atau rumah sebagai wujud tanggung jawab.","Genap",18],
   ["Sistem Tata Surya","Menjelaskan karakteristik anggota tata surya dan memodelkan pergerakan planet mengelilingi matahari.","Genap",20],
   ["Geografis dan Sosial Budaya Indonesia","Menjelaskan letak geografis Indonesia dan pengaruhnya terhadap keragaman sosial, budaya, serta ekonomi masyarakat.","Genap",22]
  ].forEach(([m,t,s,j],i)=>p.atp.push({id:uid(),elemen:i===5?p.cp.elemen[1].nama:E,materi:m,tp:t,semester:s,jp:j}));
  S.paket=[p]; S.aktif=p.id;
  const kd=KD(p); ["Adi Pratama|L","Aisyah Putri|P","Bagas Saputra|L","Bunga Lestari|P","Citra Ayu Lestari|P","Dimas Aditya|L","Dewi Anggraini|P","Fajar Nugroho|L","Fitri Handayani|P","Galih Ramadhan|L","Hana Salsabila|P","Ilham Maulana|L","Indah Permata Sari|P","Joko Susilo|L","Kirana Wulandari|P","Lukman Hakim|L","Maya Sari|P","Nanda Prasetyo|L","Nur Aini|P","Rizky Firmansyah|L","Salma Azzahra|P","Taufik Hidayat|L","Wulan Oktaviani|P","Yoga Pratama|L"].forEach((x,i)=>{ const [nama,jk]=x.split("|"); kd.murid.push({id:uid(),nis:String(2526001+i),nama,jk}); });
  balanceJP(p); p.promes=buildPromes(p); p.modul.cfg.tp=p.atp[0].id; p.modul.cfg.menit=35;
  p.analisis.nPG=10; p.analisis.nUr=3;
  { const td=today(); const rs=()=>{ const r=Math.random(); return r<0.94?"H":r<0.97?"S":r<0.99?"I":"A"; }; absDates(p,"Ganjil").filter(d=>d<td).forEach(d=>{ const rec={}; kd.murid.forEach((m,i)=>{ const s= i===13 ? (Math.random()<0.75?"H":"A") : rs(); if(s!=="H") rec[m.id]=s; }); kd.absen[d]=rec; }); } S.step="beranda"; dirty=true; saveLocal(); render();
  toast("Data contoh dimuat. Teks CP contoh bukan teks resmi — ganti dengan CP dari BSKAP.","good"); };

/* ---------- Event delegasi ---------- */
document.addEventListener("click", e=>{
  if(!e.target.closest(".dd")) closeDD();
  const el=e.target.closest("[data-act]"); if(!el) return;
  if(el.tagName==="INPUT" && el.type==="checkbox") return; // ditangani di 'change'
  const fn=A[el.dataset.act]; if(fn){ e.preventDefault(); fn(el.dataset.arg, el, e); }
});
document.addEventListener("input", e=>{ const el=e.target; if(el.dataset && el.dataset.b!==undefined && el.type!=="checkbox"){ setPath(el.dataset.b, el.dataset.num!==undefined ? (el.value===""?"":num(el.value)) : el.value); touch(); } });
document.addEventListener("change", e=>{ const el=e.target;
  if(el.id==="pktSel"){ A.setPaket(el.value); return; }
  if(el.dataset.b!==undefined){ setPath(el.dataset.b, el.type==="checkbox"? el.checked : el.dataset.num!==undefined ? (el.value===""?"":num(el.value)) : el.value); touch(); if(el.dataset.rr!==undefined||el.dataset.rrBlur!==undefined) render(); }
  if(el.dataset.actChange && A[el.dataset.actChange]) A[el.dataset.actChange](el.value, el);
  if(el.type==="checkbox" && el.dataset.act && A[el.dataset.act]) A[el.dataset.act](el.dataset.arg, el, e);
});
document.addEventListener("keydown", e=>{ if(e.key==="Escape") closeModal(); if(e.altKey && (e.key==="ArrowRight"||e.key==="ArrowLeft")){ const i=STEPS.findIndex(s=>s.id===S.step); const n=STEPS[i+(e.key==="ArrowRight"?1:-1)]; if(n){ e.preventDefault(); A.go(n.id); } } });
$("#ov").addEventListener("click", e=>{ if(e.target.id==="ov") closeModal(); });
window.addEventListener("beforeunload", e=>{ if(dirty && !(window.CLOUD && CLOUD.on && !CLOUD.pend)){ e.preventDefault(); e.returnValue=""; } });

/* ---------- Mulai ---------- */
loadLocal(); ensurePaket(); render();
if(!S.paket.some(p=>p.mapel)) setTimeout(()=>toast("Selamat datang! Coba Berkas → Muat data contoh untuk melihat alur lengkap."),600);

/* ===================== MODE MALAM ===================== */
function themeNow(){ return (S && S.tema) || (()=>{ try{ return localStorage.getItem("autoajar-theme"); }catch(e){ return ""; } })() || "light"; }
function applyTheme(){ const t=themeNow(); const h=document.documentElement; if((h.dataset.theme||"light")!==t){ if(t==="dark") h.dataset.theme="dark"; else delete h.dataset.theme; }
  const b=document.querySelector(".theme-btn"); if(b) b.title=t==="dark"?"Ganti ke mode terang":"Ganti ke mode malam"; }
A.toggleTheme = () => {
  const t=themeNow()==="dark"?"light":"dark"; S.tema=t; try{ localStorage.setItem("autoajar-theme",t); }catch(e){}
  const h=document.documentElement; h.classList.add("theme-anim"); applyTheme(); setTimeout(()=>h.classList.remove("theme-anim"),350);
  touch(); toast(t==="dark"?"Mode malam aktif 🌙":"Mode terang aktif ☀️","good");
};
{ const _render=render; render=function(...a){ applyTheme(); return _render.apply(this,a); }; }
applyTheme();

/* ===================== VERSI & CATATAN PEMBARUAN ===================== */
function verBadge(){ const v=$("#appVer"); if(!v) return; let seen=""; try{ seen=localStorage.getItem("autoajar-ver-seen")||""; }catch(e){}
  v.textContent="v"+APP_VER; v.classList.toggle("new", seen!==APP_VER); v.title=seen!==APP_VER?"Ada pembaruan — klik untuk melihat":"Lihat yang baru"; }
A.showChanges = () => {
  try{ localStorage.setItem("autoajar-ver-seen",APP_VER); }catch(e){} verBadge();
  openModal(`<div class="modal-h"><h3>Yang baru di AutoAjar</h3><button class="btn ghost icon" data-act="closeModal">✕</button></div><div class="modal-b">
    ${APP_CHANGES.map(([v,t],i)=>`<div style="display:flex;gap:12px;padding:10px 0;${i?"border-top:1px solid var(--line-2)":""}"><span class="badge ${i?"mute":"info"}" style="flex:none;height:fit-content">v${v}</span><div>${esc(t)}</div></div>`).join("")}
    <p class="mini" style="margin-top:12px">Versi yang sedang dipakai: <b>v${APP_VER}</b>. Data Anda tetap tersimpan di server saat AutoAjar diperbarui.</p></div>`);
};
verBadge();
