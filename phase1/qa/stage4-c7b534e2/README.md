# Stage 4 P1 수정 실행 패키지 — 소스 `c7b534e2` (PR #40: 캐릭터 전신·6 슬롯 크기 복원)

승인 디자인(`468b2222d69953c22df6fbd8d3ad9e19941a87f3` `docs/development-plan/references/ui-redesign-v1/`)의
`phase1/dist/` 산출물을 고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.

- 직전 패키지: `phase1/qa/stage4-10406a71/` (소스 `10406a71`) — 그대로 유지.
- 이번 소스 커밋: **`c7b534e2ffd4484bd49c0cce651a738fbf2e2d68`** (부모 `10406a71` 위 1커밋, 파일 1개 `phase1/src/design-common-ui.css` 만 변경)
- 빌드: `npm run build` (tsc --noEmit && vite build; Node v22.24.0, vite 5.4.21) — 오류 0·경고 0, 동일 소스 2회 빌드 dist 179파일 SHA-256 전부 동일
- 변경: Stage 4 보완 섹션에 `.character-modal .paperdoll` min-height 3줄(세로 ≥341 / 세로 ≤340 / 가로) 추가.
  승인 규칙 값·로직·밸런스·세이브·에셋·Stage 1~3·타 메뉴 무변경.

## P1 복원 내용
- 원인: 승인 `.character-modal .paperdoll` 은 `flex:1 0 0` 으로 본문 여유 높이를 채우는데, Stage 4 가 아래에 붙인
  경험치 행(`.exp-row`)과 성장/자동사냥(`.growth-section`)이 여유 높이를 먹어 paperdoll 이 min-height(182/143/105px)까지
  줄어들고 본문이 스크롤되지 않았다.
- 수정: 승인 mockup 의 paperdoll 높이를 `min-height:max(182px, calc(100dvh - 430.5px))`(≤340px: `max(143px, calc(100dvh - 420.5px))`,
  가로: `max(105px, calc(100dvh - 279px))`)로 고정 → 전신·6 슬롯이 승인과 동일 크기, 경험치·성장/자동사냥은 본문 내부 세로 스크롤,
  footer `가방 열기` 고정 유지.

## 고정 SHA 실행 URL (raw.githack)
- `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage4-c7b534e2/index.html`
- 로컬 정적 서버: `http://127.0.0.1:<port>/qa/index.html`

## 구성 (214개 파일 + 문서)
| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 172 | `phase1/dist/assets/` 원문 |
| `assets-b/` | 35 | dist 산출물 + 직전 stage4 패키지와 동일 blob 재사용 |
| `README.md`, `STAGE4_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |
