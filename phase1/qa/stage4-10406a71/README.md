# Stage 4 실행 패키지 — 소스 `10406a71` (PR #39 위 Stage 4: 캐릭터·직업·전직·스킬 승인 디자인 468b2222)

모바일 웹 RPG 「검과 룬」 4단계 — 승인 디자인(`468b2222d69953c22df6fbd8d3ad9e19941a87f3` `docs/development-plan/references/ui-redesign-v1/`)의
`phase1/dist/` 산출물을 고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.

- 기반: PR #39 최종 HEAD `e14fae3981ca5b7575b04e807f7524f468821db8` (`feature/ui-stage3-bag-20261231`, 무변경)
- 이번 소스 커밋: **`10406a710f9674f1409290ec46a8d2b0410bb801`** (브랜치 `feature/ui-stage4-char-job-skill-20261231`, 새 Draft PR, base `feature/ui-stage3-bag-20261231`)
- 빌드: `npm run build` (tsc --noEmit && vite build; Node v22.24.0, vite 5.4.21, `PATCH_VERSION`/`QA_BUILD`/`BUILD_COMMIT` 미설정) — 경고 0, 동일 소스 2회 빌드 dist 179파일 SHA-256 전부 동일
- 기존 `phase1/qa/stage1-*`·`stage2-*`·`stage3-*`·`integrated/`·PR #32/#34/#35/#36/#37/#38/#39 무변경. 병합·`gh-pages` 배포·Stage 5 착수 없음.

## 소스 변경 (변경 4파일 + 신규 승인 아트 8파일, 부모 `e14fae39`)

| 파일 | 변경 요약 |
|---|---|
| `phase1/src/main.ts` | `showHeroPanel` 을 승인 3화면 DOM(character-modal · jobs-modal · skill-modal)으로 재작성. `heroStatsHtml`(paperdoll 6슬롯+전신 중앙+summary+경험치+성장/자동사냥), `heroJobsHtml`(job-picker+jobs-v2 3단계 아트+실수치 job-summary+특화·자동빌드), `heroSkillsHtml`(30노드 트리+37 선행 연결선 `.edge`+skill-info+foot), `layoutHeroSkillTree`, `showBuildPopup`(.pop.build-pop), `showPrereqPopup`, `showSpExchangePopup`. `modalSkillSp`(SP 교환) 헤더 버튼, 탭 `.tab` 전환, `showModal` 클래스 정리 |
| `phase1/src/design-common-ui.css` | Stage 4 보완 섹션 추가(승인 규칙 값 변경 없음): 탭 grid/행 정렬/팝업 `.row` 정리, 경험치 행, 성장/자동사냥, 특화 행, 노드 잠금·MAX, 가로 캐릭터 보정, 토스트가 모달 헤더를 덮지 않게(이 3화면 한정), Stage 3 주석 `*/` 로 인한 vite 경고 1건 수정 |
| `phase1/src/common-ui.css` | 구형 `body #modal .card` 2개 규칙에서 이 3화면 모달만 제외(`:not(.character-modal):not(.jobs-modal):not(.skill-modal)`) — 다른 메뉴 무변경 |
| `phase1/index.html` | `#modalHead` 에 `button.skill-sp#modalSkillSp`(SP 교환, 스킬 탭 전용) 추가 |
| `phase1/src/assets/promotion-art/*.webp` | 승인 468b2222 `promotion-art/*.webp` 8종 원문(전직 1차·2차, 4직업). git blob SHA 8/8 일치, 8종 SHA-256 전부 상이 |

### 승인 468b2222 적용 내역
- **① 캐릭터**: 전신 중앙 확대(`.doll-hero>.full-hero`) + 좌우 6장비 슬롯(좌 투구·무기·신발 / 우 목걸이·갑옷·반지, 등급 프레임 아이콘·+N 배지·탭하면 상세) + `.character-summary`(`.power-card` 전투력·Lv 태그 + 3열 6능력치) + 경험치 행 + `foot` [가방 열기]. 탭 `.tabs>.tab` 단일 테두리.
  승인 시안에 없는 기존 요소(경험치·성장/자동사냥 4행)는 같은 승인 컴포넌트로 보존하고 본문 내부 스크롤로 끝까지 도달.
- **② 직업·전직**: `.job-picker` 4직업 + `.class-grid.jobs-v2` 3단계 카드(기본=캐릭터, 1차·2차=승인 전직 아트, 단계 라벨·태그·Lv.50/300 G·Lv.100/1,500 G 실제 값) + `.job-summary`(실제 `statsFor` 전투력·공격·방어·HP·MP·속도·치명 전→후, 보유 골드) + 특화·자동빌드 보존. `foot` [직업 변경][1차·2차 전직], 조건 미충족 사유 표시.
- **③ 스킬**: `.tree-body>.tree-canvas` 30노드(액티브 8·패시브 17·각성 5) + 선행 `skillTreePrereqs` 그대로 37개 `.edge`(미습득 대상 점선, 프리셋 없음) + `.skill-info`(이름·SP/MP·설명·현재→다음 수치, `선행 N ›`/`선행 없음`) + `foot` [추천 스킬 빌드][초기화][강화] + 헤더 `.skill-sp`(SP 교환). 강화 2회 탭(정말 투자?)·초기화 확인·자동빌드(추천 스킬 빌드 `.pop.build-pop`)·선행 조건 팝업 유지.
- 에셋: 승인 아틀라스 `skill-atlas/atlas.webp`(SHA-256 `8bd59618…`) 동일 + 승인 atMap 10종 좌표(heavy 50/100·whirl 100/0·p_blade 25/0·p_guardstance 50/0·p_runeedge 75/0·p_vital 0/100·p_warriorheart 0/0·awn_atk 75/100·awn_def 50/100·awn_reso 100/100), 나머지 20노드는 기존 승인 아이콘 25종. 신규 에셋 0.

## 고정 SHA 실행 URL (raw.githack)
- `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage4-10406a71/index.html`
- 로컬 정적 서버: `http://127.0.0.1:<port>/qa/index.html` (`/qa/` 경로 → `IS_QA` true, 운영 세이브와 분리, `window.__game` 사용)

## 구성 (214개 파일 + 문서)
| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 172 | `phase1/dist/assets/` 원문 (vite 해시 산출물, 승인 전직 아트 8종 포함) |
| `assets-b/` | 35 | dist 산출물 2종 + 기존 stage3 패키지 blob 33종 재사용(입장 후 404 0건) |
| `README.md`, `STAGE4_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |
