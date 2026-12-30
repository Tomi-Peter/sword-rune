# Stage 2 실행 패키지 — 소스 `4c142e58` (HUD·하단 6탭·공통 모달, 승인 디자인 468b2222)

모바일 웹 RPG 「검과 룬」 2단계 실제 게임 UI 구현(승인 디자인 `468b2222d69953c22df6fbd8d3ad9e19941a87f3`)의
`phase1/dist/` 산출물을 고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.
기반은 PR #35 최종 HEAD `e12a3ee9507d6649c0f6d9eb77d4b498fd899481` 이며, 브랜치
`feature/ui-stage2-hud-nav-20261231`(Draft PR #36)의 소스 커밋 `4c142e58069d510038a803419c57b22fd1a39a32`
(+ 정리 전 커밋 `067ef5ea31dd8bf9c4655a981a4cc52c622cb9b7`)을 `npm run build`(tsc --noEmit && vite build; Node v22.24.0,
vite 5.4.21, `PATCH_VERSION`·`QA_BUILD`·`BUILD_COMMIT` 미설정)로 빌드한 결과다.
기존 `phase1/qa/integrated/execution.html`·`phase1/qa/stage1-0f08402/`·PR #32/#34/#35 는 건드리지 않았다.
병합·`gh-pages` 배포·3단계(가방/캐릭터/동료/퀘스트/출석/설정 본문 패널) 착수·지도 개편 없음.

## 2단계에서 실제 게임 화면에 적용된 것 (승인 468b2222 구조·값 그대로)

| 영역 | 승인 시안 근거 | 실제 게임 연결 |
|---|---|---|
| 필드 HUD | `#field` `header.hud`(.profile + .currency) | `#shell.sr-ui` > `header.hud#hudTop`: `.profile`(`border-image: var(--nameplate)` 승인 nameplate 아트, `.portrait` 40px/`.hero-clip` 35px 원형·`portrait_frame` 아트, `.hero-name`·`.level`·`.bars`·`.fill`·`.power`) + `.currency`(gold_coin/essence_gem 아트 + `#goldAmt`/`#essenceAmt`). 기존 실제 데이터 바인딩(HP/MP/전투력/Lv/골드/정수) 유지. |
| 미니맵·지역 | `.mini-map` 76px 원형(가로 62px)·`.region` pill | `button.mini-map#minimapWrap > canvas#minimap`(게임의 실제 미니맵 캔버스 376×376), `button.region#regionLabel`("새벽 마을 · Lv.1-10" 실제 지역/레벨). 클릭 시 기존 `showFullMap()` 지도만 연다(지도 팝업 개편 없음). |
| 하단 6탭 | `.nav` `nav_bar` border-image·58px·아이콘 24px·라벨 11px·활성 골드+언더라인, `max-width:540px` 루트 `.sr-ui` | `nav.nav#nav` 6탭 **도전 · 캐릭터 · 가방 · 동료 · 퀘스트 · 설정**(`모험` 제거). 아이콘: `hud-icon:nav_adventure/bag/companions/quests/settings` + 캐릭터는 승인 `bag-icon/helmet_steel_round.webp` 원본 바이트(`nav-character-approved.webp`, sha256 `8b5bdb99…d348`, 30,026 B) 번들. `도전` → `showChallengePanel()`. |
| 자동사냥·방치·퀘스트 바 | `.quick-left` `.quick-right`의 `.round.navy.hud-auto`/`.round.navy.hud-idle`(prop-chest-moon), `.objective` | 자동사냥 `#autoHuntHud`(ON 골드/OFF 회색 `.hud-auto-state`, `aria-pressed`, 실제 `save.autoHunt` 토글), 방치 보상 `#idleRewardBtn`(prop-chest-moon 아트, `openIdleReward()` → 기존 정산 다이얼로그·`idleSince` 토큰으로 중복 수령 방지), 퀘스트 바 `button.objective#questChip`(◆ + 실제 목표 텍스트, 클릭 시 기존 자동 이동). |
| 전투 HUD | `#battle` `.atb`(`--atb-top`, 148px)·좌측 `.round.navy` 3개·우측 스킬 `.round`+`.mp-cost` | `#atbWrap`(ATB 패널: `#atbLabel`·`.row#atbTrack`의 실시간 공격 순서 아이콘·`.next#atbNext` "다음 차례"), 좌측 `#autoHuntHud`·`#speedBtn`(배속 ×1→×2→×3)·`#fleeBtn`(도망), 우측 `#battleBtns`의 `.round` 스킬 버튼(기본공격 + 장착 스킬 + 물약 `.round.potion`, MP 비용 `.mp-cost`, 쿨다운 `.cd`, `.queued`). 기존 전투 로직·핸들러·수치는 변경 없음. |
| 공통 모달 셸 | `.modal`/`.mhead`(44px)/`.close`(44px 히트, 29px 금색 원형 ×)/`.body`/`.foot`, `--modal-top`=HUD 하단+6 | `#shell > section.modal#modal`: `.mhead#modalHead > h2#modalTitle + button.close#modalClose > span`, `.body#modalBody`. 모든 패널(도전·퀘스트·동료·설정·출석/정산 다이얼로그·지도 등)이 공통 셸을 쓰고, `도전`은 승인 `.challenge-modal` 4카드(시련의 탑·보스 러시·현상금·주간 레이드)로 열린다. 가방 bag2·캐릭터 heroG3·지도 mapWrap·출석 att* 본문은 3단계 보존. |
| 공통 버튼·탭 | 컴팩트 v4: 히트 44×44 / 표면 32px(::before inset 6px 2px·radius 8), 활성 탭 네이비+금테 | 게임 본문 버튼 `.bigBtn`(primary 황금)·`.equipBtn`/`.sortBtn`(크림)·`.tabBtn`(활성 네이비)·danger·disabled 에 승인 패턴 적용. |

## 실행 방법

- 로컬 정적 서버: 저장소 루트를 서빙하고 `http://127.0.0.1:<port>/phase1/qa/stage2-4c142e58/index.html` 접속.
- 고정 SHA(불변) 공개 URL:
  `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage2-4c142e58/index.html`
- 이 패키지의 `index.html` 은 `phase1/dist/index.html` 원문 그대로이며 `<base href="https://tomi-peter.github.io/sword-rune/">` 가 없다.
  따라서 `./assets/...`·`./assets-b/...` 가 이 패키지 경로에서 로드되고 운영 origin 요청은 0건이다.
  경로에 `/qa/` 가 있으므로 빌드 코드의 `IS_QA` 가 true(운영 세이브와 분리, `?qa=1` 없이도 `window.__game` QA 핸들 사용 가능).

## 구성 (206개 파일 + 문서)

| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 164 | `phase1/dist/assets/` 원문(vite 해시 산출물: 159개 복원 원본 에셋 + `title-logo-approved`·`nav-character-approved` + `index-*.js`/`index-*.css`/`skill-icons-*.js`) |
| `assets-b/` | 35 | dist 산출물 2종(`hud-essential-lite.js`, `hud-menu-extra.js`) + `phase1/qa/stage1-0f08402/assets-b` 의 기존 Git blob SHA 를 그대로 재사용한 33종(입장 후 404 0건) |
| `README.md`, `STAGE2_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |

- `STAGE2_PACKAGE_MANIFEST.json`: 204개 파일 각각의 `bytes`·`sha256`·`git_blob_sha1`·`source`.

## 검증 요약 (Playwright headless Chromium, 이 패키지 경로 `/qa/index.html`, 9뷰포트)

상세 실측 JSON: `docs/development-plan/phaseb-foundation/evidence-stage2-4c142e58/stage2-check.json`
비교 캡처(승인 시안 좌 vs 실제 게임 우): `browser/stage2-compare-*.png` 및 evidence 폴더 사본.

- 9뷰포트 `320×568, 360×674, 360×730, 360×740, 390×720, 390×844, 412×915, 430×932, 844×390`:
  타이틀 → `모험 시작` 실클릭 입장 → 모달 닫기 → 필드 → 6탭 → 전투(실제 몬스터 전투) → 도망 복귀까지 수행.
  콘솔 오류 0 · 4xx 0 · 운영 origin 요청 0 · 가로 스크롤 0(`docScrollWidth == innerWidth`), 모든 뷰포트 입장 성공.
- 필드/전투/도전 모달 rect 실측(승인 `468b2222` preview 와 같은 셀렉터 대비):
  `.hud/.profile/.portrait/.hero-clip/.power/.currency/.mini-map/.region/.nav/.nav button/.nav button img/.quick-left/.quick-right/.round.hud-auto/.round.hud-idle/.objective/.atb` **델타 0px**.
  `.modal/.mhead/.mhead h2/.close/.close span/.body` **델타 0px**(예: 360×674 modal `8,95,344,507`, mhead `16,103,328,44`, close `294,103,44,44`, close span `301.5,110.5,29,29`).
  남는 차이는 실제 데이터 텍스트 길이(.level `Lv.1` vs 시안 `Lv.11`, .money `30` vs `1,619`, .region `새벽 마을 · Lv.1-10` vs `새벽 초원 · Lv.1–10`, HP 비율 `.fill`)에서만 발생.
- hit-test(`elementFromPoint`): 하단 6탭 6/6, 자동사냥·방치 보상·배속·도망·스킬 버튼·미니맵(원형 내부점), 퀘스트 바·지역 라벨·모달 닫기 ×·일일 현상금 버튼 — 중심/내부점 모두 해당 요소 반환, 터치 영역 모두 ≥44×44px.
- 실제 동작: 자동사냥 토글 OFF→ON→OFF(`aria-pressed`·`.hud-auto-state`·`save.autoHunt` 일치), 방치 보상(5분 미만 안내 토스트 → 2시간 누적 시 정산 다이얼로그 → 수령 골드 30→807 → 재클릭 시 "5분부터 (현재 0분 누적)"·추가 지급 0), 도전 4카드 버튼 disabled 상태와 일일 현상금 클릭→실제 `bountyDaily` 전투 시작, 모달 × 닫기 후 활성 탭 해제, 미니맵 클릭→기존 `지도`(mapModal) 열림.
- 전투: `#atbWrap`(8,95,148,73)·좌측 3버튼(450/500/550)·우측 스킬 5버튼(350..550, 44×44, MP 배지) rect 실측, 배속 클릭 "배속 x2", 기본공격 큐(`.queued`), 도망 → 필드 복귀(`in-battle` 해제, 자동사냥 버튼 재노출).
- 1단계 회귀: 로고 `#titleLogo` SHA-256 `3604a37f46faef5dd146c754c73558913b74e32913ffa76fc93da21e4c16d520`(111,868 B) 9/9 일치, 세로 8뷰포트 `모험 시작` 중심 오차 `0.0px`(240×44), 가로 844×390 타이틀은 1단계와 동일(변경 0).
- 빌드: `tsc --noEmit` 0 · `vitest run` **117/117** · `vite build` 무경고("Unexpected @" 제거) · 같은 소스로 재빌드 시 dist 171파일 SHA-256 전부 동일(재현성 확인).
