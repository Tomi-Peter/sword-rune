# 🧪 Sword & Rune Lv.1~200 전 기능 독립 QA 보고서 (2026-12-28)

| 항목 | 값 |
|---|---|
| 작성 | 독립 QA 서브에이전트 (게임 코드·`gh-pages` 무변경, 원격 push/커밋 없음 — 로컬 보고서 1건만 작성) |
| 일시 | 2026-12-28 01:00 ~ 02:10 KST (테스트 실행 01:02 ~ 02:02 KST) |
| QA 기준 브랜치 | `main` `5952e2c`(docs), `develop` `8629baf`(**r127**, bag-only 재설계·미배포), `develop` `7130c12`(**r126**, 라이브 기준), `gh-pages` `9d9dd1c`(r126 배포) |
| **실제 검증한 빌드** | ① 라이브 `https://tomi-peter.github.io/sword-rune/` = `sword-rune-v126`, `index.html` 2,215,568 B sha256 `f943527ee9322535…`, `sw.js` 1,407 B sha256 `0cc33a97802bac25…` — `gh-pages 9d9dd1c`의 파일과 바이트 단위 일치.<br>② r126 소스(`7130c12`)와 r127 소스(`8629baf`) 로컬 Vite 프로덕션 빌드(아래 §2.2 제약 참고) |
| QA 종료 시 기준 | 라이브·`gh-pages` 변동 없음 (`sword-rune-v126`, `f943527e…` 재확인). `r127`은 gh-pages 미배포 |
| 기기/브라우저 | ① Playwright Chromium 131.0.6778.33 headless-shell (SwiftShader, Android Chrome UA, `isMobile`/`hasTouch`, DPR 2) — r126/r127 로컬 빌드.<br>② 원격 Windows Chrome(원격 브라우저 도구) — 라이브 r126 타이틀 화면 로드 확인 |
| 뷰포트 | 주: **390×844**. 보조: 390×720, 360×640, **844×390(가로)** |
| 세이브 조건 | Playwright 격리 컨텍스트 + `localStorage['sword-rune-save-v1']` 1회성 주입. Lv.100/150/199/200·13지역 해금·T6 +15 장비·각성/스킬 투자 세이브. 실사용자 본세이브·Supabase 실서비스 무관 |
| **판정** | **BLOCKED** — S2/P1 2건(가로 지역지도 붕괴, Lv.100+ 서버 저장 차단)이 라이브 r126과 r127 공통 코드에 남아 있고, 실기기·Supabase 실호출·200% 글꼴은 `NOT_TESTED` |
| S1~S4 집계 | **S1 0 · S2 3 · S3 6 · S4 8** (신규·회귀, 2026-12-28 기준) |

> 상태 표기: `PASS` / `PARTIAL` / `FAIL` / `NOT_TESTED` / `N/A`. 근거 파일은 모두 `/workspace/sword-rune-qa/evidence/r126-lv200/` 아래에 있다. 본 보고서는 `QA.md`·`BACKLOG.md`를 직접 수정하지 않고 갱신 **제안**만 남긴다.
>
> **알려진 검증 환경 제약(제품 결함 아님)**: 이 샌드박스의 Chromium SwiftShader에서는 r126의 전체 해상도 에셋 155장(7.28 MB)을 그대로 넣은 빌드가 `Framebuffer Unsupported` / WebGL context lost / renderer crash를 일으켜 Phaser `create()`를 끝내지 못한다(로컬 전체 해상도 빌드 약 9~250초 후 실패, 라이브 r126도 로컬 Chromium에서 동일하게 170초경 크래시). 원격 Windows Chrome에서는 라이브 r126 타이틀(전체 해상도)이 실제로 로드·표시됐다(`live/live-r126-title.png`). 이에 따라 Lv.200 실브라우저 검증은 **r127 소스 + 실제 에셋 원본(배경 13종은 원본 해상도, 몬스터 스프라이트 96종은 동일 원본을 256px로 다운스케일)** 로 로컬 빌드해서 수행했다. 코드·DOM·UI·수치는 r127(및 r126과 diff 0인 부분) 그대로이며, 가방만 r126/r127을 각각 빌드해 비교했다.

---

## 1. 핵심 요약

### 1.1 버전·빌드 대조

| 브랜치 | 커밋 | 내용 |
|---|---|---|
| `main` | `5952e2c` | docs, `supabase/migrations` 3개(최신 3개 마이그레이션 누락 — ISS-03) |
| `develop` | `8629baf` (**r127**) | **가방 전용 B-concept 재설계, 미배포·승인 대기.** diff: `phase1/src/main.ts` +50/−13, `phase1/index.html` +45(bag CSS), `phase1/qa_bag2.py` +26 |
| `develop` (부모) | `7130c12` (**r126**) | `NET-001` RPC, Lv.200 전용 배경/소품, 고유 스프라이트(96종), 단위 테스트 92/92 |
| `gh-pages` | `9d9dd1c` (**r126 deploy**) | 라이브 `sword-rune-v126`. 라이브 index/sw 해시 = `gh-pages` 원문과 일치 |

- `r126 → r127` 변경은 **가방 1개 화면 + CSS + QA 스크립트**뿐이다. 지도·스킬트리·엔드게임·online.ts·SQL·에셋은 r126과 r127이 동일하므로, r127 로컬 브라우저에서 얻은 결과 중 가방을 제외한 모든 기능은 r126 라이브에도 같은 코드로 존재한다(소스 diff로 확인).
- `main`의 `supabase/migrations/`는 2026-12-26~27 초기 3개(`..._online`, `..._grants`, `..._coop_authority`)뿐이고, `exp_balance`·`level200_hotfix`·`net001_player_authority` 3개가 **들어 있지 않다**. `main` 기준으로 마이그레이션을 적용하면 `sr_resolve_coop`의 `least(30, …)` 클램프가 되살아난다(ISS-03).

### 1.2 판정: **BLOCKED**

**S1(치명) 0건.** 치명적 데이터 손실·크래시·진행 불가는 찾지 못했다. 다만 **S2/P1 2건** 때문에 출시 게이트는 통과할 수 없다.

1. **[S2/P1, ISS-01] 가로 844×390에서 지역지도 레이아웃이 다시 붕괴한다 (QA-028 / 구 ISS-02 회귀).**
   현재 지역 지도 캔버스가 **50×78px**, `.mapWrap.region` 56×84px로 줄고, 모달 본문 가로 `scrollWidth 1627 / clientWidth 822`(overflow **805px**), 상세/이동 버튼이 화면 오른쪽 밖(x1596~)에 있다. r107에서 고친 ISS-02와 같은 증상이다(r126·r127 공통 CSS, `index.html:1427` 등 마지막 규칙이 가로 폭을 `calc((80dvh−228px)×0.75)`≈63px로 만든다). 월드맵 가로는 정상(340×191, overflow 0).
2. **[S2/P1, ISS-02] Lv.100~200 캐릭터는 서버 저장·협동 던전이 불가능하다.**
   `online.ts:79`의 `validateCharacter`가 여전히 `level > 99`를 거부한다. Lv.99는 저장 성공, **Lv.100/150/200은 모두 `서버 검증 거부: 레벨 값이 올바르지 않습니다`**. SQL 핫픽스(`sr_resolve_coop` least(200), `sr_player_patch` least(200))와 불일치하며, 협동 던전은 시작 전에 `saveCharacter`를 먼저 호출하므로 함께 막힌다(`main.ts` `startCoopDungeon`). 같은 함수의 골드 상한 10,000,000·정수 상한 1,000,000도 Lv.200 경제(레이드 1회 3,000,000골드, 오프라인 2시간 56,340,000골드)와 맞지 않는다(ISS-02b, S2/P2).

그 밖에 **r125 신규 몬스터 7종 필드 미배치**, **R9~R13 POI 좌표 중복 4건**, **offline/bossReady 캡 불일치**, **r127 가방 재련 접근성 회귀(미배포)**, **던전 난이도 버튼 글자 안 보임**이 S3, 그 외 관찰 8건이 S4다.

### 1.3 이슈 요약표 (S1~S4 / P1~P4)

