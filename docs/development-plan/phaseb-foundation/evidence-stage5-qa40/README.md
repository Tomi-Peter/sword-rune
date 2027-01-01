# PR #42 Stage 5 최종 검증 보강 — 40쌍 게이트 · CI 확인 · 오프라인 QA 재현 패키지

- 저장소 `Tomi-Peter/sword-rune`, 브랜치 `feature/ui-stage5-remaining-menus-20261231` (Draft PR #42, OPEN 유지)
- 검증 기준 HEAD: **`75c3b06f50a5fe8a9c434658b8f3ff0591dc39cc`** — 이 커밋은 **문서·증거만** 추가한다. `phase1/src/` diff = 0, 기존 승인 디자인·에셋(`468b2222`, `c89592b9`)·확정 편차 8건·동결 PR #41 검증기(`0d714f9a…`)·원본 Stage 5 잠금/검증기 무수정. 병합·배포·`main`/`gh-pages` 변경 없음.
- 소스 `a879fde4a71f18486996c2c40b7ee3c1f900d50a` / 고정 패키지 `phase1/qa/stage5-a879fde4/` (214파일, 무수정) / 검증기 `verify_design_lock_stage5.py` `c33a739e…` 무수정.
- **자체 검증이며 독립 QA 승인 아님.** 실기기(Android/iOS)·FPS/메모리/성능 수치·스크린리더 실기기 낭독·주관적 시각 검수는 **NOT_TESTED**.

## 1. 40쌍(8뷰포트 × 5화면) 게이트 결과

| 모드 | verdict | exit | 쌍 | PASS | FAIL(쌍) | failed checks |
|---|---|---:|---:|---:|---:|---:|
| Strict Baseline (`--strict-baseline`, 편차 0 적용) | FAIL | 1 | 40 | **21** | **19** | **52** |
| Approved-Deviations-Applied (확정 8건만, 새 예외 0) | **PASS** | 0 | 40 | **40** | 0 | **0** |
| Baseline 자체검증(승인 목업 vs 자기 자신, 8뷰포트) | PASS | 0 | 40 | 40 | 0 | 0 |
| PR #41 동결 검증기 회귀(Stage 4 패키지 8e45aefb, 12쌍) | PASS | 0 | 12 | 12 | 0 | 0 |

- 쌍별 표·실패 체크·분리된 승인 편차 목록은 **[SUMMARY.md](./SUMMARY.md)**, 원문 JSON 은 `results/qa40-strict.json`·`results/qa40-approved.json`·`results/qa40-baseline.json`·`results/pr41-result.json`.
- 기존 4뷰포트(320×568·360×674·390×844·844×390) 부분집합은 이전 동결 증거와 **정확히 일치**: strict 9/20 PASS·11/20 FAIL·28 failed checks, approved 20/20 PASS.
- **신규 4뷰포트(360×740·390×720·412×915·430×932)**: approved **20/20 PASS**, 미분류 diff 0, 새 편차 0, fit 개선 거부 0, 스크롤 회귀 0. strict 에서는 4곳 모두 challenge 5체크 + settings 1체크가 FAIL 이지만 전부 이미 승인된 편차 패턴(`DEV-CH-01-two-action-cards`·`DEV-CH-01b-two-action-counts`·`DEV-CH-02-boss-art`·`DEV-ST-02-version-label`)의 원형 diff 로, **승인 8건 밖의 새로운 실패는 없다.** party·quest·attendance 는 신규 뷰포트 strict 에서도 diff 0.

### 잠금 파생(규칙 무변경)

- 원본 `design-lock.stage5.json`(`64ea0f9d…`)·검증기(`c33a739e…`)는 **무수정**. 실행용 파생 잠금 `locks/design-lock.stage5.qa40.json`(`565de359…`)은 `viewports` 배열에 4개 뷰포트를 추가한 것 **하나만** 다르다(`locks/LOCK_DIFF.unified.diff`, 873B). 8개 승인 편차·허용오차·체크 정의·`fit_improvement_policy`·변이 기록 변경 0. 뷰포트 2개씩 나눈 부분 잠금 `locks/qa40-vp1..4.json` 도 같은 방식(각 10쌍).
- strict/approved 두 모드 모두 같은 파생 잠금·같은 검증기·같은 고정 패키지로 실행했고, 부분 실행 4개를 병합(`merged_from`)했다.

## 2. GitHub Actions / CI

- **PR #42 HEAD `75c3b06f` 의 GitHub Actions 상태: `NOT_RUN` (실행 0건).**
- 원인: 등록된 PR 워크플로 두 개(`Sword-Rune QA` id 471470189, `Sword-Rune Regression Guard` id 472412015) 모두 `pull_request` 트리거가 `branches: [develop]` 뿐인데 PR #42 base 는 `feature/ui-stage4-char-job-skill-20261231` → 스케줄되지 않음. 둘 다 `workflow_dispatch` 가 없어 API 로 수동 dispatch 시도 → HTTP 422 `Workflow does not have 'workflow_dispatch' trigger`. 브랜치 트리의 `sword-rune-public-qa.yml` 은 workflow_dispatch 를 갖지만 기본 브랜치에 없어 Actions 미등록(API 404)이고 공개 gh-pages 신원 감사용이라 PR 빌드 검증이 아님. `gh pr checks 42` 는 외부 `Supabase Preview`(skipping) 1건뿐, head 의 check-runs 1건도 그 skipping 뿐. `actions/permissions` API 는 403 `Resource not accessible by integration`(App 토큰에 워크플로/권한 수정 권한 없음 — `.github/ci/README.md` 의 "App lacks workflows permission" 과 일치).
- 상세: `ci/ci-status.json`.
- **CI 동치 로컬 실행**(깨끗한 75c3b06f 트리 + 검증된 원본 에셋 159개, Node v22.24.0/npm 10.9.9): `ci/local-ci-summary.json`
  - 원본 에셋 복원 스크립트 no-op `OK 159 originals already present, SHA-256 verified` (exit 0)
  - `npm ci` exit 0 (79 packages)
  - `npx tsc --noEmit` exit 0, 오류 0 (`ci/local-tsc.log`)
  - `npm run build`(vite build) 2회 exit 0, dist 179파일 SHA-256 동일 (`ci/local-distA.sha`·`local-distB.sha` 동일, 파일 SHA `4fec799e…`)
  - 새 빌드의 `index.html`(14dcb5af…)·`index-BaT670i7.js` 가 고정 패키지 `phase1/qa/stage5-a879fde4/` 원문과 바이트 일치
  - `npm test`(vitest run) **7파일 117/117 PASS** (`ci/local-npm-test-fixed.log`). 단 이 샌드박스에는 `/etc/hosts` 가 없고 root 가 아니라 raw `npm test` 는 `getaddrinfo ENOTFOUND localhost` 로 exit 1(`ci/local-npm-test.log`). 저장소 코드·테스트 무수정, 기존 `/workspace/.local/localhost-fix.cjs` 로 `dns.lookup('localhost')→127.0.0.1`(OS 표준 동작)만 복원해 실행했다.
  - 동결 PR #41 검증기 회귀: `verify_design_lock.py`(`0d2e9e1d…`) + `design-lock.stage4.json`(`5f436ea8…`) 로 승인 Stage 4 패키지 `phase1/qa/stage4-8e45aefb/` 대상 **PASS 12/12, failed_checks 0** (`ci/pr41-regression-result.json`).

## 3. 고정 SHA 실행 URL · 비교 스크린샷 · 모바일 인터랙션 영상

- **고정 SHA 실행 URL** (2027-01-01 `curl` HTTP 200, `text/html`, 10804B): `https://raw.githack.com/Tomi-Peter/sword-rune/75c3b06f50a5fe8a9c434658b8f3ff0591dc39cc/phase1/qa/stage5-a879fde4/index.html` (`ci/fixed-sha-url-curl.txt`). jsdelivr/raw.githubusercontent 동일 SHA 도 200(단 `text/plain`).
- **같은 조건 비교 스크린샷**(승인 기준 `468b2222`+`c89592b9` vs 후보 `stage5-a879fde4`, 390×844 모바일 컨텍스트, 게이트가 같은 실행에서 렌더한 원본을 좌=baseline / 우=candidate 로 합성): `compare/` 30장 — `390×844`·`360×674` 전 5화면 + 신규 4뷰포트(360×740·390×720·412×915·430×932) 전 5화면. 기존 320×568·844×390 은 `evidence-stage5-a879fde4/compare/` 에 이미 있음. 합성 라벨 외 픽셀 가공 없음.
  - 예: `compare/390x844-challenge-baseline-vs-candidate.png`(승인 편차: 도전 2버튼 카드·실제 보스 아트), `compare/360x740-challenge-baseline-vs-candidate.png`, `compare/390x844-settings-baseline-vs-candidate.png`.
- **실제 모바일 뷰포트 인터랙션 영상(MP4)**: `video/stage5-qa40-mobile-390x844.mp4` — 390×844, H.264, 39.2초, **1,132,956 bytes(<10MB)**, 25fps. Playwright 모바일 컨텍스트(has_touch, is_mobile)로 후보 패키지를 실제 조작: 도전→닫기, 동료→닫기, 퀘스트 탭 전환(메인↔서브)→닫기, 출석 팝업 열기→Day 1 수령(팝업 헤더 아래 토스트 `출석 보상 수령! 골드 +500`, 헤더 겹침 0)→팝업 바깥 터치로 팝업만 닫기(퀘스트 모달 유지), 설정에서 자동사냥 토글(실제 토스트 `자동사냥 OFF · 전투 오토는 유지된다`, 헤더 아래 y=149·겹침 0), 리아 대화×설정: 대화 표시 중 설정 열면 대화 숨김(overlap 0)→설정 닫으면 같은 줄 복원→3줄 진행 후 퀘스트 `talk→hunt`. 측정 원문 `video/video-probes.json` (pageerror/console error 0건).
  - 주의: 대화 줄 넘김은 영상에서 **DOM 클릭**으로 진행했다. 아래 §4 의 발견 결함(실제 터치로 `#dlgNext` 가 눌리지 않음) 때문에 실터치로는 진행되지 않는다. 나머지 화면 전환·팝업 닫기·토스트는 실제 입력(터치/마우스)으로 수행했다.

## 4. 검증 중 발견한 신규 결함 (수정하지 않음 · 발견 기록) — **P1 후보**

**NPC 대화 「다음」 버튼이 실제 터치/클릭으로 눌리지 않는다.**
- 증거 `findings/dialogue-next-real-touch.json`, 영상 `video/stage5-qa40-mobile-390x844.mp4`(대화 장면).
- 측정(390×844, 후보 `stage5-a879fde4`): `#dialogue` 가 `#shell` 의 자식(`insideShell:true`), `#shell{pointer-events:none}`(design-common-ui.css:725) 인데 자동 허용 목록(728행 `#shell .hud,#shell .mini-map,…,#shell #interactBtn,#shell .nav,#shell > .modal`)에 `#dialogue` 가 없어 `#dialogue`·`#dlgNext` 모두 computed `pointer-events:none`. 버튼 중심(302,408,44×44)의 `elementFromPoint` = `CANVAS`, 실제 `touchscreen.tap` 후 대사 그대로(`advanced:false`, `dialogueOpen:true`), 같은 버튼 JS `.click()` 은 정상 진행(`advanced:true`).
- 승인 Stage 4 최종 패키지 `stage4-8e45aefb` 에서도 동일 결과(`pointer-events:none`, 실터치 미진행) → **Stage 5 이전부터 존재**(Stage 2 `#shell` 도입 시점 추정). 이전 QA 들이 `dlgNext.click()` JS 클릭을 사용해 미검출.
- PR #42 는 검증 전용·`phase1/src/` 무변경 지시라 고치지 않았다. 최소 수정 후보는 `#shell > #dialogue{pointer-events:auto}` 1줄(디자인 무변경) 또는 728행 목록에 `#dialogue` 추가. 별도 이슈 등록 여부는 메인 판단 대기.

## 5. 오프라인 독립 QA 재현 패키지

- 보관: `/workspace/tmp/sr-pr42-qa-offline/` (86M) · 타르볼 `/workspace/tmp/sr-pr42-qa-offline.tar.gz` — **67,678,238 bytes**, SHA-256 **`1d7b386a4df0cbd1c84c2d622570cdfd71c699791b3c1cfd03fe131b1891f1dd`** (저장소에는 용량 때문에 타르볼을 커밋하지 않고, 이 폴더에 매니페스트·도구·재조립 스크립트·결과를 커밋했다).
- 상세: **[offline/OFFLINE_PACKAGE.md](./offline/OFFLINE_PACKAGE.md)**, 매니페스트 `offline/SHA256SUMS.offline.txt`(472줄, `sha256sum -c` exit 0 확인), 도구 사본 `offline/tools/`, 동결 PR #41 파일 사본 `offline/frozen-pr41/`.
- **오프라인 실측 완료**: 네트워크 차단 상태(Python `sitecustomize.py` 가 루프백 외 DNS/connect 차단·기록 + Chromium 래퍼 `--host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"`)에서 패키지를 직접 실행 → approved 40/40 PASS, strict 21/40(19쌍 FAIL·52 failed checks), baseline 40/40, PR #41 12/12 모두 **온라인 결과와 쌍별 서명까지 완전 일치**, `network_external_attempts: []` (**외부 네트워크 시도 0건**), `OVERALL PASS`(exit 0). 결과 `results/offline-run-summary.json`.
- 오프라인 폰트 셰임: 후보 `index.html` 원문의 유일한 외부 요청인 jsdelivr Pretendard CSS 링크를 게이트 로컬 서버가 서빙 시에만 로컬 CSS(검증기가 목업에 쓰는 같은 `PretendardVariable.woff2`)로 응답한다. 후보 파일·매니페스트는 원문 그대로이며, 셰임 없이 돌리면 폰트 폴백으로 기하 diff(예: party `person_tag` 폭 32→36px)가 생겨 6/10 PASS 로 떨어짐을 실측했다(§ offline 문서).
- 재조립 스크립트 `offline/assemble_offline_qa40.sh` 로 저장소+이 폴더에서 패키지를 다시 만들면 `SHA256SUMS.txt` 472줄이 원본과 **완전 일치**(재현 확인). 타르볼을 새로 풀어 매니페스트 검증도 exit 0.
- 실행 명령: `sha256sum -c SHA256SUMS.txt && CHROME=/path/to/chrome-headless-shell ./run_qa.sh` (전체 약 17분, `CHROME` 미지정 시 Playwright Chromium 자동 탐색).

## 6. P1 #43 · P2 #44 수정 계획 (PR #42 와 분리)

- **P1 #43** 계획: [Issue #43 코멘트](https://github.com/Tomi-Peter/sword-rune/issues/43#issuecomment-8271163756) · 로컬 `/.local/sr-pr42-plans/issue-43-p1-fix-plan.md`.
  - 계측으로 원인 확정(`findings/p1-43-evict-instrumentation.json`): 3홉 `forest→desert→snow` 에서 `travelTo('snow')` 가 부르는 `evictCharFrames('foe-slime-b')` 시점에 같은 레거시 키 `foe-slime-b` 를 공유하는 다른 몬스터 POI 5개(`dungeonSlime`·`canyonSlime`·`ruinsSlime`·`plateauSlime`·`trenchJelly`)가 `foe-slime-b-idle` 을 재생 중(`playing:true`, `charKey:'foe-slime-b'`). `evictCharFrames` 가 `${key}-*` 텍스처를 **먼저 제거**하고 `anims.remove` 를 하면 Phaser `AnimationState.globalRemove→setCurrentFrame→setSizeToFrame→Frame.realWidth(null.sourceSize)` 예외. 이어 `evictFarWorldRegions` 의 `pp.sprite.texture.key` 가 `reading 'key'` 로 연쇄 실패. 부수: `loadRegionEnemies(regionId)` 가 `regionAtY(this.save.y).id`(persist 이전이라 직전 지역)로 축출.
  - 수정 설계: (A) 키 단위 생존 사용자 검사 후 사용 중이면 축출 보류, (B) `evictCharFrames` 에서 anims.remove 를 텍스처 제거보다 먼저·재생자 stop, (C) `evictFarEnemyTextures(regionId)`/`evictFarWorldRegions(regionId)` 로 기준 지역 정리, (D) `texture?.key` 방어. 테스트 8항목·위험·롤백 포함.
- **P2 #44** 계획: [Issue #44 코멘트](https://github.com/Tomi-Peter/sword-rune/issues/44#issuecomment-8271163985) · 로컬 `/.local/sr-pr42-plans/issue-44-p2-fix-plan.md`.
  - `main.ts:6155` 한 줄의 `3마리` 를 `` `${HUNT_GOAL}마리` `` 로(같은 파일 27행에서 이미 import, 30 밸런스·`data.ts:444` 무변경), 테스트·롤백 포함.
- 두 계획 모두 코드는 PR #42 에 섞지 않았고 `phase1/src/` diff 0.

## 7. PASS / FAIL / NOT_TESTED

- **PASS**: 40쌍 approved(40/40 PASS, failed_checks 0) · baseline 자체검증 40/40 · PR #41 동결 회귀 12/12 · 원본 4뷰포트 부분집합의 이전 동결 증거 재현 일치 · tsc 0오류 · vite build 2회 dist SHA 동일 · 새 빌드가 고정 패키지와 바이트 일치 · vitest 117/117(로컬 shim 전제) · 오프라인 재현 4모드 전체 일치·외부 네트워크 0건 · 고정 SHA URL HTTP 200 · 타르볼/패키지/증거 SHA256SUMS `sha256sum -c` exit 0 · 패키지 재조립 완전 일치.
- **FAIL (투명 보고)**: strict 40쌍 = 21/40 PASS, 19/40 FAIL, 52 failed checks — 승인 8편차의 원형 diff 를 하나도 분리하지 않은 결과(approved 모드에서 전부 승인 편차로 분리되어 PASS). 신규 뷰포트에서 승인 8건 밖의 실패·새 예외는 0.
- **미수정 발견(P1 후보)**: §4 대화 「다음」 버튼 실터치 불가(Stage 5 이전부터, `phase1/src/` 무변경 지시로 미수정).
- **NOT_RUN**: GitHub Actions(원인 확정, §2) — 대신 CI 동치 로컬 실행으로 대체.
- **NOT_TESTED**: 실기기(Android/iOS) 터치·성능(FPS/메모리)·스크린리더 실기기 낭독·주관적 시각 검수.
- 비변경 확인: `main` `d8341701…`·`gh-pages`·PR #41 `0d714f9a…`·`Tomi-Peter/ai-office` 무변경, 병합·배포 없음. `phase1/src/` diff 0.

## 8. 파일 목록

| 경로 | 내용 |
|---|---|
| `SUMMARY.md` | 40쌍 표·모드별 합계·신규 뷰포트 상세 |
| `results/qa40-{approved,strict,baseline}.json` | 40쌍 병합 원문(검증기 report) |
| `results/pr41-result.json` | PR #41 동결 회귀 12쌍 원문 |
| `results/signature-{approved,strict}.json` | 쌍별 실패 체크·승인 편차 ID·fit accepted 서명 |
| `results/offline-run-summary.json` | 오프라인 실행 요약(4모드 기대값 일치, 외부 시도 0) |
| `locks/design-lock.stage5.qa40.json`, `locks/qa40-vp1..4.json`, `locks/LOCK_DIFF.unified.diff` | 파생 8뷰포트 잠금·부분 잠금·원본 대비 diff |
| `compare/*.png` (30장) | baseline vs candidate 같은 조건 좌우 비교 |
| `video/stage5-qa40-mobile-390x844.mp4`, `video/video-probes.json` | 모바일 인터랙션 영상·측정 |
| `ci/ci-status.json`, `ci/local-ci-summary.json`, `ci/local-*.log`, `ci/local-distA/B.sha`, `ci/pr41-regression-result.json`, `ci/fixed-sha-url-curl.txt` | CI 원인·로컬 동치 실행 로그 |
| `offline/OFFLINE_PACKAGE.md`, `offline/SHA256SUMS.offline.txt`, `offline/assemble_offline_qa40.sh`, `offline/tools/*`, `offline/frozen-pr41/*`, `offline/README.offline.md`, `offline/VERSIONS.offline.txt` | 오프라인 패키지 안내·매니페스트·재조립 스크립트·도구 |
| `findings/dialogue-next-real-touch.json`, `findings/p1-43-evict-instrumentation.json` | 검증 중 발견·P1 계측 근거 |
| `SHA256SUMS.txt` | 이 폴더의 모든 파일(자기 자신 제외) SHA-256. `sha256sum -c SHA256SUMS.txt` 로 검증 |
