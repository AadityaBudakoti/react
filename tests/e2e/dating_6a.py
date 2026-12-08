"""Batch 6a: swipe deck, action row, deck card, full profile, like composer, filters, chips, voice.
Usage: python3 dating_6a.py chromium|webkit|firefox"""
import sys, asyncio, re
from _env import PREVIEW, chromium_kw
from playwright.async_api import async_playwright
URL = PREVIEW + "?view=dating"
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
        await pg.goto(URL); await pg.wait_for_timeout(1200)
        center = lambda l: l.evaluate("e=>e.scrollIntoView({block:'center'})")
        ph = pg.locator("#dt-6a").locator("xpath=ancestor::section").locator(".sd-phone")
        A, B, C = ph.nth(0), ph.nth(1), ph.nth(2)
        toast = pg.locator(".lk-toast")
        async def toasted(t):
            await pg.wait_for_timeout(100)
            return any(t in x for x in await toast.all_inner_texts())
        deck = A.get_by_role("region", name="Dating profiles")
        status = deck.get_by_role("status")
        top = lambda: A.locator(".lkd-deck__card[data-depth='0'] article").get_attribute("aria-label")
        undo = A.get_by_role("button", name=re.compile("^Undo"))
        await center(A)

        # ---------- deck basics
        ok("deck is a card stack", await deck.get_attribute("aria-roledescription") == "card stack")
        ok("deck explains keys", "Right arrow to like" in await deck.locator("p.lk-sr-only").first.inner_text())
        ok("top card named", await top() == "Maya, 27")
        lower = A.locator(".lkd-deck__card[data-depth='1']")
        ok("lower cards hidden + inert", await lower.get_attribute("aria-hidden") == "true" and await lower.evaluate("e=>e.inert===true||e.hasAttribute('inert')"))
        ok("undo unavailable at start, says why", await A.get_by_role("button", name="Undo, nothing to undo").get_attribute("aria-disabled") == "true")
        # photo stepping
        prev = A.get_by_role("button", name="Previous photo"); nxt = A.get_by_role("button", name="Next photo")
        ok("prev photo unavailable on first", await prev.get_attribute("aria-disabled") == "true")
        await nxt.click(); await pg.wait_for_timeout(150)
        img = A.locator(".lkd-deck__card[data-depth='0'] .lkd-dcard__media img")
        ok("next photo + announced", "dog" in (await img.get_attribute("alt")) and "Photo 2 of 4" in await A.locator(".lkd-deck__card[data-depth='0'] [aria-live]").inner_text())
        await prev.click(); await pg.wait_for_timeout(100)

        card = A.locator(".lkd-deck__card[data-depth='0']")
        async def drag(dx, dy=0, steps=8):
            bb = await card.bounding_box()
            x, y = bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2
            await pg.mouse.move(x, y); await pg.mouse.down()
            await pg.mouse.move(x + dx * 0.5, y + dy * 0.5, steps=steps)
            await pg.mouse.move(x + dx, y + dy, steps=steps)
            await pg.wait_for_timeout(150)  # rest before letting go: a slow drag, not a flick
            await pg.mouse.up(); await pg.wait_for_timeout(600)
        # small drag springs back, no photo change
        await drag(40)
        ok("short drag springs back", await top() == "Maya, 27" and "sunset" in await img.get_attribute("alt"))
        # mid-drag tilt and stamp
        bb = await card.bounding_box(); x, y = bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2
        await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + 100, y, steps=8); await pg.wait_for_timeout(80)
        tr = await card.evaluate("e=>getComputedStyle(e).transform")
        op = await card.locator(".lkd-stamp[data-kind=like]").evaluate("e=>+getComputedStyle(e).opacity")
        ok("card tilts and Like fades in while dragging", tr != "none" and op > 0.5, f"{tr} {op}")
        await pg.mouse.move(x + 220, y, steps=4); await pg.wait_for_timeout(150); await pg.mouse.up(); await pg.wait_for_timeout(600)
        ok("drag right likes + announces next", (await status.inner_text()).startswith("Liked Maya, 27. Next: Robin, 29 and Sky, 31"), await status.inner_text())
        ok("undo now available", await undo.get_attribute("aria-disabled") is None)
        await undo.click(); await pg.wait_for_timeout(100)
        ok("undo flies the card back in", await top() == "Maya, 27" and await card.get_attribute("data-enter") == "like")
        await pg.wait_for_timeout(500)
        # keyboard
        await deck.focus(); await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(450)
        ok("← passes", (await status.inner_text()).startswith("Passed on Maya"))
        await pg.keyboard.press("ArrowUp"); await pg.wait_for_timeout(450)
        ok("↑ super likes", (await status.inner_text()).startswith("Super liked Robin"))
        ok("super count drops", await A.get_by_role("button", name="Super like, 1 left").count() == 1)
        ok("focus stays on deck", await pg.evaluate("document.activeElement.getAttribute('aria-roledescription')") == "card stack")
        await undo.click(); await pg.wait_for_timeout(500)
        ok("undo returns super", await A.get_by_role("button", name="Super like, 2 left").count() == 1 and await top() == "Robin, 29 and Sky, 31")
        # a quick short flick counts (headless Firefox spaces synthetic moves ~150 ms apart, too slow to be a flick)
        if engine != "firefox":
            bb = await card.bounding_box(); x, y = bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2
            await pg.mouse.move(x, y); await pg.mouse.down()
            for i in range(1, 4):
                await pg.mouse.move(x - i * 30, y)
            await pg.mouse.up(); await pg.wait_for_timeout(500)
            ok("quick flick left passes", (await status.inner_text()).startswith("Passed on Robin"), await status.inner_text())
            await undo.click(); await pg.wait_for_timeout(500)
        # drag up = super
        await drag(0, -260)
        ok("drag up super likes", (await status.inner_text()).startswith("Super liked Robin"), await status.inner_text())
        await undo.click(); await pg.wait_for_timeout(500)
        # buttons + toolbar keys
        tb = A.get_by_role("toolbar", name="Profile actions")
        ok("toolbar has one tab stop", await tb.locator("button[tabindex='0']").count() == 1)
        await A.get_by_role("button", name="Like", exact=True).focus(); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(80)
        ok("arrow moves along row", await pg.evaluate("document.activeElement.getAttribute('aria-label')") == "Boost, needs a plan")
        await pg.keyboard.press("Enter"); await pg.wait_for_timeout(300)
        ok("locked boost explains", await toasted("Boost is part of Plus"))
        await A.get_by_role("button", name="Pass", exact=True).click(); await pg.wait_for_timeout(450)
        ok("pass button decides", (await status.inner_text()).startswith("Passed on Robin"))
        await undo.click(); await pg.wait_for_timeout(500)
        ghost_seen = await A.locator(".lkd-deck__ghost").count()
        # ---------- open profile, like composer
        await A.get_by_role("button", name="Open Robin & Sky's profile").click(); await pg.wait_for_timeout(400)
        prof = A.get_by_role("article", name="Robin & Sky's profile")
        ok("full profile opens", await prof.count() == 1)
        ok("couple: all pronouns shown", "Robin 29 (they/them) · Sky 31 (she/her)" in await prof.locator(".lkd-pcard__sub").inner_text())
        ok("hearts name what they like", await prof.get_by_role("button", name=re.compile("^Like their photo 1: Robin and Sky together")).count() == 1)
        await prof.get_by_role("button", name="Like answer to “Together, we're looking for”").click(); await pg.wait_for_timeout(600)
        dlg = pg.get_by_role("dialog", name="Like Robin & Sky")
        ok("like sheet opens with the answer", await dlg.count() == 1 and "Friends first" in await dlg.locator("blockquote").inner_text())
        ok("comment field focused", await pg.evaluate("document.activeElement.tagName") == "TEXTAREA")
        await pg.keyboard.type("Sunday cooking sounds perfect")
        ok("counter counts", "29/140" in await dlg.locator(".lkd-compose__count").inner_text())
        ok("button says with comment", await dlg.get_by_role("button", name="Send like with comment").count() == 1)
        await dlg.get_by_role("switch", name="Send as a rose").click(); await pg.wait_for_timeout(100)
        ok("rose changes button", await dlg.get_by_role("button", name="Send rose").count() == 1)
        await dlg.get_by_role("button", name="Send rose").click(); await pg.wait_for_timeout(800)
        ok("rose sent toast", await toasted("Rose sent to Robin & Sky with your comment"))
        ok("back to deck, decided", (await status.inner_text()).startswith("Liked Robin"))
        # ---------- filters
        fb = A.get_by_role("button", name="Dating preferences")
        await fb.click(); await pg.wait_for_timeout(600)
        fs = pg.get_by_role("dialog", name="Dating preferences")
        apply = fs.get_by_role("button", name=re.compile(r"^Show \d+ (people|person)$"))
        n0 = int(re.search(r"\d+", await apply.inner_text()).group())
        await fs.get_by_role("switch", name="Verified only").click(); await pg.wait_for_timeout(200)
        n1 = int(re.search(r"\d+", await apply.inner_text()).group())
        ok("verified filter updates count", n1 < n0, f"{n0}->{n1}")
        ok("count announced", f"{n1} people match" in await fs.get_by_role("status").inner_text())
        await fs.get_by_role("button", name="Height Plus").click(); await pg.wait_for_timeout(300)
        ok("locked filter explains", await toasted("Height is a Plus filter"))
        ok("age range has two sliders", await fs.get_by_role("slider", name="Minimum age").count() == 1 and await fs.get_by_role("slider", name="Maximum age").count() == 1)
        await fs.get_by_role("slider", name="Maximum distance").focus(); await pg.keyboard.press("End"); await pg.wait_for_timeout(100)
        ok("distance end says or more", "160 kilometres or more" in (await fs.get_by_role("slider", name="Maximum distance").get_attribute("aria-valuetext")))
        await fs.get_by_role("checkbox", name="Long-term").check(force=True); await pg.wait_for_timeout(100)
        await fs.get_by_role("button", name="Reset").click(); await pg.wait_for_timeout(150)
        ok("reset restores", await fs.get_by_role("switch", name="Verified only").get_attribute("aria-checked") == "false" and await fs.get_by_role("button", name="Reset").is_disabled())
        await apply.click(); await pg.wait_for_timeout(500)
        ok("sheet closes, focus back", await fs.count() == 0)
        # mode
        await A.get_by_role("radio", name="Friends").click(); await pg.wait_for_timeout(200)
        ok("mode renames deck", await A.get_by_role("region", name="People to meet as friends").count() == 1)
        await A.get_by_role("radio", name="Date").click(); await pg.wait_for_timeout(200)
        # empty state
        await deck.focus()
        for _ in range(8):
            if await A.locator(".lkd-deck__card[data-depth='0']").count() == 0: break
            await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(120)
        await pg.wait_for_timeout(400)
        ok("empty state", "seen everyone" in await deck.inner_text() and "No more profiles" in await status.inner_text())
        ok("buttons unavailable when empty", await A.get_by_role("button", name="Like", exact=True).get_attribute("aria-disabled") == "true")
        await A.get_by_role("button", name="Start over").click(); await pg.wait_for_timeout(300)
        ok("start over", await top() == "Maya, 27")

        # ---------- profile phone: voice, menu, interests
        await center(B)
        play = B.get_by_role("button", name=re.compile("^Play Maya's voice intro"))
        await play.click(); await pg.wait_for_timeout(1300)
        ok("voice plays (real audio)", await B.get_by_role("button", name="Pause Maya's voice intro").count() == 1)
        seek = B.get_by_role("slider", name="Seek Maya's voice intro")
        await B.get_by_role("button", name="Pause Maya's voice intro").click()
        await seek.focus(); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(150)
        vt = await seek.get_attribute("aria-valuetext")
        ok("seek by 5 s", re.match(r"0:0[5-7] of 0:14", vt or "") is not None, vt)
        await B.get_by_role("button", name="More options for Maya").click(); await pg.wait_for_timeout(500)
        sheet = pg.get_by_role("dialog", name="Maya")
        ok("menu has hide + report", await sheet.get_by_role("button", name="Hide from feed").count() == 1 and await sheet.get_by_role("button", name="Report").count() == 1)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
        ints = B.get_by_role("list", name="Interests")
        ok("shared interests marked", await ints.get_by_role("listitem").filter(has_text="Hiking").locator(".lk-sr-only").inner_text() == ", shared")
        facts = B.get_by_role("list", name="About").first
        ft = await facts.text_content()
        ok("facts say what they are", "Height: " in ft and "165 centimetres" in ft and "Drinks: Sometimes" in ft, ft)
        # roses
        await B.get_by_role("button", name=re.compile("^Like Maya's photo 1")).click(); await pg.wait_for_timeout(600)
        d2 = pg.get_by_role("dialog", name="Like Maya")
        await d2.get_by_role("switch", name="Send as a rose").click(); await d2.get_by_role("button", name="Send rose").click(); await pg.wait_for_timeout(700)
        await B.get_by_role("button", name=re.compile("^Like Maya's photo 2")).click(); await pg.wait_for_timeout(600)
        ok("no roses left disables", await d2.get_by_role("switch", name="Send as a rose").is_disabled() and "No roses left" in await d2.inner_text())
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)

        # ---------- couple phone
        await center(C)
        ok("couple heading", await C.get_by_role("heading", name="Robin & Sky Photo verified").count() == 1)

        # ---------- pieces
        gal = pg.locator("#dt-6a-pieces").locator("xpath=ancestor::section")
        chips = gal.get_by_role("group", name=re.compile("^Things you enjoy"))
        await center(chips)
        for lab in ["Road trips", "Dancing", "Museums"]:
            await chips.get_by_role("checkbox", name=re.compile(lab)).check(force=True)
        ok("five picked", "5/5" in await chips.locator(".lkd-chips-set__count").inner_text())
        g = chips.get_by_role("checkbox", name=re.compile("Gaming"))
        ok("rest unavailable at limit", await g.get_attribute("aria-disabled") == "true")
        await g.click(force=True); await pg.wait_for_timeout(100)
        ok("limit explained", "up to 5" in await chips.get_by_role("status").inner_text() and not await g.is_checked())
        await chips.get_by_role("checkbox", name=re.compile("Dancing")).uncheck(force=True); await pg.wait_for_timeout(100)
        ok("removing frees a slot", await g.get_attribute("aria-disabled") is None)
        ok("match % labelled", await gal.get_by_role("img", name="92% match").count() == 1)
        # units
        await pg.get_by_role("radio", name="mi · ft").click(); await pg.wait_for_timeout(300)
        ok("miles on card", "2 miles away" in await A.locator(".lkd-deck__card[data-depth='0'] .lkd-dcard__meta").inner_text())
        ok("feet and inches, spoken", "5 feet 8 inches" in await gal.get_by_role("list", name="About").inner_text() or "5 feet 8 inches" in await gal.get_by_role("list", name="About").text_content())
        await pg.get_by_role("radio", name="km · cm").click()

        # ---------- reduced motion
        await pg.emulate_media(reduced_motion="reduce")
        await center(A); await deck.focus(); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(30)
        ok("reduced motion: card fades instead of flying", await A.locator(".lkd-deck__ghost[data-still]").count() == 1)
        await pg.wait_for_timeout(400)
        ok("ghosts cleaned up", await A.locator(".lkd-deck__ghost").count() == 0)

        real = [e for e in errs if "favicon" not in e]
        ok("no console errors", not real, "; ".join(real[:3]))
        await b.close()
    n = sum(1 for _, r in results if r)
    print(f"TOTAL {n}/{len(results)} ({engine})")
    return n == len(results)

if __name__ == "__main__":
    sys.exit(0 if asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else "chromium")) else 1)
