# Stage 5 최종 확정 자체 검증 증거 (소스 `a879fde4` · 사용자 확정 2026-12-31 23:59 KST)

- 브랜치 `feature/ui-stage5-remaining-menus-20261231` (base `feature/ui-stage4-char-job-skill-20261231`), PR #42 fast-forward, 병합·배포 없음(Production Freeze 유지)
- 기준 HEAD `0c383ffc06a7517bfcd4438da677282f084fb603` → 이 커밋은 **문서·증거·잠금만** 변경한다: `phase1/src/` diff vs `0c383ffc` = **0 파일(빈 diff)**, `phase1/index.html`·빌드 산출물·패키지 자산 무변경
- 소스 `a879fde4a71f18486996c2c40b7ee3c1f900d50a` → QA 패키지 `phase1/qa/stage5-a879fde4/`
- 승인 기준 `468b2222…` + 증분 `c89592b9…` / 독립 검증기 기준 PR #41 `0d714f9a…` (`0d2e9e1d…`/`5f436ea8…`, 무수정)

## 1. 판정 요약 (자체 검증 — 독립 QA 아님)
| 영역 | 결과 | 근거 |
|---|---|---|
| 빌드 | PASS | `build/hold-tsc.log`(0 errors) · `build/hold-build1/2.log`(경고 0) · `build/hold-distA/B.sha` 179파일 SHA 동일 (소스 `a879fde4` 그대로, `phase1/src/` 무변경) |
| 단위 테스트 | PASS | `build/hold-vitest.log` 7파일 117/117 |
| Stage 5 게이트 — 승인 기준 자체검증 | PASS (exit 0) | `gate/hold-baseline.json` 20/20, failed_checks 0 · verifier `c33a739ed84d…` · lock `64ea0f9d36c8…` |
| Stage 5 게이트 — 수정 후(기본, 승인 편차 분리) | PASS (exit 0) | `gate/hold-gate2.json` 20/20, failed_checks 0 · 승인 편차(APPROVED_USER_CONFIRMATION) 111건 분리 · fit 개선 3쌍 기록(아래 §4) |
| Stage 5 게이트 — `--strict-baseline` 원형 비교 | FAIL (exit 1) | `gate/hold-strict2.json` — **9/20 PASS, 11/20 FAIL, 28 failed checks** (승인 편차의 원형 diff 그대로 노출) |
| `candidate_fit_improvement` 변이·회귀 시험 | PASS 9/9 기대대로 | `mutation-fit/FIT_MUTATION_SUMMARY.json` — PASS 3(0px 대조 2 + 1px 경계 1) · FAIL 6(>1px 2건 · hidden/clip 마스킹 2건 · 스크롤 회귀 2건) |
| 동결 PR #41 회귀(무수정) | PASS (exit 0) · 12/12 | `gate/hold-pr41.json` verifier `0d2e9e1dcad5e862…` lock `5f436ea8518f9b88…` failed_checks 0 |
| 8뷰포트 UI 실측(스크롤·잘림·터치·중첩·대화·출석·터치관통) | PASS (`0c383ffc` 결과 재사용 — `phase1/src/` diff 빈 것 확인) | `functional/verify-after.json`, `gate/hold-overlap-summary.json`, `gate/hold-scroll-delta-table.json` |
| URL바 확장/축소·회전 | PASS(주의 항목 분리) | `functional/dynamic-after.json` |
| 기능·세이브·보상(5메뉴) | PASS 38/38 | `functional/hold-functional-stage5.json` 콘솔 오류 0, webglcontextlost 0 |
| 운영 경로 자동 출석(1일 1회) | PASS 4/4 | `functional/hold-prod-auto-attendance.json` |
| 실기기·FPS/메모리·스크린리더·주관적 시각 검수 | **NOT_TESTED** | headless Chromium 모바일 에뮬레이션만 수행 |

