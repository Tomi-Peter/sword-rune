# Stage 4 P1 보정 패키지 — 소스 `a6948cd4` (PR #40: 320×568 직업·전직 0 스크롤 · 844×390 지도 모달 14px 추가 겹침 제거)

직전 패키지 `phase1/qa/stage4-eda36089/`(소스 `eda36089`)에서 사용자 지시 2건만 최소 수정한 `phase1/dist/` 산출물을
고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.

- 소스 커밋: **`a6948cd416f468ba71882886a04de5afa494e21e`** (부모 `62da1cec1fb708e4f8acdfdaad6b90677ba9ec97`, 브랜치 `feature/ui-stage4-char-job-skill-20261231`, base `feature/ui-stage3-bag-20261231`)
- 직전 소스: `eda360893b4112df13fac29fd8b15e92c59f19fd` — 이 패키지는 그 산출물 + 아래 2건 보정만 반영.
- 변경 파일 1: `phase1/src/design-common-ui.css` (로직·밸런스·세이브·에셋·타 파일·승인 시안·문서 무변경)
- 빌드: `npx tsc --noEmit` 0 errors · `npx vite build` 경고 0 (Node v22.24.0, vite 5.4.21) · `vitest run` 117/117 PASS · 같은 소스 2회 빌드 dist 179파일 SHA-256 전부 동일

## 이번 보정 2건
1. **320×568 직업·전직(jobs-modal) 9px 내부 스크롤 제거** — 기존 320×568 Option 2 `@media` 블록 안의 세로 간격·패딩만 조정.
   - `.jobs-content`: scrollHeight 188 / clientHeight 179 (9px 스크롤, 마지막 `Lv.50 · 골드 300` 행 잘림) → **179/179 (0px), scrollTop 0, 잘림 0**. footer [직업 변경][1차 전직] 44px 고정 유지.
   - 조정값(이 `@media` 안에서만): `.jobs-content` gap 2→0 · `.job-stage` padding-block 2→1, gap 1→0 · `.job-summary` padding-block 3→2, gap 1→0. 폰트(최소 8.5px)·아트 56px·터치 44px 유지.
   - 360×674·390×844·844×390(이 미디어 밖)은 무변경 — 직전 검증 JSON과 diff 0.
2. **844×390 지도 모달(`#modal.mapModal`) vs 하단 nav 14px 추가 겹침 제거** — 가로 ≤500px 지도 모달 중앙 정렬 규칙에 `--xp-reserve` 14px 예약 추가.
   - R5(`c73502a9` / 소스 `2bc4d678`): 모달 y 8..331, nav 컨테이너 y 326..384 → 겹침 **5px**(레거시, nav 버튼과 0px).
   - 직전 `eda36089`: nav가 14px 상승(312..370) → 겹침 **19px**(R5 대비 +14px, nav 버튼 침범 12px).
   - 보정 후 `a6948cd4`: 모달 y 8..317 (h 309), nav 컨테이너 312..370 → 겹침 **5px**(R5 레거시와 동일, nav 버튼과 **0px**, XP 바와 **0px**).
   - 세로 3뷰포트(320×568·360×674·390×844)는 R5·직전과 모달·nav rect 동일, 겹침 0. 지도 내부 레이아웃·캔버스·기능 무변경.

## 고정 SHA 실행 URL (raw.githack)
- `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage4-a6948cd4/index.html`
- 로컬 정적 서버: `http://127.0.0.1:<port>/qa/index.html` (`/qa/` 경로 → IS_QA true, 운영 세이브와 분리)

## 구성 (214개 파일 + 문서)
| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 172 | `phase1/dist/assets/` 원문 (vite 해시 산출물) |
| `assets-b/` | 35 | dist 산출물 2 + 직전 패키지와 동일 blob 재사용 33 (입장 후 404 0건) |
| `README.md`, `STAGE4_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |
