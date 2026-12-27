# 🌙 Sword & Rune — Lv.100~200 신규 5지역 일반 몬스터 +13종 확장 스펙 (R9~R13 · 83종 → 96종)

기준일 2026-12-27 KST. 작성: Pickle 보조 에이전트(읽기 전용 분석·설계 문서), 대상: Muse(구현·아트), Tomi 승인. 상태: **설계 스펙 제안(구현·검증 아님)**.
근거 스냅샷: `origin/main` **`86903ed`**, `origin/develop` **`c7694a94`**(r122), `origin/gh-pages` **`a218aef`**(r122 배포). (`1fcaa09` "몬스터 96종 목표" 문서 개정은 이 문서의 전제.) 몬스터 목록·수치는 `origin/develop:phase1/src/data.ts`의 `MONSTERS` 83항목과 `origin/develop:phase1/src/main.ts`의 신규 5지역 POI 생성 루프(`L1156~1194`, `spots`는 L1172)를 직접 읽은 값이다.

> ## 먼저 읽을 것 — 이 문서의 사용 규칙
> 1. **이 문서는 SSOT를 대체하지 않는다.** 기획·개발 원칙은 `MASTER_PROMPT.md`, 단계·소유권은 `ROADMAP.md`(Phase 8 / `END-001`, 2.17), 작업 상태는 `BACKLOG.md`·`PROGRESS.md`, 검증은 `QA.md`, 공통 디자인·에셋 기준은 `DESIGN_SYSTEM.md`·`REFERENCE_MEASUREMENTS.md`, **신규 5지역 일반 24종 + 지역 보스 5종 + 엔드게임 보스 2종의 `id`·아키타입·수치·기믹·페이즈는 `LEVEL_200_ENDGAME_SPEC_20261227.md` §4.2·§5.1~5.6**, 그 31종의 sprite 키·실루엣·프롬프트는 `MONSTER_ROSTER_OVERHAUL_20261227.md` §3.9~3.13·§4·부록 A가 SSOT다. 이 문서는 **그 위에 신규 일반 13종을 추가하는 확장 스펙**이며, 어떤 `QA-NNN`·백로그 ID의 상태도 판정하지 않는다.
> 2. **이 문서는 문서 1개만 추가한다.** 코드(`phase1/`), `QA.md`, `BACKLOG.md`, `PROGRESS.md`, `ROADMAP.md`, `MASTER_PROMPT.md`, `DESIGN_SYSTEM.md`, 기존 스펙 2개(`LEVEL_200_ENDGAME_SPEC_20261227.md`, `MONSTER_ROSTER_OVERHAUL_20261227.md`), `gh-pages`, `develop`는 건드리지 않는다. 구현은 AGENTS.md 절차(develop 구현 → 단위·실기기 검증 → PROGRESS/BACKLOG/QA 갱신)로 별도 진행한다.
> 3. **기존 24종 일반 + 7종 보스(지역 보스 5 + 엔드게임 보스 2)는 `id`·`name`·`sprite`·`tint`·`hp/atk/def/spd/exp/gold/level`·`archetype`·`summonId`·`phases`를 1글자도 바꾸지 않는다.** 1~8지역 52종도 무변경. 이 문서가 다루는 것은 **신규 일반 몬스터 13종의 추가**뿐이다.
> 4. **수치는 제안값이며 공식으로 검산 가능하다.** §4.1의 지역 기준 스탯 × §4.2 아키타입 배수(LEVEL_200 §5.1 표 그대로)로 계산한 모델값이다. 구현 시 §8.2의 결정론 체크로 고정한다.
> 5. **이 문서의 배분(+3/+2/+2/+3/+3)은 `1fcaa09`의 잠정 기본안("각 지역 1종씩")을 대신하는 영훈 님 확정 방향의 상세안이다.** 영훈 님 요청: "달빛 성채부터 신전까지 각 지역 일반 6~8종으로 늘려서 다시 짜 드릴까요?" → "어".

---

## 0. 결론 요약

- **문제**: r118~r122의 신규 5지역(9~13)은 일반 4·5·5·5·5종이라, 바로 앞 **별빛 고원(일반 8 + 보스 1 = 9종)**보다 종류가 적어 후반으로 갈수록 볼륨이 줄어 보인다(특히 달빛 성채 4종).
- **제안 한 줄**: 기존 24종 일반 + 7종 보스는 그대로 두고, **일반 13종만 추가**해 9~13지역을 **일반 7·7·7·8·8종**(지역 합계 8·8·8·9·11종)으로 늘린다. 전체 **83종 → 96종**(비보스 68→81, 보스 15 유지).
- **무엇을 더하나**: ① **달빛 성채에 빠져 있던 `commander`(지휘관) 아키타입**을 「달뿔 지휘관」으로 먼저 채우고, ② 이미 5개 아키타입이 다 있는 해구·대장간·폭풍·신전은 **변형 역할(variant) 9종**으로 차별화한다(아키타입 배수·스탯 공식은 그대로, 기믹 매개변수만 다름). 신규 13종 전부가 기존 83종과 **다른 종(種)·다른 실루엣**이다(사슴·나방·거북·가오리·세이렌·멧돼지·두꺼비·코끼리·말벌·지네·뱀·스핑크스·케루빔 — 전부 이 게임 최초 등장).
- **구현 시 함께 바꿔야 하는 것 2가지(중요)**: ① `main.ts` 신규 5지역 POI 루프의 `spots`가 **5개**뿐이라 `spots[i % spots.length]`로 6번째부터 스팟 0~2와 좌표가 겹친다 → **8스팟으로 확장 필수**(§7). ② `endgame.test.ts`의 지역별 일반 몬스터 수 기대값 `{citadel:4, trench:5, forge:5, storm:5, temple:5}` → `{7,7,7,8,8}` 갱신 필요(§8.3).
- **이 문서 커밋 범위**: 이 파일 1개 `added`만. 코드·스프라이트·테스트·다른 문서 변경 없음.

---

## 1. 요청 맥락 & 목표

### 1.1 영훈 님 요청
- "달빛성채는 5종 밖에ㅜ업ㄱ는거네"
- "달빛 성채부터 신전까지 각 지역 일반 6~8종으로 늘려서 다시 짜 드릴까요?" → "어"

### 1.2 설계 목표
1. **별빛 고원(9종) 대비 볼륨 문제 해소**: 9~13지역 일반을 6종 이상으로 올리고 **갈수록 풍성해지게**(7→7→7→8→8, 지역 합계 8→8→8→9→11) 배분한다.
2. **빈 역할 우선 채움**: 아키타입 5종(`bruiser`/`warden`/`caster`/`assassin`/`commander`) 중 지역에 없는 역할을 먼저 채운다(달빛 성채에 `commander` 없음).
3. **스탯 공식 100% 일치**: 추가 몹은 기존 아키타입 5종의 배수(LEVEL_200 §5.1)를 그대로 사용해 스탯이 공식에서 벗어나지 않는다. 같은 아키타입이 한 지역에 둘이 되는 경우는 **변형(variant)** 태그로만 허용하고 기믹 매개변수로 차별화한다(§4).
4. **진짜 새 생물**: 기존 83종과 이름·종족·실루엣·sprite 키가 겹치지 않는 신규 13종. 색칠 재사용·복제 ID·접두사 변주는 금지(로스터 §2 원칙 유지).
5. **기존 것 무변경**: 기존 83종의 `id`·수치·`sprite`·`tint`·`phases`·`summonId`, `REGIONS` 13개, 보스 페이즈, 세이브(`save.v=5`), 퀘스트, 드롭(`REGION_DROPS`)은 그대로. 신규 13종은 모두 `regionId`로 자동 편입된다.

---

## 2. 전체 수량 전→후 비교표 (83종 → 96종)

### 2.1 지역별 수량 (9~13지역 확장)

| # | 지역 | 기존 일반 | 추가 일반 | 변경 후 일반 | 보스 | 지역 합계(전→후) |
|---|---|---:|---:|---:|---:|---|
| 9 | 달빛 성채 `citadel` (100–120) | 4 | **+3** | **7** | 1 | 5 → **8** |
| 10 | 별바다 해구 `trench` (120–140) | 5 | **+2** | **7** | 1 | 6 → **8** |
| 11 | 용암 대장간 `forge` (140–160) | 5 | **+2** | **7** | 1 | 6 → **8** |
| 12 | 폭풍 유적 `storm` (160–180) | 5 | **+3** | **8** | 1 | 6 → **9** |
| 13 | 태초의 신전 `temple` (180–200) | 5 | **+3** | **8** | 1 + 2(엔드게임) | 8 → **11** |
| | **9~13 합계** | **24** | **+13** | **37** | **7** | **31 → 44** |

### 2.2 전체 게임 총합 (13개 지역)

