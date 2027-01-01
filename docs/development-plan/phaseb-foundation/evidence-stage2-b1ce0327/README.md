# Stage 2 최종 증거 — 소스 `b1ce0327` (패키지 `phase1/qa/stage2-b1ce0327`, 패키지 커밋 `3e4384fff65ef9ce0a99b0d3711ccd706fca95bf`)

- 로드맵 참조: **PR #38 `docs/release-master-roadmap-20261231` HEAD `5e8aa2e81f0b828f254af766056f2c9acf5cb087` — 순번 02번(QA_HOLD → 독립 QA 재검증 요청)**. **독립 QA 승인 전 03번(가방 디자인 적용)~18번(출시) 미착수.**
- 대상 PR #36 `feature/ui-stage2-hud-nav-20261231`(Draft). 승인 디자인 `468b2222d69953c22df6fbd8d3ad9e19941a87f3`.
- 이번 라운드 소스 커밋: `94415263a05596a3a1d61c3c7abfd0430e7ed48d`(main.ts·public/qa-sw.js) → `b1ce0327043d04a5e0f1e9efb307a48464a947d9`(부모, main.ts 1파일 추가).
  그 앞 `cef4146b` 는 직전 제출 본. `5d6ac6d`(중간 패키지 stage2-94415263)는 최종 패키지 커밋 `3e4384f` 에서 제거됨.
- **고정 SHA 실행 URL (raw.githack)**:
  `https://raw.githack.com/Tomi-Peter/sword-rune/3e4384fff65ef9ce0a99b0d3711ccd706fca95bf/phase1/qa/stage2-b1ce0327/index.html`

## 변경 파일과 수정 사유

| 파일 | 사유 |
|---|---|
| `phase1/src/main.ts` | ① 전투 아이콘 5종 승인 원본 적용 — `skillIconPng()` byId 를 시안대로(`whirl:1, heavy:2, heal:3`) 교정, 기본공격=`bag-icon:weapon_ice_sword`·물약=`potion:hpPotion` 을 `bAssetData()` 유무로 판정해 SVG 대체 대신 승인 원본 `<img>` 로 그리고, 지연 청크/코어 팩 도착·전투 시작 시 `rebuildSkillButtons()` 재실행(1.2s 폴백 포함). ② `charContentWorldBox()`(투명 패딩 제외 아트 박스) + `avoidBodyHud()`(HUD·플레이어·다른 몸체 아트박스 회피, 3 CSS px 여유, 최대 ±96 CSS px) + `relayoutBattleBodies()`(zoomTo 480ms·카메라 lerp 종료 1.3s 후 기준 위치에서 재확정) + 좁은 세로 전투 카메라 최소 축소(≤340px 0.78, ≤370px 0.86, 그 외 0.98, 가로 0.92 유지). |
| `phase1/public/qa-sw.js` | **QA 전용 서비스워커만** 근본 수정: raw.githack 301 → raw.githubusercontent 리다이렉트 응답(redirected=true)을 no-cors `<img>` 에 그대로 돌려줘 Chromium 이 거부하던 warm 재방문 `ERR_FAILED` 를, CORS fetch 결과를 새 `Response` 로 재구성(redirected 플래그·Content-Encoding/Length 제거)해 캐시·반환. 운영 `sw.js` 무변경. |

게임 로직·밸런스·세이브·전직/해금·지도·월드 구조·필드 이동 불변. 변경 2파일.

## 검증 결과 (모두 최종 패키지 `stage2-b1ce0327` 실측, 재사용 PASS 없음)

