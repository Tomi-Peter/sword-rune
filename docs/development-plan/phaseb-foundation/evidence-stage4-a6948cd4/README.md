# Stage 4 P1 보정 검증 증거 (소스 `a6948cd4`)

- Draft PR #40 — https://github.com/Tomi-Peter/sword-rune/pull/40 (base `feature/ui-stage3-bag-20261231`, 병합·배포·Stage 5 없음)
- 직전 소스 `eda360893b4112df13fac29fd8b15e92c59f19fd` (패키지 `phase1/qa/stage4-eda36089/`) → **소스 커밋 `a6948cd416f468ba71882886a04de5afa494e21e`** → 패키지 `phase1/qa/stage4-a6948cd4/`
- 변경 파일 1: `phase1/src/design-common-ui.css` (로직·밸런스·세이브·에셋·타 파일·승인 시안 `468b2222`/`c89592b9`·문서 무변경)

## 1. 320×568 직업·전직(`jobs-modal`) — 9px 스크롤 제거 (Option 2 무스크롤 유지)
- 기존 320×568 Option 2 `@media (max-width:340px), (max-height:620px) and (orientation:portrait)` 블록 **안의 세로 간격·패딩만** 조정:
  `.jobs-content` gap 2→0 · `.job-stage` padding-block 2→1(`padding:1px 2px`), gap 1→0 · `.job-summary` padding-block 3→2(`padding:2px 5px`), gap 1→0
- 실측 (`check320-before.json` / `check320-after.json`, Lv.50·1,619G 포함 5개 상태):

| 상태 | before `.jobs-content` sh/ch | after sh/ch | before 잘림 요소 | after 잘림 | after scrollTop(최대 스크롤 시도 후) |
|---|---|---|---|---|---|
| Lv.50 · 300G | 188 / 179 | **179 / 179** | 7 | **0** | **0** |
| Lv.50 · 1,619G | 188 / 179 | **179 / 179** | 7 | **0** | **0** |
| Lv.11 · 1,619G | 188 / 179 | **179 / 179** | 7 | **0** | **0** |
| Lv.199 · 999,999G | 188 / 179 | **179 / 179** | 7 | **0** | **0** |
| Lv.200 · 999,999G | 188 / 179 | **179 / 179** | 7 | **0** | **0** |

- 최소 글자 크기 8.5px 유지(before=after), 텍스트가 `.jobs-content` 밖으로 나감 0, 내부 overflow 클립 요소 0.
- footer `[직업 변경]` `[1차 전직]` 각 **44×143.5px** 고정(변경 없음), footer는 모달 안. `.jobs-content`와 footer 간격 3px.
- 비교 캡처: `compare-320x568-jobs-before-after.png` (좌 before / 우 after), 원본 `cap-320x568-jobs-before.png`·`cap-320x568-jobs-after.png`
  - before: 마지막 `Lv.50 · 골드 300 / 보유 1,619 G` 행이 footer에 8.8px 잘림. after: 4행 모두 완전 표시, `.job-summary` bottom 423 = `.jobs-content` bottom 423.

## 2. 844×390 지도 모달(`#modal.mapModal`) vs 하단 nav 겹침 — R5 대비 14px 회귀 제거
- 가로 ≤500px 지도 모달 중앙 정렬 규칙(`#modal.mapModal,#dialogue,#itemSheet{top…,max-height…}`) 위에 `#modal.mapModal` 전용으로
  `--xp-reserve`(14px)를 top·max-height 에 함께 예약. 지도 내부 레이아웃·캔버스·기능은 무변경(`#dialogue`·`#itemSheet` 무변경).

### 844×390 실측 (rect px, `map-844x390-*.json` · `map-overlap-matrix-4vp-r5-cur-after.json`)

