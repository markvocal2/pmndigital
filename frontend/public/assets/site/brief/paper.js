// กระดาษจำลองที่กรอกแล้วเห็นตัวหนังสือลงช่องทันที ใช้ร่วมกันของใบ 50 ทวิ (wht.js) และแบบเยี่ยมบ้าน (visit.js)
// ทุกอย่างอยู่ในหน้านี้เท่านั้น ไม่บันทึก ไม่ส่งออก ไม่มีปุ่มพิมพ์หรือดาวน์โหลด และมีคำว่า "ตัวอย่าง" ทับบนใบเสมอ
// ตำแหน่งเป็น [ซ้าย, บน, กว้าง, สูง, ข้อความ, 'c' กลาง | 'r' ชิดขวา] หน่วย point ของหน้ากระดาษ 595×842
import { T, esc } from './erp-view.js?v=4';

export const field = (k, label, html, wide = '') => `<div class="fd ${wide}"><label for="w-${k}">${label}</label>${html}</div>`;
export const text = (V, k, more = '') => `<input id="w-${k}" data-w="${k}" type="text" value="${esc(V[k])}" autocomplete="off" spellcheck="false" ${more}>`;
export const select = (V, k, list) => `<select id="w-${k}" data-w="${k}">${list.map(([v, t]) => `<option value="${v}"${String(V[k]) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
export const seg = (V, k, label, list) => `<fieldset class="fd"><legend>${label}</legend><div class="seg" style="--n:${list.length}">${list.map(([v, t]) => `<label><input type="radio" name="w-${k}" data-w="${k}" value="${v}"${V[k] === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;

// D: { V, img, title, name, about, fields(), marks(), area, draw(q), input?(k, el), focus?(k, el), blur?(k, el) }
export const make = D => {
  let last = {};
  const sheet = `<img src="${D.img}" width="1680" height="2378" alt="" draggable="false"><div class="a4__ink"></div><div class="a4__wm" aria-hidden="true"><span>ตัวอย่าง</span><span>ตัวอย่าง</span><span>ตัวอย่าง</span></div>`;
  const ink = fresh => Object.entries(D.marks()).map(([k, l]) => l.map(([x, y, w, h, t, al = ''], i) => { const key = k + i, hot = fresh && last[key] !== String(t) && t !== ''; last[key] = String(t); return `<b class="${al}${hot ? ' is-new' : ''}" style="left:${(x / 5.95).toFixed(3)}%;top:${(y / 8.42).toFixed(3)}%;width:${(w / 5.95).toFixed(3)}%;height:${(h / 8.42).toFixed(3)}%">${esc(t)}</b>`; }).join('')).join('');
  const shrink = box => { for (const b of box.children) { const k = b.clientWidth / b.scrollWidth; if (!b.matches('.c, .r') && k < .995) b.style.fontSize = `calc(100cqw * ${(9.4 * k).toFixed(2)} / 595)`; } };   // ข้อความยาวเกินช่อง ย่อตัวหนังสือให้พอดีบรรทัด
  const html = () => `<div class="win__bar"><h3>${D.title}</h3></div><div class="wht">
 <div class="wht__p"><div class="paper"><div class="a4" role="img" aria-label="${D.name} ตามที่กรอก">${sheet}</div></div></div>
 <div class="wht__f">${D.fields()}</div></div>
 <p class="win__hint">${T(D.about)}</p>`;
  const mount = (root, { still }) => {
    const paper = root.querySelector('.paper'), page = root.querySelector('.a4'), box = page.querySelector('.a4__ink'), q = s => root.querySelector(s), stop = new AbortController(), on = (type, f) => root.addEventListener(type, f, { signal: stop.signal });
    let area = 'all', back = 0;
    // กล้อง: กรอกช่องไหน กระดาษเลื่อนไปขยายตรงช่องนั้น เลิกกรอกแล้วถอยออกมาเห็นทั้งใบ · area มีชุดที่สองสำหรับกระดาษเตี้ยบนมือถือได้
    const aim = (name, jump = still) => {
      area = name; const w = paper.clientWidth, h = paper.clientHeight; if (!w || !h) return; const s0 = Math.min(w / 595, h / 842), R = name === 'all' ? [0, 0, 595, 842] : D.area[name], [x, y, aw, ah] = Array.isArray(R[0]) ? R[+(h < 300)] : R;
      page.style.width = 595 * s0 + 'px'; const k = name === 'all' ? s0 : Math.min(w / aw, h / ah, 2.3), fit = (c, size, view) => size * k <= view ? (view - size * k) / 2 : Math.min(0, Math.max(view - size * k, view / 2 - c * k));
      page.style.transition = jump ? 'none' : ''; page.style.transform = `translate(${fit(x + aw / 2, 595, w)}px,${fit(y + ah / 2, 842, h)}px) scale(${k / s0})`;
    };
    const put = fresh => { box.innerHTML = ink(fresh); shrink(box); D.draw(q); };
    on('input', e => { const el = e.target, k = el.dataset.w; if (!k) return; D.input?.(k, el); D.V[k] = el.type === 'checkbox' ? el.checked : el.value; put(true); if (area !== k) aim(k); });
    on('focusin', e => { const k = e.target.dataset.w; if (!k) return; clearTimeout(back); aim(k); D.focus?.(k, e.target); });
    on('focusout', e => { if (e.target.dataset.w) D.blur?.(e.target.dataset.w, e.target); clearTimeout(back); back = setTimeout(() => aim('all'), 900); });
    const ro = new ResizeObserver(() => aim(area, true)); ro.observe(paper); put(false); aim('all', true);
    return () => { stop.abort(); ro.disconnect(); clearTimeout(back); };
  };
  return { html, mount, preset: D.preset || (() => {}) };
};
