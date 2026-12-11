"""axe audit of batch 7b (streaming browse) in light and dark, open states included. Expect TOTAL 0.
Usage: python3 a11y_7b.py"""
import asyncio, re
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
AXE = axe_source()
# Radix menus are modal: while open they aria-hide the page, so those states audit the open menu itself.
RUN = "async(ctx)=>{const r=await axe.run(ctx?{include:[[ctx]]}:document,{resultTypes:['violations']});return r.violations.map(v=>({id:v.id,n:v.nodes.map(n=>n.target.join(' ').slice(-90)+' | '+(n.any[0]?.message||n.all[0]?.message||n.none[0]?.message||'').slice(0,140))}))}"
IDS = ["streaming-app", "hero-rotator", "content-row", "top10-row", "continue-watching", "title-detail", "episode-list", "my-list-button", "remind-me", "rent-buy", "profile-picker", "category-bar", "mood-tiles", "downloads", "browse-search", "title-badges", "autoplay-next", "still-watching", "generated-art"]

async def main():
    total = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(**chromium_kw())
        for scheme in ["light", "dark"]:
            ctx = await b.new_context(viewport={"width": 1440, "height": 1000}, color_scheme=scheme, reduced_motion="reduce")
            pg = await ctx.new_page()

            async def audit(label, sel=None):
                nonlocal total
                await pg.wait_for_timeout(400)
                if not await pg.evaluate("typeof axe !== 'undefined'"):
                    await pg.add_script_tag(content=AXE)
                res = await pg.evaluate(RUN, sel)
                total += len(res)
                print(f"== {scheme} / {label}: {len(res)}")
                for v in res:
                    print(" ", v["id"]); [print("    ", x) for x in v["n"][:6]]

            async def go(cid, w=1440):
                await pg.set_viewport_size({"width": w, "height": 1000 if w > 600 else 844})
                await pg.goto("about:blank")
                await pg.goto(f"{PREVIEW}#/c/{cid}/full"); await pg.wait_for_timeout(1500)

            for cid in IDS:
                await go(cid); await audit(cid)

            # ---- rows: hover preview, focus preview, loading, empty, title modal
            await go("content-row")
            await pg.locator(".lkm-shelf").first.locator("[data-rove]").nth(2).hover(); await pg.wait_for_timeout(1100); await audit("row: hover preview")
            await pg.mouse.move(5, 990)
            await pg.locator(".lkm-shelf").first.locator("[data-rove]").first.focus(); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(1000); await audit("row: focus preview")
            await pg.keyboard.press("Enter"); await pg.wait_for_timeout(800); await audit("row: title modal")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            await pg.get_by_role("radio", name="Loading").click(); await audit("row: loading")
            await pg.get_by_role("radio", name="Empty").click(); await audit("row: empty")

            # ---- hero: paused, trailer is off under reduced motion; my list pressed; more info
            await go("hero-rotator")
            await pg.get_by_role("button", name="Next slide").click()
            await pg.get_by_role("region", name="Featured").get_by_role("button", name="My List").click(); await audit("hero: slide 2, in My List")

            # ---- title page: modal tabs, page mode, rent inside
            await go("title-detail")
            await pg.locator("[data-rove='night-ferry']").click(); await pg.wait_for_timeout(800); await audit("title: modal episodes")
            dlg = pg.get_by_role("dialog")
            await dlg.get_by_role("tab", name="Trailers & more").click(); await audit("title: trailers tab")
            await dlg.get_by_role("tab", name="More like this").click(); await audit("title: more like this")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
            await pg.locator("[data-rove='paper-satellites']").click(); await pg.wait_for_timeout(800); await audit("title: rental")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
            await pg.get_by_role("radio", name="Page").click(); await pg.wait_for_timeout(600); await audit("title: page")

            # ---- episodes: seasons, downloads, expanded synopsis
            await go("episode-list")
            await pg.get_by_role("button", name="Download episode 3 of Night Ferry").click(); await pg.wait_for_timeout(500)
            await pg.locator(".lkm-ep").nth(1).get_by_role("button", name="more").click(); await audit("episodes: downloading, expanded")
            await pg.get_by_label("Season", exact=True).select_option("s3"); await audit("episodes: empty season")

            # ---- rent / buy: sheet, owned, euro
            await go("rent-buy")
            await pg.get_by_role("button", name=re.compile("^Rent")).click(); await pg.wait_for_timeout(700); await audit("rent: confirm sheet")
            await pg.get_by_role("dialog").get_by_role("button", name=re.compile("^Confirm")).click(); await pg.wait_for_timeout(900); await audit("rent: owned")
            await pg.get_by_role("radio", name="$ US").click(); await pg.get_by_role("radio", name="4K").click(); await audit("rent: $ with a missing price")

            # ---- profiles: PIN wrong, manage, delete confirm
            await go("profile-picker")
            await pg.get_by_role("button", name="Meera, locked with a PIN").click(); await pg.wait_for_timeout(400)
            await pg.keyboard.type("1111"); await pg.wait_for_timeout(500); await audit("profiles: wrong PIN")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
            await pg.get_by_role("button", name="Manage profiles").click(); await audit("profiles: manage")
            await pg.get_by_role("button", name="Delete Ravi").click(); await pg.wait_for_timeout(300); await audit("profiles: delete confirm")

            # ---- category bar: condensed and the genres menu
            await go("category-bar")
            await pg.locator(".pvs-catbox").evaluate("e=>e.scrollTo(0,420)"); await pg.wait_for_timeout(400); await audit("category: condensed")
            await pg.get_by_role("button", name="Genres").click(); await audit("category: genres menu", "[data-radix-popper-content-wrapper]")
            await pg.keyboard.press("Escape")

            # ---- continue watching: menu
            await go("continue-watching")
            await pg.get_by_role("button", name="More for Night Ferry").click(); await audit("continue: ⋯ menu", "[data-radix-popper-content-wrapper]")
            await pg.keyboard.press("Escape")

            # ---- downloads: offline, empty
            await go("downloads")
            await pg.get_by_role("switch", name="Offline").click(); await audit("downloads: offline")
            await pg.get_by_role("button", name="Empty").click(); await audit("downloads: empty")

            # ---- search: results, no results
            await go("browse-search")
            await pg.get_by_role("searchbox").fill("drama"); await pg.wait_for_timeout(900); await audit("search: results")
            await pg.get_by_role("searchbox").fill("zzz"); await pg.wait_for_timeout(900); await audit("search: no results")

            # ---- player overlays
            await go("autoplay-next")
            await pg.get_by_role("button", name="Show the card now").click(); await pg.wait_for_timeout(500); await audit("next: countdown card")
            await go("still-watching")
            await pg.get_by_role("button", name=re.compile("Are you still")).click(); await pg.wait_for_timeout(400); await audit("still: prompt")

            # ---- streaming app: home, title, player, pages, 390
            await go("streaming-app")
            await pg.get_by_role("button", name="Asha").click(); await pg.wait_for_timeout(1200); await audit("app: home")
            await pg.locator(".pvs-scroll").evaluate("e=>e.scrollTo(0,900)"); await pg.wait_for_timeout(500); await audit("app: home scrolled (glass bar)")
            await pg.locator(".lkm-shelf").filter(has=pg.get_by_role("heading", name="Trending now")).locator("[data-rove='night-ferry']").click(); await pg.wait_for_timeout(900); await audit("app: title page")
            await pg.get_by_role("dialog").get_by_role("button", name=re.compile("^Resume")).first.click(); await pg.wait_for_timeout(1200); await audit("app: player")
            await pg.get_by_role("button", name="Back to browse").click(); await pg.wait_for_timeout(400)
            for tab in ["My List", "New & Hot"]:
                await pg.get_by_role("navigation", name="Browse").get_by_role("button", name=tab).click(); await pg.wait_for_timeout(600); await audit(f"app: {tab}")
            await pg.get_by_role("button", name="Downloads").click(); await pg.wait_for_timeout(600); await audit("app: downloads")
            await pg.get_by_role("button", name="Search", exact=True).click(); await pg.wait_for_timeout(600); await audit("app: search")
            await go("streaming-app", 390); await audit("app: who's watching 390")
            await pg.get_by_role("button", name="Asha").click(); await pg.wait_for_timeout(1200); await audit("app: home 390")
            await pg.locator(".lkm-shelf").filter(has=pg.get_by_role("heading", name="Trending now")).locator("[data-rove='night-ferry']").click(); await pg.wait_for_timeout(900); await audit("app: title page 390")
            await go("hero-rotator", 390); await audit("hero: 390")
            await ctx.close()
        await b.close()
    print("TOTAL", total)

asyncio.run(main())
