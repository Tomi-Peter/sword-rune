# Data Schema — 검과 룬: 새벽의 등대

원칙: 직업·스킬·몬스터·아이템·드롭·경험치·강화·지역·퀘스트·던전·AI·밸런스는 코드와 분리한 JSON 데이터로 관리한다. 로딩 시 스키마 검증(zod 등)으로 잘못된 데이터가 런타임 오류를 내지 않게 한다. 전투 공식·성장 수치는 balance 테이블 중앙 관리.

## 1. 공통 타입

```ts
type Id = string;               // 안정적 고유 ID, 예: "class_swordsman"
type Element = "physical" | "fire" | "water" | "wind" | "earth" | "light" | "dark";
type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";
interface StatBlock {
  hp: number; mp: number; atk: number; def: number;
  matk: number; mdef: number;
  critRate: number;      // 0~1
  critDamage: number;    // 배율, 기본 1.5
  attackSpeed: number;   // ATB 충전 계수
  accuracy: number; evasion: number; blockRate: number;
  elementalResist: Partial<Record<Element, number>>;
}
```

## 2. 직업 (data/classes)

```json
{
  "id": "class_swordsman",
  "name": "검사",
  "role": "dps",
  "baseStats": { "hp": 120, "mp": 30, "atk": 18, "def": 10, "matk": 4, "mdef": 8,
                 "critRate": 0.1, "critDamage": 1.5, "attackSpeed": 1.0,
                 "accuracy": 0.95, "evasion": 0.05, "blockRate": 0.05 },
  "growthPerLevel": { "hp": 14, "atk": 2.2, "def": 1.1 },
  "offhandSlot": "dagger",
  "promotions": ["class_blademaster", "class_rune_knight"],
  "skillPool": ["skill_whirlwind", "skill_heavy_strike"],
  "spriteSet": "hero_swordsman"
}
```
직업 4종: 검사/마법사/수호자/궁수. 전직은 promotions 체인으로 확장.

## 3. 스킬 (data/skills)

```json
{
  "id": "skill_whirlwind",
  "name": "회전 베기",
  "classId": "class_swordsman",
  "type": "active",
  "element": "physical",
  "target": "all_enemies",
  "mpCost": 12,
  "cooldownSec": 8,
  "power": 1.6,
  "effects": [
    { "kind": "damage", "scaling": "atk", "multiplier": 1.6 },
    { "kind": "status", "status": "bleed", "chance": 0.3, "durationSec": 6, "tickPower": 0.2 }
  ],
  "icon": "icon_skill_whirlwind",
  "animation": "skill_whirlwind",
  "unlockLevel": 3,
  "maxLevel": 10,
  "levelScaling": { "powerPerLevel": 0.08 }
}
```
- Effect kind: damage, heal, shield, buff, debuff, status, taunt, dispel, summon.
- 패시브는 type:"passive", effects에 상시 스탯/조건부 효과.
- 장착 슬롯: 액티브 4 + 패시브 4, 프리셋 3개.

## 4. 몬스터 (data/monsters)

```json
{
  "id": "monster_moss_slime",
  "name": "이끼 슬라임",
  "tier": "normal",
  "element": "earth",
  "stats": { "hp": 60, "atk": 8, "def": 3, "attackSpeed": 0.8 },
  "ai": "aggressive",
  "skills": ["skill_slime_bounce"],
  "lootTable": "loot_meadow_normal",
  "exp": 12,
  "spriteSet": "monster_moss_slime",
  "purifiable": true,
  "companionId": "spirit_moss"
}
```
tier: normal / elite / boss. 보스는 패턴(phases) 필드 추가: 체력 구간별 스킬·광역 예고.

## 5. 아이템·장비 (data/items)

```json
{
  "id": "item_rune_blade_01",
  "name": "룬 새긴 검",
  "slot": "weapon",
  "rarity": "rare",
  "levelReq": 5,
  "stats": { "atk": 24, "critRate": 0.03 },
  "randomOptions": { "count": 2, "pool": ["opt_atk_pct", "opt_crit", "opt_speed"] },
  "setId": "set_dawn_watch",
  "icon": "icon_weapon_rune_blade",
  "sellPrice": 120
}
```
슬롯: weapon, offhand, helmet, armor, gloves, boots, ring, necklace.
세트 효과는 data/items/sets.json에 2/4피스 효과 정의.

## 6. 드롭 테이블 (data/balance/loot)

```json
{
  "id": "loot_meadow_normal",
  "entries": [
    { "itemId": "currency_gold", "chance": 1.0, "min": 8, "max": 16 },
    { "itemId": "item_herb", "chance": 0.35, "min": 1, "max": 2 },
    { "rarityRoll": "rare", "slotPool": ["weapon", "armor"], "chance": 0.04 }
  ]
}
```

## 7. 지역·맵 (data/maps)

