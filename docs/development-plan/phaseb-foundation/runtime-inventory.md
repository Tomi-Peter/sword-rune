# Sword & Rune 게임 런타임 구조 전수 조사 (읽기 전용)

> 기준: `~/workspace/sword-rune-phaseb/repo`, 브랜치 `feature/ui-redesign-phaseb-20261230`, HEAD `5d2070c`
> (직전 `8158732` execution parts, `fafb4c1` Phase B stage1). 미커밋 변경 5파일 포함 상태로 조사.
> 행번호는 **미커밋 변경 적용된 작업트리** 기준. 정적 소스 분석만 — 브라우저/실기기 렌더 NOT_TESTED.
> 기존 `../game-analysis.md`(기준 체크아웃 `8653f1c`, main.ts 6,939행)와 다른 점은 §8에 따로 표시.

## 1. phase1/ 구조

### 1.1 파일 규모 (작업트리)

| 파일 | 행수 | 역할 |
|---|---:|---|
| `index.html` | 142 | 정적 셸 전부: 타이틀/HUD/하단 nav/대화/`#itemSheet`/`#modal` 골격 + 인라인 watchdog 스크립트. CSS 링크는 Pretendard CDN뿐 |
| `src/main.ts` | 6,976 | 전부: 부트, 세이브, `GameScene`(월드·전투·전 패널·이벤트), 사운드. 단일 파일 결합 |
| `src/app.css` | 1,614 | 구 인라인 64블록 통합. 타이틀/전투 HUD/화면별 후속 오버라이드 (최종 오버라이드 층이었음) |
| `src/app-base.css` | 569 | 구 인라인 4블록 통합. 리셋, HUD, nav, 모달, 타이틀 기본 |
| `src/character-g3.css` | 512 | `.heroG3` 스코프 캐릭터 패널 (`#modal:has(.heroG3)`로 모달 박스까지 재정의) |
| `src/common-ui.css` | 416 | 게임 쪽 공통 UI: `--sr-*` 토큰 + `.sr-ui/.sr-*` 프리미티브 + 전 메뉴 셸/탭/카드 매핑, 출석 |
| `src/phaseb-stage1.css` | 112 | **Phase B stage1 신규** (fafb4c1): 승인 디자인 468b222 토큰(`--sr-ui-*`)을 기존 DOM id에 매핑한 HUD/하단메뉴/모달 셸 오버라이드 |
| `src/data.ts` / `domain.ts` | 594 / 763 | 정적 정의 / 순수 계산 (테스트 대상) |
| `src/b-assets.ts` / `b-asset-packs.ts` / `world-b-map.ts` | 353 / 32 / 310 | B안 팩 로딩·레지스트리·DOM 적용 / 팩 목록 / 월드 매핑 |
| `src/online.ts` / `save.ts` / `patch-notes.ts` | 760 / 28 / 86 | 온라인 어댑터 / 세이브 선택 / 패치노트 단일 소스 |
| `src/skill-icons.ts` / `skill-atlas.ts` | 28 / 2 | 스킬 아이콘 PNG 데이터(lazy chunk, 1.34MB) / 아틀라스 매핑 |
| `vite.config.ts` / `package.json` | 54 / 18 | 빌드 설정(§6) / Phaser 3.60, TS 5.4, Vite 5.2, vitest |

- 렌더 방식: **단일 Phaser Scene(캔버스 `#game`) + DOM 오버레이** 하이브리드, 프레임워크 없음.
  패널은 전부 명령형 재렌더: 상태 변경 → `show*Panel()` 재호출 → `modalBody.innerHTML` 교체 → `data-*` 이벤트 재바인딩.
- `phase1/` 기타: `public/`(assets-b 2파일, manifest, sw.js, qa-sw.js, icon.svg), `qa/`(통합 실행 패키지 + 화면별 QA 스크립트 다수),
  `make_b_asset_packs.py`, `make_deploy.py`, `dist/`(빌드 산출물), `node_modules`·루트 `assets`는 심링크(미추적).

### 1.2 CSS import 순서 = 캐스케이드 순서 (`src/main.ts:2-6`)

