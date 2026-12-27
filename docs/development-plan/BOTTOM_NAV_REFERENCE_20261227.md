# 검과 룬 — 하단 메뉴 디자인 레퍼런스

> **최신 2026-12-27 Tomi 결정:** [공통 디자인 제0.1절](DESIGN_SYSTEM.md) 개방형 B안 우선. 옛 일방향 길/상단 몬스터 고정 시안은 필드·전투 구조 참고에서 제외. 기존 기능/최신 수치/작업 승인 게이트 유지.

[최신 B 메뉴 통일 시안](references/visual-concepts/20261227-b-open-menus.png). 6탭/기존 기능·데이터 유지. 그림에서 5열 스킬 예시, 퀘스트/설정의 결합, 수치·아이콘·직업 상태는 표현 예시이며 최신 25노드/별도 메뉴/실제 스킬과 정책을 그대로 유지. 기존 기능을 재설계하지 않는다.

> **공통 디자인 기준:** [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)의 색·폰트·컴포넌트·아트/자산·검수 계약을 따른다. 이 화면의 구조/기능과 확정 [REFERENCE_MEASUREMENTS.md](REFERENCE_MEASUREMENTS.md)는 보존하고 충돌은 Tomi 확인 후 변경한다. 외부 레퍼런스는 원리만 적용한다.

기준: 2026-12-27 KST. 사용자 요청에 따른 독립 레퍼런스 조사 문서. 구현·검증 완료가 아닌 디자인 제안, 실제 작업/우선순위는 [ROADMAP](ROADMAP.md)·[BACKLOG](BACKLOG.md), 공통 규격은 [MOBILE_UI_UX_REFERENCE](MOBILE_UI_UX_REFERENCE.md)·[REFERENCE_MEASUREMENTS](REFERENCE_MEASUREMENTS.md). 관련: UI-001/UI-006/REL-001 및 Phase 7.1 기존 화면 회귀. 참고작의 원본 에셋·고유 UI·캐릭터·배치를 복제하지 않으며 외부 이미지는 출처 링크로만 참조한다. 사용자 제공 확정 요구사항과 최신 구현이 우선한다.

## 1. 실제 화면 레퍼런스
| 게임 및 실제 화면 출처 | 확인된 장점 | 적용할 원리 / 제외 |
|---|---|---|
| Legend of Mushroom — [Theria Games 가이드 하단 바](https://theriagames.com/legend-of-mushroom/guides/beginner), [하단 바 원본 화면](https://theriagames.com/media/legacy/2024/07/image-61.webp), [모바일 화면](https://mobi.gg/de/tipps/legend-of-mushroom-anfanger-guide/) | 하단에 가로 정렬된 6개 독립 실루엣 아이콘, 공통 어두운 바탕, 필요한 아이콘 모서리에 작은 빨간 알림 | 큰 개별 박스 대신 공통 바, 아이콘 의미 분리, 알림은 실제 확인할 내용이 있을 때만. 상점·과금·채팅 밀집 구조 제외. |
| Postknight 2 — [마을 메뉴 스크린샷 및 설명](https://www.levelwinner.com/postknight-2-beginners-guide-tips-tricks-strategies-to-rank-up-and-complete-delivery-quests/) | 하단에서 캐릭터 정보 및 자주 쓰는 Status/Skills/Inventory 등 접근, 설정 등 일부는 별도 빠른 접근 메뉴에 배치 | 기능의 우선순위·적은 단계. 최신 Tomi 결정으로 온라인을 제외한 6탭 고정. |
| Knighthood — [Campfire 홈 메뉴](https://knighthood.wiki.gg/wiki/Campfire), [화면 모음](https://interfaceingame.com/games/knighthood/) | 캐릭터·현재 상태·주 메뉴를 분리 | 모험 화면 자체가 주인공, 반복 UI 설명·과도한 테두리 제거. |
## 2. 적용 — 원래 게임의 독창적 UI
[확정 B안 및 시안](DESIGN_SYSTEM.md#0-최신-사용자-결정--b-miniature-adventure-rpg-2026-12-27-kst)을 우선한다. 대규모 아트 교체는 보류.
- **최신 승인 6탭:** 모험 / 캐릭터 / 가방 / 동료 / 퀘스트 / 설정. 온라인 탭은 숨기며 서버·저장·네트워크 인터페이스와 미래 협동 대비 구조는 보존. 기본 배치는 고정, 선택 아이콘과 라벨·밑줄 등 색 외에도 선택 여부 확인 가능. 비활성/잠금은 설명, 클릭 가능한 것과 구분.
- B안 네이비의 단일 바탕 + 부드러운 골드 선택 경계 + 미니어처 일러스트 아이콘. 모험=탐험용 나침반, 캐릭터=인물, 가방=여행 가방, 동료=두 실루엣, 퀘스트=기록 두루마리, 설정=톱니. 아이콘 자체 새 제작, 라벨 한 줄. 메뉴마다 배경색/두꺼운 테두리/그림자 반복 제거. 선택 탭은 한 곳만 조명. 미확인 점은 실데이터와 연결.
- 기존 공통 규격: 높이 52~60 CSS px + safe-area(한 번만), 320폭 이상 6동일 히트영역 ≥44×44, 아이콘 20~24, 라벨 11~12px, 390폭 기준 65px/탭. 320폭에서는 약 53.3px/탭이므로 좌우 패딩/큰 gap으로 44px를 침범하지 않음. 확대 글꼴에서 라벨·탭 기능을 잃지 않게 대안 검토. 아이콘과 터치 박스 분리.
- 화면 전환 시 바로 눌렀던 탭 상태가 반영, 닫기 후 모험 복귀; 전투 제한은 즉시 이유 안내, 메뉴 전환만으로 전투/이동 시작하지 않음. 전투 버튼/물약/퀘스트/미니맵·토스트와 하단 메뉴 겹침 0. 월드 가용 영역 비전투 70% 이상 목표(공통 규격). 메뉴가 가려지거나 누르기 힘든 상태 금지.
## 3. Muse 검수 요구
- [ ] Android Chrome 320×568/360×640/390×720 및 390×844/412×915, 실제 safe area, 가로/주소창 열림·닫힘에서 6개 탭 한 번씩 사람 손으로 터치; 누름 대상/활성 상태·닫기 확인.
- [ ] 각 메뉴 탭의 hit rect≥44px, 가로 overflow 0, 총 높이 52~60+safe-area, 텍스트·배지 잘림/오터치 0, 화면 바닥/전투 오브젝트와 가림 0. 실제 측정 수치를 전후 스크린샷과 보고.
- [ ] 새 UI는 하단 온라인 탭 및 직접 노출 제거 외 기존 도메인/설정/저장/전투 잠금 및 내부 온라인 계약 불변. 해당 디자인 작업 승인 후 기존 7.1 소유 문제 안에서만 적용.