| 구분 | 기존(r122) | 추가 | 변경 후 |
|---|---:|---:|---:|
| 1~8지역 일반 | 44 | 0 | 44 |
| 9~13지역 일반 | 24 | **+13** | 37 |
| **일반 합계** | **68** | **+13** | **81** |
| 1~8지역 보스 | 8 | 0 | 8 |
| 9~13지역 보스(지역 5 + 엔드게임 2) | 7 | 0 | 7 |
| **보스 합계** | **15** | **0** | **15** |
| **전체 `MONSTERS`** | **83** | **+13** | **96** |

- 목표: **96종 = 일반 81 + 보스 15** (`1fcaa09` "몬스터 96종 목표"와 일치). `REGIONS`는 13개 그대로(신규 지역·신규 보스 없음).
- 참고: 별빛 고원은 일반 8 + 보스 1 = 9종. 확장 후 9~13지역은 8·8·8·9·11종으로 **최소 8종 이상**이 되어 "앞 지역보다 적어 보이는" 문제가 사라진다.

### 2.3 지역별 아키타입 커버리지 (전 → 후)

| 지역 | bruiser | warden | caster | assassin | commander | 계 |
|---|---:|---:|---:|---:|---:|---:|
| 달빛 성채 | 1 → 1 | 1 → **2**(+결계 변형) | 1 → **2**(+광역 변형) | 1 → 1 | 0 → **1**(신규) | 4 → 7 |
| 별바다 해구 | 1 → **2**(+연격 파쇄) | 1 → 1 | 1 → 1 | 1 → 1 | 1 → **2**(+강화 소환) | 5 → 7 |
| 용암 대장간 | 1 → **2**(+중갑 파괴) | 1 → **2**(+가시 철갑) | 1 → 1 | 1 → 1 | 1 → 1 | 5 → 7 |
| 폭풍 유적 | 1 → 1 | 1 → 1 | 1 → **2**(+광역 변형) | 1 → **2**(+연속 기습) | 1 → **2**(+전장 지휘) | 5 → 8 |
| 태초의 신전 | 1 → 1 | 1 → 1 | 1 → **2**(+광역 변형) | 1 → **2**(+연속 기습) | 1 → **2**(+강화 소환) | 5 → 8 |

- 굵은 **신규** 표시가 이번에 추가되는 자리. `변형` 표기는 §4의 variant 템플릿(같은 아키타입 배수, 기믹 매개변수만 다름)을 뜻한다.
- **규칙 개정**: LEVEL_200 §5.1의 "같은 지역에 같은 아키타입을 두 번 배치하지 않는다"는 일반 몬스터가 4~5종이던 r118 기준이다. 7~8종 확장에서는 **(a) 지역에 없는 아키타입을 먼저 채우고, (b) 남는 자리는 변형 아키타입(variant)으로만 채운다**로 대체한다. 수치 배수는 아키타입 표와 100% 동일하다.

---

## 3. 현재 구현 상태 (r122 실측 — 구현 참고)

- `MONSTERS` **83항목**(비보스 68 + 보스 15), `REGIONS` **13개**. 9~13지역 일반 = 4·5·5·5·5, 지역 보스 5, 엔드게임 보스 2(`raidAstel`, `towerMirror`, 둘 다 `regionId:'temple'`).
- r122에서 **Batch2(용암·폭풍·신전 + 엔드게임 20종)와 Batch3/4(3~8지역 43종)의 고유 스프라이트가 반영**됐다(키 교체 + tint 제거 + `SPRITE_FALLBACK` 맵 + `CHAR_KEYS` 등록). `MONSTERS` 83종의 고유 sprite 키는 **73개**(초원·숲 시그니처 9종 + 달빛 성채 5종 + 별바다 해구 6종 = 20종이 레거시 `-b` 키 10개를 공유).
- **성채·해구(Batch1 스펙 11종: `foe-moon-hound` 등)는 아직 미적용** — 두 지역 11종은 r118 임시 키(`foe-wolf-b`·`foe-skeleton-b`·`boss-golem-b`·`foe-plant-b`·`boss-lich`/`foe-slime-b`·`foe-goblin-b`·`boss-abyss-b` 등)+`tint` 상태다. 이번 문서의 신규 13키는 이 11키와도 겹치지 않는다.
- **POI 생성**: `main.ts` `initWorld`의 `for (const region of REGIONS.filter(r => (r.levelCap ?? 0) >= 120))` 루프가 `Object.values(MONSTERS).filter(m => m.regionId === region.id && m.id !== region.bossId && !['raidAstel','towerMirror'].includes(m.id))`를 뽑아 **5개 스팟** `[[430,540],[1080,620],[650,880],[900,760],[300,700]]`에 `spots[i % spots.length]`로 배치한다(높이 `Math.round(88 * (m.scale ?? 1))`, `count: 2`). 정예 1(1280, y0+440)·보스(780, y1−220)·상자·비석·채집·여신상·NPC·포탈·(신전)제단은 고정.
- `addPoi(...)`는 r122부터 `monsterId`가 있으면 `spriteKey = MONSTERS[monsterId].sprite`로 덮어쓴다. `resolveSpriteKey`는 ① `SPRITE_FALLBACK[key]`(없는 텍스처일 때) → ② `-b` 접미사 폴백(접미사 제거) 순. `buildAtbIcons`의 키→URL 맵은 별도 하드코딩(L4378)이라 신규 키 등록이 필요하다.
- **자동 편입되는 기존 시스템**(추가 시 코드 수정 불필요, 단 풀 인덱스는 변한다): 일일 현상금 풀(`regionId` 비보스 전체), 시련의 탑 일반 층 풀(`level` 범위, `(floor*5)%pool.length`), 무한 심연 content≥100 풀(`(floor*7)%pool.length`), 오프라인 자동사냥 평균 적(`!boss && regionId`). → 영향은 §8.3.

---

## 4. 아키타입 배수 · 변형(variant) 정의

### 4.1 지역 기준 스탯 (LEVEL_200 §5.2 표에서 역산, 기본 Lv 기준)

| 지역 | 지역 캡 | 기준 HP | 기준 ATK | 기준 DEF | 기준 EXP | 기준 골드 |
|---|---:|---:|---:|---:|---:|---:|
| 달빛 성채 `citadel` | 120 | 48,000 | 2,900 | 900 | 9,800 | 8,000 |
| 별바다 해구 `trench` | 140 | 70,000 | 4,000 | 1,300 | 15,000 | 14,000 |
| 용암 대장간 `forge` | 160 | 105,000 | 5,400 | 1,850 | 22,000 | 24,000 |
| 폭풍 유적 `storm` | 180 | 150,000 | 7,200 | 2,600 | 32,500 | 40,000 |
| 태초의 신전 `temple` | 200 | 200,000 | 9,500 | 3,600 | 48,000 | 65,000 |

### 4.2 아키타입 배수 (LEVEL_200 §5.1 그대로 — 변경 없음)

| 아키타입 | HP | ATK | DEF | SPD | EXP·골드 |
|---|---:|---:|---:|---:|---:|
| `bruiser` 브루저(방어 파쇄) | 1.15 | 1.10 | 1.15 | 56 | 1.05 |
| `warden` 수호자(보호막·반사) | 1.20 | 0.80 | 1.35 | 46 | 1.05 |
| `caster` 술사(도트·저주) | 0.85 | 0.90 | 0.85 | 76 | 0.95 |
| `assassin` 암살자(기습·회피) | 0.78 | 1.25 | 0.82 | 108 | 1.00 |
| `commander` 지휘관(버프·소환) | 1.10 | 0.80 | 1.00 | 64 | 1.05 |

- `표준(standard)`은 신규 일반 몹에 쓰지 않는다(기존과 동일).
- 캡 도달 스케일(ENDGAME_RATES, `d = 지역 캡 − 기본 Lv`): `HP ×(1+0.07d)`, `ATK ×(1+0.035d)`, `DEF ×(1+0.04d)`, `EXP·골드 ×(1+0.025d)` — `scaledMonsterStats()`가 이미 구현한 식 그대로. 이 문서의 "캡 도달 시" 열은 이 식의 계산값이다.

### 4.3 변형 템플릿 9종 (아키타입 배수 불변, 기믹 매개변수만 변경)

현행 r122 구현은 `archetype`만 읽는 고정 훅이다(warden=2행동마다 전체 12% 보호막, commander=3행동마다 `summonId` 소환, caster=2행동마다 도트 1중첩, bruiser=3행동마다 방어 −12%, assassin=첫 기습+기본공격 25% 회피). 변형은 **`MonsterDef`의 선택 필드**(예: `variant`)로 매개변수만 덮어쓰는 방식을 권장한다 — 필드가 없으면 기존 83종 포함 100% 현행대로 동작한다.

