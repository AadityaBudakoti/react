"""Batch 9: the civic pack. Runs against the built gallery:
pnpm --filter preview gallery:build, then python kit_9.py chromium [--axe]"""
import functools, http.server, io, re, sys, threading
from playwright.sync_api import sync_playwright
from _env import ROOT, chromium_kw, axe_source

engine = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "chromium"
AXE = "--axe" in sys.argv
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(ROOT / "apps/preview/dist-gallery")))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{srv.server_port}/"
IDS = re.findall(r'\{ id: "([^"]+)"', (ROOT / "apps/preview/src/gallery/meta/civic.ts").read_text())
ok = bad = 0
def check(name, cond, extra=""):
    global ok, bad
    if cond: ok += 1
    else: bad += 1
    print("PASS" if cond else "FAIL", name, extra if not cond else "")

def photo(w=2400, h=1800, gps=True, fmt="JPEG"):
    """A noisy photo with GPS in its hidden data, as phones make them."""
    from PIL import Image
    im = Image.effect_noise((w, h), 40).convert("RGB"); b = io.BytesIO(); kw = {}
    if gps:
        ex = Image.Exif(); ex[0x010F] = "SecretPhone"; g = ex.get_ifd(0x8825); g[1] = "N"; g[2] = (30.0, 19.0, 0.0); g[3] = "E"; g[4] = (78.0, 2.0, 0.0); kw["exif"] = ex
    im.save(b, fmt, **kw); return b.getvalue()

