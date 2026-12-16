// เสียงของหน้าต่าง "ถาม PMN": ฟังทางไมโครโฟน รู้เองว่าพูดจบ พูดแทรกได้ และเล่นเสียงคำตอบที่ทยอยมา   chat.js โหลดไฟล์นี้เมื่อกดปุ่มไมโครโฟนหรือลำโพงเท่านั้น
// เสียงที่อัดส่งไปถอดเป็นข้อความที่เครื่องของ PMN (POST /api/public/chat/hear) ไม่มีการเก็บไฟล์เสียง
window.pmnVoice = ({ base, v, onHeard, onMode, onLevel, onEnd, langOf }) => {
  const HEAR = '/api/public/chat/hear', FRAME = .03;
  let out = null, next = 0, playing = new Set(), hushed = false;          // ลำโพง
  let mic = null, ears = null, node = null, rate = 0;                     // ไมโครโฟน
  let on = false, thinking = false, typing = false, mode = '', quietSince = 0, gen = 0;
  let floor = .004, ring = [], cap = null, above = [], still = 0, sending = 0, slow = false, carry = '', carried = '';

  /* ---------- พูด ---------- */
  const speaker = () => { out ||= new (window.AudioContext || window.webkitAudioContext)(); if (out.state !== 'running' && !hushed) out.resume().catch(() => {}); return out; };
  const start = buf => { const s = out.createBufferSource(); s.buffer = buf; s.connect(out.destination); next = Math.max(next, out.currentTime + .08); s.start(next); next += buf.duration; playing.add(s); s.onended = () => { playing.delete(s); tick(); }; tick(); };
  // เสียงดิบ 24 kHz 16 บิต ต่อกันเป็นสายเดียว
  const play = b64 => { speaker(); const raw = atob(b64), n = raw.length >> 1, buf = out.createBuffer(1, n, 24000), d = buf.getChannelData(0); for (let i = 0; i < n; i++) { const x = raw.charCodeAt(2 * i) | raw.charCodeAt(2 * i + 1) << 8; d[i] = (x > 32767 ? x - 65536 : x) / 32768; } start(buf); };
  const clips = {};
  const phrase = async key => { const mine = gen, url = `${base}voice/${langOf() === 'th' ? 'th' : 'en'}/${key}.mp3?v=${v}`; speaker();
    try { const buf = await (clips[url] ||= fetch(url).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => out.decodeAudioData(b))); if (mine === gen) start(buf); } catch { delete clips[url]; } tick(); };
  const stop = () => { gen++; playing.forEach(s => { s.onended = null; try { s.stop(); } catch {} }); playing.clear(); next = 0; hushed = false; if (out?.state === 'suspended') out.resume().catch(() => {}); tick(); };

  /* ---------- สถานะที่แสดง ---------- */
  const tick = () => { if (!on) return; const m = cap?.said ? 'hear' : playing.size ? 'speak' : sending || thinking ? 'think' : typing ? 'type' : 'listen'; if (m !== mode) { mode = m; quietSince = performance.now(); onMode(m); } };

  /* ---------- ฟัง ---------- */
  const reset = () => { cap = null; above = []; still = 0; };
  const frame = f => {
    let e = 0; for (const x of f) e += x * x; const r = Math.sqrt(e / f.length), busy = playing.size > 0;
    // เสียงรอบข้าง: ลงเร็ว ขึ้นช้า   ระหว่างที่ผู้ช่วยพูดไม่ปรับ เพราะมีเสียงลำโพงปน
    if (!busy && !cap?.said) floor = Math.min(.03, Math.max(.0008, r < floor ? floor * .8 + r * .2 : floor * 1.012));
    const need = Math.max(floor * 3.2, busy ? .028 : .0065), loud = r > need;
    onLevel(Math.min(1, r * 9));
    ring.push(f); if (ring.length > 24) ring.shift();
    if (!cap?.said) {
      above.push(loud); if (above.length > 12) above.shift();
      const hits = above.filter(Boolean).length;
      if (typing && !busy) return;
      if (hits >= (busy ? 10 : 5)) { cap = { said: true, parts: [...ring], need: need * .55, len: ring.length }; still = 0;
        if (busy) { hushed = true; out.suspend().catch(() => {}); }        // ลูกค้าพูดแทรก: หยุดฟังก่อน ถ้าไม่ใช่คำพูดค่อยเล่นต่อ
        tick(); }
      else if (mode === 'listen' && performance.now() - quietSince > 75000) end('idle');
      return;
    }
    cap.parts.push(f); cap.len++; still = r > Math.max(cap.need, floor * 1.9) ? 0 : still + 1;
    const secs = cap.len * FRAME;
    if (still * FRAME >= (slow ? 1.3 : secs < 1.6 ? .85 : .7) || secs > 24) { const c = cap; reset(); ring = []; hear(c); }
  };
  const wav = async parts => {
    const n = parts.reduce((a, p) => a + p.length, 0), all = new Float32Array(n); let i = 0; for (const p of parts) { all.set(p, i); i += p.length; }
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, o = new O(1, Math.ceil(n * 16000 / rate), 16000), b = o.createBuffer(1, n, rate); b.copyToChannel(all, 0);
    const s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start(); const d = (await o.startRendering()).getChannelData(0);
    const h = new DataView(new ArrayBuffer(44 + d.length * 2)), w = (p, t) => [...t].forEach((c, k) => h.setUint8(p + k, c.charCodeAt(0)));
    w(0, 'RIFF'); h.setUint32(4, 36 + d.length * 2, true); w(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true); h.setUint32(24, 16000, true); h.setUint32(28, 32000, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); w(36, 'data'); h.setUint32(40, d.length * 2, true);
    for (let k = 0; k < d.length; k++) h.setInt16(44 + k * 2, Math.max(-1, Math.min(1, d[k])) * 32767, true);
    return h.buffer;
  };
  const hear = async c => {
    sending++; tick(); let r = null, code = 0;
    try { const x = await fetch(`${HEAR}?hint=${langOf()}`, { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: await wav(c.parts) }); code = x.status; if (x.ok) r = await x.json(); } catch {}
    sending--; if (!on) return;
    if (r?.text) { carry = carry ? `${carry} ${r.text}` : r.text; carried = r.lang; stop(); }
    if (carry && (cap?.said || sending)) return tick();                   // เว้นจังหวะแล้วพูดต่อ: รอให้จบแล้วรวมเป็นเรื่องเดียว
    if (carry) { const t = carry; carry = ''; onHeard(t, carried); }
    else { if (hushed) { hushed = false; out.resume().catch(() => {}); } if (!r) onEnd(code === 429 ? 'many' : 'down', true); }
    tick();
  };
  const WORK = `registerProcessor('pmn-mic',class extends AudioWorkletProcessor{constructor(){super();this.n=Math.round(sampleRate*${FRAME});this.b=new Float32Array(this.n);this.i=0}process(x){const c=x[0][0];if(c)for(const s of c){this.b[this.i++]=s;if(this.i===this.n){this.port.postMessage(this.b.slice());this.i=0}}return true}})`;
  const listen = async () => {
    mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    ears = new (window.AudioContext || window.webkitAudioContext)(); rate = ears.sampleRate; await ears.resume();
    const u = URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' })); try { await ears.audioWorklet.addModule(u); } finally { URL.revokeObjectURL(u); }
    node = new AudioWorkletNode(ears, 'pmn-mic', { numberOfOutputs: 0 }); node.port.onmessage = e => { if (on) frame(e.data); };
    ears.createMediaStreamSource(mic).connect(node); mic.getAudioTracks()[0].onended = () => end('mic');
  };
  const end = why => { if (!on) return; on = false; mode = ''; carry = ''; stop(); reset(); mic?.getTracks().forEach(t => { t.onended = null; t.stop(); }); ears?.close().catch(() => {}); mic = ears = node = null; onEnd(why); };

  return {
    unlock: speaker, play, phrase, stop, end: () => end('user'),
    // เริ่มคุยด้วยเสียง: ต้องเรียกจากการกดปุ่ม   คืนค่า '' หรือเหตุที่เริ่มไม่ได้
    begin: async () => { speaker(); try { await listen(); } catch (e) { mic?.getTracks().forEach(t => t.stop()); mic = null; return e?.name === 'NotAllowedError' ? 'denied' : 'nomic'; } on = true; reset(); ring = []; floor = .004; mode = ''; quietSince = performance.now(); tick(); return ''; },
    patient: x => { slow = x; }, think: x => { thinking = x; tick(); }, typing: x => { typing = x; tick(); },
    get on() { return on; },
  };
};
