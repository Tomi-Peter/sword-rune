# evidence-stage2-8951ccda — 2단계 실제 게임 UI + HOLD 보완 검증 증거

- 대상: `feature/ui-stage2-hud-nav-20261231` 최종 소스 커밋 `8951ccdaa6160ff2cb4feaf15756baa62d53665b`의 빌드 산출물을 담은 실행 패키지 `phase1/qa/stage2-8951ccda/index.html`.
- 요약·판정표: `../STAGE2_HUD_NAV_EVIDENCE_20261231.md`

## 파일

| 파일 | 내용 |
|---|---|
| `stage2-check.json` | Playwright headless Chromium 9뷰포트(`320×568, 360×674, 360×730, 360×740, 390×720, 390×844, 412×915, 430×932, 844×390`) 실측 전체 JSON: 타이틀(로고 해시·버튼 rect/중심 오차), 필드·전투·도전 measure(rect·computed), 승인 preview 같은 셀렉터 delta, field·battle·quest·modal·card hit-test, 자동사냥 토글 전후, 방치 보상(<5분·2h 정산·수령·재클릭), 6탭 열기/닫기, 미니맵 지도, 도전 4카드·실클릭(bountyDaily 전투), 전투(ATB·스킬 5·배속·큐·도망), 콘솔/4xx/운영 origin/가로 스크롤. |
| `nameplate-check.json` | 필드 이름표 bounding box 충돌 실측 — 5뷰포트(320×568, 360×674, 360×730, 390×844, 844×390) × 12 시나리오(spawn, npc_same_y/above/below/overlap_x, on_monster, monster_same_y, between_two_monsters, on_monster_pair_side, on_long_label_monster, on_boss, near_boss). 각 플레이트 world/CSS box·충돌 면적. **전 시나리오 0건.** |
| `hpbar-pixel-check.json` | matched/clean 캡처 픽셀 실측: `#39d28c`(플레이어 HP) / `#f0715a`(적 HP) bbox — 필드 full HP 58px 폭, 68% HP 38~39px 폭, 전투 적 63px 폭(70%). |
| `stage2-matched-state.json` | 동일 조건 캡처 시 실제 세이브/전투 상태(레벨 11, 골드 1,619, 정수 232, HP 68%, MP 68%, 자동사냥 ON, 물약 ×4, 적 이름표/ATB/스킬/배속). |
| `stage2-compare-*.png` (13) | 승인 468b2222 preview(좌) vs 실제 게임(우) — field 4, battle 2, challenge 2, quest 2, bag-shell 1, title 2. |
| `stage2-matched-*.png` (10) | **동일 조건** 비교: field·battle × 5뷰포트(320×568, 360×674, 360×730, 390×844, 844×390). 승인 목업과 같은 캐릭터 상태·몬스터·전투 상태·해상도로 정렬. |
| `stage2-nameplate-npc-*.png`, `stage2-nameplate-monster-*.png` (10) | 겹침 방지 동작 캡처: 이름표가 겹치는 위치에 서면 리아/몬스터 이름표가 행 오프셋으로 비켜남(5뷰포트). |
| `stage2-compare-manifest.json`, `stage2-matched-compare-manifest.json` | 비교 캡처 좌/우 원본 경로. |
| `STAGE2_PACKAGE_MANIFEST.copy.json` | 실행 패키지 매니페스트 사본(205파일 bytes·sha256·blob sha1). |
| `stage2-external-check.json` | (별도 커밋) 고정 SHA raw.githack 외부 URL Playwright 검증 결과. |

같은 비교/이름표 PNG 는 워크스페이스 `browser/stage2-*.png` 에도 있다.
