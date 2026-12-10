"""axe audit of batch 2.4 (motion and effects) in light and dark, each demo plus open states. Expect TOTAL 0.
Usage: python3 a11y_24.py"""
import asyncio, re
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
AXE = axe_source()
RUN = "async()=>{const r=await axe.run(document,{resultTypes:['violations']});return r.violations.map(v=>({id:v.id,n:v.nodes.map(n=>n.target.join(' ').slice(-90)+' | '+(n.any[0]?.message||n.all[0]?.message||n.none[0]?.message||'').slice(0,140))}))}"
IDS = ["text-reveal", "typewriter", "rotating-text", "shimmer-text", "number-ticker", "aurora-background", "grid-pattern", "spotlight", "beams", "noise-overlay", "spotlight-card", "border-beam", "bento-grid", "expandable-card", "marquee", "floating-dock", "animated-list", "scroll-progress", "sticky-scroll-reveal", "scroll-scale", "timeline", "press-effect"]

async def main():
    total = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(**chromium_kw())
        for scheme in ["light", "dark"]:
            async def open_page(i, w=1280):
                # The notification demo adds an item every few seconds; with reduced motion it lands
                # instantly, so axe never samples a half-faded item.
                pg = await b.new_page(viewport={"width": w, "height": 900}, color_scheme=scheme, reduced_motion="reduce" if i == "animated-list" else "no-preference")
                await pg.goto(PREVIEW + f"#/c/{i}/full"); await pg.wait_for_timeout(2600)
                await pg.add_script_tag(content=AXE)
                return pg
            async def audit(pg, label):
                nonlocal total
                await pg.wait_for_timeout(300)
                res = await pg.evaluate(RUN)
                total += len(res)
                print(f"== {scheme} / {label}: {len(res)}")
                for v in res:
                    print(" ", v["id"]); [print("    ", x) for x in v["n"][:6]]
            for i in IDS:
                pg = await open_page(i)
                await audit(pg, i)
                if i == "expandable-card":
                    await pg.get_by_role("button", name=re.compile("^Valley of Flowers")).click(); await pg.wait_for_timeout(900)
                    await audit(pg, "expandable: open")
                if i == "floating-dock":
                    await pg.get_by_role("button", name="Mail").focus(); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(500)
                    await audit(pg, "dock: label shown")
                if i == "marquee":
                    await pg.get_by_role("link", name="Arjun, founder").focus(); await pg.wait_for_timeout(400)
                    await audit(pg, "marquee: focused (static row)")
                if i == "sticky-scroll-reveal":
                    await pg.locator("[role=region]").evaluate("e=>e.scrollTo(0,e.scrollHeight)"); await pg.wait_for_timeout(900)
                    await audit(pg, "sticky: last section")
                if i == "timeline":
                    await pg.locator("[role=region]").evaluate("e=>e.scrollTo(0,e.scrollHeight)"); await pg.wait_for_timeout(900)
                    await audit(pg, "timeline: scrolled")
                await pg.close()
            pg = await open_page("floating-dock", 390)
            await pg.get_by_role("button", name="Open dock").click(); await pg.wait_for_timeout(600)
            await audit(pg, "dock: collapsed, open")
            await pg.close()
            pg = await open_page("bento-grid", 390)
            await audit(pg, "bento: phone width")
            await pg.close()
        await b.close()
    print("TOTAL", total)

asyncio.run(main())
