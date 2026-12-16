// จอ ERP จำลองที่ลองใช้ได้: เปลี่ยนประเภทธุรกิจ กดเมนู เพิ่มรายการ ส่งงานไปขั้นถัดไป ใช้เครื่องมือของแต่ละธุรกิจ และกรอกใบ 50 ทวิ ทุกอย่างอยู่ในหน้านี้เท่านั้น
import { ORG, FIRST, T, esc, icon, col, status, menu, flow, cell, body, bump, main } from './erp-view.js?v=4';
import * as wht from './wht.js?v=4';
import * as visit from './visit.js?v=2';
import * as tool from './try.js?v=3';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, EASE = 'cubic-bezier(.2,.8,.2,1)', paused = () => document.body.classList.contains('is-paused');
const DOC = { wht, visit }, docOf = o => ORG[o].doc || 'wht';
const sec = document.querySelector('#custom-erp'), $ = s => sec.querySelector(s), win = $('.win'), pane = $('.win__main'), list = $('.win__menu'), pick = $('.erp__pick'), thumb = $('.erp__thumb'), note = $('.erp__note'), stage = $('.erp__stage'), say = $('.erp__say'), open = $('[data-open]'), btns = [...pick.querySelectorAll('button')];
let org = FIRST, scr = ORG[FIRST].main, sel = 0, off = null;
const S = () => ORG[org].scr[scr], fresh = new Set();   // fresh: เมนูที่มีของใหม่จากเครื่องมือ ยังไม่ได้เปิดดู
const dots = () => { for (const b of list.querySelectorAll('button')) b.toggleAttribute('data-new', fresh.has(org + '/' + b.dataset.scr)); };

/* ---------- วาดหน้าจอ ---------- */
const items = () => [...win.querySelectorAll('.win__menu li, .flow li')], key = li => li.parentNode.className + li.dataset.k;
const fade = (els, y, gap, wait = 0) => [...els].forEach((el, i) => el.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration: 460, delay: wait + i * gap, easing: EASE, fill: 'backwards' }));
const slide = () => { const b = btns.find(x => x.getAttribute('aria-checked') === 'true'); Object.assign(thumb.style, { width: b.offsetWidth + 'px', height: b.offsetHeight + 'px', transform: `translate(${b.offsetLeft}px,${b.offsetTop}px)` }); };
const show = (o, s, move = !still) => {
  if (o === org && s === scr) return; const other = o !== org, tall = win.offsetHeight;
  const at = win.getBoundingClientRect(), old = new Map(items().map(li => { const r = li.getBoundingClientRect(); return [key(li), [r.left - at.left, r.top - at.top]]; }));
  off?.(); off = null; org = o; scr = s; sel = 0; win.dataset.org = o; const O = ORG[o], D = S();
  $('.win__name').textContent = O.name; if (other) list.innerHTML = menu(O, s); else for (const b of list.querySelectorAll('button')) b.dataset.scr === s ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  fresh.delete(o + '/' + s); dots(); win.classList.toggle('is-wht', !!D.doc);
  if (D.doc) { const d = DOC[D.doc]; d.preset(O.pay); pane.innerHTML = d.html(); off = d.mount(pane, { still }); } else if (D.tool) { pane.innerHTML = tool.html(D); off = tool.mount(pane, D, { org: o, done }); } else pane.innerHTML = main(D, 0);
  note.firstElementChild.innerHTML = T(D.doc ? O.docNote : D.tool ? O.toolNote : O.note); open.textContent = O.tool && !D.tool ? O.toolGo : O.docGo || 'ลองกรอกใบ\u00a050\u00a0ทวิ';
  for (const b of btns) { const on = b.dataset.org === o; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; } slide();
  if (!move) return; let late = 0;                 // ชิ้นที่มีอยู่แล้วเลื่อนไปที่ใหม่ ชิ้นใหม่ค่อย ๆ โผล่ตามลำดับ
  if (Math.abs(win.offsetHeight - tall) > 4) win.animate([{ height: tall + 'px', minHeight: 0 }, { height: win.offsetHeight + 'px', minHeight: 0 }], { duration: 480, easing: EASE });
  for (const li of items()) {
    const r = li.getBoundingClientRect(), p = old.get(key(li));
    if (p) { if (other) li.animate([{ transform: `translate(${p[0] - r.left + at.left}px,${p[1] - r.top + at.top}px)` }, { transform: 'none' }], { duration: 640, easing: EASE }); } else li.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 90 + late++ * 45, easing: EASE, fill: 'backwards' });
  }
  fade(pane.querySelectorAll('tbody tr, .wht__p, .wht__f > *, .try__a > *, .try__b > *'), 10, D.doc || D.tool ? 35 : 70, other ? 260 : 60); note.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
};

