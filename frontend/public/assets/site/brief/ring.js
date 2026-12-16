// การ์ดติดต่อวิ่งรอบตัวละคร: หมุนมุมเดียว (--at) ตำแหน่งและขนาดของการ์ดอยู่ใน ring.css
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, paused = () => document.body.classList.contains('is-paused');
const box = document.querySelector('.ringed'), cards = [...box.querySelectorAll('.ring li')], N = cards.length, STEP = 360 / N;
if (CSS.supports('container-type: inline-size') && CSS.supports('width: calc(sin(45deg) * 1px)')) {
  let at = 0, to = 0, v = 0, stiff = 15, raf = 0, clock = 0, timer = 0, seen = false, over = false, drag = null, moved = false;
  const mod = i => ((i % N) + N) % N, phone = () => box.clientWidth <= 600, front = () => mod(Math.round(to / STEP));
  const put = () => {
    const f = mod(Math.round(at / STEP)), off = phone() ? 0 : -45;
    cards.forEach((c, i) => { c.style.setProperty('--at', at.toFixed(2) + 'deg'); c.classList.toggle('is-front', i === f); c.classList.toggle('is-back', Math.cos((i * STEP + off - at) * Math.PI / 180) < -.05); });
  };
  const frame = t => {                              // สปริง: จับหยุดหรือปัดซ้ำกลางทางได้โดยไม่กระตุก
    const dt = Math.min((t - clock) / 1000, .04); clock = t;
    if (!drag) for (let n = 0; n < 4; n++) { v += (stiff * (to - at) - 2 * Math.sqrt(stiff) * v) * dt / 4; at += v * dt / 4; }
    if (!drag && Math.abs(to - at) < .04 && Math.abs(v) < .1) { at = to; v = 0; stiff = 15; raf = 0; put(); box.classList.remove('is-run'); return; }
    put(); raf = requestAnimationFrame(frame);
  };
  const run = () => { if (still) { at = to; put(); } else if (!raf) { box.classList.add('is-run'); clock = performance.now(); raf = requestAnimationFrame(frame); } };
  const turn = d => { to += d * STEP; run(); }, face = i => { let d = mod(i - front()); if (d > N / 2) d -= N; if (d) turn(d); };

  // วิ่งต่อเองทีละช่วง หยุดรอเมื่อชี้ จับ หรือเลื่อนแป้นพิมพ์มาที่การ์ด เพื่อให้กดโดนเสมอ
  const auto = ms => { clearTimeout(timer); timer = setTimeout(() => { if (seen && !over && !drag && !paused() && !document.hidden) turn(1); auto(4000); }, ms); };
  if (!still) {
    let first = true;
    new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; if (seen && first) { first = false; if (!paused()) { at = to - 360; stiff = 6; run(); } auto(6200); } }, { threshold: .35 }).observe(box);
  }
  cards.forEach((c, i) => {
    c.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') over = true; }); c.addEventListener('pointerleave', () => { over = false; });
    c.addEventListener('focusin', e => { if (!e.target.matches(':focus-visible')) return; over = true; if (phone()) face(i); }); c.addEventListener('focusout', () => { over = false; });
    c.querySelector('button.ring__mini')?.addEventListener('click', () => { face(i); auto(7000); });
  });

  box.addEventListener('dragstart', e => e.preventDefault());
  box.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);       // ปัดแล้วปล่อยบนการ์ด ไม่ใช่การกดลิงก์
  box.addEventListener('pointerdown', e => { moved = false; if (e.button || e.target.closest('.stage__foot')) return; drag = { x: e.clientX, from: at, t: performance.now(), px: e.clientX, speed: 0 }; v = 0; });
  addEventListener('pointermove', e => {
    if (!drag) return; const k = 57.3 / (box.clientWidth * .4); if (!moved && Math.abs(e.clientX - drag.x) < 7) return;
    if (!moved) { moved = true; box.classList.add('is-drag'); drag.x = e.clientX; drag.from = at; }
    const t = performance.now(), dt = Math.max(t - drag.t, 1); drag.speed = .7 * drag.speed + .3 * (e.clientX - drag.px) / dt; drag.px = e.clientX; drag.t = t;
    at = drag.from - (e.clientX - drag.x) * k; to = at; run(); if (still) put();
  });
  const drop = () => {
    if (!drag) return; const k = 57.3 / (box.clientWidth * .4), s = performance.now() - drag.t > 90 ? 0 : drag.speed, from = drag.from; drag = null; box.classList.remove('is-drag'); auto(7000);
    if (moved) { v = -s * 1000 * k; const d = (at - s * 170 * k - from) / STEP; to = (Math.round(from / STEP) + (Math.abs(d) < .18 ? 0 : Math.sign(d) * Math.max(1, Math.round(Math.abs(d))))) * STEP; setTimeout(() => { moved = false; }, 0); run(); }
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  put(); window.pmnRing = { state: () => ({ at, to, front: front(), run: !!raf }) };
}
