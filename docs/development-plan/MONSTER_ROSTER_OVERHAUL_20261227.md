# 🐉 Sword & Rune — 1~200렙 고유 몬스터 비주얼 로스터 재설계 (13개 지역 · 기존 83종 → 목표 96종)

## 최신 목표 개정 — 몬스터 96종 (Tomi, 2026-12-27 KST)
- develop `c7694a94`의 data.ts MONSTERS 전수 확인: **현재 실제 83종(일반·기타 비보스 68 + 보스 15), 지역 13개**. 사용자 목표는 **고유 몬스터 96종**, 즉 신규 ID 13종(+13)이며 아래의 83종 수치는 기존 구현/원래 비주얼 로스터 기준으로 보존한다. 96 구현 완료 아님.
- **배분 제안(세부 승인 전):** 기존 13개 지역에 각 1종씩 새로운 일반/특수 역할 몬스터 추가, 목표 비보스 81+보스 15=96. 신규 지역/보스 필요 없는 기본안이며 Tomi가 추가분 지역·역할·보스 수를 별도 확정할 수 있다. 단순 색/정예 접두사·스킨 변주/복제 ID를 별도 고유 몬스터로 카운트하지 않는다.
- 각 추가 몹은 지역 세계관·레벨 범위·유니크 ID·실루엣·전투 역할·실제 스프라이트 키/폴백·앵커·크기·출현 조건/밀도·HP/공/방/속도/경험치/골드/드롭 후보 및 QA 기준을 기존 로스터 표와 연결해서 제안. 기존 83종/스프라이트 제작분/밸런스·세이브·ID 보존. 저레벨 몹 경험치 감소/난이도 곡선·조우/전투/보상 반복·리스폰과 충돌하지 않게 검증. 
- 새 콘텐츠(+13 ID/스탯/출현)는 기존 Phase 8 END-001 상세 범위에 연결, 아트는 기존 2.17 및 몬스터 로스터 시각 배치와 연동. 같은 ID 두 번 구현 금지; 기존 P0/P1·릴리스 게이트·승인 절차 유지. 별도 Phase/QA ID 발행하지 않음. 추가 13종 상세 스펙 및 구현 착수 범위는 Muse가 제안하고 Tomi 승인 후 진행.


> **최신 2026-12-27 Tomi 결정:** [공통 디자인 제0.1절](DESIGN_SYSTEM.md) 개방형 B안 우선. 옛 일방향 길/상단 몬스터 고정 시안은 필드·전투 구조 참고에서 제외. 기존 기능/최신 수치/작업 승인 게이트 유지.

[방향별 현장 전투·보스전 시안](references/visual-concepts/20261227-b-open-combat-directions.png) / [월드 오브젝트 시안](references/visual-concepts/20261227-b-world-objects.png). r121 실제 제작된 스프라이트·기존 Batch 계획 및 타깃 ID·스탯·로드 테스트를 보존. 모든 실제 몹은 360도 열린 필드에서 각 방향 조우와 모든 방향 시각 정렬을 지원하는 소형 실루엣/발앵커를 사용, 시안 속 종족을 신규 데이터로 만들지 않는다. 83종 개별 프롬프트/보호 계약은 이 문서 본문 기준. 참고 그림은 유형·형태/광원 예시이며 83종 개별 제작이 완료된 게 아니다.

기준일 2026-12-27 KST. 작성: Pickle 보조 에이전트(읽기 전용 분석), 대상: Muse(구현·아트). 상태: **비주얼 로스터 설계 제안(구현·검증 아님)**.
근거 스냅샷: `origin/main` **`cfed3fe`**, `origin/develop` **`a503351`**(r118), `origin/gh-pages` **`9c0d275b`**(r118 배포). 모든 83종의 `id`·`name`·`sprite`·`tint`·`level`·`scale`·`boss`는 `origin/develop:phase1/src/data.ts`의 `MONSTERS`에서 직접 읽었고(작성 중 r118로 Lv.100~200 신규 5지역 31종이 임시 스프라이트+틴트로 구현됨 — 이 문서의 `기존 sprite` 열은 그 실제 r118 값을 반영한다), 스프라이트 실측값은 2026-12-27 배포 번들(`index.html`에 인라인된 46개 WebP)을 디코드해 잰 값이다.

> ## 먼저 읽을 것 — 이 문서의 사용 규칙
> 1. **이 문서는 SSOT를 대체하지 않는다.** 전체 기획·아키텍처는 `MASTER_PROMPT.md`, 단계·소유권은 `ROADMAP.md`, 작업 상태는 `BACKLOG.md`, 검증은 `QA.md`·`PROGRESS.md`, 공통 디자인·에셋 기준은 `DESIGN_SYSTEM.md`·`MOBILE_UI_UX_REFERENCE.md`·`REFERENCE_MEASUREMENTS.md`가 기준이다. **Lv.100~200 신규 지역·몬스터 31종의 `id`·아키타입·수치·기믹은 `LEVEL_200_ENDGAME_SPEC_20261227.md`(§4.2, §5.1~5.6)가 SSOT**이며, 이 문서는 그 위에 **고유 스프라이트 키·실루엣·이미지 생성 프롬프트**만 얹는 비주얼 로스터 문서다. 어떤 `QA-NNN`·백로그 ID의 상태도 이 문서가 판정하지 않는다.
> 2. **이 문서는 문서 1개만 추가한다.** 코드(`phase1/`), `QA.md`, `BACKLOG.md`, `PROGRESS.md`, `ROADMAP.md`, `LEVEL_200_ENDGAME_SPEC_20261227.md`, `gh-pages`, `develop`는 건드리지 않는다. 구현은 AGENTS.md 절차(develop 구현 → 단위·실기기 검증 → PROGRESS/BACKLOG/QA 갱신)로 별도 진행한다.
> 3. **호환 원칙 — `id`·스탯·세이브·전투 로직 불변, `sprite` 키만 교체.** 기존 52종의 `id`, `hp/atk/def/spd/exp/gold/level/boss/regionId`, 세이브(`save.v=5`, `clearedBosses`, `counters`, `pendingOfflineHunt.regionId`), 전투 공식·아키타입·접두사·페이즈는 **바꾸지 않는다.** 바뀌는 것은 `MONSTERS[id].sprite`(신규 키)뿐이며, 신규 키에 해당하는 이미지 파일이 아직 없으면 **`fallbackSprite` 매핑으로 기존 12개 스프라이트 키로 자동 폴백**해 깨짐이 0이 되게 한다(§5.2).
> 4. **"색칠 재사용" 금지.** 같은 실루엣에 `tint`만 바꾸는 방식(`이끼/서리/심연/용암/황혼/별빛` + 같은 슬라임·버섯·늑대·고블린·식인꽃·해골)을 3~8지역과 신규 5지역에서 **전부 폐기**하고, 지역마다 완전히 다른 종족·실루엣으로 재편한다. 예외는 **1~2지역 시그니처 6종**(`foe-slime`, `foe-shroom`, `foe-wolf`, `foe-goblin`, `foe-plant`, `boss-ent`)과 이를 이어받은 초원 보스 `boss-ent`뿐이다.
> 5. **이 문서의 수치·프롬프트는 제안값이다.** 프롬프트는 이미지 생성용 초안이며, 생성 결과가 §4.5 실루엣 검수를 통과하지 못하면 프롬프트를 다시 쓰거나 재생성한다. 실제 생성·커밋·배포는 별도 작업이다.

---

## 0. 결론 요약

- **현재**: 13개 지역 중 8개 지역(52종)이 **스프라이트 12개**를 공유한다(52 ÷ 12 = **4.33종/키**). 특히 일반 몬스터 44종 중 **41종(93%)이 `foe-slime/shroom/wolf/goblin/plant/skeleton` 6개 키**의 틴트 변형이고, 나머지 3종(`ruinsEnt`, `plateauEnt`, `plateauGolem`)은 **보스 스프라이트(`boss-ent`, `boss-golem`)를 일반 몹으로 재사용**한다. 3~8지역(사막·설원·심연·협곡·폐허·고원) 일반 37종 가운데 **고유 스프라이트는 0종**이다.
- **제안 한 줄**: **13개 지역 83종 전부에 고유 스프라이트 키를 부여**한다. 기존 52종은 `id`를 유지한 채 `sprite`만 새 키로 교체하고(시그니처 6종은 유지), 신규 5개 지역 31종(일반 24 + 지역 보스 5 + 엔드게임 보스 2)은 모두 새 키·새 실루엣으로 설계한다. 새로 그려야 하는 스프라이트는 **77종**(시그니처 6종 제외)이다.
- **지역별 종족 계열(요약)**:
  - 1~2지역(초원·숲): 슬라임·버섯·늑대·고블린·식인꽃·엔트 **시그니처 유지**, 안개숲 중복 3종만 개성화(안개 박쥐·안개 올빼미·고대 엔트).
  - 3지역 사막: 사막 도적·붕대 미라·유적 스카라브·사막전갈·모래 정령 + 모래무덤 리치.
  - 4지역 설원: 서리 여우·빙하 예티·빙하 박쥐·눈보라 정령·고드름 골렘 + 빙결 거인.
  - 5지역 심연: 사슬 기사·심연 가고일·눈알 괴물·그림자 마법사·박쥐 군체·심연 거머리 + 심연의 룬 군주.
  - 6지역 협곡: 도마뱀 전사·바위 날개·용암 갑각충·협곡 매·석재 골렘·협곡 뿔양 + 협곡의 룬 거신.
  - 7지역 폐허: 갑주 망령·까마귀 기사·부서진 종·유령 사냥개·유령 집사·촛농 유령·황혼 석상 + 황혼의 폐허 군주.
  - 8지역 고원: 성좌 사자·천공 그리핀·수정 비룡·운석 정령·별똥별 정령·하늘 고래·성좌 수호자·별결정 골렘 + 별의 파수꾼.
  - 9~13지역(Lv.100~200): 달그림자 사냥개·성채 망령 기사·은빛 석상병·달거미 직조자(성채) / 산호 괴수·성해 해파리·심해 갑각기사·별바다 추적자·해구 인도자(해구) / 화염 정령·쇳물 골렘·모루 수호기·불똥 도둑·대장간 감독관(대장간) / 번개 정령·피뢰 석상·폭풍 매·풍압 거상·천둥 북장이(폭풍) / 심판의 눈·태초의 사냥개·룬 수호 석상·태초의 맹세 기사·별의 사제(신전) + 지역 보스 5 + 엔드게임 보스 2(`아스텔`, `혼돈의 잔영`).
- **실행 순서**: Batch 1(성채·해구 11종) → Batch 2(대장간·폭풍·신전 + 엔드게임 보스 2, 20종) → Batch 3(사막·설원·심연 19종) → Batch 4(협곡·폐허·고원 24종) → Batch 4+(안개숲 중복 개성화 3종, 선택). **Batch 1~2(신규 31종)만으로도 1~200렙의 "새 몬스터" 체감이 완성**되고, 3~4는 기존 지역의 색칠 재사용을 걷어낸다.

---

## 1. 현재 문제 요약 (실측 1)

### 1.1 스프라이트 재사용 분포 — 52종이 12개 키를 공유

`origin/develop:phase1/src/data.ts` → `MONSTERS` 52개 항목을 전수 집계한 값이다.

| 기존 sprite 키 | 사용 종수 | 사용 몬스터 (`id`) |
|---|---:|---|
| `foe-shroom` | **8** | 버섯 요정(`shroom`), 안개 버섯 요정(`forestShroom`), 모래 버섯 요정(`desertShroom`), 서리 버섯 요정(`snowShroom`), 룬 버섯 요정(`dungeonShroom`), 붉은 버섯 요정(`canyonShroom`), 폐허 버섯 요정(`ruinsShroom`), 별가루 버섯 요정(`plateauShroom`) |
| `foe-wolf` | **8** | 초원 늑대(`wolf`), 그림자 늑대(`forestWolf`), 사막 늑대(`desertWolf`), 설원 늑대(`snowWolf`), 심연 늑대(`dungeonWolf`), 협곡 늑대(`canyonWolf`), 황혼 늑대(`ruinsWolf`), 별빛 늑대(`plateauWolf`) |
| `foe-plant` | **7** | 숲 식인꽃(`forestPlant`), 선인장 식인꽃(`desertPlant`), 빙결 식인꽃(`snowPlant`), 심연 식인꽃(`dungeonPlant`), 붉은 룬 식인꽃(`canyonPlant`), 황혼 룬 식인꽃(`ruinsPlant`), 별꽃 식인꽃(`plateauPlant`) |
| `foe-goblin` | **7** | 숲 고블린(`forestGoblin`), 모래 고블린(`desertGoblin`), 설원 약탈자(`snowGoblin`), 룬 고블린(`dungeonGoblin`), 협곡 약탈자(`canyonGoblin`), 폐허 약탈자(`ruinsGoblin`), 고원 약탈자(`plateauGoblin`) |
| `foe-skeleton` | **6** | 유적 해골병(`desertSkeleton`), 얼어붙은 해골병(`snowSkeleton`), 심연 해골기사(`dungeonSkeleton`), 협곡 룬 기사(`canyonSkeleton`), 황혼 기사 망령(`ruinsSkeleton`), 별빛 기사 망령(`plateauSkeleton`) |
| `foe-slime` | **5** | 이끼 슬라임(`slime`), 심연 슬라임(`dungeonSlime`), 용암 슬라임(`canyonSlime`), 황혼 슬라임(`ruinsSlime`), 별빛 슬라임(`plateauSlime`) |
| `boss-ent` | **4** | 등대 수호자 엔트(`boss`, 보스), 숲의 고대 엔트(`forestBoss`, 보스), 황혼 고목 정령(`ruinsEnt`, **일반**), 별빛 고목 정령(`plateauEnt`, **일반**) |
| `boss-abyss` | **2** | 심연의 룬 군주(`dungeonBoss`, 보스), 별의 파수꾼(`plateauBoss`, 보스) |
| `boss-golem` | **2** | 협곡의 룬 거신(`canyonBoss`, 보스), 별결정 골렘(`plateauGolem`, **일반**) |
| `boss-sand-lich` | **1** | 모래무덤 리치(`desertBoss`, 보스) |
| `boss-ice-golem` | **1** | 빙결 골렘(`snowBoss`, 보스) |
| `boss-lich` | **1** | 황혼의 폐허 군주(`ruinsBoss`, 보스) |
| **합계** | **52** | 일반 44 + 보스 8 |