## 2. 사용자 확정 편차 8건 (2026-12-31 23:59 KST) — `approved-deviations.json`
사용자 확인(PR #42 Stage 5 최종 확정 지시, 2026-12-31 23:59 KST)으로 **아래 8개만** 유지 확정했다. 범위 외 추가 디자인 변경·에셋 재제작·UI 재설계 없음. `design-lock.stage5.json` 의 `approved_deviations`(8건)와 `functional_preservation_deviations` 9건 `status: APPROVED_USER_CONFIRMATION`(승인 시각·승인 항목 명시)에 개별 기록했다.

| # | 확정 항목 (사용자 문구) | 잠금 편차 ID | 기록 |
|---|---|---|---|
| 1 | 도전 카드 2버튼 및 기존 실제 보스 아트 | `DEV-CH-01-two-action-cards` · `DEV-CH-01b-two-action-counts` · `DEV-CH-01c-two-action-grid-width` · `DEV-CH-02-boss-art` | `functional_preservation_deviations` (승인) |
| 2 | 320×568 동료 능력치 2줄 표시 | `DEV-PT-01-stats-wrap-320` | `functional_preservation_deviations` (승인) |
| 3 | 설정 패치 내역 현재 버전 표시 | `DEV-ST-02-version-label` | `functional_preservation_deviations` (승인) |
| 4 | 도전 문구 줄높이 미세 조정 | `HOLD-CH-01-challenge-320-lineheight` | `functional_preservation_deviations` (승인) |
| 5 | 동료 목록 행 높이 자동 분배 | `HOLD-PT-02-party-fit` | `functional_preservation_deviations` (승인) |
| 6 | 설정 그룹 간격 미세 조정 | `HOLD-ST-03-settings-320-fit` | `functional_preservation_deviations` (승인) |
| 7 | 844×390 설정 17px, 출석 25px 내부 스크롤 허용 | (편차 항목 아님 — 승인 기준과 동일한 내부 스크롤) | `approved_deviations` 허용(allowance): 설정 `.body` scrollHeight 110 / clientHeight 93 = **17px**, 출석 `.pop-body` scrollHeight 254 / clientHeight 229 = **25px** (승인 목업과 동일·동일 컨테이너, overflow-y:auto, hidden/clip 마스킹 없음) |
| 8 | FPS 표시 사용자 메뉴 제거 유지 | (편차 항목 없음 — 설정 4행 승인 레이아웃 일치) | `approved_deviations` 결정(decision): 사용자 노출 FPS 토글 행 미렌더 유지, 내부 성능 측정(`save.showFps`·`fpsMeter`·`applyQuality`, `phase1/src/main.ts` 343/395/413·2639-2640·6026-6027·7563-7570행) 보존 |

## 3. Strict Baseline 정정 — **9/20 PASS, 11/20 FAIL, 28 failed checks**
- `gate/hold-strict2.json`: `verdict FAIL`, `summary {viewport_screen_pairs: 20, passed_pairs: 9, failed_checks: 28}` → **9/20 PASS, 11/20 FAIL, 28 failed checks** (exit 1, 승인 편차를 하나도 분리하지 않은 원형 비교).
- 종전 표기("9/20 쌍 FAIL")를 이 문구로 정정했다: 이 문서·`STAGE5_PACKAGE_MANIFEST.json`·`phase1/qa/stage5-a879fde4/README.md`·PR #42 본문/코멘트.
- PASS 9쌍: 320 quest·attendance / 360 quest·attendance / 390 party·quest·attendance / 844 quest·attendance.
- FAIL 11쌍과 실패 체크 28개(원형 diff): challenge 4뷰포트 각 5종(structure·geometry·counts·computed_styles·rendered_assets) = 20, party 320·360·844 geometry = 3, settings 320(structure·geometry) + 360·390·844(structure) = 5.

## 4. `candidate_fit_improvement` 규칙 강화와 변이·회귀 시험
### 4.1 최종 규칙 (검증기 `c33a739ed84d…`, 잠금 `fit_improvement_policy.max_overflow_px = 1`)
승인 기준이 스크롤로 넘치던 화면에서 후보가 **더 적은 스크롤**로 맞춘 경우만 fit 개선으로 인정한다. 통과 조건(모두 만족):
1. 후보 `scrollables` 가 기준의 **진부분집합**(스크롤 감소 vs 기준),
2. 후보 auto/scroll 컨테이너의 세로 overflow **≤ 1px** (`scroll_overflow_all`, 선언된 스크롤 컨테이너 포함·필터 없음),
3. **hidden/clip 마스킹 없음**: `overflow-y: hidden|clip` 이면서 세로 넘침 > 1px 인 요소 없음 (`scroll_overflow_clipped`),
4. **기준 대비 스크롤 증가(회귀) 없음**: 요소별 overflow delta 가 기준보다 크면 실패 (`scroll_not_regressed_from_baseline`).
>1px overflow · hidden/clip 마스킹 · 기준 대비 스크롤 증가는 **FAIL** 이며 `candidate_fit_improvement_rejected`(사유) / `scroll_regression` 으로 기록된다. 허용오차 완화가 아니다.

### 4.2 검증기 변경(강화 전 `5e08ad4d…` → 최종 `c33a739ed84d…`)
- 강화 전 검증기는 fit 후보의 `.body` overflow(선언된 스크롤 컨테이너라 `scroll_overflow_any` 에서 제외)를 보지 않았고 `overflow-y:hidden/clip` 마스킹도 측정하지 않아, **hidden 마스킹 변이를 PASS(exit 0)로 통과**시켰다 → `mutation-fit/pre-hardening-5e08ad4d-rep-hidden-masking-PASS.json`(재현 기록), 대조 `…-rep-control-PASS.json`.
- 최종 검증기: `scroll_overflow_all`·`scroll_overflow_clipped` 측정 추가, 위 4조건 판정·사유 기록, `scroll_not_regressed_from_baseline` 체크 추가, 편차 정책 문구를 잠금(`deviation_approval`)에서 읽도록 변경(승인 상태 반영). `--strict-baseline` 동작·기존 체크 정의는 무변경.

### 4.3 변이·회귀 시험 결과 — `mutation-fit/FIT_MUTATION_SUMMARY.json` (9/9 기대대로)
각 변이는 후보 빌드 사본 `index.html` 에 `<style>` 1개 주입 외 무변경, 단일 (screen, viewport) 잠금으로 최종 검증기 실행. `all_expected: true`, PASS 3 · FAIL 6.

| ID | 변이/시험 | 결과(기대) | 실제 사유·기록 |
|---|---|---|---|
| `FIT-M0-valid-fit-0px-settings-320x568` | 무변경 후보 settings 320×568 (기준 3px→후보 0px) | PASS (PASS) | `candidate_fit_improvement.accepted=true`, scrollables `[div.body]→[]`, overflow 0px |
| `FIT-M0b-valid-fit-0px-party-360x674` | 무변경 후보 party 360×674 (기준 9px→후보 0px) | PASS (PASS) | 동일, accepted 0px |
| `FIT-M1-boundary-1px-allowed-settings-320x568` | `.settings-modal>.body{padding-bottom:1px}` → overflow 정확히 1px(270/269) | PASS (PASS) | 경계 ≤1px 허용: accepted=true, candidate_max_overflow_px=1 |
| `FIT-M2-overflow-2px-rejected-settings-320x568` | `padding-bottom:2px` → overflow 2px(271/269) | FAIL (FAIL) | `candidate overflow 2px > 1px` — `scroll_regions_match_baseline`·`scroll_input_and_pinned` FAIL |
| `FIT-M2b-partial-group-gap-2px-rejected-settings-320x568` | 승인 그룹 간격 보정 부분 원복 `.settings-group{gap:3px}` → 2px 잔존 | FAIL (FAIL) | `candidate overflow 2px > 1px` |
| `FIT-M3-hidden-masking-rejected-party-360x674` | 행 분배 원복(9px) + `.body{overflow-y:hidden}` | FAIL (FAIL) | `hidden/clip overflow masking detected … div.body overflowY hidden, 435/426 delta 9` |
| `FIT-M3b-clip-masking-rejected-party-360x674` | 행 분배 원복(9px) + `.body{overflow-y:clip}` | FAIL (FAIL) | `hidden/clip overflow masking detected … delta 9` (Chromium computed overflowY=hidden 로 보고) |
| `FIT-M4-scroll-regression-same-container-rejected-party-360x674` | 행 분배 원복 + 목록 gap 10px → div.body 9px→21px | FAIL (FAIL) | `scroll_not_regressed_from_baseline`: `div.body baseline_delta 9 → candidate_delta 21 (447/426)` |
| `FIT-M4b-new-scroll-regression-rejected-party-390x844` | 기준 무스크롤(390×844)에서 행 최소 180px 로 새 스크롤 유발 | FAIL (FAIL) | `scroll_regions_match_baseline`·`scroll_not_regressed_from_baseline`(`div.body 0→112px`)·`scroll_input_and_pinned`·geometry FAIL |

### 4.4 기존 Stage 5 검증기 기준선/수정 후 일관성 재확인 (최종 검증기·최종 잠금)
- 승인 기준 자체검증(`hold-baseline.json`): **PASS 20/20**, failed_checks 0, lock `64ea0f9d36c8…` (직전 라운드 baseline 이전 잠금 해시로 실행된 불일치를 최종 잠금으로 재실행해 해소).
- 수정 후 기본(`hold-gate2.json`, vpA `a6aa3adf…` + vpB `3b3c77d7…` 병합): **PASS 20/20**, failed_checks 0, 승인 편차 111건(전부 `APPROVED_USER_CONFIRMATION`), fit 개선 3쌍(320 settings·360 party·844 party, 모두 0px·마스킹 0·회귀 0), 전 20쌍 `scroll_not_regressed_from_baseline` 통과.
- `--strict-baseline`(`hold-strict2.json`): **9/20 PASS, 11/20 FAIL, 28 failed checks** — 직전 라운드와 쌍별 실패 체크 동일.

## 5. 8뷰포트 스크롤 이동량 (px, before → after) — `gate/hold-scroll-delta-table.json` (`phase1/src/` 무변경으로 `0c383ffc` 실측 유효)
- `320×568 · 360×674 · 360×740 · 390×720 · 390×844 · 412×915 · 430×932 · 844×390`
- 도전: `{'modal.body': 2}` → `{'modal.body': 0}` (320) … 전 뷰포트 body 0px
- 동료: 320 2→0 · 360×674 9→0 · 844×390 6→0 (전 뷰포트 0px)
- 설정: 320 47→0 · 360×674 31→0 · 844×390 61→17 (844×390 17px 은 콘텐츠 110 vs 93 실제 넘침 — 승인 기준과 동일, 확정 편차 7)
- 퀘스트: body 0px, `.quest-list` 만 내부 스크롤(콘텐츠 10장/2장 실제 넘침). main 320×568 47px·844×390 178px 는 카드 2장(106px×2)이 실제로 넘치는 양.
- 출석: 팝업 `.pop-body` 844×390 25px 만 내부 스크롤(254/229, 승인 기준과 동일 — 확정 편차 7), 나머지 뷰포트 0px.

## 6. 팝업·토스트 중첩 테스트 — `gate/hold-overlap-summary.json`
- 토스트 3종(퀘스트 보상 / 집중 대상 / 자동사냥 안내) × 4메뉴(도전·동료·퀘스트·설정) × 8뷰포트 = 96회: 제목·출석·닫기 헤더 겹침 **0** (before: 72/72 에서 제목 겹침 3200~4240px², 출석 겹침 460~1470px²).
- 팝업(동료 강화 확인 · 출석 수령 토스트) 헤더 겹침: 16회 중 **0**.
- 리아 NPC 대화 × 설정 메뉴(재현): before 8/8 뷰포트에서 겹침 43,393~51,614px² (대화 z=30 > 모달 z=7) → after 8/8 대화 숨김·겹침 0, 모달 닫으면 같은 줄 복원, 진행(onDone: quest talk→hunt) 1회만 실행.
- 터치 관통: 팝업 열린 상태에서 배경 nav 좌표 클릭 → 설정 모달 열림 0건(팝업 카드 밖이면 팝업만 닫힘, 카드 안이면 무동작).

## 7. 출석 재검증 (모든 8뷰포트 동일)
- Day 1 수령: 골드 +500 · 정수 +20 · 체력 물약 ×3, 영수증/카운트다운/수령 버튼 소멸.
- 중복 방지: `claimAttendanceReward()` 재호출 false, Day 1 재클릭 "이미 받은 보상입니다."
- 잠금 안내: Day 5·Day 7 "아직 받을 수 없습니다."
- Day 7: Day 6 상태에서 Day 7 수령 → 골드 +8,000 · 정수 +250 · 상급 체력 물약 ×5, 카운트다운.
- KST 초기화: 어제 수령(day3) → 오늘 next=4 / 오늘 수령 → 0 / Day7 어제 수령 → 새 주기 1 / Day7 오늘 → 0.

## 8. 동적 뷰포트 — `functional/dynamic-after.json`
- URL바 표시 상당(높이 −56px) 7개 세로 뷰포트: 360×674·360×740·390×720·390×844·412×915·430×932 모두 0px.
  320×568→320×512 는 초소형 화면에서 콘텐츠가 실제로 넘침(도전 38 · 설정 56 · 출석 pop-body 15, 내부 스크롤; 동료 0).
- 회전: 390×844→844×390→복귀 0px(설정 17·출석 pop-body 25 는 실제 넘침 동일). 412×915→915×412: 출석 3px→0 보정(높이 391+ 가로 규칙), 복귀 0. 360×740→740×360(높이 360, 기준 844×390 보다 30px 낮은 초소형 가로): 도전 48·동료 4·설정 47·출석 55 는 터치 44px 컨트롤이 실제로 넘치는 양.

## 9. `evictCharFrames → Frame.realWidth null` 조사 (엔진 무변경 · 별도 Issue P1) — `evict/`
- 증상: `TypeError: Cannot read properties of null (reading 'sourceSize')` (Phaser `Frame.realWidth` getter) / `(reading 'realWidth')` / `(reading 'key')` — 같은 뿌리: 제거된 텍스처의 Frame(null)을 애니메이션·렌더가 참조.
- 경로: `travelTo → loadRegionEnemies → evictFarEnemyTextures → evictCharFrames`(anims.remove → AnimationState.globalRemove/setCurrentFrame → Frame null) 및 `loadWorldRegion → evictFarWorldRegions`(`pp.sprite.texture.key` / `d.texture.key` of null).
- 재현(결정적): 지역 순회 이동 3홉째(forest→desert→snow)에서 `travelTo('snow')` 가 예외로 중단, 이후 이동도 연쇄 실패. 간격 120ms/800ms/1500ms/4000ms 모두 동일. 1홉·2홉 정상.
- 재현 안 됨: 도전 탭 엔드게임 전투 5버튼, 세이브 직접 주입 토글 6회, `loadRegionEnemies` 임의 연속 호출, 진입+이웃 프리페치 10초.
- **수정 전 기준선 f5d1efda에서 동일 재현(3 errors)** → Stage 5 이전부터 존재하던 엔진 결함. 영향 범위 필드(Phaser 씬) 지역 이동/프리페치 경로 한정. Stage 5 메뉴 DOM·출석 팝업·세이브 무영향. 복구: 새로고침. 엔진 코드는 수정하지 않고 **운영 배포 차단 조건(P1) 별도 GitHub Issue**로 등록한다.

## 10. PR #41 동결 검증기 무변경 확인
- PR #41 브랜치 `qa/design-lock-stage4-gate-20261231` head `0d714f9a489d42052cb57c75bc8e8c786180e5d7` (변동 없음)
  - `docs/development-plan/qa/design-lock/verify_design_lock.py` sha256 `0d2e9e1dcad5e862901580eaa09806682e84291fad74ffee330124890d58c72f` (동일)
  - `docs/development-plan/qa/design-lock/design-lock.stage4.json` sha256 `5f436ea8518f9b88e9dd8e02eab5802798e5ee9b35a7abaef8c3dca6ee6a9be8` (동일)
- `main` head `d83417018fe080222019789158ba12deed800bc1` (2026-12-30, 무변경). PR #42 브랜치 diff 에 위 파일 없음.
- 동결 검증기 회귀 실행 `gate/hold-pr41.json`: PASS 12/12, failed_checks 0 (`0d2e9e1d…`/`5f436ea8…`로 실행).

## 11. PASS / FAIL / NOT_TESTED
- **PASS**: 빌드(기존 산출물·소스 무변경) · 단위 117/117 · Stage 5 게이트 승인 기준 자체검증 20/20 · 수정 후 기본 20/20(승인 편차 111건 분리, fit 개선 3쌍) · `candidate_fit_improvement` 변이·회귀 9/9 기대대로 · 동결 PR #41 회귀 12/12 · 8뷰포트 UI 실측(스크롤 0px·가로 overflow 0·잘림 0·터치 44·중첩 0·대화 우선순위/복원·터치 관통 0) · 출석 4항목+KST · 기능 38/38 · 운영 자동 출석 4/4 · URL바/회전.
- **FAIL (의도·투명 보고)**: `--strict-baseline` = **9/20 PASS, 11/20 FAIL, 28 failed checks** — 승인된 8개 편차의 원형 diff 를 하나도 분리하지 않은 비교 결과(기본 모드에서는 분리 PASS). 그 외 실패 0.
- **NOT_TESTED**: 실기기(Android/iOS), FPS/메모리/성능 수치, 스크린리더 실기기 낭독, 주관적 시각 검수(기계 대조만).
- 병합·`main` 변경·배포 없음. P1/P2 결함은 PR #42에 혼합하지 않고 별도 Issue 로 등록.