| 항목 | 결과 | 증거 파일 |
|---|---|---|
| 단위 테스트 (vitest) | **117/117 PASS** (7파일) | `stage2-verification.json` |
| TypeScript `tsc --noEmit` | 오류 0 | 〃 |
| `vite build` | 무경고 0 · 같은 소스 2회 빌드 dist 171파일 SHA-256 전부 동일 | 〃 |
| Canvas↔HTML 겹침 (9뷰포트×13=117) | **117/117 PASS** — HTML 충돌 0 · Canvas 충돌 0 · 모달/대화 열림 0 | `stage2-overlap-check.json` |
| 본체(아트박스)↔HUD/몸체 (9×4=36) | 수정 전 7/36 케이스 11건 → **수정 후 36/36 충돌 0** | `stage2-body-check-before.json` / `stage2-body-check.json` |
| 가방 하단 3버튼 (9×3=27) | **27/27 PASS** (한 줄·잘림 0·hit-test·실동작, 콘솔 오류 0) | `stage2-bag-check.json` |
| 9뷰포트 회귀 (타이틀·HUD delta·hit·탭·자동사냥·방치보상·지도·도전·퀘스트·전투) | 0 문제 — 로고 SHA `3604a37f…d520` 9/9, 세로 8뷰포트 중앙 오차 0.0px, 가로 844×390 무변경(centerOffset −191.7, 1단계와 동일) | `stage2-check.json` |
| 전투 아이콘 5종 (9뷰포트×5=45) | **45/45 PASS** — DOM `img.src` 디코드 SHA-256 = 승인 에셋 (아래 표) | `stage2-icons-check.json` |
| 고정 SHA raw.githack 재접속 12조건 | **12/12 PASS** (3뷰포트×Cold/Warm/Reload/브라우저 종료 후 재실행, 콘솔 오류 0·4xx 0·SW `qa-sw.js` 제어 확인) | `stage2-external-check.json` |
| 승인 시안 동일 조건 비교 캡처 | 5뷰포트×필드/전투 10장 (본체·이름표 표시 확인된 상태) | `final-*.png` |
| 수정 전후 비교 캡처 | 4종 (320×568 전투 ATB↔본체, 360×730 전투, 844×390 필드, 아이콘 5종) | `stage2-fix-*.png` |
| 필드 이동·실제 전투 영상 | `stage2-play-field-battle.mp4` (32.9s: 타이틀→필드 이동→이끼 슬라임 무리전→보스 엔트전, 토미·리아·카이·솜이) | 본 폴더 + `browser/` |
| 가방 버튼 실제 조작 영상 | `stage2-bag-actions.mp4` (107개·빈 상태·스크롤·선택·세트 자세히·자동 장착·잉여 일괄 분해) | 본 폴더 + `browser/` |

### 전투 아이콘 5종 (승인 468b2222 preview.js `battleTools` 대조)

| 버튼 | 승인 경로 | SHA-256 / 바이트 | 런타임 로드 키 | 수정 전 → 후 |
|---|---|---|---|---|
| ① 기본 공격 | `bag-icon/weapon_ice_sword.webp` | `a71f52e76ff89157feb8ced955f00046f491d17f1519333a796f1d636d2bf0da` / 24,220 B | core `bag-icon:weapon_ice_sword` (data URL) | SVG 대체 → 승인 원본 |
| ② 회전 베기 | `skill/1.webp` | `dbefa4ec8640e14ed71940196516c2706b99498c21da5cd5e9ea85b61ff6b0d5` / 43,236 B | `SKILL_ICON_DATA[1]` (`skill-icons-D9b5vMjF.js`) | skill/2(뒤바뀜) → skill/1 |
| ③ 룬 강타 | `skill/2.webp` | `e2dc596ebb5632a94575b420c622d731b8ed3be76d2cdc784fbd622b17308f51` / 37,942 B | `SKILL_ICON_DATA[2]` | skill/1(뒤바뀜) → skill/2 |
| ④ 새벽의 빛 | `skill/3.webp` | `bc70838051acec5112bfc95b30ae6971ed8c3cdb14c1fad347f1bda77fef09e1` / 34,820 B | `SKILL_ICON_DATA[3]` | 유지(동일 바이트) |
| ⑤ 물약 | `potion/hpPotion.webp` | `121a2667a45d89d5db70d6fa2ee64be3e36740b0a634568166acbfb2f2e0c5cb` / 36,532 B | core `potion:hpPotion` (data URL) | SVG 대체 → 승인 원본 |

모든 버튼 18×18 CSS px(192×192 원본) `<img class="skillPng">` 표시, 9/9 뷰포트.

### 필드 아트 불일치 3분류 (`stage2-field-art-compare.json`)