| ID | 영역 | 요약 | 심각도/우선 | 상태 | 근거 |
|---|---|---|---|---|---|
| ISS-01 | UI·지도·가로 | 844×390 지역지도 붕괴(캔버스 50×78px, 본문 가로 overflow 805px, 상세/버튼 화면 밖) — ISS-02 회귀 | **S2/P1** | **OPEN** (r126 라이브·r127 공통) | `ui/50-r127-region-map-844x390.png`, `lv_ui.json`, `lv_shots.json`, `index.html:1427·1540` |
| ISS-02a | 온라인·Lv.200 | `validateCharacter` `level > 99` — Lv.100/150/200 서버 저장·협동 차단 | **S2/P1** | **OPEN** (r126·r127) | `online.ts:79`, `lv_save_tests.json` online_sim, 단위 테스트 92/92은 이 케이스 미검출 |
| ISS-02b | 온라인·경제 | `gold ≤ 10,000,000`, `essence ≤ 1,000,000` 상한이 Lv.200 경제와 불일치 | **S2/P2** | **OPEN** | `online.ts:81-82`, `lv_save_tests.json`(gold 10,000,001 거부), QA-042 2h 골드 56.34M |
| ISS-03 | 배포·SQL | `main`의 `supabase/migrations`에 최신 3개 누락 → main 기준 적용 시 `sr_resolve_coop` Lv.30 클램프·GP-007·NET-001 소실 | **S3/P2** | **OPEN** | `repo/supabase/migrations` vs `develop-src/supabase/migrations`, `static_checks.json` |
| ISS-04 | 가방·r127 | r127 가방 인라인 상세에 **옵션 재련 버튼 없음**(장착 중인 장비 슬롯 시트로만 접근), 비교점수·옵션·부위별 3스탯 미노출 | **S3/P2** | **OPEN** (미배포 r127 한정, 라이브 r126 정상) | `lv_ui.json` bag_detail_buttons / equip_slot_sheet, `lv_r126_check.json`, `main.ts:3750-3765·3796-3798` |
| ISS-05 | 몬스터·필드 | R9~R13 `spots` 5개가 8개로 확장되지 않아 6종인 4지역(trench/forge/storm/temple)에서 2종이 **동일 좌표**에 겹침 | **S3/P2** | **OPEN** | `main.ts:1224-1227`, `lv_core_abc.json` dupCoords, `poi` nears 0 |
| ISS-06 | 몬스터·필드 | r125 신규 13종 중 **7종(forestOwl·desertJackal·snowHare·dungeonMoth·canyonGoat·ruinsCat·plateauDeer)이 필드에 미배치** | **S3/P2** | **OPEN** | `lv_core_abc.json` monster_spawn_coverage (87/96), `main.ts` POI 목록 |
| ISS-07 | 밸런스·캡 | `showOfflineHuntSettlement`·`bossReadyFor`가 `regionLevelCap(rec)`(rec+10) 사용 → R9~R13 실제 캡(120/140/160/180/200)보다 10 낮음 | **S3/P2** | **OPEN** | `main.ts:1500·2364` vs `domain.ts regionLevelCapOf`, `static_checks.json` |
| ISS-08 | 보안·NET-001 | `sr_player_patch`가 `character` jsonb 내부(레벨·골드·아이템·스킬)를 검증하지 않고, 게스트 행은 빈 `pass_hash`로 누구나 수정 가능 | **S3/P2** | **OPEN(정적)** — 실호출 `NOT_TESTED` | `20261228001000_net001_player_authority.sql:40-66` |
| ISS-09 | UI·대비 | 퀘스트→지역 이동의 던전 난이도 버튼 `일반`/`어려움 (잠김)`이 크림 배경 + 흰 글자(rgb 255,248,230)로 **글자가 보이지 않음** | **S3/P3** | **OPEN** (r126·r127) | `ui/40-r127-endgame-panel.png`, `lv_diffbtn.py` 출력, `index.html:1808` |
| ISS-10 | 몬스터·필드 | 숲 신규 스프라이트 4종(`foe-forest-plant`·`foe-forest-wolf`·`boss-forest-ent`·`foe-forest-shroom`)이 `CHAR_KEYS`에 없어 필드에서 정적 Image(대기 애니·그림자 없음) | **S4/P3** | **OPEN** | `main.ts:519-521`, `lv_core_abc.json` forest_sprite_type |
| ISS-11 | 지도·월드 | 월드맵에서 R7~R13 노드 탭 시 `showFullMap`이 스크롤을 현재 지역(최상단)으로 되돌려 선택한 노드가 화면 밖에 남음(상세·이동 버튼은 갱신) | **S4/P3** | **OPEN** | `main.ts:2850-2853`, `ui/32-r127-world-map-temple-selected-390x844.png` |
| ISS-12 | UI·퀘스트 | 13지역 전부 클리어 후에도 목표 문구가 “황혼 폐허를 넘어설 다음 지역을 기다리며 심연 던전을 탐사하자”로 고정 | **S4/P3** | **OPEN** | `main.ts:2382-2384`, `02-r127-field-temple-lv200.png` |
| ISS-13 | 온라인·좌표 | `validateCharacter`의 `num('x') \|\| 430`·`num('y') \|\| 1010` — x=0/y=0이 각각 430/1010으로 치환 | **S4/P3** | **OPEN** | `online.ts:84-85`, node validate 출력 |
| ISS-14 | 엔드게임 | `startRaid()` 메서드에 클리어/주간 가드 없음(UI 버튼은 비활성). 메서드 직접 호출 반복 시 클리어 보상은 1회지만 매 전투 8M EXP→1.6M 골드 | **S4/P3** | **OPEN(관찰)** | `main.ts:3075-3082`, `lv_core_abc.json endgame_raid.raid_after2` |
| ISS-15 | 몬스터·스펙 | 지휘관 아키타입 소환수가 스펙(HP 40%·ATK 70%) 대비 100%/100%, 지휘관 속도 +10%·술사 3중첩 속도 −10%·신전 술사 증폭형 미구현 | **S4/P3** | **OPEN(관찰)** | `main.ts:4847-4858·4901`, `LEVEL_200_ENDGAME_SPEC §5.1` |
| ISS-16 | 밸런스 | Lv.200 태초의 신전 오프라인 2시간 = 454킬 · 골드 **56,340,000** · 경험치 21,897,328(레이드 1회 3M골드 대비 19배) | **S4/P3** | **OPEN(관찰)** | `lv_qa42.json`, `qa42/qa042-round1-dialog.png` |
| ISS-17 | 엔드게임·표기 | 시련의 탑/보스 러시/현상금/레이드를 열면 필드 배경·지역 라벨은 플레이어가 서 있는 현재 지역 그대로(예: 초원에서 탑 50층 시작 → “새벽 초원 · 권장 1-10”) | **S4/P3** | **OPEN(관찰)** | `04-r127-tower50-battle.png` |

---

## 2. 검증 방법과 한계

### 2.1 실행한 것
- **단위 테스트**: `develop 8629baf`(r127)와 `7130c12`(r126)에서 `vitest run` → **92/92 PASS** 둘 다(online 6 · endgame 30 · domain 53 · save 3). `tsc --noEmit` 둘 다 exit 0. 로그: `unit-tests-develop-r127.txt`, `unit-tests-develop-r126.txt`.
  - 샌드박스에는 `/etc/hosts`가 없어 vitest가 `localhost`를 못 찾으므로, Node preload(`qa/dnsfix.cjs`)로 `localhost→127.0.0.1`만 치환해 실행했다(테스트 내용 무변경).
- **정적·결정론 분석**(esbuild로 `data.ts`/`domain.ts`/`online.ts` 번들 후 Node 실행): 몬스터 96/보스 15/중복 id·sprite, 13지역 분포, 해금 체인, EXP 곡선, SP, 아이템 등급/티어, 캡 매핑, SQL 클램프 집계, `validateCharacter` 경계값, 스킬 아이콘 맵. 결과 `qa/analyze.json`, `evidence/.../static_checks.json`.
- **스프라이트 실물 검사**: gh-pages r126의 청크(`assets-1..15.js`, `window.__A[i]`)에서 실제 WebP 155장(7,283,416 B)을 복원해 96종 몬스터 스프라이트의 파일 존재·해상도·알파 bbox·고유성·틴트 여부를 검사하고 콘택트시트 2장과 `foe-shroom-b` 상단 크롭을 육안 판독. 결과 `evidence/.../sprites/`.
- **실브라우저(로컬 r127 빌드, 390×844·390×720·360×640·844×390)**: POI 전수(197개), R13 필드/전투, Lv.100/150/199 레벨업, Lv.100/150/200 저장/재로드, 손상·레거시 세이브, 스킬트리(25노드·투자·프리셋)·각성 투자, 가방 개봉/장착/강화/분해/재련, 4뷰포트 지도·메뉴 9종 overflow/스크롤, 엔드게임 패널·해금 경계(IS-10), 무한 심연 5·6·10·155층, 시련의 탑 1·10·20·30·40·50층, 보스 러시 5연전 전체, 일일·주간 현상금, 주간 레이드 페이즈, QA-042 오프라인 정산 **3회 독립 재현**.
- **실브라우저(r126 로컬 빌드)**: 가방 동작 비교(항목 클릭 → 하단 시트 + `옵션 재련` 노출). 결과 `lv_r126_check.json`.
- **live r126**: HTTP provenance(sw/index 해시 = `gh-pages 9d9dd1c`), 원격 Windows Chrome에서 라이브 타이틀 화면 전체 해상도 로드 확인(`local/live-r126-title.png`).
- **전 런 콘솔/페이지 오류 0건**(각 JSON `errors` 배열).

### 2.2 실행하지 못한 것 (`NOT_TESTED`)
- 실제 Android 실폰/iOS Safari·PWA 설치, 터치 감각·주소창 펼침/접힘·화면 회전·백그라운드/잠금 복귀.
- 200% 글꼴, KST 23:59→00:00 일일 경계, 월요일 05:00 주간 경계의 실시간 전환(경계 계산은 단위 테스트만).
- **Supabase 실서비스 호출**(파괴적 호출 금지 원칙): `sr_authenticate`·`sr_player_patch`·`sr_resolve_coop` 실호출, RLS·컬럼 grant 실제 동작, 2클라이언트 실온라인 협동. SQL은 정적 판독+로컬 시뮬레이션으로만 검증.
- r126 전체 해상도 빌드에서의 Lv.200 UI/전투(샌드박스 WebGL 제약, §2 서두). 원격 Chrome에서 라이브 r126은 타이틀까지만 확인 — 버튼 클릭이 시간 초과(원격 브라우저가 페이지에 반응하지 않음)로 Lv.1 시작은 미확인.
- 장시간 자동사냥/오프라인 12시간 연속, 사운드/BGM, 실제 GPU FPS.

---

## 3. Lv.1~200 전체 기능 인벤토리

