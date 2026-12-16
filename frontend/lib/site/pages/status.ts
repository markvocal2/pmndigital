import { getStatusPage, type ServerStatus, type StatusComponent, type StatusLevel, type StatusPage } from '@/lib/cms';
import { clock, dateMid, dayLabel, isoDay, loadCtx, num } from '../data';
import { STATUS, svDesc, svName } from '../design';
import { html, raw, type Raw } from '../html';
import { ico, renderPage } from '../shell';
import { fill, thai } from '../text';

const LEVEL: Record<StatusLevel, { label: string; tone: '' | ' is-warn' | ' is-down' }> = {
  operational: { label: 'ทำงานปกติ', tone: '' },
  degraded: { label: 'ประสิทธิภาพลดลง', tone: ' is-warn' },
  partial: { label: 'ขัดข้องบางส่วน', tone: ' is-warn' },
  major: { label: 'ขัดข้อง', tone: ' is-down' },
  maintenance: { label: 'กำลังบำรุงรักษา', tone: ' is-warn' },
};
const OVERALL: Record<StatusLevel, string> = {
  operational: 'ทุกระบบทำงานปกติ',
  degraded: 'บางระบบทำงานช้าลง',
  partial: 'บางระบบขัดข้อง',
  major: 'ระบบขัดข้อง',
  maintenance: 'อยู่ระหว่างบำรุงรักษา',
};
const nb = (s: string) => html`<span class="nb">${s}</span>`;

/** "API & ฐานข้อมูล (API & Database)" → "API และฐานข้อมูล" */
const plainName = (c: StatusComponent) => c.name.replace(/\s*\([^)]*\)\s*$/, '').replace(/\s*&\s*/g, ' และ').trim();
const name = (c: StatusComponent) => (svName[plainName(c)] ? raw(svName[plainName(c)]) : thai(plainName(c)));
const describe = (c: StatusComponent) => {
  const d = c.description.replace('และบล็อก', 'และบทความ');
  return svDesc[d] ? raw(svDesc[d]) : thai(d);
};
const pct = (c: StatusComponent) => (c.uptimePct != null ? `${c.uptimePct.toFixed(2)}%` : '—');

/* A day's bar: full = up all day; tall = below 100%; nothing recorded = a faint one. */
const low = (u: number | null) => u != null && u < 100;
function bars(c: StatusComponent, okClass: string): Raw {
  const rects = c.days.map((d, i) => {
    const x = 1 + i * 10;
    return low(d.uptime)
      ? `<rect x="${x}" y="0" width="8" height="40" rx="2" class="lo"/>`
      : `<rect x="${x}" y="5" width="8" height="30" rx="2"${d.uptime == null ? ' class="na"' : okClass}/>`;
  });
  return raw(rects.join(''));
}
/** "30:99.9,56:99.5" — the days the tooltip has something to say about ("-" = no data). */
const lows = (c: StatusComponent) =>
  c.days.flatMap((d, i) => (d.uptime == null ? [`${i}:-`] : low(d.uptime) ? [`${i}:${d.uptime}`] : [])).join(',');

/* ---------------- home: the pmn-console screen ---------------- */
/** Axis top for a list of values: 4 even ticks, at least 200. */
const axisTop = (max: number) => [200, 400, 600, 800, 1000, 2000, 4000, 8000, 20000].find((t) => t >= max) ?? Math.ceil(max / 20000) * 20000;