| 대상 | 분류 | 실측 근거 |
|---|---|---|
| 잔디 배경 | **② 동일 에셋·스케일 차이 + ③ 구조 차이** | 승인·런타임 모두 `world-bg/meadow.webp` **SHA-256 `61ae52d1…b7f5` 동일**(340,126 B, 1024×1536). 승인 `object-fit:cover`(390×844에서 563×844로 표시) vs 런타임 월드 배치 1560×2340 logical → 체감 배율 **런타임이 약 2.77배 확대**. |
| 우물 | **② 동일 계열·다른 에셋·거의 같은 크기** | 승인 `legacy-world/obj-well.webp`(9f1124eb…, 23% = 89.7×120 @390) vs 런타임 `world:world-b-meadow-well`(98922c60…, 80×89.3 CSS @390) — 위치 (160,287) vs (165,272) |
| 집·소나무 | **① 승인 범위 밖(미반영 아님) + ② 크기 차이** | 승인은 `legacy-world/obj-cottage/pine` placeholder(32%/21%), 런타임은 Phase B B월드 에셋 `world:world-b-meadow-cottage/pine`(집 2채 155×157~180×183, 소나무 107~121 폭) — 승인 시안보다 1.25~1.5배 크게 배치. 스테이지2 승인 범위는 HUD·모달이며 월드 아트 교체는 범위 밖 → 임의 수정 안 함 |
| 캐릭터 표시 크기 | **② 동일 에셋·표시 스케일 차이** | 승인 `legacy-character/hero-knight-f.webp`(dd065a2b…, `img` 박스 62×91 CSS) = 런타임 `hero-knight-f` 동일 바이트. 런타임 아트 박스 41.1×70.1 CSS @390(≈0.77×). `comp-ria`(75c23aa4…)도 동일. 표시 크기 변경은 이동·카메라·전투 밸런스 영향 범위라 미수정 |
| 필드 오브젝트 구성 | **③ 정적 목업 vs 실제 게임 구조 차이** | 승인 목업: prop 3 + actor 2. 런타임: 1560×2340 스크롤 월드 + decor 303개(12종: cottage·well·pine·tree·rock·bush·flowers·mushroom·stump·signpost·lighthouse·portal) + POI(몬스터·NPC·보스·포탈) + 안개/조명 |

### 독립 판정표

| 영역 | 판정 | 근거 / 비고 |
|---|---|---|
| 기능 | **PASS** | 단위 117/117, 가방 27/27 실동작, 9뷰포트 회귀 0 문제, 12/12 SW, 아이콘 45/45 |
| 디자인 일치 | **PASS** | 승인 468b2222 대비 HUD rect 델타 0(9뷰포트), 타이틀 로고·중앙 0.0px, 아이콘 5종 승인 원본. 남는 차이는 실제 데이터 텍스트 길이(`.region` x+14/w−14)와 아래 잔여 항목뿐 |
| 에셋 | **PASS** | 승인 아이콘 5종 SHA-256 일치, 로고 SHA `3604a37f…d520`, 에셋 로딩 실패 0(캐시 콜드 포함), 운영 origin 요청 0 |
| 빌드 재현성 | **PASS** | 2회 빌드 dist 171파일 SHA-256 전부 동일, tsc 0오류, vite 무경고 |
| 성능 | **NOT_TESTED** | 이번 라운드에서 프레임·메모리 벤치 미실시(FPS 미터 UI 표시만 확인). 회귀 없음 판단은 정성적 |
| 실기기 (Android Chrome) | **NOT_TESTED** | 검증은 Playwright headless Chromium(SwiftShader WebGL)만. 캡처 아티팩트(§stage2-capture-artifact-analysis.md)가 실기기에서 재현되는지 미확인 |
| 서버/멀티(online) | **NOT_TESTED** | 범위 밖(이번 수정 없음). 로컬 오프라인만 |

### 잔여 결함·승인 시안 차이

1. 전투 카메라 zoom: 좁은 세로(320→0.78, 360→0.86)에서 승인(0.98)과 다름 — 보스·몬스터 본체 가시성(ATB·프로필·라벨 회피)을 위한 최소 변경(브리프 허용 범위).
2. 필드 아트: 위 3분류 중 ② 스케일·③ 구조 차이는 승인 범위 밖/세계 구조라 미수정.
3. `.region` 라벨: 실제 지역명 텍스트 길이 차이로 x+14·w−14.
4. 드문 비에셋 요청 1건: `…/undefined` (ERR_BLOCKED_BY_ORB, 콘솔 오류 0, 앱 정상) — 최종 URL 12조건 중 1~2회 간헐 관찰, 원인 미확정·재현 비결정적. 에셋 실패 아님.
5. `battle_multi2` 844×390 등에서 일시적 `toast`(시스템 메시지)가 동료 솜이 몸체 위를 스쳐 지나감(측정 대상 HUD 아님).
6. 도망 실패("도망에 실패했다!")는 게임 확률 메커니즘(UI 결함 아님).
7. 캡처 아티팩트(headless WebGL): 게임 결함 아님으로 규명 — 상세는 `stage2-capture-artifact-analysis.md`. 실기기 검증은 NOT_TESTED.

### 무변경 확인

- PR #32 · #34 · #35 · #37(스토리 V2/신규 몬스터) · **#38(마스터 로드맵)** 무변경. 운영 PWA `sw.js`·GH Pages·Production Freeze `30698300` 무변경. 병합·Stage 3 착수 없음.
- `phase1/qa/integrated/execution.html`·`phase1/qa/stage1-0f08402/`·`phase1/qa/stage2-cef4146b/` 무변경.
