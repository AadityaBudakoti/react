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
      await pg.goto(PREVIEW + "?view=social"); await pg.wait_for_timeout(1200)
      await pg.add_script_tag(content=AXE)
      async def audit(label):
        nonlocal total
        await pg.mouse.move(2, 990); await pg.wait_for_timeout(250)
        res=await pg.evaluate(RUN)
        total+=len(res)
        print(f"== {scheme} / {label}: {len(res)}")
        for v in res:
          print(" ",v["id"]); [print("    ",x) for x in v["n"][:6]]
      ph=pg.locator(".sd-phone"); A,B,C,D=[ph.nth(i) for i in range(4)]
      c=lambda l: l.evaluate("e=>e.scrollIntoView({block:'center'})")
      await audit("page")
      await A.get_by_role("button", name="Mira Holt, new story").click(); await pg.wait_for_timeout(800); await audit("story"); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
      cb=A.get_by_role("button", name=re.compile("^Comment, ")).first; await c(cb); await cb.click(); await pg.wait_for_timeout(700)
      await A.get_by_role("button", name="View 2 replies").click(); await pg.wait_for_timeout(400); await audit("comments"); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
      mb=A.get_by_role("button", name="More options").first; await c(mb); await mb.click(); await pg.wait_for_timeout(500); await audit("action sheet"); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
      await A.get_by_role("button", name=re.compile("^Activity")).last.click(); await pg.wait_for_timeout(500); await audit("activity")
      await A.locator(".lks-tabbar").get_by_role("button", name="Profile").click(); await pg.wait_for_timeout(500); await audit("profile")
      await A.locator(".lks-tabbar").get_by_role("button", name="Search").click(); await pg.wait_for_timeout(400); await audit("search")
      await c(B); await B.locator(".lks-snap").evaluate("e=>e.scrollTo(0,e.clientHeight)"); await pg.wait_for_timeout(2500); await audit("live")
      await c(C); await C.get_by_role("button", name=re.compile("^Lena Novak")).click(button="right"); await pg.wait_for_timeout(500); await audit("chat actions")
      await pg.keyboard.press("Escape")
      await c(D); b6=D.locator("[data-mid='t6'] .lks-bubble"); await c(b6); await b6.click(button="right"); await pg.wait_for_timeout(500); await audit("message menu"); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
      await D.get_by_role("button", name="Attach").click(); await pg.wait_for_timeout(600); await audit("attach"); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(400)
      mic=D.get_by_role("button", name=re.compile("^Record voice")); await mic.focus(); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(800); await audit("recording")
      await D.get_by_role("button", name="Delete recording").click()
      G=pg.locator(".sd-gallery"); await c(G); rb=G.locator(".lks-react__btn"); await rb.focus(); await pg.keyboard.press("ArrowUp"); await pg.wait_for_timeout(400); await audit("reaction picker")
      await pg.close()
    await b.close()
  print("TOTAL", total)
asyncio.run(main())