- **일반 44종 = 6개 기본 foe 스프라이트 41종 + 보스 키 3종**(`ruinsEnt`→`boss-ent`, `plateauEnt`→`boss-ent`, `plateauGolem`→`boss-golem`).
- **보스 8종 = 6개 boss 스프라이트**를 사용하며, `boss-ent`(초원·숲)와 `boss-abyss`(심연·고원)는 보스끼리도 중복이다.
- 즉 **지역 3~8(사막·설원·심연·협곡·폐허·고원) 일반 37종의 고유 스프라이트는 0종**이고, 전부 "기본 6종 + `tint`" 또는 "보스 키 재사용"이다.

### 1.2 지역별 현재 구성과 중복도

| # | 지역 (Lv.) | 일반 종수 | 현재 일반 몬스터 → 기존 sprite (tint) | 현재 보스 → sprite | 고유 스프라이트 |
|---|---|---:|---|---|---:|
| 1 | 새벽 초원 (1–10) | 3 | `slime`→foe-slime, `shroom`→foe-shroom, `wolf`→foe-wolf | `boss`→boss-ent | 3 (시그니처) |
| 2 | 안개숲 (10–20) | 4 | `forestPlant`→foe-plant(0xb8ffc4), `forestGoblin`→foe-goblin, `forestShroom`→foe-shroom(0xa8e6c9), `forestWolf`→foe-wolf(0x9fb8ff) | `forestBoss`→boss-ent(0x8fe6a0) | 0 (초원 재사용) |
| 3 | 태양 유적 사막 (20–30) | 5 | `desertGoblin`→foe-goblin(0xffd28a), `desertShroom`→foe-shroom(0xf2d492), `desertSkeleton`→foe-skeleton(0xffe4ae), `desertWolf`→foe-wolf(0xffcf8a), `desertPlant`→foe-plant(0xffc46b) | `desertBoss`→boss-sand-lich | 0 |
| 4 | 서리 설원 (30–40) | 5 | `snowWolf`→foe-wolf(0xd9f3ff), `snowGoblin`→foe-goblin(0xcfe8ff), `snowSkeleton`→foe-skeleton(0xbfe9ff), `snowShroom`→foe-shroom(0xc9f7ff), `snowPlant`→foe-plant(0xbfe3ff) | `snowBoss`→boss-ice-golem | 0 |
| 5 | 룬 심연 던전 (40–50) | 6 | `dungeonSkeleton`→foe-skeleton(0xc9a7ff), `dungeonShroom`→foe-shroom(0xd0b3ff), `dungeonGoblin`→foe-goblin(0xb99aff), `dungeonWolf`→foe-wolf(0xb99aff), `dungeonSlime`→foe-slime(0x9a7aff), `dungeonPlant`→foe-plant(0xd0a2ff) | `dungeonBoss`→boss-abyss | 0 |
| 6 | 룬 협곡 (50–60) | 6 | `canyonGoblin`→foe-goblin(0xffb37a), `canyonShroom`→foe-shroom(0xff9d7a), `canyonSkeleton`→foe-skeleton(0xffc9a3), `canyonWolf`→foe-wolf(0xffb37a), `canyonSlime`→foe-slime(0xff8a5c), `canyonPlant`→foe-plant(0xff9d7a) | `canyonBoss`→boss-golem(0xffa36b) | 0 |
| 7 | 황혼 폐허 (60–70) | 7 | `ruinsSkeleton`→foe-skeleton(0xd8b8ff), `ruinsShroom`→foe-shroom(0xc9a2e8), `ruinsGoblin`→foe-goblin(0xc9a2e8), `ruinsWolf`→foe-wolf(0xd8b8ff), `ruinsSlime`→foe-slime(0xb79ad9), `ruinsPlant`→foe-plant(0xe8a2c9), `ruinsEnt`→**boss-ent**(0xa88ac9) | `ruinsBoss`→boss-lich(0xd8b8ff) | 0 |
| 8 | 별빛 고원 (70–80) | 8 | `plateauSkeleton`→foe-skeleton(0xa8d8ff), `plateauShroom`→foe-shroom(0x9fd0ff), `plateauGoblin`→foe-goblin(0x8fc9ff), `plateauWolf`→foe-wolf(0xa8d8ff), `plateauSlime`→foe-slime(0x7ab8ff), `plateauPlant`→foe-plant(0xb8e6ff), `plateauEnt`→**boss-ent**(0x8fc9e8), `plateauGolem`→**boss-golem**(0xa8d8ff) | `plateauBoss`→boss-abyss(0xa8d8ff) | 0 |
| 9 | 달빛 성채 (100–120) | 4 | (r118 임시: `foe-wolf`·`foe-skeleton`·`boss-golem`·`foe-plant` + tint) | `citadelBoss`→boss-lich(0xb9c4ff) | 0 |
| 10 | 별바다 해구 (120–140) | 5 | (r118 임시: `foe-plant`·`foe-slime`·`foe-goblin`·`foe-wolf`·`foe-skeleton` + tint) | `trenchBoss`→boss-abyss(0x5fe0d0) | 0 |
| 11 | 용암 대장간 (140–160) | 5 | (r118 임시: `foe-slime`·`boss-golem`·`foe-goblin`·`foe-goblin`·`foe-skeleton` + tint) | `forgeBoss`→boss-golem(0xff9a3a) | 0 |
| 12 | 폭풍 유적 (160–180) | 5 | (r118 임시: `foe-shroom`·`foe-skeleton`·`foe-wolf`·`boss-golem`·`foe-goblin` + tint) | `stormBoss`→boss-abyss(0xd8d0ff) | 0 |
| 13 | 태초의 신전 (180–200) | 5 | (r118 임시: `foe-plant`·`foe-wolf`·`boss-golem`·`foe-skeleton`·`foe-goblin` + tint) | `templeBoss`→boss-lich(0xffe9a8); 엔드게임 `raidAstel`→boss-abyss(0xffd76a), `towerMirror`→boss-lich(0xc9a7ff) | 0 |

### 1.3 왜 문제인가 (실측 근거)

- **실루엣 동일**: `tint`는 픽셀 색만 곱하므로 외곽선·비율·자세가 같다. 3지역의 "모래 고블린"과 8지역의 "고원 약탈자"는 **같은 그림**이다.
- **정규 키 오용**: `ruinsEnt`·`plateauEnt`·`plateauGolem`은 `boss-*` 키를 일반 몹으로 쓴다. 실제 전투 표시 높이도 일반 64px / 정예 76px / 보스 118px(`main.ts` `startBattle`의 `makeChar(def.sprite, …, def.boss ? 118 : poi.elite || wave?.elite ? 76 : 64, …)`)로 고정이라, 보스 그림을 줄여 일반 몹처럼 쓰는 상태가 된다.
- **필드 POI 높이**: 일반 몹 `addPoi('monster', …, 62~106)`, 보스 `addPoi('boss', …, 175~225)` — 지역이 올라갈수록 height만 커질 뿐 그림은 같다.
- **비주얼 다양성**: 12개 그림으로 13개 지역·52종을 버팀 → 지역 테마(사막·설원·심연·협곡·폐허·고원)가 이름과 `tint`에만 존재한다.
- **신규 5지역(r118 구현)도 1차 구현이 기존 스프라이트 + 틴트**라, 그대로 두면 Lv.100~200도 같은 문제를 반복한다(신규 5지역 31종의 현재 `sprite`는 `foe-wolf`·`boss-abyss`·`boss-lich` 등 기존 12키의 틴트 재사용).

---

## 2. 로스터 원칙

1. **지역 = 생태계.** 한 지역의 일반 몬스터 4~8종은 같은 지역 테마·팔레트를 공유하되, **종족·몸 구조·실루엣이 서로 다르다.** 같은 지역에 같은 종족(예: 가고일 2종, 골렘 2종)을 두지 않는다(아래 표는 모두 지역 내 1종씩).
2. **지역 간 실루엣 0중복.** 다른 지역의 어떤 종과도 실루엣 앵커(주 실루엣 + 돌출부 2개)가 겹치지 않는다. 같은 계열(개/박쥐/골렘/사제 등)이 여러 지역에 나오는 경우는 **구조 자체를 다르게** 설계한다(§4.5의 같은 계열 비교 항목 참고).
3. **시그니처 6종 유지.** `foe-slime`, `foe-shroom`, `foe-wolf`, `foe-goblin`, `foe-plant`, `boss-ent`는 초원·숲의 대표 몹으로 **키·아트를 그대로 유지**한다. 안개숲의 중복 3종(`forestWolf`·`forestShroom`·`forestBoss`)만 가볍게 개성화한다(안개 박쥐·안개 올빼미·고대 엔트).
4. **보스 전원 고유.** 지역 보스 8 + 신규 지역 보스 5 + 엔드게임 보스 2 = **15종 모두 고유 보스 스프라이트 키**를 가진다(중복 보스 0). `boss-ent`(초원)만 시그니처로 유지한다.
5. **`id`는 그대로, `sprite`만 교체.** 새 종족 이름이 기존 `id`(예: `desertGoblin`)와 어긋나도 **`id`를 바꾸지 않는다**(세이브·카운터·퀘스트·`pendingOfflineHunt.regionId`·도감 호환). `name`은 표시용이라 제안 이름으로 바꿀 수 있다.
6. **키 명명 규칙.** 기존 접두를 유지해 일반 `foe-<영문-슬러그>`, 보스 `boss-<영문-슬러그>`, 전부 소문자 kebab-case. **한 키 = 한 몬스터 1:1**(공유 0). 파일명도 같은 키(`<key>.webp`, 소스 레포 루트 `assets/<key>.webp` — `phase1/src/main.ts` 기준 `../../assets/<key>.webp`).
7. **틴트 제거.** 고유 아트가 들어오는 순간 그 항목의 `tint`는 삭제한다(고유 색을 `tint`가 다시 곱하면 어두워진다). 아트 투입 전 폴백 경로에서는 기존 `tint`를 그대로 둔다.
8. **등급별 규칙.** 일반·정예·보스의 구분은 §4.4. **정예는 새 스프라이트를 만들지 않는다**(같은 일반 키 재사용 + `★` 접두 + 표시 크기 76px). 보스만 별도 키·별도 아트.

---

## 3. 지역별 고유 몬스터·보스 로스터 (13개 지역 · 83종)

표 읽는 법
- **id**: `data.ts` `MONSTERS`의 변경하지 않는 키.
- **현재(또는 제안) 이름**: 기존 몬스터는 현재 `name` + 레벨, 신규 몬스터는 `LEVEL_200_ENDGAME_SPEC_20261227.md`의 제안 이름 + 기본 레벨.
- **새 제안 이름**: 새 종족에 더 어울리는 이름(없으면 `—`). 이름 변경은 표시용이며 `id`와 무관하다.
- **기존 sprite**: `origin/develop` r118 `MONSTERS`의 현재 `sprite` + `tint`(0x…). 신규 5지역·엔드게임 보스도 r118에 들어간 임시 `sprite`·`tint`를 적었다(스펙 §5.2·§5.5 표와 일치).
- **신규 sprite 키**: 교체·신규로 넣을 키. 시그니처 6종은 `(유지)` 표기.
- **권장 이미지 생성 프롬프트(영문)**: **§4.2의 공통 접미사 `STYLE`을 뒤에 붙여 사용**한다(표에는 피사체 묘사만). 보스는 `BOSS` 접미사까지 붙인다.
- **실루엣·형태 특징**: 실루엣 테스트(§4.5)의 기준 문장. "앵커"는 실루엣에서 가장 먼저 읽혀야 하는 형태 요소다.

### 3.1 새벽 초원 (meadow · Lv.1–10) — 일반 3 · 보스 1

테마: 밝은 초원·아침 햇살·룬 등대. 팔레트: `#7EC850` 중심 + 따뜻한 노랑·분홍·보라 야생화. **전원 시그니처 유지(신규 작업 0).**

| id | 현재(또는 제안) 이름 | 새 제안 이름 | 기존 sprite | 신규 sprite 키 | 실루엣·형태 특징 | 권장 이미지 생성 프롬프트(영문) |
|---|---|---|---|---|---|---|
| `slime` | Lv.1 이끼 슬라임 | — (시그니처 유지) | `foe-slime` | `foe-slime` (유지) | **앵커: 둥근 젤리 덩어리 + 머리 위 새순.** 큰 반짝 눈, 짧은 팔, 초록 반투명 젤리 | round glossy green slime blob with tiny sprout on head, big sparkling eyes, stubby arms |
| `shroom` | Lv.3 버섯 요정 | — (시그니처 유지) | `foe-shroom` | `foe-shroom` (유지) | **앵커: 빨간 갓 버섯 모자 + 요정 날개.** 꽃잎 치마, 마법 지팡이 | tiny mushroom fairy with red-spotted cap, leaf skirt, translucent wings, flower wand |
| `wolf` | Lv.5 초원 늑대 | — (시그니처 유지) | `foe-wolf` | `foe-wolf` (유지) | **앵커: 웅크린 포효 자세의 회청색 늑대 + 큰 갈기.** 목걸이 방울, 앞발 발톱 | blue-grey prairie wolf in crouching pounce pose, thick mane, small collar bell |
| `boss` | Lv.9 등대 수호자 엔트 | — (시그니처 유지) | `boss-ent` | `boss-ent` (유지) | **앵커: 사슴뿔 가지 + 이끼 수염의 거대 나무 정령.** 등에 등대 불빛 씨앗 | colossal ancient ent with antler branches, mossy beard, glowing amber eyes, lighthouse seed on back |