| 변형 태그 | 아키타입 | 이번 사용처 | 동작(데이터 파라미터 제안) |
|---|---|---|---|
| `commander · 표준` | commander | 달뿔 지휘관 | 오라: 무리 공격 +15%·속도 +10%. 3행동마다 `summonId` 1마리(최대 2, HP 40%·ATK 70%). §5.1 원문 그대로 |
| `commander · swarm` 강화 소환 | commander | 별바다 세이렌, 황금 케루빔 | 오라 없음(`noAura:true`). **2행동마다** `summonId` 1마리(최대 2, **HP 60%·ATK 80%**) — `summonEveryNth:2, summonHpPct:0.60, summonAtkPct:0.80` |
| `commander · warcry` 전장 지휘 | commander | 뇌운 코끼리 | **소환 없음**. 오라 강화: 공격 **+20%**·속도 **+12%** — `auraAtkMult:1.20, auraSpdMult:0.12, summonId:undefined` |
| `warden · bulwark` 결계 | warden | 성채 달거북 | **3행동마다** 무리 전체에 최대 HP **7%** 보호막(2행동). 반사 없음 — `wardAllPct:0.07, wardEveryNth:3, thornsPct:0` |
| `warden · spiked` 가시 철갑 | warden | 쇳가죽 두꺼비 | 보호막 없음(아군). 피격 피해 **18% 반사**(반사 피해 상한: 공격자 최대 HP **5%**, 도트 면제). **3행동마다 자신에게만** 최대 HP 10% 보호막(2행동) — `thornsPct:0.18, thornsCapPct:0.05, selfShieldPct:0.10, selfShieldEveryNth:3` |
| `caster · spread` 광역 살포 | caster | 월광 나방, 뇌전 지네, 태초의 스핑크스 | **3행동마다 아군 전체(주인공+동료)**에 도트 1중첩(최대 **2**), 중첩당 최대 HP **1.5%/턴**, 방어 무시. 지역 속성 tag(달가루/감전/저주) — `dotPct:0.015, dotMaxStacks:2, dotEveryNth:3, dotAll:true, dotTag` |
| `bruiser · flurry` 연격 파쇄 | bruiser | 성해 가오리 | **2행동마다** 대상 방어 **−8%**, 2행동간, 최대 **3중첩(−24%)** — `defBreakPct:0.08, defBreakTurns:2, defBreakMaxStacks:3, defBreakEveryNth:2` |
| `bruiser · crush` 중갑 파괴 | bruiser | 쇳니 멧돼지 | **4행동마다** 대상 방어 **−18%**, 3행동간, 최대 **2중첩(−36%)** — `defBreakPct:0.18, defBreakTurns:3, defBreakMaxStacks:2, defBreakEveryNth:4` |
| `assassin · relentless` 연속 기습 | assassin | 번개 말벌, 태초의 룬 뱀 | 첫 기습 없음(`noFirstStrike:true`), 기본공격 **25% 회피 유지**. **3행동마다** 「암습」 방어 **20% 무시** 피해 + 도트 1중첩(최대 2, 2.5%/스택, tag 감전/봉인) — `backstabEveryNth:3, backstabIgnoreDefPct:0.20, backstabDot:true` |

- 변형 템플릿은 **지역 간 재사용 가능**하되 같은 지역 안에서는 서로 다른 템플릿만 쓴다(위 커버리지 표 참조).
- 같은 아키타입(변형 포함)이 한 지역에 둘일 때 **기본 수치(HP/ATK/DEF/SPD/EXP/골드)는 동일**하다(공식 결과). 차이는 기본 Lv(캡까지 남은 `d`)에서 오는 캡 수치와 기믹·스프라이트에서 만든다.

---

## 5. 지역별 신규 추가 13종 상세

공통 표기: 수치는 **기본 Lv에서의 기본값**(캡 스케일 전). `아키타입` 열은 `아키타입 · 변형`. `임시 fallbackSprite(+tint)`는 아트 파일이 아직 없을 때 쓰는 **현재 r122에 실제 로드된 키**(§6.3의 `SPRITE_FALLBACK` 등록용)와 제안 tint다. `영문 프롬프트`는 피사체 묘사만이며, 뒤에 MONSTER_ROSTER §4.2의 `STYLE` 접미사를 그대로 붙인다(신규 13종은 모두 `foe-*` 일반 등급이라 `BOSS` 접미사는 붙이지 않는다).

### 5.1 달빛 성채 `citadel` (Lv.100–120) — 기존 4 + **신규 3** = 7종

테마: 짙은 남보라 밤하늘 + 은백 월광, 부러진 성탑·은빛 군기. 팔레트 `#3d3f6e` / `#c9d4ff`. 기존 4종: 달그림자 사냥개(`assassin`)·성채 망령 기사(`warden`)·은빛 석상병(`bruiser`)·달거미 직조자(`caster`) — **비어 있는 `commander`를 먼저 채운다.**

| id | 이름 | 아키타입 | 기본 Lv | HP | ATK | DEF | SPD | EXP | 골드 | 신규 sprite 키 | 임시 fallbackSprite(+tint) | 실루엣·특징 | 기믹·카운터 | 영문 이미지 생성 프롬프트 |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|---|
| `citadelStag` | **달뿔 지휘관** | commander · 표준 | 103 | 52,800 | 2,320 | 900 | 64 | 10,290 | 8,400 | `foe-crescent-stag` | `foe-canyon-ibex` · `0xc9d4ff` · scale 0.94 | **앵커: 초승달 모양 거대 가지뿔 + 뿔에 걸린 은빛 군기(깃발).** 길고 가는 사슴 다리, 은청색 털, 달빛 눈 — 사냥개(개)·망령 기사(갑옷)·석상병(석상)·달거미(거미)와 실루엣 전부 다름 | 무리 공격 +15%·속도 +10%. 3행동마다 `citadelHound` 1마리 소환(최대 2, HP 40%·ATK 70%). **카운터**: 최우선 집중 처치(+15%), 광역기로 사냥개 정리 | tall regal lunar stag commander with huge crescent-shaped silver antlers hung with tattered moon banners, slim noble legs, silver-blue fur, glowing pale blue eyes |
| `citadelMoth` | **월광 나방** | caster · spread(광역 살포) | 101 | 40,800 | 2,610 | 765 | 76 | 9,310 | 7,600 | `foe-moon-moth` | `foe-glacier-bat` · `0xb9c4ff` · scale 0.78 | **앵커: 넓게 편 두 날개(초승달 무늬) + 깃털 더듬이 + 꼬리 달가루 발광 입자.** 거미(다리 8)·박쥐(작은 날개)와 다른 넓은 나방 날개 실루엣 | 3행동마다 아군 전체(주인공·동료)에 「달가루」 도트 1중첩(최대 2, 중첩당 최대 HP 1.5%/턴, 방어 무시). **카운터**: 정화의 물약으로 해제, 광역기·집중으로 먼저 처치(HP 40,800으로 낮음) | giant pale luna moth with broad crescent-marked wings, feathery antennae, glowing moon-dust trail, soft silver-lavender fuzzy body |
| `citadelTortoise` | **성채 달거북** | warden · bulwark(결계) | 102 | 57,600 | 2,320 | 1,215 | 46 | 10,290 | 8,400 | `foe-moon-tortoise` | `foe-slime-b` · `0xc9d4ff` · scale 0.98 | **앵커: 초승달 모양 거대 등껍질 + 짧은 네 다리 + 길게 뺀 목.** 등껍질 금 간 틈에서 월광 빛 — 석상·기사와 달리 수평으로 낮은 몸 | 3행동마다 무리 전체에 최대 HP 7% 보호막(2행동). 반사 없음. **카운터**: 광역기로 보호막을 함께 깎기, 반사가 없으니 브루저·딜러로 밀어붙이기 | ancient silver tortoise guardian with a huge crescent-moon shaped shell, moonlit cracks, stubby stone legs, calm glowing eyes |

**캡(120) 도달 시 수치** (`d = 120 − 기본Lv`): `citadelStag` d=17 → HP 115,632 · ATK 3,700 · DEF 1,512 / `citadelMoth` d=19 → HP 95,064 · ATK 4,346 · DEF 1,346 / `citadelTortoise` d=18 → HP 130,176 · ATK 3,782 · DEF 2,090.
**구현 필드 메모**: `citadelStag { archetype:'commander', summonId:'citadelHound' }` · `citadelMoth { archetype:'caster', variant:{ dotPct:0.015, dotMaxStacks:2, dotEveryNth:3, dotAll:true, dotTag:'달가루' } }` · `citadelTortoise { archetype:'warden', variant:{ wardAllPct:0.07, wardEveryNth:3, thornsPct:0 } }`.

### 5.2 별바다 해구 `trench` (Lv.120–140) — 기존 5 + **신규 2** = 7종

테마: 성채 아래 꺼진 별이 가라앉은 발광 해구. 팔레트 `#1d5c6e` / `#7af0e0` + `#ff6fb0`. 기존 5종이 5개 아키타입을 모두 가짐 → **변형 2종**(bruiser · commander).

