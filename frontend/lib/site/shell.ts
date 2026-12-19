import { defaultHomeContent } from '@/lib/home-content';
import type { SiteCtx } from './data';
import { AGAIN, F, FLY, FOOT, HEAD, HEAD_HOME, RING_CSS, SKY, SKY_HOME, SPRITE, SPRITE_HOME, faq as FAQ } from './design';
import { html, raw, type Raw } from './html';
import { copy, fill, pick } from './text';

export const SITE = 'https://pmndigital.co';
/** Where the design's files live (written by tools/site-design/build.py). */
export const A = '/assets/site/';
/** The home page's scroll-driven story: film, frames and GSAP. Kept outside A, which build.py rewrites. */
export const REEL = '/assets/reel/';
/** Bump when anything under public/assets changes (cache-busting query). */
export const ASSET_V = '202612191';

export type NavKey = 'home' | 'services' | 'portfolio' | 'pricing' | 'contact' | 'blog' | 'status' | null;

export const ico = (id: string) => raw(`<svg class="ic" aria-hidden="true"><use href="#${id}"/></svg>`);

export interface PageOpts {
  ctx: SiteCtx;
  nav: NavKey;
  title: string;
  description: string;
  /** Path (e.g. "/services") or absolute URL; omitted = no canonical tag. */
  canonical?: string;
  ogType?: 'website' | 'article';
  ogImage?: string | null;
  noindex?: boolean;
  ld?: Record<string, unknown>[];
  /** p-svc, p-work, … (the design's page class); the home page has none. */
  bodyClass?: string;
  /** Pages that use pages/company.{css,js}. */
  company?: boolean;
  main: Raw;
  /** Extra attributes on <body> (already escaped markup). */
  bodyAttrs?: Raw;
}

const abs = (u: string) => (u.startsWith('http') ? u : SITE + u);

/** Headless JSON for <script type="application/ld+json"> — "<" is escaped so the payload cannot close the tag. */
const ldJson = (o: unknown) => raw(JSON.stringify(o).replace(/</g, '\\u003c'));

const D = defaultHomeContent;
const faqQ = copy(D.faqs.map((f) => f.q), FAQ.map((f) => f.q));
const faqA = copy(D.faqs.map((f) => f.a), FAQ.map((f) => f.a));

/** The FAQ accordion (also the source of the chat panel's answers). */
export const faqItems = (faqs: { q: string; a: string }[]): Raw =>
  html`${faqs.map(
    (f, i) => html`<details${i === 0 ? raw(' open') : ''}><summary><span>${faqQ(f.q)}</span>${ico('plus')}</summary><p>${faqA(f.a)}</p></details>`,
  )}`;

/* The design has the contact details written into its templates. The CMS stays the source: where it holds something
   else, that value replaces the design's everywhere on the page. */
const PHONE = '062-949-2351';
const TEL = '+66629492351';
const MAIL = 'support@pmndigital.co';
const HOURS = '09:00–18:00';
const OFFICE = '<span class="nb">กรุงเทพมหานคร</span> <span class="nb">ประเทศไทย</span>';

export const hoursOf = (c: SiteCtx) => c.home.contact.hoursWeekday.replace(/\s*[–—-]\s*/, '–').trim();
export function phoneOf(c: SiteCtx): string {
  const p = (c.home.contact.phone || c.settings?.contactPhone || '').trim();
  return p && !/x{3}/i.test(p) ? p : PHONE;
}

function contactDetails(page: string, c: SiteCtx): string {
  const safe = (s: string) => html`${s}`.value;
  const phone = phoneOf(c);
  let out = page;
  if (phone !== PHONE) {
    const digits = phone.replace(/[^\d+]/g, '');
    out = out.replaceAll(TEL, safe(digits.startsWith('0') ? '+66' + digits.slice(1) : digits)).replaceAll(PHONE, safe(phone));
  }
  if (c.email !== MAIL) out = out.replaceAll(MAIL, safe(c.email));
  if (hoursOf(c) !== HOURS) out = out.replaceAll(HOURS, safe(hoursOf(c)));
  const { office, hoursWeekend } = c.home.contact;
  if (office !== D.contact.office) out = out.replaceAll(OFFICE, safe(office));
  if (hoursWeekend !== D.contact.hoursWeekend) out = out.replaceAll(D.contact.hoursWeekend, safe(hoursWeekend));
  return out;
}

