# Stage 5 최종 승인 시안 적용 패키지 — 소스 `d97ccdfa` (PR: Stage 5 잔여 5메뉴 — 도전·동료·퀘스트·출석·설정, 지도 제외)

승인 전체 시안 `468b2222d69953c22df6fbd8d3ad9e19941a87f3` + 증분 `c89592b9e35ae0870a81cfff714bcb7f4d304d25`
(`docs/development-plan/references/ui-redesign-v1/preview-character-xp-final.html`)의 Stage 5 범위(잔여 5메뉴) 구현 결과
`phase1/dist/` 산출물을 고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.

- 직전 패키지: `phase1/qa/stage4-8e45aefb/` — 그대로 유지.
- 이번 소스 커밋: **`d97ccdfa351a6281b8ad5524e6e2a42ae26f08af`** (부모 `f5d1efda9aa8ef81768e4fbe29cbdea17dc4a929` 위 1커밋, 브랜치 `feature/ui-stage5-remaining-menus-20261231`, base `feature/ui-stage4-char-job-skill-20261231`)
- 빌드: `npx tsc --noEmit` 0 errors · `npx vite build` 경고 0 (Node v22.24.0) · `vitest run` 117/117 PASS (localhost DNS shim, 소스 무변경) · 같은 소스 2회 빌드 dist 179파일 SHA-256 전부 동일
- 변경 파일 3: `phase1/src/main.ts`, `phase1/src/design-common-ui.css`, `phase1/index.html`
- 무변경: 게임 로직·밸런스·세이브·에셋·Stage 1~4·지도(mapModal)·AGENTS/QA/ROADMAP·gh-pages·main·PR #41. 병합·배포 없음(Production Freeze 유지).

## 구현 요약
- **도전**: 승인 `.challenge-card` 4장(시련의 탑·보스 러시·현상금·주간 레이드) + `.challenge-copy/.challenge-heading/.tag/.small`, footer DOM 분리.
  기능 보존(사용자 확인 대기): 시련의 탑(도전+소탕)·현상금(일일+주간)은 `.challenge-actions` 안 44px `.btn` 2개.
- **동료**: `.party-line` 4인 + `.party-actions`(균형/공격/지원) + `.companion-list` 3장(초상·정보·컨트롤), 상세·강화 확인·영입 확인 팝업(`.pop-overlay>.pop`), footer DOM 분리.
- **퀘스트**: `.quest-fixed` 4탭 + `.goal`(메인) + `.quest-list.scroll-rail` 카드, 헤더 출석 진입(`#modalAttEntry`, 수령 가능 시 `.att-dot`),
  footer [보상 일괄 받기](보이는 ready 퀘스트 순차 수령) [지도 보기](showFullMap). 기존 지역 이동/던전/엔드게임은 `showTravelPanel()`로 유지.
- **출석**: 승인 `.pop.att-pop` 팝업(`#itemSheet.menu-pop > .pop-overlay`) — 자동 열림(1일 1회)은 운영 경로 유지, QA 빌드(`/qa/`·QA_BUILD)에서는 자동 팝업 생략.
- **설정**: `.settings-group` 2개 — 게임 환경 4행 + 기능 보존 'FPS 표시' 5행, 게임 정보 3링크(패치 내역에 현재 버전 표기 보존), footer [처음부터 초기화], 플레이 안내 팝업.
- 승인 `syncScrollRails()` 이식: 스크롤되는 `.body/.quest-list/.pop-body` 에 `.sr-scroll-live` + `--sr-rail-margin/padding`.

## 알려진 FUNCTIONAL_PRESERVATION_DEVIATION (PENDING_USER_CONFIRMATION — 승인 예외 아님)
기본 게이트 모드에서 승인 기준과의 diff 중 원인이 명확한 기능 보존/에셋 보존 항목 10건(총 117 diff)만 별도 목록으로 분리하고 나머지 전부는 무완화로 대조한다.
`--strict-baseline`(원형 비교)로 실행하면 9개 (화면×뷰포트) 쌍이 FAIL(exit 1, 39 실패 체크)로 그대로 드러난다.
1. 도전 2버튼 카드(시련의 탑 도전+소탕 / 현상금 일일+주간) — `div.challenge-actions` 래퍼, 직접 버튼 4→2, 320·844 텍스트 열 폭 감소.
2. 도전 카드 이미지 2개(보스 러시·주간 레이드) — 승인 시안의 임시 enemy/boss·enemy/forestBoss 대신 게임 기존 보스 아트 보존.
3. 동료 능력치 320×568 2줄 접힘 — 실제 Lv.30 수치가 승인 예시 수치보다 길다(승인 CSS flex-wrap 허용 동작).
4. 설정 'FPS 표시' 5번째 행(+44px) 및 그로 인한 그룹 이동, 360×674 body 스크롤 거동 차이.
5. 설정 패치 내역 행의 현재 버전 표기(현재 r138) — `span.settings-ver`.
자세한 정의: `verify/lock/design-lock.stage5.json` 의 `functional_preservation_deviations`.

## 승인 기준 실측 메모
- 승인 목업 CSS 는 `font-family:'Pretendard','Noto Sans CJK KR'` 를 선언하지만 목업 HTML 에 웹폰트 link 가 없다.
  Stage 5 게이트는 목업에도 같은 Pretendard Variable 파일을 'Pretendard' 별칭으로 등록해 양쪽을 같은 글꼴·글리프 폭으로 측정한다
  (`verify/verify_design_lock_stage5.py` `MOCKUP_FONT_ALIAS_CSS`). 허용오차는 Stage 4 와 동일(완화 없음).

## 고정 SHA 실행 URL (raw.githack)
- `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage5-d97ccdfa/index.html`
- 로컬 정적 서버: `http://127.0.0.1:<port>/qa/index.html` (`/qa/` 경로 → IS_QA true, 운영 세이브와 분리, `window.__game` 사용)

## 구성 (214개 파일 + 문서)
| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 172 | `phase1/dist/assets/` 원문 (vite 해시 산출물) |
| `assets-b/` | 35 | dist 산출물 + 직전 패키지와 동일 blob 재사용 |
| `README.md`, `STAGE5_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |
