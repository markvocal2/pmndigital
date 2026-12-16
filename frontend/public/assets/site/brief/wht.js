// ใบ 50 ทวิ ให้ลองกรอก บนแบบของกรมสรรพากร (approve_wh3_081156) ตามตำแหน่งช่องกรอกในไฟล์เดิม
import { T } from './erp-view.js?v=4';
import { make, field, text, select, seg } from './paper.js?v=2';

// อัตราปกติตามคำสั่งกรมสรรพากร ท.ป.4/2528: จ้างทำของ ข้อ 8 · บริการ ข้อ 12/1 · เช่า ข้อ 6 · โฆษณา ข้อ 10 · ขนส่ง ข้อ 12/4 (ตรวจกับ rd.go.th/3479.html 16 ธ.ค. 2569)
export const PAY = { work: ['ค่าจ้างทำของ', 3], serve: ['ค่าบริการ', 3], rent: ['ค่าเช่า', 5], ad: ['ค่าโฆษณา', 2], ship: ['ค่าขนส่ง', 1] };
const MONTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'], LONG = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const ONE = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'], UNIT = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];
const read = (s, more = false) => {
  s = String(s).replace(/^0+/, ''); if (s.length > 6) return read(s.slice(0, -6), more) + 'ล้าน' + read(s.slice(-6), true);
  return [...s].map((c, i) => { const d = +c, p = s.length - 1 - i; return !d ? '' : p === 1 ? (d === 1 ? '' : d === 2 ? 'ยี่' : ONE[d]) + 'สิบ' : p ? ONE[d] + UNIT[p] : d === 1 && (s.length > 1 || more) ? 'เอ็ด' : ONE[d]; }).join('');
};
export const words = st => { const b = Math.floor(st / 100), s = st % 100; return !st ? 'ศูนย์บาทถ้วน' : (b ? read(b) + 'บาท' : '') + (s ? read(s) + 'สตางค์' : 'ถ้วน'); };
export const satang = v => { const n = parseFloat(String(v).replace(/,/g, '')); return Number.isFinite(n) ? Math.round(n * 100) : 0; };
export const tax = (st, rate) => Math.round(st * rate / 100);
const baht = st => Math.floor(st / 100).toLocaleString('en-US'), cent = st => String(st % 100).padStart(2, '0'), money = st => baht(st) + '.' + cent(st);

