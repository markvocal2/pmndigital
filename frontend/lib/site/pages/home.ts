import { getPublicPromotions, getServerStatus, getStatusPage, type Promotion } from '@/lib/cms';
import { defaultHomeContent, type HomeData } from '@/lib/home-content';
import { getAllArticles, loadCtx, num, statStr, dateShort, type SiteCtx } from '../data';
import { care as CARE, F, HOME, perks as PERKS, quotes as QUOTES, stepAlt, steps as STEPS, svcTabs as TABS } from '../design';
import { html, noBreaks, raw, type Raw } from '../html';
import { REEL_SECTION } from '../reel';
import { blogUrl, leadFields, logosOf, logoTile, PHONE_FIELD, plans, statOf, techGroups, techItem } from '../sections';
import { A, faqItems, ico, renderPage } from '../shell';
import { copy, fill, pick, thai, titleOf } from '../text';
import { consoleScreen } from './status';

const D = defaultHomeContent;
/** Content equality: jsonb hands object keys back in its own order. */
const same = <T extends object>(a: T[], b: T[]) => {
  const sig = (l: T[]) => JSON.stringify(l.map((x) => Object.entries(x).sort(([p], [q]) => (p < q ? -1 : 1))));
  return sig(a) === sig(b);
};

/* ---------------- hero ---------------- */
const TITLE2 = ['ที่ธุรกิจคุณต้องการได้ดั่งใจ', D.hero.title2];
const unquote = (s: string) => s.replace(/[“”"]/g, '').trim();
function hero(h: HomeData) {
  const { title1, highlight, title2, subtitle, ctaPrimary, ctaSecondary } = h.hero;
  const word = unquote(highlight);
  const untouched = title1 === D.hero.title1 && highlight === D.hero.highlight && TITLE2.includes(title2);
  return {
    heroSr: untouched ? F.heroSr : noBreaks(`${title1}${word}${title2}`),
    heroT1: title1 === D.hero.title1 ? raw(F.heroT1) : html`<span class="nb">${title1}</span>`,
    heroWord: word,
    heroT2: pick(title2, TITLE2, F.heroT2),
    heroLead: pick(subtitle, D.hero.subtitle, F.heroLead),
    heroCta: ctaPrimary === D.hero.ctaPrimary ? F.heroCta : ctaPrimary,
    heroCta2: ctaSecondary === D.hero.ctaSecondary ? F.heroCta2 : ctaSecondary,
  };
}

function clients(h: HomeData): Raw {
  const logos = logosOf(h);
  return html`<div class="belt"><ul>${logos.map((l) => logoTile(l))}${logos.map((l) => logoTile(l, true))}</ul></div>`;
}

/* ---------------- services, process ---------------- */
const tabH = copy(D.services.map((s) => s.th), TABS.map((t) => t.h));
const tabD = copy(D.services.map((s) => s.d), TABS.map((t) => t.d));
// the design animates four scenes, one per default service
const svcTabs = (h: HomeData) =>
  html`${h.services.slice(0, TABS.length).map(
    (s, i) => html`<button role="tab" id="s${i}" aria-controls="sv${i}" aria-selected="${i === 0 ? 'true' : 'false'}"><h3>${tabH(s.th)}</h3><p>${tabD(s.d)}</p></button>`,
  )}`;

const stepH = copy(D.process.map((s) => s.t), STEPS.map((s) => s.h));
const stepD = copy(D.process.map((s) => s.d), STEPS.map((s) => s.d));
function steps(h: HomeData): Raw {
  const pic = (i: number) => Math.min(i, stepAlt.length - 1);
  const tabs = h.process.map(
    (s, i) => html`<button role="tab" id="p${i}" aria-controls="pv${i}" aria-selected="${i === 0 ? 'true' : 'false'}"><h3>${stepH(s.t)}</h3><p>${stepD(s.d)}</p></button>`,
  );
  const views = h.process.map(
    (_s, i) =>
      html`<div class="view${i === 0 ? ' is-on' : ''}" id="pv${i}" role="tabpanel" aria-labelledby="p${i}"><img src="${A}img/process-${pic(i) + 1}.webp" alt="${stepAlt[pic(i)]}" loading="lazy" width="1600" height="1199"></div>`,
  );
  return html`<div class="steps" role="tablist" aria-label="ขั้นตอนการทำงาน" data-auto="5000">${tabs}</div><div class="scene bigscene">${views}</div></div>`;
}

/* ---------------- tools, care, quotes ---------------- */
const TOOL_ROWS = [
  ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Docker', 'Kubernetes'],
  ['React', 'Next.js', 'Node.js', '.NET', 'Python', 'Google Cloud', 'AWS'],
];
// four copies of each row make the belt endless
const tools = (h: HomeData) =>
  html`<div class="tools">${techGroups(h.techs, TOOL_ROWS).map((row) => html`<ul>${[0, 1, 2, 3].flatMap(() => row.map((t) => techItem(t, false)))}</ul>`)}</div>`;

// the design leads with security, then support; the CMS keeps its own order (online, security, on time, support)
const CARE_ORDER = [1, 3, 2, 0];
const careH = copy(CARE_ORDER.map((i) => D.why.bento[i].h), CARE.map((x) => x.h));
const careD = copy(CARE_ORDER.map((i) => D.why.bento[i].d), CARE.map((x) => x.d));
function care(h: HomeData): Raw {
  const all = h.why.bento.map((b, i) => ({ ...b, icon: CARE[Math.max(0, CARE_ORDER.indexOf(i % 4))].icon }));
  const list = same(h.why.bento, D.why.bento) ? CARE_ORDER.map((i) => all[i]) : all;
  return html`<ul>${list.map((b) => html`<li>${ico(b.icon)}<h3>${careH(b.h)}</h3><p>${careD(b.d)}</p></li>`)}</ul>`;
}
function facts(h: HomeData): Raw {
  const list = same(h.stats, D.stats) ? [3, 0, 1, 2].map((i) => h.stats[i]) : h.stats;
  return html`<dl class="facts">${list.map((s) => html`<div><dt><b class="num">${statStr(s)}</b></dt><dd>${s.label}</dd></div>`)}</dl>`;
}

// the design adds one review posted on the Facebook page (second) to the three in the CMS; it shows while those are untouched
const [Q0, POSTED, Q1, Q2] = QUOTES;
const quoteQ = copy(D.testimonials.map((t) => t.q), [Q0.q, Q1.q, Q2.q]);
const quoteN = copy(D.testimonials.map((t) => t.n), [Q0.n, Q1.n, Q2.n]);
const quoteR = copy(D.testimonials.map((t) => t.r), [Q0.r, Q1.r, Q2.r]);
function quotes(h: HomeData): Raw {
  const list = h.testimonials.map((t) => ({ q: quoteQ(t.q), n: quoteN(t.n), r: quoteR(t.r) }));
  if (same(h.testimonials, D.testimonials)) list.splice(1, 0, { q: raw(POSTED.q), n: raw(POSTED.n), r: raw(POSTED.r) });
  return html`<div class="quotes">${list.map((t) => html`<figure><blockquote>${t.q}</blockquote><figcaption><b>${t.n}</b> ${t.r}</figcaption></figure>`)}</div>`;
}

/* ---------------- promotions: only while one runs (/admin/promotions) ---------------- */
function promotions(list: Promotion[]): Raw {
  if (!list.length) return raw('');
  const cards = list.slice(0, 3).map((p) => {
    const price =
      p.finalPrice != null
        ? html`<p class="plan__price num">฿${num(p.finalPrice)}</p><p class="plan__old num">${p.originalPrice != null ? `ราคาปกติ ฿${num(p.originalPrice)}` : (p.priceUnit ?? '')}</p>`
        : html`<p class="plan__price">${p.badge || 'โปรโมชัน'}</p><p class="plan__old">${p.subtitle ?? ''}</p>`;
    return html`<article class="plan${p.featured ? ' plan--pick' : ''}"><h3>${thai(p.title)}</h3><p class="plan__who">${thai(p.description || p.subtitle)}</p>${price}<ul>${
      p.couponCode ? html`<li>${ico('check')}<span>โค้ด ${p.couponCode}</span></li>` : ''
    }</ul><a class="btn ${p.featured ? 'btn--main' : 'btn--line'}" href="${p.ctaUrl || '/promotions'}">${p.ctaText || 'ดูรายละเอียด'}</a></article>`;
  });
  return html`<section class="sec sec--black promos" id="promotions"><div class="wrap"><div class="sec__head sec__head--c"><h2>โปรโมชันตอนนี้</h2></div><div class="plans">${cards}</div></div></section>
`;
}

/* ---------------- register ---------------- */
const perkT = copy(D.register.privileges.map((p) => p.t), PERKS);
const perks = (h: HomeData) => html`<ul>${h.register.privileges.map((p) => html`<li>${ico('check')}<span>${perkT(p.t)}</span></li>`)}</ul>`;

function joinForm(c: SiteCtx, coupon: boolean): Raw {
  const code = c.home.register.couponCode;
  const ok = code
    ? `ลงทะเบียนเรียบร้อย คูปองส่วนลดของคุณคือ ${code} ทีม PMN จะส่งสิทธิพิเศษให้ทางอีเมล`
    : 'ลงทะเบียนเรียบร้อย ทีม PMN จะส่งสิทธิพิเศษให้ทางอีเมล';
  return html`<form class="form" novalidate data-p="6" data-send="/api/public/leads" data-ok="${ok}">${leadFields('REGISTER', 'home-register')}<h3>กรอกข้อมูลสั้น ๆ</h3>
  <label>ชื่อ-นามสกุล<input name="name" autocomplete="name" required maxlength="120" placeholder="ชื่อของคุณ"><span class="err">กรุณากรอกชื่อ</span></label>
  <label>อีเมล<input name="email" type="email" autocomplete="email" required maxlength="160" placeholder="name@company.co.th"><span class="err">กรุณากรอกอีเมลให้ถูกต้อง</span></label>
  ${PHONE_FIELD}
  <label>บริการที่สนใจ<select name="service"><option>ยังไม่แน่ใจ</option><option>ระบบฐานข้อมูล</option><option>ระบบ ERP</option><option>ระบบ CRM</option><option>ซอฟต์แวร์สั่งทำ</option></select></label>
  ${coupon ? raw('<label>โค้ดส่วนลด (ถ้ามี)<input name="couponCode" autocomplete="off" maxlength="40"></label>\n  ') : ''}<button class="btn btn--main">${c.home.hero.ctaPrimary} ${ico('arrow')}</button><p class="form__say" role="status"><span class="nb">ปรึกษาฟรี</span> <span class="nb">ไม่มีข้อผูกมัด</span></p></form>`;
}

/* ---------------- page ---------------- */
export async function renderHome(): Promise<string> {
  const [c, all, status, server, promos] = await Promise.all([loadCtx(), getAllArticles('latest'), getStatusPage(), getServerStatus(), getPublicPromotions()]);
  const h = c.home;
  const news = all
    .slice(0, 4)
    .map((a) => html`<a href="${blogUrl(a.slug)}"><time>${dateShort(a.publishedAt)}</time><h3>${titleOf(a, 'n')}</h3></a>`);
  let tpl = HOME;
  // without live numbers the monitoring section would be an empty screen
  const noc = consoleScreen(status, server);
  if (!noc) tpl = tpl.replace(/<section class="noc"[\s\S]*?<\/section>\n?/, '');
  const main = fill(tpl, {
    ...hero(h),
    reel: REEL_SECTION,
    clients: clients(h),
    orgs: statOf(c, /องค์กร/)?.target ?? 80,
    svcTabs: svcTabs(h),
    steps: steps(h),
    noc: noc ?? '',
    techTitle: pick(h.why.techTitle, D.why.techTitle, F.techTitle),
    techDesc: pick(h.why.techDesc, D.why.techDesc, F.techDesc),
    tools: tools(h),
    care: care(h),
    facts: facts(h),
    quotes: quotes(h),
    promos: promotions(promos),
    plans: plans(h, () => '#join'),
    faq: faqItems(h.faqs),
    total: all.length,
    news: html`<div class="news">${news}</div>`,
    joinTitle: pick(h.register.title, D.register.title, F.joinTitle),
    perks: perks(h),
    joinForm: joinForm(c, promos.some((p) => p.couponCode)),
  });
  // SEO set in /admin/home wins, then site defaults from /admin/settings
  const title = noBreaks(c.seo.metaTitle || c.settings?.defaultMetaTitle || 'PMN Digital — รับออกแบบระบบฐานข้อมูล ERP, CRM และซอฟต์แวร์เฉพาะทาง');
  return renderPage({
    ctx: c,
    nav: 'home',
    title,
    description:
      c.seo.metaDesc || c.settings?.defaultMetaDesc || 'PMN Digital เอเจนซีออกแบบและพัฒนาระบบฐานข้อมูล ERP, CRM และซอฟต์แวร์สั่งทำแบบครบวงจร',
    ogImage: c.seo.ogImage || c.settings?.ogDefaultUrl || null,
    canonical: '/',
    main,
  });
}
