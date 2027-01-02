# Sword & Rune 승인 디자인 전수 인벤토리 (읽기 전용 조사)

- 승인 디자인 SHA(지정): `468b2222d69953c22df6fbd8d3ad9e19941a87f3`
- 조사 대상: `~/workspace/sword-rune-phaseb/design-src/ui-redesign-v1/` (로컬 추출본)
- 선행 분석 재사용: `design-analysis.md`(화면별 수치·캐스케이드 최종값), `asset-analysis.md`(게임 b-assets 대조). 본 문서는 누락분이던 토큰 전수, DOM 트리, asset-references 92개 전수 표, SR_ASSETS 파일별 키 전수를 채운다.
- **상태 주의(불일치)**: 파일 내부 표기는 승인 완료가 아니다. README 제목 `PENDING_APPROVAL`(검토 고정 SHA `717eb5dd64ce34b46a7c96dcfbdc805f3681f81d`), `common-ui.css` 첫 주석 `PROPOSED · DESIGN MOCKUP ONLY … Do not import into gameplay before Tomi's screen-specific approval`, `asset-references.json` status `DESIGN_FIXTURE_ONLY`(source `724b3afe0a6667dd5009dad100beab7580f0fd3a`), `promotion-art/manifest.json` status `DESIGN_PROPOSAL_PENDING_APPROVAL`. 지정 SHA 468b222…와의 관계는 로컬 파일만으로 검증 불가(NOT_TESTED).
- 지도(`#map`, `map*`/`zm-*`)는 지시대로 제외. 단 미니맵/지역 칩 등 지도 진입 버튼의 존재만 기록.

## 0. 파일 구성

- `README.md` — 4,886 bytes
- `asset-references.json` — 19,874 bytes
- `assets-01.js` — 958,370 bytes
- `assets-02.js` — 958,584 bytes
- `assets-03.js` — 966,543 bytes
- `assets-04.js` — 957,940 bytes
- `assets-05.js` — 969,091 bytes
- `assets-06.js` — 189,610 bytes
- `attendance-review.html` — 6,031 bytes
- `common-ui.css` — 66,853 bytes
- `index.html` — 3,204 bytes
- `preview.html` — 593 bytes
- `preview.js` — 377,586 bytes
- `promotion-gallery.html` — 2,204 bytes
- `review.html` — 3,088 bytes
- `promotion-art/` — webp 8종 + `manifest.json` (합계 612,506 bytes)
- 진입: `preview.html`(593B 셸) → `common-ui.css` + `assets-01~06.js`(동기 script) + `preview.js`. 검토 셸: `index.html`, `review.html`, `attendance-review.html`, `promotion-gallery.html`.

## 1. common-ui.css 구조

### 1.1 CSS 변수(토큰) 전수 — CSS 정의 26개 + JS/인라인 주입 9개

`.sr-ui` 루트 토큰 21개:

| 토큰 | 값 | 용도/비고 |
|---|---|---|
| `--sr-ui-ink` | `#34291c` | 본문 글자 |
| `--sr-ui-muted` | `#766142` | 보조 글자 |
| `--sr-ui-navy` | `#243351` | 네이비(정의만, 직접 var 사용 적음) |
| `--sr-ui-navy-deep` | `#172542` | 딥 네이비 |
| `--sr-ui-gold` | `#eac057` | 골드 |
| `--sr-ui-gold-line` | `#a8792b` | 골드 라인 |
| `--sr-ui-paper` | `#fcf4dc` | 양피지 배경 |
| `--sr-ui-line` | `#cdbb95` | 경계선 |
| `--sr-ui-header` | `44px` | 모달 헤더 높이 |
| `--sr-ui-touch` | `44px` | 터치 히트 |
| `--sr-ui-gap` | `6px` | 기본 간격 |
| `--sr-ui-panel-inset` | `8px` | 모달 좌우 인셋 |
| `--sr-ui-nav` | `58px` | 하단 메뉴 높이 |
| `--sr-ui-font-body` | `12px` | 본문 폰트 |
| `--sr-ui-font-title` | `16px` | 제목 폰트 |
| `--sr-ui-font-small` | `11px` | 작은 폰트 |
| `--sr-ui-font-button` | `11px` | 버튼 폰트 |
| `--sr-control-hit` | `44px` | 컨트롤 히트 영역 |
| `--sr-control-surface` | `32px` | 컨트롤 칠해진 표면 높이 |
| `--sr-control-inset` | `6px` | 표면 인셋 |
| `--sr-control-radius` | `8px` | 컨트롤 radius |

기타 CSS 정의 5개:

| 토큰 | 정의 위치 | 값 |
|---|---|---|
| `--sr-scroll-side` | `:root` | `4px` (스크롤 레일 거터) |
| `--job-art-height` | `.jobs-modal .jobs-v2 .job-stage` | `clamp(58px, calc((100cqw - 26px) * .297), 165px)` |
| `--job-requirement-height` | 〃 | `16px` |
| `--doll-label-height` | `.character-modal .doll-slot` | `12px` |
| `--doll-frame-size` | 〃 | `clamp(33px, calc((100cqh - 4px) / 3 - var(--doll-label-height)), 50px)` |

CSS에 정의 없이 JS/인라인으로 주입되는 변수 9개 (구현 시 반드시 함께 이식):

| 토큰 | 주입처 | 값/용도 |
|---|---|---|
| `--nameplate` | preview.js:3 tokens | `url(hud-component/character_nameplate.webp)` 프로필 9-slice |
| `--nav-art` | preview.js:3 tokens | `url(hud-component/nav_bar.webp)` 하단 메뉴 9-slice |
| `--panel-art` | preview.js:3 tokens | `url(hud-component/panel_cream.webp)` — **CSS 미사용(죽은 토큰)** |
| `--frame` | tile()/dollSlot() 인라인 style | 등급 프레임 `bag-frame/{green,blue,purple,slate}.webp` |
| `--modal-top` | render() 실측 | `max(82, HUD bottom+6)px` 모달 상단 |
| `--atb-top` | render() 실측 | 동일값, 전투 공격순서 패널 상단 |
| `--fps-top` | render() 실측 | HUD bottom + (battle?80:8)px (`.fps` 자체는 미사용 클래스) |
| `--sr-rail-margin` | syncScrollRails() | 스크롤 거터 보정 margin |
| `--sr-rail-padding` | syncScrollRails() | 스크롤 거터 보정 padding |

