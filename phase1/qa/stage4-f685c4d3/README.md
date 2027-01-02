# Stage 4 R2 실행 패키지 — 소스 `f685c4d3` (PR #40: 승인 468b2222 무스크롤 구조 복원)

승인 디자인(`468b2222d69953c22df6fbd8d3ad9e19941a87f3` `docs/development-plan/references/ui-redesign-v1/`)의
`phase1/dist/` 산출물을 고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.

- 직전 패키지: `phase1/qa/stage4-c7b534e2/` (소스 `c7b534e2`) — 그대로 유지.
- 이번 소스 커밋: **`f685c4d31fe2bc43d32f41de21bee64da0f59b8e`** (부모 `61d82b24` 위 1커밋)
- 변경 파일 3개: `phase1/src/main.ts`, `phase1/src/design-common-ui.css`, `docs/development-plan/MASTER_PROMPT.md`
- 빌드: `npm run build` (tsc --noEmit && vite build; Node v22.24.0, vite 5.4.21) — 오류 0·경고 0,
  동일 소스 2회 빌드 dist 179파일 SHA-256 전부 동일.
- 무변경: 로직(전직 조건·비용·밸런스)·에셋·Stage 1~3·타 메뉴·ROADMAP.

## R2 복원 내용 (실기기 QA HOLD 회귀 수정)
- **캐릭터**: 승인 `character` 구조 복원 — tabs 44 + paperdoll(flex:1 전신·6슬롯 승인 크기) + character-summary + foot [가방 열기].
  경험치는 승인 `power-card` 행 가운데에 미니 바 + 실제 수치로 통합(세로 추가 0). `.growth-section`(별빛 각성·SP 교환·방치 보상·자동사냥) 제거
  — 기능은 스킬 탭(각성 노드·SP 교환)·필드 HUD(방치 보상·자동사냥)에 그대로 존재.
- **직업·전직**: 승인 `jobs` 구조 복원(4직업 + 3전직 카드 + job-summary + foot 2버튼). 2026-12-29 확정에 따라
  특화 메뉴(돌격·수호·신속) 전체 제거 + 특화 보너스 능력치 적용 제외, 자동빌드 중복 버튼 제거(스킬 탭 [추천 스킬 빌드]로 통합).
  `save.specialization` 필드는 호환용으로만 파싱(기존 세이브·스킬 투자 이력 보존, 보너스 미적용).
- **스킬**: 승인 구조·내부 스크롤(30노드·37간선)·강화/초기화/추천 빌드/SP 교환 유지(변경 없음).

## 고정 SHA 실행 URL (raw.githack)
- `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage4-f685c4d3/index.html`
- 로컬 정적 서버: `http://127.0.0.1:<port>/qa/index.html`

## 구성 (214개 파일 + 문서)
| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 172 | `phase1/dist/assets/` 원문 |
| `assets-b/` | 35 | dist 산출물 + 직전 패키지와 동일 blob 재사용 |
| `README.md`, `STAGE4_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |
