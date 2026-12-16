// เครื่องมือให้ลองในแต่ละธุรกิจ: คิดต้นทุนผลิต · เปิดบิลขาย · คิดเงินงวด · เช็กชื่อ
// ผลที่กดวิ่งไปเมนูอื่นของจอจำลองจริง (ORG[..].scr[..].rows) อยู่ในหน้านี้เท่านั้น ไม่บันทึก ไม่ส่งออก
// ราคา สูตร วงเงิน และรายชื่อ เป็นตัวเลขตัวอย่างทั้งหมด · เงินคิดเป็นสตางค์ (จำนวนเต็ม) เพื่อไม่ให้ทศนิยมคลาดเคลื่อน
import { ORG, T, esc, icon, num, bump } from './erp-view.js?v=4';

const n0 = n => n.toLocaleString('en-US'), money = st => n0(Math.floor(Math.abs(st) / 100)) + '.' + String(Math.abs(st) % 100).padStart(2, '0');
const short = st => st % 100 ? money(st) : n0(st / 100), pct = (a, b) => b ? (a / b * 100).toFixed(2) + '%' : '0%', cap = (v, a, b) => Math.min(b, Math.max(a, v));
const opts = (l, cur) => l.map(([v, t]) => `<option value="${v}"${String(v) === String(cur) ? ' selected' : ''}>${t}</option>`).join('');
const pick = (k, label, l, cur, wide = '') => `<div class="fd ${wide}"><label for="t-${k}">${label}</label><select id="t-${k}" data-t="${k}">${opts(l, cur)}</select></div>`;
const line = (k, label, big = '') => `<div class="${big}"><dt data-l="${k}">${label}</dt><dd class="num" data-v="${k}"></dd></div>`;
const act = `<button type="button" class="try__go" data-do></button><p class="try__ok" data-ok hidden></p>`;
const take = (scr, name, n) => { const r = scr.rows.find(x => x[0] === name), unit = r[1].replace(/^[\d,.]+\s*/, ''); r[1] = `${n0(Math.max(0, num(r[1]) - n))} ${unit}`; };
const issue = (scr, rest) => { const i = scr.cols.findIndex(c => c.includes('@')), no = scr.cols[i].split('@')[1]; scr.cols[i] = bump(scr.cols[i]); scr.rows.unshift([no, ...rest]); return no; };

/* ---------- โรงงานผลิต: จำนวนที่สั่ง -> แผ่นที่ต้องใช้ ต้นทุน และราคาเสนอ ---------- */
const PART = {   // วัตถุดิบ: [ชื่อในคลัง, 1 แผ่นตัดได้กี่ชิ้น, ราคาแผ่นละกี่บาท] · นาทีเครื่องต่อชิ้น
  'โครงเหล็กเชื่อม': { machine: 'เชื่อม 1', min: 30, mat: [['แผ่นเหล็ก 3 มม.', 4, 1900], ['แผ่นเหล็ก 6 มม.', 10, 3800]] },
  'ป้ายสเตนเลส': { machine: 'เลเซอร์ 2', min: 12, mat: [['สเตนเลส 2 มม.', 6, 5200]] },
  'แผ่นเหล็กตัดตามแบบ': { machine: 'เลเซอร์ 2', min: 6, mat: [['แผ่นเหล็ก 6 มม.', 8, 3800]] } };
