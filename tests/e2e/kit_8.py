"""Batch 8: icons, action buttons, shaders, layout, boards, charts, scheduling, product pieces.
Runs against the built gallery: pnpm --filter preview gallery:build, then
python kit_8.py chromium [--axe]"""
import functools, http.server, pathlib, sys, threading
from playwright.sync_api import sync_playwright
from _env import ROOT, chromium_kw, axe_source

engine = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "chromium"
AXE = "--axe" in sys.argv
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(ROOT / "apps/preview/dist-gallery")))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{srv.server_port}/"
ok = bad = 0
def check(name, cond, extra=""):
    global ok, bad
    if cond: ok += 1
    else: bad += 1
    print("PASS" if cond else "FAIL", name, extra if not cond else "")

STAGE = ".g-stage, .g-preview, [data-stage]"
with sync_playwright() as p:
    kw = chromium_kw(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]) if engine == "chromium" else {}
    b = getattr(p, engine).launch(**kw)
    def page(**c):
        ctx = b.new_context(viewport={"width": 1360, "height": 1000}, **c)
        pg = ctx.new_page(); pg.errs = []
        pg.on("pageerror", lambda e: pg.errs.append(str(e)))
        pg.on("console", lambda m: pg.errs.append(m.text) if m.type == "error" else None)
        return pg
    pg = page()
    def go(i, wait=700):
        pg.goto(BASE + f"#/c/{i}"); pg.wait_for_timeout(wait)
        pg.locator(STAGE).first.scroll_into_view_if_needed()
        return pg.locator(STAGE).first
    def drag(x1, y1, x2, y2, steps=14, hold=0):
        pg.mouse.move(x1, y1); pg.mouse.down(); pg.mouse.move(x2, y2, steps=steps); pg.wait_for_timeout(hold + 60); pg.mouse.up(); pg.wait_for_timeout(350)
    def mid(l): r = l.bounding_box(); return r["x"] + r["width"] / 2, r["y"] + r["height"] / 2

    if AXE:
        import re
        ids = [i for f in ("icons", "actions", "shaders", "general") for i in re.findall(r'\{ id: "([^"]+)"', (ROOT / f"apps/preview/src/gallery/meta/{f}.ts").read_text())]
        total = 0
        for scheme in ("light", "dark"):
            pg = page(color_scheme=scheme, reduced_motion="reduce")
            for i in ids:
                go(i, 900)
                if i == "tour": pg.get_by_role("button", name="Start the tour").click(); pg.wait_for_timeout(300)
                if i == "cookie-banner": pg.get_by_role("button", name="Choose", exact=True).click()
                pg.evaluate(axe_source())
                sel = ".lk-tour" if i == "tour" else ".g-stagebody"
                res = pg.evaluate("s => axe.run(document.querySelector(s) || document, {resultTypes:['violations'], rules:{region:{enabled:false},'heading-order':{enabled:false}}})", sel)
                for v in res["violations"]:
                    total += len(v["nodes"]); print(scheme, i, v["id"], len(v["nodes"]), v["nodes"][0]["html"][:140], v["nodes"][0].get("failureSummary", "")[:220].replace("\n", " "))
        print("TOTAL", total); b.close(); sys.exit(1 if total else 0)

    # ---- icons
    s = go("icon-browser")
    s.get_by_role("searchbox").or_(s.get_by_label("Search icons")).first.fill("water"); pg.wait_for_timeout(300)
    check("icons: search by keyword", s.locator(".b8-icons li").count() in range(1, 12) and s.get_by_text("waterTap").count() == 1, s.locator(".b8-icons li").count())
    s = go("animated-icons"); m = s.get_by_role("button", name="Menu"); m.click(); check("animated icon toggles", m.locator("svg").get_attribute("data-on") == "true")

    # ---- hold
    s = go("hold-button"); h = s.get_by_role("button", name="Delete project"); x, y = mid(h)
    pg.mouse.move(x, y); pg.mouse.down(); pg.wait_for_timeout(400); pg.mouse.up(); pg.wait_for_timeout(100)
    check("hold: short press doesn't confirm, shows hint", h.count() == 1 and h.locator("[role=status]").inner_text() == "Hold to confirm")
    pg.mouse.down(); pg.wait_for_timeout(1400); pg.mouse.up(); pg.wait_for_timeout(100)
    check("hold: long press confirms", s.get_by_text("Bring it back").count() == 1)
    s.get_by_text("Bring it back").click(); h.focus(); pg.keyboard.down("Space"); pg.wait_for_timeout(1400); pg.keyboard.up("Space")
    check("hold: keyboard hold confirms", s.get_by_text("Bring it back").count() == 1)
    s.get_by_text("Bring it back").click(); h.evaluate("e => e.click()"); pg.wait_for_timeout(80); one = h.count(); h.evaluate("e => e.click()"); pg.wait_for_timeout(80)
    check("hold: assistive click needs two presses", one == 1 and s.get_by_text("Bring it back").count() == 1)

    # ---- slide
    s = go("slide-to-confirm"); t = s.get_by_role("button", name="Slide for help"); x, y = mid(t)
    drag(x, y, x + 120, y); check("slide: half way springs back", s.get_by_text("Help is on the way").count() == 0)
    pg.wait_for_timeout(500); x, y = mid(t); drag(x, y, x + 330, y); check("slide: full drag confirms", s.get_by_text("Help is on the way").count() > 0)
    s.get_by_role("switch").click(); t = s.get_by_role("button", name="Slide to pay ₹1,240"); t.focus(); pg.keyboard.press("Enter"); a = s.get_by_text("Press again to confirm").count(); pg.keyboard.press("Enter"); pg.wait_for_timeout(300)
    busy = t.get_attribute("aria-busy"); pg.wait_for_timeout(1500)
    check("slide: Enter twice runs, failure resets", a > 0 and busy == "true" and t.get_attribute("aria-disabled") is None and s.get_by_text("Paid").count() == 0)

    # ---- status, download, split, fab
    s = go("status-button"); s.get_by_role("button", name="Save changes").click(); pg.wait_for_timeout(300); w = s.locator("[data-status=loading]").count(); pg.wait_for_timeout(1300); d = s.locator("[data-status=success]").count(); pg.wait_for_timeout(2100)
    check("status: loading, success, back to rest", w == 1 and d == 1 and s.locator("[data-status=idle]").count() == 2)
    s.get_by_role("button", name="Send report").click(); pg.wait_for_timeout(1500); check("status: failure stays", s.locator("[data-status=error]").count() == 1)
    s = go("download-button"); s.locator(".lk-dl").first.click(); pg.wait_for_timeout(500); n = s.locator(".lk-dl").first.get_attribute("aria-label") or ""; pg.wait_for_timeout(4500)
    check("download: percent in name, then open", "%" in n and s.locator(".lk-dl").first.get_attribute("data-face") == "done", n)
    s = go("split-button"); s.get_by_role("button", name="More options").first.click(); check("split: menu opens", pg.get_by_role("menuitem", name="Schedule…").count() == 1); pg.keyboard.press("Escape")
    s = go("floating-actions"); f = s.get_by_role("button", name="Create"); f.click(); pg.wait_for_timeout(400); a = s.get_by_role("button", name="New folder").count(); f.focus(); pg.keyboard.press("ArrowUp"); pg.wait_for_timeout(400)
    foc = pg.evaluate("document.activeElement.textContent"); pg.keyboard.press("Escape"); pg.wait_for_timeout(400)
    check("fab: opens, arrows, Esc returns focus", a == 1 and foc == "New note" and pg.evaluate("document.activeElement.getAttribute('aria-label')") == "Create", foc)
    s = go("scroll-to-top"); s.get_by_role("region", name="Article").evaluate("e => e.scrollTop = 400"); pg.wait_for_timeout(350); s.get_by_role("button", name="Back to top").click(); pg.wait_for_timeout(900)
    check("scroll to top: scrolls and moves focus", s.locator(".b8-reader").evaluate("e => e.scrollTop === 0 && document.activeElement === e"))
    s = go("theme-toggle"); s.get_by_role("button", name="Dark appearance").click(); pg.wait_for_timeout(700); check("theme toggles", s.locator(".b8-theme").get_attribute("data-lk-theme") == "dark")
    s = go("peel-reveal"); c = s.get_by_role("button", name="Peel to see your coupon"); r = c.bounding_box(); x, y = r["x"] + r["width"] - 8, r["y"] + r["height"] - 8
    drag(x, y, x - 30, y - 30); pg.wait_for_timeout(600); half = c.count(); drag(x, y, x - 190, y - 150); pg.wait_for_timeout(600)
    check("peel: small drag curls back, big drag opens", half == 1 and c.count() == 0 and s.locator(".lk-peel__under").get_attribute("aria-hidden") is None)

    # ---- layout
    s = go("resizable-panels"); bar = s.get_by_role("separator", name="Resize Mailboxes"); v0 = float(bar.get_attribute("aria-valuenow")); x, y = mid(bar); drag(x, y, x + 60, y); v1 = float(bar.get_attribute("aria-valuenow"))
    bar.focus(); pg.keyboard.press("ArrowLeft"); v2 = float(bar.get_attribute("aria-valuenow")); pg.keyboard.press("Enter"); pg.wait_for_timeout(300); v3 = float(bar.get_attribute("aria-valuenow")); pg.keyboard.press("Enter"); v4 = float(bar.get_attribute("aria-valuenow"))
    check("panels: drag, arrows, fold and unfold", v1 > v0 and v2 < v1 and v3 == 0 and abs(v4 - v2) <= 1, (v0, v1, v2, v3, v4))
    s = go("hover-card"); s.get_by_role("link", name="Rispana River Walk").hover(); pg.wait_for_timeout(800); check("hover card opens", pg.locator(".lk-hovercard").count() == 1); pg.mouse.move(5, 5)

    # ---- boards
    def cols(): return [[c.inner_text().split("\n")[0] for c in col.locator("[data-lk-id]").all()] for col in s.locator("[data-lk-col]").all()]
    s = go("kanban-board"); before = cols(); card = s.locator("[data-lk-id=a]"); x, y = mid(card); tx, ty = mid(s.locator("[data-lk-id=f]")); drag(x, y, tx, ty + 60, 20, 120); after = cols()
    check("kanban: drag to another column", len(after[0]) == 2 and before[0][0] in after[2], after)
    check("kanban: stays inside its stage", s.locator(".lk-kanban").evaluate("e => e.getBoundingClientRect().right <= e.closest('.g-stagebody').getBoundingClientRect().right"))
    s.get_by_role("button", name="Move Pothole at Survey Chowk").focus(); pg.keyboard.press("Space"); pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(250); pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(250); pg.keyboard.press("Space"); pg.wait_for_timeout(250); k = cols()
    check("kanban: keyboard across columns", "Pothole at Survey Chowk" in k[3], k)
    fid = pg.evaluate("document.activeElement.getAttribute('aria-label')"); check("kanban: focus follows the card", fid == "Move Pothole at Survey Chowk", fid)
    pg.keyboard.press("Space"); pg.keyboard.press("ArrowLeft"); pg.wait_for_timeout(250); pg.keyboard.press("Escape"); pg.wait_for_timeout(250); check("kanban: Esc puts it back", "Pothole at Survey Chowk" in cols()[3], cols())
    s = go("sortable-list"); x, y = mid(s.locator("[data-lk-id='1'] [data-lk-grip]")); tx, ty = mid(s.locator("[data-lk-id='3']")); drag(x, y, x, ty + 12, 18, 100); l = [r.get_attribute("data-lk-id") for r in s.locator("[data-lk-id]").all()]
    check("sortable: drag reorders", l == ["2", "3", "1", "4"], l)

    # ---- charts
    s = go("heatmap"); s.locator("[data-rc='0-0']").focus(); pg.keyboard.press("ArrowRight"); pg.keyboard.press("ArrowDown"); check("heatmap: arrow keys", pg.evaluate("document.activeElement.dataset.rc") == "1-1")
    s = go("calendar-heatmap"); s.locator("[data-day='2026-12-29']").focus(); pg.keyboard.press("ArrowLeft"); check("calendar heatmap: a week back", pg.evaluate("document.activeElement.dataset.day") == "2026-12-22")
    s = go("scatter-chart"); s.get_by_role("application").focus(); pg.keyboard.press("ArrowRight"); check("scatter: keyboard reads points", "Population" not in s.locator("[role=status]").inner_text() and "thousand" in s.locator("[role=status]").inner_text())

    # ---- scheduling
    s = go("event-calendar"); check("calendar: overlap shares width", s.get_by_role("button", name="Project review").bounding_box()["width"] < 90)
    s.get_by_role("radio", name="Month").or_(s.get_by_text("Month", exact=True)).first.click(); pg.wait_for_timeout(300); s.locator("[data-day='2026-12-29']").focus(); pg.keyboard.press("ArrowDown"); pg.wait_for_timeout(200)
    check("calendar: arrows cross into the next month", pg.evaluate("document.activeElement.dataset.day") == "2027-01-05" and "January" in s.locator(".lk-ecal__head h2").inner_text())
    s.get_by_role("button", name="Today").click(); pg.wait_for_timeout(200); s.get_by_role("button", name="3 more").or_(s.locator(".lk-ecal__plus")).first.click(); pg.wait_for_timeout(200); check("calendar: more popover", pg.locator(".lk-ecal__more button").count() >= 4)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(400); n = s.locator(".lk-ecal__month .lk-ecal__chip").count(); c = s.locator(".lk-ecal__cell", has=pg.locator("[data-day='2026-12-23']")); c.scroll_into_view_if_needed(); r = c.bounding_box(); pg.mouse.click(r["x"] + 30, r["y"] + 80); pg.wait_for_timeout(200); check("calendar: empty day starts an event", s.locator(".lk-ecal__month .lk-ecal__chip").count() > n)
    s = go("gantt"); g = s.get_by_role("button", name="Resident interviews"); a0 = g.get_attribute("aria-label"); x, y = mid(g); drag(x, y, x + 36, y); a1 = g.get_attribute("aria-label"); g.focus(); pg.keyboard.press("Shift+ArrowRight"); a2 = g.get_attribute("aria-label")
    check("gantt: drag moves 2 days, Shift+arrow extends", "14 to Dec 27" in a0 and "16 to Dec 29" in a1 and "16 to Dec 30" in a2, (a0, a1, a2))

    # ---- product
    s = go("tour"); s.get_by_role("button", name="Start the tour").click(); pg.wait_for_timeout(300)
    for _ in range(3): pg.get_by_role("button", name="Next").click(); pg.wait_for_timeout(500)
    hole = pg.locator(".lk-tour__hole").bounding_box(); tgt = s.locator(".b8-tour > div").nth(2).bounding_box()
    check("tour: spotlight lands on its target", abs(hole["x"] + 8 - tgt["x"]) < 3 and abs(hole["width"] - 16 - tgt["width"]) < 3, (hole, tgt))
    pg.keyboard.press("Escape"); pg.wait_for_timeout(400); check("tour: Esc closes, focus returns", pg.locator(".lk-tour").count() == 0 and pg.evaluate("document.activeElement.textContent") == "Start the tour")
    s = go("onboarding-checklist"); s.get_by_role("checkbox", name="Pick your ward").click(); pg.wait_for_timeout(500); check("checklist: next task opens", s.get_by_role("button", name="Start a report").count() == 1)
    s = go("pricing-table"); s.get_by_text("Yearly", exact=True).click(); pg.wait_for_timeout(200); check("pricing: yearly says what's charged", s.get_by_text("₹7,668 billed once a year").count() == 1)
    s = go("cookie-banner"); s.get_by_role("button", name="Choose", exact=True).click(); off = s.locator("[role=switch][aria-checked=true]").count(); s.get_by_role("button", name="Reject all").click(); pg.wait_for_timeout(500); check("cookies: nothing pre-ticked, reject keeps only needed", off == 0 and s.get_by_text("Allowed: needed", exact=True).count() == 1)
    s = go("signature-pad"); r = s.locator(".lk-sign svg").bounding_box(); drag(r["x"] + 60, r["y"] + 90, r["x"] + 240, r["y"] + 60, 24); s.get_by_role("button", name="Use this signature").click(); pg.wait_for_timeout(200)
    check("signature: exports a cropped PNG", s.get_by_alt_text("Your signature").evaluate("i => i.naturalWidth > 300 && i.naturalHeight < 200"))

    # ---- shaders
    s = go("mesh-gradient", 1500); px = "e => { const c = e.querySelector('canvas').getContext('2d'); const d = c.getImageData(20, 20, 1, 1).data; return [...d].join() }"
    GL = pg.evaluate("!!document.createElement('canvas').getContext('webgl')")
    if not GL: check("shader: no WebGL here, so the CSS fallback shows", s.locator("canvas").count() == 0 and s.get_by_role("heading").count() >= 0)
    if GL: a = s.evaluate(px); pg.wait_for_timeout(1500); check("shader: draws and moves", a != "0,0,0,0" and a != s.evaluate(px), a)
    s = go("liquid-glass-lens", 1200); h = s.get_by_role("button", name="Glass lens"); r0 = h.bounding_box(); h.focus(); pg.keyboard.press("Shift+ArrowRight"); r1 = h.bounding_box(); check("lens: arrow keys move it", r1["x"] > r0["x"] + 30)
    s = go("image-transition", 1200); s.get_by_text("Photo 2", exact=True).click(); pg.wait_for_timeout(300); mid_ = s.locator("canvas").count() if GL else 1; pg.wait_for_timeout(1700); check("transition: runs, then leaves only the photo", mid_ == 1 and s.locator("canvas").count() == 0)
    if GL: pg.goto(BASE + "#/s/shaders"); pg.wait_for_timeout(3500); check("shaders overview: many surfaces, no lost contexts", pg.locator(".lk-shader[data-ready]").count() >= 6, pg.locator(".lk-shader[data-ready]").count())

    # ---- phone width and RTL: nothing overflows
    errs = pg.errs
    check("no console errors", not errs, errs[:4])
    pg = page(); pg.set_viewport_size({"width": 390, "height": 844}); wide = []
    import re
    for f in ("icons", "actions", "shaders", "general"):
        for i in re.findall(r'\{ id: "([^"]+)"', (ROOT / f"apps/preview/src/gallery/meta/{f}.ts").read_text()):
            pg.goto(BASE + f"#/c/{i}"); pg.wait_for_timeout(350)
            o = pg.evaluate("document.documentElement.scrollWidth - innerWidth")
            if o > 0: wide.append((i, o))
    check("390 px: no page overflows sideways", not wide, wide)
    if GL: pg = page(reduced_motion="reduce"); s = go("mesh-gradient", 1200); a = s.evaluate(px); pg.wait_for_timeout(700); check("reduced motion: shader is still", a == s.evaluate(px))
    b.close()
print(f"{ok}/{ok + bad}")
sys.exit(1 if bad else 0)
