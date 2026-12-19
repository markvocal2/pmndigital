#!/usr/bin/env python3
"""Turn the static design (devpai.pmndigital.co) into what the site serves.

    python build.py <design-dir> <articles.json> <frontend-dir>

Writes  <frontend>/public/assets/site/**      the design's own css/js/images, with the JS stubs swapped for real ones
        <frontend>/lib/site/design.ts         page templates ({{slots}} filled by lib/site/pages/*) and the design's copy

<articles.json> = the published articles ([{slug,title,bodyHtml,coverImageUrl}]) the design was drawn from: it pairs the
design's local posters with the CMS pictures. Every replacement is asserted, so a changed design fails loudly here
instead of silently shipping a stub.
"""
import html, json, re, shutil, sys
from pathlib import Path

SRC, ARTS, FE = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
OUT = FE / 'public/assets/site'
BASE = '/assets/site/'
PAGES = ['services', 'portfolio', 'pricing', 'contact', 'status']


def read(p):
    return (SRC / p).read_text(encoding='utf-8').replace('\r\n', '\n')


def one(s, old, new, n=1):
    assert s.count(old) == n, f'expected {n} of {old[:90]!r}, found {s.count(old)}'
    return s.replace(old, new)


def cut(s, start, end, incl=True):
    """The text from `start` up to `end` (both must exist)."""
    i = s.index(start)
    j = s.index(end, i + len(start))
    return s[i:j + (len(end) if incl else 0)]


# ---------------------------------------------------------------- html clean-up
def link(u, blog):
    if re.match(r'(?:https?:|mailto:|tel:|#|/assets/|data:)', u):
        return u
    u = re.sub(r'^(?:\.\./|/)', '', u) if u.startswith(('../', '/')) else (f'blog/{u}' if blog else u)
    path, sep, tail = re.match(r'([^?#]*)([?#]?)(.*)', u).groups()
    if path.endswith('.html'):
        p = path[:-5]
        p = '' if p == 'index' else 'blog' if p == 'blog/index' else p
        return '/' + p + sep + tail
    return BASE + path  # a file; the ?v= stamp is added when the page is rendered


def clean(s, blog=False):
    s = re.sub(r'<i class="mk"[^>]*>\d</i>', '', s)
    s = re.sub(r'\b(href|src|poster|srcset)="([^"]*)"', lambda m: f'{m[1]}="{link(m[2], blog)}"', s)
    return s.replace(' aria-current=page', '')


def main_of(page, blog=False):
    return clean(cut(read(page), '<main id="main">', '</main>', False)[len('<main id="main">'):], blog).strip('\n')


X = {}  # name -> str | list, exported to design.ts


def slot(tpl, name, start, end, incl=True):
    """Replace a block by {{name}}; returns (template, block)."""
    b = cut(tpl, start, end, incl)
    assert tpl.count(b) == 1, name
    return tpl.replace(b, '{{%s}}' % name), b


F = {}  # single CMS-backed texts: the design's wording, shown while the CMS still holds the one it was written for


def field(tpl, name, pat):
    """The one group of `pat` becomes {{name}}; the design's markup goes to F."""
    m = re.findall(pat, tpl, re.S)
    assert len(m) == 1, (name, len(m))
    i, j = re.search(pat, tpl, re.S).span(1)
    F[name] = tpl[i:j]
    return tpl[:i] + '{{%s}}' % name + tpl[j:]


def grab(pat, s, n=None):
    r = re.findall(pat, s, re.S)
    assert r and (n is None or len(r) == n), f'{pat[:70]} -> {len(r)} (want {n})'
    return r


