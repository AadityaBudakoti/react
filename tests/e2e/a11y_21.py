"""axe audit of batch 2.1 (forms) in light and dark, closed and open states. Expect TOTAL 0.
The best-practice "region" rule is off: list popovers are portalled to <body> (outside <main>), as popups are.
Usage: python3 a11y_21.py"""
import asyncio, re, base64
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
AXE = axe_source()
RUN = "async()=>{const r=await axe.run(document,{resultTypes:['violations'],rules:{region:{enabled:false}}});return r.violations.map(v=>({id:v.id,n:v.nodes.map(n=>n.target.join(' ').slice(-90)+' | '+(n.any[0]?.message||n.all[0]?.message||n.none[0]?.message||'').slice(0,140))}))}"
PAGES = ["form-example", "field", "text-input", "textarea", "input-group", "select", "native-select", "combobox", "multi-select", "tag-input", "radio-group", "checkbox-group", "calendar", "date-picker", "date-range-picker", "time-picker", "otp-input", "phone-input", "file-upload", "password-strength", "search-input", "error-summary"]

async def main():
    total = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(**chromium_kw())
        for scheme in ["light", "dark"]:
            pg = await b.new_page(viewport={"width": 1280, "height": 1000}, color_scheme=scheme)

            async def audit(label):
                nonlocal total
                await pg.wait_for_timeout(350)
                if not await pg.evaluate("!!window.axe"):
                    await pg.add_script_tag(content=AXE)
                res = await pg.evaluate(RUN)
                total += len(res)
                print(f"== {scheme} / {label}: {len(res)}")
                for v in res:
                    print(" ", v["id"]); [print("    ", x) for x in v["n"][:6]]

            async def go(cid):
                await pg.goto(f"{PREVIEW}#/c/{cid}/full"); await pg.reload(); await pg.wait_for_timeout(800)

            for cid in PAGES:
                await go(cid); await audit(cid)

            # ---- open states
            await go("select")
            await pg.get_by_role("combobox", name=re.compile("^State")).click(); await audit("select: open")
            await pg.keyboard.press("Escape")
            await pg.get_by_role("combobox", name=re.compile("^Plan")).click(); await audit("select: descriptions open")
            await go("combobox")
            cb = pg.get_by_role("combobox", name="City")
            await cb.fill("pur"); await audit("combobox: filtered + highlight")
            await cb.fill("zzz"); await audit("combobox: no results")
            await pg.keyboard.press("Escape")
            await pg.get_by_role("combobox", name="Label").fill("Urgent"); await audit("combobox: create row")
            await pg.keyboard.press("Escape")
            a = pg.get_by_role("combobox", name=re.compile("^Store finder"))
            await a.fill("pu"); await pg.wait_for_timeout(100); await audit("combobox: async loading")
            await go("multi-select")
            ms = pg.get_by_role("combobox", name=re.compile("^Languages"))
            await ms.click(); await ms.fill("tam"); await pg.keyboard.press("Enter"); await ms.fill(""); await audit("multi: open at limit")
            await go("tag-input")
            t = pg.get_by_role("textbox", name=re.compile("^Invite"))
            await t.fill("nope"); await pg.keyboard.press("Enter"); await audit("tags: error")
            await go("checkbox-group")
            g = pg.get_by_role("group", name=re.compile("^Interests"))
            for n in ["Music", "Travel", "Food"]:
                await g.get_by_role("checkbox", name=n).click(force=True)
            await audit("checkbox group: at max + notice")
            await go("calendar")
            await pg.locator(".lk-cal__title--btn").click(); await audit("calendar: month/year view")
            await go("date-picker")
            await pg.get_by_role("button", name=re.compile("^Choose date")).first.click(); await pg.wait_for_timeout(300); await audit("date picker: open")
            await pg.keyboard.press("Escape")
            dp = pg.get_by_role("textbox", name="Appointment date")
            await dp.fill("31/02/2027"); await dp.press("Tab"); await audit("date picker: typing error")
            await go("date-range-picker")
            await pg.get_by_role("button", name=re.compile("^Stay")).click(); await pg.wait_for_timeout(300)
            days = pg.locator(".lk-cal__day:not([aria-disabled])")
            await days.nth(3).click(); await days.nth(9).hover(); await audit("range: preview")
            await go("time-picker")
            await pg.get_by_role("combobox", name=re.compile("^Pickup")).click(); await audit("time: list")
            await go("otp-input")
            box = pg.locator(".lk-otp__box").first
            await box.focus(); await pg.keyboard.type("111111"); await pg.wait_for_timeout(600); await audit("otp: wrong code")
            await go("phone-input")
            await pg.locator(".lk-phone__country").first.click(); await audit("phone: country list")
            await pg.keyboard.type("zz"); await audit("phone: no country")
            await go("file-upload")
            png = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAKklEQVR4nGNQNXuIFTFgFR1eEowoJAMDAwOElQWGbRJABCMQTiHZdqQAFgA7l2DY8XN4sAAAAABJRU5ErkJggg==")
            await pg.locator("input[type=file]").set_input_files([{"name": "big.pdf", "mimeType": "application/pdf", "buffer": b"x" * 6_000_100}, {"name": "x-fail.pdf", "mimeType": "application/pdf", "buffer": b"x" * 900}])
            await pg.wait_for_timeout(250); await audit("upload: rejection + uploading")
            await pg.wait_for_timeout(1200); await audit("upload: failed + retry")
            await go("password-strength")
            await pg.get_by_label("New password").fill("Monsoon-Chai-2026!"); await audit("password: strong")
            await go("error-summary")
            await pg.get_by_role("button", name="Save address").click(); await audit("error summary: shown")
            await go("form-example")
            await pg.get_by_role("button", name=re.compile("^Book for")).click(); await audit("form: failed submit")
            await pg.get_by_role("combobox", name=re.compile("^Service")).click(); await audit("form: service open")
            await pg.keyboard.press("Escape")
            await pg.evaluate("document.documentElement.dir='rtl'"); await audit("form: RTL")
            await pg.close()
        await b.close()
    print(f"TOTAL {total}")

asyncio.run(main())
