# PR #42 Stage 5 — 45쌍(9뷰포트 × 5화면) 게이트 · 360×674↔360×730 전환 검증 요약

- 소스 `a879fde4a71f18486996c2c40b7ee3c1f900d50a` · 고정 패키지 `phase1/qa/stage5-a879fde4/` (무수정, 매니페스트 212파일 SHA-256 전건 일치, `index.html` `14dcb5af…`)
- 부모 HEAD `c206900edea9a78fe47fbe702f1f8d08e925b5bd` (이 증거 커밋은 문서·증거만 추가; `phase1/src/` diff 0)
- 검증기 `verify_design_lock_stage5.py` `c33a739e…` **무수정** · 원본 잠금 `design-lock.stage5.json` `64ea0f9d…` **무수정** · 파생 실행 잠금 `locks/design-lock.stage5.qa45.json` `13214e6a…` (`viewports` 배열만 9개로 확장, 원본 대비 unified diff 477B, `approved_deviations` 8건·허용오차·체크 정의·`fit_improvement_policy`·변이 기록 변경 0)
- **자체 검증이며 독립 QA 승인 아님.** 실기기(Android/iOS)·성능(FPS/메모리)·스크린리더·주관적 시각 검수는 NOT_TESTED.

## 1. 45쌍(9뷰포트 × 5화면) 게이트 결과

| 모드 | verdict | exit | 쌍 | PASS | FAIL(쌍) | failed checks | 근거 |
|---|---|---:|---:|---:|---:|---:|---|
| Strict Baseline (`--strict-baseline`, 편차 0 적용) | **FAIL** | 1 | 45 | **24** | **21** | **58** | `results/qa45-strict.json` |
| Approved-Deviations-Applied (확정 8건만, 새 예외 0) | **PASS** | 0 | 45 | **45** | **0** | **0** | `results/qa45-approved.json` |
| Baseline 자체검증(승인 목업 vs 자기 자신, 9뷰포트) | **PASS** | 0 | 45 | **45** | **0** | **0** | `results/qa45-baseline.json` |

### 1.1 신규 `360×730` 5쌍 (요구 누락분 보강)

| 화면 | Strict | strict failed checks | Approved | 분리된 승인 편차(고유 ID) | 360×730 스크롤 실측(승인 모드) |
|---|---|---|---|---|---|
| challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | before 482/482 → after 482/482 (scrolled=False) |
| party | PASS | 0 | PASS | - | before 482/482 → after 482/482 (scrolled=False) |
| quest | PASS | 0 | PASS | - | before 1159/383 → after 1159/383 (scrolled=True) |
| attendance | PASS | 0 | PASS | - | before 376/376 → after 376/376 (scrolled=False) |
| settings | **FAIL** | structure_matches_baseline | PASS | DEV-ST-02-version-label | before 431/431 → after 431/431 (scrolled=False) |

- 신규 `360×730` Approved: **5/5 PASS, 0 failed checks** — 실패·새 예외 없음. Strict: **3/5 PASS, 2/5 FAIL, 6 failed checks**로, challenge 5체크(`structure`·`geometry`·`counts`·`computed_styles`·`rendered_assets`)와 settings 1체크(`structure`)는 이미 승인된 편차 패턴(`DEV-CH-01-two-action-cards`·`DEV-CH-01b-two-action-counts`·`DEV-CH-02-boss-art`·`DEV-ST-02-version-label`)의 원형 diff 그대로이며, **승인 8건 밖의 새 실패·새 예외는 0**이다.
- 360×730만 추가한 것 외에는 기존 QA40과 동일 잠금·동일 검증기·동일 패키지·동일 기준이며, 재사용 검증은 §1.4에 기록했다.

### 1.2 45쌍 쌍별 결과

