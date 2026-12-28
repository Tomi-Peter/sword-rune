# Sword & Rune — B 장비 미등록 무기 보완

현재 PR #17 e8db91b 기준 장비 86개와 ITEM_B_ICON 86개를 대조했다. 누락 ID 0, 명시적 null 2 (staff1, bow1), 나머지 84개가 참조하는 22종 PNG는 기존 B 장비 아트 25종에서 전부 존재한다. 범위는 장비 아이콘 등록 및 원본 파일 존재 여부이며, 월드·적·기타 UI와 실제 런타임 렌더링까지 검증한 결과는 아니다.

## 신규 에셋
- staff1 (새싹 지팡이) → weapon_sprout_staff
- bow1 (바람 활) → weapon_wind_bow

둘 다 1254×1254 RGBA PNG 원본 (투명 배경). 기존 B 스타일에 맞춘 신규 오리지널 아이템 그림. 원본 256px 팩과 크기가 다르므로 디스플레이는 기존 슬롯 크기에 object-fit:contain으로 통일하며 원본 파일은 수정하지 않는다. manifest.json은 정확한 크기, SHA-256 및 아이템 ID를 기록한다.

## Muse 지시
기존 art/bag-b-v1 고정 원본과 31/31 증거를 변경하지 말고 이 별도 추가 팩의 PNG 및 manifest를 증분 소스로 통합한다. 승인된 기존 PNG나 아이템 ID/능력치/등급/드롭/저장 형식을 바꾸지 않는다.

1. ITEM_B_ICON.staff1 = 'weapon_sprout_staff', ITEM_B_ICON.bow1 = 'weapon_wind_bow'로 매핑.
2. make_b_asset_packs.py에서 신규 소스 manifest와 SHA-256/byte size를 검증한 뒤 core에 bag-icon:weapon_sprout_staff, bag-icon:weapon_wind_bow를 추가한다. 원래 bag SHA 검증을 유지하고 추가 에셋 2/2 검증을 별도로 수행한다. 생성된 팩/manifest는 생성기를 통해 갱신한다. 런타임 raw GitHub 의존 금지.
3. 가방, 장착 슬롯, 아이템 상세, 장비 비교 등 해당 장비가 표시되는 모든 곳에 같은 등록 아트를 적용한다. SVG fallback은 실패 대응으로 남겨도 되지만 정상 로딩 시 86/86 장비가 등록 PNG를 사용해야 한다.
4. 전체 86개 정의와 registry를 대조하여 null 0, 미매핑 0, 적재된 icon key 0 누락, 이미지 로딩 오류 0을 검증한다. 두 신규 아이콘 실기기 캡처와 48px 가독성 확인.
5. PR #17의 셀 폭·가로 간격 변경 금지 조건과 별개인 그래픽 작업이다. 별도 후보 또는 승인된 후속 커밋에서 적용하고 기존 UI·게임 기능 유지. 승인 전 병합·배포 금지.

상태: 디자인 원본과 등록 지침 완료. 실제 runtime pack 생성, 매핑 반영, 픽셀/모바일 QA는 NOT_TESTED.
