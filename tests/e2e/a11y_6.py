"""axe audit of batch 6 (dating) in light and dark across open states. Expect TOTAL 0.
Usage: python3 a11y_6.py"""
import asyncio, re
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
AXE = axe_source()
# .sd-status is the preview's fake phone status bar (aria-hidden demo chrome, not part of the library); under a sheet's dimming its contrast depends on scroll position, so it's left out.
RUN = "async()=>{const r=await axe.run({exclude:[['.sd-status']]},{resultTypes:['violations']});return r.violations.map(v=>({id:v.id,n:v.nodes.map(n=>n.target.join(' ').slice(-90)+' | '+(n.any[0]?.message||n.all[0]?.message||n.none[0]?.message||'').slice(0,140))}))}"

async def main():
    total = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(**chromium_kw())
        for scheme in ["light", "dark"]:
            pg = await b.new_page(viewport={"width": 1440, "height": 1000}, color_scheme=scheme)
            await pg.goto(PREVIEW + "?view=dating"); await pg.wait_for_timeout(1500)
            await pg.add_script_tag(content=AXE)

            async def audit(label):
                nonlocal total
                await pg.wait_for_timeout(300)
                res = await pg.evaluate(RUN)
                total += len(res)
                print(f"== {scheme} / {label}: {len(res)}")
                for v in res:
                    print(" ", v["id"]); [print("    ", x) for x in v["n"][:6]]

            c = lambda l: l.evaluate("e=>e.scrollIntoView({block:'center'})")
            ph = pg.locator("#dt-6a").locator("xpath=ancestor::section").locator(".sd-phone")
            A, B = ph.nth(0), ph.nth(1)
            await audit("page")
            await c(A)
            await A.get_by_role("button", name="Next photo").click(); await audit("deck: photo 2")
            await A.get_by_role("region", name="Dating profiles").focus(); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(500); await audit("deck: after like (undo on)")
            await A.get_by_role("button", name="Dating preferences").click(); await pg.wait_for_timeout(700); await audit("filters sheet")
            await pg.get_by_role("dialog", name="Dating preferences").get_by_role("checkbox", name="New friends").check(force=True); await audit("filters: chip on")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
            await A.get_by_role("button", name=re.compile("^Open .* profile")).click(); await pg.wait_for_timeout(500); await audit("profile opened in deck phone")
            await A.get_by_role("button", name=re.compile("^Like their photo 1")).click(); await pg.wait_for_timeout(700)
            await pg.keyboard.type("hello"); await pg.get_by_role("switch", name="Send as a rose").click(); await audit("like composer (rose on)")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
            await A.get_by_role("button", name="More options for Robin & Sky").click(); await pg.wait_for_timeout(500); await audit("profile menu")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            await A.get_by_role("button", name="Discover").click(); await pg.wait_for_timeout(300)
            await A.get_by_role("radio", name="Network").click(); await audit("network mode")
            await c(B); await B.get_by_role("button", name=re.compile("^Play Maya's voice intro")).click(); await pg.wait_for_timeout(800); await audit("voice playing")
            await B.get_by_role("button", name="Pause Maya's voice intro").click()
            gal = pg.locator("#dt-6a-pieces").locator("xpath=ancestor::section")
            chips = gal.get_by_role("group", name=re.compile("^Things you enjoy"))
            await c(chips)
            for lab in ["Road trips", "Dancing", "Museums"]:
                await chips.get_by_role("checkbox", name=re.compile(lab)).check(force=True)
            await chips.get_by_role("checkbox", name=re.compile("Gaming")).click(force=True); await audit("chips at limit + message")
            await pg.get_by_role("radio", name="mi · ft").click(); await audit("miles")
            # ---- 6b
            s6b = pg.locator("#dt-6b").locator("xpath=ancestor::section").locator(".sd-phone")
            L, M, X, N = [s6b.nth(i) for i in range(4)]
            await c(L); await audit("6b: likes")
            await L.get_by_role("radio", name="Free").click(force=True); await audit("6b: likes locked")
            await L.get_by_role("radio", name="Plus").click(force=True)
            await L.locator(".lkd-likes__grid").get_by_role("button").first.click(); await pg.wait_for_timeout(1200); await audit("6b: match dialog")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            await c(M); await M.get_by_role("radio", name="Expiring").click(force=True); await audit("6b: matches expiring")
            await M.get_by_role("button", name="More for Arjun").click(); await pg.wait_for_timeout(500); await audit("6b: match menu")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            await c(X); await X.get_by_role("button", name="Send Maya a charm").click(); await pg.wait_for_timeout(700); await audit("6b: note sheet")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            await X.get_by_role("radio", name="Map").click(force=True); await X.get_by_role("button", name=re.compile("^Leah, Paltan")).click(); await audit("6b: map callout")
            await c(N); await N.get_by_role("button", name="Tap Tom").click(); await pg.wait_for_timeout(600); await audit("6b: tap sheet")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            # ---- 6c
            s6c = pg.locator("#dt-6c").locator("xpath=ancestor::section").locator(".sd-phone")
            E, S, V = [s6c.nth(i) for i in range(3)]
            await c(E); await audit("6c: edit profile")
            await E.locator(".lkd-photos__photo").first.click(); await pg.wait_for_timeout(500); await audit("6c: photo menu")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            ap = E.get_by_role("button", name=re.compile("^Add a prompt"))
            await c(E); await ap.focus(); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(600); await audit("6c: prompt list")
            await pg.get_by_role("dialog", name="Choose a prompt").get_by_role("button").filter(has_text="We'll get along if").focus(); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(300)
            await pg.get_by_role("dialog", name="Write your answer").get_by_role("button", name="Save").focus(); await pg.keyboard.press("Enter"); await audit("6c: prompt error")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            await c(S); await S.get_by_role("button", name=re.compile("^Report Arjun")).click(); await pg.wait_for_timeout(700)
            rep = pg.get_by_role("dialog", name="Report Arjun")
            await rep.get_by_role("button", name="Continue").click(); await audit("6c: report reason error")
            await rep.get_by_role("radio", name="Scam, spam or selling").check(); await rep.get_by_role("button", name="Continue").click(); await audit("6c: report details")
            await rep.get_by_role("button", name="Send report").click(); await audit("6c: report done")
            await rep.get_by_role("button", name="Done").click(); await pg.wait_for_timeout(500)
            await S.get_by_role("button", name=re.compile("^Share my date")).click(); await pg.wait_for_timeout(700)
            await pg.get_by_role("dialog", name="Share my date").get_by_role("button", name="Share").click(); await audit("6c: share errors")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            await c(V); await V.get_by_role("button", name="Start").click(); await audit("6c: verify camera")
            await V.get_by_role("button", name="Take it now").click(); await pg.wait_for_timeout(2000); await audit("6c: verify failed")
            g = pg.locator("#dt-6c-pieces").locator("xpath=ancestor::section")
            await c(g.get_by_role("region", name="Boost")); await g.get_by_role("button", name="Boost now").click(); await pg.wait_for_timeout(1200); await audit("6c: boost running")
            await g.get_by_role("button", name="Submit feedback").click(); await audit("6c: rating errors")
            await pg.close()
        await b.close()
    print("TOTAL", total)

asyncio.run(main())
