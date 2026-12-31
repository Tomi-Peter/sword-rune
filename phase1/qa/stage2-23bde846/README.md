# Stage 2 실행 패키지 — 소스 `23bde846` (PR #36 HOLD 보완: 전투 기본공격·물약 아이콘 표시 수정)

모바일 웹 RPG 「검과 룬」 2단계 실제 게임 UI 구현(승인 디자인 `468b2222d69953c22df6fbd8d3ad9e19941a87f3`)의
`phase1/dist/` 산출물을 고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.
기반은 PR #35 최종 HEAD `e12a3ee9507d6649c0f6d9eb77d4b498fd899481`, 직전 소스 `b1ce0327`, 이번 소스 커밋
**`23bde8462985461bbfef7b453adb623815264fc7`** (브랜치 `feature/ui-stage2-hud-nav-20261231`, Draft PR #36)을
`npm run build`(tsc --noEmit && vite build; Node v22.24.0, vite 5.4.21)으로 빌드한 결과다.

## 변경(1파일: phase1/src/main.ts)
- `rebuildSkillButtons()` 끝과 `refreshPotionBtn()` 의 innerHTML 갱신 직후 `applyBAssetDom()` 호출 추가.
- 원인: `app.css` 의 `img[data-b-asset]:not(.b-loaded){opacity:0}`. 두 함수가 innerHTML 로 새 `<img data-b-asset=…>`
  (기본공격 `bag-icon:weapon_ice_sword`, 물약 `potion:hpPotion`)를 만들면서 b-loaded 클래스를 다시 붙이지 않아
  두 아이콘이 영구 opacity:0 이었다. 회전 베기·룬 강타·새벽의 빛은 data-b-asset 없는 data URL img 라 정상 표시.
- HUD·하단 6탭·ATB·가방·나머지 아이콘 3종·게임 로직·밸런스·세이브·월드 무변경.

## 실행 URL (고정 SHA)
https://raw.githack.com/Tomi-Peter/sword-rune/<PACKAGE_COMMIT>/phase1/qa/stage2-23bde846/index.html

## 검증 요약
- 9뷰포트(320×568, 360×674, 360×730, 360×740, 390×720, 390×844, 412×915, 430×932, 844×390) 필드·보스전 캡처:
  뷰포트마다 **새 브라우저 프로세스**로 캡처(웹 컨텍스트 로스트 0), 기본공격·물약 img `b-loaded`·opacity 1·naturalWidth 192,
  실제 픽셀에 아이콘 5종·캐릭터 본체·이름표 텍스트·HP 바 표시.
- 아이콘 재생성 주기: 전투 진입 → 물약 사용(refreshPotionBtn) → 전투 승리 종료 → 전투 재진입 → rebuildSkillButtons()
  4단계 모두 아이콘 5종 픽셀 동일(기본공격 파랑 25px, 물약 빨강 59px).
- 의도적 WebGL 컨텍스트 로스트·복원(`WEBGL_lose_context` loseContext→restoreContext): 복원 후 필드(토미·리아 본체·이름표)와
  전투(보스·토미·리아·솜이 본체·이름표·HP 바·스킬 5아이콘·기본공격/물약 클릭) 정상 표시·동작.
- 연속 녹화 2종: 844×390 가로(타이틀→필드 이동→보스전→보스 격파 종료), 390×844 세로(필드→전투→스킬·물약 클릭).
- `tsc --noEmit` 0 · `vitest` 117/117 · `vite build` 무경고 · 콘솔 오류 0.

자세한 내용: `docs/development-plan/phaseb-foundation/STAGE2_HUD_NAV_EVIDENCE_20261231.md` §7