| id | 이름 | 아키타입 | 기본 Lv | HP | ATK | DEF | SPD | EXP | 골드 | 신규 sprite 키 | 임시 fallbackSprite(+tint) | 실루엣·특징 | 기믹·카운터 | 영문 이미지 생성 프롬프트 |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|---|
| `trenchRay` | **성해 가오리** | bruiser · flurry(연격 파쇄) | 121 | 80,500 | 4,400 | 1,495 | 56 | 15,750 | 14,700 | `foe-trench-ray` | `foe-plant-b` · `0x5fe0d0` · scale 0.94 | **앵커: 가로로 넓게 펼친 가오리 날개(마름모) + 가시 달린 긴 꼬리 채찍.** 날개 가장자리 별가루 발광, 낮게 활공하는 몸 — 산호 괴수(게)·해파리(우산)·갑각기사(직립)와 실루엣 다름 | 2행동마다 대상 방어 −8%, 2행동간, 최대 3중첩(−24%). **카운터**: 수호자 탱킹·보호막, 중첩 쌓이기 전에 폭딜, 회복 스킬 타이밍 | giant manta ray with glowing starfield wings spread wide, long whip tail with a glowing stinger, lantern spots along the wing edges |
| `trenchSiren` | **별바다 세이렌** | commander · swarm(강화 소환) | 122 | 77,000 | 3,200 | 1,300 | 64 | 15,750 | 14,700 | `foe-trench-siren` | `foe-shadow-mage` · `0x7fd8ff` · scale 0.86 | **앵커: 물고기 꼬리 + 길게 흐르는 발광 머리카락 + 산호 화환.** 지느러미 귀, 노래하는 자세 — 해구 인도자(등불 로브)와 달리 물고기 하반신 | 오라 없음. **2행동마다** `trenchHunter` 1마리 소환(최대 2, HP 60%·ATK 80%). **카운터**: 세이렌 최우선 집중 처치(소환 전에), 광역기로 추적자 정리 | deep-sea siren with long flowing bioluminescent hair, iridescent fish tail, fin ears, a wreath of glowing coral, singing |

**캡(140) 도달 시 수치**: `trenchRay` d=19 → HP 187,565 · ATK 7,326 · DEF 2,631 / `trenchSiren` d=18 → HP 174,020 · ATK 5,216 · DEF 2,236.
**구현 필드 메모**: `trenchRay { archetype:'bruiser', variant:{ defBreakPct:0.08, defBreakTurns:2, defBreakMaxStacks:3, defBreakEveryNth:2 } }` · `trenchSiren { archetype:'commander', summonId:'trenchHunter', variant:{ noAura:true, summonEveryNth:2, summonHpPct:0.60, summonAtkPct:0.80 } }`.

### 5.3 용암 대장간 `forge` (Lv.140–160) — 기존 5 + **신규 2** = 7종

테마: 화산 대장간, 쇳물 강·룬 모루·검은 암벽과 주황 쇳불. 팔레트 `#7a2a1a` / `#ffb347` + `#ff5a2a`. 기존 5종이 5개 아키타입을 모두 가짐 → **변형 2종**(bruiser · warden).

| id | 이름 | 아키타입 | 기본 Lv | HP | ATK | DEF | SPD | EXP | 골드 | 신규 sprite 키 | 임시 fallbackSprite(+tint) | 실루엣·특징 | 기믹·카운터 | 영문 이미지 생성 프롬프트 |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|---|
| `forgeBoar` | **쇳니 멧돼지** | bruiser · crush(중갑 파괴) | 142 | 120,750 | 5,940 | 2,128 | 56 | 23,100 | 25,200 | `foe-molten-boar` | `foe-canyon-ibex` · `0xff7a3a` · scale 0.92 | **앵커: 위로 솟은 쇠엄니 두 개 + 등 위 연기 갈기.** 검붉은 숯 가죽 틈에서 용암 빛, 낮게 돌진하는 몸 — 불똥 도둑(도깨비)·감독관(거구)·골렘(역삼각)과 실루엣 다름 | **4행동마다** 대상 방어 −18%, 3행동간, 최대 2중첩(−36%). **카운터**: 파쇄 전에 처치, 수호자 보호막·회복 스킬 타이밍, 도트로 방어 무시 압박 | burly molten boar with glowing iron tusks, charcoal hide cracked with lava light, smoky mane, low charging stance |
| `forgeToad` | **쇳가죽 두꺼비** | warden · spiked(가시 철갑) | 143 | 126,000 | 4,320 | 2,498 | 46 | 23,100 | 25,200 | `foe-molten-toad` | `foe-slime-b` · `0xffc070` · scale 0.88 | **앵커: 낮고 넓은 두꺼비 몸 + 등에 박힌 모루 모양 철판.** 입가 용광로 주황 숨결, 등 배기구 연기 — 모루 수호기(직립)·쇳물 골렘(역삼각)과 다름 | 보호막 없음(아군). 피격 피해 **18% 반사**(상한 공격자 최대 HP 5%, 도트 면제). 3행동마다 **자신에게만** 최대 HP 10% 보호막(2행동). **카운터**: 도트·스킬 위주(반사 면제·상한), 아군에 보호막이 없으니 주변 몹부터 정리 | huge squat furnace toad with iron-plate skin, anvil-shaped iron plate on its back, glowing molten vents, wide mouth, short powerful legs |

**캡(160) 도달 시 수치**: `forgeBoar` d=18 → HP 272,895 · ATK 9,682 · DEF 3,660 / `forgeToad` d=17 → HP 275,940 · ATK 6,890 · DEF 4,197.
**구현 필드 메모**: `forgeBoar { archetype:'bruiser', variant:{ defBreakPct:0.18, defBreakTurns:3, defBreakMaxStacks:2, defBreakEveryNth:4 } }` · `forgeToad { archetype:'warden', variant:{ thornsPct:0.18, thornsCapPct:0.05, selfShieldPct:0.10, selfShieldEveryNth:3 } }`.

### 5.4 폭풍 유적 `storm` (Lv.160–180) — 기존 5 + **신규 3** = 8종

테마: 하늘에 떠 있던 룬 관측소의 폭풍 속 잔해, 부유 섬·번개 사슬. 팔레트 `#3a3f7a` / `#fff3a8` + `#8fd0ff`. 기존 5종이 5개 아키타입을 모두 가짐 → **변형 3종**(commander · assassin · caster).

| id | 이름 | 아키타입 | 기본 Lv | HP | ATK | DEF | SPD | EXP | 골드 | 신규 sprite 키 | 임시 fallbackSprite(+tint) | 실루엣·특징 | 기믹·카운터 | 영문 이미지 생성 프롬프트 |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|---|
| `stormElephant` | **뇌운 코끼리** | commander · warcry(전장 지휘) | 162 | 165,000 | 5,760 | 2,600 | 64 | 34,125 | 42,000 | `foe-storm-elephant` | `boss-golem-b` · `0xd8d0ff` · scale 1.00 | **앵커: 위로 든 긴 코 + 번개 상아 + 거대한 부채 귀.** 몸이 구름 덩어리, 등 위로 번개 아크 — 풍압 거상(회오리 하반신)·폭풍 매(날개)와 다름 | 소환 없음. 무리 전체 공격 **+20%**·속도 **+12%**. **카운터**: 코끼리를 가장 먼저 집중 처치(+15%) — 오라가 사라지면 무리 화력이 급감 | storm cloud elephant with billowing thundercloud body, lightning-bolt tusks, huge fan ears with sparking rims, trunk raised |
| `stormWasp` | **번개 말벌** | assassin · relentless(연속 기습) | 162 | 117,000 | 9,000 | 2,132 | 108 | 32,500 | 40,000 | `foe-storm-wasp` | `foe-shroom-b` · `0xffe86b` · scale 0.72 | **앵커: 가느다란 잘록한 허리 + 긴 침 + 4장 날개.** 번개 무늬 복부, 번쩍이는 더듬이 — 폭풍 매(깃털 날개)·번개 정령(구름 몸)과 다름 | 첫 기습 없음. 기본 공격 25% 회피. **3행동마다** 「독침」 방어 20% 무시 피해 + 감전 도트 1중첩(최대 2, 2.5%/스택). **카운터**: 스킬 우선(회피 무시), 정화의 물약 | giant electric wasp with a thin striped waist, four translucent lightning-veined wings, long arcing stinger, crackling antennae |
| `stormCentipede` | **뇌전 지네** | caster · spread(광역 살포) | 163 | 127,500 | 6,480 | 2,210 | 76 | 30,875 | 38,000 | `foe-storm-centipede` | `foe-abyss-leech` · `0x8fd0ff` · scale 0.96 | **앵커: 앞몸을 곧게 세운 긴 마디 몸통 + 수십 개의 다리 + 두 개의 긴 더듬이.** 마디 사이로 번개가 탄다 — 심연 거머리(짧은 원통·다리 없음)와 다름 | 3행동마다 아군 전체에 감전 도트 1중첩(최대 2, 중첩당 최대 HP 1.5%/턴, 방어 무시). 2중첩 시 ATB 게이지 −10%. **카운터**: 정화의 물약, 광역기로 먼저 처치 | giant thunder centipede with segmented lightning-cracked shell, dozens of legs, two long antennae, raised front body with sparking mandibles |

