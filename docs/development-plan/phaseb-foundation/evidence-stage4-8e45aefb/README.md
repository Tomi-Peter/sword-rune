# Stage 4 최종 보정 검증 증거 (소스 `8e45aefb`)

- Draft PR #40 — https://github.com/Tomi-Peter/sword-rune/pull/40 (base `feature/ui-stage3-bag-20261231`, 병합·배포·Stage 5 없음)
- 직전 소스 `a6948cd416f468ba71882886a04de5afa494e21e` (패키지 `phase1/qa/stage4-a6948cd4/`, HEAD `6be1489d3a7b5edfe76b5622bbbbff8e9441f9f1`) → **소스 커밋 `8e45aefb569d9a0aea932aaedf4c268e61b8a37c`** → 패키지 `phase1/qa/stage4-8e45aefb/`
- 변경 파일 1: `phase1/src/main.ts` (+15/−4, 19 changed lines; `main-ts.diff`)
- 승인 시안 `468b2222` + 증분 `c89592b9`(승인 기록 `344555ff`)는 수정하지 않음. CSS·index.html·로직·밸런스·세이브·에셋·PR #41·main·gh-pages·Freeze·문서 무변경.

## 1. 수정 내용 — 캐릭터 모달의 빈 footer DOM 제거 (c89592b9 `footer.remove()`)
-  문제: 캐릭터 모달(`character-modal`)에 `<footer class="foot" id="modalFoot" hidden>` 이 `display:none, 0×0, 0 children` 으로 DOM 에 남아 있었음. 승인 목업 `c89592b9` 는 캐릭터 화면에서 `footer.remove()` 로 요소 자체를 제거한다. 동결 검증기(PR #41)는 character 4뷰포트에서 `structure_matches_baseline`·`geometry_within_tolerance`·`forbidden_absent`·`computed_styles_match_baseline`·`character_footer_absent` 5검사 × 4 = 20 failed.
- `GameScene.modalFootRef: HTMLElement | null = null;` 필드 추가 — DOM 에서 떼어낸 `#modalFoot` 참조 보존.
- `showModal()` — `document.getElementById('modalFoot')` 대신 `this.modalFootRef ?? document.getElementById('modalFoot')` 를 사용하고, 참조가 DOM 에서 분리되어 있으면 `body.insertAdjacentElement('afterend', modalFoot)` 로 `#modalBody` 바로 뒤(원래 자리)에 재부착한 뒤 `hidden = true; innerHTML = '';` 초기화.
- `applyCharacterDraft()` — `footEl.innerHTML = ''; footEl.hidden = true;` 에 더해 `footEl.remove()` 로 DOM 에서 분리(참조는 `modalFootRef` 에 보존). 실측 높이(`--draft-paper-h`/`--draft-layout-h`)는 기존과 동일하게 footer 가 있는 468b2222 레이아웃에서 먼저 측정한 뒤 제거.

## 2. 동결 PR #41 검증기 — PASS (exit 0)
- `verify_design_lock.py` SHA-256 `0d2e9e1dcad5e862901580eaa09806682e84291fad74ffee330124890d58c72f`
- `design-lock.stage4.json` SHA-256 `5f436ea8518f9b88e9dd8e02eab5802798e5ee9b35a7abaef8c3dca6ee6a9be8`
- 결과: **verdict PASS · exit 0 · summary `{viewport_screen_pairs: 12, passed_pairs: 12, failed_checks: 0}` · assets PASS** (`frozen-verifier-proof-8e45aefb.json`, 스크린샷 24장 `frozen-verifier-screens/`)
- 직전 `6be1489d`/`stage4-a6948cd4` 결과(FAIL 8/12, character 4뷰포트 20 failed)와 비교: character 4쌍만 FAIL 5→0, 나머지 8쌍(jobs 4·skills 4)의 36개 체크 값 전부 동일. 예외·허용오차 추가/변경 없음.
- 검증 대상은 이 패키지의 완전한 빌드(dist 179파일 + assets-b 35파일, 직전 패키지와 동일 조건).

## 3. 모달 전환 Playwright 검증 (`switch.json`, `switch-<vp>.png`)
4뷰포트(390×844·320×568·360×674·844×390)에서 동일 시퀀스 실행 — **콘솔 오류 0 (4/4)**:

`캐릭터(열기) → 직업·전직 → 캐릭터 → 스킬 → 가방 → 캐릭터 → 스킬 초기화 확인 대화상자 → 캐릭터 → (모달 닫고) 가방`

| 화면 | #modalFoot DOM | 부모/위치 | 표시 | footer 버튼 (hit·44px) |
|---|---|---|---|---|
| character (모든 진입 4회) | **없음** (`getElementById` null, `.foot` 0) | — | — | 0 |
| jobs | 있음 | `#modal` / `#modalBody` 바로 뒤 | 표시 | 직업 변경·1차 전직 (둘 다 hit ✓, ≥44px ✓) |
| skills | 있음 | `#modal` / `#modalBody` 바로 뒤 | 표시 | 추천 스킬 빌드·초기화·강화 (hit ✓, ≥44px ✓) |
| bag | 있음 | `#modal` / `#modalBody` 바로 뒤 | 표시 | 자동 장착·잉여 일괄 분해·세트 자세히 (hit ✓, ≥44px ✓) |
| dialog(스킬 초기화 확인) | 있음 | `#modal` / `#modalBody` 바로 뒤 | `hidden`(버튼 0) | — |

4뷰포트 모두 동일 결과.

## 4. 빌드·테스트 (`tsc.log`·`build1.log`·`build2.log`·`vitest.log`·`distA.sha`·`distB.sha`)
- `npx tsc --noEmit` exit 0 (오류 0)
- `npx vite build` exit 0 · 경고 0 (2회) · 같은 소스 2회 빌드 dist **179파일 SHA-256 전부 동일**
- 직전 빌드(`a6948cd4`)와 diff: `dist/index.html` 과 js 청크 1개(`assets/index-*.js`)만 변경(예상된 main.ts 번들), 나머지 177파일 동일
- `vitest run` **117/117 PASS** (7 files; localhost DNS shim만 사용)
