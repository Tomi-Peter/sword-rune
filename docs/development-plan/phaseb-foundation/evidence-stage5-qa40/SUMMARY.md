# PR #42 Stage 5 — 40쌍(8뷰포트 × 5화면) 게이트 결과 요약

- 소스 `a879fde4a71f18486996c2c40b7ee3c1f900d50a` · 패키지 `phase1/qa/stage5-a879fde4/` (무수정, 214파일)
- 기준 HEAD `75c3b06f50a5fe8a9c434658b8f3ff0591dc39cc`
- 검증기 `verify_design_lock_stage5.py` `c33a739e…` **무수정**, 원본 4뷰포트 잠금 `design-lock.stage5.json` `64ea0f9d…` **무수정**. 실행에는 `viewports` 배열만 8개로 확장한 파생 잠금 `locks/design-lock.stage5.qa40.json` (`565de359…`)을 사용(다른 조항·허용오차·편차 8건·fit 정책 변경 0, `locks/LOCK_DIFF.unified.diff`).

## 1. 모드별 합계

| 모드 | verdict | exit | 쌍 | PASS | FAIL(쌍) | failed checks | 근거 |
|---|---|---:|---:|---:|---:|---:|---|
| Strict Baseline (`--strict-baseline`, 편차 0 적용) | **FAIL** | 1 | 40 | **21** | **19** | **52** | `results/qa40-strict.json` |
| Approved-Deviations-Applied (확정 편차 8건만, 새 예외 0) | **PASS** | 0 | 40 | **40** | **0** | **0** | `results/qa40-approved.json` |
| Baseline 자체검증(승인 목업 vs 자기 자신, 8뷰포트) | **PASS** | 0 | 40 | **40** | **0** | **0** | `results/qa40-baseline.json` |
| PR #41 동결 검증기 회귀(Stage 4, 4뷰포트×3화면) | **PASS** | 0 | 12 | **12** | 0 | **0** | `results/pr41-result.json` |

- 기존 4뷰포트(320×568·360×674·390×844·844×390) 부분집합 재현: strict **9/20 PASS, 11/20 FAIL, 28 failed checks**, approved **20/20 PASS** — 이전 동결 증거(`evidence-stage5-a879fde4/gate/hold-strict2.json`·`hold-gate2.json`)와 정확히 일치한다.
- 신규 4뷰포트(360×740·390×720·412×915·430×932): approved 모드 **20/20 PASS**, 미분류 diff 0, 새 편차 0. strict 모드에서는 4뷰포트 모두 동일하게 challenge 5체크(`structure`·`geometry`·`counts`·`computed_styles`·`rendered_assets`)와 settings 1체크(`structure`)가 FAIL인데, 이는 이미 승인된 편차 패턴(`DEV-CH-01-two-action-cards`·`DEV-CH-01b-two-action-counts`·`DEV-CH-02-boss-art`·`DEV-ST-02-version-label`)이 원형 그대로 드러난 것이며 신규 실패 유형은 0건이다. party·quest·attendance 는 신규 4뷰포트에서 strict 에서도 diff 0(PASS).

### 1.1 신규 4뷰포트 strict 실패 체크 구성

| 뷰포트 | challenge | party | quest | attendance | settings | 합계 |
|---|---|---|---|---|---|---:|
| 360×740 | 5 FAIL: structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | PASS | PASS | 1 FAIL: structure_matches_baseline | 6 |
| 390×720 | 5 FAIL: structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | PASS | PASS | 1 FAIL: structure_matches_baseline | 6 |
| 412×915 | 5 FAIL: structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | PASS | PASS | 1 FAIL: structure_matches_baseline | 6 |
| 430×932 | 5 FAIL: structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | PASS | PASS | 1 FAIL: structure_matches_baseline | 6 |

## 2. 40쌍 쌍별 결과