| # | 뷰포트 | 화면 | Strict | strict failed checks | Approved | 분리된 승인 편차(고유 ID) | fit 개선 |
|---:|---|---|---|---|---:|---|---|
| 1 | 320×568 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | DEV-CH-01-two-action-cards, DEV-CH-01c-two-action-grid-width, DEV-CH-01b-two-action-counts, HOLD-CH-01-challenge-320-lineheight, DEV-CH-02-boss-art | - |
| 2 | 320×568 | party | **FAIL** | geometry_within_tolerance | PASS | HOLD-PT-02-party-fit, DEV-PT-01-stats-wrap-320 | - |
| 3 | 320×568 | quest | PASS | 0 | PASS | - | - |
| 4 | 320×568 | attendance | PASS | 0 | PASS | - | - |
| 5 | 320×568 | settings | **FAIL** | structure_matches_baseline, geometry_within_tolerance | PASS | DEV-ST-02-version-label, HOLD-ST-03-settings-320-fit | accepted (3px→0px) |
| 6 | 360×674 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | - |
| 7 | 360×674 | party | **FAIL** | geometry_within_tolerance | PASS | HOLD-PT-02-party-fit | accepted (9px→0px) |
| 8 | 360×674 | quest | PASS | 0 | PASS | - | - |
| 9 | 360×674 | attendance | PASS | 0 | PASS | - | - |
| 10 | 360×674 | settings | **FAIL** | structure_matches_baseline | PASS | DEV-ST-02-version-label | - |
| 11 | 360×730 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | - |
| 12 | 360×730 | party | PASS | 0 | PASS | - | - |
| 13 | 360×730 | quest | PASS | 0 | PASS | - | - |
| 14 | 360×730 | attendance | PASS | 0 | PASS | - | - |
| 15 | 360×730 | settings | **FAIL** | structure_matches_baseline | PASS | DEV-ST-02-version-label | - |
| 16 | 360×740 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | - |
| 17 | 360×740 | party | PASS | 0 | PASS | - | - |
| 18 | 360×740 | quest | PASS | 0 | PASS | - | - |
| 19 | 360×740 | attendance | PASS | 0 | PASS | - | - |
| 20 | 360×740 | settings | **FAIL** | structure_matches_baseline | PASS | DEV-ST-02-version-label | - |
| 21 | 390×720 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | - |
| 22 | 390×720 | party | PASS | 0 | PASS | - | - |
| 23 | 390×720 | quest | PASS | 0 | PASS | - | - |
| 24 | 390×720 | attendance | PASS | 0 | PASS | - | - |
| 25 | 390×720 | settings | **FAIL** | structure_matches_baseline | PASS | DEV-ST-02-version-label | - |
| 26 | 390×844 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | - |
| 27 | 390×844 | party | PASS | 0 | PASS | - | - |
| 28 | 390×844 | quest | PASS | 0 | PASS | - | - |
| 29 | 390×844 | attendance | PASS | 0 | PASS | - | - |
| 30 | 390×844 | settings | **FAIL** | structure_matches_baseline | PASS | DEV-ST-02-version-label | - |
| 31 | 412×915 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | - |
| 32 | 412×915 | party | PASS | 0 | PASS | - | - |
| 33 | 412×915 | quest | PASS | 0 | PASS | - | - |
| 34 | 412×915 | attendance | PASS | 0 | PASS | - | - |
| 35 | 412×915 | settings | **FAIL** | structure_matches_baseline | PASS | DEV-ST-02-version-label | - |
| 36 | 430×932 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | - |
| 37 | 430×932 | party | PASS | 0 | PASS | - | - |
| 38 | 430×932 | quest | PASS | 0 | PASS | - | - |
| 39 | 430×932 | attendance | PASS | 0 | PASS | - | - |
| 40 | 430×932 | settings | **FAIL** | structure_matches_baseline | PASS | DEV-ST-02-version-label | - |
| 41 | 844×390 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | DEV-CH-01-two-action-cards, DEV-CH-01c-two-action-grid-width, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | - |
| 42 | 844×390 | party | **FAIL** | geometry_within_tolerance | PASS | HOLD-PT-02-party-fit | accepted (6px→0px) |
| 43 | 844×390 | quest | PASS | 0 | PASS | - | - |
| 44 | 844×390 | attendance | PASS | 0 | PASS | - | - |
| 45 | 844×390 | settings | **FAIL** | structure_matches_baseline | PASS | DEV-ST-02-version-label | - |

Approved 모드에서 분리된 승인 편차 관측 합계: **156건** — `DEV-CH-01-two-action-cards` 18, `DEV-CH-01b-two-action-counts` 36, `DEV-CH-01c-two-action-grid-width` 8, `DEV-CH-02-boss-art` 18, `DEV-PT-01-stats-wrap-320` 6, `DEV-ST-02-version-label` 9, `HOLD-CH-01-challenge-320-lineheight` 8, `HOLD-PT-02-party-fit` 45, `HOLD-ST-03-settings-320-fit` 8 (전부 `APPROVED_USER_CONFIRMATION`, 목록 밖 ID 0).

### 1.3 Strict 실패 체크 집계(원형 diff)

| 체크 | 실패 쌍 수 |
|---|---:|
| structure_matches_baseline | 18 |
| geometry_within_tolerance | 13 |
| counts_match_baseline | 9 |
| computed_styles_match_baseline | 9 |
| rendered_assets_match_baseline | 9 |

쌍별 원형 diff 상세(selector·anchor·수치·스타일 값)는 `results/qa45-strict.json`의 `viewport_results[*]`에 전부 들어 있다. Approved 모드 분리 내역은 `results/qa45-approved.json`의 `viewport_results[*].deviations_observed`와 `functional_preservation_deviations.observed`(156건)에 있다.

### 1.4 QA40 40쌍 재사용 검증(입력 동일성) — `results/reuse-verification.json`

- `qa45` 잠금 vs 원본: 변경 키 `["viewports"]` 뿐 — `approved_deviations`(8)·`functional_preservation_deviations`(9 선언)·`tolerance`·`fit_improvement_policy` 완전 동일.
- `qa45` 잠금 vs `qa40` 잠금: 변경 키 `["viewports"]` 뿐 — `360×730` 항목 추가(`locks/LOCK_DIFF_vs_qa40.unified.diff`, 712B; `LOCK_DIFF.unified.diff`는 원본 대비, 477B).
- 검증기 SHA `c33a739e…` = QA40 결과·QA45 부분 결과 `verifier_sha256` 모두 일치.
- 후보 패키지 매니페스트 212/212 SHA-256 일치, 기준 목업 19/19 파일 SHA-256 일치, QA40 증거 76파일 = 부모 HEAD `c206900e` 원문 일치.
- **결정적 재현 검증**: QA40 `vp1`(320×568·360×674) Strict 부분집합을 같은 검증기·같은 잠금(`bd85f9f0…`)·같은 패키지로 **다시 실행**(`results/repro-check-vp1-strict.json`) → `viewport_results` 정준 JSON SHA-256 및 `failed_checks`가 기존 QA40 저장 결과와 **완전 일치**(`970ba8bf…`, 4/10 PASS·15 failed checks). 그 위에서 나머지 30쌍은 QA40 결과를 재사용하고 신규 `360×730` 5쌍은 새로 실행해 병합했다.

## 2. 동일 fixture `360×674 ↔ 360×730` 주소창 전환 검증

- 방법: 단일 라이브 Playwright 세션(단일 컨텍스트·단일 페이지, 화면 간 새로고침 없음)으로 고정 패키지 `phase1/qa/stage5-a879fde4/`를 로드. 각 화면 fixture는 `design-lock.stage5.qa45.json`의 `screens[s].candidate_setup`(게이트와 동일) 사용. 모달/팝업을 연 상태에서 `360×674 → 360×730 → 360×674`로 viewport만 변경하며 3단계 모두 측정.
- 원문: `transition/transition-results.json` · 요약: `transition/transition-summary.json` · 출석 전환 전용 실터치 재현: `transition/attendance-resize-touch.json`

### 2.1 통과 항목 (전 화면·3단계 공통)

- 문서 수직 overflow 최대 **0px**, 수평 overflow 최대 **0px**, 화면 밖(oob) 요소 **0건**.
- 잘림(clipped) 요소 **0건**, 버튼 간 겹침 **0건**, 제목↔닫기/출석 버튼 겹침 최대 **0px²**.
- 44px 미만 터치 타깃 **0건**(기준 43.5px), 콘솔/페이지 오류 **0건**.
- challenge·party·quest·settings: `#modalBody` 세로 스크롤 delta `0`이 3단계 모두 유지(회귀 없음). quest `.quest-list`만 설계상 내부 스크롤(1159/327→383→327, delta 832→776→832)로 정상. attendance: 주소창 전환 시 회귀 발생(§2.2 TR-01).
- 키 컨트롤 hit-test: 전 화면·3단계에서 모달/팝업 내부 활성 컨트롤 전부 hit 성공. 출석 팝업을 연 직후 674에서는 하단 nav 6개가 `DIV.pop-overlay`로 차단(의도된 모달 차단)이며, 리사이즈 후에는 이 차단이 깨진다(TR-01).
- 토스트(3종 메시지 × 5화면 × 3단계 = 45 probe): 제목·닫기·모달 헤더·하단 nav 겹침 **0**; 도전 화면 첫 카드 도전 버튼 겹침 1건(§2.2 TR-02, 9 probe), 출석 팝업 뒤 가려진 `#modalAttEntry`와의 기하 겹침은 NOTE(TR-NOTE-01).

