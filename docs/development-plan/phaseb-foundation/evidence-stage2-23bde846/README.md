# evidence-stage2-23bde846 — PR #36 HOLD 2건 수정 증거 (소스 `23bde846` / 패키지 `stage2-23bde846`)

- 대상: Draft PR #36 `feature/ui-stage2-hud-nav-20261231`
- 소스 커밋: `23bde8462985461bbfef7b453adb623815264fc7` (부모 `ad6f4ee7`) — `phase1/src/main.ts` 1파일
- 실행 패키지: `phase1/qa/stage2-23bde846/` (206파일, 패키지 커밋 `e10809b861371fd91246b133e50c24dd63d85f93`)
- 고정 SHA URL: https://raw.githack.com/Tomi-Peter/sword-rune/e10809b861371fd91246b133e50c24dd63d85f93/phase1/qa/stage2-23bde846/index.html
- 승인 디자인 `468b2222d69953c22df6fbd8d3ad9e19941a87f3`, 병합·`gh-pages` 배포·3단계 착수 없음.

## 결함 1 — 기본공격·물약 아이콘 미표시
- 원인: `app.css` `img[data-b-asset]:not(.b-loaded){opacity:0}`. `rebuildSkillButtons()`·`refreshPotionBtn()` 이 `innerHTML` 로 새 `<img data-b-asset="bag-icon:weapon_ice_sword">`·`<img data-b-asset="potion:hpPotion">` 를 만들지만 `applyBAssetDom()` 을 다시 호출하지 않아 `b-loaded` 가 붙지 않음 → 영구 `opacity:0`. (회전 베기·룬 강타·새벽의 빛은 `data-b-asset` 없는 data URL img 라 정상 표시.)
- 수정: 두 함수에 `applyBAssetDom()` 1줄씩 추가.
- 증거:
  - `stage2-fix-battle-icons-before-after.png` — 동일 조건(390×844, 같은 세이브·보스전·동일 스크립트) 전/후.
  - `stage2-icons-cycle.json` — 전투 진입 → 물약 사용 → 전투 승리 종료 → 전투 재진입 → `rebuildSkillButtons()` 재생성 4단계 모두:
    - 수정 전(`b1ce0327`): `skill-basic` opacity `0`·blue 0px, `potionBtn` opacity `0`·red 0px (전 단계).
    - 수정 후(`23bde846`): 5아이콘 모두 opacity `1`, `skill-basic`·`potionBtn` = `b-loaded`, naturalWidth 192, 기본공격 파랑 25px·물약 빨강 59px, 4단계 값 동일. 물약 사용 4→3, HP 231→266 실제 반영.
  - 9뷰포트(`stage2-capture-9vp.json`): 전부 `b-loaded`·opacity 1·naturalWidth 192·콘솔 오류 0.

## 결함 2 — 844×390 필드 캐릭터 본체·이름표 텍스트 소실
- 규명: 게임 코드가 아닌 **구 캡처 세션의 WebGL 컨텍스트 로스트**.
  - 구 캡처(5뷰포트를 한 Chromium 프로세스에서 연속 촬영): 844×390 페이지에서 `webglcontextlost@12.26s` → `webglcontextrestored@13.26s` 발생(Phaser `WebGL Context lost. Renderer disabled` → `restored`). 복원 직후 촬영 프레임에서 CanvasTexture 기반(캐릭터 프레임·이름표 Text)만 투명, 이미지 텍스처·Graphics(그림자·HP 바·이름표 배경)는 정상.
  - 단일 844×390 세션 22초 유지: 컨텍스트 로스트 0회, 본체·이름표 정상.
  - 같은 구 패키지 `b1ce0327` 도 뷰포트별 새 브라우저에서는 정상(`stage2-fix-844x390-field-before-after.png` 세 번째 패널).
- 수정(QA 캡처 환경): 뷰포트마다 **새 Chromium 프로세스**로 캡처, 캡처 중 컨텍스트 로스트 이벤트 감시 → 9뷰포트 `lost=[]`.
- 의도적 컨텍스트 로스트·복원 테스트(`WEBGL_lose_context` `loseContext()` → `restoreContext()`, `stage2-context-loss-test.json`):
  - `LOST@8917` → `RESTORED@9823` 후 필드: 토미·리아 본체, 이름표 텍스트 "토미"·"리아", HP 바, 동료(솜이) 모두 정상 표시(`stage2-ctxrestore-field.png`).
  - 복원 후 전투: 보스·토미·리아·솜이 본체, 이름표·HP 바, 스킬 5아이콘(b-loaded/opacity 1) 정상(`stage2-ctxrestore-battle.png`), 기본공격·물약 실제 클릭 동작(HP 231→340, 물약 4→3) (`stage2-ctxrestore-battle-after-clicks.png`). → **런타임 복원 결함 없음.**
- 연속 녹화 2종(컨텍스트 로스트 0):
  - `stage2-play-844x390-field-battle-end.mp4` — 타이틀 → 필드 이동 → 보스전 → `보스 격파!` 종료까지 19.6s, 490프레임. 1fps 추출 프레임 전부에서 본체·이름표 표시.
  - `stage2-play-390x844-battle-icons.mp4` — 필드 → 전투 → 스킬·물약 클릭 22.6s, 565프레임.

## 9뷰포트 최종 캡처
`final-{320x568,360x674,360x730,360x740,390x720,390x844,412x915,430x932,844x390}-{field,battle}.png`
- 모두 뷰포트별 새 브라우저, 동일 세이브(Lv.11·골드 1,619·정수 232·물약 4·HP/MP 68%·보스 `등대 수호자 엔트 Lv.10` HP 70%·ATB 토미 90).
- 육안 확인: 5아이콘(기본공격·회전 베기·룬 강타·새벽의 빛·물약) + 캐릭터 본체 + 이름표 텍스트("토미" 등) + HP 바 전부 표시.
