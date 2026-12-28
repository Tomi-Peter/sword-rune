# Bag weapon additions QA

- 기준: PR #17 head e8db91b, 디자인 원본 design/bag-weapon-assets-v1 @884b365
- staff1 -> weapon_sprout_staff, bow1 -> weapon_wind_bow
- 장비 86/86 매핑, null 0, 미매핑 0, 고유 아이콘 24종 (audit.json)
- 신규 PNG 2/2 SHA-256·byte·1254x1254 RGBA manifest 일치, 원본 무수정
- core 팩 core-11.js/core-12.js 추가, 생성기 manifest 검증 및 core 65종 반영
- 아이템 데이터·능력치·등급·드롭·세이브 무변경
- 48px 가독성 캡처 icons-48px.svg 확인 (투명 여백이 커 슬롯 내 표시 크기는 작음)
- NOT_TESTED: 실기기 가방 렌더링, ChatGPT 독립 QA, Design Freeze 검증기, Actions, 로컬 tsc/vitest (병렬 부하 OOM/시간초과)
- 승인 전 병합·배포 금지