- 핵심 규격 원칙: **히트 44px / 표면 32px** — `.modal/.pop` 안 `.btn,.tab`, 타이틀 버튼은 `::before{inset:6px 2px}`로 표면을 그리고 버튼 자체는 min 44×44. 원형 버튼은 44px 히트 + `::before{inset:2px}` = 40px 원.
- CSS는 누적 덮어쓰기 구조(기본 → D06/D07 → Compact v4 → D08/D10/D12/D13 → 최종 보정). 수치 인용 시 캐스케이드 최종값 기준이며, 상세 최종값은 `design-analysis.md` §2~10 참조. `@keyframes` 없음(애니메이션 없음).
- CSS 클래스 총 284종(선택자 기준, 지도 `map-*/zm-*`·죽은 클래스 포함). 죽은/미사용: `.equip-grid .character-card .comp-card .party-manage* .party-locks .party-lock* .party-heal .tree-detail .legend .tree-actions .skill-tools .spec-row .job-section-title .doll-heading .title-links .bag-count .prototype-note .screen-label .toast .fps .mini-map .dot .region-status` 등 — 이식 시 복사 금지.

### 1.2 주요 컴포넌트 클래스

| 영역 | 클래스 | 핵심 규격 |
|---|---|---|
| 루트/배경 | `.sr-ui` `#preview`, `.world-bg`, `.field-shade` | max-width 540px, height 100dvh, safe-area padding, overflow hidden |
| 모달 셸 | `.modal.{bag,character,jobs,skill,party,quest,challenge,settings,patch}-modal`, `.mhead`, `.head-icon`, `.head-chip`, `.close`, `.body(.fit)`, `.foot` | absolute inset top=--modal-top, 좌우 8px, bottom=58+14+safe; 헤더 44px 네이비; 닫기 44×44 히트+29px 원 |
| 팝업 | `.pop-overlay`, `.pop(.att-pop/.bulk-pop/.set-pop/.build-pop)`, `.pop-body`, `.pop-icon` | max-width 360px(출석 370, 가로 540), z20, 오버레이 클릭 닫기 없음 |
| 버튼 | `.btn(.primary/.navy/.danger)`, `.filter` | min 44×44, 모달 안 표면 32px ::before, radius 8px |
| 탭 | `.tabs`, `.tab(.selected)` | flex 균등, 선택=네이비 표면; 캐릭터계열 3탭 고정 |
| 카드/태그/진행 | `.card`, `.tag(.green/.blue)`, `.progress>span`, `.small/.tiny`, `.row/.spread/.grow/.stack` | 카드 radius 9px 양피지 그라데이션; 진행바 7px |
| HUD 프로필 | `.hud`, `.profile`, `.portrait`, `.hero-clip`, `.portrait-frame`, `.profile-data`, `.hero-name`, `.profile-bars`, `.level`, `.bars/.bar/.fill(.mp)`, `.power` | grid 1.55fr:1fr; 프로필 min-height 69px, nameplate 9-slice border 10px; 초상 40px/클립 35px 원형 |
| 화폐 | `.currency`, `.money` | 높이 34px 네이비 캡슐, 아이콘 15px, tabular-nums |
| 미니맵/지역 | `.mini-map(.pointer)`, `.region` | 76×76 원형 top47 right9; 지역 칩 top126, 히트 44/표면 ::before |
| 하단 메뉴 | `.nav`, `.nav button(.active)`, `.nav img` | 아래 §1.3 |
| 원형 버튼 | `.round(.navy/.potion/.hud-auto/.hud-idle)`, `.mp-cost`, `.hud-action-name`, `.hud-auto-state`, `.quick-left/.quick-right`, `.objective`, `.field-click`, `.atb/.turnicon/.next` | 44 히트/40 원, 글자 9px; 퀵 열 bottom=58+22 |
| 타이틀 | `.title-screen`, `.title-bg`, `.title-logo`, `.subtitle`, `.title-scene(.lighthouse/.hero/.somi)`, `.title-actions`, `.title-intro`, `.version` | 로고 width min(78%,350px); 시작 버튼 44px/max-width 240px |
| 로딩 | **(없음)** | preview에 로딩 화면/클래스 없음. 패치 문구 '타이틀과 로딩 개선' 언급뿐 — 로딩 디자인은 이 추출본에 부재 |
| 가방 | `.bag-filter.bagChips2`, `.bagChip2`, `.caret`, `.fmenu(.sel/.chk)`, `.bag-grid`, `.bag-cell`, `.slot`, `.slotbadge`, `.check` | 그리드 5열, 유일 스크롤 오너; 필터 메뉴 2열(가로 4열) |
| 캐릭터 | `.paperdoll`, `.doll-layout`, `.doll-side`, `.doll-slot`, `.doll-label`, `.doll-hero`, `.full-hero`, `.character-summary`, `.power-card`, `.stats/.stat` | 좌3+전신+우3, 프레임 clamp 33~50px, 스탯 3×2 |
| 직업 | `.job-picker`, `.job-choice`, `.jobs-content`, `.class-grid.jobs-v2`, `.job-stage`, `.stage-head/.stage-label/.stage-requirement`, `.promotion-sprite`, `.job-summary`, `.job-power`, `.job-deltas`, `.job-funds` | 직업 4선택 + 단계 3카드, 아트 높이 --job-art-height |
| 스킬 | `.skill-sp`, `.tree-body`, `.tree-canvas`, `.node(.active/.passive/.awaken/.selected)`, `.nodebox`, `.nodeart`, `.rank`, `.node-name`, `.edge(.locked-edge)`, `.skill-info`, `.prereq-link/.prereq-none`, `.build-options/.build-option/.build-summary` | 노드 84px, 박스 48px(각성 58px), 캔버스 1230px |
| 동료 | `.party-line`, `.party-person(.locked/.on-bench)`, `.party-art`, `.party-actions`, `.companion-list`, `.party-companion`, `.companion-portrait`, `.companion-info/.companion-title/.companion-stats/.companion-req`, `.companion-controls`, `.companion-upgrade-card` | 파티라인 108px 고정, 카드 3행 균등 분할 |
| 퀘스트 | `.quest-fixed`, `.goal`, `.quest-list`, `.quest-card`, `.quest-heading`, `.quest-title`, `.quest-progress`, `.reward`, `.att-entry`, `.att-dot` | 탭 4종 고정+목록 스크롤 오너 |
| 출석 | `.att-pop`, `.att-currency`, `.att-progress`, `.att-segments`, `.att-grid`, `.att-cell(.claimed/.claimable/.locked)`, `.att-day/.att-icon/.att-value/.att-state`, `.att-wide`, `.att-rule`, `.att-receipt`, `.att-countdown` | 3열(가로 6열), 셀 min-height 97px, DAY7 와이드 |
| 도전 | `.challenge-card`, `.challenge-copy`, `.challenge-heading` | 본문 4행 균등, 카드 열 60px/1fr/27% |
| 설정/패치 | `.settings-group(.settings-game/.settings-info)`, `.settings-group-title`, `.settings-core`, `.settings-links`, `.settings-row`, `.settings-link`, `.settings-chevron`, `.patch-bullet` | 환경 4행+정보 3행, 행 min-height 44px |
| 씬/액터 | `.scene`, `.prop(.house/.pine/.well)`, `.actor(.player/.ria/.enemy)`, `.actor .name`, `.hp` | 적 이름표+HP는 몸통 위, 아군은 아래 |
| 스크롤 레일 | `.scroll-rail`, `.sr-scroll-live`, `.sr-scroll-fit` | 오버플로 시에만 both-edges 거터 |

