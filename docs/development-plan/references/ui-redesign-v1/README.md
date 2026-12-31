# 2026-12-31 Stage 4 디자인 최종 승인 — 한정 Design Freeze 변경

**상태: DESIGN_APPROVED / IMPLEMENTATION_AND_INDEPENDENT_QA_PENDING / STAGE_4_HOLD / NO_MERGE_NO_DEPLOY.**

사용자(Tomi) 명시 승인: “시안 최종 컨펌. 깃헙에 올리고 업데이트 된 시안을 참고하도록 프롬프트줘”. 패시브 아이콘 원형 클리핑은 앞서 명시 승인되었고, 최종 슬림 하단 경험치 바 및 캐릭터 전투력 행 정렬 시안도 이번에 승인되었다. 이 섹션은 **아래 변경 범위에 한해서만** 이전 시안/지시와 충돌 시 우선한다. 다른 화면이나 게임 로직/밸런스의 신규 승인이 아니다.

## 승인 원본 (고정 SHA, 단일 참조 계약)

- 기존 전체 승인 디자인(지도 제외): `468b2222d69953c22df6fbd8d3ad9e19941a87f3` — 그대로 보존.
- 이번 승인된 증분 시안: `c89592b9e35ae0870a81cfff714bcb7f4d304d25`, HTML Git blob `c43fcff67544b9c4f6a34a98dea6c0243ba1041b`.
- [정확한 승인 HTML](https://github.com/Tomi-Peter/sword-rune/blob/c89592b9e35ae0870a81cfff714bcb7f4d304d25/docs/development-plan/references/ui-redesign-v1/preview-character-xp-final.html) · [캐릭터](https://raw.githack.com/Tomi-Peter/sword-rune/c89592b9e35ae0870a81cfff714bcb7f4d304d25/docs/development-plan/references/ui-redesign-v1/preview-character-xp-final.html#character) · [필드](https://raw.githack.com/Tomi-Peter/sword-rune/c89592b9e35ae0870a81cfff714bcb7f4d304d25/docs/development-plan/references/ui-redesign-v1/preview-character-xp-final.html#field) · [전투](https://raw.githack.com/Tomi-Peter/sword-rune/c89592b9e35ae0870a81cfff714bcb7f4d304d25/docs/development-plan/references/ui-redesign-v1/preview-character-xp-final.html#battle) · [스킬](https://raw.githack.com/Tomi-Peter/sword-rune/c89592b9e35ae0870a81cfff714bcb7f4d304d25/docs/development-plan/references/ui-redesign-v1/preview-character-xp-final.html#skills) · [4뷰포트 검토](https://github.com/Tomi-Peter/sword-rune/blob/c89592b9e35ae0870a81cfff714bcb7f4d304d25/docs/development-plan/references/ui-redesign-v1/preview-character-xp-final-check.html).
- 승인 HTML은 원본 `common-ui.css`, `preview.js`, `assets-01.js`~`assets-06.js`를 그대로 로드하는 증분 목업이다. 중간 A/B/초기 XP 시안은 이 증분 범위의 기준이 아니다. 실행 URL은 위 커밋의 고정 SHA를 사용하며 branch HEAD나 기존 불합격 후보를 기준으로 삼지 않는다. UI 원본/에셋을 AI로 재생성하거나 재해석하지 않는다. 목업 HTML/JS의 고정 데모 데이터를 게임 로직으로 복사하지 않는다.

## 승인 변경 범위

1. 경험치 전역 HUD: 타이틀 제외 기존 공통 하단 내비게이션 **바로 아래**에 슬림한 12 CSS px 높이의 단일 바. 얇은 금색 진행 영역과 기존 네이비 배경, 중앙 수치 `EXP 현재 / 필요 (정수%)` (시안 예시 `EXP 2,430 / 9,708 (25%)`). 현재/필요 실제 게임 값 사용; fill = clamp(current/required,0,1) × 고정 트랙 너비. 만렙/0/고레벨·긴 수치·화면 회전에도 겹침/잘림/넘침/높이 변화 0. 만렙은 `MAX` 또는 현행 만렙 표기 계약을 유지하고 0 분모 방어. 승인 목업의 예시 값을 실제 세이브에 넣지 말 것. 기존 6탭과 58px 외곽 높이·아이콘·활성 표시·44px hit target 유지. XP는 nav 좌우 각각 6px 안쪽, 높이 12px; 기존 nav 및 필요한 하단 기준 앵커만 **14px** 위로 이동하고 안전영역을 유지. 배경/미니맵/상단 HUD/내비 디자인 자체 및 기능 변경 금지. 앱 공통 XP 바 추가 외의 다른 화면 재설계 금지.
2. 캐릭터: 하단 `가방 열기` 중복 버튼과 빈 footer 제거, XP는 전역 bar에만 존재. 전투력 행은 좌측 `Lv.11` 레벨 배지, 우측 `전투력 3,519`를 한 그룹으로 명칭·수치 기준선 정렬. 레벨/전투력 숫자는 실데이터. 기존 전신 아트·장비 6종 슬롯 위치/크기·능력치 6개·탭·모달 외관 보존. 하단 여유는 능력치 영역으로 배분, 6능력치 한 줄씩(치명타 포함). 캐릭터 본문 4뷰포트 무스크롤. 경험치/성장 영역/특화/새 대체 버튼을 캐릭터 창에 재추가하지 않는다.
3. 스킬: 승인된 패시브 내부 그림만 `.node.passive .nodeart`에 원형 클리핑(`border-radius:50%;clip-path:circle(50% at 50% 50%)`). 검의 숙련, 룬 각인, 강인한 체력 등 해당 패시브 모두. 원형 프레임·레벨 배지·라벨·노드 좌표·간선·아틀라스의 ID/해시 보존, 액티브/각성 아이콘에 일괄 적용 금지. 자동빌드는 스킬 `추천 스킬 빌드`의 기존 단일 진입점 유지. 특화 제거 및 보너스 미적용·구 세이브 호환 유지. 직업/전직은 기존 승인 및 확정 요구를 보존; 공통 XP 영역으로 기존 scroll/접근성 정책과 충돌하면 임의 CSS 압축/추가 스크롤/예외 생성 금지, 독립 QA와 사용자에게 충돌 보고.
4. 기존 승인/보존: 다른 메뉴·지도·아트·게임 수치·직업 전직 비용/레벨·스킬 30노드/37간선·실제 게임 기능·세이브 유지. 필드에 있는 자동사냥/방치 보상, 스킬 SP 교환/별빛 각성 정상 접근 유지. 특화 영구 제거 결정, 자동빌드 단일화와 기존 스테이지 승인/Freeze 유지. 이번 승인으로 Stage 5 착수, 운영 배포, 병합, ruleset 수정, gate 완화가 허용되지 않는다.

## 시안 검증 범위 (ChatGPT, 2026-12-31)

고정 SHA의 실제 Chromium iframe CSS viewport에서 캐릭터 화면 DOM을 확인했다. 4개 모두 본문 scrollHeight=clientHeight, nav/XP 교차 없음, 전투력 행 overflow 없음, 능력치 overflow 없음. 눈에 보인 전신 rect는 기존 승인 크기와 일치한다. 수치:

| viewport | 전신 w×h CSS px | body clientH/scrollH | nav h / XP h |
|---|---:|---:|---:|
| 320×568 | 156.4×131.6 | 324/324 | 58/12 |
| 360×674 | 178.7×225.6 | 430/430 | 58/12 |
| 390×844 | 197.3×395.6 | 600/600 | 58/12 |
| 844×390 | 129.8×97 | 148/148 | 58/12 |

이 결과는 **목업의 제한된 DOM 실측**이며 실제 게임 QA PASS가 아니다. 실제 PR #40의 동적 경험치, MAX, 모든 화면/상태에서 nav와 XP/모달/전투/팝업 접근성, 전체 44px hit-test, 고레벨 긴 숫자, 실기기·성능·저장·회귀·gate 검증은 아직 미완료. 구현자와 독립 QA는 실제 빌드를 통해 검증해야 한다.

## 구현 및 독립 QA 의무

- 구현: 기존 PR #40에서 최신 HEAD를 확인하고 위 승인 증분만 구현. 기존 원본, 본 시안, 검증기를 임의 수정하여 후보에 맞추지 않는다. 승인 범위 외 화면/로직/에셋 변경과 Stage 5 선행 금지.
- 기준 동기화: 기존 MASTER_PROMPT / Design Lock / QA 문서의 충돌 문구는 **기존 문서의 참조/승인 범위만** 갱신하고, 별도 중복 MASTER_PROMPT 생성 금지. 이 섹션 링크와 고정 SHA를 연결한다. 기존 가방 G1 lock, 기존 검증 기록, 기타 승인 범위는 유지.
- 독립 게이트: 위 명시 승인 증분에 따라 PR #41의 Stage 4 lock/검증기 참조를 독립 QA에서 갱신하고 신뢰 SHA를 고정한다. 기존 허용오차 및 예외를 후보에 맞춰 완화하지 않는다. 승인 원본 자기검증 PASS, 기존 회귀 후보 FAIL, 이전 의도적 결함 10종 및 새 XP 위치/중복/두께·전투력 그룹/정렬·원형 clipping 결함 FAIL, 새 게임 후보 실제 결과를 따로 제출한다. 승인 시안과 동일 데이터 상태 비교 캡처와 실제 렌더 에셋/필수 DOM/기하/스크롤/폰트/스타일/기능·순회·세이브 회귀를 검증한다. FAIL/NOT_TESTED를 PASS나 APPROVED로 바꾸지 않는다. 검증기 변경은 구현자 자체 승인으로 취급할 수 없다.
- 단계: DESIGN_APPROVED만 확정. Stage 4 구현과 실제 동등성·독립 QA 및 별도 승인 전 HOLD; Stage 5 미착수, PR 병합·운영 배포 금지. 

---

## 과거 원본 목업 기록 (아래는 당시의 상태이며 위 승인 변경 범위를 덮어쓰지 않는다)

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