# ---------------------------------------------------------------- shell
home, svc = read('index.html'), read('services.html')
hb = home[home.index('<a class="skip"'):]
X['SPRITE_HOME'] = cut(hb, '<svg width="0"', '<div class="offer"', False).strip()
X['SPRITE'] = cut(svc, '<svg width="0"', '<div class="offer"', False).strip()
X['HEAD_HOME'] = clean(cut(hb, '<div class="offer"', '<main', False)).strip()
X['HEAD'] = clean(cut(svc, '<div class="offer"', '<main', False)).strip()
foot = clean(cut(svc, '<footer class="foot', '<template id="faq">', False)).strip()
X['FOOT'] = foot = one(foot, '© 2026 ', '© {{year}} ')
assert clean(cut(home, '<footer class="foot', '</footer>')) == cut(foot, '<footer', '</footer>').replace('{{year}}', '2026')
X['FLY'] = clean(grab(r'<span class="fly".*?</span>', home, 1)[0])
NOTE = '<p class="askp__n"><span class="nb">ระบบแชตยังไม่เปิดให้บริการ</span></p>'
X['FOOT'] = one(X['FOOT'], NOTE, '<p class="askp__n"><span class="nb">ตอบคำถามที่พบบ่อย</span> <span class="nb">และส่งเรื่องถึงฝ่ายขายได้</span></p>')
X['FOOT'] = field(X['FOOT'], 'footDesc', r'<div class="foot__logo">.*?</div><p>(.*?)</p>')
for p in PAGES + ['404']:  # every inner page shares the services shell
    assert cut(read(p + '.html').replace(' aria-current=page', ''), '<nav class="nav__links"', '</nav>').replace('"/', '"') == \
        cut(svc.replace(' aria-current=page', ''), '<nav class="nav__links"', '</nav>'), p
X['AGAIN'] = cut(home, '<script id="again">', '</script>')
X['SKY_HOME'] = grab(r'<script>\{let h=.*?</script>', home, 1)[0]
X['SKY'] = grab(r'<script>\{let h=.*?</script>', svc, 1)[0]
X['RING_CSS'] = grab(r'<style>\.ring.*?</style>', home, 1)[0]


def details(s):
    return [{'q': q, 'a': a} for q, a in grab(r'<details[^>]*><summary><span>(.*?)</span><svg.*?</summary><p>(.*?)</p></details>', s)]


# ---------------------------------------------------------------- home
t = main_of('index.html')
for fn in ('tel:+66629492351',):
    assert fn in t