### 1.3 반응형 규격 (하단 메뉴 중심)

- **루트 `.sr-ui`: `width:100%; max-width:540px; height:100dvh; margin:auto`** — 세로에서는 540px가 상한. `@media(orientation:landscape)`에서 `max-width:none`.
- **하단 메뉴 `.nav`에는 별도 max-width가 없다.** `position:absolute; left:8px; right:8px; bottom:max(6px, safe-area-inset-bottom); height:58px(--sr-ui-nav); grid 6열; padding:2px 4px; border:9px solid transparent; border-image:var(--nav-art) 35 fill/9px/0 stretch`. 즉 폭은 루트 폭−16px를 그대로 따르며, 세로 상한은 루트 540px에서 간접 결정(최대 약 524px). 버튼 min-height 44px, `margin:-4px 0` 히트 확장, 아이콘 최종 24×24(기본 28→24), 라벨 11px/14px weight800. 선택: 글자 `#f5d168` + `::after` 언더라인 22×3px, 외곽 금색 박스 없음.
- `@media(max-width:340px)`: nav left/right 6px·padding 좌우 0, 아이콘 25px(단 뒤의 v4 24px 규칙이 실제로 이김), 라벨 10px; HUD 열 비율·초상 34px·화폐 10.5px·모달 좌우 7px 등 축소.
- `@media(orientation:landscape)`: `.nav{left:12%;right:12%}`(모달도 좌우 12%), HUD `220px 155px`, 미니맵 62px, 타이틀 2열, 캐릭터/직업/스킬·동료·설정 2열, 도전 2×2, 출석 6열, 가방 필터 4열.
- `@media(orientation:portrait) and (max-height:620px)`: 동료 파티라인 72px, 도전 이미지 축소, 설정 코어 2×2, 출석 셀 85px.
- 미디어쿼리 총 32개 블록: landscape 다수, max-width:340px, portrait+max-height:620px, landscape+min-height:480px(캐릭터 슬롯 2×2) 등. 뷰포트 메타: `width=device-width,initial-scale=1,viewport-fit=cover`.
- 모달 하단 인셋 `calc(58px + 14px + safe-bottom)`으로 nav와 분리, 상단은 `--modal-top` 실측(HUD 아래 6px).

## 2. preview.js DOM 구조

- 419행, 프레임워크 없음. `root.innerHTML` 통째 교체. 해시 라우트: `title/field/battle/popup/attendance/set` + views `bag/character/jobs/skills/party/quest/challenge/map(제외)/settings/patch`. 그 외 hash는 title 폴백.
- 합성 규칙: `#title`은 `title()`만. 그 외 `img.world-bg + div.field-shade + world()(씬+HUD+미니맵+nav+필드/전투 도구) + views[page]() 모달 + popupHtml(popup)`. 모달 열림 시 `.quick-left/.objective/.field-click/.idle-hud` 제거, HUD·미니맵·지역칩·nav는 모달 뒤 유지. Esc: 필터→팝업→field 순 닫기.
- 공통 모달 셸 `shell(name,ico,body,footer,chip,fit)`: `section.modal.{화면}-modal > header.mhead(img.head-icon + h2 + [quest:button.att-entry | skills:button.skill-sp | span.head-chip] + button.close>span×) + div.body(.fit) + [footer.foot]`.

### 2.1 화면별 컴포넌트 트리 (지도 제외)

- **타이틀 #title**: `section.title-screen > img.title-bg + img.title-logo + p.subtitle(새벽의 등대) + div.title-scene(img.lighthouse + img.hero + img.somi) + div.title-actions(button.btn.primary '모험 시작' + div.title-intro + div.version)`
- **로딩**: `**부재** — 라우트/함수/클래스 없음 (패치 예시 문구에만 등장)`
- **공통 HUD (필드/전투/모달 뒤)**: `header.hud > div.profile(div.portrait(div.hero-clip>img + img.portrait-frame) + div.profile-data(div.hero-name + div.profile-bars(span.level + div.bars(div.bar>div.fill + div.bar>div.fill.mp)) + div.power)) + div.currency(span.money×2) / button.mini-map(img×3 + span.pointer) / button.region / nav.nav > button(.active) ×6 (도전/캐릭터/가방/동료/퀘스트/설정)`
- **필드 #field**: `div.scene(img.prop.house/pine/well + div.actor.ria + div.actor.player) + HUD + button.field-click + div.quick-left(button.round.navy.hud-auto) + button.objective + div.quick-right.idle-hud(button.round.navy.hud-idle)`
- **전투 #battle (HUD 변형)**: `div.scene(house/pine + div.actor.enemy + div.actor.player) + HUD + div.atb + div.quick-left(자동사냥/배속/도망 .round.navy) + div.quick-right(.round 기본공격/회전베기/룬강타/새벽의빛/물약, span.mp-cost)`
- **캐릭터 #character**: `section.modal.character-modal > mhead + div.body(div.tabs×3 + section.card.paperdoll>div.doll-layout(div.doll-side>button.doll-slot×3[투구/무기/신발] + div.doll-hero>img.full-hero + div.doll-side>button.doll-slot×3[목걸이/갑옷/반지]) + section.card.character-summary(div.power-card + div.stats>div.stat×6)) + footer.foot(가방 열기)`
- **직업·전직 #jobs**: `section.modal.jobs-modal > mhead + div.body(div.tabs + div.job-picker>button.job-choice×4 + div.jobs-content(div.class-grid.jobs-v2>button.card.job.job-stage×3 + div.card.job-summary)) + footer.foot(직업 변경 / 전직)`
- **스킬 #skills**: `section.modal.skill-modal > mhead(button.skill-sp) + div.body.fit(div.tabs + div.tree-body>div.tree-canvas(span.edge×37 + button.node×30(span.nodebox>span|img.nodeart+span.rank + span.node-name)) + div.skill-info) + footer.foot(추천 빌드/초기화/강화)`
- **가방 #bag**: `section.modal.bag-modal > mhead(span.head-chip '장비 N · 물약 N') + div.body(div.bag-filter.bagChips2(button#bagFilterBtn + button#bagSortBtn + [div.fmenu>button×8]) + div.bag-grid>button.bag-cell×N(span.slot>img+[span.check|span.slotbadge] + span 이름)) + footer.foot(자동 장착/잉여 일괄 분해/세트 자세히)`
- **동료 #party**: `section.modal.party-modal > mhead + div.body(div.party-line>div.party-person×4 + div.party-actions(b + button×3) + div.companion-list>article.card.party-companion×3(button.companion-portrait + div.companion-info + div.companion-controls)) — 푸터 없음`
- **퀘스트 #quest**: `section.modal.quest-modal > mhead(button.att-entry) + div.body(div.quest-fixed(div.tabs×4 + [div.goal]) + div.quest-list>article.card.quest-card×N) + footer.foot(보상 일괄 받기/지도 보기)`
- **출석 #attendance (팝업)**: `div.pop-overlay > section.pop.att-pop > div.mhead(h2 + div.att-currency + button.close) + div.pop-body(div.card.att-progress + div.att-grid>button.card.att-cell×6 + button.att-wide[DAY7] + p.att-rule + [p.att-receipt]) + div.foot(받기 버튼 | div.att-countdown)`
- **도전 #challenge**: `section.modal.challenge-modal > mhead + div.body(article.card.challenge-card×4(img + div.challenge-copy(div.challenge-heading + div.small) + button.btn)) — 푸터 없음, 시련의 탑/보스 러시/현상금/주간 레이드`
- **설정 #settings**: `section.modal.settings-modal > mhead + div.body(section.settings-group.settings-game>div.card.settings-core>div.settings-row×4 + section.settings-group.settings-info>div.card.settings-links>button.settings-row.settings-link×3) + footer.foot(처음부터 초기화 .danger)`
- **패치 #patch (보조)**: `section.modal.patch-modal > mhead + div.body(article.card×N + ul.patch-bullet) + footer.foot(닫기→settings)`
- **팝업 공통**: `div.pop-overlay[role=dialog] > section.pop(.att-pop/.bulk-pop/.set-pop/.build-pop) > div.mhead + div.pop-body + div.foot — victory/item/auto/bulk/set/batch/prereq/build*/equip-detail/job-confirm/sp-exchange/idle/party-detail/play-help/install/reset/attendance 등 (상세 design-analysis.md §11)`