| 빌드 | 모달 rect | nav 컨테이너 rect | 겹침(모달∩nav 컨테이너) | nav 버튼 겹침 | XP 바 rect | 겹침(모달∩XP) |
|---|---|---:|---:|---:|---|---:|
| R5 (`c73502a9` / 소스 `2bc4d678`) | y 8..331 (h 323) | y 326..384 | **5px** (레거시) | 0px (버튼 top 333) | 없음(R5엔 XP 바 없음) | – |
| 직전 `eda36089` | y 8..331 (h 323) | y 312..370 | **19px** (+14px) | 12px (버튼 top 319) | y 374..386 | 0px |
| 보정 후 `a6948cd4` | y 8..317 (h 309) | y 312..370 | **5px** (R5와 동일) | **0px** (버튼 top 319) | y 374..386 | **0px** |

- 결론: 14px 추가 겹침은 제거되어 R5의 레거시 5px 겹침과 정확히 같아졌다. 남은 5px은 nav 컨테이너의 상단 패딩(2px)·라운드 영역 안이며
  실제 nav 버튼과는 0px 겹침(R5와 동일하게 버튼은 침범하지 않음). XP 바와 0px.
- 보정 후 모달 body(67..309)는 nav 위 가시 영역(312) 안에 완전히 들어오며, 직전에 nav 뒤 19px까지 숨어 있던 부분이 정리됨.
  지도 캔버스/레이아웃 규칙은 그대로(모달 최대 높이 여유만 14px 조정).
- 세로 3뷰포트(320×568·360×674·390×844): R5·직전·보정 후 **모달·nav rect 완전 동일**, 겹침 0, XP 바 겹침 0 (표: `map-overlap-matrix-4vp-r5-cur-after.json`).
- 비교 캡처: `compare-844x390-map-r5-cur-after.png` (좌 R5 / 중 직전 eda36089 / 우 보정 후), 원본 `map-844x390-r5.png`, `map-844x390-before-eda36089.png`, `map-844x390-after.png`

## 회귀 검증 (after, 4뷰포트)
- `verify-after-<vp>.json`: 직전 검증과 같은 자동 판정 스크립트로 재촬영. 콘솔 오류 0 · 4xx 0 · `webglcontextlost` 0 (4/4).
- `verify-after-vs-eda36089-diffs.json`: 직전 `verify/*.json` 대비 차이는 **의도한 `.jobs.jobsContent.sh` 188→179 (320×568, `jobs`·`jobs_lv50`) 2건과
  시간 의존 토스트 표시 상태(toast.display 등, 레이아웃 값 아님)뿐**. 승인 시안 대조(design_character/design_jobs/design_skills/design_field/design_battle/design_title)·
  캐릭터·스킬·HUD·하단 탭·팝업 지오메트리 diff **0**.
- 직업: 360×674 285/285, 390×844 455/455 (0 스크롤 유지), 844×390 265/97 (직전 동일 내부 스크롤).
- 캐릭터 본문 무스크롤: 320 324/324 · 360 430/430 · 390 600/600 · 844 148/148.
- 스킬: 노드 30(액티브 8·패시브 17·각성 5) · 간선 37 · 패시브 17 원형 클리핑 · 잠긴 24노드 `#293c5c`/`#8094b1`(각성 5 `#dfb957`).
- 하단 XP 바: h 12px, bottom 4px, 4/4 뷰포트 유지.

## 빌드·테스트
- `tsc.log`: `npx tsc --noEmit` 0 errors (exit 0)
- `build1.log` / `build2.log`: `npx vite build` exit 0 · 경고 0 (Node v22.24.0, vite 5.4.21)
- `distA.sha` / `distB.sha`: 같은 소스 2회 빌드 dist 179파일 SHA-256 전부 동일 (`dist-reproducibility.txt`)
- `vitest.log`: `vitest run` 7파일 **117/117 PASS** (localhost DNS shim만, 소스 무변경)

## NOT_TESTED / 남은 일
- 실기기(iPhone/Android), 성능/FPS/메모리, 독립 QA 게이트(PR #41 `verify_design_lock.py`) — 이번 라운드는 대상 아님.