```ts
import './app-base.css';      // 569행, !important 7
import './character-g3.css';  // 512행, !important 12
import './common-ui.css';     // 416행, !important 4
import './app.css';           // 1,614행, !important 23
import './phaseb-stage1.css'; // 112행, !important 2  ← stage1에서 마지막 층으로 추가
```

뒤 파일이 앞을 덮는 구조. `phaseb-stage1.css`가 이제 최종 오버라이드 층이며, `app.css`의 후속 규칙은
stage1이 명시하지 않은 속성만 살아남는다.

### 1.3 common-ui.css(게임 쪽) vs phaseb-stage1.css 관계

- **이름만 같고 별개 파일이다.** 게임 쪽 `src/common-ui.css`는 구 `design/ui-unified-css-v1` 후보의 런타임 사본으로,
  `--sr-navy-top:#2c3d66` 등 `--sr-*` 토큰(:root 9행, 322행, 362행 3곳)과 `.sr-ui/.sr-menu/.sr-action` 프리미티브,
  그리고 기존 메뉴 id(`#modal`, `#nav`, `#goldPill` 등)에 대한 매핑 규칙을 함께 담는다.
- `phaseb-stage1.css`는 승인 디자인 468b222의 `common-ui.css`(승인 원본 쪽 파일)의 토큰·컴포넌트 값을
  `--sr-ui-*`/`--sr-control-*` 네임스페이스로 복사해 기존 게임 DOM id에 매핑한 것이다. 토큰명이 달라
  (`--sr-*` vs `--sr-ui-*`) 변수 충돌은 없으나, **같은 id 셀렉터를 양쪽이 모두 정의**하므로 캐스케이드 순서가 승패를 결정한다.
- `:root` 재정의는 총 8곳에 흩어져 있다: app-base 114·564행, common-ui 9·322·362행, app 25·881·929·1570행, phaseb-stage1 6행.
  B아트 CSS 변수(`--b-nav-bar` 등 6종)는 `applyBAssetDom()`이 런타임에 `:root` 인라인으로 주입한다(§5).

### 1.4 충돌·중복 셀렉터 (정적 계수, 주석 제거 후 유니크 셀렉터 기준)

| 파일 | 유니크 셀렉터 |
|---|---:|
| app-base.css | 292 |
| character-g3.css | 286 |
| common-ui.css | 199 |
| app.css | 586 |
| phaseb-stage1.css | 62 |

쌍별 교집합(같은 셀렉터 문자열을 양쪽이 정의):

| 쌍 | 개수 | 비고 |
|---|---:|---|
| app-base ∩ app | 145 | 최대 중복. app.css가 사실상 app-base의 후속 오버라이드 층 |
| common-ui ∩ app | 39 | `#nav #modal #goldPill #minimap #profile` 등 HUD/셸 |
| app-base ∩ common-ui | 32 | 동일 HUD/셸 id군 |
| app-base ∩ phaseb-stage1 | 30 | |
| common-ui ∩ phaseb-stage1 | 21 | `#profile #nav #modal #goldPill #portraitWrap #power` 등 |
| **app ∩ phaseb-stage1** | **42** | phaseb 62개 중 42개가 기존 파일에도 존재 (아래) |
| character-g3 ∩ common-ui | 8 | `.heroG3 …` 세부 |
| character-g3 ∩ app / ∩ phaseb | 0 / 0 | `.heroG3` 스코프 격리 유지 |

- phaseb-stage1 셀렉터 62개 중 **42개가 기존 4파일 어딘가에도 정의**되어 있다:
  `#hudLeft #profile #profileInfo(.profileInner/.bar) #portraitWrap #portrait #portraitFrame #heroName #power #lvBadge
  #topRight #goldPill(.cur/.curIc) #minimap #regionLabel #nav .navBtn(.navSel/.navIc/.active/:active) #questChip #toast
  #autoHuntHud #battleBtns #battleLeft #modal(#modalHead/#modalTitle/#modalClose/#modalBody/.bigBtn) .tabs .tabBtn(.active)
  .equipBtn .sortBtn .meterStack .profileMeters :root`.
  → stage1 수정 시 이 42개는 앞 층 규칙 중 stage1이 덮지 않은 속성이 그대로 적용됨을 전제로 봐야 한다.
- phaseb 전용 신규 셀렉터 20개: `#idleHud` 계열(`#idleHud`, `::before`, `img`, `body.in-battle/title-on #idleHud`),
  `#questChip::before`, `#autoHuntHud::before/.hud-auto-state`, `.hud-action-name`, `.navBtn.active::after`,
  `#profileInfo .nameplateArt`, `#modalClose span`, `#interactLabel`, `body #toast`, disabled 상태 3종 등.
  (방치 버튼 `#idleHud` 자체는 index.html에 있으나 기존 CSS에 전용 규칙이 없었다는 뜻)

## 2. 타이틀·로딩 렌더링

로고는 **이미지가 아니라 텍스트 DOM**이다. `index.html:26-31`:

```html
<div id="titleLogo">
  <div class="over">SWORD &amp; RUNE</div>
  <h1>검과 룬</h1>
  <div class="titleDivider"><i></i><b>◆</b><i></i></div>
  <div class="sub">새벽의 등대</div>
</div>
<button class="bigBtn" id="titleStart">로딩 중… 0%</button>
<div id="titleVersion"></div>
<div id="titleHint">안개에 잠긴 하늘섬 아우렐리아에서…</div>
```

- 배경 아트 4장(`#titleBg #titleLighthouse #titleHero #titleSomi`, index.html:22-25)은 빈 `<img>`로 시작해
  `main.ts:208-218`이 모듈 로드 즉시 레거시 webp URL(`bgField/heroKnight/objLighthouse/compSomi`)을 할당한다.
  빌드 시 vite 플러그인 `titlePreload`(vite.config.ts)가 같은 4장을 preload 링크로 주입한다.
- 로고 스타일은 3층에서 중복 정의: app-base 195-199행(기본) → app.css 3-5행(r98) → app.css 269-281행(재정의)
  → app.css 1516-1518행(패딩/배경 박스) + common-ui 380행(폰트 웨이트). 최종값은 app.css 후반부가 결정.
  phaseb-stage1.css에는 타이틀 규칙이 **없다** (stage1 범위 밖).
- 시작 버튼 상태 기계 (`main.ts:224-266`, 모듈 스코프):
  - `setTitleLoading(pct)` 227행: 버튼 텍스트 `로딩 중… N%`, `--load-pct` CSS 변수(진행 바), 버튼은 로딩 중에도 탭 가능.
    탭하면 `dataset.queued` → `준비되면 자동 시작` (index.html:36-47 인라인 watchdog이 큐 등록 + 20초 무진행 시 재시도 버튼 전환).
  - 진행률 공급원: Phaser preload `PROGRESS` 이벤트 → `setTitleLoading(v*100)` (main.ts:769), create 말미 `setTitleLoading(96)` (2012행).
  - `setTitleReady()` 237행: `dataset.ready=1`, 텍스트 `모험 시작`, `sr:title-ready` 이벤트, 큐 있으면 자동 클릭.
    호출 경로 `finishTitleReady()` 2013-2047행. 로드 실패 카운트>0이면 `setTitleError()` 254행(다시 시도=reload, `#titleError` 표시).
  - 입장 클릭 핸들러 `bindUi()` 3124-3145행: `loadHudLitePack()` 완료 + HUD/nav `data-b-asset` 이미지 decode 대기(입장 게이트)
    → 타이틀 hide, `body.title-on` 제거, BGM, 650ms 후 방치 정산. `?qa=1`이면 타이틀 즉시 숨김(3123행).
- 버전 표시: `#titleVersion`에 모듈 로드 시 1회 기록 (main.ts:271-274).
  QA 빌드면 `QA · {currentPatchVersion()} · {RUNTIME_COMMIT 7자리}`, 아니면 `currentPatchVersion()`만.
  `currentPatchVersion()`은 `patch-notes.ts` 단일 소스, `RUNTIME_COMMIT`은 URL의 40-hex 핀 SHA 우선, 없으면 빌드 주입 `__BUILD_COMMIT__` (270행).
  스타일 app.css:1532행. `#loading` div(index.html:51)는 별도 이동 중 표시.

