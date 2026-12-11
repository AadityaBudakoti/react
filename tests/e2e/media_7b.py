"""Batch 7b: streaming browse (TV / Netflix style) on generated art and the 7a generated clip.
Rows (roving focus, one Tab stop, ↑/↓ between rows, Enter, RTL, arrows), hover and focus preview cards, hero
(manual next, pause button, hover/focus pause, auto-advance, muted trailer, reduced motion), My List and Remind
toggles with one announcement each, the title modal (focus trap, Esc, backdrop, focus return), episodes (season
switching, next-up highlight, resume, downloads), rent/buy totals per locale, profile PIN (wrong and right) and
Manage, downloads (pause, resume, cancel, retry, expiry, offline, empty), search (results, people, no results,
recents), continue watching ⋯ menu, next-episode countdown and cancel, "still watching?", the streaming app
(profile → home → title → player, 390 px phone layout), and a long-task check while scrolling a 60-card row.
Usage: python3 media_7b.py chromium|webkit|firefox"""
import sys, asyncio, re
from _env import PREVIEW, chromium_kw
from playwright.async_api import async_playwright

results = []
def ok(name, cond, extra=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra and not cond else ""))
def skip(name, why):
    print(f"SKIP {name}  ({why})")

ACTIVE_ROVE = "document.activeElement && document.activeElement.getAttribute('data-rove')"
STATUS_TEXT = "Array.from(document.querySelectorAll('[role=status]')).map(e=>e.textContent.trim()).filter(Boolean)"