**캡(180) 도달 시 수치**: `stormElephant` d=18 → HP 372,900 · ATK 9,389 · DEF 4,472 / `stormWasp` d=18 → HP 264,420 · ATK 14,670 · DEF 3,667 / `stormCentipede` d=17 → HP 279,225 · ATK 10,336 · DEF 3,713.
**구현 필드 메모**: `stormElephant { archetype:'commander', variant:{ auraAtkMult:1.20, auraSpdMult:0.12, noSummon:true } }` · `stormWasp { archetype:'assassin', variant:{ noFirstStrike:true, backstabEveryNth:3, backstabIgnoreDefPct:0.20, backstabDot:true, dotTag:'감전' } }` · `stormCentipede { archetype:'caster', variant:{ dotPct:0.015, dotMaxStacks:2, dotEveryNth:3, dotAll:true, dotTag:'감전' } }`.

### 5.5 태초의 신전 `temple` (Lv.180–200) — 기존 5 + **신규 3** = 8종 (+보스 1 + 엔드게임 2)

테마: 세계의 첫 룬이 새겨진 흰 대리석 신전, 황금 룬 회랑·별의 기둥·최초의 룬 등대. 팔레트 `#8a8f9e` / `#ffe9a8` + `#f3f0e6`. 기존 5종이 5개 아키타입을 모두 가짐 → **변형 3종**(assassin · caster · commander).

| id | 이름 | 아키타입 | 기본 Lv | HP | ATK | DEF | SPD | EXP | 골드 | 신규 sprite 키 | 임시 fallbackSprite(+tint) | 실루엣·특징 | 기믹·카운터 | 영문 이미지 생성 프롬프트 |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|---|
| `templeSerpent` | **태초의 룬 뱀** | assassin · relentless(연속 기습) | 181 | 156,000 | 11,875 | 2,952 | 108 | 48,000 | 65,000 | `foe-rune-serpent` | `foe-plant-b` · `0xd8c9ff` · scale 0.96 | **앵커: S자로 들린 머리 + 룬 무늬 후드 + 똬리 몸.** 황금 룬이 비늘을 따라 흐르고 혀가 빛줄기 — 사냥개·기사·석상과 실루엣 다름 | 첫 기습 없음. 기본 공격 25% 회피. **3행동마다** 「룬 독니」 방어 20% 무시 + 봉인 도트 1중첩(최대 2, 2.5%/스택). **카운터**: 스킬 우선(회피 무시), 정화의 물약 | coiled ivory rune serpent with golden glowing runes along its scales, rune-crested hood, tongue of light, raised head |
| `templeSphinx` | **태초의 스핑크스** | caster · spread(광역 살포) | 183 | 170,000 | 8,550 | 3,060 | 76 | 45,600 | 61,750 | `foe-prime-sphinx` | `foe-sky-griffin` · `0xffe9a8` · scale 0.96 | **앵커: 앉은 사자 몸 + 사람 얼굴 + 높게 선 조각 날개 + 룬 왕관.** 흰 대리석 질감, 가슴 룬 발광 — 천공 그리핀(비상 자세)과 앉은 자세로 구분 | 3행동마다 아군 전체에 「룬 수수께끼」 저주 도트 1중첩(최대 2, 중첩당 최대 HP 1.5%/턴, 방어 무시). **카운터**: 정화의 물약, 광역기·집중 처치 | seated white marble sphinx with a lion body, calm human face, golden rune crown, raised sculpted wings, glowing rune on chest |
| `templeCherub` | **황금 케루빔** | commander · swarm(강화 소환) | 183 | 220,000 | 7,600 | 3,600 | 64 | 50,400 | 68,250 | `foe-golden-cherub` | `foe-star-priest` · `0xfff7e0` · scale 0.80 | **앵커: 떠 있는 작은 천사상 + 여섯 날개 + 긴 황금 트럼펫 + 고리 후광.** 통통한 아기 얼굴, 대리석-황금 혼합 — 별의 사제(로브·향로)·맹세 기사(대검·망토)와 다름 | 오라 없음. **2행동마다** `templeHound` 1마리 소환(최대 2, HP 60%·ATK 80%). **카운터**: 케루빔 최우선 집중 처치 — 사냥개가 늘어나기 전에 | small floating golden cherub statue with six wings, ring halo, chubby cheeks, blowing a long golden trumpet |

**캡(200) 도달 시 수치**: `templeSerpent` d=19 → HP 363,480 · ATK 19,772 · DEF 5,196 / `templeSphinx` d=17 → HP 372,300 · ATK 13,637 · DEF 5,141 / `templeCherub` d=17 → HP 481,800 · ATK 12,122 · DEF 6,048.
**구현 필드 메모**: `templeSerpent { archetype:'assassin', variant:{ noFirstStrike:true, backstabEveryNth:3, backstabIgnoreDefPct:0.20, backstabDot:true, dotTag:'봉인' } }` · `templeSphinx { archetype:'caster', variant:{ dotPct:0.015, dotMaxStacks:2, dotEveryNth:3, dotAll:true, dotTag:'저주' } }` · `templeCherub { archetype:'commander', summonId:'templeHound', variant:{ noAura:true, summonEveryNth:2, summonHpPct:0.60, summonAtkPct:0.80 } }`.

### 5.6 신규 13종 요약 (한 줄씩)

| # | id | 이름 | 지역 | 아키타입 · 변형 | Lv | sprite 키 | 이번에 채우는 자리 |
|---|---|---|---|---:|---|---|---|
| 1 | `citadelStag` | 달뿔 지휘관 | 달빛 성채 | commander · 표준 | 103 | `foe-crescent-stag` | **빈 아키타입(commander)** |
| 2 | `citadelMoth` | 월광 나방 | 달빛 성채 | caster · spread | 101 | `foe-moon-moth` | 광역 도트 변형 |
| 3 | `citadelTortoise` | 성채 달거북 | 달빛 성채 | warden · bulwark | 102 | `foe-moon-tortoise` | 전체 보호막 변형 |
| 4 | `trenchRay` | 성해 가오리 | 별바다 해구 | bruiser · flurry | 121 | `foe-trench-ray` | 신속 방어 파쇄 변형 |
| 5 | `trenchSiren` | 별바다 세이렌 | 별바다 해구 | commander · swarm | 122 | `foe-trench-siren` | 강화 소환 변형 |
| 6 | `forgeBoar` | 쇳니 멧돼지 | 용암 대장간 | bruiser · crush | 142 | `foe-molten-boar` | 중갑 파괴 변형 |
| 7 | `forgeToad` | 쇳가죽 두꺼비 | 용암 대장간 | warden · spiked | 143 | `foe-molten-toad` | 반사 철갑 변형 |
| 8 | `stormElephant` | 뇌운 코끼리 | 폭풍 유적 | commander · warcry | 162 | `foe-storm-elephant` | 오라 강화 변형 |
| 9 | `stormWasp` | 번개 말벌 | 폭풍 유적 | assassin · relentless | 162 | `foe-storm-wasp` | 연속 기습 변형 |
| 10 | `stormCentipede` | 뇌전 지네 | 폭풍 유적 | caster · spread | 163 | `foe-storm-centipede` | 광역 감전 변형 |
| 11 | `templeSerpent` | 태초의 룬 뱀 | 태초의 신전 | assassin · relentless | 181 | `foe-rune-serpent` | 연속 기습 변형 |
| 12 | `templeSphinx` | 태초의 스핑크스 | 태초의 신전 | caster · spread | 183 | `foe-prime-sphinx` | 광역 저주 변형 |
| 13 | `templeCherub` | 황금 케루빔 | 태초의 신전 | commander · swarm | 183 | `foe-golden-cherub` | 강화 소환 변형 |

- **기존과 겹침 0 검증**: 신규 13개 `id`는 `MONSTERS` 기존 83개 키(그중 24+7 신규 지역 키 포함)와 문자열 겹침 없음. 신규 13개 sprite 키는 `origin/develop c7694a94`의 83종 sprite 73개 고유 키 + 로스터 문서의 미적용 Batch1 키 11개(`foe-moon-hound`·`foe-citadel-knight`·`foe-silver-statue`·`foe-moon-weaver`·`boss-lunar-sovereign`·`foe-coral-behemoth`·`foe-star-jellyfish`·`foe-crab-knight`·`foe-star-hunter`·`foe-trench-guide`·`boss-trench-nahar`)와 겹침 없음. (예: `foe-moon-moth`·`foe-moon-tortoise`는 `foe-moon-hound`·`foe-moon-weaver`와 접두만 같은 별개 키다.)
- **종족·실루엣 겹침 0**: 사슴·나방·거북·가오리·세이렌·멧돼지·두꺼비·코끼리·말벌·지네·뱀·스핑크스·케루빔은 기존 83종(및 Batch1 미적용 11종)에 없는 종족이다. 비슷한 계열과의 차이는 §5 각 표의 "실루엣·특징" 앵커 문장에 적었다(사슴↔협곡 뿔양, 나방↔박쥐/거미, 가오리↔산호 게, 세이렌↔해구 인도자, 멧돼지↔불똥 도둑, 두꺼비↔모루 수호기, 코끼리↔풍압 거상, 말벌↔폭풍 매, 지네↔심연 거머리, 뱀↔유령 사냥개, 스핑크스↔천공 그리핀, 케루빔↔별의 사제).