## 3. HUD DOM

전부 `index.html` 정적 DOM이며 TS는 텍스트/스타일/일부 innerHTML만 갱신한다. 갱신 진입점은 `refreshHud()` (main.ts:2531) 단일.

| 요소 | DOM (index.html) | 클래스/id | 생성·갱신 코드 |
|---|---|---|---|
| 프로필 묶음 | 55-74행 `#hudLeft > .hud#profile` | `#profile`, `#profileInfo`, `.profileInner`, `.nameplateArt`(B아트 img), `.profileMeters`, `.meterStack`, `.bar>.meterTrack+.meterFill` | 정적. 이름/레벨/전투력/HP·MP 클립은 `refreshHud` 2533-2540행 (`clipPath: inset`) |
| 초상화 | 57행 `#portraitWrap > img#portrait + img#portraitFrame[data-b-asset=hud-component:portrait_frame]` | `#portrait`, `#portraitFrame` | `#portrait.src`는 `refreshClassVisual()` 2102-2106행이 직업별 레거시 webp 할당. 프레임/네임플레이트/미터 트랙·필은 B팩 `data-b-asset` 교체 |
| 이름·레벨·전투력 | 61행 `#heroName`, 63행 `#lvBadge`, 70행 `#power` | — | `refreshHud` 2533-2540행, `fitHeroName()` 2114행 축소 |
| 화폐 | 80행 `#topRight > #goldPill` (빈 div) | `.cur > img.curIc[data-b-asset] + #goldAmt/#essenceAmt` | `refreshHud` 2553-2560행: 최초 1회만 innerHTML 생성(재디코드 소실 방지), 이후 금액 텍스트만 |
| 미니맵 | 81행 `canvas#minimap` 376×376, 82행 `#regionLabel` | — | `drawMinimap()` 2565행~ (논리 188 좌표, 절차적 페인팅). 클릭→전체지도 `bindUi` 3147행 |
| 원형 버튼 자동사냥 | 85행 `button#autoHuntHud.round.navy.hud-auto` | `.hud-action-name`, `.hud-auto-state`(ON/OFF) | 상태 동기화 `syncAutoHuntHud()` 2699행, 클릭 `toggleAutoHunt()` 3148행 바인딩 |
| 원형 버튼 방치 | 86행 `button#idleHud.round.navy.hud-idle` | `img#idleChest`, `.hud-action-name` | 아이콘 `propChestMoon` 할당 + 클릭 `openIdleReward()` (3149-3152행) |
| 퀘스트 안내 바 | 90-93행 `.hud#questChip > #questTitle + #questText` | — | `refreshHud` 2561-2562행 (`currentObjectiveHtml()` 3285행), 클릭=목표 자동이동 토글 3179행. 전투 중 숨김(5513행 + phaseb CSS) |
| 기타 | `#atbWrap`(공격 순서, 76행), `#toast`(87행), `#fpsMeter`(88행), `#regionBanner`(19행), `#battleUi`(95-101행), `#interactBtn`(103행) | `.hud`, `.smallBtn`, `.bigBtn` | ATB `buildAtbIcons()` 5664행, 토스트 큐 2400행 부근 |

### 이름표·HP (Phaser 캔버스, DOM 아님)

- 주인공: `create()` 내 1906-1916행. 스프라이트+이름 텍스트(`토미`)+`heroBar`(Graphics)를 컨테이너에 묶음.
  이름표 스타일과 필드 HP 바는 미커밋 변경 대상(§7).
- 동료(전투): 5602행 `addLabel(ax, ay+6, cdef.name, '#fff8ed', 11)` + 배경 칩. HP 바는 `layoutBattleLabels()` 5634행 부근에서 그림.
- 적(전투): 5578행 `addLabel(…, '#ffb3a3', 13)` 이름+Lv, HP 바 별도 Graphics.
- 필드 몬스터/보스 POI: `addPoi()` 1604-1607행 — 머리 위 라벨 + 네이비 배경 칩(`rgba(30,42,74,0.78)`, 패딩 6/3).
  일반 POI 라벨은 오브젝트 아래. 공통 생성기 `addLabel()` 1577-1582행 (Pretendard 600, stroke 4).