export function consoleScreen(sp: StatusPage | null, sv: ServerStatus | null): Raw | null {
  const web = sp?.components[0];
  if (!sp || !web?.days.length) return null;
  const n = web.days.length;
  const week = web.days.slice(-7).map((d) => d.uptime).filter((u): u is number => u != null);
  const weekText = !week.length
    ? ''
    : week.every((u) => u >= 100)
      ? html`${nb(`${week.length} วันล่าสุด`)} ${nb('100%')} ${nb('ทุกวัน')}`
      : html`${nb(`${week.length} วันล่าสุด`)} ${nb(`ต่ำสุด ${Math.min(...week)}%`)}`;
  const rows = sp.components.map((c) => {
    const dips = c.days.filter((d) => low(d.uptime)).map((d) => `${dayLabel(d.t)} ${d.uptime}%`);
    const label = `${plainName(c)} ${c.days.length} วัน ${pct(c)} ${dips.length ? `วันที่ต่ำกว่า 100%: ${dips.join(', ')}` : 'ครบ 100% ทุกวัน'}`;
    return html`<li><span>${name(c)}</span><svg viewBox="0 0 ${c.days.length * 10} 40" preserveAspectRatio="none" role="img" data-low="${lows(c)}" aria-label="${label}">${bars(c, ' class="ok"')}</svg><b class="num">${pct(c)}</b></li>`;
  });
  const worst = sp.components.flatMap((c) => c.days).reduce((m, d) => (d.uptime != null && d.uptime < (m?.uptime ?? 100) ? d : m), null as null | { t: number; uptime: number | null });
  const key = worst
    ? html`<span><i class="lo"></i>${nb(`ต่ำกว่า 100%`)} ${nb(`ต่ำสุด ${worst.uptime}%`)}<u> ${nb(`เมื่อ ${dayLabel(worst.t)}`)}</u></span>`
    : '';
  const timed = sp.components.filter((c) => c.responseMs != null);
  const top = axisTop(Math.max(0, ...timed.map((c) => c.responseMs!)));
  const up = sp.components.filter((c) => c.status === 'operational').length;
  const panels: { tab: string; body: Raw }[] = [
    {
      tab: 'เสถียร',
      body: html`<div class="cn__big"><small>ความพร้อมใช้งานเว็บไซต์ ${n} วัน</small><b class="num">${pct(web)}</b><p>${weekText}</p></div><div class="cn__g" data-p="7"><h3>${nb('ความพร้อมใช้งานรายวัน')}</h3><ul class="upt" data-from="${isoDay(web.days[0].t * 1000)}">${rows}</ul><p class="cn__x"><span>${dayLabel(web.days[0].t)}</span><span>${dayLabel(web.days[n - 1].t)}</span></p><p class="cn__k"><span><i class="ok"></i>ครบ 100%</span>${key}</p></div>`,
    },
  ];
  if (web.responseMs != null)
    panels.push({
      tab: 'ความเร็ว',
      body: html`<div class="cn__big"><small>เวลาตอบสนองเว็บไซต์</small><b class="num">${num(web.responseMs)}<em>ms</em></b><p>${nb('ยิ่งน้อยยิ่งเร็ว')} ${nb('(1,000 ms')} ${nb('เท่ากับ 1 วินาที)')}</p></div><div class="cn__g"><h3>${nb('เวลาตอบสนองแยกตามบริการ')} <small>หน่วย ms</small></h3><ul class="hb">${timed.map(
        (c) => html`<li><span>${name(c)}</span><i><em style="--w:${(c.responseMs! / top).toFixed(4)}"></em></i><b class="num">${num(c.responseMs!)} ms</b></li>`,
      )}</ul><p class="cn__ax" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => html`<span>${num((top / 4) * i)}</span>`)}</p></div>`,
    });
  if (sv) {
    const cpu = Math.round(sv.cpuHeadroomPct);
    const ram = Math.round(sv.memHeadroomPct);
    const meter = (label: string, v: number) => html`<li><span>${label}</span><i><em style="--w:${(Math.max(0, Math.min(100, v)) / 100).toFixed(2)}"></em></i><b class="num">${v}%</b></li>`;
    panels.push(
      {
        tab: 'สเกล',
        body: html`<div class="cn__big"><small>ทำงานต่อเนื่อง</small><b class="num">${num(sv.continuousDays)}<em>วัน</em></b><p>${nb('ทำงานปกติ')} ${nb(`${up} จาก ${sp.components.length} บริการ`)}</p></div><div class="cn__g"><h3>${nb('กำลังเครื่องที่ยังว่าง')} <small>หน่วย %</small></h3><ul class="hb">${meter('หน่วยประมวลผล (CPU)', cpu)}${meter('หน่วยความจำ (RAM)', ram)}</ul><p class="cn__ax" aria-hidden="true"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></p></div>`,
      },
      {
        tab: 'ปลอดภัย',
        body: html`<div class="cn__big"><small>บล็อกภัย</small><b class="num">${num(sv.threatsBlocked)}</b><p>${nb('เฝ้าระวัง')}<wbr>${nb('และบล็อกภัยคุกคาม')}<wbr>${nb('เชิงรุก')}<wbr>${nb('ตลอด 24 ชม.')}</p></div><div class="cn__g cn__g--s"><dl><div><dt>สำรองข้อมูล</dt><dd><span class="num">${num(sv.backupStacks)}</span> ระบบ</dd></div><div><dt>เข้ารหัสการรับส่ง</dt><dd>TLS</dd></div></dl></div>`,
      },
    );
  }
  const tabs = panels.map((p, i) => html`<button role="tab" id="c${i}" aria-controls="cv${i}" aria-selected="${i === 0 ? 'true' : 'false'}">${p.tab}</button>`);
  const views = panels.map((p, i) => html`<div class="cn__p${i === 0 ? ' is-on' : ''}" id="cv${i}" role="tabpanel" aria-labelledby="c${i}">${p.body}</div>`);
  return html`<div class="noc__scr"><div class="cn"><div class="cn__bar"><span class="cn__id">pmn-console</span><div class="cn__tabs" role="tablist" aria-label="สถานะระบบของ PMN" data-auto="6000">${tabs}</div></div><div class="cn__body">${views}</div><p class="cn__at">${nb('ข้อมูลจริง')} ${nb(`ณ ${dateMid(sp.updatedAt)}`)} ${nb(`${clock(sp.updatedAt)} น.`)}</p></div></div>`;
}

