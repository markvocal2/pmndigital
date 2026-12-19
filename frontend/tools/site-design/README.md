# Site design → site

The public pages (home, services, portfolio, pricing, contact, blog, status, 404) are drawn on devpai.pmndigital.co as a static
site. `build.py` turns that folder into what this app serves:

    python build.py <design-dir> <articles.json> <frontend-dir>

| Output | What it is |
| --- | --- |
| `public/assets/site/**` | the design's css, js, images and videos; stubs in its js (forms, chat, review bar) are replaced or removed |
| `lib/site/design.ts` | page templates with `{{slots}}`, plus the design's wording for each CMS text |

`lib/site/pages/*` fill the slots from the CMS and the live status API. While a CMS text is still the one the design was written
for, the design's wording shows; an edit in /admin/home wins.

`live.js` (forms → API, view counter), `chat.js` (the "ถาม PMN" window: AI answers from `/api/public/chat`, contact details, lead to sales), `voice.js` (its microphone and speaker, loaded only when used), `voice/{th,en}/*.mp3` (the fixed phrases, recorded with the same voice) and `live.css` are this site's own additions, kept apart from the design.
`reel.js` and `reel.css` are the home page's scroll-driven PMN story (the `{{reel}}` slot after the hero, markup in `lib/site/reel.ts`): the film opens from a slanted frame to the full screen as the page scrolls, driven by GSAP ScrollTrigger. Its film, still frames, images and the two GSAP files live in `public/assets/reel/`, outside the folder this script rewrites.
`<articles.json>` is the list of published articles (`slug,title,bodyHtml,coverImageUrl`) from `/api/public/articles`.

After a run: bump `ASSET_V` in `lib/site/shell.ts`. Every replacement is asserted, so a changed design stops the build script with the
text it could not find.
