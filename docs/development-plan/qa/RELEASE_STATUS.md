# Sword & Rune — 릴리스 상태 (RELEASE_STATUS)

- 최종 갱신: 2026-12-28 22:20 KST (기록자: QA·Release Manager)
- 이 문서는 운영 지시서 §7(업무 연속성)에 따라 세션과 무관하게 GitHub 최신 상태에서 재개할 수 있도록 유지한다.
- 상시 모니터링(웹훅·스케줄러)은 없다. 아래 값은 기록 시점에 GitHub API·라이브 URL을 직접 조회한 스냅샷이다.

## 1. 현재 운영 버전

- **라이브: r135** — https://tomi-peter.github.io/sword-rune/
- `gh-pages` HEAD: `ed71654d5451adbacec41799d0fe2b1d2c182ae4` (PR #4 병합 커밋)
- 서비스 워커: `sw.js` `CACHE = 'sword-rune-v135'` (SHA-256 `d6e79e9294b3abeef65bf9a43d5e68f5c1b2cc40fe5fac6f76e755c2dcc09b72`)
- `index.html` SHA-256: `6b1187d384f4fca2d8f69795c9982fd782a2fb9d0e048cfe938d9941024e2e16` (gh-pages `ed71654` == 라이브 URL 2026-12-28 22:02 KST 실측)
- GitHub Pages 최신 빌드: `status=built`, `commit=ed71654…`, `updated_at=2026-12-28T13:00:43Z`
- 직전 운영: r134 `c88cf0b956217cc81b29dce576cb5e4fb3e5fff7` (`index.html` SHA-256 `337a5b9645440ed5372e949b7b61e0332615a30fadc5f50025841085e50859d4`)

## 2. 작업 중인 PR 및 후보 SHA

| 항목 | SHA / 상태 |
|---|---|
| PR #3 `ci/qa-gate-stage2` (CI Stage 2) | 머지 완료 `a08a074fad46949995d6921e1fe4d6ef8f45ad14` |
| PR #2 `work/qa033-bag-css` (QA-033 QA-B, r135 후보) | 후보 `d764d8f6161bed6f80ebd68a00ef4aeaf748c1ae` → develop 머지 완료 |
| `develop` HEAD | `5ab63d681ae93b9147e87061d47d00d1c032c632` (`Merge PR #2: QA-033 bag CSS r135`) |
| r135 배포 커밋 `work/r135-deploy` | `bebcefc44e535aa586d85cdf1a95f953a3c963c9` (부모 `c88cf0b`, +27/-0 `index.html`, `sw.js` v134→v135) |
| PR #4 `work/r135-deploy` → `gh-pages` | 머지 완료 `ed71654d5451adbacec41799d0fe2b1d2c182ae4` (부모 `c88cf0b` + `bebcefc`) — https://github.com/Tomi-Peter/sword-rune/pull/4 |

- `develop` HEAD `Sword-Rune build and unit QA` 체크런: `completed / success` (기록 시점)
- 로컬 검증(develop `5ab63d6` 체크아웃): `restore-assets.mjs --fetch` 159개 에셋 SHA-256 검증 PASS, `vitest run` 104/104 PASS, `tsc --noEmit && vite build` PASS.

## 3. 사용자 승인 범위

- 사용자 승인: **r135 병합·배포 승인 완료** — Level 1(UI·CSS) **가방 한정 CSS** 변경.
  - QA-033 QA-B 최소 수정 4가지: `#modalBody:has(.bag2)` padding `1px 2px 0`, `.bag2` border 8px, `.bag2Head` 44px 고정, `.bag2 .battleNotice{display:none}`, 하단 여백 11px.
  - 함께 반영: `BAG-R134-01/02` 가방 상세 팝업 닫기(`✕`) 가시성·모달 오프셋 보정(c1333ee, QA-A 대응 승인 범위).
- **배포 범위 = r134 운영 빌드 + 위 가방 CSS 델타(+sw v135)** 이며, `develop` HEAD 전체 빌드를 배포한 것이 아니다.
  - `develop` `5ab63d6`에는 r135 승인 범위 밖의 통합 후보(character G3 `0c32655`, 전투 `BTL-R134-01~06` `10b91cf`, 캐릭터 G2 `965ab95` 등)가 함께 들어 있어 `gh-pages`에 배포하지 않았다.
  - 참고(미배포 빌드 파이프라인 확인): `develop` 전체를 빌드하면 `character-g3.css` 임포트로 `assets/index-DjthIx6m.css`가 분리 생성되고 `phase1/make_deploy.py`는 `dist/assets/*.css`를 복사하지 않아 링크가 깨질 수 있다. 차기 통합 배포 전 뮤즈 확인 필요.

## 4. QA 결과 및 증거 (Level 1, 라이브 r135)

실측 환경: Playwright headless Chromium(캔버스 폴백), 390×844, is_mobile·has_touch, Android Chrome UA, 2026-12-28 22:0x KST, `https://tomi-peter.github.io/sword-rune/`.

| 항목 | 판정 | 실측 |
|---|---|---|
| 라이브 로드·콘솔/네트워크 오류 0 | PASS | console error 0, pageerror 0, requestfailed 0, HTTP ≥400 0. 이미지 26개, 깨진 이미지 0. 타이틀 표시, `토미 · 검사`, `Lv.1` |
| 서비스 워커 캐시 버전 | PASS | `caches.keys()` = `["sword-rune-v135"]`, SW controller true |
| 신규 시작 세이브 생성 | PASS | `localStorage['sword-rune-save-v1']` 생성: v5, level 1, gold 30, essence 10, swordsman, items 0, consumables `{hpPotion:3}`, quest `talk`, rev 1 (IDB 동일) |
| 새 세이브 재접속(reload) 유지 | PASS | reload 후 level 1, gold 30, essence 10, items 0, consumables·classId·quest 동일. rev 1→3, `savedAt` 갱신, `토미 · 검사`/`Lv.1` 유지, 오류 0 |
| 기존 세이브 로드(장비 64·물약 28 픽스처) | PASS | Lv.14, gold 6,361,474, essence 39,366, items 64, consumables·equipped 유지, HUD `Lv.14`/`토미 · 검사` |
| 가방 CSS 실측 | PASS | `.bag2Head` height **44px**(rect 44.00), `#modalBody` padding **1px 2px 0px**, `.bag2` border-top/border-image-width **8px**, padding-bottom 0px, `#modal` top **53.25px**·transform none, `.bag2 .battleNotice` **display none**(가방 안 프로브 노드로 계산값 확인), 하단 여백 **11px**(modal bottom 762 − auto 751), Lv 배지 여유 **2px**, 셀 68(장비 64+물약 4), `장비 64 · 물약 28`, overflowX 0, 깨진 이미지 0 |
| 가방 상세 팝업 열기/닫기 | PASS | 장비 셀 탭 → `#itemSheet.open`(월광 갑옷 +8 · 신화 …), 닫기 버튼 **44×44**·`color rgb(90,61,8)`(가방 헤더 `✕`와 동일 골드 원), 탭 닫기 → closed true, 헤더 `가방 닫기` → `#modal` display flex→none |
| 기존 세이브 재접속(reload) 유지 | PASS | 전후 level 14, gold 6,361,474, essence 39,366, items 64, consumables, equipped, quest 동일. rev 54→56. reload 후 HUD `Lv.14`/`토미 · 검사`, 오류 0 |
| 단위 테스트·빌드 | PASS | 104/104, `tsc --noEmit` + Vite build PASS, 159 에셋 SHA-256 PASS (record 시점 develop `5ab63d6`) |

- 증거 파일(로컬, 워크스페이스 `sword-rune-qa/evidence/r135-live-20261228/`): `r135-live-bag-390x844.png`(라이브 390×844 가방 캡처, `downloads/r135-live-bag-390x844.png`와 동일), `r135-live-qa-result.json`, `live-sw.js`, `gh-sw.js`, `gh-index.html`, 룰셋 백업 `ruleset-30698230.json`·`ruleset-30698793.json`·`ruleset-30698300.json`·`rulesets-list.json`, QA 스크립트 사본.
- 링크: [PR #2](https://github.com/Tomi-Peter/sword-rune/pull/2) · [PR #4](https://github.com/Tomi-Peter/sword-rune/pull/4) · [gh-pages ed71654](https://github.com/Tomi-Peter/sword-rune/commit/ed71654d5451adbacec41799d0fe2b1d2c182ae4) · [work/r135-deploy bebcefc](https://github.com/Tomi-Peter/sword-rune/commit/bebcefc44e535aa586d85cdf1a95f953a3c963c9) · [develop 5ab63d6](https://github.com/Tomi-Peter/sword-rune/commit/5ab63d681ae93b9147e87061d47d00d1c032c632) · [라이브](https://tomi-peter.github.io/sword-rune/)

### NOT_TESTED (Level 1 범위 밖 또는 환경 제약)

- Android Chrome **실기기**(주소창 높이·회전·터치 스크롤·PWA 설치·캐시 실동작)
- 라이브 화면의 390×844 외 해상도(320×568·360×740·390×720·412×915·430×932·844×390) — 동일 수정은 develop 후보 빌드에서 QA-033 QA-B가 7종 PASS로 검증했으나 **라이브 실측은 390×844만** 수행
- 가방 외 메뉴·전투 전체 회귀(Level 1 범위 외)
- Design Freeze 독립 검증기, ChatGPT 독립 QA, 오프라인/PWA 캐시 동작

## 5. 보호 규칙 상태 (기록 시점 실측)

| ID | 이름 | enforcement | 대상 | 비고 |
|---|---|---|---|---|
| 30698230 | Sword-Rune Branch Safety | **active** | 기본 브랜치·`develop`·`gh-pages` | deletion, non_fast_forward. `updated_at 2026-12-28 20:30:12 KST` |
| 30698793 | Sword-Rune Develop QA Gate | **active** | `develop` | 필수 체크 `Sword-Rune build and unit QA`, PR 1건 이상 필요. `updated_at 2026-12-28 20:54:32 KST` — 작업 중 해제·변경 없음 |
| 30698300 | Sword-Rune Production Freeze | **active** | `gh-pages` | rule `update`, `bypass_actors []`. `updated_at 2026-12-28 22:00:03 KST` |

- **경위 기록**: r135 배포(PR #4)는 Meta Muse AI GitHub App(개발 담당)이 21:55:25 KST에 열고 21:59:45 KST에 병합했다. 직전 코멘트(21:56:38)에 "direct gh-pages push 및 PR merge 모두 규칙으로 차단" 이 남아 있고, `Production Freeze`의 `updated_at`이 병합 직후인 **22:00:03 KST**로 갱신돼 있으므로, 병합을 위해 누군가가 규칙을 일시 해제한 뒤 재활성화한 것으로 추정된다(API로 변경 주체 귀속 확인 불가). QA·Release Manager(이 작업)는 규칙을 변경·해제하지 않았으며, 확인 시점에 3종 모두 `active`.
- 운영 지시서 §3 위반 소지: 보호 규칙 해제·재활성화는 QA·Release Manager 권한이다. 뮤즈 측 자동화가 룰셋을 변경하지 않도록 사용자 확인·전달 권장.

## 6. 병합 및 배포 상태

- PR #3 머지(`a08a074`) → PR #2 머지(`5ab63d6`, 필수 체크 success) → r135 배포(`work/r135-deploy` `bebcefc`, r134 빌드 + 가방 CSS 델타 + sw v135) → PR #4 병합(`ed71654`) → Pages 빌드 성공(22:00:43 KST) → 라이브 `index.html` SHA-256 일치 확인(22:02 KST).
- 변경 파일(비교 `c88cf0b...ed71654`): `index.html` +27/-0, `sw.js` +1/-1. `assets-1~15.js`·`assets-b/`·`manifest.webmanifest`·`icon.svg`·`README.md`는 r134와 바이트 동일.
- 미해결 P0/P1 결함: **0건**(r135 범위 내).

## 7. 다음 작업

1. 사용자 Android 실기기에서 r135 가방 화면(헤더 44px·하단 여백·팝업 ✕ 가시성) 최종 확인.
2. 뮤즈가 룰셋을 임의로 변경하지 않도록 공지(상단 §5 경위).
3. 차기 릴리스: `develop`에 대기 중인 통합 후보(G3 캐릭터 `0c32655`, 전투 UI `10b91cf`, G2 `965ab95` 등)는 별도 승인·QA 후 배포. 이때 `make_deploy.py`의 분리 CSS(`assets/index-*.css`) 처리 누락 여부를 먼저 확인할 것.

## 8. 미해결 결함 / 열린 항목

- `BTL-R134-01~06`(전투 HUD·버튼·쿨타임·텍스트 정렬) 등 `develop`의 전투 UI 후보: r135에 미포함, 승인 대기·차기 배포 대상.
- 캐릭터 G3 통합(`0c32655`)·G2 스킬 서브탭(`965ab95`): r135에 미포함, 차기 승인 대상.
- 룰셋 `30698300`이 개발 측 배포 과정에서 일시 변경된 정황: 감사 귀속 불가, 재발 방지 전달 필요.
- `phase1/make_deploy.py`가 `develop` 전체 빌드 시 생성되는 `assets/index-*.css`를 배포 산출물에 넣지 않음(로컬 빌드로 확인, 라이브 미배포 상태).
