"""Batch 7a: media (music and video playback) on real <audio>/<video> elements with generated media.
Music app (play/pause, next/previous, shuffle, repeat, auto-advance, scrubber keys and drag, lyrics follow and
tap-to-seek, queue reorder/remove/clear, Play Next, outputs, Media Session), scrubber (RTL, live), queue page
(keyboard and pointer), sleep timer (15 s preset: fade and pause), video (play, shortcuts, auto-hide, captions
and speed menus, double-tap, error + retry), "Tap to play" when autoplay is refused, reduced motion, RTL.
Usage: python3 media_7a.py chromium|webkit|firefox"""
import sys, asyncio, re
from _env import PREVIEW, chromium_kw
from playwright.async_api import async_playwright

results = []
def ok(name, cond, extra=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra and not cond else ""))
def skip(name, why):
    print(f"SKIP {name}  ({why})")

AUDIO = "document.querySelector('audio')"
VIDEO = "document.querySelector('video')"

async def run(engine):
    async with async_playwright() as p:
        # Chromium: allow script-started playback for the main run (the refused path runs separately below).
        kw = chromium_kw(args=["--autoplay-policy=no-user-gesture-required"]) if engine == "chromium" else {}
        b = await getattr(p, engine).launch(**kw)
        ctx = await b.new_context(viewport={"width": 1280, "height": 1000})
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and errs.append(m.text))

        async def go(cid, wait=1400):
            await pg.goto("about:blank")
            await pg.goto(f"{PREVIEW}#/c/{cid}/full"); await pg.wait_for_timeout(wait)
        ev = pg.evaluate
        at = lambda: ev(f"{AUDIO}.currentTime")
        paused = lambda: ev(f"{AUDIO}.paused")
        async def wait_until(js, ms=4000, step=100):
            for _ in range(ms // step):
                if await ev(js): return True
                await pg.wait_for_timeout(step)
            return False

        # ====================================================== music app
        await go("music-app", 1800)
        ok("music: generated audio is ready (album rows rendered)", await wait_until("!!document.querySelector('.lkm-tracks .lkm-row__main')", 8000))
        await pg.get_by_role("button", name=re.compile(r"^Harbour Lights at Four, Mira Vale, \d")).click()
        ok("music: tapping a row plays it", await wait_until(f"!{AUDIO}.paused && {AUDIO}.currentTime > 0.3"), await at())
        dur = await ev(f"{AUDIO}.duration")
        ok("music: real WAV of the rendered length", abs(dur - 42) < 0.2, dur)
        t1 = await at(); await pg.wait_for_timeout(700); t2 = await at()
        ok("music: currentTime advances while playing", t2 - t1 > 0.4, (t1, t2))
        mini = pg.locator(".lkm-mini")
        ok("music: mini player shows the track", "Harbour Lights at Four" in await mini.inner_text())
        ok("music: row is current and says now playing", (await pg.locator(".lkm-tracks [aria-current='true'] .lk-sr-only").first.inner_text()) == "Harbour Lights at Four, Mira Vale, 42 seconds, now playing")
        await mini.get_by_role("button", name="Pause", exact=True).click(); await pg.wait_for_timeout(250)
        t1 = await at(); await pg.wait_for_timeout(600); t2 = await at()
        ok("music: pause stops time", await paused() and abs(t2 - t1) < 0.01, (t1, t2))
        ok("music: button name follows state (Play)", await mini.get_by_role("button", name="Play", exact=True).count() == 1)
        await mini.get_by_role("button", name="Play", exact=True).click()
        ok("music: play resumes", await wait_until(f"!{AUDIO}.paused"))
        if await ev("'mediaSession' in navigator && !!navigator.mediaSession.metadata"):
            ok("music: Media Session metadata", await ev("navigator.mediaSession.metadata.title") == "Harbour Lights at Four" and await ev("navigator.mediaSession.metadata.artist") == "Mira Vale")
        else:
            skip("music: Media Session metadata", "no navigator.mediaSession.metadata in this engine")

        # open Now Playing
        await mini.get_by_role("button", name=re.compile("Open player$")).click(); await pg.wait_for_timeout(700)
        np = pg.get_by_role("dialog", name=re.compile("Now Playing"))
        ok("np: opens as a modal dialog", await np.count() == 1 and await np.get_attribute("aria-modal") == "true")
        ok("np: focus starts on Close", await ev("document.activeElement.getAttribute('aria-label')") == "Close player")
        ok("np: mini player is inert while open", await ev("document.querySelector('.lkm-mini').hasAttribute('inert')"))
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(700)
        ok("np: Esc closes", await np.count() == 0)
        ok("np: focus returns to the mini player", "Open player" in (await ev("document.activeElement.textContent") or ""))
        await mini.get_by_role("button", name=re.compile("Open player$")).click(); await pg.wait_for_timeout(700)
        await np.get_by_role("button", name="Next track").click()
        ok("np: Next changes track and keeps playing", await wait_until(f"document.querySelector('.lkm-np__title').textContent.includes('Paper Moons') && !{AUDIO}.paused && {AUDIO}.currentTime > 0.2"))
        ok("np: explicit badge is read", await np.get_by_role("img", name="Explicit").count() == 1)
        await np.get_by_role("button", name="Previous track").click()
        ok("np: Previous (under 3 s) goes back", await wait_until("document.querySelector('.lkm-np__title').textContent.includes('Harbour Lights')"))
        await ev(f"{AUDIO}.currentTime = 10"); await pg.wait_for_timeout(200)
        await np.get_by_role("button", name="Previous track").click(); await pg.wait_for_timeout(300)
        ok("np: Previous after 3 s restarts the song", await at() < 1.5 and "Harbour Lights" in await np.locator(".lkm-np__title").inner_text(), await at())

        # scrubber: keyboard
        await np.get_by_role("button", name="Pause", exact=True).click(); await pg.wait_for_timeout(200)
        await ev(f"{AUDIO}.currentTime = 0"); await pg.wait_for_timeout(200)
        sl = np.get_by_role("slider", name="Playback position")
        await sl.focus()
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(200)
        ok("scrub: → seeks +5 s", abs(await at() - 5) < 0.3, await at())
        ok("scrub: aria-valuetext “0:05 of 0:42”", await sl.get_attribute("aria-valuetext") == "0:05 of 0:42", await sl.get_attribute("aria-valuetext"))
        await pg.keyboard.press("PageUp"); await pg.wait_for_timeout(200)
        ok("scrub: Page Up +30 s", abs(await at() - 35) < 0.3, await at())
        await pg.keyboard.press("PageUp"); await pg.wait_for_timeout(200)
        ok("scrub: clamps at the end", await at() <= dur + 0.01 and await at() > 41)
        await pg.keyboard.press("Home"); await pg.wait_for_timeout(200)
        ok("scrub: Home → 0", await at() < 0.1)
        await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(200)
        ok("scrub: ← at 0 stays at 0", await at() < 0.1)
        # scrubber: drag (Now Playing defers the seek to release)
        box = await np.locator(".lkm-scrub__hit").bounding_box()
        y = box["y"] + box["height"] / 2
        await pg.mouse.move(box["x"] + box["width"] * 0.1, y); await pg.mouse.down()
        for i in range(1, 9):
            await pg.mouse.move(box["x"] + box["width"] * (0.1 + 0.05 * i), y); await pg.wait_for_timeout(30)
        mid = await at()
        tip = await np.locator(".lkm-scrub__tiptime").count()
        await pg.mouse.up(); await pg.wait_for_timeout(250)
        ok("scrub: drag shows a time bubble and doesn’t seek until release", tip == 1 and mid < 5, (tip, mid))
        ok("scrub: release seeks to the thumb (≈50%)", abs(await at() - dur * 0.5) < 1.5, await at())

        # lyrics
        await np.get_by_role("button", name="Lyrics").click(); await pg.wait_for_timeout(500)
        ok("lyrics: panel opens (toggle pressed)", await np.get_by_role("button", name="Lyrics").get_attribute("aria-pressed") == "true" and await np.get_by_role("region", name="Lyrics").count() == 1)
        await ev(f"{AUDIO}.currentTime = 12"); await pg.wait_for_timeout(400)
        cur = np.locator(".lkm-lyrics__line[aria-current='true']")
        ok("lyrics: current line follows the time", (await cur.inner_text()).strip() == "I keep a lantern for the ones returning", await cur.inner_text() if await cur.count() else None)
        await ev(f"{AUDIO}.currentTime = 31"); await pg.wait_for_timeout(400)
        ok("lyrics: …and moves on", (await cur.inner_text()).strip() == "Hold the line, the tide will turn")
        await np.get_by_role("button", name=re.compile(r"^Hold the line, hold the line, at 0:22")).click(); await pg.wait_for_timeout(400)
        ok("lyrics: tapping a line seeks there (and plays)", abs(await at() - 22.4) < 0.8 and not await paused(), await at())
        ok("lyrics: the tapped line becomes current", (await cur.inner_text()).strip() == "Hold the line, hold the line")
        box = await np.locator(".lkm-lyrics__scroll").bounding_box()
        await pg.mouse.move(box["x"] + 50, box["y"] + 50); await pg.mouse.wheel(0, -200); await pg.wait_for_timeout(300)
        ok("lyrics: scrolling by hand pauses following", await np.get_by_role("button", name="Follow along").count() == 1)
        await np.get_by_role("button", name="Follow along").click(); await pg.wait_for_timeout(200)
        ok("lyrics: Follow along resumes", await np.get_by_role("button", name="Follow along").count() == 0)
        await np.get_by_role("button", name="Pause", exact=True).click()

        # queue
        await np.get_by_role("button", name="Queue").click(); await pg.wait_for_timeout(500)
        q = np.get_by_role("list", name="Up Next")
        names = lambda: q.locator(".lkm-q__title").all_inner_texts()
        before = await names()
        ok("queue: Up Next lists the rest of the album", len(before) == 4 and before[0].startswith("Paper Moons"), before)
        await q.get_by_role("button", name=re.compile(r"^Reorder Paper Moons, position 1 of 4")).focus()
        await pg.keyboard.press("ArrowDown"); await pg.wait_for_timeout(350)
        after = await names()
        ok("queue: ↓ on the handle moves the song down", after[1].startswith("Paper Moons") and after[0].startswith("A Very Long"), after)
        ok("queue: focus stays on the moved handle", "Reorder Paper Moons, position 2" in (await ev("document.activeElement.getAttribute('aria-label')") or ""))
        ok("queue: move announced", "Paper Moons moved to position 2 of 4." in await np.locator(".lkm-q [aria-live]").inner_text())
        await pg.keyboard.press("ArrowUp"); await pg.wait_for_timeout(350)
        ok("queue: ↑ moves it back", (await names())[0].startswith("Paper Moons"))
        await q.get_by_role("button", name="Remove Tidewater").click(); await pg.wait_for_timeout(350)
        ok("queue: remove button", len(await names()) == 3 and not any(n.startswith("Tidewater") for n in await names()))
        await np.get_by_role("button", name="Next track").click(); await pg.wait_for_timeout(500)
        ok("queue: Next follows the reordered queue", "Paper Moons" in await np.locator(".lkm-np__title").inner_text())
        await np.get_by_role("button", name=re.compile("^History")).click(); await pg.wait_for_timeout(200)
        ok("queue: history lists what played", await np.get_by_role("list", name="History").locator("li").count() >= 1)
        await np.get_by_role("button", name="Clear").click(); await pg.wait_for_timeout(300)
        ok("queue: Clear empties Up Next", "Nothing up next" in await np.locator(".lkm-q").inner_text())
        ok("np: Next disabled at the end with repeat off", await np.get_by_role("button", name="Next track").is_disabled())

        # repeat + shuffle
        rep = np.locator(".lkm-np__transport button[aria-label^='Repeat']")
        names_seen = [await rep.get_attribute("aria-label")]
        for _ in range(3):
            await rep.click(); await pg.wait_for_timeout(120); names_seen.append(await rep.get_attribute("aria-label"))
        ok("repeat: off → all → one → off", names_seen == ["Repeat: off", "Repeat: all", "Repeat: one", "Repeat: off"], names_seen)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600)
        # reload the album, check shuffle and auto-advance
        await pg.get_by_role("button", name=re.compile(r"^Harbour Lights at Four, Mira Vale, \d")).click()
        await wait_until(f"!{AUDIO}.paused")
        await mini.get_by_role("button", name=re.compile("Open player$")).click(); await pg.wait_for_timeout(700)
        await np.get_by_role("button", name="Shuffle").click(); await pg.wait_for_timeout(300)
        ok("shuffle: toggle pressed", await np.get_by_role("button", name="Shuffle").get_attribute("aria-pressed") == "true")
        if await np.get_by_role("button", name="Queue").get_attribute("aria-pressed") != "true":
            await np.get_by_role("button", name="Queue").click(); await pg.wait_for_timeout(400)
        sh = await names()
        ok("shuffle: current song stays, the rest are all still queued", "Harbour Lights" in await np.locator(".lkm-np__title").inner_text() and sorted(x.split("\n")[0][:10] for x in sh) == sorted(["Paper Moon", "A Very Lon", "Tidewater", "Lanterns, "]), sh)
        await np.get_by_role("button", name="Shuffle").click(); await pg.wait_for_timeout(300)
        ok("shuffle: off restores album order", [x[:10] for x in await names()] == ["Paper Moon", "A Very Lon", "Tidewater", "Lanterns, "], await names())
        await rep.click(); await rep.click(); await pg.wait_for_timeout(150)  # repeat one
        await ev(f"{AUDIO}.currentTime = {dur} - 0.6"); await pg.wait_for_timeout(1500)
        ok("repeat one: restarts the same song", "Harbour Lights" in await np.locator(".lkm-np__title").inner_text() and await at() < 1.5 and not await paused(), await at())
        await rep.click(); await pg.wait_for_timeout(150)  # off
        await ev(f"{AUDIO}.currentTime = {dur} - 0.6"); await pg.wait_for_timeout(1500)
        ok("auto-advance: plays the next song on end", "Paper Moons" in await np.locator(".lkm-np__title").inner_text() and not await paused(), await np.locator(".lkm-np__title").inner_text())
        # sleep-timer button lives in the header
        ok("np: sleep timer button in the header", await np.get_by_role("button", name="Sleep timer").count() == 1)
        # output
        await np.locator(".lkm-np__bottom").get_by_role("button", name=re.compile("^Audio output")).click(); await pg.wait_for_timeout(600)
        sheet = pg.get_by_role("dialog", name="Audio output")
        await sheet.get_by_text("Living Room").click(); await pg.wait_for_timeout(250)
        ok("output: pick a device", await sheet.get_by_role("radio", name=re.compile("Living Room")).is_checked())
        ok("output: per-device volume", await sheet.get_by_role("slider", name="Living Room volume").count() == 1)
        ok("output: unavailable device can’t be picked", await sheet.get_by_role("radio", name=re.compile("Den TV")).is_disabled())
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
        ok("output: button names the device", await np.locator(".lkm-np__bottom").get_by_role("button", name="Audio output: Living Room").count() == 1)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
        # Play Next from a row menu
        await pg.get_by_role("button", name="More for Lanterns, Slowly").click(); await pg.wait_for_timeout(300)
        await pg.get_by_role("menuitem", name="Play Next").click(); await pg.wait_for_timeout(300)
        await mini.get_by_role("button", name=re.compile("Open player$")).click(); await pg.wait_for_timeout(600)
        if await np.get_by_role("button", name="Queue").get_attribute("aria-pressed") != "true":
            await np.get_by_role("button", name="Queue").click(); await pg.wait_for_timeout(400)
        ok("Play Next: lands right after the current song", (await names())[0].startswith("Lanterns, Slowly"), await names())
        await np.get_by_role("button", name="Pause", exact=True).click()
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)

        # ====================================================== scrubber page: RTL, live, seek-while-drag
        await go("scrubber", 1800)
        rtl = pg.get_by_role("slider", name="Playback position, right to left")
        await rtl.focus(); await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(200)
        ok("rtl: ← moves forward on a right-to-left scrubber", abs(await at() - 5) < 0.3, await at())
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(200)
        ok("rtl: → moves back", await at() < 0.3)
        box = await pg.locator("[dir=rtl] .lkm-scrub__hit").bounding_box()
        await pg.mouse.click(box["x"] + box["width"] * 0.75, box["y"] + box["height"] / 2); await pg.wait_for_timeout(250)
        ok("rtl: a click ¾ of the way from the left is ¼ of the way through", abs(await at() - 0.25 * 42) < 1.5, await at())
        main = pg.get_by_role("slider", name="Playback position", exact=True)
        box = await main.bounding_box()
        y = box["y"] + box["height"] / 2
        await pg.mouse.move(box["x"] + box["width"] * 0.1, y); await pg.mouse.down()
        await pg.mouse.move(box["x"] + box["width"] * 0.6, y, steps=6); await pg.wait_for_timeout(100)
        live_mid = await at()
        await pg.mouse.up()
        ok("scrub: default scrubber seeks while dragging", abs(live_mid - 0.6 * 42) < 2, live_mid)
        await pg.get_by_role("button", name="Start live stream").click(); await pg.wait_for_timeout(1500)
        is_live = await ev("document.querySelectorAll('audio')[1].duration === Infinity")
        if is_live:
            ls = pg.get_by_role("slider", name="Live position")
            ok("live: slider says Live and is disabled", await ls.get_attribute("aria-valuetext") == "Live" and await ls.get_attribute("aria-disabled") == "true")
            ok("live: LIVE badge instead of times", await pg.locator(".lkm-scrub[data-live] .lkm-live").count() == 1)
            await pg.get_by_role("button", name="Stop live stream").click()
        else:
            skip("live: LIVE state", f"{engine}: a Web Audio MediaStream on <audio> doesn’t report an infinite duration here")

        # ====================================================== queue page: pointer swipe and drag
        await go("queue", 1800)
        q = pg.get_by_role("list", name="Up Next")
        await pg.get_by_role("button", name="Play “Northbound” next").click(); await pg.wait_for_timeout(200)
        await pg.get_by_role("button", name="Add “Glass Orchard”").click(); await pg.wait_for_timeout(200)
        t = await q.locator(".lkm-q__title").all_inner_texts()
        ok("queue: Play next first, Add to queue after the queued ones", t[0].startswith("Northbound") and t[1].startswith("Glass Orchard") and t[2].startswith("Paper Moons"), t)
        row = q.locator("li").nth(2)
        box = await row.bounding_box()
        y = box["y"] + box["height"] / 2
        await pg.mouse.move(box["x"] + 60, y); await pg.mouse.down()
        await pg.mouse.move(box["x"] + 120, y + 1, steps=3)
        await pg.mouse.move(box["x"] + box["width"] * 0.85, y + 2, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(500)
        t = await q.locator(".lkm-q__title").all_inner_texts()
        ok("queue: swipe past 40% removes the row", not any(x.startswith("Paper Moons") for x in t) and len(t) == 5, t)
        grip = q.locator(".lkm-q__grip").nth(0)
        gb = await grip.bounding_box()
        rb = await q.locator("li").nth(2).bounding_box()
        await pg.mouse.move(gb["x"] + gb["width"] / 2, gb["y"] + gb["height"] / 2); await pg.mouse.down()
        await pg.mouse.move(gb["x"] + gb["width"] / 2, rb["y"] + rb["height"] * 0.7, steps=14); await pg.wait_for_timeout(150)
        await pg.mouse.up(); await pg.wait_for_timeout(500)
        t2 = await q.locator(".lkm-q__title").all_inner_texts()
        ok("queue: drag the handle to reorder", not t2[0].startswith("Northbound") and any(x.startswith("Northbound") for x in t2[1:3]), t2)
        await pg.get_by_role("button", name="Shuffle").click(); await pg.wait_for_timeout(200)
        t3 = await q.locator(".lkm-q__title").all_inner_texts()
        ok("queue: queued songs stay first when shuffling", [x.split("E")[0][:5] for x in t3[:2]] == [x.split("E")[0][:5] for x in t2[:2]] or {t3[0][:5], t3[1][:5]} == {"North", "Glass"}, t3)

        # ====================================================== sleep timer (15 s preset: 10 s fade then pause)
        await go("sleep-timer", 1800)
        await pg.get_by_role("button", name="Play", exact=True).click()
        await wait_until(f"!{AUDIO}.paused")
        await pg.get_by_role("button", name="Sleep timer").click(); await pg.wait_for_timeout(300)
        await pg.get_by_role("button", name="15 seconds").click(); await pg.wait_for_timeout(400)
        btn = pg.locator(".lkm-sleepbtn")
        ok("sleep: button shows a countdown", re.match(r"0:1\d", (await btn.locator(".lkm-sleepbtn__t").inner_text()).strip()) is not None, await btn.inner_text())
        ok("sleep: name says less than a minute", await pg.get_by_role("button", name="Sleep timer: less than a minute left", exact=True).count() == 1)
        ok("sleep: full volume before the fade", await ev(f"{AUDIO}.volume") > 0.99)
        await pg.wait_for_timeout(9000)
        v = await ev(f"{AUDIO}.volume")
        ok("sleep: volume fades in the last 10 s", 0.05 < v < 0.9 and not await paused(), v)
        ok("sleep: pauses at the end", await wait_until(f"{AUDIO}.paused", 8000), await ev(f"{AUDIO}.volume"))
        ok("sleep: full volume restored after", await ev(f"{AUDIO}.volume") > 0.99)
        ok("sleep: ended is announced", "Sleep timer ended. Paused." in " ".join(await pg.locator("[role=status]").all_inner_texts()))
        await pg.get_by_role("button", name="Sleep timer").click(); await pg.wait_for_timeout(300)
        await pg.get_by_role("button", name="30 minutes").click(); await pg.wait_for_timeout(300)
        ok("sleep: 30 minutes preset", await pg.get_by_role("button", name="Sleep timer: 30 minutes left", exact=True).count() == 1)
        await btn.click(); await pg.wait_for_timeout(300)
        await pg.get_by_role("button", name="Turn off timer").click(); await pg.wait_for_timeout(300)
        ok("sleep: cancel", await pg.get_by_role("button", name="Sleep timer", exact=True).count() == 1)
        await btn.click(); await pg.wait_for_timeout(300)
        await pg.get_by_label("Custom").fill("0"); await pg.get_by_role("button", name="Start").click(); await pg.wait_for_timeout(200)
        ok("sleep: custom length is validated", await pg.get_by_role("alert").filter(has_text="Enter 1 to 600 minutes").count() == 1)
        await pg.keyboard.press("Escape")

        # ====================================================== video
        await go("video-controls", 1800)
        vc = pg.get_by_role("group", name=re.compile("^Video player"))
        vt = lambda: ev(f"{VIDEO}.currentTime")
        ok("video: generated clip loaded", await wait_until(f"{VIDEO}.readyState >= 1 && Math.abs({VIDEO}.duration - 20) < 0.5"), await ev(f"{VIDEO}.duration"))
        await vc.get_by_role("button", name="Play", exact=True).click()
        ok("video: plays (time advances)", await wait_until(f"{VIDEO}.currentTime > 0.6"), await vt())
        await vc.get_by_role("button", name="Pause", exact=True).click(); await pg.wait_for_timeout(200)
        a1 = await vt(); await pg.wait_for_timeout(500)
        ok("video: pause stops it", await vt() == a1)
        await vc.focus()
        await pg.keyboard.press("k")
        ok("video: K plays", await wait_until(f"!{VIDEO}.paused"))
        await pg.keyboard.press(" "); await pg.wait_for_timeout(200)
        ok("video: Space pauses (player focused)", await ev(f"{VIDEO}.paused"))
        await ev(f"{VIDEO}.currentTime = 2"); await pg.wait_for_timeout(200)
        await pg.keyboard.press("l"); await pg.wait_for_timeout(200)
        ok("video: L +10 s", abs(await vt() - 12) < 0.3, await vt())
        await pg.keyboard.press("j"); await pg.wait_for_timeout(200)
        ok("video: J −10 s", abs(await vt() - 2) < 0.3, await vt())
        await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(200)
        ok("video: → +5 s", abs(await vt() - 7) < 0.3, await vt())
        await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(200)
        ok("video: ← −5 s", abs(await vt() - 2) < 0.3, await vt())
        await ev(f"{VIDEO}.volume = 0.5"); await pg.wait_for_timeout(100)
        await pg.keyboard.press("ArrowUp"); await pg.wait_for_timeout(150)
        ok("video: ↑ volume up", abs(await ev(f"{VIDEO}.volume") - 0.6) < 0.02, await ev(f"{VIDEO}.volume"))
        await pg.keyboard.press("ArrowDown"); await pg.keyboard.press("ArrowDown"); await pg.wait_for_timeout(150)
        ok("video: ↓ volume down", abs(await ev(f"{VIDEO}.volume") - 0.4) < 0.02, await ev(f"{VIDEO}.volume"))
        await pg.keyboard.press("m"); await pg.wait_for_timeout(150)
        ok("video: M mutes", await ev(f"{VIDEO}.muted") and await vc.get_by_role("button", name="Mute").get_attribute("aria-pressed") == "true")
        await pg.keyboard.press("m"); await pg.wait_for_timeout(150)
        ok("video: M unmutes", not await ev(f"{VIDEO}.muted"))
        await ev(f"{VIDEO}.currentTime = 5.5"); await pg.wait_for_timeout(250)
        await pg.keyboard.press("c"); await pg.wait_for_timeout(400)
        ok("video: C turns captions on (cue drawn above the bar)", "Every evening, the same soft colours." in await vc.locator(".lkm-vc__cues").inner_text() if await vc.locator(".lkm-vc__cues").count() else False)
        ok("video: captions button names the track", await vc.get_by_role("button", name="Captions: English").count() == 1)
        await pg.keyboard.press("c"); await pg.wait_for_timeout(300)
        ok("video: C turns them off", await vc.locator(".lkm-vc__cues").count() == 0 and await vc.get_by_role("button", name="Captions: off").count() == 1)
        # captions menu by keyboard
        await vc.get_by_role("button", name="Captions: off").click(); await pg.wait_for_timeout(250)
        menu = pg.get_by_role("menu", name="Captions")
        ok("captions menu: lists Off + tracks", await menu.get_by_role("menuitemradio").all_inner_texts() == ["Off", "English", "Español"], await menu.get_by_role("menuitemradio").all_inner_texts())
        ok("captions menu: focus on the checked item", (await ev("document.activeElement.textContent")).strip() == "Off")
        await pg.keyboard.press("ArrowDown"); await pg.keyboard.press("ArrowDown"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(350)
        ok("captions menu: pick Español by keyboard", await vc.get_by_role("button", name="Captions: Español").count() == 1 and "Cada tarde" in await vc.locator(".lkm-vc__cues").inner_text())
        ok("captions menu: focus returns to its button", await ev("document.activeElement.getAttribute('aria-label')") == "Captions: Español")
        await vc.get_by_role("button", name="Captions: Español").click(); await pg.wait_for_timeout(250)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
        ok("captions menu: Esc closes", await pg.get_by_role("menu").count() == 0)
        # speed menu
        await vc.get_by_role("button", name=re.compile("^Playback speed")).click(); await pg.wait_for_timeout(250)
        await pg.get_by_role("menuitemradio", name="1.5×").click(); await pg.wait_for_timeout(200)
        ok("speed menu: 1.5×", await ev(f"{VIDEO}.playbackRate") == 1.5 and await vc.get_by_role("button", name="Playback speed: 1.5×").count() == 1)
        await vc.get_by_role("button", name=re.compile("^Playback speed")).click(); await pg.wait_for_timeout(250)
        await pg.get_by_role("menuitemradio", name="Normal").click(); await pg.wait_for_timeout(200)
        # fullscreen / pip: feature-detected
        fs_ok = await ev("!!(document.fullscreenEnabled || document.webkitFullscreenEnabled)")
        if fs_ok:
            await vc.focus(); await pg.keyboard.press("f"); await pg.wait_for_timeout(700)
            entered = await ev("!!(document.fullscreenElement || document.webkitFullscreenElement)")
            if entered:
                ok("video: F enters full screen (the player container)", await ev("(document.fullscreenElement||document.webkitFullscreenElement) === document.querySelector('.pvm-video')") and await vc.get_by_role("button", name="Exit full screen").count() == 1)
                await pg.keyboard.press("f"); await pg.wait_for_timeout(700)
                ok("video: F leaves full screen", not await ev("!!(document.fullscreenElement || document.webkitFullscreenElement)"))
            else:
                skip("video: full screen", f"{engine} headless refused requestFullscreen")
        else:
            skip("video: full screen", "not enabled in this engine")
        has_pip = await ev("!!document.pictureInPictureEnabled")
        ok("video: PiP button only where supported", (await vc.get_by_role("button", name="Picture in picture").count() == 1) == has_pip)
        # auto-hide
        await vc.focus()
        await pg.keyboard.press("k"); await wait_until(f"!{VIDEO}.paused")
        await pg.mouse.move(300, 200); await pg.mouse.move(320, 210)
        ok("auto-hide: controls visible after a pointer move", await vc.get_attribute("data-hidden") is None)
        await pg.wait_for_timeout(3600)
        ok("auto-hide: hidden after 3 s of playback", await vc.get_attribute("data-hidden") == "true", await ev(f"[{VIDEO}.paused, document.activeElement.className, document.activeElement.getAttribute('aria-label'), !!document.fullscreenElement]"))
        await pg.mouse.move(340, 240); await pg.wait_for_timeout(200)
        ok("auto-hide: pointer move brings them back", await vc.get_attribute("data-hidden") is None)
        await pg.wait_for_timeout(3600)
        await pg.keyboard.press("ArrowUp"); await pg.wait_for_timeout(200)
        ok("auto-hide: a key brings them back", await vc.get_attribute("data-hidden") is None)
        await pg.keyboard.press("k"); await pg.wait_for_timeout(3600)
        ok("auto-hide: stays visible while paused", await vc.get_attribute("data-hidden") is None)
        # double-tap on touch (synthetic touch pointer events: same path in every engine)
        await ev(f"{VIDEO}.currentTime = 4"); await pg.wait_for_timeout(200)
        tap = """([fx])=>{const s=document.querySelector('.lkm-vc__surface');const r=s.getBoundingClientRect();
          const o={bubbles:true,pointerType:'touch',isPrimary:true,button:0,pointerId:7,clientX:r.left+r.width*fx,clientY:r.top+r.height/2};
          s.dispatchEvent(new PointerEvent('pointerdown',o)); s.dispatchEvent(new PointerEvent('pointerup',o));}"""
        await ev(tap, [0.85]); await pg.wait_for_timeout(80); await ev(tap, [0.85]); await pg.wait_for_timeout(150)
        ok("double-tap: right side +10 s", abs(await vt() - 14) < 0.4, await vt())
        ok("double-tap: ripple feedback", await pg.locator(".lkm-vc__ripple[data-side=right]").count() == 1)
        await pg.wait_for_timeout(500)
        await ev(tap, [0.1]); await pg.wait_for_timeout(80); await ev(tap, [0.1]); await pg.wait_for_timeout(150)
        ok("double-tap: left side −10 s", abs(await vt() - 4) < 0.4, await vt())
        await pg.wait_for_timeout(500)
        await ev(tap, [0.5]); await pg.wait_for_timeout(450)
        ok("single tap toggles the controls (no seek)", abs(await vt() - 4) < 0.4)
        # RTL: arrows follow the reading direction
        await ev("document.querySelector('.pvm-video').dir='rtl'")
        await vc.focus(); await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(200)
        ok("rtl: ← skips forward in a right-to-left player", abs(await vt() - 9) < 0.4, await vt())
        await ev("document.querySelector('.pvm-video').dir=''")
        # error + retry
        await pg.get_by_role("radio", name="Broken source").click(); await pg.wait_for_timeout(1500)
        alert = pg.locator(".lkm-vc__error")
        ok("video: broken source shows an error with Retry", await alert.count() == 1 and await alert.get_by_role("button", name="Retry").count() == 1, await alert.count())
        await pg.get_by_role("radio", name="Clip").click(); await pg.wait_for_timeout(1200)
        ok("video: a good source clears the error", await pg.locator(".lkm-vc__error").count() == 0)

        # ====================================================== media controller: no re-render per frame
        await go("media-controller", 1800)
        await pg.get_by_role("button", name="Play", exact=True).click(); await wait_until(f"!{AUDIO}.paused")
        await pg.wait_for_timeout(800)
        r1 = await pg.locator("[data-testid=renders]").inner_text(); await pg.wait_for_timeout(1500)
        r2 = await pg.locator("[data-testid=renders]").inner_text()
        t_txt = await pg.locator(".pvm-dl code").inner_text()
        ok("controller: time updates without re-rendering the panel", r1 == r2 and re.match(r"0:0[2-9]", t_txt) is not None, (r1, r2, t_txt))
        await pg.get_by_role("button", name="1.5×").click(); await pg.wait_for_timeout(200)
        ok("controller: rate command", await ev(f"{AUDIO}.playbackRate") == 1.5)
        await pg.get_by_role("button", name="Pause", exact=True).click()

        # ====================================================== output picker page
        await go("output-picker")
        card = pg.locator(".pvm-card")
        await card.get_by_text("Studio Buds").click(); await pg.wait_for_timeout(250)
        ok("output: choosing announces where it plays", "Playing on Studio Buds." in await card.locator("[role=status]").inner_text())
        ok("output: picker is a labelled radio group", await card.get_by_role("radio").count() >= 4)

        ok("no page errors", not errs, errs[:3])
        await ctx.close()

        # ====================================================== reduced motion
        rctx = await b.new_context(viewport={"width": 1280, "height": 1000}, reduced_motion="reduce")
        rp = await rctx.new_page()
        await rp.goto(f"{PREVIEW}#/c/equalizer-bars/full"); await rp.wait_for_timeout(1200)
        anim = await rp.evaluate("getComputedStyle(document.querySelector('.lkm-eq[data-playing] > span')).animationName")
        ok("reduced motion: equalizer bars stand still", anim == "none" and await rp.locator(".lkm-eq[data-still]").count() >= 1, anim)
        await rp.goto(f"{PREVIEW}#/c/now-playing/full"); await rp.wait_for_timeout(1800)
        ok("reduced motion: long titles truncate instead of scrolling", await rp.locator(".lkm-scrolltext[data-moving]").count() == 0)
        await rctx.close()
        await b.close()

        # ====================================================== autoplay refused → "Tap to play"
        kw = chromium_kw(args=["--autoplay-policy=user-gesture-required"]) if engine == "chromium" else {}
        b2 = await getattr(p, engine).launch(**kw)
        async def open_mini(stub):
            pg2 = await b2.new_page()
            if stub:
                # Headless WebKit sometimes allows script-started playback; refuse the first play() the way
                # a browser's autoplay policy does, so the same UI path is covered in every engine.
                await pg2.add_init_script("""(()=>{const real=HTMLMediaElement.prototype.play;let first=true;
                  HTMLMediaElement.prototype.play=function(){if(first){first=false;return Promise.reject(new DOMException('refused','NotAllowedError'));}return real.call(this);};})()""")
            await pg2.goto(f"{PREVIEW}#/c/mini-player/full")
            for _ in range(60):  # audio is generated first, then the demo tries to resume
                if await pg2.locator(".lkm-mini").count() and ("Tap play to start" in await pg2.locator(".lkm-mini").inner_text() or not await pg2.evaluate(f"{AUDIO}.paused")): break
                await pg2.wait_for_timeout(100)
            await pg2.wait_for_timeout(300)
            return pg2
        bp = await open_mini(False)
        refused = await bp.evaluate(f"{AUDIO}.paused")
        if not refused:
            print(f"NOTE {engine} allowed script-started playback; refusing the first play() by script instead")
            await bp.close(); bp = await open_mini(True)
            refused = await bp.evaluate(f"{AUDIO}.paused")
        m2 = bp.locator(".lkm-mini")
        if refused:
            ok("autoplay refused: mini player says Tap play to start", "Tap play to start" in await m2.inner_text())
            await m2.get_by_role("button", name="Play", exact=True).click()
            ok("autoplay refused: the tap starts playback", await bp.evaluate(f"new Promise(r=>setTimeout(()=>r(!{AUDIO}.paused && {AUDIO}.currentTime>0), 900))"))
            ok("autoplay refused: hint goes away", "Tap play to start" not in await m2.inner_text())
            await m2.get_by_role("button", name=re.compile("Open player$")).click(); await bp.wait_for_timeout(600)
            await bp.get_by_role("dialog").get_by_role("button", name="Pause", exact=True).click()
        else:
            skip("autoplay refused", f"{engine} allowed script-started playback here")
        await b2.close()

    passed = sum(1 for _, c in results if c)
    print(f"\n{engine}: {passed}/{len(results)} passed")
    print("TOTAL", len(results) - passed, "failed")

asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else "chromium"))
