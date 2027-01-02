import asyncio, json, os, sys
from playwright.async_api import async_playwright
OUT=os.path.join(os.path.dirname(__file__),'qa'); os.makedirs(OUT,exist_ok=True)
URL=os.environ.get('QA_URL','http://127.0.0.1:8793/?qa=1')
TAG=sys.argv[1] if len(sys.argv)>1 else 'after'
async def boot(page):
    errs=[]
    page.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    page.on('pageerror',lambda e: errs.append(str(e)))
    await page.goto(URL); await page.wait_for_function('window.__game!==undefined',timeout=60000)
    await page.evaluate('localStorage.clear()'); await page.reload()
    await page.wait_for_function('window.__game!==undefined',timeout=60000); await page.wait_for_timeout(1000)
    return errs
async def state(page):
    return await page.evaluate("""()=>{const s=window.__game.scene;return {classId:s.save.classId,level:s.save.level,gold:s.save.gold,
      advanced:s.save.advanced,advanced2:s.save.advanced2,spec:s.save.specialization,preset:s.save.buildPreset,
      skillLevels:s.save.skillLevels,eqA:s.save.equippedActive,eqP:s.save.equippedPassive,sp:s.skillPoints()}}""")
async def metrics(page):
    return await page.evaluate("""()=>{const b=document.getElementById('modalBody');
      const cards=[...document.querySelectorAll('[data-pick-class],[data-class]')];
      return {scrollPx:b.scrollHeight-b.clientHeight,clientH:b.clientHeight,scrollH:b.scrollHeight,
        overflowX:document.documentElement.scrollWidth-document.documentElement.clientWidth,
        cards:cards.length,cardRects:cards.map(c=>{const r=c.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]}),
        text:b.innerText.slice(0,900)}}""")
async def open_class(page):
    await page.click('[data-nav="hero"]'); await page.wait_for_timeout(350)
    await page.click('[data-tab="class"]'); await page.wait_for_timeout(350)
