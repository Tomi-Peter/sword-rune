# Sword & Rune — B안 물약 아트 v1

2026-12-28 Tomi 요청: r128 가방의 평면 물약 아이콘을 기존 B안 장비의 입체적인 손그림 판타지 화풍과 통일한다. 새 독창 원본 4종 및 PNG 에셋만 등록한다. 이 커밋은 운영 게임 통합이나 배포 승인이 아니다.

## 원본과 ID 매핑
![물약 원본 아틀라스](potion_atlas.png)

| 실제 consumable ID | 이름 | PNG | 형태/구분 |
|---|---|---|---|
| `hpPotion` | 체력 물약 | [PNG](icons/hpPotion.png) | ruby red round flask, brass heart clasp |
| `mpPotion` | 마나 물약 | [PNG](icons/mpPotion.png) | sapphire blue narrow faceted flask, star clasp |
| `hpPotionL` | 상급 체력 물약 | [PNG](icons/hpPotionL.png) | orange-red broad hexagonal flask, gold cross clasp |
| `cleansePotion` | 정화의 물약 | [PNG](icons/cleansePotion.png) | mint teal crystal teardrop flask, leaf rune |

실제 ID 기준: develop `9c1f269e`의 `phase1/src/data.ts`. 이름·효과·가격·해금·보유 수량 및 쿨다운은 변경하지 않는다. `manifest.json`에 정확한 매핑과 SHA-256을 기록한다. 원본 아틀라스는 1774×887 RGBA PNG, 개별 에셋은 투명 256×256 RGBA PNG, 알파 경계를 기준으로 추출해 동일 캔버스 중앙에 정규화했다.

## 작은 크기 검토
![44px 밝은 배경](previews/potions_44px.png)

![56px 어두운 배경](previews/potions_56px.png)

44px / 56px 정적 축소 콘택트시트에서 형태 및 색상 구분 확인. 실기기/렌더 통합 QA는 NOT_TESTED.

## Muse 인계 — QA-033 / GP-007 / ART-001
- 기존 게임/원본 장비/HUD/적군/세이브 보호. 위 4개 PNG를 새 디자인 승인 후보로 사용. 필터 아이콘이 필요하면 hpPotion을 축소 재사용; 새로운 물약 기능/ID 만들지 말 것.
- 통합 승인 시 가방 전체/물약 필터·상세·사용/구매·전투 퀵슬롯 등 동일 ID에 동일 아트 적용. 기존 슬롯 프레임, 수량 배지, 쿨다운 표시 및 로직 유지. 정화의 물약은 기존 HP 아이콘 재사용 금지. 원본 PNG 바이트 유지, 표시 크기만 조절.
- r128의 same-origin asset pack/manifest 관례를 따르고 fallback은 기존 아이콘. 전투와 가방에서 x0/보유량/필터/선택/사용 동작과 44~56px 판독성 확인, 360/390/430 세로 및 가로에서 오버플로 및 잘림 0 검증.
- 별도 통합·배포 승인 전 develop/gh-pages 변경 금지. 독립 QA 및 Tomi 승인 전 VERIFIED 금지.
