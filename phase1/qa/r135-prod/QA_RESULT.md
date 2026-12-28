# r135 운영 QA 결과 (2026-12-28)

- 운영 URL: https://tomi-peter.github.io/sword-rune/?r=135
- 배포 PR: https://github.com/Tomi-Peter/sword-rune/pull/4 (merged)
- 배포 SHA: `ed71654d5451adbacec41799d0fe2b1d2c182ae4`
- Actions: https://github.com/Tomi-Peter/sword-rune/actions/runs/52300057404
- 보호 규칙: Production Freeze 재활성화 완료, Develop QA Gate 활성 유지 (사용자 확인 기준, 설정 변경 없음)

## 방법

실행 환경에서 github.io 직접 브라우저 터널이 차단되어, 라이브 `index.html`/`sw.js`를 내려받아 SHA-256이 준비된 r135 파일과 동일함을 확인한 뒤 동일 바이트를 로컬 서빙해 Playwright 모바일(390×844, 터치)로 검증했다.

- index SHA-256: `6b1187d384f4fca2d8f69795c9982fd782a2fb9d0e048cfe938d9941024e2e16`
- sw SHA-256: `d6e79e9294b3abeef65bf9a43d5e68f5c1b2cc40fe5fac6f76e755c2dcc09b72`
- 서비스워커 캐시: `sword-rune-v135`

## 결과: PASS (13/13), P0/P1 0건

| 항목 | 결과 |
|---|---|
| SW v135 캐시 | PASS |
| HUD Lv.14·하단 6메뉴·overflow 0·깨진 이미지 0 | PASS |
| 가방 레이아웃 셀 68·헤더 44px·프레임 8px·패딩 1px 2px 0 | PASS |
| 가방 스크롤 끝 도달 (871/871) | PASS |
| 필터(무기)·정렬(전투력순→등급순) | PASS |
| 팝업 열기 | PASS |
| 강화 전후 (g54 +변화, 골드 6,361,474→6,329,474) | PASS |
| 장착 전후 (ring g55→g54) | PASS |
| 분해 전후 (아이템 64→63) | PASS |
| 테스트 세이브 저장·재접속 (Lv14·골드·아이템 63·장착 유지) | PASS |
| 콘솔 오류 0 | PASS |

캡처: `r135-bag-390x844.svg`, `r135-bag-popup-390x844.svg`, `r135-hud-390x844.svg`
원본 JSON: `r135-prod-qa.json`

## NOT_TESTED

- 실기기 주소창·회전·터치감
- Design Freeze 독립 검증기
- ChatGPT 독립 QA
- 목업 아트 실렌더

미해결 결함: 없음 (P0/P1 0건)