/* ---------------- /status ---------------- */
function row(c: StatusComponent): Raw {
  const lv = LEVEL[c.status] ?? LEVEL.operational;
  const n = c.days.filter((d) => low(d.uptime)).length;
  const label = `${plainName(c)} ${c.days.length} วัน ${pct(c)} ${n ? `ต่ำกว่า 100% ${n} วัน ดูรายการด้านล่าง` : 'ครบ 100% ทุกวัน'}`;
  return html`<li><div class="sv__n"><h3>${name(c)}</h3><p>${describe(c)}</p></div><p class="sv__s${lv.tone}">${ico(lv.tone ? 'x' : 'check')}${lv.label}</p><p class="sv__u num"><b>${pct(c)}</b>${
    c.responseMs != null ? html`<span>ตอบสนอง ${num(c.responseMs)} ms</span>` : ''
  }</p><div class="sv__d" tabindex="0" role="img" data-low="${lows(c)}" aria-label="${label}"><svg viewBox="0 0 ${c.days.length * 10} 40" preserveAspectRatio="none" aria-hidden="true">${bars(c, '')}</svg></div></li>`;
}

/** Downtime a day's percentage stands for. The figures come rounded to 0.1% (1.4 minutes), hence "about". */
function downtime(u: number): string {
  const m = ((100 - u) / 100) * 1440;
  if (m < 2) return 'ราว 1–2 นาที';
  if (m < 60) return `ราว ${Math.round(m)} นาที`;
  const h = Math.floor(m / 60);
  const rest = Math.round(m % 60);
  return `ราว ${h} ชม.${rest ? ` ${rest} นาที` : ''}`;
}

function dips(sp: StatusPage): Raw {
  const days = new Map<number, { t: number; uptime: number; names: string[] }>();
  for (const c of sp.components)
    c.days.forEach((d, i) => {
      if (!low(d.uptime)) return;
      const e = days.get(i) ?? { t: d.t, uptime: d.uptime!, names: [] };
      e.uptime = Math.min(e.uptime, d.uptime!);
      e.names.push(plainName(c));
      days.set(i, e);
    });
  if (!days.size)
    return html`<section class="dips" aria-labelledby="dp-h"><h2 id="dp-h">${nb(`ครบ 100% ทุกวัน`)} ${nb(`ตลอด ${sp.windowDays} วัน`)}</h2></section>`;
  const list = [...days.entries()].sort((a, b) => b[0] - a[0]).map(([, d]) => d);
  return html`<section class="dips" aria-labelledby="dp-h"><h2 id="dp-h">${nb('วันที่ต่ำกว่า 100%')} ${nb(`มี ${list.length} วัน`)}</h2><p>${nb('เวลาที่ใช้งานไม่ได้')} ${nb('คำนวณจากเปอร์เซ็นต์ของวัน')}</p><ul>${list.map(
    (d) =>
      html`<li><b class="num">${dayLabel(d.t)}</b><span>${d.names.map((x, i) => html`${i ? ' ' : ''}${nb(x)}`)}</span><span class="num">${d.uptime}%</span><span class="num nb">${downtime(d.uptime)}</span></li>`,
  )}</ul></section>`;
}

export async function renderStatus(): Promise<string> {
  const [c, sp] = await Promise.all([loadCtx(), getStatusPage()]);
  const days = sp?.components[0]?.days ?? [];
  const bad = !sp || sp.overall !== 'operational';
  const up = sp?.components.filter((x) => x.status === 'operational').length ?? 0;
  const now = html`<div class="now${!sp || sp.overall === 'major' ? ' is-down' : bad ? ' is-warn' : ''}"><span class="now__i">${ico(bad ? 'x' : 'check')}</span><div><h2>${nb(sp ? OVERALL[sp.overall] : 'โหลดสถานะไม่ได้ในขณะนี้')}</h2><p class="num">${
    sp ? html`${nb(`${up} จาก ${sp.components.length} บริการ`)} ${nb('ข้อมูลจริง')} ${nb(`ณ ${dateMid(sp.updatedAt)}`)} ${nb(`${clock(sp.updatedAt)} น.`)}` : nb('ลองโหลดหน้าใหม่อีกครั้ง')
  }</p></div></div>`;
  const services = days.length
    ? html`<section aria-labelledby="sv-h"><h2 class="sr" id="sv-h">สถานะรายบริการ</h2><ul class="sv" data-from="${isoDay(days[0].t * 1000)}">${sp!.components.map(row)}</ul>
  <p class="sv__x num" aria-hidden="true"><span>${dayLabel(days[0].t)}</span><span>วันนี้</span></p><p class="sv__k"><span><i></i>${nb('ครบ 100%')}</span><span><i class="lo"></i>${nb('ต่ำกว่า 100%')}</span></p></section>`
    : '';
  return renderPage({
    ctx: c,
    nav: 'status',
    title: 'สถานะระบบ · PMN Digital',
    description: 'สถานะการให้บริการและความพร้อมใช้งานของระบบ PMN Digital แบบเรียลไทม์',
    canonical: '/status',
    bodyClass: 'p-stat',
    company: true,
    main: fill(STATUS, { now, services, dips: sp && days.length ? dips(sp) : '' }),
  });
}