const HOUR = 450;                                  // ค่าแรงและเครื่อง บาทต่อชั่วโมง
export const costOf = (part, qty, markup) => {
  const P = PART[part], mat = P.mat.map(([name, per, price]) => ({ name, need: Math.ceil(qty / per), price })), m = mat.reduce((s, x) => s + x.need * x.price * 100, 0), w = Math.round(qty * P.min * HOUR * 100 / 60), each = qty ? Math.round((m + w) / qty) : 0, sell = qty ? Math.round((m + w) * (100 + markup) / 100 / qty) : 0;
  return { mat, m, w, hours: qty * P.min / 60, each, sell, total: sell * qty };
};
const C = { part: 'โครงเหล็กเชื่อม', qty: 60, markup: 30 };
const cost = {
  html: () => `<div class="try__a">${pick('part', 'ชิ้นงาน', Object.keys(PART).map(k => [k, k]), C.part)}
   <div class="fd"><label for="t-qty">จำนวนที่สั่ง (ชิ้น)</label><div class="rng"><input type="range" data-t="slide" min="1" max="200" value="${C.qty}" aria-label="เลื่อนจำนวนที่สั่ง"><input id="t-qty" data-t="qty" type="text" inputmode="numeric" value="${C.qty}" autocomplete="off"></div></div>
   <div class="fd"><p class="try__h">วัตถุดิบเทียบกับของในคลัง</p><ul class="use" data-mat></ul></div></div>
  <div class="try__b"><dl class="sum">${line('m', 'ค่าวัตถุดิบ') + line('w', 'ค่าแรงและเครื่อง') + line('each', 'ต้นทุนต่อชิ้น')}</dl>${pick('markup', 'บวกกำไรจากต้นทุน', [[20, '20%'], [30, '30%'], [40, '40%']], C.markup)}<dl class="sum">${line('sell', 'ราคาเสนอต่อชิ้น', 'big') + line('total', 'รวมทั้งงาน')}</dl>${act}</div>`,
  draw(ui) {
    const r = costOf(C.part, C.qty, C.markup), stock = ORG.fact.scr.stock; ui.fill('[type=range]', cap(C.qty, 1, 200), 1, 200);
    ui.list('[data-mat]', r.mat.map(x => { const have = num(stock.rows.find(s => s[0] === x.name)[1]), lack = Math.max(0, x.need - have), top = Math.max(x.need, have, 1); return `<li><p><span class="nb">${x.name}</span> <span class="nb num">ใช้ ${x.need} มี ${have} แผ่น</span></p><div class="bar"><i style="width:${pct(Math.min(x.need, have), top)}"></i><i class="bad" style="width:${pct(lack, top)}"></i></div>${lack ? `<p class="bad">ขาด ${lack} แผ่น</p>` : ''}</li>`; }).join(''));
    ui.say({ m: money(r.m), w: money(r.w), each: money(r.each), sell: money(r.sell) + ' บาท', total: money(r.total) + ' บาท' }); ui.label('w', `ค่าแรงและเครื่อง ${n0(+r.hours.toFixed(1))} ชม.`); ui.go('เปิดใบสั่งผลิต', C.qty ? '' : 'ใส่จำนวนที่สั่งก่อน');
  },
  set(k, v, el, ui) { if (k === 'slide') { C.qty = +v; ui.q('#t-qty').value = v; } else if (k === 'qty') { C.qty = Math.min(9999, +v.replace(/\D/g, '')); el.value = C.qty || ''; } else C[k] = k === 'markup' ? +v : v; },
  run() {
    const S = ORG.fact.scr, r = costOf(C.part, C.qty, C.markup); let lack = 0; for (const x of r.mat) { lack += Math.max(0, x.need - num(S.stock.rows.find(s => s[0] === x.name)[1])); take(S.stock, x.name, x.need); }
    const no = issue(S.job, [C.part, PART[C.part].machine, 0]); return { to: ['job', 'stock'], text: lack ? `เปิด ${no} แล้ว วัตถุดิบยังขาด ระบบเตือนให้สั่งเพิ่ม` : `เปิด ${no} แล้ว ตัดสต็อกให้ทันที` };
  } };

