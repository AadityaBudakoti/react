import asyncio, re
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
AXE=axe_source()
RUN="async()=>{const r=await axe.run(document,{resultTypes:['violations']});return r.violations.map(v=>({id:v.id,n:v.nodes.map(n=>n.target.join(' ').slice(-90)+' | '+(n.any[0]?.message||n.all[0]?.message||n.none[0]?.message||'').slice(0,140))}))}"
async def main():
  total=0
  async with async_playwright() as p:
    b=await p.chromium.launch(**chromium_kw())
    for scheme in ["light","dark"]:
      pg=await b.new_page(viewport={"width":1440,"height":1000},color_scheme=scheme)
      await pg.goto(PREVIEW + "?view=collab"); await pg.wait_for_timeout(1200)
      await pg.add_script_tag(content=AXE)
      async def audit(label):
        nonlocal total
        await pg.mouse.move(2, 990); await pg.wait_for_timeout(200)
        res=await pg.evaluate(RUN)
        tips = await pg.evaluate("document.querySelectorAll('[data-radix-popper-content-wrapper] [role=tooltip]').length")
        res=[dict(v, n=[x for x in v["n"] if not (v["id"]=="region" and tips and "radix-popper" in x)]) for v in res]
        res=[v for v in res if v["n"]]
        total+=len(res)
        print(f"== {scheme} / {label}: {len(res)}")
        for v in res:
          print(" ",v["id"]); [print("    ",x) for x in v["n"][:6]]
      async def esc():
        for _ in range(2):
          await pg.keyboard.press("Escape"); await pg.wait_for_timeout(350)
      W=pg.locator(".cd-window")
      await audit("page")
      await W.get_by_role("button", name=re.compile("people here")).click(); await pg.wait_for_timeout(400); await audit("presence"); await esc()
      await W.get_by_role("button", name="Share", exact=True).click(); await pg.wait_for_timeout(600)
      d=pg.get_by_role("dialog", name=re.compile("Share"))
      await d.get_by_role("combobox", name="Add people").fill("sam"); await pg.wait_for_timeout(200); await audit("share + suggestions")
      await d.get_by_role("combobox", name="Add people").press("Enter"); await d.get_by_role("combobox", name="Add people").type("x@y,"); await pg.wait_for_timeout(200); await audit("share inviting")
      await esc(); await esc(); await esc()
      await pg.get_by_role("radio", name="Offline").click(); await pg.wait_for_timeout(400); await audit("offline banner")
      await pg.get_by_role("radio", name="Conflict").click(); await pg.wait_for_timeout(400); await audit("conflict banner")
      await pg.get_by_role("radio", name="Viewer").click(); await pg.wait_for_timeout(300); await audit("viewer")
      await pg.get_by_role("radio", name="Owner").click()
      await W.get_by_role("button", name=re.compile("^Activity")).click(); await pg.wait_for_timeout(300); await audit("activity")
      F=pg.locator(".cd-files")
      await F.get_by_role("button", name="New").click(); await pg.wait_for_timeout(600); await audit("templates")
      await pg.get_by_role("dialog", name="Choose a Template").get_by_role("button", name=re.compile("^Field Report")).last.click(); await pg.wait_for_timeout(600); await audit("template preview"); await esc(); await esc()
      await pg.get_by_role("button", name="Simulate 5 imports").click(); await pg.wait_for_timeout(5000); await audit("imports")
      for name in ["Export…","Word Count…","Close Document…"]:
        await pg.get_by_role("button", name=name).click(); await pg.wait_for_timeout(600); await audit(name); await esc()
      await F.get_by_role("radio", name="Trash").click(); await pg.wait_for_timeout(300); await audit("trash")
      M=pg.locator(".md-phone")
      fb=M.get_by_role("button", name="Format", exact=True); await fb.focus(); await fb.press("Enter"); await pg.wait_for_timeout(600); await audit("bottom sheet"); await esc()
      for name in ["Bookmarks…","Cross-Reference…"]:
        await pg.get_by_role("button", name=name).click(); await pg.wait_for_timeout(600); await audit(name); await esc()
      await pg.get_by_role("radio", name="Side by Side").click(); await pg.wait_for_timeout(300); await audit("compare side")
      at=pg.locator(".cd-try input"); await at.click(); await at.type("teh "); await pg.wait_for_timeout(300); await audit("autocorrect undo")
      sl=pg.get_by_role("slider", name="Toolbar width"); await sl.focus(); await sl.press("Home"); await pg.wait_for_timeout(300); await audit("responsive narrow")
      await pg.close()
    await b.close()
  print("TOTAL", total)
asyncio.run(main())
