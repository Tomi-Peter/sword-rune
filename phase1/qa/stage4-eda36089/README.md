# Stage 4 최종 승인 시안 적용 패키지 — 소스 `eda36089` (PR #40: c89592b9 공통 경험치 바·캐릭터·스킬 최종 승인 증분)

승인 증분 시안 `c89592b9e35ae0870a81cfff714bcb7f4d304d25` / 승인 기록 `344555ffa404439aec937173d7b49d9a30e1808b`
(`docs/development-plan/references/ui-redesign-v1/preview-character-xp-final.html`)의 구현 결과
`phase1/dist/` 산출물을 고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.

- 직전 패키지: `phase1/qa/stage4-2bc4d678/` (소스 `2bc4d678`) — 그대로 유지.
- 이번 소스 커밋: **`eda360893b4112df13fac29fd8b15e92c59f19fd`** (부모 `c73502a9c3eed36e59f83b8d06204229e9aa4f4c` 위 1커밋, 브랜치 `feature/ui-stage4-char-job-skill-20261231`, base `feature/ui-stage3-bag-20261231`)
- 빌드: `npx tsc --noEmit` 0 errors · `npx vite build` 경고 0 (Node v22.24.0, vite 5.4.21) · `vitest run` 117/117 PASS (localhost DNS shim, 소스 무변경) · 같은 소스 2회 빌드 dist 179파일 SHA-256 전부 동일
- 변경 파일 4: `phase1/src/main.ts`, `phase1/src/design-common-ui.css`, `phase1/index.html`, `docs/development-plan/MASTER_PROMPT.md`
- 무변경: 게임 로직·밸런스·세이브·에셋·Stage 1~3·타 메뉴·AGENTS/QA/ROADMAP·gh-pages·PR #41/#32~#39·main. 병합·배포·Stage 5 없음.

## 이번 라운드 변경 (승인 c89592b9 범위만)
1. **공통 하단 경험치 바(타이틀 제외 전 화면)**: `#shell > nav` 바로 아래 12px 슬림 레일(`#globalXp.draft-global-xp`, role=progressbar).
   승인 스타일 값 그대로 — 배경 `#20314e`, 테두리 `#bda779` 1px, radius 6px, fill `linear-gradient(#d8bd83,#c8a65c)`,
   중앙 9px/500/10px `EXP 현재 / 필요 (정수%)`(예 `EXP 2,430 / 9,708 (25%)`), 만렙 `EXP MAX`, 0 분모 방어, fill = clamp(cur/need,0,1)×고정 트랙.
   좌우 nav 각 6px 안쪽(14px / ≤340 12px / 가로 12%+6px), bottom `max(4px, env(safe-area-inset-bottom))`.
   하단 기준 앵커만 14px 위로 예약 이동(`--xp-reserve`): nav(58px 높이·터치 44px 유지), modal(dialog·지도 제외), quick-left/right, objective, interactBtn.
   타이틀은 `body.title-on #shell{display:none}` 으로 자동 숨김.
2. **캐릭터 모달**: 승인 목업 `applyCharacterDraft()` 그대로 — 468b2222 레이아웃에서 paperdoll/doll-layout 높이를 실측(`--xp-reserve:0`)해
   `--draft-paper-h`/`--draft-layout-h` 로 고정 후 `draft-character draft-outside`. 모달 내부 XP 행·`가방 열기` 버튼·빈 footer 제거,
   전투력 행 좌측 `Lv.N`·우측 `전투력 N` baseline 그룹 정렬, 남는 높이는 6능력치 2행에 배분, 4뷰포트 무스크롤·치명타 한 줄 유지.
3. **스킬 모달**: `draft-passive-clip` — `.node.passive .nodeart` 17개만 원형 클리핑(`border-radius:50%;clip-path:circle(50% at 50% 50%)`),
   액티브 8·각성 5는 미적용. 승인 시안에 없는 잠금 어둡게/흑백 덮개 제거로 잠긴 24노드도 승인 색상(`#293c5c` 배경·`#8094b1` 테두리, 각성 `#dfb957`),
   미습득 연결선 `.edge.locked-edge` 점선 유지. 노드 30·간선 37·좌표·아틀라스 보존.
4. **문서**: `docs/development-plan/MASTER_PROMPT.md` §12 끝에 c89592b9/344555ff 링크·충돌 정리 정정 블록 추가(최소 수정).

## 알려진 충돌/제한 (승인 기록 준수 — 임의 압축 안 함)
- **320×568 직업·전직**: 하단 XP 바 14px 예약으로 모달이 14px 낮아져 `.jobs-content` 가 `188/179`(9px 내부 스크롤)이 됐다.
  이전 라운드에서 이 뷰포트는 193/193 무스크롤로 맞춰져 있었으나, 승인 기록의 "임의 CSS 압축/추가 스크롤/예외 생성 금지, 충돌 보고"에 따라
  압축·예외를 추가하지 않았다. 360×674·390×844·844×390 은 변화 없음(승인 시안과 동일).

## 고정 SHA 실행 URL (raw.githack)
- `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage4-eda36089/index.html`
- 로컬 정적 서버: `http://127.0.0.1:<port>/qa/index.html` (`/qa/` 경로 → IS_QA true, 운영 세이브와 분리, `window.__game` 사용)

## 구성 (214개 파일 + 문서)
| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 172 | `phase1/dist/assets/` 원문 (vite 해시 산출물) |
| `assets-b/` | 35 | dist 산출물 + 직전 패키지와 동일 blob 재사용(입장 후 404 0건) |
| `README.md`, `STAGE4_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |
