# PM-QA 운영 계약 (PM-QA-OPERATING-MODE-20270101)

- **상태**: 사용자 승인(2027-01-01) 완료 · 문서 반영은 Draft PR (병합은 오너 별도 승인)
- **업무 ID**: `PM-QA-OPERATING-MODE-20270101` · 개정 `PM-HANDOVER-20270101`
- **승인 기록**: `[OWNER_APPROVED]` — `Tomi-Peter/ai-office#7` 댓글 `8281044012`, `Tomi-Peter/sword-rune#52` 댓글 `8281044521`
- **개정 승인 기록 (`PM-HANDOVER-20270101`, 2027-01-01)**: `[OWNER_APPROVED]` — `Tomi-Peter/sword-rune#52` 댓글 `8281160032`, `Tomi-Peter/ai-office#7` 댓글 `8281160598`
- **기준**: `develop` `4bdd46c08e38c8c74336da84f9035646da2897e7` (문서 기준)
- **대응 문서**: `Tomi-Peter/ai-office` `docs/QA_OPERATING_MODE_20270101.md` (같은 계약을 저장소별로 기록)

이 문서는 2027-01-01 오너가 승인한 운영 계약이다. 기존 문서(`AGENTS.md`, `docs/development-plan/README.md` 등)의 역할·승인 서술 중 이 계약과 다른 부분은 이 계약이 우선한다. 다만 기존 화면별 승인 Design Freeze, 승인 원본, 검증기, 보호 규칙은 그대로 유지한다. 이 문서 자체는 병합 전까지 저장소 기준 문서를 변경하지 않는다.

## 1. 역할

| 주체 | 역할 |
|---|---|
| 오너(Tomi) | 범위 결정, 최종 승인, `main` 병합, `gh-pages` 배포, 프로덕션 DB 변경·주요 범위 변경 승인 |
| Pickle | **실행 PM + 개발·자체 QA 책임자** — 20개 출시 로드맵의 일정·진척·의존성·우선순위·개발·자체 QA를 직접 관리하고, 승인된 범위 안에서 자동 품질 게이트 통과 후 후속 작업을 진행 |
| ChatGPT | **비필수 자문 / 위험 분석 / 선택적 독립 감사** |

- 독립 감사는 모든 작업의 필수 단계가 아니다. 신규 중대 위험 또는 명시 요청 중심으로 수행하고, 실제 검증 범위와 미검증(`NOT_TESTED`)을 구분해 기록한다.
- ChatGPT의 응답, 승인, 사용량, 브라우저 환경 부재는 개발 진행의 필수 차단 조건이 **아니다**. ChatGPT를 기다리지 않는다.
- 이 역할 구분은 `PM-HANDOVER-20270101` 개정에 따른 것이며, 상세는 §8에 기록한다.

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

- **최종 승인 게이트(오너 명시 승인 유지)**: `main` 병합, `gh-pages` 라이브 배포, 프로덕션 DB 변경, 주요 범위 변경은 오너의 명시 승인이 필요하다.
- 이미 승인된 범위 안의 후속 개발(브랜치 생성·구현·자체 QA·CI 실행·Draft PR 제출)은 반복 승인을 요구하지 않는다. Pickle이 실행 PM으로서 자동 품질 게이트와 자체 QA 통과 후 진행한다.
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
- [ ] 실행 PM으로서 착수·완료 시 해당 로드맵 순번(`01`~`18`, `9.5`, `14.5`)의 상태와 다음 작업을 GitHub에 갱신

## 7. 이 PR의 범위와 검증 상태

**추가 파일**
- `docs/development-plan/QA_OPERATING_MODE_20270101.md` (이 문서)
- `.github/pull_request_template.md` — 자체 QA 증거 체크리스트를 PR 본문에 고정하는 템플릿

**변경하지 않은 것**
- `phase1/src/` 게임 코드, `.github/workflows/*`, 브랜치 보호 ruleset, `main`·`gh-pages`, 프로덕션 DB, 기존 `HOLD`/`PASS` 판정

**확인한 사실 (2027-01-01)**
- 베이스 `develop` = `4bdd46c08e38c8c74336da84f9035646da2897e7`
- 워크플로 3개 파일 내용과 ruleset `30698793` required check(`Sword-Rune build and unit QA`)를 GitHub API로 확인
- 최초 커밋 diff는 위 2개 파일 추가뿐이며, 이후 `PM-HANDOVER-20270101` 반영 커밋은 이 문서 1파일만 수정함을 확인
- `npx tsc --noEmit` (phase1): exit 0, 오류 0 (게임 코드 무변경 확인)

**NOT_TESTED**
- 이 PR은 문서·PR 템플릿만 변경하므로 게임 동작·디자인 검증은 대상이 아니다.
- 워크플로 파일을 수정하지 않았으므로 YAML/워크플로 실행 검증은 해당 없음. PR 생성 후 `Sword-Rune QA` 자동 실행 결과만 기록한다.

