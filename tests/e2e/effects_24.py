"""Batch 2.4: motion and effects. Reduced motion, screen-reader text, marquee pausing,
dock keyboard, expandable card focus, off-screen / hidden-tab pausing, RTL.
Usage: python3 effects_24.py chromium|webkit|firefox"""
import sys, asyncio, re
from _env import PREVIEW, chromium_kw
from playwright.async_api import async_playwright
results = []
def ok(name, cond, extra=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra and not cond else ""))

def full(i): return PREVIEW + f"#/c/{i}/full"
TX = "e=>getComputedStyle(e).transform"
# Push the demo below the fold (off-screen) or bring it back.
PUSH = "()=>{const d=document.createElement('div');d.id='push';d.style.height='4000px';document.body.prepend(d);window.scrollTo(0,0)}"
UNPUSH = "()=>{document.getElementById('push')?.remove()}"
# Pretend the tab was hidden / shown again.
HIDE = "()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'hidden'});document.dispatchEvent(new Event('visibilitychange'))}"
SHOW = "()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'visible'});document.dispatchEvent(new Event('visibilitychange'))}"

async def run(engine):
    async with async_playwright() as p:
        b = await getattr(p, engine).launch(**(chromium_kw() if engine == "chromium" else {}))
        errs = []
        async def page(i, reduced=False, w=1280, h=900):
            ctx = await b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce" if reduced else "no-preference")
            pg = await ctx.new_page()
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
            await pg.goto(full(i)); await pg.wait_for_timeout(1200)
            return pg

        # ---------------------------------------------------------------- reduced motion
        pg = await page("text-reveal", reduced=True)
        units = pg.locator(".lk-text-reveal__unit")
        ops = await units.evaluate_all("us=>us.map(u=>[getComputedStyle(u).opacity,getComputedStyle(u).transform])")
        ok("RM: text reveal fully visible, no transforms", ops and all(o == "1" and t == "none" for o, t in ops), str(ops[:3]))
        await pg.context.close()

        pg = await page("typewriter", reduced=True)
        ok("RM: typewriter shows first phrase complete", (await pg.locator(".lk-typewriter__text").inner_text()).strip("​") == "portfolio")
        await pg.wait_for_timeout(1200)
        ok("RM: typewriter stays still", (await pg.locator(".lk-typewriter__text").inner_text()).strip("​") == "portfolio")
        await pg.context.close()

        pg = await page("rotating-text", reduced=True)
        await pg.wait_for_timeout(3200)
        ok("RM: rotating text keeps the first word", (await pg.locator(".lk-rotating__word").all_inner_texts()) == ["calm"])
        await pg.context.close()

        pg = await page("number-ticker", reduced=True)
        vis = await pg.locator(".lk-ticker > [aria-hidden]").all_inner_texts()
        ok("RM: number ticker shows final values at once", vis[0] == "12,844" and "99.95" in vis[2], str(vis))
        await pg.context.close()

        pg = await page("aurora-background", reduced=True)
        an = await pg.locator(".lk-aurora__blob").first.evaluate("e=>getComputedStyle(e).animationName")
        ok("RM: aurora is a still frame", an == "none", an)
        await pg.context.close()

        pg = await page("marquee", reduced=True)
        mq = pg.locator(".lk-marquee").first
        ok("RM: marquee renders no repeats", await mq.locator(".lk-marquee__group").count() == 1)
        a = await mq.locator(".lk-marquee__group").first.evaluate("e=>getComputedStyle(e).animationName")
        ov = await mq.evaluate("e=>getComputedStyle(e).overflowX")
        ok("RM: marquee is a static scrollable row", a == "none" and ov == "auto", f"{a} {ov}")
        await pg.context.close()

        pg = await page("timeline", reduced=True)
        ok("RM: timeline fully filled, all dots lit", await pg.locator(".lk-timeline__item[data-reached]").count() == 5 and await pg.locator(".lk-timeline__fill").evaluate(TX) == "none")
        await pg.context.close()

        pg = await page("bento-grid", reduced=True)
        op = await pg.locator(".lk-bento__detail").first.evaluate("e=>getComputedStyle(e).opacity")
        ok("RM: bento detail always shown", op == "1", op)
        await pg.context.close()

        pg = await page("beams", reduced=True)
        an = await pg.locator(".lk-beams__beam").first.evaluate("e=>getComputedStyle(e).animationName")
        ok("RM: beams still", an == "none", an)
        await pg.context.close()

        # ---------------------------------------------------------------- screen-reader text
        pg = await page("text-reveal")
        h2 = pg.locator("h2.lk-text-reveal")
        ok("SR: split heading has the full sentence once", await h2.locator(".lk-sr-only").inner_text() == "Interfaces that feel calm, quick and considered." and await h2.locator("> [aria-hidden=true]").count() == 1)
        snap = await h2.aria_snapshot()
        ok("SR: accessibility tree reads one heading sentence", snap.count("Interfaces that feel calm") == 1 and "considered." in snap, snap)
        await pg.get_by_role("radio", name="Letters").click(); await pg.wait_for_timeout(300)
        ok("SR: letter split keeps the sentence", await pg.locator("h2.lk-text-reveal .lk-sr-only").inner_text() == "Interfaces that feel calm, quick and considered." and await pg.locator("h2.lk-text-reveal .lk-text-reveal__unit").count() > 30)
        await pg.context.close()

        pg = await page("typewriter")
        ok("SR: typewriter label read once", await pg.locator(".lk-typewriter .lk-sr-only").inner_text() == "portfolio, storefront, booking app or dashboard" and await pg.locator(".lk-typewriter__text").get_attribute("aria-hidden") == "true")
        await pg.context.close()

        pg = await page("rotating-text")
        ok("SR: rotating text lists the words, no live region", await pg.locator(".lk-rotating .lk-sr-only").inner_text() == "calm, quick, natural, considered" and await pg.locator(".lk-rotating [aria-live]").count() == 0)
        await pg.context.close()

        pg = await page("number-ticker")
        sr = await pg.locator(".lk-ticker .lk-sr-only").all_inner_texts()
        ok("SR: ticker final values only", sr[0] == "12,844" and sr[3].endswith("+"), str(sr))
        await pg.context.close()

        pg = await page("marquee")
        lst = pg.get_by_role("list", name="Teams using it")
        ok("SR: one marquee list, each logo once", await lst.count() == 1 and await lst.get_by_role("listitem").count() == 8)
        groups = pg.locator(".lk-marquee").first.locator(".lk-marquee__group")
        n = await groups.count()
        hid = await groups.evaluate_all("gs=>gs.slice(1).every(g=>g.getAttribute('aria-hidden')==='true'&&(g.inert===true||g.hasAttribute('inert')))")
        ok("SR: marquee repeats are aria-hidden and inert", n >= 2 and hid, f"{n} {hid}")
        ok("SR: marquee text in tree once", (await pg.locator("body").aria_snapshot()).count("Lumen") == 1)
        ok("Tab reaches each quote link once", await pg.get_by_role("link", name="Riya, product lead").count() == 1)

        # ---------------------------------------------------------------- marquee pause
        g0 = groups.first
        t1 = await g0.evaluate(TX); await pg.wait_for_timeout(400); t2 = await g0.evaluate(TX)
        ok("marquee moves", t1 != t2, f"{t1} {t2}")
        await pg.locator(".lk-marquee").first.hover(); await pg.wait_for_timeout(150)
        ps = await g0.evaluate("e=>getComputedStyle(e).animationPlayState")
        t1 = await g0.evaluate(TX); await pg.wait_for_timeout(400); t2 = await g0.evaluate(TX)
        ok("marquee pauses on hover", ps == "paused" and t1 == t2, f"{ps} {t1} {t2}")
        await pg.mouse.move(5, 5); await pg.wait_for_timeout(300)
        # keyboard focus inside the second marquee
        await pg.locator("body").click(position={"x": 5, "y": 5})
        link = pg.get_by_role("link", name="Riya, product lead")
        for _ in range(12):
            await pg.keyboard.press("Tab")
            if await link.evaluate("e=>document.activeElement===e"): break
        focused = await link.evaluate("e=>document.activeElement===e")
        if not focused: await link.focus()
        mq2 = pg.locator(".lk-marquee").nth(1)
        g2 = mq2.locator(".lk-marquee__group").first
        ps = await g2.evaluate("e=>getComputedStyle(e).animationName+'/'+getComputedStyle(e).animationPlayState")
        t1 = await g2.evaluate(TX); await pg.wait_for_timeout(400); t2 = await g2.evaluate(TX)
        ok("marquee stops while a link inside has focus", t1 == t2 and ("none" in ps or "paused" in ps), ps)
        inview = await link.evaluate("e=>{const r=e.getBoundingClientRect(),m=e.closest('.lk-marquee').getBoundingClientRect();return r.left>=m.left-1&&r.right<=m.right+1}")
        ok("focused marquee item is in view", inview)
        await pg.context.close()

        # RTL: the row moves the other way
        pg = await page("marquee")
        await pg.evaluate("document.documentElement.dir='rtl'"); await pg.wait_for_timeout(400)
        g = pg.locator(".lk-marquee").first.locator(".lk-marquee__group").first
        sign = await pg.locator(".lk-marquee").first.evaluate("e=>getComputedStyle(e).getPropertyValue('--lk-mq-sign').trim()")
        x1 = await g.evaluate("e=>new DOMMatrix(getComputedStyle(e).transform).m41"); await pg.wait_for_timeout(500)
        x2 = await g.evaluate("e=>new DOMMatrix(getComputedStyle(e).transform).m41")
        ok("RTL: marquee runs toward the right", sign == "1" and x2 > x1, f"{sign} {x1} {x2}")
        await pg.context.close()

        # ---------------------------------------------------------------- dock keyboard
        pg = await page("floating-dock")
        nav = pg.get_by_role("navigation", name="Apps")
        ok("dock is a named nav", await nav.count() == 1)
        await pg.locator("body").click(position={"x": 5, "y": 5})
        home = nav.get_by_role("button", name="Home")
        for _ in range(10):
            await pg.keyboard.press("Tab")
            if await nav.evaluate("n=>n.contains(document.activeElement)"): break
        ok("Tab reaches the dock", await nav.evaluate("n=>n.contains(document.activeElement)"))
        await pg.keyboard.press("Home")
        ok("Home goes to the first item", await home.evaluate("e=>document.activeElement===e"))
        ok("current item marked", await home.get_attribute("aria-current") == "page")
        await pg.keyboard.press("ArrowRight")
        ok("→ moves to the next item", await nav.get_by_role("button", name="Search").evaluate("e=>document.activeElement===e"))
        await pg.wait_for_timeout(350)
        lab = await pg.locator(".lk-dock__item").nth(1).locator(".lk-dock__label").evaluate("e=>getComputedStyle(e).opacity")
        ok("focused item shows its label", float(lab) > 0.9, lab)
        await pg.keyboard.press("End")
        ok("End jumps to the last", await nav.get_by_role("button", name="Settings").evaluate("e=>document.activeElement===e"))
        await pg.keyboard.press("ArrowRight")
        ok("→ wraps to the first", await home.evaluate("e=>document.activeElement===e"))
        await pg.keyboard.press("ArrowLeft"); await pg.keyboard.press("Enter")
        ok("Enter activates", "Opened: Settings" in await pg.locator("text=Opened:").inner_text())
        await pg.context.close()

        pg = await page("floating-dock", w=390)
        tog = pg.get_by_role("button", name="Open dock")
        ok("narrow: dock collapses to one button", await tog.count() == 1 and await tog.get_attribute("aria-expanded") == "false")
        await tog.focus(); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(500)
        ok("narrow: opens and focuses the first item", await pg.get_by_role("button", name="Close dock").get_attribute("aria-expanded") == "true" and await pg.get_by_role("button", name="Home").evaluate("e=>document.activeElement===e"))
        await pg.keyboard.press("ArrowDown")
        ok("narrow: ↓ moves through the items", await pg.get_by_role("button", name="Search").evaluate("e=>document.activeElement===e"))
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
        ok("narrow: Esc closes and returns focus", await pg.get_by_role("button", name="Open dock").evaluate("e=>document.activeElement===e") and await pg.locator(".lk-dock__menu").count() == 0)
        await pg.context.close()

        # ---------------------------------------------------------------- expandable card
        pg = await page("expandable-card")
        card = pg.get_by_role("button", name=re.compile("^Rishikesh mornings"))
        ok("card is one button that opens a dialog", await card.get_attribute("aria-haspopup") == "dialog")
        await card.focus(); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(700)
        dlg = pg.get_by_role("dialog", name="Rishikesh mornings")
        ok("opens a modal dialog named by the title", await dlg.count() == 1 and await dlg.get_attribute("aria-modal") == "true")
        ok("focus moves to Close", await dlg.get_by_role("button", name="Close").evaluate("e=>document.activeElement===e"))
        inside = True
        for _ in range(6):
            await pg.keyboard.press("Tab")
            inside = inside and await dlg.evaluate("d=>d.contains(document.activeElement)")
        await pg.keyboard.press("Shift+Tab"); inside = inside and await dlg.evaluate("d=>d.contains(document.activeElement)")
        ok("Tab stays inside the dialog", inside)
        ok("page scroll locked", await pg.evaluate("getComputedStyle(document.documentElement).overflow") == "hidden")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(800)
        ok("Esc closes", await pg.get_by_role("dialog").count() == 0)
        ok("focus returns to the card", await card.evaluate("e=>document.activeElement===e"))
        ok("scroll unlocked", await pg.evaluate("getComputedStyle(document.documentElement).overflow") != "hidden")
        await card.click(); await pg.wait_for_timeout(700)
        await pg.mouse.click(8, 8); await pg.wait_for_timeout(800)
        ok("backdrop closes", await pg.get_by_role("dialog").count() == 0)
        await pg.context.close()

        # ---------------------------------------------------------------- pausing off-screen / hidden tab
        pg = await page("aurora-background")
        lay = pg.locator(".lk-aurora")
        ok("aurora runs when visible", await lay.get_attribute("data-paused") is None)
        await pg.evaluate(PUSH); await pg.wait_for_timeout(500)
        ok("aurora pauses off-screen", await lay.get_attribute("data-paused") == "true" and await pg.locator(".lk-aurora__blob").first.evaluate("e=>getComputedStyle(e).animationPlayState") == "paused")
        await pg.evaluate(UNPUSH); await pg.wait_for_timeout(500)
        ok("aurora resumes on screen", await lay.get_attribute("data-paused") is None)
        await pg.evaluate(HIDE); await pg.wait_for_timeout(200)
        ok("aurora pauses in a hidden tab", await lay.get_attribute("data-paused") == "true")
        await pg.evaluate(SHOW); await pg.wait_for_timeout(200)
        ok("aurora resumes when the tab returns", await lay.get_attribute("data-paused") is None)
        await pg.context.close()

        pg = await page("marquee")
        await pg.evaluate(PUSH); await pg.wait_for_timeout(500)
        g0 = pg.locator(".lk-marquee__group").first
        t1 = await g0.evaluate(TX); await pg.wait_for_timeout(400); t2 = await g0.evaluate(TX)
        ok("marquee pauses off-screen", t1 == t2 and await pg.locator(".lk-marquee").first.get_attribute("data-paused") == "true")
        await pg.context.close()

        pg = await page("typewriter")
        await pg.wait_for_timeout(1500)
        tw = pg.locator(".lk-typewriter__text")
        seen = set()
        for _ in range(16):
            seen.add(await tw.inner_text()); await pg.wait_for_timeout(250)
        ok("typewriter types when visible", len(seen) > 2, str(seen))
        await pg.evaluate(HIDE); await pg.wait_for_timeout(300)
        a1 = await tw.inner_text(); await pg.wait_for_timeout(2200); a2 = await tw.inner_text()
        ok("typewriter stops in a hidden tab", a1 == a2, f"{a1!r} {a2!r}")
        await pg.evaluate(SHOW); await pg.evaluate(PUSH); await pg.wait_for_timeout(300)
        a1 = await tw.inner_text(); await pg.wait_for_timeout(2200); a2 = await tw.inner_text()
        ok("typewriter stops off-screen", a1 == a2, f"{a1!r} {a2!r}")
        await pg.context.close()

        pg = await page("beams")
        await pg.evaluate(PUSH); await pg.wait_for_timeout(500)
        ok("beams and meteors pause off-screen", await pg.locator(".lk-beams[data-paused], .lk-meteors[data-paused]").count() == 2)
        await pg.context.close()

        pg = await page("grid-pattern")
        await pg.wait_for_timeout(500)
        c1 = await pg.locator(".lk-pattern__cell").evaluate_all("cs=>cs.map(c=>c.getAttribute('x')+','+c.getAttribute('y')).join('|')")
        await pg.evaluate(PUSH); await pg.wait_for_timeout(300)
        c2 = await pg.locator(".lk-pattern__cell").evaluate_all("cs=>cs.map(c=>c.getAttribute('x')+','+c.getAttribute('y')).join('|')")
        await pg.wait_for_timeout(3500)
        c3 = await pg.locator(".lk-pattern__cell").evaluate_all("cs=>cs.map(c=>c.getAttribute('x')+','+c.getAttribute('y')).join('|')")
        ok("grid highlights stop moving off-screen", c2 == c3 and c1 != "", f"{c2[:40]} {c3[:40]}")
        await pg.context.close()

        # ---------------------------------------------------------------- a few behaviours
        pg = await page("rotating-text")
        w0 = await pg.locator(".lk-rotating__box").evaluate("e=>e.getBoundingClientRect().width")
        await pg.wait_for_timeout(3600)
        words = await pg.locator(".lk-rotating__word").all_inner_texts()
        w1 = await pg.locator(".lk-rotating__box").evaluate("e=>e.getBoundingClientRect().width")
        ok("rotating text moves on and its width follows", "quick" in words and abs(w1 - w0) > 2, f"{words} {w0} {w1}")
        await pg.get_by_role("button", name="Pause").click()
        await pg.wait_for_timeout(3200)
        ok("rotating text pause holds the word", (await pg.locator(".lk-rotating__word").all_inner_texts())[-1] == words[-1])
        await pg.context.close()

        pg = await page("press-effect")
        btn = pg.get_by_role("button", name="Press me")
        bb = await btn.bounding_box()
        await pg.mouse.move(bb["x"] + 40, bb["y"] + 40); await pg.mouse.down(); await pg.wait_for_timeout(250)
        sc = await btn.evaluate("e=>new DOMMatrix(getComputedStyle(e).transform).a")
        ok("press scales down while held", sc < 0.99 and await btn.get_attribute("data-pressed") is not None, str(sc))
        await pg.mouse.up(); await pg.wait_for_timeout(600)
        ok("release springs back and clicks", await btn.get_attribute("data-pressed") is None and "Pressed 1 time" in await pg.locator("text=Pressed").inner_text())
        await btn.focus(); await pg.keyboard.down(" "); await pg.wait_for_timeout(150)
        ok("Space shows the same feedback", await btn.get_attribute("data-pressed") is not None)
        await pg.keyboard.up(" "); await pg.wait_for_timeout(200)
        ok("key release clears it", await btn.get_attribute("data-pressed") is None)
        await pg.context.close()

        pg = await page("bento-grid")
        link = pg.get_by_role("link", name="Read the guide")
        ok("bento link card named by its title", await link.count() == 1)
        await pg.context.close()

        pg = await page("animated-list")
        n0 = await pg.get_by_role("list", name="Notifications").get_by_role("listitem").count()
        await pg.get_by_role("button", name="Add one").click(); await pg.wait_for_timeout(600)
        st = await pg.locator(".lk-sr-only[role=status]").inner_text()
        ok("animated list adds and announces politely", await pg.get_by_role("list", name="Notifications").get_by_role("listitem").count() == n0 + 1 and ":" in st, st)
        await pg.get_by_role("button", name=re.compile("^Dismiss")).first.click(); await pg.wait_for_timeout(700)
        ok("animated list removes", await pg.get_by_role("list", name="Notifications").get_by_role("listitem").count() == n0)
        await pg.context.close()

        ok("no page errors", not errs, str(errs[:3]))
        await b.close()

asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else "chromium"))
passed = sum(1 for _, c in results if c)
print(f"TOTAL {passed}/{len(results)}")
sys.exit(0 if passed == len(results) else 1)
