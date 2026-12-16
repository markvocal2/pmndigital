// หน้าต่าง "ถาม PMN": คุยกับผู้ช่วย AI เก็บความต้องการ แล้วถามชื่อ อีเมล เบอร์ เพื่อส่งให้ฝ่ายขาย   โหลดก่อนสคริปต์ของดีไซน์ ซึ่งเรียก pmnChat() พร้อมส่วนต่าง ๆ ของหน้าต่าง
// ชื่อ อีเมล และเบอร์โทรไม่ถูกส่งไปที่ AI ส่งไปกับเรื่องถึงฝ่ายขายเท่านั้น (POST /api/public/leads)
window.pmnChat = ({ askp, ask, log, list, say, box, team, faq, still }) => {
  const KEY = 'pmn-chat', API = '/api/public/chat', THAI = /[฀-๿]/;
  let s = { turns: [], step: 'talk', need: '', service: '', info: {} }, busy = false, ai = '', left = [...faq];
  try { const o = JSON.parse(sessionStorage.getItem(KEY)); if (o?.turns?.length) s = o; } catch {}
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k); return e; };
  const down = () => say.scrollTo({ top: say.scrollHeight, behavior: still ? 'auto' : 'smooth' });
  // ลูกค้าที่พิมพ์ภาษาอังกฤษได้ข้อความของระบบเป็นอังกฤษ
  const T = (th, en) => { const mine = s.turns.filter(t => t.me && !t.x); return mine.length && !mine.some(t => THAI.test(t.t)) ? en : th; };

  /* ฟองข้อความ: เบอร์โทรและอีเมลในคำตอบกดได้ */
  // คำที่เบราว์เซอร์ชอบตัดกลางคำ
  const whole = t => t.split(/(สต[็๊]อกสินค้า|สต[็๊]อก|เรียลไทม์|ซอฟต์แวร์|เวิร์กโฟลว์|ฟีเจอร์|แพ็กเกจ|สเปรดชีต|แดชบอร์ด|บาร์โค้ด|ออนไลน์|\d+–\d+)/).map((x, i) => i % 2 ? el('span', 'nb', x) : x);
  const rich = t => t.split(/(0\d{1,2}-\d{3}-\d{3,4}|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/).flatMap((x, i) => { if (i % 2 === 0) return whole(x); const a = el('a', '', x); a.href = x.includes('@') ? 'mailto:' + x : 'tel:' + x.replace(/-/g, ''); return a; });
  const paint = (me, t) => { const p = el('p', me ? 'me' : 'bot'); p.append(...(me ? whole(t) : t.split('\n').flatMap((l, i) => [...(i ? [el('br')] : []), ...rich(l)]))); log.append(p); return p; };
  // x = ขั้นข้อมูลติดต่อ ไม่ส่งให้ AI
  const add = (me, t, x) => { askp.classList.add('is-talk'); s.turns.push({ me: me ? 1 : 0, t, ...(x ? { x: 1 } : {}) }); save(); const p = paint(me, t); down(); return p; };
  const bot = (th, en) => add(0, T(th, en), 1);

  /* ปุ่มใต้บทสนทนา */
  const buttons = rows => { list.textContent = ''; rows.forEach(([label, fn]) => { const b = el('button', '', el('span', '', ...(typeof label === 'string' ? [label] : [...label.childNodes].map(n => n.cloneNode(true))))); b.type = 'button'; b.insertAdjacentHTML('beforeend', '<svg class="ic" aria-hidden="true"><use href="#chev"/></svg>'); b.onclick = () => { if (!busy) { fn(); say.focus({ preventScroll: true }); } }; list.append(el('li', '', b)); }); down(); };
  const field = { name: ['ชื่อ-นามสกุล', 'Full name', 'text', 'name'], email: ['name@company.co.th', 'name@company.com', 'email', 'email'], phone: ['08x-xxx-xxxx', 'Phone number', 'tel', 'tel'] };
  const draw = () => {
    save();
    const f = field[s.step]; box.placeholder = f ? T(f[0], f[1]) : T('พิมพ์ข้อความ', 'Type a message'); box.inputMode = f ? f[2] : 'text'; box.autocomplete = f ? f[3] : 'off'; box.maxLength = 500;
    if (s.step === 'offer') return buttons([[T('ให้ฝ่ายขายติดต่อกลับ', 'Yes, please contact me'), () => { add(1, T('ให้ฝ่ายขายติดต่อกลับ', 'Yes, please contact me')); collect(); }], [T('ยังไม่ต้อง ขอคุยต่อ', 'Not yet'), () => { add(1, T('ยังไม่ต้อง ขอคุยต่อ', 'Not yet')); s.step = 'talk'; add(0, T('ได้เลยค่ะ มีเรื่องไหนอยากถามเพิ่ม พิมพ์ได้เลยนะคะ', 'No problem. Feel free to ask anything else.')); draw(); }]]);
    if (s.step === 'check') return buttons([[T('ส่งให้ฝ่ายขาย', 'Send to sales'), send], [T('แก้ข้อมูลติดต่อ', 'Edit my contact details'), () => { s.info = {}; next(); }], [T('ยกเลิก', 'Cancel'), cancel]]);
    if (s.step !== 'talk') return buttons([[T('ยกเลิก', 'Cancel'), cancel]]);
    if (s.turns.some(t => t.me && !t.q)) return buttons([]);   // คุยกันเองแล้ว ไม่ต้องมีหัวข้อแนะนำ
    buttons([...left.map(q => [q.q, () => { left = left.filter(x => x !== q); add(1, q.q.textContent.trim()); s.turns.at(-1).q = 1; wait(() => { add(0, q.a.textContent.trim().replace(/\s+/g, ' ')); draw(); }); }]),
      [T('คุยกับทีมงาน', 'Talk to the team'), () => { add(1, 'คุยกับทีมงาน'); wait(() => { log.append(el('p', 'bot', ...team('คุยกับทีมงานได้โดยตรง').childNodes)); offer(); }); }]]);
  };

  /* รอคำตอบ */
  const hold = on => { busy = on; list.style.visibility = on ? 'hidden' : ''; };
  const dots = () => { const d = el('p', 'bot dots', el('i'), el('i'), el('i')); log.append(d); down(); return d; };
  const wait = fn => { const d = dots(); hold(true); setTimeout(() => { d.remove(); hold(false); fn(); }, still ? 0 : 600); };

  const offer = () => { s.step = 'offer'; add(0, T('ต้องการให้ฝ่ายขายติดต่อกลับไหมคะ', 'Would you like our sales team to contact you?')); draw(); };
  const noAnswer = () => { if (!s.need) s.need = s.turns.filter(t => t.me && !t.x && !t.q).map(t => t.t).join(' / ').slice(0, 900); s.step = 'offer'; add(0, T('ตอนนี้ผู้ช่วยยังตอบเรื่องนี้ไม่ได้ ต้องการให้ฝ่ายขายติดต่อกลับไหมคะ', 'I cannot answer this right now. Would you like our sales team to contact you?')); draw(); };

  // ถาม AI แล้วทำตามขั้นที่ตอบกลับมา   then = งานที่ค้างอยู่ (ถามแทรกระหว่างกรอกข้อมูลติดต่อ)
  // gave = ลูกค้าพิมพ์อีเมลหรือเบอร์มาเองระหว่างคุย: ต้องไปขั้นเก็บข้อมูลเสมอ ไม่ว่า AI จะตอบอะไร
  const talk = async (then, gave) => {
    const d = dots(); hold(true);
    const slow = setTimeout(() => { if (ai !== 'ready') { d.className = 'bot'; d.textContent = T('กำลังเรียกผู้ช่วย รอสักครู่นะคะ ครั้งแรกอาจใช้เวลาราวหนึ่งนาที', 'Waking the assistant. The first answer can take about a minute.'); down(); } }, 5000);
    let a = null, code = 0;
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: s.turns.filter(t => !t.x).slice(-30).map(t => ({ role: t.me ? 'user' : 'assistant', content: t.t.replace(MAIL, '(อีเมล)').replace(PHONE, '(เบอร์โทร)').slice(0, 1200) })) }) });
      code = r.status; if (r.ok) { a = await r.json(); ai = 'ready'; }
    } catch {}
    clearTimeout(slow); d.remove(); hold(false);
    if (code === 429) { bot('ส่งถี่เกินไปค่ะ รอสักครู่แล้วลองใหม่นะคะ', 'Too many messages. Please wait a moment and try again.'); return draw(); }
    if (!a && !gave) return then ? then() : noAnswer();
    if (a?.need) s.need = a.need; if (a?.service && a.service !== 'ยังไม่แน่ใจ') s.service = a.service;
    if (then) { add(0, a.reply); return then(); }
    if (gave) { s.need ||= gave; if (a && ASK.test(gave)) add(0, a.reply); return collect(); }
    if (a.step === 'yes') return collect();
    s.step = a.step; add(0, a.reply); draw();
  };

  /* ข้อมูลติดต่อ: ถามทีละอย่าง พิมพ์มารวมกันก็ได้ */
  const collect = () => { if (!s.need) { s.step = 'need'; bot('ได้เลยค่ะ อยากให้ฝ่ายขายช่วยเรื่องอะไรคะ พิมพ์สั้น ๆ ได้เลย', 'Sure. What would you like our sales team to help with?'); return draw(); } next(true); };
  const next = first => {
    const i = s.info, hi = first ? T('ได้เลยค่ะ ', 'Sure. ') : '';
    s.step = !i.name ? 'name' : !i.email ? 'email' : !i.phone ? 'phone' : 'check';
    if (s.step === 'name') bot(hi + 'ขอชื่อ-นามสกุลสำหรับติดต่อกลับค่ะ', hi + 'May I have your full name?');
    if (s.step === 'email') bot(hi + 'ขออีเมลด้วยค่ะ', hi + 'Your email address, please.');
    if (s.step === 'phone') bot(hi + 'ขอเบอร์โทรที่ติดต่อได้ค่ะ', hi + 'And a phone number we can reach you on.');
    if (s.step === 'check') card();
    draw();
  };
  const cancel = () => { s.step = 'talk'; s.info = {}; bot('ยกเลิกแล้วค่ะ ยังไม่มีข้อมูลส่งออกไป มีเรื่องไหนอยากถามต่อ พิมพ์ได้เลยนะคะ', 'Cancelled. Nothing was sent. Feel free to keep asking.'); draw(); };
  const card = () => { log.querySelectorAll('.sum').forEach(x => x.remove()); askp.classList.add('is-talk'); const row = (h, v) => el('span', 'sum__r', el('small', '', h), el('span', '', ...whole(v)));
    log.append(el('p', 'bot sum', T('ตรวจก่อนส่งนะคะ', 'Please check before sending.'), row(T('ความต้องการ', 'What you need'), s.need), row(T('ชื่อ', 'Name'), s.info.name), row(T('อีเมล', 'Email'), s.info.email), row(T('เบอร์โทร', 'Phone'), s.info.phone), el('small', '', T('ใช้เพื่อให้ฝ่ายขายติดต่อกลับเท่านั้น', 'Used only so that our sales team can contact you.')))); down(); };

  const MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/i, TEL = /\+?\d(?:[\s().-]{0,2}\d){8,14}/;
  // ระหว่างคุยใช้แบบเข้ม: ยอดเงินหรือจำนวนที่ยาวไม่ใช่เบอร์โทร
  const PHONE = /(?<![\d.,])(?:\+|0|66)\d?(?:[\s().-]{0,2}\d){8,13}(?![\d,])/, WORK = /อยาก|ต้องการ|สนใจ|ระบบ|ช่วย|ติดต่อ|โทร|ราคา|งบ|ทำ|ใช้|มี|ให้|ปัญหา|\d|\b(?:we|need|want|please|call|contact|system|have|looking)\b/i;
  const absorb = (t, tel = TEL) => { const i = s.info; let got = false;
    const m = t.match(MAIL); if (m) { i.email = m[0]; t = t.replace(m[0], ' '); got = true; }
    const p = t.match(tel); if (p) { i.phone = p[0].trim(); t = t.replace(p[0], ' '); got = true; }
    const name = t.replace(/(^|[\s,/])(?:อีเมล์?|เมล|e-?mail|เบอร์(?:โทร)?(?:ศัพท์)?|โทร(?:ศัพท์)?|tel|phone|และ|คือ|ค่ะ|ครับ|คะ)(?=$|[\s:,/])/gi, ' ').replace(/^[\s,:/]*(?:(?:ผม|ดิฉัน|หนู)?\s*ชื่อ(?:-?\s*(?:นาม)?สกุล)?|my name is|i am|i'm|name)[\s:]*/i, '').replace(/[,;:/]+/g, ' ').replace(/\s+/g, ' ').trim();
    return { got, name }; };
  const ASK = /\?|ไหม|มั้ย|หรือเปล่า|หรือยัง|อะไร|ยังไง|อย่างไร|ทำไม|เท่าไ|เมื่อไ|ขอถาม|\b(?:why|what|how|when|who)\b/i;
  const details = t => {
    if (/^(?:ยกเลิก|ไม่เอา|ไม่ต้อง|ไม่ส่ง|cancel|no)/i.test(t)) { add(1, t, 1); return cancel(); }
    if (s.step === 'need') { add(1, t); s.need = t; return next(); }
    if (s.step === 'check') { if (/^(?:ส่ง|ใช่|ถูก|ตกลง|โอเค|ok|yes|send)/i.test(t)) { add(1, t, 1); return send(); }
      add(1, t, 1); if (!absorb(t).got) s.need = `${s.need} / ${t}`.slice(0, 1200); save(); card(); return draw(); }
    const { got, name } = MAIL.test(t) || TEL.test(t) || !ASK.test(t) ? (add(1, t, 1), absorb(t)) : {};
    if (name === undefined) { add(1, t); return talk(() => next()); }   // ถามแทรก: ตอบก่อนแล้วกลับมาถามต่อ
    if (s.step === 'name' && /[\p{L}\p{M}]{2}/u.test(name) && name.length <= 100) {
      if (s.half) { s.info.name = s.half.split(' ').some(w => name.startsWith(w)) ? name : `${s.half} ${name}`; delete s.half; }
      else if (!/\s/.test(name)) { s.half = name; save(); if (!got) { bot('ขอนามสกุลด้วยค่ะ', 'And your last name?'); return draw(); } s.info.name = name; delete s.half; }
      else s.info.name = name;
    } else if (s.step === 'email' && !s.info.email) { bot('อีเมลยังไม่ครบค่ะ ลองพิมพ์อีกครั้ง เช่น name@company.co.th', 'That email looks incomplete. Please type it again.'); return draw(); }
    else if (s.step === 'phone' && !s.info.phone) { bot('เบอร์โทรต้องมีตัวเลขอย่างน้อย 9 หลักค่ะ ลองพิมพ์อีกครั้งนะคะ', 'Please type a phone number with at least 9 digits.'); return draw(); }
    next();
  };

  /* ส่งให้ฝ่ายขาย: ช่องทางเดียวกับฟอร์มติดต่อ */
  const send = async () => {
    if (busy) return; const d = dots(); hold(true);
    const head = `ความต้องการ (สรุปจากแชต)\n${s.need}\n\nบทสนทนา\n`, talked = s.turns.filter(t => !t.x).map(t => `${t.me ? 'ลูกค้า' : 'ผู้ช่วย'}: ${t.t}`).join('\n');
    let r = null; try { r = await fetch('/api/public/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'CONTACT', source: 'chat', ...s.info, name: s.info.name.slice(0, 120), service: s.service || 'ยังไม่แน่ใจ', message: head + talked.slice(-(3900 - head.length)) }) }); } catch {}
    d.remove(); hold(false);
    if (!r?.ok) { log.append(el('p', 'bot', T('ส่งไม่สำเร็จ ข้อมูลยังไม่ถึงฝ่ายขายค่ะ กดส่งอีกครั้ง หรือติดต่อโดยตรงได้เลย ', 'Not sent. Please try again, or contact us directly. '), ...team('').childNodes)); return draw(); }
    log.querySelectorAll('.sum').forEach(x => x.remove()); s.step = 'talk'; s.info = {}; s.need = ''; s.service = '';
    add(0, T('ส่งเรื่องให้ฝ่ายขายแล้วค่ะ ทีมงานจะติดต่อกลับภายใน 24 ชั่วโมง ระหว่างนี้ถามเรื่องอื่นต่อได้เลยนะคะ', 'Sent to our sales team. They will contact you within 24 hours. Feel free to keep asking.')); draw(); dispatchEvent(new CustomEvent('pmn-sent', { detail: askp }));
  };

  askp.querySelector('.askp__f').onsubmit = e => {
    e.preventDefault(); const t = box.value.trim(); if (!t) return box.focus(); if (busy) return; box.value = '';
    if (s.step !== 'talk' && s.step !== 'offer') return details(t);
    const m = t.match(MAIL), p = t.match(PHONE); if (m) s.info.email = m[0]; if (p) s.info.phone = p[0].trim();
    if (m || p) {   // เหลือแค่ชื่อ = ข้อมูลติดต่อล้วน ไม่ส่งให้ AI   มีเรื่องงานด้วย = ให้ AI สรุปก่อน แล้วถามส่วนที่ขาด
      const { name } = absorb(t, PHONE); if (name.length <= 60 && !ASK.test(name) && !WORK.test(name)) { add(1, t, 1); if (/[\p{L}\p{M}]{2}.*\s.*[\p{L}\p{M}]{2}/u.test(name)) s.info.name = name; return collect(); }
      add(1, t); return talk(null, t.replace(MAIL, '').replace(PHONE, '').trim());
    }
    add(1, t);
    if (s.step === 'offer' && /^(?:ใช่|ได้|เอา|ตกลง|สนใจ|ต้องการ|โอเค|ok|okay|yes|sure)(?:เลย|ครับ|ค่ะ|คะ|จ้า|please|[\s.!])*$/i.test(t)) return collect();
    talk();
  };

  /* เปิดหน้าต่าง: ถามสถานะอย่างเดียว   เริ่มพิมพ์: ปลุกโมเดล (กินหน่วยความจำบน DGX มาก ไม่ปลุกให้คนที่แค่เปิดดู) */
  let asked = 0; const note = askp.querySelector('.askp__n');
  const opened = async () => { if (askp.hidden || Date.now() - asked < 60000) return; asked = Date.now(); try { ai = (await (await fetch(API)).json()).state; } catch { ai = 'off'; }
    if (ai !== 'off') note.replaceChildren(...['ผู้ช่วย AI อาจตอบผิดได้', 'ฝ่ายขายยืนยันให้อีกครั้ง'].flatMap(t => [el('span', 'nb', t), ' '])); };
  let woke = 0;
  box.addEventListener('input', () => { if (ai === 'off' || Date.now() - woke < 600000) return; woke = Date.now(); fetch(API + '?wake=1').then(r => r.json()).then(r => { ai = r.state; }).catch(() => {}); });
  new MutationObserver(opened).observe(askp, { attributes: true, attributeFilter: ['hidden'] });

  if (s.turns.length) { askp.classList.add('is-talk'); s.turns.forEach(t => paint(t.me, t.t)); if (s.step === 'check') card(); }
  draw();
};