/* ---------- ค้าส่ง: ราคาตามลูกค้า สต็อก วงเงินเครดิต แล้วเปิดบิล ---------- */
const GOODS = ['สินค้า A', 'สินค้า B', 'สินค้า C'];
const SHOP = { 'ร้านตัวอย่าง 1': { tier: 'ราคาส่ง A', price: [480, 620, 350], limit: 60000 }, 'ร้านตัวอย่าง 2': { tier: 'ราคาส่ง B', price: [495, 640, 365], limit: 40000 }, 'ร้านตัวอย่าง 3': { tier: 'ราคาพิเศษ', price: [450, 590, 330], limit: 100000 } };
export const owed = shop => ORG.whole.scr.bill.rows.reduce((s, r) => s + (r[1] === shop && r[3] < ORG.whole.scr.bill.st.length - 1 ? Math.round(num(r[2]) * 100) : 0), 0);   // ยอดที่ยังไม่ได้รับเงิน
export const billOf = (shop, qty) => { const P = SHOP[shop], each = qty.map((n, i) => n * P.price[i] * 100), net = each.reduce((a, b) => a + b, 0), vat = Math.round(net * 7 / 100), total = net + vat, old = owed(shop); return { each, net, vat, total, old, limit: P.limit * 100, over: old + total > P.limit * 100 }; };
const B = { shop: 'ร้านตัวอย่าง 1', round: '13:00', qty: [20, 10, 0] }, left = i => num(ORG.whole.scr.stock.rows.find(r => r[0] === GOODS[i])[1]);
const sell = {
  html: () => `<div class="try__a"><div class="try__2">${pick('shop', 'ลูกค้า', Object.entries(SHOP).map(([k, s]) => [k, k]), B.shop) + pick('round', 'รอบรถ', [['08:30', '08:30'], ['13:00', '13:00'], ['16:00', '16:00']], B.round)}</div>
   <p class="try__h" data-tier></p><ul class="buy">${GOODS.map((g, i) => `<li><p><b>${g}</b> <span class="num" data-p="${i}"></span></p><div class="qty"><button type="button" data-d="-5" data-i="${i}" aria-label="ลด ${g} 5 ลัง">−</button><input data-t="q" data-i="${i}" type="text" inputmode="numeric" value="${B.qty[i]}" aria-label="จำนวน ${g} (ลัง)" autocomplete="off"><button type="button" data-d="5" data-i="${i}" aria-label="เพิ่ม ${g} 5 ลัง">${icon('plus')}</button></div><span class="num" data-v="e${i}"></span><p class="bad" data-x="${i}" hidden></p></li>`).join('')}</ul></div>
  <div class="try__b"><dl class="sum">${line('net', 'รวมก่อน VAT') + line('vat', 'VAT 7%') + line('total', 'ยอดบิลนี้', 'big')}</dl>
   <div><p class="try__h">วงเงินเครดิต <span class="num" data-v="limit"></span></p><div class="bar bar--lim"><i class="old"></i><i></i><i class="bad"></i></div><p class="key"><span class="nb old" data-v="old"></span> <span class="nb" data-v="now"></span></p><p class="bad" data-over hidden></p></div>${act}</div>`,
  draw(ui) {
    const r = billOf(B.shop, B.qty), P = SHOP[B.shop], lack = B.qty.map((n, i) => n > left(i)); ui.q('[data-tier]').innerHTML = `ราคาของร้านนี้ <b class="nb">${P.tier}</b>`;
    GOODS.forEach((g, i) => { ui.text(`[data-p="${i}"]`, `${P.price[i]} บาท/ลัง`); const x = ui.q(`[data-x="${i}"]`); x.hidden = !lack[i]; x.textContent = `ในคลังมี ${n0(left(i))} ลัง`; });
    const top = Math.max(r.limit, r.old + r.total), [a, b, c] = ui.q('.bar--lim').children, inside = Math.max(0, Math.min(r.total, r.limit - r.old)); a.style.width = pct(Math.min(r.old, r.limit), top); b.style.width = pct(inside, top); c.style.width = pct(Math.max(0, r.old + r.total - r.limit), top);
    ui.say({ e0: short(r.each[0]), e1: short(r.each[1]), e2: short(r.each[2]), net: money(r.net), vat: money(r.vat), total: money(r.total) + ' บาท', limit: short(r.limit) + ' บาท', old: `ค้างเดิม ${short(r.old)}`, now: `บิลนี้ ${short(r.total)}` });
    const o = ui.q('[data-over]'); o.hidden = !r.over; o.innerHTML = r.over ? T(`เกินวงเงิน ${short(r.old + r.total - r.limit)} บาท`.replace(/ /g, ' ')) : ''; ui.go(r.over ? 'ส่งให้ผู้จัดการอนุมัติ' : 'เปิดบิลและจัดของ', !r.total ? 'ใส่จำนวนสินค้าก่อน' : lack.includes(true) ? 'ของในคลังไม่พอ' : '');
  },
  set(k, v, el) { if (k === 'q') { const i = +el.dataset.i; B.qty[i] = Math.min(999, +v.replace(/\D/g, '')); el.value = v.trim() === '' ? '' : B.qty[i]; } else B[k] = v; },
  tap(b, ui) { const i = +b.dataset.i; B.qty[i] = cap(B.qty[i] + +b.dataset.d, 0, 999); ui.q(`input[data-i="${i}"]`).value = B.qty[i]; },
  run(ui) {
    const S = ORG.whole.scr, r = billOf(B.shop, B.qty), tier = SHOP[B.shop].tier; S.ship.rows.unshift([B.shop, tier, B.round, r.over ? 0 : 1]); const wait = { to: ['ship'], text: 'ส่งขออนุมัติแล้ว รอผู้จัดการยืนยัน' };
    let out = wait; if (!r.over) { B.qty.forEach((n, i) => { if (n) take(S.stock, GOODS[i], n); }); out = { to: ['ship', 'bill', 'stock'], text: `เปิดบิล ${issue(S.bill, [B.shop, short(r.total) + ' บาท', 0])} แล้ว ตัดสต็อก และจองรอบรถ ${B.round} ให้` }; }
    B.qty = [0, 0, 0]; ui.all('.qty input').forEach(x => { x.value = 0; }); return out;
  } };

/* ---------- รับเหมา: ความคืบหน้าของงาน -> เงินงวด ---------- */
// ฐาน VAT และภาษีหัก ณ ที่จ่าย ใช้มูลค่างานเต็มงวดก่อนหักเงินประกันผลงาน (คำสั่งกรมสรรพากร ป.73/2541 ข้อ 1(2) rd.go.th/3580.html อ่าน 16 ธ.ค. 2569)
const JOB = 'คลังสินค้าใหม่', WORK = [['ฐานราก', 1e6], ['โครงสร้าง', 2e6], ['หลังคาและผนัง', 12e5], ['งานระบบ', 6e5]], LASTNO = 6;   // รวม 4,800,000 บาท 6 งวด ตรงกับเมนูโครงการ
const start = () => ({ no: 3, prev: [100, 30, 0, 0], now: [100, 70, 0, 0], keep: 5, held: 8e6 }), W = start();
const worth = p => WORK.reduce((s, [, v], i) => s + v * p[i], 0);    // บาท × ร้อยละ = สตางค์
export const claimOf = (prev, now, keep) => { const a = worth(now) - worth(prev), k = Math.round(a * keep / 100), vat = Math.round(a * 7 / 100), wht = Math.round(a * 3 / 100); return { a, k, vat, wht, net: a - k + vat - wht, before: worth(prev), all: worth([100, 100, 100, 100]) }; };
const claim = {
  html: () => `<div class="try__a"><p class="try__h" data-no></p><ul class="prog">${WORK.map(([n, v], i) => `<li><p><label for="t-w${i}">${n}</label> <span class="num">${n0(v)} บาท</span><b class="num" data-v="p${i}"></b></p><input id="t-w${i}" type="range" data-t="w" data-i="${i}" min="0" max="100" step="5" value="${W.now[i]}"></li>`).join('')}</ul>
   <div><p class="try__h">ความคืบหน้าทั้งโครงการ <b class="num" data-v="all"></b></p><div class="bar bar--all"><i class="old"></i><i></i></div><p class="key"><span class="nb old" data-v="was"></span> <span class="nb" data-v="add"></span></p></div></div>
  <div class="try__b">${pick('keep', 'หักเงินประกันผลงาน', [[0, 'ไม่หัก'], [5, '5%'], [10, '10%']], W.keep)}<dl class="sum">${line('a', 'มูลค่างานงวดนี้') + line('k', 'หักเงินประกัน') + line('vat', 'บวก VAT 7%') + line('wht', 'หักภาษี ณ ที่จ่าย 3%') + line('net', 'รับเงินงวดนี้', 'big')}</dl><p class="try__s" data-held></p>${act}</div>`,
  draw(ui) {
    const r = claimOf(W.prev, W.now, W.keep), done = r.before === r.all, total = pct(r.before + r.a, r.all); ui.q('[data-no]').innerHTML = done ? `${JOB} <b class="nb">ส่งครบทุกงวดแล้ว</b>` : `${JOB} <b class="nb">งวดที่ ${W.no} จาก ${LASTNO}</b>`;
    WORK.forEach((x, i) => { const el = ui.q(`#t-w${i}`); el.value = W.now[i]; el.disabled = W.prev[i] === 100; el.style.setProperty('--a', W.prev[i] + '%'); el.style.setProperty('--b', W.now[i] + '%'); el.setAttribute('aria-valuetext', `${W.now[i]}% ส่งไปแล้ว ${W.prev[i]}%`); });
    const [a, b] = ui.q('.bar--all').children; a.style.width = pct(r.before, r.all); b.style.width = pct(r.a, r.all);
    ui.say({ all: ((r.before + r.a) / r.all * 100).toFixed(1) + '%', p0: W.now[0] + '%', p1: W.now[1] + '%', p2: W.now[2] + '%', p3: W.now[3] + '%', was: `งวดก่อน ${(r.before / r.all * 100).toFixed(1)}%`, add: `งวดนี้ ${(r.a / r.all * 100).toFixed(1)}%`, a: money(r.a), k: (r.k ? '−' : '') + money(r.k), vat: money(r.vat), wht: (r.wht ? '−' : '') + money(r.wht), net: money(r.net) + ' บาท' });
    ui.q('[data-held]').innerHTML = T(`เงินประกันสะสม ${short(W.held + r.k)} บาท ระบบจำไว้ให้ขอคืน`); ui.go(done ? 'เริ่มใหม่' : 'ส่งงวดงาน', done ? '' : !r.a ? 'เลื่อนความคืบหน้าก่อน' : W.no === LASTNO && r.before + r.a < r.all ? 'งวดสุดท้าย ต้องครบ 100%' : '');
  },
  set(k, v, el) { if (k === 'w') { const i = +el.dataset.i; W.now[i] = Math.max(W.prev[i], +v); el.value = W.now[i]; } else W.keep = +v; },
  run() {
    const r = claimOf(W.prev, W.now, W.keep), rows = ORG.build.scr.bill.rows; if (r.before === r.all) { const keep = W.keep; Object.assign(W, start(), { keep }); return { to: [], text: '' }; }
    const no = W.no, at = rows.findIndex(x => x[0] === JOB && num(x[1]) === no), row = [JOB, String(no), short(r.a) + ' บาท', 3]; if (at >= 0) rows.splice(at, 1); rows.unshift(row); W.held += r.k; W.prev = [...W.now]; W.no = Math.min(LASTNO, no + 1);
    return { to: ['bill'], text: `ส่งงวดที่ ${no} แล้ว รอตรวจงวด` };
  } };

