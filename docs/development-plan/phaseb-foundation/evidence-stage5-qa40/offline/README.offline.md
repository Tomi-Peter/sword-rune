# PR #42 Stage 5 — 오프라인 독립 QA 재현 패키지 (`sr-pr42-qa-offline`)

- 대상 저장소: `Tomi-Peter/sword-rune`, PR #42 (`feature/ui-stage5-remaining-menus-20261231`)
- 검증 기준 HEAD: **`75c3b06f50a5fe8a9c434658b8f3ff0591dc39cc`** (소스 `a879fde4a71f18486996c2c40b7ee3c1f900d50a`, `phase1/src/` 무변경)
- 실행 URL(고정 SHA): `https://raw.githack.com/Tomi-Peter/sword-rune/75c3b06f50a5fe8a9c434658b8f3ff0591dc39cc/phase1/qa/stage5-a879fde4/index.html`
- 이 패키지는 **런타임 외부 네트워크가 0건**으로 동작한다(아래 "네트워크 차단 증명" 참조).

## 1. 3줄 재현

```sh
sha256sum -c SHA256SUMS.txt          # 패키지 전체 파일 무결성 (모든 줄 OK)
CHROME=/path/to/chrome-headless-shell ./run_qa.sh
```

- `CHROME` 미지정 시 `~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell` 또는 `/usr/bin/chromium` 을 자동 탐색한다.
- 이 샌드박스처럼 Chromium 공유 라이브러리가 부족한 환경에서는
  `LD_LIBRARY_PATH=/workspace/.local/qa-libs/usr/lib/x86_64-linux-gnu` 를 함께 지정한다.
