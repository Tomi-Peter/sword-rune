# Stage 5 HOLD 통합 수정 패키지 — 소스 `a879fde4` (PR #42 · 최종 확정 2026-12-31 23:59 KST)

직전 패키지 `phase1/qa/stage5-d97ccdfa/`(HOLD 판정)를 이어받아 **PR #42 HOLD 지시**로 수정한 빌드이며, 사용자 최종 확정(2026-12-31 23:59 KST)으로 승인 편차 8건만 유지 확정했다. 빌드 산출물(index.html·assets)은 성립 커밋 `bdd0f56e3f4ce55700640f65d90db093f267d2b8` 이후 **무변경**이고, 이 문서·매니페스트만 갱신했다.
고정 실행 URL: `https://raw.githack.com/Tomi-Peter/sword-rune/<커밋 SHA>/phase1/qa/stage5-a879fde4/index.html`

- 소스 커밋 **`a879fde4a71f18486996c2c40b7ee3c1f900d50a`** (부모 `dee4ff550df57ddbbd393318d9d6a27986204c73` 위 1커밋, 브랜치 `feature/ui-stage5-remaining-menus-20261231`, fast-forward). 최종 증거 커밋은 문서·증거·잠금만 변경하며 `phase1/src/` diff vs `0c383ffc…` = 0 파일.
- 변경 파일 2(소스): `phase1/src/main.ts`, `phase1/src/design-common-ui.css` (`phase1/index.html` 무변경)
- 빌드: `tsc --noEmit` 0 errors · `vite build` 경고 0 · 같은 소스 2회 빌드 dist 179파일 SHA-256 동일 · `vitest run` 117/117 PASS
- 무변경: 게임 로직·밸런스·세이브·기존 에셋·Stage 1~4·지도(mapModal)·index.html·main/gh-pages·PR #32~#41·동결 PR #41 검증기·AGENTS/QA/ROADMAP. 병합·배포 없음(Production Freeze 유지).

## 이번 수정 요약 (HOLD 지시 1~7)
1. **미세 스크롤 0px**: 도전(320×568 해금 상태 2px→0), 동료(320×568 2px·360×674 9px·844×390 6px→0), 설정(FPS 행 제거 후 320×568 3px→0).
   콘텐츠가 실제로 넘치는 목록만 내부 스크롤 허용: 퀘스트 `.quest-list`(전 뷰포트), 출석 `.pop-body`(844×390 전용 25px, 승인 기준과 동일),
   설정 `.body`(844×390 전용 17px, 승인 기준과 동일 — 110/93). 가로 overflow 0.
2. **팝업·토스트 중첩**: `#dialogue` z-index 30→6 + 메뉴 모달/팝업 열림 시 NPC 대화 지연(suspend)·닫힘 시 같은 줄 복원(대사·onDone 보존).
   출석 팝업 오버레이 터치 관통 제거(오버레이가 바깥 탭을 받아 팝업만 닫음). 토스트는 모달 헤더 아래(modal-top+54px) 또는 팝업 헤더 아래(--toast-top).
3. **설정**: 사용자 노출 `FPS 표시` 행·`#fpsToggle` 제거 유지(승인 4행 레이아웃). 내부 성능 측정(`fpsMeter`·`save.showFps`·`applyQuality`) 보존. 패치 내역 현재 버전 표기(`span.settings-ver`) 유지.
4. **도전**: 시련의 탑 도전/소탕 · 현상금 일일/주간 2버튼 카드, 실제 보스 아트(`boss-abyss`, `boss-forest-ent`) 유지.
5. **동료**: 320px 실제 능력치 2줄 표기 유지 — 잘림 0 · 겹침 0 확인.
6. **출석**: Day 1~7 선택/잠금 안내/중복 보상 방지/KST 00:00 초기화 재검증.
7. **오디오**: Stage 9.5 이전 오디오 엔진 선행 구현 없음, 오디오 브랜치 병합 없음.

## 사용자 확정 편차 8건 (2026-12-31 23:59 KST)
1. 도전 카드 2버튼 및 기존 실제 보스 아트
2. 320×568 동료 능력치 2줄 표시
3. 설정 패치 내역 현재 버전 표시
4. 도전 문구 줄높이 미세 조정
5. 동료 목록 행 높이 자동 분배
6. 설정 그룹 간격 미세 조정
7. 844×390 설정 17px, 출석 25px 내부 스크롤 허용
8. FPS 표시 사용자 메뉴 제거 유지

이 8개만 유지 확정이며 `design-lock.stage5.json` `approved_deviations`(8건)·`functional_preservation_deviations` 9건 `status: APPROVED_USER_CONFIRMATION` 으로 개별 기록했다. 범위 외 디자인 변경·에셋 재제작 없음.

## 최종 검증 (자체 검증 — 독립 QA 아님)
- Stage 5 게이트 승인 기준 자체검증: **PASS 20/20** (failed_checks 0)
- Stage 5 게이트 수정 후 기본(승인 편차 분리): **PASS 20/20** (failed_checks 0, 승인 편차 111건 분리, `candidate_fit_improvement` 3쌍 accepted 0px)
- Stage 5 게이트 `--strict-baseline` 원형: **FAIL (exit 1) — 9/20 PASS, 11/20 FAIL, 28 failed checks**
- `candidate_fit_improvement` 변이·회귀 시험: **9/9 기대대로** — PASS 3(0px 대조 2·1px 경계 1), FAIL 6(>1px 2·hidden/clip 마스킹 2·기준 대비 스크롤 회귀 2)
- 동결 PR #41 회귀(무수정): **PASS 12/12** (`verify_design_lock.py` `0d2e9e1d…` / `design-lock.stage4.json` `5f436ea8…`)
- 8뷰포트(`320×568·360×674·360×740·390×720·390×844·412×915·430×932·844×390`): 스크롤 0px(확정 편차 7의 내부 스크롤만), 가로 overflow 0, 잘림 0, 터치 44px↑, 중첩 0, 콘솔 오류 0
- 실기기(Android/iOS) · FPS/메모리/성능 수치 · 스크린리더 실기기 낭독 · 주관적 시각 검수: **NOT_TESTED**

증거: `docs/development-plan/phaseb-foundation/evidence-stage5-a879fde4/` (`README.md`, `approved-deviations.json`, `final-qa-summary.json`, `mutation-fit/`, `gate/`).

## 구성 (214개 파일 + 문서)
| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 172 | `phase1/dist/assets/` 원문 (vite 해시 산출물) |
| `assets-b/` | 35 | dist 산출물 + 직전 패키지와 동일 blob 재사용 |
| `README.md`, `STAGE5_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |
