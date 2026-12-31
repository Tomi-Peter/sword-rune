# Stage 5 승인 디자인 구현·자체 검증 증거 (소스 `d97ccdfa`)

- 브랜치 `feature/ui-stage5-remaining-menus-20261231` (base `feature/ui-stage4-char-job-skill-20261231`), 새 Draft PR (병합·배포 없음, Production Freeze 유지)
- 승인 전체 `468b2222…` + 증분 `c89592b9…` / frozen base `f5d1efda9aa8ef81768e4fbe29cbdea17dc4a929` (PR #40) / 독립 검증기 기준 PR #41 `0d714f9a489d42052cb57c75bc8e8c786180e5d7`
- 소스 커밋 `d97ccdfa351a6281b8ad5524e6e2a42ae26f08af` → 패키지 `phase1/qa/stage5-d97ccdfa/` (`STAGE5_PACKAGE_MANIFEST.json`)

## 검증 결과 (자체 검증 — 독립 QA 아님)
| 영역 | 결과 | 근거 파일 |
|---|---|---|
| 빌드 | PASS | `final-tsc.log`(0 errors) · `final-build1/2.log`(경고 0) · dist 179파일 SHA 동일(`final-distA/B.sha`) |
| 단위 테스트 | PASS | `final-vitest.log` 7파일 **117/117** |
| Stage 5 확장 게이트 — 승인 기준 자체검증 | PASS (exit 0) | `gate/baseline.json` — 20/20 쌍, failed_checks 0 |
| Stage 5 확장 게이트 — 수정 전(f5d1efda) | FAIL (exit 1) | `gate/prefix-merged.json` — 20/20 쌍 FAIL, failed_checks 191 |
| Stage 5 확장 게이트 — 수정 후(기본, 편차 분리) | PASS (exit 0) | `gate/fixed-gate.json` — 20/20 쌍, failed_checks 0, FUNCTIONAL_PRESERVATION_DEVIATION(PENDING) 117건 별도 기록 |
| Stage 5 확장 게이트 — 수정 후(--strict-baseline 원형) | FAIL (exit 1) | `gate/fixed-strict.json` — 9/20 쌍 FAIL, failed_checks 39 (= 위 편차의 원형 diff) |
| 동결 PR #41 검증기 무수정 회귀 | PASS (exit 0) | `gate/pr41-stage4-regression.json` — 12/12 쌍, failed_checks 0, verifier sha `0d2e9e1dcad5e862901580eaa09806682e84291fad74ffee330124890d58c72f`, lock sha `5f436ea8518f9b88e9dd8e02eab5802798e5ee9b35a7abaef8c3dca6ee6a9be8` |
| 변이 시험(승인 원본 변조) | PASS | `mutation/mutation-summary.json` — 26/26 전부 FAIL(exit 1) 검출 |
| 기능 조작(5메뉴) | PASS | `functional/functional-stage5.json` — 37/37 체크, 콘솔 오류 0, webglcontextlost 0 |
| 운영 경로 자동 출석 | PASS | `functional/prod-auto-attendance.json` — 4/4 (운영 경로 1일1회 자동 열림·같은 날 재열림 없음·헤더 수동 진입) |
| 성능/FPS·실기기 | NOT_TESTED | headless Chromium 모바일 에뮬레이션만 |

## 변이 시험 (Stage 5 검증기가 실제로 잡는지)
승인 기준 원본(`468b2222 + c89592b9`, ref-c895)을 1건씩 변조한 후보를 Stage 5 확장 검증기 **기본(deviation-aware) 모드**로 실행. 모두 FAIL(exit 1)로 검출됐다(비-첫 요소 변이·Stage 1~4 크롬 변이 포함).

| 변이 ID | 화면·뷰포트 | 변이 종류 | 판정 | 잡힌 체크 |
|---|---|---|---|---|
| `CH-M1-tag-2nd-removed` | challenge [390, 844] | non-first element removal (tag[1]) | FAIL (exit 1) | counts_match_baseline, structure_matches_baseline |
| `CH-M2-empty-footer-added` | challenge [390, 844] | element added (empty <footer>) | FAIL (exit 1) | geometry_within_tolerance, structure_matches_baseline |
| `CH-M3-3rd-card-color` | challenge [390, 844] | non-first color/border change | FAIL (exit 1) | computed_styles_match_baseline |
| `CH-M4-body-gap-geometry` | challenge [390, 844] | geometry (grid row height via gap change) | FAIL (exit 1) | geometry_within_tolerance |
| `CH-M5-header-label-text` | challenge [390, 844] | fixed label text change | FAIL (exit 1) | fixed_labels_match |
| `PT-M1-stats-2nd-removed` | party [390, 844] | non-first element removal (card[1] stats) | FAIL (exit 1) | counts_match_baseline, geometry_within_tolerance, structure_matches_baseline |
| `PT-M2-ai-label-text` | party [390, 844] | fixed label text change | FAIL (exit 1) | fixed_labels_match |
| `PT-M3-person-3rd-color` | party [390, 844] | non-first color change | FAIL (exit 1) | computed_styles_match_baseline |
| `PT-M4-list-gap-overflow` | party [390, 844] | geometry + scroll | FAIL (exit 1) | geometry_within_tolerance |
| `QU-M1-card4-reward-removed` | quest [390, 844] | non-first element removal (card[3] reward) | FAIL (exit 1) | list_item_templates_match |
| `QU-M2-tab-label-text` | quest [390, 844] | fixed label text change (tabs) | FAIL (exit 1) | fixed_labels_match, tabs_match_baseline |
| `QU-M3-foot-label-text` | quest [390, 844] | fixed label text change (footer) | FAIL (exit 1) | fixed_labels_match, footer_buttons_match |
| `QU-M4-card4-border-color` | quest [390, 844] | non-first color change (paired all-card role) | FAIL (exit 1) | computed_styles_match_baseline |
| `QU-M5-tab2-height-geometry` | quest [390, 844] | geometry (tab[1] height) | FAIL (exit 1) | geometry_within_tolerance, tabs_match_baseline, touch_targets_44_and_hit |
| `AT-M1-cell3-removed` | attendance [390, 844] | non-first element removal (cell[2]) | FAIL (exit 1) | counts_match_baseline, geometry_within_tolerance, rendered_assets_match_baseline, structure_matches_baseline |
| `AT-M2-rule-label-text` | attendance [390, 844] | fixed label text change | FAIL (exit 1) | fixed_labels_match |
| `AT-M3-cell2-color` | attendance [390, 844] | non-first color change | FAIL (exit 1) | computed_styles_match_baseline |
| `AT-M4-rule-margin-geometry` | attendance [390, 844] | geometry (rule y / pop height) | FAIL (exit 1) | geometry_within_tolerance |
| `ST-M1-row2-strong-removed` | settings [390, 844] | non-first element removal (row[1] strong) | FAIL (exit 1) | geometry_within_tolerance, structure_matches_baseline |
| `ST-M2-group-label-text` | settings [390, 844] | fixed label text change | FAIL (exit 1) | fixed_labels_match |
| `ST-M3-row2-strong-color` | settings [390, 844] | non-first color change | FAIL (exit 1) | computed_styles_match_baseline |
| `ST-M4-link2-height-geometry` | settings [390, 844] | geometry (non-first link[1] height) | FAIL (exit 1) | geometry_within_tolerance |
| `ST-M5-extra-link-added` | settings [390, 844] | element/count added (4th link) | FAIL (exit 1) | computed_styles_match_baseline, counts_match_baseline, geometry_within_tolerance, structure_matches_baseline |
| `XM-M1-xpbar-height-20` | quest [390, 844] | Stage 1~4 chrome mutation (XP bar height 12→20) | FAIL (exit 1) | geometry_within_tolerance |
| `XM-M2-xpfill-color` | quest [390, 844] | Stage 1~4 chrome mutation (XP fill color) | FAIL (exit 1) | computed_styles_match_baseline |
| `XM-M3-nav-btn-color` | party [390, 844] | Stage 1~4 chrome mutation (nav button color) | FAIL (exit 1) | computed_styles_match_baseline |

## 편차(사용자 확인 대기 — 승인 예외 아님)
`verify-lock/design-lock.stage5.json` `functional_preservation_deviations` 10건 참조. 요약: 도전 2버튼 카드(도전+소탕·일일+주간),
도전 카드 이미지 2개(기존 보스 아트 보존), 동료 능력치 320 2줄 접힘(실제 수치), 설정 FPS 표시 5번째 행 및 파생 이동·360 스크롤,
설정 패치 내역 현재 버전 표기. 기본 게이트는 이 선언과 정확히 일치하는 diff 만 분리하고, --strict-baseline 은 하나도 분리하지 않는다.

## 산출물
- `compare/`: 승인 `c89592b9` | 게임 후보 비교 캡처 20쌍(4뷰포트×5메뉴 baseline/candidate 40장) + `manifest.json`
- `verify-lock/`: Stage 5 확장 검증기 `verify_design_lock_stage5.py`, 잠금 `design-lock.stage5.json`, 글꼴 정렬용 PretendardVariable.woff2
- `gate/`, `mutation/`, `functional/`, 빌드/테스트 로그·dist SHA