### 3.2 안개숲 (forest · Lv.10–20) — 일반 4 · 보스 1

테마: 짙은 숲·청록 안개·빛나는 이끼. 팔레트: `#2E5D3A` + `#5fe0c0` 안개 발광. 식인꽃·고블린은 시그니처 유지, 나머지 3종만 개성화.

| id | 현재(또는 제안) 이름 | 새 제안 이름 | 기존 sprite | 신규 sprite 키 | 실루엣·형태 특징 | 권장 이미지 생성 프롬프트(영문) |
|---|---|---|---|---|---|---|
| `forestPlant` | Lv.10 숲 식인꽃 | — (시그니처 유지) | `foe-plant` · 0xb8ffc4 | `foe-plant` (유지) | **앵커: 거대 아귀 꽃머리 + 덩굴 팔.** 보라 입술, 날카로운 이빨, 잎사귀 깃 | man-eating purple flower with huge toothed maw, curling vine arms, green leaves |
| `forestGoblin` | Lv.11 숲 고블린 | — (시그니처 유지) | `foe-goblin` | `foe-goblin` (유지) | **앵커: 잎사귀 머리칼 + 큰 귀 고블린 + 단검.** 가죽 조끼 | grinning forest goblin with leaf-green hair, big ears, small dagger, leather vest |
| `forestShroom` | Lv.11 안개 버섯 요정 | **안개 올빼미** | `foe-shroom` · 0xa8e6c9 | `foe-mist-owl` | **앵커: 통통한 올빼미 몸통 + 둘로 갈라진 귀깃.** 원형 큰 눈, 접힌 깃털 망토, 부리 | plump mist owl with two tufted ear feathers, huge round eyes, teal mist feathers, folded wing cloak |
| `forestWolf` | Lv.12 그림자 늑대 | **안개 박쥐** | `foe-wolf` · 0x9fb8ff | `foe-mist-bat` | **앵커: 매달린 듯한 막 날개 두 장 + 둥근 털 몸통.** 초승달 귀, 송곳니, 청록 눈 | round fluffy mist bat with big leathery wings spread, crescent ears, tiny fangs, teal glow |
| `forestBoss` | Lv.13 숲의 고대 엔트 | **안개 고대 엔트** (표시명 유지 가능) | `boss-ent` · 0x8fe6a0 | `boss-elder-ent` | **앵커: 등에 버섯 군락 + 올빼미 둥지가 달린 더 큰 엔트.** 뿌리 다리, 가슴에 청록 심장 불빛, 뿔 가지 위 이끼 수염 | giant elder treant king with mossy antler crown, mushrooms and an owl nest on shoulders, glowing teal heart, root legs |

### 3.3 태양 유적 사막 (desert · Lv.20–30) — 일반 5 · 보스 1

테마: 황금 모래·고대 유적·오아시스 청록. 팔레트: `#E3B96B` / `#dfb765` + `#2fb6a8` 포인트, 석양 주황. 종족: 사막 도적·미라·스카라브·전갈·모래 정령.

| id | 현재(또는 제안) 이름 | 새 제안 이름 | 기존 sprite | 신규 sprite 키 | 실루엣·형태 특징 | 권장 이미지 생성 프롬프트(영문) |
|---|---|---|---|---|---|---|
| `desertGoblin` | Lv.20 모래 고블린 | **모래 도적** | `foe-goblin` · 0xffd28a | `foe-desert-bandit` | **앵커: 얼굴 절반을 가린 사막 두건 + 눈만 빛남.** 쌍곡단검, 가벼운 붕대 갑옷, 물통 | desert bandit wrapped in sand scarf, only glowing eyes visible, twin curved daggers, light cloth wraps |
| `desertShroom` | Lv.20 모래 버섯 요정 | **모래 정령** | `foe-shroom` · 0xf2d492 | `foe-desert-sand-spirit` | **앵커: 소용돌이 모래 몸통 + 떠 있는 황금 가면.** 가면 눈 두 개, 아래로 흐르는 모래 꼬리, 양손에 작은 모래 항아리 | whirlwind sand spirit with floating golden mask, two glowing eyes, swirling sand body, small clay pot |
| `desertSkeleton` | Lv.21 유적 해골병 | **붕대 미라** | `foe-skeleton` · 0xffe4ae | `foe-desert-mummy` | **앵커: 전신 붕대에 감긴 통통한 미라.** 한쪽 붕대 끝이 뒤로 풀려 나옴, 황금 부적, 빛나는 한쪽 눈 | chubby bandaged mummy with long loose wrapping tail, golden amulet, one glowing eye |
| `desertWolf` | Lv.21 사막 늑대 | **사막전갈** | `foe-wolf` · 0xffcf8a | `foe-desert-scorpion` | **앵커: 위로 말려 올라간 독침 꼬리 + 큰 집게발 두 개.** 납작한 갑각 등, 다리 6개 | desert scorpion with curved raised stinger tail, two big pincers, flat sandy armor plates |
| `desertPlant` | Lv.22 선인장 식인꽃 | **유적 스카라브** | `foe-plant` · 0xffc46b | `foe-desert-scarab` | **앵커: 반구형 등딱지 + 뿔 한 쌍.** 청록·황금 금속 광택 등껍질, 짧은 굵은 다리, 날개 사이 빛 | sacred scarab beetle with ornate golden-turquoise shell, twin horns, stubby legs |
| `desertBoss` | Lv.23 모래무덤 리치 | — (유지) | `boss-sand-lich` | `boss-dune-lich` | **앵커: 네메스 두건 + 소용돌이 모래 망토 + 오벨리스크 지팡이.** 머리 뒤 떠 있는 태양 원반, 갈비뼈 사슬 | giant mummy pharaoh lich, striped nemes headdress, swirling sand cloak, obelisk staff, floating sun disc |

### 3.4 서리 설원 (snow · Lv.30–40) — 일반 5 · 보스 1

테마: 푸른 눈·얼음 청록·눈보라. 팔레트: `#A8C8E8` / `#dceef8` + `#5fd0e0` 얼음 포인트. 종족: 서리 여우·예티·빙하 박쥐·눈보라 정령·고드름 골렘.

| id | 현재(또는 제안) 이름 | 새 제안 이름 | 기존 sprite | 신규 sprite 키 | 실루엣·형태 특징 | 권장 이미지 생성 프롬프트(영문) |
|---|---|---|---|---|---|---|
| `snowWolf` | Lv.30 설원 늑대 | **서리 여우** | `foe-wolf` · 0xd9f3ff | `foe-frost-fox` | **앵커: 부채처럼 갈라진 여러 꼬리(3~4개) + 뾰족한 귀 끝 얼음 수정.** 날렵한 여우 몸, 흰-연청 털, 짧은 다리 | sleek frost fox with fan of three icy tails, crystal-tipped ears, pale blue-white fur |
| `snowGoblin` | Lv.31 설원 약탈자 | **눈보라 정령** | `foe-goblin` · 0xcfe8ff | `foe-blizzard-wisp` | **앵커: 위가 넓게 퍼진 회오리 눈구름 몸통 + 털모자 같은 눈 회오리.** 얼음 결정 눈 두 개, 소용돌이 팔 | blizzard wisp, swirling snow tornado body wearing a fur-trimmed snow cap, two crystal eyes |
| `snowSkeleton` | Lv.31 얼어붙은 해골병 | **빙하 예티** | `foe-skeleton` · 0xbfe9ff | `foe-snow-yeti` | **앵커: 거대한 털복숭이 어깨 + 얼음 뿔 띠.** 짧고 굵은 다리, 얼음 주먹, 파란 얼굴 | fluffy white yeti with ice-crystal horns, huge frost fists, chunky legs, blue face |
| `snowShroom` | Lv.32 서리 버섯 요정 | **빙하 박쥐** | `foe-shroom` · 0xc9f7ff | `foe-glacier-bat` | **앵커: 칼날 같은 결정 날개 두 장.** 작은 송곳니, 고드름 꼬리, 청록 눈 — 숲 박쥐(둥근 막날개)와 외곽선부터 다름 | ice bat with sharp crystal-blade wings, tiny fangs, icicle tail, pale cyan glow |
| `snowPlant` | Lv.32 빙결 식인꽃 | **고드름 골렘** | `foe-plant` · 0xbfe3ff | `foe-icicle-golem` | **앵커: 고드름 기둥을 세운 뾰족한 머리 왕관 + 양팔 얼음 망치.** 몸통이 얼음 기둥 다발, 금 간 얼음 속 파란 빛 | small golem built from icicles, jagged ice crown, icy hammer arm, glowing blue cracks |
| `snowBoss` | Lv.33 빙결 골렘 | **빙결 거인** | `boss-ice-golem` | `boss-frost-giant` | **앵커: 고드름 왕관 + 털 망토를 두른 거인.** 얼음 대검, 작아진 반대손 방패, 발밑 눈보라 소용돌이 | colossal frost giant with icicle crown, thick fur mantle, giant ice greatsword, swirling snow at feet |

### 3.5 룬 심연 던전 (dungeon · Lv.40–50) — 일반 6 · 보스 1

테마: 어두운 석조·보라/청록 수정·횃불. 팔레트: `#3A3F4A` + `#6b4fa1` 보라 발광 + `#ff8a3c` 횃불. 종족: 사슬 기사·가고일·눈알 괴물·그림자 마법사·박쥐 군체·심연 거머리.

| id | 현재(또는 제안) 이름 | 새 제안 이름 | 기존 sprite | 신규 sprite 키 | 실루엣·형태 특징 | 권장 이미지 생성 프롬프트(영문) |
|---|---|---|---|---|---|---|
| `dungeonSkeleton` | Lv.40 심연 해골기사 | **사슬 기사** | `foe-skeleton` · 0xc9a7ff | `foe-chain-knight` | **앵커: 속 빈 투구(보라 불빛 눈) + 깨진 판금 갑옷 + 사슬 도끼.** 어깨 한쪽이 부서져 사슬이 늘어짐 | hollow armor knight, empty helm with purple glowing eyes, broken plate armor, chained axe |
| `dungeonShroom` | Lv.40 룬 버섯 요정 | **박쥐 군체** | `foe-shroom` · 0xd0b3ff | `foe-bat-swarm` | **앵커: 작은 박쥐 6~7마리가 뭉쳐 하나의 날개 달린 덩어리.** 군체 안의 크고 작은 보라 눈 여러 개 | swarm of small purple bats merging into one winged cluster shape, many tiny glowing eyes |
| `dungeonGoblin` | Lv.41 룬 고블린 | **심연 가고일** | `foe-goblin` · 0xb99aff | `foe-abyss-gargoyle` | **앵커: 웅크린 석상 몸 + 접힌 박쥐 날개 + 뿔 두 개.** 돌 금 간 틈으로 보라 빛, 발톱 | crouching stone gargoyle with folded bat wings, twin horns, violet light in stone cracks, claws |
| `dungeonWolf` | Lv.41 심연 늑대 | **그림자 마법사** | `foe-wolf` · 0xb99aff | `foe-shadow-mage` | **앵커: 뾰족한 후드 로브 + 로브 안 어둠 속 눈 두 개.** 손에 보라 룬 불꽃, 밑단이 연기처럼 갈라짐 | hooded shadow mage, dark void face with two purple eyes, violet rune flame in hand, robe hem turning to smoke |
| `dungeonSlime` | Lv.41 심연 슬라임 | **심연 거머리** | `foe-slime` · 0x9a7aff | `foe-abyss-leech` | **앵커: 길쭉한 분절 몸통 + 동그란 이빨 입.** 등에 고리 마디, 짧은 꼬리, 검은 보라 젖빛 | segmented abyssal leech with round toothed mouth, ringed body, short tail, dark violet sheen |
| `dungeonPlant` | Lv.42 심연 식인꽃 | **눈알 괴물** | `foe-plant` · 0xd0a2ff | `foe-gaze-horror` | **앵커: 몸통 전체가 된 거대한 외눈 + 이빨 달린 입.** 아래로 늘어진 촉수 5~6개, 보라 점액 | floating giant eyeball monster with one huge eye, toothed frown, small hanging tentacles, violet slime |
| `dungeonBoss` | Lv.44 심연의 룬 군주 | — (유지) | `boss-abyss` | `boss-abyss-lord` | **앵커: 거대 뿔 왕관 + 등에서 뻗은 촉수 망토.** 룬 대검, 짙은 자주·검정 갑주, 가슴 룬 코어 | demon abyss lord with huge horned crown, tentacle cape spreading from back, glowing rune greatsword |

### 3.6 룬 협곡 (canyon · Lv.50–60) — 일반 6 · 보스 1

테마: 붉은 협곡 바위·용암 균열·붉은 흙먼지. 팔레트: `#b85c38` / `#7d3a22` + `#ff9a3a` 용암 포인트. 종족: 도마뱀 전사·바위 날개·용암 갑각충·협곡 매·석재 골렘·협곡 뿔양.

