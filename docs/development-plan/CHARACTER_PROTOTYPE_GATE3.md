# 검과 룬 — 캐릭터 Phase C / G3 독립 프로토타입 인계 (2026-12-28)

## 승인 범위
Tomi가 G2 외형 11종을 승인했다. 승인 대상은 아트 커밋 `36c11f9f3a360a4f4ac2588634fefc1703b782a2`의 게임용 WebP 11종과 원본·매핑이다. **G3 독립 프로토타입 착수만 승인**한다. G4 게임 통합, 정식 남녀 외형 선택 기능/SaveState 변경, G5 운영 배포는 승인하지 않음.

- [승인 원본 패키지](https://github.com/Tomi-Peter/sword-rune/tree/36c11f9f3a360a4f4ac2588634fefc1703b782a2/art/characters-b-v1), 아트 브랜치 `art/b-character-assets-v1`, `sprites/*.webp` 11종, [manifest](https://github.com/Tomi-Peter/sword-rune/blob/36c11f9f3a360a4f4ac2588634fefc1703b782a2/art/characters-b-v1/manifest.json), [정적 QA](https://github.com/Tomi-Peter/sword-rune/blob/36c11f9f3a360a4f4ac2588634fefc1703b782a2/art/characters-b-v1/QA_STATIC.md).
- 최신 main AGENTS.md, CHARACTER_ASSET_SPEC.md(10장), CHARACTER_ASSET_INVENTORY.md, APPEARANCE_SELECTION_PLAN.md, DESIGN_SYSTEM.md, QA.md, PROGRESS.md 참조. 확인 기준 develop `e1d9f0a2a306c9effd333996695a583460cc5e03`. 전투 QA/쿨다운 수정 후보 작업과 격리. 운영/기존 개발 브랜치 덮어쓰기 금지.

## 구현 절차
1. 독립 프로토타입 브랜치(권장 `prototype/b-character-v1`) 또는 격리 환경에서 시작. 실제 사용자 저장 및 운영 서버와 분리, 기준 SHA 기록.
2. WebP SHA-256/bytes 11/11 일치 검증. Vite 로딩 및 기존 CHAR_KEYS·43프레임 런타임 베이크 구조 유지. 원본 재생성·재색상·크롭·압축·대체 금지, 표시 스케일과 렌더링 앵커만 조정.
3. 4직업×남녀 8종, 리아·카이·솜이 3종을 기존 ID에 맞춰 테스트용 fixture로 모두 확인. 기존 여성 texture key 유지가 요구되면 approved `-f` 파일을 legacy key에 별도 alias 매핑하여 원본 파일/해시 보존. 정식 외형 선택·필드/세이브 변경은 APPEARANCE_SELECTION_PLAN.md 별도 승인 전 금지.
4. 인간형 높이 420px·솜이 420×383px 좌향 flip 예외 유지. 기존 70/62/40px 실제 전투 표시 높이, 발 앵커 origin(0.5,1), 몸통 중심, 그림자, HP·이름표 확인. 10상태/43프레임 생성·전환·잘림·잔류 검증. 사방향 이동은 기존 사선/좌우 반전 방식 유지.
5. 필드·전투·HUD 초상·ATB·직업/캐릭터·동료 메뉴·진형 외형 일치 확인. 마을 리아만 동일 원본 적용 검토, 공용 안내 NPC 보존. 기존 직업·전직·스탯·장비·스킬·전투·퀘스트·보상·세이브 계약 무변경.
6. 320/360/390/412/430px 세로 및 가로, 13지역, 일반·복수·정예·보스, 동료 0~3, 1×/3×, 공격·스킬·물약·도망·종료·재진입. 기존 전투 QA와 분리하여 회귀 및 성능 증거 확보. 기존 30회 반복·장시간 자동사냥·실기기 미검증은 NOT_TESTED 명시.
7. 결과 보고 후 G3 승인 요청, 승인 전 통합·배포 금지.

## 필수 산출물
- 프로토타입 실행 URL 또는 경로/실행 명령, 커밋 SHA, 변경 파일·원본 매핑/해시 비교표.
- 11종별 필드·전투·메뉴·프로필/ATB 전후 캡처, 이동·공격·시전·피격 영상.
- CHARACTER_PROTOTYPE_QA.md, 자동 테스트 스크립트 및 결과 JSON, 프레임·앵커·경계·성능 증거.
- APPEARANCE_SELECTION_PLAN.md는 별도 승인 요청 상태로 유지, 필요한 보완(세이브 기본값·레거시 키·전투 중 변경 지연·동기화 영향)은 분석만 한다.
- main PROGRESS 이력 기록 및 미해결 기존 이슈 유지.

## 완료 기준
- 11/11 원본 해시·매핑·렌더 확인, 10상태/43프레임 생성 누락 0.
- 이동 및 전투·메뉴·기존 UI 정상, 발 앵커/flip/머리·발·무기 잘림/의도치 않은 겹침·그림자 분리·애니메이션 잔류 0.
- 콘솔·에셋 요청 오류·가로 스크롤 0, 기능·저장 회귀 0, 미해결 P0/P1 0, Visual QA ≥85 및 필수 기준 위반 0. 동일 조건 성능 비교, 퇴보 시 명시/수정.
- 실제 기기 미검증은 NOT_TESTED. Tomi의 G3 명시적 승인 전 기존 게임 통합 금지, G4/G5 별도 승인. 전투 QA 배포 보류는 이 독립 프로토타입 승인의 영향을 받지 않음.
