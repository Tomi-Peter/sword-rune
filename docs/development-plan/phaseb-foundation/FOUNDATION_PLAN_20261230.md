# Phase B 기반 이식 계획 및 매핑표 (P0 차단 대응)

- 승인 디자인: `468b2222d69953c22df6fbd8d3ad9e19941a87f3`, `docs/development-plan/references/ui-redesign-v1/`
- 운영 계약: main `d83417018fe080222019789158ba12deed800bc1` 루트 AGENTS.md
- 상태: UI 부분 보정 중단, 1단계 FAIL 유지, ChatGPT 독립 QA 전 후속 메뉴 구현 금지, 병합/배포/Golden 금지, 지도 제외

## 1. 제출 이미지 동일성 검증

| 이미지 | 출처 | 소스 SHA | 빌드/실행 SHA | 판정 |
|---|---|---|---|---|
| compare-field-360x674/730, 390x844 (sha256 9cec806d…, 2b3c9722…, 0deb7a58…) | 로컬 dist 캡처(candidate) + 승인 preview 캡처(design) 합성 | fafb4c1 | 실행 패키지 8158732, HEAD 5d2070c | 후보 쪽 하단 메뉴는 **도전** 표시, PR #34와 일치 |
| candidate-360x674-menus.png (디자인 감사 시트) | 안정화 후보 a257f35/2c39065 캡처 | 2c39065 | a257f35 | 하단 메뉴 **모험** 표시 — Phase B 후보가 아닌 안정화 후보 이미지 |

- 불일치 원인 확정: 모험 표시는 안정화 후보(Phase B 이전) 감사 이미지이며, PR #34 실행 후보 이미지가 아니다. 두 후보의 이미지를 같은 제출 흐름에서 혼용해 혼선이 발생했다. 이후 모든 이미지에 후보 SHA와 실행 URL을 캡션으로 고정한다.
- 캡처는 로컬 dist(127.0.0.1:4179) 기준이며 공개 실행 URL 직접 렌더링은 VM 프록시 차단으로 NOT_TESTED였다. 동일 파일 서빙 검증(execution-verify.json: 요청 119건, 운영 fallback 0, navLabels 도전/캐릭터/가방/동료/퀘스트/설정)으로 대체했으나, 이는 공개 URL 동일성 증명이 아니다.

## 2. 승인 원본 vs 런타임 전체 차이 (요약)

- CSS: 승인 common-ui.css 541행/284클래스/토큰 26+주입 9 vs 게임 app-base 569 + character-g3 512 + common-ui(구) 416 + app 1614 + phaseb-stage1 112행 덮어쓰기. 중복 셀렉터 phaseb 62개 중 42개가 기존 층과 충돌.
- DOM: 승인 preview는 화면별 컴포넌트 트리(title-screen/hud/profile/currency/nav/modal shell) vs 게임 index.html 정적 셸 + main.ts 명령형 재렌더, id 중심.
- 에셋 92경로: 연결 88, 누락 1(승인 로고), 목업 전용 3(타이틀 축소판). 단 public 표면 존재는 11경로뿐, lite 팩 29키는 qa 디렉터리에만, legacy 21종은 git untracked 로컬 파일 의존.
- 전직 아트: manifest vs 실파일 8/8 불일치 — 원본 확정 전 사용 금지 (3단계 전 결정 필요).
- 로딩 화면: 승인 추출본에 부재. 게임 로딩(타이틀 버튼 진행률)은 기존 로직 유지가 유일한 근거이며, 승인 로딩 디자인은 NOT_TESTED/부재로 기록한다.
- 승인 상태 표기 상충: 파일 내부 PENDING_APPROVAL/PROPOSED 표기와 지정 승인 SHA 468b222의 관계는 로컬 파일만으로 NOT_TESTED. 지정 SHA를 기준으로 하되 이 상충을 숨기지 않는다.

## 3. 이식 계획 (CSS 덧씌우기 중단)

1. 승인 common-ui.css를 `phase1/src/design-common-ui.css`로 이식한다. 토큰·컴포넌트 규칙 원본 유지, 전역 오염(*, html/body)·지도·죽은 클래스 제외, 출처 SHA 헤더 명시.
2. `phaseb-stage1.css` 삭제. 이식 컴포넌트 범위(타이틀/HUD/nav/모달 셸)에서 기존 층 중복 규칙이 이기지 않도록 정리한다.
3. DOM을 승인 구조로 맞춘다: title-screen(title-bg/title-logo 이미지/subtitle/title-scene/title-actions), header.hud(profile/currency), mini-map, region, nav 6개, 모달 셸(mhead/close/body). 기존 id·로직 연결 유지, 가짜 데이터 복사 금지.
4. 승인 로고 실제 바이트 추출·연결, 텍스트 로고 제거, 해시 검증.
5. 에셋 완전성 게이트: 92경로 해시 대조 스크립트 + 요청 로그 운영 origin 0건 + 레지스트리 해시 비교를 증거로 제출.
6. 단계 게이트: 기반(타이틀·로딩·공통·HUD) ChatGPT 독립 QA PASS 전 메뉴별 후속 구현 금지.

## 4. 컴포넌트 매핑표

| 승인 컴포넌트 | 게임 런타임 | 연결 방식 | 상태 |
|---|---|---|---|
| .title-screen/.title-logo | #titleScreen/#titleLogo | DOM 재구성 + 로고 이미지 import | 이식 중 |
| .title-actions .btn.primary | #titleStart | 기존 로딩 상태 기계 유지 | 이식 중 |
| .version | #titleVersion | patch-notes 단일 소스 | 유지 |
| header.hud/.profile/.portrait | #hudLeft/#profile/#portraitWrap | 승인 구조로 재구성, refreshHud 연결 | 이식 중 |
| .currency/.money | #goldPill | 기존 1회 생성 로직 유지 | 이식 중 |
| .mini-map/.region | #minimap/#regionLabel | canvas drawMinimap 유지 | 이식 중 |
| .nav button×6 | #nav .navBtn | 도전/캐릭터/가방/동료/퀘스트/설정, 승인 아이콘 | 이식 중 |
| .round.hud-auto/.hud-idle | #autoHuntHud/#idleHud | 실제 상태·수령 로직 | 유지 |
| .objective | #questChip | 퀘스트 실제 데이터 | 이식 중 |
| .modal/.mhead/.close/.body/.foot | #modal/#modalHead/#modalClose/#modalBody | 셸 구조 일치, 본문은 단계별 | 셸만 이식 |
| .actor .name/.hp | Phaser 이름표/heroBar | 11px/800 네이비 칩, 58×5 HP | 이식 중 |
| 가방/캐릭터/직업/스킬/동료/퀘스트/출석/도전/설정 본문 | 기존 패널 | 단계별 독립 QA 후 | 착수 금지 |
| 지도 | 기존 지도 | 승인 제외 | 변경 금지 |

## 5. 판정 원칙

- 디자인 미반영 상태에서 기능 테스트만으로 완료 선언 금지.
- 모든 결과 PASS/FAIL/NOT_TESTED 분리, 이미지마다 후보 SHA·실행 URL 캡션 고정.