async def main():
    checks={}
    async with async_playwright() as pw:
        kw={'proxy':{'server':os.environ['https_proxy'],'bypass':'127.0.0.1,localhost'}} if os.environ.get('https_proxy') else {}
        b=await pw.chromium.launch(**kw)
        ctx=await b.new_context(viewport={'width':390,'height':720},is_mobile=True,has_touch=True,device_scale_factor=2)
        page=await ctx.new_page(); errs=await boot(page)
        # Lv6, 1차 완료, 골드1252 (QA 문서 재현 상태)
        await page.evaluate("""window.__game.grant({level:6,gold:1252,essence:103,hp:9999,mp:9999,
          advanced:{swordsman:true},skillLevels:{whirl:2,heavy:1,heal:1,p_blade:1,p_vital:1}})""")
        await open_class(page)
        checks['initial']=await metrics(page)
        await page.screenshot(path=f'{OUT}/class71-{TAG}-390x720.png')
        if TAG=='after':
            # 후보 선택 = 미리보기만, 실제 직업 유지 (QA-036/038)
            before=await state(page)
            await page.click('[data-pick-class="mage"]'); await page.wait_for_timeout(350)
            checks['pick_mage_state_unchanged']=(await state(page))==before
            checks['pick_mage_metrics']=await metrics(page)
            await page.screenshot(path=f'{OUT}/class71-after-pick-mage.png')
            # 전환 확인 취소 -> 변경 0
            await page.click('#classCta'); await page.wait_for_timeout(350)
            checks['switch_confirm_text']=await page.evaluate("document.getElementById('modalBody').innerText.slice(0,600)")
            await page.screenshot(path=f'{OUT}/class71-after-switch-confirm.png')
            await page.click('#confirmNo'); await page.wait_for_timeout(350)
            checks['switch_cancel_unchanged']=(await state(page))==before
            # 전환 확정 -> 자동투자 1SP 명시대로, 패시브 정합
            await page.click('#classCta'); await page.wait_for_timeout(300)
            await page.click('#confirmYes'); await page.wait_for_timeout(400)
            st=await state(page); checks['after_switch_mage']=st
            checks['mage_passives_only_current']=await page.evaluate("""()=>{const s=window.__game.scene;
              return s.save.equippedPassive.every(id=>id.startsWith('p_arcane')||id.startsWith('p_focus'))}""")
            # 검사로 복귀: 기존 투자/전직 유지, 패시브 재장착
            await page.click('[data-pick-class="swordsman"]'); await page.wait_for_timeout(300)
            await page.click('#classCta'); await page.wait_for_timeout(300)
            await page.click('#confirmYes'); await page.wait_for_timeout(400)
            checks['back_swordsman']=await state(page)
            # 2차 전직 조건 부족: 버튼 비활성 + 부족 수치 (QA-037)
            checks['second_advance_cta']=await page.evaluate("""()=>{const b=document.getElementById('classCta');
              return {text:b.textContent,disabled:b.disabled,body:document.getElementById('modalBody').innerText.slice(0,700)}}""")
            # 프리셋 상세: 정확한 SP 미리보기 후 적용, 실제 소비 일치 (QA-040)
            sp0=(await state(page))['sp']['available']
            await page.click('#presetEntry'); await page.wait_for_timeout(350)
            checks['preset_detail_text']=await page.evaluate("document.getElementById('modalBody').innerText.slice(0,800)")
            await page.screenshot(path=f'{OUT}/class71-after-preset.png')
            plan_sp=await page.evaluate("""()=>{const el=document.querySelector('[data-preset-plan="single"]');
              return el?Number(el.dataset.sp):null}""")
            await page.click('[data-preset-apply="single"]'); await page.wait_for_timeout(400)
            sp1=(await state(page))['sp']['available']
            checks['preset_sp']={'before':sp0,'planned':plan_sp,'after':sp1,'match':plan_sp is not None and sp0-sp1==plan_sp}
            # 특화 Lv6 잠금 비활성 (QA-037)
            await page.click('#specEntry'); await page.wait_for_timeout(350)
            checks['spec_locked']=await page.evaluate("""()=>({btns:[...document.querySelectorAll('[data-spec-pick]')].map(b=>b.disabled),
              text:document.getElementById('modalBody').innerText.slice(0,500)})""")
            await page.screenshot(path=f'{OUT}/class71-after-spec-locked.png')
            await page.click('#detailBack'); await page.wait_for_timeout(300)
            # 전직 경계: Lv5/300골드 새 직업(궁수) 1차 성공 1회 차감 (T63)
            await page.evaluate("""window.__game.grant({level:5,gold:300,classId:'archer',advanced:{swordsman:true},
              skillLevels:{multishot:1}})""")
            await page.evaluate("window.__game.scene.classPreview=null;window.__game.scene.showHeroPanel()")
            await page.wait_for_timeout(350)
            checks['advance_ready_cta']=await page.evaluate("""()=>{const b=document.getElementById('classCta');
              return {text:b.textContent,disabled:b.disabled}}""")
            await page.click('#classCta'); await page.wait_for_timeout(300)
            checks['advance_confirm_text']=await page.evaluate("document.getElementById('modalBody').innerText.slice(0,600)")
            await page.click('#confirmYes'); await page.wait_for_timeout(400)
            st=await state(page); checks['after_advance']={'gold':st['gold'],'advanced':st['advanced']}
            # 2차 이름 표시 (QA-039): Lv10 2차 완료 상태
            await page.evaluate("""window.__game.grant({level:10,gold:2000,advanced:{archer:true},advanced2:{archer:true}})""")
            await page.evaluate("window.__game.scene.showHeroPanel()"); await page.wait_for_timeout(350)
            checks['second_name_text']=await page.evaluate("document.getElementById('modalBody').innerText.slice(0,500)")
            await page.screenshot(path=f'{OUT}/class71-after-second.png')
            # 뷰포트 전수 (T62)
            for w,h,name in [(390,844,'390x844'),(360,640,'360x640'),(320,568,'320x568'),(412,780,'412x780'),(844,390,'landscape')]:
                await page.set_viewport_size({'width':w,'height':h}); await page.wait_for_timeout(500)
                checks[f'vp_{name}']=await metrics(page)
                await page.screenshot(path=f'{OUT}/class71-after-{name}.png')
        checks['console_errors']=errs
        print(json.dumps(checks,ensure_ascii=False,indent=1))
        with open(f'{OUT}/class71-{TAG}-results.json','w') as f: json.dump(checks,f,ensure_ascii=False,indent=1)
        await b.close()
asyncio.run(main())