- 주인공 전투 HP 바: `refreshBattleUi()` 5692-5698행. 필드 HP 바: `refreshHud()` 2543-2548행 (미커밋 추가).

## 4. 하단 메뉴 DOM과 max-width 524px 규칙

`index.html:105-112` `<nav class="hud" id="nav">` 정적 6버튼. 각 버튼:
`button.navBtn[data-nav] > img.navSel[data-b-asset=hud-component:nav_selected] + img.navIc[data-b-asset=…] + span.nav-label`.
전부 1×1 투명 GIF 플레이스홀더 → 팩 도착 시 교체.

| 순서 | data-nav | 라벨 | 아이콘 키 | 동작 (`bindUi` 3164-3178행) |
|---|---|---|---|---|
| 1 | `challenge` | 도전 | `hud-icon:nav_adventure` | `showChallengePanel()` 3821행 |
| 2 | `hero` | 캐릭터 | `bag-icon:helmet_steel_round` | `showHeroPanel()` |
| 3 | `bag` | 가방 | `hud-icon:nav_bag` | `loadBAssetPack('core')` 킥 + `showBagPanel()` |
| 4 | `party` | 동료 | `hud-icon:nav_companions` | `showPartyPanel()` |
| 5 | `quest` | 퀘스트 | `hud-icon:nav_quests` | `showQuestPanel()` (travel 탭 리셋) |
| 6 | `settings` | 설정 | `hud-icon:nav_settings` | `showSettingsPanel()` |

- 같은 메뉴 재탭 = 토글 닫기. `openNav` 필드(700행) + `.active` 동기화 `setNavActive()` 4177행.
  `online` 분기는 코드에 있으나 nav 버튼 없음(진입 불가).
- **524px 규칙 위치**: HEAD 커밋본 `phaseb-stage1.css:37`의 `#nav{left:8px;right:8px;…;max-width:524px;…}`가 유일한 524px 규칙이었다.
  **미커밋 변경에서 제거**되고 `left/right:max(8px, calc((100vw - 540px)/2 + 8px))` + `max-width:none`으로 교체됨(작업트리 50행, §7).
  그 외 nav 폭 규칙: app-base 30행(전폭), app.css 1176행(`width:min(430px,…)`, 중앙 정렬, 높이 76px),
  app.css 1243행(가로 `width:min(520px,…)`), common-ui 356행(gap만). 최종 승자는 phaseb-stage1 50행 + 미디어쿼리 85행(≤340px)·95행(가로 12%).
- stage1 nav 높이 `--sr-ui-nav:58px`, 버튼 44px, `.navSel` 숨김 + `.active::after` 인디케이터(phaseb 51-56행).

## 5. 에셋 로딩 체계

두 계열 공존. 레거시 webp(Vite 번들, `../../assets/*.webp?url` 약 159개, main.ts 41행~)와 B안 팩.

### 5.1 B안 팩 (`src/b-assets.ts`, 353행)

- 팩 파일은 원본 바이트를 base64 data URL로 담은 JS 텍스트 파일. `<script>` 동적 로드 →
  전역 레지스트리 **`window.__SR_B_ASSETS__`** 에 `hud-icon:*`, `bag-icon:*`, `enemy:*`, `world-bg:*` 등 키로 등록
  (`registry()` 25-29행). lite 전용 레지스트리 `window.__SR_B_LITE__`(47-51행)가 원본보다 우선(`bAssetData()` 52행, 깜빡임 방지).
  - 주의: 리터럴 `SR_ASSETS`라는 전역은 없다. `SR_ASSETS_B_LOCAL`은 회귀 가드 CI 환경변수
    (`.github/workflows/sword-rune-regression-guard.yml:76,109`, `qa/regression-guard/guard.py:363`)일 뿐 런타임 전역이 아니다.
    실행 로더 쪽 이름은 `srAssets`(Map)/`SR_PACK_MAP`/`SR_BASE`(§6).