| 기능 | 상태 | 근거 (파일:라인 / 테스트 / 스크린샷) | 비고 |
|---|---|---|---|
| MAX_LEVEL 200·Lv.1~100 EXP 곡선 | **PASS** | `domain.ts:22-32`; `endgame.test.ts:15-23`; `static_checks.json` exp | Lv.100→101 47,660 / Lv.101 683,339 / Lv.199 4,494,505 |
| Lv.101~199 초월 EXP 곡선 | **PASS** | `domain.ts:28-31`; `endgame.test.ts:15-27` | 계수 14→35, 스펙 §3.2와 일치 |
| Lv.200 캡·초과 EXP→골드 | **PASS** | `domain.ts:66-73`; `endgame.test.ts:29-36`; `lv_core_abc.json` raid/ tower | Lv.200에서 exp 0, overflowGold 20% |
| SP 획득(Lv.200 404)·소비 | **PASS** | `domain.ts:141`; `endgame.test.ts:38-40`; `lv_ui.json` actions | 레벨업 +2 SP(100→101 125→127 등 실측) |
| 별빛 각성 5노드(총 65 SP) | **PASS** | `domain.ts:591-606`; `endgame.test.ts:208-218`; `lv_ui.json` awaken_before/after | Lv.100/120/140/160/180 해금, 투자·저장 확인 |
| 1차/2차 전직(Lv.50/100) | **PASS** | `data.ts:233-240`; `domain.test.ts:73-79·151-158`; 2차 직업명 `룬 블레이드마스터` 표시 | UI 전환은 기존 범위, Lv.200 세이브에서 `advanced2` 유지 |
| 세이브 저장/재로드(Lv.100/150/200) | **PASS** | `lv_save_tests.json` save_preservation 3/3 | 골드·정수·EXP·아이템·장비·각성·전투력 유지 |
| Lv.100/150/199 전투 레벨업 | **PASS** | `lv_levelup.json` | 100→101(SP125→127), 150→151, 199→200 |
| 손상 세이브 복구 | **PASS** | `lv_save_tests.json` corrupt | 깨진 JSON → 신규 Lv.1 필드 로드, 오류 0 |
| 레거시 v1 세이브 마이그레이션 | **PASS** | `lv_save_tests.json` legacy | bag/weapon/armor → 인스턴스 4개·장착 2·신규 필드 기본값 |
| 13지역 해금 체인 | **PASS** | `domain.ts:229-251`; `static_checks.json` unlockChain; `endgame.test.ts:80-85` | 등대 → 숲 → … → 신전, 단계별 1개씩 개방 |
| 지역 권장 레벨 입장 게이트 | **PASS** | `domain.ts:464-466`; `main.ts travelTo`; `endgame.test.ts` | 레벨 부족 시 이동 차단(기존 r108 동작 유지) |
| 13지역 캡(`regionLevelCapOf` vs `regionLevelCap`) | **PARTIAL** | `static_checks.json` regions; `main.ts:1500·2364` | 필드/전투는 `regionLevelCapOf`로 정상, offline/bossReady만 캡 불일치(ISS-07) |
| 13지역 월드맵 표시·스크롤·선택·이동 | **PASS** | `lv_ui.json` map_world_top, `ui/31·32·33b` | 13노드, 겹침 0, 스크롤 963/437, 신전 선택→이동 y=15640 |
| 지역지도 | **PARTIAL** | `lv_ui.json` 390×844·720·640 PASS / 844×390 **FAIL** | 가로에서 캔버스 50×78px·overflow 805px(ISS-01) |
| R9~R13 전용 배경 5종 | **PASS** | `endgame.test.ts:269-275`; `02-r127-field-temple-lv200.png` | `bg-citadel/trench/forge/storm/temple` 실에셋 확인(tint 대체 없음) |
| R9~R13 POI 배치 | **PARTIAL** | `lv_core_abc.json` endgame_region_detail | 5지역 정상 생성, 4지역 2몬스터 좌표 중복(ISS-05) |
| 몬스터 96종 데이터 | **PASS** | `analyze.json`: 96, id/sprite 중복 0 | 일반 81 + 보스 15 |
| 몬스터 96종 스프라이트 실물 | **PASS** | `sprites/monster_sprite_audit.json`, 시트 2장 | 96/96 파일 존재, 고유 외형, 틴트 잔재 육안 0 |
| `foe-shroom-b` 상단 갈색 뿌리 잔재 크롭 | **PASS** | `sprites/foe-shroom-b_top_crop.png` | 잔재 없음(상단은 갈색 외곽선만) |
| 몬스터 필드 등장 | **PARTIAL** | `lv_core_abc.json` monster_spawn_coverage | 87/96 필드 등장, r125 신규 7종 미배치(ISS-06), raid/tower 2종은 전용 콘텐츠 |
| 기존 13지역 보스 13종 패턴 | **PASS** | `boss_table.json`; `main.ts foeAct 4870-…` | 8개 초기 보스 단일 패턴 + 5개 엔드게임 보스 다중 페이즈 |
| 엔드게임 보스 5종 다중 페이즈 | **PASS** | `main.ts:4695-4713`; `endgame.test.ts:110-116`; `lv_core_abc.json` raid_phases | 2~3페이즈(shield/dmgTakenMult/atkMult/spdMult/summon/aoeBig) |
| `raidAstel` 9M HP·해금·보상 | **PASS** | `data.ts` raidAstel; `lv_core_abc.json` endgame_raid; `lv_unlock.json` | HP 9,000,000·Lv.200·2페이즈, 신전 보스 처치 후 해금, 정수 +30,000 + T6 1개, 주 1회 |
| `towerMirror` 6.5M HP·해금·보상 | **PASS** | `lv_tower50.json`; `04-r127-tower50-battle.png` | 탑 50층, HP 6,500,000·2페이즈(보호막 18%·소환, 광폭), 클리어 시 T6 1개 |
| 무한 심연 2.0·ISS-06 표기 | **PASS** | `lv_endless.json` | 5·6·10·155층 라벨 `무한 심연 N층` 일치, 층 스케일·접두사 정상 |
| 룬 심연 던전 5층·난이도 | **PASS** | `endgame.test.ts:167-177`; `lv_ui.json` endgame panel | 단, 난이도 버튼 글자 대비 문제(ISS-09) |
| 시련의 탑 50층·소탕 | **PASS** | `lv_tower50.json`, `lv_core_abc.json` sweep | 층별 보상, 10층 보스(나하르/포르곤/조른/아우렐), 소탕 5→20층 +492,000G·+2,460정수 |
| 보스 러시 5연전 | **PASS** | `lv_core_abc.json` endgame_rush | 5보스 HP 80%·페이즈 제거·접두사 순환, 2보스마다 20% 회복, 완주 보상(2배 2M골드/20k정수) |
| 일일·주간 현상금 | **PASS** | `lv_core_abc.json` endgame_bounty | 일일 3마리·접두사 1, 주간 보스 1·접두사 2, 보상·done 플래그 |
| 초월 장비 T1~T6·+15 강화 | **PASS** | `data.ts` tier; `domain.ts:160-171`; `endgame.test.ts:126-165` | 초월=등급 초월(T4~6) +15, 신화(T1~3) +10, 강화 비용 티어 배율 |
| 초월 장비 드랍·장착·분해·재련·저장 | **PASS** | `lv_ui.json` actions, `lv_r126_check.json` | 드랍 풀 15지역, 장착/분해(+210)/재련(옵션 변경)/저장 확인 |
| 초월 장비 **판매** | **N/A** | `main.ts` 전체에 sell/판매 없음; 스펙에도 없음 | 기능 미구현이 아니라 스펙 외(분해가 정수 환원) |
| r126 라이브 가방 | **PASS** | `lv_r126_check.json`, `ui/37b-r126-bag-lv200.png` | 6열, 셀 클릭→하단 시트(비교점수·옵션·재련 버튼) |
| r127 가방(미배포) | **PARTIAL** | `lv_ui.json`, `ui/37·38·39` | 5열 아이콘형·인라인 상세·overflow 0, **미장착 T4+ 재련 버튼 없음**·비교/옵션 미노출(ISS-04) |
| 스킬트리 25노드(치이카와 스펙) | **PASS** | `domain.ts:290-360`; `domain.test.ts:394-426`; `lv_ui.json` skill_nodes | 행 1-2-3-1-3-2-3-1-3-2-3-1, 노드 25, 겹침 0 |
| 스킬 아이콘 | **PASS** | `static_checks.json` skillIcons | 스킬 32·패시브 68 전부 전용 SVG path, 누락 시 별 폴백(각성 행은 텍스트만) |
| 스킬 투자(2단 확인)·프리셋 | **PASS** | `lv_ui.json` skill_before/armed/after, preset_* | CTA 1차 “정말 투자?” 2차 확정, 프리셋 3종 미리보기·적용 |
| 스킬 SP 초기화·환급 | **N/A** | `main.ts`에 스킬 리셋 없음(저장 전체 초기화만) | 스펙에도 없음 — 요구 시 별도 구현 필요 |
| 세이브 전체 초기화·백업 | **NOT_TESTED** | 기존 r108 검증 유지 | 이번 범위 밖 |
| 자동사냥(온라인) | **PARTIAL** | 코드 판독·단위 테스트(정지 임계 35%/30%) | 장시간 자동사냥 실브라우저 미검증 |
| 오프라인 자동사냥 정산(QA-042) | **PASS** | `lv_qa42.json` 3/3, `qa42/qa042-round1~3-*.png` | ✕ 닫기→자동저장→재로드시 동일 문구 재제시→수령 1회→재로드 중복 0. 3회 모두 골드 5,000,000→61,340,000·정수 200,000→207,037·장비 6→16 |
| 방치 보상(36h·등대 x2) | **PASS(단위)** | `domain.test.ts:102-115`; 코드 판독 | 실브라우저 별도 수령은 이번 미실시 |
| 퀘스트(메인 13·서브·탐험·일일 70개) | **PASS(단위/UI)** | `analyze.json questCount 70`; `endgame.test.ts:94-102` | 메인 13지역·원정 체인 4단계×12지역 포함 |
| 소모품 4종·정화 물약(Lv120) | **PASS** | `data.ts:520-529`; `lv_ui` 가방 물약 4셀 | 잠금/보유 표시 확인 |
| 동료 3종(리아·솜이·카이) | **PASS** | `data.ts:471-479`; `lv_ui` 동료 메뉴 overflow 0 | Lv.10/20/30 해금, Lv.200 3인 파티 전투 스크린샷 |
| 온라인 로컬 시뮬(Lv≤99) | **PASS** | `lv_save_tests.json` online_sim lv99 | 저장 성공, move y=16280 정상 |
| 온라인 서버 저장 Lv.100~200 | **FAIL** | `lv_save_tests.json` lv100/150/200; `online.ts:79` | `레벨 값이 올바르지 않습니다`(ISS-02a) |
| `sr_resolve_coop` Lv.30 클램프 | **PASS(최신 SQL)** | `20261227223000...:73·214`, `endgame.test.ts:245-253`, `static_checks.json` sql | 최신 정의는 least(200) 2곳·`exit when lv >= 200`. 단 `main` 브랜치엔 누락(ISS-03) |
| `online.ts` 좌표 클램프 | **PASS** | `online.ts:84-85·398·694`, `endgame.test.ts:240-244` | y 16380(3곳)·x 1560(3곳), 7020 없음. move y=16280 성공 |
| NET-001(SQL) 권한 회수 | **PARTIAL(정적)** | `20261228001000...sql`; `endgame.test.ts:260-268` | insert/update/select 전면 회수→RPC, pass_hash 숨김. `character` jsonb 미검증·게스트 빈 해시 잔여(ISS-08). 실호출 NOT_TESTED |
| 콘솔/페이지 오류 0 | **PASS** | 전 실브라우저 런 `errors:[]` | r127 로컬 빌드·r126 로컬 빌드 |