### 2.2 가짜 데이터 / 로더 식별

- **로더 없음**: `preview.html`이 `assets-01~06.js`를 동기 `<script>`로 순서 로드, 각 파일이 `window.SR_ASSETS=Object.assign(window.SR_ASSETS||{},{경로:dataURI})`. 비동기 로딩/진행률/캐시/서비스워커 없음. README: '게임 런타임 로더 재사용 금지', '정적 리뷰에서만 5개 JS 파일로 묶음'(실제는 6개 — README 수치 낡음).
- `img(p,cl,alt)` 헬퍼: 없는 경로는 `src=""`(빈 이미지). 접두 상수 `H=hud-icon/ C=hud-component/ B=bag-icon/ W=legacy-world/ L=legacy-character/ T=title/`.
- 스킬 노드 데이터 `window.SR_NODES`(assets-05.js 말미, 30노드=액티브8/패시브17/각성5, 간선 37) — 실제 스킬 ID/선행 148조건 검증 아님(README 경고). 아이콘은 atMap 10개만 아틀라스, 나머지는 `skill/{(i%25)+1}.webp` 순환 임시 매핑.
- 전직 아트만 SR_ASSETS 밖 실파일 직접 참조: `stageArt()` → `promotion-art/{knight,mage,guardian,archer}-stage{1,2}.webp`.
- 픽스처(전부 가짜 데이터, 세이브/엔진 미연결 — preview.js:1 주석 명시): `?fixture=normal`(기본 dense: 가방 장비 107 복제, 퀘스트 탭당 12, 동료 전원 영입, 패치 12), `?party=early|mid|full|eligible|bench|new`, `?attendance=day1|day7|claimed…`, `?demo=1`, `?setcase=max|active`. HUD Lv.11/HP82%/MP68%/전투력 3,519/골드 1,619·정수 232 고정값, 직업 스탯·전직 비용(10,000/50,000/500,000G)·동료 강화·출석 보상표 전부 예시 — 게임 데이터로 덮어쓰기 금지.
- 스크롤 위치 보존 + `syncScrollRails()` 실측 거터, `layoutTree()` 노드 좌표 계산, 미니맵 오브젝트 위치 동기화(`syncPreviewMini`)는 시안 전용 JS.

## 3. asset-references.json — 92개 전수 (카테고리별)

- status `DESIGN_FIXTURE_ONLY`, source `724b3afe0a6667dd5009dad100beab7580f0fd3a`, note: Exact optimized bytes, no new artwork; only subset reused for offline preview. Not runtime bundling or real loading test. Atlas mapping retained; other node icon mapping is illustrative and needs actual source verification.
- 총 **92개**, 디코딩 합계 **3,742,192 bytes**. README의 '86개/3,600,284 bytes/86/86'은 낡은 수치(불일치).
- 각 항목 구조 `{id, sha256, bytes, original_pack}`. 아래 표의 '경로'가 곧 SR_ASSETS 키이며, sha256은 디코딩 바이트 기준(전수 대조 불일치 0건, §6).
- **id 중복 3건**: `legacy:comp-somi`(legacy-character 420×383 vs title 300×274, 해시 다름), `legacy:hero-knight-f`(246×420 vs 211×360, 해시 다름), `legacy:obj-lighthouse`(동일 바이트 중복 수록). id 단독 식별 금지, 경로 기준 식별 필요.

| 카테고리 | 개수 |
|---|---:|
| `title` | 5 |
| `world-bg` | 1 |
| `hud-component` | 4 |
| `hud-icon` | 14 |
| `bag-frame` | 4 |
| `bag-icon` | 12 |
| `potion` | 3 |
| `legacy-character` | 7 |
| `legacy-world` | 14 |
| `enemy` | 2 |
| `skill` | 25 |
| `skill-atlas` | 1 |
| **합계** | **92** |

### 3.1 `title` — 5개

| 경로 (=SR_ASSETS 키) | id | 치수 | bytes | original_pack | 용도 |
|---|---|---|---:|---|---|
| `title/bg-field-hd.webp` | `legacy:bg-field-hd` | 520×780 | 167,576 | `pack0.txt` | 타이틀 배경 .title-bg |
| `title/comp-somi.webp` | `legacy:comp-somi` | 300×274 | 35,468 | `pack0.txt` | 타이틀 씬 솜이 .somi (legacy판 축소본, 해시 다름) |
| `title/hero-knight-f.webp` | `legacy:hero-knight-f` | 211×360 | 32,434 | `pack0.txt` | 타이틀 씬 주인공 .hero (legacy판 축소본, 해시 다름) |
| `title/obj-lighthouse.webp` | `legacy:obj-lighthouse` | 243×434 | 21,306 | `pack0.txt` | 타이틀 씬 등대 .lighthouse (legacy-world/obj-lighthouse와 동일 바이트) |
| `title/sword-rune-logo.webp` | `title-logo:sword-rune-logo` | 640×563 | 111,868 | `None` | 승인 로고 (타이틀 .title-logo) |

### 3.2 `world-bg` — 1개

| 경로 (=SR_ASSETS 키) | id | 치수 | bytes | original_pack | 용도 |
|---|---|---|---:|---|---|
| `world-bg/meadow.webp` | `world-bg:meadow` | 1024×1536 | 340,126 | `world-meadow-1.js` | 필드/모달 뒤 배경 .world-bg (초원) |