- 팩 목록 `src/b-asset-packs.ts`(32행): 현재는 전부 **lite(WebP 파생) 팩**이다.
  `core` = `lite-menu-1..3.js`, 지역별 `lite-enemies-<region>.js`, `lite-world-<region>.js`, `lite-world-shared.js`.
  구 `core-*.js`(원본 PNG 팩) 명칭은 현재 팩 목록에 없고, `core-11.js`/`core-12.js`(staff/bow 추가분)만
  `qa/integrated/assets-b/`에 QA 전용으로 남아 있다.
- `loadHudLitePack()` 90-139행: HUD 필수 키 `LITE_KEYS`(34-45행, 미커밋으로 17→18키) 전용
  `hud-essential-lite.js` 로드. 부트와 병렬 시작, 입장 게이트에서 완료+decode 대기.
  실행 로더가 먼저 받아둔 `window.__srHudLitePromise` 재사용 경로(96-109행), 이미 등록됐으면 즉시 성공(111-117행).
  성공 조건은 lite 레지스트리 키 수가 `LITE_KEYS.size`와 정확히 일치.
- `loadBAssetPack(name)` 140-173행: 팩 단위 promise 캐시, 파일별 script 로드(30초 타임아웃),
  실패 시 캐시 제거해 재시도 가능. `loadBAssetPackHead()` 178행~는 월드 팩 첫 청크(배경)만 먼저.
- 적용 `applyBAssetDom()` 204-222행: `[data-b-asset]` img src 교체 + `.b-loaded` 클래스(미로드 시 플레이스홀더),
  CSS 변수 6종(`--b-button-cream/gold`, `--b-panel-cream`, `--b-nav-bar`, `--b-currency`, `--b-level-badge`) 주입.
  Phaser 쪽은 `bAssetData()` data URL을 텍스처로 로드해 레거시 위에 스왑(적 `enemy-b-*`, 월드 `world-b-map.ts` 매핑).
- 매핑 테이블: `ITEM_B_ICON`(232행~), `GRADE_B_FRAME`, `FILTER_B_ICON`, `NAV_B_ICON`(구 explore 키 잔존) — b-assets.ts 하단.
  원본 베이스 URL 상수 5종(8-17행, 커밋 핀 raw.githubusercontent)은 참조용이며 런타임 로딩 경로는 아니다.
- 팩 생성: `make_b_asset_packs.py`가 등록 원본 PNG 바이트를 `public/assets-b/`에 청크 JS로 쓰고 `b-asset-packs.ts`를 생성한다.
  단 현재 `public/assets-b/`에는 `hud-essential-lite.js`(655KB)와 `hud-menu-extra.js`(1.34MB) 2파일만 있다.
  lite 메뉴/지역 팩 실파일은 `qa/integrated/assets-b/`(lite-* 30여 개 + core-11/12 + hud-essential-lite + hud-menu-extra)에만 존재한다.

### 5.2 운영 fallback 경로 (`bPackCandidates()` 74-83행)

- 운영(경로에 `/qa/` 없음): `./assets-b/<file>?v=130` 단일 후보. 즉 사이트 루트 `assets-b/`가 운영 팩 위치.
- QA 경로(`/qa/` 포함): 일반 팩은 `../assets-b/<file>`(운영 팩) 우선, 실패 시 `./assets-b/<file>`(QA 전용) 폴백.
  단 `lite-*.js`/`hud-*.js`는 후보가 로컬(`./assets-b/`)만 — 운영 원본으로 폴백하지 않는다(중복 다운로드/마스킹 방지).
- 실행 후보(execution.html)는 `<base href="https://tomi-peter.github.io/sword-rune/">`를 박아
  상대 `assets-b/` 요청이 운영 사이트로 해결되게 한다(§6). 즉 후보 실행 시에도 B팩은 운영본을 읽는 구조이며,
  lite/hud 팩만 로더가 후보 디렉터리에서 직접 fetch한다.
- 실패 정책: 일반 팩 실패는 입장을 막지 않음(레거시/SVG 폴백 유지). HUD lite 실패는 입장 게이트라 타이틀 오류 표시.

## 6. 실행 패키지 (execution.html / opt-parts)

