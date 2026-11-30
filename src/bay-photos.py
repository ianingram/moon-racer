#!/usr/bin/env python3
"""
REPO: moon-racer/src/bay-photos.py
THE ENGINEERING BAY'S CAMERA — photographs every monitor's page for engineering.html.

Reads departments.json; for every room monitor with a "shot" it opens the page in headless Chromium (1440 x 900),
does the shot's steps, and writes two pictures into bay/:
  <img>                  the still, 960 x 600 (the file named by the monitor's "img")
  <img stem>-tall.jpg    the scroll: the page from where the steps left it, down as far as three screens, 768 wide —
                         the room's monitors drift slowly down it (only when the shot says "tall": true)
A picture is kept only if it looks like a page (not blank, not an error): otherwise the old one stays.

A shot:  { "url": "...", "do": ["wait:8000", "click:#css", "text:EXACT TEXT", "js:code", "scroll:900", "key:Escape"],
           "tall": true, "settle": 8000 }
  settle — how long to wait after the page loads, before the steps (default 8000 ms).
  crop   — [left, right] in pixels of the 1440-wide page to trim off both pictures (a page with white margins).

Run by .github/workflows/bay-photos.yml every night (and by hand from the Actions tab). Locally:
  pip install playwright pillow && playwright install chromium && python3 src/bay-photos.py [dept ...] [--only id,id]
"""
import asyncio, io, json, os, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageStat

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1440, 900
WORKERS = int(os.environ.get('BAY_WORKERS', '3'))

def changed(im, path, w, h):
    """only replace a picture the page has really changed — a nightly re-encode of the same page is not a change, and
    every commit of 10 MB of near-identical pictures would swell the repository"""
    if not os.path.exists(path): return True
    try: old = Image.open(path).convert('L').resize((96, 60)); new = im.convert('L').resize((96, 60))
    except Exception: return True
    diff = sum(abs(a - b) for a, b in zip(old.getdata(), new.getdata())) / (96 * 60)
    return diff > float(os.environ.get('BAY_CHANGE', '4'))

def looks_real(im):
    """not blank: some spread of tone, and not one flat colour"""
    st = ImageStat.Stat(im.convert('L').resize((96, 60)))
    return st.stddev[0] > 6

async def text_click(pg, label):
    return await pg.evaluate("""l => { const e = [...document.querySelectorAll('a,button,[role=button],[role=tab],[onclick],li,span,div')]
      .filter(e => (e.offsetParent || e.getClientRects().length) && e.innerText && e.innerText.trim() === l).pop();
      if (!e) return false; e.click(); return true; }""", label)

async def shoot(browser, dept, mon, log):
    s = mon['shot']; img = os.path.join(ROOT, mon['img'])
    pg = await browser.new_page(viewport={'width': W, 'height': H})
    try:
        try: await pg.goto(s['url'], wait_until='load', timeout=60000)
        except Exception as e: log(f'  {mon["img"]}: load slow ({str(e)[:60]})')
        await pg.wait_for_timeout(s.get('settle', 8000))
        for step in s.get('do', []):
            k, _, v = step.partition(':')
            if k == 'wait': await pg.wait_for_timeout(int(v))
            elif k == 'click':
                try: await pg.click(v, timeout=8000, force=True)
                except Exception: await pg.evaluate("c => { const e = document.querySelector(c); e && e.click(); }", v)
                await pg.wait_for_timeout(2500)
            elif k == 'text':
                if not await text_click(pg, v): log(f'  {mon["img"]}: no "{v}"')
                await pg.wait_for_timeout(2500)
            elif k == 'js': await pg.evaluate(v); await pg.wait_for_timeout(2500)
            elif k == 'scroll': await pg.evaluate(f'scrollTo(0,{int(v)})'); await pg.wait_for_timeout(2000)
            elif k == 'key': await pg.keyboard.press(v); await pg.wait_for_timeout(1500)
        still = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB')
        cl, cr = s.get('crop', [0, 0])
        if cl or cr: still = still.crop((cl, 0, still.width - cr, round((still.width - cl - cr) / 1.6)))   # kept at 16:10
        if os.environ.get('BAY_TEXT'):               # for writing captions: what the page said in view
            t = await pg.evaluate("[...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return e.children.length === 0 && r.bottom > 0 && r.top < innerHeight && r.width > 0 && e.innerText && e.innerText.trim(); }).map(e => e.innerText.trim()).join(' | ')")
            open(os.path.join(os.environ['BAY_TEXT'], os.path.basename(img) + '.txt'), 'w').write(t[:4000])
        if not looks_real(still): log(f'  {mon["img"]}: looks blank — kept the old one'); return False
        if changed(still, img, 960, 600): still.resize((960, 600), Image.LANCZOS).save(img, quality=82, optimize=True)
        elif not s.get('tall') or os.path.exists(img[:-4] + '-tall.jpg'): log(f'  {mon["img"]}: unchanged'); return True
        if s.get('tall'):
            y = await pg.evaluate('scrollY'); full = await pg.evaluate('document.documentElement.scrollHeight')
            h = max(H, min(H * 3, full - y))
            if h > H * 1.3:
                shot = await pg.screenshot(full_page=True, clip={'x': 0, 'y': y, 'width': W, 'height': h})
                tall = Image.open(io.BytesIO(shot)).convert('RGB')
                if cl or cr: tall = tall.crop((cl, 0, tall.width - cr, tall.height))
            else:                                     # the page does not scroll: the still is all there is
                tall = still
            tall = tall.resize((768, round(768 * tall.height / tall.width)), Image.LANCZOS)
            tall.save(img[:-4] + '-tall.jpg', quality=72, optimize=True)
        log(f'  {mon["img"]}: ok'); return True
    except Exception as e:
        log(f'  {mon["img"]}: FAILED {str(e)[:120]}'); return False
    finally: await pg.close()

async def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    only = next((a.split('=', 1)[1].split(',') for a in sys.argv[1:] if a.startswith('--only=')), None)
    data = json.load(open(os.path.join(ROOT, 'departments.json')))
    jobs = [(d, m) for d in data['departments'] if (not args or d['id'] in args) and d.get('room')
            for m in d['room']['monitors'] if m.get('shot') and (not only or m['id'] in only)]
    print(f'[bay-photos] {len(jobs)} shots')
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
        q = asyncio.Queue(); [q.put_nowait(j) for j in jobs]; done = []
        async def worker():
            while not q.empty():
                d, m = q.get_nowait(); lines = []
                ok = await shoot(browser, d, m, lines.append); done.append(ok); print('\n'.join(lines), flush=True)
        await asyncio.gather(*[worker() for _ in range(WORKERS)])
        await browser.close()
    print(f'[bay-photos] {sum(done)} of {len(done)} taken')

asyncio.run(main())