## 8. PM-HANDOVER-20270101 — 실행 PM 체제 (2027-01-01 개정)

- **업무 ID**: `PM-HANDOVER-20270101`
- **승인**: `[OWNER_APPROVED]` — `Tomi-Peter/sword-rune#52` 댓글 `8281160032`, `Tomi-Peter/ai-office#7` 댓글 `8281160598` (2027-01-01)
- 이 개정으로 §1 역할표가 아래와 같이 바뀐다. 기존 디자인·범위·데이터 안전 기준, §3 심각도 규칙(P0 출시 차단 / P1 해당 기능 수정·재검증·다른 개발 계속 / P2·P3 백로그), 기존 `HOLD` 판정 소급 `PASS` 금지, §4 GitHub 단일 원본·중복 보고 금지는 그대로 유지한다.

| 주체 | 역할 (개정 후) |
|---|---|
| Pickle | **실행 PM + 개발·자체 QA 책임자**. 20개 출시 로드맵의 일정·진척·의존성·우선순위·개발·자체 QA를 직접 관리한다. 승인된 범위 안에서는 GitHub Actions 자동 품질 게이트와 자체 QA 통과 후 후속 작업을 진행한다. |
| ChatGPT | **비필수 자문 / 위험 분석 / 선택적 독립 감사**. 응답·승인·사용량·브라우저 환경을 기다리지 않는다. |
| 오너(영훈 님) | **명시적 최종 승인 유지**: 운영 병합(`main`), 라이브 배포(`gh-pages`), DB 변경, 주요 범위 변경 |

- **Pickle이 직접 관리하는 것**: 20개 출시 로드맵 항목의 순서·의존성·우선순위·진척 기록, 브랜치·구현·자체 QA·CI 실행·Draft PR 제출, 로드맵 상태 갱신(GitHub 기록).
- **오너 명시 승인이 필요한 것(변경 없음)**: `main` 병합, `gh-pages` 라이브 배포, 프로덕션 DB·스키마·권한 변경, 주요 범위 변경(항목 추가·삭제·순서 변경, 출시 범위 축소 등).
- **중복 보고 금지**: 같은 내용을 다른 채널(Supabase 보고·메시지 등)에 중복 보고하지 않는다. 승인에 대한 수신 회신은 1회만 남긴다.

## 9. 20개 출시 로드맵 실제 상태 스냅샷 (2027-01-01 21:45 KST)

