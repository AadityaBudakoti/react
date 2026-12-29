"""Batch 12: the health pack. Runs against the built gallery:
pnpm --filter preview gallery:build, then python kit_12.py chromium [--axe]"""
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
IDS = re.findall(r'\{ id: "([^"]+)"', (ROOT / "apps/preview/src/gallery/meta/health.ts").read_text())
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
                    if i == "family-switcher": btn(s, "Back to mine").click(); audit(pg, f"{scheme} {w} {i} mine")
                    if i == "patient-banner":
                        for k in (1, 2): s.locator(".lk-seg__item").nth(k).click(); audit(pg, f"{scheme} {w} {i} {k}")
                    if i == "emergency-card": btn(s, "Show details").click(); audit(pg, f"{scheme} {w} {i} open")
                    if i == "medicines-today": btn(s, "Mark taken: Examplol").click(); audit(pg, f"{scheme} {w} {i} ask")
                    if i == "reading-entry": btn(s, "Save reading").click(); audit(pg, f"{scheme} {w} {i} error"); s.get_by_label("Upper").fill("1200"); s.get_by_label("Lower").fill("80"); btn(s, "Save reading").click(); audit(pg, f"{scheme} {w} {i} slip")
                    if i == "reading-trend": btn(s, "Show as a table").first.click(); audit(pg, f"{scheme} {w} {i} table")
                    if i == "share-records": s.locator(".lk-seg__item").nth(1).click(); btn(s, "Choose what to share").click(); audit(pg, f"{scheme} {w} {i} error"); s.get_by_role("checkbox").first.check(); btn(s, re.compile("^Share 1")).click(); pg.wait_for_timeout(600); audit(pg, f"{scheme} {w} {i} done")
                    if i == "record-access": btn(s, "Stop sharing: Dr").click(); pg.wait_for_timeout(500); s.locator("summary").click(); audit(pg, f"{scheme} {w} {i} stopped")
                    if i == "abha-field": s.get_by_role("textbox").fill("123456789012"); pg.keyboard.press("Tab"); audit(pg, f"{scheme} {w} {i} error")
                    btn(s, "हिन्दी").click(); audit(pg, f"{scheme} {w} {i} hi")
                pg.context.close()
        print("TOTAL", total); b.close(); sys.exit(1 if total else 0)

    pg = page()
    act = lambda: pg.evaluate("document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || document.activeElement.id")
    # ---- medicines
    s = go(pg, "medicines-today"); dose = lambda i: s.locator(f'[data-dose="{i}"]')
    check("meds: safe amounts", "Placebia 0.5 mg" in s.inner_text() and "Examplol 5 mg" in s.inner_text() and "60,000 international units" in s.inner_text() and "5.0 mg" not in s.inner_text())
    check("meds: late one is 'Not marked', never missed", "Not marked" in dose("b").inner_text() and "missed" not in s.inner_text().lower())
    btn(dose("b"), "Mark taken").click(); check("meds: shows taken at once", "Taken at 9:10" in dose("b").inner_text()); pg.wait_for_timeout(500); check("meds: focus stays on that dose", "Undo: Placebia" in act(), act())
    btn(dose("d"), "Mark taken").click(); check("meds: same medicine twice asks first", "You marked Placebia 0.5 mg at 9:10" in dose("d").inner_text() and act() == "Cancel"); btn(dose("d"), "Cancel").click(); check("meds: cancel marks nothing", dose("d").get_attribute("data-status") == "later")
    btn(dose("e"), "Mark taken").click(); q = dose("e").inner_text(); check("meds: same medicine within three hours beats 'early'", "You marked Examplol" in q, q); btn(dose("e"), "Yes, mark it").click(); pg.wait_for_timeout(500); check("meds: yes marks it", dose("e").get_attribute("data-status") == "taken")
    btn(dose("e"), "Undo").click(); pg.wait_for_timeout(500); check("meds: undo", dose("e").get_attribute("data-status") == "later")
    btn(dose("c"), "Mark taken").click(); pg.wait_for_timeout(600); check("meds: failed save goes back and says so", dose("c").get_attribute("data-status") == "due" and "wasn’t saved" in dose("c").inner_text()); btn(dose("c"), "Mark taken").click(); pg.wait_for_timeout(600); check("meds: works the second time", dose("c").get_attribute("data-status") == "taken" and "wasn’t saved" not in dose("c").inner_text())
    btn(dose("d"), "Skip").click(); pg.wait_for_timeout(500); check("meds: skipped, and the count", dose("d").get_attribute("data-status") == "skipped" and "4 of 5" in s.inner_text())
    # ---- as needed
    s = go(pg, "as-needed-medicine"); a, z = s.locator(".lkh-needed").nth(0), s.locator(".lkh-needed").nth(1)
    check("as needed: rolling count", "1 of 4" in a.inner_text() and "3 of 3" in z.inner_text() and "most your prescription allows" in z.inner_text())
    btn(a, "I took one").click(); pg.wait_for_timeout(300); check("as needed: now asks to wait, with the time", "wait until 1:10" in a.inner_text() and "2 of 4" in a.inner_text(), a.inner_text())
    btn(z, "already taken").click(); pg.wait_for_timeout(300); check("as needed: over the limit is still recorded, and shown", "4 of 3" in z.inner_text() and z.locator("[data-over]").count() == 1)
    # ---- prescription
    s = go(pg, "prescription"); t = s.inner_text(); it = lambda n: s.locator(".lkh-rx__list > li").nth(n).inner_text()
    check("rx: 1-0-1 in words", "Morning\n1 tablet\nAfternoon\n–\nNight\n1 tablet" in it(0), it(0)); check("rx: halves", "½ tablet" in it(1) and "1½ tablets" in it(1)); check("rx: days left", "2 days left" in it(1)); check("rx: unclear code isn’t guessed", "As written: “OD alt days”" in it(2) and "Ask your doctor" in it(2) and "50 micrograms" in it(2)); check("rx: stopped one shows no times to take it", "Stopped 27 December" in it(4) and "tablet" not in it(4))
    # ---- readings
    s = go(pg, "reading-entry"); up, lo, save = s.get_by_label("Upper"), s.get_by_label("Lower"), btn(s, "Save reading")
    save.click(); check("entry: empty", "Enter the reading" in s.inner_text() and pg.evaluate("document.activeElement === document.querySelector('.g-stagebody .lkh-entry input')"))
    up.fill("12a"); lo.fill("80"); save.click(); check("entry: letters", "numbers only" in s.inner_text())
    up.fill("80"); lo.fill("120"); save.click(); check("entry: swapped noticed", "wrong way round" in s.inner_text()); btn(s, "Swap them").click(); check("entry: swapped back", up.input_value() == "120" and lo.input_value() == "80")
    up.fill("1200"); save.click(); check("entry: a digit too many", "1200/80 mmHg is unusual" in s.inner_text()); btn(s, "Yes, it’s right").click(); pg.wait_for_timeout(500); check("entry: but can still be saved", "Saved" in s.locator(".lkh-saved").inner_text() and up.input_value() == "")
    up.fill("१२०"); lo.fill("80"); s.locator("input[type=datetime-local]").fill("2026-12-30T08:00"); save.click(); check("entry: a time that hasn’t come", "hasn’t come yet" in s.inner_text()); s.locator("input[type=datetime-local]").fill("2026-12-29T09:05"); save.click(); pg.wait_for_timeout(500); check("entry: India time and Hindi digits accepted", s.locator(".lkh-saved").count() == 1)
    s.get_by_text("Temperature").click(); s.get_by_label("Reading", exact=True).last.fill("37"); btn(s, "Save reading").click(); check("entry: wrong unit noticed", "Did you mean 37 °C" in s.inner_text()); btn(s.locator(".lkh-ask2"), "°C").click(); check("entry: unit changed, number kept", btn(s.locator(".lkh-entry__row"), "°C").get_attribute("aria-pressed") == "true" and s.get_by_label("Reading", exact=True).last.input_value() == "37")
    s = go(pg, "reading-trend"); c = s.locator(".lkh-trend").first; sl = c.get_by_role("slider")
    check("trend: each number has its own target", "Upper: Target up to 135, Lower: Target up to 85 mmHg" in c.inner_text() and c.locator(".lkh-trend__limit").count() == 2 and c.locator("rect").count() == 0, c.inner_text()); check("trend: long break stays a gap", c.locator("path").first.get_attribute("d").count("M") == 2)
    sl.focus(); pg.keyboard.press("Home"); check("trend: keys", "148/94" in sl.get_attribute("aria-valuetext") and "148/94" in c.inner_text()); pg.keyboard.press("ArrowLeft"); pg.keyboard.press("ArrowRight"); check("trend: stops at the ends", "146/92" in sl.get_attribute("aria-valuetext"))
    btn(c, "Show as a table").click(); check("trend: table, newest first", c.locator("tbody tr").count() == 13 and "128/81" in c.locator("tbody tr").first.inner_text()); btn(c, "Show as a chart").click(); check("trend: back to the chart", c.get_by_role("slider").count() == 1)
    g = s.locator(".lkh-trend").nth(1).inner_text(); check("trend: other unit, target converted too", "6.6" in g and "Target 5 to 7 mmol/L" in g, g); check("trend: one and none", "One reading so far" in s.inner_text() and "No readings yet" in s.inner_text())
    # ---- people
    s = go(pg, "family-switcher"); check("family: whose records, in words", "looking at Meera Bisht’s records" in s.inner_text()); btn(s, "Back to mine").click(); check("family: bar goes for your own", s.locator(".lkh-viewing").count() == 0); btn(s, "Kabir").click(); check("family: view only", "View only" in btn(s, "Kabir").inner_text() and "Kabir Bisht’s" in s.locator(".lkh-viewing").inner_text())
    s = go(pg, "patient-banner"); check("banner: severe first", "Demoxin" in s.locator(".lkh-allergy li").first.inner_text()); s.locator(".lk-seg__item").nth(1).click(); n1 = s.locator("dd").first.inner_text(); s.locator(".lk-seg__item").nth(2).click(); n2 = s.locator("dd").first.inner_text(); check("banner: none and never asked differ", n1.strip() == "No known allergies" and n2.strip() == "Not recorded", (n1, n2))
    s = go(pg, "emergency-card"); check("emergency: covered at first, calls showing", "Demoxin" not in s.inner_text() and s.locator('a[href="tel:108"]').is_visible() and s.locator('a[href="tel:+910000000001"]').count() == 1); btn(s, "Show details").click(); check("emergency: details, and a nudge after a year", "Demoxin" in s.inner_text() and "Is it still right?" in s.inner_text())
    # ---- app: nothing carries over between people
    s = go(pg, "health-app"); s.get_by_role("searchbox").fill("knee"); check("app: search", s.locator(".lkh-records li").count() == 1); btn(s, "Tara Bisht").click(); check("app: another person, nothing left behind", "Demoxin" not in s.inner_text() and "Examplol" not in s.inner_text() and "Not recorded" in s.inner_text() and "Nothing to take today" in s.inner_text()); btn(s, "Meera Bisht").click(); check("app: and back, search cleared", s.get_by_role("searchbox").input_value() == "")
    # ---- lab
    s = go(pg, "lab-report"); li = lambda n: s.locator(".lkh-lab > ul > li").nth(n)
    check("lab: below, within, above", "Below the lab’s range" in li(0).inner_text() and "Within" in li(1).inner_text() and "Above" in li(2).inner_text() and "2 outside" in s.inner_text()); check("lab: urgent only when the lab says", s.get_by_text("marked this urgent").count() == 1); check("lab: words aren’t compared", "<0.01" in li(4).inner_text() and "No range" in li(4).inner_text() and li(4).locator(".lkh-lab__bar").count() == 0); check("lab: awaited isn’t normal", "Result awaited" in li(5).inner_text() and "ithin" not in li(5).inner_text())
    # ---- records
    s = go(pg, "record-timeline"); sb = s.get_by_role("searchbox"); check("records: private title hidden", "Kept private" in s.inner_text()); btn(s, "Show all 7").click(); check("records: undated kept, last", "Date not known" in s.locator(".lkh-records h3").last.inner_text()); sb.fill("घुटने"); check("records: search in Hindi", s.locator(".lkh-records li").count() == 1); sb.fill("zzz"); check("records: nothing matches", "Nothing matches" in s.inner_text()); sb.fill(""); btn(s, "Vaccine", exact=True).click(); check("records: by kind", s.locator(".lkh-records li").count() == 1)
    s = go(pg, "vaccines"); st = [x.get_attribute("data-state") for x in s.locator(".lkh-vax li").all()]; check("vaccines: past first, unknown its own state", st == ["past", "due", "unknown", "later", "given", "given"], st)
    # ---- sharing
    s = go(pg, "share-records"); check("share: nothing ticked", not any(x.is_checked() for x in s.get_by_role("checkbox").all())); check("share: shortest time first", btn(s, "24 hours").get_attribute("aria-pressed") == "true")
    s.locator(".lkh-share__do button").first.click(); check("share: needs a choice", "Choose at least one" in s.inner_text() and s.get_by_role("checkbox").first.evaluate("e => e === document.activeElement"))
    s.get_by_role("checkbox", name="Test reports").check(); btn(s, "1 week").click(); check("share: button says what and until when", btn(s, "Share 1 kind of record until 5 January 2027").count() == 1, s.locator(".lkh-share__do").inner_text()); btn(s, "Share 1 kind").dblclick(); pg.wait_for_timeout(700); check("share: done, focus on the result", "Shared until 5 January 2027" in s.inner_text() and "Shared until" in act())
    s.locator(".lk-seg__item").nth(1).click(); check("share: unconfirmed warning", "couldn’t confirm who this is" in s.inner_text()); btn(s, "Don’t share").click(); pg.wait_for_timeout(500); check("share: refused", "Nothing was shared" in s.inner_text())
    s = go(pg, "record-access"); btn(s, "Stop sharing: Dr").click(); pg.wait_for_timeout(500); r = s.locator(".lkh-access li").first.inner_text(); check("access: stopped, honest about copies", "Stopped" in r and "already downloaded" in r and btn(s, "Stop sharing: Dr").count() == 0); check("access: ended one is under Earlier", "Earlier (1)" in s.inner_text())
    # ---- ABHA
    s = go(pg, "abha-field"); f = s.get_by_role("textbox"); f.press_sequentially("१२३४56789012"); check("abha: grouped", f.input_value() == "12-3456-7890-12", f.input_value()); pg.keyboard.press("Tab"); check("abha: Aadhaar length noticed", "12 digits, like an Aadhaar" in s.inner_text()); f.focus(); pg.keyboard.press("End"); pg.keyboard.type("34"); check("abha: complete", btn(s, "Link").is_enabled()); btn(s, "Link").focus(); check("abha: hidden once left", f.input_value() == "••-••••-••••-1234", f.input_value()); btn(s, "Show number").click(); check("abha: shown again", f.input_value() == "12-3456-7890-1234")
    f.focus(); pg.keyboard.press("End"); pg.keyboard.press("Backspace"); check("abha: can be corrected", f.input_value() == "12-3456-7890-123"); f.evaluate("e => e.setSelectionRange(4, 4)"); pg.keyboard.press("Backspace"); pg.keyboard.type("99"); check("abha: a fix in the middle stays in the middle", f.input_value() == "12-9945-6789-0123", f.input_value())
    check("no errors on any page", not pg.errs, pg.errs[:3]); pg.context.close()

    # ---- Hindi, dark, 360 px
    pg = page(360, 800, color_scheme="dark"); left, wide = [], []
    for i in IDS:
        s = go(pg, i, 600)
        if pg.evaluate("document.documentElement.scrollWidth > innerWidth"): wide.append(i)
        btn(s, "हिन्दी").click(); pg.wait_for_timeout(150)
        if pg.evaluate("document.documentElement.scrollWidth > innerWidth"): wide.append(i + " hi")
        left += [(i, x) for x in re.findall(r"\{\w+\}|undefined|NaN|\bnull\b", s.inner_text())]
        wide += [(i, x) for x in pg.evaluate("() => [...document.querySelectorAll('.g-stagebody .lkh-card *')].filter(e => { const r = e.getBoundingClientRect(), c = e.closest('.lkh-card').getBoundingClientRect(); return r.width && !e.closest('.lkh-chips, .lkh-trend__table, .lk-sr-only') && !e.matches('.lk-sr-only') && r.right > c.right + 1; }).map(e => e.tagName + '.' + (e.getAttribute('class') || ''))")]
    check("360 px, both languages: nothing sticks out", not wide, wide[:8]); check("no blanks left in the Hindi", not left, left[:5])
    small = []
    for i in IDS:
        s = go(pg, i, 400); small += [(i, x) for x in pg.evaluate("() => [...document.querySelectorAll('.g-stagebody [class*=lkh-] button, .g-stagebody [class*=lkh-] a')].filter(e => { const r = e.getBoundingClientRect(); return !e.closest('.lkv-lang, .lk-seg') && r.width && r.height < 40; }).map(e => e.textContent + Math.round(e.getBoundingClientRect().height))")]
    check("buttons are big enough to press", not small, small[:6]); check("phone: no errors", not pg.errs, pg.errs[:3])
    print(f"{ok}/{ok + bad} passed"); b.close(); sys.exit(1 if bad else 0)
