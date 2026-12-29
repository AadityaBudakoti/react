import asyncio, json
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
HTML=PREVIEW + "?view=components"
AXE=axe_source()
ARGS=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]
R={"pass":0,"fail":0}
def ok(c,m):
    R["pass" if c else "fail"]+=1
    print(("PASS " if c else "FAIL ")+m)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(**chromium_kw(args=ARGS))
    pg=await b.new_page(viewport={"width":1280,"height":900})
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    await pg.goto(HTML); await pg.wait_for_timeout(1500)

    # Toggle
    like=pg.get_by_role("button",name="Like").first
    ok(await like.get_attribute("aria-pressed")=="false","Toggle starts off")
    await like.click(); ok(await like.get_attribute("aria-pressed")=="true","Toggle on after click")
    ok(await pg.get_by_role("button",name="Following").get_attribute("aria-pressed")=="true","defaultPressed works")

    # Magnetic
    cont=pg.get_by_role("button",name="Save changes")
    await cont.scroll_into_view_if_needed(); bb=await cont.bounding_box()
    await pg.mouse.move(bb["x"]-30,bb["y"]-20)
    for i in range(10):
      await pg.mouse.move(bb["x"]+bb["width"]*(0.5+i*0.05),bb["y"]+bb["height"]*0.2); await pg.wait_for_timeout(30)
    await pg.wait_for_timeout(400)
    tr=await cont.evaluate("e=>e.style.transform")
    ok("translate" in tr or "matrix" in tr,f"Magnetic moves standalone button ({tr[:40]})")
    plain=pg.get_by_role("button",name="Plain (never magnetic)")
    bb=await plain.bounding_box(); await pg.mouse.move(bb["x"]+bb["width"]-3,bb["y"]+3,steps=6); await pg.wait_for_timeout(400)
    ok("translate" not in (await plain.evaluate("e=>e.style.transform")),"Plain button not magnetic")
    await pg.mouse.move(5,600); await pg.wait_for_timeout(800)
    tr=await cont.evaluate("e=>e.style.transform")
    ok(tr in ("","none") or "translateX(0px)" in tr or abs(float((tr.split("translateX(")[1].split("px")[0]) if "translateX(" in tr else 0))<0.5,f"Magnetic settles back ({tr[:60]})")

    # Tabs arrows
    days=pg.locator('[role=tablist][aria-label="Days of the week"]')
    await days.scroll_into_view_if_needed()
    endArrow=pg.locator('.lk-tabs__arrow[data-side=end]')
    ok(await endArrow.is_visible(),"End arrow visible when tabs overflow")
    ok(not await pg.locator('.lk-tabs__arrow[data-side=start]').is_visible(),"Start arrow hidden at start")
    await endArrow.click(); await pg.wait_for_timeout(700)
    ok(await days.evaluate("e=>e.scrollLeft")>0,"Arrow scrolls the tabs")
    ok(await pg.locator('.lk-tabs__arrow[data-side=start]').is_visible(),"Start arrow appears after scrolling")

    # Switch
    wifi=pg.get_by_role("switch",name="Wi-Fi")
    await wifi.scroll_into_view_if_needed()
    ok(await wifi.get_attribute("aria-checked")=="true","Switch on initially")
    await pg.get_by_text("Wi-Fi",exact=True).click()
    ok(await wifi.get_attribute("aria-checked")=="false","Clicking the label toggles the switch")
    await wifi.focus(); await pg.keyboard.press("Space")
    ok(await wifi.get_attribute("aria-checked")=="true","Space toggles the switch")
    ok(await pg.get_by_role("switch",name="Sound").count()==1,"Switch with aria-label only is named")

    # Checkbox select-all
    allbox=pg.get_by_role("checkbox",name="Back up everything")
    ok(await allbox.evaluate("e=>e.indeterminate"),"Select-all is indeterminate when some selected")
    await allbox.click()
    st=await pg.evaluate("['Photos','Documents','Music'].map(n=>[...document.querySelectorAll('input[type=checkbox]')].find(i=>i.closest('label').innerText.startsWith(n)).checked)")
    ok(all(st),"Select-all checks every item")
    ok(not await allbox.evaluate("e=>e.indeterminate"),"No longer indeterminate when all selected")

    # Slider
    vol=pg.get_by_role("slider",name="Volume")
    await vol.focus(); await pg.keyboard.press("ArrowRight")
    ok(await vol.get_attribute("aria-valuetext")=="61 percent","Slider speaks percent")
    await pg.keyboard.press("End"); ok(await vol.input_value()=="100","End jumps to max")
    op=pg.get_by_role("slider",name="Opacity")
    await op.focus(); await pg.keyboard.press("ArrowRight")
    ok(await op.input_value()=="0.4","Float step lands exactly on 0.4")
    await pg.mouse.move(5,5)
    await vol.focus(); await pg.keyboard.press("Home")
    await pg.wait_for_timeout(100)
    txt=await pg.locator("text=/committed on release/").inner_text()
    ok("committed on release: 0" in txt,f"Commit fires on key release ({txt[:50]})")

    # Form
    submit=pg.get_by_role("button",name="Submit")
    await submit.click(); await pg.wait_for_timeout(200)
    ok((await pg.locator(".pv-code").inner_text())=="","Required checkbox blocks submit")
    await pg.get_by_role("checkbox",name="I accept the terms").check()
    await submit.click(); await pg.wait_for_timeout(200)
    code=await pg.locator(".pv-code").inner_text()
    ok("newsletter=on" in code and "terms=accepted" in code and "budget=50" in code,f"Form submits all values ({code})")
    news=pg.get_by_role("switch",name="Newsletter")
    await news.click(); ok(await news.get_attribute("aria-checked")=="false","Newsletter toggled off")
    await pg.locator("form").get_by_role("button",name="Reset",exact=True).click(); await pg.wait_for_timeout(150)
    ok(await news.get_attribute("aria-checked")=="true","Form reset restores switch default")
    ok(not await pg.get_by_role("checkbox",name="I accept the terms").is_checked(),"Form reset restores checkbox default")

    # Dialog
    trig=pg.get_by_role("button",name="Open dialog")
    await trig.click(); await pg.wait_for_timeout(500)
    ok(await pg.evaluate("!!document.activeElement.closest('dialog[open]')"),"Focus moves into dialog")
    ok(await pg.evaluate("document.documentElement.style.overflow")=="hidden","Page scroll locked")
    # drag-select from inside to backdrop
    panel=pg.locator(".lk-dialog__panel").first; pb=await panel.bounding_box()
    await pg.mouse.move(pb["x"]+40,pb["y"]+pb["height"]-90); await pg.mouse.down()
    await pg.mouse.move(20,20,steps=5); await pg.mouse.up(); await pg.wait_for_timeout(300)
    ok(await pg.locator("dialog[open]").count()==1,"Drag-select to outside does not close")
    print("  before esc:", await pg.evaluate("[document.activeElement.tagName, document.activeElement.textContent.slice(0,30), [...document.querySelectorAll('dialog')].map(d=>d.dataset.phase+':'+d.open).join(',')]"))
    t0=await pg.evaluate("performance.now()")
    await pg.keyboard.press("Escape")
    await pg.wait_for_function("!document.querySelector('dialog[open]')", timeout=5000)
    print("  closed after ms:", round(await pg.evaluate("performance.now()")-t0))
    print("  frame time ms:", await pg.evaluate("new Promise(r=>{let n=0,t=performance.now();const f=()=>{if(++n<10)requestAnimationFrame(f);else r(Math.round((performance.now()-t)/10))};requestAnimationFrame(f)})"))
    print("  after esc:", await pg.evaluate("[document.activeElement.tagName, [...document.querySelectorAll('dialog')].map(d=>d.dataset.phase+':'+d.open).join(',')]"))
    ok(await pg.locator("dialog[open]").count()==0,"Esc closes dialog")
    ok(await pg.evaluate("document.activeElement.textContent")=="Open dialog","Focus returns to trigger")
    ok(await pg.evaluate("document.documentElement.style.overflow")=="","Scroll lock released")
    await trig.click(); await pg.wait_for_timeout(500)
    await pg.mouse.click(20,450); await pg.wait_for_timeout(700)
    ok(await pg.locator("dialog[open]").count()==0,"Backdrop click closes")

    # Confirm
    await pg.get_by_role("button",name="Delete…").click(); await pg.wait_for_timeout(500)
    ok(await pg.evaluate("document.activeElement.textContent")=="Cancel","Confirm focuses Cancel")
    ok(await pg.locator('dialog[open][role=alertdialog]').count()==1,"Required decision is an alertdialog")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
    ok(await pg.locator("dialog[open]").count()==1,"Esc does not dismiss a required decision")
    await pg.mouse.click(20,450); await pg.wait_for_timeout(400)
    ok(await pg.locator("dialog[open]").count()==1,"Backdrop does not dismiss a required decision")
    await pg.get_by_role("button",name="Cancel",exact=True).click(); await pg.wait_for_timeout(700)
    ok(await pg.locator("dialog[open]").count()==0,"Cancel closes it")

    # Sheet
    await pg.get_by_role("button",name="Open sheet").click(); await pg.wait_for_timeout(600)
    sh=await pg.locator(".lk-dialog[data-variant=sheet] .lk-dialog__panel").bounding_box()
    ok(abs(sh["y"]+sh["height"]-900)<2,"Sheet sits on the bottom edge")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(800)
    ok(await pg.locator("dialog[open]").count()==0,"Esc closes sheet")

    # Toasts
    await pg.get_by_role("button",name="Success toast").click(); await pg.wait_for_timeout(300)
    ok(await pg.locator(".lk-toast").count()==1,"Toast shown")
    live=await pg.evaluate("[...document.querySelectorAll('[aria-live=polite]')].map(e=>e.textContent).join('|')")
    ok("Saved" in live,"Toast announced in live region")
    await pg.get_by_role("button",name="Upload (updates in place)").click(); await pg.wait_for_timeout(300)
    ok(await pg.locator(".lk-toast",has_text="Uploading").count()==1,"Upload toast shown")
    await pg.wait_for_timeout(2400)
    ok(await pg.locator(".lk-toast",has_text="Uploading").count()==0 and await pg.locator(".lk-toast",has_text="Photo uploaded").count()==1,"Same id updated in place")
    await pg.get_by_role("button",name="Error toast").click(); await pg.wait_for_timeout(300)
    assertive=await pg.evaluate("document.querySelector('[aria-live=assertive]').textContent")
    ok("connect" in assertive,"Error announced assertively")
    # hover pauses
    await pg.locator(".lk-toast",has_text="Saved").first.wait_for(state="detached",timeout=8000)  # the first one must be gone, or hovering keeps both
    await pg.get_by_role("button",name="Success toast").click(); await pg.wait_for_timeout(200)
    await pg.locator(".lk-toasts__list").hover(); await pg.wait_for_timeout(6000)
    ok(await pg.locator(".lk-toast",has_text="Saved").count()==1,"Hover pauses auto-dismiss")
    await pg.mouse.move(5,5); await pg.wait_for_timeout(5500)
    ok(await pg.locator(".lk-toast",has_text="Saved").count()==0,"Dismisses after leaving")

    # Command palette
    await pg.keyboard.press("Control+k"); await pg.wait_for_timeout(500)
    inp=pg.locator(".lk-cmd__input")
    ok(await inp.count()==1 and await pg.evaluate("document.activeElement.getAttribute('role')")=="combobox","Ctrl+K opens palette with focus in search")
    await pg.keyboard.type("nfol"); await pg.wait_for_timeout(200)
    first=await pg.locator('[role=option]').first.inner_text()
    ok(first.startswith("New folder"),f"Fuzzy match ranks New folder first ({first})")
    ad=await inp.get_attribute("aria-activedescendant")
    ok(ad is not None and await pg.locator(f'[id="{ad}"]').get_attribute("aria-selected")=="true","Active option exposed via aria-activedescendant")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
    ok(await inp.input_value()=="" and await pg.locator("dialog[open]").count()==1,"First Esc clears search")
    await pg.keyboard.type("sync"); await pg.wait_for_timeout(200)
    await pg.keyboard.press("Enter"); await pg.wait_for_timeout(300)
    ok(await pg.locator("dialog[open]").count()==1,"Disabled command can't run")
    await pg.keyboard.press("Escape"); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(600)
    ok(await pg.locator("dialog[open]").count()==0,"Second Esc closes")
    await pg.keyboard.press("Control+k"); await pg.wait_for_timeout(400)
    await pg.keyboard.type("dark"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(500)
    ok("Toggle dark mode" in await pg.locator("text=/Last command/").inner_text(),"Keyword match + Enter runs command")
    # IME
    await pg.keyboard.press("Control+k"); await pg.wait_for_timeout(400)
    await pg.evaluate("""()=>{const i=document.querySelector('[role=combobox]');i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',keyCode:229,bubbles:true,isComposing:true}))}""")
    await pg.wait_for_timeout(300)
    ok(await pg.locator("dialog[open]").count()==1,"Enter during IME composition is ignored")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)

    # 2D bar chart keyboard + hover
    plot=pg.locator(".lk-chart__plot").first
    await plot.focus(); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(200)
    ok("jan" in (await pg.locator(".lk-chart__callout").first.inner_text()).lower(),"Chart: arrow key selects first bar")
    await pg.keyboard.press("End"); await pg.wait_for_timeout(200)
    ok("aug" in (await pg.locator(".lk-chart__callout").first.inner_text()).lower(),"Chart: End jumps to last bar")
    live=await pg.evaluate("[...document.querySelectorAll('.lk-chart [aria-live]')].map(e=>e.textContent).join('|')")
    ok("Aug: 95 units" in live,f"Chart: value announced ({live})")
    await pg.keyboard.press("ArrowLeft"); await pg.wait_for_timeout(200)
    ok("no data" in (await pg.locator(".lk-chart__callout").first.inner_text()).lower(),"Chart: missing month says No data")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(150)
    ok(await pg.locator(".lk-chart__callout").count()==0,"Chart: Esc clears selection")
    # Stats
    sr=await pg.locator(".lk-stat").first.locator(".lk-sr-only").first.inner_text()
    ok(sr=="₹48,21,390",f"Indian locale formatting ({sr})")
    ok(await pg.locator(".lk-stat",has_text="Data not loaded").locator(".lk-sr-only").inner_text()=="—","Missing value shows a dash")
    lbl=await pg.locator(".lk-stat").first.locator(".lk-spark[role=img]").get_attribute("aria-label")
    ok(lbl.startswith("Trend: ₹120 to ₹210, up 75%"),f"Sparkline describes trend ({lbl})")

    # 3D a11y
    ok(await pg.locator(".lk-bars3d table tbody tr").count()==8 and await pg.locator(".lk-chart table tbody tr").count()==8,"Chart data tables for screen readers")
    ok(await pg.get_by_role("img",name="Hello.").count()==1,"Particle text exposes its text")

    # axe
    for scheme in ["light","dark"]:
      await pg.emulate_media(color_scheme=scheme); await pg.wait_for_timeout(1200)  # let colour transitions finish
      await pg.add_script_tag(content=AXE)
      res=await pg.evaluate("async()=>{const r=await axe.run(document,{resultTypes:['violations']});return r.violations.map(v=>[v.id,v.nodes.length,v.nodes.slice(0,3).map(n=>n.target.join(' ')+' :: '+(n.any[0]?.message||'').slice(0,90))])}")
      ok(not res,f"axe {scheme}: {json.dumps(res)[:600]}")

    # WebGL off fallbacks
    await pg.select_option('select >> nth=4',"off"); await pg.wait_for_timeout(600)
    ok(await pg.locator(".lk-chart").count()>=2 and await pg.locator(".lk-bars3d").count()==0,"3D chart falls back to the 2D chart")
    ok(await pg.locator(".lk-ptext__fallback").count()==1,"Particle text falls back to text")
    ok(await pg.locator(".lk-model__fallback").count()==1,"Model viewer falls back")
    ok(await pg.locator("canvas").count()==0,"No canvases left with WebGL off")
    await pg.select_option('select >> nth=4',"auto"); await pg.wait_for_timeout(1500)
    await pg.get_by_role("button",name="Simulate a broken file").click(); await pg.wait_for_timeout(2500)
    ok(await pg.locator("text=could not be loaded").count()==1,"Broken model shows a friendly message")
    print("ERRORS:",errs)
    print(R)
    await b.close()
asyncio.run(main())
