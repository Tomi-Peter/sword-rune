# Stage 4 R3 실행 패키지 — 소스 `e82f5df1` (PR #40: 체력·마나 단일값 · 320×568 직업·전직 무스크롤 · 스킬 트리 레일 4px · 스킬 아이콘 매핑)

승인 디자인(`468b2222d69953c22df6fbd8d3ad9e19941a87f3` `docs/development-plan/references/ui-redesign-v1/`)의
`phase1/dist/` 산출물을 고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.

- 직전 패키지: `phase1/qa/stage4-f685c4d3/` (소스 `f685c4d3`) — 그대로 유지.
- 이번 소스 커밋: **`e82f5df1ada9d1d427ecde8942d4218b2cc7a041`** (부모 `d84d5440` 위 1커밋)
- 변경 파일 2개: `phase1/src/main.ts` (+6/-3), `phase1/src/design-common-ui.css` (+31/-0)
- 빌드: `npx tsc --noEmit` 0 errors · `npx vite build` 경고 0 (Node v22.24.0) · `vitest run` 117/117 PASS.
- 무변경: 로직(전직 조건·비용·밸런스)·에셋·Stage 1~3·타 메뉴·ROADMAP.

## R3 수정 4건 (승인 468b2222 기준)
1. **캐릭터 체력·마나 단일값**: `체력 fmtNum(s.maxHp)`, `마나 fmtNum(s.maxMp)` — 승인 preview.js:54 `[['체력','746'],['마나','120'],...]`.
2. **320×568 직업·전직 무스크롤**: 폭 ≤340px 또는 세로 ≤620px 에서만 3전직 카드·job-summary·간격을 압축 —
   `.jobs-content` scrollHeight 193 = clientHeight 193, 단계별 성장(전투력·6능력치 비교·요건·골드) 전체 표시.
   다른 3뷰포트(360×674·390×844·844×390) 규칙 무변경.
3. **스킬 `.tree-body` padding-inline 4px (전 뷰포트)**: 승인 `.sr-scroll-live(--sr-scroll-side 4px)` 와 동일 —
   tree-canvas x/폭 승인 일치(320 21/278 · 360 22/316 · 390 22/346 · 844 115.3/317.8).
4. **스킬 노드 아이콘 매핑**: 승인 nodeArt(n,i) 그대로 — atMap 10종 아틀라스 좌표 + 나머지 20종 `skill/((i%25)+1).webp`.
   30/30 노드 승인과 동일(수정 전 19/30 불일치). 아이콘 25종·아틀라스 바이트는 승인과 동일.

## 고정 SHA 실행 URL (raw.githack)
- `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage4-e82f5df1/index.html`

## 구성 (214개 파일 + 문서)
| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 172 | `phase1/dist/assets/` 원문 |
| `assets-b/` | 35 | dist 산출물 + 직전 패키지와 동일 blob 재사용 |
| `README.md`, `STAGE4_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |
