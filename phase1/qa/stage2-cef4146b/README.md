# Stage 2 실행 패키지 — 소스 `cef4146b` (HUD·하단 6탭·공통 모달 + 승인 이름표·HP 바 + 최종 HOLD 3건·P1 가방 회귀 수정)

모바일 웹 RPG 「검과 룬」 2단계 실제 게임 UI 구현(승인 디자인 `468b2222d69953c22df6fbd8d3ad9e19941a87f3`)의
`phase1/dist/` 산출물을 고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.
기반은 PR #35 최종 HEAD `e12a3ee9507d6649c0f6d9eb77d4b498fd899481`, PR #36 이전 HEAD
`3fd5c432775afd9189d4de73baa695ac24d501fc` 이며, 브랜치 `feature/ui-stage2-hud-nav-20261231`(Draft PR #36)의
최종 소스 커밋 **`cef4146bd4985e2ba891c4e41b3780acd0b4c4c8`** 을 `npm run build`
(tsc --noEmit && vite build; Node v22.24.0, vite 5.4.21, `PATCH_VERSION`·`QA_BUILD`·`BUILD_COMMIT` 미설정)로
빌드한 결과다. 기존 `phase1/qa/integrated/execution.html`·`phase1/qa/stage1-0f08402/`·이전 패키지 `phase1/qa/stage2-8951ccda/`·
PR #32/#34/#35 는 건드리지 않았다. 병합·`gh-pages` 배포·3단계 착수·지도 개편·게임 로직/세이브/밸런스/월드 변경 없음.

## 이번 소스 커밋(`cef4146b`)에서 바뀐 것 — 최종 HOLD 3건 + P1 가방 회귀

| # | 결함 | 수정(최소) | 실측 결과(수정 후) |
|---|---|---|---|
| HOLD 1 | `320×568` 전투: ATB 패널(`#atbWrap`)이 보스 이름표·HP 바를 가림 | `layoutBattleLabels()` 행 후보 `[0,±30,…,±240]` 확장 + 화면 밖 후보 제외, 플레이어/동료 이름표+HP 바 실제 박스 추가, 다수 적 가로 후보(±24/±48). 후보 X를 `clampBattleLabelX()` 결과 기준으로 계산해 실제 렌더와 일치 | `320×568` 보스 이름표 y **178.6~199.6**, HP y **201.6~206.5** (ATB 하단 168 아래) → ATB 겹침 **0** (이전 854.3+139.5px²). `360×674` 보스 이름표도 ATB 겹침 **0**(이전 138.6px²) |
| HOLD 2 | `360×730` 비교 캡처 2장(필드·전투)이 출석창(`매일 출석`) 열린 채 촬영 | 소스 변경 없음 — 캡처 스크립트가 모달·대화·출석 자동열림 큐(`hideModal` 60ms 지연 재오픈)가 조용해질 때까지 닫은 뒤 촬영하고 촬영 직전 `#modal`·`#dialogue` 닫힘을 확인 | `stage2-matched-{field,battle}-360x730.png` 모두 **모달/대화 닫힘**(none) 재촬영. 5뷰포트 10장 전부 닫힘 확인 |
| HOLD 3 | `844×390` 필드: `리아와 대화하기` 버튼이 플레이어(토미) 이름표·HP 바를 가림 | `placeInteractBtn()` 이 플레이어 이름표+HP 바 CSS 박스와 겹칠 때만 `#interactBtn.avoid-plate`(우측 63px, 퀘스트 바 우측 정렬) / `.avoid-plate-left`(좌측 63px) 부여. 세로 배치·승인 버튼 모양 무변경 | `844×390` 버튼 x **662~781**, y 212~256 → 토미 이름표·HP 바와 겹침 **0** (이전 353.6+290px²). 세로 8뷰포트는 중앙 배치 그대로 |
| P1 가방 | 가방 하단 3버튼(`자동 장착`·`잉여 일괄 분해`·`세트 자세히`) 잘림: `.bag2` 가 목록 높이만큼 커짐 | `#modalBody>.bag2{flex:1 1 0;min-height:0;overflow:hidden}` 로 `.bag2` 를 모달 높이에 맞추고 목록(`#bagGridWrap`)만 내부 스크롤, `.bagAutoRow` 한 줄 고정. `fitItemSheetToBagRow()` 가 상세 오버레이 `#itemSheet` 를 `.bagAutoRow` 상단까지만 덮게 함(+`.popcard{max-height:100%}`). 하단 3버튼 클릭 시 상세를 닫고 기존 동작 실행 | 9뷰포트×3상태(빈 가방/107개 장비/아이템 선택) **27/27** 3버튼 표시·잘림 0(`bottom<=modal.bottom`)·한 줄·hit-test 5점 통과. 107개에서 `#bagGridWrap` 내부 스크롤 동작, 선택 상태에서도 3버튼 hit-test 통과·클릭 동작 |

### Canvas ↔ HTML 겹침 검사 확대 (9뷰포트 × 13시나리오 = 117 케이스)

- `hudWorldBoxes()` 에 `questChip`·`interactBtn` 추가(`battleBtns` 중복 제거 — `quickRight` 가 동일 박스),
  `layoutFieldLabels()` 는 HUD 박스 + 토미 이름표+HP 바 전체를 금지 영역으로 사용하고, 상호작용 POI 라벨(포털·채집·상자·비석·여신상·등대·이벤트)도 HUD·이름표와 겹치면 같은 행 오프셋으로 비킨다.
- 측정 대상: Canvas 이름표(`NamePlate`: 토미·NPC·필드 몬스터/보스·전투 적·동료) + HP 바(플레이어·적·동료) + 상호작용 POI 라벨 ↔ HTML HUD·조작 버튼(`#profile`·`#currency`·`#minimapWrap`·`#regionLabel`·`#autoHuntHud`·`#speedBtn`·`#fleeBtn`·`#atbWrap`·`#questChip`·`#idleRewardBtn`·`#interactBtn`·`#nav`·nav 6버튼·전투 스킬 버튼 5종·`#toast`·`#fpsMeter`·`#regionBanner`·`#modal`·`#dialogue`·`#itemSheet`). 표시 중인 요소만 포함.
- 시나리오(13/뷰포트): 필드 10 = `field_spawn`, `field_npc_below/above/right`, `field_on_monster`, `field_between_monsters`, `field_on_long_label`, `field_on_boss`, `field_near_boss`, `field_matched` / 전투 3 = `battle_boss`(등대 수호자 엔트), `battle_multi3`(이끼 슬라임 3), `battle_multi2`(2).
- 결과: **9뷰포트 × 13 = 117 케이스 HTML 충돌 0 · Canvas 충돌 0** (이전 `3fd5c432` 실측: 5뷰포트 65케이스에서 HTML 21·Canvas 2).
  상세: `docs/development-plan/phaseb-foundation/evidence-stage2-cef4146b/stage2-overlap-check.json` (수정 전: `stage2-overlap-check-before.json`).

### 고정 SHA 실행 URL (raw.githack)

- `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage2-cef4146b/index.html`
- cold(새 브라우저·새 컨텍스트, 캐시 없음) / warm(같은 컨텍스트 새로고침) 분리 측정 결과:
  `docs/development-plan/phaseb-foundation/evidence-stage2-cef4146b/stage2-external-check.json`.

## 실행 방법

- 로컬 정적 서버: 저장소 루트를 서빙하고 `http://127.0.0.1:<port>/phase1/qa/stage2-cef4146b/index.html` 접속.
- 고정 SHA(불변) 공개 URL: 위 URL.
- 이 패키지의 `index.html` 은 `phase1/dist/index.html` 원문 그대로이며 `<base href="https://tomi-peter.github.io/sword-rune/">` 가 없다.
  따라서 `./assets/...`·`./assets-b/...` 가 이 패키지 경로에서 로드되고 운영 origin 요청은 0건이다.
  경로에 `/qa/` 가 있으므로 빌드 코드의 `IS_QA` 가 true(운영 세이브와 분리, `?qa=1` 없이도 `window.__game` QA 핸들 사용 가능).

## 구성 (206개 파일 + 문서)

| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 164 | `phase1/dist/assets/` 원문(vite 해시 산출물: 159개 복원 원본 에셋 + `title-logo-approved`·`nav-character-approved` + `index-*.js`/`index-*.css`/`skill-icons-*.js`) |
| `assets-b/` | 35 | dist 산출물 2종(`hud-essential-lite.js`, `hud-menu-extra.js`) + 이전 패키지와 동일한 기존 Git blob 33종(입장 후 404 0건) |
| `README.md`, `STAGE2_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |

- `STAGE2_PACKAGE_MANIFEST.json`: 204개 파일 각각의 `bytes`·`sha256`·`git_blob_sha1`·`source`.

## 검증 요약 (Playwright headless Chromium, 이 패키지 경로 `/qa/index.html`)

- `npx tsc --noEmit` 0 오류 · `npm test` **117/117 PASS**(7파일) · `npm run build` **무경고**. 같은 소스 2회 빌드 dist 171파일 SHA-256 **전부 동일**(빌드 재현성).
- 9뷰포트 `320×568, 360×674, 360×730, 360×740, 390×720, 390×844, 412×915, 430×932, 844×390`:
  타이틀 → `모험 시작` 실클릭 입장 → 모달 닫기 → 필드 → 6탭 → 전투 → 도망 복귀. 콘솔 오류 0 · 4xx 0 · 운영 origin 요청 0 · 가로 스크롤 0.
- 1단계 타이틀 회귀: 로고 `#titleLogo` SHA-256 `3604a37f46faef5dd146c754c73558913b74e32913ffa76fc93da21e4c16d520`(111,868 B) 9/9 일치, 세로 8뷰포트 `모험 시작` 240×44 중심 오차 **0.0px**, 가로 `844×390` 타이틀은 1단계와 동일(2열 레이아웃, offset -191.7).
- 승인 시안 대비 rect 델타 0px 유지(`.hud/.profile/.currency/.mini-map/.region/.nav/.round.hud-auto/.round.hud-idle/.objective/.atb/.modal/.mhead/.close/.body` 등 — 남는 차이는 실제 데이터 텍스트 길이뿐).
- Canvas↔HTML 겹침 117/117 케이스 0/0 · 가방 9뷰포트×3상태 27/27 통과.

상세 실측 JSON·비교 캡처: `docs/development-plan/phaseb-foundation/STAGE2_HUD_NAV_EVIDENCE_20261231.md`,
`docs/development-plan/phaseb-foundation/evidence-stage2-cef4146b/`, `browser/stage2-matched-*.png`, `browser/stage2-fix-*.png`.