const now = new Date(), iso = new Date(now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const V = { payer: 'บริษัท ตัวอย่าง จำกัด', kind: 'co', name: '', id: '0000000000000', type: 'ship', date: iso, amount: '' };
const own = new Set();                             // ช่องที่ผู้ใช้แก้เองแล้ว เปลี่ยนประเภทธุรกิจก็ไม่ทับ
const preset = p => { for (const [k, v] of [['kind', p[0]], ['name', p[1]], ['type', p[2]], ['amount', money(satang(p[3]))]]) if (!own.has(k)) V[k] = v; };

const BOX = [[380], [399, 411, 423, 435], [453.5, 465.5, 477.5, 489.5, 501.5], [519.5, 531.5], [551]].flat();
const ids = (v, y) => BOX.map((x, i) => [x - 6, y, 12, 14, v[i] || '', 'c']);
const marks = () => {
  const a = satang(V.amount), t = tax(a, PAY[V.type][1]), [y, m, d] = V.date ? V.date.split('-').map(Number) : [];
  return { payer: [[56, 97, 258, 13, V.payer]], pid: ids('0000000000000', 83), padd: [[60, 120.5, 488, 13, '99/9 ถนนตัวอย่าง แขวงตัวอย่าง เขตตัวอย่าง กรุงเทพมหานคร']],
    name: [[56, 170.5, 258, 13, V.name]], id: ids(V.id, 152), add: [[60, 197.5, 488, 13, '88/8 ถนนตัวอย่าง แขวงตัวอย่าง เขตตัวอย่าง กรุงเทพมหานคร']], item: [[77, 227, 60, 13, '1', 'c']],
    kind: [[...(V.kind === 'me' ? [471.5, 227.5] : [394.5, 246]), 13, 13, '✓', 'c']], cond: [[82, 710.5, 13, 13, '✓', 'c']],
    date: y ? [[328, 612.5, 74, 13, `${d} ${MONTH[m - 1]} ${y + 543}`, 'c'], [338, 756, 28, 13, d, 'c'], [366, 756, 60, 13, LONG[m - 1], 'c'], [428, 756, 44, 13, y + 543, 'c']] : [],
    amount: a ? [[406, 612.5, 66, 13, baht(a), 'r'], [475, 612.5, 14, 13, cent(a), 'c'], [406, 648, 66, 13, baht(a), 'r'], [475, 648, 14, 13, cent(a), 'c']] : [],
    tax: a ? [[491, 612.5, 53, 13, baht(t), 'r'], [546.5, 612.5, 14, 13, cent(t), 'c'], [491, 648, 53, 13, baht(t), 'r'], [546.5, 648, 14, 13, cent(t), 'c'], [184, 667.5, 372, 14, '(' + words(t) + ')', 'c']] : [] };
};
const doc = make({
  V, preset, marks, img: '/assets/site/brief/wht-form.webp?v=1', title: 'ออกใบ\u00a050\u00a0ทวิ', name: 'ใบ 50 ทวิ ตัวอย่าง', about: 'ตัวอย่างให้ลองกรอก ไม่บันทึก ไม่ส่งข้อมูล และไม่มีปุ่มดาวน์โหลด',
  area: { payer: [34, 80, 292, 60], name: [34, 152, 292, 60], kind: [282, 216, 278, 54], id: [366, 146, 200, 40], type: [322, 594, 244, 76], date: [322, 594, 244, 76], amount: [322, 594, 244, 76] },
  fields: () => field('payer', 'ผู้จ่ายเงิน', text(V, 'payer', 'maxlength="60"')) + seg(V, 'kind', 'ผู้รับเงิน', [['me', 'บุคคลธรรมดา'], ['co', 'นิติบุคคล']]) + field('name', 'ชื่อผู้รับเงิน', text(V, 'name', 'maxlength="60"'))
    + field('id', 'เลขประจำตัวผู้เสียภาษี <span class="fd__n num" data-n>13/13</span>', text(V, 'id', 'inputmode="numeric"')) + field('type', 'จ่ายค่าอะไร', select(V, 'type', Object.entries(PAY).map(([k, [t, r]]) => [k, `${t.replace('ค่า', '')} ${r}%`])), 'half')
    + field('date', 'วันที่จ่าย', `<input id="w-date" data-w="date" type="date" value="${V.date}" min="2020-01-01" max="2035-12-31">`, 'half') + field('amount', 'จำนวนเงินก่อน VAT (บาท)', text(V, 'amount', 'inputmode="decimal"'))
    + '<dl class="sum" aria-live="polite"><div><dt data-r></dt><dd class="num" data-t></dd></div><div><dt>ยอดหลังหักภาษี</dt><dd class="num" data-net></dd></div></dl><p class="wht__say" data-say></p>',
  draw(q) {
    const a = satang(V.amount), r = PAY[V.type][1], t = tax(a, r); q('[data-r]').textContent = `หักภาษี ${r}%`; q('[data-t]').textContent = money(t) + ' บาท'; q('[data-net]').textContent = money(a - t) + ' บาท'; q('[data-n]').textContent = V.id.length + '/13';
    const say = !V.name.trim() ? 'ใส่ชื่อผู้รับเงิน|ก่อนออกใบจริง' : V.id.length < 13 ? `เลขประจำตัว|ยังขาดอีก ${13 - V.id.length} หลัก` : !a ? 'ใส่จำนวนเงิน ระบบคำนวณภาษี|ให้ทันที' : a < 1e5 ? 'ยอดไม่ถึง 1,000 บาท โดยทั่วไป|ไม่ต้องหัก เว้นแต่ยอดรวมทั้งสัญญา|ถึง 1,000 บาท' : ''; q('[data-say]').innerHTML = say ? T(say) : ''; q('[data-say]').hidden = !say;
  },
  input(k, el) {
    own.add(k); if (k === 'id') { const v = el.value.replace(/\D/g, '').slice(0, 13); if (v !== el.value) el.value = v; }
    if (k === 'amount') { const v = el.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').replace(/^(\d{8})\d+/, '$1').replace(/(\.\d\d)\d+/, '$1'); if (v !== el.value.replace(/,/g, '')) el.value = v; }
  },
  focus(k, el) { if (k === 'amount') { el.value = V.amount.replace(/,/g, '').replace(/\.00$/, ''); el.select(); } },
  blur(k, el) { if (k === 'amount' && V.amount) { V.amount = money(satang(V.amount)); el.value = V.amount; } },
});
export const { html, mount } = doc; export { preset };
