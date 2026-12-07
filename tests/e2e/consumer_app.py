import asyncio, re
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
URL="http://localhost:4173/"
async def run(p, name):
    bt=getattr(p,name)
    b=await bt.launch()
    pg=await b.new_page(viewport={"width":1200,"height":900})
    errs=[]; pg.on("pageerror",lambda e: errs.append(str(e)[:150])); pg.on("console",lambda m: errs.append(m.text[:150]) if m.type=="error" else None)
    await pg.goto(URL); await pg.wait_for_timeout(800)
    res={}
    res["lib button keeps its blue"]=await pg.evaluate("getComputedStyle(document.getElementById('plain-btn')).backgroundColor")
    res["4ab post styled"]=await pg.evaluate("getComputedStyle(document.querySelector('#social .lks-media')).overflow")
    lk=pg.locator("#social").get_by_role("button",name="Like",exact=True); await lk.click(); await pg.wait_for_timeout(200)
    res["4ab like toggles"]=await lk.get_attribute("aria-pressed")
    res["4ab chat badge styled"]=await pg.evaluate("getComputedStyle(document.querySelector('#social .lks-chat__badge')).borderRadius")
    res["tailwind class overrides"]=await pg.evaluate("getComputedStyle(document.getElementById('tw-btn')).backgroundColor")
    await pg.click("#menu-btn"); await pg.wait_for_timeout(400)
    res["menu opens"]=await pg.locator("[role=menuitem]").count()
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
    await pg.click("#dlg-btn"); await pg.wait_for_timeout(500)
    res["dialog focus inside"]=await pg.evaluate("!!document.activeElement.closest('dialog[open]')")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(900)
    res["dialog closed"]=await pg.locator("dialog[open]").count()==0
    await pg.click("#toast-btn"); await pg.wait_for_timeout(500)
    res["toast shown"]=await pg.locator(".lk-toast").count()
    sw=pg.get_by_role("switch",name="Switch"); await sw.click()
    res["switch toggles"]=await sw.get_attribute("aria-checked")
    await pg.get_by_role("tab",name="A").click(); await pg.keyboard.press("ArrowRight")
    res["tabs keyboard"]=await pg.get_by_role("tab",name="B").get_attribute("aria-selected")
    await pg.get_by_role("button",name="Font: Arial").click(); await pg.wait_for_timeout(400)
    await pg.keyboard.type("geor"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(300)
    res["font picker"]=await pg.get_by_role("button",name="Font: Georgia").count()
    res["3b find count"]=await pg.locator(".lk-find__count").inner_text()
    res["3b find styled"]=await pg.evaluate("getComputedStyle(document.querySelector('.lk-find__field')).borderRadius")
    li=pg.get_by_role("slider",name="Left indent"); await li.focus(); await li.press("ArrowRight")
    res["3b ruler keyboard"]=await pg.locator("#ind-out").inner_text()
    await pg.wait_for_timeout(1500)
    res["3b katex lazy-loaded"]=await pg.locator("#eq .lk-eq__preview .katex").count()
    res["3b katex font"]=await pg.evaluate("getComputedStyle(document.querySelector('#eq .lk-eq__preview .katex')||document.body).fontFamily.slice(0,20)")
    g=pg.get_by_role("application",name="Table size"); await g.focus(); await g.press("ArrowRight"); await g.press("Enter"); await pg.wait_for_timeout(400)
    res["3b table picker"]=await pg.locator(".lk-toast", has_text="1x2").count()
    await pg.click("#share-btn"); await pg.wait_for_timeout(500)
    inp=pg.get_by_role("combobox", name="Add people"); await inp.fill("a@b.com,"); await pg.wait_for_timeout(200)
    res["3c share chip"]=await pg.locator(".lk-chip").count()
    for _ in range(3):
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
    res["3c share closes"]=await pg.locator("dialog[open]").count()==0
    await pg.click("#sheet-btn"); await pg.wait_for_timeout(600)
    res["3c sheet"]=await pg.get_by_role("dialog", name="Format").count()
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600)
    res["3c sheet closes"]=await pg.get_by_role("dialog", name="Format").count()==0
    res["3c responsive overflow"]=await pg.get_by_role("toolbar", name="Resp").get_by_role("button", name=re.compile("^More")).count()
    res["3c code styled"]=await pg.evaluate("getComputedStyle(document.querySelector('.lk-code')).borderRadius")
    await pg.screenshot(path=f"consumer-{name}.png", full_page=True)
    res["errors"]=errs
    await b.close()
    print(name, res)
async def main():
    async with async_playwright() as p:
        for n in ["chromium","webkit","firefox"]:
            try: await run(p,n)
            except Exception as e: print(n,"ERROR",str(e)[:300])
asyncio.run(main())
