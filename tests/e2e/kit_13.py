"""Batch 13: the AI pack. Runs against the built gallery:
pnpm --filter preview gallery:build, then python kit_13.py chromium [--axe]"""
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
IDS = re.findall(r'\{ id: "([^"]+)"', (ROOT / "apps/preview/src/gallery/meta/ai.ts").read_text())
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
                    if i == "ai-reply": s.get_by_text("A tricked AI").click(); pg.wait_for_timeout(2600); audit(pg, f"{scheme} {w} {i} tricked"); s.get_by_text("Formatting").click(); pg.wait_for_timeout(5000); audit(pg, f"{scheme} {w} {i} full"); s.locator(".lkai-cite").first.click(); pg.wait_for_timeout(300); audit(pg, f"{scheme} {w} {i} source"); pg.keyboard.press("Escape")
                    if i == "ai-message": btn(s, "Edit").click(); audit(pg, f"{scheme} {w} {i} edit")
                    if i == "ai-composer": s.get_by_role("textbox").fill("fail"); btn(s, "Send").click(); pg.wait_for_timeout(700); audit(pg, f"{scheme} {w} {i} error"); s.get_by_role("textbox").fill("x" * 220); audit(pg, f"{scheme} {w} {i} over")
                    if i == "ai-tool-call": btn(s, "Searching homestays").click(); audit(pg, f"{scheme} {w} {i} open")
                    if i == "ai-approval":
                        for k in (1, 2, 3): s.locator(".lk-seg__item").nth(k).click(); pg.wait_for_timeout(800); audit(pg, f"{scheme} {w} {i} {k}")
                        btn(s, "Don’t allow").click(); pg.wait_for_timeout(500); audit(pg, f"{scheme} {w} {i} said no")
                    if i == "ai-question": btn(s, "A lower price").click(); btn(s, "Friday").click(); audit(pg, f"{scheme} {w} {i} picked")
                    if i == "ai-changes": btn(s, "Undo change").nth(1).click(); pg.wait_for_timeout(300); btn(s, "Show 3").click(); audit(pg, f"{scheme} {w} {i} open")
                    if i == "ai-orb": s.locator(".lk-seg__item").nth(4).click(); audit(pg, f"{scheme} {w} {i} off")
                    if i == "ai-assistant": btn(s, "Plan a weekend").click(); pg.wait_for_timeout(1700); audit(pg, f"{scheme} {w} {i} working"); s.locator(".lkai-ask").wait_for(timeout=15000); audit(pg, f"{scheme} {w} {i} asks")
                pg.context.close()
        print("TOTAL", total); b.close(); sys.exit(1 if total else 0)

    pg = page()
    act = lambda: pg.evaluate("document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.slice(0, 80) || document.activeElement.tagName")
    # ---- reply text: a tricked AI
    out = []; pg.on("request", lambda r: out.append(r.url) if "127.0.0.1" not in r.url and not r.url.startswith(("data:", "blob:")) else None); pg.on("dialog", lambda d: (out.append("DIALOG"), d.dismiss()))
    s = go(pg, "ai-reply"); s.get_by_text("A tricked AI").click(); seen = []
    for _ in range(26): pg.wait_for_timeout(100); seen.append(s.locator(".lkai-text").inner_text())
    t = seen[-1]; tx = s.locator(".lkai-text")
    check("tricked: nothing left the page", not out, out); check("tricked: picture held back, with its whole address", "Picture from collect.example, not loaded" in t and "door+code+4471" in t and tx.locator("img").count() == 0)
    check("tricked: says where the link really goes", "goes to tarnhouse.example.login-check.example" in t); check("tricked: script link is only words", "press here" in t and tx.get_by_role("link", name="press here").count() == 0); check("tricked: HTML is only text", "<img src=x" in t and "<b>Not bold</b>" in t); check("tricked: missing source stays text", "[9]" in t and tx.locator(".lkai-cite").count() == 0)
    check("tricked: never flashed a raw link", not any("](" in x for x in seen)); a = tx.get_by_role("link").first; check("links: safe attributes", "noopener" in a.get_attribute("rel") and a.get_attribute("target") == "_blank" and "tarnhouse.example.login-check" in a.get_attribute("title"))
    pg.route("**/collect.example/**", lambda r: r.abort()); btn(s, "Load it").click(); pg.wait_for_timeout(400); check("picture: loads only when asked, and says if it can’t", len(out) == 1 and "collect.example" in out[0] and "can’t be shown" in tx.inner_text(), out)
    s.get_by_text("Formatting").click(); pg.wait_for_timeout(300); tx.locator("p").first.evaluate("e => { window.__p = e }"); pg.wait_for_timeout(5200); t = tx.inner_text()
    check("reply: finished parts aren’t replaced", tx.locator("p").first.evaluate("e => e === window.__p")); check("reply: list, table, tasks, code", tx.locator("ol > li").count() == 2 and tx.locator("tbody tr").count() == 2 and tx.locator("[data-task]").count() == 2 and "DTSTART" in tx.locator("pre").inner_text()); check("reply: heading below the page’s own", tx.locator("h5").count() == 1 and tx.locator("h1, h2").count() == 0)
    tx.locator(".lkai-cite").nth(1).click(); pg.wait_for_timeout(300); check("source: opens with the real site", "buses.example.org" in pg.locator(".lkai-cite__card").inner_text()); pg.keyboard.press("Escape")
    if engine == "chromium": pg.context.grant_permissions(["clipboard-read", "clipboard-write"])
    btn(s, "Copy code").click(); pg.wait_for_timeout(200); check("code: copies, and says so", "Copied" in tx.locator(".lkai-code").inner_text())
    if engine == "chromium": check("code: copied exactly", pg.evaluate("navigator.clipboard.readText()") == "SUMMARY:Riverbend weekend\nDTSTART:20270109\nDTEND:20270111")
    # ---- message
    s = go(pg, "ai-message"); m = s.locator(".lkai-msg"); check("message: every ending is named", "You stopped this reply" in m.nth(2).inner_text() and "ran out of room" in m.nth(3).inner_text() and "connection dropped" in m.nth(4).inner_text())
    btn(m.nth(1), "Earlier version").click(); check("message: versions", "Bridge Rooms, I think" in m.nth(1).inner_text() and "1/2" in m.nth(1).inner_text() and btn(m.nth(1), "Earlier version").is_disabled())
    btn(m.nth(1), "Good reply").click(); check("message: thumbs", btn(m.nth(1), "Good reply").get_attribute("aria-pressed") == "true"); btn(m.nth(1), "Good reply").click(); check("message: and take it back", btn(m.nth(1), "Good reply").get_attribute("aria-pressed") == "false")
    btn(m.nth(0), "Edit").click(); ed = m.nth(0).get_by_role("textbox"); check("message: edit focuses, and warns", ed.evaluate("e => e === document.activeElement") and "will be replaced" in m.nth(0).inner_text()); ed.fill("  "); check("message: can’t send nothing", btn(m.nth(0), "Send").is_disabled()); pg.keyboard.press("Escape"); pg.wait_for_timeout(100); check("message: Escape keeps the old one, focus back", "Which stay" in m.nth(0).inner_text() and act() == "Edit", act()); btn(m.nth(0), "Edit").click(); ed.fill("New\nquestion"); btn(m.nth(0), "Send").click(); check("message: edited", "New\nquestion" in m.nth(0).inner_text())
    # ---- conversation
    s = go(pg, "ai-conversation"); sc = s.locator(".lkai-conv__scroll"); gap = lambda: sc.evaluate("e => Math.round(e.scrollHeight - e.scrollTop - e.clientHeight)")
    check("scroll: starts at the newest", gap() <= 2, gap()); btn(s, "Ask again").click(); pg.wait_for_timeout(1500); check("scroll: follows", gap() <= 2 and btn(s, "Newest").count() == 0, gap())
    sc.hover(); pg.mouse.wheel(0, -60); pg.wait_for_timeout(200); y = sc.evaluate("e => e.scrollTop"); pg.wait_for_timeout(1500); check("scroll: a small nudge up lets go", abs(sc.evaluate("e => e.scrollTop") - y) < 3 and gap() > 100, gap()); btn(s, "Newest").click(); check("scroll: back to newest", gap() <= 2 and btn(s, "Newest").count() == 0); pg.wait_for_timeout(700); check("scroll: and follows again", gap() <= 2)
    pg.wait_for_timeout(6000); check("scroll: ready is announced once", s.locator(".lkai-conv > [role=status]").inner_text().strip() == "Reply ready"); sc.evaluate("e => e.scrollTo(0, 0)"); pg.wait_for_timeout(200); btn(s, "Ask again").click(); pg.wait_for_timeout(300); check("scroll: sending goes to the bottom from anywhere", gap() <= 2, gap())
    # ---- composer
    s = go(pg, "ai-composer"); f = s.get_by_role("textbox"); send = btn(s, "Send"); check("composer: can’t send nothing", send.is_disabled()); f.fill("   "); check("composer: or only spaces", send.is_disabled())
    f.fill("a"); pg.keyboard.press("Shift+Enter"); pg.keyboard.type("b"); check("composer: Shift+Enter is a new line", f.input_value() == "a\nb"); h0 = f.bounding_box()["height"]; f.fill("a\nb\nc\nd\ne"); check("composer: grows", f.bounding_box()["height"] > h0)
    f.fill("नमस"); f.evaluate("e => e.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', keyCode: 229, isComposing: true, bubbles: true, cancelable: true}))"); pg.wait_for_timeout(100); check("composer: choosing a word doesn’t send", f.input_value() == "नमस" and btn(s, "Stop").count() == 0)
    s.locator("input[type=file]").set_input_files([{"name": "a.txt", "mimeType": "text/plain", "buffer": b"hi"}, {"name": "b.exe", "mimeType": "application/x-msdownload", "buffer": b"x"}]); check("composer: wrong kind refused, right one kept", "b.exe isn’t a kind" in s.inner_text() and s.locator(".lkai-files li").count() == 1)
    s.locator("input[type=file]").set_input_files([{"name": "big.pdf", "mimeType": "application/pdf", "buffer": b"x" * 2200000}]); check("composer: too big", "big.pdf is over 2 MB" in s.inner_text()); s.locator("input[type=file]").set_input_files([{"name": "e.txt", "mimeType": "text/plain", "buffer": b""}]); check("composer: empty file", "e.txt is empty" in s.inner_text())
    s.locator("input[type=file]").set_input_files([{"name": f"{i}.txt", "mimeType": "text/plain", "buffer": bytes([65 + i])} for i in range(4)]); check("composer: too many", "3 files at most" in s.inner_text() and s.locator(".lkai-files li").count() == 3); btn(s, "Remove a.txt").click(); check("composer: remove", s.locator(".lkai-files li").count() == 2)
    f.fill("please fail"); f.press("Enter"); pg.wait_for_timeout(100); check("composer: empties at once", f.input_value() == ""); f.type("typed since"); pg.wait_for_timeout(700); check("composer: failure gives back text, files, and what you typed since", f.input_value() == "please fail\ntyped since" and s.locator(".lkai-files li").count() == 2 and "didn’t send" in s.inner_text(), f.input_value())
    f.fill("👍" * 200); check("composer: an emoji counts as one", "0 left" in s.inner_text() and send.is_enabled()); f.fill("x" * 203); check("composer: over the limit", "3 over the limit" in s.inner_text() and send.is_disabled())
    f.fill("hello"); f.press("Enter"); pg.wait_for_timeout(700); check("composer: sent; Stop takes over", btn(s, "Stop").count() == 1 and f.input_value() == ""); f.fill("next"); f.press("Enter"); check("composer: waits its turn, keeps the text", f.input_value() == "next" and "Wait for the reply" in s.inner_text()); btn(s, "Stop").click(); pg.wait_for_timeout(700); check("composer: Stop only stops: the draft isn’t sent", send.count() == 1 and send.is_enabled() and f.input_value() == "next")
    # ---- tools
    s = go(pg, "ai-tool-call"); x = s.locator(".lkai-tool").first; check("tool: folded at first", "What it sent" not in x.inner_text()); btn(x, "Searching homestays").click(); t = x.inner_text(); check("tool: what it sent, key masked", "Riverbend" in t and "sk-demo" not in t and "••••••" in t and "What came back" in t); check("tool: said no and stopped are named", "You said no" in s.inner_text() and "Stopped" in s.inner_text())
    # ---- approval
    press = lambda n: btn(c, n).evaluate("e => e.click()"); s = go(pg, "ai-approval", 1500); c = s.locator(".lkai-ask"); btn(s, "Start over").click(); press("Send message"); pg.wait_for_timeout(500); check("approval: a press in the first moment does nothing", c.get_attribute("data-answer") is None)
    pg.wait_for_timeout(500); btn(s, "Change who it goes to").click(); press("Send message"); pg.wait_for_timeout(450); check("approval: details changed, so it stops and says so", c.get_attribute("data-answer") is None and "details changed" in c.inner_text() and "someone-else" in c.inner_text()); pg.wait_for_timeout(500); btn(c, "Send message").click(); pg.wait_for_timeout(600); check("approval: then it counts, focus on the answer", "Allowed" in c.inner_text() and act() == "Allowed", act())
    s.locator(".lk-seg__item").nth(1).click(); c = s.locator(".lkai-ask"); check("approval: password masked", "hunter2" not in c.inner_text()); pg.wait_for_timeout(800); btn(c, "Always allow reading Trips").click(); pg.wait_for_timeout(500); check("approval: always names what", "Always allow reading Trips" in c.inner_text())
    s.locator(".lk-seg__item").nth(2).click(); t = s.locator(".lkai-ask").inner_text(); check("approval: hidden characters shown, and whose idea it was", "text direction change" in t and "hidden text" in t and "came from a web page it read" in t and "Always" not in t); btn(s, "Don’t allow").click(); pg.wait_for_timeout(500); check("approval: no is instant", "Not allowed" in s.locator(".lkai-ask").inner_text())
    s.locator(".lk-seg__item").nth(3).click(); pg.wait_for_timeout(9600); t = s.locator(".lkai-ask"); check("approval: runs out, nothing done", "ran out of time" in t.inner_text() and t.get_by_role("button").count() == 0)
    # ---- question, plan, changes, usage
    s = go(pg, "ai-question"); q = s.locator(".lkai-q"); btn(q.nth(0), "Dinner included").click(); check("question: one press answers, focus follows", "You answered: Dinner included" in q.nth(0).inner_text() and "You answered" in act()); btn(q.nth(1), "Friday").click(); btn(q.nth(1), "Sunday").click(); btn(q.nth(1), "Answer").click(); check("question: several", "Friday, Sunday" in q.nth(1).inner_text())
    go(pg, "ai-plan"); s = go(pg, "ai-question"); q = s.locator(".lkai-q").first; q.get_by_role("textbox").fill("Quiet, please"); q.get_by_role("textbox").press("Enter"); check("question: your own words", "You answered: Quiet, please" in q.inner_text())
    s = go(pg, "ai-plan"); check("plan: counts, and why", "2 of 6 done" in s.inner_text() and "You said you’d walk" in s.inner_text() and s.locator("[aria-current=step]").count() == 1)
    s = go(pg, "ai-changes"); d = s.locator(".lkai-diff"); check("changes: counts", "+4" in d.nth(0).inner_text() and "−3" in d.nth(0).inner_text()); btn(d.nth(0), "Show 3 unchanged").click(); check("changes: unfolds", "Weekend at Riverbend" in d.nth(0).inner_text()); btn(d.nth(0), "Keep").click(); pg.wait_for_timeout(400); check("changes: kept", "Kept" in d.nth(0).inner_text()); btn(d.nth(1), "Undo change").click(); pg.wait_for_timeout(300); check("changes: failed undo says so, can retry", "didn’t go through" in d.nth(1).inner_text() and btn(d.nth(1), "Undo change").count() == 1); check("changes: line endings", "Only the line endings" in d.nth(2).inner_text())
    s = go(pg, "ai-usage"); check("usage: near full, full, unknown", "Nearly full" in s.inner_text() and "Start a new conversation" in s.inner_text() and s.get_by_role("meter").count() == 3)
    # ---- the whole assistant
    s = go(pg, "ai-assistant"); btn(s, "Plan a weekend").click(); pg.wait_for_timeout(1700); btn(s, "Stop", exact=True).click(); t = s.inner_text(); check("app: stop, and everything says so", "Stopped" in t and "You stopped this reply" in t and "Working" not in t); was = t; pg.wait_for_timeout(1800); check("app: nothing carries on after stop", s.inner_text() == was)
    btn(s, "New chat").click(); f = s.get_by_role("textbox"); f.fill("When is the last bus?"); f.press("Enter"); s.locator(".lkai-ask").wait_for(timeout=15000); f.focus(); pg.wait_for_timeout(100); check("app: approval doesn’t steal focus", f.evaluate("e => e === document.activeElement")); btn(s, "Don’t allow").click(); pg.wait_for_timeout(400); t = s.inner_text(); check("app: said no: nothing sent, plan agrees", "Not allowed" in t and "You said no" in t and "2 of 3 done" in t)
    check("nothing else left the page", len(out) == 1, out[:4]); check("no errors on any page", not [e for e in pg.errs if "collect.example" not in e], pg.errs[:3]); pg.context.close()

    # ---- touch, dark, 360 px
    pg = page(360, 800, color_scheme="dark", has_touch=True, **({} if engine == "firefox" else {"is_mobile": True})); wide, small = [], []
    for i in IDS:
        s = go(pg, i, 900)
        if pg.evaluate("document.documentElement.scrollWidth > innerWidth"): wide.append(i)
        wide += [(i, x) for x in pg.evaluate("() => [...document.querySelectorAll('.g-stagebody [class*=lkai-]')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest('.lkai-diff__scroll, .lkai-table, pre, .lkai-orb'); }).map(e => e.getAttribute('class'))")]
        small += [(i, x) for x in pg.evaluate("() => [...document.querySelectorAll('.g-stagebody [class*=lkai-] button:not(.lkai-cite)')].filter(e => { const r = e.getBoundingClientRect(); return !e.closest('.lk-seg') && r.width && r.height < 30; }).map(e => e.textContent + Math.round(e.getBoundingClientRect().height))")]
    check("360 px: nothing sticks out", not wide, wide[:8]); check("buttons are big enough to press", not small, small[:6])
    if engine != "firefox": s = go(pg, "ai-composer"); f = s.get_by_role("textbox"); f.fill("a"); f.press("Enter"); check("touch: Enter is a new line", f.input_value() == "a\n")
    check("phone: no errors", not pg.errs, pg.errs[:3])
    print(f"{ok}/{ok + bad} passed"); b.close(); sys.exit(1 if bad else 0)
