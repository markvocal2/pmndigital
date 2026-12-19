/* หน้าแรก: เรื่องเล่าของ PMN ที่เดินตามการเลื่อนหน้า ยกมาจากเว็บรุ่นก่อน (คู่กับ reel.css)
   ภาพเริ่มในกรอบเอียง 14° ตามโลโก้ การเลื่อนลงหรือขึ้นเดินภาพไปทีละเฟรม กรอบค่อย ๆ ตั้งตรงและเปิดออกจนเต็มจอ
   ตรายาง PMN ประทับลงตอนคำสั่งซื้อไปถึงคลังสินค้า และตัวเลขนับจาก 000 ถึง 100
   ทั้งหมดลงทะเบียนเป็นเอฟเฟกต์ของ GSAP ชื่อ pmnStory: gsap.effects.pmnStory(section, { scrub })
   ภาพขยับเฉพาะตอนผู้ชมเลื่อนหน้าเอง จึงทำงานกับผู้ชมที่ขอลดการเคลื่อนไหวด้วย (เครื่องที่ปิด Animation effects ของ Windows
   เช่นตอนใช้ผ่าน Remote Desktop ก็เข้าข่ายนี้) ต่างกันแค่ภาพหยุดทันทีที่หยุดเลื่อน ไม่ไหลตามต่อ
   ใช้ GSAP + ScrollTrigger (โหลดก่อนไฟล์นี้) ถ้าโหลดไม่ได้ วิดีโอจะเล่นในกรอบเฉย ๆ */
