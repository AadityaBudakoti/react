"""axe audit of batch 2.0.2 (Treemap) in light and dark, open states included. Expect TOTAL 0.
Usage: python3 a11y_202.py"""
import asyncio
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
AXE = axe_source()
RUN = "async()=>{const r=await axe.run(document,{resultTypes:['violations']});return r.violations.map(v=>({id:v.id,n:v.nodes.map(n=>n.target.join(' ').slice(-90)+' | '+(n.any[0]?.message||n.all[0]?.message||n.none[0]?.message||'').slice(0,140))}))}"

async def main():
    total = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(**chromium_kw())
        for scheme in ["light", "dark"]:
            ctx = await b.new_context(viewport={"width": 1440, "height": 1000}, color_scheme=scheme, reduced_motion="reduce")
            pg = await ctx.new_page()
            async def audit(label):
                nonlocal total
                await pg.wait_for_timeout(350)
                if not await pg.evaluate("typeof axe !== 'undefined'"):
                    await pg.add_script_tag(content=AXE)
                res = await pg.evaluate(RUN)
                total += len(res)
                print(f"== {scheme} / {label}: {len(res)}")
                for v in res:
                    print(" ", v["id"]); [print("    ", x) for x in v["n"][:6]]
            await pg.goto(f"{PREVIEW}#/c/treemap/full"); await pg.wait_for_timeout(1200)
            tm = pg.locator(".lk-treemap")
            await audit("treemap")
            await tm.locator(".lk-treemap__layer .lk-treemap__hit").first.focus(); await pg.keyboard.press("ArrowRight")
            await audit("tile picked, focused")
            await tm.locator(".lk-treemap__legend button").nth(1).click()
            await audit("legend pinned")
            await tm.locator(".lk-treemap__legend button").nth(1).click()
            await pg.get_by_role("button", name="Jump to Projects").click(); await pg.wait_for_timeout(600)
            await audit("opened Projects")
            await tm.locator(".lk-treemap__crumbs").get_by_role("button", name="you").click(); await pg.wait_for_timeout(600)
            await tm.locator(".lk-treemap__layer .lk-treemap__hit", has_text="Downloads").first.focus(); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(600)
            await tm.locator(".lk-treemap__layer > .lk-treemap__tile--rest").click()
            await audit("smaller items picked")
            await pg.get_by_role("button", name="Empty").click(); await pg.wait_for_timeout(400)
            await audit("empty")
            await ctx.close()
        await b.close()
    print("TOTAL", total)
asyncio.run(main())
