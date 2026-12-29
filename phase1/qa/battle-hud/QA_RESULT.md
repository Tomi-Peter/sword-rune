# H01-H07 전투 HUD·지역 레벨 QA
- H01 물약: placeholder 시 SVG 폴백, 팩 도착 시 data-b-asset 교체. 흰 박스 방지.
- H02 공격 순서: 폭 148px, 높이 축소, 배지/순위 유지.
- H03 전투력: 프로필 HUD 내 캡슐 유지·축소.
- H04 스킬: 등록 PNG 우선, 미로드 시 SVG, 로드 후 재구성.
- H05 몬스터 이름·Lv·HP바 동일 앵커 유지.
- H06 전투 버튼 48px 원형, 간격 8px, 터치 44+ 유지.
- H07 지역 권장 Lv.1–10 형식 단일 소스 regionLevelRange.
- 검증: tsc PASS, 단위 108/108, Vite build PASS.
- NOT_TESTED: 실기기, ChatGPT 독립 QA, Design Freeze, Actions.
