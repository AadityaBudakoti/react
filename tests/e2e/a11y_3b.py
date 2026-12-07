import asyncio, sys, re
from _env import PREVIEW, chromium_kw, axe_source
from playwright.async_api import async_playwright
AXE=axe_source()
RUN="async()=>{const r=await axe.run(document,{resultTypes:['violations']});return r.violations.map(v=>({id:v.id,n:v.nodes.map(n=>n.target.join(' ').slice(-80)+' | '+(n.any[0]?.message||n.all[0]?.message||'').slice(0,120))}))}"
async def main():
  total=0
  async with async_playwright() as p:
    b=await p.chromium.launch(**chromium_kw())
    for scheme in ["light","dark"]:
      pg=await b.new_page(viewport={"width":1440,"height":980},color_scheme=scheme)
      await pg.goto(PREVIEW + "?view=review"); await pg.wait_for_timeout(1200)
      await pg.add_script_tag(content=AXE)
      async def audit(label):
        nonlocal total
        await pg.mouse.move(2, 970)
        await pg.wait_for_timeout(150)
        res=await pg.evaluate(RUN)
        # The demo document has one deliberate heading-level skip, for the accessibility checker to find.
        res=[dict(v, n=[x for x in v["n"] if not (v["id"]=="heading-order" and "h-method" in x)]) for v in res]
        # Tooltips (role=tooltip) are portalled to <body>, outside landmarks, by design.
        tips = await pg.evaluate("document.querySelectorAll('[data-radix-popper-content-wrapper] [role=tooltip]').length")
        res=[dict(v, n=[x for x in v["n"] if not (v["id"]=="region" and tips and "radix-popper" in x)]) for v in res]
        res=[v for v in res if v["n"]]
        total+=len(res)
        print(f"== {scheme} / {label}: {len(res)} violations")
        for v in res:
          print(" ",v["id"]); [print("    ",x) for x in v["n"][:6]]
      await audit("default (comments)")
      tb = pg.get_by_role("toolbar", name="Document")
      await tb.get_by_role("button", name=re.compile("^Find")).click()
      await pg.get_by_role("textbox", name="Find").fill("the")
      await pg.get_by_role("button", name="Show replace").click()
      await pg.wait_for_timeout(300); await audit("find bar")
      await pg.keyboard.press("Escape")
      for panel in ["Changes","Version History","Accessibility"]:
        await pg.get_by_role("radio", name=panel).click(); await pg.wait_for_timeout(400)
        if panel=="Accessibility":
          await pg.get_by_role("button", name=re.compile("Image has no description")).click(); await pg.wait_for_timeout(400)
        await audit(panel)
      await tb.get_by_role("button", name=re.compile("^View")).click()
      await pg.get_by_role("menuitemradio", name="Outline").click(); await pg.wait_for_timeout(300); await audit("outline")
      for name, dlg in [("Page Setup","Page Setup"),("Print","Print"),("Equation","Insert Equation")]:
        await tb.get_by_role("button", name=re.compile("^"+name)).click(); await pg.wait_for_timeout(1200)
        await audit(dlg+" dialog")
        for _ in range(2):
          if await pg.locator("dialog[open][data-phase=open]").count(): await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
      for name in ["Table","Symbol","Shape","Chart"]:
        await tb.get_by_role("button", name=re.compile("^"+name)).click(); await pg.wait_for_timeout(400)
        await audit(name+" popover")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
      await pg.locator('.rv-pages [data-block="img1"]').click(); await pg.wait_for_timeout(300); await audit("image selected")
      await pg.locator('.rv-pages [data-block="tbl1"]').click(); await pg.wait_for_timeout(300); await audit("table selected")
      await pg.close()
    await b.close()
  print("TOTAL", total)
asyncio.run(main())
