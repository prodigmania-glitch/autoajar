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
