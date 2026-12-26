# Sword & Rune — 공통 개발 에이전트 규칙
이 저장소는 Tomi가 관리한다. Muse는 개발·코드 수정·구현 및 실행 테스트 담당, ChatGPT는 독립 QA와 Markdown 수정 요구사항/검증 기록 담당이다. 사용자 승인 없이 역할을 바꾸거나 코드 작업을 중복 수행하지 않는다.

## 필수 시작 절차
1. 최신 main의 docs/development-plan/README.md, MASTER_PROMPT.md, ROADMAP.md, PROGRESS.md, BACKLOG.md, QA.md를 읽는다.
2. 현재 실제 개발 원본 경로와 브랜치, 진행 페이즈를 확인한다. 배포 브랜치 gh-pages의 번들만으로 원본 구조를 단정하지 않는다.
3. 작업할 이슈 ID, 우선순위, 담당, 완료 기준, 의존성 및 충돌 여부를 확인한다. 진행 중인 타 작업을 덮어쓰지 않는다.
4. 현재 진행 페이즈는 최신 PROGRESS.md와 ROADMAP.md로 확인하고 배정된 소유 영역을 유지한다. Phase 5 포함 이전 구현을 보존하며 차단 오류는 영향도와 최소 수정 범위를 먼저 보고한다.

## 작업 종료 절차
- 코드 커밋과 배포 버전, 실행 테스트의 실제 결과, 미해결 항목을 PROGRESS.md에 기록.
- BACKLOG.md에 기존 작업 ID의 구현 상태를 갱신하고 QA.md(현재 이슈 인덱스)의 해당 ID를 갱신한다. 상세 재현/검증 원문은 docs/development-plan/qa/reports/에 유지한다. 동일 증상은 기존 ID를 재사용한다.
- TODO, IN_PROGRESS, IMPLEMENTED, VERIFIED를 구분. 구현 없이 완료, 실제 검증 없이 VERIFIED 금지.
- 문서 교환은 main에서, 실제 개발 소스는 확인된 작업 브랜치에서 관리. gh-pages 배포 산출물은 개발 문서만으로 변경하지 않는다.
- 기존 저장, 퀘스트, 아이템, 네트워크 호환성 검증. 비밀키/개인정보/토큰을 문서나 코드에 커밋하지 않는다.
- 동시 업데이트 시 최신 커밋을 읽고 충돌을 해결하며 협업자의 기록을 삭제하지 않는다. 강제 푸시 금지. 현재 명세·로드맵·백로그·QA 인덱스는 해당 항목을 갱신하고, PROGRESS는 변경 이력을 누적한다. 상세 보고서는 근거 보존용이다.
- 신규 유료 서비스, 기존 시스템 전면 교체, 대규모 범위 변경은 Tomi 승인 후 진행.

다른 브랜치에서 작업 중이면 git fetch origin main 후 git show origin/main:AGENTS.md 및 각 문서 경로를 읽어 기준을 확보하라. 문서의 이용 순서는 docs/development-plan/README.md를 참조한다.

## Phase 7.1 실행 지침 (필수)
모바일 UI/UX 작업 전 [PHASE_7_1_MOBILE_UI_UX_PROMPT.md](./docs/development-plan/PHASE_7_1_MOBILE_UI_UX_PROMPT.md) 및 연결된 MOBILE_UI_UX_REFERENCE/QA 문서를 읽어라. Phase 7.1은 Phase 7 출시 전 UI 교정 단계이고 기존 Phase 4.5 저장, Phase 5 온라인, Phase 6.9 게임 로직의 중복 개발을 금지한다. 기존 이슈 소유권을 사용하고 이미 구현된 항목은 격차/회귀 검증만 한다. Phase 7 QA→7.1 UI 교정→7 최종 게이트. 새 사용자 지시가 없더라도 최신 main의 변경 사항을 작업 시작 전 읽는다.