t, b = slot(t, 'clients', '<div class="belt"><ul>', '</ul></div>')
X['clients'] = [{'src': a, 'alt': alt} for a, alt in grab(r'<img src="([^"]+)" alt="([^"]+)">', b, 16)]
t, b = slot(t, 'svcTabs', '<button role="tab" id="s0"', '</div><div class="scene">', False)
X['svcTabs'] = [{'h': h, 'd': d} for h, d in grab(r'<h3>(.*?)</h3><p>(.*?)</p>', b, 4)]
t, b = slot(t, 'steps', '<div class="steps"', '</div></section>'.replace('</div></section>', '\n</div></section>'), False)
X['steps'] = [{'h': h, 'd': d} for h, d in grab(r'<h3>(.*?)</h3><p>(.*?)</p>', b, 5)]
X['stepAlt'] = grab(r'<img src="[^"]+" alt="([^"]+)"', b, 5)
t, b = slot(t, 'noc', '<div class="noc__scr">', '</div></section>'.replace('</div></section>', '\n </div></section>'), False)
t, b = slot(t, 'tools', '<div class="tools">', '</ul></div>')
X['TECH_ICON'] = {k.lower(): v for v, k in grab(r'<use href="#t-([\w]+)"/></svg>([^<]+)</li>', b)}
t, b = slot(t, 'care', '<ul><li><svg class="ic" aria-hidden="true"><use href="#shield"/>', '</ul>')
X['care'] = [{'icon': i, 'h': h, 'd': d} for i, h, d in grab(r'<use href="#(\w+)"/></svg><h3>(.*?)</h3><p>(.*?)</p>', b, 4)]
t, b = slot(t, 'facts', '<dl class="facts">', '</dl>')
t, b = slot(t, 'quotes', '<div class="quotes">', '</div>')
X['quotes'] = [{'q': q, 'n': n, 'r': r} for q, n, r in grab(r'<blockquote>(.*?)</blockquote><figcaption><b>(.*?)</b> (.*?)</figcaption>', b, 4)]
t, b = slot(t, 'plans', '<div class="plans">', '</div><p class="note">', False)
X['plans'] = [{'who': w, 'feats': grab(r'<span>(.*?)</span></li>', f, 3)} for w, f in grab(r'<p class="plan__who">(.*?)</p>.*?<ul>(.*?)</ul>', b, 3)]
t, b = slot(t, 'faq', '<details open>', '</details></div>'.replace('</div>', ''), True) if False else slot(t, 'faq', '<details open>', '</div></div></section>', False)
X['faq'] = details(b)
assert len(X['faq']) == 5
t = one(t, 'อ่านทั้งหมด 65 เรื่อง', 'อ่านทั้งหมด {{total}} เรื่อง')
t, b = slot(t, 'news', '<div class="news">', '</div>')
news = dict(grab(r'<a href="/blog/([\w-]+)"><time>.*?</time><h3>(.*?)</h3></a>', b, 4))
t, b = slot(t, 'perks', '<ul><li><svg class="ic" aria-hidden="true"><use href="#check"/></svg><span><span class="nb">ลด 20%'.replace('ลด 20%', 'ลด</span>'), '</ul>')
X['perks'] = grab(r'</svg><span>(.*?)</span></li>', b, 4)
t, b = slot(t, 'joinForm', '<form class="form"', '</form>')
t = one(t, '<b class="num">80</b>', '<b class="num">{{orgs}}</b>')
t = one(t, '<section class="sec sec--black" id="price">', '{{promos}}<section class="sec sec--black" id="price">')
# the scroll-driven PMN story (reel.js, this site's own) follows the hero
t = one(t, '<section class="clients">', '{{reel}}<section class="clients">')
t = field(t, 'heroSr', r'<span class="sr">([^<]+)</span><span aria-hidden="true"><span class="row">')
t = field(t, 'heroT1', r'<span class="row">(.*?)<span class="face">')
t = field(t, 'heroWord', r'<span class="rot"><span>(.*?)</span>')
t = field(t, 'heroT2', r'<span class="rot"><span>\{\{heroWord\}\}</span></span></span>(.*?)</span></h1>')
t = field(t, 'heroLead', r'<p class="hero__lead">(.*?)</p>')
t = field(t, 'heroCta', r'<a class="btn btn--main" href="#join">(รับสิทธิพิเศษฟรี) <svg')
t = field(t, 'heroCta2', r'<a class="btn btn--glass" href="#services">(.*?)</a>')
t = field(t, 'techTitle', r'<h2>((?:(?!</h2>).)*?)</h2><p class="lead">(?:(?!</p>).)*?</p></div></div>\s*<div class="wrap">\{\{tools\}\}')
t = field(t, 'techDesc', r'<h2>\{\{techTitle\}\}</h2><p class="lead">(.*?)</p>')
t = field(t, 'joinTitle', r'<div class="join__text"><h2>(.*?)</h2>')
X['HOME'] = t

# ---------------------------------------------------------------- services
t = main_of('services.html')
arts_ = grab(r'<section class="svc" id="(\w+)"(.*?)</section>', t, 4)
X['svcDetails'] = []
for sid, b in arts_:
    h, p, ul, act = re.search(r'<h2[^>]*>(.*?)</h2><p class="lead">(.*?)</p><ul class="ticks">(.*?)</ul>(<div class="svc__a">.*?</div>)', b, re.S).groups()
    X['svcDetails'].append({'id': sid, 'h': h, 'p': p, 'feats': grab(r'</svg><span>(.*?)</span></li>', ul, 4), 'act': act,
                            'scene': cut(b, '<div class="svc__p">', '</ul><p class="mo__n">') + cut(b, 'ภาพจำลอง ข้อมูลตัวอย่าง', '</div></div>')})
