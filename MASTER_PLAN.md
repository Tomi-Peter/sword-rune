SWORD & RUNE — Integrated Master Development Plan

본 문서는 사용자가 2026-12-26 22:53 KST에 제공한 통합 기준 문서다. 기존 로드맵 및 상충하는 후속 지시를 대체한다.

핵심 변경:
- Phase 4.5 Architecture Stabilization & Persistence 신규 추가. Phase 5 코드 보존, 저장/데이터 정합성/인증/무료 서버 인프라 먼저 안정화.
- Phase 5 Online Cooperative Play는 Phase 4.5 이후 재개.
- Phase 6 Visual Overhaul, Phase 7 Independent QA & Release.
- 월 고정 운영비 0원 목표. GitHub Pages + IndexedDB + Supabase Free 우선 검토 + Cloudflare Workers/Durable Objects 검토. 중복 서버/인증/실시간 계층 금지.
- IndexedDB를 오프라인 저장 단일 원본으로. LocalStorage는 설정/복구 한정. revision/timestamp, 트랜잭션 완료 확인, Single Writer, 백업/복구.
- 오프라인/온라인 캐릭터 권위 데이터 분리. 온라인 보상은 서버 검증.
- QA-001 P0 Phase 4.5, QA-002 P1 Phase 6 (협동 검증 방해 시 Phase 5 이전 카메라 수정), QA-003~006 P1 Phase 4.5, QA-007 P2 Phase 4.5, QA-008~010 P2 Phase 6.
- 실행 순서: Phase 5 코드 보존 → 구조 분석 → AS-IS/TO-BE → 충돌 식별 → 무료 서비스 검토 → 데이터 소유권 → 마이그레이션/롤백 → Phase 4.5 안정화 → 인증/클라우드 → 저장·보안 QA → Phase 5 재개 → 멀티 테스트 → Phase 6 → Phase 7.

전체 원문은 대화 기록 참조. 작업 시 이 요약과 PHASE6_PROMPT.md, QA_FINDINGS.md를 함께 읽어라.