/* ---------- สถานศึกษา: เช็กชื่อ -> เวลาเรียนที่เหลือ ข้อความแจ้ง และหนังสือแจ้ง ---------- */
const ALL = 16, SUBJECT = 'คณิตศาสตร์', DAY = [['in', 'มา'], ['late', 'สาย'], ['out', 'ขาด']];
const class0 = () => ({ no: 13, people: [[0, 1, 'in'], [2, 2, 'late'], [1, 0, 'in'], [3, 0, 'in'], [0, 0, 'in']].map(([out, late, day], i) => ({ name: `นักเรียนตัวอย่าง ${i + 1}`, out, late, day, told: false })) }), A = { min: 80, per: 3, ...class0() };
export const attOf = (p, min, per) => { const late = p.late + (p.day === 'late'), used = p.out + (p.day === 'out') + (per ? Math.floor(late / per) : 0), may = Math.floor(ALL * (100 - min) / 100); return { used, may, left: may - used }; };
const still = r => r.left > 0 ? `ขาดได้อีก ${r.left} ครั้ง` : r.left ? 'เกินเกณฑ์แล้ว' : 'ขาดไม่ได้แล้ว';
const att = {
  html: () => `<div class="try__a"><p class="try__h" data-no></p><ul class="roll">${A.people.map((p, i) => `<li><p><b id="t-n${i}">${p.name}</b><span data-v="s${i}"></span></p><div class="day" role="radiogroup" aria-labelledby="t-n${i}">${DAY.map(([k, t]) => `<label class="is-${k}"><input type="radio" name="t-d${i}" data-t="day" data-i="${i}" value="${k}"${p.day === k ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></li>`).join('')}</ul></div>
  <div class="try__b"><div class="try__2">${pick('min', 'เวลาเรียนขั้นต่ำ', [[90, '90%'], [80, '80%'], [75, '75%']], A.min) + pick('per', 'นับขาด 1 ครั้ง เมื่อ', [[2, 'สาย 2 ครั้ง'], [3, 'สาย 3 ครั้ง'], [0, 'ไม่นับสาย']], A.per)}</div>
   <div><p class="try__h">ข้อความที่จะส่งถึงผู้ปกครอง</p><div class="msg" data-msg aria-live="polite"></div></div>${act}</div>`,
  draw(ui) {
    const end = A.no > ALL; ui.q('[data-no]').innerHTML = `${SUBJECT} <b class="nb">${end ? 'ครบทุกคาบแล้ว' : `คาบที่ ${A.no} จาก ${ALL}`}</b>`; const msg = [];
    A.people.forEach((p, i) => { const r = attOf(p, A.min, A.per), el = ui.q(`[data-v="s${i}"]`); el.className = r.left > 0 ? '' : 'bad'; el.innerHTML = `<span class="miss" aria-hidden="true">${Array.from({ length: r.may }, (_, d) => `<i${d < r.used ? ' class="on"' : ''}></i>`).join('')}</span>${still(r)}`; if (p.day !== 'in') msg.push(`<p>${T(`${p.name.replace(/ /g, ' ')} ${p.day === 'out' ? 'ขาดเรียน' : 'มาสาย'} วิชา${SUBJECT} คาบที่ ${A.no} ${still(r).replace(/ /g, ' ')}`)}</p>`); for (const x of ui.all(`[name="t-d${i}"]`)) { x.checked = x.value === p.day; x.disabled = end; } });
    ui.list('[data-msg]', end ? `<p class="none">${T('จบภาคเรียนแล้ว')}</p>` : msg.length ? msg.slice(0, 2).join('') + (msg.length > 2 ? `<p class="none">และอีก ${msg.length - 2} คน</p>` : '') : `<p class="none">${T('มาครบทุกคน ไม่มีข้อความต้องส่ง')}</p>`); ui.go(end ? 'เริ่มใหม่' : `บันทึกคาบที่ ${A.no}`, '');
  },
  set(k, v, el) { if (k === 'day') A.people[+el.dataset.i].day = v; else A[k] = +v; },
  run() {
    if (A.no > ALL) { Object.assign(A, class0()); return { to: [], text: '' }; }
    const n = { in: 0, late: 0, out: 0 }, no = A.no++; let letters = 0; for (const p of A.people) { n[p.day]++; const r = attOf(p, A.min, A.per); if (r.left <= 0 && !p.told && p.day !== 'in') { p.told = true; letters++; issue(ORG.school.scr.cert, [p.name, 'หนังสือแจ้ง', 0]); } p.out += p.day === 'out'; p.late += p.day === 'late'; p.day = 'in'; }
    return { to: letters ? ['cert'] : [], text: `บันทึกคาบที่ ${no} แล้ว มา ${n.in} สาย ${n.late} ขาด ${n.out}${letters ? ` เตรียมหนังสือแจ้ง ${letters} ฉบับ` : ''}` };
  } };

const TOOL = { cost, sell, claim, att };
export const html = s => `<div class="win__bar"><h3>${s.title || s.name}</h3></div><div class="try try--${s.tool}">${TOOL[s.tool].html()}</div><p class="win__hint">${T('ตัวเลขตัวอย่าง ลองได้เต็มที่ ไม่บันทึกและไม่ส่งออก')}</p>`;
export function mount(root, s, { org, done }) {
  const stop = new AbortController(), on = (type, f) => root.addEventListener(type, f, { signal: stop.signal }), t = TOOL[s.tool], q = x => root.querySelector(x), all = x => [...root.querySelectorAll(x)]; let first = true;
  const put = (el, v) => { if (el.textContent === v) return; el.textContent = v; if (!first) { el.classList.remove('is-new'); void el.offsetWidth; el.classList.add('is-new'); } };
  const ui = { q, all, text: (x, v) => put(q(x), v), list: (x, h) => { const el = q(x); if (el.innerHTML !== h) el.innerHTML = h; }, say: o => { for (const [k, v] of Object.entries(o)) put(q(`[data-v="${k}"]`), v); }, label: (k, v) => { q(`[data-l="${k}"]`).textContent = v; },
    fill: (x, v, a, b) => { const el = q(x); el.value = v; el.style.setProperty('--a', '0%'); el.style.setProperty('--b', (v - a) / (b - a) * 100 + '%'); }, go: (label, why) => { const b = q('[data-do]'); b.textContent = why || label; b.toggleAttribute('data-why', !!why); b.setAttribute('aria-disabled', !!why); } };
  const ok = q('[data-ok]'), draw = () => { t.draw(ui); first = false; };
  const change = e => { const el = e.target, k = el.dataset.t; if (!k || (e.type === 'change') !== el.matches('select, [type=radio]')) return; ok.hidden = true; t.set(k, el.value, el, ui); draw(); };
  on('input', change); on('change', change);
  on('focusout', e => { if (e.target.matches('input[inputmode=numeric]') && e.target.value.trim() === '') { e.target.value = e.target.dataset.t === 'q' ? 0 : ''; } });
  on('click', e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.d) { ok.hidden = true; t.tap(b, ui); return draw(); }
    if (!('do' in b.dataset) || b.getAttribute('aria-disabled') === 'true') return; const r = t.run(ui); draw(); ok.hidden = !r.text;
    ok.innerHTML = r.text ? `${icon('check')}<span>${T(r.text.replace(/(คาบที่|งวดที่|รอบรถ|มา|สาย|ขาด|แจ้ง) (\S+)/g, '$1 $2').replace(/(\d) ฉบับ/, '$1 ฉบับ'))}</span>${r.to.length ? `<span class="try__to">${r.to.map(k => `<button type="button" data-scr="${k}">ดู${ORG[org].scr[k].name}</button>`).join('')}</span>` : ''}` : ''; if (r.text) done(r, b);
  });
  draw(); return () => stop.abort();
}