- 전체 실행 시간은 4개 모드 합계 약 17분(approved 40쌍 ≈ 6.5분, strict 40쌍 ≈ 6.5분, baseline 자체검증 ≈ 2분, PR #41 회귀 12쌍 ≈ 2분).
- 결과는 `out/offline-run-summary.json` 에 기록되고, 요약·쌍별 서명(signature)이 `expected/` 와 모두 일치하며 네트워크 가드 로그가 비어 있을 때만 `OVERALL PASS`(exit 0)가 된다.
- 일부만 돌리려면: `./run_qa.sh --skip-sums` 대신
  `python3 lib/run_offline_checks.py --modes approved --groups 3 && python3 lib/finalize_offline_run.py`

## 2. 패키지 구성

| 경로 | 내용 |
|---|---|
| `candidate/` | 고정 Stage 5 패키지 `phase1/qa/stage5-a879fde4/` **원문 그대로**(214파일, 파일 수정 0). 오프라인 실행 시에만 게이트 서버가 `index.html` 의 **외부 폰트 `<link>` 한 줄**(`cdn.jsdelivr.net` Pretendard CSS)을 번들된 같은 Pretendard v1.3.9 가변폰트(`verifier/assets/PretendardVariable.woff2`)로 응답하는 로컬 CSS 로 바꿔 서빙한다(§5 오프라인 폰트 셰임). 디스크의 `candidate/` 파일과 SHA-256 매니페스트는 원문 그대로다. |
| `baseline/` | 승인 기준 `468b2222…` + 증분 `c89592b9…` 원문 19파일(6,068,781B). 잠금 `baseline.files` 의 SHA-256·바이트 수와 일치(검증기가 실행 중 재검증). |
| `verifier/verify_design_lock_stage5.py` | 얼린 Stage 5 검증기 **무수정** (`c33a739ed84db849da24e8d7f54a1986bda479a09b9a737e548f5f8124685a05`). `verifier/assets/PretendardVariable.woff2` 은 목업 폰트 로컬 대체용(검증기 원문 동작). |
| `lock/original-design-lock.stage5.json` | 저장소의 4뷰포트 원본 잠금 **무수정** (`64ea0f9d36c81e1027c806aacbaa0dce68aab3c1636cfb7fc79d4f728812b53b`). |
| `lock/design-lock.stage5.qa40.json` | 파생 8뷰포트 잠금. **원본과의 차이는 `viewports` 배열 하나뿐**(360×740·390×720·412×915·430×932 4개 추가). 8개 승인 편차·허용오차·체크 규칙·fit 정책(mutants 포함)은 한 글자도 바꾸지 않았다. `lock/LOCK_DIFF.unified.diff` 에 전체 diff 기록. SHA-256 `565de359cc3f5661e255c91ebfd444f6f9198ae730e3d3acd941ba1e58c29931`. |
| `lock/qa40-vp1..4.json` | 위 파생 잠금을 뷰포트 2개씩 나눈 실행용 부분 잠금(각 10쌍). 원본과 마찬가지로 `viewports` 만 부분집합. |
| `pr41/` | 동결 PR #41 검증기 `verify_design_lock_stage4_frozen.py` (`0d2e9e1dcad5e862901580eaa09806682e84291fad74ffee330124890d58c72f`) + `design-lock.stage4.json` (`5f436ea8518f9b88e9dd8e02eab5802798e5ee9b35a7abaef8c3dca6ee6a9be8`) + 승인 Stage 4 패키지 `candidate-stage4-8e45aefb/`(12쌍 회귀용, 원문 그대로). |
| `expected/` | 온라인 실행(reference) 결과 원문(`qa40-approved.json`·`qa40-strict.json`·`qa40-baseline.json`·`pr41-result.json`)과 쌍별 서명 `signature-{approved,strict}.json`. |
| `lib/` | 오프라인 가드(`sitecustomize.py`·`chrome-offline`)·실행기(`run_offline_checks.py`)·병합/비교기(`finalize_offline_run.py`). |
| `run_qa.sh` | SHA256 확인 → 4모드 실행 → 병합·기대값 비교·네트워크 가드 확인. |
| `VERSIONS.txt` | 사용한 Python/Playwright/Chromium/Node/ffmpeg 버전과 핵심 파일 해시. |

## 3. 무엇을 검증하는가 (게이트 정의 — 무수정)

- 화면 5: `challenge`, `party`, `quest`, `attendance`, `settings` (지도 제외)
- 뷰포트 8: `320×568`, `360×674`, `360×740`, `390×720`, `390×844`, `412×915`, `430×932`, `844×390` → **40쌍**
- 검증기 동작: 각 쌍마다 승인 목업(`468b2222`+`c89592b9`, 로컬 Chromium 모바일 컨텍스트)과 후보 빌드(`stage5-a879fde4`, 같은 조건)를 각각 렌더해 의미 구조·기하(±허용오차)·개수·계산 스타일·렌더 자산·스크롤 정책·터치 44px·금지요소·이미지 무결성을 비교한다.
- 모드 2:
  - **approved (기본)**: 사용자 확정 8개 편차 패턴(`functional_preservation_deviations`, `APPROVED_USER_CONFIRMATION`)에 정확히 일치하는 diff 만 `deviations_observed` 로 분리하고 나머지를 검사.
  - **strict (`--strict-baseline`)**: 하나도 분리하지 않고 원형 diff 를 그대로 실패로 보고.

## 4. 기대 결과 (2027-01-01 실측, 온라인·오프라인 동일)

| 모드 | verdict | 쌍 | PASS | FAIL | failed checks |
|---|---|---:|---:|---:|---:|
| approved (확정 편차 8건만 적용, 새 예외 0) | PASS (exit 0) | 40 | **40** | 0 | **0** |
| strict (`--strict-baseline`, 편차 0 적용) | FAIL (exit 1) | 40 | **21** | **19** | **52** |
| baseline 자체검증(승인 목업 vs 자기 자신, 8뷰포트) | PASS (exit 0) | 40 | **40** | 0 | **0** |
| PR #41 동결 검증기 회귀(Stage 4 패키지, 4뷰포트×3화면) | PASS (exit 0) | 12 | **12** | 0 | **0** |

- 기존 4뷰포트(320×568·360×674·390×844·844×390) 부분집합은 종전 동결 증거와 정확히 일치: strict 9/20 PASS·11/20 FAIL·28 failed checks, approved 20/20 PASS.
- 신규 4뷰포트(360×740·390×720·412×915·430×932)는 strict 에서 각각 challenge 5체크 + settings 1체크가 FAIL 로 나오지만, 전부 이미 승인된 편차 패턴(`DEV-CH-01-two-action-cards`, `DEV-CH-01b-two-action-counts`, `DEV-CH-02-boss-art`, `DEV-ST-02-version-label`)과 동일 유형이다. approved 모드에서는 20/20 PASS, 미분류 diff 0, 새 예외 0, `candidate_fit_improvement` 거부 0, 스크롤 회귀 0.
- 쌍별 상세는 `out/qa40-approved.json`·`out/qa40-strict.json` 의 `viewport_results[*]` 와 `expected/signature-*.json` 에 있다.

## 5. 네트워크 차단 증명 (zero external network)

- Python 자식 프로세스: `PYTHONPATH=lib` → `sitecustomize.py` 가 `socket.getaddrinfo`·`socket.socket.connect`·`connect_ex` 를 감싸 **루프백(127.0.0.1/::1/localhost/AF_UNIX) 외에는 모두 거부하고 `out/network-guard.log` 에 기록**한다. 정상 실행이면 이 파일은 비어 있거나 존재하지 않는다(`finalize_offline_run.py` 가 0건을 요구).
- 브라우저 프로세스: `lib/chrome-offline` 래퍼가 `--host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"` 를 붙여 Chromium 이 127.0.0.1 외의 어떤 호스트도 해석하지 못하게 한다.
- **오프라인 폰트 셰임**: 후보 `index.html` 원문은 `cdn.jsdelivr.net` 의 Pretendard CSS(w+woff2 subset)를 참조하는데, 이것이 이 패키지의 유일한 외부 요청이다. 네트워크를 막고 그냥 돌리면 브라우저가 더 넓은 시스템 폰트로 폴백해 `party person_tag` 폭 32→36px, `attendance` y 7px 이동 같은 기하 diff 가 생겨 approved 모드가 6/10 PASS 로 떨어졌다(실측). 그래서 게이트 서버(`lib/run_offline_checks.py` 의 `GateHandler`)가 **서빙 시에만** 그 `<link>` 한 줄을 `./offline-fonts/pretendard.css` 로 바꾸고, 그 CSS 가 `verifier/assets/PretendardVariable.woff2`(검증기가 승인 목업에 쓰는 것과 같은 Pretendard v1.3.9 가변폰트)를 `font-family:'Pretendard Variable'` 로 제공한다. 나머지 파일·바이트는 전부 원문 그대로이며, 이 셰임 상태에서 40쌍 승인/엄격 판정과 쌍별 서명이 온라인 실행과 **완전히 동일**함을 확인했다. 목업 기준은 검증기 원문이 `verifier/assets/PretendardVariable.woff2` 를 `sr-gate-font.invalid` 로컬 route 로 제공하므로 외부 의존이 없다.

## 6. 의존성·환경 (VERSIONS.txt 와 함께)

- Python 3.12.16, playwright 1.65.3 (Python 패키지), Pillow 13.0.0(비교 컷 합성용, 게이트에는 불필요), Chromium `Google Chrome for Testing 131.0.6778.33` (`chrome-headless-shell`, Playwright 빌드 1255), Node v22.24.0 / npm 10.9.9(빌드·테스트 재현용, 오프라인 게이트에는 불필요), ffmpeg n9.0.2(영상 변환용).
- OS: Linux 6.12.123 (x86_64). `LD_LIBRARY_PATH=/workspace/.local/qa-libs/usr/lib/x86_64-linux-gnu` (샌드박스 Chromium 의존 libnss 등 40개).

## 7. 이 패키지에 포함되지 않은 것 / NOT_TESTED

- 실기기(Android/iOS) 터치·성능(FPS/메모리)·스크린리더 실기기 낭독·주관적 시각 검수: **NOT_TESTED**.
- 게이트 판정은 자동 대조이며 독립 QA 승인 자체가 아니다.
- `Tomi-Peter/sword-rune` 저장소에는 같은 내용의 압축 타르볼을 커밋하지 않고, 이 디렉터리의 SHA-256 매니페스트·실행 안내·결과 요약만 `docs/development-plan/phaseb-foundation/evidence-stage5-qa40/` 에 커밋했다(타르볼 경로·크기·SHA-256 은 evidence README 참조).
