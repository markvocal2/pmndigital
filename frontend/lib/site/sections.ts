/* Blocks used by more than one page. */
import { defaultHomeContent, type HomeData } from '@/lib/home-content';
import { isVideoUrl, type Article, type ArticleCategory } from '@/lib/cms';
import { catOf, dateShort, isoDay, type SiteCtx, readMins } from './data';
import { clients as CLIENTS, plans as PLANS, POSTERS, TECH_ICON } from './design';
import { html, raw, type Raw } from './html';
import { A, ico } from './shell';
import { copy, thai, titleOf } from './text';

const D = defaultHomeContent;

/* ---------------- client logos ---------------- */
/* The design's trimmed copies of the CMS logos, in the design's order. A logo added later in /admin/home follows them with
   its own file. The CMS names two of them differently from what the logo says, hence the patterns. */
const LOGO_RE: Record<string, RegExp> = {
  'worldwide-trade-thai': /worldwide/i,
  dga: /^dga$/i,
  thaihealth: /สสส|thaihealth/i,
  toyota: /toyota/i,
  bde: /^bde$/i,
  krungsri: /กรุงศรี|krungsri/i,
  kmutnb: /kmutnb|มจพ/i,
  huawei: /huawei/i,
  mcu: /มจร|mcu/i,
  toursure: /toursure/i,
  opendurian: /opendurian/i,
  mwa: /^mwa$/i,
  mirai: /mirai/i,
  'spm-chachoengsao': /ฉะเชิงเทรา|สพม/i,
  pnma: /pnma/i,
  reynolds: /reynolds/i,
};
const fileKey = (src: string) => src.replace(/^.*\/|\.\w+$/g, '');

interface Logo {
  src: string;
  alt: string;
  url?: string;
}
export function logosOf(h: HomeData): Logo[] {
  const rank = (name: string) => CLIENTS.findIndex((c) => LOGO_RE[fileKey(c.src)]?.test(name.trim()));
  return h.trustedLogos
    .filter((l) => l.logoUrl)
    .map((l, i) => ({ l, i, at: rank(l.name) }))
    .sort((a, b) => (a.at < 0 ? 1e3 + a.i : a.at) - (b.at < 0 ? 1e3 + b.i : b.at))
    .map(({ l, at }) => ({ src: at < 0 ? l.logoUrl : CLIENTS[at].src, alt: at < 0 ? l.name : CLIENTS[at].alt, url: l.url || undefined }));
}
/** One logo tile. The belt shows every logo twice; the copy is silent and out of the tab order. */
export function logoTile(l: Logo, echo = false): Raw {
  const img = html`<img src="${l.src}" alt="${echo ? '' : l.alt}">`;
  return l.url
    ? html`<li><a href="${l.url}" target="_blank" rel="noopener"${echo ? raw(' tabindex="-1" aria-hidden="true"') : ''}>${img}</a></li>`
    : html`<li>${img}</li>`;
}

/* ---------------- tools ---------------- */
export function techItem(name: string, wrap: boolean): Raw {
  const icon = TECH_ICON[name.toLowerCase()];
  return html`<li>${icon ? raw(`<svg class="tl" aria-hidden="true"><use href="#t-${icon}"/></svg>`) : ''}${wrap ? html`<span>${name}</span>` : name}</li>`;
}
/** CMS tools sorted into the design's groups and order; a tool the design has not met joins the last group. */
export function techGroups(techs: string[], groups: string[][]): string[][] {
  const low = (s: string) => s.toLowerCase();
  const out = groups.map((g) => g.flatMap((n) => techs.filter((t) => low(t) === low(n))));
  const known = new Set(groups.flat().map(low));
  out[out.length - 1].push(...techs.filter((t) => !known.has(low(t))));
  return out.filter((g) => g.length);
}

/* ---------------- price cards ---------------- */
const thb = (n: number) => '฿' + n.toLocaleString('en-US');
const planWho = copy(D.pricing.tiers.map((t) => t.th), PLANS.map((p) => p.who));
const planFeat = copy(D.pricing.tiers.flatMap((t) => t.feats), PLANS.flatMap((p) => p.feats));
export const planKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, '-');

export function plans(h: HomeData, href: (key: string) => string): Raw {
  const cards = h.pricing.tiers.map((t) => {
    const price = t.custom
      ? raw('<p class="plan__price">ตามขอบเขต</p><p class="plan__old">คุยก่อน แล้วจึงเสนอราคา</p>')
      : html`<p class="plan__price num" data-a="${thb(t.disc)}" data-b="${thb(t.base)}">${thb(t.disc)}</p><p class="plan__old num">ราคาปกติ ${thb(t.base)}</p>`;
    return html`<article class="plan${t.popular ? ' plan--pick' : ''}" data-key="${planKey(t.name)}"><h3>${t.name}${t.popular ? raw(' <small>แนะนำ</small>') : ''}</h3><p class="plan__who">${planWho(t.th)}</p>${price}<ul>${t.feats.map(
      (f) => html`<li>${ico('check')}<span>${planFeat(f)}</span></li>`,
    )}</ul><a class="btn ${t.popular ? 'btn--main' : 'btn--line'}" href="${href(planKey(t.name))}">${t.custom ? 'ขอใบเสนอราคา' : `เลือก ${t.name}`}</a></article>`;
  });
  return html`<div class="plans">${cards}</div>`;
}

/* ---------------- articles ---------------- */
export const blogUrl = (slug: string) => `/blog/${encodeURIComponent(slug)}`;

/** The design's still for a cover (the CMS covers are mostly videos); a cover changed or added since falls back to the CMS file. */
export function coverPic(a: Article, size: 'big' | 'small', eager = false): Raw {
  const p = POSTERS[a.slug];
  const load = eager ? raw('fetchpriority="high"') : raw('loading="lazy" decoding="async"');
  if (p && p[0] === a.coverImageUrl) {
    return size === 'big'
      ? html`<img src="${A}blog/img/${a.slug}.webp" width="${p[1]}" height="${p[2]}" alt="" ${load}>`
      : html`<img src="${A}blog/img/${a.slug}-s.webp" width="${p[3]}" height="${p[4]}" alt="" ${load}>`;
  }
  if (!a.coverImageUrl) return html`<img src="${A}img/process-1.webp" width="1600" height="1199" alt="" ${load}>`;
  return isVideoUrl(a.coverImageUrl)
    ? html`<video src="${a.coverImageUrl}#t=0.1" muted playsinline preload="metadata" tabindex="-1" aria-hidden="true"></video>`
    : html`<img src="${a.coverImageUrl}" alt="" ${load}>`;
}

/** "เทคโนโลยี · 11 ธ.ค. 69 · 4 นาที" */
export const info = (a: Article, cats: ArticleCategory[], more?: Raw): Raw =>
  html`<span class="pinfo num"><span>${catOf(a, cats).name}</span>${a.publishedAt ? html`<time datetime="${isoDay(a.publishedAt)}">${dateShort(a.publishedAt)}</time>` : ''}<span>${readMins(a)} นาที</span>${more ?? ''}</span>`;

export const trio = (list: Article[], cats: ArticleCategory[]): Raw =>
  html`<ul class="trio">${list.map(
    (a) => html`<li><a href="${blogUrl(a.slug)}"><span class="trio__pic">${coverPic(a, 'small')}</span><h3>${titleOf(a)}</h3>${info(a, cats)}</a></li>`,
  )}</ul>`;

/* ---------------- forms (sent by public/assets/site/live.js) ---------------- */
/** A field people never see; a bot that fills it is dropped by the API. */
export const HONEYPOT = raw('<div class="hp" aria-hidden="true"><label>Website<input name="hp" type="text" tabindex="-1" autocomplete="off"></label></div>');
/** Phone is required on every lead form (Mark, 2 Dec 2026): at least nine digits, however they are typed. */
export const PHONE_FIELD = raw(
  '<label>เบอร์โทร<input name="phone" type="tel" autocomplete="tel" inputmode="tel" required maxlength="40" pattern="(?:\\D*\\d){9,}\\D*" placeholder="08x-xxx-xxxx"><span class="err">กรุณากรอกเบอร์โทรที่ติดต่อได้</span></label>',
);
export const leadFields = (type: 'REGISTER' | 'CONTACT', source: string): Raw =>
  html`<input type="hidden" name="type" value="${type}"><input type="hidden" name="source" value="${source}">${HONEYPOT}`;

export const statOf = (c: SiteCtx, re: RegExp) => c.home.stats.find((s) => re.test(s.label));
export { thai };