---

## 6. 아트 규격 · 프롬프트 접미사 (MONSTER_ROSTER §4와 동일)

### 6.1 규격 요약
- **해상도**: 긴 변 **420px**(짧은 변 비율 유지), alpha bbox가 캔버스에 꽉 차게 **여백 0~4px**.
- **배경**: 완전 투명(RGBA, 코너 알파 0), 흰 테두리·배경 조각 금지. **포맷**: 투명 WebP(q≈90) → `assets/<신규 sprite 키>.webp`(Muse 워크스페이스 레포 루트 `assets/`, `phase1/src/main.ts`에서 `../../assets/<key>.webp?url`).
- **방향**: **우향 3/4 정면** 고정(엔진은 적 스프라이트를 좌우 반전하지 않음). 좌우 대칭형 몬스터(거북·두꺼비 등)만 정면 허용. **광원**: 좌상단 고정, 그림자 굽지 않음.
- **앵커**: 발밑 중앙(`setOrigin(0.5,1)`). **표시 크기**: 엔진 고정 — 전투 일반 64px / 정예 76px / 보스 118px, 필드 POI 높이는 `Math.round(88 × scale)`(§5의 scale 제안: 0.72~1.00). 이름표·ATB 원형 아이콘(64px 이하)에서도 읽혀야 한다(로스터 §4.5).
- **등급**: 13종 모두 **일반** — 새 스프라이트 키 1개씩, 돌출부 최소 2개, 실루엣 IoU < 0.60. **정예는 새 아트를 만들지 않는다**(기존 정예 배치·접두사 그대로 — §7.5).
- **팔레트**: 지역 지배색 60% + 보조 25% + 발광 포인트 15% 이내(지역 팔레트는 §5 제목 줄과 로스터 §4.3).

### 6.2 공통 프롬프트 접미사 (로스터 §4.2 그대로)
```text
STYLE = hand-painted fantasy game art, stylized 2.5D quarter-view, anime-inspired SD chibi proportions (2.5-3 heads), soft ambient light from upper left, vibrant but balanced colors, clean thin brown outlines, storybook illustration, polished commercial mobile RPG quality, single creature, full body, 3/4 front view facing right, transparent background, no text, no logo, no watermark
NEGATIVE = pixel art, flat vector, emoji, geometric placeholder, thick black outline, multiple characters, background scenery, ground shadow, cropped limbs, text, logo, watermark
```
- 최종 프롬프트 = §5 표의 피사체 묘사 + `, ` + `STYLE`. 신규 13종은 일반 등급이므로 `BOSS` 접미사 없음.

### 6.3 생성·후처리·등록 절차 (r122 `SPRITE_FALLBACK` 패턴과 일치)
1. 생성 → 배경 제거(투명) → alpha bbox 크롭(여백 0~4px) → 긴 변 420px 리사이즈 → WebP(q≈90, alpha 유지) → `assets/<key>.webp`.
2. `main.ts`: ⑴ `import <Camel> from '../../assets/<key>.webp?url';` 추가 ⑵ `preload()`의 `imgs` 맵에 `'<key>': <Camel>` 추가 ⑶ `CHAR_KEYS`에 `'<key>'` 추가 ⑷ `buildAtbIcons`의 키→URL 맵(L4378, `mkUnit('atb-foe-…', ({…})[f.def.sprite] ?? foeSlime, …)`)에 추가(누락 시 ATB 아이콘이 `foeSlime`로 대체됨).
3. `data.ts`: 해당 몬스터의 `sprite`를 신규 키로 바꾸고 **`tint` 삭제**(로스터 §2.7 — 고유 색에 tint가 다시 곱해지면 어두워진다).
4. **아트 파일이 아직 없을 때(안전 구현)**: `data.ts`의 `sprite`를 신규 키로 두고 `main.ts`의 `SPRITE_FALLBACK`(r122, L486)에 `'<신규 키>': '<fallback 키>'`를 추가 + 필요하면 해당 몬스터에 임시 `tint`(표의 tint 값)를 함께 둔다. `resolveSpriteKey()`가 없는 텍스처를 fallback으로 내려 깨짐 0. **아트가 들어오면 tint 삭제.** (또는 아트 전까지는 `sprite`를 fallback 키로 두고 `tint`만 주는 방식도 동작하나, r122는 신규 키+`SPRITE_FALLBACK` 방식을 쓰므로 그쪽으로 통일 권장.)
5. `addPoi`는 r122부터 `monsterId`가 있으면 `MONSTERS[monsterId].sprite`로 덮어쓰므로 POI 쪽 키 나열은 수정 불필요(§7).
6. 빌드(`vite build`)·단위 테스트 → 필드 POI·전투(64px)·ATB 원형 아이콘·지역 지도에서 확인 → 스크린샷 증거.

### 6.4 시드 대역 제안
- 로스터 §4.6의 Batch 시드 규약(10000/20000/30000/40000/49000 대역)을 이어 **Batch 5 = `50000` 대역** 사용 권장. 이번 13종: `citadelStag 50000` → `citadelMoth 50001` → `citadelTortoise 50002` → `trenchRay 50003` → `trenchSiren 50004` → `forgeBoar 50005` → `forgeToad 50006` → `stormElephant 50007` → `stormWasp 50008` → `stormCentipede 50009` → `templeSerpent 50010` → `templeSphinx 50011` → `templeCherub 50012`.

---

## 7. POI 배치 · `typeSpawns`/`extraSpawns` 연결 가이드

### 7.1 현행 코드 실측 (r122 `main.ts` L1156~1194, `spots`는 L1172)
```ts
const normals = Object.values(MONSTERS).filter(m => m.regionId === region.id && m.id !== region.bossId
  && !['raidAstel', 'towerMirror'].includes(m.id));
const spots: Array<[number, number]> = [[430, 540], [1080, 620], [650, 880], [900, 760], [300, 700]];
normals.forEach((m, i) => {
  const [x, dy] = spots[i % spots.length];
  this.addPoi('monster', x, y0 + dy, m.sprite, Math.round(88 * (m.scale ?? 1)), m.name, m.id, 2);
});
```
- **문제**: 7~8종이 되면 index 5가 `spots[0]`(430,540), 6이 `spots[1]`(1080,620), 7이 `spots[2]`(650,880)과 **정확히 같은 좌표에 POI가 2개씩 생긴다**(라벨·스프라이트 겹침, 조우 우선순위 모호). → **확장 필수**.
- 좌표 규칙: 전부 `y0` 상대 오프셋. 지역별 `y0` — 달빛 성채 10530 / 별바다 해구 11700 / 용암 대장간 12870 / 폭풍 유적 14040 / 태초의 신전 15210.

### 7.2 `spots` 8개 확장 (권장안)
기존 5개 뒤에 **3개 스팟**을 추가하고 `% spots.length` 순환을 제거한다.
```ts
const spots: Array<[number, number]> = [[430, 540], [1080, 620], [650, 880], [900, 760], [300, 700],
  [1300, 680], [1020, 960], [460, 1020]];
normals.forEach((m, i) => {
  const [x, dy] = spots[i] ?? spots[spots.length - 1];   // 8종 초과 시 마지막 스팟(또는 assert)
  this.addPoi('monster', x, y0 + dy, m.sprite, Math.round(88 * (m.scale ?? 1)), m.name, m.id, 2);
});
```
- **좌표 검산**(기존 고정 POI·장식·기존 몬스터·정예·보스 전량 대비 최소 거리): 3개 신규 스팟의 최근접 개체 거리 **208.8px**(S5 ↔ 비석 event 1240,880)·**233.2px**(S6 ↔ S3 900,760)·**215.4px**(S7 ↔ deco3 260,940). 신규 스팟 서로의 최소 거리 **208.8px** — 조우 반경 98px의 2배 이상이라 두 몹이 동시에 반응하지 않는다. (기존 5스팟 상호 최소 206px, 기존 5스팟↔비몹 POI는 50~490px로 설계돼 있음 — 신규 3스팟은 기존보다 더 넉넉하다.)
- **스팟 좌표표** (dy는 `y0 + dy`, 괄호는 절대 y):