t, b = slot(t, 'details', '<div class="svcs">', '</section></div>')
t, b = slot(t, 'more', '<dl class="lines">', '</dl>')
X['more'] = [{'h': h, 'd': d} for h, d in grab(r'<dt>(.*?)</dt><dd>(.*?)</dd>', b, 4)]
t, b = slot(t, 'flow', '<ol class="flow">', '</ol>')
X['flow'] = [{'h': h, 'd': d} for h, d in grab(r'</span> (<span.*?)</h3><p>(.*?)</p>', b, 5)]
t, b = slot(t, 'techSprite', '<svg width="0"', '<div class="tech">', False)
X['TECH_SPRITE'] = b
assert b in X['SPRITE_HOME'] or grab(r'id="t-postgresql"', X['SPRITE_HOME'])
t, b = slot(t, 'tech', '<div class="tech">', '</ul></div></div>')
t = field(t, 'servicesH1', r'<h1 id="h">(.*?)</h1>')
t = field(t, 'servicesLead', r'<h1 id="h">.*?</h1><p class="lead">(.*?)</p>')
t = field(t, 'moreTitle', r'<h2 id="more-h">(.*?)</h2>')
t = field(t, 'expTitle', r'<h2 id="tech-h">(.*?)</h2>')
t = field(t, 'expDesc', r'<h2 id="tech-h">.*?</h2><p class="lead">(.*?)</p>')
X['SERVICES'] = t

# ---------------------------------------------------------------- portfolio
t = main_of('portfolio.html')
t, b = slot(t, 'kinds', '<div class="seg seg--w"', '</div>')
t, b = slot(t, 'works', '<ul class="works">', '</ul>')
X['works'] = [{'src': s, 'w': int(w), 'h': int(h), 'alt': alt, 'm': m, 't': tt, 'd': d, 'kind': k, 'field': f}
              for s, w, h, alt, m, tt, d, k, f in grab(
                  r'<li data-kind="\w+"><img src="([^"]+)" width="(\d+)" height="(\d+)" alt="([^"]+)"[^>]*><p class="works__r">(.*?)</p><h3>(.*?)</h3><p>(.*?)</p><p class="pinfo"><span>(.*?)</span><span>(.*?)</span></p></li>', b, 6)]
t, b = slot(t, 'wall', '<ul class="wall">', '</ul>')
t, b = slot(t, 'sums', '<dl class="sums">', '</dl>')
X['sums'] = grab(r'<dd>(.*?)</dd>', b, 4)
t, b = slot(t, 'trio', '<ul class="trio">', '</ul>')
X['PF_READ'] = grab(r'<a href="/blog/([\w-]+)">', b, 3)
t = field(t, 'portfolioH1', r'<h1 id="h">(.*?)</h1>')
t = field(t, 'portfolioLead', r'<h1 id="h">.*?</h1><p class="lead">(.*?)</p>')
X['PORTFOLIO'] = t

# ---------------------------------------------------------------- pricing
t = main_of('pricing.html')
t, b = slot(t, 'plans', '<div class="plans">', '</div><p class="note">', False)
t, b = slot(t, 'faq', '<details open>', '</div></div></section>', False)
t = field(t, 'pricingH1', r'<h1 id="h">(.*?)</h1>')
t = field(t, 'pricingLead', r'<h1 id="h">.*?</h1><p class="lead">(.*?)</p>')
X['PRICING'] = t

# ---------------------------------------------------------------- contact
t = main_of('contact.html')
t, b = slot(t, 'form', '<form class="form"', '</form>')
t = one(t, 'ทางอีเมลที่ให้ไว้', 'ทางโทรศัพท์หรืออีเมล')  # the form asks for a phone number
t = one(t, '<p class="desk__s" data-open>', '<p class="desk__s" data-open data-hours="{{hours}}">')
t = field(t, 'contactH1', r'<h1 id="h">(.*?)</h1>')
t = field(t, 'contactLead', r'<h1 id="h">.*?</h1><p class="lead">(.*?)</p>')
X['CONTACT'] = t

# ---------------------------------------------------------------- status
t = main_of('status.html')
t, b = slot(t, 'now', '<div class="now">', '</div></div>')
t, b = slot(t, 'services', '<section aria-labelledby="sv-h">', '</section>')
X['svName'] = dict((html.unescape(re.sub('<[^>]+>', '', a)), a) for a in grab(r'<div class="sv__n"><h3>(.*?)</h3>', b, 5))
X['svDesc'] = dict((html.unescape(re.sub('<[^>]+>', '', a)), a) for a in grab(r'<div class="sv__n"><h3>.*?</h3><p>(.*?)</p>', b, 5))
t, b = slot(t, 'dips', '<section class="dips"', '</section>')
X['STATUS'] = t

