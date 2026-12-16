import {
  getPublicArticles,
  getPublicCategories,
  getPublicHome,
  getPublicSettings,
  type Article,
  type ArticleCategory,
  type SiteSettings,
} from '@/lib/cms';
import { mergeHome, type HomeData } from '@/lib/home-content';

export interface SiteCtx {
  home: HomeData;
  settings: SiteSettings | null;
  email: string;
  /** Home SEO overrides from /admin/home. */
  seo: { metaTitle?: string; metaDesc?: string; ogImage?: string };
}

export async function loadCtx(): Promise<SiteCtx> {
  const [settings, homeRow] = await Promise.all([getPublicSettings(), getPublicHome()]);
  const home = mergeHome(homeRow?.data);
  // with the backend unreachable `home` is all defaults, whose e-mail is a placeholder
  const email = (homeRow && home.contact.email) || settings?.contactEmail || 'support@pmndigital.co';
  const seo = (homeRow?.seo ?? {}) as SiteCtx['seo'];
  return { home, settings, email, seo };
}

/* ---------------- formatting ---------------- */
const TZ = 'Asia/Bangkok';
/** "28 ก.ย. 69" */
export const dateShort = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: TZ }) : '';
/** "28 กันยายน 2569" */
export const dateFull = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ }) : '';
/** "3 ต.ค. 2569" */
export const dateMid = (s?: string | number | Date | null) =>
  s ? new Date(s).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ }) : '';
export const num = (n: number) => n.toLocaleString('en-US');
export const pad2 = (n: number) => String(n).padStart(2, '0');

/** Stat value as the odometer string: 120 + "+" → "120+", 99.9 + "%" → "99.9%". */
export const statStr = (s: { target: number; suffix: string }) => `${s.target}${s.suffix}`;

/* ---------------- blog ---------------- */
export interface Cat {
  slug: string;
  name: string;
}
/** Uncategorised articles. */
export const OTHER_CAT: Cat = { slug: 'other', name: 'อื่น ๆ' };

export function catOf(a: Article, cats: ArticleCategory[]): Cat {
  const c = cats.find((x) => x.id === a.categoryId);
  return c ? { slug: c.slug, name: c.name } : OTHER_CAT;
}

/** Every live article, newest first (the API pages at 50). */
export async function getAllArticles(sort: 'latest' | 'views' = 'latest'): Promise<Article[]> {
  const first = await getPublicArticles(`limit=50&page=1&sort=${sort}`);
  const out = [...first.items];
  const pages = Math.ceil(first.total / (first.limit || 50));
  for (let p = 2; p <= Math.min(pages, 20); p++) {
    out.push(...(await getPublicArticles(`limit=50&page=${p}&sort=${sort}`)).items);
  }
  return out;
}

export const getCats = () => getPublicCategories();

/** "2026-12-16" in Thai time (datetime attributes, day keys). */
export const isoDay = (s: string | number | Date) => new Date(s).toLocaleDateString('en-CA', { timeZone: TZ });
/** "02:21" */
export const clock = (s: string | number | Date) => new Date(s).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
/** "18 ก.ย." from a unix time in seconds. */
export const dayLabel = (t: number) => new Date(t * 1000).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', timeZone: TZ });

const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', ndash: '–', mdash: '—', hellip: '…' };
const plain = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&(#?\w+);/g, (m, k: string) => ENTITY[k] ?? m);

/**
 * Minutes to read. Counted from characters: the backend's `readingMins` counts words between spaces,
 * which makes nearly every Thai article "1 minute".
 */
export const readMins = (a: Article): number =>
  Math.max(1, Math.round(plain(a.bodyHtml || a.bodyMarkdown || '').replace(/\s+/g, ' ').trim().length / 1000));

/** The teaser of an article, cut at a space with "…" when it is longer than `max`. */
export function teaser(a: Article, max: number): string {
  const src = (a.excerpt || plain(a.bodyHtml) || a.bodyMarkdown || '').replace(/\s+/g, ' ').replace(/^[\s•·-]+/, '').trim();
  if (src.length <= max) return src;
  const at = src.lastIndexOf(' ', max);
  return src.slice(0, at > max * 0.5 ? at : max).trimEnd() + '…';
}