---

## 4. 신규·회귀 이슈 상세

### ISS-01 [S2/P1, 회귀] 가로 844×390 지역지도 붕괴 — ISS-02(r106) 재발
- **재현**: 844×390(가로, DPR 2, `is_mobile` true/false 모두) → 미니맵 탭 → 지도 모달의 “현재 지역” 탭.
- **실제**: `.mapWrap.region` 56×84px, `#regionMap` 캔버스 **50×78px**, 모달 본문 `scrollWidth 1627 / clientWidth 822`(가로 overflow **805px**), `.mapDetail` x1596·폭 42px로 화면 밖. 캔버스가 거의 보이지 않고 이동 버튼/상세를 볼 수 없다(`ui/50-r127-region-map-844x390.png`). 월드맵 탭은 340×191·overflow 0으로 정상(`ui/51-...png`).
- **기대**: r107 수정 상태(지역 캔버스 134×203, overflow 0, 이동 버튼 화면 내) 또는 현재 세로 비율 유지(최소 100px 이상).
- **원인 후보**: `index.html`의 마지막 지도 폭 규칙 `:1427 .mapWrap.world,.mapWrap.region{width:min(100%,calc((80dvh - 228px) * var(--ar,.75)))}` — 390px 높이에서 `(312−228)×0.75=63px`. 이전 r107의 가로 보정 규칙(`@media (orientation: landscape)` `calc((100dvh - 175px) * var(--ar))`)이 이후 B 재설계 규칙들에 덮인다. `.mapLayout`의 가로 flex 규칙(`index.html:1540-1547`)은 `#modalBody:has(.mapWrap.world)`에만 적용되어 지역지도에는 없다.
- **수정 제안**: 지도 폭 계산을 CSS 변수 하나로 통일하고, `@media (orientation: landscape) and (max-height: 480px)`에서 `.mapWrap.region{width:min(52vw, calc((100dvh - 190px) * var(--ar, .75)))}`처럼 높이 기반 규칙을 마지막에 둔다. `.mapLayout` 가로 배치도 `:has(.mapWrap.region)`에 동일하게 적용. r107 수치(134×203) 회귀 테스트 추가.
- **근거**: `lv_ui.json` (844×390 map_region_modal/bodyOvx 805), `lv_shots.json` landscape, `lv_land_check.py` 재확인, `ui/50`·`ui/52`.

### ISS-02a [S2/P1] Lv.100~200 서버 저장·협동 차단 (`validateCharacter level > 99`)
- **재현**: 로컬 시뮬 어댑터(`serverUrl=''`)에서 게스트 로그인 → `saveCharacter`에 Lv.100/150/200 세이브 전송. 또는 온라인 패널 “서버에 저장”/협동 던전 시작.
- **실제**: Lv.99 `saveOk:true`; **Lv.100/150/200 모두 `saveOk:false, saveErr:"서버 검증 거부: 레벨 값이 올바르지 않습니다"`** (`lv_save_tests.json` online_sim). `SupabaseAdapter.saveCharacter`도 같은 `validateCharacter`를 쓰므로 실서버에서도 동일하게 거부된다(정적). `startCoopDungeon`은 먼저 `saveCharacter`를 호출하므로 Lv.100+는 협동 진입 불가.
- **기대**: `MAX_LEVEL=200` 및 SQL(`sr_player_patch` least(200), `sr_resolve_coop` least(200))과 동일하게 200까지 허용.
- **원인**: `online.ts:79` `level > 99`. 단위 테스트 `online.test.ts:31-36`은 `level:500`만 검사해 경계(100/200)를 놓쳤다.
- **수정 제안**: `level > 200`으로 변경, `exp < 10_000_000`는 Lv.199 필요치(4,494,505)로 여유가 있으나 `MAX_LEVEL`·`expForLevel(MAX_LEVEL-1)`에서 상수 파생 권장. 테스트에 `level 100/150/200 ok`, `201 false`, `99→100` 경계 추가.

### ISS-02b [S2/P2] 골드 10,000,000·정수 1,000,000 상한이 Lv.200 경제와 불일치
- **실제**: `gold:10,000,001` → `서버 검증 거부: 골드 값이 올바르지 않습니다`(Lv.99에서도). `essence:1,000,001` → `정수 값이 올바르지 않습니다`. 반면 레이드 1회 클리어 = 골드 +3,000,000(거대 EXP 8M의 MAX 초과 골드 1.6M 포함 총 +4.68M), 오프라인 2시간 태초 신전 = **+56,340,000 골드**, 주간 현상금 = +300,000~+1.25M. Lv.200 유저는 몇 회 만에 10M을 넘어 서버 저장이 영구 차단된다.
- **수정 제안**: `BigInt`/`Number.MAX_SAFE_INTEGER` 범위 또는 `1e12` 등으로 상한을 게임 경제에 맞게 올리고, 서버 `sr_player_patch`에도 동일한 검증을 둔다.

### ISS-03 [S3/P2] `main`의 마이그레이션 세트가 최신이 아니다
- **실제**: `main`(`5952e2c`) `supabase/migrations/` = 3파일(`..._online`, `..._grants`, `..._coop_authority`). `20261227010000_sword_rune_coop_authority.sql`에는 `least(30, …)` 2곳(회원 레벨 70행·정산 205행)이 남아 있다. `develop`에는 `..._exp_balance`·`..._level200_hotfix`(least(200) 2곳, least(30) 0)·`..._net001_player_authority`가 추가되어 6파일.
- **위험**: `main`에서 `supabase db push`를 하거나 `main` 스냅샷으로 새 프로젝트를 세우면 **Lv.30 클램프·GP-007 경험치 보정·NET-001 권한 회수**가 모두 빠진 DB가 된다. `develop` 최신 SQL 자체는 기준 충족.
- **수정 제안**: `develop`의 최신 3개 마이그레이션을 `main`에도 반영(또는 릴리스 시 `develop`의 `supabase/migrations`를 기준으로 적용한다고 명시) + `main` 기준으로 `least(30` grep 0 CI 검사 추가.

### ISS-04 [S3/P2] r127 가방 인라인 상세에서 T4+ 옵션 재련 불가(미배포)
- **실제**: r127 `showBagPanel`의 `.bag2Detail` 버튼은 `bag2Enhance/장착/분해` 3개뿐이고 `opts`·비교 점수·부위별 3스탯이 표시되지 않는다(`main.ts:3750-3765`). 아이템 셀 클릭은 `selectedItemUid`만 설정하고 `showItemDetail`을 열지 않는다(`:3796-3798`). `detailRefine` 버튼이 있는 하단 시트는 **장착 중인 슬롯을 탭할 때만** 열린다(`:3785-3794`). 실측: 미장착 T5 `태초 검 +15` 상세 `hasRefine:false`; 장착 슬롯 시트 `detailRefine` 존재; 장착 후 재련 성공(골드 8,000,000→5,500,000, 정수 50,000→47,500, 옵션 변경·재련 1회).
- **r126 비교**: r126은 모든 셀 클릭이 하단 시트를 열어 `비교 점수 39425`, 3스탯·비교(−699/−44/−479), 옵션, `옵션 재련` 버튼이 한 번에 보인다(`lv_r126_check.json`, `ui/38b-r126-item-sheet-t5.png`).
- **수정 제안(r127 승인 전)**: `.bag2Detail`에 ① 옵션 재련 버튼(T4+), ② 옵션·비교 점수·3스탯 요약 추가. 또는 셀 길게 누르기/상세 버튼으로 하단 시트 접근 유지.

### ISS-05 [S3/P2] R9~R13 POI `spots` 5개 → 동일 좌표 4건
- **실제**: 엔드게임 생성 루프의 `spots = [[430,540],[1080,620],[650,880],[900,760],[300,700]]`는 5개인데 정규 몬스터가 6종인 지역에서 `i%5`로 6번째가 1번째와 겹친다.
  - trench: `trenchCoral` = `trenchOctopus` = (430, 12240)
  - forge: `forgeEmber` = `forgeSalamander` = (430, 13410)
  - storm: `stormSpark` = `stormRabbit` = (430, 14580)
  - temple: `templeEye` = `templeSerpent` = (430, 15750)
  - citadel은 정규 5종이라 중복 0. 24px 미만 근접 0건, NPC/상자 등과 40px 미만 근접 0건.
- **영향**: 두 몬스터의 스프라이트·이름표가 같은 위치에 그려지고, 탭 시 한 POI만 상호작용(다른 하나는 처치·리스폰 후에도 겹침).
- **수정 제안**: `spots`를 8개로 확장(예: `[430,540],[1080,620],[650,880],[900,760],[300,700],[1210,860],[560,470],[980,470]`)하고 좌표 중복 단위 테스트 추가.

