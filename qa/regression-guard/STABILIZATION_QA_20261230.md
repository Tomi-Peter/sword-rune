# 통합 안정화 후보 QA 결과 (2026-12-30)

- 기준: develop `18a6f2b17cc051d44caf5c52246f02cf533554d9`
- 통합 순서: PR #22 `f3a16cdfb40033942c28386d4b194ac3ea78638c` → PR #31 `04072e0e33a09732c2afac60272718e5890a5d9d` → PR #25 `51a8f7c036f81012cb4a3a4fa17abe7024e06413` (QA 인프라만)
- 로컬 통합 HEAD: `8653f1c3d9af87688fb14c1ee517a1f63b01e0b3` (병합 3건 + guard 출석 모달 dismiss 1건)
- 원격 브랜치: `integration/stabilization-20261230` (스냅샷 푸시 13분할; workflow 2파일은 GitHub 앱 workflow 권한 403으로 미반영)

## 충돌 해결
- `phase1/src/common-ui.css` 1건: PR #22 HUD 토큰 블록과 PR #31 출석 블록이 모두 파일 끝 append라 양쪽 보존.
- `phase1/src/main.ts` 자동 병합 성공. 그 외 충돌 없음.
- 통합 충돌(기능): 출석 자동 오픈이 회귀 guard field/bag fixture를 모달 뒤에 가려 99 PASS/18 FAIL → guard `start()`에서 출석 모달을 수령 없이 닫도록 QA 인프라 수정(검증 약화 아님). `QA_BUILD=1` 환경에서 재실행.

## 검증 결과
- 단위 테스트: vitest 117/117 PASS (TZ=Pacific/Kiritimati), tsc PASS. 출석/KST 00:00·세이브 호환 포함.
- 빌드: `QA_BUILD=1 BUILD_COMMIT=<HEAD> npm run build` PASS.
- guard 자체 테스트: 14/14 PASS.
- 117조합 캡처(9뷰포트×13화면): **117 PASS / 0 FAIL**, browser_errors 0, served SHA = 후보 SHA 일치.
- core-11/core-12: PR #22 실행 패키지 포함으로 해결. SHA-256 `6d602701…`, `a06c46ce…`. 운영 에셋 대체 없음(단, guard 라우팅으로 assets-b 9팩은 로컬 후보 팩 우선, 없으면 운영 바이트 — report `assets_b_substituted`에 명시, 공개 QA 렌더링 증거 아님).
- 성능(로컬, 동일 환경, 중앙값): cold 4,625ms / slow(4Mbps) 3,984ms / warm 9,493ms. 승인된 성능 예산 없음 — 기준 확정 아님, 실측 제출만.
- verify: FAIL/HOLD (승인 golden baseline 없음, 성능 예산 미승인). Golden 확정·예산 변경 승인 없음에 따른 정상 HOLD.

## Actions 52636686889 정정
- 검증 환경 구성: FAIL (PR #31 트리에 core-11/12 부재)
- 117개 화면 실제 검증: NOT_TESTED (당시 캡처 미실행)
- Golden 비교: 미실행 / 기준 승인 대기

## NOT_TESTED
- 실기기, 실제 서버(Supabase), ChatGPT 독립 QA, PWA 서비스워커(guard 컨텍스트 차단), 공개 QA URL 렌더링, Design Lock 검증기(develop 트리에 없음, main에만 존재), workflow 파일 원격 반영(403 — 웹 UI 필요), Actions 재실행.
- 병합·공개 QA·운영 배포·Phase B 미시작. Golden/성능 예산 미확정.