| id | 현재(또는 제안) 이름 | 새 제안 이름 | 기존 sprite | 신규 sprite 키 | 실루엣·형태 특징 | 권장 이미지 생성 프롬프트(영문) |
|---|---|---|---|---|---|---|
| `canyonGoblin` | Lv.49 협곡 약탈자 | **도마뱀 전사** | `foe-goblin` · 0xffb37a | `foe-canyon-lizard` | **앵커: 직립 도마뱀 + 등 가시 볏 + 긴 꼬리.** 돌창, 붉은-주황 비늘, 작은 방패 | upright lizard warrior with back spines, long tail, stone spear, red-orange scales |
| `canyonShroom` | Lv.50 붉은 버섯 요정 | **석재 골렘** | `foe-shroom` · 0xff9d7a | `foe-stone-golem` | **앵커: 둥근 조약돌 덩어리 몸통 + 어깨 위 이끼.** 양손이 바위 주먹, 머리는 납작한 바위 | small stone golem made of rounded canyon boulders, big rock fists, moss on shoulders |
| `canyonSkeleton` | Lv.51 협곡 룬 기사 | **바위 날개** | `foe-skeleton` · 0xffc9a3 | `foe-rock-harpy` | **앵커: 바위 조각 깃털을 활짝 편 날개 + 갈고리 발톱.** 부리 가면, 붉은 갈기 깃 | rock harpy with wide wings of stone shards, sharp talons, beaked mask, russet feathers |
| `canyonWolf` | Lv.51 협곡 늑대 | **협곡 매** | `foe-wolf` · 0xffb37a | `foe-canyon-hawk` | **앵커: 반쯤 편 V자 날개 + 톱니 갈고리 부리.** 발톱 앞으로, 붉은-갈색 깃, 꼬리 부채 | rocky canyon hawk with half-spread V wings, hooked beak, talons forward, rust-red feathers |
| `canyonSlime` | Lv.51 용암 슬라임 | **협곡 뿔양** | `foe-slime` · 0xff8a5c | `foe-canyon-ibex` | **앵커: 나선형으로 말린 큰 뿔 두 개.** 낮게 웅크린 염소 몸, 굽 네 개, 돌진 자세, 붉은 갈색 털 | canyon ibex ram with big spiral horns, low charging pose, sturdy hooves, russet fur |
| `canyonPlant` | Lv.52 붉은 룬 식인꽃 | **용암 갑각충** | `foe-plant` · 0xff9d7a | `foe-magma-beetle` | **앵커: 납작하고 둥근 등딱지 + 코뿔 하나.** 갈라진 등딱지 틈으로 용암 빛, 굵은 다리 6개 | magma beetle with flat cracked lava-glow shell, one big nose horn, six stubby legs |
| `canyonBoss` | Lv.54 협곡의 룬 거신 | — (유지) | `boss-golem` · 0xffa36b | `boss-canyon-titan` | **앵커: 절벽 바위가 갑주처럼 붙은 거신 + 바위 망치.** 어깨에 바위 절벽 조각, 룬 균열 주황 빛 | canyon rune colossus made of red rock cliffs, glowing rune cracks, huge boulder hammer |

### 3.7 황혼 폐허 (ruins · Lv.60–70) — 일반 7 · 보스 1

테마: 황혼 보랏빛 폐허·부서진 종·촛불. 팔레트: `#6b5578` / `#3d2f4a` + `#e8a2c9`·`#ffd9a8` 포인트. 종족: 갑주 망령·까마귀 기사·부서진 종·유령 사냥개·유령 집사·촛농 유령·황혼 석상.

| id | 현재(또는 제안) 이름 | 새 제안 이름 | 기존 sprite | 신규 sprite 키 | 실루엣·형태 특징 | 권장 이미지 생성 프롬프트(영문) |
|---|---|---|---|---|---|---|
| `ruinsSkeleton` | Lv.59 황혼 기사 망령 | **갑주 망령** | `foe-skeleton` · 0xd8b8ff | `foe-armor-wraith` | **앵커: 빈 갑옷·투구 안에서 피어오르는 보라 유령 연기.** 떠 있는 투구, 창, 갑옷 틈으로 연기 | empty twilight suit of armor possessed by violet ghost flame, floating helmet, spectral spear |
| `ruinsShroom` | Lv.60 폐허 버섯 요정 | **유령 집사** | `foe-shroom` · 0xc9a2e8 | `foe-ghost-butler` | **앵커: 꼬리 파티복 + 나비넥타이 입은 둥둥 뜬 유령.** 촛대 트레이를 든 손, 아래 몸이 연기처럼 사라짐 | floating ghost butler in tattered tailcoat with bow tie, holding a candle tray, smoky lower body |
| `ruinsGoblin` | Lv.61 폐허 약탈자 | **까마귀 기사** | `foe-goblin` · 0xc9a2e8 | `foe-raven-knight` | **앵커: 검은 깃털 망토 + 긴 부리 투구.** 부리 창, 깃털 검, 뒤로 퍼진 망토 | raven knight in black feather cape and beaked helmet, crow-beak lance, feathers spread |
| `ruinsWolf` | Lv.61 황혼 늑대 | **유령 사냥개** | `foe-wolf` · 0xd8b8ff | `foe-phantom-hound` | **앵커: 반투명 푸른 몸 + 끊어진 목줄 사슬.** 꼬리 끝 연기, 떠 있는 앞발, 푸른 발광 눈 | translucent ghost hound, glowing blue body, broken chain collar, smoky tail, floating paws |
| `ruinsSlime` | Lv.61 황혼 슬라임 | **촛농 유령** | `foe-slime` · 0xb79ad9 | `foe-candle-wisp` | **앵커: 녹아내리는 촛농 몸통 + 머리 위 흔들리는 촛불 심지.** 눈물방울 눈, 흘러내린 촛농 주름 | melting wax ghost with a burning candle wick on top, drippy body, teardrop eyes |
| `ruinsPlant` | Lv.62 황혼 룬 식인꽃 | **부서진 종** | `foe-plant` · 0xe8a2c9 | `foe-broken-bell` | **앵커: 금 간 거대 청동 종이 입처럼 벌어진 몸.** 밧줄 팔, 종 입 안 보라 메아리 고리, 종 꼭지 손잡이 | living cracked bronze bell monster with gaping toothed rim, rope arms, violet sound rings |
| `ruinsEnt` | Lv.62 황혼 고목 정령 | **황혼 석상** | `boss-ent` · 0xa88ac9 | `foe-dusk-idol` | **앵커: 기도하는 자세의 부서진 석상 + 한쪽 팔 결손.** 머리 뒤 황혼 촛대, 몸에 보라 이끼·균열 | broken praying stone idol possessed by twilight spirit, cracked marble, one arm missing, faint violet glow |
| `ruinsBoss` | Lv.64 황혼의 폐허 군주 | — (유지) | `boss-lich` · 0xd8b8ff | `boss-ruins-lord` | **앵커: 금 간 왕관 + 등에 매단 부서진 종.** 해골 지팡이, 황혼 장막 망토, 보라 불꽃 머리 | giant twilight lich king with cracked crown, tattered dusk cloak, bone staff, broken bell on back |

### 3.8 별빛 고원 (plateau · Lv.70–80) — 일반 8 · 보스 1

테마: 밤하늘 별빛·성좌·유성. 팔레트: `#2e4a7a` / `#16283f` + `#a8d8ff`·`#fff3a8` 별빛 포인트. 종족: 성좌 사자·천공 그리핀·수정 비룡·운석 정령·별똥별 정령·하늘 고래·성좌 수호자·별결정 골렘.

| id | 현재(또는 제안) 이름 | 새 제안 이름 | 기존 sprite | 신규 sprite 키 | 실루엣·형태 특징 | 권장 이미지 생성 프롬프트(영문) |
|---|---|---|---|---|---|---|
| `plateauSkeleton` | Lv.69 별빛 기사 망령 | **성좌 사자** | `foe-skeleton` · 0xa8d8ff | `foe-zodiac-lion` | **앵커: 별빛 선으로 이어진 갈기 + 꼬리 끝 별.** 사자 몸통, 짙은 남색 털, 네 발 | celestial lion with mane made of glowing constellation lines, star-tipped tail, deep blue coat |
| `plateauShroom` | Lv.70 별가루 버섯 요정 | **별똥별 정령** | `foe-shroom` · 0x9fd0ff | `foe-star-wisp` | **앵커: 오각 별 머리 + 흐르는 혜성 꼬리.** 반짝이 가루, 별 눈 두 개 | tiny star wisp with five-point star head, flowing comet tail, sparkling dust |
| `plateauGoblin` | Lv.71 고원 약탈자 | **천공 그리핀** | `foe-goblin` · 0x8fc9ff | `foe-sky-griffin` | **앵커: 독수리 머리·날개 + 사자 뒷몸.** 하늘색-흰 깃, 앞발 독수리 발톱 | sky griffin, eagle head and wings on lion body, cyan-white feathers, taloned forelegs |
| `plateauWolf` | Lv.71 별빛 늑대 | **운석 정령** | `foe-wolf` · 0xa8d8ff | `foe-meteor-elemental` | **앵커: 타오르는 바위 핵 몸통 + 불꽃 꼬리.** 양손이 떠 있는 별똥돌 주먹, 균열 노란 빛 | meteor elemental, glowing rock core body with flame trail tail, floating star-stone fists |
| `plateauSlime` | Lv.71 별빛 슬라임 | **하늘 고래** | `foe-slime` · 0x7ab8ff | `foe-sky-whale` | **앵커: 둥실 떠 있는 아기 고래 + 별무늬 등.** 짧은 지느러미, 물대신 별가루 분수 | baby sky whale floating, star-patterned back, stubby fins, sprinkling stardust |
| `plateauPlant` | Lv.72 별꽃 식인꽃 | **수정 비룡** | `foe-plant` · 0xb8e6ff | `foe-crystal-wyvern` | **앵커: 반투명 보석 결정 날개 두 장 + 가는 비룡 목.** 꼬리 가시, 이마 수정 뿔 | crystal wyvern with translucent gem wings, long neck, sparkle shard tail |
| `plateauEnt` | Lv.72 별빛 고목 정령 | **성좌 수호자** | `boss-ent` · 0x8fc9e8 | `foe-constellation-keeper` | **앵커: 별자리 선으로 빚은 반투명 거대 인형 + 별의 창.** 투구 같은 머리, 몸 안에 별 연결선 | constellation guardian, translucent giant figure drawn with star lines, helm head, star spear |
| `plateauGolem` | Lv.72 별결정 골렘 | — (제안명 유지) | `boss-golem` · 0xa8d8ff | `foe-crystal-golem` | **앵커: 어깨에서 돋아난 보석 결정 다발 + 가슴 수정 핵.** 결정 주먹, 각진 보석 몸 | star-crystal golem with glowing gem core in chest, crystal clusters on shoulders, gemstone fists |
| `plateauBoss` | Lv.74 별의 파수꾼 | — (유지) | `boss-abyss` · 0xa8d8ff | `boss-star-warden` | **앵커: 은하 날개 한 쌍 + 별자리 후광.** 별의 창과 방패, 별 투구, 떠 있는 자세 | majestic star warden with galaxy wings, halo of constellations, star spear and shield |

### 3.9 달빛 성채 (citadel · Lv.100–120) — 일반 4 · 보스 1 (**신규 · Batch 1**)

테마: 짙은 남보라 밤하늘 + 은백 월광, 부러진 성탑·은빛 군기. 팔레트: `#3d3f6e` / `#c9d4ff` + 은빛 반투명 발광. 신규 `id`·아키타입은 스펙 §5.2(`citadelHound` 암살자, `citadelKnight` 수호자, `citadelStatue` 브루저, `citadelWeaver` 술사 / `citadelBoss` 월영 성주 셀린).

| id | 현재(또는 제안) 이름 | 새 제안 이름 | 기존 sprite | 신규 sprite 키 | 실루엣·형태 특징 | 권장 이미지 생성 프롬프트(영문) |
|---|---|---|---|---|---|---|
| `citadelHound` | Lv.100 달그림자 사냥개 | — (유지) | `foe-wolf` · 0x8f9cff · 0.82 (임시) | `foe-moon-hound` | **앵커: 가느다란 사이트하운드 몸 + 이마 초승달 문양.** 반투명 은빛 갈기, 긴 다리, 긴 발톱 — 늑대(앵커: 갈기)와 다름 | lean lunar sighthound with crescent moon mark on forehead, translucent silver mane, long slender legs |
| `citadelKnight` | Lv.101 성채 망령 기사 | — (유지) | `foe-skeleton` · 0xb9c4ff · 0.86 (임시) | `foe-citadel-knight` | **앵커: 보름달 문장 탑 방패 + 짧은 창.** 반투명 월광 판금 갑주, 투구 안 푸른 불빛, 뒤로 찢긴 망토 | ghostly silver knight with crescent-moon tower shield, lunar spear, blue glow inside helm, tattered cape |
| `citadelStatue` | Lv.102 은빛 석상병 | — (유지) | `boss-golem` · 0xc9c9e8 · 0.62 (임시) | `foe-silver-statue` | **앵커: 초승달 머리 장식 + 부러진 창 든 여신상 병사.** 반쯤 깨진 은빛 조각상 몸, 금 간 곳에서 월광 빛 | cracked silver statue soldier holding a spear, crescent moon crown, moonlit cracks |
| `citadelWeaver` | Lv.102 달거미 직조자 | — (유지) | `foe-plant` · 0x9d8cff · 0.86 (임시) | `foe-moon-weaver` | **앵커: 등에 초승달 무늬 + 길고 가는 다리 8개.** 은빛 거미줄 실패, 앞다리로 실 감는 자세 | moon spider weaver with crescent pattern on back, silver web threads, long spindly legs |
| `citadelBoss` | Lv.104 월영 성주 셀린 | — (유지) | `boss-lich` · 0xb9c4ff (임시) | `boss-lunar-sovereign` | **앵커: 초승달 왕관 + 높이 휘어진 은발 + 월광 창.** 달빛 갑주 드레스, 초승달 마법진 발밑, 반짝이는 망토 | moonlit sovereign queen with long silver hair, crescent crown, moonlight armor dress, lunar spear, crescent magic circle at feet |

### 3.10 별바다 해구 (trench · Lv.120–140) — 일반 5 · 보스 1 (**신규 · Batch 1**)

테마: 성채 아래 꺼진 별이 가라앉은 발광 해구, 청록·자홍 산호, 침몰한 룬선. 팔레트: `#1d5c6e` / `#7af0e0` + `#ff6fb0` 산호 포인트. 신규 `id`·아키타입은 스펙 §5.2(`trenchCoral` 브루저, `trenchJelly` 술사, `trenchCrab` 수호자, `trenchHunter` 암살자, `trenchGuide` 지휘관 / `trenchBoss` 별바다 포식자 나하르).

