"""axe audit of batch 5 (commerce) in light and dark, per currency, across open states. Expect TOTAL 0.
Usage: python3 a11y_5.py [a|b|c|all]"""
import asyncio, re, sys
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
AXE = axe_source()
# The search hint cross-fades every few seconds; a word caught mid-fade is not a real contrast failure, so skip only words that are partly transparent at that instant.
RUN = "async()=>{document.querySelectorAll('.lkc-search__word').forEach(e=>{if(+getComputedStyle(e).opacity<1)e.setAttribute('data-axe-skip','');else e.removeAttribute('data-axe-skip')});const r=await axe.run({exclude:[['[data-axe-skip]']]},{resultTypes:['violations']});return r.violations.map(v=>({id:v.id,n:v.nodes.map(n=>n.target.join(' ').slice(-90)+' | '+(n.any[0]?.message||n.all[0]?.message||n.none[0]?.message||'').slice(0,140))}))}"
WHICH = sys.argv[1] if len(sys.argv) > 1 else "all"

async def main():
    total = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(**chromium_kw())
        for scheme in ["light", "dark"]:
            pg = await b.new_page(viewport={"width": 1440, "height": 1000}, color_scheme=scheme)
            await pg.goto(PREVIEW + "?view=shop"); await pg.wait_for_timeout(1500)
            await pg.add_script_tag(content=AXE)

            async def audit(label):
                nonlocal total
                await pg.wait_for_timeout(250)
                res = await pg.evaluate(RUN)
                total += len(res)
                print(f"== {scheme} / {label}: {len(res)}")
                for v in res:
                    print(" ", v["id"]); [print("    ", x) for x in v["n"][:6]]

            c = lambda l: l.evaluate("e=>e.scrollIntoView({block:'center'})")
            await audit("page (INR)")
            if WHICH in ("a", "all"):
                sec = pg.locator("#shp-5a").locator("xpath=ancestor::section")
                A, B, C = [sec.locator(".sd-phone").nth(i) for i in range(3)]
                await A.get_by_role("button", name="Add Toned Milk").click()
                await A.get_by_role("button", name="Add Fresh Curd").click(); await pg.wait_for_timeout(500); await audit("5a: steppers + mini cart")
                await B.get_by_role("combobox").click(); await pg.wait_for_timeout(300); await audit("5a: search suggestions")
                await pg.keyboard.press("Escape")
                await B.get_by_role("button", name=re.compile("^Filters")).click(); await pg.wait_for_timeout(600); await audit("5a: filter sheet price")
                d = B.get_by_role("dialog")
                for t in ["Sort by", "Brand", "Customer rating", "In stock only"]:
                    await d.get_by_role("tab", name=re.compile("^" + t)).click(); await pg.wait_for_timeout(150)
                await audit("5a: filter sheet tabs")
                await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
                await c(C); await C.get_by_role("button", name="Add to Bag").click(); await pg.wait_for_timeout(300); await audit("5a: size error")
                await C.get_by_label("PIN code").fill("12"); await C.get_by_role("button", name="Check").click(); await pg.wait_for_timeout(200); await audit("5a: PIN error")
                await C.get_by_label("PIN code").fill("248001"); await C.get_by_role("button", name="Check").click(); await pg.wait_for_timeout(900)
                await C.get_by_role("button", name="Apply coupon STRIDE200").click(); await pg.wait_for_timeout(200); await audit("5a: estimate + coupon applied")
                await C.get_by_role("button", name="Size guide").click(); await pg.wait_for_timeout(500); await audit("5a: size guide")
                await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
            if WHICH in ("b", "all"):
                sec = pg.locator("#shp-5b").locator("xpath=ancestor::section")
                A = sec.locator(".sd-phone").nth(0)
                await c(A)
                await A.get_by_label("Coupon code").fill("NOPE"); await A.get_by_role("button", name="Apply").click(); await pg.wait_for_timeout(300); await audit("5b: coupon error")
                await A.get_by_label("Coupon code").fill("SAVE10"); await A.get_by_role("button", name="Apply").click(); await pg.wait_for_timeout(300); await audit("5b: coupon applied")
                await A.get_by_role("button", name="Continue").click(); await pg.wait_for_timeout(500); await audit("5b: address + slots")
                await A.get_by_role("button", name=re.compile("Add a new address|New address")).first.click(); await pg.wait_for_timeout(600)
                await pg.get_by_role("dialog").get_by_role("button", name=re.compile("Save")).click(); await pg.wait_for_timeout(300); await audit("5b: address form errors")
                await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
                await A.locator(".lkc-slot input:not([disabled])").first.check(force=True)
                await A.get_by_role("button", name="Continue").click(); await pg.wait_for_timeout(500); await audit("5b: payment UPI")
                await A.get_by_role("radio", name=re.compile("^Credit or debit card")).check(force=True); await pg.wait_for_timeout(300); await audit("5b: card form")
                await A.get_by_role("radio", name=re.compile("^Cash on delivery")).check(force=True); await pg.wait_for_timeout(300); await audit("5b: COD")
                C = sec.locator(".sd-phone").nth(2)
                await c(C); await C.get_by_role("button", name="Continue").click(); await pg.wait_for_timeout(300); await audit("5b: return step error")
            if WHICH in ("c", "all"):
                sec = pg.locator("#shp-5c").locator("xpath=ancestor::section")
                A, B, C = [sec.locator(".sd-phone").nth(i) for i in range(3)]
                await c(A); await A.get_by_role("button", name="New list").click(); await pg.wait_for_timeout(600)
                await pg.get_by_role("dialog").get_by_role("button", name="Create list").click(); await pg.wait_for_timeout(200); await audit("5c: new list error")
                await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
                await A.get_by_role("button", name=re.compile("Niacinamide Serum to wishlist")).click(); await pg.wait_for_timeout(600); await audit("5c: save to lists")
                await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
                await c(B); await B.get_by_role("switch", name="Only differences").click(); await B.get_by_role("button", name=re.compile("^3 stars")).click(); await pg.wait_for_timeout(300); await audit("5c: compare + filtered reviews")
                await c(C); await C.get_by_role("button", name="Scan a product").click(); await pg.wait_for_timeout(2800); await audit("5c: scanner result")
                await pg.get_by_role("button", name="Enter code manually").click(); await pg.get_by_role("button", name="Look up").click(); await pg.wait_for_timeout(200); await audit("5c: scanner manual error")
                await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
                await pg.locator("#shp-5c-3d").scroll_into_view_if_needed(); await pg.wait_for_timeout(1200); await audit("5c: 3D showpieces")
            for cur in ["$ USD", "€ EUR"]:
                await pg.get_by_role("radio", name=cur).click(); await pg.wait_for_timeout(400); await audit(f"page ({cur})")
            await pg.get_by_role("radio", name="₹ INR").click()
            await pg.close()
        await b.close()
    print("TOTAL", total)

asyncio.run(main())
