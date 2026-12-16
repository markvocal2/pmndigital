// ส่วนที่ต่อกับระบบจริงของทุกหน้า: ส่งฟอร์ม นับยอดอ่าน และส่งคำถามจากหน้าต่างถาม PMN ไปที่ฟอร์มติดต่อ   โหลดก่อนสคริปต์ของดีไซน์
(() => {
  const nb = t => { const s = document.createElement('span'); s.className = 'nb'; s.textContent = t; return s; };
  const words = (el, ...parts) => el.replaceChildren(...parts.flatMap(p => [typeof p === 'string' ? nb(p) : p, ' ']));

  /* ฟอร์มที่มี data-send: ตรวจช่อง ส่งไปที่ API บอกผล */
  const wrong = i => !i.checkValidity() || (i.required && !i.value.trim());
  const mark = (i, b) => { i.closest('label')?.classList.toggle('bad', b); b ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); };
  document.addEventListener('input', e => { const i = e.target; if (i.closest?.('form[data-send]') && i.getAttribute('aria-invalid') && !wrong(i)) mark(i, false); });
  document.addEventListener('submit', async e => {
    const f = e.target.closest('form[data-send]'); if (!f) return;
    e.preventDefault(); if (f.dataset.busy) return;
    const say = f.querySelector('.form__say'), btn = f.querySelector('button.btn');
    const bad = [...f.querySelectorAll('input:not([type=hidden]), textarea')].filter(i => { const b = wrong(i); mark(i, b); return b; });
    if (bad.length) { bad[0].focus(); return; }
    const data = {}; new FormData(f).forEach((v, k) => { v = String(v).trim(); if (v) data[k] = v; });
    const svc = f.elements.service; if (svc) data.service = svc.selectedOptions[0].textContent.trim();
    if (data.plan) { data.message = `แพ็กเกจที่สนใจ: ${f.querySelector('.form__plan b').textContent}${data.message ? '\n\n' + data.message : ''}`; } delete data.plan;
    f.dataset.busy = 1; btn.disabled = true; say.classList.remove('is-ok', 'is-bad'); words(say, 'กำลังส่ง');
    try {
      const r = await fetch(f.dataset.send, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!r.ok) throw r.status;
      f.reset(); const chip = f.querySelector('.form__plan'); if (chip) { chip.hidden = true; f.elements.plan.value = ''; }
      say.classList.add('is-ok'); words(say, ...f.dataset.ok.split(' ')); dispatchEvent(new CustomEvent('pmn-sent', { detail: f }));
    } catch (x) {
      const tel = document.querySelector('.foot a[href^="tel:"]').cloneNode(true); say.classList.add('is-bad');
      words(say, ...(x === 429 ? ['ส่งถี่เกินไป', 'รอสักครู่แล้วลองใหม่'] : x === 400 ? ['ส่งไม่สำเร็จ', 'ลองตรวจข้อมูลที่กรอกอีกครั้ง'] : ['ส่งไม่สำเร็จ', 'ข้อมูลยังไม่ถึงทีมงาน', 'ลองอีกครั้ง']), 'หรือโทร', tel);
    } finally { delete f.dataset.busy; btn.disabled = false; }
  });

  /* ถาม PMN: คำถามที่พิมพ์เองส่งต่อถึงทีมงานผ่านฟอร์มติดต่อ */
  window.pmnAsk = (text, team) => { const s = document.createElement('span'), a = document.createElement('a'); a.href = '/contact'; a.dataset.ask = text; a.textContent = 'ส่งคำถามนี้ถึงทีมงาน'; s.append(nb('เรื่องนี้ให้ทีมงานตอบ'), ' ', nb('จะได้คำตอบที่ตรงกว่า')); const r = document.createElement('span'); r.className = 'to'; r.append(a); s.append(r, ...team.childNodes); return s; };
  const put = t => { const box = document.querySelector('.hello .form textarea'); if (!box) return false; box.value = t; box.closest('form').scrollIntoView({ block: 'center' }); box.closest('form').elements.name.focus({ preventScroll: true }); return true; };
  document.addEventListener('click', e => { const a = e.target.closest?.('a[data-ask]'); if (!a) return; if (put(a.dataset.ask)) { e.preventDefault(); document.querySelector('.askp__x').click(); } else try { sessionStorage.setItem('pmn-ask', a.dataset.ask); } catch {} });
  document.addEventListener('DOMContentLoaded', () => { try { const t = sessionStorage.getItem('pmn-ask'); if (t && put(t)) sessionStorage.removeItem('pmn-ask'); } catch {} });

  /* ลิงก์ของหน้าแรกเดิมที่แชร์ไปแล้ว หรืออยู่ในโปรโมชัน ยังพาไปส่วนเดียวกัน */
  const was = { register: 'join', pricing: 'price', articles: 'news' };
  const move = () => { const h = location.hash.slice(1), to = was[h]; if (to && !document.getElementById(h) && document.getElementById(to)) location.replace('#' + to); };
  addEventListener('hashchange', move); document.addEventListener('DOMContentLoaded', move);

  /* ยอดอ่านบทความ: ครั้งเดียวต่อเรื่องต่อการเปิดเบราว์เซอร์ */
  const slug = document.body.dataset.view, key = 'pmn_viewed_' + slug;
  if (slug) try { if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, '1'); const p = new URLSearchParams(location.search), g = k => p.get(k) || undefined;
    fetch(`/api/public/articles/${encodeURIComponent(slug)}/view`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ referrer: document.referrer || undefined, path: location.pathname, utmSource: g('utm_source'), utmMedium: g('utm_medium'), utmCampaign: g('utm_campaign') }) }).catch(() => {}); } } catch {}
})();
