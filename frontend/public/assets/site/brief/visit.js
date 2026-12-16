// แบบบันทึกการเยี่ยมบ้านนักเรียน ให้ลองกรอก จำลองเฉพาะหน้า 1 จาก 4 (ไฟล์ที่เจ้าของงานส่งมา 16 ธ.ค. 2569)
// หน้า 2–3 ของแบบเดิมถามเรื่องอ่อนไหวของเด็ก จึงไม่นำมาโชว์บนหน้าเว็บ · ชื่อ อายุ และรายได้ เป็นตัวอย่างทั้งหมด
import { T } from './erp-view.js?v=4';
import { make, field, text, select, seg } from './paper.js?v=2';

const V = { first: 'เด็กหญิงตัวอย่าง', last: 'ใจดี', room: 'ม.1', kin: 'มารดา', people: '3', wage: '9,000', home: 'own', sick: false, single: false, jobless: false };
const KIN = { มารดา: ['นางตัวอย่าง', 38], บิดา: ['นายตัวอย่าง', 41], ป้า: ['นางตัวอย่าง', 45], ลุง: ['นายตัวอย่าง', 50] }, AGE = { 'ม.1': 13, 'ม.2': 14, 'ม.3': 15, 'ม.4': 16, 'ม.5': 17, 'ม.6': 18 };
const REST = [['ยาย', 67, 600], ['น้อง', 8, 0], ['ตา', 71, 700], ['น้อง', 5, 0]];                     // [ความสัมพันธ์, อายุ, เงินสวัสดิการต่อเดือน]
const n0 = n => n.toLocaleString('en-US'), num = v => +String(v).replace(/[^\d]/g, '') || 0;
export const family = () => [[V.kin, KIN[V.kin][1], 0, num(V.wage)], ['นักเรียน', AGE[V.room], 0, 0], ...REST.map(r => [...r, 0])].slice(0, +V.people).map(([who, age, aid, wage]) => ({ who, age, aid, wage, all: aid + wage }));
export const income = () => { const all = family().reduce((s, p) => s + p.all, 0); return { all, each: Math.round(all / +V.people) }; };