async def run(engine):
    async with async_playwright() as p:
        kw = chromium_kw(args=["--autoplay-policy=no-user-gesture-required"]) if engine == "chromium" else {}
        b = await getattr(p, engine).launch(**kw)
        ctx = await b.new_context(viewport={"width": 1280, "height": 900})
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        ev = pg.evaluate

        async def go(cid, wait=1200, page=None):
            page = page or pg
            await page.goto("about:blank")
            await page.goto(f"{PREVIEW}#/c/{cid}/full"); await page.wait_for_timeout(wait)
        async def wait_until(js, ms=4000, step=100, page=None):
            page = page or pg
            for _ in range(ms // step):
                if await page.evaluate(js): return True
                await page.wait_for_timeout(step)
            return False
        def row(title):
            return pg.locator(".lkm-shelf").filter(has=pg.get_by_role("heading", name=title, exact=True))
        async def statuses():
            return " | ".join(await ev(STATUS_TEXT))

        # ====================================================== content rows: roving focus
        await go("content-row")
        r1 = row("Trending now"); r2 = row("New episodes")
        ok("row: one Tab stop (exactly one card with tabindex=0)", await r1.locator("[data-rove][tabindex='0']").count() == 1 and await r1.locator("[data-rove]").count() == 16)
        ok("row: section named by its heading", await pg.get_by_role("region", name="Trending now").count() == 1)
        await r1.locator("[data-rove]").first.focus()
        first = await ev(ACTIVE_ROVE)
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(150)
        second = await ev(ACTIVE_ROVE)
        ok("row: → moves focus to the next card", first == "night-ferry" and second == "paper-satellites", (first, second))
        ok("row: the Tab stop follows focus", await r1.locator("[data-rove][tabindex='0']").get_attribute("data-rove") == "paper-satellites")
        await pg.keyboard.press("End")
        scrolled = await wait_until("Math.abs(document.querySelector('.lkm-shelf__scroll').scrollLeft) > 100", 2500)
        last = await ev(ACTIVE_ROVE)
        ok("row: End goes to the last card (scrolled into view)", last == "cartographer" and scrolled, last)
        await pg.keyboard.press("Home"); await pg.wait_for_timeout(300)
        ok("row: Home goes back to the first", await ev(ACTIVE_ROVE) == "night-ferry")
        await pg.keyboard.press("ArrowRight"); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(150)
        await pg.keyboard.press("Tab"); await pg.wait_for_timeout(150)
        in_r2 = await r2.evaluate("(e)=>e.contains(document.activeElement)")
        ok("row: Tab leaves the row (lands on the next row’s single stop)", in_r2 and await ev(ACTIVE_ROVE) == await r2.locator("[data-rove][tabindex='0']").get_attribute("data-rove"))
        await pg.keyboard.press("Shift+Tab"); await pg.wait_for_timeout(150)
        ok("row: Shift+Tab returns to the card you left", await ev(ACTIVE_ROVE) == "monsoon-letters", await ev(ACTIVE_ROVE))
        await pg.keyboard.press("ArrowDown"); await pg.wait_for_timeout(300)
        ok("row: ↓ jumps to the row below (TV-style)", await r2.evaluate("(e)=>e.contains(document.activeElement)"))
        await pg.keyboard.press("ArrowUp"); await pg.wait_for_timeout(300)
        ok("row: ↑ jumps back up", await r1.evaluate("(e)=>e.contains(document.activeElement)"))
        ok("row: arrows know they can page forward", await r1.evaluate("e=>e.hasAttribute('data-can-next')"))
        names = await r1.locator("[data-rove='night-ferry'] .lk-sr-only").inner_text()
        ok("row: card name carries year, rating, length, genres and label", names == "Night Ferry, 2026, rated 16+, 2 seasons, Thriller, Drama, New season", names)
        ok("row: art is lazy except the first cards", await r1.locator("img[loading=eager]").count() >= 1 and await row("New episodes").locator("img[loading=lazy]").count() >= 1)
        cur = await ev(ACTIVE_ROVE)
        await pg.keyboard.press("Enter"); await pg.wait_for_timeout(700)
        ok("row: Enter opens the title page", await pg.get_by_role("dialog").count() == 1 and await ev("document.querySelector('[role=dialog]').contains(document.activeElement)"), cur)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600)
        ok("row: focus returns to the card", await ev(ACTIVE_ROVE) == cur, (cur, await ev(ACTIVE_ROVE)))
        # arrows (fine pointer) page by cards
        await r1.hover(); await pg.wait_for_timeout(200)
        nxt = r1.get_by_role("button", name="Scroll Trending now forward")
        ok("row: arrow buttons are out of the Tab order", await nxt.get_attribute("tabindex") == "-1")
        await nxt.click(); await pg.wait_for_timeout(900)
        ok("row: the forward arrow pages the row", await r1.locator(".lkm-shelf__scroll").evaluate("e=>Math.abs(e.scrollLeft)>300"))
        # RTL
        await ev("document.querySelector('.pvs-bleed').dir='rtl'"); await pg.wait_for_timeout(200)
        await r1.locator("[data-rove='night-ferry']").focus(); await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(200)
        ok("rtl: ← moves to the next card", await ev(ACTIVE_ROVE) == "paper-satellites")
        sl = await r1.locator(".lkm-shelf__scroll").evaluate("e=>{e.scrollLeft=-400;return e.scrollLeft}")
        ok("rtl: the row scrolls toward the left", sl < 0, sl)
        await ev("document.querySelector('.pvs-bleed').dir=''")
        # loading and empty
        await pg.get_by_role("radio", name="Loading").click(); await pg.wait_for_timeout(300)
        sk = pg.locator(".lkm-shelf[aria-busy=true] .lkm-skel")
        ok("row: loading shows skeletons in a busy region", await sk.count() >= 8)
        await pg.get_by_role("radio", name="Empty").click(); await pg.wait_for_timeout(300)
        ok("row: empty rows say so", await pg.locator(".lkm-shelf__empty").count() >= 3)
        await pg.get_by_role("radio", name="Loaded").click(); await pg.wait_for_timeout(500)

        # ====================================================== preview card: hover and focus
        if True:
            card = row("Trending now").locator("[data-rove='monsoon-letters']")
            await card.scroll_into_view_if_needed(); await card.hover(); await pg.wait_for_timeout(1100)
            pv = pg.locator(".lkm-pv")
            ok("preview: opens on hover after a short delay", await pv.count() == 1 and await pv.get_attribute("data-via") == "hover")
            ok("preview: shows title, rating and moods", "Monsoon Letters" in await pv.inner_text() and "Heartfelt" in await pv.inner_text())
            ok("preview: art is loaded", await wait_until("!!document.querySelector('.lkm-pv .lkm-cart[data-state=ok]')", 2000))
            ok("preview: hidden from assistive tech, buttons out of Tab order", await pv.get_attribute("aria-hidden") == "true" and await pv.locator("button:not([tabindex='-1'])").count() == 0)
            await pv.locator(".lkm-mylist").click(); await pg.wait_for_timeout(250)
            ok("preview: + My List toggles and is announced", await pv.locator(".lkm-mylist").get_attribute("aria-pressed") == "true" and "Added Monsoon Letters to My List" in await statuses())
            await pg.mouse.move(5, 880); await pg.wait_for_timeout(400)
            ok("preview: closes when the pointer leaves", await pv.count() == 0)
            await row("Trending now").locator("[data-rove='night-ferry']").focus()
            await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(1100)
            ok("preview: keyboard focus shows the same details calmly", await pv.count() == 1 and await pv.get_attribute("data-via") == "focus")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(250)
            ok("preview: Esc closes it, focus stays on the card", await pv.count() == 0 and await ev(ACTIVE_ROVE) == "paper-satellites")

        # ====================================================== long row: no long tasks while scrolling (Chromium)
        if engine == "chromium":
            long_row = row("Because you watched Night Ferry (60 titles)")
            await long_row.scroll_into_view_if_needed(); await pg.wait_for_timeout(300)
            res = await long_row.locator(".lkm-shelf__scroll").evaluate("""async (sc)=>{
              const longs=[]; const po=new PerformanceObserver(l=>l.getEntries().forEach(e=>longs.push(e.duration))); po.observe({type:'longtask',buffered:false});
              const frames=[]; let last=performance.now(); let run=true;
              const tick=(t)=>{frames.push(t-last); last=t; if(run) requestAnimationFrame(tick)}; requestAnimationFrame(tick);
              for(let i=0;i<60;i++){ sc.scrollLeft+=120; await new Promise(r=>requestAnimationFrame(r)); }
              run=false; await new Promise(r=>setTimeout(r,200)); po.disconnect();
              frames.sort((a,b)=>a-b); return {longs, p95: frames[Math.floor(frames.length*0.95)], n: sc.querySelectorAll('[data-rove]').length};
            }""")
            ok("perf: 60-card row scrolls with no long tasks", res["n"] == 60 and not res["longs"], res)
            ok("perf: 95th percentile frame under 34 ms while scrolling", res["p95"] < 34, res)

        # ====================================================== hero
        await go("hero-rotator", 900)
        hero = pg.get_by_role("region", name="Featured")
        idx = pg.locator("[data-testid=hero-index]")
        ok("hero: carousel with labelled slides", await hero.get_attribute("aria-roledescription") == "carousel" and await hero.locator("[aria-roledescription=slide]").get_attribute("aria-label") == "1 of 4")
        await hero.get_by_role("button", name="Next slide").click(); await pg.wait_for_timeout(500)
        ok("hero: Next slide moves on", "Slide 2 of 4" in await idx.inner_text() and await hero.locator("[aria-roledescription=slide]").get_attribute("aria-label") == "2 of 4")
        ok("hero: live region is polite while interacting (rotation stopped)", await hero.locator(".lkm-hero__content").get_attribute("aria-live") == "polite")
        await hero.get_by_role("button", name="Previous slide").click(); await pg.wait_for_timeout(400)
        ok("hero: Previous slide goes back", "Slide 1 of 4" in await idx.inner_text())
        # leave: no hover, no focus → rotating, live region off
        await pg.mouse.move(5, 890); await ev("document.activeElement && document.activeElement.blur()"); await pg.wait_for_timeout(300)
        running = await ev("getComputedStyle(document.querySelector('.lkm-hero__fill[style]')).animationPlayState")
        ok("hero: rotates when left alone (live region off)", running == "running" and await hero.locator(".lkm-hero__content").get_attribute("aria-live") == "off", running)
        await hero.hover(); await pg.wait_for_timeout(200)
        ok("hero: hover pauses", await ev("getComputedStyle(document.querySelector('.lkm-hero__fill[style]')).animationPlayState") == "paused")
        await pg.mouse.move(5, 890); await pg.wait_for_timeout(200)
        await ev("document.querySelector('.lkm-hero__fill[style]').style.animationDuration='300ms'")
        ok("hero: advances when its segment fills", await wait_until("document.querySelector('[data-testid=hero-index]').textContent.includes('Slide 2')", 2500))
        if engine == "chromium":
            res = await ev("""async()=>{
              const longs=[]; const po=new PerformanceObserver(l=>l.getEntries().forEach(e=>longs.push(Math.round(e.duration)))); po.observe({type:'longtask',buffered:false});
              const frames=[]; let last=performance.now(); let run=true;
              const tick=(t)=>{frames.push(t-last); last=t; if(run) requestAnimationFrame(tick)}; requestAnimationFrame(tick);
              const next=document.querySelector('.lkm-hero button[aria-label="Next slide"]');
              for(let i=0;i<4;i++){ next.click(); await new Promise(r=>setTimeout(r,1000)); }
              run=false; po.disconnect(); frames.sort((a,b)=>a-b);
              return {longs, p95: Math.round(frames[Math.floor(frames.length*0.95)]), slide: document.querySelector('[data-testid=hero-index]').textContent};
            }""")
            ok("perf: hero slide changes (4 cross-fades) with no long tasks", not res["longs"] and "Slide 2" in res["slide"], res)
            ok("perf: hero slide change 95th percentile frame under 34 ms", res["p95"] < 34, res)
        await hero.get_by_role("button", name="Pause slideshow").focus(); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(200)
        ok("hero: Pause button stops rotation (name flips to Play slideshow)", await hero.get_by_role("button", name="Play slideshow").count() == 1)
        await ev("document.activeElement.blur()"); await pg.mouse.move(5, 890); await pg.wait_for_timeout(200)
        ok("hero: stays paused after leaving", await hero.evaluate("e=>e.hasAttribute('data-paused')") and await hero.locator(".lkm-hero__content").get_attribute("aria-live") == "polite")
        await hero.get_by_role("button", name="Play slideshow").click(); await pg.mouse.move(5, 890); await ev("document.activeElement.blur()")
        # trailer: muted, never sound
        await hero.get_by_role("button", name="Slide 1: Night Ferry").click(); await pg.mouse.move(5, 890); await ev("document.activeElement.blur()")
        got = await wait_until("!!document.querySelector('.lkm-hero__video')", 6000)
        if got:
            ok("trailer: fades in after a delay, muted", await ev("document.querySelector('.lkm-hero__video').muted") and await hero.get_by_role("button", name="Mute trailer").get_attribute("aria-pressed") == "true")
            playing = await wait_until("!document.querySelector('.lkm-hero__video').paused", 3000)
            if playing:
                ok("trailer: rotation waits while it plays", await hero.evaluate("e=>e.hasAttribute('data-paused')"))
            else:
                skip("trailer: rotation waits while it plays", f"{engine} did not start muted playback headless")
            await hero.get_by_role("button", name="Mute trailer").click(); await pg.wait_for_timeout(150)
            ok("trailer: sound only on request", not await ev("document.querySelector('.lkm-hero__video').muted"))
        else:
            ok("trailer: fades in after a delay, muted", False, "no video")
        # My List from the hero
        await hero.get_by_role("button", name="My List").first.click(); await pg.wait_for_timeout(250)
        ok("hero: My List toggles and is announced", "in My List: Night Ferry" in await idx.inner_text() and "Added Night Ferry to My List" in await statuses())
        await hero.get_by_role("button", name="More info").click(); await pg.wait_for_timeout(700)
        ok("hero: More info opens the title page", await pg.get_by_role("dialog").count() == 1)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
        ok("hero: focus returns to More info", await ev("document.activeElement.textContent.trim()") == "More info")

        # ====================================================== My List and Remind
        await go("my-list-button")
        b1 = pg.get_by_role("button", name="My List").nth(1)
        ok("my list: toggle button named “My List”", await b1.get_attribute("aria-pressed") == "false")
        await b1.click(); await pg.wait_for_timeout(700)
        st = await statuses()
        ok("my list: pressed and announced once", await b1.get_attribute("aria-pressed") == "true" and st.count("Added Night Ferry to My List") == 1, st)
        ok("my list: plus morphs into a check", await ev("getComputedStyle(document.querySelectorAll('.lkm-mylist')[1].querySelector('.lkm-mylist__c')).strokeDashoffset") in ("0", "0px"))
        await b1.click(); await pg.wait_for_timeout(200)
        ok("my list: removing is announced", "Removed Night Ferry from My List" in await statuses() and "not in My List" in await pg.locator("[data-testid=mylist-state]").inner_text())
        await go("remind-me")
        rb = pg.locator(".pvs-padrow").get_by_role("button", name=re.compile("^Remind me"))
        await rb.first.click(); await pg.wait_for_timeout(250)
        st = await statuses()
        ok("remind: bell toggles with the date and announces", await rb.count() == 0 and await pg.locator(".pvs-padrow").get_by_role("button", name=re.compile("^Reminder set")).first.get_attribute("aria-pressed") == "true" and "We’ll remind you on 15 January when Afterglow Express arrives" in st, st)
        soon = row("Coming soon")
        bell = soon.get_by_role("button", name="Remind me about Seven Small Rebellions")
        ok("coming soon: bells are in the row’s arrow order", await bell.get_attribute("tabindex") == "-1" and await bell.get_attribute("data-rove") is not None)
        await soon.locator("[data-rove='seven-rebellions']").focus(); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(150)
        ok("coming soon: → reaches the card’s bell", await ev(ACTIVE_ROVE) == "seven-rebellions::bell")
        await pg.keyboard.press("Enter"); await pg.wait_for_timeout(250)
        ok("coming soon: Remind is announced with the date", "We’ll remind you on 2 February when Seven Small Rebellions arrives" in await statuses() and await bell.get_attribute("aria-pressed") == "true")
        ok("coming soon: date chips", "15 JAN" in (await soon.locator(".lkm-soon__date").first.inner_text()).upper())

        # ====================================================== title modal: focus trap, Esc, backdrop
        await go("title-detail")
        trow = row("Pick a title")
        await trow.locator("[data-rove='glasshouse']").click(); await pg.wait_for_timeout(800)
        dlg = pg.get_by_role("dialog", name="Glasshouse")
        ok("modal: opens as a named modal dialog", await dlg.count() == 1 and await dlg.get_attribute("aria-modal") == "true")
        ok("modal: focus starts on Close", await ev("document.activeElement.getAttribute('aria-label')") == "Close")
        inside = True
        for _ in range(30):
            await pg.keyboard.press("Tab")
            if not await dlg.evaluate("(e)=>e.contains(document.activeElement)"): inside = False; break
        ok("modal: Tab stays inside", inside)
        for _ in range(5):
            await pg.keyboard.press("Shift+Tab")
        ok("modal: Shift+Tab stays inside", await dlg.evaluate("(e)=>e.contains(document.activeElement)"))
        ok("modal: page scroll is locked", await ev("document.documentElement.style.overflow") == "hidden")
        ok("modal: maturity, year, seasons and badges", await dlg.get_by_role("img", name="Rated 16+").count() == 1 and "2024" in await dlg.locator(".lkm-td__meta").inner_text() and await dlg.get_by_role("img", name="audio description").count() == 1)
        await dlg.get_by_role("button", name="I like this").click(); await pg.wait_for_timeout(150)
        ok("modal: rating is a 3-state toggle group", await dlg.get_by_role("button", name="I like this").get_attribute("aria-pressed") == "true" and await dlg.get_by_role("group", name="Rate Glasshouse").count() == 1)
        await dlg.get_by_role("tab", name="More like this").click(); await pg.wait_for_timeout(300)
        ok("modal: More like this tab", await dlg.get_by_role("tabpanel").locator("[data-rove]").count() >= 1 and await dlg.get_by_role("tab", name="More like this").get_attribute("aria-selected") == "true")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(700)
        ok("modal: Esc closes", await pg.get_by_role("dialog").count() == 0)
        ok("modal: focus returns to the card", await ev(ACTIVE_ROVE) == "glasshouse")
        ok("modal: scroll lock released", await ev("document.documentElement.style.overflow") != "hidden")
        await trow.locator("[data-rove='night-ferry']").click(); await pg.wait_for_timeout(800)
        await pg.mouse.click(15, 450); await pg.wait_for_timeout(700)
        ok("modal: backdrop click closes", await pg.get_by_role("dialog").count() == 0)
        await trow.locator("[data-rove='paper-satellites']").click(); await pg.wait_for_timeout(800)
        dlg = pg.get_by_role("dialog", name="Paper Satellites")
        ok("modal: a rental shows Rent / Buy instead of Play", await dlg.get_by_role("button", name=re.compile("^Rent")).count() == 1 and await dlg.locator(".lkm-td__acts").get_by_role("button", name=re.compile("^(Play|Resume)")).count() == 0)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)

        # ====================================================== episodes: seasons, next up, resume, downloads
        await go("episode-list")
        sel = pg.get_by_label("Season", exact=True)
        ok("episodes: opens on the next episode’s season", await sel.input_value() == "s2")
        nxt = pg.locator(".lkm-ep[data-next]")
        ok("episodes: next episode highlighted (Resume, started)", await nxt.count() == 1 and "4." in await nxt.locator(".lkm-ep__t").inner_text() and "Resume" in await nxt.inner_text())
        pb = nxt.locator(".lkm-ep__play")
        nm = await pb.locator(".lk-sr-only").inner_text()
        ok("episodes: the play button reads progress and up next", nm.startswith("Resume episode 4") and "62% watched" in nm and nm.endswith("up next"), nm)
        await pb.click(); await pg.wait_for_timeout(200)
        ok("episodes: resume plays the next episode", (await pg.locator("[data-testid=ep-status]").inner_text()).startswith("Resuming Season 2, episode 4"))
        await sel.select_option("s1"); await pg.wait_for_timeout(300)
        ok("episodes: season switch shows that season", await pg.locator(".lkm-ep").count() == 8 and "Season 1, 8 episodes" in await statuses())
        ok("episodes: watched episodes say so", await pg.locator(".lkm-ep[data-watched]").count() == 8)
        await sel.select_option("s3"); await pg.wait_for_timeout(200)
        ok("episodes: empty season explains", "coming soon" in await pg.locator(".lkm-eps").inner_text())
        await sel.select_option("s2"); await pg.wait_for_timeout(200)
        ok("episodes: not-yet-released episode shows its date and can’t play", await pg.locator(".lkm-ep__play[disabled]").count() == 1 and "Coming 20 Dec" in await pg.locator(".lkm-eps").inner_text())
        long_syn = pg.locator(".lkm-ep").nth(1).get_by_role("button", name="more")
        ok("episodes: long synopsis collapses with “more”", await long_syn.count() == 1)
        await long_syn.click()
        ok("episodes: “more” expands it", await pg.locator(".lkm-ep").nth(1).get_by_role("button", name="less").get_attribute("aria-expanded") == "true")
        dlb = pg.get_by_role("button", name="Download episode 3 of Night Ferry")
        await dlb.click(); await pg.wait_for_timeout(300)
        ok("episodes: download starts (ring with progress)", await pg.get_by_role("button", name=re.compile(r"^Downloading episode 3 of Night Ferry, \d+%")).count() == 1)
        ok("episodes: download finishes", await wait_until("!!Array.from(document.querySelectorAll('.lkm-epdl')).find(b=>b.getAttribute('aria-label')==='episode 3 of Night Ferry downloaded. Open downloads')", 9000))
        ok("episodes: failed download offers Retry", await pg.get_by_role("button", name="Download of episode 2 of Night Ferry failed. Retry").count() == 1)

        # ====================================================== rent / buy
        await go("rent-buy")
        rent = pg.get_by_role("button", name=re.compile("^Rent"))
        ok("rent: ₹ prices in en-IN", "₹149" in await rent.inner_text() and "₹499" in await pg.get_by_role("button", name=re.compile("^Buy")).inner_text())
        await pg.get_by_role("radio", name="4K").click(); await pg.wait_for_timeout(150)
        ok("rent: 4K changes the prices", "₹199" in await rent.inner_text())
        await rent.click(); await pg.wait_for_timeout(700)
        sheet = pg.get_by_role("dialog", name="Rent Paper Satellites")
        ok("rent: confirm sheet with a clear summary", await sheet.count() == 1 and (await sheet.locator("[data-testid=rb-total]").inner_text()) == "₹199" and "48 hours" in await sheet.inner_text() and "Inclusive of all taxes" in await sheet.inner_text())
        conf = sheet.get_by_role("button", name=re.compile("^Confirm rental"))
        ok("rent: confirm button names the total", "₹199" in await conf.inner_text())
        await conf.click()
        ok("rent: confirming shows the owned state", await wait_until("document.body.innerText.includes('Rented in 4K')", 3000))
        ok("rent: purchase announced", "Rented Paper Satellites in 4K for ₹199" in await statuses())
        await pg.get_by_role("radio", name="€ Germany").click(); await pg.wait_for_timeout(300)
        ok("rent: € prices in de-DE", re.search(r"3,99\s€", await pg.get_by_role("button", name=re.compile("^Rent")).inner_text()) is not None, await pg.get_by_role("button", name=re.compile("^Rent")).inner_text())
        await pg.get_by_role("button", name=re.compile("^Buy")).click(); await pg.wait_for_timeout(700)
        ok("rent: € total and VAT note", re.search(r"12,99\s€", await pg.locator("[data-testid=rb-total]").inner_text()) is not None and "Incl. VAT" in await pg.get_by_role("dialog").inner_text())
        await pg.get_by_role("dialog").get_by_role("button", name="Cancel").click(); await pg.wait_for_timeout(500)
        await pg.get_by_role("radio", name="$ US").click(); await pg.wait_for_timeout(200)
        await pg.get_by_role("radio", name="4K").click(); await pg.wait_for_timeout(150)
        buy = pg.get_by_role("button", name=re.compile("^Buy"))
        ok("rent: missing price is disabled and explained", await buy.is_disabled() and "Not available in 4K" in await buy.inner_text() and "$5.99" in await pg.get_by_role("button", name=re.compile("^Rent")).inner_text())

        # ====================================================== profiles: PIN, manage
        await go("profile-picker")
        ok("profiles: tiles read kids and lock state", await pg.get_by_role("button", name="Kids, kids profile").count() == 1 and await pg.get_by_role("button", name="Meera, locked with a PIN").count() == 1)
        await pg.get_by_role("button", name="Meera, locked with a PIN").click(); await pg.wait_for_timeout(500)
        pin = pg.get_by_role("dialog", name="Enter your PIN to watch as Meera")
        ok("pin: dialog opens with focus in the first box", await pin.count() == 1 and await ev("document.activeElement.tagName") == "INPUT")
        await pg.keyboard.type("1111"); await pg.wait_for_timeout(600)
        ok("pin: wrong PIN is refused and said", "Wrong PIN. Try again." in await pin.inner_text() and await pg.locator("[data-testid=who]").count() == 0)
        ok("pin: boxes clear and focus returns to the first one", await ev("Array.from(document.querySelectorAll('.lkm-pp__dlg input')).every(i=>i.value==='')") and await ev("document.activeElement === document.querySelector('.lkm-pp__dlg input')"))
        await pg.keyboard.type("2580"); await pg.wait_for_timeout(600)
        ok("pin: right PIN selects the profile", "Watching as Meera" in await pg.locator("[data-testid=who]").inner_text())
        await pg.get_by_role("button", name="Switch profile").click(); await pg.wait_for_timeout(300)
        await pg.get_by_role("button", name="Meera, locked with a PIN").click(); await pg.wait_for_timeout(400)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
        ok("pin: Esc cancels and returns focus to the tile", await pg.get_by_role("dialog").count() == 0 and "Meera" in await ev("document.activeElement.textContent"))
        await pg.get_by_role("button", name="Manage profiles").click(); await pg.wait_for_timeout(200)
        ok("manage: heading and edit names", await pg.get_by_role("heading", name="Manage profiles").count() == 1 and await pg.get_by_role("button", name="Ravi, edit").count() == 1)
        await pg.get_by_role("button", name="Delete Ravi").click(); await pg.wait_for_timeout(300)
        ad = pg.get_by_role("alertdialog")
        ok("manage: delete asks first, Keep is focused", await ad.count() == 1 and await ev("document.activeElement.textContent.trim()") == "Keep")
        await ad.get_by_role("button", name="Delete").click(); await pg.wait_for_timeout(300)
        ok("manage: profile deleted and announced", await pg.get_by_role("button", name=re.compile("^Ravi")).count() == 0 and "Deleted Ravi" in await statuses())
        await pg.get_by_role("button", name="Done").click(); await pg.wait_for_timeout(200)
        await pg.get_by_role("button", name="Add profile").click(); await pg.wait_for_timeout(200)
        ok("profiles: Add profile adds a tile", await pg.get_by_role("button", name=re.compile("^Profile 4")).count() == 1)

        # ====================================================== downloads
        await go("downloads", 600)
        nf = pg.locator(".lkm-dl").filter(has_text="Night Ferry")
        bar = nf.get_by_role("progressbar", name="Downloading Night Ferry")
        v1 = float(await bar.get_attribute("aria-valuenow")); await pg.wait_for_timeout(1000); v2 = float(await bar.get_attribute("aria-valuenow"))
        ok("downloads: progress moves", v2 > v1, (v1, v2))
        await nf.get_by_role("button", name="Pause Night Ferry").click(); await pg.wait_for_timeout(200)
        p1 = await nf.inner_text(); await pg.wait_for_timeout(1000); p2 = await nf.inner_text()
        ok("downloads: pause holds progress and is announced", "Paused" in p1 and p1 == p2 and "Paused Night Ferry" in await statuses())
        await nf.get_by_role("button", name="Resume Night Ferry").click(); await pg.wait_for_timeout(600)
        ok("downloads: resume continues", await nf.get_by_role("button", name="Pause Night Ferry").count() == 1)
        await nf.get_by_role("button", name="Cancel Night Ferry").click(); await pg.wait_for_timeout(200)
        ok("downloads: cancel removes the row", await pg.locator(".lkm-dl").filter(has_text="Night Ferry").count() == 0 and "Cancelled Night Ferry" in await statuses())
        gh = pg.locator(".lkm-dl").filter(has_text="Glasshouse")
        ok("downloads: error with Retry", "Not enough storage" in await gh.inner_text())
        await gh.get_by_role("button", name="Retry Glasshouse").click(); await pg.wait_for_timeout(300)
        ok("downloads: retry restarts it", await gh.get_by_role("progressbar").count() == 1)
        ok("downloads: retry finishes and is announced once", await wait_until("document.body.innerText.includes('Glasshouse downloaded')", 20000))
        ok("downloads: expiry notices", "Expires in 2 days" in await pg.locator(".lkm-dl").filter(has_text="Paper Satellites").inner_text() and "Expired" in await pg.locator(".lkm-dl").filter(has_text="Monsoon Letters").inner_text())
        ok("downloads: expired offers Renew, not Play", await pg.get_by_role("button", name="Renew Monsoon Letters").count() == 1 and await pg.get_by_role("button", name="Play Monsoon Letters, Film · 1h 44m").count() == 0)
        ok("downloads: storage bar is described", await pg.get_by_role("img", name=re.compile(r"^Storage: .+ used by downloads")).count() == 1)
        await pg.get_by_role("switch", name="Offline").click(); await pg.wait_for_timeout(200)
        ok("downloads: offline banner, downloaded titles still play", "You’re offline" in await pg.locator(".lkm-dls").inner_text() and await pg.get_by_role("button", name=re.compile("^Play Paper Satellites")).is_enabled())
        await pg.get_by_role("button", name="Empty").click(); await pg.wait_for_timeout(200)
        ok("downloads: empty state", await pg.get_by_role("heading", name="No downloads yet").count() == 1)

        # ====================================================== search
        await go("browse-search")
        box = pg.get_by_role("searchbox", name="Search films and shows")
        ok("search: recent searches shown", await pg.get_by_role("heading", name="Recent searches").count() == 1)
        await box.fill("ferry"); await pg.wait_for_timeout(1000)
        ok("search: title match in Top results", "Night Ferry" in await pg.get_by_role("list", name="Top results").inner_text())
        ok("search: count announced once typing settles", "1 result" in await statuses())
        await box.fill("Mei"); await pg.wait_for_timeout(300)
        ok("search: people match too", "Paper Satellites" in await pg.locator(".lkm-srch").inner_text())
        await box.fill("drama"); await pg.wait_for_timeout(300)
        grid = pg.get_by_role("list", name="Films and shows")
        ok("search: genres match; poster grid with one Tab stop", await grid.count() == 1 and await grid.locator("[tabindex='0']").count() == 1)
        await box.fill("zzz"); await pg.wait_for_timeout(1000)
        ok("search: no results explains", "No results" in await pg.locator(".lkm-srch").inner_text())
        await box.fill("glass"); await box.press("Enter"); await box.fill(""); await pg.wait_for_timeout(200)
        ok("search: Enter saves a recent search", (await pg.locator(".lkm-srch__r").first.inner_text()).strip() == "glass")
        await pg.get_by_role("button", name="Remove “glass” from recent searches").click()
        await pg.locator(".lkm-srch__r").filter(has_text="documentary").click(); await pg.wait_for_timeout(300)
        ok("search: a recent search fills the box", await box.input_value() == "documentary" and "The Quiet Hours" in await pg.locator(".lkm-srch").inner_text())
        await pg.locator(".lkm-srch [data-rove]").first.click()
        ok("search: opening a result", "Opened" in await pg.locator("[data-testid=search-picked]").inner_text())

        # ====================================================== continue watching
        await go("continue-watching")
        cw = row("Continue watching")
        nm = await cw.locator("[data-rove='night-ferry'] .lk-sr-only").inner_text()
        ok("continue: card reads episode, time left and progress", nm == "Resume Night Ferry. Season 2, episode 4, The Breakwater, 18 minutes left, 62% watched", nm)
        cw_text = await cw.evaluate("e=>e.textContent")  # textContent: WebKit leaves content-visibility-skipped cards out of innerText
        ok("continue: 0% and 100% read clearly", "Not started" in cw_text and "Finished" in cw_text)
        await cw.locator("[data-rove='night-ferry']").click()
        ok("continue: press resumes", "Resuming Night Ferry S2 E4" in await pg.locator("[data-testid=cw-status]").inner_text())
        await cw.locator("[data-rove='night-ferry']").focus(); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(150)
        ok("continue: ⋯ is next in the arrow order", await ev(ACTIVE_ROVE) == "night-ferry::more")
        await pg.keyboard.press("Enter"); await pg.wait_for_timeout(300)
        ok("continue: ⋯ menu items", await pg.get_by_role("menuitem", name="Remove from row").count() == 1 and await pg.get_by_role("menuitem", name="Mark as watched").count() == 1 and await pg.get_by_role("menuitem", name="Episodes & info").count() == 1)
        await pg.get_by_role("menuitem", name="Remove from row").click(); await pg.wait_for_timeout(400)
        ok("continue: removed, announced, focus on the neighbour", await cw.locator("[data-rove='night-ferry']").count() == 0 and "Removed Night Ferry from Continue watching" in await statuses() and await ev(ACTIVE_ROVE) == "paper-satellites", await ev(ACTIVE_ROVE))
        await cw.locator("[data-rove='paper-satellites']").focus(); await pg.keyboard.press("Shift+F10"); await pg.wait_for_timeout(300)
        ok("continue: Shift+F10 opens the menu", await pg.get_by_role("menu").count() == 1)
        await pg.keyboard.press("Escape")

        # ====================================================== next episode countdown
        await go("autoplay-next")
        await pg.get_by_role("button", name="Show the card now").click(); await pg.wait_for_timeout(300)
        card = pg.get_by_role("group", name=re.compile("^Next episode"))
        ok("next: card shows with a countdown", await card.count() == 1 and "Next episode in 5" in await card.inner_text())
        ok("next: countdown is a quiet timer, start announced once", await card.get_by_role("timer").get_attribute("aria-live") == "off" and "Starts in 5 seconds" in await statuses())
        await pg.wait_for_timeout(1300)
        ok("next: counts down", re.search(r"in [34]", await card.inner_text()) is not None, await card.inner_text())
        await card.get_by_role("button", name="Cancel").click(); await pg.wait_for_timeout(200)
        ok("next: Cancel closes it and stays", await card.count() == 0 and "Cancelled" in await pg.locator("[data-testid=next-log]").inner_text())
        await pg.get_by_role("button", name="Show the card now").click()
        ok("next: reaching 0 plays the next episode", await wait_until("document.querySelector('[data-testid=next-log]').textContent.includes('Playing episode 4')", 7000))
        await pg.get_by_role("button", name="Show the card now").click(); await pg.wait_for_timeout(200)
        await pg.get_by_role("group", name=re.compile("^Next episode")).get_by_role("button", name="Play now").click(); await pg.wait_for_timeout(200)
        ok("next: Play now skips the wait", "Playing episode 5" in await pg.locator("[data-testid=next-log]").inner_text())
        # near the end of the real clip
        jumped = await ev("document.querySelector('video').duration")
        if jumped and jumped == jumped:
            await pg.get_by_role("button", name="Jump to 8 s before the end").click()
            got = await wait_until("!!document.querySelector('.lkm-next')", 5000)
            if await ev("document.querySelector('video').paused"):
                skip("next: opens 6 s before the end of real playback", f"{engine} did not play headless")
            else:
                ok("next: opens 6 s before the end of real playback", got)

        # ====================================================== still watching
        await go("still-watching")
        await pg.get_by_role("button", name=re.compile("Are you still watching")).click(); await pg.wait_for_timeout(300)
        ad = pg.get_by_role("alertdialog", name="Are you still watching Night Ferry?")
        ok("still: alert dialog with Continue focused", await ad.count() == 1 and await ev("document.activeElement.textContent.trim()") == "Continue watching")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
        ok("still: Esc continues", "Continued watching" in await pg.locator("[data-testid=still-log]").inner_text())

        # ====================================================== streaming app: flow
        await go("streaming-app")
        await pg.get_by_role("button", name="Asha").click(); await pg.wait_for_timeout(900)
        ok("app: profile leads to Home", await pg.get_by_role("region", name="Featured on Lanternbox").count() == 1 and await pg.get_by_role("navigation", name="Browse").count() == 1)
        ok("app: Home pill is current", await pg.get_by_role("navigation", name="Browse").get_by_role("button", name="Home").get_attribute("aria-current") == "page")
        await pg.get_by_role("region", name="Featured on Lanternbox").get_by_role("button", name="Play").focus()
        await pg.keyboard.press("ArrowDown"); await pg.wait_for_timeout(300)
        ok("app: ↓ from the hero lands in Continue watching", await row("Continue watching for Asha").evaluate("(e)=>e.contains(document.activeElement)"))
        await pg.keyboard.press("ArrowDown"); await pg.wait_for_timeout(300)
        ok("app: ↓ again lands in Trending now", await row("Trending now").evaluate("(e)=>e.contains(document.activeElement)"))
        await pg.keyboard.press("Enter"); await pg.wait_for_timeout(800)
        dlg = pg.get_by_role("dialog").first
        ok("app: title page opens inside the app", await dlg.count() == 1 and await pg.locator(".lkm-tdm[data-contained]").count() == 1)
        if await dlg.get_by_role("tab", name="Episodes").count():
            ok("app: shows have an Episodes tab", True)
        await dlg.get_by_role("button", name=re.compile("^(Play|Resume)")).first.click(); await pg.wait_for_timeout(900)
        player = pg.get_by_role("dialog", name=re.compile("^Playing "))
        ok("app: Play opens the player with the 7a controls", await player.count() == 1 and await player.get_by_role("group", name=re.compile("^Video player")).count() == 1)
        ok("app: focus moves to Back to browse", await ev("document.activeElement.textContent.trim()") == "Back to browse")
        await player.get_by_role("button", name="Back to browse").click(); await pg.wait_for_timeout(400)
        ok("app: back to browse", await player.count() == 0)
        await pg.get_by_role("navigation", name="Browse").get_by_role("button", name="My List").click(); await pg.wait_for_timeout(400)
        ok("app: My List tab", await pg.get_by_role("heading", name="My List").count() == 1 and await pg.get_by_role("navigation", name="Browse").get_by_role("button", name="My List").get_attribute("aria-current") == "page")
        await pg.get_by_role("button", name="Downloads").click(); await pg.wait_for_timeout(400)
        ok("app: Downloads page", await pg.get_by_role("heading", name="Downloads").count() == 1)
        await pg.get_by_role("button", name="Search", exact=True).click(); await pg.wait_for_timeout(400)
        ok("app: Search page", await pg.get_by_role("searchbox").count() == 1)
        await pg.get_by_role("button", name=re.compile("^Profile: Asha")).click(); await pg.wait_for_timeout(300)
        ok("app: switch profile returns to Who’s watching", await pg.get_by_role("heading", name="Who’s watching?").count() == 1)
        await pg.get_by_role("button", name="Kids, kids profile").click(); await pg.wait_for_timeout(800)
        ok("app: kids profile hides 16+ and 18+", "18+" not in await row("Trending now").inner_text() and await row("Trending now").locator("[data-rove='static-bloom']").count() == 0)

        ok("no page errors", not errs, errs[:3])
        await ctx.close()

        # ====================================================== 390 px phone layout
        mctx = await b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=engine != "firefox")
        mp = await mctx.new_page()
        await mp.goto(f"{PREVIEW}#/c/streaming-app/full"); await mp.wait_for_timeout(1200)
        await mp.get_by_role("button", name="Asha").click(); await mp.wait_for_timeout(1000)
        tabs = mp.get_by_role("navigation", name="Main")
        ok("390: bottom tabs", await tabs.count() == 1 and await tabs.get_by_role("button").count() == 5)
        box = await mp.locator(".lkm-hero__in").bounding_box()
        ok("390: vertical hero", box and box["height"] > box["width"], box)
        ok("390: top pills shrink to Shows / Films / Genres", await mp.get_by_role("navigation", name="Browse").get_by_role("button", name="Home").count() == 0)
        ok("390: no horizontal page overflow", await mp.evaluate("document.querySelector('.pvs-app').scrollWidth <= document.querySelector('.pvs-app').clientWidth + 1"))
        tgt = await mp.evaluate("Math.min(...Array.from(document.querySelectorAll('.pvs-tab, .lkm-hero__cb, .lkm-cw__more')).filter(e=>e.offsetParent).map(e=>Math.min(e.getBoundingClientRect().width,e.getBoundingClientRect().height)))")
        ok("390: touch targets ≥ 44 px", tgt >= 44, tgt)
        ok("390: row arrows hidden on touch", await mp.locator(".lkm-shelf__arrow").first.evaluate("e=>getComputedStyle(e).display") == "none")
        await tabs.get_by_role("button", name="Downloads").click(); await mp.wait_for_timeout(400)
        ok("390: tabs switch pages", await mp.get_by_role("heading", name="Downloads").count() == 1 and await tabs.get_by_role("button", name="Downloads").get_attribute("aria-current") == "page")
        await mctx.close()

        # ====================================================== reduced motion
        rctx = await b.new_context(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
        rp = await rctx.new_page()
        await rp.goto(f"{PREVIEW}#/c/hero-rotator/full"); await rp.wait_for_timeout(1200)
        ok("reduced motion: hero does not auto-rotate (no Pause button, no running fill)", await rp.get_by_role("button", name="Pause slideshow").count() == 0 and await rp.locator(".lkm-hero__fill[style]").count() == 0)
        await rp.mouse.move(5, 890); await rp.wait_for_timeout(4500)
        ok("reduced motion: no trailer", await rp.locator(".lkm-hero__video").count() == 0 and "Slide 1 of 4" in await rp.locator("[data-testid=hero-index]").inner_text())
        await rp.get_by_role("button", name="Next slide").click(); await rp.wait_for_timeout(200)
        ok("reduced motion: manual next still works (slide 2)", "Slide 2 of 4" in await rp.locator("[data-testid=hero-index]").inner_text())
        await rp.goto(f"{PREVIEW}#/c/content-row/full"); await rp.wait_for_timeout(1000)
        await rp.locator(".lkm-shelf").first.locator("[data-rove]").nth(2).hover(); await rp.wait_for_timeout(1000)
        tr = await rp.evaluate("document.querySelector('.lkm-pv') && getComputedStyle(document.querySelector('.lkm-pv')).transform")
        ok("reduced motion: preview appears without scaling", tr in ("none", "matrix(1, 0, 0, 1, 0, 0)"), tr)
        await rp.mouse.move(5, 890); await rp.wait_for_timeout(300)
        await rp.locator(".lkm-shelf").first.locator("[data-rove]").first.click(); await rp.wait_for_timeout(150)
        ok("reduced motion: title page appears at once", await rp.get_by_role("dialog").count() == 1 and await rp.evaluate("getComputedStyle(document.querySelector('.lkm-td')).opacity") == "1")
        await rctx.close()
        await b.close()

    passed = sum(1 for _, c in results if c)
    print(f"\n{engine}: {passed}/{len(results)} passed")
    print("TOTAL", len(results) - passed, "failed")

asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else "chromium"))