### 2.2 실패·발견 (숨김 없음 — 코드 미수정, 그대로 기록)

#### TR-01 (P1 후보 · FAIL) — 출석 팝업 주소창 전환 시 오버레이 축소·터치 관통·5px 미세 스크롤 재발
- 재현: `360×674`에서 퀘스트 모달 → 헤더 `#modalAttEntry`로 7일 출석 팝업(`#itemSheet.menu-pop`) 연 뒤 `360×730`로 리사이즈(또는 `→730→674` 복귀).
- 원인 경로: `main.ts:2147` window `resize` 핸들러가 `if (sheet && sheet.classList.contains("open")) this.fitItemSheetToBagRow();`를 호출하고, `fitItemSheetToBagRow`(`main.ts:3002-3012`)가 `itemSheet.style.bottom = vh - modalFoot.top`을 쓴다. 출석 팝업이 열린 상태(`#itemSheet.open.menu-pop`)에서 뒤의 퀘스트 모달 `#modalFoot`(top 기준 142px)이 존재해 **가방 상세용 bottom=142px가 전체화면 팝업 오버레이에 적용**된다.
- 실측(`transition/attendance-resize-touch.json`):
  - 최초 `360×674` 오픈: `#itemSheet` 674px, `.pop-overlay` 674px, `.pop-body` 376/376(0px).
  - `360×730` 리사이즈 후: `#itemSheet` **588px**(=730-142), `style.bottom=142px`, `.pop-overlay` 588px → 하단 142px가 덮이지 않음. 실터치: 리사이즈 없이 nav 설정 탭 → `DIV.pop-overlay`가 받아 팝업만 닫힘(퀘스트 모달 유지) / 리사이즈 후 같은 좌표 실터치 → nav `IMG`에 닿아 팝업이 닫히면서 **뒤 화면이 설정 모달로 전환**(`openNav settings`).
  - `360×674` 복귀 후: `#itemSheet` **532px**(=674-142), `.pop-body` `scrollHeight 376 / clientHeight 371` → **5px 세로 미세 스크롤 재발**, 클래스 `sr-scroll-fit`→`sr-scroll-live`. 실터치 nav 도전 → 팝업 닫힘과 함께 뒤 화면이 **도전 모달로 전환**(`openNav challenge`).
