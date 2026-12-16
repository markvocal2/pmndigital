/* Services · Portfolio · Pricing · Contact */
import { defaultHomeContent, type HomeData } from '@/lib/home-content';
import { getAllArticles, getCats, loadCtx } from '../data';
import { CONTACT, F, flow as FLOW, more as MORE, PF_READ, PORTFOLIO, PRICING, SERVICES, sums as SUMS, svcDetails as DETAILS, TECH_SPRITE, works as WORKS } from '../design';
import { html, raw, type Raw } from '../html';
import { leadFields, logosOf, logoTile, PHONE_FIELD, plans, techGroups, techItem, trio } from '../sections';
import { A, faqItems, hoursOf, ico, renderPage } from '../shell';
import { copy, fill, pick, thai } from '../text';

const D = defaultHomeContent;
/** A page heading the CMS keeps in two halves. */
const heading = (a: { title: string; titleMuted: string }, d: { title: string; titleMuted: string }, design: string): Raw =>
  a.title === d.title && a.titleMuted === d.titleMuted ? raw(design) : html`${thai(a.title)} ${thai(a.titleMuted)}`;

/* ---------------- services ---------------- */
const dH = copy(D.servicesPage.details.map((d) => d.h), DETAILS.map((d) => d.h));
const dP = copy(D.servicesPage.details.map((d) => d.p), DETAILS.map((d) => d.p));
const dF = copy(D.servicesPage.details.flatMap((d) => d.feats), DETAILS.flatMap((d) => d.feats));
const mH = copy(D.servicesPage.more.map((m) => m.h), MORE.map((m) => m.h));
const mD = copy(D.servicesPage.more.map((m) => m.d), MORE.map((m) => m.d));
const fH = copy(D.process.map((p) => p.t), FLOW.map((p) => p.h));
const fD = copy(D.process.map((p) => p.d), FLOW.map((p) => p.d));
const TECH_GROUPS: [string, string[]][] = [
  ['ข้อมูล', ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis']],
  ['เบื้องหลังระบบ', ['Node.js', '.NET', 'Python', 'Docker', 'Kubernetes']],
  ['หน้าจอและคลาวด์', ['React', 'Next.js', 'AWS', 'Google Cloud']],
];

export async function renderServices(): Promise<string> {
  const c = await loadCtx();
  const sp = c.home.servicesPage;
  const details = sp.details.map((d, i) => {
    const art = DETAILS[i] as (typeof DETAILS)[number] | undefined;
    const id = art?.id ?? `service-${i + 1}`;
    const act = art ? raw(art.act) : html`<div class="svc__a"><a class="btn btn--main" href="/contact">ปรึกษาฟรี ${ico('arrow')}</a></div>`;
    // the design animates four scenes; a fifth service shows a process picture
    const scene = art ? raw(art.scene) : html`<div class="svc__p"><img src="${A}img/process-${(i % 5) + 1}.webp" width="1600" height="1199" alt="" loading="lazy"></div>`;
    return html`<section class="svc" id="${id}" aria-labelledby="${id}-h"><div class="wrap svc__g"><div class="svc__t"><h2 id="${id}-h">${dH(d.h)}</h2><p class="lead">${dP(d.p)}</p><ul class="ticks">${d.feats.map(
      (f) => html`<li>${ico('check')}<span>${dF(f)}</span></li>`,
    )}</ul>${act}</div>${scene}</div></section>`;
  });
  const flow = c.home.process.map(
    (s, i) =>
      html`<li><img src="${A}img/process-${Math.min(i, 4) + 1}.webp" width="900" height="600" alt="" loading="lazy"><div><h3><span class="num">${i + 1}</span> ${fH(s.t)}</h3><p>${fD(s.d)}</p></div></li>`,
  );
  const groups = techGroups(c.home.techs, TECH_GROUPS.map((g) => g[1]));
  const label = (g: string[]) => TECH_GROUPS.find((t) => t[1].some((x) => x.toLowerCase() === g[0].toLowerCase()))?.[0] ?? 'อื่น ๆ';
  return renderPage({
    ctx: c,
    nav: 'services',
    title: 'บริการ · PMN Digital',
    description: 'ออกแบบฐานข้อมูล ERP, CRM และซอฟต์แวร์สั่งทำ ครบทุกขั้นตอนในทีมเดียว — PMN Digital',
    canonical: '/services',
    bodyClass: 'p-svc',
    company: true,
    main: fill(SERVICES, {
      servicesH1: heading(sp, D.servicesPage, F.servicesH1),
      servicesLead: pick(sp.subtitle, D.servicesPage.subtitle, F.servicesLead),
      details: html`<div class="svcs">${details}</div>`,
      moreTitle: pick(sp.moreTitle, D.servicesPage.moreTitle, F.moreTitle),
      more: html`<dl class="lines">${sp.more.map((m) => html`<div><dt>${mH(m.h)}</dt><dd>${mD(m.d)}</dd></div>`)}</dl>`,
      flow: html`<ol class="flow">${flow}</ol>`,
      expTitle: pick(sp.expertiseTitle, D.servicesPage.expertiseTitle, F.expTitle),
      expDesc: pick(sp.expertiseDesc, D.servicesPage.expertiseDesc, F.expDesc),
      techSprite: raw(TECH_SPRITE),
      tech: html`<div class="tech">${groups.map((g) => html`<div><h3>${label(g)}</h3><ul>${g.map((t) => techItem(t, true))}</ul></div>`)}</div>`,
    }),
  });
}

/* ---------------- portfolio ---------------- */
type Work = HomeData['portfolio']['allWork'][number];
// the design shows distribution before finance; same order for WORKS, which it was extracted in
const WORK_ORDER = [0, 1, 4, 2, 3, 5];
const dw = WORK_ORDER.map((i) => D.portfolio.allWork[i]);
const wM = copy(dw.map((w) => w.m), WORKS.map((w) => w.m));
const wT = copy(dw.map((w) => w.t), WORKS.map((w) => w.t));
const wD = copy(dw.map((w) => w.d), WORKS.map((w) => w.d));
const KIND: Record<string, string> = { erp: 'ERP', crm: 'CRM', database: 'ฐานข้อมูล', custom: 'สั่งทำ' };
const kindName = (k: string) => KIND[k] ?? k.charAt(0).toUpperCase() + k.slice(1);
/* Illustration + Thai name of the industry, matched to a project by its tag or title. */
const FIELD: [RegExp, number][] = [
  [/manufactur|ผลิต/i, 0],
  [/retail|ค้าปลีก/i, 1],
  [/distribut|คลัง|กระจาย/i, 2],
  [/fintech|finance|bank|การเงิน|database/i, 3],
  [/logistic|ขนส่ง/i, 4],
  [/health|medical|แพทย์|เวช/i, 5],
];
function workCard(w: Work, i: number): Raw {
  const hit = (FIELD.find(([re]) => re.test(w.tag)) ?? FIELD.find(([re]) => re.test(w.t)))?.[1];
  const art = WORKS[hit ?? i % WORKS.length];
  const own = w.tag.split('·')[1]?.trim();
  const field = hit !== undefined ? art.field : own;
  return html`<li data-kind="${w.cat}"><img src="${art.src}" width="${art.w}" height="${art.h}" alt="${art.alt}" loading="lazy" decoding="async"><p class="works__r">${wM(w.m)}</p><h3>${wT(w.t)}</h3><p>${wD(w.d)}</p><p class="pinfo"><span>${kindName(w.cat)}</span>${field ? html`<span>${field}</span>` : ''}</p></li>`;
}
const sumL = copy(D.portfolio.stats.map((s) => s.l), SUMS);

export async function renderPortfolio(): Promise<string> {
  const [c, all, cats] = await Promise.all([loadCtx(), getAllArticles('latest'), getCats()]);
  const pf = c.home.portfolio;
  const sig = (l: Work[]) => JSON.stringify(l.map((w) => [w.cat, w.tag, w.t, w.d, w.m]));
  const works = sig(pf.allWork) === sig(D.portfolio.allWork) ? WORK_ORDER.map((i) => pf.allWork[i]) : pf.allWork;
  const kinds = ['all', ...new Set([...Object.keys(KIND), ...works.map((w) => w.cat)])]
    .map((k) => ({ k, n: k === 'all' ? works.length : works.filter((w) => w.cat === k).length }))
    .filter((x) => x.n > 0)
    .map(
      ({ k, n }, i) =>
        html`<button type="button" role="radio" aria-checked="${i === 0 ? 'true' : 'false'}" tabindex="${i === 0 ? '0' : '-1'}" data-kind="${k}">${k === 'all' ? 'ทั้งหมด' : kindName(k)} <i class="num">${n}</i></button>`,
    );
  const read = PF_READ.map((s) => all.find((a) => a.slug === s)).filter((a) => a !== undefined);
  return renderPage({
    ctx: c,
    nav: 'portfolio',
    title: 'ผลงาน · PMN Digital',
    description: 'ผลงานระบบ ERP, CRM, ฐานข้อมูล และซอฟต์แวร์สั่งทำ พร้อมผลลัพธ์ที่วัดได้จริง — PMN Digital',
    canonical: '/portfolio',
    bodyClass: 'p-work',
    company: true,
    main: fill(PORTFOLIO, {
      portfolioH1: heading(pf, D.portfolio, F.portfolioH1),
      portfolioLead: pick(pf.subtitle, D.portfolio.subtitle, F.portfolioLead),
      kinds: html`<div class="seg seg--w" role="radiogroup" aria-label="ประเภทงาน">${kinds}</div>`,
      works: html`<ul class="works">${works.map(workCard)}</ul>`,
      wall: html`<ul class="wall">${logosOf(c.home).map((l) => logoTile(l))}</ul>`,
      sums: html`<dl class="sums">${pf.stats.map((s) => html`<div><dt class="num">${s.v}</dt><dd>${sumL(s.l)}</dd></div>`)}</dl>`,
      trio: trio((read.length === 3 ? read : all).slice(0, 3), cats),
    }),
  });
}

/* ---------------- pricing ---------------- */
// the page answers this one in its own block ("รวมอยู่แล้ว / แจ้งแยกตามจริง")
const INCLUDED_Q = D.faqs[3];

export async function renderPricing(): Promise<string> {
  const c = await loadCtx();
  const pp = c.home.pricingPage;
  const faqs = c.home.faqs.filter((f) => f.q !== INCLUDED_Q.q || f.a !== INCLUDED_Q.a);
  const ld = c.home.faqs.length
    ? [
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: c.home.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        },
      ]
    : [];
  return renderPage({
    ctx: c,
    nav: 'pricing',
    title: 'ราคา · PMN Digital',
    description: 'แพ็กเกจพัฒนาระบบที่โปร่งใสและยืดหยุ่นตามขนาดธุรกิจ พร้อมทีมดูแลหลังส่งมอบ — PMN Digital',
    canonical: '/pricing',
    bodyClass: 'p-price',
    company: true,
    ld,
    main: fill(PRICING, {
      pricingH1: heading(pp, D.pricingPage, F.pricingH1),
      pricingLead: pick(pp.subtitle, D.pricingPage.subtitle, F.pricingLead),
      plans: plans(c.home, (k) => `/contact?plan=${encodeURIComponent(k)}`),
      faq: faqItems(faqs),
    }),
  });
}

