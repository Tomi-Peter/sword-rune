# Sword & Rune — 개발 운영 허브

이 폴더는 Tomi(사용자), Muse(개발), ChatGPT(QA 및 수정 요구사항 관리)가 공유하는 중앙 커뮤니케이션 통로다. 기준 브랜치는 main이다. 게임 배포 브랜치 gh-pages는 문서 작성만을 이유로 변경하지 않는다.

## 역할
- Tomi: 방향, 우선순위, 범위 변경 및 디자인·통합·운영 배포의 단계별 명시 승인.
- Muse: 승인 디자인의 코드 구현, 소스/아키텍처 분석, 단위·통합·회귀 테스트, 구현 결과 보고 및 Tomi의 별도 승인 후 배포. 신규 목업·에셋·디자인 재해석 금지.
- ChatGPT: UX/UI 디자인, 독창적 목업·그래픽 에셋·규격 등록, 독립 실제 플레이 QA, 이슈 재현, 수정 요구사항·우선순위·완료 기준 작성 및 회귀 검증. 소스 코드는 별도 승인 없이 직접 변경하지 않는다.
- 두 에이전트는 동일 이슈를 동시에 구현하지 않는다. 이슈마다 owner, phase, status, 근거와 관련 커밋을 기록한다.

## 읽는 순서
1. [AGENTS.md](../../AGENTS.md) — 공통 작업 규칙
2. [MASTER_PROMPT.md](MASTER_PROMPT.md) — 전체 게임 기획과 개발 요구사항
3. [ROADMAP.md](ROADMAP.md) — 개발 단계와 완료 게이트
4. [PROGRESS.md](PROGRESS.md) — 현재 진행 상태 및 인계
5. [BACKLOG.md](BACKLOG.md) — 구현·수정 요구사항의 단일 현황
6. [QA.md](QA.md) — 현재 이슈 인덱스 및 QA 상세 보고서/테스트 링크. 과거 근거는 [qa/reports/](qa/reports/)에서 확인.
7. [MOBILE_UI_UX_REFERENCE.md](MOBILE_UI_UX_REFERENCE.md) — UI/UX 작업 및 모바일 검증의 공통 디자인·측정 규격. 작업 관련 상세 QA 보고서도 반드시 읽는다.

8. [모바일 UI/UX 분야별 레퍼런스 인덱스](MOBILE_UI_UX_REFERENCE.md) 및 [REFERENCE_MEASUREMENTS.md](REFERENCE_MEASUREMENTS.md) — 해당 작업 전 6개 분야별 문서 중 소유 범위의 문서를 읽고, 사용자 확정 측정값을 유지. 기존 지도 레퍼런스도 그대로 사용.

9. [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — 공통 시각·아트·UI 토큰 및 화면별 레퍼런스 통일 기준. 디자인 작업은 먼저 이 문서와 고정 측정값을 확인한다.

10. [UI_METRICS_STANDARD.md](UI_METRICS_STANDARD.md) 및 [ui-metrics.json](ui-metrics.json) — 모든 메뉴의 폰트·박스·버튼·간격·터치 규격 실측/공통 토큰 계약. JSON에 제안된 값은 사용자 승인 전 런타임 기준이 아니다.

## 단일 기준 문서 운영 (SSOT)
- MASTER_PROMPT: 전체 기획·아키텍처·공통 개발 원칙과 실행 절차.
- ROADMAP: Phase별 범위·소유권·작업 순서·의존성. Phase 7.1 실행 지침도 이곳에 통합.
- DESIGN_SYSTEM: 공통 디자인 정체성·토큰·컴포넌트·에셋 제작/검수 기준. 사용자가 확정한 개별 화면 규격은 REFERENCE_MEASUREMENTS에서 유지.
- MOBILE_UI_UX_REFERENCE: 화면별 설계 및 모바일 디자인·수치·측정 규격.
- BACKLOG: 기존 작업 ID별 구현·우선순위·담당·상태.
- QA: 기존 QA ID/테스트/통합 완료 기준 및 상세 보고서 링크. 세부 재현·행동별 수용 계약/근거는 qa/reports/의 해당 보고서.
- PROGRESS: 시간순 작업·커밋·배포·검증 기록 및 인계. 구현·검증 결과, 변경 파일·측정값·전후 캡처 링크·미해결 오류·다음 작업을 기록한다.
- 동일 요구사항은 소유 문서의 기존 항목만 갱신하고 다른 문서는 링크한다. 새 Phase별 프롬프트나 같은 요구사항의 중복 문서 금지. 기존 이슈 ID·검증 이력을 보존하며 PROGRESS만 시간순 이력을 누적한다. 최신 상태 확인 전 작업을 재시작하거나 상태를 바꾸지 않는다.

## 작업 순환
1. Muse가 작업 전 최신 main 문서와 [AGENTS.md 필수 디자인·개발 분리 계약](../../AGENTS.md)을 읽고, PRE-FLIGHT(기준 SHA·승인 원본·허용 범위·검증 계획)를 사용자에게 제출한다. 누락/충돌/미승인 시 BLOCKED.
2. BACKLOG 항목을 IN_PROGRESS로 표시하고 충돌 여부를 확인한다.
3. 기존 소스 작업 브랜치에서 구현·테스트한다.
4. 구현 커밋, 테스트 결과, 미해결 항목을 PROGRESS와 BACKLOG에 기록한다.
5. ChatGPT(또는 승인된 QA 담당)가 통합·운영 배포 승인 전 고정 SHA의 후보를 독립 검증하고 QA.md의 해당 기존 ID 및 qa/reports/의 관련 상세 기록을 갱신한다. 같은 요구사항을 다른 문서에 반복 복사하지 않는다.
6. 실패는 기존 이슈 재오픈 또는 새 ID 발급, 성공은 검증 근거와 함께 VERIFIED 처리한다.
7. 요구사항 추가·변경 시 MASTER_PROMPT와 ROADMAP의 영향을 검토하고 승인된 범위만 갱신한다.

## 소스 브랜치와 문서 읽기
2026-12-26 공개 GitHub 조회에서 main은 초기 README만 있었고 gh-pages에는 배포용 index.html, README.md, icon.svg, manifest.webmanifest, sw.js가 있었다. 배포 README는 TypeScript/Phaser/Vite 원본(phase1/src/), server/, docs/를 언급하지만 공개 배포 트리에서 원본은 확인되지 않았다. Muse는 실제 작업 환경의 원본 위치와 브랜치를 PROGRESS에 기록해야 한다. 원본은 사용자가 승인한 별도 개발 브랜치에서 버전 관리하는 것을 권장하며 배포 번들을 원본이라고 가정하지 않는다.

작업 브랜치를 유지하며 최신 기준 문서를 읽는 예:
```bash
git fetch origin main
git show origin/main:AGENTS.md
git show origin/main:docs/development-plan/MASTER_PROMPT.md
git show origin/main:docs/development-plan/ROADMAP.md
git show origin/main:docs/development-plan/PROGRESS.md
git show origin/main:docs/development-plan/BACKLOG.md
git show origin/main:docs/development-plan/QA.md
git show origin/main:docs/development-plan/MOBILE_UI_UX_REFERENCE.md
```
GitHub 접근 또는 작업 권한이 없는 환경은 Tomi에게 알려 필요한 문서를 제공받는다. 문서에 기록되었다는 사실만으로 구현되었다고 판단하지 않는다.