| id | 현재(또는 제안) 이름 | 새 제안 이름 | 기존 sprite | 신규 sprite 키 | 실루엣·형태 특징 | 권장 이미지 생성 프롬프트(영문) |
|---|---|---|---|---|---|---|
| `trenchCoral` | Lv.120 산호 괴수 | — (유지) | `foe-plant` · 0xff6fb0 · 0.92 (임시) | `foe-coral-behemoth` | **앵커: 등에 자란 나무 같은 산호 군락 + 한쪽 거대 집게.** 게형 몸통, 발광 산호 끝, 입에서 보라 빛 | coral-covered behemoth crab with branching glowing coral on back, one giant claw, barnacle armor |
| `trenchJelly` | Lv.121 성해 해파리 | — (유지) | `foe-slime` · 0x5fe0d0 · 0.84 (임시) | `foe-star-jellyfish` | **앵커: 투명 우산 모양 몸 안의 별빛 핵.** 늘어진 촉수 4~6개, 발광 청록·분홍 | bioluminescent star-pattern jellyfish, translucent bell with glowing star core, trailing tentacles |
| `trenchHunter` | Lv.121 별바다 추적자 | — (유지) | `foe-wolf` · 0x3f8fff · 0.86 (임시) | `foe-star-hunter` | **앵커: 머리 위에서 늘어진 별빛 미끼 lure + 거대 이빨 아가리.** 짧은 지느러미, 둥근 아귀 몸통, 아래로 매달린 배 | deep-sea anglerfish hunter with glowing star lure above head, huge toothy jaw, stubby fins |
| `trenchCrab` | Lv.122 심해 갑각기사 | — (유지) | `foe-goblin` · 0x3fc9c0 · 0.86 (임시) | `foe-crab-knight` | **앵커: 조개껍데기 방패 + 랍스터 집게검.** 갑각 갑주, 머리 위 깃발 더듬이 두 개, 바다 조개 투구 | crab knight in barnacle armor with clam shield and lobster-claw sword, antenna flag plumes |
| `trenchGuide` | Lv.123 해구 인도자 | — (유지) | `foe-skeleton` · 0x7fd8ff · 0.80 (임시) | `foe-trench-guide` | **앵커: 손에 든 등불 지팡이 + 아래로 흐르는 꼬리 지느러미.** 해파리처럼 퍼진 후드 로브, 발광 수염 두 개 | lanternfish trench guide in tattered robe, holding glowing lantern staff, trailing tail fin, glowing barbels |
| `trenchBoss` | Lv.124 별바다 포식자 나하르 | — (유지) | `boss-abyss` · 0x5fe0d0 (임시) | `boss-trench-nahar` | **앵커: 세 갈래로 벌어지는 거대 아가리 + 촉수 수염 다발.** 별무늬 등, 발광 유인 lure 뿔, 뱀장어형 긴 몸 | colossal deep-sea leviathan with huge three-way jaw, tentacle beard cluster, starry back, glowing lure horn, eel body |

### 3.11 용암 대장간 (forge · Lv.140–160) — 일반 5 · 보스 1 (**신규 · Batch 2**)

테마: 화산 대장간, 쇳물 강·룬 모루·검은 암벽과 주황 쇳불. 팔레트: `#7a2a1a` / `#ffb347` + `#ff5a2a` 쇳물. 신규 `id`·아키타입은 스펙 §5.2(`forgeEmber` 술사, `forgeGolem` 브루저, `forgeAnvil` 수호자, `forgeImp` 암살자, `forgeOverseer` 지휘관 / `forgeBoss` 대장장이 거신 포르곤).

| id | 현재(또는 제안) 이름 | 새 제안 이름 | 기존 sprite | 신규 sprite 키 | 실루엣·형태 특징 | 권장 이미지 생성 프롬프트(영문) |
|---|---|---|---|---|---|---|
| `forgeEmber` | Lv.140 화염 정령 | — (유지) | `foe-slime` · 0xff9a2a · 0.80 (임시) | `foe-ember-spirit` | **앵커: 불꽃 머리 + 슬래그 덩어리 몸통.** 두 손에 떠 있는 불덩이, 눈 두 개 | small ember fire spirit, flame head, slag body, glowing ember hands |
| `forgeImp` | Lv.141 불똥 도둑 | — (유지) | `foe-goblin` · 0xff5a5a · 0.74 (임시) | `foe-spark-imp` | **앵커: 뿔 두 개 + 불꽃 꼬리.** 작은 도깨비 몸, 낡은 단검, 뒤통수 연기 | tiny horned spark imp with flame tail, rusty dagger, puff of smoke |
| `forgeGolem` | Lv.141 쇳물 골렘 | — (유지) | `boss-golem` · 0xff7a3a · 0.74 (임시) | `foe-molten-golem` | **앵커: 가슴 용광로 + 어깨에서 흘러내리는 쇳물.** 용융 금속 갑주 몸통, 쇳물 주먹, 굵은 다리 | molten metal golem, glowing furnace chest, liquid steel dripping from shoulders, molten fists |
| `forgeAnvil` | Lv.142 모루 수호기 | — (유지) | `foe-goblin` · 0xffc070 · 0.86 (임시) | `foe-anvil-guardian` | **앵커: 머리가 모루 + 망치 팔 한쪽.** 톱니바퀴 다리, 가슴 배기구에서 주황 연기 | mechanical guardian with anvil head, hammer arm, cog legs, glowing forge vents |
| `forgeOverseer` | Lv.143 대장간 감독관 | — (유지) | `foe-skeleton` · 0xffb347 · 0.88 (임시) | `foe-forge-foreman` | **앵커: 뿔 투구 + 가죽 앞치마 + 거대 망치.** 드워프형 거구, 등에 쇳물 양동이 | burly dwarf forge foreman with horned helmet, leather apron, giant hammer, molten bucket on back |
| `forgeBoss` | Lv.144 대장장이 거신 포르곤 | — (유지) | `boss-golem` · 0xff9a3a (임시) | `boss-forge-colossus` | **앵커: 등에 얹은 거대 모루 + 양손 망치 + 가슴 용암 핵.** 검은 화산암 뿔 왕관, 불똥 흩날림 | volcano colossus blacksmith with giant anvil on back, twin hammers, magma core in chest, horn crown |

### 3.12 폭풍 유적 (storm · Lv.160–180) — 일반 5 · 보스 1 (**신규 · Batch 2**)

테마: 하늘에 떠 있던 룬 관측소의 폭풍 잔해, 부유 섬·번개 사슬. 팔레트: `#3a3f7a` / `#fff3a8` + `#8fd0ff` 전격. 신규 `id`·아키타입은 스펙 §5.2(`stormSpark` 술사, `stormStatue` 수호자, `stormFalcon` 암살자, `stormGiant` 브루저, `stormDrummer` 지휘관 / `stormBoss` 폭풍의 눈 조른).

| id | 현재(또는 제안) 이름 | 새 제안 이름 | 기존 sprite | 신규 sprite 키 | 실루엣·형태 특징 | 권장 이미지 생성 프롬프트(영문) |
|---|---|---|---|---|---|---|
| `stormSpark` | Lv.160 번개 정령 | — (유지) | `foe-shroom` · 0xffe86b · 0.82 (임시) | `foe-lightning-spirit` | **앵커: 번개 모양 지그재그 귀 + 구름 몸통.** 갈라진 전기 팔, 노란 눈 | storm cloud spirit with zigzag lightning ears, crackling electric arms, bright eyes |
| `stormStatue` | Lv.161 피뢰 석상 | — (유지) | `foe-skeleton` · 0xd8d0ff · 0.88 (임시) | `foe-lightning-rod-statue` | **앵커: 머리 위 뾰족한 피뢰침 탑.** 벼락 맞아 금 간 석상 몸, 전기 아크가 도는 방패 | lightning-rod stone statue with spire on head, glowing cracks, arcing electricity, stone shield |
| `stormFalcon` | Lv.162 폭풍 매 | — (유지) | `foe-wolf` · 0xfff3a8 · 0.84 (임시) | `foe-storm-falcon` | **앵커: V자로 큰 날개 + 번개 문양 꼬리 깃.** 벼락 발톱, 뾰족한 머리깃 | storm falcon with V-shaped wings, lightning-pattern tail feathers, sparking talons |
| `stormGiant` | Lv.162 풍압 거상 | — (유지) | `boss-golem` · 0xbfd0ff · 0.72 (임시) | `foe-gale-titan` | **앵커: 하반신이 회오리 소용돌이.** 두꺼운 구름 어깨, 양팔에서 부는 돌풍 줄기 | wind giant whose lower body is a spinning tornado, billowing cloud shoulders, gusts from arms |
| `stormDrummer` | Lv.163 천둥 북장이 | — (유지) | `foe-goblin` · 0x9a8cff · 0.86 (임시) | `foe-thunder-drummer` | **앵커: 몸 앞에 떠 있는 구름 북 + 양손 북채.** 번개 테두리 북, 번개 띠 관, 긴 허리끈 | thunder priest drummer with floating storm drum ringed by lightning, twin mallets, lightning headband |
| `stormBoss` | Lv.164 폭풍의 눈 조른 | — (유지) | `boss-abyss` · 0xd8d0ff (임시) | `boss-eye-of-storm` | **앵커: 소용돌이 구름 한가운데 박힌 거대한 눈알.** 번개 왕관, 눈에서 뻗는 촉수 번개, 세로 눈동자 | eye of the storm boss, colossal glowing eye inside swirling cloud vortex, lightning crown, lightning tendrils |

### 3.13 태초의 신전 (temple · Lv.180–200) — 일반 5 · 보스 1 · 엔드게임 보스 2 (**신규 · Batch 2**)

테마: 세계의 첫 룬이 새겨진 흰 대리석 신전, 황금 룬 회랑·별의 기둥·최초의 룬 등대. 팔레트: `#8a8f9e` / `#ffe9a8` + 흰 대리석 `#f3f0e6`. 신규 `id`·아키타입은 스펙 §5.2(`templeEye` 술사, `templeHound` 암살자, `templeStatue` 수호자, `templeKnight` 브루저, `templePriest` 지휘관 / `templeBoss` 태초의 룬 군주 아우렐, §5.5 `raidAstel` 아스텔, `towerMirror` 혼돈의 잔영).

| id | 현재(또는 제안) 이름 | 새 제안 이름 | 기존 sprite | 신규 sprite 키 | 실루엣·형태 특징 | 권장 이미지 생성 프롬프트(영문) |
|---|---|---|---|---|---|---|
| `templeEye` | Lv.180 심판의 눈 | — (유지) | `foe-plant` · 0xd8c9ff · 0.88 (임시) | `foe-judgement-eye` | **앵커: 거대한 황금 눈 + 좌우 4장 날개.** 광선 눈동자, 아래로 떨어지는 룬 눈물 — 던전 눈알 괴물(이빨 입·촉수)과 다름 | golden judgement eye with four wings, radiant pupil, falling rune tears |
| `templeHound` | Lv.181 태초의 사냥개 | — (유지) | `foe-wolf` · 0xfff7e0 · 0.86 (임시) | `foe-prime-hound` | **앵커: 사자처럼 불꽃 갈기 + 룬 목걸이.** 황금빛 날렵한 사냥개, 네 발, 빛나는 발굽 | golden prime hound with lion-like flame mane, rune collar, slender divine build |
| `templeStatue` | Lv.182 룬 수호 석상 | — (유지) | `boss-golem` · 0xffe9a8 · 0.76 (임시) | `foe-rune-statue` | **앵커: 몸에 빛나는 룬이 새겨진 백대리석 거상.** 양손 방패, 머리 위 관, 금 간 곳에서 황금 빛 | white marble rune statue guardian with glowing carved runes, stone shield, marble crown |
| `templeKnight` | Lv.182 태초의 맹세 기사 | — (유지) | `foe-skeleton` · 0xbfe6ff · 0.88 (임시) | `foe-oath-knight` | **앵커: 황금 룬 갑주 + 거대 대검 + 긴 흰 망토.** 투구 눈 틈 황금 빛, 어깨 룬 견갑 | radiant gold-armored oath knight with rune greatsword, long white cape, glowing helm visor |
| `templePriest` | Lv.183 별의 사제 | — (유지) | `foe-goblin` · 0xfff0c9 · 0.84 (임시) | `foe-star-priest` | **앵커: 머리 뒤 8각 별 후광 + 향로 지팡이.** 별빛 관, 흰-황금 예복, 떠 있는 향 연기 | star priest with glowing star halo, incense staff, white and gold robe, star crown |
| `templeBoss` | Lv.184 태초의 룬 군주 아우렐 | — (유지) | `boss-lich` · 0xffe9a8 (임시) | `boss-prime-rune-lord` | **앵커: 거대한 룬 왕관 + 육각 후광 + 빛의 대검.** 부유하는 대리석 갑주 몸, 룬 고리 여러 겹 | prime rune lord with giant rune crown, floating hex halo rings, radiant greatsword, white marble armor |
| `raidAstel` | Lv.200 태초신의 그림자 아스텔 | — (유지) | `boss-abyss` · 0xffd76a (임시) | `boss-astel-shadow` | **앵커: 별의 가면 + 네 개의 팔 + 검은 성운 망토.** 등 뒤의 거대한 태초 룬 고리, 그림자처럼 퍼지는 밑단 | colossal shadow deity with star mask, four arms, nebula cloak, giant primordial rune ring behind |
| `towerMirror` | Lv.200 혼돈의 잔영 (탑 50층) | — (유지) | `boss-lich` · 0xc9a7ff (임시) | `boss-chaos-echo` | **앵커: 좌우로 갈라진 빛/어둠 이중 얼굴 + 거울 조각 날개.** 반쪽만 남은 균열 후광, 대칭 검 | chaos mirror echo boss, split white-and-black twin faces, shattered mirror wings, half-cracked halo, twin blades |

### 3.14 13개 지역 요약

| # | 지역 | Lv. | 일반 | 보스 | 신규 키 | 유지 키 | Batch |
|---|---|---:|---:|---:|---:|---:|---|
| 1 | 새벽 초원 `meadow` | 1–10 | 3 | 1 | 0 | 4 | — (시그니처) |
| 2 | 안개숲 `forest` | 10–20 | 4 | 1 | 3 | 2 | Batch 4+ |
| 3 | 태양 유적 사막 `desert` | 20–30 | 5 | 1 | 6 | 0 | Batch 3 |
| 4 | 서리 설원 `snow` | 30–40 | 5 | 1 | 6 | 0 | Batch 3 |
| 5 | 룬 심연 던전 `dungeon` | 40–50 | 6 | 1 | 7 | 0 | Batch 3 |
| 6 | 룬 협곡 `canyon` | 50–60 | 6 | 1 | 7 | 0 | Batch 4 |
| 7 | 황혼 폐허 `ruins` | 60–70 | 7 | 1 | 8 | 0 | Batch 4 |
| 8 | 별빛 고원 `plateau` | 70–80 | 8 | 1 | 9 | 0 | Batch 4 |
| 9 | 달빛 성채 `citadel` | 100–120 | 4 | 1 | 5 | 0 | **Batch 1** |
| 10 | 별바다 해구 `trench` | 120–140 | 5 | 1 | 6 | 0 | **Batch 1** |
| 11 | 용암 대장간 `forge` | 140–160 | 5 | 1 | 6 | 0 | **Batch 2** |
| 12 | 폭풍 유적 `storm` | 160–180 | 5 | 1 | 6 | 0 | **Batch 2** |
| 13 | 태초의 신전 `temple` | 180–200 | 5 | 1+2 | 8 | 0 | **Batch 2** |
| | **합계** | | **44** | **8+2** | **77** | **6** | |

- **총 83종 = 기존 52종 + 신규 31종**(일반 24 + 지역 보스 5 + 엔드게임 보스 2).
- **신규 아트 77종** = 기존 52종 중 46종 교체(52 − 시그니처 6) + 신규 31종.
- `raidAstel`·`towerMirror`는 스펙 §5.5의 **엔드게임 보스 2종**(지역 보스 합계와 별도 표기).

---

## 4. 아트 가이드 & 스프라이트 제작 규격

### 4.1 기존 스프라이트 실측 기준 (배포 번들 WebP 디코드)

배포 `index.html`에 인라인된 WebP 46개 중 `foe-*`/`boss-*` 12개의 실측값이다. (원본 에셋 폴더 `assets/`는 Muse 워크스페이스 소유라 develop 레포에는 텍스트만 있다 — `phase1/src/main.ts`가 `../../assets/<파일>`로 import한다.)

| 키 | 원본 해상도 (px) | alpha 피복률 | 비고 |
|---|---|---:|---|
| `foe-slime` | 393 × 317 | 0.76 | 가로형 덩어리 |
| `foe-shroom` | 322 × 420 | 0.52 | 세로형, 좌상단 모서리에 잔여 알파(233/255) 있음 |
| `foe-wolf` | 406 × 361 | 0.59 | 가로형 포효 자세 |
| `foe-goblin` | 350 × 420 | 0.56 | 세로형 전신 |
| `foe-plant` | 406 × 403 | 0.58 | 정사각 근사 |
| `foe-skeleton` | 420 × 368 | 0.51 | 가로형 |
| `boss-ent` | 397 × 420 | 0.71 | |
| `boss-golem` | 420 × 391 | 0.69 | |
| `boss-lich` | 377 × 420 | 0.55 | |
| `boss-abyss` | 420 × 417 | 0.60 | |
| `boss-ice-golem` | 454 × 420 | 0.71 | 최대 폭 454 (예외 1건) |
| `boss-sand-lich` | 372 × 420 | 0.60 | |

**규격(신규 스프라이트도 동일하게 맞춘다)**
- **해상도**: 긴 변 **420px** 기준(짧은 변은 비율 유지; 322~420 관측 범위). 보스도 긴 변 420px 권장(예외 최대 454px 허용).
- **여백**: 알파 바운딩박스가 캔버스에 꽉 차게 **트리밍(여백 0~4px)**. 기존 12개 모두 alpha bbox ≈ 캔버스(여백 사실상 0).
- **배경**: **완전 투명(RGBA)**. 코너 알파 0 확인, 흰 테두리·체크무늬 잔여물·배경 조각 금지.
- **포맷**: 현재 파이프라인은 **투명 WebP**(`import x from '../../assets/<key>.webp?url'` → `this.load.image(key, url)`). PNG/WebP 모두 허용하되 Vite import 확장자를 실제 파일과 맞춘다. (문서·QA 편의상 "PNG 추가 전 폴백"이라 부른다 — 실제 파일은 `.webp`로 넣어도 된다.)
- **방향**: 기존 12개는 모두 **3/4 정면에서 화면 오른쪽(우향)**을 향한다(늑대·고블린·해골 확인). 엔진은 **적 스프라이트를 좌우 반전하지 않는다**(`setFlipX`는 주인공·원격 유저·동료에만 사용). 따라서 신규 스프라이트도 **우향 3/4 정면** 고정. 좌우 대칭형 몬스터(슬라임·골렘)는 정면 허용.
- **광원**: **좌상단 고정**. 그림자는 스프라이트에 굽지 않는다(엔진이 발밑 타원 그림자를 따로 그림: 일반 52×16, 보스 110×16, opacity 0.3).
- **앵커**: 발밑 중앙(`setOrigin(0.5, 1)`).
- **표시 크기(엔진 고정, 건드리지 않음)**: 전투 — 일반 **64px** / 정예 **76px** / 보스 **118px**(`startBattle`의 `makeChar` targetH). 필드 POI — 일반 **62~106px** / 보스 **175~225px**(`addPoi` 인자). 주인공 70, 동료 62, 솜이 40. 런타임 베이크 `scale 0.75`, 패딩 `padX 0.34·padTop 0.30·padBot 0.06`(`ensureAnims`).
- **`MONSTERS.scale` 필드**: `data.ts`에 값이 있으나 전투·필드 표시 코드에서 **읽지 않는다**(표시 크기는 위 targetH·h 고정). 스프라이트 교체 시 이 값을 바꿔도 화면 크기는 안 바뀐다. `tint`만 실제로 `sprite.setTint()`에 쓰인다.
- **메모리**: 64px 표시 기준 판독이 목표. 실루엣이 64px에서 안 읽히면 불합격(§4.5).

### 4.2 공통 프롬프트 접미사 (`STYLE` / `BOSS` / `NEGATIVE`)

§3 표의 프롬프트 뒤에 아래를 그대로 붙인다.

```text
STYLE = hand-painted fantasy game art, stylized 2.5D quarter-view, anime-inspired SD chibi proportions (2.5-3 heads), soft ambient light from upper left, vibrant but balanced colors, clean thin brown outlines, storybook illustration, polished commercial mobile RPG quality, single creature, full body, 3/4 front view facing right, transparent background, no text, no logo, no watermark
BOSS  = epic boss creature, imposing silhouette, ornate detail, size presence ~2x normal monsters
NEGATIVE = pixel art, flat vector, emoji, geometric placeholder, thick black outline, multiple characters, background scenery, ground shadow, cropped limbs, text, logo, watermark
```

- 예) `foe-moon-hound` 최종 프롬프트 = 피사체 묘사 + `, ` + `STYLE`.
- 보스 예) `boss-lunar-sovereign` = 피사체 묘사 + `, ` + `BOSS` + `, ` + `STYLE`.
- **금지(ArtStyleGuide §1·§10)**: 픽셀 아트, 단순 벡터, 이모지, 네모 박스 대체, 두꺼운 검정 외곽선, 기존 게임 자산 재사용·복제.

### 4.3 지역 팔레트 (지배색 1 + 포인트 1~2)

| 지역 | 지배색 | 포인트 | 이미지 톤 |
|---|---|---|---|
| 새벽 초원 `meadow` | `#7EC850` 밝은 녹색 | 따뜻한 노랑·분홍·보라 야생화 | 아침 햇살, 따뜻함 |
| 안개숲 `forest` | `#2E5D3A` 짙은 녹색 | `#5fe0c0` 안개 청록 | 습한 안개, 신비 |
| 태양 유적 사막 `desert` | `#E3B96B` 황금 모래 | `#2fb6a8` 오아시스 청록, `#b9853d` | 강한 햇빛, 건조 |
| 서리 설원 `snow` | `#A8C8E8` 푸른 그림자 | 흰 눈, `#5fd0e0` 얼음 청록 | 차갑고 맑음 |
| 룬 심연 던전 `dungeon` | `#3A3F4A` 어두운 석조 | `#6b4fa1` 수정 보라, `#ff8a3c` 횃불 | 어둠, 보라 발광 |
| 룬 협곡 `canyon` | `#b85c38` 붉은 바위 | `#7d3a22` 그늘, `#ff9a3a` 용암 | 건조한 열기, 붉은 먼지 |
| 황혼 폐허 `ruins` | `#6b5578` 황혼 보라 | `#e8a2c9` 분홍빛, `#ffd9a8` 촛불 | 저녁 노을, 적막 |
| 별빛 고원 `plateau` | `#2e4a7a` 밤하늘 | `#a8d8ff` 별빛, `#fff3a8` | 맑은 밤, 성좌 |
| 달빛 성채 `citadel` | `#3d3f6e` 남보라 | `#c9d4ff` 은백 월광 | 한밤, 차가운 달빛 |
| 별바다 해구 `trench` | `#1d5c6e` 청록 바다 | `#7af0e0` 발광, `#ff6fb0` 산호 | 심해 발광, 신비 |
| 용암 대장간 `forge` | `#7a2a1a` 검붉은 암벽 | `#ffb347` 쇳불, `#ff5a2a` 용광로 | 열기, 불똥 |
| 폭풍 유적 `storm` | `#3a3f7a` 먹구름 보라 | `#fff3a8` 흰금 번개, `#8fd0ff` | 폭풍, 부유 파편 |
| 태초의 신전 `temple` | `#8a8f9e` 대리석 회색 | `#ffe9a8` 황금 룬, `#f3f0e6` 흰 대리석 | 신성함, 정적 |

- 규칙: **한 몬스터는 지배색 지역색 60% + 보조 25% + 포인트(발광·눈·무기) 15%** 이내. 발광 포인트 1종만(눈·핵·무기 중 1~2곳).
- 같은 지역 몬스터끼리 지배색은 비슷해도 실루엣·비율·실루엣 색 블록이 달라야 한다.
- 고유 아트 교체 시 `data.ts`의 해당 `tint`는 삭제(§5.2).

### 4.4 일반 / 정예 / 보스 구분 규칙

| 등급 | 스프라이트 | 엔진 표시 | 실루엣·아트 규칙 |
|---|---|---|---|
| **일반** | 자기 `신규 sprite 키` 1개 | 전투 64px, 필드 62~106px, 이름 `{이름} Lv.N` | 실루엣 돌출부 1~2개, 화면 가로의 60~80% 사용, 단독으로도 종 식별 가능 |
| **정예** | **새 스프라이트 없음**(일반 키 재사용) | 전투 76px(같은 그림 1.19×), 이름 `★ {접두사} {이름} Lv.N` | 아트 추가 금지. 구분은 `★` 접두 + 크기 + (선택) 엔진 틴트/오라. §5.3 접두사(강철피부·광분·흡혈·빙결·폭발·재생·소환사·수호)는 **이름·연출**로만 표현 |
| **보스** | 자기 `신규 boss-* 키` 1개(지역당 1, 중복 금지) | 전투 118px, 필드 175~225px, 보스 바·패턴 연출 | 실루엣 돌출부 **3개 이상**(무기 + 왕관/후광 + 망토/날개/뿔 등), 화면 가로 85~100% 사용, 무기·장식 포함 고유 앵커, 메인 컬러 + 발광 코어, `BOSS` 접미사 |
| **엔드게임 보스** | `boss-astel-shadow`, `boss-chaos-echo` | 보스와 동일 | 보스 규칙 + 비대칭 4팔/이중 얼굴 같은 "한눈에 다른 등급" 실루엣 |

- 정예 접두사 8종의 이름·수치는 스펙 §5.3이 SSOT. 이 문서는 정예용 신규 아트를 만들지 않는다.
- 같은 일반 스프라이트를 정예가 재사용하므로 **일반 아트의 실루엣이 정예에서도 읽혀야** 한다(64→76px 확대 시 깨짐 0).

### 4.5 실루엣 검수 체크리스트 ("실루엣만 검게 칠해도 구분되는가")