| # | 뷰포트 | 화면 | Strict | strict failed checks | Approved | 분리된 승인 편차(고유 ID) | fit 개선 |
|---:|---|---|---|---|---:|---|---|
| 1 | 320×568 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | 20건: DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-01c-two-action-grid-width, DEV-CH-02-boss-art, HOLD-CH-01-challenge-320-lineheight | - |
| 2 | 320×568 | party | **FAIL** | geometry_within_tolerance | PASS | 7건: DEV-PT-01-stats-wrap-320, HOLD-PT-02-party-fit | - |
| 3 | 320×568 | quest | PASS | 0 | PASS | 0건: - | - |
| 4 | 320×568 | attendance | PASS | 0 | PASS | 0건: - | - |
| 5 | 320×568 | settings | **FAIL** | structure_matches_baseline, geometry_within_tolerance | PASS | 9건: DEV-ST-02-version-label, HOLD-ST-03-settings-320-fit | accepted 0px |
| 6 | 360×674 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | 8건: DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | - |
| 7 | 360×674 | party | **FAIL** | geometry_within_tolerance | PASS | 26건: HOLD-PT-02-party-fit | accepted 0px |
| 8 | 360×674 | quest | PASS | 0 | PASS | 0건: - | - |
| 9 | 360×674 | attendance | PASS | 0 | PASS | 0건: - | - |
| 10 | 360×674 | settings | **FAIL** | structure_matches_baseline | PASS | 1건: DEV-ST-02-version-label | - |
| 11 | 360×740 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | 8건: DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | - |
| 12 | 360×740 | party | PASS | 0 | PASS | 0건: - | - |
| 13 | 360×740 | quest | PASS | 0 | PASS | 0건: - | - |
| 14 | 360×740 | attendance | PASS | 0 | PASS | 0건: - | - |
| 15 | 360×740 | settings | **FAIL** | structure_matches_baseline | PASS | 1건: DEV-ST-02-version-label | - |
| 16 | 390×720 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | 8건: DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | - |
| 17 | 390×720 | party | PASS | 0 | PASS | 0건: - | - |
| 18 | 390×720 | quest | PASS | 0 | PASS | 0건: - | - |
| 19 | 390×720 | attendance | PASS | 0 | PASS | 0건: - | - |
| 20 | 390×720 | settings | **FAIL** | structure_matches_baseline | PASS | 1건: DEV-ST-02-version-label | - |
| 21 | 390×844 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | 8건: DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | - |
| 22 | 390×844 | party | PASS | 0 | PASS | 0건: - | - |
| 23 | 390×844 | quest | PASS | 0 | PASS | 0건: - | - |
| 24 | 390×844 | attendance | PASS | 0 | PASS | 0건: - | - |
| 25 | 390×844 | settings | **FAIL** | structure_matches_baseline | PASS | 1건: DEV-ST-02-version-label | - |
| 26 | 412×915 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | 8건: DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | - |
| 27 | 412×915 | party | PASS | 0 | PASS | 0건: - | - |
| 28 | 412×915 | quest | PASS | 0 | PASS | 0건: - | - |
| 29 | 412×915 | attendance | PASS | 0 | PASS | 0건: - | - |
| 30 | 412×915 | settings | **FAIL** | structure_matches_baseline | PASS | 1건: DEV-ST-02-version-label | - |
| 31 | 430×932 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | 8건: DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-02-boss-art | - |
| 32 | 430×932 | party | PASS | 0 | PASS | 0건: - | - |
| 33 | 430×932 | quest | PASS | 0 | PASS | 0건: - | - |
| 34 | 430×932 | attendance | PASS | 0 | PASS | 0건: - | - |
| 35 | 430×932 | settings | **FAIL** | structure_matches_baseline | PASS | 1건: DEV-ST-02-version-label | - |
| 36 | 844×390 | challenge | **FAIL** | structure_matches_baseline, geometry_within_tolerance, counts_match_baseline, computed_styles_match_baseline, rendered_assets_match_baseline | PASS | 12건: DEV-CH-01-two-action-cards, DEV-CH-01b-two-action-counts, DEV-CH-01c-two-action-grid-width, DEV-CH-02-boss-art | - |
| 37 | 844×390 | party | **FAIL** | geometry_within_tolerance | PASS | 18건: HOLD-PT-02-party-fit | accepted 0px |
| 38 | 844×390 | quest | PASS | 0 | PASS | 0건: - | - |
| 39 | 844×390 | attendance | PASS | 0 | PASS | 0건: - | - |
| 40 | 844×390 | settings | **FAIL** | structure_matches_baseline | PASS | 1건: DEV-ST-02-version-label | - |

Approved 모드에서 분리된 승인 편차 관측 합계: **147건** — `DEV-CH-01-two-action-cards` 16, `DEV-CH-01b-two-action-counts` 32, `DEV-CH-01c-two-action-grid-width` 8, `DEV-CH-02-boss-art` 16, `DEV-PT-01-stats-wrap-320` 6, `DEV-ST-02-version-label` 8, `HOLD-CH-01-challenge-320-lineheight` 8, `HOLD-PT-02-party-fit` 45, `HOLD-ST-03-settings-320-fit` 8 (모두 `APPROVED_USER_CONFIRMATION`, 목록에 없는 ID 0).

## 3. Strict 실패 체크 집계(원형 diff)

| 체크 | 실패 쌍 수 |
|---|---:|
| structure_matches_baseline | 16 |
| geometry_within_tolerance | 12 |
| computed_styles_match_baseline | 8 |
| counts_match_baseline | 8 |
| rendered_assets_match_baseline | 8 |

쌍별 원형 diff 상세(selector·anchor·수치·스타일 값)는 `results/qa40-strict.json` 의 `viewport_results[*]` (`structural_diffs`·`geometry_diffs`·`count_diffs`·`style_diffs`·`asset_usage_diffs`·`failure_summary`)에 전부 들어 있다. 승인 모드의 분리 내역은 `results/qa40-approved.json` 의 `deviations_observed` 에 있다.