### 3.3 `hud-component` — 4개

| 경로 (=SR_ASSETS 키) | id | 치수 | bytes | original_pack | 용도 |
|---|---|---|---:|---|---|
| `hud-component/character_nameplate.webp` | `hud-component:character_nameplate` | 496×175 | 61,186 | `core-1.js` | 프로필 9-slice (--nameplate, JS 주입) |
| `hud-component/nav_bar.webp` | `hud-component:nav_bar` | 709×154 | 70,294 | `core-2.js` | 하단 메뉴 9-slice (--nav-art, JS 주입) |
| `hud-component/panel_cream.webp` | `hud-component:panel_cream` | 503×236 | 76,362 | `core-2.js` | JS가 --panel-art로 주입하나 CSS 미사용 (죽은 토큰) |
| `hud-component/portrait_frame.webp` | `hud-component:portrait_frame` | 172×174 | 35,316 | `core-2.js` | 프로필 초상 프레임 .portrait-frame |

### 3.4 `hud-icon` — 14개

| 경로 (=SR_ASSETS 키) | id | 치수 | bytes | original_pack | 용도 |
|---|---|---|---:|---|---|
| `hud-icon/essence_gem.webp` | `hud-icon:essence_gem` | 72×72 | 6,862 | `core-3.js` | 화폐 정수 (.money) |
| `hud-icon/filter_all.webp` | `hud-icon:filter_all` | 144×144 | 28,058 | `core-3.js` | 가방 필터 아이콘 (all) |
| `hud-icon/filter_armor.webp` | `hud-icon:filter_armor` | 144×144 | 28,048 | `core-3.js` | 가방 필터 아이콘 (armor) |
| `hud-icon/filter_boots.webp` | `hud-icon:filter_boots` | 144×144 | 22,434 | `core-3.js` | 가방 필터 아이콘 (boots) |
| `hud-icon/filter_helmet.webp` | `hud-icon:filter_helmet` | 144×144 | 22,828 | `core-3.js` | 가방 필터 아이콘 (helmet) |
| `hud-icon/filter_necklace.webp` | `hud-icon:filter_necklace` | 144×144 | 21,404 | `core-3.js` | 가방 필터 아이콘 (necklace) |
| `hud-icon/filter_ring.webp` | `hud-icon:filter_ring` | 144×144 | 28,426 | `core-4.js` | 가방 필터 아이콘 (ring) |
| `hud-icon/filter_weapon.webp` | `hud-icon:filter_weapon` | 144×144 | 18,768 | `core-4.js` | 가방 필터 아이콘 (weapon) |
| `hud-icon/gold_coin.webp` | `hud-icon:gold_coin` | 72×72 | 8,942 | `core-4.js` | 화폐 골드 (.money) |
| `hud-icon/nav_adventure.webp` | `hud-icon:nav_adventure` | 120×120 | 15,568 | `core-4.js` | 하단 메뉴 도전 아이콘 (임시 재사용, 최종 승인 필요) |
| `hud-icon/nav_bag.webp` | `hud-icon:nav_bag` | 120×120 | 18,938 | `core-4.js` | 하단 메뉴 가방 + 가방 헤더 아이콘 |
| `hud-icon/nav_companions.webp` | `hud-icon:nav_companions` | 120×120 | 21,002 | `core-5.js` | 하단 메뉴 동료 + 동료 헤더 아이콘 |
| `hud-icon/nav_quests.webp` | `hud-icon:nav_quests` | 120×120 | 18,390 | `core-5.js` | 하단 메뉴 퀘스트 + 퀘스트 헤더/현상금 카드 아이콘 |
| `hud-icon/nav_settings.webp` | `hud-icon:nav_settings` | 120×120 | 19,320 | `core-5.js` | 하단 메뉴 설정 + 설정/패치 헤더 아이콘 |

### 3.5 `bag-frame` — 4개

| 경로 (=SR_ASSETS 키) | id | 치수 | bytes | original_pack | 용도 |
|---|---|---|---:|---|---|
| `bag-frame/blue.webp` | `bag-frame:blue` | 192×192 | 30,722 | `core-5.js` | 가방/장비 슬롯 등급 프레임 (blue, --frame) |
| `bag-frame/green.webp` | `bag-frame:green` | 192×192 | 28,738 | `core-6.js` | 가방/장비 슬롯 등급 프레임 (green, --frame) |
| `bag-frame/purple.webp` | `bag-frame:purple` | 192×192 | 29,996 | `core-6.js` | 가방/장비 슬롯 등급 프레임 (purple, --frame) |
| `bag-frame/slate.webp` | `bag-frame:slate` | 192×192 | 28,050 | `core-6.js` | 가방/장비 슬롯 등급 프레임 (slate, --frame) |

### 3.6 `bag-icon` — 12개

| 경로 (=SR_ASSETS 키) | id | 치수 | bytes | original_pack | 용도 |
|---|---|---|---:|---|---|
| `bag-icon/armor_cobalt_plate.webp` | `bag-icon:armor_cobalt_plate` | 192×192 | 41,794 | `core-6.js` | 가방 장비 샘플 아이콘 (armor_cobalt_plate) |
| `bag-icon/armor_red_leather.webp` | `bag-icon:armor_red_leather` | 192×192 | 37,648 | `core-7.js` | 가방 장비 샘플 아이콘 (armor_red_leather) |
| `bag-icon/boots_forest.webp` | `bag-icon:boots_forest` | 192×192 | 37,798 | `core-8.js` | 가방 장비 샘플 아이콘 (boots_forest) |
| `bag-icon/boots_tan_leather.webp` | `bag-icon:boots_tan_leather` | 192×192 | 34,412 | `core-8.js` | 가방 장비 샘플 아이콘 (boots_tan_leather) |
| `bag-icon/helmet_blue_hood.webp` | `bag-icon:helmet_blue_hood` | 192×192 | 32,742 | `core-8.js` | 가방 장비 샘플 아이콘 (helmet_blue_hood) |
| `bag-icon/helmet_steel_round.webp` | `bag-icon:helmet_steel_round` | 192×192 | 30,026 | `core-8.js` | 하단 메뉴 캐릭터 임시 아이콘 + 캐릭터 헤더 + 장비 샘플 |
| `bag-icon/pendant_cyan.webp` | `bag-icon:pendant_cyan` | 192×192 | 25,924 | `core-9.js` | 가방 장비 샘플 아이콘 (pendant_cyan) |
| `bag-icon/pendant_violet.webp` | `bag-icon:pendant_violet` | 192×192 | 24,400 | `core-9.js` | 가방 장비 샘플 아이콘 (pendant_violet) |
| `bag-icon/ring_sapphire.webp` | `bag-icon:ring_sapphire` | 192×192 | 31,684 | `core-9.js` | 가방 장비 샘플 아이콘 (ring_sapphire) |
| `bag-icon/weapon_ice_sword.webp` | `bag-icon:weapon_ice_sword` | 192×192 | 24,220 | `core-9.js` | 가방 장비 샘플 아이콘 (weapon_ice_sword) |
| `bag-icon/weapon_sprout_staff.webp` | `bag-icon:weapon_sprout_staff` | 256×256 | 23,280 | `core-11.js` | 가방 장비 샘플 아이콘 (weapon_sprout_staff) |
| `bag-icon/weapon_wind_bow.webp` | `bag-icon:weapon_wind_bow` | 256×256 | 36,214 | `core-12.js` | 가방 장비 샘플 아이콘 (weapon_wind_bow) |

