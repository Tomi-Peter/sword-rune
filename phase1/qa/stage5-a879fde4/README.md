# Stage 5 HOLD 통합 수정 패키지 — 소스 `a879fde4` (PR #42, HOLD 수정 · 재검증)

직전 패키지 `phase1/qa/stage5-d97ccdfa/`(HOLD 판정)를 이어받아 **PR #42 HOLD 지시**에 따라 수정한 빌드다.
고정 실행 URL: `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지 커밋 SHA>/phase1/qa/stage5-a879fde4/index.html`

- 소스 커밋 **`a879fde4a71f18486996c2c40b7ee3c1f900d50a`** (부모 `dee4ff550df57ddbbd393318d9d6a27986204c73` 위 1커밋, 브랜치 `feature/ui-stage5-remaining-menus-20261231`, fast-forward)
- 변경 파일 2: `phase1/src/main.ts`, `phase1/src/design-common-ui.css` (`phase1/index.html` 무변경)
- 빌드: `tsc --noEmit` 0 errors · `vite build` 경고 0 · 같은 소스 2회 빌드 dist 179파일 SHA-256 동일 · `vitest run` 117/117 PASS
- 무변경: 게임 로직·밸런스·세이브·기존 에셋·Stage 1~4·지도(mapModal)·index.html·main/gh-pages·PR #32~#41·동결 PR #41 검증기·AGENTS/QA/ROADMAP. 병합·배포 없음(Production Freeze 유지, Stage 5 HOLD 유지).

## 이번 수정 요약 (HOLD 지시 1~7)
1. **미세 스크롤 0px**: 도전(320×568 해금 상태 2px→0), 동료(320×568 2px·360×674 9px·844×390 6px→0), 설정(FPS 행 제거 후 320×568 3px→0).
   콘텐츠가 실제로 넘치는 목록만 내부 스크롤 허용: 퀘스트 `.quest-list`(전 뷰포트), 출석 `.pop-body`(844×390 전용, 승인 기준과 동일),
   설정 `.body`(844×390 전용 17px, 승인 기준과 동일 — 110/93). 가로 overflow 0.
2. **팝업·토스트 중첩**: `#dialogue` z-index 30→6 + 메뉴 모달/팝업 열림 시 NPC 대화 지연(suspend)·닫힘 시 같은 줄 복원(대사·onDone 보존).
   출석 팝업 오버레이 터치 관통 제거(오버레이가 바깥 탭을 받아 팝업만 닫음). 토스트는 모달 헤더 아래(modal-top+54px) 또는 팝업 헤더 아래(--toast-top).
3. **설정**: 사용자 노출 `FPS 표시` 행·`#fpsToggle` 제거(승인 4행 레이아웃). 내부 성능 측정(`fpsMeter`·`save.showFps`·`applyQuality`) 보존. 패치 내역 현재 버전 표기(`span.settings-ver`) 유지(RECOMMENDED_KEEP · PENDING_USER_CONFIRMATION).
4. **도전**: 시련의 탑 도전/소탕 · 현상금 일일/주간 2버튼 카드, 실제 보스 아트(`boss-abyss`, `boss-forest-ent`) 유지(RECOMMENDED_KEEP · PENDING_USER_CONFIRMATION).
5. **동료**: 320px 실제 능력치 2줄 표기 유지 — 잘림 0 · 겹침 0 확인(RECOMMENDED_KEEP · PENDING_USER_CONFIRMATION).
6. **출석**: Day 1~7 선택/잠금 안내/중복 보상 방지/KST 00:00 초기화 재검증.
7. **오디오**: Stage 9.5 이전 오디오 엔진 선행 구현 없음, 오디오 브랜치 병합 없음.

## 구성 (214개 파일 + 문서)
| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 172 | `phase1/dist/assets/` 원문 (vite 해시 산출물) |
| `assets-b/` | 35 | dist 산출물 + 직전 패키지와 동일 blob 재사용 |
| `README.md`, `STAGE5_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |
