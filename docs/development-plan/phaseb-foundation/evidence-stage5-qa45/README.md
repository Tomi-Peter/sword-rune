# PR #42 Stage 5 — QA_HOLD 보강 증거 (`evidence-stage5-qa45`)

- 저장소 `Tomi-Peter/sword-rune`, 브랜치 `feature/ui-stage5-remaining-menus-20261231` (Draft PR #42, OPEN 유지)
- 부모 HEAD: **`c206900edea9a78fe47fbe702f1f8d08e925b5bd`** — 이 커밋은 `docs/development-plan/phaseb-foundation/evidence-stage5-qa45/**`만 추가한다. **`phase1/src/` diff 0**, 원본 `design-lock.stage5.json`(`64ea0f9d…`)·검증기(`c33a739e…`)·확정 편차 8건·PR #41 동결 검증기·고정 패키지 `phase1/qa/stage5-a879fde4/` 무수정. 병합·배포·`main`/`gh-pages` 변경 없음.
- 대응 요청: ChatGPT `[QA_HOLD]` (PR #42 코멘트 8271372655, 2027-01-01 02:43) — 누락 `360×730` 보강 45쌍, 동일 fixture `360×674↔360×730` 전환 검증, `#dlgNext` P1 별도 이슈·최소 수정 계획.
- **자체 검증이며 독립 QA 승인 아님.** 실기기(Android/iOS)·성능·스크린리더·주관적 시각 검수는 NOT_TESTED.

## 폴더 구성

| 경로 | 내용 |
|---|---|
| `SUMMARY.md` | 45쌍 결과표·전환 테스트 결과·TR-01/TR-02/TR-NOTE-01·#dlgNext 요약 (핵심 문서) |
| `locks/design-lock.stage5.qa45.json` | 실행 파생 잠금. 원본에서 **`viewports` 배열만** 9개(`320×568, 360×674, 360×730, 360×740, 390×720, 390×844, 412×915, 430×932, 844×390`)로 확장. SHA-256 `13214e6ab484098fa48c0067781d3004e8ac5e400143b341edebbf746d874a85` |
| `locks/qa45-vp360x730.json` | 신규 `360×730` 5쌍 실행용 부분 잠금(`viewports` 1개) |
| `locks/LOCK_DIFF.unified.diff` | 원본 `design-lock.stage5.json` 대비 unified diff (477B, `viewports`만) |
| `locks/LOCK_DIFF_vs_qa40.unified.diff` | QA40 잠금 대비 unified diff (`360×730` 4줄 삽입만) |
| `locks/qa40-vp1-recheck-lock.json` | QA40 `vp1`(320×568·360×674) Strict 재현 검증에 쓴 QA40 부분 잠금(원문 동일, `bd85f9f0…`) |
| `results/qa45-strict.json` | **Strict Baseline 45쌍** — `24/45 PASS, 21/45 FAIL, 58 failed checks` (exit 1) |
| `results/qa45-approved.json` | **Approved-Deviations-Applied 45쌍** — `45/45 PASS, 0 failed checks` (exit 0), 승인 편차 관측 156건(목록 밖 0) |
| `results/qa45-baseline.json` | **Baseline 자체검증 45쌍** — `45/45 PASS` (exit 0) |
| `results/strict-vp5-360x730.json` · `approved-vp5-360x730.json` · `baseline-vp5-360x730.json` | 신규 `360×730` 5쌍 부분 결과 원문 + 각 `.log` 없음(로그는 실행 환경 로컬, 결과 JSON에 종료/요약 포함) |
| `results/repro-check-vp1-strict.json` | QA40 `vp1` Strict를 동일 검증기·동일 잠금으로 재실행한 결과(기존 QA40 저장 결과와 `viewport_results`·`failed_checks` 정준 JSON SHA-256 `970ba8bf…` 완전 일치) |
| `results/reuse-verification.json` | QA40 40쌍 재사용 전 입력 동일성 검증(잠금·검증기·패키지 212/212·기준 목업 19/19·QA40 증거 76파일 HEAD 일치·vp1 재현 일치) |
| `compare/360x730-<screen>-baseline-vs-candidate.png` | `360×730` 5화면 같은 조건 비교 캡처(좌=승인 기준 `468b2222+c89592b9`, 우=후보 `stage5-a879fde4`; 게이트 동일 실행 렌더 원본 합성, 라벨 외 픽셀 가공 없음) |
| `transition/360x674-to-360x730-transition-<screen>.png` | 5화면 전환 3단 패널(360×674 before / 360×730 / 360×674 restored) |
| `transition/shots/` | 전환 단계별 원본 캡처 15장 + 실패 재현 캡처 4장(`attendance-...overlay-shrunk.png`, `attendance-...after-nav-tap.png`, `challenge-...toast-overlap-towerBtn.png` 등) |
| `transition/transition-results.json` | 단일 라이브 Playwright 세션 전환 실측 원문(스크롤·overflow·oob·clipped·44px 타깃·hit-test·겹침·토스트 45 probe·스크린샷 경로) |
| `transition/transition-summary.json` | 전환 결과 체크 집계·발견 TR-01/TR-02/TR-NOTE-01 |
| `transition/attendance-resize-touch.json` | TR-01 전용 실터치 재현(리사이즈 전/후/복귀, 대조군 포함) |
| `findings/dialogue-next-p1-repro.json` | `#dlgNext` 실터치 재현(Stage5 390×844·360×730, Stage4 390×844) |
| `findings/dialogue-next-p1-source-evidence.txt` | `design-common-ui.css:725/727-728/1254`, `main.ts:6098/6121` 발췌·해시 |
| `findings/dialogue-next-real-touch-qa40-reference.json` · `dialogue-390x844-qa40.png` | QA40에서 최초 발견한 원문·캡처 참조본 |

## 검증 방법 요약

- **45쌍 게이트**: 검증기 `verify_design_lock_stage5.py`(`c33a739e…`) 무수정, 고정 패키지 `phase1/qa/stage5-a879fde4/`(매니페스트 212파일 SHA-256 일치)를 `/qa/index.html` 경로로 로컬 서빙, 기준 목업은 `468b2222`+`c89592b9` 19파일(SHA 일치).
  - 신규 `360×730` 5쌍은 `locks/qa45-vp360x730.json`으로 Strict(`--strict-baseline`)·Approved·Baseline 3회 직접 실행.
  - 기존 QA40 40쌍은 `results/reuse-verification.json`으로 입력 동일성을 확인하고, QA40 `vp1` Strict 재실행 결과가 기존 저장 결과와 정규화 기준 완전 일치함을 확인한 뒤 병합(`merged_sources`).
- **전환 테스트**: 단일 브라우저 컨텍스트·단일 페이지(새로고침 없음)에서 후보 패키지 로드 → 각 화면 `screens[s].candidate_setup` fixture 적용 → 모달/팝업 연 상태에서 viewport만 `360×674 → 360×730 → 360×674`로 변경 → 3단계 모두 측정·캡처.
- **`#dlgNext` 재현**: 모바일 컨텍스트(`is_mobile`, `has_touch`)에서 `__game.scene.interact(ria)`로 대화 열고 `#dlgNext` 중심 실터치(`touchscreen.tap`) vs JS `.click()` 비교. Stage 5 후보와 Stage 4 승인 패키지 양쪽 실행.

## 해시 검증

```bash
cd docs/development-plan/phaseb-foundation/evidence-stage5-qa45
sha256sum -c SHA256SUMS.txt
```

## 알려진 한계 · NOT_TESTED

- 실기기(Android/iOS) 실제 터치·주소창 전환 미검증(헤드리스 Chromium 모바일 에뮬레이션 결과).
- FPS/메모리/성능 수치, 스크린리더 실기기 낭독, 주관적 시각 검수 NOT_TESTED.
- GitHub Actions 원격 실행 없음(변경 없음, 기존 `NOT_RUN` 유지).
- 전환 테스트에서 발견한 **TR-01(출석 팝업 리사이즈 회귀)·TR-02(도전 토스트-버튼 겹침)**는 `phase1/src/` 무변경 원칙에 따라 **수정하지 않고 그대로 보고**한다(SUMMARY §2.2). 독립 QA·수정 여부 판단 필요.
