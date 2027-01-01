# PM-QA 운영 계약 (PM-QA-OPERATING-MODE-20270101)

- **상태**: 사용자 승인(2027-01-01) 완료 · 문서 반영은 Draft PR (병합은 오너 별도 승인)
- **업무 ID**: `PM-QA-OPERATING-MODE-20270101`
- **승인 기록**: `[OWNER_APPROVED]` — `Tomi-Peter/ai-office#7` 댓글 `8281044012`, `Tomi-Peter/sword-rune#52` 댓글 `8281044521`
- **기준**: `develop` `4bdd46c08e38c8c74336da84f9035646da2897e7` (문서 기준)
- **대응 문서**: `Tomi-Peter/ai-office` `docs/QA_OPERATING_MODE_20270101.md` (같은 계약을 저장소별로 기록)

이 문서는 2027-01-01 오너가 승인한 운영 계약이다. 기존 문서(`AGENTS.md`, `docs/development-plan/README.md` 등)의 역할·승인 서술 중 이 계약과 다른 부분은 이 계약이 우선한다. 다만 기존 화면별 승인 Design Freeze, 승인 원본, 검증기, 보호 규칙은 그대로 유지한다. 이 문서 자체는 병합 전까지 저장소 기준 문서를 변경하지 않는다.

## 1. 역할

| 주체 | 역할 |
|---|---|
| 오너(Tomi) | 범위 결정, 최종 승인, `main` 병합, `gh-pages` 배포, 프로덕션 DB 변경 승인 |
| ChatGPT | PM 및 **선택적 위험 기반 독립 QA** |
| Pickle | 개발 및 **자체 QA 책임자** |

- 독립 QA는 모든 작업의 필수 단계가 아니다. 신규 중대 위험 또는 명시 요청 중심으로 수행하고, 실제 검증 범위와 미검증(`NOT_TESTED`)을 구분해 기록한다.
- ChatGPT의 QA 응답, 사용량, 브라우저 환경 부재는 개발 진행의 필수 차단 조건이 **아니다**.

## 2. 기본 품질 게이트

1. **GitHub Actions 자동 품질 게이트** (아래 §5의 현재 워크플로)
2. **Pickle 자체 QA**: `npx tsc --noEmit`, `npx vitest run`, 결정론적 2회 빌드 SHA-256 비교, headless Chromium 실제 터치 검증

자체 QA는 아래 체크리스트와 PR 본문에 증거를 남긴다. 실제로 실행하지 않은 항목을 PASS로 쓰지 않는다.

## 3. 심각도 규칙

| 심각도 | 정의 | 처리 |
|---|---|---|
| **P0** | 실행 불가 / 데이터 손실 | **출시 차단(release blocker)**. 즉시 수정·재검증 전에는 릴리스하지 않는다. |
| **P1** | 핵심 기능 오류 | 해당 기능을 수정하고 재검증한다. **다른 개발은 계속 진행**한다. |
| **P2** | 개선 항목 | 개선 목록(backlog)에 기록 |
| **P3** | 경미한 개선 항목 | 개선 목록(backlog)에 기록 |

- 기존 `HOLD` 판정은 소급해 `PASS`로 바꾸지 않는다. 과거 판정·기록·실제 배포 상태를 소급 변경하지 않는다.
- 이 PR은 어떤 기존 `HOLD`/`PASS` 기록도 수정하지 않는다.

## 4. 승인·보고 규칙

- **최종 승인 게이트**: `main` 병합, `gh-pages` 배포, 프로덕션 DB 변경은 오너의 명시 승인이 필요하다.
- 이미 승인된 범위 안의 후속 개발(브랜치 생성·구현·자체 QA·CI 실행·Draft PR 제출)은 반복 승인을 요구하지 않는다.
- **GitHub가 단일 원본(Single Source of Truth)**이다. 업무 상태·지시·결과·QA 판정은 GitHub Issue/PR/댓글에 기록하고, 같은 내용을 다른 곳(Supabase 보고·메시지 등)에 중복 보고하지 않는다. 레거시 기록은 역사 기록으로 보존한다.
- 게이트 결과 요약은 "실제 검증 PASS / 미검증(`NOT_TESTED`) / 실패"를 구분해 기록한다. 독립 QA 미실시는 개발 차단 사유가 아니지만 `NOT_TESTED`로 남긴다.

## 5. 현재 자동 게이트 매핑 (기준 `develop` `4bdd46c`)