# ---------------------------------------------------------------- 404, blog
t = main_of('404.html')
X['LOST'] = re.sub(r'\b65(?=[\s\u00a0])', '{{total}}', t)
assert X['LOST'].count('{{total}}') == 1
t = main_of('blog/index.html', True)
t, b = slot(t, 'fresh', '<section class="fresh"', '</section>')
t, b = slot(t, 'seg', '<div class="seg" role="radiogroup"', '</label>'.replace('</label>', '</select></label>\n  <label class="pick"><span class="sr">เรียงตาม'), False)
t, b = slot(t, 'posts', '<ul class="posts">', '</ul>')
X['BLOG'] = t
a = read('blog/custom-software-roi.html')
X['READ_TOOLS'] = clean(cut(a, '<div class="rt"', '  </div>\n  <div class="prose">', False), True).replace('https://pmndigital.co/blog/custom-software-roi', '{{url}}') + '  </div>'
assert X['READ_TOOLS'].count('{{url}}') == 3
X['NUDGE'] = clean(grab(r'<aside class="nudge">.*?</aside>', a, 1)[0], True)

# ---------------------------------------------------------------- articles: titles, posters, body pictures
arts = json.loads(ARTS.read_text(encoding='utf-8'))
key = lambda s: re.sub(r'[\s"\'“”‘’]+', '', html.unescape(re.sub(r'<[^>]+>', '', s)))
titles, heads, posters, pics, words = {}, {}, {}, {}, set()
index = read('blog/index.html')
list_h3 = dict(grab(r'<a class="post" href="([\w-]+)\.html">.*?<h3>(.*?)</h3>', index, len(arts)))
for art in arts:
    s = read(f"blog/{art['slug']}.html")
    h1 = grab(r'<h1>(.*?)</h1>', s, 1)[0]
    assert key(h1) == key(art['title']) == key(list_h3[art['slug']]), art['slug']
    e = {'t': art['title'], 'h': h1}
    if list_h3[art['slug']] != h1:
        e['l'] = list_h3[art['slug']]
    if art['slug'] in news:
        e['n'] = news[art['slug']]
    titles[art['slug']] = e
    big = re.search(r'<figure class="cover"><img src="img/([^"]+)" width="(\d+)" height="(\d+)"', s)
    small = re.search(rf'<img src="img/{re.escape(art["slug"])}-s\.webp" width="(\d+)" height="(\d+)"', index)
    posters[art['slug']] = [art['coverImageUrl'], int(big[2]), int(big[3]), int(small[1]), int(small[2])]
    prose = cut(s, '<div class="prose">', '</div>\n')
    heads.update((key(h), h) for h in grab(r'<h2 id="s\d+">(.*?)</h2>', prose) if '<wbr>' in h) if '<h2 id="s' in prose else None
    body = re.sub(r'<nav class="toc".*?</nav>|<h[23][ >].*?</h[23]>', '', prose, flags=re.S)
    words |= set(re.findall(r'<span class="nb">([^<]+)</span>', body))
    local = re.findall(r'<img src="img/([^"]+)" width="(\d+)" height="(\d+)"', prose)
    remote = re.findall(r'<img[^>]*\bsrc="([^"]+)"', art['bodyHtml'])
    if not local:  # a hot-linked picture that no longer loads: the design leaves it out
        pics.update((html.unescape(u), ['', 0, 0]) for u in remote)
        continue
    assert len(local) == len(remote), (art['slug'], len(local), len(remote))
    for (f, w, h), u in zip(local, remote):
        pics[html.unescape(u)] = [f, int(w), int(h)]
words |= set(re.findall(r'<span class="nb">([^<]+)</span>', ' '.join(re.findall(r'<span class="post__x">(.*?)</span><', index, re.S))))
X['TITLES'], X['HEADS'], X['POSTERS'], X['PICS'] = titles, heads, posters, pics
X['KEEP'] = sorted((html.unescape(w) for w in words), key=lambda w: (-len(w), w))

