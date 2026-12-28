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

## Staff/Bow 표시 배율 보정
- 원본 PNG·슬롯 크기 무변경, 렌더링 transform만: staff1 x1.15, bow1 x1.08
- 실제 그림(alpha>=64) 슬롯 점유: Staff 68.8x81.4% -> 79.1x93.7%, Bow 72.3x90.5% -> 78.0x97.7%, 기존 검 68.3~71.5 x 69.7~72.2%
- 두 아이콘 모두 슬롯 내부(<=100%)로 잘림 없음 (scale-measure.json, compare-weapons-scale.png)
- tsc --noEmit PASS, vite build PASS
- NOT_TESTED: 모바일 실기기/Playwright 캡처 (병렬 부하로 game init timeout), ChatGPT QA, Design Freeze, Actions
- 승인 전 병합·배포 금지
- 실행 후보 로더(execution.html)에도 동일 배율 CSS+클래스 주입 반영, 비교 캡처 compare-weapons-scale.svg 등록
- 모바일 실게임 Playwright 캡처 재시도 2회(3뷰포트/360x674 단일) 병렬 부하 game init timeout으로 NOT_TESTED, 실기기 확인 필요
