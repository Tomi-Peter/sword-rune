# Sword & Rune — B안 캐릭터 에셋 v1 (Gate 2 승인 후보)

Tomi의 Phase A 기본 규격 승인에 따른 Phase B 제작 산출물이다. **실제 개발 브랜치 적용이나 배포가 아닌 아트 등록**이다.

- 기준 콘셉트: 981719e main, 여성/남성 각 4직업, 리아·카이·솜이 3종.
- 기술 규격: e79b4a3b9의 `docs/development-plan/CHARACTER_ASSET_SPEC.md`, `CHARACTER_ASSET_INVENTORY.md`.
- 11종의 정적 개별 투명 PNG 마스터 및 게임용 WebP. 원본 디자인의 색/룬/직업별 무기/동료 정체성을 참고해 중립 서 있는 자세를 새로 제작했으므로 세부 자세·의상·머리 등의 작은 차이는 Tomi의 외형 검수 대상이다.
- 기존 43프레임 코드 베이크 애니메이션 유지 방안; 외부 동작 프레임이나 상/하 전용 프레임 미제작. 사방향 이동 로직 유지. 인간형 3/4 정면 사선 우향, 솜이 기존 좌향 예외 유지. 실제 flip/뷰/중심 및 베이크 애니메이션은 프로토타입에서 확인 필요.
- 남녀 외형 선택 UI, optional 세이브 필드, 포트레이트/진형/타이틀의 매핑 변경은 Muse 별도 계획·승인 대상. 이번 산출물은 에셋만 제작. 마을 리아만 동일 리아 원본 적용 계획, 기존 공용 안내자 NPC는 변경 금지.

## 미리보기

![11종 비교](previews/character-contact.jpg)

![실제 표시 높이 정적 비교 (영웅 70px, 전투 동료 62px, 솜이 40px)](previews/field-size.png)

## 파일 구조

- `sheets/`: 투명 생성 원본 3장(1254×1254), 여성·남성 각 2×2, 동료 3종.
- `originals/`: 1인 1투명 PNG 11장, 알파 잔상 제거 및 개별 크롭, 고해상도 마스터.
- `sprites/`: 실제 게임용 WebP 11장, 인간형 420px 높이, 솜이 폭 420px/높이 383px.
- `manifest.json`: 기존 직업·동료 ID와 파일/키/방향/크기/원본 해시/앵커/권장 대상 경로.
- `QA_STATIC.md`: 정적 기술 검증 및 남은 검증.

| 텍스처 키 | 기존 ID | variant | 방향 | 배포 크기 | bytes |
|---|---|---|---|---:|---:|
| comp-kai | kai | companion | right | 315×420 | 43,378 |
| comp-ria | ria | companion | right | 312×420 | 53,176 |
| comp-somi | somi | companion | left | 420×383 | 44,552 |
| hero-archer-f | archer | female | right | 235×420 | 37,606 |
| hero-archer-m | archer | male | right | 250×420 | 38,056 |
| hero-guardian-f | guardian | female | right | 293×420 | 40,884 |
| hero-guardian-m | guardian | male | right | 283×420 | 39,452 |
| hero-knight-f | swordsman | female | right | 246×420 | 34,978 |
| hero-knight-m | swordsman | male | right | 250×420 | 33,720 |
| hero-mage-f | mage | female | right | 266×420 | 43,078 |
| hero-mage-m | mage | male | right | 264×420 | 38,386 |

전체 WebP **447,266 bytes (약 447 KB)**, 최대 53,176 bytes. 승인 규격 500 KB 목표 이내 및 개별 60 KB 목표 이내. 크기 변환은 비율 보존, 3px 여백, 투명 배경(저알파 아티팩트 정리)만 수행. 원본 시트를 별도로 유지한다.

## Muse 인계 및 승인 게이트

1. Gate 2: Tomi가 실제 외형 11종 및 개별 이미지 확인. 승인 전 Vite 로딩·기존 매핑·캐릭터 코드 변경 금지.
2. Gate 3: 독립 프로토타입에서 11종 렌더, 좌우 flip, 기존 상하 이동 방식, 43프레임 생성, 발 앵커·그림자·HP/명판·실제 70/62/40px 표시 검증. 새 외형 선택 기능은 별도 범위 승인 없이 구현하지 않는다.
3. Gate 4: 별도 통합 승인 후 develop 후보와 회귀 테스트; 기존 save/전투/스탯/전직/동료 유지. 캐릭터 매핑은 승인된 현재 파일 SHA-256 정확히 일치. 기존 세이브 외형 기본값 보존.
4. Gate 5: 명시적 운영 배포 승인 및 실기기/독립 라이브 QA. 이번 등록으로 main 게임 소스·develop·gh-pages는 변경하지 않는다.
