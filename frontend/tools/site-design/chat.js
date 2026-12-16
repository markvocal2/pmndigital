// หน้าต่าง "ถาม PMN": คุยกับผู้ช่วย AI เก็บความต้องการ แล้วถามชื่อ อีเมล เบอร์ เพื่อส่งให้ฝ่ายขาย   โหลดก่อนสคริปต์ของดีไซน์ ซึ่งเรียก pmnChat() พร้อมส่วนต่าง ๆ ของหน้าต่าง
// ชื่อ อีเมล และเบอร์โทรไม่ถูกส่งไปที่ AI ส่งไปกับเรื่องถึงฝ่ายขายเท่านั้น (POST /api/public/leads)
const CHAT_SRC = document.currentScript?.src || '';
window.pmnChat = ({ askp, ask, log, list, say, box, team, faq, still }) => {
  const KEY = 'pmn-chat', API = '/api/public/chat', THAI = /[฀-๿]/;
  let s = { turns: [], step: 'talk', need: '', service: '', info: {} }, busy = false, ai = '', left = [...faq];
  try { const o = JSON.parse(sessionStorage.getItem(KEY)); if (o?.turns?.length) s = o; } catch {}
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k); return e; };
  const down = () => say.scrollTo({ top: say.scrollHeight, behavior: still ? 'auto' : 'smooth' });
  // ลูกค้าที่พิมพ์ภาษาอังกฤษได้ข้อความของระบบเป็นอังกฤษ
  const T = (th, en) => { if (s.lang) return s.lang === 'th' ? th : en; const mine = s.turns.filter(t => t.me && !t.x); return mine.length && !mine.some(t => THAI.test(t.t)) ? en : th; };
  let V = null, aloud = false, run = 0, live = null;   // V = เสียง (voice.js)   aloud = อ่านคำตอบออกเสียงแม้พิมพ์ถาม   live = คำตอบที่กำลังพูดอยู่
  const voiced = () => V && (V.on || aloud), phrase = k => { if (voiced()) V.phrase(k); };

  /* ฟองข้อความ: เบอร์โทรและอีเมลในคำตอบกดได้ */
  // คำที่เบราว์เซอร์ชอบตัดกลางคำ
  const whole = t => t.split(/(สต[็๊]อกสินค้า|สต[็๊]อก|เรียลไทม์|ซอฟต์แวร์|เวิร์กโฟลว์|ฟีเจอร์|แพ็กเกจ|สเปรดชีต|แดชบอร์ด|บาร์โค้ด|ออนไลน์|\d+–\d+)/).map((x, i) => i % 2 ? el('span', 'nb', x) : x);
  const rich = t => t.split(/(0\d{1,2}-\d{3}-\d{3,4}|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/).flatMap((x, i) => { if (i % 2 === 0) return whole(x); const a = el('a', '', x); a.href = x.includes('@') ? 'mailto:' + x : 'tel:' + x.replace(/-/g, ''); return a; });
  const paint = (me, t) => { const p = el('p', me ? 'me' : 'bot'); p.append(...(me ? whole(t) : t.split('\n').flatMap((l, i) => [...(i ? [el('br')] : []), ...rich(l)]))); log.append(p); return p; };
  // x = ขั้นข้อมูลติดต่อ ไม่ส่งให้ AI
  const add = (me, t, x) => { askp.classList.add('is-talk'); s.turns.push({ me: me ? 1 : 0, t, ...(x ? { x: 1 } : {}) }); save(); const p = paint(me, t); down(); return p; };
  const bot = (th, en, k) => { const p = add(0, T(th, en), 1); if (k) phrase(k); return p; };

  /* ปุ่มใต้บทสนทนา */
  const buttons = rows => { list.textContent = ''; rows.forEach(([label, fn]) => { const b = el('button', '', el('span', '', ...(typeof label === 'string' ? [label] : [...label.childNodes].map(n => n.cloneNode(true))))); b.type = 'button'; b.insertAdjacentHTML('beforeend', '<svg class="ic" aria-hidden="true"><use href="#chev"/></svg>'); b.onclick = () => { if (V?.on || live) cut(), V.stop(); if (!busy) { fn(); say.focus({ preventScroll: true }); } }; list.append(el('li', '', b)); }); down(); };
  const field = { name: ['ชื่อ-นามสกุล', 'Full name', 'text', 'name'], email: ['name@company.co.th', 'name@company.com', 'email', 'email'], phone: ['08x-xxx-xxxx', 'Phone number', 'tel', 'tel'] };
  const draw = () => {
    save();
    V?.typing(s.step === 'email'); V?.patient(['name', 'phone', 'need'].includes(s.step)); const f = field[s.step]; box.placeholder = f ? T(f[0], f[1]) : T('พิมพ์ข้อความ', 'Type a message'); box.inputMode = f ? f[2] : 'text'; box.autocomplete = f ? f[3] : 'off'; box.maxLength = 500;
    if (s.step === 'offer') return buttons([[T('ให้ฝ่ายขายติดต่อกลับ', 'Yes, please contact me'), () => { add(1, T('ให้ฝ่ายขายติดต่อกลับ', 'Yes, please contact me')); collect(); }], [T('ยังไม่ต้อง ขอคุยต่อ', 'Not yet'), () => { add(1, T('ยังไม่ต้อง ขอคุยต่อ', 'Not yet')); s.step = 'talk'; add(0, T('ได้เลยค่ะ มีเรื่องไหนอยากถามเพิ่ม พิมพ์ได้เลยนะคะ', 'No problem. Feel free to ask anything else.')); phrase('more'); draw(); }]]);
    if (s.step === 'check') return buttons([[T('ส่งให้ฝ่ายขาย', 'Send to sales'), send], [T('แก้ข้อมูลติดต่อ', 'Edit my contact details'), () => { s.info = {}; next(); }], [T('ยกเลิก', 'Cancel'), cancel]]);
    if (s.step !== 'talk') return buttons([[T('ยกเลิก', 'Cancel'), cancel]]);
    if (s.turns.some(t => t.me && !t.q)) return buttons([]);   // คุยกันเองแล้ว ไม่ต้องมีหัวข้อแนะนำ
    buttons([...left.map(q => [q.q, () => { left = left.filter(x => x !== q); add(1, q.q.textContent.trim()); s.turns.at(-1).q = 1; wait(() => { add(0, q.a.textContent.trim().replace(/\s+/g, ' ')); draw(); }); }]),
      [T('คุยกับทีมงาน', 'Talk to the team'), () => { add(1, 'คุยกับทีมงาน'); wait(() => { log.append(el('p', 'bot', ...team('คุยกับทีมงานได้โดยตรง').childNodes)); offer(); }); }]]);
  };

  /* รอคำตอบ */
  const hold = on => { busy = on; list.style.visibility = on ? 'hidden' : ''; V?.think(on); };
  const dots = () => { const d = el('p', 'bot dots', el('i'), el('i'), el('i')); log.append(d); down(); return d; };
  const wait = fn => { const d = dots(); hold(true); setTimeout(() => { d.remove(); hold(false); fn(); }, still ? 0 : 600); };

  const offer = () => { s.step = 'offer'; add(0, T('ต้องการให้ฝ่ายขายติดต่อกลับไหมคะ', 'Would you like our sales team to contact you?')); phrase('offer'); draw(); };
  const noAnswer = () => { if (!s.need) s.need = s.turns.filter(t => t.me && !t.x && !t.q).map(t => t.t).join(' / ').slice(0, 900); s.step = 'offer'; add(0, T('ตอนนี้ผู้ช่วยยังตอบเรื่องนี้ไม่ได้ ต้องการให้ฝ่ายขายติดต่อกลับไหมคะ', 'I cannot answer this right now. Would you like our sales team to contact you?')); phrase('none'); draw(); };

  // ถาม AI แล้วทำตามขั้นที่ตอบกลับมา   then = งานที่ค้างอยู่ (ถามแทรกระหว่างกรอกข้อมูลติดต่อ)
  // gave = ลูกค้าพิมพ์อีเมลหรือเบอร์มาเองระหว่างคุย: ต้องไปขั้นเก็บข้อมูลเสมอ ไม่ว่า AI จะตอบอะไร
  const talk = async (then, gave) => {
    const d = dots(), me = ++run, body = { messages: s.turns.filter(t => !t.x).slice(-30).map(t => ({ role: t.me ? 'user' : 'assistant', content: t.t.replace(MAIL, '(อีเมล)').replace(PHONE, '(เบอร์โทร)').slice(0, 1200) })) }; hold(true);
    const slow = setTimeout(() => { if (ai !== 'ready') { d.className = 'bot'; d.textContent = T('กำลังเรียกผู้ช่วย รอสักครู่นะคะ ครั้งแรกอาจใช้เวลาราวหนึ่งนาที', 'Waking the assistant. The first answer can take about a minute.'); down(); phrase('wait'); } }, 5000);
    let a = null, code = 0;
    try {
      if (voiced() && !gave) a = await spoken(body, d, slow);
      if (!a && me === run) { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); code = r.status; if (r.ok) { a = await r.json(); ai = 'ready'; } }
    } catch {}
    clearTimeout(slow); d.remove(); if (me !== run) return; hold(false);
    if (code === 429) { bot('ส่งถี่เกินไปค่ะ รอสักครู่แล้วลองใหม่นะคะ', 'Too many messages. Please wait a moment and try again.'); return draw(); }
    if (!a && !gave) return then ? then() : noAnswer();
    if (a?.need) s.need = a.need; if (a?.service && a.service !== 'ยังไม่แน่ใจ') s.service = a.service;
    const shown = live; live = null; const tell = () => { if (!shown) return add(0, a.reply); shown.p.remove(); add(0, a.reply).style.animation = 'none'; };
    if (then) { tell(); return then(); }
    if (gave) { s.need ||= gave; if (a && ASK.test(gave)) add(0, a.reply); return collect(); }
    if (a.step === 'yes') { if (shown) s.turns.push({ me: 0, t: shown.t }); return collect(); }
    s.step = a.step; tell(); draw();
  };
  // คำตอบที่มาพร้อมเสียง: แสดงและพูดทีละประโยคขณะที่ยังตอบไม่จบ   คืนค่า null = ใช้ทางปกติ (ข้อความอย่างเดียว)
  const spoken = async (body, d, slow) => {
    let a = null, buf = ''; const mine = run, c = new AbortController(); stopTalk = () => c.abort();
    try {
      const r = await fetch(API + '/talk', { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, ...(s.lang && V.on ? { lang: s.lang } : {}), ...(V.on ? { heard: true } : {}) }) });
      if (!r.ok) return null;
      const rd = r.body.getReader(), dec = new TextDecoder();
      for (;;) { const { done, value } = await rd.read(); if (done || mine !== run) break; buf += dec.decode(value, { stream: true }); const ev = buf.split('\n\n'); buf = ev.pop();
        for (const l of ev) { const o = JSON.parse(l.slice(6));
          if (o.t) { clearTimeout(slow); d.remove(); ai = 'ready'; askp.classList.add('is-talk'); if (live) { live.t += (/[\u3000-\u9fff]$/.test(live.t) ? '' : ' ') + o.t; live.p.replaceChildren(...rich(live.t)); } else live = { t: o.t, p: paint(0, o.t) }; down(); }
          if (o.a) V.play(o.a); if (o.done) a = o.done; } }
    } catch {}
    if (!a && live && mine === run) { a = { need: '', service: '', step: 'talk', reply: live.t }; }   // สายขาดกลางคำตอบ: ใช้เท่าที่ได้
    return a;
  };
  let stopTalk = () => {};
  // ลูกค้าพูดแทรกหรือพิมพ์ต่อ: เลิกคำตอบเดิม เก็บเท่าที่พูดไปแล้ว
  const cut = () => { if (!busy && !live) return; run++; stopTalk(); V?.stop(); log.querySelectorAll('.dots').forEach(x => x.remove()); if (live) { s.turns.push({ me: 0, t: live.t }); live = null; save(); } hold(false); };

  /* ข้อมูลติดต่อ: ถามทีละอย่าง พิมพ์มารวมกันก็ได้ */
  const collect = () => { if (!s.need) { s.step = 'need'; bot('ได้เลยค่ะ อยากให้ฝ่ายขายช่วยเรื่องอะไรคะ พิมพ์สั้น ๆ ได้เลย', 'Sure. What would you like our sales team to help with?', 'need'); return draw(); } next(true); };
  const next = first => {
    const i = s.info, hi = first ? T('ได้เลยค่ะ ', 'Sure. ') : '';
    s.step = !i.name ? 'name' : !i.email ? 'email' : !i.phone ? 'phone' : 'check';
    if (s.step === 'name') bot(hi + 'ขอชื่อ-นามสกุลสำหรับติดต่อกลับค่ะ', hi + 'May I have your full name?', 'name');
    if (s.step === 'email') bot(hi + 'ขออีเมลด้วยค่ะ', hi + 'Your email address, please.', 'email');
    if (s.step === 'phone') bot(hi + 'ขอเบอร์โทรที่ติดต่อได้ค่ะ', hi + 'And a phone number we can reach you on.', 'phone');
    if (s.step === 'check') { card(); phrase('check'); }
    draw();
  };
  const cancel = () => { s.step = 'talk'; s.info = {}; bot('ยกเลิกแล้วค่ะ ยังไม่มีข้อมูลส่งออกไป มีเรื่องไหนอยากถามต่อ พิมพ์ได้เลยนะคะ', 'Cancelled. Nothing was sent. Feel free to keep asking.', 'cancel'); draw(); };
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
  const details = (t, heard) => {
    if (heard) t = t.replace(/นามสกุล/g, ' นามสกุล ').replace(/\s*(?:นะ|ครับ(?:ผม)?|ค่ะ|คะ|จ้า|จ้ะ)+[\s.]*$/, '').trim() || t;
    if (/^(?:ยกเลิก|ไม่เอา|ไม่ต้อง|ไม่ส่ง|cancel|no\b)/i.test(t)) { add(1, t, 1); return cancel(); }
    if (s.step === 'need') { add(1, t); s.need = t; return next(); }
    if (s.step === 'check') { if (/^(?:ส่ง|ใช่|ถูก|ตกลง|โอเค|ok|yes|send)/i.test(t)) { add(1, t, 1); return send(); }
      if (heard && !MAIL.test(t) && !TEL.test(t)) { add(1, t, 1); return bot('ถ้าข้อมูลถูกแล้ว พูดว่า "ส่ง" หรือกดปุ่มส่งได้เลยค่ะ ถ้าต้องแก้ พิมพ์หรือกดแก้ข้อมูลได้เลยนะคะ', 'If it is right, say "send" or press the button. To change something, type it or press Edit.', 'check'); }   // เสียงรอบข้างต้องไม่ปนเข้าไปในเรื่องที่ส่ง
      add(1, t, 1); if (!absorb(t).got) s.need = `${s.need} / ${t}`.slice(0, 1200); save(); card(); return draw(); }
    const { got, name } = MAIL.test(t) || TEL.test(t) || !ASK.test(t) ? (add(1, t, 1), absorb(t)) : {};
    if (name === undefined) { add(1, t); return talk(() => next()); }   // ถามแทรก: ตอบก่อนแล้วกลับมาถามต่อ
    if (s.step === 'name' && /[\p{L}\p{M}]{2}/u.test(name) && name.length <= 100) {
      if (s.half) { s.info.name = s.half.split(' ').some(w => name.startsWith(w)) ? name : `${s.half} ${name}`; delete s.half; }
      else if (!/\s/.test(name) && !(heard && THAI.test(name) && name.length > 8)) { s.half = name; save(); if (!got) { bot('ขอนามสกุลด้วยค่ะ', 'And your last name?', 'last'); return draw(); } s.info.name = name; delete s.half; }
      else s.info.name = name;
    } else if (s.step === 'email' && !s.info.email) { bot('อีเมลยังไม่ครบค่ะ ลองพิมพ์อีกครั้ง เช่น name@company.co.th', 'That email looks incomplete. Please type it again.', 'bademail'); return draw(); }
    else if (s.step === 'phone' && !s.info.phone) { bot('เบอร์โทรต้องมีตัวเลขอย่างน้อย 9 หลักค่ะ ลองพิมพ์อีกครั้งนะคะ', 'Please type a phone number with at least 9 digits.', 'badphone'); return draw(); }
    next();
  };

  /* ส่งให้ฝ่ายขาย: ช่องทางเดียวกับฟอร์มติดต่อ */
  const send = async () => {
    if (busy) return; const d = dots(); hold(true);
    const head = `ความต้องการ (สรุปจากแชต)\n${s.need}\n\nบทสนทนา\n`, talked = s.turns.filter(t => !t.x).map(t => `${t.me ? 'ลูกค้า' : 'ผู้ช่วย'}: ${t.t}`).join('\n');
    let r = null; try { r = await fetch('/api/public/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'CONTACT', source: 'chat', ...s.info, name: s.info.name.slice(0, 120), service: s.service || 'ยังไม่แน่ใจ', message: head + talked.slice(-(3900 - head.length)) }) }); } catch {}
    d.remove(); hold(false);
    if (!r?.ok) { phrase('failed'); log.append(el('p', 'bot', T('ส่งไม่สำเร็จ ข้อมูลยังไม่ถึงฝ่ายขายค่ะ กดส่งอีกครั้ง หรือติดต่อโดยตรงได้เลย ', 'Not sent. Please try again, or contact us directly. '), ...team('').childNodes)); return draw(); }
    log.querySelectorAll('.sum').forEach(x => x.remove()); s.step = 'talk'; s.info = {}; s.need = ''; s.service = '';
    add(0, T('ส่งเรื่องให้ฝ่ายขายแล้วค่ะ ทีมงานจะติดต่อกลับภายใน 24 ชั่วโมง ระหว่างนี้ถามเรื่องอื่นต่อได้เลยนะคะ', 'Sent to our sales team. They will contact you within 24 hours. Feel free to keep asking.')); phrase('sent'); draw(); dispatchEvent(new CustomEvent('pmn-sent', { detail: askp }));
  };

  askp.querySelector('.askp__f').onsubmit = e => {
    e.preventDefault(); const t = box.value.trim(); if (!t) return box.focus(); if (voiced()) { V.unlock(); if (live || V.on) cut(); V.stop(); } if (busy) return; box.value = ''; s.lang = ''; enter(t);
  };
  // ข้อความของลูกค้า ไม่ว่าจะพิมพ์หรือพูด
  const enter = (t, heard) => {
    if (s.step !== 'talk' && s.step !== 'offer') return details(t, heard);
    const m = t.match(MAIL), p = t.match(PHONE); if (m) s.info.email = m[0]; if (p) s.info.phone = p[0].trim();
    if (m || p) {   // เหลือแค่ชื่อ = ข้อมูลติดต่อล้วน ไม่ส่งให้ AI   มีเรื่องงานด้วย = ให้ AI สรุปก่อน แล้วถามส่วนที่ขาด
      const { name } = absorb(t, PHONE); if (name.length <= 60 && !ASK.test(name) && !WORK.test(name)) { add(1, t, 1); if (/[\p{L}\p{M}]{2}.*\s.*[\p{L}\p{M}]{2}/u.test(name)) s.info.name = name; return collect(); }
      add(1, t); return talk(null, t.replace(MAIL, '').replace(PHONE, '').trim());
    }
    add(1, t);
    if (s.step === 'offer' && /^(?:ใช่|ได้|เอา|ตกลง|สนใจ|ต้องการ|โอเค|ok|okay|yes|sure)(?:เลย|ครับ|ค่ะ|คะ|จ้า|please|[\s.!])*$/i.test(t)) return collect();
    talk();
  };

  /* เสียง: ปุ่มไมโครโฟนในช่องพิมพ์ = คุยกันด้วยเสียง   ปุ่มลำโพงบนแถบ = พิมพ์ถามแล้วอ่านคำตอบให้ฟัง */
  const svg = p => `<svg class="vi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const MIC = svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'), LOUD = svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>'), MUTED = svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="m16 9.8 4.4 4.4M20.4 9.8 16 14.2"/>');
  const form = askp.querySelector('.askp__f'), btn = (c, label, ic) => { const b = el('button', c); b.type = 'button'; b.hidden = true; b.setAttribute('aria-label', label); b.title = label; b.innerHTML = ic; return b; };
  const micB = btn('askp__mic', 'คุยด้วยเสียง', MIC), loudB = btn('askp__loud', 'อ่านคำตอบออกเสียง', MUTED); form.querySelector('button').before(micB); askp.querySelector('.askp__x').before(loudB);
  const orb = el('span', 'vbar__orb', el('i'), el('i')), stat = el('span', 'vbar__t'), endB = btn('vbar__end', 'จบการคุยด้วยเสียง', ''); endB.hidden = false; endB.textContent = 'จบ';
  const bar = el('div', 'vbar', orb, stat, endB); bar.hidden = true; stat.setAttribute('role', 'status'); form.before(bar);
  const MODE = { wake: ['กำลังเรียกผู้ช่วย ราวหนึ่งนาที', 'Waking the assistant, about a minute'], listen: ['กำลังฟัง พูดได้เลยค่ะ', 'Listening. Go ahead'], hear: ['กำลังฟัง', 'Listening'], think: ['กำลังคิด', 'Thinking'], speak: ['กำลังพูด พูดแทรกได้เลย', 'Speaking. You can interrupt'], type: ['พิมพ์ในช่องด้านล่างได้เลยค่ะ', 'Please type it below'] };
  let mode = ''; const show = m => { mode = m; bar.dataset.m = m; stat.textContent = T(...MODE[m]); endB.textContent = T('จบ', 'End'); };
  const WHY = { denied: ['เบราว์เซอร์ยังไม่ได้รับอนุญาตให้ใช้ไมโครโฟน เปิดสิทธิ์ที่แถบที่อยู่เว็บแล้วกดอีกครั้ง หรือพิมพ์คุยได้เลยค่ะ', 'Microphone access is blocked. Allow it in the address bar and try again, or just type.'], nomic: ['ไม่พบไมโครโฟนในเครื่องนี้ พิมพ์คุยได้เลยค่ะ', 'No microphone was found. You can type instead.'], down: ['ตอนนี้ใช้เสียงไม่ได้ พิมพ์คุยต่อได้เลยค่ะ', 'Voice is not available right now. Please type instead.'], many: ['ใช้เสียงถี่เกินไปค่ะ พิมพ์คุยต่อได้เลย หรือลองใหม่อีกสักครู่', 'Too many voice messages. Please type, or try again in a moment.'], idle: ['ปิดไมโครโฟนให้แล้ว เพราะเงียบไปสักพัก กดปุ่มไมโครโฟนเพื่อคุยต่อได้เลยค่ะ', 'The microphone is off after a quiet while. Press it to continue.'], mic: ['ไมโครโฟนหลุดค่ะ กดปุ่มไมโครโฟนเพื่อคุยต่อ', 'The microphone was disconnected. Press it to continue.'] };
  // ข้อความแจ้งเรื่องเสียง ไม่เก็บไว้ในบทสนทนา
  const notice = w => { log.querySelectorAll('.vnote').forEach(x => x.remove()); if (!WHY[w]) return; askp.classList.add('is-talk'); log.append(el('p', 'bot vnote', T(...WHY[w]))); down(); };
  let loading = null; const load = () => loading ||= new Promise((ok, no) => { const c = document.createElement('script'), u = new URL(CHAT_SRC, location.href); c.src = u.href.replace('chat.js', 'voice.js'); c.onload = () => { V = pmnVoice({ base: u.href.replace(/chat\.js.*/, ''), v: u.searchParams.get('v') || '', langOf: () => s.lang || (T('th', 'en')),
      onHeard: (t, lang) => { s.lang = lang; cut(); notice(); say.parentNode && enter(t.slice(0, 500), true); }, onMode: m => show(starting && (m === 'type' || m === 'speak') ? 'wake' : m), onLevel: x => orb.style.setProperty('--l', x.toFixed(2)),
      onEnd: (w, soft) => { if (soft && w === 'down' && ++fails < 3) return; if (soft) return V.end(), notice(w); ended(); notice(w); } }); ok(); }; c.onerror = () => { loading = null; no(); }; document.head.append(c); });
  let fails = 0, starting = false; const sleep = n => new Promise(r => setTimeout(r, n));
  // บรรทัดท้ายหน้าต่าง: ระหว่างคุยด้วยเสียงบอกว่าเสียงถูกใช้อย่างไร
  const foot = () => { if (ai !== 'off') askp.querySelector('.askp__n').replaceChildren(...(V?.on ? T(['เสียงใช้ถอดเป็นข้อความเท่านั้น', 'ไม่เก็บไฟล์เสียง'], ['Your voice is only turned into text.', 'No recording is kept.']) : ['ผู้ช่วย AI อาจตอบผิดได้', 'ฝ่ายขายยืนยันให้อีกครั้ง']).flatMap(t => [el('span', 'nb', t), ' '])); };
  const ended = () => { foot(); bar.hidden = true; form.classList.remove('is-voice'); cut(); micB.setAttribute('aria-pressed', 'false'); };
  // เรียกทั้งโมเดลคุยและโมเดลเสียงให้พร้อม   คืนค่า false = ใช้เสียงไม่ได้
  const ready = async going => { for (let i = 0; i < 45 && going(); i++) { let r = null; try { r = await (await fetch(API + '?wake=1&voice=1')).json(); } catch {} if (!r || r.voice === 'off' || r.state === 'off') return false; ai = r.state; if (r.voice === 'ready' && r.state === 'ready') return true; await sleep(2500); } return false; };
  micB.onclick = async () => {
    if (starting) return; if (V?.on) return V.end(); starting = true; notice(); fails = 0; let go = true;
    const AC = window.AudioContext || window.webkitAudioContext; bar.hidden = false; show('wake'); endB.onclick = () => { go = false; V?.on ? V.end() : ended(); };
    try { if (!AC || !navigator.mediaDevices?.getUserMedia) { ended(); return notice('nomic'); }
      try { await load(); } catch { ended(); return notice('down'); }
      V.unlock(); const no = await V.begin(); if (no) { ended(); return notice(no); }
      if (!go) return V.end(); V.typing(true); foot(); show('wake'); form.classList.add('is-voice'); micB.setAttribute('aria-pressed', 'true');
      const slow = setTimeout(() => go && V.on && V.phrase('wait'), 1800), ok = await ready(() => go && V.on); clearTimeout(slow);
      if (!go || !V.on) return; if (!ok) { V.end(); return notice('down'); }
      V.typing(false); mode === 'wake' && show('listen'); if (!s.turns.some(t => t.me)) V.phrase('hello'); draw();
    } finally { starting = false; }
  };
  const setLoud = async on => { aloud = on; loudB.innerHTML = on ? LOUD : MUTED; loudB.setAttribute('aria-pressed', on); if (!on) return V?.on || V?.stop(); try { await load(); } catch { return setLoud(false), notice('down'); } V.unlock(); if (!await ready(() => aloud) && aloud) { setLoud(false); notice('down'); } };
  loudB.onclick = () => setLoud(!aloud);
  new MutationObserver(() => { if (askp.hidden) { V?.on && V.end(); aloud && setLoud(false); } }).observe(askp, { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('pagehide', () => V?.on && V.end()); document.addEventListener('visibilitychange', () => { if (document.hidden && V?.on && innerWidth < 900) V.end(); });

  /* เปิดหน้าต่าง: ถามสถานะอย่างเดียว   เริ่มพิมพ์: ปลุกโมเดล (กินหน่วยความจำบน DGX มาก ไม่ปลุกให้คนที่แค่เปิดดู) */
  let asked = 0;
  const opened = async () => { if (askp.hidden || Date.now() - asked < 60000) return; asked = Date.now(); try { const r = await (await fetch(API)).json(); ai = r.state; micB.hidden = loudB.hidden = !r.voice || r.voice === 'off' || ai === 'off'; const w = [...askp.querySelectorAll('p .nb')].find(x => x.textContent === 'หรือพิมพ์ถามได้เลย'); if (w && !micB.hidden) w.replaceWith(el('span', 'nb', 'พิมพ์ถาม'), ' ', el('span', 'nb', 'หรือกดไมโครโฟนเพื่อคุยกันได้เลย')); } catch { ai = 'off'; }
    foot(); };
  let woke = 0;
  box.addEventListener('input', () => { if (ai === 'off' || Date.now() - woke < 600000) return; woke = Date.now(); fetch(API + '?wake=1').then(r => r.json()).then(r => { ai = r.state; }).catch(() => {}); });
  new MutationObserver(opened).observe(askp, { attributes: true, attributeFilter: ['hidden'] });

  if (s.turns.length) { askp.classList.add('is-talk'); s.turns.forEach(t => paint(t.me, t.t)); if (s.step === 'check') card(); }
  draw();
};
