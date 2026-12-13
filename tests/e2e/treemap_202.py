"""Batch 2.0.2: Treemap (layout, opening and going up, keyboard, selection, legend, data changes, empty, RTL).
Usage: python3 treemap_202.py chromium|webkit|firefox"""
import sys, asyncio, re
from _env import PREVIEW, chromium_kw
from playwright.async_api import async_playwright
results = []
def ok(name, cond, extra=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra and not cond else ""))

async def run(engine):
    async with async_playwright() as p:
        b = await getattr(p, engine).launch(**(chromium_kw() if engine == "chromium" else {}))
        ctx = await b.new_context(viewport={"width": 1440, "height": 1000})
        pg = await ctx.new_page()
        errs = []
        pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"{PREVIEW}#/c/treemap/full"); await pg.wait_for_timeout(1400)
        tm = pg.locator(".lk-treemap")
        tiles = tm.locator(".lk-treemap__layer > .lk-treemap__tile")
        hits = tm.locator(".lk-treemap__layer .lk-treemap__hit")
        crumbs = tm.locator(".lk-treemap__crumbs")
        live = tm.locator("[aria-live]")
        focused = lambda: pg.evaluate("document.activeElement?.getAttribute('aria-label') || ''")
        stage = tm.locator(".lk-treemap__stage")
        sb = await stage.bounding_box()

        # ---- layout
        n = await tiles.count()
        ok("layout: top-level tiles drawn", n >= 5, n)
        boxes = [await tiles.nth(i).bounding_box() for i in range(n)]
        inside = all(bx["x"] >= sb["x"] - 1 and bx["y"] >= sb["y"] - 1 and bx["x"] + bx["width"] <= sb["x"] + sb["width"] + 1 and bx["y"] + bx["height"] <= sb["y"] + sb["height"] + 1 for bx in boxes)
        ok("layout: every tile inside the map", inside)
        area = sum(bx["width"] * bx["height"] for bx in boxes)
        ok("layout: tiles fill the map (≥ 97%)", area / (sb["width"] * sb["height"]) > 0.97, round(area / (sb["width"] * sb["height"]), 3))
        overlap = any(
            min(a["x"] + a["width"], c["x"] + c["width"]) - max(a["x"], c["x"]) > 1 and min(a["y"] + a["height"], c["y"] + c["height"]) - max(a["y"], c["y"]) > 1
            for i, a in enumerate(boxes) for c in boxes[i + 1:])
        ok("layout: no two tiles overlap", not overlap)
        ok("layout: largest first (top-left is Users)", (await hits.first.get_attribute("aria-label")).startswith("Users"))
        aspects = [max(bx["width"], bx["height"]) / max(1, min(bx["width"], bx["height"])) for bx in boxes]
        ok("layout: squarified (median aspect < 3)", sorted(aspects)[len(aspects) // 2] < 3, aspects)
        ok("nesting: a one-folder chain shows as “Users › you”", await tm.get_by_text("Users › you").count() == 1)
        ok("nesting: folders show their contents inside", await tm.locator(".lk-treemap__sub").count() > 10)
        lab = await hits.first.get_attribute("aria-label")
        ok("a11y: tile reads name and size (as drawn), kind and share", re.match(r"Users › you, [\d.]+ GB, folder, [\d,]+ items, \d+%", lab) is not None, lab)
        ok("a11y: one tab stop", await tm.locator(".lk-treemap__hit[tabindex='0']").count() == 1)
        ok("a11y: hidden table lists the open folder", await tm.locator("table caption").inner_text() == "Space used on Local Disk (C:): Local Disk (C:)" and await tm.locator("table tbody tr").count() == n)

        # ---- keyboard
        await hits.first.focus()
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(120)
        f = await focused()
        ok("keys: → moves to the tile on the right", f.startswith("Games"), f)
        ok("keys: moving picks the tile (details strip)", (await tm.locator(".lk-treemap__detail b").inner_text()) == "Games")
        await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(120)
        ok("keys: ← comes back", (await focused()).startswith("Users"))
        await pg.keyboard.press("End"); await pg.wait_for_timeout(120)
        last = await focused()
        await pg.keyboard.press("Home"); await pg.wait_for_timeout(120)
        ok("keys: End / Home", last != "" and not last.startswith("Users") and (await focused()).startswith("Users"))
        await pg.keyboard.press("Enter"); await pg.wait_for_timeout(900)
        ok("open: Enter opens the folder", (await crumbs.locator("[aria-current]").inner_text()) == "Users")
        ok("open: announced", (await live.inner_text()).startswith("Opened Users."), await live.inner_text())
        ok("open: focus lands on the first tile", (await focused()).startswith("you"))
        await pg.keyboard.press("Enter"); await pg.wait_for_timeout(900)
        ok("open: breadcrumb grows", await crumbs.locator("li").count() == 3)
        await pg.keyboard.press("Backspace"); await pg.wait_for_timeout(900)
        ok("up: Backspace goes up", (await crumbs.locator("[aria-current]").inner_text()) == "Users")
        ok("up: focus returns to the folder we left", (await focused()).startswith("you"))
        ok("up: announced", (await live.inner_text()).startswith("Back to Users"))
        await pg.keyboard.press("Alt+ArrowUp"); await pg.wait_for_timeout(900)
        ok("up: Alt+↑ goes up to the root", await crumbs.locator("li").count() == 1)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(100)
        ok("Escape clears the pick", (await tm.locator(".lk-treemap__detail b").inner_text()) == "Local Disk (C:)")

        # ---- pointer
        await pg.get_by_role("button", name="Jump to Projects").click(); await pg.wait_for_timeout(900)
        ok("path: controlled jump opens Projects", (await crumbs.locator("[aria-current]").inner_text()) == "Projects")
        await crumbs.get_by_role("button", name="Users").click(); await pg.wait_for_timeout(900)
        ok("breadcrumb: click goes up two levels", (await crumbs.locator("[aria-current]").inner_text()) == "Users")
        await crumbs.get_by_role("button", name="Local Disk (C:)").click(); await pg.wait_for_timeout(900)
        sub = tm.locator(".lk-treemap__sub", has_text="Videos").first
        await sub.click(); await pg.wait_for_timeout(150)
        det = await tm.locator(".lk-treemap__detail").inner_text()
        ok("click: picks a nested tile and shows its details", "Videos" in det and "Folder" in det and "of you" in det, det)
        ok("click: renderDetail action shown", await tm.get_by_role("button", name="Show in folder").count() == 1)
        await tm.get_by_role("button", name="Open", exact=True).click(); await pg.wait_for_timeout(900)
        ok("details: Open button opens it", (await crumbs.locator("[aria-current]").inner_text()) == "Videos")
        holiday = tiles.filter(has_text="Holiday 2026").first
        await holiday.dblclick(); await pg.wait_for_timeout(900)
        ok("double-click opens a folder", (await crumbs.locator("[aria-current]").inner_text()) == "Holiday 2026")
        await tm.get_by_role("button", name="Up one level").click(); await pg.wait_for_timeout(900)
        ok("up button", (await crumbs.locator("[aria-current]").inner_text()) == "Videos")
        await tiles.first.hover(); await pg.wait_for_timeout(120)
        ok("hover previews in the details strip", (await tm.locator(".lk-treemap__detail b").inner_text()) != "Videos")
        await pg.mouse.move(5, 5); await pg.wait_for_timeout(120)
        await crumbs.get_by_role("button", name="Local Disk (C:)").click(); await pg.wait_for_timeout(900)

        # ---- smaller items
        await pg.get_by_role("button", name="Jump to Projects").click(); await pg.wait_for_timeout(900)
        await tm.locator(".lk-treemap__crumbs").get_by_role("button", name="you").click(); await pg.wait_for_timeout(900)
        await tiles.filter(has_text="Downloads").first.dblclick(); await pg.wait_for_timeout(900)
        rest = tm.locator(".lk-treemap__layer > .lk-treemap__tile--rest")
        ok("rest: tiny files gathered into one striped tile", await rest.count() == 1 and re.match(r"\d+ smaller items", await rest.locator(".lk-treemap__hit").get_attribute("aria-label") or "") is not None)
        ok("rest: hidden table still lists every item", await tm.locator("table tbody tr").count() == 42)
        await rest.click(); await pg.wait_for_timeout(120)
        ok("rest: details explain, no Open", "Too small to draw one by one" in await tm.locator(".lk-treemap__detail").inner_text() and await tm.get_by_role("button", name="Open", exact=True).count() == 0)
        await crumbs.get_by_role("button", name="Local Disk (C:)").click(); await pg.wait_for_timeout(900)

        # ---- legend
        vid = tm.locator(".lk-treemap__legend button", has_text="Videos")
        await vid.click(); await pg.wait_for_timeout(250)
        ok("legend: pressed state", await vid.get_attribute("aria-pressed") == "true")
        dim = await tm.locator(".lk-treemap__layer [data-dim]").count()
        ok("legend: other types dim", dim > 5, dim)
        ok("legend: tiles holding videos stay lit", await tiles.first.get_attribute("data-dim") is None)
        await vid.click(); await pg.wait_for_timeout(150)
        ok("legend: click again clears", await tm.locator(".lk-treemap__layer [data-dim]").count() == 0)

        # ---- data change and depth
        before = await tiles.first.bounding_box()
        await pg.get_by_role("button", name="Recordings grow").click(); await pg.wait_for_timeout(1000)
        after = await tiles.first.bounding_box()
        ok("data: Users tile grows when its files do", after["width"] * after["height"] > before["width"] * before["height"] * 1.05)
        await pg.get_by_role("radio", name="1 level").click(); await pg.wait_for_timeout(500)
        ok("depth 1: no nested tiles", await tm.locator(".lk-treemap__sub").count() == 0)
        await pg.get_by_role("radio", name="2 levels").click(); await pg.wait_for_timeout(500)

        # ---- empty
        await pg.get_by_role("button", name="Empty").click(); await pg.wait_for_timeout(500)
        ok("empty: message, no tiles", await tm.get_by_text("Nothing to show").count() == 1 and await tiles.count() == 0)
        await pg.get_by_role("button", name="Fill").click(); await pg.wait_for_timeout(900)

        # ---- RTL
        await pg.evaluate("document.querySelector('.g-stage__view').setAttribute('dir','rtl')"); await pg.wait_for_timeout(700)
        fb = await tiles.first.bounding_box(); sb = await stage.bounding_box()
        ok("rtl: largest tile moves to the right", abs((fb["x"] + fb["width"]) - (sb["x"] + sb["width"])) < 3, (fb, sb))
        await hits.first.focus(); await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(120)
        ok("rtl: arrows follow the screen (← from Users reaches Games)", (await focused()).startswith("Games"))
        await pg.evaluate("document.querySelector('.g-stage__view').removeAttribute('dir')")

        # ---- reduced motion
        ctx2 = await b.new_context(viewport={"width": 1100, "height": 900}, reduced_motion="reduce")
        p2 = await ctx2.new_page()
        await p2.goto(f"{PREVIEW}#/c/treemap/full"); await p2.wait_for_timeout(900)
        t2 = p2.locator(".lk-treemap__layer .lk-treemap__hit")
        await t2.first.focus(); await p2.keyboard.press("Enter"); await p2.wait_for_timeout(300)
        ok("reduced motion: opens without the zoom", await p2.locator(".lk-treemap__layer").count() == 1 and (await p2.locator(".lk-treemap__crumbs [aria-current]").inner_text()) == "Users")
        await ctx2.close()

        ok("no console errors", not errs, errs[:3])
        await b.close()

asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else "chromium"))
passed = sum(1 for _, r in results if r)
print(f"{passed}/{len(results)} passed")
