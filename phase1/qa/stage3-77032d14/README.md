# Stage 3 실행 패키지 — 소스 `77032d14` (PR #36 Stage 3: 가방 승인 디자인 468b2222 적용)

모바일 웹 RPG 「검과 룬」 3단계 — 가방 승인 디자인(`468b2222d69953c22df6fbd8d3ad9e19941a87f3` `docs/development-plan/references/ui-redesign-v1/`)의
`phase1/dist/` 산출물을 고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.

- 기반: PR #36 최종 HEAD `7469384d8d32ccd7b8bcc11718824f19862b725c` (`feature/ui-stage2-hud-nav-20261231`)
- 이번 소스 커밋: **`77032d14f77c2f5a099b1f728829f764b95a8b2c`** (브랜치 `feature/ui-stage3-bag-20261231`, 별도 Draft PR)
- 빌드: `npm run build` (tsc --noEmit && vite build; Node v22.24.0, vite 5.4.21, `PATCH_VERSION`/`QA_BUILD`/`BUILD_COMMIT` 미설정)
- 기존 `phase1/qa/stage1-0f08402/`·`stage2-*/`·`integrated/`·PR #32/#34/#35/#36/#37/#38 무변경. 병합·`gh-pages` 배포·Stage 4 착수 없음.

## 소스 변경 (3파일, 부모 `7469384d`)

| 파일 | 변경 요약 |
|---|---|
| `phase1/index.html` | `#modalHead`에 `.head-chip#modalHeadChip`, `#modal`에 `footer.foot#modalFoot` 추가 (가방 전용, 다른 메뉴에서는 hidden) |
| `phase1/src/main.ts` | `showBagPanel()` = 승인 bag-modal DOM(공통 mhead+chip / `.bag-filter.bagChips2` / `.bag-grid>.bag-cell>.slot` / `#modalFoot` 3버튼). `showItemDetail·showPotionDetail·showSetPopup·showBulkPopup` = 승인 `.pop` 팝업(`#itemSheet` dim). `fitItemSheetToBagRow()`=`#modalFoot` 상단 기준(1-B). `hideModal` 필터 닫힘, ESC/바깥 클릭 분류 메뉴 닫힘, bulk 확인 가드 |
| `phase1/src/design-common-ui.css` | Stage 3 보완 38줄: `.foot[hidden]`, 구형 `.slot` 레거시 무력화, `.check.up`(↑), item-tile/pstats/pnote·bulk 수수료 행 소형 보완 (승인 규칙 값 변경 없음) |

### 승인 468b2222 대비 적용 내역 (사용자 결정 1-B · 2-A · 3-A · 4-A)
- **1-B**: 아이템/물약 상세 팝업은 승인 `.pop`(mhead 제목·닫기, pop-body, foot 강화/장착/분해) 모양 그대로, `#itemSheet` dim 하단을 `#modalFoot` 상단에 맞춰 **하단 3버튼(자동 장착·잉여 일괄 분해·세트 자세히)이 상세 열림 중에도 표시·hit-test 유지**. 다른 하단 버튼을 누르면 상세를 닫고 기존 기능 실행.
- **2-A**: `세트 자세히` = 승인 `.pop.set-pop` (장착 세트 카드: 2세트/4세트 효과·적용/미적용, 닫기).
- **3-A**: `잉여 일괄 분해` = 승인 `.pop.bulk-pop` (그룹 목록 2열/가로 3열) + 실제 **수수료 골드(-N·개당 1,000)·룬 정수(+N)** 행. 전체 화면 덮음 + 확인 중 다른 버튼·중복 클릭 가드, 표시 수치 = 실제 처리 결과 1:1.
- **4-A**: 빈 자리 25칸 placeholders 제거(시안 bag-grid 는 실제 아이템만). 인벤토리/용량/로직 변경 없음. 필터 결과 없을 때만 기존 "해당 종류의 장비가 없다" 문구.
- 공통 `mhead`(head-icon nav_bag + h2 가방 + `장비 N · 물약 N` chip + 금색 ×), `.btn`/`.foot`, `.bag-grid` 5열·gap 6/5·`.slot`(--frame 등급 프레임, 아이콘 83%), `.check`(금 ✓)·`.slotbadge`(+N/×N/Lv.N/↑) — 승인 CSS 그대로.
- 등급 프레임: 일반 slate / 희귀 blue / 영웅 purple / 전설·신화·초월 gold(기존 승인). 물약 green·blue·purple·gold. 에셋 SHA-256 게임 lite pack = 시안 asset-references 동일(교체 없음).

## 고정 SHA 실행 URL (raw.githack)
- `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage3-77032d14/index.html`
- 로컬 정적 서버: 저장소 루트 서빙 후 `http://127.0.0.1:<port>/phase1/qa/stage3-77032d14/index.html`
- `index.html` 은 `phase1/dist/index.html` 원문 그대로(`<base href>` 없음). 경로에 `/qa/` 가 있어 `IS_QA` true(운영 세이브와 분리, `window.__game` 사용).

## 구성 (206개 파일 + 문서)
| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 164 | `phase1/dist/assets/` 원문 (vite 해시 산출물) |
| `assets-b/` | 35 | dist 산출물 2종 + stage2 패키지의 기존 Git blob 33종(입장 후 404 0건) |
| `README.md`, `STAGE3_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |
