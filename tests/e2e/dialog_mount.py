"""Dialog rendered already open (conditional rendering): shows, takes focus, locks scroll,
closes on Esc and the backdrop, returns focus, and opens again.
Usage: python3 dialog_mount.py chromium|webkit|firefox"""
import sys, asyncio
from _env import PREVIEW, chromium_kw
from playwright.async_api import async_playwright
results = []
def ok(name, cond, extra=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra and not cond else ""))

async def run(engine):
    async with async_playwright() as p:
        b = await getattr(p, engine).launch(**(chromium_kw() if engine == "chromium" else {}))
        pg = await (await b.new_context(viewport={"width": 1280, "height": 900})).new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"{PREVIEW}#/c/dialog/full"); await pg.wait_for_timeout(1000)
        dlg = pg.locator("dialog", has_text="Storage details")
        trig = pg.get_by_role("button", name="Details", exact=True)
        for round_ in (1, 2):
            await trig.click(); await pg.wait_for_timeout(600)
            ok(f"[{round_}] shows when mounted open", await pg.locator("dialog[open]", has_text="Storage details").count() == 1,
               await pg.evaluate("[...document.querySelectorAll('dialog')].map(d=>d.dataset.phase+':'+d.open).join(',')"))
            ok(f"[{round_}] it is modal (page inert)", await pg.evaluate("!!document.querySelector('dialog:modal')"))
            ok(f"[{round_}] focus moves inside", await pg.evaluate("!!document.activeElement.closest('dialog[open]')"))
            ok(f"[{round_}] scroll locked", await pg.evaluate("document.documentElement.style.overflow") == "hidden")
            ok(f"[{round_}] still open after a moment", (await pg.wait_for_timeout(500)) is None and await dlg.count() == 1 and await pg.locator("dialog[open]").count() == 1)
            if round_ == 1:
                await pg.keyboard.press("Escape")
            else:
                await pg.mouse.click(20, 450)
            await pg.wait_for_timeout(700)
            ok(f"[{round_}] closes ({'Esc' if round_ == 1 else 'backdrop'}) and unmounts", await dlg.count() == 0)
            ok(f"[{round_}] focus returns to the trigger", await pg.evaluate("document.activeElement.textContent") == "Details")
            ok(f"[{round_}] scroll unlocked", await pg.evaluate("document.documentElement.style.overflow") == "")
        await trig.click(); await pg.wait_for_timeout(600)
        await pg.get_by_role("button", name="Done").click(); await pg.wait_for_timeout(700)
        ok("Done button closes it", await dlg.count() == 0 and await pg.evaluate("document.documentElement.style.overflow") == "")
        # The existing dialogs on the page still work after all that.
        await pg.get_by_role("button", name="Open dialog").click(); await pg.wait_for_timeout(500)
        ok("regular dialog still opens", await pg.locator("dialog[open]").count() == 1)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600)
        ok("regular dialog still closes", await pg.locator("dialog[open]").count() == 0)
        ok("no page errors", not errs, errs)
        await b.close()
    bad = [n for n, c in results if not c]
    print(f"TOTAL {len(results) - len(bad)}/{len(results)} ({engine})")
    sys.exit(1 if bad else 0)

asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else "chromium"))