- 위치: `phase1/qa/integrated/` — `execution.html`(246KB), `loader.js`, `build_execution_integrated.py`,
  `asset-packs/pack0..14.txt`, `opt-parts/`(main1-3, main-gz1-3, skill1-4), `assets-b/`(lite 팩 실파일), `QA_RESULT.md`.
- 빌드 스크립트: **`phase1/qa/integrated/build_execution_integrated.py`**.
  전제: `npm run build`(tsc + vite, prebuild가 `.github/ci/restore-assets.mjs`로 assets 복원)로 만든 `phase1/dist/`.
  사용법: asset-packs/ + opt-parts/를 먼저 커밋·푸시 → 그 헤드 SHA(40자)를 인자로 실행 → execution.html 푸시
  (로더가 raw.githubusercontent 핀 SHA를 참조하므로 순서 강제).
- 생성 방식:
  1. dist 메인 JS의 해시 webp 159개 `new URL("…webp", import.meta.url)`를 플레이스홀더 오리진
     `https://sr-asset.invalid/<파일명>`으로 치환. 스킬 아이콘 lazy import는 `import(window.__srSkillIcons)`로 치환.
  2. webp 159개를 티어 순(pack0=타이틀 4장, pack1=시작 지역, 이후 hero/comp/obj → bg → 나머지)으로
     약 650KB 단위 base64 JSON 텍스트 팩 `asset-packs/pack<N>.txt`로 분할 (UTF-8 전용 푸시 제약 때문).
  3. 메인 JS는 `opt-parts/main{1..3}.txt`(80만자 분할) + gzip+base64 `main-gz{1..3}.txt`(24만자 분할),
     스킬 청크는 `skill{1..4}.txt`로 분할.
  4. execution.html = dist index.html에 CSS 인라인, preload 링크 제거, icon.svg data URI 인라인, manifest 제거,
     `<base>` 운영 사이트 주입, 모듈 스크립트를 `loader.js` 인라인본으로 교체(플레이스홀더 `__PACKS__/__PACK_MAP__/__N_MAIN__/__N_MAIN_GZ__/__N_SKILL__/__SHA__` 치환).
- 로더(`loader.js`) 런타임: `HTMLImageElement.src` setter·MutationObserver·fetch·XHR을 가로채
  `sr-asset.invalid` URL을 팩에서 만든 blob URL로 해결(`srResolve`/`srLoadPack`, 팩은 수요 시 로드).
  순서: pack0(타이틀 4장) 단독 → 메인 JS(gzip 우선, 실패 시 plain 폴백) + `assets-b/hud-essential-lite.js` 병렬
  (promise를 `window.__srHudLitePromise`로 공개해 게임이 재사용) → 나머지 팩은 요청 시점 로드.
  스킬 아이콘은 `window.__srSkillIcons` 래퍼 모듈로 지연 로드.
- 현재 상태: HEAD `5d2070c` execution.html은 `8158732`에 핀 고정(stage1 parts). **미커밋 변경은 실행 패키지에 반영되어 있지 않다.**
  운영 배포 경로는 별도: `make_deploy.py`가 dist를 단일 HTML + `assets-*.js` 청크 + `assets-b/` 복사본으로 `../deploy/`에 만든다.

## 7. 미커밋 변경 diff 요약 (5파일, +60/-25)

무엇을 고치려던 것인지: **stage1 후보를 승인 디자인 468b222의 실제 구조·수치에 맞추는 후속 수정**으로 읽힌다.
실행 패키지 재생성·커밋은 아직 안 된 상태.

