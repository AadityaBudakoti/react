"""axe audit of batch 7c (stores, games, account and the media showpieces) in light and dark, open states
included. Expect TOTAL 0.
Usage: python3 a11y_7c.py"""
import asyncio, re
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
AXE = axe_source()
RUN = "async(ctx)=>{const r=await axe.run(ctx?{include:[[ctx]]}:document,{resultTypes:['violations']});return r.violations.map(v=>({id:v.id,n:v.nodes.map(n=>n.target.join(' ').slice(-90)+' | '+(n.any[0]?.message||n.all[0]?.message||n.none[0]?.message||'').slice(0,140))}))}"
IDS = ["store-app", "get-button", "app-listing", "store-ratings", "editorial-card", "charts-list", "store-search", "store-collection", "game-library", "library-collections", "game-detail", "download-monitor", "sign-in-approval", "devices-list", "two-factor", "cover-flow-3d", "record-disc-3d", "game-shelf-3d"]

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

            async def go(cid, w=1440, wait=1500):
                await pg.set_viewport_size({"width": w, "height": 1000 if w > 600 else 844})
                await pg.goto("about:blank")
                await pg.goto(f"{PREVIEW}#/c/{cid}/full"); await pg.wait_for_timeout(wait)

            for cid in IDS:
                await go(cid, wait=2200 if cid == "record-disc-3d" else 1500); await audit(cid)

            # ---- Get button mid-download, confirm, error
            await go("get-button")
            await pg.locator(".lkm-get__btn").filter(has_text="Lumen Notes").first.click(); await pg.wait_for_timeout(900); await audit("get: downloading")
            await pg.locator(".lkm-get__btn").filter(has_text="Quill").first.click(); await audit("get: confirm Buy")

            # ---- listing: lightbox, version history, write review (with error), tablet shots, empty app
            await go("app-listing")
            await pg.get_by_role("list", name="Screenshots of Lumen Notes").locator("[data-rove]").first.click(); await pg.wait_for_timeout(500); await audit("listing: lightbox")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
            await pg.get_by_role("button", name="Version History").click(); await audit("listing: version history")
            await pg.get_by_role("radio", name="Tablet").click(); await audit("listing: tablet screenshots")
            await pg.get_by_role("button", name=re.compile("Write a Review")).click(); await pg.wait_for_timeout(600)
            await pg.get_by_role("dialog", name="Write a Review").get_by_role("button", name="Send").click(); await audit("listing: write review, error")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            await pg.get_by_role("radio", name="Fieldkit (new)").click(); await audit("listing: new app, nothing yet")
            await pg.get_by_role("radio", name="Ember Drift (game)").click(); await audit("listing: game")

            # ---- today: open story, tip story
            await go("editorial-card")
            await pg.get_by_role("button", name=re.compile("^Read story: Meet the developer")).click(); await pg.wait_for_timeout(700); await audit("today: story open")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
            await pg.get_by_role("button", name=re.compile("^Read story: Game of the Day")).click(); await pg.wait_for_timeout(700); await audit("today: game of the day open")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)

            # ---- charts: paid, category, show more
            await go("charts-list")
            await pg.get_by_role("radio", name="Top Paid").click(); await audit("charts: paid")
            await pg.get_by_label("Category").select_option("Weather"); await audit("charts: a category")
            await pg.get_by_label("Category").select_option(""); await pg.get_by_role("button", name=re.compile("^Show more")).click(); await audit("charts: 100 rows")

            # ---- search: suggestions, results, no results
            await go("store-search")
            await pg.get_by_role("combobox", name="Search the store").click(); await pg.keyboard.type("ta"); await pg.wait_for_timeout(300); await audit("search: suggestions")
            await pg.keyboard.press("Enter"); await pg.wait_for_timeout(400); await audit("search: results")
            await pg.get_by_role("combobox", name="Search the store").fill("zzz"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(400); await audit("search: no results")

            # ---- library: list view, filters, context menu, empty filter, detail
            await go("game-library")
            await pg.get_by_role("radio", name="List").click(); await pg.wait_for_timeout(400); await audit("library: list")
            await pg.locator(".lkm-gcard__more").first.click(); await audit("library: row menu", "[data-radix-popper-content-wrapper]")
            await pg.keyboard.press("Escape")
            await pg.get_by_role("radio", name="Grid").click()
            await pg.get_by_role("button", name="Favourites").first.click(); await pg.get_by_role("button", name="VR").click(); await audit("library: filtered")
            await pg.get_by_label("Search library").fill("qqqq"); await pg.wait_for_timeout(500); await audit("library: nothing matches")
            await pg.get_by_role("button", name="Clear filters").click()
            await pg.locator(".lkm-gcard__main").first.click(button="right"); await pg.wait_for_timeout(300); await audit("library: context menu", "[data-radix-popper-content-wrapper]")
            await pg.keyboard.press("Escape")
            await pg.locator(".lkm-gcard__main").first.click(); await pg.wait_for_timeout(600); await audit("library: game page")

            # ---- collections: rename field, dynamic dialog, delete confirm
            await go("library-collections")
            nav = pg.get_by_role("navigation", name="Collections")
            await nav.get_by_role("button", name="Options for Backlog").click(); await audit("collections: menu", "[data-radix-popper-content-wrapper]")
            await pg.get_by_role("menuitem", name="Rename").click(); await pg.wait_for_timeout(300); await audit("collections: rename")
            await pg.keyboard.press("Escape")
            await nav.get_by_role("button", name="New collection").click(); await pg.get_by_role("menuitem", name="New dynamic collection…").click(); await pg.wait_for_timeout(500); await audit("collections: dynamic form")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            await nav.get_by_role("button", name="Options for Couch co-op").click(); await pg.get_by_role("menuitem", name="Delete…").click(); await pg.wait_for_timeout(500); await audit("collections: delete confirm")
            await pg.keyboard.press("Escape")

            # ---- game page: launch menu, verify, uninstall confirm, never played, no art
            await go("game-detail")
            await pg.get_by_role("button", name="Launch options").click(); await audit("game: launch menu", "[data-radix-popper-content-wrapper]")
            await pg.keyboard.press("Escape")
            await pg.get_by_role("button", name="Verify files").click(); await pg.wait_for_timeout(300); await audit("game: verifying")
            await pg.wait_for_timeout(2500)
            await pg.get_by_role("button", name="Uninstall…").click(); await pg.wait_for_timeout(500); await audit("game: uninstall confirm")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            await pg.get_by_role("radio", name="Never played").click(); await audit("game: never played")
            await pg.get_by_role("radio", name="No art").click(); await audit("game: no art")

            # ---- downloads: paused, offline, limit
            await go("download-monitor")
            await pg.get_by_role("button", name=re.compile("^Pause Copper")).click(); await audit("downloads: paused")
            await pg.get_by_role("switch", name="Simulate offline").click(); await pg.get_by_label("Limit bandwidth").select_option(str(5_000_000)); await audit("downloads: offline, limited")

            # ---- sign-in: mismatch, approved, expired, sheet
            await go("sign-in-approval")
            await pg.locator(".lkm-sia").get_by_role("button", name=re.compile("^19")).click(); await audit("signin: mismatch")
            await pg.get_by_role("button", name="New request").click(); await pg.locator(".lkm-sia").get_by_role("button", name=re.compile("^47")).click(); await audit("signin: approved")
            await pg.get_by_role("button", name="New request").click(); await pg.get_by_role("button", name="Expire in 1 s").click(); await pg.wait_for_timeout(2500); await audit("signin: expired")
            await pg.get_by_role("radio", name="Compare").click(); await pg.get_by_role("button", name="New request").click(); await audit("signin: compare")
            await pg.get_by_role("radio", name="Sheet").click(); await pg.wait_for_timeout(700); await audit("signin: sheet")

            # ---- devices: confirm, only this device
            await go("devices-list")
            await pg.get_by_role("button", name="Sign out of Pocket phone").click(); await pg.wait_for_timeout(500); await audit("devices: confirm")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
            await pg.get_by_role("button", name="Sign out of all other devices").click(); await pg.wait_for_timeout(400)
            await pg.get_by_role("dialog").get_by_role("button", name="Sign out").click(); await pg.wait_for_timeout(600); await audit("devices: only this device")

            # ---- two-factor: every step, wrong code, codes error, done, manage, regen
            await go("two-factor")
            await pg.get_by_role("button", name="Continue").click(); await pg.wait_for_timeout(300); await audit("2fa: setup app")
            await pg.get_by_role("button", name="Next").click(); await pg.wait_for_timeout(500)
            await pg.keyboard.type("000000"); await pg.wait_for_timeout(800); await audit("2fa: wrong code")
            await pg.keyboard.type("123456"); await pg.wait_for_timeout(900); await audit("2fa: backup codes")
            await pg.get_by_role("button", name="Continue").click(); await audit("2fa: codes not acknowledged")
            await pg.get_by_text("I’ve saved these codes somewhere safe").click(); await pg.get_by_role("button", name="Continue").click(); await pg.wait_for_timeout(400); await audit("2fa: done")
            await pg.get_by_role("button", name="Manage two-factor").click(); await pg.wait_for_timeout(300); await audit("2fa: manage")
            await pg.get_by_role("button", name="Regenerate backup codes").click(); await pg.wait_for_timeout(400); await audit("2fa: regenerate confirm")
            await pg.get_by_role("dialog").get_by_role("button", name="Make new codes").click(); await pg.wait_for_timeout(400); await audit("2fa: new codes")
            await go("two-factor")
            await pg.get_by_role("radio", name="Text message").check(); await pg.get_by_role("button", name="Continue").click(); await pg.wait_for_timeout(300); await audit("2fa: sms setup")
            await go("two-factor")
            await pg.get_by_role("radio", name="Security key").check(); await pg.get_by_role("button", name="Continue").click(); await pg.get_by_role("button", name="Next").click(); await pg.wait_for_timeout(300); await audit("2fa: key touch")

            # ---- 3D fallbacks
            await pg.evaluate("localStorage.setItem('lk-gallery-settings', JSON.stringify({webgl:'off'}))")
            for cid in ["cover-flow-3d", "record-disc-3d", "game-shelf-3d"]:
                await go(cid, wait=2000); await audit(f"{cid}: CSS fallback")
            await pg.locator("button.lk-gshelf__box").first.click(); await pg.wait_for_timeout(700); await audit("shelf: game page dialog")
            await pg.keyboard.press("Escape")
            await pg.evaluate("localStorage.setItem('lk-gallery-settings', JSON.stringify({webgl:'auto'}))")

            # ---- showcase: pages, listing, story, account with sign-in sheet, 390
            await go("store-app")
            app = pg.locator(".pvx-app")
            await app.get_by_role("button", name=re.compile("^Read story: Game of the Day")).click(); await pg.wait_for_timeout(700); await audit("app: story")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
            await app.locator(".lkm-ashelf .lkm-lock__main").first.click(); await pg.wait_for_timeout(500); await audit("app: listing")
            for tab in ["Charts", "Search", "Library", "Account"]:
                await app.get_by_role("navigation", name="Store").get_by_role("button", name=tab).click(); await pg.wait_for_timeout(900); await audit(f"app: {tab}")
            await app.get_by_role("button", name=re.compile("Simulate a sign-in request")).click(); await pg.wait_for_timeout(700); await audit("app: sign-in sheet")
            await go("store-app", 390); await audit("app: 390 today")
            await pg.get_by_role("navigation", name="Store").get_by_role("button", name="Library").click(); await pg.wait_for_timeout(900); await audit("app: 390 library")
            await pg.get_by_role("navigation", name="Store").get_by_role("button", name="Account").click(); await pg.wait_for_timeout(900); await audit("app: 390 account")
            await ctx.close()
        await b.close()
    print("TOTAL", total)

asyncio.run(main())
