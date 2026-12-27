# 검과 룬 — 캐릭터·직업·능력치 화면 레퍼런스

> **최신 2026-12-27 Tomi 확정 B 콘셉트:** [공통 디자인 제0절 및 원본 시안](DESIGN_SYSTEM.md) 우선. B안 미니어처 스테이지와 전신 중심, 장비 6슬롯 및 핵심 능력치를 한 화면에서 판독. 시안의 새 외형/가상 스탯/미구현 장비 시각 효과를 기능 변경으로 해석하지 않는다. 구체 적용은 범위 승인 및 실제 모바일 검수 후 진행.

> **공통 디자인 기준:** [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)의 색·폰트·컴포넌트·아트/자산·검수 계약을 따른다. 이 화면의 구조/기능과 확정 [REFERENCE_MEASUREMENTS.md](REFERENCE_MEASUREMENTS.md)는 보존하고 충돌은 Tomi 확인 후 변경한다. 외부 레퍼런스는 원리만 적용한다.

기준: 2026-12-27 KST. 사용자 요청에 따른 독립 레퍼런스 조사 문서. 구현·검증 완료가 아닌 디자인 제안, 실제 작업/우선순위는 [ROADMAP](ROADMAP.md)·[BACKLOG](BACKLOG.md), 공통 규격은 [MOBILE_UI_UX_REFERENCE](MOBILE_UI_UX_REFERENCE.md)·[REFERENCE_MEASUREMENTS](REFERENCE_MEASUREMENTS.md). 관련: QA-036~040/T62~66, UI-002/UI-004/UI-006 및 GP-004. 참고작의 원본 에셋·고유 UI·캐릭터·배치를 복제하지 않으며 외부 이미지는 출처 링크로만 참조한다. 사용자 제공 확정 요구사항과 최신 구현이 우선한다.

## 1. 실제 화면 출처
| 게임 / 화면 | 관찰 | 적용 |
|---|---|---|
| Postknight 2 — [캐릭터 능력치 화면 포함 가이드](https://www.touchtapplay.com/postknight-2-strategy-guide-tips-cheats-and-more/), [원본 스크린샷](https://www.touchtapplay.com/wp-content/uploads/2023/11/Postknights-2-stat.jpg?w=564) | 세로 화면 중앙 전신 캐릭터, 주변 장착품, 바로 아래 HP/주요 능력치, 세부 수치가 아래. 짧은 정보 동선 | 캐릭터가 중심이며 6슬롯·핵심 스탯이 첫 화면에서 이해 가능. 게임 고유 캐릭터/프레임/화면 외형 복제 금지. |
| Knighthood — [Equip 화면](https://interfaceingame.com/screenshots/knighthood-equip/), [Inspect Knight](https://interfaceingame.com/screenshots/knighthood-inspect-knight/), [Knight Menu 설명](https://knighthood.wiki.gg/wiki/Knight_Menu) | 캐릭터 모델, 장착 슬롯과 상세/가방, 능력치 요약, 탭으로 종류 구분 | 캐릭터 프리뷰와 장비 상태를 함께 제시, 상세는 선택한 것만. 3D·장비 슬롯 증가·과금 미채택. |
| Legend of Mushroom — [프로필/능력치 비교 화면](https://theriagames.com/legend-of-mushroom/guides/beginner) | 현재 수치 및 비교 상세를 따로 살펴볼 수 있음 | 성장 변화 전→후는 선택 시 보여주되 복잡한 일괄 수치 펼침 제외. |
## 2. Sword & Rune 전신 중심 정보 구조 (자체 제안)
- 상단 이름/직업/전직 단계·Lv 및 닫기, 중단에는 **가리지 않은 캐릭터 전신**과 현재 6슬롯을 필요한 범위 배열, 다음에 HP/MP/XP 얇은 바 및 전투력과 핵심 공격·방어·체력 3~4개, 세부 속도/치명/세트·스킬은 선택 상세. 기존 능력치 / 직업·전직 / 스킬 탭 위치/기능 유지. 다른 탭의 상세 반복 표시 최소화.
- 캐릭터 전신(머리~발, 무기 포함) 비율 유지, 스테이지 안 object-fit contain/앵커 조정, 배경으로 작고 차분한 무대. 최신 PROGRESS r115는 144px 스테이지에 280px 이미지로 얼굴 잘림 발생 후 전신 표시로 수정 기록(구현자 PASS, 이후 gh-pages 8b9bf27a r115 배포 기록, 라이브 독립 확인 전 NOT_TESTED). 제안은 전신·장착 표시 판독을 검수하는 것이며 r115 결과 취소/되돌리기 아님.
- 6슬롯 아이콘을 반복 큰 카드가 아닌 고유 에셋+강화+N 표식; 장비/무기 동적 반영은 최신 지원 범위 먼저 확인, 동일 defId·UID 데이터/외형 매핑 유지. 없는 외형 기능은 승인 없이 추가하지 않음.
- 직업·전직 탭은 현재 직업 및 단계 강조, 후보 선택→변경점/선행조건/레벨·비용→단일 최종 CTA. 전직 시 실제 Lv50/100 조건 적용 여부는 최신 소스와 BALANCE_TABLES/PROGRESS 확인, 조건 하드코딩·정책 변경 금지. 스킬 탭은 기존 확정 바텀업 스킬트리 및 [측정값](REFERENCE_MEASUREMENTS.md)과 [스킬트리 상세](SKILL_TREE_REFERENCE_20261227.md) 준수, 중복 CTA 제거.
- 컬러: 전체 청록/황동/상아색 토큰 공유, 전신 바탕 화려함 줄이고 장비·성장 대비를 위한 강조만. 공통 모바일 헤더 48~52px, 각 핵심 터치 44 이상; 제목 16~18, 본문 13~15, 보조12~13. 390×720에서 스크롤 없이 전신·레벨·직업·핵심 요약·탭·닫기 우선 목표, 상세 통계만 내부 스크롤. 기존 모달 높이 정책과 최신 반응형을 기준으로 실측.
## 3. QA
- [ ] 320/360/390/412폭 및 390×720/844, Android/iOS 실기기 글자 확대에서 머리/발/장비/탭/닫기 잘림 없음. 전신 비율·장착/장비 아이콘·정보 가독성 전후 스크린샷.
- [ ] 실제 4직업 프리뷰, 전직 상태별/잠금 조건(현재 정책 경계), 능력치→장비/스킬 및 되돌리기, 현재 상태/예상값/저장 결과 일치. 사용자 실제 세이브는 변경하지 않음.
- [ ] 최신 develop/배포 확인, r115 구현자 검증과 독립 재검증 구별; 새로운 조건·기능·외형 시스템을 별도 승인 없이 추가하지 않음.