| 파일 | 변경 | 의도 |
|---|---|---|
| `phase1/src/phaseb-stage1.css` (+49/-중) | 프로필: `#profile` 자체를 네임플레이트로 재구성(폭 `calc((min(100vw,540px)-22px)*1.55/2.55)`, min-height 69px, 패딩 17/17/16/14로 10px 프레임 흡수, `.nameplateArt`를 absolute inset 0으로 펼침, 초상 40px·원형 클립 35px·`margin-left:-9px`). `#hudLeft` 왼쪽을 540px 컨테이너 기준 정렬로. nav: `max-width:524px` 제거 → 컨테이너 상대 inset(§4). 퀘스트칩: 배경을 `::before`(inset 5px 0)로 분리해 44px 터치와 시각 박스 분리. ≤340px·가로 미디어쿼리에 프로필/원형버튼 규칙 추가. 말미 `#portraitWrap{margin-left:6px}` 삭제 | 승인 `.sr-ui`(max-width 540px 컨테이너) + `.hud` 그리드 1.55fr/1fr 구조를 고정 px 캡이 아닌 컨테이너 상대식으로 재현 |
| `phase1/src/main.ts` (+28) | 주인공 이름표: 16px/600/흰색/stroke → 11px/800/`#fff8ed`/네이비 칩 배경+패딩 6/2 (1910-1914행). 필드 HP 바를 `refreshHud`에서 그림(58×5, y=26, `#3b4a38` 트랙/`#39d28c` 필, 2543-2548행). 전투 HP 바도 동일 규격으로 통일(5692-5698행, 기존 62×8 검정/초록 사각). 동료 이름표 동일 칩 스타일(5602행). 전투 종료 시 `heroBar.clear()` → `refreshHud()`로 필드 바 유지(6286행) | 승인 `.actor .name/.hp`(11px/800 칩, 58×5 바)를 필드·전투 공통으로 적용 |
| `phase1/src/b-assets.ts` (+4) | `LITE_KEYS`에 `bag-icon:helmet_steel_round` 추가 (17→18키) | 하단 메뉴 캐릭터 아이콘(승인 매핑)이 lazy 메뉴 팩을 기다리지 않고 essential 팩으로 즉시 오게 |
| `phase1/public/assets-b/hud-essential-lite.js` | 614,799 → 654,891바이트, 키 17→18 (`bag-icon:helmet_steel_round` 추가, 삭제 없음) | 위 LITE_KEYS 변경에 맞춘 팩 재생성 |
| `phase1/qa/integrated/assets-b/hud-essential-lite.js` | 동일 변경 (public 사본과 같은 바이트) | 실행 후보 쪽 사본 동기화 |

주의점:
- `loadHudLitePack()` 성공 조건이 `lite 키 수 === LITE_KEYS.size`라, b-assets.ts와 lite 팩 2곳은 반드시 함께 가야 한다(현재는 함께 변경됨).
- 미커밋 변경은 execution.html/opt-parts에 미반영이므로, 현재 실행 후보 링크로는 이 수정들을 검증할 수 없다.
- 그 외 미추적: 루트 `assets` 심링크, `phase1/node_modules` 심링크 (작업 환경용, 코드 변경 아님).

## 8. 기존 game-analysis.md 대비 차이 (누락분 보충)

기존 분석(기준 `8653f1c`) 이후 stage1 커밋(fafb4c1)으로 달라진 점:

1. `src/phaseb-stage1.css`(112행) 신규, CSS import 5층 구조가 됨 (§1.2-1.4가 신규 조사).
2. 하단 메뉴 1번이 `explore`(모험)에서 **`challenge`(도전)** 로 교체, `showChallengePanel()` 신설(3821행).
   캐릭터 아이콘이 `hud-icon:nav_character`에서 `bag-icon:helmet_steel_round`로 교체.
   단 `NAV_B_ICON` 테이블(b-assets.ts 하단)은 여전히 `explore: nav_adventure, hero: nav_character` 구 매핑 잔존.
3. `#idleHud`(방치 보상 원형 버튼)가 index.html에 존재하고 stage1 CSS가 전용 규칙을 가짐.
   기존 분석의 `#autoHuntHud` 단독 서술은 현재와 다름.
4. main.ts 6,939 → 6,976행. 행번호 전반이 밀렸으므로 기존 분석 행번호는 참고용으로만 사용.
5. 실행 패키지가 stage1 parts(`8158732`) 핀으로 갱신됨. 기존 분석에는 execution/opt-parts 생성 방식 서술이 없어 §6을 신규 작성.
6. 그 외 구조(단일 Scene+DOM, 모달 셸, 패널 재렌더, B팩 체계, CSS 4층 캐스케이드 경고)는 기존 분석이 여전히 유효하다.
