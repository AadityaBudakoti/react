"""axe audit of batch 2.2 (app shell and data display) in light and dark, open states included. Expect TOTAL 0.
Usage: python3 a11y_22.py"""
import asyncio, re
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
AXE = axe_source()
# Radix menus are modal: while open they aria-hide the page (so axe would report the hidden page). Those
# states audit the open menu itself; everything else audits the whole document.
RUN = "async(ctx)=>{const r=await axe.run(ctx?{include:[[ctx]]}:document,{resultTypes:['violations']});return r.violations.map(v=>({id:v.id,n:v.nodes.map(n=>n.target.join(' ').slice(-90)+' | '+(n.any[0]?.message||n.all[0]?.message||n.none[0]?.message||'').slice(0,140))}))}"
IDS = ["dashboard", "app-shell", "sidebar-nav", "header-nav", "breadcrumbs", "pagination", "load-more", "data-table", "accordion", "faq", "alert", "banner", "empty-state", "skeleton", "spinner", "progress", "steps", "tree-view", "line-chart", "donut-chart", "card", "badge", "separator", "page-header", "side-sheet"]

async def main():
    total = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(**chromium_kw())
        for scheme in ["light", "dark"]:
            ctx = await b.new_context(viewport={"width": 1440, "height": 1000}, color_scheme=scheme, reduced_motion="reduce")
            pg = await ctx.new_page()

            async def audit(label, ctx=None):
                nonlocal total
                await pg.wait_for_timeout(350)
                if not await pg.evaluate("typeof axe !== 'undefined'"):
                    await pg.add_script_tag(content=AXE)
                res = await pg.evaluate(RUN, ctx)
                total += len(res)
                print(f"== {scheme} / {label}: {len(res)}")
                for v in res:
                    print(" ", v["id"]); [print("    ", x) for x in v["n"][:6]]

            async def go(cid, w=1440):
                await pg.set_viewport_size({"width": w, "height": 1000 if w > 600 else 844})
                await pg.goto("about:blank")
                await pg.goto(f"{PREVIEW}#/c/{cid}/full"); await pg.wait_for_timeout(1200)

            for cid in IDS:
                await go(cid); await audit(cid)

            # ---- open and interactive states
            await go("data-table")
            t = pg.locator("table.lk-dt__table")
            await t.get_by_role("checkbox", name="Select all rows on this page").click(); await audit("table: page selected")
            await t.locator("tbody tr").first.get_by_role("button", name=re.compile("^Actions for")).click(); await audit("table: row menu", "[data-radix-popper-content-wrapper]")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
            await pg.get_by_role("button", name=re.compile("^Columns")).click(); await audit("table: columns menu", "[data-radix-popper-content-wrapper]")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
            await pg.get_by_role("radio", name="Loading").click(); await audit("table: loading")
            await pg.get_by_role("radio", name="Empty").click(); await audit("table: empty")
            await go("data-table", 390); await audit("table: cards (390)")

            await go("sidebar-nav")
            await pg.get_by_role("button", name="Collapse sidebar").click(); await pg.wait_for_timeout(300); await audit("sidebar: rail")
            await pg.get_by_role("navigation", name="Main").get_by_role("button", name="Customers", exact=True).click(); await audit("sidebar: rail flyout")
            await pg.keyboard.press("Escape")

            await go("app-shell", 390)
            await pg.get_by_role("button", name="Open navigation").click(); await pg.wait_for_timeout(500); await audit("app shell: mobile drawer")
            await pg.keyboard.press("Escape")

            await go("header-nav")
            await pg.get_by_role("button", name="Product").click(); await audit("header: mega menu")
            await pg.keyboard.press("Escape")
            await pg.locator(".lk-shell__main").evaluate("e=>e.scrollTop=400"); await audit("header: scrolled glass")
            await go("header-nav", 390)
            await pg.get_by_role("button", name="Menu").click(); await pg.wait_for_timeout(500)
            await pg.get_by_role("button", name="Product").click(); await audit("header: mobile drawer + group")
            await pg.keyboard.press("Escape")

            await go("breadcrumbs")
            await pg.get_by_role("button", name=re.compile("Show hidden pages")).first.click(); await audit("breadcrumbs: overflow menu", "[data-radix-popper-content-wrapper]")
            await pg.keyboard.press("Escape")

            await go("tree-view")
            tv = pg.get_by_role("tree", name="Project files")
            await tv.get_by_role("treeitem", name="assets").focus(); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(100); await audit("tree: loading")
            await pg.wait_for_timeout(1100); await audit("tree: loaded")
            await tv.get_by_role("treeitem", name="remote-share").focus(); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(1200); await audit("tree: load failed")
            await pg.get_by_role("radio", name="Multiple").click(); await audit("tree: multiple")

            await go("accordion")
            await pg.get_by_role("button", name=re.compile("^A long section")).click()
            await pg.get_by_role("button", name="Show advanced options").click(); await audit("accordion: open")
            await go("faq")
            await pg.get_by_role("button", name="Do you offer refunds?").click(); await audit("faq: open")

            await go("line-chart")
            await pg.get_by_role("group", name=re.compile("Use left")).focus(); await pg.keyboard.press("ArrowRight"); await audit("line chart: tooltip")
            await pg.get_by_role("button", name="Costs").click(); await audit("line chart: series hidden")
            await go("donut-chart")
            await pg.get_by_role("group", name=re.compile("^Spending")).focus(); await pg.keyboard.press("ArrowRight"); await audit("donut: slice highlighted")

            await go("alert")
            await pg.get_by_role("button", name="Add a live alert").click(); await audit("alert: live alert added")

            await go("side-sheet")
            await pg.get_by_role("button", name="Large, with footer").click(); await pg.wait_for_timeout(500); await audit("side sheet: open")
            await pg.keyboard.press("Escape")

            await go("steps", 390); await audit("steps (390)")
            await go("dashboard", 390); await audit("dashboard (390)")
            await go("pagination", 390); await audit("pagination (390)")
            await ctx.close()
        await b.close()
    print(f"TOTAL {total}")

asyncio.run(main())