```json
{
  "id": "region_dawn_meadow",
  "name": "새벽 초원",
  "theme": "meadow",
  "size": { "width": 2400, "height": 2400 },
  "spawn": { "x": 1200, "y": 2000 },
  "lighthouse": { "x": 1200, "y": 600, "questId": "quest_meadow_lighthouse" },
  "pois": [
    { "id": "poi_chest_01", "kind": "chest", "x": 800, "y": 1400 },
    { "id": "poi_elite_01", "kind": "elite", "monsterId": "monster_moss_golem", "x": 1600, "y": 900 }
  ],
  "monsterSpawns": [
    { "monsterId": "monster_moss_slime", "count": 6, "area": [400, 1000, 2000, 1800], "respawnSec": 45 }
  ],
  "idleRewardPerMin": { "gold": 6, "exp": 4 },
  "unlockCondition": null
}
```

## 8. 퀘스트 (data/quests)

```json
{
  "id": "quest_meadow_lighthouse",
  "type": "main",
  "name": "꺼진 등대",
  "description": "새벽 초원의 등대를 다시 켜라",
  "objectives": [
    { "kind": "explore", "regionId": "region_dawn_meadow", "target": 80 },
    { "kind": "defeat_boss", "monsterId": "monster_moss_golem", "target": 1 }
  ],
  "rewards": { "gold": 300, "exp": 150, "items": ["item_rune_shard"] },
  "nextQuestId": "quest_forest_arrival"
}
```
objective kind: kill, collect, explore, talk, dungeon_clear, defeat_boss, lighthouse.

## 9. 던전 (data/maps/dungeons)

```json
{
  "id": "dungeon_moss_cave",
  "name": "이끼 동굴",
  "regionId": "region_dawn_meadow",
  "waves": [
    { "monsters": ["monster_moss_slime", "monster_moss_slime"] },
    { "monsters": ["monster_moss_golem"], "boss": true }
  ],
  "difficulties": ["normal", "hard"],
  "firstClearReward": "loot_dungeon_first",
  "repeatReward": "loot_dungeon_repeat",
  "staminaCost": 10
}
```

## 10. 밸런스 (data/balance)

```json
{
  "expCurve": { "base": 100, "growth": 1.18 },
  "damage": {
    "defenseFormula": "atk * 100 / (100 + def)",
    "critBase": 1.5,
    "blockReduction": 0.5,
    "elementAdvantage": 1.25,
    "elementDisadvantage": 0.8
  },
  "enhance": {
    "maxLevel": 20,
    "statPerLevelPct": 0.06,
    "costCurve": { "base": 50, "growth": 1.35 },
    "resonanceEvery": 5
  },
  "idle": { "maxAccumulateHours": 12, "lighthouseBonusPctPer": 0.25 },
  "combatPower": { "weights": { "atk": 10, "hp": 1, "def": 8, "critRate": 400 } }
}
```
수치는 초기값이며 시뮬레이션·플레이 테스트로 조정하고 근거를 DecisionLog에 남긴다. 임의 하드코딩 금지.

## 11. 세이브 데이터 (버전 관리)

```json
{
  "version": 1,
  "savedAt": 1798283790000,
  "player": {
    "name": "토미", "level": 2, "exp": 40,
    "classId": "class_swordsman",
    "unlockedClasses": ["class_swordsman"],
    "skillLoadouts": [{ "active": ["skill_whirlwind"], "passive": [] }],
    "skillLevels": { "skill_whirlwind": 1 },
    "currencies": { "gold": 500, "runeShard": 3, "stamina": 52 }
  },
  "party": [{ "actorId": "companion_01", "level": 2, "equipment": {} }],
  "inventory": [{ "instanceId": "uuid", "itemId": "item_rune_blade_01", "options": [] }],
  "slotEnhance": { "weapon": 3, "armor": 2 },
  "world": {
    "currentRegion": "region_dawn_meadow",
    "position": { "x": 1200, "y": 1800 },
    "exploredSectors": ["region_dawn_meadow:12:8"],
    "lighthousesLit": [],
    "quests": { "quest_meadow_lighthouse": { "state": "active", "progress": [40, 0] } }
  },
  "settings": { "bgm": 0.7, "sfx": 0.8, "quality": "high" },
  "rngSeed": 123456
}
```
- 마이그레이션: version별 변환 함수 체인, 변환 실패 시 백업 슬롯에서 복구.
- 검증: 로딩 시 스키마 검사, 범위 밖 수치 클램프, 알 수 없는 ID는 격리 보관(삭제 금지).

## 12. 검증 규칙
- 모든 ID 참조 무결성 검사 (빌드 타임 스크립트).
- 확률 0~1, 음수 스탯 금지, 쿨타임·비용 음수 금지.
- 데이터 추가 시 핵심 엔진 변경 최소화 — 새 효과 kind 추가만 코드 변경 허용.