기준: `develop` `ad4f9ae94a89aed11e823e09376f95c9d312c916` (PR #56 병합, 2027-01-01 21:42 KST). 항목 이름은 PR #38(`docs/release-master-roadmap-20261231`)의 「출시 준비 마스터 로드맵 v2.2」 표기를 따르며, 상태는 GitHub의 PR·CI·브랜치에서 확인한 실제 상태다. Draft PR은 병합 전까지 상태를 확정하지 않는다.

| 순번 | 작업 | 상태 (2027-01-01 21:45 KST) | 근거·비고 |
|---|---|---|---|
| 01 | 타이틀·로딩·공통 CSS | `develop` 병합 완료 | PR #42(`983e0365`, 19:17 KST)·PR #52 통합으로 `develop` 반영 |
| 02 | HUD·전투·하단 메뉴 | `develop` 병합 완료 | PR #42·PR #52 통합으로 `develop` 반영 |
| 03 | 가방·장비·분해·세트 | `develop` 병합 완료 | PR #42·PR #52 통합으로 `develop` 반영 |
| 04 | 캐릭터·직업·전직·스킬 | `develop` 병합 완료 | PR #42·PR #52 통합으로 `develop` 반영 |
| 05 | 동료·퀘스트 | `develop` 병합 완료 | PR #42·PR #52 통합 (Stage 5 잔여 5메뉴) |
| 06 | 출석·도전 | `develop` 병합 완료 | PR #42·PR #52 통합 (Stage 5 잔여 5메뉴) |
| 07 | 설정·타이틀 최종 검증 및 계정 연동·BGM/SFX 볼륨 UI 설계 | `develop` 병합 완료 | PR #42·PR #52 통합. 전투 중 현상금·던전·탑·러시·레이드 진입 시 기존 전투 정리 P1은 PR #53(`0f337193`, 20:00 KST)에서 수정·`develop` 병합. 타이틀 `모험 시작` 버튼 확대(44×240→56×264px, 16→19px)는 PR #56(`ad4f9ae9`, 21:42 KST)으로 `develop` 병합, CI `Sword-Rune QA` success |
| 08 | 전체 디자인 통합 QA | 자체 QA·CI 통과, 오너 프리뷰 테스트 완료 | PR #42·PR #52 자체 QA + `develop` CI `Sword-Rune QA` success(`983e0365`, `ad4f9ae9`). 오너 라이브 프리뷰: `qa-preview/develop-4bdd46c0` `621c8b4b` (`develop` `4bdd46c0` 플레이어블 빌드, raw.githack.com) |
| 09 | 스토리 V2·몬스터 디자인 및 경량화 확정 | 초안·최종 범위 확정 대기 | Story V2 Draft PR #37(`docs/story-v2-monsters-20261231`, 미병합) |
| 9.5 | 오디오 시스템 통합 — 기존 ART-002, 승인 BGM/SFX 및 AudioManager | 대기 — 승인 음원·사용 권리 확인 선행 | 승인된 음원/매핑 SHA 전에는 구현 착수하지 않음 |
| 10 | 인터랙티브 컷씬·튜토리얼 | `develop` 병합 완료 | PR #54(`4bdd46c0`, 20:46 KST): 솜이 튜토리얼 `SC-001`~`SC-004` + `#koSpot`·`#koSkip`·`#vignette`. CI `Sword-Rune QA` success(`4bdd46c0`) |
| 11 | 레벨별 스토리·동료 해금·몬스터 배치 | 오너 범위 결정 대기 | 예: 솜이 해금 레벨 Lv.1 vs Lv.20 |
| 12 | 자동사냥·배속 ×1/×2/×3 | **IN PROGRESS** | 로컬 브랜치 `feature/auto-hunt-speed-x1-x2-x3`에서 구현 착수(미커밋·미푸시, PR 없음) |
| 13 | 몬스터 도감 1A — 8지역·60종 | **NEXT** | 다음 착수 예정 항목 |
| 14 | 몬스터 도감 1B — 완성 보상 | `13` 이후 | 1A 등재/UI와 1B 보상/저장 분리 |
| 14.5 | 카카오 계정 연동·Supabase 서버 자동 저장 | 대기 — 인프라·승인 | `14` 이후 착수, 카카오·Supabase 인증 설정 확인 필요 |
| 15 | 성장·경제·난이도 밸런싱 및 가방 내 물약 구매·장비 단일 판매 | `14.5` 이후 | |
| 16 | 에셋·오디오 경량화·로딩·메모리·성능 최적화 | `9.5`·`15` 이후 | |
| 17 | 통합 QA·실기기·PWA·서버 보안·오디오 회귀 | `16` 이후 | |
| 18 | 최종 승인 및 정식 출시 | `BLOCKED` | 오너 명시 최종 승인 전까지 차단 |

**다음 작업**: `12` 자동사냥·배속 ×1/×2/×3 구현 완료(자체 QA + CI) → `13` 몬스터 도감 1A 착수.

## 실행 기록

### 2027-01-01 — Draft PR 제출 (Pickle)
- 베이스: `develop` `4bdd46c08e38c8c74336da84f9035646da2897e7`
- 변경: 위 2개 파일 추가 (게임 코드·워크플로·ruleset 무변경)
- 검증: `npx tsc --noEmit` exit 0 (오류 0). 게임 코드·워크플로 무변경이므로 추가 빌드·브라우저 검증은 실행하지 않음(NOT_TESTED 아님, 대상 아님). PR의 `Sword-Rune QA` 자동 실행 결과는 PR 본문에 기록.

### 2027-01-01 21:38 KST — `PM-HANDOVER-20270101` 반영 (Pickle)
- 승인 근거: `[OWNER_APPROVED] PM-HANDOVER-20270101` — `Tomi-Peter/sword-rune#52` 댓글 `8281160032`, `Tomi-Peter/ai-office#7` 댓글 `8281160598`
- 변경: 이 문서 1파일 — §1 역할표를 실행 PM 체제(§8)로 개정, §9에 20개 출시 로드맵 실제 상태 스냅샷 추가. 게임 코드·워크플로·ruleset·`main`/`gh-pages`·프로덕션 DB 무변경, 기존 `HOLD`/`PASS` 판정 무변경.
- 확인: 로드맵 상태는 GitHub PR #42·#52·#53·#54·#55·#56, CI(`Sword-Rune QA` success on `develop` `ad4f9ae9`), 브랜치 목록으로 확인. `feature/auto-hunt-speed-x1-x2-x3`는 현재 로컬 브랜치에만 있고 원격 푸시·PR 없음.
- 검증: 문서만 변경이므로 빌드·브라우저 검증은 대상 아님. PR의 `Sword-Rune QA` 자동 실행 결과는 PR 본문에 기록.
- 스냅샷 재확인(21:45 KST): 작업 중 PR #56(타이틀 `모험 시작` 버튼 확대)이 `develop`에 병합(`ad4f9ae9`, 21:42 KST)되어 `07` 상태와 기준 `develop` SHA를 실제 상태로 갱신했다.
