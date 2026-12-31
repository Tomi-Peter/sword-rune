# Stage 5 HOLD 통합 수정 자체 검증 증거 (소스 `a879fde4`)

- 브랜치 `feature/ui-stage5-remaining-menus-20261231` (base `feature/ui-stage4-char-job-skill-20261231`), PR #42 fast-forward, 병합·배포 없음(Production Freeze 유지, Stage 5 HOLD 유지)
- 직전 HOLD HEAD `dee4ff550df57ddbbd393318d9d6a27986204c73` → 소스 `a879fde4a71f18486996c2c40b7ee3c1f900d50a` → 패키지 `phase1/qa/stage5-a879fde4/`
- 승인 기준 `468b2222…` + 증분 `c89592b9…` / 독립 검증기 기준 PR #41 `0d714f9a…` (`0d2e9e1d…`/`5f436ea8…`, 무수정)

## 1. 판정 요약 (자체 검증 — 독립 QA 아님)
| 영역 | 결과 | 근거 |
|---|---|---|
| 빌드 | PASS | `build/hold-tsc.log`(0 errors) · `build/hold-build1/2.log`(경고 0) · `build/hold-distA/B.sha` 179파일 SHA 동일 |
| 단위 테스트 | PASS | `build/hold-vitest.log` 7파일 117/117 |
| Stage 5 게이트 — 승인 기준 자체검증 | PASS (exit 0) | `gate/hold-baseline.json` 20/20, failed_checks 0, verifier `5e08ad4d…` lock `aec2647d…` |
| Stage 5 게이트 — 수정 후(기본, 편차 분리) | PASS (exit 0) | `gate/hold-gate2.json` 20/20, failed_checks 0, 편차(PENDING_USER_CONFIRMATION) 111건 분리 |
| Stage 5 게이트 — `--strict-baseline` 원형 비교 | FAIL (exit 1) | `gate/hold-strict2.json` 9/20 쌍 FAIL, 28 failed checks (편차 원형 그대로 노출) |
| 동결 PR #41 회귀(무수정) | PASS (exit 0) · 12/12 | `gate/hold-pr41.json` verifier `0d2e9e1dcad5e862…` lock `5f436ea8518f9b88…` failed_checks 0 |
| 8뷰포트 UI 실측(스크롤·잘림·터치·중첩·대화·출석·터치관통) | PASS | `functional/verify-after.json`, `gate/hold-overlap-summary.json`, `gate/hold-scroll-delta-table.json` |
| URL바 확장/축소·회전 | PASS(주의 항목 분리) | `functional/dynamic-after.json` |
| 기능·세이브·보상(5메뉴) | PASS 38/38 | `functional/hold-functional-stage5.json` 콘솔 오류 0, webglcontextlost 0 |
| 운영 경로 자동 출석(1일 1회) | PASS 4/4 | `functional/hold-prod-auto-attendance.json` |
| 실기기·FPS/메모리·스크린리더 | NOT_TESTED | headless Chromium 모바일 에뮬레이션만 |

## 2. 8뷰포트 스크롤 이동량 (px, before → after) — `gate/hold-scroll-delta-table.json`
- `320×568 · 360×674 · 360×740 · 390×720 · 390×844 · 412×915 · 430×932 · 844×390`
- 도전: {'modal.body': 2} → {'modal.body': 0} (320) … 전 뷰포트 body 0px
- 동료: 320 2→0 · 360×674 9→0 · 844×390 6→0 (전 뷰포트 0px)
- 설정: 320 47→0 · 360×674 31→0 · 844×390 61→17 (844×390 17px 은 콘텐츠 110 vs 93 실제 넘침 — 승인 기준과 동일, 내부 스크롤만 허용)
- 퀘스트: body 0px, `.quest-list` 만 내부 스크롤(콘텐츠 10장/2장 실제 넘침). main 320×568 47px·844×390 178px 는 카드 2장(106px×2)이 실제로 넘치는 양.
- 출석: 팝업 `.pop-body` 844×390 25px 만 내부 스크롤(승인 기준과 동일 254/229), 나머지 뷰포트 0px.

## 3. 팝업·토스트 중첩 테스트 — `gate/hold-overlap-summary.json`
- 토스트 3종(퀘스트 보상 / 집중 대상 / 자동사냥 안내) × 4메뉴(도전·동료·퀘스트·설정) × 8뷰포트 = 96회: 제목·출석·닫기 헤더 겹침 **0** (before: 72/72 에서 제목 겹침 3200~4240px², 출석 겹침 460~1470px²).
- 팝업(동료 강화 확인 · 출석 수령 토스트) 헤더 겹침: 16회 중 **0**.
- 리아 NPC 대화 × 설정 메뉴(재현): before 8/8 뷰포트에서 겹침 43,393~51,614px² (대화 z=30 > 모달 z=7) → after 8/8 대화 숨김·겹침 0, 모달 닫으면 같은 줄 복원, 진행(onDone: quest talk→hunt) 1회만 실행.
- 터치 관통: 팝업 열린 상태에서 배경 nav 좌표 클릭 → 설정 모달 열림 0건(팝업 카드 밖이면 팝업만 닫힘, 카드 안이면 무동작).

