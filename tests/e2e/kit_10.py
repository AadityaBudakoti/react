"""Batch 10: the 3D set, with WebGL and without. Runs against the built gallery:
pnpm --filter preview gallery:build, then python kit_10.py chromium [--axe]"""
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
IDS = ["globe-3d", "pin-map-3d", "image-ring", "dice-3d", "coin-flip-3d"]
NOGL = "HTMLCanvasElement.prototype.getContext = (o => function (t, ...a) { return /webgl/.test(t) ? null : o.call(this, t, ...a); })(HTMLCanvasElement.prototype.getContext)"
ok = bad = 0
def check(name, cond, extra=""):
    global ok, bad
    ok, bad = ok + bool(cond), bad + (not cond)
    print("PASS" if cond else "FAIL", name, extra if not cond else "")

with sync_playwright() as p:
    b = getattr(p, engine).launch(**(chromium_kw() if engine == "chromium" else {}))
    def page(gl=True, w=1100, **c):
        pg = b.new_context(viewport={"width": w, "height": 1000}, **c).new_page(); pg.errs = []
        pg.on("pageerror", lambda e: pg.errs.append(str(e))); pg.on("console", lambda m: pg.errs.append(m.text) if m.type == "error" and "WebGL" not in m.text else None)
        if not gl: pg.add_init_script(NOGL)
        return pg
    def go(pg, i, wait=900):
        pg.goto(BASE + f"#/c/{i}"); pg.wait_for_timeout(wait); s = pg.locator(".g-stagebody").first; s.scroll_into_view_if_needed(); pg.mouse.move(2, 2); return s
    btn = lambda s, n, **k: s.get_by_role("button", name=n, **k)

    if AXE:
        total = 0
        for scheme in ("light", "dark"):
            for gl in (True, False):
                pg = page(gl, color_scheme=scheme, reduced_motion="reduce")
                for i in IDS:
                    s = go(pg, i, 1800)
                    if i == "globe-3d": btn(s, "Next place").click()
                    if i == "coin-flip-3d": s.get_by_text("Server doesn’t answer").click(); btn(s, "Flip the coin").click(); pg.wait_for_timeout(1000)
                    if i == "dice-3d": btn(s, "Roll 2 dice").click()
                    pg.wait_for_timeout(400); pg.evaluate(axe_source())
                    for v in pg.evaluate("() => axe.run(document.querySelector('.g-stagebody'), {resultTypes:['violations'], rules:{region:{enabled:false}}})")["violations"]:
                        total += len(v["nodes"]); print(scheme, gl, i, v["id"], len(v["nodes"]), v["nodes"][0]["html"][:160], v["nodes"][0].get("failureSummary", "")[:160].replace("\n", " "))
        print("TOTAL", total); b.close(); sys.exit(1 if total else 0)

    probe = page(); probe.goto(BASE); GL = probe.evaluate("!!document.createElement('canvas').getContext('webgl2')"); probe.context.close()
    for gl in ([True, False] if GL else [False]):
        n = "webgl" if gl else "flat"; pg = page(gl)
        # ---- globe
        s = go(pg, "globe-3d", 2500 if gl else 900); g = s.locator(".lk-globe"); check(f"{n} globe: right version", g.get_attribute("data-mode") == ("3d" if gl else "2d"))
        tr = lambda i="blr": s.locator(f"[data-place={i}]").evaluate("e => e.style.transform"); a = tr(); pg.wait_for_timeout(500); check(f"{n} globe: turns by itself", a != tr())
        btn(s, "Pause the globe").click(); pg.mouse.move(2, 2); pg.evaluate("document.activeElement.blur()"); pg.wait_for_timeout(1600); a = tr(); pg.wait_for_timeout(500); check(f"{n} globe: pause stops it", a == tr(), (a, tr()))
        back = s.locator("[data-place=nyc]"); check(f"{n} globe: far pin can't be pressed", back.evaluate("e => e.hasAttribute('data-back') && getComputedStyle(e).pointerEvents === 'none'"))
        s.locator("[data-place=ddn]").focus(); [pg.keyboard.press("ArrowRight") for _ in range(5)]; pg.wait_for_timeout(1500); check(f"{n} globe: arrow keys reach New York and bring it round", pg.evaluate("document.activeElement.dataset.place") == "nyc" and not back.evaluate("e => e.hasAttribute('data-back')"))
        pg.keyboard.press("Enter"); check(f"{n} globe: Enter chooses it", s.locator(".lk-globe__foot b").inner_text() == "New York"); btn(s, "Next place").click(); check(f"{n} globe: next", s.locator(".lk-globe__foot b").inner_text() == "Tokyo"); pg.wait_for_timeout(1300)
        r = s.locator(".lk-globe__stage").bounding_box(); a = tr("tyo"); x, y = r["x"] + r["width"] / 2, r["y"] + r["height"] * 0.7; pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x - 90, y, steps=8); pg.mouse.up(); check(f"{n} globe: drag turns it, without choosing", a != tr("tyo") and s.locator(".lk-globe__foot b").inner_text() == "Tokyo")
        check(f"{n} globe: one Tab stop; routes listed", s.locator("[data-place][tabindex='0']").count() == 1 and "Dehradun to Berlin" in s.locator(".lk-globe > .lk-sr-only").inner_text())
        # ---- pin map
        s = go(pg, "pin-map-3d", 2500 if gl else 900); foot = lambda: s.locator(".lk-pmap__foot p").inner_text().replace("\n", " "); check(f"{n} map: right version", s.locator(".lk-pmap").get_attribute("data-mode") == ("3d" if gl else "2d"))
        k = s.locator(".lk-pmap__key"); k.focus(); a = foot(); pg.keyboard.press("ArrowRight"); c = foot(); pg.keyboard.press("ArrowLeft"); check(f"{n} map: arrow keys go to a neighbour", a != c and "Ward" in c, (a, c)); pg.keyboard.press("Home"); pg.keyboard.press("Enter"); check(f"{n} map: Enter chooses", s.locator("[role=option][aria-selected=true]").inner_text().startswith("Ward 1,"))
        check(f"{n} map: no data isn't zero", s.locator("[role=option]", has_text="No data").count() == 2 and s.locator("[role=option]", has_text=": 0 open").count() == 1)
        r = k.bounding_box(); pg.evaluate("document.activeElement.blur()"); pg.mouse.click(r["x"] + r["width"] * 0.5, r["y"] + r["height"] * 0.5); c = s.locator("[role=option][aria-selected=true]").inner_text(); check(f"{n} map: click picks what's under the pointer", c.startswith("Ward 12"), c)
        pin = lambda: s.locator("[data-pin=water]").evaluate("e => e.style.transform"); a = pin(); btn(s, "Turn left").click(); pg.wait_for_timeout(900); check(f"{n} map: button turns it", a != pin()); btn(s, "Town nursery").focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(200); check(f"{n} map: pin opens", pg.get_by_text("Opens Town nursery").count() >= 1)
        # ---- dice and coin
        s = go(pg, "dice-3d", 2500 if gl else 900); roll = btn(s, "Roll 2 dice"); say = lambda: s.locator(".lk-toss__say").inner_text(); check(f"{n} dice: right version", s.locator(".lk-toss").get_attribute("data-mode") == ("3d" if gl else "2d"))
        roll.evaluate("e => { e.click(); e.click(); e.click(); }"); check(f"{n} dice: rolling", say() == "Rolling"); pg.wait_for_timeout(2100); m = re.match(r"You rolled (\d) and (\d), (\d+) in all", say())
        check(f"{n} dice: result adds up; three presses roll once", m and int(m[1]) + int(m[2]) == int(m[3]) and s.get_by_text("Last totals").inner_text() == f"Last totals: {m[3]}", say())
        s.locator(".lk-seg__item").nth(3).click(); btn(s, "Roll 5 dice").click(); pg.wait_for_timeout(2300); check(f"{n} dice: more dice", len(re.findall(r"\d", say().split(" in all")[0].rsplit(",", 1)[0])) == 5, say())
        s = go(pg, "coin-flip-3d", 2500 if gl else 900); btn(s, "Flip the coin").click(); pg.wait_for_timeout(2000); check(f"{n} coin: lands", say() in ("It’s heads", "It’s tails"), say()); s.get_by_text("Server doesn’t answer").click(); btn(s, "Flip the coin").click(); pg.wait_for_timeout(300); check(f"{n} coin: waits", say() == "Flipping"); pg.wait_for_timeout(1000); check(f"{n} coin: failure can be tried again", "didn’t go through" in say()); btn(s, "Flip the coin").click(); pg.wait_for_timeout(200); check(f"{n} coin: tries again", say() == "Flipping")
        if gl:
            pg.goto(BASE + "#/c/globe-3d"); pg.wait_for_timeout(2500); s = pg.locator(".g-stagebody").first; s.locator(".lk-globe__gl canvas").evaluate("c => (c.getContext('webgl2') || c.getContext('webgl')).getExtension('WEBGL_lose_context').loseContext()"); pg.wait_for_timeout(700); check("lost graphics context: the flat globe takes over", s.locator(".lk-globe").get_attribute("data-mode") == "2d" and s.locator("canvas.lk-globe__flat").count() == 1)
        check(f"{n}: no errors", not pg.errs, pg.errs[:3]); pg.context.close()

    # ---- faces shown match the number, in the flat dice (readable from the page)
    pg = page(False); s = go(pg, "dice-3d"); good = True
    for _ in range(6):
        btn(s, "Roll 2 dice").click(); pg.wait_for_timeout(1900); want = [int(z) for z in re.findall(r"\d", s.locator(".lk-toss__say").inner_text())[:2]]
        tops = pg.evaluate("""() => [...document.querySelectorAll('.g-stagebody .lk-dice__cube')].map(c => [...c.children].map(f => { const r = f.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(c).transform).multiply(new DOMMatrix(getComputedStyle(f).transform)); return [+f.dataset.f, m.m32]; }).sort((a, b) => a[1] - b[1])[0][0])""")
        good = good and tops == want
    check("flat dice: the top face is the number reported", good, (tops, want))

    # ---- ring
    pg = page(); s = go(pg, "image-ring"); cap = lambda: s.locator(".lk-imgring__foot p").inner_text(); btn(s, "Previous").click(); check("ring: goes round past the start", cap() == "First snow"); s.locator("[tabindex='0']").first.focus(); pg.wait_for_timeout(700)
    s.locator("li button[tabindex='0']").focus(); pg.keyboard.press("ArrowRight"); pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(700); check("ring: arrow keys, focus follows", cap() == "Tea garden, second flush" and pg.evaluate("document.activeElement.getAttribute('aria-current')") == "true", cap())
    r = s.locator(".lk-imgring__stage").bounding_box(); x, y = r["x"] + r["width"] / 2, r["y"] + r["height"] / 2; pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x - 180, y, steps=14); pg.wait_for_timeout(150); pg.mouse.up(); pg.wait_for_timeout(800); check("ring: a slow drag of one picture moves one, and doesn't open", cap() == "The river after rain" and pg.get_by_text("Opens “").count() == 0, cap())
    pg.mouse.click(x, y); pg.wait_for_timeout(150); check("ring: the one in front opens", pg.get_by_text("Opens “The river after rain”").count() >= 1)
    s.get_by_text("4", exact=True).click(); pg.wait_for_timeout(200); check("ring: four stop at the ends", btn(s, "Previous").is_disabled()); s.get_by_text("1", exact=True).click(); pg.wait_for_timeout(200); check("ring: one needs no buttons", btn(s, "Next").count() == 0)
    check("ring: no errors", not pg.errs, pg.errs[:3])

    # ---- reduced motion and phones
    pg = page(reduced_motion="reduce"); s = go(pg, "globe-3d", 2200); tr = lambda: s.locator("[data-place=blr]").evaluate("e => e.style.transform"); a = tr(); pg.wait_for_timeout(600); check("reduced motion: globe is still, no pause button", a == tr() and btn(s, "Pause the globe").count() == 0)
    s = go(pg, "dice-3d", 1500); btn(s, "Roll 2 dice").click(); pg.wait_for_timeout(120); check("reduced motion: result at once", s.locator(".lk-toss__say").inner_text().startswith("You rolled"))
    pg = page(w=360, **({} if engine == "firefox" else {"is_mobile": True, "has_touch": True})); wide = []
    for i in IDS:
        go(pg, i, 900)
        if pg.evaluate("document.documentElement.scrollWidth - innerWidth") > 0: wide.append(i)
    check("360 px: nothing sticks out", not wide, wide)
    print(f"{ok}/{ok + bad} passed{'' if GL else ' (no WebGL in this browser here)'}"); b.close(); sys.exit(1 if bad else 0)