### 3.7 `potion` — 3개

| 경로 (=SR_ASSETS 키) | id | 치수 | bytes | original_pack | 용도 |
|---|---|---|---:|---|---|
| `potion/hpPotion.webp` | `potion:hpPotion` | 192×192 | 36,532 | `core-10.js` | 물약 아이콘 (hpPotion) — 가방/전투/출석 |
| `potion/hpPotionL.webp` | `potion:hpPotionL` | 192×192 | 40,170 | `core-10.js` | 물약 아이콘 (hpPotionL) — 가방/전투/출석 |
| `potion/mpPotion.webp` | `potion:mpPotion` | 192×192 | 27,240 | `core-10.js` | 물약 아이콘 (mpPotion) — 가방/전투/출석 |

### 3.8 `legacy-character` — 7개

| 경로 (=SR_ASSETS 키) | id | 치수 | bytes | original_pack | 용도 |
|---|---|---|---:|---|---|
| `legacy-character/comp-kai.webp` | `legacy:comp-kai` | 315×420 | 43,378 | `pack1.txt` | 전신 스프라이트 (comp-kai) — 캐릭터/직업 기본단계/동료/필드 액터 |
| `legacy-character/comp-ria.webp` | `legacy:comp-ria` | 312×420 | 53,176 | `pack0.txt` | 전신 스프라이트 (comp-ria) — 캐릭터/직업 기본단계/동료/필드 액터 |
| `legacy-character/comp-somi.webp` | `legacy:comp-somi` | 420×383 | 44,552 | `pack0.txt` | 전신 스프라이트 (comp-somi) — 캐릭터/직업 기본단계/동료/필드 액터 |
| `legacy-character/hero-archer-f.webp` | `legacy:hero-archer-f` | 235×420 | 37,606 | `pack1.txt` | 전신 스프라이트 (hero-archer-f) — 캐릭터/직업 기본단계/동료/필드 액터 |
| `legacy-character/hero-guardian-f.webp` | `legacy:hero-guardian-f` | 293×420 | 40,884 | `pack1.txt` | 전신 스프라이트 (hero-guardian-f) — 캐릭터/직업 기본단계/동료/필드 액터 |
| `legacy-character/hero-knight-f.webp` | `legacy:hero-knight-f` | 246×420 | 34,978 | `pack0.txt` | 전신 스프라이트 (hero-knight-f) — 캐릭터/직업 기본단계/동료/필드 액터 |
| `legacy-character/hero-mage-f.webp` | `legacy:hero-mage-f` | 266×420 | 43,078 | `pack1.txt` | 전신 스프라이트 (hero-mage-f) — 캐릭터/직업 기본단계/동료/필드 액터 |

### 3.9 `legacy-world` — 14개

| 경로 (=SR_ASSETS 키) | id | 치수 | bytes | original_pack | 용도 |
|---|---|---|---:|---|---|
| `legacy-world/obj-anvil.webp` | `legacy:obj-anvil` | 321×360 | 28,448 | `pack1.txt` | 필드 오브젝트/소품 (obj-anvil) — 씬·미니맵·카드 재사용 후보 |
| `legacy-world/obj-coral-pearl.webp` | `legacy:obj-coral-pearl` | 327×360 | 37,370 | `pack1.txt` | 필드 오브젝트/소품 (obj-coral-pearl) — 씬·미니맵·카드 재사용 후보 |
| `legacy-world/obj-cottage.webp` | `legacy:obj-cottage` | 386×409 | 31,818 | `pack1.txt` | 필드 씬 집 .prop.house + 미니맵 |
| `legacy-world/obj-lighthouse.webp` | `legacy:obj-lighthouse` | 243×434 | 21,306 | `pack0.txt` | 도전 시련의 탑 카드 + 미니맵/필드 오브젝트 계열 |
| `legacy-world/obj-moon-crystal.webp` | `legacy:obj-moon-crystal` | 261×360 | 27,318 | `pack1.txt` | 필드 오브젝트/소품 (obj-moon-crystal) — 씬·미니맵·카드 재사용 후보 |
| `legacy-world/obj-pine.webp` | `legacy:obj-pine` | 399×420 | 26,998 | `pack1.txt` | 필드 씬 소나무 .prop.pine + 미니맵 |
| `legacy-world/obj-rock.webp` | `legacy:obj-rock` | 391×378 | 15,572 | `pack1.txt` | 필드 오브젝트/소품 (obj-rock) — 씬·미니맵·카드 재사용 후보 |
| `legacy-world/obj-storm-rod.webp` | `legacy:obj-storm-rod` | 193×360 | 29,732 | `pack1.txt` | 필드 오브젝트/소품 (obj-storm-rod) — 씬·미니맵·카드 재사용 후보 |
| `legacy-world/obj-temple-pillar.webp` | `legacy:obj-temple-pillar` | 238×360 | 26,432 | `pack2.txt` | 필드 오브젝트/소품 (obj-temple-pillar) — 씬·미니맵·카드 재사용 후보 |
| `legacy-world/obj-tree.webp` | `legacy:obj-tree` | 410×420 | 23,636 | `pack2.txt` | 필드 오브젝트/소품 (obj-tree) — 씬·미니맵·카드 재사용 후보 |
| `legacy-world/obj-well.webp` | `legacy:obj-well` | 273×366 | 21,230 | `pack2.txt` | 필드 씬 우물 .prop.well + 미니맵 |
| `legacy-world/prop-chest-moon.webp` | `legacy:prop-chest-moon` | 350×360 | 34,536 | `pack2.txt` | 방치 보상 원형버튼 아이콘 + 출석 DAY7 상자 |
| `legacy-world/prop-portal.webp` | `legacy:prop-portal` | 400×410 | 40,118 | `pack2.txt` | 필드 오브젝트/소품 (prop-portal) — 씬·미니맵·카드 재사용 후보 |
| `legacy-world/prop-statue.webp` | `legacy:prop-statue` | 267×420 | 19,010 | `pack2.txt` | 필드 오브젝트/소품 (prop-statue) — 씬·미니맵·카드 재사용 후보 |

### 3.10 `enemy` — 2개

