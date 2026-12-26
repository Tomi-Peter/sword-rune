# 검과 룬 — 새벽의 등대 (Phase 1 Vertical Slice)

TypeScript + Phaser 3 + Vite로 만든 판타지 어드벤처 RPG 버티컬 슬라이스.
단일 HTML 파일로 배포되며 에셋이 인라인되어 있다.

- 마을 + 새벽 초원 탐험 (탭 이동 / WASD, 카메라 추적, 충돌, 안개, 미니맵)
- NPC 리아 퀘스트: 몬스터 처치 → 등대 수호자 보스 → 룬 등대 재점화
- ATB 자동 전투, 스킬 3종, 배속 1~3x, 오토/수동, 도망
- 보상·레벨업·장비 장착, IndexedDB + localStorage 저장
- WebAudio 합성 효과음·BGM

소스: `phase1/` (src/domain.ts, src/data.ts, src/main.ts), 설계: `docs/`
