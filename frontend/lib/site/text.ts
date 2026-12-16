import { HEADS, KEEP, TITLES } from './design';
import { esc, raw, type Raw } from './html';

/* Thai has no spaces between words, so browsers cut lines by dictionary and split loanwords and compounds
   ("คลา|วด์"). The design lists the ones that went wrong; they stay in one piece everywhere on the site. */
const KEEP_RE = new RegExp(KEEP.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
const keep = (escaped: string) => escaped.replace(KEEP_RE, (w) => `<span class="nb">${w}</span>`);

/** Plain CMS text → markup. A <br/> typed by an editor becomes a space: the design lets lines wrap by themselves. */
export const thai = (s: string | null | undefined): Raw => raw(keep(esc(String(s ?? '').replace(/<br\s*\/?>/gi, ' '))));

/** The same protection for the text inside already-safe HTML (tags, code and links' attributes are left alone). */
export function thaiHtml(h: string): string {
  let skip = 0;
  return h
    .split(/(<[^>]+>)/)
    .map((p) => {
      if (p.startsWith('<')) {
        if (/^<(?:pre|code|svg)\b/i.test(p)) skip++;
        else if (/^<\/(?:pre|code|svg)\b/i.test(p)) skip--;
        return p;
      }
      return skip > 0 ? p : keep(p);
    })
    .join('');
}

/**
 * The design re-set most CMS copy by hand (wording and line breaks). While the CMS still holds the text it was
 * written for we show the design's version; once an editor changes it in /admin/home, their text wins.
 */
export function copy(known: readonly string[], design: readonly string[]): (s: string) => Raw {
  const m = new Map(known.map((k, i) => [k, design[i]]));
  return (s) => {
    const d = m.get(s);
    return d === undefined ? thai(s) : raw(d);
  };
}
export const pick = (s: string, known: string | readonly string[], design: string): Raw =>
  (typeof known === 'string' ? known === s : known.includes(s)) ? raw(design) : thai(s);

/** Put values into a page template. A slot without a value is a bug, so it throws. */
export function fill(tpl: string, slots: Record<string, Raw | string | number>): Raw {
  return raw(
    tpl.replace(/\{\{(\w+)\}\}/g, (_m, k: string) => {
      const v = slots[k];
      if (v === undefined) throw new Error(`template slot {{${k}}} has no value`);
      return typeof v === 'object' ? v.value : esc(v);
    }),
  );
}

/* ---------------- article titles ---------------- */
const norm = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&quot;|&#39;|&ldquo;|&rdquo;/g, '').replace(/&amp;/g, '&').replace(/[\s"'“”‘’]+/g, '');

/** An article title as the design set it ('h' page heading, 'l' lists, 'n' the home page's short list), or the CMS title. */
export function titleOf(a: { slug: string; title: string }, where: 'h' | 'l' | 'n' = 'l'): Raw {
  const d = TITLES[a.slug];
  if (!d || d.t !== a.title) return thai(a.title);
  return raw((where === 'h' ? undefined : d[where]) ?? d.h);
}

/** A heading inside an article body (inner HTML). */
export const headingOf = (inner: string): string => HEADS[norm(inner)] ?? thaiHtml(inner);
