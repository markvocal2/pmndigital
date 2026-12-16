import { getPublicArticle, isVideoUrl, youtubeId, type Article, type ArticleCategory, type ArticleComment } from '@/lib/cms';
import { publicBackendFetch } from '@/lib/api-client';
import { renderMarkdown, plainText } from '@/lib/md';
import { sanitizeArticleHtml } from '@/lib/sanitize';
import { catOf, dateFull, dateShort, getAllArticles, getCats, isoDay, loadCtx, num, OTHER_CAT, teaser, readMins } from '../data';
import { BLOG, LOST, NUDGE, PICS, READ_TOOLS } from '../design';
import { html, raw, type Raw } from '../html';
import { blogUrl, coverPic, HONEYPOT, info, trio } from '../sections';
import { A, ico, renderPage, SITE } from '../shell';
import { fill, headingOf, thai, thaiHtml, titleOf } from '../text';

/* ---------------- /blog ---------------- */
function postRow(a: Article, cats: ArticleCategory[]): Raw {
  return html`<li data-cat="${catOf(a, cats).slug}" data-views="${a.viewCount}" data-date="${a.publishedAt ?? ''}"><a class="post" href="${blogUrl(a.slug)}"><span class="post__pic">${coverPic(a, 'small')}</span><span class="post__t"><h3>${titleOf(a)}</h3><span class="post__x">${thai(teaser(a, 150))}</span></span>${info(a, cats, html`<span class="v">อ่าน ${num(a.viewCount)} ครั้ง</span>`)}</a></li>`;
}

export async function renderBlogIndex(): Promise<string> {
  const [c, all, cats] = await Promise.all([loadCtx(), getAllArticles('latest'), getCats()]);
  const [first, ...side] = all.slice(0, 4);
  const groups = [
    ...cats.map((x) => ({ slug: x.slug, name: x.name, n: all.filter((a) => catOf(a, cats).slug === x.slug).length })).sort((a, b) => b.n - a.n),
    { slug: OTHER_CAT.slug, name: OTHER_CAT.name, n: all.filter((a) => catOf(a, cats) === OTHER_CAT).length },
  ].filter((g) => g.n > 0);
  const tabs = [{ slug: 'all', name: 'ทั้งหมด', n: all.length }, ...groups];
  const fresh = first
    ? html`<section class="fresh" aria-label="บทความล่าสุด"><div class="wrap fresh__g">
 <a class="lead1" href="${blogUrl(first.slug)}"><span class="lead1__pic">${coverPic(first, 'big', true)}</span><h2>${titleOf(first)}</h2><span class="post__x">${thai(teaser(first, 190))}</span>${info(first, cats)}</a>
 <ul class="side">${side.map((a) => html`<li><a href="${blogUrl(a.slug)}"><span class="side__pic">${coverPic(a, 'small', true)}</span><span><h3>${titleOf(a)}</h3>${info(a, cats)}</span></a></li>`)}</ul>
</div></section>`
    : html`<section class="fresh"><div class="wrap"><p class="lead">ยังไม่มีบทความ</p></div></section>`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'บทความ · PMN Digital',
    url: `${SITE}/blog`,
    publisher: { '@type': 'Organization', name: 'PMN Digital' },
    blogPost: all.slice(0, 12).map((a) => ({
      '@type': 'BlogPosting',
      headline: a.title,
      url: SITE + blogUrl(a.slug),
      datePublished: a.publishedAt || undefined,
    })),
  };
  return renderPage({
    ctx: c,
    nav: 'blog',
    title: 'บทความ · PMN Digital',
    description: 'บทความและความรู้ด้านระบบฐานข้อมูล ERP, CRM และซอฟต์แวร์ จาก PMN Digital',
    canonical: '/blog',
    bodyClass: 'p-blog',
    ld: [ld],
    main: fill(BLOG, {
      fresh,
      seg: html`<div class="seg" role="radiogroup" aria-label="หมวด">${tabs.map(
        (g, i) => html`<button type="button" role="radio" aria-checked="${i === 0 ? 'true' : 'false'}" tabindex="${i === 0 ? '0' : '-1'}" data-cat="${g.slug}">${g.name} <i class="num">${g.n}</i></button>`,
      )}</div>
  <label class="pick pick--cat"><span class="sr">หมวด</span><select name="cat">${tabs.map((g) => html`<option value="${g.slug}">${g.name} (${g.n})</option>`)}`,
      posts: html`<ul class="posts">${all.map((a) => postRow(a, cats))}</ul>`,
    }),
  });
}

/* ---------------- /blog/[slug] ---------------- */
async function getComments(slug: string): Promise<ArticleComment[]> {
  try {
    const d = await publicBackendFetch<{ items: ArticleComment[] }>('/public/articles/' + encodeURIComponent(slug) + '/comments', {
      revalidate: 30,
    });
    return d.items ?? [];
  } catch {
    return [];
  }
}

const unescapeUrl = (u: string) => u.replace(/&amp;/g, '&');

