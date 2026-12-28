# UI Unified CSS v1 후보 QA

기준: design/ui-unified-css-v1 `289d0bf` (README/common-ui.css/preview.html),
최신 main AGENTS.md 「필수 전 메뉴 UI 크기 규격화」 + UI_METRICS_STANDARD.md +
ui-metrics.json (제안 수치는 PROPOSED_NOT_APPROVED_FOR_RUNTIME이라 런타임 미적용,
고정 요구 360×674·360×730·390×844·터치 44·overflow 0만 적용).
코드 기준: QA-034 PR #14 head `1c69948`에서 분기 (QA-034 보존, 운영 r137 유지).

## 변경
- `phase1/src/common-ui.css` 신규: `--sr-*` 토큰 + sr-* 프리미티브 +
  기존 메뉴 매핑. `main.ts` import 1줄.
- 전 메뉴(캐릭터·가방·동료·퀘스트·설정) 공통 셸: 모달 박스
  top 53.25 / bottom 82, 인셋 네이비 헤더 44px·radius 14, 제목 16px,
  금색 닫기 시각 34 / 터치 44×44, 본문 padding 6px 8px 8px·13px,
  탭 시각 38px·12.5px (터치 ::after 44), 카드 radius 12·padding 7px 8px,
  bigBtn min-height 44·radius 999. 지도·다이얼로그·HUD·전투 geometry 유지.
- 가방: 가로 배치 유지 (5열, 셀 폭, 열 간격 5px 무변경). 세로만 축소:
  이름 2줄 예약(min-height 2.6em) 제거 → 짧은 이름 1줄, 긴 이름 최대 2줄,
  빈 슬롯 이름 공간 0, 행 간격 6→2px, 이름 line-height 1.3→1.25,
  margin-top 1→0, content-sized rows.

## 측정 (360×674, 긴 이름 fixture 40개+물약 4)
| 항목 | 전 | 후 |
|---|---|---|
| 헤더 높이 캐릭터/동료/퀘스트/설정 | 44 / 57 / 57 / 57 | 44 / 44 / 44 / 44 |
| 제목 폰트 | 16 / 18 / 18 / 18 | 16 전부 |
| 닫기 터치 | 34×34 (+::after) | 44×44 |
| 모달 top 동료/퀘스트/설정 | 36.4 | 53.25 (가방·캐릭터와 동일) |
| 가방 셀 폭 / 열 간격 | 58 / 5 | 58 / 5 (무변경) |
| 가방 행 pitch | 94.6 | 88.5 (−6.1) |
| 슬롯 하단→다음 행 슬롯 상단 | 36.6 | 30.5 (−6.1) |
| 짧은 이름 높이 | 28.6 (2줄 예약) | 13.8 (1줄) |
| 긴 이름 높이 | 28.6 | 27.5 (2줄, 잘림 0) |
390×844 행 pitch 100.6 → 94.5, 셀 폭 64·열 간격 5 무변경.

## 검증
- 360×674 / 360×730 / 390×844: 5메뉴 overflowX 0, 콘솔 오류 0
  (로컬 dist의 assets-b 팩 404 43건은 운영 팩 부재로 실행 후보 로더가
  운영 절대 경로에서 선로딩; 게임 코드 오류 아님).
- 가방 셀 40개, 팝업 열기/Escape 닫기 PASS. 단위 테스트 104/104,
  tsc + Vite build PASS.
- 캡처: compare-bag/party/character-360x674.svg (BEFORE/AFTER),
  메뉴별 before/after PNG, ui-unified-before/after.json.
- NOT_TESTED: 실기기 주소창 전환·터치, 실행 URL 실기기 로딩,
  ChatGPT 독립 QA, Design Freeze 검증기, Actions (푸시 후 확인).
- 승인 전 병합·배포 금지. 운영 r137 유지.
