// วางวิดีโอตัวละครที่ตัดพื้นหลังแล้วแทนภาพนิ่ง ถ้าเครื่องผู้ชมเล่นไม่ได้หรือขอลดการเคลื่อนไหว เห็นภาพยืนยิ้มที่อยู่ใน HTML แทน
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, src = '/assets/site/video/pmn-mascot.mp4?v=4', more = '/assets/site/video/pmn-mascot-2.mp4?v=3';
const paused = () => document.body.classList.contains('is-paused');
const whenSeen = (el, amount, fn) => new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); fn(); } }, { threshold: amount }).observe(el);
async function hero(mascot) {
  const box = document.querySelector('#char'), m = await mascot(box, { src, paused: paused() }); window.pmn = m;
  let round = 0, tap = 0, asked = false;
  // ไฟล์ท่าเพิ่มโหลดหลังทักทายจบแล้ว หน้าแรกจึงเปิดเร็วเท่าเดิม เครื่องที่เปิดโหมดประหยัดเน็ตใช้ท่าไหว้อย่างเดียว
  m.onframe = state => { if (state === 'rest' && !asked) { asked = true; if (!navigator.connection?.saveData) m.more(more).catch(x => console.warn('ใช้ท่าไหว้อย่างเดียว', x)); } };
  const act = name => m.act(name) || m.act('wai');
  whenSeen(box, .3, m.begin);
  setInterval(() => { if (!paused() && !document.hidden && act(round % 2 ? 'wai' : 'cheer')) round++; }, 23000);   // ยิ้มจิ้มแก้มสลับกับไหว้
  box.addEventListener('click', () => { if (act(['cheer', 'wave', 'wai'][tap % 3])) tap++; });
  addEventListener('pmn-pause', e => m.pause(e.detail));
}
// ส่วนลงทะเบียน: โบกมือทักทายอย่างเดียว ตอนเลื่อนมาถึง (เว้นอย่างน้อย 12 วินาที) ตอนแตะตัวละคร และตอนกรอกฟอร์มครบ
async function join(mascot) {
  const box = document.querySelector('#join .join__3d'), m = await mascot(box, { src, paused: paused(), start: 'rest' }); window.pmn2 = m;
  addEventListener('pmn-pause', e => m.pause(e.detail));
  if (!navigator.connection?.saveData) await m.more(more).catch(x => console.warn('ยืนยิ้มอย่างเดียว', x));
  let last = -1e9; const wave = () => { if (m.act('wave')) last = performance.now(); };
  new IntersectionObserver(e => { if (e.at(-1).isIntersecting) { m.begin(); if (performance.now() - last > 12000) wave(); } }, { threshold: .5 }).observe(box);
  box.addEventListener('click', wave);
  addEventListener('pmn-sent', wave);
}
const start = async () => {
  if (still) return;
  try {
    const { mascot } = await import('./mascot.js?v=8'); await hero(mascot);
    const box = document.querySelector('#join'); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); join(mascot).catch(x => console.warn('ใช้ภาพนิ่งแทน', x)); } }, { rootMargin: '600px' }).observe(box);
  } catch (x) { console.warn('ใช้ภาพนิ่งแทน', x); }
};
document.readyState === 'complete' ? start() : addEventListener('load', start);
