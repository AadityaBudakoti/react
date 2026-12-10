"""axe audit of batch 7a (media) in light and dark, open states included. Expect TOTAL 0.
Chromium runs with its default autoplay policy, so the mini player's "Tap play to start" state is audited too.
Usage: python3 a11y_7a.py"""
import asyncio, re
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
AXE = axe_source()
# Radix menus are modal: while open they aria-hide the page, so those states audit the open menu itself.
RUN = "async(ctx)=>{const r=await axe.run(ctx?{include:[[ctx]]}:document,{resultTypes:['violations']});return r.violations.map(v=>({id:v.id,n:v.nodes.map(n=>n.target.join(' ').slice(-90)+' | '+(n.any[0]?.message||n.all[0]?.message||n.none[0]?.message||'').slice(0,140))}))}"
IDS = ["music-app", "now-playing", "mini-player", "scrubber", "queue", "lyrics", "output-picker", "sleep-timer", "video-controls", "track-rows", "album-header", "equalizer-bars", "media-controller"]
ROW = re.compile(r"^Harbour Lights at Four, Mira Vale, \d")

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
                await pg.goto(f"{PREVIEW}#/c/{cid}/full"); await pg.wait_for_timeout(1800)

            for cid in IDS:
                await go(cid); await audit(cid)

            # ---- music app: playing, Now Playing, panels, popovers, sheets, menus
            await go("music-app")
            await pg.get_by_role("button", name=ROW).click(); await pg.wait_for_timeout(600); await audit("music: playing")
            await pg.get_by_role("button", name="More for Paper Moons").click(); await audit("music: row menu", "[data-radix-popper-content-wrapper]")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
            mini = pg.locator(".lkm-mini")
            await mini.get_by_role("button", name=re.compile("Open player$")).click(); await pg.wait_for_timeout(700); await audit("np: open")
            np = pg.get_by_role("dialog", name=re.compile("Now Playing"))
            await np.get_by_role("button", name="Lyrics").click(); await pg.wait_for_timeout(300)
            await pg.evaluate("document.querySelector('audio').currentTime = 12"); await audit("np: lyrics")
            await np.get_by_role("button", name="Queue").click(); await pg.wait_for_timeout(300)
            await np.get_by_role("button", name="Next track").click(); await pg.wait_for_timeout(400)
            await np.get_by_role("button", name=re.compile("^History")).click(); await audit("np: queue + history")
            await np.get_by_role("button", name="Sleep timer").click(); await audit("np: sleep timer popover")
            await pg.get_by_role("button", name="15 minutes").click(); await audit("np: sleep timer running")
            await np.locator(".lkm-np__bottom").get_by_role("button", name=re.compile("^Audio output")).click(); await pg.wait_for_timeout(600)
            await audit("np: output sheet")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
            await np.get_by_role("button", name="Pause", exact=True).click(); await audit("np: paused")
            await go("music-app", 390); await audit("music: 390")

            # ---- mini player: autoplay refused
            await go("mini-player"); await pg.wait_for_timeout(600); await audit("mini: tap to play (autoplay refused)")

            # ---- scrubber: playing + live
            await go("scrubber")
            await pg.get_by_role("button", name="Play", exact=True).click(); await pg.wait_for_timeout(500)
            await pg.get_by_role("button", name="Start live stream").click(); await pg.wait_for_timeout(1200); await audit("scrubber: playing + live")
            await pg.get_by_role("button", name="Stop live stream").click()
            await pg.get_by_role("button", name="Pause", exact=True).click()

            # ---- queue: queued songs, history
            await go("queue")
            await pg.get_by_role("button", name="Play “Northbound” next").click()
            await pg.get_by_role("button", name="Next track").click(); await pg.wait_for_timeout(300)
            await pg.get_by_role("button", name=re.compile("^History")).click(); await audit("queue: queued + history")
            await pg.get_by_role("button", name="Clear").click(); await audit("queue: empty")

            # ---- lyrics: plain text and following
            await go("lyrics")
            await pg.get_by_role("button", name="Play", exact=True).click(); await pg.wait_for_timeout(300)
            await pg.evaluate("document.querySelector('audio').currentTime = 23"); await audit("lyrics: synced, playing")
            await pg.get_by_role("button", name="Pause", exact=True).click()
            await pg.get_by_role("radio", name="Plain text").click(); await audit("lyrics: plain")

            # ---- output picker popover
            await go("output-picker")
            await pg.get_by_role("button", name=re.compile("^Audio output")).first.click(); await audit("output: popover")
            await pg.keyboard.press("Escape")

            # ---- sleep timer custom error
            await go("sleep-timer")
            await pg.get_by_role("button", name="Sleep timer").click(); await pg.wait_for_timeout(300)
            await pg.get_by_label("Custom").fill("0"); await pg.get_by_role("button", name="Start").click(); await audit("sleep: custom error")
            await pg.keyboard.press("Escape")

            # ---- video: playing, menus, captions, error
            await go("video-controls")
            vc = pg.get_by_role("group", name=re.compile("^Video player"))
            await vc.get_by_role("button", name="Play", exact=True).click(); await pg.wait_for_timeout(600)
            await pg.evaluate("document.querySelector('video').currentTime = 5.5")
            await vc.focus(); await pg.keyboard.press("c"); await pg.keyboard.press("k"); await pg.wait_for_timeout(300); await audit("video: captions on, paused")
            await vc.get_by_role("button", name=re.compile("^Playback speed")).click(); await audit("video: speed menu")
            await pg.keyboard.press("Escape")
            await vc.get_by_role("button", name=re.compile("^Captions")).click(); await audit("video: captions menu")
            await pg.keyboard.press("Escape")
            await pg.get_by_role("radio", name="Broken source").click(); await pg.wait_for_timeout(1500); await audit("video: error + retry")
            await go("video-controls", 390); await audit("video: 390")
            await ctx.close()
        await b.close()
    print("TOTAL", total)

asyncio.run(main())
