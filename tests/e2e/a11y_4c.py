"""axe audit of batch 4c (calls + 3D showpieces) in light and dark, across open states. Expect TOTAL 0."""
import asyncio, re
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
AXE = axe_source()
RUN = "async()=>{const r=await axe.run(document,{resultTypes:['violations']});return r.violations.map(v=>({id:v.id,n:v.nodes.map(n=>n.target.join(' ').slice(-90)+' | '+(n.any[0]?.message||n.all[0]?.message||n.none[0]?.message||'').slice(0,140))}))}"

async def main():
    total = 0
    async with async_playwright() as p:
        kw = chromium_kw()
        kw.setdefault("args", []).extend(["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        b = await p.chromium.launch(**kw)
        for scheme in ["light", "dark"]:
            pg = await b.new_page(viewport={"width": 1440, "height": 1000}, color_scheme=scheme)
            await pg.goto(PREVIEW + "?view=calls"); await pg.wait_for_timeout(1500)
            await pg.add_script_tag(content=AXE)

            async def audit(label):
                nonlocal total
                await pg.wait_for_timeout(250)
                res = await pg.evaluate(RUN)
                total += len(res)
                print(f"== {scheme} / {label}: {len(res)}")
                for v in res:
                    print(" ", v["id"]); [print("    ", x) for x in v["n"][:6]]

            ph = pg.locator(".sd-phone"); A, B, C = [ph.nth(i) for i in range(3)]
            c = lambda l: l.evaluate("e=>e.scrollIntoView({block:'center'})")
            await audit("page")
            # incoming + sheets
            await pg.get_by_role("button", name="Ring this phone").click(); await pg.wait_for_timeout(700); await audit("incoming (buttons)")
            await A.get_by_role("button", name="Message").click(); await pg.wait_for_timeout(500); await audit("quick replies")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            await A.get_by_role("button", name=re.compile("^Decline")).click(); await pg.wait_for_timeout(400)
            await pg.get_by_label("Lock screen (slide to answer)").check()
            await pg.get_by_role("button", name="Ring this phone").click(); await pg.wait_for_timeout(700); await audit("incoming (slide)")
            await A.get_by_role("button", name="Decline", exact=True).click(); await pg.wait_for_timeout(400)
            await pg.get_by_label("Lock screen (slide to answer)").uncheck()
            # voice call, route sheet, keypad, ended
            await c(A)
            await A.get_by_role("button", name=re.compile(r"^Theo Park\b.*Outgoing")).click(); await pg.wait_for_timeout(500); await audit("calling")
            await pg.wait_for_timeout(3200); await audit("voice active")
            await A.get_by_role("button", name=re.compile("^Audio output")).click(); await pg.wait_for_timeout(600); await audit("route sheet")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            await A.get_by_role("button", name="Keypad").click(); await pg.wait_for_timeout(500); await audit("keypad")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(800)
            await A.get_by_role("button", name="Minimise call").click(); await pg.wait_for_timeout(500); await audit("return-to-call bar")
            await A.locator(".lks-opill").click(); await pg.wait_for_timeout(400)
            await A.get_by_role("button", name=re.compile("^End call")).click(); await pg.wait_for_timeout(300); await audit("ended")
            await pg.wait_for_timeout(1800)
            await pg.locator(".cd-sims select").nth(0).select_option("noAnswer")
            await A.get_by_role("button", name=re.compile("^Kenji Sato")).click(); await pg.wait_for_timeout(3400); await audit("no answer")
            await A.get_by_role("button", name="Close").click(); await pg.wait_for_timeout(300)
            # video states
            await c(B)
            await B.locator(".lks-vcall__stage").click(position={"x": 200, "y": 420}); await pg.wait_for_timeout(300)
            if await B.locator(".lks-vcall").get_attribute("data-chrome") == "off":
                await B.locator(".lks-vcall__stage").click(position={"x": 200, "y": 420}); await pg.wait_for_timeout(300)
            await pg.locator(".cd-sims select").nth(1).select_option("poor")
            await pg.get_by_label("Theo muted").check(); await pg.get_by_label("Camera permission denied").check()
            await B.get_by_role("button", name="Share screen").click(); await pg.wait_for_timeout(600); await audit("video: poor, sharing, denied, muted")
            await pg.get_by_label("Reconnecting").check(); await pg.get_by_label("Theo’s camera off").check(); await pg.wait_for_timeout(500); await audit("video: reconnecting, camera off")
            await pg.get_by_label("Reconnecting").uncheck(); await pg.get_by_label("Theo’s camera off").uncheck(); await pg.get_by_label("Camera permission denied").uncheck()
            await pg.locator(".cd-sims select").nth(1).select_option("good")
            await pg.wait_for_timeout(4800); await audit("video: controls hidden")
            # group
            await c(C); await pg.get_by_label(re.compile("^People")).fill("12"); await pg.wait_for_timeout(500); await audit("group 12")
            # 3D
            await c(pg.locator(".lk-gtb")); await pg.wait_for_timeout(1200); await audit("glass bar")
            await pg.locator(".lk-pcard").first.get_by_role("button", name="Flip card").click(); await pg.wait_for_timeout(900); await audit("card flipped")
            await pg.locator(".cd-burstbox").get_by_role("button", name="Love").click(); await pg.wait_for_timeout(300); await audit("burst")
            await pg.select_option(".pv-bar select >> nth=4", "off"); await pg.wait_for_timeout(600); await audit("3D fallbacks")
            await pg.select_option(".pv-bar select >> nth=4", "auto")
            await pg.close()
        await b.close()
    print("TOTAL", total)

asyncio.run(main())
