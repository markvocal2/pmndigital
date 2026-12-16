const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const paused = () => document.body.classList.contains('is-paused');

/* ---------- 5 เหตุผล: กดขีดฆ่าข้อที่ไม่ใช่ตัวเอง ตัวละครรับมุก ---------- */
// ตัวละคร: คืนฟังก์ชันสั่งท่า ถ้ายังทำท่าเดิมอยู่จะรอแล้วทำต่อให้
const girl = box => {
  let m = null, want = '', poll = 0;
  const load = async () => {
    const { mascot } = await import('../mascot.js?v=8'), c = await mascot(box, { src: '/assets/site/video/pmn-mascot.mp4?v=4', paused: paused(), start: 'rest' }); window.pmn3 = c;
    addEventListener('pmn-pause', e => c.pause(e.detail)); c.begin();
    if (!navigator.connection?.saveData) { await c.more('/assets/site/video/pmn-mascot-2.mp4?v=3'); m = c; }
  };
  if (!still) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); load().catch(x => console.warn('ใช้ภาพนิ่งแทน', x)); } }, { rootMargin: '600px' }).observe(box);
  return name => { want = name; clearInterval(poll); const t = () => { if (m && m.act(want)) clearInterval(poll); }; poll = setInterval(t, 250); t(); setTimeout(() => clearInterval(poll), 12000); };
};
const why = document.querySelector('#not-for-you'), act = girl(why.querySelector('.why__3d'));
const count = (n, on) => { const all = n === 5; why.querySelector('.why__if').hidden = all; why.querySelector('.why__all').hidden = !all; if (on && (all || n === 1)) act(all ? 'wave' : 'cheer'); };

const btns = [...why.querySelectorAll('.why__list button')];
for (const b of btns) b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); count(btns.filter(x => x.getAttribute('aria-pressed') === 'true').length, on); });