/** Article HTML as the design sets it: numbered h2 anchors, hand-set heading breaks, light local copies of the pictures. */
function prose(body: string): { html: string; toc: { id: string; h: string }[] } {
  const toc: { id: string; h: string }[] = [];
  let out = body.replace(/<img\b[^>]*>/gi, (tag) => {
    const src = unescapeUrl(tag.match(/\bsrc="([^"]+)"/i)?.[1] ?? '');
    const alt = tag.match(/\balt="([^"]*)"/i)?.[1] ?? '';
    const local = PICS[src];
    if (local && !local[0]) return ''; // known dead hot-link
    if (local) return `<img src="${A}blog/img/${local[0]}" width="${local[1]}" height="${local[2]}" alt="${alt}" loading="lazy" decoding="async">`;
    return tag.replace(/\s*\/?>$/, ' loading="lazy" decoding="async">');
  });
  // a picture alone in its paragraph (or bare between blocks) is a figure
  out = out.replace(/<p[^>]*>\s*(<img\b[^>]*>)\s*<\/p>/gi, '<figure>$1</figure>').replace(/(^|<\/(?:p|h[1-6]|ul|ol|blockquote)>)\s*(<img\b[^>]*>)/gi, '$1<figure>$2</figure>');
  out = out.replace(/<p[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, '');
  return {
    html: out
      .split(/(<h2\b[^>]*>[\s\S]*?<\/h2>)/i)
      .map((part) => {
        const m = part.match(/^<h2\b[^>]*>([\s\S]*?)<\/h2>$/i);
        if (!m) return thaiHtml(part);
        const inner = m[1].replace(/<\/?(?:strong|b|span)\b[^>]*>/gi, '');
        const id = `s${toc.length + 1}`;
        const h = headingOf(inner);
        toc.push({ id, h });
        return `<h2 id="${id}">${h}</h2>`;
      })
      .join(''),
    toc,
  };
}

const commentForm = (slug: string) => html`<details><summary class="btn btn--white">${ico('chat')}เขียนความคิดเห็น</summary><form class="form" novalidate data-send="/api/public/articles/${encodeURIComponent(slug)}/comments" data-ok="ส่งความคิดเห็นแล้ว จะแสดงหลังผู้ดูแลอนุมัติ">${HONEYPOT}<label>ชื่อของคุณ<input name="authorName" autocomplete="name" required maxlength="80"><span class="err">กรุณากรอกชื่อ</span></label><label>อีเมล (ไม่บังคับ ไม่แสดงบนเว็บ)<input name="authorEmail" type="email" autocomplete="email" maxlength="160"><span class="err">กรุณากรอกอีเมลให้ถูกต้อง</span></label><label>ความคิดเห็น<textarea name="body" rows="4" required maxlength="2000"></textarea><span class="err">กรุณาพิมพ์ความคิดเห็น</span></label><button class="btn btn--main">ส่งความคิดเห็น</button><p class="form__say" role="status"></p></form></details>`;

/** Null when the slug is unknown (the route answers 404). */
export async function renderArticle(slug: string): Promise<string | null> {
  const [c, art, cats, all, comments] = await Promise.all([
    loadCtx(),
    getPublicArticle(slug),
    getCats(),
    getAllArticles('latest'),
    getComments(slug),
  ]);
  if (!art) return null;
  const url = SITE + blogUrl(art.slug);
  const { html: body, toc } = prose(art.bodyHtml ? sanitizeArticleHtml(art.bodyHtml) : renderMarkdown(art.bodyMarkdown));
  const yt = youtubeId(art.youtubeUrl);
  const desc = art.metaDesc || art.excerpt || plainText(art.bodyMarkdown || art.bodyHtml.replace(/<[^>]+>/g, ' '));
  const absImg = (u?: string | null) => (!u ? undefined : u.startsWith('http') ? u : SITE + u);
  const ogImage = absImg(art.ogImageUrl || (isVideoUrl(art.coverImageUrl) ? null : art.coverImageUrl)) ?? null;

  const ld: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': art.schemaType || 'Article',
      headline: art.title,
      description: art.metaDesc || art.excerpt || undefined,
      image: !isVideoUrl(art.coverImageUrl) && absImg(art.coverImageUrl) ? [absImg(art.coverImageUrl)] : undefined,
      datePublished: art.publishedAt || undefined,
      dateModified: art.updatedAt,
      author: { '@type': 'Organization', name: 'PMN Digital' },
      publisher: { '@type': 'Organization', name: 'PMN Digital', logo: { '@type': 'ImageObject', url: `${SITE}/assets/logo-white.png` } },
      mainEntityOfPage: url,
      keywords: art.keyphrase || (art.tags.length ? art.tags.join(', ') : undefined),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'หน้าแรก', item: SITE },
        { '@type': 'ListItem', position: 2, name: 'บทความ', item: `${SITE}/blog` },
        { '@type': 'ListItem', position: 3, name: art.title, item: url },
      ],
    },
  ];
  if (art.faq?.length) {
    ld.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: art.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    });
  }

  const video = isVideoUrl(art.coverImageUrl);
  const cover = art.coverImageUrl
    ? html`<figure class="cover">${coverPic(art, 'big', true)}${
        video ? html`<button type="button" class="cover__play" data-src="${art.coverImageUrl}#t=0.1">${ico('play')}<span>เล่นวิดีโอ</span></button>` : ''
      }</figure>`
    : '';
  const player = yt
    ? html`<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/${yt}?rel=0" title="${art.title}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`
    : '';
  const contents = toc.length >= 3
    ? html`<nav class="toc" aria-label="หัวข้อในบทความ"><h2>ในบทความนี้</h2><ol>${toc.map((t) => html`<li><a href="#${t.id}">${raw(t.h.replace(/<\/?(?!wbr)\w+[^>]*>/g, ''))}</a></li>`)}</ol></nav>`
    : '';
  const takeaways = art.takeaways.length
    ? html`<aside class="keys" aria-label="ประเด็นสำคัญ"><p>ประเด็นสำคัญ</p><ul>${art.takeaways.map((t) => html`<li>${thai(t)}</li>`)}</ul></aside>`
    : '';
  const faq = art.faq?.length
    ? html`<section class="qa faq"><h2>คำถามที่พบบ่อย</h2>${art.faq.map((f) => html`<details><summary><span>${thai(f.q)}</span>${ico('plus')}</summary><p>${thai(f.a)}</p></details>`)}</section>`
    : '';
  const said = comments.length
    ? html`<ol class="said">${comments.map((m) => html`<li><p><b>${m.authorName}</b> <time datetime="${isoDay(m.createdAt)}">${dateShort(m.createdAt)}</time></p><p>${thai(m.body)}</p></li>`)}</ol>`
    : html`<p><span class="nb">ยังไม่มีความคิดเห็น</span> <span class="nb">ข้อความจะแสดง</span><wbr><span class="nb">หลังผู้ดูแลอนุมัติ</span></p>`;
  // "Read on": the articles published closest to this one, its own category first
  const at = all.findIndex((a) => a.slug === art.slug);
  const more = all
    .map((a, i) => ({ a, far: Math.abs(i - at), other: a.categoryId === art.categoryId ? 0 : 1 }))
    .filter((x) => x.a.slug !== art.slug)
    .sort((x, y) => x.other - y.other || x.far - y.far)
    .slice(0, 3)
    .map((x) => x.a);

  const main = html`<article>
<header class="ptop ptop--art"><div class="wrap">
 <p class="crumb"><a href="/blog">${ico('back')}บทความทั้งหมด</a></p>
 <h1>${titleOf(art, 'h')}</h1>
 <p class="pinfo num"><span>${catOf(art, cats).name}</span>${art.publishedAt ? html`<time datetime="${isoDay(art.publishedAt)}">${dateFull(art.publishedAt)}</time>` : ''}<span>อ่านประมาณ ${readMins(art)} นาที</span><span>อ่านแล้ว ${num(art.viewCount)} ครั้ง</span></p>
</div></header>
<div class="paper" id="paper"><div class="wrap">
 ${cover}
 <div class="read">
  ${fill(READ_TOOLS, { url })}
  <div class="prose">${contents}${art.excerpt ? html`<p class="prose__lead">${thai(art.excerpt)}</p>` : ''}${takeaways}${player}${raw(body)}</div>
  ${faq}
  ${raw(NUDGE)}
  <section class="say" aria-labelledby="say-h"><h2 id="say-h">ความคิดเห็น</h2>${said}
   ${commentForm(art.slug)}</section>
 </div>
</div></div></article>
${
  more.length
    ? html`<section class="sec next" aria-labelledby="next-h"><div class="wrap"><div class="next__h"><h2 id="next-h">อ่านต่อ</h2><a class="link" href="/blog">บทความทั้งหมด ${ico('arrow')}</a></div>
 ${trio(more, cats)}</div></section>`
    : ''
}`;
  return renderPage({
    ctx: c,
    nav: 'blog',
    title: `${art.metaTitle || art.title} · PMN Digital`,
    description: desc,
    canonical: art.canonicalUrl || url,
    ogType: 'article',
    ogImage,
    noindex: art.noindex,
    ld,
    bodyClass: 'p-art',
    bodyAttrs: html` data-view="${art.slug}"`,
    main,
  });
}

/* ---------------- 404 ---------------- */
export async function renderNotFound(): Promise<string> {
  const [c, all] = await Promise.all([loadCtx(), getAllArticles('latest')]);
  return renderPage({
    ctx: c,
    nav: null,
    title: 'ไม่พบหน้า · PMN Digital',
    description: 'ไม่พบหน้าที่คุณต้องการ',
    noindex: true,
    bodyClass: 'p-404',
    main: fill(LOST, { total: all.length }),
  });
}
