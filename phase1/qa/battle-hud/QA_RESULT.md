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

## 메인 필드·전투 HUD 공통 CSS (추가)
- 토큰 `--sr-hud-*`: 색상/폰트/테두리/그림자/버튼 크기·간격 단일 소스, 승인 아트 값 그대로.
- 대상: 프로필·HP·MP·전투력·재화, 미니맵·지역 레벨·퀘스트, 공격 순서(148px), 기본공격·스킬·물약 원형 52px, 자동·배속·도망 44px+, 하단 6메뉴 50px·활성, 이름표·HP바(캔버스 앵커 유지), 토스트.
- 검증: tsc PASS, 단위 108/108 PASS, Vite build(r138) PASS, dist CSS 토큰 포함 확인.
- NOT_TESTED: 실기기 터치·겹침·잘림, Actions, ChatGPT QA, Design Freeze.
