"""Batch 11: the landing page pack. Runs against the built gallery:
pnpm --filter preview gallery:build, then python kit_11.py chromium [--axe]"""
import functools, http.server, re, sys, threading
from playwright.sync_api import sync_playwright
from _env import ROOT, chromium_kw, axe_source

engine = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "chromium"
AXE = "--axe" in sys.argv
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(ROOT / "apps/preview/dist-gallery")))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{srv.server_port}/"
IDS = re.findall(r'\{ id: "([^"]+)"', (ROOT / "apps/preview/src/gallery/meta/landing.ts").read_text())
ok = bad = 0
def check(name, cond, extra=""):
    global ok, bad
    ok, bad = ok + bool(cond), bad + (not cond)
    print("PASS" if cond else "FAIL", name, extra if not cond else "")

with sync_playwright() as p:
    b = getattr(p, engine).launch(**(chromium_kw() if engine == "chromium" else {}))
    def page(w=1300, h=1000, **c):
        pg = b.new_context(viewport={"width": w, "height": h}, **c).new_page(); pg.errs = []; pg.out = []
        pg.on("pageerror", lambda e: pg.errs.append(str(e))); pg.on("console", lambda m: pg.errs.append(m.text) if m.type == "error" and "ERR_" not in m.text and "youtube" not in m.text else None)
        pg.route(re.compile("youtube"), lambda r: (pg.out.append(r.request.url), r.fulfill(body="<html lang='en'><title>v</title></html>", content_type="text/html")))
        return pg
    def go(pg, i, wait=700):
        pg.goto(BASE + f"#/c/{i}"); pg.wait_for_timeout(wait); s = pg.locator(".g-stagebody").first; s.scroll_into_view_if_needed(); return s
    btn = lambda s, n, **k: s.get_by_role("button", name=n, **k)

    if AXE:
        total = 0
        def audit(pg, tag):
            global total
            pg.wait_for_timeout(300); pg.evaluate(axe_source())
            for v in pg.evaluate("() => axe.run(document.querySelector('.g-stagebody'), {resultTypes:['violations'], rules:{region:{enabled:false},'heading-order':{enabled:false},'landmark-main-is-top-level':{enabled:false},'landmark-no-duplicate-main':{enabled:false},'landmark-banner-is-top-level':{enabled:false},'landmark-contentinfo-is-top-level':{enabled:false}}})")["violations"]:
                total += len(v["nodes"]); print(tag, v["id"], len(v["nodes"]), v["nodes"][0]["html"][:150], v["nodes"][0].get("failureSummary", "")[:220].replace("\n", " "))
        for scheme in ("light", "dark"):
            for w in (1300, 390):
                pg = page(w, color_scheme=scheme, reduced_motion="reduce")
                for i in IDS:
                    s = go(pg, i, 900); audit(pg, f"{scheme} {w} {i}")
                    if i in ("testimonials", "hero", "countdown"):
                        for k in range(1, s.locator(".lk-seg__item").count()): s.locator(".lk-seg__item").nth(k).click(); audit(pg, f"{scheme} {w} {i} {k}")
                    if i == "signup-form": s.get_by_role("textbox", name="Email").fill("asha@gmial.com"); btn(s, "Tell me").click(); audit(pg, f"{scheme} {w} signup error")
                    if i == "landing-header" and w < 700: btn(s, "Menu").click(); audit(pg, f"{scheme} menu")
                pg.context.close()
        print("TOTAL", total); b.close(); sys.exit(1 if total else 0)

    pg = page()
    # ---- sign-up
    s = go(pg, "signup-form"); f = s.get_by_role("textbox", name="Email"); send = btn(s, "Tell me")
    check("signup: consent starts unticked", not s.get_by_role("checkbox").is_checked())
    f.fill("asha"); send.click(); check("signup: bad address, focus goes back", s.get_by_text("Enter an email address like").count() == 1 and pg.evaluate("document.activeElement.type") == "email" and f.get_attribute("aria-invalid") == "true")
    f.fill("asha@gmial.com"); s.get_by_role("checkbox").focus(); check("signup: slip noticed", "asha@gmail.com" in s.locator(".lkl-signup__typo").inner_text()); btn(s, "Use it").click(); check("signup: and fixed", f.input_value() == "asha@gmail.com")
    send.click(); check("signup: needs the box ticked", s.get_by_text("Tick the box to carry on").count() == 1); s.get_by_role("checkbox").check()
    f.fill("fail@example.com"); send.click(); check("signup: sending", btn(s, "Sending").count() == 1); pg.wait_for_timeout(900); check("signup: failure keeps the address", s.get_by_text("didn’t go through").count() == 1 and f.input_value() == "fail@example.com")
    f.fill("old@example.com"); send.click(); pg.wait_for_timeout(900); check("signup: already on the list, focus on the answer", s.get_by_text("already on the list").count() >= 1 and "already" in pg.evaluate("document.activeElement.textContent"))
    btn(s, "Start again").click(); f.fill("new@example.com"); s.get_by_role("checkbox").check(); f.press("Enter"); pg.wait_for_timeout(900); check("signup: Enter sends", s.get_by_text("You’re on the list").count() == 1)
    # ---- price
    s = go(pg, "price-estimator"); n = s.get_by_role("textbox"); price = lambda: s.locator(".lkl-price__sum").inner_text().replace("\n", " ")
    check("price: 120 students", "₹1,020" in price(), price()); n.fill("१००"); check("price: Hindi digits", "₹840" in price(), price()); n.fill("20"); check("price: free tier", "₹0" in price()); n.fill("900"); check("price: past the last tier", "Let’s talk" in price() and s.get_by_role("link", name="Write to us").count() == 1); n.fill(""); n.blur(); check("price: empty goes back to the lowest", n.input_value() == "1")
    r = s.get_by_role("slider"); r.focus(); pg.keyboard.press("End"); check("price: slider and box agree", n.input_value() == "500" and "₹4,440" in price()); s.get_by_text("How it adds up").click(); check("price: the working", "400 students × ₹9" in s.locator("details").inner_text(), s.locator("details").inner_text())
    # ---- tabs, before and after, video
    s = go(pg, "feature-tabs"); s.get_by_role("tab").first.focus(); pg.keyboard.press("ArrowDown"); check("tabs: arrow keys", s.get_by_role("tabpanel").inner_text().startswith("Hindi and English") and pg.evaluate("document.activeElement.textContent") == "In your language"); pg.keyboard.press("End"); check("tabs: End", s.get_by_role("tab", selected=True).inner_text() == "Yours to keep")
    s = go(pg, "before-after"); r = s.get_by_role("slider"); r.focus(); [pg.keyboard.press("ArrowRight") for _ in range(5)]; check("before/after: keys move it and it says so", r.get_attribute("aria-valuetext") == "55% February, 45% October", r.get_attribute("aria-valuetext")); bb = s.locator(".lkl-ba").bounding_box(); pg.mouse.click(bb["x"] + bb["width"] * 0.2, bb["y"] + 80); check("before/after: press anywhere", abs(int(r.input_value()) - 20) <= 4, r.input_value())
    s = go(pg, "video-embed"); check("video: nothing asked of YouTube before play", not pg.out and s.locator("iframe").count() == 0); btn(s, "Play: A walk round the lake, 10 min").click(); pg.wait_for_timeout(500); check("video: plays from the no-cookie address, focus inside", pg.out and pg.out[0].startswith("https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ") and pg.evaluate("document.activeElement.tagName") == "IFRAME", pg.out)
    # ---- quotes, countdown
    s = go(pg, "testimonials"); btn(s, "Read all of it").click(); check("quotes: long one opens", s.locator("blockquote[data-fold]").count() == 0); check("quotes: Hindi is marked", s.locator("blockquote[lang=hi]").count() == 1)
    s.get_by_text("Row", exact=True).click(); pg.wait_for_timeout(200); x = lambda: s.locator(".lkl-quotes ul").evaluate("e => e.scrollLeft"); check("quotes row: starts at the start", btn(s, "Previous").is_disabled()); btn(s, "Next").click(); pg.wait_for_timeout(900); check("quotes row: moves on", x() > 200 and btn(s, "Previous").is_enabled()); s.get_by_text("Just one").click(); pg.wait_for_timeout(200); check("quotes: one alone is set large", float(s.locator("blockquote").evaluate("e => parseFloat(getComputedStyle(e).fontSize)")) > 24 and s.locator(".lkl-quotes__nav").count() == 0)
    s = go(pg, "countdown", 1200); check("countdown: real date written out", "14 April 2027" in s.inner_text() and re.search(r"\d+ days?, \d+ hours?, \d+ minutes?", s.get_by_role("timer").get_attribute("aria-label"))); s.get_by_text("It’s time").click(); pg.wait_for_timeout(150); check("countdown: over", s.get_by_text("Summer bookings are open").count() == 1 and s.get_by_role("timer").count() == 0)
    # ---- compare
    s = go(pg, "plan-compare"); pg.set_viewport_size({"width": 1600, "height": 1000}); pg.wait_for_timeout(200); check("compare: all plans when there's room", s.locator("thead th:visible").count() == 4 and not s.locator(".lkl-compare__pick").is_visible())
    # ---- header over a photo
    s = go(pg, "landing-homestay"); hd = s.locator(".lkl-header"); check("header: see-through at the top", hd.get_attribute("data-solid") is None); pg.mouse.move(700, 600); pg.mouse.wheel(0, 900); pg.wait_for_timeout(700); check("header: solid once scrolled", hd.get_attribute("data-solid") is not None)
    s = go(pg, "landing-product"); d = btn(s, "Diya Rawat"); d.click(); check("product page: the register works", d.get_attribute("aria-pressed") == "true" and s.get_by_text("3 of 6 here").count() == 1 and s.get_by_text("3 parents get a message").count() == 1)
    check("no errors", not pg.errs, pg.errs[:3]); pg.context.close()

    # ---- without JavaScript motion, on a phone
    kw = {} if engine == "firefox" else {"is_mobile": True, "has_touch": True}
    pg = page(360, 740, **kw); wide = []; cut = []
    for i in IDS:
        s = go(pg, i, 600)
        if pg.evaluate("document.documentElement.scrollWidth - innerWidth") > 0: wide.append(i)
        cut += [i + ": " + z for z in pg.evaluate("""() => { const s = document.querySelector('.g-stagebody').getBoundingClientRect(); return [...document.querySelectorAll('.g-stagebody [class*=lkl-], .g-stagebody [class*=lkl-] *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 2 && !e.closest('.lk-sr-only, [role=tablist], .lk-marquee, [class*=marquee], .lkl-quotes[data-layout=row], .b11-pick, .lkl-sticky, svg') && r.right > s.right + 1; }).slice(0, 2).map(e => e.tagName + '.' + (e.getAttribute('class') || '')); }""")]
    check("360 px: nothing sticks out of any page", not wide and not cut, (wide, cut[:6]))
    s = go(pg, "plan-compare"); check("phone compare: one plan at a time", s.locator("thead th:visible").count() == 2 and "200" in s.locator("table").inner_text()); s.get_by_label("Plan to show").select_option("org"); check("phone compare: another plan", "No limit" in s.locator("table").inner_text() and "200" not in s.locator("table").inner_text())
    tb = s.locator("table").bounding_box(); td = s.locator("tbody td:visible").last.bounding_box(); check("phone compare: uses the full width", abs((td["x"] + td["width"]) - (tb["x"] + tb["width"])) < 3)
    s = go(pg, "landing-header"); m = btn(s, "Menu"); check("phone header: links folded away", not s.get_by_role("link", name="Rooms").is_visible()); m.click(); check("phone header: opens", s.get_by_role("link", name="Rooms").is_visible()); pg.keyboard.press("Escape"); check("phone header: Escape closes, focus back on the button", not s.get_by_role("link", name="Rooms").is_visible() and pg.evaluate("document.activeElement.getAttribute('aria-label')") == "Menu")
    s = go(pg, "landing-homestay"); bar = s.locator(".lkl-sticky"); check("sticky button: away while the hero shows", bar.get_attribute("data-on") is None); s.get_by_text("Eat what’s growing").scroll_into_view_if_needed(); pg.wait_for_timeout(700); check("sticky button: shows after it", bar.get_attribute("data-on") is not None); s.get_by_text("A made-up homestay").scroll_into_view_if_needed(); pg.wait_for_timeout(700); check("sticky button: gone at the footer", bar.get_attribute("data-on") is None)
    check("phone: no errors", not pg.errs, pg.errs[:3])
    print(f"{ok}/{ok + bad} passed"); b.close(); sys.exit(1 if bad else 0)