| 워크플로 파일 | 이름 / Job | 트리거 | 실행 내용 | 필요 여부 |
|---|---|---|---|---|
| `.github/workflows/sword-rune-qa.yml` | `Sword-Rune QA` / `Sword-Rune build and unit QA` | PR→`develop`, push→`develop`·`ci/qa-gate-stage2` | `npm ci` → `npm test` → `npm run build` (timeout 15분) | **필수** — ruleset `Sword-Rune Develop QA Gate`(`30698793`)의 required status check |
| `.github/workflows/sword-rune-regression-guard.yml` | `Sword-Rune Regression Guard` / `Sword-Rune mobile regression gate` | PR→`develop` | 117개 모바일 조합 캡처 및 golden·성능 예산 대조 (timeout 35분) | 비필수(장시간). ruleset required check에 미포함. 결과는 기록하며 HOLD/FAIL을 PASS로 재라벨하지 않음 |
| `.github/workflows/sword-rune-public-qa.yml` | `Sword-Rune Public QA Identity and Rendering` | `workflow_dispatch` 수동 | 배포된 공개 QA identity·렌더링 read-only 감사 | 수동 감사 |

현재 저장소 ruleset(2027-01-01 확인):

- `30698230` **Sword-Rune Branch Safety** — active: default branch·`develop`·`gh-pages` 삭제/비강제 푸시 금지
- `30698793` **Sword-Rune Develop QA Gate** — active: `develop` 대상 PR 필수 + required status check `Sword-Rune build and unit QA` (strict)
- `30698300` **Sword-Rune Production Freeze** — disabled (2026-12-28 23:35부터 의도된 상태, 이 PR에서 변경하지 않음)

`Regression Guard`를 필수 check로 승격할지 여부는 오너 결정 사항이며 이 PR에서 변경하지 않는다.

## 6. Pickle 자체 QA 체크리스트

- [ ] 베이스·후보의 전체 커밋 SHA와 변경 파일 목록
- [ ] `npx tsc --noEmit` — exit code와 오류 수
- [ ] `npx vitest run` — 전체/통과/실패 테스트 수
- [ ] 2회 연속 빌드 후 dist 파일 SHA-256 비교 — 다른 파일이 있으면 파일명과 원인 기록. (PR #52 보고 기준, 기존 `titlePreload` 플러그인 때문에 `index.html`의 preload 링크 순서가 비결정적으로 달라질 수 있다고 기록됨. 차이가 있으면 "전체 동일"로 단정하지 않는다.)
- [ ] headless Chromium 실제 터치: `touchscreen.tap` 등 실제 입력 사용, 대상 컨트롤을 JS `.click()`으로 대체하지 않음. viewport·터치 영역 44 CSS px·콘솔 오류 0·4xx 0·상태 전후 수치 기록
- [ ] 디자인 변경이 있으면 기존 승인 Design Freeze·검증기 대조 (기존 단계 규칙 유지)
- [ ] PASS / FAIL / NOT_TESTED 구분, 미검증 항목과 이유 명시, 증거 경로 또는 링크
- [ ] PR 본문에 요약·변경 파일·자체 QA 증거·미검증·HOLD 변경 없음·병합/배포 승인 필요 여부 기재 (`.github/pull_request_template.md` 참고)

## 7. 이 PR의 범위와 검증 상태

**추가 파일**
- `docs/development-plan/QA_OPERATING_MODE_20270101.md` (이 문서)
- `.github/pull_request_template.md` — 자체 QA 증거 체크리스트를 PR 본문에 고정하는 템플릿

**변경하지 않은 것**
- `phase1/src/` 게임 코드, `.github/workflows/*`, 브랜치 보호 ruleset, `main`·`gh-pages`, 프로덕션 DB, 기존 `HOLD`/`PASS` 판정

**확인한 사실 (2027-01-01)**
- 베이스 `develop` = `4bdd46c08e38c8c74336da84f9035646da2897e7`
- 워크플로 3개 파일 내용과 ruleset `30698793` required check(`Sword-Rune build and unit QA`)를 GitHub API로 확인
- diff는 위 2개 파일 추가뿐임을 확인
- `npx tsc --noEmit` (phase1): exit 0, 오류 0 (게임 코드 무변경 확인)

**NOT_TESTED**
- 이 PR은 문서·PR 템플릿만 변경하므로 게임 동작·디자인 검증은 대상이 아니다.
- 워크플로 파일을 수정하지 않았으므로 YAML/워크플로 실행 검증은 해당 없음. PR 생성 후 `Sword-Rune QA` 자동 실행 결과만 기록한다.

## 실행 기록

### 2027-01-01 — Draft PR 제출 (Pickle)
- 베이스: `develop` `4bdd46c08e38c8c74336da84f9035646da2897e7`
- 변경: 위 2개 파일 추가 (게임 코드·워크플로·ruleset 무변경)
- 검증: `npx tsc --noEmit` exit 0 (오류 0). 게임 코드·워크플로 무변경이므로 추가 빌드·브라우저 검증은 실행하지 않음(NOT_TESTED 아님, 대상 아님). PR의 `Sword-Rune QA` 자동 실행 결과는 PR 본문에 기록.
