# Sword & Rune — 공통 개발 에이전트 규칙
이 저장소는 Tomi가 관리한다. Muse는 개발·코드 수정·구현 및 실행 테스트 담당, ChatGPT는 독립 QA와 Markdown 수정 요구사항/검증 기록 담당이다. 사용자 승인 없이 역할을 바꾸거나 코드 작업을 중복 수행하지 않는다.

## 필수 시작 절차
1. 최신 main의 docs/development-plan/README.md, MASTER_PROMPT.md, ROADMAP.md, PROGRESS.md, BACKLOG.md, QA.md를 읽는다.
2. 현재 실제 개발 원본 경로와 브랜치, 진행 페이즈를 확인한다. 배포 브랜치 gh-pages의 번들만으로 원본 구조를 단정하지 않는다.
3. 작업할 이슈 ID, 우선순위, 담당, 완료 기준, 의존성 및 충돌 여부를 확인한다. 진행 중인 타 작업을 덮어쓰지 않는다.
4. 현 Phase 5를 보존하며 후속 요구사항은 배정된 페이즈에 구현한다. 현재 차단 오류는 영향도와 최소 수정 범위를 먼저 보고한다.

## 작업 종료 절차
- 코드 커밋과 배포 버전, 실행 테스트의 실제 결과, 미해결 항목을 PROGRESS.md에 기록.
- BACKLOG.md에 구현 상태를 갱신하고 QA.md에 검증 결과/재현 정보를 남긴다.
- TODO, IN_PROGRESS, IMPLEMENTED, VERIFIED를 구분. 구현 없이 완료, 실제 검증 없이 VERIFIED 금지.
- 문서 교환은 main에서, 실제 개발 소스는 확인된 작업 브랜치에서 관리. gh-pages 배포 산출물은 개발 문서만으로 변경하지 않는다.
- 기존 저장, 퀘스트, 아이템, 네트워크 호환성 검증. 비밀키/개인정보/토큰을 문서나 코드에 커밋하지 않는다.
- 동시 업데이트 시 최신 커밋을 읽고 충돌을 해결하며 협업자의 기록을 삭제하지 않는다. 강제 푸시 금지.
- 신규 유료 서비스, 기존 시스템 전면 교체, 대규모 범위 변경은 Tomi 승인 후 진행.

다른 브랜치에서 작업 중이면 git fetch origin main 후 git show origin/main:AGENTS.md 및 각 문서 경로를 읽어 기준을 확보하라. 문서의 이용 순서는 docs/development-plan/README.md를 참조한다.