## 4. 출석 재검증 (모든 8뷰포트 동일)
- Day 1 수령: 골드 +500 · 정수 +20 · 체력 물약 ×3, 영수증/카운트다운/수령 버튼 소멸.
- 중복 방지: `claimAttendanceReward()` 재호출 false, Day 1 재클릭 "이미 받은 보상입니다."
- 잠금 안내: Day 5·Day 7 "아직 받을 수 없습니다."
- Day 7: Day 6 상태에서 Day 7 수령 → 골드 +8,000 · 정수 +250 · 상급 체력 물약 ×5, 카운트다운.
- KST 초기화: 어제 수령(day3) → 오늘 next=4 / 오늘 수령 → 0 / Day7 어제 수령 → 새 주기 1 / Day7 오늘 → 0.

## 5. 동적 뷰포트 — `functional/dynamic-after.json`
- URL바 표시 상당(높이 −56px) 7개 세로 뷰포트: 360×674·360×740·390×720·390×844·412×915·430×932 모두 0px.
  320×568→320×512 는 초소형 화면에서 콘텐츠가 실제로 넘침(도전 38 · 설정 56 · 출석 pop-body 15, 내부 스크롤; 동료 0).
- 회전: 390×844→844×390→복귀 0px(설정 17·출석 pop-body 25 는 실제 넘침 동일). 412×915→915×412: 출석 3px→0 보정(높이 391+ 가로 규칙), 복귀 0. 360×740→740×360(높이 360, 기준 844×390 보다 30px 낮은 초소형 가로): 도전 48·동료 4·설정 47·출석 55 는 터치 44px 컨트롤이 실제로 넘치는 양.

## 6. `evictCharFrames → Frame.realWidth null` 조사 (엔진 무변경) — `evict/`
- 증상: `TypeError: Cannot read properties of null (reading 'sourceSize')` (Phaser `Frame.realWidth` getter) / `(reading 'realWidth')` — 같은 뿌리: 제거된 텍스처의 Frame(null)을 애니메이션·렌더가 참조.
- 경로: `travelTo → loadRegionEnemies → evictFarEnemyTextures → evictCharFrames`(anims.remove → AnimationState.globalRemove/setCurrentFrame → Frame null) 및 `loadWorldRegion → evictFarWorldRegions`(`pp.sprite.texture.key` / `d.texture.key` of null).
- 재현(결정적): 지역 순회 이동 3홉째(예: forest→desert→snow)에서 `travelTo('snow')` 가 예외로 중단, 이후 이동도 연쇄 실패. 간격 120ms/800ms/1500ms/4000ms 모두 동일 — 타이밍 경합이 아니라 eviction 상태 로직 문제.
- 재현 안 됨: 1홉(snow), 2홉(forest→snow), 도전 탭 엔드게임 전투 5버튼(러시·탑·레이드·현상금), 세이브 직접 주입 토글 6회(라이브 루프), `loadRegionEnemies` 임의 연속 호출, 진입+이웃 프리페치 10초.
- **수정 전 기준선 f5d1efda(`serve-prefix`)에서 동일 재현(3 errors)** → Stage 5 이전부터 존재하던 엔진 결함이며 이번 UI 변경과 무관.
- 영향 범위: 필드(Phaser 씬) 지역 이동/이웃 프리페치 경로 한정. Stage 5 메뉴 DOM·출석 팝업·세이브는 영향 없음(예외는 `loadRegionEnemies` 안에서 발생, `persist` 이전). 복구: 새로고침(세이브는 직전 지역 유지). 엔진 코드는 지시대로 수정하지 않음.

## 7. Stage 5 잠금·검증기 변경(공개)
- FPS 표시 행 제거로 DEV-ST-01/01b/01c/01d(5행 편차) 삭제, `HOLD-CH-01-challenge-320-lineheight`, `HOLD-PT-02-party-fit`, `HOLD-ST-03-settings-320-fit` 추가 — 모두 `PENDING_USER_CONFIRMATION`(승인 예외 아님), `--strict-baseline` 에서 원형 FAIL 로 노출.
- 검증기 `verify_design_lock_stage5.py` 에 `candidate_fit_improvement` 규칙 추가: 승인 기준이 스크롤로 넘치던 화면을 후보가 더 적은 스크롤(0px)로 맞추고 후보에 1px 초과 overflow 가 없을 때만 fit 개선으로 인정·기록(허용오차 완화 아님; strict 에서도 geometry/style 차이는 그대로 FAIL).
- 변이 시험은 이번 라운드 지시 범위 밖이라 재실행하지 않았음(HOLD 지시의 필수 QA 목록 기준).