- 증거 캡처: `transition/shots/attendance-360x674-restored-overlay-shrunk.png`(하단 142px 오버레이 소실·뒤 퀘스트 모달 버튼/ nav 노출), `attendance-360x730-after-nav-tap.png`, `attendance-360x674-restored-after-nav-tap.png`.
- 상태: **FAIL — 실제 전환 회귀.** `phase1/src/` 무변경 지시로 수정하지 않음. 별도 수정 필요(PR #42 미혼합).

#### TR-02 (P2 후보 · FAIL) — 도전 화면 토스트가 첫 카드 「도전」 액션 버튼과 겹침
- 도전 모달 표시 중 토스트 3종 메시지 각각: 토스트 rect `x=90..270, y=149..198.8`이 `#towerBtn` rect `x=252.2..337, y=167.3..211.3`와 **17.8×31.5px(약 560–563px²)** 겹친다. 360×674 before·360×730·360×674 restored 3단계 모두 동일(리사이즈 때문이 아니라 360 폭에서 상시).
- 제목·닫기·헤더·하단 nav 겹침은 0이며 `#towerBtn` 중심 hit-test는 정상(`towerBtn`). 시각적으로 토스트가 버튼 좌측과 「도전」 글자 일부를 덮는다.
- 캡처: `transition/shots/challenge-360x730-toast-overlap-towerBtn.png`. 상태: 미수정 기록.

#### TR-NOTE-01 (NOTE) — 출석 팝업 토스트와 뒤 `#modalAttEntry`의 기하 겹침
- `360×730` 1419px², 복귀 `360×674` 817.78px²(최초 360×674 오픈 시 0). 해당 요소는 팝업 오버레이 뒤에 가려져 실제 입력 대상이 아니고, 팝업 자체 제목·닫기·액션 버튼·nav와의 겹침은 0이다. 참고로만 기록.

### 2.3 전환 스크린샷

- `transition/360x674-to-360x730-transition-challenge.png` (3단 패널: 360×674 before / 360×730 / 360×674 restored; 원본 단계 캡처는 `transition/shots/360x674-to-360x730-challenge-*.png`)
- `transition/360x674-to-360x730-transition-party.png` (3단 패널: 360×674 before / 360×730 / 360×674 restored; 원본 단계 캡처는 `transition/shots/360x674-to-360x730-party-*.png`)
- `transition/360x674-to-360x730-transition-quest.png` (3단 패널: 360×674 before / 360×730 / 360×674 restored; 원본 단계 캡처는 `transition/shots/360x674-to-360x730-quest-*.png`)
- `transition/360x674-to-360x730-transition-attendance.png` (3단 패널: 360×674 before / 360×730 / 360×674 restored; 원본 단계 캡처는 `transition/shots/360x674-to-360x730-attendance-*.png`)
- `transition/360x674-to-360x730-transition-settings.png` (3단 패널: 360×674 before / 360×730 / 360×674 restored; 원본 단계 캡처는 `transition/shots/360x674-to-360x730-settings-*.png`)

## 3. 별도 P1 이슈 — `#dlgNext` 실제 터치·클릭 불가

- **Issue #45**: https://github.com/Tomi-Peter/sword-rune/issues/45 (기존 #43 P1·#44 P2와 분리, 코드는 PR #42에 미혼합)
- 이번 작업에서 모바일 Playwright(실터치)로 **Stage 5 `stage5-a879fde4`(390×844·360×730)와 Stage 4 승인 패키지 `stage4-8e45aefb`(390×844) 양쪽 재현**: `#dialogue`가 `#shell`(`design-common-ui.css:725` `pointer-events:none`)의 자식이고 `:727-728` 허용 목록에 없어 `#dialogue`·`#dlgNext` 모두 computed `pointer-events:none`; 44×44 버튼 중심 `elementFromPoint` = `CANVAS`(Stage5) / `SPAN.attReward`(Stage4); 실터치 버튼·패널 `advanced:false`, JS `.click()`만 `advanced:true`. **Stage 5 도입이 아닌 `#shell` 도입 시점부터의 기존 회귀**로 구분.
- 최소 수정 계획(대화 범위 한정, 전역 `#shell` 통과 규칙 불변): `#shell > #dialogue{pointer-events:auto}` 1줄(또는 `:728` 허용 목록에 `#dialogue` 추가). 검증 계획·롤백·릴리스 차단은 이슈 #45 본문 참조.
- 재현 원문: `findings/dialogue-next-p1-repro.json`, 소스 발췌: `findings/dialogue-next-p1-source-evidence.txt`.

## 4. PASS / FAIL / NOT_TESTED

- **PASS**: 45쌍 Approved-Deviations `45/45 PASS`(0 failed checks, 새 예외 0) · Baseline 자체검증 `45/45 PASS` · 신규 `360×730` Approved `5/5 PASS` · QA40 입력 동일성 검증 및 vp1 Strict 재현 일치 · 전환 테스트의 문서 overflow/oob/clipped/44px 타깃/버튼 겹침/콘솔 오류 0 · 4개 화면 리사이즈 스크롤 회귀 0.
- **FAIL (투명 보고)**: Strict `24/45 PASS, 21/45 FAIL, 58 failed checks`(승인 8편차 원형 diff, Approved에서 전부 분리) · 전환 TR-01 출석 팝업 리사이즈 회귀 · TR-02 도전 토스트-버튼 겹침.
- **NOT_TESTED**: 실기기(Android/iOS) 실제 터치·주소창 전환, 성능(FPS/메모리), 스크린리더 실기기 낭독, 주관적 시각 검수, GitHub Actions 원격 실행(변경 없음). 독립 QA 재실행은 ChatGPT QA 몫.
