# Stage 2 실행 패키지 — 소스 `b1ce0327` (PR #36 Stage 2 최종: 전투 아이콘 5종 승인 원본 · ATB↔본체 가시성 · QA SW 리다이렉트)

모바일 웹 RPG 「검과 룬」 2단계 실제 게임 UI 구현(승인 디자인 `468b2222d69953c22df6fbd8d3ad9e19941a87f3`)의
`phase1/dist/` 산출물을 고정 경로에서 독립 실행하기 위한 QA·검증용 정적 패키지다.
기반은 PR #35 최종 HEAD `e12a3ee9507d6649c0f6d9eb77d4b498fd899481`, 직전 소스 `cef4146b` → `94415263` →
이번 최종 소스 커밋 **`b1ce0327043d04a5e0f1e9efb307a48464a947d9`** (브랜치 `feature/ui-stage2-hud-nav-20261231`, Draft PR #36)을
`npm run build`(tsc --noEmit && vite build; Node v22.24.0, vite 5.4.21, `PATCH_VERSION`·`QA_BUILD`·`BUILD_COMMIT` 미설정)으로 빌드한 결과다.
기존 `phase1/qa/integrated/execution.html`·`phase1/qa/stage1-0f08402/`·이전 패키지 `stage2-cef4146b/`·PR #32/#34/#35/#37/#38 무변경. (이번 라운드 중간 패키지 `stage2-94415263/` 는 최종 패키지로 대체·제거.)
병합·`gh-pages` 배포·3단계 착수·지도 개편·게임 로직/세이브/밸런스/월드 구조 변경 없음.

## 이번 최종 소스 커밋(`b1ce0327`, 부모 `94415263`)

- `94415263` + `b1ce0327` 두 커밋의 합이 이번 Stage 2 최종 수정분이다(변경 2파일: `phase1/src/main.ts`, `phase1/public/qa-sw.js`).
- `b1ce0327`(1파일 main.ts): `avoidBodyHud()` 충돌 판정에 3 CSS px 여유 + `zoomTo` 뒤 480ms 에 더해 카메라 follow lerp 종료(1.3s) 후 `relayoutBattleBodies()` 재확정
  → 직전 94415263 에서 320×568 `battle_multi2` 슬라임 발끝 ↔ ATB 하단 1.9px 접촉 1건 → **9뷰포트 × 4시나리오 = 36/36 케이스 충돌 0**.
- `94415263`(2파일): 아래 1~3번(전투 아이콘 5종 승인 원본, ATB↔본체 HUD 회피, qa-sw.js 리다이렉트 수정).

1. **전투 아이콘 5종 — 승인 468b2222 시안(preview.js `battleTools`)과 대조해 원본 바이트 그대로 적용**

| 버튼 | 승인 시안 경로 | SHA-256 / 바이트 | 런타임 로드 키 | 수정 전 → 후 |
|---|---|---|---|---|
| ① 기본 공격 | `bag-icon/weapon_ice_sword.webp` | `a71f52e7…0da` / 24,220 B | core(lite-menu) `bag-icon:weapon_ice_sword` | SVG 대체 → 승인 원본 |
| ② 회전 베기 | `skill/1.webp` | `dbefa4ec…0d5` / 43,236 B | `SKILL_ICON_DATA[1]` | `skill/2`(뒤바뀜) → `skill/1` |
| ③ 룬 강타 | `skill/2.webp` | `e2dc596e…f51` / 37,942 B | `SKILL_ICON_DATA[2]` | `skill/1`(뒤바뀜) → `skill/2` |
| ④ 새벽의 빛 | `skill/3.webp` | `bc708380…9e1` / 34,820 B | `SKILL_ICON_DATA[3]` | 유지(동일 바이트) |
| ⑤ 물약 | `potion/hpPotion.webp` | `121a2667…5cb` / 36,532 B | core `potion:hpPotion` | SVG 대체 → 승인 원본 |

- `skillIconPng()` byId 매핑을 시안대로 교정(`whirl:1, heavy:2, heal:3`).
- `rebuildSkillButtons()`: 기본 공격은 `bAssetData('bag-icon:weapon_ice_sword')` 가 있으면 `<img class="skillPng" data-b-asset=…>` 로 그린다.
- `refreshPotionBtn()`: placeholder 길이 판정 대신 `bAssetData('potion:'+id)` 유무로 원본 `<img>` / SVG 대체를 가른다.
- 지연 청크(skill-icons 1.34MB)와 core(lite-menu) 팩이 늦게 도착해도 전투 시작 시·도착 시 `rebuildSkillButtons()` 로 교체
  (유휴 콜백이 렌더 부하로 굶주려 SVG 대체가 남던 문제 방지 — 1.2s 폴백 타이머·전투 시작 시 로드 추가).

2. **ATB·프로필 등 HUD ↔ 보스·몬스터·동료 본체 가시성 (320×568 포함 9뷰포트)**

- `charContentWorldBox()`: 프레임의 투명 패딩(좌우 34%씩·위 30%·아래 6%)을 뺀 실제 아트 박스 계산.
- `avoidBodyHud()`: 전투 HUD(프로필·화폐·미니맵·지역 라벨·조작/스킬 버튼·ATB·nav)와 플레이어·다른 몸체의 아트 박스에
  겹치면 가까운 후보 오프셋(최대 ±96 CSS px) 중 처음 겹치지 않는 자리로 최소 이동(못 찾으면 원위치).
- 전투 카메라만 좁은 세로 화면에서 최소 축소: `innerWidth ≤ 340 → 0.78`, `≤ 370 → 0.86`, 그 외 0.98 유지, 가로 0.92 유지(필드 카메라·이동 불변).
- `zoomTo(450ms)` 완료 뒤 `relayoutBattleBodies()` 로 기준 위치(baseX/baseY)에서 다시 확정(`battleId` 토큰으로 다른 전투에 미적용).
- 측정(아트 박스): 수정 전 9뷰포트 중 6개 뷰포트에서 전투 보스/몬스터가 ATB·프로필·지역 라벨과 겹침(320×568 ATB↔보스 2,574.6px² 등)
  → 수정 후 **9뷰포트 × (field·battle_boss·battle_multi3) 본체↔HUD/몸체 충돌 0** (동료 3인 배치 포함).

3. **QA 전용 서비스워커 `phase1/public/qa-sw.js` 만 근본 수정 (운영 `sw.js` 무변경)**

- 원인: `raw.githack.com` 이 자산을 301 → `raw.githubusercontent.com` 으로 리다이렉트한다. 이전 `respondWith(fetch(e.request))` 는
  redirected=true 응답을 no-cors `<img>` 요청에 그대로 돌려줘 Chromium 이 "a redirected response was used for a request whose
  redirect mode is not 'follow'" 로 거부 → warm 재방문에서 에셋 4종 `net::ERR_FAILED`.
- 수정: CORS 로 읽을 수 있는 `fetch(u.href, {mode:'cors', credentials:'omit', redirect:'follow'})` 결과를 새 `Response` 로 재구성해
  redirected 플래그를 지우고(Content-Encoding/Length 제거) 캐시·반환. 캐시에 남은 예전 redirected 응답도 `unredirect()` 로 정리.
- SW 비활성화·캐시 삭제·운영 에셋 fallback 없음. 3뷰포트(`360×674, 390×844, 844×390`) × 4조건(Cold·Warm·Reload·브라우저 종료 후 재실행) **12/12 PASS**
  (증거: `docs/development-plan/phaseb-foundation/evidence-stage2-b1ce0327/stage2-external-check.json`).

## 고정 SHA 실행 URL (raw.githack)

- `https://raw.githack.com/Tomi-Peter/sword-rune/<이 패키지를 포함한 커밋 SHA>/phase1/qa/stage2-b1ce0327/index.html`
- 로컬 정적 서버: 저장소 루트를 서빙하고 `http://127.0.0.1:<port>/phase1/qa/stage2-b1ce0327/index.html` 접속.
- 이 패키지 `index.html` 은 `phase1/dist/index.html` 원문 그대로이며 `<base href="https://tomi-peter.github.io/sword-rune/">` 가 없다.
  경로에 `/qa/` 가 있으므로 빌드 코드의 `IS_QA` 가 true(운영 세이브와 분리, `window.__game` QA 핸들 사용 가능).

## 구성 (206개 파일 + 문서)

| 경로 | 수 | 출처 |
|---|---:|---|
| `index.html`, `manifest.webmanifest`, `icon.svg`, `sw.js`, `qa-sw.js` | 5 | `phase1/dist/` 원문 |
| `assets/` | 164 | `phase1/dist/assets/` 원문(vite 해시 산출물: 159개 복원 원본 에셋 + `title-logo-approved`·`nav-character-approved` + `index-*.js`/`index-*.css`/`skill-icons-*.js`) |
| `assets-b/` | 35 | dist 산출물 2종(`hud-essential-lite.js`, `hud-menu-extra.js`) + 이전 패키지와 동일한 기존 Git blob 33종(입장 후 404 0건) |
| `README.md`, `STAGE2_PACKAGE_MANIFEST.json` | 2 | 문서/매니페스트 |

- `STAGE2_PACKAGE_MANIFEST.json`: 205개 파일 각각의 `bytes`·`sha256`·`git_blob_sha1`·`source`.

## 검증 요약 (Playwright headless Chromium, 이 패키지 경로 `/qa/index.html`)

- `npx tsc --noEmit` 0 오류 · `npm test` **117/117 PASS**(7파일) · `npm run build` **무경고**. 같은 소스 2회 빌드 dist 171파일 SHA-256 **전부 동일**.
- 9뷰포트 `320×568, 360×674, 360×730, 360×740, 390×720, 390×844, 412×915, 430×932, 844×390`:
  Canvas↔HTML 겹침 **9×13=117 케이스 HTML 0 · Canvas 0** · 본체↔HUD/몸체 **충돌 0** · 가방 3버튼 **9×3=27/27**.
- 1단계 타이틀 회귀: 로고 SHA-256 `3604a37f…d520`(111,868 B) 9/9 일치, 세로 8뷰포트 `모험 시작` 중심 오차 0.0px, 가로 844×390 무변경.
- 5종 전투 아이콘 DOM `img.src` 바이트 SHA-256 = 승인 에셋과 일치(위 표).
- 콘솔 오류 0 · 4xx 0 · 운영 origin 요청 0 · 가로 스크롤 0.

상세 실측 JSON·비교 캡처: `docs/development-plan/phaseb-foundation/evidence-stage2-b1ce0327/`,
`docs/development-plan/phaseb-foundation/STAGE2_HUD_NAV_EVIDENCE_20261231.md`, `browser/stage2-*`.