export function renderPage(o: PageOpts): string {
  const { ctx } = o;
  const home = o.nav === 'home';
  const canonical = o.canonical ? abs(o.canonical) : null;
  const og = abs(o.ogImage || '/assets/img/og.jpg');
  const orgLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'PMN Digital',
    legalName: 'PMN Digital Agency Co.,Ltd.',
    url: SITE,
    logo: `${SITE}/assets/logo-white.png`,
    email: ctx.email,
    telephone: phoneOf(ctx) === PHONE ? TEL : phoneOf(ctx),
    address: { '@type': 'PostalAddress', addressLocality: 'Bangkok', addressCountry: 'TH' },
  };
  const lds = home ? [orgLd, ...(o.ld ?? [])] : (o.ld ?? []);
  const css = home
    ? ['style.css', 'brief/brief.css', 'brief/ring.css', 'brief/erp.css', 'live.css', 'reel.css']
    : ['style.css', 'pages/pages.css', ...(o.company ? ['pages/company.css'] : []), 'live.css'];
  const js = home
    ? ['mascot-init.js', 'brief/erp.js', 'brief/brief.js', 'brief/ring.js']
    : ['pages/pages.js', ...(o.company ? ['pages/company.js'] : [])];
  const head = home || !o.nav ? (home ? HEAD_HOME : HEAD) : HEAD.replaceAll(`href="/${o.nav}">`, `href="/${o.nav}" aria-current="page">`);
  const foot = fill(FOOT, {
    year: new Date().getFullYear(),
    footDesc: pick(ctx.home.footer.desc, D.footer.desc, F.footDesc),
  });

  const doc = html`<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="utf-8">
${o.noindex ? raw('<meta name="robots" content="noindex, nofollow">\n') : ''}<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0e5ac8">
<title>${o.title}</title>
<meta name="description" content="${o.description}">
${canonical ? html`<link rel="canonical" href="${canonical}">\n` : ''}<meta property="og:type" content="${o.ogType ?? 'website'}">
<meta property="og:site_name" content="PMN Digital">
<meta property="og:title" content="${o.title}">
<meta property="og:description" content="${o.description}">
${canonical ? html`<meta property="og:url" content="${canonical}">\n` : ''}<meta property="og:image" content="${og}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/img/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
${raw(home ? SKY_HOME : SKY)}
${raw(AGAIN)}
${home ? raw(RING_CSS + '\n') : ''}${css.map((f) => html`<link rel="stylesheet" href="${A + f}">\n`)}${lds.map((l) => html`<script type="application/ld+json">${ldJson(l)}</script>\n`)}</head>
<body${o.bodyClass ? html` class="${o.bodyClass}"` : ''}${home ? '' : html` data-root="${A}"`}${o.bodyAttrs ?? ''}>
<a class="skip" href="#main">ข้ามไปยังเนื้อหา</a>
${raw(home ? SPRITE_HOME : SPRITE)}
${raw(head)}
<main id="main">
${o.main}
</main>${o.bodyClass === 'p-art' ? raw('<div class="bar" aria-hidden="true"><i></i></div>') : ''}
${home ? raw(foot.value.replace('<button class="ask"', `${FLY}\n<button class="ask"`)) : foot}
${home ? '' : html`<template id="faq">${faqItems(ctx.home.faqs)}</template>\n`}<script src="${A}live.js"></script><script src="${A}chat.js"></script>
${home ? html`<script src="${A}app.js"></script>\n` : ''}${home ? html`<script src="${REEL}vendor/gsap.min.js" defer></script><script src="${REEL}vendor/ScrollTrigger.min.js" defer></script><script src="${A}reel.js" defer></script>\n` : ''}${js.map((f) => html`<script type="module" src="${A + f}"></script>\n`)}</body>
</html>
`;
  // Every local asset gets the release stamp: artwork keeps its filename across design updates,
  // so without it browsers and the CDN would keep serving yesterday's image.
  return contactDetails(doc.value, ctx).replace(/((?:src|srcset|href|poster)=")(\/assets\/[^"?#\s]+)(?=")/g, `$1$2?v=${ASSET_V}`);
}

/** Wrap a rendered page in a Response. */
export function page(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      // Data underneath is cached for 30–120s by the fetch layer; the HTML itself is per request.
      'Cache-Control': 'no-store',
    },
  });
}
