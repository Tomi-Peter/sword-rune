# Sword & Rune 2단계 실제 게임 UI 구현 증거 (2026-12-31)

- 기반: PR #35 최종 HEAD `e12a3ee9507d6649c0f6d9eb77d4b498fd899481` (1단계 타이틀 로고·단일 공통 CSS·세로 `모험 시작` 정중앙)
- 브랜치: `feature/ui-stage2-hud-nav-20261231` (Draft PR #36, base `feature/ui-stage1-foundation-20261230`)
- 소스 커밋: `067ef5ea31dd8bf9c4655a981a4cc52c622cb9b7` (구현) → **`4c142e58069d510038a803419c57b22fd1a39a32`** (CSS 정리, 최종 소스)
- 실행 패키지: `phase1/qa/stage2-4c142e58/` (dist 171파일 + `assets-b` 기존 blob 재사용 33종 + README + manifest = 206파일)
- 증거 폴더: `docs/development-plan/phaseb-foundation/evidence-stage2-4c142e58/`
- 승인 시안: `468b2222d69953c22df6fbd8d3ad9e19941a87f3` `docs/development-plan/references/ui-redesign-v1/` (`preview.html#field/#battle/#challenge/#bag`, `common-ui.css`)

> 이 작업은 병합·`gh-pages` 배포·Actions 변경·지도 개편·3단계(가방/캐릭터/동료/퀘스트/출석/설정 본문) 재설계를 하지 않았다.
> PR #32(`2c390658`)·PR #34(`92886e1d`)·PR #35(`e12a3ee9`)와 기존 `phase1/qa/integrated/execution.html`·`phase1/qa/stage1-0f08402/`도 무변경이다.

## 1. 무엇을 바꿨나 (소스 커밋 9파일 + 정리 1파일)

| 파일 | 변경 | 내용 |
|---|---|---|
| `phase1/index.html` | +68/−58 | `#shell.sr-ui`(승인 루트) 아래 승인 구조로 재구성: `header.hud`(`.profile`: `.portrait>.hero-clip>img#portrait`+`img.portrait-frame`, `.hero-name#heroName`, `.level#lvBadge`, `.bars>.bar>.fill#hpFill/#mpFill`, `.power#power`; `.currency`: `.money`×2 gold_coin/essence_gem + `#goldAmt/#essenceAmt`), `button.mini-map#minimapWrap>canvas#minimap`, `button.region#regionLabel`, `.quick-left`(`#autoHuntHud` `.round.navy.hud-auto` + 전투 전용 `#speedBtn`/`#fleeBtn` `.round.navy`), `.atb#atbWrap`(`b#atbLabel`+`.row#atbTrack`+`.next#atbNext`), `button.objective#questChip`, `.quick-right`(`#idleRewardBtn` `.round.navy.hud-idle` prop-chest-moon + `#battleBtns`), `#interactBtn`, `nav.nav#nav` 6탭 **도전·캐릭터·가방·동료·퀘스트·설정**(`모험` 제거, 캐릭터 아이콘=승인 `helmet_steel_round`), `section.modal#modal>(header.mhead#modalHead>img.head-icon+h2#modalTitle+button.close#modalClose>span)+(div.body#modalBody)`, `#dialogue`·`#itemSheet`를 `#shell` 안으로. 옛 `#hudLeft/#topRight/#battleUi`·`data-b-asset` meter/nameplate img 제거, `#vignette` 제거(승인 `.field-shade`로 대체). |
| `phase1/src/design-common-ui.css` | +109 | 승인 규칙·`@media`는 값/조건 무변경. 맨 끝에 Stage 2 연결 블록: `#shell` 고정 오버레이, `.atb`/`.battle-only`/`#battleBtns` 전투 전환(가로에서 스킬 가로 배치), `#atbTrack` 내부 아이콘·배지, 스킬 `.round.skillBtn`(아이콘·`.nm`·`.mp-cost`·`.cd`·`.queued`·`.noMp`), `#interactBtn` primary 패턴, dialog(`.modal-dialog`)·`.sheet` 위치, 공통 버튼·탭 44 hit/32 surface 패턴(`.bigBtn`/`.equipBtn`/`.sortBtn`/`.tabBtn`, danger·disabled·활성 탭 네이비+금테), 3단계 heroG3 가드(`.sr-ui .heroG3 .card/.stat/.row`). |
| `phase1/src/main.ts` | +136/−34 | ① `refreshHud`: 화폐 정적 마크업(금액 텍스트만 갱신). ② `syncAutoHuntHud`: `.hud-auto-state` ON/OFF·`aria-pressed`·`aria-label`. ③ `rebuildSkillButtons`/`refreshPotionBtn`: 승인 `.round` 마크업 + `.mp-cost`. ④ `openIdleReward()` 신설 + `showIdleRewardDialog()` 분리(기존 정산 다이얼로그·`idleSince` 토큰으로 중복 수령 방지). ⑤ `showChallengePanel()` 신설: 승인 `challenge-modal` 4카드(시련의 탑·보스 러시·현상금·주간 레이드)에 기존 `towerBtn/towerSweepBtn/rushBtn/bountyDailyBtn/bountyWeeklyBtn/raidBtn` 핸들러(`bindEndgameButtons`) 그대로 연결. ⑥ nav 핸들러 `challenge` 탭·`hideModal` 활성 해제. ⑦ `syncShellVars()` HUD 하단→`--modal-top/--atb-top`(리사이즈·폰트 로드·에셋 로드·모달 열기 때 재계산). ⑧ 미니맵·지역 클릭=기존 `showFullMap()`, 진입 게이트 셀렉터 `#currency`, `hudWorldBoxes` id 목록 갱신, `#battleUi` display 토글 제거(body.in-battle CSS). |
| `phase1/src/b-assets.ts` | +16 | `applyBAssetDom()`이 승인 `--nameplate`/`--nav-art` 토큰을 `.sr-ui` 루트에 주입(nameplate/nav_bar 아트 = border-image). |
| `phase1/src/assets/nav-character-approved.webp` | 신규 30,026 B | 승인 468b2222 `bag-icon/helmet_steel_round.webp` **원본 바이트**(sha256 `8b5bdb996c147ff59f52472520766e023b5c6fa7837905e5a008566f50ecd348`), `?url` 번들 → 캐릭터 탭 아이콘(프리뷰와 동일 아트). |
| `phase1/src/app-base.css` | +365/−454 | 2단계 범위 중복 규칙 제거(옛 프로필·화폐·미니맵·지역·퀘스트칩·하단 nav·전투 HUD·모달 셸·.bigBtn/.equipBtn/.tabs/.tabBtn/.bar/.skillBtn/.atbWrap 등). `#modal:has(.bag2)`·`.heroG3`·map 등 3단계/지도 규칙은 보존. |
| `phase1/src/app.css` | +260/−582 | 동일 범위 중복 제거. 스타일 오류(stray `@`, 전투 HUD 가로 `@media` 앞) 제거 → **vite build 무경고**. `#modalBody:has(.skillTabLayout/.mapWrap/.bag2)` 등 본문 레이아웃 보존. |
| `phase1/src/common-ui.css` (구) | +7/−132 | 옛 `.sr-ui` 프리미티브(미사용 `sr-menu*` 등)·모달 셸·버튼/탭·HUD 토큰 규칙 제거. `:root` `--sr-*` 토큰·출석(`.attCell` 등)·`heroG3`·`bag2`·`.patch*` 본문 규칙은 보존. |
| `phase1/src/character-g3.css` | +2/−2 | 클래스 충돌 방지 2곳만: `.heroG3 .profile` → `.heroG3 .heroProfile` (`main.ts`의 `<div class="card profile">`→`card heroProfile`). 승인 `.profile` 규칙이 캐릭터 본문 카드를 덮지 않게. |
| `phase1/src/main.ts`(정리) | +2/−2 | `mapWrap region`→`mapWrap regMap`(승인 `.region` 충돌 방지, `app.css` 동반 치환). |

CSS 3파일 합계: 187,2 kB → 152,4 kB (중복·죽은 규칙 약 35 kB 제거). `design-common-ui.css`는 65,0→74,1 kB(승인 원문 + Stage 2 연결 109줄).

## 2. 빌드·테스트

- `npx tsc --noEmit` → **0 오류**
- `npm test` (vitest) → **117/117 PASS** (7 파일; 로직·데이터·밸런스·세이브·온라인·b-assets·패치노트, 회귀 0)
- `npm run build` → **무경고 성공** (style1의 "Unexpected @" 경고도 이번에 제거). `dist/assets/index-*.css` 229.05 kB(gzip 42.26) / `index-*.js` 1,931.69 kB(gzip 512.11) / `skill-icons-*.js` 1,339.95 kB.
- **빌드 재현성:** 같은 소스로 `npm run build` 재실행 → dist 171파일 SHA-256 전부 동일.
- 부가: Node v22.24.0, vite 5.4.21, `NODE_OPTIONS=--require=/workspace/.local/localhost-fix.cjs`(컨테이너 `/etc/hosts` 부재용 DNS 프리로드), `PATCH_VERSION/QA_BUILD/BUILD_COMMIT` 미설정.

## 3. Playwright 실측 (headless Chromium, 실행 패키지 `phase1/qa/stage2-4c142e58/` 경로 `/qa/index.html`, 9뷰포트)

절차(모든 뷰포트): 타이틀 로드 → 로고/버튼 실측 → `모험 시작` **실클릭** → 진입 → 자동 모달 닫기 → 필드 실측 → 자동사냥/방치/6탭/지도/도전 실제 클릭 → 전투(`startBattle` 실제 몬스터) → 배속·스킬큐·도망 → 콘솔/4xx/운영 origin 확인. 상세 JSON: `evidence-stage2-4c142e58/stage2-check.json`.

| 뷰포트 | 타이틀 로고/버튼 | 모달 `.modal`(x,y w×h) | `.mhead` | `.close`(44) / `span`(29) | `.atb` | `.nav` | `.mini-map` | 콘솔오류/4xx/운영origin | 가로스크롤 |
|---|---|---|---|---|---|---|---|---|---|
| 320×568 | 로고✓, off 0.0 | 7,95 306×401 | 15,103 290×44 | 255,103 / 262,110 | 8,95 134×73 | 6,504 308×58 | 235,47 76×76 | 0/0/0 | 320/320 |
| 360×674 | 로고✓, off 0.0 | 8,95 344×507 | 16,103 328×44 | 294,103 / 302,110 | 8,95 148×73 | 8,610 344×58 | 275,47 76×76 | 0/0/0 | 360/360 |
| 360×730 | 로고✓, off 0.0 | 8,95 344×563 | 16,103 328×44 | 294,103 / 302,110 | 8,95 148×73 | 8,666 344×58 | 275,47 76×76 | 0/0/0 | 360/360 |
| 360×740 | 로고✓, off 0.0 | 8,95 344×573 | 16,103 328×44 | 294,103 / 302,110 | 8,95 148×73 | 8,676 344×58 | 275,47 76×76 | 0/0/0 | 360/360 |
| 390×720 | 로고✓, off 0.0 | 8,95 374×553 | 16,103 358×44 | 324,103 / 332,110 | 8,95 148×73 | 8,656 374×58 | 305,47 76×76 | 0/0/0 | 390/390 |
| 390×844 | 로고✓, off 0.0 | 8,95 374×677 | 16,103 358×44 | 324,103 / 332,110 | 8,95 148×73 | 8,780 374×58 | 305,47 76×76 | 0/0/0 | 390/390 |
| 412×915 | 로고✓, off 0.0 | 8,95 396×748 | 16,103 380×44 | 346,103 / 354,110 | 8,95 148×73 | 8,851 396×58 | 327,47 76×76 | 0/0/0 | 412/412 |
| 430×932 | 로고✓, off 0.0 | 8,95 414×765 | 16,103 398×44 | 364,103 / 372,110 | 8,95 148×73 | 8,868 414×58 | 345,47 76×76 | 0/0/0 | 430/430 |
| 844×390 | 로고✓ (가로 2열 무변경) | 101,95 641×225 | 109,103 625×44 | 685,103 / 692,110 | 8,80 148×73 | 101,326 641×58 | 772,46 62×62 | 0/0/0 | 844/844 |

- **승인 시안 대비 rect 델타(같은 셀렉터, `delta` 섹션)**: `.hud/.profile/.portrait/.hero-clip/.hero-name/.profile-bars/.power/.currency/.mini-map/.region/.nav/.nav button/.nav button img/.quick-left/.quick-right/.round.hud-auto/.round.hud-idle/.objective/.atb` 9뷰포트 전부 **0.00px**. 모달 셸 `.modal/.mhead/.mhead h2/.close/.close span/.body`도 승인 `#bag` 기준 **0.00px**(예: 360×674 modal `8,95,344,507` → 일치, 844×390 `101.27,95,641.47,225` → 일치).
  남는 차이는 실제 데이터 텍스트 길이에서만: `.level`(`Lv.1` vs 시안 `Lv.11`, 폭 −6px→`.bars` +6px), `.money`(`30` vs `1,619`, 폭 −11.25px), `.region`(`새벽 마을 · Lv.1-10` vs `새벽 초원 · Lv.1–10`, 폭 −14px), `.fill`(HP 비율), `.region`의 town 명칭은 실제 로컬 이름(새벽 마을/새벽 초원/등대 유적), `.mhead h2`는 flex:1 폭(시안 bag 의 head-chip 유무 차이). 도전 모달 `.body` 높이는 bag(107px)과 내용이 달라 158px(셸이 아니라 내용 높이; 그리드 4행 minmax(72px,1fr)).
- **뷰포트별 시각 차이(의도)**: 배경은 실제 게임 월드(3D 스프라이트·실제 몬스터/동료), 미니맵은 게임의 실제 미니맵 캔버스, 프로필 수치는 실제 세이브(새 QA 세이브 Lv.1/전투력 764/골드 30), 아이콘·아바타는 게임의 승인 아트. 전투 화면의 적 이름표·HP 바·데미지·토스트는 게임의 3D 월드 요소.

### hit-test (`elementFromPoint`, 터치 ≥44×44)
- 하단 6탭(도전/캐릭터/가방/동료/퀘스트/설정): 9뷰포트 모두 `53×44`(320은 `48.3×44`, 가로 `102.6×44`), 중심·4모서리 5점 모두 버튼.
- 자동사냥 `#autoHuntHud`·방치 보상 `#idleRewardBtn`·미니맵 `#minimapWrap`(76, 가로 62)·지역 `#regionLabel`(h44)·퀘스트 바 `#questChip`(h44): 44+ 보장, 중심+원형 내부 4점 hit.
- 전투 `#speedBtn`/`#fleeBtn`/`#skill-basic`/`#potionBtn`(각 44×44, `.round`)·스킬 5개(세로 350..550, 가로 280..) 내부점 hit.
- 모달 `#modalClose`(44×44, `.close span` 29×29 금색 원형) 중심·4모서리 hit. 가방은 보존된 `#bagCloseBtn`(44×44) hit.
- 퀘스트 탭 `.tabBtn`(44 hit, 활성 메인 네이비+금테, surface 32px inset 6px 2px) — 세로 8뷰포트 hit; **가로 844×390은 본문(현재목표 카드+출석 배지)이 길어 탭이 모달 본문 스크롤 아래에 접힘 → 스크롤 필요(3단계 본문 이관 항목)**.
- 도전 카드 `.btn` 버튼(일일 44×44 등) hit.

### 실제 동작(모든 뷰포트 반복 + 기능 자체도 변경 없음)
- **자동사냥 토글**: 실제 클릭 → `aria-pressed` false→true→false, `.hud-auto-state` OFF→ON→OFF, `save.autoHunt` false→true→false, ON 골드/OFF 회색.
- **방치 보상**: 5분 미만 클릭 → 토스트 `방치 보상은 5분부터 (현재 0분 누적)`, 모달 없음. 2시간 누적 후 클릭 → `방치 보상 정산` dialog 열림(`modal.modal-dialog.open`) → `#idleClaim` 클릭 → 골드 30→807, 모달 닫힘. 재클릭 → 토스트 `방치 보상은 5분부터 (현재 0분 누적)`, 골드 807 유지(중복 수령 0), 모달 없음.
- **도전 탭**: `도전` 클릭 → `showChallengePanel()` → 제목 `도전`, `modal.open.challenge-modal`, 승인 `.challenge-card` 4장(시련의 탑·보스 러시·현상금·주간 레이드) + 기존 버튼 id(towerBtn/towerSweepBtn/rushBtn/bountyDailyBtn/bountyWeeklyBtn/raidBtn)의 disabled 상태가 기존 조건과 동일. 360×674에서 `일일` 실클릭 → 실제 `bountyDaily`(일일 현상금) 전투 시작(`inBattle:true, kind:'bountyDaily'`) 확인. 다른 탭: 캐릭터·가방·동료·퀘스트·설정 모두 해당 패널 열림·탭 활성(`activeNav=[nav]`), `×` 실클릭 닫기 후 `display:none`·활성 해제.
- **미니맵 클릭** → 기존 `지도` 패널(`modal.mapModal`, 제목 `지도`) 열림(지도 팝업/지역 이동 개편 없음).
- **전투**: ATB 패널 표시(`공격 순서`·실시간 순서 아이콘 3개·`다음 차례: 토미`), `배속 ×1` 클릭 → `배속 x2`, `기본공격` 클릭 → `.queued`, `도망` 클릭 → `tryFlee()` 실행(성공 시 `무사히 도망쳤다`·`in-battle` 해제·필드 HUD 복귀; 390×720/390×844/430×932/844×390에서는 게임 확률로 `도망에 실패했다!` 토스트 — 버튼·핸들러 동작 확인).
- **1단계 회귀**: `#titleLogo` `complete=true, naturalWidth=640` 및 currentSrc SHA-256 `3604a37f46faef5dd146c754c73558913b74e32913ffa76fc93da21e4c16d520`(111,868 B) **9/9 일치**, 세로 8뷰포트 `모험 시작` 240×44 중심 오차 **0.0px**(8/8), 가로 844×390 타이틀은 1단계와 동일(2열 레이아웃, off −191.7px는 1단계 그대로의 열 위치).

## 4. 판정 분리

- **PASS**
  - 디자인 일치(필드 HUD/전투 HUD/하단 메뉴/자동사냥·방치 보상/모달·버튼·탭): 승인 `468b2222` 동일 셀렉터 rect 델타 **0px**(9뷰포트, 위 표), 승인 `.sr-ui` CSS·`@media` 무변경 이식 + 게임 연결.
  - 실제 표시 에셋: nameplate/nav_bar border-image, portrait_frame, gold_coin/essence_gem, nav 아이콘 5종(lite), 캐릭터 탭 helmet_steel_round(승인 원본 바이트 번들·SHA-256 일치), prop-chest-moon, 승인 타이틀 로고 — 모두 `complete && naturalWidth>0`, 404 0.
  - 기능·hit-test·회귀: 하단 6탭·자동사냥 토글·방치 보상(중복 수령 방지)·모달 열기/닫기·미니맵 지도·도전 4콘텐츠 핸들러·전투 버튼/도망·배속/스킬큐, 터치 ≥44, 가로 스크롤 0, 콘솔 오류 0, 4xx 0, 운영 origin 0, `vitest 117/117`.
  - 빌드 재현성: `tsc` 0, `vite build` 무경고, 2회 빌드 dist 171파일 SHA-256 동일.
  - 1단계 회귀(로고·중앙 정렬): 로고 SHA-256 9/9, 세로 중심 오차 0.0px 8/8, 가로 타이틀 무변경.
- **NOT_TESTED**
  - 실기기·공개 `gh-pages` 배포(이 작업은 Draft PR까지만), 전체 515-blob 저장소 기준 CI 클린 빌드(로컬 45파일 기반 스냅샷 + 복원 159 에셋으로 빌드).
  - 3단계 본문 패널(가방/캐릭터/동료/퀘스트/출석/설정) 재설계·시안 대조(범위 밖).
  - 가로 844×390에서 퀘스트/캐릭터 패널 본문이 길 때의 탭/내용 접힘(본문 스크롤로 접근 가능, 3단계 이관).
- **알려진 차이 / 3단계 이관**
  - 캐릭터(heroG3) 패널은 `character-g3.css`의 `#modal:has(.heroG3)` 기하(top 53.25px, bottom 82px)를 **보존**한다(문서 보존 요구). 따라서 캐릭터 패널만 승인 `--modal-top 95px` 대신 53.25px에서 열린다(헤더 `.mhead`/`.close` 스타일은 공통 셸). → 3단계에서 heroG3 본문과 함께 정리.
  - 가방 패널은 bag2 자체 헤더(`bag2Head`/`bagX`)를 유지(3단계 보존)하고 공통 `#modalHead`는 숨김. 공통 셸 모달은 도전·퀘스트·동료·설정·출석/정산 등이 사용.
  - 전투 화면의 적 이름표·HP 바·데미지 숫자·전투 토스트·동료/적 스프라이트는 게임의 3D 월드 요소(승인 프리뷰의 `.actor` 목업과 다름 — 의도).
  - 미니맵은 게임의 실제 캔버스 지도(승인 프리뷰의 정적 house/pine/well 아이콘 목업과 다름 — 실제 데이터).
  - 지역 라벨 문구는 실제 로컬 이름(`새벽 마을`)과 게임 `regionLevelRange` 표기(`Lv.1-10`)를 그대로 사용 — 그래서 `.region` 폭이 시안보다 14px 작다.
  - `.skillBtn` 기본공격 아이콘은 게임의 기존 SVG(획) 아이콘, 스킬 4종은 기존 스킬 PNG — 승인 프리뷰의 예시 아이콘과 아트가 다를 수 있음(버튼 셸·크기·MP 배지·쿨다운은 승인 .round 그대로).
  - `#interactBtn`("리아와 대화하기")은 게임 고유 요소로 승인 프리뷰에 없다 — 승인 primary 버튼 패턴으로 퀘스트 바 위 중앙에 배치.
  - `phase1/src/assets/nav-character-approved.webp`는 승인 468b2222 `bag-icon/helmet_steel_round.webp` 원본 바이트(sha256 8b5bdb99…d348)를 번들한 것 — 승인 에셋 집합 내 원본이며 재제작·변형 없음. `#titleBg`·`.hero`·`.somi` 고해상 에셋 3종은 1단계 그대로 유지(불일치 기록은 1단계 매니페스트 보존).

## 5. 비교 캡처 (`browser/stage2-compare-*.png`, evidence 폴더 사본 동일)

- `stage2-compare-field-360x674.png`, `stage2-compare-field-360x730.png`, `stage2-compare-field-390x844.png`, `stage2-compare-field-844x390.png`
- `stage2-compare-battle-360x674.png`, `stage2-compare-battle-390x844.png`
- `stage2-compare-modal-challenge-360x674.png`, `stage2-compare-modal-challenge-390x844.png`
- `stage2-compare-modal-quest-360x674.png`, `stage2-compare-modal-quest-390x844.png`
- `stage2-compare-modal-bag-shell-360x674.png`
- `stage2-compare-title-360x674.png`, `stage2-compare-title-390x844.png`

좌: 승인 시안 468b2222 `preview.html#field/#battle/#challenge/#bag` · 우: 실행 패키지 `phase1/qa/stage2-4c142e58/index.html` 실제 캡처.