### ISS-06 [S3/P2] r125 신규 13종 중 7종 필드 미배치
- **실제**: 필드 등장 몬스터 = 87/96. 미등장 9종 중 `raidAstel`·`towerMirror`는 전용 콘텐츠라 정상이고, 나머지 **7종 `forestOwl, desertJackal, snowHare, dungeonMoth, canyonGoat, ruinsCat, plateauDeer`**는 `addPoi`·`extraSpawns`·`typeSpawns` 어디에도 없다. `meadowFox`는 meadow에 수동 배치, 엔드게임 5종(`citadelMoonMoth` 등)은 데이터 기반 루프로 배치된다.
- **영향**: 해당 7종은 필드에서 만날 수 없고 일일 현상금·시련의 탑·무한 심연 풀에서만 등장한다. 96종 로스터의 필드 체감은 87종.
- **수정 제안**: 기존 지역 `typeSpawns`/데이터 루프에 7종씩 POI 추가(예: `forestOwl`은 숲 `typeSpawns`, `desertJackal`은 사막 등). 또는 스펙상 의도라면 문서화.

### ISS-07 [S3/P2] offlineHuntSettlement·bossReadyFor의 캡 불일치
- **실제**: `main.ts:1500`(오프라인 자동사냥)과 `:2364`(`bossReadyFor`)가 `regionLevelCap(region.recommendedLevel)`(rec+10)을 사용한다. 엔드게임 지역은 `region.levelCap`(120/140/160/180/200)이 따로 있어 실제 캡보다 10 낮다(다른 모든 전투는 `regionLevelCapOf` 사용).
- **수치(hero = 캡 레벨)**:

| 지역 | rec / 실제 캡 | 보스 HP 실제 → 버그(차이) | 정규몹 평균 Lv 실제→버그 | 정규몹 평균 EXP 실제→버그 | 정규몹 평균 골드 |
|---|---|---|---|---|---|
| citadel | 100 / 120 | 599,040 → 464,640 (−22.4%) | 120 → 110 | 14,453 → 11,978 | 11,798 → 9,778 |
| trench | 120 / 140 | 873,600 → 677,600 (−22.4%) | 140 → 130 | 22,361 → 18,538 | 20,898 → 17,325 |
| forge | 140 / 160 | 1,310,400 → 1,016,400 (−22.4%) | 160 → 150 | 32,698 → 27,106 | 35,670 → 29,570 |
| storm | 160 / 180 | 1,872,000 → 1,452,000 (−22.4%) | 180 → 170 | 48,168 → 39,907 | 59,283 → 49,117 |
| temple | 180 / 200 | 2,496,000 → 1,936,000 (−22.4%) | 200 → 190 | 70,930 → 58,730 | 96,051 → 79,530 |

- **추가 영향(태초 신전 Lv.200)**: 버그 캡에서는 몬스터가 Lv.190으로 스케일되어 레벨 차 10 → EXP 보정 50%. 평균 1마리 보정 EXP **29,365 vs 70,930(41.4%)**, 평균 HP 320,772 vs 464,388. 오프라인 정산·자동사냥 보스 판정 모두 온라인 필드보다 10레벨 낮은 콘텐츠로 계산된다.
- **수정 제안**: 두 곳을 `regionLevelCapOf(region)`으로 교체. 회귀 테스트(엔드게임 5지역에서 두 함수 결과 일치) 추가.
- **근거**: `static_checks.json` regions, `qa/analyze.js` 캡 비교, node 계산 출력(§4 본문 표).

### ISS-08 [S3/P2] NET-001 잔여 — `sr_player_patch`의 `character` jsonb 미검증·게스트 빈 해시
- **정적 판독**: `20261228001000_net001_player_authority.sql:40-66`은 `pass_hash`를 확인하고 `level`은 `least(200, greatest(1,…))`, `x/y`는 1560/16380으로 클램프하지만, `character = p_fields->'character'`는 **어떤 필드도 검증하지 않는다**. 클라이언트 `validateCharacter`도 서버 코드가 아니라 클라이언트 JS이며(`SupabaseAdapter.saveCharacter`가 통과시킨 값을 `character`로 그대로 전송), 공개 publishable key로 `rpc/sr_player_patch`를 직접 호출하면 `character.level`·`gold`·`items`·`skillLevels`를 임의 값으로 저장할 수 있다. 또한 `coalesce(r.pass_hash,'') <> ''` 조건 때문에 **게스트 행(pass_hash='')은 id만 알면 누구나 수정 가능**하다.
- **해소된 것**: 이전 `select=*`의 `pass_hash` 노출, anon 직접 INSERT/UPDATE는 회수됨(`revoke insert, update`, 컬럼 grant 목록에 `pass_hash` 없음). `sr_authenticate`·`sr_player_patch` 본인 확인 구조는 존재.
- **수정 제안**: `sr_player_patch`에서 `character`가 object일 때 `level 1..200`, `exp/gold/essence` 범위, `classId` 화이트리스트, `x/y` 클램프, `items` 배열 상한을 SQL로 검증. 게스트는 별도 토큰/세션(또는 예약 이름·rate limit) 부여.
- **한계**: 실서비스 호출·공격 검증은 하지 않았다(`NOT_TESTED`).

### ISS-09 [S3/P3] 던전 난이도 버튼 글자 대비 1:1
- **실제**: 퀘스트 → 지역 이동 → “룬 심연 던전” 아래 `.diffGrid button` 2개(`일반`, `어려움 (잠김)`). `index.html:1808` `.diffGrid>*{background:linear-gradient(#fffaf0,#fbf3df)}`가 적용되지만 `equipBtn`의 글자색 `rgb(255,248,230)`이 그대로 남아 크림 배경에 흰 글자 → 스크린샷에서 빈 버튼으로 보인다(`ui/40-r127-endgame-panel.png`).
- **수정 제안**: `.diffGrid .equipBtn{color:#4a3410}` 등 배경에 맞는 글자색·테두리 명시. r126·r127 동일.

### ISS-10 [S4/P3] 숲 스프라이트 4종 `CHAR_KEYS` 누락
- **실제**: `forestPlant(forest)`·`forestWolf`·`forestBoss`·`forestShroom`의 POI `sprite.type === 'Image'`, `hasAnims:false`. 다른 몬스터는 `Sprite`(idle 애니·그림자). 필드에서만 정적 이미지로 표시되고 전투에서는 `makeChar`가 anim을 생성해 정상.
- **수정 제안**: `CHAR_KEYS`에 `foe-forest-plant`,`foe-forest-wolf`,`boss-forest-ent`,`foe-forest-shroom` 추가.

### ISS-11 [S4/P3] 월드맵 선택 시 스크롤 초기화
- **실제**: 390×844에서 월드맵을 아래로 스크롤해 `태초의 신전` 탭 → 상세·이동 버튼은 신전으로 갱신되지만 `.mapWrap.world.scrollTop`이 현재 지역(새벽 초원) 중심으로 되돌아가 선택 노드가 화면 밖에 있다(`ui/32-...png`). `showFullMap`의 `wrap.scrollTop = cur.offsetTop - …`(`main.ts:2850-2853`)이 매 선택마다 실행된다.
- **수정 제안**: 선택 변경 시 `.mapNode.selected`를 기준으로 스크롤하거나, 현재 지역 센터링은 탭 최초 진입에만 수행.
- **보완**: 월드맵 자체는 13개 노드 모두 스크롤 접근 가능(하단 스크린샷 `33b`에서 별빛 고원~태초의 신전 표시, 모든 라벨 wrap 내부).

### ISS-12 [S4/P3] 전 지역 클리어 후 목표 문구 구식
- **실제**: 13지역·12보스 전부 클리어한 Lv.200 세이브에서 하단 목표 카드가 “황혼 폐허를 넘어설 다음 지역을 기다리며 심연 던전을 탐사하자”로 표시(`02-...png`). `main.ts:2384` 하드코딩 문자열(황혼 폐허가 마지막이던 r95 시절).
- **수정 제안**: 전 지역 클리어 시 “초월 구간 엔드게임(시련의 탑·보스 러시·현상금·주간 레이드)에 도전하자” 등으로 교체.

### ISS-13 [S4/P3] `validateCharacter` x=0/y=0 기본값 치환
- `online.ts:84-85` `num('x') || 430`: x=0인 유효 좌표가 430으로 바뀌고 y=0도 1010으로 바뀐다(실측). `??` + Number.isFinite 사용 권장. 실제 월드 경계(x=0)에 설 수는 드물지만 클램프 로직 일관성 문제.

### ISS-14 [S4/P3] `startRaid()` 메서드 가드 없음
- UI `raidBtn`은 미클리어일 때만 활성(`endgamePanelHtml`). 그러나 `startRaid()` 자체는 `raid.cleared`·`clearedBosses.temple`을 검사하지 않아, 콘솔/디버그 훅으로 반복 호출하면 `winBattle`에서 `raid.cleared`는 이미 true라 보상(정수 30,000·T6)은 안 되지만, 매번 `raidAstel` EXP 8,000,000이 Lv.200 초과 골드 1.6M으로 환산된다(실측 +4.48M 골드/2회차 — 일반 드롭 포함). `startTower`·`startBossRush`도 유사하게 메서드 가드가 없다(UI disabled). 클라이언트 로컬 세이브 조작은 어차피 가능하므로 실서버 권위 전에는 심각도 낮음(관찰).

### ISS-15 [S4/P3] 아키타입 일부 스펙 단순화
- 스펙 §5.1 대비: 지휘관 소환수 `summonFoe(foe.def.summonId, foe)`가 기본값 `hpPct=1, atkPct=1` 사용(스펙 0.4/0.7). 지휘관 “무리 전체 SPD +10%” 없음(ATK +15%만 `commanderAura`, `main.ts:4901`). 술사 3중첩 시 속도 −10% 없음(도트 2.5%/중첩·정화 물약만). 신전 술사(`templeEye`) “받는 피해 증폭형” 대신 다른 술사와 같은 독 도트. 나머지(브루저 방어 파쇄, 수호자 보호막/반사, 암살자 기습/회피, 접두사 8종)는 구현 확인.

### ISS-16 [S4/P3] Lv.200 오프라인 자동사냥 경제
- 실측(Lv.200 태초의 신전 2시간, 자동사냥 ON): 454처치 · 경험치 21,897,328 · **골드 56,340,000** · 정수 7,037 · 장비 10 · 물약 +20/−20. 12시간이면 골드 수억 단위로, 레이드 1회 3M·주간 현상금 0.3~1.25M 대비 압도적이다. `OFFLINE_HUNT_CAP_HOURS=12`, 효율 60%, 킬/분 3.78로 스펙대로 동작하지만, 태초 신전 몬스터 골드(평균 96,051)와 `gold * 0.95`를 그대로 쓰므로 골드 인플레이션과 ISS-02b(10M 상한) 충돌을 만든다. 밸런스 조정 검토 권장.

### ISS-17 [S4/P3] 엔드게임 전투 배경/지역 라벨
- `startTower/startBossRush/startBounty/startRaid`는 `startBattle(this.endgamePoi())`를 호출하지만 영웅을 이동시키지 않아, 플레이어가 초원에 있으면 탑 50층 전투가 초원 배경·“새벽 초원 · 권장 1-10” 라벨로 열린다(`04-r127-tower50-battle.png`). 전투 자체(적 이름 “★ 흡혈 재생 혼돈의 잔영 Lv.200”, ATB, 보상)는 정상. 의도된 “현재 위치에서 시작”인지 확인 필요.

---

## 5. 96종 몬스터 · 15 보스 · 13지역 요약

### 5.1 지역별 몬스터 분포 (일반/보스, 총 96 = 81+15)
| 지역 | 일반 | 보스 | 총 | 비고 |
|---|---:|---:|---:|---|
| meadow 새벽 초원 | 4 | 1 | 5 | slime/shroom/wolf(regionId 없음→meadow) + meadowFox |
| forest 안개숲 | 5 | 1 | 6 | + r125 forestOwl(**필드 미배치**) |
| desert 태양 유적 사막 | 6 | 1 | 7 | + desertJackal(미배치) |
| snow 서리 설원 | 6 | 1 | 7 | + snowHare(미배치) |
| dungeon 룬 심연 던전 | 7 | 1 | 8 | + dungeonMoth(미배치) |
| canyon 룬 협곡 | 7 | 1 | 8 | + canyonGoat(미배치) |
| ruins 황혼 폐허 | 8 | 1 | 9 | + ruinsCat(미배치) |
| plateau 별빛 고원 | 9 | 1 | 10 | + plateauDeer(미배치) |
| citadel 달빛 성채 | 5 | 1 | 6 | 아키타입 5종+신규 1종 |
| trench 별바다 해구 | 6 | 1 | 7 | + trenchOctopus |
| forge 용암 대장간 | 6 | 1 | 7 | + forgeSalamander |
| storm 폭풍 유적 | 6 | 1 | 7 | + stormRabbit |
| temple 태초의 신전 | 6 | 3 | 9 | templeBoss + raidAstel + towerMirror |

- **중복 id 0, 중복 sprite 0, tint 필드 사용 0.** 96종 전부 고유 WebP, 전부 preload·`CHAR_KEYS`에 존재(숲 4종만 CHAR_KEYS 누락, ISS-10). 155개 에셋 복원 대조: `asset_map.json` (전부 `bytes>0`, 96종 스프라이트 해상도 폭 237~427px·높이 290~420px, 알파 bbox 비어 있는 파일 0).
- **스프라이트 콘택트시트**: `sprites/monsters_sheet_1of2.png`, `monsters_sheet_2of2.png` — 96종 모두 개성 있는 외형, 기존 스프라이트 재사용·색 틴트 잔재 없음. `foe-shroom-b` 상단 크롭(`foe-shroom-b_top_crop.png`)에 **갈색 나무뿌리 잔재 없음**(외곽선만).
- **필드 배치**: 87/96 등장. 미등장 9 = 전용 2(raidAstel, towerMirror) + ISS-06 7종.
- **POI 총 197개**: 일반몹 POI 90(2~3마리 무리) · 정예 12 · 보스 13 · NPC 9 · 상자 13 · 이벤트 14 · 채집 13 · 여신상 13 · 포털 13 · 던전 1 · 등대 1 등. 24px 내 근접 0, 다른 POI와 40px 내 근접 0.

### 5.2 보스 15종 (`boss_table.json`)
| id | Lv | HP | 패턴 | 페이즈 |
|---|---:|---:|---|---|
| boss (등대 수호자 엔트) | 9 | 1,150 | 대지 강타 | 0(단일) |
| forestBoss | 13 | 2,500 | 뿌리 강타 | 0 |
| desertBoss | 23 | 5,559 | 모래 폭풍 | 0 |
| snowBoss | 33 | 9,603 | 빙하 강타 | 0 |
| dungeonBoss | 44 | 16,509 | 심연 폭발 | 0 |
| canyonBoss | 54 | 26,006 | 협곡 붕괴 | 0 |
| ruinsBoss | 64 | 41,783 | 황혼 붕괴 | 0 |
| plateauBoss | 74 | 68,000 | 별빛 낙하 | 0 |
| citadelBoss 월영 성주 셀린 | 104 | 384,000 | 월식의 심판 | 2 (70% 월광 소환 2, 50% 월식 shield12%/dmg×0.85/aoe) |
| trenchBoss 별바다 포식자 나하르 | 124 | 560,000 | 대심해 우림 | 2 (65% 해류 역전, 35% 심해의 아가리 atk×1.25/aoe) |
| forgeBoss 대장장이 거신 포르곤 | 144 | 840,000 | 화산 단조 | 2 (60% 과열 atk×1.15/aoe, 30% 용광로 폭발 atk×1.3/enrage) |
| stormBoss 폭풍의 눈 조른 | 164 | 1,200,000 | 뇌명의 심판 | 2 (66% 눈의 고요 shield25%/dmg×0.7, 33% 천둥 폭풍 atk×1.2/aoe) |
| templeBoss 태초의 룬 군주 아우렐 | 184 | 1,600,000 | 태초의 룬 심판 | 3 (70% 룬 기둥 소환 2, 60% 봉인 해제 dmg×0.85, 30% 태초의 분노 atk×1.3/enrage) |
| raidAstel 태초신의 그림자 아스텔 | 200 | **9,000,000** | 태초 심판 | 2 (75% 별의 감옥 dmg×0.75+심판의 눈 2, 45% 종말의 룬 atk×1.3/spd×1.15/aoe/enrage) |
| towerMirror 혼돈의 잔영 | 200 | **6,500,000** | 혼돈의 심판 | 2 (70% 잔영 보호막 shield18%+태초의 사냥개 1, 35% 혼돈 광폭 atk×1.25/aoe) |

- 실브라우저 페이즈 실측: `raidAstel` 74%→phase 0(dmgTakenMult 0.75, `templeEye` 2 소환), 44%→phase 1(atk×1.3, spd×1.15). `towerMirror` 69%→phase 0(shield 1,170,000 = 18%, `templeHound` 1), 34%→phase 1(atk×1.25).
- 보스 러시는 5보스의 HP를 80%로 낮추고 `phases`·`summonId`를 제거한 뒤 접두사 1개(광분→흡혈→빙결→수호→재생)를 붙였다(실측 HP 307,200/448,000/672,000/960,000/1,280,000).

### 5.3 13지역 캡·권장 레벨
| 지역 | y 범위 | 권장 | 캡(실사용 `regionLevelCapOf`) | `regionLevelCap(rec)` 오용값 | 보스 |
|---|---|---:|---:|---:|---|
| meadow | 0–2340 | 1 | 10 | 10 | boss |
| forest | 2340–3510 | 10 | 20 | 20 | forestBoss |
| desert | 3510–4680 | 20 | 30 | 30 | desertBoss |
| snow | 4680–5850 | 30 | 40 | 40 | snowBoss |
| dungeon | 5850–7020 | 40 | 50 | 50 | dungeonBoss |
| canyon | 7020–8190 | 50 | 60 | 60 | canyonBoss |
| ruins | 8190–9360 | 60 | 70 | 70 | ruinsBoss |
| plateau | 9360–10530 | 70 | 80 | 80 | plateauBoss |
| citadel | 10530–11700 | 100 | **120** | 110 | citadelBoss |
| trench | 11700–12870 | 120 | **140** | 130 | trenchBoss |
| forge | 12870–14040 | 140 | **160** | 150 | forgeBoss |
| storm | 14040–15210 | 160 | **180** | 170 | stormBoss |
| temple | 15210–16380 | 180 | **200** | 190 | templeBoss |

- 해금 체인(실측 `unlockedRegions`): 등대 미점화 → `[meadow]`; 점화 → +forest; forest 클리어 → +desert; … storm 클리어 → +temple(13개). 각 단계 정확히 1개씩.
- `WORLD_H=16380`, temple `y1=16380`, portal (1240,16280), entrance (780,15640).

---

## 6. 엔드게임 콘텐츠 실측

### 6.1 해금 게이트 (`lv_unlock.json`)
| 세이브 상태 | 시련의 탑 | 보스 러시 | 주간 레이드 | 일일/주간 현상금 |
|---|---|---|---|---|
| Lv.79 + plateau 클리어 | 잠김 | 잠김 | 잠김 | 활성 |
| Lv.80 + plateau 클리어 | **활성** | 잠김 | 잠김 | 활성 |
| Lv.100 + citadel 클리어 | 잠김(plateau 없음) | **활성** | 잠김 | 활성 |
| Lv.200 + citadel 클리어 | 잠김 | 활성 | 잠김 | 활성 |
| Lv.200 + temple 클리어 | 잠김 | 잠김 | **활성** | 활성 |

- 탑 50층 해금 = `clearedBosses.plateau && level ≥ 80`, 러시 = `citadel && level ≥ 100`, 레이드 = `clearedBosses.temple`, 현상금 = 별도 게이트 없음(해금 지역 풀에서 대상 선정).