| 경로 (=SR_ASSETS 키) | id | 치수 | bytes | original_pack | 용도 |
|---|---|---|---:|---|---|
| `enemy/boss.webp` | `enemy:boss` | 420×376 | 85,556 | `enemies-meadow-3.js` | 도전 보스 러시 카드 |
| `enemy/forestBoss.webp` | `enemy:forestBoss` | 420×383 | 97,346 | `enemies-forest-3.js` | 전투 적 액터/이름표 + 도전 주간 레이드 카드 |

### 3.11 `skill` — 25개

| 경로 (=SR_ASSETS 키) | id | 치수 | bytes | original_pack | 용도 |
|---|---|---|---:|---|---|
| `skill/1.webp` | `skill:1` | 192×192 | 43,236 | `None` | 스킬 아이콘 1 (노드 순환 임시 매핑, 검증 필요) |
| `skill/10.webp` | `skill:10` | 192×192 | 43,810 | `None` | 스킬 아이콘 10 (노드 순환 임시 매핑, 검증 필요) |
| `skill/11.webp` | `skill:11` | 192×192 | 36,562 | `None` | 스킬 아이콘 11 (노드 순환 임시 매핑, 검증 필요) |
| `skill/12.webp` | `skill:12` | 192×192 | 40,830 | `None` | 스킬 아이콘 12 (노드 순환 임시 매핑, 검증 필요) |
| `skill/13.webp` | `skill:13` | 192×192 | 43,484 | `None` | 스킬 아이콘 13 (노드 순환 임시 매핑, 검증 필요) |
| `skill/14.webp` | `skill:14` | 192×192 | 38,754 | `None` | 스킬 아이콘 14 (노드 순환 임시 매핑, 검증 필요) |
| `skill/15.webp` | `skill:15` | 192×192 | 39,480 | `None` | 스킬 아이콘 15 (노드 순환 임시 매핑, 검증 필요) |
| `skill/16.webp` | `skill:16` | 192×192 | 46,068 | `None` | 스킬 아이콘 16 (노드 순환 임시 매핑, 검증 필요) |
| `skill/17.webp` | `skill:17` | 192×192 | 40,478 | `None` | 스킬 아이콘 17 (노드 순환 임시 매핑, 검증 필요) |
| `skill/18.webp` | `skill:18` | 192×192 | 34,826 | `None` | 스킬 아이콘 18 (노드 순환 임시 매핑, 검증 필요) |
| `skill/19.webp` | `skill:19` | 192×192 | 45,402 | `None` | 스킬 아이콘 19 (노드 순환 임시 매핑, 검증 필요) |
| `skill/2.webp` | `skill:2` | 192×192 | 37,942 | `None` | 스킬 아이콘 2 (노드 순환 임시 매핑, 검증 필요) |
| `skill/20.webp` | `skill:20` | 192×192 | 42,120 | `None` | 스킬 아이콘 20 (노드 순환 임시 매핑, 검증 필요) |
| `skill/21.webp` | `skill:21` | 192×192 | 36,686 | `None` | 스킬 아이콘 21 (노드 순환 임시 매핑, 검증 필요) |
| `skill/22.webp` | `skill:22` | 192×192 | 47,836 | `None` | 스킬 아이콘 22 (노드 순환 임시 매핑, 검증 필요) |
| `skill/23.webp` | `skill:23` | 192×192 | 39,008 | `None` | 스킬 아이콘 23 (노드 순환 임시 매핑, 검증 필요) |
| `skill/24.webp` | `skill:24` | 192×192 | 33,706 | `None` | 스킬 아이콘 24 (노드 순환 임시 매핑, 검증 필요) |
| `skill/25.webp` | `skill:25` | 192×192 | 42,194 | `None` | 스킬 아이콘 25 (노드 순환 임시 매핑, 검증 필요) |
| `skill/3.webp` | `skill:3` | 192×192 | 34,820 | `None` | 스킬 아이콘 3 (노드 순환 임시 매핑, 검증 필요) |
| `skill/4.webp` | `skill:4` | 192×192 | 41,198 | `None` | 스킬 아이콘 4 (노드 순환 임시 매핑, 검증 필요) |
| `skill/5.webp` | `skill:5` | 192×192 | 38,018 | `None` | 스킬 아이콘 5 (노드 순환 임시 매핑, 검증 필요) |
| `skill/6.webp` | `skill:6` | 192×192 | 44,002 | `None` | 스킬 아이콘 6 (노드 순환 임시 매핑, 검증 필요) |
| `skill/7.webp` | `skill:7` | 192×192 | 35,900 | `None` | 스킬 아이콘 7 (노드 순환 임시 매핑, 검증 필요) |
| `skill/8.webp` | `skill:8` | 192×192 | 41,580 | `None` | 스킬 아이콘 8 (노드 순환 임시 매핑, 검증 필요) |
| `skill/9.webp` | `skill:9` | 192×192 | 36,430 | `None` | 스킬 아이콘 9 (노드 순환 임시 매핑, 검증 필요) |

### 3.12 `skill-atlas` — 1개

| 경로 (=SR_ASSETS 키) | id | 치수 | bytes | original_pack | 용도 |
|---|---|---|---:|---|---|
| `skill-atlas/atlas.webp` | `skill-atlas:atlas` | 1024×410 | 41,230 | `None` | 스킬 노드 아틀라스 (atMap 10노드, 500%×200% 스프라이트) |

## 4. promotion-art manifest vs 실파일 대조 — 전수 불일치 (FAIL/HOLD)

- manifest status `DESIGN_PROPOSAL_PENDING_APPROVAL`, encoding `WebP quality 88 / transparent; distinct cropped cells; game IDs and animation not yet assigned`, totalBytes 356,942. 실파일 합계 610,088 bytes.

| 파일 | manifest 치수/bytes/sha256(앞12) | 실파일 치수/bytes/sha256(앞12) | 판정 |
|---|---|---|---|
| `archer-stage1.webp` | 288×366 / 37,326 / `229001e4572a` | 358×426 / 62,710 / `7ade9f57b530` | FAIL |
| `archer-stage2.webp` | 282×394 / 48,296 / `860f76fcf37c` | 412×426 / 87,418 / `22c3ed8424e6` | FAIL |
| `guardian-stage1.webp` | 288×359 / 39,514 / `d101778cb3a0` | 400×426 / 67,414 / `8498301538a1` | FAIL |
| `guardian-stage2.webp` | 288×394 / 47,108 / `d3f17107c5dd` | 477×426 / 85,160 / `6810f5a64d03` | FAIL |
| `knight-stage1.webp` | 288×366 / 39,682 / `73885008241c` | 446×426 / 69,104 / `103b9d5bc9d9` | FAIL |
| `knight-stage2.webp` | 282×394 / 44,094 / `3b650faf64d7` | 439×426 / 74,200 / `a3bad524040b` | FAIL |
| `mage-stage1.webp` | 288×374 / 47,220 / `8202fd24e43c` | 405×426 / 78,836 / `c454e775110d` | FAIL |
| `mage-stage2.webp` | 276×394 / 53,702 / `2e8b3f23bfd1` | 402×426 / 85,246 / `ea082ce73552` | FAIL |

