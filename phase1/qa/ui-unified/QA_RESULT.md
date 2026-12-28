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

## 가방 통일 수정 (사용자 지적: 가방이랑 통일 안됨)
원인: 가방만 공통 #modalHead를 숨기고 이중 border-image 프레임 안의
자체 bag2Head를 사용해 헤더/본문/칩/푸터가 다른 메뉴보다 6px 안쪽·
3px 아래였고, 닫기 시각 30px(타 메뉴 34), 칩 44/36px·12px(탭 38px·12.5px),
본문 padding 1px 2px 0(타 메뉴 6px 8px 8px)이었다.
수정(common-ui.css 가방 셸만): 이중 프레임 제거, 본문 padding 공통화,
헤더 margin -2px로 공통 헤더와 동일 좌표, 제목 아이콘 제거(제목 x 일치),
닫기 시각 34px, 칩=탭 규격(38px·12.5px·radius10·터치44), 푸터 공통
액션 행(44px·12.5px·gap6·상단선1px, 아트 미로딩 시 그라데이션 폴백).
가로 배치 유지: 5열·열 간격 5px, 셀 폭 58→60.4px(본문 여백 공통화),
행 간격 2px·긴 이름 2줄 잘림 0 유지, 행 pitch 90.9px(360×674).
실측 일치(360×674): 헤더 left17/top62.3/326×44, 제목 left27·16px,
닫기 left295·44×44, 본문 padding 6px 8px 8px — 캐릭터·동료·퀘스트·
설정과 동일. 칩 top112.3·38px·12.5px, 그리드 left19, 푸터 44px.
360×730·390×844도 동일 좌표 규칙, overflowX 0, 콘솔 오류 0.
흰 박스: 캡처 환경에 assets-b 팩이 없던 것이 원인. 팩을 붙여 재캡처해
404 0건, HUD·재화·아이템·하단 6메뉴 아트 정상 표시 확인
(after2-*.png, compare-bag-unified-360x674.png).
테스트 104/104, tsc·Vite build PASS, 팝업 열기/Escape 닫기 PASS.
NOT_TESTED: 실기기, ChatGPT 독립 QA, Design Freeze 검증기, Actions.

## 가방 셀 폭 58px 복원 (사용자 지시)
통일 과정에서 본문 여백 공통화로 셀 폭이 58→60.4px로 커져 슬롯이
높아지고 행 pitch 개선이 −3.7px에 그쳤다. 그리드 래퍼에만 좌우
6px 인셋을 줘 셀 폭을 기존 값으로 복원했다(헤더·칩·푸터 공통
좌표 유지). 가로 5열·열 간격 5px 유지, 행 간격 2px만 축소.
실측(ui-unified-after3-bag.json, qa_bag_cell58.py):
- 360×674: 셀/슬롯 58×58, pitch 88.5, 슬롯→다음 슬롯 30.5,
  헤더 left17·326×44, overflowX 0, 404 0, 콘솔 오류 0.
- 360×730: 셀/슬롯 58×58, pitch 88.5, 슬롯→다음 슬롯 30.5,
  overflowX 0, 404 0, 콘솔 오류 0.
- 390×844: 셀/슬롯 64×64(기존 값), pitch 94.5,
  슬롯→다음 슬롯 30.5, overflowX 0, 404 0, 콘솔 오류 0.
- 긴 이름(새벽 황혼 목걸이 등) 최대 2줄 27.5px, 짧은 이름 1줄
  13.8px, 잘림 0, 이름-다음 행 슬롯 겹침 0 (3개 뷰포트 공통).
- 에셋 표시: after3-bag-360x674/360x730/390x844.png에서 HUD·
  재화·아이템·하단 6메뉴 아트 정상, 흰 박스 0.
NOT_TESTED: 실기기 주소창 전환·터치, 실행 URL 실기기 로딩,
ChatGPT 독립 QA, Design Freeze 검증기, Actions.
승인 전 병합·배포 금지. 운영 r137 유지.

## 전 메뉴 전수 감사 (헤더·탭·버튼·카드·슬롯·팝업·여백·폰트·상태)
기준: 최신 main AGENTS.md 「필수 전 메뉴 UI 크기 규격화」 +
UI_METRICS_STANDARD.md + ui-metrics.json (제안 수치는
PROPOSED_NOT_APPROVED_FOR_RUNTIME, 런타임 미적용) + DESIGN_SYSTEM.md.
적용 표준은 승인 가방 셸 토큰(common-ui.css --sr-*): 헤더 44·제목 16·
닫기 시각 34/터치 44, 탭 시각 38·12.5px·radius 10(+::after 터치 44),
액션 44·12.5px·radius 999, 카드 radius 12·border 1.5·padding 7px 8px,
섹션 13/800, 본문 13, 배지 11·1px 7px, 보조 11. 가방 셀 58px(360)·
5열·열 간격 5px·행 간격 2px·긴 이름 2줄 유지.

감사 범위: 모험 HUD·하단 6내비, 지도(전체/지역), 캐릭터 능력치·
직업/전직·스킬 액티브/패시브/각성, 가방·상세 팝업·필터 메뉴·세트·
자동장착/일괄분해 확인·물약 구매(상점 역할, 별도 상점 패널 없음),
동료, 퀘스트, 설정, 확인 다이얼로그, 토스트.
감사 스크립트: qa_audit_all.py (상태 19종 × 뷰포트, 전 요소
Computed Style·rect·터치·overflow 열거, 메뉴별 캡처).

