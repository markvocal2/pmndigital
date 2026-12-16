(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = still;

  // รูปที่โหลดไม่สำเร็จ (เน็ตสะดุด) ขอใหม่ให้เองไม่เกิน 4 ครั้ง
  const retry = (u, n) => { const base = u.split(/[?&]r=/)[0]; return base + (base.includes('?') ? '&' : '?') + 'r=' + n; };
  const again = im => { const n = +(im.dataset.n || 0) + 1; if (n > 4) return; im.dataset.n = n; setTimeout(() => {
    if (im.parentNode.tagName === 'PICTURE') $$('source', im.parentNode).forEach(s => { s.srcset = retry(s.getAttribute('srcset'), n); });
    im.src = retry(im.getAttribute('src'), n); }, 350 * 2 ** (n - 1)); };
  document.addEventListener('error', e => { if (e.target.tagName === 'IMG') again(e.target); }, true);
  $$('img').forEach(im => { if (im.complete && !im.naturalWidth && im.currentSrc) again(im); });

  // nav: ใสบนท้องฟ้า เลื่อนลงแล้วเบลอแบบ iOS สีขอบบนไล่จากสีฟ้าของท้องฟ้าไปเป็นสีเข้มของหน้า ใช้ทั้งกับเมนูและแถบเวลาของเครื่อง
  const nav = $('#nav'), theme = $('meta[name=theme-color]'), night = [11, 14, 24]; let tone = '';
  const solid = () => { const d = scrollY > 60, k = Math.round(Math.max(0, Math.min(1, (560 - scrollY) / 400)) * 50) / 50;
    const sky = (getComputedStyle(root).getPropertyValue('--sky-1').match(/[\d.]+/g) || [14, 60, 170]).map(Number), bar = `rgb(${night.map((n, i) => Math.round(n + (sky[i] - n) * k))})`;
    nav.classList.toggle('is-solid', d); root.classList.toggle('is-down', d); if (bar + d !== tone) { tone = bar + d; root.style.setProperty('--bar', bar); theme.content = d ? bar : $('#offer') ? '#0e5ac8' : `rgb(${sky})`; } };
  addEventListener('scroll', solid, { passive: true }); solid();
  $('#offer button').onclick = () => { $('#offer').remove(); root.classList.add('no-offer'); tone = ''; solid(); };
  const sheet = $('#sheet'), mb = $('.nav__menu');
  const menu = o => { sheet.classList.toggle('is-open', o); root.classList.toggle('is-menu', o); mb.setAttribute('aria-expanded', o); document.documentElement.style.overflow = o ? 'hidden' : ''; (o ? $('button', sheet) : mb).focus({ preventScroll: true }); };
  mb.onclick = () => menu(true); $('button', sheet).onclick = () => menu(false); $$('a', sheet).forEach(a => a.addEventListener('click', () => menu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('is-open')) menu(false); });

  // ดาว
  const cv = $('.hero__stars'), cx = cv.getContext('2d'); let stars = [];
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; cx.scale(d, d); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    stars = Array.from({ length: Math.round(cv.clientWidth / 11) }, () => ({ x: rnd() * cv.clientWidth, y: Math.pow(rnd(), 1.4) * cv.clientHeight, r: .5 + rnd() * 1.1, p: rnd() * 6.3, v: .5 + rnd() })); draw(0); };
  const draw = t => { cx.clearRect(0, 0, cv.clientWidth, cv.clientHeight); for (const s of stars) { cx.globalAlpha = (1 - s.y / cv.clientHeight) * (.55 + .45 * Math.sin(t / 900 * s.v + s.p)); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 7); cx.fill(); } };
  size(); addEventListener('resize', size);
  let last = 0; const loop = t => { if (!paused && scrollY < 700 && t - last > 60) { draw(t); last = t; } requestAnimationFrame(loop); }; if (!still) requestAnimationFrame(loop);

  // คำในหัวข้อ
  const rot = $('.rot'), words = [$('span', rot).textContent, 'เว็บไซต์', 'แอปมือถือ', 'ERP · CRM', 'ซอฟต์แวร์']; let w = 0;
  const swap = () => { if (paused || document.hidden) return; const s = $('span', rot); rot.style.width = rot.offsetWidth + 'px'; s.className = 'out';
    setTimeout(() => { w = (w + 1) % words.length; s.textContent = words[w]; s.className = 'in'; rot.style.width = s.offsetWidth + 'px'; s.offsetWidth; s.className = ''; setTimeout(() => rot.style.width = '', 600); }, 340); };
  setInterval(swap, 3200);

  const pb = $('.pause'); const setPause = p => { paused = p; document.body.classList.toggle('is-paused', p); pb.setAttribute('aria-label', p ? 'เล่นภาพเคลื่อนไหว' : 'หยุดภาพเคลื่อนไหว'); dispatchEvent(new CustomEvent('pmn-pause', { detail: p })); };
  pb.onclick = () => setPause(!paused); if (still) setPause(true);

  // รายการที่เดินเอง: หยุดเมื่อชี้ โฟกัส หรือกดเลือกเอง
  $$('[data-auto]').forEach(list => { const tabs = $$('[role=tab]', list), dur = +list.dataset.auto; let i = 0, t = 0, hold = still, seen = false, prev = 0;
    const go = n => { i = n; t = 0; tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === n); b.tabIndex = k === n ? 0 : -1; b.style.setProperty('--t', k === n && hold ? 1 : 0); document.getElementById(b.getAttribute('aria-controls')).classList.toggle('is-on', k === n); }); dispatchEvent(new Event('pmn-tab')); };
    tabs.forEach((b, k) => { b.onclick = () => { hold = true; go(k); }; b.onkeydown = e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); hold = true; go((i + d + tabs.length) % tabs.length); tabs[i].focus(); } }; });
    let over = false; list.addEventListener('pointerenter', e => over = e.pointerType === 'mouse'); list.addEventListener('pointerleave', () => over = false);
    new IntersectionObserver(e => seen = e[e.length - 1].isIntersecting, { threshold: .25 }).observe(list); go(0);
    const f = now => { const dt = Math.min(now - prev, 100); prev = now; if (seen && !hold && !over && !paused) { t += dt; tabs[i].style.setProperty('--t', Math.min(1, t / dur)); if (t >= dur) go((i + 1) % tabs.length); } requestAnimationFrame(f); }; requestAnimationFrame(f); });

  // ฉากสามมิติ: โหลดเมื่อใกล้ถึง เล่นเฉพาะฉากที่เปิดอยู่และมองเห็น ไฟล์มีสองสีตามท้องฟ้า ป้ายเกาะวัตถุตามเวลาของวิดีโอ
  const lite = still || navigator.connection?.saveData;
  const clips = [...$$('.mo'), ...$$('.noc__room')].map(el => { const v = $('video', el), im = $('img', el), k = el.dataset.v, view = el.closest('.view'); let near = false, seen = false, on = false, set = '', turn = 0;
    const tags = $$('.mo__t li', el).map(li => ({ li, at: JSON.parse(li.dataset.at), sd: li.dataset.side })), box = $('.mo__v', el);
    const place = () => { if (!tags.length || getComputedStyle(tags[0].li).position === 'static') return; const W = el.clientWidth, H = el.clientHeight; if (!W) return; const f = (v.currentTime || 0) * 5, a = Math.floor(f) % 30, b = (a + 1) % 30, u = f % 1;
      for (const { li, at, sd } of tags) { const x = (at[a][0] + (at[b][0] - at[a][0]) * u) * W, y = (at[a][1] + (at[b][1] - at[a][1]) * u) * H, w = li.offsetWidth, h = li.offsetHeight;
        const l = Math.max(8, Math.min(W - w - 8, sd === 'left' ? x - w - 12 : x - w / 2)), t = Math.max(8, Math.min(H - h - 8, sd === 'up' ? y - h - 12 : sd === 'left' ? y - h / 2 : y + 12));
        li.style.transform = `translate(${l.toFixed(2)}px, ${t.toFixed(2)}px)`; li.style.setProperty('--s', Math.max(14, Math.min(w - 14, x - l)).toFixed(1) + 'px'); } };
    const tick = () => { if (!on) return; place(); requestAnimationFrame(tick); };
    const src = () => k ? `/assets/site/video/svc-${k}-${root.dataset.sky}` : `/assets/site/video/noc${matchMedia('(max-width: 680px)').matches ? '-m' : ''}`;
    const sync = () => { const s = src(); if (s !== set) { set = s; on = false; v.classList.remove('is-live'); v.removeAttribute('src'); if (k) im.src = s + '.webp?v=2'; }
      const want = !lite && !paused && !document.hidden && seen && (!view || view.classList.contains('is-on'));
      if ((near || seen) && !lite && !v.getAttribute('src')) { v.preload = !view || view.classList.contains('is-on') ? 'auto' : 'metadata'; v.src = s + '.mp4?v=2'; }
      if (want === on) return; on = want; if (on) { if (view) v.currentTime = 0; const n = ++turn; v.play().then(() => v.classList.add('is-live'), () => { if (n === turn) on = false; }); requestAnimationFrame(tick); } else v.pause(); };
    new IntersectionObserver(e => { near = e[e.length - 1].isIntersecting; sync(); }, { rootMargin: '700px 0px' }).observe(el); new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; sync(); }, { threshold: .2 }).observe(el);
    new ResizeObserver(() => { sync(); place(); }).observe(el); document.fonts?.ready.then(place); return sync; });
  const syncAll = () => clips.forEach(f => f()); ['pmn-tab', 'pmn-pause', 'pmn-sky'].forEach(n => addEventListener(n, syncAll)); document.addEventListener('visibilitychange', syncAll);

  // จอ pmn-console: ชี้ที่แถบรายวันเพื่อดูวันที่และค่า
  const scr = $('.noc__scr'), tip = document.createElement('span'), day0 = ($('.upt')?.dataset.from || '').split('-').map(Number); tip.className = 'cn__tip num'; tip.setAttribute('aria-hidden', 'true'); scr?.append(tip);
  $$('.upt svg').forEach(g => { const low = Object.fromEntries((g.dataset.low || '').split(',').filter(Boolean).map(s => s.split(':'))); const show = e => { const r = g.getBoundingClientRect(), p = scr.getBoundingClientRect(), n = Math.max(0, Math.min(89, Math.floor((e.clientX - r.left) / r.width * 90)));
      tip.textContent = new Date(day0[0], day0[1] - 1, day0[2] + n).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }) + '  ' + (low[n] === '-' ? 'ไม่มีข้อมูล' : (low[n] || '100') + '%'); tip.classList.add('is-on');
      tip.style.transform = `translate(${Math.max(4, Math.min(p.width - tip.offsetWidth - 4, r.left - p.left + (n + .5) * r.width / 90 - tip.offsetWidth / 2))}px, ${r.top - p.top - tip.offsetHeight - 4}px)`; };
    g.addEventListener('pointermove', show); g.addEventListener('pointerdown', show); g.addEventListener('pointerleave', () => tip.classList.remove('is-on')); });

  // หน้าของ PMN: เลื่อนลงแล้วหลุดจากหัวข้อ ลอยโค้งไปเป็นปุ่มแชตมุมขวาล่าง เลื่อนกลับบนสุดแล้วกลับเข้าหัวข้อ ปลายทางทั้งสองอ่านตำแหน่งสดทุกเฟรม เลื่อนหน้าระหว่างลอยจึงไม่หลุด
  const slot = $('.face'), ask = $('#ask'), seat = $('.ask__face', ask), fly = $('.fly'), flyi = $('img', fly), askp = $('#askp'); let k = 0, goal = 0, flying = 0, then = 0;
  const mix = (a, b, t) => a + (b - a) * t, land = () => { slot.classList.toggle('is-out', goal === 1); ask.classList.toggle('is-in', k === 1); fly.style.visibility = k === 0 || k === 1 ? 'hidden' : 'visible'; };
  const step = now => { const dt = Math.min(now - then, 50); then = now; k = goal ? Math.min(1, k + dt / 820) : Math.max(0, k - dt / 620); if (k === goal) { flying = 0; land(); return; }
    const a = slot.getBoundingClientRect(), b = seat.getBoundingClientRect(), em = parseFloat(getComputedStyle(slot).fontSize), q = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2, x = mix((a.left + a.right) / 2, (b.left + b.right) / 2, 1 - (1 - k) ** 2), y = mix(a.top + a.height / 2, b.top + b.height / 2, q), h = mix(1.16 * em, b.height, q) * (1 + .14 * Math.sin(Math.PI * k)), w = h * mix(1.293, 1, q);
    fly.style.width = w + 'px'; fly.style.height = h + 'px'; fly.style.borderRadius = h / 2 + 'px'; fly.style.transform = `translate(${x - w / 2}px, ${y - h / 2}px) rotate(${(8 * Math.sin(Math.PI * k)).toFixed(2)}deg)`; const z = mix(1.906, 1, q) * h; flyi.style.width = z + 'px'; flyi.style.left = (w - z) / 2 + 'px'; flyi.style.top = mix(-.64, 0, q) * h + 'px'; land(); requestAnimationFrame(step); };
  const seatAt = (g, jump) => { if (g === goal && !jump) return; goal = g; if (jump || still || paused) { k = g; flying = 0; land(); return; } if (!flying) { flying = 1; then = performance.now(); requestAnimationFrame(step); } };
  const follow = jump => seatAt(!askp.hidden || scrollY > (goal ? 40 : 90) ? 1 : 0, jump === true); addEventListener('scroll', follow, { passive: true }); follow(true); addEventListener('load', () => follow(true));
  // พิมพ์ในฟอร์มบนมือถือ: หลบปุ่มไม่ให้บังช่องกรอก
  if (matchMedia('(pointer: coarse)').matches) { addEventListener('focusin', e => ask.classList.toggle('is-away', !!e.target.closest('.form') && e.target.matches('input, textarea, select'))); addEventListener('focusout', () => ask.classList.remove('is-away')); }

  // หน้าต่างแชต: รอต่อแชตบอต ระหว่างนี้หัวข้อที่เลือกตอบด้วยคำตอบในส่วนคำถามที่พบบ่อยของหน้า ข้อความที่พิมพ์เองไม่ถูกส่งออกไป
  { const log = $('.askp__log'), list = $('.askp__q'), say = $('.askp__body'), box = $('#askp-i'); let left = [0, 1, 3, 2].map(i => $$('.faq details')[i]).filter(Boolean).map(d => ({ q: $('summary > span', d), a: $('p', d) })), busy = 0;
  const down = () => say.scrollTo({ top: say.scrollHeight, behavior: still ? 'auto' : 'smooth' });
  const bubble = (who, from) => { const p = document.createElement('p'); p.className = who; if (typeof from === 'string') p.textContent = from; else [...from.childNodes].forEach(n => p.append(n.cloneNode(true))); log.append(p); return p; };
  const team = (...lead) => { const s = document.createElement('span'), tel = $('a.dept[href^="tel:"]'), fb = $('a.dept[href*="facebook"]'); lead.forEach(t => { const n = document.createElement('span'); n.className = 'nb'; n.textContent = t; s.append(n, ' '); });
    [[tel, 'โทร', $('.dept__big', tel).textContent.trim()], [fb, 'ทักแชตที่', 'Facebook']].forEach(([a, h, t]) => { const r = document.createElement('span'), n = document.createElement('a'); r.className = 'to'; n.href = a.href; n.textContent = t; if (a.target) { n.target = a.target; n.rel = a.rel; } r.append(h, n); s.append(r); }); return s; };
  const answer = (q, a) => { if (busy) return; askp.classList.add('is-talk'); bubble('me', q); const d = document.createElement('p'); d.className = 'bot dots'; d.innerHTML = '<i></i><i></i><i></i>'; busy = 1; list.style.visibility = 'hidden'; log.append(d); down(); setTimeout(() => { d.remove(); bubble('bot', a); busy = 0; draw(); list.style.visibility = ''; down(); }, still ? 0 : 750); };
  const draw = () => { list.textContent = ''; const row = (label, fn) => { const li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; if (typeof label === 'string') s.textContent = label; else [...label.childNodes].forEach(n => s.append(n.cloneNode(true))); b.append(s); b.insertAdjacentHTML('beforeend', '<svg class="ic" aria-hidden="true"><use href="#chev"/></svg>'); b.onclick = fn; li.append(b); list.append(li); };
    left.forEach(t => row(t.q, () => { if (busy) return; left = left.filter(x => x !== t); answer(t.q, t.a); say.focus({ preventScroll: true }); })); row('คุยกับทีมงาน', () => { answer('คุยกับทีมงาน', team('คุยกับทีมงานได้โดยตรง')); say.focus({ preventScroll: true }); }); }; draw();
  $('.askp__f').onsubmit = e => { e.preventDefault(); const t = box.value.trim(); if (!t) { box.focus(); return; } if (busy) return; box.value = ''; answer(t, pmnAsk(t, team('หรือคุยกับทีมงานได้โดยตรง'))); };
  const open = o => { if (o === !askp.hidden && !askp.classList.contains('is-shut')) return; ask.setAttribute('aria-expanded', o); ask.classList.toggle('is-open', o); if (o) { askp.classList.add('is-shut'); askp.hidden = false; askp.offsetWidth; askp.classList.remove('is-shut'); (matchMedia('(pointer: coarse)').matches ? say : box).focus({ preventScroll: true }); } else { askp.classList.add('is-shut'); ask.focus({ preventScroll: true }); setTimeout(() => { if (askp.classList.contains('is-shut')) { askp.hidden = true; follow(); } }, still ? 0 : 230); } };
  ask.onclick = () => open(askp.hidden); $('.askp__x').onclick = () => open(false); askp.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); open(false); } }); }

  // กระดาษ → แก้แล้ว
  const fx = $$('#fix li'); if (still) fx.forEach(l => l.classList.add('done')); else new IntersectionObserver((e, o) => { if (e[e.length - 1].isIntersecting) { o.disconnect(); fx.forEach((l, k) => setTimeout(() => l.classList.add('done'), 350 + k * 320)); } }, { threshold: .45 }).observe($('#fix'));

  // ภาพงานจริง
  const rail = $('.rail'), [pv, nx] = $$('.rail__btn button'); const upd = () => { pv.disabled = rail.scrollLeft < 8; nx.disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 8; };
  // เลื่อนหน้าลง แถวภาพเลื่อนไปทางซ้ายพร้อมกัน เลื่อนขึ้นก็ย้อนกลับ ปุ่มลูกศรกับการปัดด้วยนิ้วยังใช้ได้ (บวกเฉพาะส่วนที่เพิ่ม จึงไม่ดึงภาพกลับไปจากที่คนเลื่อนไว้เอง)
  let hold = 0, rest = 0, rx = 0, rp = null, going = 0;
  const far = () => { const b = rail.getBoundingClientRect(), max = rail.scrollWidth - rail.clientWidth, a = innerHeight - b.height * (innerWidth < 700 ? .55 : .35), z = Math.max(40 - b.height * .1, Math.min(120, a - max / 1.6)); return [Math.max(0, Math.min(1, (a - b.top) / (a - z))), max]; };
  const glide = t => { if (t < hold) return requestAnimationFrame(glide); if (Math.abs(rail.scrollLeft - rx) > 2) rx = rail.scrollLeft;
    const s = Math.abs(rest) < .5 ? rest : rest * .22; rest -= s; rx = Math.max(0, Math.min(rail.scrollWidth - rail.clientWidth, rx + s)); rail.scrollLeft = rx; if (rest) requestAnimationFrame(glide); else going = 0; };
  const link = () => { const [p, max] = far(), d = p - (rp ?? 0); rp = p; if (!d || paused) return; rest += d * max; if (!going) { going = 1; requestAnimationFrame(glide); } };
  if (!still) { rail.classList.add('is-linked'); addEventListener('scroll', link, { passive: true }); link(); }
  const mv = d => { const w = rail.children[0].offsetWidth + 20, i = rail.scrollLeft / w; hold = performance.now() + 650; rail.scrollTo({ left: (d > 0 ? Math.floor(i + .05) + 1 : Math.ceil(i - .05) - 1) * w, behavior: still ? 'auto' : 'smooth' }); }; pv.onclick = () => mv(-1); nx.onclick = () => mv(1); rail.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();

  // ราคา
  const deal = $('#deal'); deal.onclick = () => { const on = deal.getAttribute('aria-checked') !== 'true'; deal.setAttribute('aria-checked', on); $$('.plan__price[data-a]').forEach(p => { p.textContent = on ? p.dataset.a : p.dataset.b; p.nextElementSibling.style.visibility = on ? '' : 'hidden'; }); };


  // ท้องฟ้าตามเวลาของผู้ชม ตรวจทุกหนึ่งนาที หน้าที่เปิดค้างไว้จึงเปลี่ยนเองเมื่อถึงเวลา
  const paint = () => { const was = root.dataset.sky, h = new Date().getHours(); root.dataset.sky = h >= 6 && h < 18 ? 'blue' : 'violet'; if (was !== root.dataset.sky) dispatchEvent(new Event('pmn-sky')); solid(); setTimeout(solid, 1700); }; paint(); setInterval(paint, 60000); addEventListener('visibilitychange', paint);
})();
