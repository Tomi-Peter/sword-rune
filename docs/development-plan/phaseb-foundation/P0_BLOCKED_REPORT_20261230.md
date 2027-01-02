# P0 BLOCKED/FAIL 보고서 — Phase B 부분 CSS 보정 중단

- 판정: **BLOCKED / FAIL** (디자인 일치 FAIL, 기반 구현은 계획 승인 후에만)
- 승인 디자인: `468b2222d69953c22df6fbd8d3ad9e19941a87f3`, `docs/development-plan/references/ui-redesign-v1/`
- 운영 계약: main `d83417018fe080222019789158ba12deed800bc1`
- PR #34 Draft, 브랜치 `feature/ui-redesign-phaseb-20261230`, HEAD `5d2070c5915d197e56558c8decf1ae516b68b412`
- 지도 제외, 엔진/기능/데이터/밸런스/세이브 보존, 병합/배포/Golden 금지

## P0-01 동일성 규명

| 제출 화면 | 실행 URL | 소스 SHA | 패키지 SHA | 런타임 버전 | 빌드 시점 | 에셋 출처 | SW/캐시 |
|---|---|---|---|---|---|---|---|
| compare-field-360x674/730, 390x844 | 로컬 dist 127.0.0.1:4179 캡처 + 승인 preview 합성. 공개 URL 직접 렌더링 NOT_TESTED | fafb4c1 | 8158732, HEAD 5d2070c | QA 핀 SHA 5d2070c (titleVersion) | 2026-12-30 22:26 KST 커밋 | 후보 lite 팩, 운영 fallback 0건(로컬 동일 파일 서빙 실측) | 로컬 캡처 SW 미개입. 공개 URL SW/캐시 NOT_TESTED |
| candidate-360x674-menus.png (감사 시트) | 안정화 후보 실행본 | 2c39065 | a257f35 | 안정화 후보 | 2026-12-30 | 안정화 패키지 | NOT_TESTED |

- 도전 vs 모험 불일치 원인 (추측 아님, 파일·코드 근거): PR #34 후보 index.html:110은 `data-nav="challenge"` 라벨 **도전**이며 compare 이미지 후보 쪽도 도전으로 표시된다(measure.json navLabels 도전/캐릭터/가방/동료/퀘스트/설정). **모험** 표시는 Phase B 이전 안정화 후보(a257f35/2c39065)의 디자인 감사 시트 이미지다. 즉 서로 다른 후보의 이미지가 같은 제출 흐름에 섞인 것이 원인이며, PR #34 실행본 자체의 메뉴 표기 오류가 아니다.
- 재발 방지: 모든 이미지에 후보 SHA·실행 URL·캡처 조건을 캡션으로 고정하고, 공개 URL 직접 렌더링이 NOT_TESTED인 경우 로컬 캡처임을 명시한다.

## P0-02 전수 조사 결과

상세: design-inventory.md (승인 CSS 토큰 26+주입 9, 컴포넌트, DOM 트리, 92경로, 로고, SR_ASSETS 92키), runtime-inventory.md (게임 CSS 5층, 타이틀/HUD/nav 코드 위치, 에셋 체계, 실행 패키지), asset-92-mapping.md (92 전수 대조).

| 승인 경로 | 런타임 경로 | 적용 여부 | 차이 | 수정 방향 | 검증 |
|---|---|---|---|---|---|
| common-ui.css 541행 | app-base+character-g3+common-ui(구)+app+phaseb-stage1 5층 | 부분(값 복사) | 승인 구조 미이식, 중복 셀렉터 42개 충돌 | 단일 design-common-ui.css 이식, phaseb 삭제 | 셀렉터 중복 계수, 실측 |
| preview.js DOM | index.html 정적 셸+main.ts 재렌더 | 부분 | 컴포넌트 구조 불일치 | 승인 구조로 DOM 재구성, id/로직 유지 | 동일 상태 비교 캡처 |
| asset-references 92 | lite 팩/인라인/legacy 파일 | 연결 88, 누락 1, 목업 3 | 로고 누락, 타이틀 축소 3종, public 표면 11경로뿐 | 로고 연결, 팩 공급 구조 확정 | 해시 전수+요청 로그 |
| title/sword-rune-logo.webp | 텍스트 h1 | 미적용 FAIL | 승인 이미지 존재, 게임 텍스트 렌더링 | 실제 바이트 추출·표시 (해시 3604a37f… 확인 완료, 적용은 계획 승인 후) | 해시+화면 |
| 로딩 | 타이틀 버튼 진행률 | 승인 디자인 부재 | 추출본에 로딩 화면 없음 | 기존 로직 유지, 부재 명시 | NOT_TESTED |
| HUD/하단 에셋 | hud-essential-lite | 적용 | 프로필 구조·nav 캡 등 차이 | 승인 구조 이식 | 실측+캡처 |
| promotion-art 8종 | 미사용 | 미적용 | manifest vs 실파일 8/8 불일치 | 원본 확정 전 사용 금지 | 해시 대조 |
| 가방/스킬/동료/퀘스트/출석/도전/설정 | 기존 패널 | 미적용 | 승인 본문 구조 미이식 | 단계별 독립 QA 후 | 착수 금지 |
| 버튼/아이콘/팝업/상태 | 기존 .bigBtn/.sheet 등 | 부분 | 히트44/표면32 패턴 미적용 | 공통 셸부터 이식 | 실측 |

## P0-03 아키텍처 (통합 계획)

1. 단일 CSS: 승인 common-ui.css를 `phase1/src/design-common-ui.css`로 이식(토큰·컴포넌트 원본, 전역 오염·지도·죽은 클래스 제외, 출처 SHA 헤더). `phaseb-stage1.css` 삭제. 이식 범위에서 기존 층 중복 규칙 제거.
2. 컴포넌트: 승인 DOM 구조(title-screen, header.hud/profile/currency, mini-map, region, nav, modal shell)를 게임 DOM에 적용하고 기존 id·게임 로직에 연결. 목업 가짜 데이터/로더 복사 금지.
3. 에셋: 승인 경로 ↔ 런타임 ID 매핑표(asset-92-mapping) 기준, 원본 바이트 해시 검증, 운영 fallback 금지(요청 로그 운영 origin 0건 단언), placeholder로 숨기기 금지.
4. 보존: 엔진/기능/데이터/밸런스/세이브 무변경. 재해석·신규 디자인 금지.
5. 게이트: 기반(타이틀 로고·로딩·공통 프레임/버튼·HUD/하단) 일치와 ChatGPT 독립 QA PASS 전 다른 메뉴 착수 금지.

## P0-04 기반 구현

- 계획 승인 후에만 착수한다. 현재 작업 트리는 HEAD 5d2070c로 복원했고, 중단된 부분 보정 diff는 foundation/uncommitted-partial.patch에 보존만 했다(제출·적용 아님).
- 로고 바이트 추출·해시 일치는 확인했으나 런타임 적용은 하지 않았다.

## 판정 분리

- 기능: 1단계 범위 PASS (단위 117/117 등, 기존 결과 재사용 아님을 명시 — 이번 제출에서 재실행하지 않음, NOT_TESTED로 취급 가능)
- 디자인 일치: **FAIL**
- 에셋 완전성: 88/92 연결, 로고 누락으로 **FAIL**
- 전체: **BLOCKED** — ChatGPT 계획 검토 대기