- 8/8 전부 치수·bytes·sha256 불일치. 실파일은 높이 426 균일·전부 더 큼 — manifest는 크롭/quality88 재인코딩 후 수치로 보이나 디스크 파일이 그 결과물이 아님. 어느 쪽이 원본인지 확정 전 사용 금지(HOLD). 디렉터리에 manifest 외 추가/누락 파일 없음(8종+manifest 정확히 일치).

## 5. 승인 로고 이미지

- 키: **`title/sword-rune-logo.webp`** (id `title-logo:sword-rune-logo`, assets-03.js 수록)
- 형식/크기: **WebP(RGBA, 투명) 640×563px, 111,868 bytes**, sha256 `3604a37f46faef5dd146c754c73558913b74e32913ffa76fc93da21e4c16d520`
- original_pack: `null` (경량 팩 출처 없음 — skill 25개·skill-atlas와 함께 총 27개가 null). 사용처: 타이틀 `.title-logo` (width min(78%,350px), max-height 40%, drop-shadow), alt '검과 룬 Sword & Rune'. README '타이틀 승인 로고 사용'.

## 6. assets-01~06.js SR_ASSETS 키 전수

- 총 **92키, 중복 0**, asset-references.json 92키와 집합 정확히 일치, 디코딩 bytes/sha256 전수 대조 **불일치 0건** (본 조사에서 직접 계산).
- 파일별 개수: assets-01.js=13, assets-02.js=17, assets-03.js=19, assets-04.js=18, assets-05.js=19, assets-06.js=6. `SR_NODES`는 assets-05.js 말미에 함께 수록.

### `assets-01.js` — 13키

- `world-bg/meadow.webp`
- `skill/4.webp`
- `legacy-world/prop-portal.webp`
- `skill/2.webp`
- `skill/21.webp`
- `skill/7.webp`
- `skill/3.webp`
- `legacy-world/obj-cottage.webp`
- `hud-icon/filter_all.webp`
- `bag-frame/slate.webp`
- `bag-icon/weapon_sprout_staff.webp`
- `legacy-world/obj-lighthouse.webp`
- `hud-icon/nav_bag.webp`

### `assets-02.js` — 17키

- `title/bg-field-hd.webp`
- `skill/22.webp`
- `skill/10.webp`
- `legacy-character/hero-mage-f.webp`
- `bag-icon/armor_cobalt_plate.webp`
- `skill/17.webp`
- `skill/15.webp`
- `legacy-world/obj-coral-pearl.webp`
- `bag-icon/weapon_wind_bow.webp`
- `title/comp-somi.webp`
- `bag-icon/helmet_blue_hood.webp`
- `title/hero-knight-f.webp`
- `bag-frame/green.webp`
- `potion/mpPotion.webp`
- `legacy-world/obj-tree.webp`
- `title/obj-lighthouse.webp`
- `legacy-world/prop-statue.webp`

### `assets-03.js` — 19키

- `title/sword-rune-logo.webp`
- `hud-component/character_nameplate.webp`
- `skill/19.webp`
- `skill/13.webp`
- `skill/25.webp`
- `skill-atlas/atlas.webp`
- `potion/hpPotionL.webp`
- `skill/5.webp`
- `bag-icon/armor_red_leather.webp`
- `skill/11.webp`
- `legacy-character/hero-knight-f.webp`
- `bag-icon/boots_tan_leather.webp`
- `bag-icon/helmet_steel_round.webp`
- `bag-frame/purple.webp`
- `legacy-world/obj-pine.webp`
- `bag-icon/pendant_violet.webp`
- `hud-icon/nav_companions.webp`
- `legacy-world/obj-rock.webp`
- `hud-icon/gold_coin.webp`

### `assets-04.js` — 18키

- `enemy/forestBoss.webp`
- `hud-component/nav_bar.webp`
- `skill/16.webp`
- `legacy-character/comp-somi.webp`
- `legacy-character/comp-kai.webp`
- `skill/20.webp`
- `legacy-character/hero-guardian-f.webp`
- `skill/23.webp`
- `legacy-character/hero-archer-f.webp`
- `potion/hpPotion.webp`
- `skill/18.webp`
- `legacy-world/prop-chest-moon.webp`
- `bag-frame/blue.webp`
- `legacy-world/obj-storm-rod.webp`
- `legacy-world/obj-temple-pillar.webp`
- `bag-icon/pendant_cyan.webp`
- `hud-icon/nav_settings.webp`
- `hud-icon/nav_quests.webp`

### `assets-05.js` — 19키

- `enemy/boss.webp`
- `hud-component/panel_cream.webp`
- `legacy-character/comp-ria.webp`
- `skill/6.webp`
- `skill/1.webp`
- `skill/8.webp`
- `skill/12.webp`
- `skill/14.webp`
- `bag-icon/boots_forest.webp`
- `skill/9.webp`
- `hud-component/portrait_frame.webp`
- `skill/24.webp`
- `bag-icon/ring_sapphire.webp`
- `legacy-world/obj-anvil.webp`
- `legacy-world/obj-moon-crystal.webp`
- `bag-icon/weapon_ice_sword.webp`
- `legacy-world/obj-well.webp`
- `hud-icon/nav_adventure.webp`
- `hud-icon/essence_gem.webp`

### `assets-06.js` — 6키

- `hud-icon/filter_weapon.webp`
- `hud-icon/filter_helmet.webp`
- `hud-icon/filter_armor.webp`
- `hud-icon/filter_boots.webp`
- `hud-icon/filter_ring.webp`
- `hud-icon/filter_necklace.webp`

## 7. 불일치·주의 종합

1. **승인 상태 표기 상충**: 지정 SHA 468b222… vs 파일 내부 PENDING_APPROVAL/PROPOSED/DESIGN_FIXTURE_ONLY/DESIGN_PROPOSAL_PENDING_APPROVAL, README 검토 SHA 717eb5d…, asset source 724b3af…. 구현 착수 전 승인 범위 확인 필요.
2. **promotion-art 8/8 manifest 불일치** (§4) — HOLD.
3. **README 수치 낡음**: 에셋 86개/3,600,284B/JS 5개 vs 실제 92개/3,742,192B/JS 6개.
4. **id 중복 3건** (§3) — 경로 기준 식별 필요.
5. **로딩 화면 부재** — 이 추출본에 로딩 디자인 없음.
6. **임시 에셋**: 도전 아이콘 nav_adventure 재사용, 캐릭터 아이콘 투구 재사용(전용 nav_character는 SR에 없음), 스킬 아이콘 순환 매핑, `--panel-art` 죽은 토큰, `.fps` 등 죽은 클래스.
7. 하단 메뉴 max-width는 nav 자체에 없고 루트 `.sr-ui` max-width 540px(가로 none)에서 간접 결정됨 (§1.3).