# ---------------------------------------------------------------- write design.ts
X['F'] = F
assert not [k for k, v in X.items() if re.search(r'devpai|\.html"|class="(?:mk|rv|pr)"|noindex', json.dumps(v, ensure_ascii=False))]
js = lambda v: json.dumps(v, ensure_ascii=False, indent=1 if isinstance(v, (list, dict)) else None).replace(' ', '').replace(' ', '')
TYPES = {'TITLES': 'Record<string, { t: string; h: string; l?: string; n?: string }>', 'HEADS': 'Record<string, string>',
         'POSTERS': 'Record<string, [string, number, number, number, number]>', 'PICS': 'Record<string, [string, number, number]>',
         'TECH_ICON': 'Record<string, string>', 'svName': 'Record<string, string>', 'svDesc': 'Record<string, string>'}
lines = ['/* GENERATED by tools/site-design/build.py from the devpai design. Do not edit: change the design, or the renderers in pages/. */']
for k, v in X.items():
    lines.append(f"export const {k}{': ' + TYPES[k] if k in TYPES else ''} = {js(v)};")
(FE / 'lib/site/design.ts').write_text('\n'.join(lines) + '\n', encoding='utf-8', newline='\n')

# ---------------------------------------------------------------- public files
if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir(parents=True)
for d in ('img', 'video', 'fonts', 'brief', 'pages', 'blog/img'):
    shutil.copytree(SRC / d, OUT / d)
for f in ('style.css', 'app.js', 'mascot.js', 'mascot-init.js'):
    shutil.copy(SRC / f, OUT / f)
for f in ('live.css', 'live.js', 'chat.js', 'voice.js', 'reel.css', 'reel.js'):
    shutil.copy(Path(__file__).parent / f, OUT / f)
shutil.copytree(Path(__file__).parent / 'voice', OUT / 'voice')      # ประโยคคงที่ของผู้ช่วย อัดไว้ล่วงหน้า


def patch(f, *pairs):
    p = OUT / f
    s = p.read_text(encoding='utf-8').replace('\r\n', '\n')
    for old, new, *n in pairs:
        s = one(s, old, new, n[0] if n else 1)
    p.write_text(s, encoding='utf-8', newline='\n')


def line(f, start):
    """The whole source line that begins (after indentation) with `start`."""
    r = [x for x in (SRC / f).read_text(encoding='utf-8').replace('\r\n', '\n').split('\n') if x.strip().startswith(start)]
    assert len(r) == 1, (f, start, len(r))
    return r[0] + '\n'


V1, V2 = "'video/pmn-mascot.mp4?v=4'", "'video/pmn-mascot-2.mp4?v=3'"
A1, A2 = f"'{BASE}video/pmn-mascot.mp4?v=4'", f"'{BASE}video/pmn-mascot-2.mp4?v=3'"
app = read('app.js')
bar = cut(app, '  // แถบแม่แบบ\n', '})();', False)  # the design-review bar: only the "sky by the hour" part is the site's
patch('app.js',
      ('`video/svc-${k}-', f'`{BASE}video/svc-${{k}}-'), ('`video/noc$', f'`{BASE}video/noc$'),
      ("words = ['ระบบ', ", "words = [$('span', rot).textContent, "),
      ("const scr = $('.noc__scr'), tip = document.createElement('span'); tip.className = 'cn__tip num'; tip.setAttribute('aria-hidden', 'true'); scr.append(tip);",
       "const scr = $('.noc__scr'), tip = document.createElement('span'), day0 = ($('.upt')?.dataset.from || '').split('-').map(Number); tip.className = 'cn__tip num'; tip.setAttribute('aria-hidden', 'true'); scr?.append(tip);"),
      ("new Date(2026, 8, 18 + n)", "new Date(day0[0], day0[1] - 1, day0[2] + n)"),
      ("(low[n] || '100') + '%'", "(low[n] === '-' ? 'ไม่มีข้อมูล' : (low[n] || '100') + '%')"),
      (line('app.js', "const answer = (q, a)"), ''), (line('app.js', "const draw = () =>"), ''), (line('app.js', "left.forEach(t => row(t.q"), ''),
      (line('app.js', "$('.askp__f').onsubmit"), "  pmnChat({ askp, ask, log, list, say, box, team, faq: left, still });\n"),
      (line('app.js', "const fm = $('.form'), say"), ''),
      ('  // ฟอร์ม: ยังไม่ส่งข้อมูล จึงบอกตรง ๆ และให้เบอร์ไว้ ไม่ใช้สีเขียวของ is-ok เพราะยังไม่ได้ส่ง\n', ''),
      (bar, "  // ท้องฟ้าตามเวลาของผู้ชม ตรวจทุกหนึ่งนาที หน้าที่เปิดค้างไว้จึงเปลี่ยนเองเมื่อถึงเวลา\n"
            "  const paint = () => { const was = root.dataset.sky, h = new Date().getHours(); root.dataset.sky = h >= 6 && h < 18 ? 'blue' : 'violet'; if (was !== root.dataset.sky) dispatchEvent(new Event('pmn-sky')); solid(); setTimeout(solid, 1700); }; paint(); setInterval(paint, 60000); addEventListener('visibilitychange', paint);\n"))