검수 방법: 생성 PNG의 알파를 1비트 마스크로 변환 → 64×64 정규화 → **검정 실루엣(alpha > 0 → #000, 나머지 흰색)** 이미지로 만든다. 같은 티어(일반/보스) 전체와 나란히 놓고 아래를 확인한다.

- [ ] **블랙아웃 식별**: 검정 실루엣만 보고 종 이름을 말할 수 있다(5초, 64px 표시 기준).
- [ ] **지역 쌍 비교**: 같은 티어의 다른 지역 종과 실루엣 IoU(겹침률) < **0.60** — 특히 같은 계열(개형: `wolf`·`foe-moon-hound`·`foe-phantom-hound`·`foe-prime-hound`, 박쥐형: `foe-mist-bat`·`foe-glacier-bat`·`foe-bat-swarm`, 골렘·석상형: `foe-icicle-golem`·`foe-stone-golem`·`foe-silver-statue`·`foe-crystal-golem`·`foe-molten-golem`·`foe-rune-statue`·`foe-lightning-rod-statue`)은 외곽선 앵커가 서로 달라야 한다.
- [ ] **돌출부 2개 규칙**: 일반은 실루엣에 뚜렷한 돌출부(뿔·날개·꼬리·무기·모자·귀) 최소 2개, 보스는 3개 이상.
- [ ] **앵커 일치**: §3 표의 "앵커" 문장이 실루엣에서 가장 먼저 읽힌다.
- [ ] **방향·광원**: 우향 3/4 정면, 좌상단 광원, 발밑 중앙이 하단 경계.
- [ ] **64px 판독**: 64px 높이로 줄여도 눈·무기 방향·종 실루엣이 읽힌다(불가 시 재생성).
- [ ] **투명·여백**: 코너 알파 0, 흰 테두리·잔여 배경 없음, alpha bbox가 캔버스에 꽉 참(여백 0~4px), 긴 변 420px.
- [ ] **팔레트**: 지역 지배색 포함 + 포인트 1~2색. 서로 다른 지역 몬스터와 대표색이 동일하면 재조정.
- [ ] **중복 금지**: 같은 키=같은 그림 1개만. 새 키가 기존 12개 그림의 리컬러·반전·크롭이면 불합격.
- [ ] **실제 화면 검수**: 전투(64/76/118px)·필드 POI(62~106 / 175~225px)·ATB 아이콘(작은 원형) 3곳에서 식별 가능해야 통과. 스크린샷 증거 없이 통과 처리 금지(DESIGN_SYSTEM §60, ArtStyleGuide §12).

### 4.6 시드·생성 일관성 기준

- **같은 모델·같은 파라미터**: 한 배치(Batch) 안에서는 동일 모델·동일 화풍 파라미터로 생성하고 `STYLE` 접미사를 글자 그대로 붙인다(문장 순서 바꾸지 않음).
- **시드 예약제**: Batch별 시드 대역을 고정해 재현·재생성이 가능하게 한다(예: Batch 1 = `10000~10099`, Batch 2 = `20000~20099`, Batch 3 = `30000~30099`, Batch 4 = `40000~40099`, Batch 4+ = `49000~49099`). 같은 키는 항상 같은 시드+시드 오프셋을 쓰고, 재생성 시 시드·프롬프트·결과 파일명을 커밋 메시지/작업 메모에 남긴다.
- **비율 고정**: 일반은 "SD 2.5~3등신(작은 몹 2~2.5등신)", 보스는 "장신 거신 3~3.5등신 또는 비인간형". 같은 지역에서 일반 몹끼리는 머리 크기 비율이 크게 다르지 않게.
- **1회 1종**: 프롬프트에 `single creature`를 포함하고, 한 장에 여러 마리를 넣지 않는다(박쥐 군체·성좌 같은 "군체·상징형"만 예외적으로 한 덩어리 실루엣).
- **일관성 검수**: 배치 완료 후 13지역 전체 실루엣 시트(검정)와 컬러 시트를 만들어 §4.5를 전수 통과시킨다.

### 4.7 파일 제작·후처리·등록 절차 (Muse용)

1. 생성 → 배경 제거(투명) → alpha bbox 크롭(여백 0~4px) → 긴 변 420px 리사이즈 → WebP(q≈90, alpha 유지) 저장.
2. 파일명 = **신규 sprite 키**(`foe-moon-hound.webp`, `boss-lunar-sovereign.webp`). 저장 위치: Muse 워크스페이스 레포 루트 `assets/`(`phase1/src/main.ts` 기준 `../../assets/`).
3. `phase1/src/main.ts` import 추가: `import foeMoonHound from '../../assets/foe-moon-hound.webp?url';` → `preload()`의 `imgs` 맵에 `'foe-moon-hound': foeMoonHound` 추가.
4. `CHAR_KEYS`(main.ts L369)에 신규 적 키 추가(없으면 `addPoi`가 정적 이미지(`addObj`)로 만들고 전투 애니메이션이 안 붙는다). 기존 `CHAR_KEYS`의 적 키 12개 옆에 추가.
5. `data.ts` 해당 몬스터의 `sprite`를 신규 키로 바꾸고 `tint` 삭제.
6. 빌드(`vite build`/테스트) → 전투·필드·ATB 아이콘·지역 지도에서 확인 → 스크린샷 증거.

---

## 5. 실행 우선순위 (Batch 1~4)

### 5.1 Batch 표

| Batch | 범위 | 신규 키 수 | 키 목록 | 완료 기준·이유 |
|---|---|---:|---|---|
| **Batch 1** | **신규 Lv.100~120 달빛 성채·별바다 해구 + 지역 보스 2종** | **11** | `foe-moon-hound`, `foe-citadel-knight`, `foe-silver-statue`, `foe-moon-weaver`, `boss-lunar-sovereign`, `foe-coral-behemoth`, `foe-star-jellyfish`, `foe-crab-knight`, `foe-star-hunter`, `foe-trench-guide`, `boss-trench-nahar` | 당장 티가 가장 크게 남는 구간(스펙 Phase 1의 신규 지역 2곳). 이 11종이 들어오면 성채·해구의 9종+보스 2종이 전부 고유 실루엣. |
| **Batch 2** | **신규 Lv.140~200 용암 대장간·폭풍 유적·태초의 신전 + 엔드게임 보스 2종(`아스텔`, `혼돈의 잔영`)** | **20** | `foe-ember-spirit`, `foe-molten-golem`, `foe-anvil-guardian`, `foe-spark-imp`, `foe-forge-foreman`, `boss-forge-colossus`, `foe-lightning-spirit`, `foe-lightning-rod-statue`, `foe-storm-falcon`, `foe-gale-titan`, `foe-thunder-drummer`, `boss-eye-of-storm`, `foe-judgement-eye`, `foe-prime-hound`, `foe-rune-statue`, `foe-oath-knight`, `foe-star-priest`, `boss-prime-rune-lord`, `boss-astel-shadow`, `boss-chaos-echo` | Lv.100~200 31종의 나머지 20종(신규 일반 15 + 지역 보스 3 + 엔드게임 보스 2). Batch 1+2 = 신규 31종 완성. |
| **Batch 3** | **기존 사막·설원·심연 — 색칠 버섯·슬라임·늑대·고블린·해골·식인꽃 교체** | **19** | `foe-desert-bandit`, `foe-desert-mummy`, `foe-desert-scarab`, `foe-desert-scorpion`, `foe-desert-sand-spirit`, `boss-dune-lich`, `foe-frost-fox`, `foe-snow-yeti`, `foe-glacier-bat`, `foe-blizzard-wisp`, `foe-icicle-golem`, `boss-frost-giant`, `foe-chain-knight`, `foe-abyss-gargoyle`, `foe-gaze-horror`, `foe-shadow-mage`, `foe-bat-swarm`, `foe-abyss-leech`, `boss-abyss-lord` | Lv.20~50 3개 지역 16종 일반 + 3종 보스. 사막·설원·심연의 틴트 재사용 0 달성. |
| **Batch 4** | **기존 협곡·폐허·고원 — 색칠 버섯·슬라임·늑대·고블린·해골·식인꽃·엔트·골렘 교체** | **24** | `foe-canyon-lizard`, `foe-rock-harpy`, `foe-magma-beetle`, `foe-canyon-hawk`, `foe-stone-golem`, `foe-canyon-ibex`, `boss-canyon-titan`, `foe-armor-wraith`, `foe-raven-knight`, `foe-broken-bell`, `foe-phantom-hound`, `foe-ghost-butler`, `foe-candle-wisp`, `foe-dusk-idol`, `boss-ruins-lord`, `foe-zodiac-lion`, `foe-sky-griffin`, `foe-crystal-wyvern`, `foe-meteor-elemental`, `foe-star-wisp`, `foe-sky-whale`, `foe-constellation-keeper`, `foe-crystal-golem`, `boss-star-warden` | Lv.50~80 3개 지역 21종 일반 + 3종 보스. 협곡·폐허·고원 틴트 재사용 0 달성. |
| **Batch 4+** (선택) | **안개숲 중복 3종 개성화** | **3** | `foe-mist-bat`(`forestWolf`), `foe-mist-owl`(`forestShroom`), `boss-elder-ent`(`forestBoss`) | 초원 시그니처(늑대·버섯·엔트)와 겹치는 숲의 3종만 별개 실루엣으로. 1~2지역은 시그니처 유지가 원칙이라 순위는 맨 뒤. |
| | **합계** | **77** | | |

- Batch 1→2→3→4 순서로 진행(각 Batch는 독립 커밋·독립 배포 가능). Batch는 **데이터(`sprite` 키 교체)와 아트 파일을 같은 커밋에 묶는다**(파일 없이 키만 바꾸면 폴백으로 보이지만, 반대로 파일만 있고 키 교체가 없으면 안 보인다).
- Batch 3·4의 지역 내 남은 종(예: 사막 5종 전부)도 같은 Batch에서 한꺼번에 바꾸는 것을 권장한다(지역 내 "반은 새 종족, 반은 색칠 늑대" 혼합을 남기지 않는다).

### 5.2 안전 연결 설계 — `data.ts` + `fallbackSprite` (깨짐 0 보장)

**A. `phase1/src/data.ts` (develop, 구현 시)**

```ts
// 1) 신규 키 → 폴백(기존 키) 매핑. 새 키의 아트 파일이 아직 없으면 기존 키로 그린다.
export const fallbackSprite: Record<string, string> = {
  // ... 77개 전부(부록 A 표)
  'foe-moon-hound': 'foe-wolf',
  'boss-lunar-sovereign': 'boss-lich',
  // ...
};
export function spriteKeyFor(def: { sprite: string }): string {
  // 런타임에 "실제로 로드된 텍스처가 있는 키"를 돌려주는 헬퍼(main.ts에서 textures.exists 사용).
  return def.sprite;
}
```

- `MONSTERS[id].sprite`를 표의 신규 키로 바꾼다(시그니처 6종은 그대로).
- 신규 5지역 24종·보스 5종·엔드게임 2종의 `id`·수치·아키타입·`tint` 초기값은 **`LEVEL_200_ENDGAME_SPEC_20261227.md` §5.2·§5.4·§5.5 표를 그대로 따른다**(이 문서는 키만 제공).

**B. `phase1/src/main.ts` (현재 코드 기준 정확한 접점)**

| 위치 | 현재 | 변경(안전) |
|---|---|---|
| L32–43 | `import foeSlime … bossSandLich` 12개 정적 import | Batch에서 실제 파일이 생긴 만큼 `import <camel>이름 from '../../assets/<key>.webp?url'` 추가. **파일 없는 키는 import하지 않는다**(Vite 빌드 실패 방지) |
| L457–464 `preload()` `imgs` 맵 | 12개 foe/boss 키 하드코딩 | `const FOE_ART: Record<string,string> = { ...로드된 신규 키만... }`를 두고 `Object.entries({...imgs, ...FOE_ART}).forEach(load.image)`. |
| L3654 `startBattle` | `this.makeChar(def.sprite, …)` | `const sk = this.resolveSprite(def.sprite)` 후 `makeChar(sk, …)`. `resolveSprite(key) = this.textures.exists(key) ? key : (fallbackSprite[key] ?? 'foe-slime')` |
| L3712–3714 `buildAtbIcons` | 12개 키→import URL 맵, 없으면 `foeSlime` | 같은 폴백 맵 + `FOE_ART` URL 맵으로 `resolveSprite` 결과 URL 사용(없으면 `foeSlime`) |
| L784–789 `addPoi` | `CHAR_KEYS.has(spriteKey)`로 애니 스프라이트 여부 판정 | 신규 적 키를 `CHAR_KEYS`(L369)에 추가. 또는 `spriteKey.startsWith('foe-')` 또는 `spriteKey.startsWith('boss-')`로 판정. POI 등록부(L861~)의 4번째 인자(기존 `'foe-goblin'` 등)는 `MONSTERS[monsterId].sprite`로 바꾸거나 그대로 두고 `addPoi` 안에서 `monsterId`가 있으면 `resolveSprite(MONSTERS[monsterId].sprite)`로 대체. **필드 POI의 키를 안 바꾸면 필드에서 옛 그림이 그대로 보인다** |
| L791–792 `addPoi` | `MONSTERS[monsterId].tint`로 `setTint` | 고유 아트로 교체된 항목은 `tint`를 삭제하므로 자동으로 틴트 0. 폴백 중엔 옛 `tint` 유지 |
| `CHAR_KEYS` L369–371 | 기존 적 12개 키 | 신규 키 추가(예: `foe-moon-hound`, …), 기존 12개 키는 폴백용으로 유지 |
| `ensureAnims`/`makeChar` | 전달된 텍스처 키 기준으로 애님 베이크 | `resolveSprite` 결과 키를 넘기므로 수정 불필요. 새 키는 자기 이름의 애님(`<key>-idle` 등)으로 베이크됨 |

- **런타임 안전성**: 신규 키 import가 없으면 `textures.exists(key)`가 false → `fallbackSprite[key]`(기존 12키 중 하나) → 기존 타일과 동일하게 동작. **코드·세이브·전투 로직 회귀 0.**
- **롤백**: 문제 시 `data.ts`의 `sprite`만 옛 키로 되돌리고 `tint` 복원, 아트 파일·import 제거.
- **연출 주의**: 신규 보스는 스펙 §5.4의 페이즈(보호막·소환·광역 예고)와 함께 등장하지만, 이 로스터는 비주얼 교체만 다룬다. 페이즈 구현·수치는 스펙이 SSOT다.
- **ATB 아이콘**: 기존에도 `foe-*` 원본을 원형 아이콘으로 축소해 쓰므로, 새 아트도 64px 이하에서 읽혀야 한다(§4.5).

### 5.3 Batch별 `data.ts` 수정 목록(요약)

| Batch | `sprite` 키를 바꿀 기존 `id` | 신규 엔트리(스펙 추가) |
|---|---|---|
| Batch 1 | (없음 — r118에 신규 31종 엔트리 존재: `sprite`를 임시 키→신규 키로 교체) | `citadelHound`, `citadelKnight`, `citadelStatue`, `citadelWeaver`, `citadelBoss`, `trenchCoral`, `trenchJelly`, `trenchCrab`, `trenchHunter`, `trenchGuide`, `trenchBoss` |
| Batch 2 | (없음 — r118에 신규 31종 엔트리 존재: `sprite`를 임시 키→신규 키로 교체) | `forgeEmber`, `forgeGolem`, `forgeAnvil`, `forgeImp`, `forgeOverseer`, `forgeBoss`, `stormSpark`, `stormStatue`, `stormFalcon`, `stormGiant`, `stormDrummer`, `stormBoss`, `templeEye`, `templeHound`, `templeStatue`, `templeKnight`, `templePriest`, `templeBoss`, `raidAstel`, `towerMirror` |
| Batch 3 | `desertGoblin`, `desertShroom`, `desertSkeleton`, `desertWolf`, `desertPlant`, `desertBoss`, `snowWolf`, `snowGoblin`, `snowSkeleton`, `snowShroom`, `snowPlant`, `snowBoss`, `dungeonSkeleton`, `dungeonShroom`, `dungeonGoblin`, `dungeonWolf`, `dungeonSlime`, `dungeonPlant`, `dungeonBoss` | — |
| Batch 4 | `canyonGoblin`, `canyonShroom`, `canyonSkeleton`, `canyonWolf`, `canyonSlime`, `canyonPlant`, `canyonBoss`, `ruinsSkeleton`, `ruinsShroom`, `ruinsGoblin`, `ruinsWolf`, `ruinsSlime`, `ruinsPlant`, `ruinsEnt`, `ruinsBoss`, `plateauSkeleton`, `plateauShroom`, `plateauGoblin`, `plateauWolf`, `plateauSlime`, `plateauPlant`, `plateauEnt`, `plateauGolem`, `plateauBoss` | — |
| Batch 4+ | `forestWolf`, `forestShroom`, `forestBoss` | — |
| 유지 | `slime`, `shroom`, `wolf`, `boss`, `forestPlant`, `forestGoblin` (**변경 없음**) | — |

---

## 6. 푸시 및 검증 절차 (이 문서)

1. `git fetch origin main` 후 최신 `origin/main` 위에 fast-forward/rebase(강제 푸시 금지).
2. **`docs/development-plan/MONSTER_ROSTER_OVERHAUL_20261227.md` 1개만** 커밋·푸시: 커밋 메시지 `docs: add unique monster visual roster overhaul spec for Lv1-200`.
3. `gh api repos/Tomi-Peter/sword-rune/commits/<sha>`에서 변경 파일이 정확히 1개(`added`)인지 확인한다.
4. GitHub blob URL·raw URL HTTP 200을 확인하고, 커밋 SHA·신규 키 77개·총 83종·13지역·Batch 요약을 보고한다.

**이 문서 이후 구현(Muse) 시 검증**
- Batch마다: 빌드/단위 테스트 PASS → 13지역 각 1종씩 실제 전투·필드 POI·ATB 아이콘 스크린샷 → 실루엣 시트(검정) 검수 → 미배포 키는 폴백으로 이전과 동일한 화면인지 회귀 확인.
- `fallbackSprite` 미등록 키 0, 신규 키와 기존 키 중복 0, `sprite`가 새 키인데 텍스처도 폴백도 없는 경우 0(전수 스크립트 검사).
- 기존 52종 `id`·수치·`regionId`·`tint`(유지 항목) 불변, 세이브 `save.v=5` 로드 회귀 0.

---

## 7. 부록

### A. 신규 sprite 키 77개 · 폴백 매핑 (구현용 전수 표)

**Batch 1 (11)**
| 신규 키 | 폴백(기존 키) | 대상 `id` | 비고 |
|---|---|---|---|
| `foe-moon-hound` | `foe-wolf` | `citadelHound` | 신규 일반 |
| `foe-citadel-knight` | `foe-skeleton` | `citadelKnight` | 신규 일반 |
| `foe-silver-statue` | `boss-golem` | `citadelStatue` | 신규 일반(폴백은 boss 키) |
| `foe-moon-weaver` | `foe-plant` | `citadelWeaver` | 신규 일반 |
| `boss-lunar-sovereign` | `boss-lich` | `citadelBoss` | 신규 지역 보스(r118 임시 boss-lich) |
| `foe-coral-behemoth` | `foe-plant` | `trenchCoral` | 신규 일반 |
| `foe-star-jellyfish` | `foe-slime` | `trenchJelly` | 신규 일반 |
| `foe-crab-knight` | `foe-goblin` | `trenchCrab` | 신규 일반 |
| `foe-star-hunter` | `foe-wolf` | `trenchHunter` | 신규 일반 |
| `foe-trench-guide` | `foe-skeleton` | `trenchGuide` | 신규 일반 |
| `boss-trench-nahar` | `boss-abyss` | `trenchBoss` | 신규 지역 보스 |

**Batch 2 (20)**
| 신규 키 | 폴백(기존 키) | 대상 `id` | 비고 |
|---|---|---|---|
| `foe-ember-spirit` | `foe-slime` | `forgeEmber` | 신규 일반 |
| `foe-molten-golem` | `boss-golem` | `forgeGolem` | 신규 일반 |
| `foe-anvil-guardian` | `foe-goblin` | `forgeAnvil` | 신규 일반 |
| `foe-spark-imp` | `foe-goblin` | `forgeImp` | 신규 일반 |
| `foe-forge-foreman` | `foe-skeleton` | `forgeOverseer` | 신규 일반 |
| `boss-forge-colossus` | `boss-golem` | `forgeBoss` | 신규 지역 보스 |
| `foe-lightning-spirit` | `foe-shroom` | `stormSpark` | 신규 일반 |
| `foe-lightning-rod-statue` | `foe-skeleton` | `stormStatue` | 신규 일반 |
| `foe-storm-falcon` | `foe-wolf` | `stormFalcon` | 신규 일반 |
| `foe-gale-titan` | `boss-golem` | `stormGiant` | 신규 일반 |
| `foe-thunder-drummer` | `foe-goblin` | `stormDrummer` | 신규 일반 |
| `boss-eye-of-storm` | `boss-abyss` | `stormBoss` | 신규 지역 보스(r118 임시 boss-abyss) |
| `foe-judgement-eye` | `foe-plant` | `templeEye` | 신규 일반 |
| `foe-prime-hound` | `foe-wolf` | `templeHound` | 신규 일반 |
| `foe-rune-statue` | `boss-golem` | `templeStatue` | 신규 일반 |
| `foe-oath-knight` | `foe-skeleton` | `templeKnight` | 신규 일반 |
| `foe-star-priest` | `foe-goblin` | `templePriest` | 신규 일반 |
| `boss-prime-rune-lord` | `boss-lich` | `templeBoss` | 신규 지역 보스(r118 임시 boss-lich) |
| `boss-astel-shadow` | `boss-abyss` | `raidAstel` | 엔드게임 보스 |
| `boss-chaos-echo` | `boss-lich` | `towerMirror` | 엔드게임 보스(r118 임시 boss-lich) |

**Batch 3 (19)**
| 신규 키 | 폴백(기존 키) | 대상 `id` | 비고 |
|---|---|---|---|
| `foe-desert-bandit` | `foe-goblin` | `desertGoblin` | 기존 id 교체 |
| `foe-desert-sand-spirit` | `foe-shroom` | `desertShroom` | 기존 id 교체 |
| `foe-desert-mummy` | `foe-skeleton` | `desertSkeleton` | 기존 id 교체 |
| `foe-desert-scorpion` | `foe-wolf` | `desertWolf` | 기존 id 교체 |
| `foe-desert-scarab` | `foe-plant` | `desertPlant` | 기존 id 교체 |
| `boss-dune-lich` | `boss-sand-lich` | `desertBoss` | 기존 id 교체 |
| `foe-frost-fox` | `foe-wolf` | `snowWolf` | 기존 id 교체 |
| `foe-blizzard-wisp` | `foe-goblin` | `snowGoblin` | 기존 id 교체 |
| `foe-snow-yeti` | `foe-skeleton` | `snowSkeleton` | 기존 id 교체 |
| `foe-glacier-bat` | `foe-shroom` | `snowShroom` | 기존 id 교체 |
| `foe-icicle-golem` | `foe-plant` | `snowPlant` | 기존 id 교체 |
| `boss-frost-giant` | `boss-ice-golem` | `snowBoss` | 기존 id 교체 |
| `foe-chain-knight` | `foe-skeleton` | `dungeonSkeleton` | 기존 id 교체 |
| `foe-bat-swarm` | `foe-shroom` | `dungeonShroom` | 기존 id 교체 |
| `foe-abyss-gargoyle` | `foe-goblin` | `dungeonGoblin` | 기존 id 교체 |
| `foe-shadow-mage` | `foe-wolf` | `dungeonWolf` | 기존 id 교체 |
| `foe-abyss-leech` | `foe-slime` | `dungeonSlime` | 기존 id 교체 |
| `foe-gaze-horror` | `foe-plant` | `dungeonPlant` | 기존 id 교체 |
| `boss-abyss-lord` | `boss-abyss` | `dungeonBoss` | 기존 id 교체 |

**Batch 4 (24)**
| 신규 키 | 폴백(기존 키) | 대상 `id` | 비고 |
|---|---|---|---|
| `foe-canyon-lizard` | `foe-goblin` | `canyonGoblin` | 기존 id 교체 |
| `foe-stone-golem` | `foe-shroom` | `canyonShroom` | 기존 id 교체 |
| `foe-rock-harpy` | `foe-skeleton` | `canyonSkeleton` | 기존 id 교체 |
| `foe-canyon-hawk` | `foe-wolf` | `canyonWolf` | 기존 id 교체 |
| `foe-canyon-ibex` | `foe-slime` | `canyonSlime` | 기존 id 교체 |
| `foe-magma-beetle` | `foe-plant` | `canyonPlant` | 기존 id 교체 |
| `boss-canyon-titan` | `boss-golem` | `canyonBoss` | 기존 id 교체 |
| `foe-armor-wraith` | `foe-skeleton` | `ruinsSkeleton` | 기존 id 교체 |
| `foe-ghost-butler` | `foe-shroom` | `ruinsShroom` | 기존 id 교체 |
| `foe-raven-knight` | `foe-goblin` | `ruinsGoblin` | 기존 id 교체 |
| `foe-phantom-hound` | `foe-wolf` | `ruinsWolf` | 기존 id 교체 |
| `foe-candle-wisp` | `foe-slime` | `ruinsSlime` | 기존 id 교체 |
| `foe-broken-bell` | `foe-plant` | `ruinsPlant` | 기존 id 교체 |
| `foe-dusk-idol` | `boss-ent` | `ruinsEnt` | 기존 id 교체(보스 키→일반) |
| `boss-ruins-lord` | `boss-lich` | `ruinsBoss` | 기존 id 교체 |
| `foe-zodiac-lion` | `foe-skeleton` | `plateauSkeleton` | 기존 id 교체 |
| `foe-star-wisp` | `foe-shroom` | `plateauShroom` | 기존 id 교체 |
| `foe-sky-griffin` | `foe-goblin` | `plateauGoblin` | 기존 id 교체 |
| `foe-meteor-elemental` | `foe-wolf` | `plateauWolf` | 기존 id 교체 |
| `foe-sky-whale` | `foe-slime` | `plateauSlime` | 기존 id 교체 |
| `foe-crystal-wyvern` | `foe-plant` | `plateauPlant` | 기존 id 교체 |
| `foe-constellation-keeper` | `boss-ent` | `plateauEnt` | 기존 id 교체(보스 키→일반) |
| `foe-crystal-golem` | `boss-golem` | `plateauGolem` | 기존 id 교체(보스 키→일반) |
| `boss-star-warden` | `boss-abyss` | `plateauBoss` | 기존 id 교체 |

**Batch 4+ (3)**
| 신규 키 | 폴백(기존 키) | 대상 `id` | 비고 |
|---|---|---|---|
| `foe-mist-owl` | `foe-shroom` | `forestShroom` | 기존 id 개성화(선택) |
| `foe-mist-bat` | `foe-wolf` | `forestWolf` | 기존 id 개성화(선택) |
| `boss-elder-ent` | `boss-ent` | `forestBoss` | 기존 id 개성화(선택) |

**유지 6종(변경 없음)**: `slime`→`foe-slime`, `shroom`→`foe-shroom`, `wolf`→`foe-wolf`, `boss`→`boss-ent`, `forestPlant`→`foe-plant`, `forestGoblin`→`foe-goblin`.

### B. 기존 스프라이트 키 12개 정리

| 키 | 쓰임 | 신규 로스터에서 |
|---|---|---|
| `foe-slime` | 초원 시그니처 | 유지 |
| `foe-shroom` | 초원 시그니처 | 유지 |
| `foe-wolf` | 초원 시그니처 | 유지 |
| `foe-goblin` | 숲 시그니처 | 유지 |
| `foe-plant` | 숲 시그니처 | 유지 |
| `foe-skeleton` | — | 시그니처 아님. **폴백 전용**으로만 남음(51종 중 신규 키 교체 후 미사용) |
| `boss-ent` | 초원 보스 시그니처 | 유지 |
| `boss-golem` | — | 폴백 전용(신규 `boss-canyon-titan` 등이 대체) |
| `boss-lich` | — | 폴백 전용 |
| `boss-abyss` | — | 폴백 전용 |
| `boss-ice-golem` | — | 폴백 전용 |
| `boss-sand-lich` | — | 폴백 전용 |

### C. 이 문서에서 하지 않은 것

- 코드·에셋·QA·BACKLOG·PROGRESS·ROADMAP·LEVEL_200_ENDGAME_SPEC·AGENTS 수정 없음(이 파일 1개만 `main`에 추가).
- 실제 이미지 생성·배포 없음(프롬프트·키·실루엣 설계까지).
- 기존 52종의 `id`·수치·세이브·전투 로직 변경 없음.
- 신규 5지역 몬스터의 수치·아키타입·접두사·보스 페이즈는 `LEVEL_200_ENDGAME_SPEC_20261227.md`가 SSOT이며 이 문서에서 반복하지 않았다.
