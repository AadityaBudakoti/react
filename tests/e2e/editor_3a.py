import asyncio, json, sys
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
HTML=PREVIEW + "?view=editor"
AXE=axe_source()
R={"pass":0,"fail":0}
def ok(c,m):
    R["pass" if c else "fail"]+=1; print(("PASS " if c else "FAIL ")+m)
async def main(engine):
  async with async_playwright() as p:
    b=await getattr(p,engine).launch()
    pg=await b.new_page(viewport={"width":1440,"height":1000})
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:200])); pg.on("console",lambda m: errs.append(m.text[:200]) if m.type=="error" else None)
    await pg.goto(HTML); await pg.wait_for_timeout(1000)
    mod="Meta" if engine=="webkit" and False else "Control"

    # Menu bar
    await pg.get_by_role("menuitem",name="File").click(); await pg.wait_for_timeout(300)
    ok(await pg.get_by_role("menuitem",name="Save").count()==1,"File menu opens")
    txt=await pg.locator("[role=menu]").inner_text()
    ok("Ctrl+S" in txt or "⌘S" in txt,"Platform shortcut shown in menu")
    await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(250)
    ok(await pg.get_by_role("menuitem",name="Paste and Match Style").count()==1,"→ moves to Edit menu")
    ok(await pg.get_by_role("menuitem",name="Cut").get_attribute("aria-disabled")=="true","Cut disabled without selection")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(250)
    await pg.get_by_role("menuitem",name="File").click(); await pg.wait_for_timeout(250)
    await pg.get_by_role("menuitem",name="Export To").hover(); await pg.wait_for_timeout(500)
    ok(await pg.get_by_role("menuitem",name="Word…").count()==1,"Submenu opens on hover")
    await pg.keyboard.press("Escape"); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)

    # Title rename
    t=pg.get_by_role("button",name="Document name: Product Launch Plan. Rename")
    await t.click(); await pg.keyboard.type("Q4 Plan"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(200)
    ok(await pg.get_by_role("button",name="Document name: Q4 Plan. Rename").count()==1,"Rename with Enter")
    await pg.get_by_role("button",name="Document name: Q4 Plan. Rename").click(); await pg.keyboard.type("Nope"); await pg.keyboard.press("Escape")
    ok(await pg.get_by_role("button",name="Document name: Q4 Plan. Rename").count()==1,"Esc cancels rename")
    await pg.get_by_role("button",name="Document name: Q4 Plan. Rename").click(); await pg.keyboard.press("Backspace"); await pg.keyboard.type("   "); await pg.keyboard.press("Enter")
    ok(await pg.get_by_role("button",name="Document name: Q4 Plan. Rename").count()==1,"Blank name rejected")

    # Toolbar roving + panel toggle
    fmt=pg.get_by_role("button",name="Format",exact=True)
    ok(await fmt.get_attribute("aria-pressed")=="true","Format panel button pressed")
    await pg.mouse.move(5,5); await pg.wait_for_timeout(300)
    await pg.get_by_role("button",name="View",exact=True).focus(); await pg.wait_for_timeout(150); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(150)
    ok(await pg.evaluate("document.activeElement.getAttribute('aria-label')")=="Zoom","Toolbar arrow-key navigation")
    await pg.get_by_role("button",name="Undo",exact=True).hover(); await pg.wait_for_timeout(1100)
    tip=await pg.locator(".lk-tooltip").first.inner_text() if await pg.locator(".lk-tooltip").count() else ""
    ok("Undo" in tip and ("Ctrl" in tip or "⌘" in tip),f"Tooltip with shortcut ({tip!r})")
    await pg.mouse.move(5,5)
    await fmt.click(); await pg.wait_for_timeout(300)
    ok(await pg.locator("aside[aria-label=Format]").count()==0,"Format button hides inspector")
    await fmt.click(); await pg.wait_for_timeout(300)

    # Inspector
    await pg.get_by_role("button",name="Alignment",exact=True).click(); await pg.wait_for_timeout(350)
    ok(await pg.get_by_role("button",name="Alignment",exact=True).get_attribute("aria-expanded")=="false","Section collapses")
    await pg.get_by_role("button",name="Alignment",exact=True).click(); await pg.wait_for_timeout(350)

    # Font picker
    await pg.get_by_role("button",name="Font: Helvetica Neue").click(); await pg.wait_for_timeout(400)
    ok(await pg.evaluate("document.activeElement.getAttribute('aria-label')")=="Search fonts","Font search focused")
    await pg.keyboard.type("geo"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(300)
    ok(await pg.get_by_role("button",name="Font: Georgia").count()==1,"Pick font by typing")
    ok("Georgia" in await pg.evaluate("document.querySelector('.ed-page').style.fontFamily"),"Font applied to page")

    # Font size
    fs=pg.get_by_role("spinbutton",name="Font size")
    await fs.click(); await pg.keyboard.type("15"); await pg.keyboard.press("Enter")
    ok(await fs.get_attribute("aria-valuenow")=="15","Type a size")
    await pg.keyboard.press("ArrowUp"); ok(await fs.get_attribute("aria-valuenow")=="15.5","ArrowUp steps 0.5")
    await pg.keyboard.press("Shift+ArrowUp"); ok(await fs.get_attribute("aria-valuenow")=="20.5","Shift+Up steps 5")
    await fs.click(); await pg.keyboard.type("abc"); await pg.keyboard.press("Tab")
    ok(await fs.input_value()=="20.5","Invalid text reverts")
    await pg.get_by_role("button",name="Simulate mixed size").click(); await pg.wait_for_timeout(150)
    ok(await fs.input_value()=="" and await fs.get_attribute("aria-valuetext")=="Mixed","Mixed size shows placeholder, says Mixed")

    # Colour
    await pg.get_by_role("button",name="Text colour: #1d1d1f").click(); await pg.wait_for_timeout(400)
    await pg.get_by_role("radio",name="Green",exact=True).click(); await pg.wait_for_timeout(200)
    await pg.keyboard.press("ArrowRight"); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(200)
    ok(await pg.get_by_role("radio",name="Teal",exact=True).get_attribute("aria-checked")=="true","Arrow keys + Enter pick next swatch")
    hexin=pg.locator(".lk-color__hex input")
    await hexin.fill("#123"); await hexin.press("Enter"); await pg.wait_for_timeout(200)
    ok(await hexin.input_value()=="#112233","Short hex expands")
    await hexin.fill("zzz"); await hexin.press("Enter"); await pg.wait_for_timeout(200)
    ok(await hexin.input_value()=="#112233","Invalid hex reverts")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
    ok(await pg.get_by_role("button",name="Text colour: #112233").count()==1,"Colour well shows value")
    await pg.get_by_role("button",name="Highlight: No colour").click(); await pg.wait_for_timeout(300)
    await pg.get_by_role("radio",name="Yellow",exact=True).click(); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
    ok(await pg.get_by_role("button",name="Highlight: Yellow").count()==1,"Highlight picked")

    # Lists
    await pg.get_by_role("button",name="List style: None").click(); await pg.wait_for_timeout(300)
    await pg.get_by_role("radio",name="Numbered").click(); await pg.wait_for_timeout(300)
    ok(await pg.get_by_role("button",name="List style: Numbered").count()==1,"List style picked")

    # Floating toolbar via selection
    para=pg.locator(".ed-page p").nth(1)
    await para.click(click_count=3); await pg.wait_for_timeout(400)
    ft=pg.locator("[role=toolbar][aria-label='Text formatting']")
    ok(await ft.count()==1 and await ft.is_visible(),"Floating toolbar on selection")
    ok(await pg.evaluate("document.activeElement.classList.contains('ed-page')"),"Floating toolbar does not steal focus")
    await pg.keyboard.press("Alt+F10"); await pg.wait_for_timeout(150)
    ok(await pg.evaluate("!!document.activeElement.closest('[aria-label=\"Text formatting\"][role=toolbar]')"),"Alt+F10 moves focus into it")
    await pg.keyboard.press("Enter"); await pg.wait_for_timeout(200)
    ok(await pg.locator(".ed-page p").nth(1).locator("b").count()>0,"Bold applied from floating toolbar")
    ok(await ft.get_by_role("button",name="Bold").get_attribute("aria-pressed")=="true","Bold shows pressed")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(150)
    ok(await pg.evaluate("document.activeElement.classList.contains('ed-page')"),"Esc returns focus to document")

    # Slash menu
    last=pg.locator(".ed-page p").last
    await last.click(); await pg.keyboard.press("End"); await pg.wait_for_timeout(100)
    await pg.keyboard.type("/"); await pg.wait_for_timeout(400)
    lb=pg.locator("[role=listbox][aria-label=Insert]")
    ok(await lb.count()==1,"Slash menu opens")
    await pg.keyboard.type("num"); await pg.wait_for_timeout(300)
    first=await lb.locator("[role=option]").first.inner_text()
    ok(first.startswith("Numbered List"),f"Slash filter ({first[:20]!r})")
    await pg.keyboard.press("Enter"); await pg.wait_for_timeout(300)
    ok(await pg.locator(".ed-page ol").count()>0 and "/num" not in await pg.locator(".ed-page").inner_text(),"Enter inserts block and removes /query")
    await pg.keyboard.type("/"); await pg.wait_for_timeout(300); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(250)
    ok(await lb.count()==0,"Esc closes slash menu")
    await pg.keyboard.type("usr/bin/foo"); await pg.wait_for_timeout(200)

    # Context menu
    await pg.locator(".ed-page h3").click(button="right"); await pg.wait_for_timeout(400)
    ok(await pg.get_by_role("menuitem",name="Add Comment").count()==1,"Right-click menu")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(250)

    # Shortcut sheet
    await pg.keyboard.press("Control+/"); await pg.wait_for_timeout(500)
    ok(await pg.locator("dialog[open]").count()==1,"Ctrl+/ opens shortcut sheet")
    await pg.keyboard.type("bold"); await pg.wait_for_timeout(200)
    ok("Bold" in await pg.locator("dialog[open]").inner_text() and "Justify" not in await pg.locator("dialog[open]").inner_text(),"Shortcut search filters")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(700)

    # Status bar
    wc=pg.locator(".lk-statusbar button").first
    await wc.click(); await pg.wait_for_timeout(300)
    ok("Characters" in (await pg.locator(".lk-stats").inner_text()),"Word count popover")
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(200)
    await pg.get_by_role("button",name="Zoom 100 percent. Choose zoom level").click(); await pg.wait_for_timeout(300)
    await pg.get_by_role("menuitemradio",name="150%").click(); await pg.wait_for_timeout(300)
    ok("scale(1.5)" in await pg.evaluate("document.querySelector('.ed-page').style.transform"),"Zoom menu applies")

    # Save status
    await pg.locator(".ed-page h3").click(); await pg.wait_for_timeout(150); await pg.keyboard.type("!"); await pg.wait_for_timeout(300)
    ok("Edited" in await pg.locator(".lk-savestatus").inner_text(),"Shows Edited while typing")
    await pg.wait_for_timeout(2200)
    ok("Saved" in await pg.locator(".lk-savestatus").inner_text(),"Autosave settles to Saved")

    # axe
    for scheme in ["light","dark"]:
        await pg.emulate_media(color_scheme=scheme); await pg.wait_for_timeout(300)
        await pg.add_script_tag(content=AXE)
        res=await pg.evaluate("async()=>{const r=await axe.run(document,{resultTypes:['violations']});return r.violations.map(v=>[v.id,v.nodes.length,v.nodes.slice(0,3).map(n=>n.target.join(' ')+' :: '+(n.any[0]?.message||n.all[0]?.message||'').slice(0,100))])}")
        ok(not res,f"axe {scheme}: {json.dumps(res)[:900]}")
    print("ERRORS:",errs); print(engine,R)
    await b.close()
asyncio.run(main(sys.argv[1] if len(sys.argv)>1 else "chromium"))