patch('mascot-init.js', (V1, A1), (V2, A2),
      ("const form = document.querySelector('.form'); form.addEventListener('submit', () => setTimeout(() => { if (form.querySelector('.form__say.is-ok')) wave(); }, 0));", "addEventListener('pmn-sent', wave);"))
patch('brief/brief.js', (V1, A1), (V2, A2))
patch('brief/visit.js', ("'brief/", f"'{BASE}brief/"))
patch('brief/wht.js', ("'brief/", f"'{BASE}brief/"))
comment = line('pages/pages.js', "fm.onsubmit = e =>")
patch('pages/pages.js',
      ("[['tel:', 'โทร', '062-949-2351'], ['facebook', 'ทักแชตที่', 'Facebook']]", "[['tel:', 'โทร'], ['facebook', 'ทักแชตที่', 'Facebook']]"),
      ("a = el('a', '', n); a.href", "a = el('a', '', n || f.textContent.trim()); a.href"),
      (line('pages/pages.js', "const answer = (q, a)"), ''), (line('pages/pages.js', "const row = (label, fn)"), ''), (line('pages/pages.js', "const draw = () => { list.textContent"), ''),
      (line('pages/pages.js', "$('.askp__f').onsubmit"), "  pmnChat({ askp, ask, log, list, say, box, team, faq: left, still });\n"),
      (comment, comment[comment.rindex(' }'):] if comment.rstrip().endswith('}; }') else None),
      ("d = $('.say details'), fm = $('form', d);", "d = $('.say details');"), ("$('input', fm).focus()", "$('input', d).focus()"))
sub = line('pages/company.js', "f.onsubmit = e =>")
patch('pages/company.js', (V1, A1), (V2, A2), ('`video/svc-$', f'`{BASE}video/svc-$'),
      ('`contact.html?plan=', '`/contact?plan='), (sub, ''), ("say = $('.form__say', f), ", ''), ('f.svc.', 'f.elements.service.', 2),
      ("const st = $('[data-open]'), tell", "const st = $('[data-open]'), [H1, H2] = st.dataset.hours.split('-').map(t => +t.split(':')[0] + t.split(':')[1] / 60), clock = st.dataset.hours.split('-'), tell"),
      ("h = +p.hour, open = d < 5 && h >= 9 && h < 18, next = d < 5 && h < 9", "h = +p.hour + p.minute / 60, open = d < 5 && h >= H1 && h < H2, next = d < 5 && h < H1"),
      ("'ถึง 18:00 น.'", "`ถึง ${clock[1]} น.`"), ("`เปิด${next} 09:00 น.`", "`เปิด${next} ${clock[0]} น.`"),
      ("${low[at] || 100}%`", "${low[at] === '-' ? 'ไม่มีข้อมูล' : (low[at] || 100) + '%'}`"))
left = [str(p) for p in OUT.rglob('*.js') if re.search(r"""(?<!base \+ )["'`](?:video|img|brief|pages)/(?!mp4')|ยังไม่เปิดรับ|ยังไม่ถูกส่ง|\.html[?'"`#]""", p.read_text(encoding='utf-8'))]
assert not left, left
print('ok', sum(1 for _ in OUT.rglob('*') if _.is_file()), 'files;', len(X['KEEP']), 'keep-words;', len(heads), 'headings;', len(pics), 'body pictures')
