# 검과 룬 전 메뉴 디자인 목업 v1 — PENDING_APPROVAL

- 검토 고정 SHA: `717eb5dd64ce34b46a7c96dcfbdc805f3681f81d` (디자인 전용, 실제 게임 후보 아님)
- [전체 시안 목록](https://raw.githack.com/Tomi-Peter/sword-rune/717eb5dd64ce34b46a7c96dcfbdc805f3681f81d/docs/development-plan/references/ui-redesign-v1/index.html) · [뷰포트별 리뷰](https://raw.githack.com/Tomi-Peter/sword-rune/717eb5dd64ce34b46a7c96dcfbdc805f3681f81d/docs/development-plan/references/ui-redesign-v1/review.html)
- 기준 계획: [UI_REDESIGN_EXECUTION_PLAN_20261229.md](../../UI_REDESIGN_EXECUTION_PLAN_20261229.md)
- r135 가방 B안(네이비·골드·양피지) 기준. r135 운영 커밋 `ed71654d5451adbacec41799d0fe2b1d2c182ae4`, QA-B 후보 `d764d8f6161bed6f80ebd68a00ef4aeaf748c1ae`; [릴리즈 기록](https://github.com/Tomi-Peter/sword-rune/blob/7c580ade27cfff603b2b93ec3ee0ce785378eb48/docs/development-plan/qa/RELEASE_STATUS.md). r135 동일 상태 원본 실캡처 픽셀 대조는 NOT_TESTED. 이 시안이 기존 가방 승인값을 대체하지 않는다.
- 화면 14종(타이틀, 필드, 전투, 가방, 캐릭터 능력치, 직업·전직, 스킬, 동료, 퀘스트, 도전, 지도, 설정, 패치, 결과 팝업). 실제 게임 로직·세이브·PWA· 배포 무변경.

## 디자인 제안
- 공통 CSS: `common-ui.css`; 44px 헤더/닫기 hit, 8px 프레임(기존 릴리즈 기록); 6px gap, 58px nav, 12px body/button, 16px title, 11px small/hero name(제안값). HUD 하단과 모달/내비 간격 분리. 모달 내부 스크롤과 고정 액션. 선택 표시 금색 글자+하단 언더라인, 외곽 금색 사각 박스 제거.
- 프로필 9-slice, 긴 이름 줄바꿈, 화폐/미니맵과 분리, 공격 순서 위쪽, 적 HP/이름표 몸통 위, 44px 전투 액션, MP 대비 개선 제안.
- 퀘스트 네 탭, 보상 일괄 받기; 기존 시련의 탑·보스 러시·현상금·주간 레이드를 도전으로 분리; 지역 이동 지도. 도전/지도 진입은 기존 승인 AGENTS Freeze와 충돌 가능하므로 사용자 화면별 명시 승인 전 구현 금지.
- 설정에서 패치 내역 별도 화면 진입. 타이틀 승인 로고 사용.
- 기존 경량 에셋 86개 재사용. `asset-references.json`에 원본 경량 manifest와 ID/SHA256 기록; 원본 WebP 합계 3,600,284 bytes, SHA256 일치 86/86. 정적 리뷰에서만 5개 JS 파일로 묶음. 게임 런타임 로더 재사용 금지.

## 실제 브라우저 구조 검사
대상: 위 고정 SHA의 review.html, Chromium 실제 iframe CSS viewport. 9 뷰포트 × 14 화면 = 126/126 구조 검사 PASS (2026-12-29). 화면 선택 후 DOM rect, 이미지 complete/naturalWidth, 문서 가로 넘침, HUD-모달/모달-내비/프로필-화폐 교차, 지정 버튼/탭/닫기/내비 터치 크기(44px 기준, subpixel 0.1px 허용) 확인.
| CSS 뷰포트 | 구조 검사 통과 |
|---|---:|
| 320×568 | 14/14 |
| 360×674 | 14/14 |
| 360×730 | 14/14 |
| 360×740 | 14/14 |
| 390×720 | 14/14 |
| 390×844 | 14/14 |
| 412×915 | 14/14 |
| 430×932 | 14/14 |
| 844×390 | 14/14 |
- 누락/미디코딩 img 0, 문서 가로 overflow 0, 위 지정 rect 교차 0, 검사 대상 최소 hit-size 위반 0.
- 360×674 가방: header 44px, body clientH 382 / scrollH 466; profile 하단 약 88.8, modal top 95 / bottom 602 / width 344. 일부 body 스크롤은 정상. 스킬: 모든 크기 노드 30 / 간선 37.
- 브라우저 콘솔 조회: 수집된 오류는 chrome-extension 메타데이터 오류, 페이지 소스 오류는 조회된 범위에서 발견되지 않음. 네트워크 전수·콘솔 전체 세션 무오류 보증은 아님.
- 일부 화면(가방, 전투, 도전, 스킬 등)을 직접 시각 확인. 126 PNG의 기록/비교, 모든 하위 버튼·스크롤·동적 충돌, 실기기, PWA, 성능, 실제 117조합 회귀 테스트: NOT_TESTED. 이 검사는 실제 게임 후보 PASS가 아니다.

## 제한 및 구현 전 조건
- 그래프 30/37은 시각 시안: 실제 전체 스킬 ID/선행 148조건 검증 아님. 일부 아이콘 매핑/잠금·보상·수치·지역/레벨은 예시. 기존 산 아이콘을 도전으로, 투구를 캐릭터로 임시 사용; 최종 에셋 승인 필요. 게임 데이터/해금 조건을 목업 값으로 덮어쓰지 말 것.
- 모든 화면별 사용자 승인 및 Design Freeze 전 실제 코드 변경 금지. 기존 r135 가방 승인값, 최신 AGENTS, QA_FULL_R138 리포트, 승인된 로고 및 실제 현행 소스 기준으로 각 화면 대조한다.
- PR #22 로딩 후보 `f3a16cdfb40033942c28386d4b194ac3ea78638c`는 별도. 사용자 제공 보고상 capture 117/117, 4Mbps 목표 PASS, golden mismatch 21/성능 예산 미승인 verify FAIL/HOLD. 이 시안 사용을 승인으로 해석하지 않으며 golden 갱신, 성능 완화, 병합, 운영/공개 QA 배포 금지.