/* ---------- ลองใช้ ---------- */
const choose = i => { if (!S().flow) return; sel = i; pane.querySelectorAll('tbody tr').forEach(tr => tr.classList.toggle('is-sel', +tr.dataset.r === i)); pane.querySelector('.flow').innerHTML = flow(S(), S().rows[i][3]); };
const redraw = () => { pane.querySelector('tbody').innerHTML = body(S(), sel); if (S().flow) choose(sel); };
const step = (tr, b) => {
  const i = +tr.dataset.r, r = S().rows[i]; r[3]++; b.parentNode.innerHTML = cell(S(), r); choose(i); say.textContent = `${r[0]} ${status(S(), r)[0]}`;
  const st = tr.querySelector('.st'); if (st.matches('button')) st.focus({ preventScroll: true }); else { tr.tabIndex = -1; tr.focus({ preventScroll: true }); }
  if (!still) { st.animate([{ opacity: 0, transform: 'translateX(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE }); pane.querySelector('.flow .now i, .flow li:last-child.done i')?.animate([{ transform: 'scale(.5)' }, { transform: 'scale(1)' }], { duration: 420, easing: EASE }); }
};
const compose = () => {
  if (pane.querySelector('.win__new')) return pane.querySelector('.win__new :is(input, select)').focus(); const s = S(), tr = document.createElement('tr'); tr.className = 'win__new';
  tr.innerHTML = s.cols.map((c, i) => { const { name, kind, arg } = col(c), id = 'n-' + i; return `<td><label for="${id}">${name}</label>${kind === '@' ? `<output id="${id}">${arg}</output>` : kind === ':' ? `<select id="${id}" data-i="${i}">${arg.split('|').map(x => `<option>${x}</option>`).join('')}</select>` : `<input id="${id}" data-i="${i}" type="text" value="${esc(s.eg[i])}" maxlength="${kind === '#' ? 9 : 28}" autocomplete="off" spellcheck="false"${kind === '#' ? ' inputmode="numeric"' : ''}>`}</td>`; }).join('')
    + `<td class="win__do"><button type="button" data-save>เพิ่ม</button><button type="button" data-cancel aria-label="ยกเลิก">${icon('x')}</button></td>`;
  const tb = pane.querySelector('tbody'); tb.prepend(tr); if (tb.children.length > 4) tb.lastElementChild.remove(); pane.querySelector('[data-add]').disabled = true;
  if (!still) fade([tr], -8, 0); const f = tr.querySelector('input, select'); f.focus({ preventScroll: true }); f.select?.();
};
const cancel = () => { redraw(); const a = pane.querySelector('[data-add]'); a.disabled = false; a.focus({ preventScroll: true }); };
const save = () => {
  const s = S(), tr = pane.querySelector('.win__new'), r = []; let miss = null;
  s.cols.forEach((c, i) => { const { kind, arg } = col(c), el = tr.querySelector(`[data-i="${i}"]`); if (!el) { r[i] = arg; return; } const v = el.value.trim(), n = v.replace(/[^\d]/g, ''); if (!(kind === '#' ? n : v)) miss ||= el; r[i] = kind === '#' ? (+n).toLocaleString('en-US') + (arg ? ' ' + arg : '') : v; });
  for (const el of tr.querySelectorAll('input')) el.removeAttribute('aria-invalid'); if (miss) { miss.setAttribute('aria-invalid', 'true'); say.textContent = 'ยังกรอกไม่ครบ'; miss.focus({ preventScroll: true }); return; }
  s.cols = s.cols.map(c => col(c).kind === '@' ? bump(c) : c); s.rows.unshift([...r, 0]); sel = 0; redraw(); pane.querySelector('[data-add]').disabled = false; say.textContent = `เพิ่ม ${r[0]} แล้ว`;
  const row = pane.querySelector('tbody tr'); (row.querySelector('button') || pane.querySelector('[data-add]')).focus({ preventScroll: true }); if (!still) row.animate([{ background: '#d3f26c' }, { background: 'transparent' }], { duration: 1500, easing: 'ease-out' });
};
win.addEventListener('click', e => {
  const b = e.target.closest('button'), tr = e.target.closest('tbody tr:not(.win__new)');
  if (b?.dataset.scr) { const inside = pane.contains(b); show(org, b.dataset.scr); if (inside) reveal(); } else if (b && 'add' in b.dataset) compose(); else if (b && 'save' in b.dataset) save(); else if (b && 'cancel' in b.dataset) cancel(); else if (b && 'next' in b.dataset) step(tr, b); else if (tr) choose(+tr.dataset.r);
});
win.addEventListener('keydown', e => { if (!e.target.closest('.win__new')) return; if (e.key === 'Enter' && e.target.matches('input, select')) { e.preventDefault(); save(); } if (e.key === 'Escape') cancel(); });
pane.addEventListener('focusin', e => { const tr = e.target.closest('tbody tr:not(.win__new)'); if (tr && S().flow && +tr.dataset.r !== sel) choose(+tr.dataset.r); });
const reveal = () => { const t = win.getBoundingClientRect().top; if (t < 90 || t > innerHeight * .4) scrollTo({ top: scrollY + t - 96, behavior: still ? 'auto' : 'smooth' }); list.querySelector('[aria-current]').focus({ preventScroll: true }); };
open.addEventListener('click', () => { stop(); show(org, S().tool ? docOf(org) : ORG[org].tool); reveal(); });
// ผลจากเครื่องมือวิ่งไปเมนูที่เกี่ยวข้อง ให้เห็นว่าคีย์ครั้งเดียว ข้อมูลไปถึงทุกฝ่าย
function done(r, from) {
  for (const k of r.to) fresh.add(org + '/' + k); say.textContent = r.text; const at = from.getBoundingClientRect(), x = at.left + at.width / 2, y = at.top + at.height / 2; if (still) return dots();
  r.to.forEach((k, i) => {
    const b = list.querySelector(`[data-scr="${k}"]`), q = b.getBoundingClientRect(); if (q.bottom < 70 || q.top > innerHeight) return dots(); const c = document.createElement('i'); c.className = 'erp-fly'; document.body.append(c);
    const to = [q.right - 20, q.top + q.height / 2], mid = [(x + to[0]) / 2, Math.min(y, to[1]) - 40], f = (p, s) => `translate(${p[0] - 7}px,${p[1] - 7}px) scale(${s})`;
    c.animate([{ transform: f([x, y], .4), opacity: 0 }, { transform: f([x, y], 1.2), opacity: 1, offset: .12 }, { transform: f(mid, 1.2), opacity: 1, offset: .55 }, { transform: f(to, .7), opacity: 1 }], { duration: 760, delay: i * 130, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }).finished.finally(() => { c.remove(); dots(); b.animate([{ background: 'rgba(211,242,108,.95)' }, { background: 'transparent' }], { duration: 900, easing: 'ease-out' }); });
  });
}

let hush = 0; const calm = () => { clearTimeout(hush); document.body.classList.add('erp-busy'); hush = setTimeout(() => { const a = document.activeElement; if (pane.contains(a) && a.matches('input[type="text"], input[type="date"], select')) calm(); else document.body.classList.remove('erp-busy'); }, 2500); };   // ปุ่มลอยกลับมาหลังหยุดใช้ 2.5 วินาที จึงไม่เด้งมาทับจังหวะแตะ
pane.addEventListener('pointerdown', calm); pane.addEventListener('focusin', calm);

/* ---------- จองความสูงเท่าแบบที่สูงที่สุด หน้าเว็บจึงไม่ขยับตอนสลับแบบหรือเพิ่มรายการ ---------- */
const fit = () => {
  const w = win.cloneNode(true), n = note.cloneNode(true); let hw = 0, hn = 0; w.classList.remove('is-wht');
  w.style.cssText = `position:absolute;visibility:hidden;transition:none;width:${win.offsetWidth}px`; n.style.cssText = `position:absolute;visibility:hidden;width:${note.offsetWidth}px`; for (const x of [w, n]) { x.removeAttribute('aria-live'); x.setAttribute('aria-hidden', 'true'); } stage.append(w, n);
  for (const O of Object.values(ORG)) for (const [k, s] of Object.entries(O.scr)) { n.firstElementChild.innerHTML = T(s.doc ? O.docNote : s.tool ? O.toolNote : O.note); hn = Math.max(hn, n.offsetHeight); if (s.doc || s.tool) continue; w.querySelector('.win__menu').innerHTML = menu(O, k); w.querySelector('.win__main').innerHTML = main({ ...s, rows: [...s.rows, ...s.rows].slice(0, 4) }); hw = Math.max(hw, w.offsetHeight); }
  w.remove(); n.remove(); win.style.minHeight = hw + 'px'; note.style.minHeight = hn + 'px';
};
let width = 0; const settle = () => { if (stage.clientWidth === width) return; width = stage.clientWidth; thumb.classList.remove('is-on'); fit(); slide(); requestAnimationFrame(() => thumb.classList.add('is-on')); };
new ResizeObserver(settle).observe(stage); const afresh = () => { width = 0; settle(); }; document.fonts?.ready.then(afresh); addEventListener('pmn-css', afresh);   // pmn-css = ไฟล์จัดหน้าที่โหลดหลุด กลับมาแล้ว

/* ---------- ครั้งแรกที่เลื่อนมาถึง: เปลี่ยนให้ดูครบทุกธุรกิจหนึ่งรอบ หยุดทันทีที่ผู้ชมเริ่มใช้ ---------- */
let timer = 0, over = false, seen = false, line = [];
function stop() { clearTimeout(timer); line = []; note.setAttribute('aria-live', 'polite'); }
const next = ms => { clearTimeout(timer); timer = setTimeout(() => { if (!line.length) return; if (paused() || document.hidden || over || !seen) return next(600); const o = line.shift(); show(o, ORG[o].main); if (line.length) next(4600); else stop(); }, ms); };
const go = o => { stop(); if (o !== org) show(o, S().doc ? docOf(o) : S().tool ? ORG[o].tool : ORG[o].main); };
pick.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.org); });
pick.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const b = btns[(btns.indexOf(document.activeElement) + d + btns.length) % btns.length]; go(b.dataset.org); b.focus(); });
win.addEventListener('pointerdown', stop); win.addEventListener('focusin', stop);
if (!still && !paused()) {
  line = ['whole', 'build', 'school', 'fact']; note.setAttribute('aria-live', 'off');
  stage.addEventListener('pointerenter', e => { over = e.pointerType === 'mouse'; }); stage.addEventListener('pointerleave', () => { over = false; });
  let began = false; new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; if (seen && !began) { began = true; next(3800); } }, { threshold: .45 }).observe(win);
}