(() => {
  'use strict';
  const d = document;
  const sec = d.querySelector('[data-reel-sec]');
  if (!sec) return;
  const $ = (s, r = sec) => r.querySelector(s);
  const mk = (tag, cls) => { const e = d.createElement(tag); if (cls) e.className = cls; return e; };
  const box = $('.reel');
  const video = $('video', box);
  const sticky = $('.reel-sec__sticky');
  const caption = $('.reel-sec__caption');
  const meter = $('.reel__n');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isDesk = () => innerWidth >= 992;
  const SL = 0.249; // tan 14°: ความเอียงของโลโก้ PMN
  if (!video || !sticky) return;

  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
    // แบบนิ่ง: ผู้ชมที่ขอลดการเคลื่อนไหวกดเล่นเอง นอกนั้นวิดีโอเล่นในกรอบเมื่อเลื่อนมาถึง
    if (RM) { video.controls = true; video.removeAttribute('aria-hidden'); return; }
    video.loop = true;
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && en.intersectionRatio > 0.35) video.play().catch(() => {}); else if (!en.isIntersecting) video.pause();
    }, { threshold: [0, 0.35] }).observe(box);
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  /* ตัวเลขหมุนทีละหลัก */
  const setOdo = (el, str, o = {}) => {
    const { dur = 1.1, stagger = 0.07, instant = false, ease = 'power3.out' } = o;
    let vis = el.querySelector('.odo__vis');
    if (!vis) {
      el.textContent = '';
      vis = mk('span', 'odo__vis');
      Array.from(str).forEach(() => {
        const col = mk('span', 'odo__col'); const strip = mk('span', 'odo__strip');
        for (let n = 0; n < 10; n++) { const s = mk('span'); s.textContent = n; strip.append(s); }
        col.append(strip); vis.append(col);
      });
      el.append(vis);
    }
    const cols = Array.from(vis.children);
    cols.forEach((col, i) => {
      const y = -(+str[i] || 0) * 10;
      if (instant) gsap.set(col.firstChild, { yPercent: y });
      else gsap.to(col.firstChild, { yPercent: y, duration: dur, ease, delay: (cols.length - 1 - i) * stagger, overwrite: true });
    });
  };

  /* เอฟเฟกต์ pmnStory: สร้าง timeline ที่ผูกกับการเลื่อนของส่วนนี้ แล้วคืน timeline นั้น
     scrub = จำนวนวินาทีที่ภาพไหลตามการเลื่อน (0.6) หรือ true = ตามการเลื่อนพอดี ไม่ไหลต่อ */
  const story = (cfg) => {
    sec.classList.add('is-scrub');
    video.pause();
    video.preload = 'none'; // วิดีโอเหลือหน้าที่เดียวคือเป็นภาพแรกอยู่ข้างใต้ ไม่ต้องโหลดตัวไฟล์
    // การเลื่อนเดินภาพทีละเฟรม ทั้งขาลงและขาขึ้น: ภาพนิ่งเรียงลำดับวาดลงผืนผ้าใบที่วางทับวิดีโอพอดี
    // (การกรอ <video> ไม่ตรงเฟรม: ไฟล์มีคีย์เฟรมแค่ 31 จาก 364 เฟรม และ iOS Safari ไม่วาดเฟรมที่กรอ)
    // สามชุด: จอสัมผัสแนวตั้งใช้ฉบับ 9:16 · จอสัมผัสแนวนอนใช้ชุดเล็ก · จอที่ใช้เมาส์ใช้ชุดคมชัด
    const ds = video.dataset;
    const tall = !!ds.portraitFrames && innerWidth / innerHeight < 0.9;
    const touch = !FINE || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
    if (tall && ds.portraitPoster) video.poster = ds.portraitPoster;
    const seq = tall ? { n: +ds.portraitCount, pat: ds.portraitFrames }
      : !touch && ds.hdFrames ? { n: +ds.hdCount, pat: ds.hdFrames }
        : { n: +ds.frameCount, pat: ds.frames };
    seq.imgs = []; seq.at = -1;
    const canvas = mk('canvas', 'reel__seq');
    canvas.setAttribute('aria-hidden', 'true');
    video.after(canvas);
    const cx = canvas.getContext('2d');
    let shown = -1; let lastT = -1;
    const proxy = { t: 0 };
    // โหลดเฟรมทุกสิบเฟรมก่อน ทั้งเรื่องจึงเลื่อนดูได้คร่าว ๆ ทันที แล้วค่อยเติมเฟรมระหว่างกลาง
    const loadSeq = () => {
      const order = []; const seen = new Set();
      [10, 5, 1].forEach((step) => { for (let i = 0; i < seq.n; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); } });
      let k = 0;
      const next = () => {
        if (k >= order.length) return;
        const i = order[k++]; const img = new Image();
        img.decoding = 'async';
        img.onload = () => { seq.imgs[i] = img; next(); };
        img.onerror = next;
        img.src = seq.pat.replace('{n}', String(i + 1).padStart(3, '0'));
      };
      for (let c = 0; c < 6; c++) next();
    };
    const drawSeq = () => {
      // เฟรมของตำแหน่งเลื่อนนี้ หรือเฟรมที่ใกล้ที่สุดเท่าที่โหลดมาแล้ว
      const at = Math.round(proxy.t * (seq.n - 1));
      let best = -1;
      for (let dd = 0; dd < seq.n && best < 0; dd++) {
        if (seq.imgs[at - dd]) best = at - dd; else if (seq.imgs[at + dd]) best = at + dd;
      }
      if (best < 0 || best === seq.at || !canvas.width) return;
      seq.at = best;
      canvas.dataset.frame = best + 1; // เฟรมที่แสดงอยู่ (ไว้ตรวจ)
      cx.drawImage(seq.imgs[best], 0, 0, canvas.width, canvas.height);
    };
    // ส่วนนี้อยู่ถัดจากส่วนแรก จึงเริ่มโหลดเมื่อผู้ชมเริ่มเลื่อน หรือหลังหน้าโหลดเสร็จครู่หนึ่ง (ไม่แย่งเน็ตกับส่วนแรก)
    // ผู้ชมที่เปิดโหมดประหยัดเน็ตโหลดเมื่อเริ่มเลื่อนเท่านั้น
    let begun = false;
    const begin = () => { if (begun) return; begun = true; loadSeq(); };
    addEventListener('scroll', begin, { once: true, passive: true });
    if (scrollY > 0) begin();
    else if (!(navigator.connection && navigator.connection.saveData)) {
      if (d.readyState === 'complete') setTimeout(begin, 1200); else addEventListener('load', () => setTimeout(begin, 1200), { once: true });
    }

    // ภาพอยู่เต็มพื้นหลัง: จอแนวนอนภาพคลุมทั้งจอ จอแนวตั้งที่ใช้ภาพแนวนอนเป็นแถบกว้างกว่าจอเล็กน้อย จัดตำแหน่งด้วย data-focus
    const film = { top: 0, h: 0, band: false };
    const focus = parseFloat(video.dataset.focus) || 0.5;
    const fit = () => {
      const W = sticky.clientWidth; const H = sticky.clientHeight; const ar = tall ? 9 / 16 : 16 / 9;
      film.band = !tall && W / H < 0.9;
      let w; let h; let left;
      if (film.band) {
        w = W * 1.12; h = w / ar;
        left = Math.min(0, Math.max(W - w, W / 2 - w * focus));
      } else {
        w = Math.max(W, H * ar); h = w / ar; left = (W - w) / 2;
      }
      film.top = film.band ? parseFloat(getComputedStyle(sticky).paddingTop) || 0 : (H - h) * 0.46; film.h = h;
      Object.assign(video.style, { left: `${left}px`, top: `${film.top}px`, width: `${w}px`, height: `${h}px` });
      Object.assign(canvas.style, { left: `${left}px`, top: `${film.top}px`, width: `${w}px`, height: `${h}px` });
      // ผืนผ้าใบไม่ต้องละเอียดกว่าภาพที่จะวาดลงไปมากนัก
      const r = Math.min(devicePixelRatio || 1, 2, 2048 / w);
      const cw = Math.round(w * r); const ch = Math.round(h * r);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; seq.at = -1; } // เปลี่ยนขนาดแล้วผืนผ้าใบถูกล้าง ต้องวาดใหม่
      box.classList.toggle('is-band', film.band);
      box.classList.toggle('is-tall', tall);
      // บนมือถือ คำบรรยายตามใต้แถบภาพทันที ภาพกับคำจึงอ่านเป็นก้อนเดียว
      if (caption) Object.assign(caption.style, film.band ? { top: `${film.top + h + 20}px`, bottom: 'auto' } : { top: '', bottom: '' });
    };
    // กรอบเริ่มต้น เป็นสี่เหลี่ยมด้านขนานตามความเอียงของโลโก้
    const geo = () => {
      fit();
      const cs = getComputedStyle(sticky);
      const pl = parseFloat(cs.paddingLeft); const pr = parseFloat(cs.paddingRight);
      const pt = parseFloat(cs.paddingTop); const pb = parseFloat(cs.paddingBottom);
      const W = sticky.clientWidth; const H = sticky.clientHeight;
      if (isDesk()) {
        const gap = parseFloat(cs.columnGap) || 0;
        const col = (W - pl - pr - gap * 11) / 12;
        return { W, H, x0: pl, x1: pl + col * 9 + gap * 8, y0: pt, y1: H - pb };
      }
      if (film.band) return { W, H, x0: pl, x1: W - pr, y0: film.top, y1: Math.min(film.top + film.h, H - pb - (caption ? caption.offsetHeight + 16 : 0)) };
      return { W, H, x0: pl, x1: W - pr, y0: pt, y1: H - pb - (caption ? caption.offsetHeight + 16 : 0) };
    };
    const framed = () => {
      const g = geo(); const s = Math.min((g.y1 - g.y0) * SL, (g.x1 - g.x0) * 0.2);
      return `polygon(${g.x0 + s}px ${g.y0}px, ${g.x1}px ${g.y0}px, ${g.x1 - s}px ${g.y1}px, ${g.x0}px ${g.y1}px)`;
    };
    const opened = () => { const g = geo(); return `polygon(0px 0px, ${g.W}px 0px, ${g.W}px ${g.H}px, 0px ${g.H}px)`; };
    const quiet = caption ? Array.from(caption.querySelectorAll('p, .reel__label')) : [];
    const rule = $('.reel__meter');
    if (meter) setOdo(meter, '000', { instant: true });
    const tl = gsap.timeline({ scrollTrigger: { trigger: $('.reel-sec__track'), start: 'top top', end: 'bottom bottom', scrub: cfg.scrub, invalidateOnRefresh: true } });
    tl.fromTo(box, { clipPath: framed }, { clipPath: opened, ease: 'power2.inOut', duration: 0.62 }, 0.06)
      .fromTo([video, canvas], { scale: 1.12 }, { scale: 1, ease: 'power1.out', duration: 0.62 }, 0.06)
      .to(proxy, { t: 1, ease: 'none', duration: 0.76 }, 0.1)
      // คำบรรยายไปจบอยู่บนภาพ สีเทาจึงเปลี่ยนเป็นขาว
      .to(quiet, { color: '#fff', ease: 'none', duration: 0.16 }, 0.16)
      .to(rule, { borderTopColor: 'rgba(255,255,255,.45)', ease: 'none', duration: 0.16 }, 0.16)
      .to({}, { duration: 0.14 });
    // PMN มาถึงตอนเรื่องเปลี่ยนฉาก: ตรายางลงมา ประทับตรา PMN สีขาวลงบนภาพ แล้วยกออก
    const stamp = $('.reel__stamp');
    if (stamp) {
      const tool = $('.reel__stamp-tool', stamp); const print = $('.reel__stamp-print', stamp);
      tl.fromTo(tool, { autoAlpha: 0, yPercent: -160 }, { autoAlpha: 1, yPercent: 0, ease: 'power2.in', duration: 0.07 }, 0.26)
        .fromTo(print, { autoAlpha: 0, scale: 1.3, rotate: -12 }, { autoAlpha: 1, scale: 1, rotate: -6, ease: 'power3.inOut', duration: 0.035 }, 0.33)
        .to(tool, { yPercent: -180, autoAlpha: 0, ease: 'power2.out', duration: 0.08 }, 0.36)
        // ตราจางออกก่อนกล้องพุ่งเข้าหน้าจอสรุป จึงไม่บังระบบที่มันเพิ่งแนะนำ
        .to(print, { autoAlpha: 0, scale: 0.92, ease: 'power1.in', duration: 0.05 }, 0.54);
    }
    // ภาพตามค่า proxy ทุกเฟรม ไม่ผูกกับ callback ของ tween เพราะ ScrollTrigger refresh (ฟอนต์ รูป) คืนค่า timeline เงียบ ๆ
    gsap.ticker.add(() => {
      drawSeq(); // ทุกรอบ: เฟรมที่เพิ่งมาถึงอาจใกล้กว่าเฟรมที่โชว์อยู่
      if (proxy.t === lastT) return;
      lastT = proxy.t;
      const pc = Math.round(proxy.t * 100);
      if (meter && pc !== shown) { shown = pc; setOdo(meter, String(pc).padStart(3, '0'), { dur: 0.25, stagger: 0.02, ease: 'power2.out', instant: cfg.scrub === true }); }
    });
    return tl;
  };
  gsap.registerEffect({ name: 'pmnStory', defaults: { scrub: 0.6 }, effect: (_targets, cfg) => story(cfg) });
  gsap.effects.pmnStory(sec, { scrub: RM ? true : 0.6 });
  // สไตล์ที่โหลดซ้ำหลังเน็ตสะดุด (สคริปต์ again ใน <head>) เปลี่ยนความสูงของหน้า
  addEventListener('pmn-css', () => ScrollTrigger.refresh());
})();