| 스팟 | dx | dy | 달빛 성채 | 별바다 해구 | 용암 대장간 | 폭풍 유적 | 태초의 신전 |
|---|---:|---:|---:|---:|---:|---:|---:|
| S0 | 430 | 540 | 11070 | 12240 | 13410 | 14580 | 15750 |
| S1 | 1080 | 620 | 11150 | 12320 | 13490 | 14660 | 15830 |
| S2 | 650 | 880 | 11410 | 12580 | 13750 | 14920 | 16090 |
| S3 | 900 | 760 | 11290 | 12460 | 13630 | 14800 | 15970 |
| S4 | 300 | 700 | 11230 | 12400 | 13570 | 14740 | 15910 |
| **S5(신규)** | **1300** | **680** | 11210 | 12380 | 13550 | 14720 | 15890 |
| **S6(신규)** | **1020** | **960** | 11490 | 12660 | 13830 | 15000 | 16170 |
| **S7(신규)** | **460** | **1020** | 11550 | 12720 | 13890 | 15060 | 16230 |
- 신규 스팟 위치: S5는 우측(비석 1240,880·기존 몹1 1080,620·정예 1280,440 사이 공간), S6은 하단 중앙(보스 780,950·포탈 1240,1070·기존 몹3 900,760 사이), S7은 하단 좌측(상자 250,1080·채집 330,740·기존 몹2 650,880 사이) — 기존 장식 `obj-rock(260,940)`·`obj-bush(620,700)`·`obj-rock(190,300)` 등과 209px 이상 이격.
- `spots`를 8개로 늘리면 citadel/trench/forge(7종)는 S0~S6까지만 사용, storm/temple(8종)은 S0~S7 전부 사용. **남는 스팟은 자동으로 비어 있다**(별도 분기 불필요).

### 7.3 지역별 스팟 → 몬스터 매핑 (선언 순서에 의해 결정)
`Object.values(MONSTERS)` 순서 = 객체 선언 순서이므로, 신규 13개를 **기존 해당 지역 일반 몬스터들의 뒤에** 추가하면 아래 매핑이 그대로 성립한다. **권장 배치**: `MONSTERS` 닫는 `};` 직전에 한 블록으로 아래 순서대로 13행 추가(주석 `// R9–R13 expansion +13 (MONSTER_EXPANSION_R9_R13_20261227)`).

**달빛 성채 (7종, S7 미사용)**

| 스팟 | 좌표(x, y) | 몬스터 id | 이름 | 비고 |
|---|---|---|---|---:|
| S0 | 430, 11070 | `citadelHound` | 달그림자 사냥개 | 기존 |
| S1 | 1080, 11150 | `citadelKnight` | 성채 망령 기사 | 기존 |
| S2 | 650, 11410 | `citadelStatue` | 은빛 석상병 | 기존 |
| S3 | 900, 11290 | `citadelWeaver` | 달거미 직조자 | 기존 |
| S4 | 300, 11230 | **`citadelStag`** | 달뿔 지휘관 | 신규 1 |
| S5 | 1300, 11210 | **`citadelMoth`** | 월광 나방 | 신규 2 |
| S6 | 1020, 11490 | **`citadelTortoise`** | 성채 달거북 | 신규 3 |

**별바다 해구 (7종, S7 미사용)**

| 스팟 | 좌표(x, y) | 몬스터 id | 이름 | 비고 |
|---|---|---|---|---:|
| S0 | 430, 12240 | `trenchCoral` | 산호 괴수 | 기존 |
| S1 | 1080, 12320 | `trenchJelly` | 성해 해파리 | 기존 |
| S2 | 650, 12580 | `trenchCrab` | 심해 갑각기사 | 기존 |
| S3 | 900, 12460 | `trenchHunter` | 별바다 추적자 | 기존 |
| S4 | 300, 12400 | `trenchGuide` | 해구 인도자 | 기존 |
| S5 | 1300, 12380 | **`trenchRay`** | 성해 가오리 | 신규 1 |
| S6 | 1020, 12660 | **`trenchSiren`** | 별바다 세이렌 | 신규 2 |

**용암 대장간 (7종, S7 미사용)**

| 스팟 | 좌표(x, y) | 몬스터 id | 이름 | 비고 |
|---|---|---|---|---:|
| S0 | 430, 13410 | `forgeEmber` | 화염 정령 | 기존 |
| S1 | 1080, 13490 | `forgeGolem` | 쇳물 골렘 | 기존 |
| S2 | 650, 13750 | `forgeAnvil` | 모루 수호기 | 기존 |
| S3 | 900, 13630 | `forgeImp` | 불똥 도둑 | 기존 |
| S4 | 300, 13570 | `forgeOverseer` | 대장간 감독관 | 기존 |
| S5 | 1300, 13550 | **`forgeBoar`** | 쇳니 멧돼지 | 신규 1 |
| S6 | 1020, 13830 | **`forgeToad`** | 쇳가죽 두꺼비 | 신규 2 |

**폭풍 유적 (8종, S0~S7 전부 사용)**

| 스팟 | 좌표(x, y) | 몬스터 id | 이름 | 비고 |
|---|---|---|---|---:|
| S0 | 430, 14580 | `stormSpark` | 번개 정령 | 기존 |
| S1 | 1080, 14660 | `stormStatue` | 피뢰 석상 | 기존 |
| S2 | 650, 14920 | `stormFalcon` | 폭풍 매 | 기존 |
| S3 | 900, 14800 | `stormGiant` | 풍압 거상 | 기존 |
| S4 | 300, 14740 | `stormDrummer` | 천둥 북장이 | 기존 |
| S5 | 1300, 14720 | **`stormElephant`** | 뇌운 코끼리 | 신규 1 |
| S6 | 1020, 15000 | **`stormWasp`** | 번개 말벌 | 신규 2 |
| S7 | 460, 15060 | **`stormCentipede`** | 뇌전 지네 | 신규 3 |

**태초의 신전 (8종, S0~S7 전부 사용)**

| 스팟 | 좌표(x, y) | 몬스터 id | 이름 | 비고 |
|---|---|---|---|---:|
| S0 | 430, 15750 | `templeEye` | 심판의 눈 | 기존 |
| S1 | 1080, 15830 | `templeHound` | 태초의 사냥개 | 기존 |
| S2 | 650, 16090 | `templeStatue` | 룬 수호 석상 | 기존 |
| S3 | 900, 15970 | `templeKnight` | 태초의 맹세 기사 | 기존 |
| S4 | 300, 15910 | `templePriest` | 별의 사제 | 기존 |
| S5 | 1300, 15890 | **`templeSerpent`** | 태초의 룬 뱀 | 신규 1 |
| S6 | 1020, 16170 | **`templeSphinx`** | 태초의 스핑크스 | 신규 2 |
| S7 | 460, 16230 | **`templeCherub`** | 황금 케루빔 | 신규 3 |

- **등장 수 `count: 2`** 는 루프가 이미 넘기고 있으므로 그대로(같은 종 2마리 조우). 각 몬스터 1개 POI로 전 지역 합계 **일반 POI 37개**(기존 24 + 신규 13).

### 7.4 대안: 명시적 스폰 표를 쓰는 경우
루프를 쓰지 않고 명시 배열로 가는 구현이면 R9~R13에는 `typeSpawns`/`extraSpawns`(절대 y 좌표 배열)에 행을 추가하지 말고 **신규 배열 `R9_R13_SPOTS: Array<[number, number, string]>`**(x, y, monsterId)로 §7.3의 37행을 그대로 옮긴다. `spriteKey`는 `MONSTERS[mid].sprite`로 채운다(`addPoi`가 자동 덮어쓰기도 함).
- 어느 방식이든 **한 몬스터 = 한 POI = 한 좌표**여야 하며, 같은 좌표 중복 금지(§8.2 검증 7).
- **`typeSpawns`/`extraSpawns`는 1~8지역 전용 레거시 배열이다**(`main.ts` L1192~1216, 절대 y 좌표 1750~10420). R9~R13에는 행을 추가하지 않는다 — 신규 5지역은 `MONSTERS` 기반 생성 루프가 담당한다.

### 7.5 정예·보스·NPC·상자·이벤트·채집·여신상·포탈 (변경 없음)
- 정예 1개/지역(`eliteSpec`: citadel `citadelKnight`+ironhide, trench `trenchGuide`+summoner, forge `forgeGolem`+frenzy, storm `stormDrummer`+warded, temple `templeKnight`+regen+ironhide)은 **그대로 유지** — 신규 13종에는 정예 전용 아트·전용 정예 배치를 만들지 않는다(로스터 §4.4).
- 보스(`citadelBoss`/`trenchBoss`/`forgeBoss`/`stormBoss`/`templeBoss`)와 엔드게임(`raidAstel`/`towerMirror`)의 위치·페이즈·소환 id도 그대로. 보스 페이즈가 소환하는 id(`citadelKnight`, `trenchJelly`, `templeStatue`, `templeEye`, `templeHound`)는 모두 기존 몬스터라 영향 없음.
- NPC(560, y0+280)·상자(250, y1−90)·비석(1240, y1−290)·채집(330, y0+740)·여신상(1000, y0+280)·보스(780, y1−220)·정예(1280, y0+440)·포탈(region.portal)·신전 제단(780, y0+430)은 변경 없음.
- `REGION_DROPS`는 지역 단위라 몬스터별 드롭 추가·수정 없음(신규 13종도 같은 지역 드롭 풀을 쓴다).