with sync_playwright() as p:
    b = getattr(p, engine).launch(**(chromium_kw() if engine == "chromium" else {}))
    def page(w=1360, **c):
        ctx = b.new_context(viewport={"width": w, "height": 1000}, **c); pg = ctx.new_page(); pg.errs = []
        pg.on("pageerror", lambda e: pg.errs.append(str(e))); pg.on("console", lambda m: pg.errs.append(m.text) if m.type == "error" else None)
        return pg
    pg = page()
    def go(i, wait=700, pg_=None):
        q = pg_ or pg; q.goto(BASE + f"#/c/{i}"); q.wait_for_timeout(wait); s = q.locator(".g-stagebody").first; s.scroll_into_view_if_needed(); return s
    btn = lambda s, n, **k: s.get_by_role("button", name=n, **k)

    if AXE:
        total = 0
        def audit(q, tag):
            global total
            q.wait_for_timeout(350); q.evaluate(axe_source())
            res = q.evaluate("() => axe.run(document.querySelector('.g-stagebody'), {resultTypes:['violations'], rules:{region:{enabled:false},'heading-order':{enabled:false}}})")
            n = 0
            for v in res["violations"]: n += len(v["nodes"]); print(tag, v["id"], len(v["nodes"]), v["nodes"][0]["html"][:150], v["nodes"][0].get("failureSummary", "")[:200].replace("\n", " "))
            return n
        for scheme in ("light", "dark"):
            for lang in ("en", "hi"):
                pg = page(color_scheme=scheme, reduced_motion="reduce")
                for i in IDS:
                    s = go(i, 900); s.locator(f".lkv-lang button[lang={lang}]").first.click(); total += audit(pg, f"{scheme} {lang} {i}")
                    if i == "ward-map": s.locator(".lkv-map__top .lkv-lang button").nth(1).click(); total += audit(pg, f"{scheme} {lang} {i} list")
                    if i == "resolution-review": s.locator(".lkv-review__ask button").nth(1).click(); s.locator(".lkv-review__why .lk-button").click(); total += audit(pg, f"{scheme} {lang} {i} no")
                    if i == "public-notice": s.locator("footer .lkv-link").first.click(); total += audit(pg, f"{scheme} {lang} {i} verify")
                    if i == "complaint-tracker":
                        for k in range(1, 4): s.locator(".lk-seg__item").nth(k).click(); total += audit(pg, f"{scheme} {lang} {i} {k}")
                    if i == "complaint-form":
                        nxt = lambda: (s.locator("button[type=submit]").click(), pg.wait_for_timeout(300))
                        nxt(); total += audit(pg, "form error")
                        s.locator("input[value=wire]").check(); total += audit(pg, "form urgent"); s.locator("input[value=light]").check(); nxt()
                        nxt(); total += audit(pg, "form where error"); s.locator("input[autocomplete=street-address]").fill("Mill Road"); nxt(); pg.wait_for_timeout(900); total += audit(pg, "form similar")
                        s.locator(".lkv-similar > .lk-button").click(); pg.wait_for_timeout(300); nxt(); s.locator("textarea").fill("2341 2341 2346"); total += audit(pg, "form details"); s.locator("textarea").fill("It is dark"); nxt(); nxt(); total += audit(pg, "form you error")
                        s.locator("input[autocomplete=name]").fill("Asha"); s.locator("input[type=tel]").fill("9876543210"); nxt(); nxt(); pg.wait_for_timeout(1200); total += audit(pg, "form check fail"); nxt(); pg.wait_for_timeout(1300); total += audit(pg, "form receipt")
                pg.context.close()
        print("TOTAL", total); b.close(); sys.exit(1 if total else 0)

    # ---- form
    s = go("complaint-form"); nxt = lambda: (s.locator("button[type=submit]").click(), pg.wait_for_timeout(350)); head = lambda: s.locator(".lkv-form__step h2, .lkv-form__step h3").first.inner_text()
    nxt(); check("form: needs a choice, and says so", s.get_by_text("Choose what the problem is").count() == 1 and head() == "What’s the problem?")
    s.get_by_role("searchbox").fill("andhera"); check("form: Hindi word in English letters finds streetlight", s.locator(".lkv-cat").count() == 1 and s.get_by_text("Streetlight").count() == 1)
    s.get_by_role("searchbox").fill("zzz"); check("form: no match says so", s.get_by_text("Nothing matches").count() == 1); s.get_by_role("searchbox").fill("")
    s.locator("input[value=wire]").check(); check("form: danger shows the number first", s.locator(".lkv-danger a").get_attribute("href") == "tel:112" and s.locator(".lkv-danger").bounding_box()["y"] < s.locator(".lkv-cats").bounding_box()["y"])
    s.locator("input[value=forest]").check(); check("form: another office's job stops here", s.locator("button[type=submit]").count() == 0 and s.get_by_role("link", name="Go to the forest office").count() == 1)
    s.locator("input[value=bill]").check(); check("form: a wrong bill has no place step", s.get_by_text("Step 1 of 4").count() == 1)
    s.locator("input[value=light]").check(); nxt(); check("form: focus lands on the new heading", pg.evaluate("document.activeElement.tagName") == "H2" and head() == "Where is it?")
    nxt(); check("form: place needed, field focused", s.get_by_text("Add an address, or put the pin on the map").count() == 1 and pg.evaluate("document.activeElement.getAttribute('autocomplete')") == "street-address")
    s.get_by_label("Address or street").fill("Mill Road"); nxt(); pg.wait_for_timeout(800); check("form: similar reports show", head() == "Is it one of these?")
    btn(s, "Mine is different").click(); pg.wait_for_timeout(350); ta = s.get_by_label("What’s wrong?")
    nxt(); check("form: description needed", ta.get_attribute("aria-invalid") == "true")
    ta.fill("Dark since Monday. My id 2341 2341 2346 is here"); check("form: Aadhaar number noticed", s.get_by_text("looks like an Aadhaar number").count() == 1)
    btn(s, "Remove the number").click(); check("form: and removed", ta.input_value() == "Dark since Monday. My id is here" and s.get_by_text("Aadhaar").count() == 0, ta.input_value())
    ta.fill("क" * 1010); nxt(); check("form: too long says by how much", s.get_by_text("This is 10 characters too long").count() == 1); ta.fill("Dark since Monday")
    nxt(); nxt(); check("form: name needed", s.get_by_text("Enter your name").count() == 1)
    s.get_by_label("Your name").fill("Asha"); s.get_by_label("Mobile number").fill("12345"); nxt(); check("form: bad mobile", s.get_by_text("Enter a 10-digit mobile number").count() == 1)
    s.get_by_label("Mobile number").fill("+९१ ९८७६५ ४३२१०"); nxt(); check("form: Hindi digits and +91 become ten digits", "9876543210" in s.locator(".lkv-check").inner_text())
    btn(s, "Change: Details").click(); pg.wait_for_timeout(350); ta.fill("Dark since Sunday"); nxt(); check("form: a change comes straight back to the check", head() == "Check and send" and s.get_by_text("Dark since Sunday").count() == 1)
    pg.context.set_offline(True); pg.wait_for_timeout(150); check("form: offline says so and won't send", s.get_by_text("You’re offline").count() == 1 and s.locator("button[type=submit]").is_disabled())
    pg.context.set_offline(False); pg.wait_for_timeout(150); check("form: back online says so", s.get_by_text("You’re back online").count() == 1)
    s.locator("button[type=submit]").evaluate("e => { e.click(); e.click(); e.click(); }"); pg.wait_for_timeout(1500)
    check("form: failed send keeps everything", s.get_by_text("It wasn’t sent").count() == 1 and s.get_by_text("Dark since Sunday").count() == 1)
    btn(s, "Try again").click(); pg.wait_for_timeout(1500); check("form: then the receipt (three quick presses counted once)", s.get_by_text("DEV-2026-004219").count() == 1 and s.get_by_text(re.compile("Friday,? 8 January")).count() == 1)
    btn(s, "Report something else").click(); pg.wait_for_timeout(350); check("form: starts clean", head() == "What’s the problem?" and s.locator(".lkv-cat[data-on]").count() == 0)
    s.locator("input[value=bribe]").check(); nxt(); s.get_by_label("Address or street").fill("x"); nxt(); check("form: private matter skips similar reports", head() == "Tell us more"); btn(s, "Back").click(); pg.wait_for_timeout(300); check("form: back keeps the address", s.get_by_label("Address or street").input_value() == "x")
    s.locator(".lkv-lang").count(); s.locator(".b9__lang button[lang=hi]").click(); pg.wait_for_timeout(200); check("form: switching language midway keeps answers", s.get_by_label("पता या सड़क").input_value() == "x")

    # ---- photos
    s = go("evidence-photos"); inp = s.locator("input[type=file]:not([data-camera])"); f = lambda n, d, t="image/jpeg": {"name": n, "mimeType": t, "buffer": d}
    raw = photo(); inp.set_input_files([f("home.jpg", raw)]); pg.wait_for_function("document.querySelectorAll('.g-stagebody .lkv-photos__list img').length === 3")
    out = pg.evaluate("""async () => { const i = [...document.querySelectorAll('.g-stagebody .lkv-photos__list img')].pop(); const b = new Uint8Array(await (await fetch(i.src)).arrayBuffer()); return { bytes: [...b], w: i.naturalWidth, h: i.naturalHeight }; }""")
    data = bytes(out["bytes"]); check("photos: GPS and phone model are gone", b"SecretPhone" in raw and b"SecretPhone" not in data and b"Exif" not in data); check("photos: shrunk to 1600", (out["w"], out["h"]) == (1600, 1200) and len(data) < len(raw), (out["w"], out["h"]))
    errs = lambda: s.locator(".lkv-errors").inner_text()
    inp.set_input_files([f("a.pdf", b"%PDF", "application/pdf"), f("none.jpg", b""), f("broken.jpg", b"not a photo")]); pg.wait_for_timeout(500)
    check("photos: each bad file is named with its reason", "a.pdf isn’t a photo" in errs() and "none.jpg is empty" in errs() and "broken.jpg couldn’t be opened" in errs() and s.locator(".lkv-photos__list li").count() == 3, errs())
    d = photo(300, 200, False); e = photo(200, 300, False); inp.set_input_files([f("four.jpg", d), f("five.jpg", e)]); pg.wait_for_timeout(700); check("photos: limit", "five.jpg was left out" in errs() and btn(s, "Choose photos").is_disabled() and s.locator(".lkv-photos__list li").count() == 4, errs())
    btn(s, "Remove: Photo 1").click(); pg.wait_for_timeout(120); check("photos: focus moves to the next remove button", pg.evaluate("document.activeElement.getAttribute('aria-label')") == "Remove: Photo 1")
    inp.set_input_files([f("big.jpg", photo(3000, 3000, False))]); s.locator(".lkv-photos__list li[data-status=preparing] button").click(timeout=2000); pg.wait_for_timeout(1500); check("photos: removed while preparing stays removed", s.locator(".lkv-photos__list li").count() == 3)

    # ---- location
    def geo(js, i="location-field", **c):
        q = page(**c); q.add_init_script(f"Object.defineProperty(navigator, 'geolocation', {{ configurable: true, value: {js} }})"); return q, go(i, pg_=q)
    for code, text in ((1, "Location is blocked"), (2, "couldn’t be found"), (3, "took too long")):
        q, t = geo(f"{{ getCurrentPosition: (a, b) => setTimeout(() => b({{ code: {code} }}), 50) }}"); btn(t, "Use my location").click(); q.wait_for_timeout(250); check(f"location: failure {code} explained, typing still works", t.get_by_text(text).count() == 1 and t.get_by_label("Address or street").is_enabled()); q.context.close()
    q, t = geo("undefined"); btn(t, "Use my location").click(); q.wait_for_timeout(100); check("location: not supported", t.get_by_text("can’t share your location").count() == 1); q.context.close()
    q, t = geo("{ getCurrentPosition: (a) => setTimeout(() => a({ coords: { longitude: 77.2, latitude: 28.6, accuracy: 12 } }), 50) }"); btn(t, "Use my location").click(); q.wait_for_timeout(250); check("location: far away is outside the area", t.get_by_text("outside the area we serve").count() == 1); q.context.close()
    s = go("location-field"); check("location: rough position warns", s.get_by_text("could be off by 140 m").count() == 1); m = s.locator(".lkv-map__key"); r = m.bounding_box()
    pg.mouse.click(r["x"] + r["width"] * 0.42, r["y"] + r["height"] * 0.3); pg.wait_for_timeout(700); check("location: tapping moves the pin, finds the ward and the address, drops the warning", s.get_by_text("The pin is in Ward 6").count() == 1 and s.get_by_text("could be off").count() == 0 and s.get_by_label("Address or street").input_value() == "Mill Road, near the school")
    s.get_by_label("Address or street").fill("My own words"); m.focus(); [pg.keyboard.press("Shift+ArrowRight") for _ in range(4)]; pg.wait_for_timeout(700); check("location: arrow keys move the pin; typed address is kept", s.get_by_text("The pin is in Ward 7").count() + s.get_by_text("The pin is in Ward 8").count() == 1 and s.get_by_label("Address or street").input_value() == "My own words", s.locator(".lkv-place__say").inner_text())
    btn(s, "Remove the pin").click(); check("location: pin can go", s.locator(".lkv-map__pin").count() == 0)

    # ---- similar, tracker, review, cards
    s = go("similar-reports"); x = btn(s, "I have this too").first; x.click(); pg.wait_for_timeout(120); check("similar: counts at once", s.get_by_text("15 people").count() == 1); pg.wait_for_timeout(700); check("similar: says which to follow", s.get_by_text("Follow DEV-2026-004182").count() == 1)
    s = go("complaint-tracker"); check("tracker: days left and newest first", s.get_by_text("Due in 3 days").count() == 1 and s.locator(".lkv-steps li").first.inner_text().startswith("Work started"))
    s.get_by_text("Needs a reply").click(); pg.wait_for_timeout(150); check("tracker: asks the citizen, deadline paused", s.get_by_text("Which house is it closest to?").count() == 2 and s.get_by_text("deadline is paused").count() == 1)
    s.get_by_text("Late", exact=True).click(); pg.wait_for_timeout(150); check("tracker: late in words", s.get_by_text("3 days late").count() == 1)
    s.get_by_text("Not accepted").first.click(); pg.wait_for_timeout(150); check("tracker: reason given, no deadline", s.get_by_text("dispute between two owners").count() == 1 and s.locator(".lkv-due").count() == 0)
    s = go("resolution-review"); btn(s, "No, it isn’t").click(); pg.wait_for_timeout(400); btn(s, "Open it again").click(); check("review: needs a reason", s.get_by_text("Choose what’s still wrong").count() == 1); s.get_by_label("Only partly fixed").check(); btn(s, "Open it again").click(); pg.wait_for_timeout(1000); check("review: opened again", s.get_by_text("It’s open again").count() == 1)
    s.get_by_text("Too late to reopen").click(); pg.wait_for_timeout(200); check("review: window over offers the appeal", s.get_by_text("ended on 24 December 2026").count() == 1 and btn(s, "Appeal to a senior officer").count() == 1 and btn(s, "Yes, it’s fixed").count() == 0)
    s.get_by_text("No photo sent").click(); pg.wait_for_timeout(200); check("review: missing photo is said", s.get_by_text("No photo of the finished work").count() == 1)

    # ---- map
    s = go("ward-map"); read = lambda: s.locator(".lkv-map__read").inner_text().replace("\n", " "); k = s.locator(".lkv-map__key"); r = k.bounding_box()
    pg.mouse.click(r["x"] + r["width"] * 0.42, r["y"] + r["height"] * 0.3); check("map: click picks a ward", read().startswith("Ward 6"), read())
    k.focus(); pg.keyboard.press("ArrowRight"); a = read(); pg.keyboard.press("ArrowLeft"); c = read(); check("map: arrows go to neighbours and back", a.startswith("Ward 7") and c.startswith("Ward 6"), (a, c)); pg.keyboard.press("End"); pg.keyboard.press("Enter"); check("map: End and Enter choose the last ward", s.locator("[role=option][aria-selected=true]").get_attribute("aria-label").startswith("Ward 24"))
    check("map: no data isn't zero", s.locator("[role=option][aria-label*='No data']").count() == 2 and s.locator("[role=option][aria-label*=': 0 open']").count() == 1)
    gap = pg.evaluate("""() => { const o = document.querySelector('.g-stagebody .lkv-map__key svg'), p = [...o.querySelectorAll('[role=option]')][0].getBoundingClientRect(); return [p.left + p.width / 2, Math.max(p.top - 8, o.getBoundingClientRect().top + 2)]; }"""); pg.mouse.click(*gap); check("map: a click just outside picks the nearest", read().startswith("Ward 1,") or read().startswith("Ward 2,"), read())
    vb = lambda: [float(z) for z in s.locator(".lkv-map__key svg").get_attribute("viewBox").split()]
    btn(s, "Zoom in").click(); pg.wait_for_timeout(600); z = vb(); r = k.bounding_box(); pg.mouse.move(r["x"] + 300, r["y"] + 200); pg.mouse.down(); pg.mouse.move(r["x"] + 200, r["y"] + 150, steps=6); pg.mouse.up(); sel = read(); check("map: zooms, then drags without choosing", z[2] < 600 and vb()[0] > z[0] + 40, (z, vb())); btn(s, "Show everything").click(); pg.wait_for_timeout(600); check("map: back to everything", vb()[2] == 1000)
    btn(s, "List", exact=True).click(); li = s.locator(".lkv-map__list li"); check("map: list, highest first, unknown last", li.count() == 24 and "96" in li.first.inner_text() and "No data" in li.last.inner_text()); s.get_by_role("searchbox").fill("बरगद"); check("map: list search works in Hindi", li.count() == 1)

    # ---- information
    s = go("officer-card"); check("officer: open, on leave, empty", s.get_by_text("Open now").count() == 2 and s.get_by_text("On leave, until 4 January 2027").count() == 1 and s.get_by_text("This post is empty").count() == 1 and s.get_by_text("Opens Wednesday, 10:00 am").count() == 1)
    s = go("public-notice"); t = s.inner_text(); check("notice: every state is a word", all(w in t for w in ("In force", "Replaced", "Withdrawn", "From 2 Jan", "Only available in हिन्दी"))); btn(s, "Is this notice real?").click(); check("notice: QR and address", s.get_by_role("link", name="example.org/n/W-2026-118").count() == 1); btn(s, "3 more").click(); check("notice: all areas", s.locator(".lkv-notice__areas li").count() == 9)
    s = go("service-guide"); s.get_by_label("Proof of address").check(); s.get_by_label("Photo of the shop front").check(); check("service: optional paper isn't counted", s.get_by_text("You have everything").count() == 1); check("service: free", s.get_by_text("Free", exact=True).count() == 1)
    s = go("helplines"); check("helplines: numbers can be dialled", s.locator("a").nth(1).get_attribute("href") == "tel:01002550101")
    s = go("language-switch"); check("language: Hindi text and date", "मंगलवार" in s.inner_text() and s.locator(".lkv-root").get_attribute("lang") == "hi")
    check("no errors on the page", not [x for x in pg.errs if "ERR_INTERNET" not in x], pg.errs[:3])

    # ---- phones, in Hindi, and still motion
    q = page(360, has_touch=True, is_mobile=True, reduced_motion="reduce") if engine != "firefox" else page(360, reduced_motion="reduce"); wide = []; cut = []
    for i in IDS:
        s = go(i, 600, q); s.locator(".lkv-lang button[lang=hi]").first.click(); q.wait_for_timeout(100)
        if q.evaluate("document.documentElement.scrollWidth - innerWidth") > 0: wide.append(i)
        cut += [i + ":" + z for z in q.evaluate("""() => [...document.querySelectorAll('.g-stagebody [class*=lkv-]')].filter(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width && c.position !== 'absolute' && !e.closest('.lk-sr-only, svg, .lkv-check__text') && r.right > innerWidth + 1; }).slice(0, 2).map(e => e.className)""")]
    check("360 px in Hindi: nothing sticks out", not wide and not cut, (wide, cut)); check("phone: camera button shows", engine == "firefox" or go("evidence-photos", 500, q).get_by_role("button", name="फ़ोटो खींचें").or_(q.get_by_role("button", name="Take a photo")).first.is_visible())
    check("phone: no errors", not q.errs, q.errs[:3])
    print(f"{ok}/{ok + bad} passed"); b.close(); sys.exit(1 if bad else 0)