발견·수정한 이탈 (common-ui.css 매핑만, 디자인/기능/세이브 무변경):
- 캐릭터 탭 radius 999·13px → 탭 규격 10·12.5px·38px, 활성 네이비/골드.
- 스킬 서브탭 칩 36px·999·12px → 탭 규격, 선택 상태 네이비/골드.
- 액션 버튼 30~40px·12~14px·radius 9~999 혼재(equip/g3/small/big/
  danger/지도 버튼) → 44px·12.5px·999, disabled opacity .55.
- 캐릭터 컴팩트 행(스킬헤드/성장) 36px → 38px 시각+터치 44,
  하단 액션 36px → 44px, 선행 행 12px → 12.5px·44px.
- 카드/행 radius 10/12/20·border 1.5/2.5·padding 3~10px·font 12~14px
  → radius 12·border 1.5·padding 7px 8px·13px (퀘스트 좌측 골드선 4px 유지).
- 섹션 제목 12~12.5px → 13/800, 배지 10.5px → 11px·1px 7px, SP 칩 동일.
- 가방 팝업 닫기 시각 30px → 34px, 제목 16·보조 11·스탯 카드 radius 12·
  액션 44/12.5, 필터 메뉴 border 1.5·radius 12·옵션 44/12.5, 세트 상세 11px.
- 확인창 버튼 48px/14px → 44/12.5, 제목 16·본문 13.
- 설정 행 → min-height 44·padding 7px 8px·13px, 입력 44·13px·radius 12.
- 토스트 → 13px·padding 6px 14px·border 1.5·radius 999 (전투 12.5px).
유지(승인 특수 규격): HUD/하단 내비 아트·56px, 가방 슬롯 58px,
스킬 노드, 지도 캔버스, 전투 원형 버튼, 팝업 프레임 아트.

검증 결과:
- PASS: tsc --noEmit, Vite build (감사 수정 반영 후).
- PASS(기존 실측, after2/after3 JSON): 5메뉴 헤더 44·제목 16·닫기 44,
  탭 38/12.5, 가방 셀 58·pitch 88.5·긴 이름 2줄 잘림 0,
  360×674·360×730·390×844 overflowX 0·콘솔 오류 0, 팝업 열기/Escape.
- FAIL: 없음 (발견 이탈은 위와 같이 수정).
- PASS(audit-after 재렌더, qa_audit_all.py): 360×674·360×730·
  390×844 × 21상태(모험 HUD, 캐릭터 능력/직업/스킬 3종, 가방·필터·
  세트·일괄분해 확인·물약 구매·상세 팝업, 동료, 퀘스트 메인/일일/
  지역이동, 설정, 전체지도/지도, 토스트, 확인 다이얼로그) 캡처
  63장 + ui-audit-audit-after.json Computed 전수. 전 상태
  overflowX 0, 404 0 (ERR_FAILED 11건은 감사 스크립트가 의도적으로
  차단한 enemies/world 팩). 재렌더에서 발견한 잔여 이탈
  (확인 버튼 48px/14px, 상세·필터 버튼 12px, 다이얼로그 닫기 34px,
  objective 카드 radius 22, 팝업 노트 10.5px)은 선택자 우선순위
  보정으로 수정 후 재실측: 확인/상세/필터 버튼 44px·12.5px,
  다이얼로그 닫기 44×44, objective radius 12·padding 7px 8px,
  팝업 노트 11px, 가방 셀 58px(390×844는 64px) 유지.
- NOT_TESTED: 실기기 주소창 전환·터치, 실행 URL 실기기 로딩,
  ChatGPT 독립 QA, Design Freeze 검증기, Actions. 단위 테스트는
  CSS 전용 변경이라 재실행 NOT_TESTED (직전 104/104).
- 캡처: audit-after-*-{360x674,360x730,390x844}.png 63장,
  ui-audit-audit-after.json, 기존 after2/after3/compare 캡처.
승인 전 병합·배포 금지. 운영 r137 유지.

## ce210fc 실행 후보 갱신 + 최종 QA (2026-12-29)
- 원형 버튼 캡슐화·하단 활성 동기화(ce210fc) 반영 빌드로 실행 후보 갱신:
  JS 파트 16개 커밋 11aae8a, execution.html 로더가 해당 SHA 파트 로드.
- PASS: tsc --noEmit + Vite build, 단위 테스트 104/104.
- PASS(직전 ce210fc 재렌더): 360×674·360×730·390×844 × 21상태
  overflowX 0·404 0, 동료/설정 버튼 72×44 캡슐, 하단 활성 5메뉴 일치,
  가방 셀 58px·행간격 2px·긴 이름 2줄 유지, 전투 안내 문구 0건.
- Actions NOT_TESTED: 워크플로가 pull_request branches [develop]만
  대상으로 하고 PR #17 base는 work/qa034-character-mobile이라
  build-and-unit 체크가 실행되지 않음(total_count 0, Supabase Preview
  skipped만 존재). 로컬에서 동일 명령(npm test, npm run build) PASS로 대체 확인.
- NOT_TESTED: 실기기 주소창 전환·터치, 실행 URL 실기기 로딩,
  ChatGPT 독립 QA, Design Freeze 검증기.
승인 전 병합·배포 금지. 운영 r137 유지.
