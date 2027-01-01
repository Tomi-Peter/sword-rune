# 오프라인 독립 QA 재현 패키지 (PR #42 Stage 5 · 40쌍)

이 폴더의 안내와 `SHA256SUMS.offline.txt`, `tools/`, `frozen-pr41/` 만으로 누구나 같은 검증을 **외부 네트워크 0건**으로 재현할 수 있다.
용량 때문에 압축 타르볼 자체는 git에 넣지 않고 작업 환경 경로에 보관했다. 아래 해시로 동일성 확인이 가능하다.

## 1. 보관 위치 · 크기 · 해시

| 항목 | 값 |
|---|---|
| 디렉터리 | `/workspace/tmp/sr-pr42-qa-offline/` (86M, 472파일 + 실행 산출물 `out/`) |
| 타르볼 | `/workspace/tmp/sr-pr42-qa-offline.tar.gz` |
| 타르볼 크기 | **67,678,238 bytes** (약 64.6 MiB) |
| 타르볼 SHA-256 | **`1d7b386a4df0cbd1c84c2d622570cdfd71c699791b3c1cfd03fe131b1891f1dd`** |
| 패키지 파일 매니페스트 | `SHA256SUMS.offline.txt` (472줄, `sha256sum -c` exit 0 확인) |
| 재현 빌드 스크립트 | `assemble_offline_qa40.sh` — 저장소 `75c3b06f` 트리 + 이 폴더로 같은 패키지를 재조립. 실측 재조립 결과 `SHA256SUMS.txt` 472줄이 원본 패키지와 **라인 단위 완전 일치**(`diff` 0줄). |

타르볼 검증 재현:

```sh
sha256sum /workspace/tmp/sr-pr42-qa-offline.tar.gz     # 위 값과 일치
mkdir -p /tmp/qa-offline && tar -xzf /workspace/tmp/sr-pr42-qa-offline.tar.gz -C /tmp/qa-offline
cd /tmp/qa-offline/sr-pr42-qa-offline && sha256sum -c SHA256SUMS.txt --quiet && echo OK
CHROME=/path/to/chrome-headless-shell ./run_qa.sh
```

## 2. 패키지 내용

- `candidate/` — `phase1/qa/stage5-a879fde4/` 원문 214파일(디스크 바이트 = 저장소 원문, SHA 매니페스트에 포함).
- `baseline/` — 승인 기준 `468b2222…` + 증분 `c89592b9…` 19파일(6,068,781B), 잠금의 SHA-256·바이트 수와 일치(검증기가 실행 중 재검증).
- `verifier/verify_design_lock_stage5.py` — 무수정 (`c33a739ed84db849da24e8d7f54a1986bda479a09b9a737e548f5f8124685a05`) + `verifier/assets/PretendardVariable.woff2`.
- `lock/original-design-lock.stage5.json` — 원본 4뷰포트 잠금 무수정 (`64ea0f9d…`).
- `lock/design-lock.stage5.qa40.json` — 파생 8뷰포트 잠금 (`565de359…`). 원본과의 차이는 `viewports` 배열 4개 추가뿐(`LOCK_DIFF.unified.diff`). 편차 8건·허용오차·체크·fit 정책·변이 기록 변경 0.
- `lock/qa40-vp1..4.json` — 뷰포트 2개씩 나눈 실행용 부분 잠금(각 10쌍).
- `pr41/` — 동결 PR #41 검증기 (`0d2e9e1dcad5e862901580eaa09806682e84291fad74ffee330124890d58c72f`) + `design-lock.stage4.json` (`5f436ea8518f9b88e9dd8e02eab5802798e5ee9b35a7abaef8c3dca6ee6a9be8`) + 승인 Stage 4 패키지 `candidate-stage4-8e45aefb/`.
- `expected/` — 레퍼런스(온라인) 결과 원문과 쌍별 서명 `signature-{approved,strict}.json`.
- `lib/` — `sitecustomize.py`(Python 네트워크 가드) · `chrome-offline`(Chromium DNS 차단 래퍼) · `run_offline_checks.py` · `finalize_offline_run.py` · `README.txt`.
- `run_qa.sh`, `README.md`, `VERSIONS.txt`, `SHA256SUMS.txt`.