### 6.2 보상·상태 실측 (`lv_core_abc.json`, `lv_tower50.json`)
- **주간 레이드**: 9M HP 아스텔 격파 → `raid.cleared=true`, 정수 +30,000, 초월신(T6) 장비 1개 확정(보유 슬롯 우선, 전 슬롯 보유 시 랜덤). 같은 주 2회차 dry run에서는 정수 +62·T6 +0(클리어 보상 1회). 단 EXP 8M→초과 골드 1.6M은 매 전투 발생(ISS-14).
- **시련의 탑**: 1층 권장 Lv.80, 10/20/30/40층 권장 102/127/151/176 → 보스 나하르(124)/포르곤(144)/조른(164)/아우렐(184) 자동 선택. 50층 권장 200 → `towerMirror`. 클리어 보상: `tower.highest=50, best=50, claimed=1..50`, 골드 +3,537,561(층 보상 120,000 + EXP 초과분 포함), 정수 +662, **T6 +1**, 추가 드랍 1. 소탕: `best 30, highest 5` → `highest 20`, claimed 1..20, 골드 +492,000·정수 +2,460. 21층+ 접두사 2개(실측 30층 `summoner+frenzy`, 40층 `ironhide+glacial`).
- **보스 러시**: 5연전 자동 진행(1.1초 간격), 2번째·4번째 보스 후 HP 20% 회복(실측 6.19→6.19→1→1→1은 3번째에서 회복 반영). 완주 시 `cleared=true, claimed=true, bestMs=5,634`, 보상 2배(180초 미만) 2,000,000골드·20,000정수(+전투 드롭·EXP 초과분, 총 골드 +3,654,539·정수 +20,242).
- **현상금**: 일일 대상 `canyonPlant`(접두사 `warded`) 3마리, 클리어 → `dailyDone=true`, 골드 +99,701·정수 +468(기본 80,000/450 + 전투 드롭). 주간 대상 `canyonBoss`(접두사 `warded+vampiric`) 1마리, 클리어 → `weeklyDone=true`, 골드 +566,881·정수 +5,518(기본 550,000/5,500). 대상은 `bountyTarget(kind, key, unlocked, pool)` 해시 결정론(단위 테스트 통과).
- **무한 심연 2.0**: 5층 Lv.50(정예 배율·접두사 `frenzy`), 6층 Lv.51 `dungeonPlant` 2마리, 10층 `plateauBoss` Lv.74 HP 73,100(보스층), 155층 `forgeImp` Lv.200 HP 2,457,861·접두사 `warded+vampiric` 2마리. ATB 라벨 `무한 심연 5·6·10·155층` 모두 실제 층수와 일치(ISS-06 회귀 없음).
- **초월 장비**: `ITEMS` 86종 = 일반 8·희귀 10·영웅 8·전설 6·신화 T0 18·신화 T1~3 각 6·초월 T4~6 각 6. 강화 `enhanceCost` 티어 배율 `[1,8,15,30,55,100,200]`·`maxEnhancePlus` 초월 15/그 외 10. 재련 `refineCost` T4 2,000,000G·2,000 / T5 2,500,000·2,500 / T6 3,000,000·3,000. 분해 T6+15 = 210정수(실측 53→52개, 정수 47,500→47,710). 저장/재로드 후 `opts`·`refineCount`·장착 유지 확인.

---

## 7. 보안 · 데이터 무결성

### 7.1 `sr_resolve_coop` — Lv.30 클램프 잔존 여부
- `develop-src/supabase/migrations` 6개 전수:
  - `20261227010000_sword_rune_coop_authority.sql`: `least(30` 2곳(Lv.30 클램프)
  - `20261227090500_sword_rune_exp_balance.sql`: `least(30` 2곳(같은 클램프, GP-007만 추가)
  - `20261227223000_sword_rune_level200_hotfix.sql`: **`least(30` 0, `least(200` 2곳**(회원 레벨 73행, 정산 214행), `exit when lv >= 200`, `if lv >= 200 then exp_left := 0`
  - `20261228001000_net001_player_authority.sql`: `sr_resolve_coop`를 재정의하지 않음(주석 “level cap 200 hotfix intact”) — `least(200` 1곳은 `sr_player_patch`의 `level` 컬럼용
- PostgreSQL `create or replace function`은 파일명 타임스탬프 순으로 마지막 정의가 유효하므로 **develop 최신 적용 결과는 200 캡**이다. 단, `main` 브랜치에는 핫픽스 파일이 없어 main 기준 적용 시 30 클램프가 유효해진다(ISS-03). 실DB에 어느 마이그레이션까지 적용됐는지는 **확인하지 못함(NOT_TESTED)**.
- 정산 로직·경험치 곡선: SQL `need` 식이 `domain.expForLevel`과 동일(≤100 `round(60*lv^1.45)`, >100 `*(14+21*((lv-100)/100)^1.1)`), `least(200)`·`exp_left=0` 처리 일치. GP-007 레벨차 감쇠도 JS와 동일 임계(3/7/12/19/29/그 외 1%).
- 멱등성: `session_id=p_idempotency_key` 재호출 시 저장된 `rewards`·`events`·`wavesCleared` 반환, 보상 재지급 없음. 파티 2인 미만·requester 미소속 거부, `sr_coop_sessions` insert 권한 회수.

### 7.2 `online.ts` 데이터 무결성
- 좌표: `validateCharacter` x 1560·y **16380**, LocalAuthoritativeServer `move`·SupabaseAdapter `move` 모두 16380. `7020` 잔존 **0**. 실측 move (780, 16280) 성공·snapshot 반영. (x=0/y=0 치환은 ISS-13)
- 레벨: **`level > 99` 거부(ISS-02a)**. SQL과 불일치.
- 경계: exp < 10,000,000(최대 필요 4,494,505로 여유), gold ≤ 10,000,000·essence ≤ 1,000,000(ISS-02b).
- `SupabaseAdapter.rest`는 publishable key만 사용하게 남아 있고, `saveCharacter`는 `validateCharacter` 통과 후 `rpc/sr_player_patch`로 `{p_id, p_pass_hash, p_fields}`를 전송. RPC 실패 시 직접 PATCH 폴백이 남아 있으나 NET-001에서 직접 UPDATE 권한이 회수되어 실패한다(마이그레이션 미적용 DB에서는 구 동작).
- `sr_player_patch`의 character jsonb 미검증·게스트 빈 해시는 ISS-08.

### 7.3 세이브·레거시
- Lv.100/150/200 세이브 주입 → 저장/재로드 100% 동일(`preserved:true` 3/3, 아이템 53개·T6·각성·전직·13지역 visited·정수·골드 포함).
- 손상 JSON → 신규 Lv.1 필드 로드(오류 0), 레거시 v1(`bag`/`weapon`/`armor`, `quest:'done'`) → v5 마이그레이션·장착 2개·`lighthouseLit` true·신규 필드 기본값 생성.
- `lastSeen`/`pendingOfflineHunt` QA-042 보존 로직 3회 검증 완료(위 인벤토리·§4 ISS-02b).

---

## 8. UI / 레이아웃 4뷰포트

### 8.1 지도
| 뷰포트 | 월드맵 노드 | 노드 겹침 | 월드맵 wrap / scrollH·clientH / overflow | 지역지도 wrap(캔버스) | 모달 bodyRem / 가로 overflow |
|---|---:|---:|---|---|---|
| 390×844 | 13 | 0 | 350×443 / 963·437 / 0 | 298×447 | 0 / 0 |
| 390×720 | 13 | 0 | 350×304 / 963·298 / 0 | 232×348 | 0 / 0 |
| 360×640 | 13 | 0 | 320×267 / 879·261 / 0 | 189×284 | 0 / 0 |
| **844×390** | 13 | 0 | 340×191 / 935·185 / 0 | **56×84** | 230 / **805(FAIL)** |

- 월드맵 13노드(새벽 초원…태초의 신전) 모두 존재, 라벨 `지역명 + 권장구간`(예: 태초의 신전 180-200), 전부 1–13. 하단 스크롤 후 7~13번째 노드가 모두 보임(`ui/33b`). 선택 시 상세 “태초의 신전 · 권장 180-200 · 클리어 보스 태초의 룬 군주 아우렐 연결선은 진행 순서이며 실제 길이 아니다.” + `태초의 신전(으)로 이동` 버튼 활성 → 클릭 시 모달 닫힘·regionLabel “태초의 신전 · 권장 180-200”·state y=15640. (선택 시 스크롤 튐은 ISS-11)
- 지역지도 390×844에서 태초의 신전 이동 후 wrap 350×263(비율 0.75 유지), POI·입구·플레이어 마커 표시.

### 8.2 메뉴(9종) 390×844 / 390×720 / 360×640 / 844×390
- 모달 높이 모두 `0.8×innerHeight`(675/576/512/312px), X 버튼 모든 뷰포트 가시, 문서 가로 overflow 0.
- 본문 세로 스크롤 잔여(px, 390×844 → 360×640 → 844×390): 능력치 307→438→556, 스킬 0→0→153, 직업 0→0→122, 가방 570→623→908, 동료 0→22→86(390×844 0), 퀘스트 562→892→902, 지역이동(엔드게임 포함) 725→903→994, 설정 0→0→54. 가로 overflow 전부 0.
- 360×640·가로에서 내부 스크롤은 규격상 허용(기존 ISS-04 계열 관찰 유지).
- 가방 r127: 5열·셀 53개+물약 4셀+칩 8개, 가로 overflow 0.
- 가방 r126: 6열·필터 `<select>`·셀 53개+물약 4, 모달 bodyRem 240, overflow 0.
- 엔드게임 패널: 탑/러시/현상금(일·주)/레이드 4블록 정상 표시, 버튼 5종 상태 정상(해금 게이트 표 §6.1). 단 던전 난이도 버튼 글자 대비 문제(ISS-09).

### 8.3 스킬트리
- 25노드(액티브 8 + 패시브 17), 상태 분포 실측 `maxed 4 / learned 2 / available 1 / locked 18`. 스크롤 컨테이너 내부, 선택 시 상단 상세(예: 룬 강타 3/3 · 단일 피해 ×2.86), CTA “최대 레벨이에요”/“배우기 SP 1”→“정말 투자? SP 1”→확정, SP 404→399→398. 프리셋 미리보기 3종(단일 10SP·광역 10SP·생존 8SP)과 적용(`buildPreset:'aoe'`, SP 398→388) 저장 유지.
- 각성 5행(SP 2/2/2/3/4) 정상, `awn_hp` 0→1·SP 401→399.

---

## 9. 검증 매트릭스 (결정론 vs 실브라우저/실기기)

| 검증 항목 | 결정론적 근거 (단위/정적/Node) | 실브라우저 (Playwright·r126/r127 로컬) | 실기기·실서비스 |
|---|---|---|---|
| EXP 곡선 1~200·MAX·overflow | PASS `endgame.test.ts:15-36`, exp 표 | PASS Lv.100/150/199→200 레벨업 | NOT_TESTED |
| SP·각성 5노드 | PASS `endgame.test.ts:38·208` | PASS 투자·저장(404→…) | NOT_TESTED |
| 13지역 해금·권장·캡 | PASS `unlockChain`, `endgame.test.ts:49-85` | PASS 월드맵 13·신전 이동 | NOT_TESTED |
| R9~R13 필드·POI | PASS 데이터 13지역 좌표(중복 4건 검출) | PASS 필드·전투·배경(r127) | NOT_TESTED(live r126 Lv.200은 샌드박스 GL 제약) |
| 몬스터 96종 데이터·스프라이트 | PASS 96/96 파일·중복 0·틴트 0, 시트 육안 | PASS POI 197개·고유 스프라이트 로드 | NOT_TESTED |
| 보스 15종·패턴·페이즈 | PASS `boss_table.json`·`endgame.test.ts:104-116` | PASS raid/towerMirror 페이즈·소환·보상 | NOT_TESTED |
| 엔드게임(심연/탑/러시/현상금/레이드) | PASS 공식 단위 테스트 | PASS 5·6·10·155층, 탑 50, 러시 5연전, 현상금, 레이드 | NOT_TESTED |
| 초월 장비 T1~T6·+15·재련 | PASS `endgame.test.ts:126-165` | PASS r126/r127 장착·강화·분해·재련·저장 | NOT_TESTED |
| QA-042 오프라인 정산 | PASS `domain.test.ts:462-492` | PASS 3/3(닫기→재로드→수령→중복0) | NOT_TESTED(live r126 동일 코드 정적 확인) |
| 세이브 Lv100/150/200·레거시·손상 | PASS save.test 3/3 | PASS 보존 3/3·레거시·손상 복구 | NOT_TESTED |
| `sr_resolve_coop` Lv.30→200 | PASS 최신 SQL `least(200)` 2곳 | 해당 없음(SQL) — 로컬 시뮬로 대체 | **NOT_TESTED**(실DB 적용 상태) |
| `online.ts` 좌표 | PASS 16380/1560·7020 0 | PASS move y=16280 | NOT_TESTED(Supabase 실호출) |
| `online.ts` 서버 저장 Lv.100~200 | **FAIL** `validateCharacter` 99 캡 | FAIL lv100/150/200 거부 | **NOT_TESTED**(같은 코드로 실서버도 동일) |
| NET-001 RLS/RPC | PASS(정적) revoke·컬럼 grant·RPC 존재 | 해당 없음 | **NOT_TESTED**(실호출·공격 검증) |
| UI 4뷰포트(지도·메뉴·스킬·가방) | — | PASS 3뷰포트 / **FAIL 가로 지역지도** | NOT_TESTED(실폰) |
| live r126 배포 일치 | PASS 해시 `f943527e`/`0cc33a97` = gh-pages | PASS 원격 Chrome 타이틀 로드 | 실기기 NOT_TESTED |
| 200% 글꼴·PWA·소리·장시간 | — | NOT_TESTED | NOT_TESTED |

---

## 10. QA.md / BACKLOG 갱신 제안 (직접 수정 안 함)

- `QA-042`: develop `8629baf`(r127) 로컬 빌드에서 ✕→자동저장→재로드 동일 스냅샷→수령 1회→재로드 중복 0 **3/3 재현 PASS**. 라이브 r126 번들에도 `pendingOfflineHunt`·`offlineClaim` 코드 존재(정적). 실기기·실서비스 저장 동기화까지 확인 후 VERIFIED 권장.
- `QA-028` / ISS-02: **재오픈 제안** — r126·r127 가로 844×390 지역지도 붕괴(캔버스 50×78px, overflow 805px). r107 이후 B 재설계 CSS가 가로 규칙을 덮음.
- 신규 `NET-002`(가칭): `validateCharacter` Lv.99 캡·골드/정수 상한이 Lv.200·SQL 핫픽스와 불일치.
- 신규 `QA-043`(가칭): `main` 마이그레이션 누락(배포 전 정합성), `QA-044`: r127 가방 재련 접근성·상세 정보 회귀(미배포 승인 전), `QA-045`: 엔드게임 POI spots·r125 7종 필드 배치, `QA-046`: offline/bossReady 캡 불일치, `QA-047`: `.diffGrid` 버튼 대비, `QA-048`: `sr_player_patch` character 검증.
- Phase 7 출시 게이트는 **BLOCKED 유지**(S2/P1 2건 + 실기기/Supabase 실호출 NOT_TESTED).

---

## 11. 증거 파일·스크린샷 (절대 경로)

### 핵심 스크린샷 5장
1. `/workspace/sword-rune-qa/evidence/r126-lv200/ui/33b-r127-world-map-bottom-390x844.png` — 월드맵 13지역(하단 R7~R13: 별빛 고원·달빛 성채·별바다 해구·용암 대장간·폭풍 유적·태초의 신전)
2. `/workspace/sword-rune-qa/evidence/r126-lv200/02-r127-field-temple-lv200.png` — R13 태초의 신전 필드(Lv.200·전용 배경 `bg-temple`·파티 3인)
3. `/workspace/sword-rune-qa/evidence/r126-lv200/03-r127-battle-temple-lv200.png` — R13 태초의 신전 전투(심판의 눈 Lv.200 ×2, ATB·스킬 HUD)
4. `/workspace/sword-rune-qa/evidence/r126-lv200/ui/36-r127-skilltree-lv200.png` — 스킬트리(Lv.200·25노드·SP 325/404·빌드 프리셋)
5. `/workspace/sword-rune-qa/evidence/r126-lv200/ui/37-r127-bag-lv200.png` — 가방 r127(미배포 B-concept, 장비 53·물약 65·5열)

### 대표 결함·부가 스크린샷
- 가로 지역지도 붕괴: `/workspace/sword-rune-qa/evidence/r126-lv200/ui/50-r127-region-map-844x390.png`, `ui/52-r127-region-map-844x390-isMobile.png`
- 월드맵 선택(스크롤 되돌림): `ui/32-r127-world-map-temple-selected-390x844.png`
- 엔드게임 패널(던전 난이도 버튼 글자 안 보임): `ui/40-r127-endgame-panel.png`
- 시련의 탑 50층 `towerMirror` 전투: `04-r127-tower50-battle.png`
- QA-042 정산 창 1회차: `qa42/qa042-round1-dialog.png`, 닫은 뒤 `...-after-x.png`, 재로드 `...-after-reload.png`, 수령 후 `...-after-claim.png` (round2·3 동일)
- r126 가방 하단 시트(비교·재련 버튼): `ui/37b-r126-bag-lv200.png`, `ui/38b-r126-item-sheet-t5.png`
- 라이브 r126 타이틀(원격 Windows Chrome): `live/live-r126-title.png`
- 스프라이트 콘택트시트/크롭: `sprites/monsters_sheet_1of2.png`, `sprites/monsters_sheet_2of2.png`, `sprites/foe-shroom-b_top_crop.png`
- 각성 투자: `ui/42-r127-awaken-invested.png` · 레거시/손상 세이브: `save/20-...png`, `save/21-...png`

### 데이터 JSON·로그
- `/workspace/sword-rune-qa/evidence/r126-lv200/unit-tests-develop-r127.txt` (92/92)
- `/workspace/sword-rune-qa/evidence/r126-lv200/unit-tests-develop-r126.txt` (92/92)
- `/workspace/sword-rune-qa/evidence/r126-lv200/static_checks.json` — 해금 체인·EXP·지역 캡·SQL 집계·아이콘·분포
- `/workspace/sword-rune-qa/evidence/r126-lv200/lv_core_abc.json` — POI/필드/R13 전투/엔드게임 4종/페이즈
- `/workspace/sword-rune-qa/evidence/r126-lv200/lv_tower50.json` — 탑 50층·보스 선택·페이즈·보상
- `/workspace/sword-rune-qa/evidence/r126-lv200/lv_qa42.json` — QA-042 3회
- `/workspace/sword-rune-qa/evidence/r126-lv200/lv_save_tests.json` — Lv100/150/200 보존·손상·레거시·온라인 검증 거부
- `/workspace/sword-rune-qa/evidence/r126-lv200/lv_levelup.json` — 100→101·150→151·199→200
- `/workspace/sword-rune-qa/evidence/r126-lv200/lv_endless.json` — 무한 심연 5·6·10·155층
- `/workspace/sword-rune-qa/evidence/r126-lv200/lv_ui.json` · `lv_shots.json` · `lv_unlock.json` · `lv_r126_check.json` · `lv_diffbtn.py` 출력
- `/workspace/sword-rune-qa/evidence/r126-lv200/boss_table.json` · `asset_map.json` · `sprites/monster_sprite_audit.json`
- 스크립트: `/workspace/sword-rune-qa/qa/lv_*.py`, `lv_common.py`, `analyze.js`, `bundle/*.cjs`
- 로컬 검증 빌드: `/workspace/sword-rune-qa/r127-build/phase1/dist-final/` (r127), `/workspace/sword-rune-qa/r126-build/phase1/dist/` (r126) — 실제 에셋 복원본 사용