---

## 8. 구현 순서 · 검증 체크리스트

### 8.1 구현 순서 (Muse, Phase 8 승인 후 · develop)
1. `phase1/src/data.ts`: `MONSTERS` 끝에 신규 13항목 추가(§7.3 순서 그대로) — `id, name, sprite, hp, atk, def, spd, exp, gold, scale, level, regionId, archetype`(+ `summonId`/`variant`/임시 `tint`). 기존 83항목은 손대지 않는다.
2. `phase1/src/domain.ts`(선택): 변형 매개변수 훅(`variant` 필드)과 그 배수 해석. 필드 없는 몬스터는 기존 동작 그대로.
3. `phase1/src/main.ts`: ⑴ `spots` 8개 확장(§7.2) ⑵ `foeAct` 등 아키타입 훅이 `variant`를 읽도록 매개변수화(없으면 현행 상수) ⑶ 아트 추가 시 `import`·`imgs`·`CHAR_KEYS`·`buildAtbIcons`·`SPRITE_FALLBACK`(아트 전).
4. `phase1/src/endgame.test.ts`: 지역별 일반 수 기대값 4/5/5/5/5 → **7/7/7/8/8**로 갱신 + 신규 13종 수치 고정 테스트 추가.
5. 단위 테스트 → QA 스크립트(필드·전투·ATB 아이콘 스크린샷) → PROGRESS/BACKLOG/QA 갱신은 AGENTS.md 절차대로.

### 8.2 검증 체크리스트 (구현 시)

| # | 검사 | 기대값 / 기준 |
|---|---|---|
| 1 | `Object.keys(MONSTERS).length` | **96** (비보스 81 + 보스 15) |
| 2 | 9~13지역 일반 수 | citadel **7** · trench **7** · forge **7** · storm **8** · temple **8** (=37) |
| 3 | 지역별 일반 POI 수 | 7/7/7/8/8 + 정예 1 = 8/8/8/9/9 (R9~R13 합계 일반 POI 37 + 정예 5) |
| 4 | 신규 id·sprite 키 중복 | 신규 13 id ∩ 기존 83 id = ∅. 신규 13 sprite 키 ∩ 기존 고유 키 73개 = ∅ → 전체 고유 sprite 키 **86개**(Batch1 반영 시 96개) |
| 5 | 기존 24+7종 불변 | `git diff`에서 `citadelHound`…`templePriest` 24항목과 `citadelBoss`…`towerMirror` 7항목 라인 변경 0 |
| 6 | 신규 13종 스탯 공식 | `EXP = round(지역 기준 EXP × 배수)`·`골드 = round(지역 기준 골드 × 배수)`·HP/ATK/DEF/SPD = §5 표 값; `scaledMonsterStats(m, cap, cap, region.scale)` = §5 "캡 도달 시" 값 (예: `citadelStag` HP 115,632 / ATK 3,700 / DEF 1,512) |
| 7 | POI 좌표 | R9~R13 몬스터 POI 42개(37+정예 5) 좌표 **전부 서로 다름**, 신규 3스팟 최근접 거리 ≥ 208px(§7.2), 기존 NPC·상자·비석·채집·여신상·포탈·보스·정예·제단 좌표와 겹침 0 |
| 8 | `summonId` 유효성 | `citadelStag→citadelHound`, `trenchSiren→trenchHunter`, `templeCherub→templeHound` 모두 `MONSTERS`에 존재 |
| 9 | 단위 테스트 | `endgame.test.ts` counts 7/7/7/8/8 갱신 후 전체 PASS. 밴드 평균 EXP 단조 증가 유지(citadel 9940.0 / trench 15428.6 / forge 22628.6 / storm 32906.3 / temple 48600.0), Lv.200 환산 처치 수 ≈ 5,775(테스트 범위 3000~20000 안) |
| 10 | 아트 등록 | 신규 13키가 `CHAR_KEYS`·`imgs`·`buildAtbIcons` 맵에 존재, 텍스처 누락 시 `SPRITE_FALLBACK`으로 깨짐 0, 고유 아트 반영 후 `tint` 삭제 |
| 11 | 실루엣 검수(로스터 §4.5) | 64px 실루엣 식별·같은 티어 IoU < 0.60·돌출부 2개 이상·우향 3/4·투명/여백·긴 변 420px·지역 팔레트 — 검정 실루엣 시트로 13종 확인 |
| 12 | 세이브·호환 | `save.v=5`·`pendingOfflineHunt`·`clearedBosses`·`counters` 스키마 변경 0, 기존 세이브 로드 회귀 0 |
| 13 | 이 문서 범위 | 커밋은 `docs/development-plan/MONSTER_EXPANSION_R9_R13_20261227.md` 1개 `added`만 (코드·다른 문서·`gh-pages`·`develop` 없음) |
| 14 | 메모(1줄) | 기존 `foe-shroom`(-b) 스프라이트 좌상단 모서리에 알파 잔재(233/255 — 나무뿌리 크롭 잔재 추정, 로스터 §4.1)가 있으니 아트 정리 패스에서 1~4px 크롭/알파 클린업 권장 |

### 8.3 회귀·영향 체크 (추가 시 자동으로 변하는 것 — 버그 아님, 명시적 확인)
- **`endgame.test.ts` counts**: `{citadel:4, trench:5, forge:5, storm:5, temple:5}` 기대값이 깨진다 → **7/7/7/8/8**로 갱신(이 문서 범위 밖, 구현 커밋에서).
- **평균 변화(오프라인 자동사냥 정산·`showOfflineHuntSettlement`가 `!boss && regionId` 평균 사용)**: 평균 HP·ATK·EXP가 소폭 변한다 — citadel 평균 HP 47,760→48,891 · ATK 2,936→2,714 · EXP 9,922.5→9,940.0 / trench 71,120→73,300 · 3,880→3,857 · 15,300→15,428.6 / forge 106,680→111,450 · 5,238→5,207 · 22,440→22,628.6 / storm 152,400→146,438 · 6,984→7,020 · 33,150→32,906.2 / temple 203,200→195,250 · 9,215→9,262 · 48,960→48,600. (평균 EXP는 5개 밴드 모두 단조 증가 유지.)
- **풀 인덱스 시프트(결정론적)**: 시련의 탑 일반 층 `pool[(floor*5) % pool.length]`, 무한 심연 content≥100 `pool[(floor*7) % pool.length]`, 일일 현상금 `bountyTarget`(지역 비보스 목록) — 신규 13종이 풀에 편입되어 같은 층/날짜의 대상 몬스터가 바뀔 수 있다. 별도 스냅샷·테스트가 있으면 함께 갱신.
- **`showOfflineHuntSettlement`(L1448)·`bossReadyFor`(L2312)의 `regionLevelCap(region.recommendedLevel)`**: 신규 5지역은 `levelCap` R+20인데 이 두 곳은 아직 R+10으로 스케일한다(기존 코드와 스펙 §3.3의 불일치 후보). 이번 확장과 직접 관련은 없으나 Muse가 `regionLevelCapOf(region)`로 맞출지 확인 권장 — 범위 밖이면 기록만.

### 8.4 참고 메모 (참고용, 이 문서에서 수정하지 않는 것)
- **Batch1(성채·해구 11종) 미적용**: `citadelHound`·`citadelKnight`·`citadelStatue`·`citadelWeaver`·`citadelBoss`·`trenchCoral`·`trenchJelly`·`trenchCrab`·`trenchHunter`·`trenchGuide`·`trenchBoss`는 아직 임시 `-b` 키 + `tint` 상태다(로스터 §5.1 Batch 1). 신규 13종의 fallback 키가 이 임시 키들과 같은 계열일 수 있으나(예: `foe-slime-b`) 서로 다른 몬스터다 — 혼동 금지.
- **`endgame.test.ts`의 다른 검증**(Lv.200 곡선·아키타입·접두사·페이즈·세이브 보호)은 신규 13종 추가와 무관하게 그대로 통과해야 한다.

---

## 9. 이 문서에서 하지 않은 것
- 코드·테스트·스프라이트·에셋·배포·`gh-pages`·`develop` 변경 없음.
- 실제 이미지 생성·등록 없음(키·실루엣·프롬프트 제안까지). Batch1(성채·해구) 스프라이트 교체·`SPRITE_FALLBACK` 수정도 이 문서 범위 밖.
- 기존 83종의 `id`·수치·`sprite`·`tint`·`phases`·`summonId`, `REGIONS` 13개, 퀘스트, 장비·드롭·세이브 로직 변경 없음.
- `QA.md`·`BACKLOG.md`·`PROGRESS.md`·`ROADMAP.md`·`MONSTER_ROSTER_OVERHAUL_20261227.md`·`LEVEL_200_ENDGAME_SPEC_20261227.md` 갱신 없음(문서 1개 추가만).
- 실기기·플레이·TTK 실측 없음(수치는 공식 모델 계산값).