## 3. 오프라인 실행 실측 결과 (2027-01-01, 패키지에서 직접 실행)

`out/offline-run-summary.json` == `results/offline-run-summary.json`:

| 모드 | verdict | 쌍 | PASS | FAIL(쌍) | failed checks | 기대값 일치(쌍별 서명 포함) |
|---|---|---:|---:|---:|---:|---|
| approved (확정 편차 8건만) | PASS | 40 | 40 | 0 | 0 | ✅ |
| strict (`--strict-baseline`) | FAIL | 40 | 21 | 19 | 52 | ✅ |
| baseline 자체검증 | PASS | 40 | 40 | 0 | 0 | ✅ |
| PR #41 동결 회귀(Stage 4) | PASS | 12 | 12 | 0 | 0 | ✅ |

- `network_external_attempts: []` — Python 네트워크 가드가 차단·기록한 외부 DNS/connect 시도 **0건**(`out/network-guard.log` 파일 자체가 생성되지 않음).
- Chromium은 `lib/chrome-offline` 래퍼의 `--host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"` 로 실행되어 127.0.0.1 외 호스트를 해석하지 못한다.
- `finalize_offline_run.py` 가 `OVERALL PASS`(exit 0)를 출력했다.

## 4. 오프라인 폰트 셰임(필수 디테일)

후보 `index.html` 원문은 유일한 외부 요청으로 `cdn.jsdelivr.net/.../pretendardvariable-dynamic-subset.min.css` 를 참조한다.
네트워크를 막고 셰임 없이 그대로 돌리면 Chromium 이 그 폰트를 못 받아 넓은 시스템 폰트로 폴백하고, `320×568 party` 의 `person_tag` 폭 32→36px · `attendance` y 7px 이동 같은 기하 diff 가 생겨 approved vp1 이 10쌍 중 6쌍만 PASS(4 failed checks)로 떨어졌다(실측 기록).

그래서 오프라인 패키지의 게이트 로컬 서버(`lib/run_offline_checks.py` 의 `GateHandler`)는 **서빙 시에만** `index.html` 의 그 `<link>` 한 줄을 `./offline-fonts/pretendard.css` 로 치환해 응답하고, 그 CSS 는 검증기가 승인 목업에 제공하는 것과 같은 `verifier/assets/PretendardVariable.woff2`(Pretendard v1.3.9 가변폰트)를 `font-family:'Pretendard Variable'` 로 공급한다.
- 디스크의 `candidate/` 파일은 원문 그대로이며 SHA-256 매니페스트도 원문 해시다.
- 이 셰임 상태에서 40쌍 approved/strict 판정과 쌍별 서명이 **온라인 실행과 완전히 동일**했다.
- 승인 목업 기준은 검증기 원문이 `verifier/assets/PretendardVariable.woff2` 를 `sr-gate-font.invalid` 로컬 route 로 제공하므로 원래부터 외부 의존이 없다.

## 5. 의존성

`VERSIONS.txt` 참조 — Python 3.12.16, playwright 1.65.3(Python), Chromium `Google Chrome for Testing 131.0.6778.33`(chrome-headless-shell), Node v22.24.0/npm 10.9.9(빌드 재현용, 오프라인 게이트 불필요), ffmpeg n9.0.2(영상 변환용). 샌드박스에서는 `LD_LIBRARY_PATH=/workspace/.local/qa-libs/usr/lib/x86_64-linux-gnu` 를 함께 지정했다.

## 6. 이 패키지·증거의 범위

- 자동 대조 결과이며 독립 QA 승인 자체가 아니다. 실기기·성능(FPS/메모리)·스크린리더 실기기·주관적 시각 검수는 **NOT_TESTED**.
- PR #42 브랜치에는 `phase1/src/` 변경 0, 병합·배포·`main`/`gh-pages` 변경 없음.
