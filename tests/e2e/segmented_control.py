import asyncio, sys
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
JS = """() => { const out = []; document.querySelectorAll('.lk-seg').forEach(seg => {
  const items = [...seg.querySelectorAll('.lk-seg__item')]; if (!items.length || !seg.offsetParent) return;
  const w = items.map(i => Math.round(i.getBoundingClientRect().width));
  items.forEach(i => { const c = i.querySelector('.lk-seg__content span'); if (c && c.scrollWidth > c.clientWidth + 1) out.push('overflow: ' + c.textContent); });
  if (!seg.classList.contains('lk-seg--block') && Math.max(...w) - Math.min(...w) > 1) out.push('unequal: ' + items.map(i => i.textContent).join('|') + ' ' + w);
}); return out; }"""
async def main():
    async with async_playwright() as p:
        for eng in ["chromium", "webkit", "firefox"]:
            b = await getattr(p, eng).launch(**(chromium_kw() if eng == "chromium" else {}))
            bad = []
            for view in ["?view=collab", "?view=review", "?view=editor", "?view=components"]:
                for vw in [1440, 390]:
                    pg = await b.new_page(viewport={"width": vw, "height": 900})
                    await pg.goto(PREVIEW + view); await pg.wait_for_timeout(700)
                    bad += [f"{view or 'collab'}@{vw}: {x}" for x in await pg.evaluate(JS)]
                    await pg.close()
            print(eng, "OK" if not bad else bad[:8])
            await b.close()
asyncio.run(main())