/* ---------------- contact ---------------- */
const FORM = html`<form class="form" novalidate aria-labelledby="f-h" data-send="/api/public/leads" data-ok="ส่งข้อความเรียบร้อย ทีมงานจะติดต่อกลับภายใน 24 ชั่วโมง">${leadFields('CONTACT', 'contact-page')}<h2 id="f-h">ส่งข้อความถึงเรา</h2>
  <p class="form__plan" hidden><span>แพ็กเกจที่เลือก <b></b></span><button type="button" aria-label="เอาแพ็กเกจที่เลือกออก">${ico('x')}</button><input type="hidden" name="plan"></p>
  <label>ชื่อ-นามสกุล<input name="name" autocomplete="name" required maxlength="120" placeholder="ชื่อของคุณ"><span class="err">กรุณากรอกชื่อ</span></label>
  <label>บริษัทหรือองค์กร (ไม่บังคับ)<input name="company" autocomplete="organization" maxlength="160" placeholder="ชื่อองค์กร"></label>
  <label>อีเมล<input name="email" type="email" autocomplete="email" required maxlength="160" placeholder="name@company.co.th"><span class="err">กรุณากรอกอีเมลให้ถูกต้อง</span></label>
  ${PHONE_FIELD}
  <label>บริการที่สนใจ<select name="service"><option value="">ยังไม่แน่ใจ</option><option value="database">ระบบฐานข้อมูล</option><option value="erp">ระบบ ERP</option><option value="crm">ระบบ CRM</option><option value="custom">ซอฟต์แวร์สั่งทำ</option><option value="other">อื่น ๆ</option></select></label>
  <label>รายละเอียดโครงการ (ไม่บังคับ)<textarea name="message" rows="4" maxlength="3900" placeholder="เล่าสิ่งที่อยากทำ หรือปัญหาที่เจอ"></textarea></label>
  <button class="btn btn--main">ส่งข้อความ ${ico('arrow')}</button><p class="form__say" role="status"><span class="nb">เราเคารพความเป็นส่วนตัวของคุณ</span></p></form>`;

export async function renderContact(): Promise<string> {
  const c = await loadCtx();
  const ct = c.home.contact;
  // "09:00–18:00" → "09:00-18:00" for the open-now line; anything the script cannot read falls back to office hours
  const m = hoursOf(c).match(/(\d{1,2}:\d{2})\D+(\d{1,2}:\d{2})/);
  return renderPage({
    ctx: c,
    nav: 'contact',
    title: 'ติดต่อเรา · PMN Digital',
    description: 'คุยกับทีม PMN Digital ปรึกษาฟรี ไม่มีข้อผูกมัด ทีมงานติดต่อกลับภายใน 24 ชั่วโมง',
    canonical: '/contact',
    bodyClass: 'p-talk',
    company: true,
    main: fill(CONTACT, {
      contactH1: heading(ct, D.contact, F.contactH1),
      contactLead: pick(ct.subtitle, D.contact.subtitle, F.contactLead),
      hours: m ? `${m[1]}-${m[2]}` : '09:00-18:00',
      form: FORM,
    }),
  });
}