const ID1 = [140.6, 155.7, 167, 178.2, 189.4, 204.4, 215.7, 227, 238.3, 249.6, 264.9, 276.2, 291.9], ID2 = [133.5, 147.9, 160, 172.2, 183.9, 199, 210.8, 222.6, 234.3, 246.5, 261.2, 273.3, 288], zero = (xs, y) => xs.map(x => [x - 6, y, 12, 12, '0', 'c']), tick = (x, y) => [x - 7, y - 7, 14, 14, '✓', 'c'];
const marks = () => {
  const f = family(), r = income(), old = f.some(p => p.age > 60), cell = (x0, x1, y, t, al = 'c') => [x0 + 2, y + 1.5, x1 - x0 - 5, 13, t, al];
  return { school: [[80, 139, 176, 13, 'ตัวอย่างวิทยา'], [309, 139, 160, 13, 'สพม. ตัวอย่าง']], first: [[103, 169, 162, 13, V.first]], last: [[300, 169, 72, 13, V.last]], room: [[389, 169, 58, 13, V.room]], id1: zero(ID1, 188.5),
    kin: [[132, 201, 71, 13, KIN[V.kin][0]], [187, 217, 48, 13, V.kin]], kin2: [[240, 201, 69, 13, V.last]], tel: [[361, 201, 80, 13, '000-000-0000'], [259, 217, 66, 13, 'รับจ้าง'], [381, 217, 98, 13, 'ม.3']], id2: zero(ID2, 234.6),
    people: [[200, 264, 68, 13, V.people, 'c']], rows: f.flatMap((p, i) => { const y = 376.7 + 16.23 * i; return [cell(57.8, 112.5, y, p.who), cell(112.5, 136.6, y, p.age), cell(136.6, 202.5, y, '–'), cell(202.5, 252.1, y, p.wage ? n0(p.wage) : '–', p.wage ? 'r' : 'c'), cell(252.1, 314.9, y, '–'), cell(314.9, 369.1, y, '–'), cell(369.1, 468.1, y, p.aid ? n0(p.aid) : '–', p.aid ? 'r' : 'c'), cell(468.1, 527.9, y, '–'), cell(527.9, 574.7, y, n0(p.all), 'r')]; }),
    sum: [cell(527.9, 574.7, 539, n0(r.all), 'r'), cell(527.9, 574.7, 555.2, n0(r.each), 'r')],
    dep: [...(V.sick ? [tick(233.7, 610)] : []), ...(old ? [tick(328.6, 610)] : []), ...(V.single ? [tick(233.7, 626.4)] : []), ...(V.jobless ? [tick(328.6, 626.4)] : [])], home: [tick({ own: 233.7, rent: 328.6, other: 438.6 }[V.home], 642.4)], car: [707.4, 723.8, 740.1].map(y => tick(436, y)) };
};
const top = [40, 134, 440, 70], kin = [40, 198, 450, 66], table = [[188, 366, 392, 210], [396, 490, 184, 130]], home = [[86, 598, 426, 54], [222, 596, 290, 54]];
const check = (k, t) => `<label><input type="checkbox" data-w="${k}"${V[k] ? ' checked' : ''}><span>${t}</span></label>`;
export const { html, mount, preset } = make({
  V, marks, img: '/assets/site/brief/visit-form.webp?v=1', title: 'บันทึกการเยี่ยมบ้าน', name: 'แบบบันทึกการเยี่ยมบ้านนักเรียน ตัวอย่าง', about: 'จำลองหน้า 1 จาก 4 ให้ลองกรอก ไม่บันทึก ไม่ส่งข้อมูล และไม่มีปุ่มดาวน์โหลด',
  area: { first: top, last: top, room: top, kin, people: [[20, 262, 420, 200], [20, 262, 250, 160]], wage: table, home, sick: home, single: home, jobless: home },
  fields: () => field('first', 'ชื่อนักเรียน', text(V, 'first', 'maxlength="40"'), 'half') + field('last', 'นามสกุล', text(V, 'last', 'maxlength="30"'), 'half') + field('room', 'ชั้น', select(V, 'room', Object.keys(AGE).map(k => [k, k])), 'half') + field('kin', 'ผู้ปกครองเป็น', select(V, 'kin', Object.keys(KIN).map(k => [k, k])), 'half')
    + field('people', 'สมาชิกในบ้าน', select(V, 'people', [2, 3, 4, 5, 6].map(n => [n, n + ' คน'])), 'half') + field('wage', 'ค่าจ้างผู้ปกครอง', text(V, 'wage', 'inputmode="numeric"'), 'half') + seg(V, 'home', 'ที่อยู่อาศัย', [['own', 'ของตนเอง'], ['rent', 'บ้านเช่า'], ['other', 'อยู่กับผู้อื่น']])
    + `<fieldset class="fd"><legend>ครัวเรือนมี (เลือกได้หลายข้อ)</legend><div class="chk">${check('sick', 'คนพิการ') + check('single', 'พ่อ/แม่เลี้ยงเดี่ยว') + check('jobless', 'คนว่างงาน')}</div></fieldset>`
    + '<dl class="sum" aria-live="polite"><div><dt>รายได้รวมครัวเรือน</dt><dd class="num" data-all></dd></div><div><dt>เฉลี่ยต่อคนต่อเดือน</dt><dd class="num" data-each></dd></div></dl><p class="wht__note" data-old></p><p class="wht__say" data-say></p>',
  draw(q) {
    const r = income(), old = family().filter(p => p.age > 60).length; q('[data-all]').textContent = n0(r.all) + ' บาท'; q('[data-each]').textContent = n0(r.each) + ' บาท';
    q('[data-old]').innerHTML = old ? T(`ในบ้านมีผู้สูงอายุ ${old} คน ระบบติ๊กช่องผู้สูงอายุ|ให้เอง`) : ''; q('[data-old]').hidden = !old; const say = !V.first.trim() || !V.last.trim() ? 'ใส่ชื่อและนามสกุลนักเรียน|ก่อนส่งแบบจริง' : ''; q('[data-say]').innerHTML = say ? T(say) : ''; q('[data-say]').hidden = !say;
  },
  input(k, el) { if (k === 'wage') { const v = el.value.replace(/[^\d]/g, '').slice(0, 6); if (v !== el.value) el.value = v; } },
  focus(k, el) { if (k === 'wage') { el.value = V.wage.replace(/,/g, ''); el.select(); } },
  blur(k, el) { if (k === 'wage') { V.wage = n0(num(V.wage)); el.value = V.wage; } },
});
