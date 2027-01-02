// Data layer: definitions separated from logic (data-driven design).
import { expForLevel, ENDGAME_RATES, type AffixId, type BossPhaseLike, type ScaleRates } from './domain';
export type { AffixId };

export type ArchetypeId = 'bruiser'|'warden'|'caster'|'assassin'|'commander'|'standard';
export interface MonsterDef {
  id: string; name: string; sprite: string; hp: number; atk: number; def: number;
  spd: number; exp: number; gold: number; scale: number; level: number; boss?: boolean;
  regionId?: RegionId; tint?: number; pattern?: string;
  archetype?: ArchetypeId; affixes?: AffixId[]; patternId?: string;
  phases?: BossPhaseLike[]; summonId?: string;
}
export const MONSTERS: Record<string, MonsterDef> = {
  slime: { id: 'slime', name: '이끼 슬라임', sprite: 'foe-slime-b', hp: 55, atk: 11, def: 2, spd: 42, exp: 95, gold: 14, scale: 0.62, level: 1 },
  shroom: { id: 'shroom', name: '버섯 요정', sprite: 'foe-shroom-b', hp: 70, atk: 14, def: 3, spd: 50, exp: 125, gold: 18, scale: 0.66, level: 3 },
  wolf: { id: 'wolf', name: '초원 늑대', sprite: 'foe-wolf-b', hp: 88, atk: 17, def: 4, spd: 68, exp: 165, gold: 24, scale: 0.72, level: 5 },
  boss: { id: 'boss', name: '등대 수호자 엔트', sprite: 'boss-ent-b', hp: 1150, atk: 38, def: 12, spd: 46, exp: 850, gold: 420, scale: 1.55, level: 9, boss: true, regionId: 'meadow', pattern: '대지 강타' },
  forestPlant: { id: 'forestPlant', name: '숲 식인꽃', sprite: 'foe-forest-plant', hp: 347, atk: 44, def: 13, spd: 52, exp: 169, gold: 67, scale: 0.72, level: 10, regionId: 'forest' },
  forestGoblin: { id: 'forestGoblin', name: '숲 고블린', sprite: 'foe-goblin-b', hp: 387, atk: 50, def: 14, spd: 72, exp: 201, gold: 89, scale: 0.7, level: 11, regionId: 'forest' },
  forestWolf: { id: 'forestWolf', name: '그림자 늑대', sprite: 'foe-forest-wolf', hp: 444, atk: 58, def: 15, spd: 82, exp: 243, gold: 101, scale: 0.76, level: 12, regionId: 'forest' },
  forestBoss: { id: 'forestBoss', name: '숲의 고대 엔트', sprite: 'boss-forest-ent', hp: 2500, atk: 79, def: 25, spd: 48, exp: 1161, gold: 838, scale: 1.65, level: 13, boss: true, regionId: 'forest', pattern: '뿌리 강타' },
  desertGoblin: { id: 'desertGoblin', name: '모래 고블린', sprite: 'foe-desert-bandit', hp: 777, atk: 90, def: 29, spd: 76, exp: 441, gold: 199, scale: 0.72, level: 20, regionId: 'desert' },
  desertSkeleton: { id: 'desertSkeleton', name: '유적 해골병', sprite: 'foe-desert-mummy', hp: 912, atk: 100, def: 35, spd: 58, exp: 524, gold: 231, scale: 0.74, level: 21, regionId: 'desert' },
  desertPlant: { id: 'desertPlant', name: '선인장 식인꽃', sprite: 'foe-desert-scarab', hp: 1006, atk: 109, def: 33, spd: 50, exp: 597, gold: 261, scale: 0.78, level: 22, regionId: 'desert' },
  desertBoss: { id: 'desertBoss', name: '모래무덤 리치', sprite: 'boss-dune-lich', hp: 5559, atk: 147, def: 46, spd: 55, exp: 2622, gold: 1993, scale: 1.6, level: 23, boss: true, regionId: 'desert', pattern: '모래 폭풍' },
  snowWolf: { id: 'snowWolf', name: '설원 늑대', sprite: 'foe-frost-fox', hp: 1494, atk: 150, def: 51, spd: 88, exp: 902, gold: 379, scale: 0.8, level: 30, regionId: 'snow' },
  snowSkeleton: { id: 'snowSkeleton', name: '얼어붙은 해골병', sprite: 'foe-snow-yeti', hp: 1696, atk: 159, def: 62, spd: 60, exp: 1044, gold: 438, scale: 0.78, level: 31, regionId: 'snow' },
  snowShroom: { id: 'snowShroom', name: '서리 버섯 요정', sprite: 'foe-glacier-bat', hp: 1565, atk: 168, def: 55, spd: 68, exp: 1114, gold: 474, scale: 0.74, level: 32, regionId: 'snow' },
  snowBoss: { id: 'snowBoss', name: '빙결 골렘', sprite: 'boss-frost-giant', hp: 9603, atk: 228, def: 76, spd: 50, exp: 4505, gold: 3438, scale: 1.7, level: 33, boss: true, regionId: 'snow', pattern: '빙하 강타' },
  dungeonSkeleton: { id: 'dungeonSkeleton', name: '심연 해골기사', sprite: 'foe-chain-knight', hp: 2439, atk: 226, def: 86, spd: 68, exp: 1651, gold: 685, scale: 0.82, level: 40, regionId: 'dungeon' },
  dungeonGoblin: { id: 'dungeonGoblin', name: '룬 고블린', sprite: 'foe-abyss-gargoyle', hp: 2248, atk: 242, def: 76, spd: 90, exp: 1778, gold: 812, scale: 0.76, level: 41, regionId: 'dungeon' },
  dungeonPlant: { id: 'dungeonPlant', name: '심연 식인꽃', sprite: 'foe-gaze-horror', hp: 2667, atk: 251, def: 92, spd: 58, exp: 1931, gold: 863, scale: 0.84, level: 42, regionId: 'dungeon' },
  dungeonBoss: { id: 'dungeonBoss', name: '심연의 룬 군주', sprite: 'boss-abyss-lord', hp: 16509, atk: 338, def: 112, spd: 62, exp: 7619, gold: 6096, scale: 1.8, level: 44, boss: true, regionId: 'dungeon', pattern: '심연 폭발' },
  // Phase 8 (END-001) first region: 룬 협곡, recommended Lv.50 (user-set 10-level hurdles).
  // Stats extrapolate the dungeon tier (normal HP 885~1050 / boss 6500) so a
  // Lv.20 party with abyss gear fights ~10s normals and a ~45s boss.
  canyonGoblin: { id: 'canyonGoblin', name: '협곡 약탈자', sprite: 'foe-canyon-lizard', hp: 3831, atk: 284, def: 120, spd: 92, exp: 2670, gold: 1091, scale: 0.78, level: 49, regionId: 'canyon' },
  canyonSkeleton: { id: 'canyonSkeleton', name: '협곡 룬 기사', sprite: 'foe-rock-harpy', hp: 4296, atk: 302, def: 139, spd: 70, exp: 3019, gold: 1254, scale: 0.84, level: 51, regionId: 'canyon' },
  canyonPlant: { id: 'canyonPlant', name: '붉은 룬 식인꽃', sprite: 'foe-magma-beetle', hp: 4760, atk: 320, def: 130, spd: 60, exp: 3367, gold: 1393, scale: 0.86, level: 52, regionId: 'canyon' },
  canyonBoss: { id: 'canyonBoss', name: '협곡의 룬 거신', sprite: 'boss-canyon-titan', hp: 26006, atk: 409, def: 167, spd: 56, exp: 12074, gold: 9752, scale: 1.85, level: 54, boss: true, regionId: 'canyon', pattern: '협곡 붕괴' },
  // Phase 8 (END-001) second region: 황혼 폐허, recommended Lv.60 (user-set 10-level hurdles).
  // Extrapolates the canyon tier (~x1.9 HP / x1.5 atk per +10 levels).
  ruinsSkeleton: { id: 'ruinsSkeleton', name: '황혼 기사 망령', sprite: 'foe-armor-wraith', hp: 6219, atk: 365, def: 171, spd: 74, exp: 4470, gold: 1788, scale: 0.86, level: 59, regionId: 'ruins' },
  ruinsGoblin: { id: 'ruinsGoblin', name: '폐허 약탈자', sprite: 'foe-raven-knight', hp: 6899, atk: 389, def: 160, spd: 96, exp: 5053, gold: 2041, scale: 0.8, level: 61, regionId: 'ruins' },
  ruinsPlant: { id: 'ruinsPlant', name: '황혼 룬 식인꽃', sprite: 'foe-broken-bell', hp: 7676, atk: 412, def: 167, spd: 62, exp: 5733, gold: 2293, scale: 0.88, level: 62, regionId: 'ruins' },
  // Later regions carry more monster types (meadow 3 -> ruins 7 normal types).
  forestShroom: { id: 'forestShroom', name: '안개 버섯 요정', sprite: 'foe-forest-shroom', hp: 370, atk: 47, def: 12, spd: 56, exp: 185, gold: 76, scale: 0.7, level: 11, regionId: 'forest' },
  desertWolf: { id: 'desertWolf', name: '사막 늑대', sprite: 'foe-desert-scorpion', hp: 860, atk: 96, def: 31, spd: 84, exp: 485, gold: 215, scale: 0.76, level: 21, regionId: 'desert' },
  desertShroom: { id: 'desertShroom', name: '모래 버섯 요정', sprite: 'foe-desert-sand-spirit', hp: 820, atk: 93, def: 30, spd: 60, exp: 462, gold: 205, scale: 0.72, level: 20, regionId: 'desert' },
  snowGoblin: { id: 'snowGoblin', name: '설원 약탈자', sprite: 'foe-blizzard-wisp', hp: 1600, atk: 162, def: 56, spd: 80, exp: 990, gold: 415, scale: 0.76, level: 31, regionId: 'snow' },
  snowPlant: { id: 'snowPlant', name: '빙결 식인꽃', sprite: 'foe-icicle-golem', hp: 1750, atk: 170, def: 60, spd: 54, exp: 1080, gold: 455, scale: 0.8, level: 32, regionId: 'snow' },
  dungeonWolf: { id: 'dungeonWolf', name: '심연 늑대', sprite: 'foe-shadow-mage', hp: 2350, atk: 238, def: 80, spd: 92, exp: 1720, gold: 740, scale: 0.8, level: 41, regionId: 'dungeon' },
  dungeonShroom: { id: 'dungeonShroom', name: '룬 버섯 요정', sprite: 'foe-bat-swarm', hp: 2250, atk: 232, def: 78, spd: 64, exp: 1650, gold: 710, scale: 0.76, level: 40, regionId: 'dungeon' },
  dungeonSlime: { id: 'dungeonSlime', name: '심연 슬라임', sprite: 'foe-abyss-leech', hp: 2550, atk: 220, def: 95, spd: 48, exp: 1680, gold: 720, scale: 0.8, level: 41, regionId: 'dungeon' },
  canyonWolf: { id: 'canyonWolf', name: '협곡 늑대', sprite: 'foe-canyon-hawk', hp: 4050, atk: 298, def: 128, spd: 96, exp: 2900, gold: 1180, scale: 0.82, level: 51, regionId: 'canyon' },
  canyonShroom: { id: 'canyonShroom', name: '붉은 버섯 요정', sprite: 'foe-stone-golem', hp: 3900, atk: 292, def: 124, spd: 66, exp: 2780, gold: 1130, scale: 0.78, level: 50, regionId: 'canyon' },
  canyonSlime: { id: 'canyonSlime', name: '용암 슬라임', sprite: 'foe-canyon-ibex', hp: 4400, atk: 282, def: 142, spd: 50, exp: 2850, gold: 1160, scale: 0.82, level: 51, regionId: 'canyon' },
  ruinsWolf: { id: 'ruinsWolf', name: '황혼 늑대', sprite: 'foe-phantom-hound', hp: 6600, atk: 385, def: 168, spd: 98, exp: 4900, gold: 1980, scale: 0.84, level: 61, regionId: 'ruins' },
  ruinsShroom: { id: 'ruinsShroom', name: '폐허 버섯 요정', sprite: 'foe-ghost-butler', hp: 6350, atk: 378, def: 162, spd: 68, exp: 4700, gold: 1900, scale: 0.8, level: 60, regionId: 'ruins' },
  ruinsSlime: { id: 'ruinsSlime', name: '황혼 슬라임', sprite: 'foe-candle-wisp', hp: 7150, atk: 366, def: 186, spd: 52, exp: 4820, gold: 1950, scale: 0.84, level: 61, regionId: 'ruins' },
  ruinsEnt: { id: 'ruinsEnt', name: '황혼 고목 정령', sprite: 'foe-dusk-idol', hp: 8200, atk: 398, def: 196, spd: 46, exp: 5450, gold: 2180, scale: 0.95, level: 62, regionId: 'ruins' },
  ruinsBoss: { id: 'ruinsBoss', name: '황혼의 폐허 군주', sprite: 'boss-ruins-lord', hp: 41783, atk: 509, def: 221, spd: 60, exp: 20406, gold: 15936, scale: 1.9, level: 64, boss: true, regionId: 'ruins', pattern: '황혼 붕괴' },
  // Phase 8 (END-001) third region: 별빛 고원, recommended Lv.70 (70-80 band).
  // Extrapolates the ruins tier; 8 normal types (later regions carry more).
  plateauSkeleton: { id: 'plateauSkeleton', name: '별빛 기사 망령', sprite: 'foe-zodiac-lion', hp: 10200, atk: 468, def: 218, spd: 76, exp: 7100, gold: 2820, scale: 0.88, level: 69, regionId: 'plateau' },
  plateauGoblin: { id: 'plateauGoblin', name: '고원 약탈자', sprite: 'foe-sky-griffin', hp: 11200, atk: 498, def: 205, spd: 98, exp: 7900, gold: 3180, scale: 0.82, level: 71, regionId: 'plateau' },
  plateauPlant: { id: 'plateauPlant', name: '별꽃 식인꽃', sprite: 'foe-crystal-wyvern', hp: 12400, atk: 525, def: 214, spd: 64, exp: 8800, gold: 3560, scale: 0.9, level: 72, regionId: 'plateau' },
  plateauWolf: { id: 'plateauWolf', name: '별빛 늑대', sprite: 'foe-meteor-elemental', hp: 10700, atk: 492, def: 212, spd: 100, exp: 7600, gold: 3060, scale: 0.86, level: 71, regionId: 'plateau' },
  plateauShroom: { id: 'plateauShroom', name: '별가루 버섯 요정', sprite: 'foe-star-wisp', hp: 10300, atk: 482, def: 208, spd: 70, exp: 7300, gold: 2940, scale: 0.82, level: 70, regionId: 'plateau' },
  plateauSlime: { id: 'plateauSlime', name: '별빛 슬라임', sprite: 'foe-sky-whale', hp: 11600, atk: 470, def: 238, spd: 54, exp: 7450, gold: 3000, scale: 0.86, level: 71, regionId: 'plateau' },
  plateauEnt: { id: 'plateauEnt', name: '별빛 고목 정령', sprite: 'foe-constellation-keeper', hp: 13300, atk: 508, def: 250, spd: 48, exp: 8400, gold: 3380, scale: 0.97, level: 72, regionId: 'plateau' },
  plateauGolem: { id: 'plateauGolem', name: '별결정 골렘', sprite: 'foe-crystal-golem', hp: 14200, atk: 518, def: 262, spd: 50, exp: 8700, gold: 3500, scale: 0.98, level: 72, regionId: 'plateau' },
  plateauBoss: { id: 'plateauBoss', name: '별의 파수꾼', sprite: 'boss-star-warden', hp: 68000, atk: 648, def: 282, spd: 62, exp: 32500, gold: 24800, scale: 1.95, level: 74, boss: true, regionId: 'plateau', pattern: '별빛 낙하' },
  // Lv.200 endgame roster (spec section 5): archetypes + affix elites + phased bosses.
  citadelHound: { id: 'citadelHound', name: '달그림자 사냥개', sprite: 'foe-moon-hound', hp: 37440, atk: 3625, def: 738, spd: 108, exp: 9800, gold: 8000, scale: 0.82, level: 100, regionId: 'citadel', archetype: 'assassin' },
  citadelKnight: { id: 'citadelKnight', name: '성채 망령 기사', sprite: 'foe-citadel-knight', hp: 57600, atk: 2320, def: 1215, spd: 46, exp: 10290, gold: 8400, scale: 0.86, level: 101, regionId: 'citadel', archetype: 'warden' },
  citadelStatue: { id: 'citadelStatue', name: '은빛 석상병', sprite: 'foe-silver-statue', hp: 55200, atk: 3190, def: 1035, spd: 56, exp: 10290, gold: 8400, scale: 0.62, level: 102, regionId: 'citadel', archetype: 'bruiser' },
  citadelWeaver: { id: 'citadelWeaver', name: '달거미 직조자', sprite: 'foe-moon-weaver', hp: 40800, atk: 2610, def: 765, spd: 76, exp: 9310, gold: 7600, scale: 0.86, level: 102, regionId: 'citadel', archetype: 'caster' },
  trenchCoral: { id: 'trenchCoral', name: '산호 괴수', sprite: 'foe-coral-beast', hp: 80500, atk: 4400, def: 1495, spd: 56, exp: 15750, gold: 14700, scale: 0.92, level: 120, regionId: 'trench', archetype: 'bruiser' },
  trenchJelly: { id: 'trenchJelly', name: '성해 해파리', sprite: 'foe-star-jelly', hp: 59500, atk: 3600, def: 1105, spd: 76, exp: 14250, gold: 13300, scale: 0.84, level: 121, regionId: 'trench', archetype: 'caster' },
  trenchCrab: { id: 'trenchCrab', name: '심해 갑각기사', sprite: 'foe-trench-crab', hp: 84000, atk: 3200, def: 1755, spd: 46, exp: 15750, gold: 14700, scale: 0.86, level: 122, regionId: 'trench', archetype: 'warden' },
  trenchHunter: { id: 'trenchHunter', name: '별바다 추적자', sprite: 'foe-star-shark', hp: 54600, atk: 5000, def: 1066, spd: 108, exp: 15000, gold: 14000, scale: 0.86, level: 121, regionId: 'trench', archetype: 'assassin' },
  trenchGuide: { id: 'trenchGuide', name: '해구 인도자', sprite: 'foe-trench-guide', hp: 77000, atk: 3200, def: 1300, spd: 64, exp: 15750, gold: 14700, scale: 0.8, level: 123, regionId: 'trench', archetype: 'commander', summonId: 'trenchJelly' },
  forgeEmber: { id: 'forgeEmber', name: '화염 정령', sprite: 'foe-ember-spirit', hp: 89250, atk: 4860, def: 1572, spd: 76, exp: 20900, gold: 22800, scale: 0.8, level: 140, regionId: 'forge', archetype: 'caster' },
  forgeGolem: { id: 'forgeGolem', name: '쇳물 골렘', sprite: 'foe-molten-golem', hp: 120750, atk: 5940, def: 2128, spd: 56, exp: 23100, gold: 25200, scale: 0.74, level: 141, regionId: 'forge', archetype: 'bruiser' },
  forgeAnvil: { id: 'forgeAnvil', name: '모루 수호기', sprite: 'foe-anvil-guardian', hp: 126000, atk: 4320, def: 2498, spd: 46, exp: 23100, gold: 25200, scale: 0.86, level: 142, regionId: 'forge', archetype: 'warden' },
  forgeImp: { id: 'forgeImp', name: '불똥 도둑', sprite: 'foe-spark-imp', hp: 81900, atk: 6750, def: 1517, spd: 108, exp: 22000, gold: 24000, scale: 0.74, level: 141, regionId: 'forge', archetype: 'assassin' },
  forgeOverseer: { id: 'forgeOverseer', name: '대장간 감독관', sprite: 'foe-forge-foreman', hp: 115500, atk: 4320, def: 1850, spd: 64, exp: 23100, gold: 25200, scale: 0.88, level: 143, regionId: 'forge', archetype: 'commander', summonId: 'forgeEmber' },
  stormSpark: { id: 'stormSpark', name: '번개 정령', sprite: 'foe-lightning-spirit', hp: 127500, atk: 6480, def: 2210, spd: 76, exp: 30875, gold: 38000, scale: 0.82, level: 160, regionId: 'storm', archetype: 'caster' },
  stormStatue: { id: 'stormStatue', name: '피뢰 석상', sprite: 'foe-lightning-rod-statue', hp: 180000, atk: 5760, def: 3510, spd: 46, exp: 34125, gold: 42000, scale: 0.88, level: 161, regionId: 'storm', archetype: 'warden' },
  stormFalcon: { id: 'stormFalcon', name: '폭풍 매', sprite: 'foe-storm-falcon', hp: 117000, atk: 9000, def: 2132, spd: 108, exp: 32500, gold: 40000, scale: 0.84, level: 162, regionId: 'storm', archetype: 'assassin' },
  stormGiant: { id: 'stormGiant', name: '풍압 거상', sprite: 'foe-gale-titan', hp: 172500, atk: 7920, def: 2990, spd: 56, exp: 34125, gold: 42000, scale: 0.72, level: 162, regionId: 'storm', archetype: 'bruiser' },
  stormDrummer: { id: 'stormDrummer', name: '천둥 북장이', sprite: 'foe-thunder-drummer', hp: 165000, atk: 5760, def: 2600, spd: 64, exp: 34125, gold: 42000, scale: 0.86, level: 163, regionId: 'storm', archetype: 'commander', summonId: 'stormSpark' },
  templeEye: { id: 'templeEye', name: '심판의 눈', sprite: 'foe-judgement-eye', hp: 170000, atk: 8550, def: 3060, spd: 76, exp: 45600, gold: 61750, scale: 0.88, level: 180, regionId: 'temple', archetype: 'caster' },
  templeHound: { id: 'templeHound', name: '태초의 사냥개', sprite: 'foe-prime-hound', hp: 156000, atk: 11875, def: 2952, spd: 108, exp: 48000, gold: 65000, scale: 0.86, level: 181, regionId: 'temple', archetype: 'assassin' },
  templeStatue: { id: 'templeStatue', name: '룬 수호 석상', sprite: 'foe-rune-statue', hp: 240000, atk: 7600, def: 4860, spd: 46, exp: 50400, gold: 68250, scale: 0.76, level: 182, regionId: 'temple', archetype: 'warden' },
  templeKnight: { id: 'templeKnight', name: '태초의 맹세 기사', sprite: 'foe-oath-knight', hp: 230000, atk: 10450, def: 4140, spd: 56, exp: 50400, gold: 68250, scale: 0.88, level: 182, regionId: 'temple', archetype: 'bruiser' },
  templePriest: { id: 'templePriest', name: '별의 사제', sprite: 'foe-star-priest', hp: 220000, atk: 7600, def: 3600, spd: 64, exp: 50400, gold: 68250, scale: 0.84, level: 183, regionId: 'temple', archetype: 'commander', summonId: 'templeEye' },
  citadelBoss: { id: 'citadelBoss', name: '월영 성주 셀린', sprite: 'boss-lunar-sovereign', hp: 330000, atk: 5000, def: 1530, spd: 60, exp: 78400, gold: 80000, scale: 1.95, level: 104, boss: true, regionId: 'citadel', pattern: '월식의 심판', patternId: 'citadelBoss', phases: [{atHpPct:0.7,name:'월광 소환',summon:{id:'citadelKnight',count:1}},{atHpPct:0.5,name:'월식',shieldPct:0.12,dmgTakenMult:0.9,aoeBig:true}] },
  trenchBoss: { id: 'trenchBoss', name: '별바다 포식자 나하르', sprite: 'boss-trench-nahar', hp: 470000, atk: 6200, def: 2210, spd: 60, exp: 120000, gold: 140000, scale: 1.95, level: 124, boss: true, regionId: 'trench', pattern: '대심해 우림', patternId: 'trenchBoss', phases: [{atHpPct:0.65,name:'해류 역전',dmgTakenMult:0.85,summon:{id:'trenchJelly',count:1}},{atHpPct:0.35,name:'심해의 아가리',atkMult:1.15,aoeBig:true}] },
  forgeBoss: { id: 'forgeBoss', name: '대장장이 거신 포르곤', sprite: 'boss-forge-colossus', hp: 798000, atk: 9100, def: 3145, spd: 60, exp: 176000, gold: 240000, scale: 1.95, level: 144, boss: true, regionId: 'forge', pattern: '화산 단조', patternId: 'forgeBoss', phases: [{atHpPct:0.6,name:'과열',atkMult:1.15,aoeBig:true},{atHpPct:0.3,name:'용광로 폭발',atkMult:1.3,aoeBig:true,enrage:true}] },
  stormBoss: { id: 'stormBoss', name: '폭풍의 눈 조른', sprite: 'boss-eye-of-storm', hp: 1140000, atk: 12100, def: 4420, spd: 62, exp: 260000, gold: 400000, scale: 1.95, level: 164, boss: true, regionId: 'storm', pattern: '뇌명의 심판', patternId: 'stormBoss', phases: [{atHpPct:0.66,name:'눈의 고요',shieldPct:0.25,dmgTakenMult:0.7},{atHpPct:0.33,name:'천둥 폭풍',atkMult:1.2,aoeBig:true}] },
  templeBoss: { id: 'templeBoss', name: '태초의 룬 군주 아우렐', sprite: 'boss-prime-rune-lord', hp: 1520000, atk: 16000, def: 6120, spd: 64, exp: 384000, gold: 650000, scale: 1.95, level: 184, boss: true, regionId: 'temple', pattern: '태초의 룬 심판', patternId: 'templeBoss', phases: [{atHpPct:0.7,name:'룬 기둥',summon:{id:'templeStatue',count:2}},{atHpPct:0.6,name:'봉인 해제',dmgTakenMult:0.85},{atHpPct:0.3,name:'태초의 분노',atkMult:1.3,aoeBig:true,enrage:true}] },
  raidAstel: { id: 'raidAstel', name: '태초신의 그림자 아스텔', sprite: 'boss-astel-shadow', hp: 9000000, atk: 24000, def: 7500, spd: 78, exp: 8000000, gold: 3000000, scale: 1.95, level: 200, boss: true, regionId: 'temple', pattern: '태초 심판', patternId: 'raidAstel', phases: [{atHpPct:0.75,name:'별의 감옥',dmgTakenMult:0.75,summon:{id:'templeEye',count:2}},{atHpPct:0.45,name:'종말의 룬',atkMult:1.3,spdMult:1.15,aoeBig:true,enrage:true}] },
  towerMirror: { id: 'towerMirror', name: '혼돈의 잔영', sprite: 'boss-chaos-echo', hp: 6500000, atk: 21000, def: 6500, spd: 85, exp: 5000000, gold: 2000000, scale: 1.95, level: 200, boss: true, regionId: 'temple', pattern: '혼돈의 심판', patternId: 'towerMirror', phases: [{atHpPct:0.7,name:'잔영 보호막',shieldPct:0.18,summon:{id:'templeHound',count:1}},{atHpPct:0.35,name:'혼돈 광폭',atkMult:1.25,aoeBig:true}] },
  // r125 monster roster 83->96: one new unique species per region (13).
  meadowFox: { id: 'meadowFox', name: '새벽 여우', sprite: 'foe-meadow-fox', hp: 70, atk: 13, def: 3, spd: 74, exp: 120, gold: 18, scale: 0.66, level: 4, regionId: 'meadow', archetype: 'assassin' },
  forestOwl: { id: 'forestOwl', name: '안개 올빼미', sprite: 'foe-fog-owl', hp: 380, atk: 52, def: 14, spd: 66, exp: 215, gold: 82, scale: 0.7, level: 11, regionId: 'forest', archetype: 'caster' },
  desertJackal: { id: 'desertJackal', name: '모래 자칼', sprite: 'foe-dune-jackal', hp: 880, atk: 96, def: 30, spd: 88, exp: 500, gold: 220, scale: 0.74, level: 21, regionId: 'desert', archetype: 'assassin' },
  snowHare: { id: 'snowHare', name: '눈토끼 기사', sprite: 'foe-snow-hare', hp: 1650, atk: 158, def: 58, spd: 72, exp: 1020, gold: 420, scale: 0.72, level: 31, regionId: 'snow', archetype: 'warden' },
  dungeonMoth: { id: 'dungeonMoth', name: '심연 나방', sprite: 'foe-abyss-moth', hp: 2400, atk: 230, def: 80, spd: 84, exp: 1750, gold: 730, scale: 0.76, level: 41, regionId: 'dungeon', archetype: 'caster' },
  canyonGoat: { id: 'canyonGoat', name: '협곡 산양', sprite: 'foe-canyon-goat', hp: 4300, atk: 300, def: 128, spd: 70, exp: 3050, gold: 1220, scale: 0.82, level: 51, regionId: 'canyon', archetype: 'bruiser' },
  ruinsCat: { id: 'ruinsCat', name: '폐허 고양이 망령', sprite: 'foe-ruins-cat', hp: 6800, atk: 390, def: 165, spd: 96, exp: 5100, gold: 2050, scale: 0.74, level: 61, regionId: 'ruins', archetype: 'assassin' },
  plateauDeer: { id: 'plateauDeer', name: '별빛 사슴', sprite: 'foe-plateau-deer', hp: 11200, atk: 490, def: 215, spd: 80, exp: 7900, gold: 3150, scale: 0.88, level: 71, regionId: 'plateau', archetype: 'caster' },
  citadelMoonMoth: { id: 'citadelMoonMoth', name: '월광 나방', sprite: 'foe-moon-moth', hp: 44000, atk: 2900, def: 850, spd: 82, exp: 9800, gold: 8000, scale: 0.8, level: 103, regionId: 'citadel', archetype: 'caster' },
  trenchOctopus: { id: 'trenchOctopus', name: '성해 문어', sprite: 'foe-trench-octopus', hp: 72000, atk: 4100, def: 1350, spd: 68, exp: 15250, gold: 14350, scale: 0.88, level: 122, regionId: 'trench', archetype: 'commander' },
  forgeSalamander: { id: 'forgeSalamander', name: '용암 도롱뇽', sprite: 'foe-forge-salamander', hp: 98000, atk: 5400, def: 1750, spd: 78, exp: 22000, gold: 24000, scale: 0.82, level: 142, regionId: 'forge', archetype: 'bruiser' },
  stormRabbit: { id: 'stormRabbit', name: '번개 토끼', sprite: 'foe-storm-rabbit', hp: 132000, atk: 7200, def: 2300, spd: 112, exp: 32500, gold: 40000, scale: 0.78, level: 162, regionId: 'storm', archetype: 'assassin' },
  templeSerpent: { id: 'templeSerpent', name: '태초 뱀', sprite: 'foe-temple-serpent', hp: 215000, atk: 9500, def: 3900, spd: 74, exp: 48000, gold: 65000, scale: 0.9, level: 183, regionId: 'temple', archetype: 'caster' },
};

// ---------- classes ----------
export type ClassId = 'swordsman' | 'mage' | 'guardian' | 'archer';
export interface ClassDef {
  id: ClassId; name: string; advancedName: string; secondName: string; sprite: string; role: string;
  desc: string; hpMult: number; mpMult: number; atkMult: number; defMult: number;
  spdAdd: number; critAdd: number;
}
export const CLASSES: Record<ClassId, ClassDef> = {
  swordsman: { id: 'swordsman', name: '검사', advancedName: '듀얼리스트', secondName: '룬 블레이드마스터', sprite: 'hero-knight', role: '근접 딜러',
    desc: '높은 근접 공격력과 균형 잡힌 생존력', hpMult: 1, mpMult: 1, atkMult: 1.1, defMult: 1, spdAdd: 4, critAdd: 0.05 },
  mage: { id: 'mage', name: '마법사', advancedName: '아크메이지', secondName: '새벽의 대현자', sprite: 'hero-mage', role: '광역 마법 딜러',
    desc: '원거리 공격과 광역 마법에 특화', hpMult: 0.85, mpMult: 1.6, atkMult: 1.18, defMult: 0.8, spdAdd: 0, critAdd: 0.03 },
  guardian: { id: 'guardian', name: '수호자', advancedName: '팔라딘', secondName: '등대 성기사단장', sprite: 'hero-guardian', role: '탱커',
    desc: '높은 방어력, 도발과 보호로 파티를 지킨다', hpMult: 1.35, mpMult: 0.9, atkMult: 0.88, defMult: 1.5, spdAdd: -6, critAdd: 0 },
  archer: { id: 'archer', name: '궁수', advancedName: '레인저', secondName: '바람의 명사수', sprite: 'hero-archer', role: '원거리 치명타 딜러',
    desc: '원거리 공격, 치명타와 속도에 특화', hpMult: 0.92, mpMult: 1.1, atkMult: 1.05, defMult: 0.9, spdAdd: 12, critAdd: 0.12 },
};
export const ADVANCE_LEVEL = 50;
export const ADVANCE_GOLD = 300;
export const SECOND_ADVANCE_LEVEL = 100;
export const SECOND_ADVANCE_GOLD = 1500;
export const SPECIALIZE_LEVEL = 8;
// Advancement pacing (user directive 2026-12-27, supersedes QA-041 split):
// 1st advancement Lv.50 (= canyon recommended Lv.50), 2nd Lv.100 (future
// Lv.100+ region). The former awakening tiers (Lv.50/100 preview only, never
// implemented) are merged into advancement — no separate awakening tier.
// Existing saves that already advanced keep their advancement (no revoke).
export const AWAKEN_LEVEL = ADVANCE_LEVEL;
export const TRUE_AWAKEN_LEVEL = SECOND_ADVANCE_LEVEL;

// ---------- skills ----------
export interface SkillDef {
  id: string; classId: ClassId; name: string; icon: string; mp: number; cooldown: number;
  mult: number; aoe?: boolean; heal?: number; shield?: number; desc: string;
}
export const SKILLS: SkillDef[] = [
  // 검사
  { id: 'whirl', classId: 'swordsman', name: '회전 베기', icon: '🌀', mp: 8, cooldown: 6, mult: 1.25, aoe: true, desc: '모든 적에게 광역 피해' },
  { id: 'heavy', classId: 'swordsman', name: '룬 강타', icon: '⚔️', mp: 6, cooldown: 5, mult: 2.1, desc: '한 적에게 큰 피해' },
  { id: 'heal', classId: 'swordsman', name: '새벽의 빛', icon: '✨', mp: 12, cooldown: 10, mult: 0, heal: 0.35, desc: '체력 35% 회복' },
  { id: 'dawnblade', classId: 'swordsman', name: '여명 검무', icon: '🌅', mp: 14, cooldown: 12, mult: 1.7, aoe: true, desc: '전직 스킬: 광역 강타' },
  // 마법사
  { id: 'firering', classId: 'mage', name: '화염 고리', icon: '🔥', mp: 9, cooldown: 6, mult: 1.8, aoe: true, desc: '모든 적에게 화염 피해' },
  { id: 'frostbolt', classId: 'mage', name: '서리 화살', icon: '❄️', mp: 7, cooldown: 5, mult: 2.3, desc: '한 적에게 얼음 피해' },
  { id: 'manashield', classId: 'mage', name: '마나 보호막', icon: '🔮', mp: 10, cooldown: 12, mult: 0, shield: 0.3, desc: '최대 체력 30% 보호막' },
  { id: 'meteor', classId: 'mage', name: '별똥별', icon: '☄️', mp: 16, cooldown: 13, mult: 2.0, aoe: true, desc: '전직 스킬: 광역 운석' },
  // 수호자
  { id: 'shieldbash', classId: 'guardian', name: '방패 강타', icon: '🛡️', mp: 6, cooldown: 5, mult: 1.6, desc: '방패로 강타' },
  { id: 'tauntwall', classId: 'guardian', name: '수호의 벽', icon: '🧱', mp: 9, cooldown: 11, mult: 0, shield: 0.45, desc: '최대 체력 45% 보호막' },
  { id: 'holylight', classId: 'guardian', name: '성스러운 빛', icon: '💛', mp: 11, cooldown: 10, mult: 0, heal: 0.3, desc: '체력 30% 회복' },
  { id: 'judgement', classId: 'guardian', name: '심판', icon: '⚖️', mp: 14, cooldown: 12, mult: 1.5, aoe: true, desc: '전직 스킬: 광역 심판' },
  // 궁수
  { id: 'multishot', classId: 'archer', name: '다중 사격', icon: '🏹', mp: 8, cooldown: 6, mult: 1.35, aoe: true, desc: '모든 적에게 화살 비' },
  { id: 'pierce', classId: 'archer', name: '관통 화살', icon: '🎯', mp: 7, cooldown: 5, mult: 2.4, desc: '한 적을 꿰뚫는 화살' },
  { id: 'windstep', classId: 'archer', name: '바람 걸음', icon: '🍃', mp: 8, cooldown: 10, mult: 0, heal: 0.22, desc: '체력 22% 회복' },
  { id: 'arrowrain', classId: 'archer', name: '화살비', icon: '🌧️', mp: 15, cooldown: 12, mult: 1.85, aoe: true, desc: '전직 스킬: 광역 화살비' },
  // r113 expansion: 4 more actives per class (index 4..7), 25 nodes/class.
  { id: 'chargeblade', classId: 'swordsman', name: '돌진 베기', icon: '➤', mp: 7, cooldown: 6, mult: 2.3, desc: '돌진하며 한 적을 벤다' },
  { id: 'swordwave', classId: 'swordsman', name: '검기 파동', icon: '≋', mp: 10, cooldown: 8, mult: 1.8, aoe: true, desc: '검기를 날려 광역 피해' },
  { id: 'bloodoath', classId: 'swordsman', name: '피의 맹세', icon: '♥', mp: 10, cooldown: 11, mult: 0, heal: 0.35, desc: '체력 28% 회복' },
  { id: 'heavensword', classId: 'swordsman', name: '천검 낙하', icon: '⚔', mp: 15, cooldown: 13, mult: 2.4, aoe: true, desc: '하늘에서 검을 떨어뜨린다' },
  { id: 'chainlightning', classId: 'mage', name: '번개 사슬', icon: 'ϟ', mp: 10, cooldown: 7, mult: 1.55, aoe: true, desc: '번개가 적 사이를 튄다' },
  { id: 'icespear', classId: 'mage', name: '얼음 창', icon: '❄', mp: 9, cooldown: 6, mult: 2.5, desc: '한 적에게 얼음 창' },
  { id: 'manaspring', classId: 'mage', name: '마나 샘', icon: '◎', mp: 11, cooldown: 12, mult: 0, shield: 0.38, desc: '최대 체력 38% 보호막' },
  { id: 'meteorshower', classId: 'mage', name: '유성우', icon: '☄', mp: 17, cooldown: 14, mult: 2.15, aoe: true, desc: '유성이 쏟아진다' },
  { id: 'earthslam', classId: 'guardian', name: '대지 강타', icon: '⬟', mp: 8, cooldown: 7, mult: 1.35, aoe: true, desc: '땅을 쳐 광역 피해' },
  { id: 'wallcharge', classId: 'guardian', name: '성벽 돌진', icon: '♜', mp: 8, cooldown: 6, mult: 1.85, desc: '방패를 앞세워 돌진' },
  { id: 'dawnprayer', classId: 'guardian', name: '여명 기도', icon: '☀', mp: 12, cooldown: 11, mult: 0, heal: 0.38, desc: '체력 38% 회복' },
  { id: 'lighthousejudge', classId: 'guardian', name: '등대 심판', icon: '✦', mp: 15, cooldown: 13, mult: 1.75, aoe: true, desc: '등대 빛으로 광역 심판' },
  { id: 'rapidshot', classId: 'archer', name: '속사', icon: '➶', mp: 7, cooldown: 5, mult: 2.0, desc: '빠르게 연달아 쏜다' },
  { id: 'poisonarrow', classId: 'archer', name: '독화살', icon: '☠', mp: 8, cooldown: 6, mult: 2.3, desc: '독 묻은 화살' },
  { id: 'snaretrap', classId: 'archer', name: '덫 설치', icon: '⬡', mp: 9, cooldown: 10, mult: 0, heal: 0.2, desc: '덫으로 시간을 벌며 체력 20% 회복' },
  { id: 'starsnipe', classId: 'archer', name: '별빛 저격', icon: '✦', mp: 14, cooldown: 12, mult: 2.9, desc: '별빛을 담은 저격' },
];
export const ADVANCED_SKILL_INDEX = 3; // 4th skill per class needs advancement

export interface PassiveDef {
  id: string; classId: ClassId; name: string; icon: string; desc: string;
  atkPct?: number; hpPct?: number; defPct?: number; critAdd?: number; spdAdd?: number;
}
export const PASSIVES: PassiveDef[] = [
  { id: 'p_blade', classId: 'swordsman', name: '검의 숙련', icon: '🗡️', desc: '공격 +6%/Lv', atkPct: 0.06 },
  { id: 'p_vital', classId: 'swordsman', name: '강인한 체력', icon: '❤️', desc: '체력 +8%/Lv', hpPct: 0.08 },
  { id: 'p_arcane', classId: 'mage', name: '비전 숙련', icon: '📖', desc: '공격 +7%/Lv', atkPct: 0.07 },
  { id: 'p_focus', classId: 'mage', name: '집중', icon: '🎯', desc: '치명타 +4%/Lv', critAdd: 0.04 },
  { id: 'p_iron', classId: 'guardian', name: '강철 피부', icon: '🛡️', desc: '방어 +10%/Lv', defPct: 0.10 },
  { id: 'p_fort', classId: 'guardian', name: '요새', icon: '🏰', desc: '체력 +10%/Lv', hpPct: 0.10 },
  { id: 'p_eagle', classId: 'archer', name: '매의 눈', icon: '🦅', desc: '치명타 +5%/Lv', critAdd: 0.05 },
  { id: 'p_swift', classId: 'archer', name: '신속', icon: '💨', desc: '속도 +6/Lv', spdAdd: 6 },
  // r110 B hybrid 9-node tree: 3 extra passives per class (index 2/3/4).
  { id: 'p_runeedge', classId: 'swordsman', name: '룬 각인', icon: '◆', desc: '공격 +4%/Lv', atkPct: 0.04 },
  { id: 'p_guardstance', classId: 'swordsman', name: '수호 자세', icon: '⬟', desc: '방어 +6%/Lv', defPct: 0.06 },
  { id: 'p_dawnwill', classId: 'swordsman', name: '새벽 의지', icon: '☀', desc: '체력 +6%/Lv', hpPct: 0.06 },
  { id: 'p_starlight', classId: 'mage', name: '별빛 공명', icon: '✦', desc: '공격 +5%/Lv', atkPct: 0.05 },
  { id: 'p_manaward', classId: 'mage', name: '마나 장벽', icon: '⬡', desc: '방어 +6%/Lv', defPct: 0.06 },
  { id: 'p_lifecircle', classId: 'mage', name: '생명 순환', icon: '◎', desc: '체력 +6%/Lv', hpPct: 0.06 },
  { id: 'p_counter', classId: 'guardian', name: '반격 태세', icon: '⚔', desc: '공격 +4%/Lv', atkPct: 0.04 },
  { id: 'p_lighthousewall', classId: 'guardian', name: '등대 방벽', icon: '♜', desc: '방어 +7%/Lv', defPct: 0.07 },
  { id: 'p_unyielding', classId: 'guardian', name: '불굴', icon: '♥', desc: '체력 +7%/Lv', hpPct: 0.07 },
  { id: 'p_hunter', classId: 'archer', name: '사냥꾼 본능', icon: '➶', desc: '공격 +5%/Lv', atkPct: 0.05 },
  { id: 'p_windcloak', classId: 'archer', name: '바람 망토', icon: '≋', desc: '방어 +5%/Lv', defPct: 0.05 },
  { id: 'p_forestlife', classId: 'archer', name: '숲의 생명', icon: '❀', desc: '체력 +6%/Lv', hpPct: 0.06 },
  // r112 node expansion: 6 more passives per class (index 5..10),
  // 15 nodes per class total. Modest values; equip cap stays 2.
  { id: 'p_dawnedge', classId: 'swordsman', name: '여명 검세', icon: '☀', desc: '공격 +4%/Lv', atkPct: 0.04 },
  { id: 'p_ironwill', classId: 'swordsman', name: '철의 의지', icon: '⬟', desc: '방어 +5%/Lv', defPct: 0.05 },
  { id: 'p_warriorheart', classId: 'swordsman', name: '전사의 심장', icon: '♥', desc: '체력 +5%/Lv', hpPct: 0.05 },
  { id: 'p_critblade', classId: 'swordsman', name: '예리한 검끝', icon: '✦', desc: '치명타 +3%/Lv', critAdd: 0.03 },
  { id: 'p_swiftblade', classId: 'swordsman', name: '질풍 검보', icon: '≋', desc: '속도 +4/Lv', spdAdd: 4 },
  { id: 'p_lighthouserune', classId: 'swordsman', name: '등대 룬', icon: '♜', desc: '공격 +3% · 체력 +3%/Lv', atkPct: 0.03, hpPct: 0.03 },
  { id: 'p_ember', classId: 'mage', name: '잔불 마력', icon: '♨', desc: '공격 +4%/Lv', atkPct: 0.04 },
  { id: 'p_frostward', classId: 'mage', name: '서리 장막', icon: '❄', desc: '방어 +5%/Lv', defPct: 0.05 },
  { id: 'p_manaheart', classId: 'mage', name: '마나 심장', icon: '♥', desc: '체력 +5%/Lv', hpPct: 0.05 },
  { id: 'p_arcaneeye', classId: 'mage', name: '비전의 눈', icon: '◎', desc: '치명타 +3%/Lv', critAdd: 0.03 },
  { id: 'p_galecast', classId: 'mage', name: '질풍 영창', icon: '≋', desc: '속도 +4/Lv', spdAdd: 4 },
  { id: 'p_starrune', classId: 'mage', name: '별 룬', icon: '✦', desc: '공격 +3% · 체력 +3%/Lv', atkPct: 0.03, hpPct: 0.03 },
  { id: 'p_oath', classId: 'guardian', name: '수호 서약', icon: '⬟', desc: '방어 +5%/Lv', defPct: 0.05 },
  { id: 'p_bulwark', classId: 'guardian', name: '성벽 체력', icon: '♜', desc: '체력 +6%/Lv', hpPct: 0.06 },
  { id: 'p_shieldedge', classId: 'guardian', name: '방패 날', icon: '⚔', desc: '공격 +4%/Lv', atkPct: 0.04 },
  { id: 'p_aegis', classId: 'guardian', name: '아이기스', icon: '⬡', desc: '방어 +4% · 체력 +3%/Lv', defPct: 0.04, hpPct: 0.03 },
  { id: 'p_steadfast', classId: 'guardian', name: '굳건함', icon: '♥', desc: '체력 +5%/Lv', hpPct: 0.05 },
  { id: 'p_dawnwall', classId: 'guardian', name: '여명 방벽', icon: '☀', desc: '방어 +4% · 공격 +3%/Lv', defPct: 0.04, atkPct: 0.03 },
  { id: 'p_sharpshot', classId: 'archer', name: '명사수', icon: '➶', desc: '공격 +4%/Lv', atkPct: 0.04 },
  { id: 'p_camouflage', classId: 'archer', name: '위장', icon: '❀', desc: '방어 +5%/Lv', defPct: 0.05 },
  { id: 'p_wildheart', classId: 'archer', name: '야생 심장', icon: '♥', desc: '체력 +5%/Lv', hpPct: 0.05 },
  { id: 'p_deadeye', classId: 'archer', name: '급소 조준', icon: '◎', desc: '치명타 +4%/Lv', critAdd: 0.04 },
  { id: 'p_tailwind', classId: 'archer', name: '순풍', icon: '≋', desc: '속도 +5/Lv', spdAdd: 5 },
  { id: 'p_moonarrow', classId: 'archer', name: '달빛 화살', icon: '☾', desc: '공격 +3% · 치명타 +2%/Lv', atkPct: 0.03, critAdd: 0.02 },
  // r113 expansion: 6 more passives per class (index 11..16).
  { id: 'p_bladedance', classId: 'swordsman', name: '검무 숙련', icon: '🌀', desc: '공격 +4%/Lv', atkPct: 0.04 },
  { id: 'p_stonebody', classId: 'swordsman', name: '돌몸', icon: '⬟', desc: '체력 +5%/Lv', hpPct: 0.05 },
  { id: 'p_parry', classId: 'swordsman', name: '받아치기', icon: '⚔', desc: '방어 +5%/Lv', defPct: 0.05 },
  { id: 'p_berserk', classId: 'swordsman', name: '광전사', icon: '♥', desc: '공격 +3% · 치명타 +2%/Lv', atkPct: 0.03, critAdd: 0.02 },
  { id: 'p_windstep2', classId: 'swordsman', name: '바람 보법', icon: '≋', desc: '속도 +5/Lv', spdAdd: 5 },
  { id: 'p_dawnchampion', classId: 'swordsman', name: '여명 투사', icon: '☀', desc: '공격 +4% · 체력 +4%/Lv', atkPct: 0.04, hpPct: 0.04 },
  { id: 'p_flameheart', classId: 'mage', name: '화염 심장', icon: '♨', desc: '공격 +4%/Lv', atkPct: 0.04 },
  { id: 'p_frostbody', classId: 'mage', name: '서리 몸', icon: '❄', desc: '체력 +5%/Lv', hpPct: 0.05 },
  { id: 'p_runicshield', classId: 'mage', name: '룬 보호막', icon: '⬡', desc: '방어 +5%/Lv', defPct: 0.05 },
  { id: 'p_stormmind', classId: 'mage', name: '폭풍 정신', icon: 'ϟ', desc: '치명타 +3%/Lv', critAdd: 0.03 },
  { id: 'p_swiftchant', classId: 'mage', name: '속영창', icon: '≋', desc: '속도 +5/Lv', spdAdd: 5 },
  { id: 'p_dawnsage', classId: 'mage', name: '여명 현자', icon: '☀', desc: '공격 +4% · 체력 +4%/Lv', atkPct: 0.04, hpPct: 0.04 },
  { id: 'p_ironwall', classId: 'guardian', name: '철벽', icon: '♜', desc: '방어 +6%/Lv', defPct: 0.06 },
  { id: 'p_giantheart', classId: 'guardian', name: '거인 심장', icon: '♥', desc: '체력 +6%/Lv', hpPct: 0.06 },
  { id: 'p_thorns', classId: 'guardian', name: '가시 갑옷', icon: '⚔', desc: '공격 +4%/Lv', atkPct: 0.04 },
  { id: 'p_sacredward', classId: 'guardian', name: '성스러운 수호', icon: '✦', desc: '방어 +4% · 체력 +4%/Lv', defPct: 0.04, hpPct: 0.04 },
  { id: 'p_heavystep', classId: 'guardian', name: '묵직한 발걸음', icon: '⬟', desc: '속도 +3/Lv', spdAdd: 3 },
  { id: 'p_lighthousekeeper', classId: 'guardian', name: '등대지기', icon: '☀', desc: '체력 +5% · 방어 +4%/Lv', hpPct: 0.05, defPct: 0.04 },
  { id: 'p_windarrow', classId: 'archer', name: '바람 화살', icon: '➶', desc: '공격 +4%/Lv', atkPct: 0.04 },
  { id: 'p_foreststep', classId: 'archer', name: '숲 발걸음', icon: '❀', desc: '속도 +5/Lv', spdAdd: 5 },
  { id: 'p_leatherward', classId: 'archer', name: '가죽 수호', icon: '⬟', desc: '방어 +5%/Lv', defPct: 0.05 },
  { id: 'p_hawkeye2', classId: 'archer', name: '매눈', icon: '◎', desc: '치명타 +4%/Lv', critAdd: 0.04 },
  { id: 'p_wildvital', classId: 'archer', name: '야생 활력', icon: '♥', desc: '체력 +5%/Lv', hpPct: 0.05 },
  { id: 'p_dawnranger', classId: 'archer', name: '여명 레인저', icon: '☀', desc: '공격 +4% · 속도 +3/Lv', atkPct: 0.04, spdAdd: 3 },
];
export const MAX_SKILL_LEVEL = 3;
export const MAX_EQUIP_ACTIVE = 3;
export const MAX_EQUIP_PASSIVE = 2;

// ---------- equipment ----------
export type SlotId = 'weapon' | 'helmet' | 'armor' | 'boots' | 'ring' | 'necklace';
export const SLOT_NAMES: Record<SlotId, string> = {
  weapon: '무기', helmet: '투구', armor: '갑옷', boots: '신발', ring: '반지', necklace: '목걸이',
};
export interface ItemDef {
  id: string; name: string; slot: SlotId; atk: number; def: number; hp: number;
  grade: string; setId?: string; tier?: number;
}
export const ITEMS: Record<string, ItemDef> = {
  sword1: { id: 'sword1', name: '초원의 검', slot: 'weapon', atk: 6, def: 0, hp: 0, grade: '일반', setId: 'meadow' },
  sword2: { id: 'sword2', name: '룬 각인 검', slot: 'weapon', atk: 13, def: 0, hp: 0, grade: '희귀', setId: 'dawn' },
  staff1: { id: 'staff1', name: '새싹 지팡이', slot: 'weapon', atk: 7, def: 0, hp: 0, grade: '일반', setId: 'meadow' },
  bow1: { id: 'bow1', name: '바람 활', slot: 'weapon', atk: 7, def: 0, hp: 0, grade: '일반', setId: 'meadow' },
  armor1: { id: 'armor1', name: '가죽 갑옷', slot: 'armor', atk: 0, def: 5, hp: 10, grade: '일반', setId: 'meadow' },
  armor2: { id: 'armor2', name: '등대 수호 갑옷', slot: 'armor', atk: 0, def: 11, hp: 30, grade: '희귀', setId: 'dawn' },
  helm1: { id: 'helm1', name: '가죽 모자', slot: 'helmet', atk: 0, def: 3, hp: 8, grade: '일반', setId: 'meadow' },
  helm2: { id: 'helm2', name: '여명 투구', slot: 'helmet', atk: 2, def: 7, hp: 22, grade: '희귀', setId: 'dawn' },
  boots1: { id: 'boots1', name: '여행자 신발', slot: 'boots', atk: 0, def: 2, hp: 6, grade: '일반', setId: 'meadow' },
  boots2: { id: 'boots2', name: '여명 장화', slot: 'boots', atk: 1, def: 5, hp: 18, grade: '희귀', setId: 'dawn' },
  ring1: { id: 'ring1', name: '이슬 반지', slot: 'ring', atk: 3, def: 0, hp: 0, grade: '일반' },
  ring2: { id: 'ring2', name: '룬 반지', slot: 'ring', atk: 7, def: 1, hp: 0, grade: '희귀' },
  neck1: { id: 'neck1', name: '꽃 목걸이', slot: 'necklace', atk: 0, def: 1, hp: 20, grade: '일반' },
  neck2: { id: 'neck2', name: '등대 목걸이', slot: 'necklace', atk: 3, def: 2, hp: 45, grade: '희귀' },
};
Object.assign(ITEMS, {
  forestSword: { id: 'forestSword', name: '숲지기 검', slot: 'weapon', atk: 36, def: 0, hp: 25, grade: '희귀', setId: 'forest' },
  forestArmor: { id: 'forestArmor', name: '이끼 갑옷', slot: 'armor', atk: 0, def: 31, hp: 114, grade: '희귀', setId: 'forest' },
  forestHelm: { id: 'forestHelm', name: '숲의 왕관', slot: 'helmet', atk: 6, def: 19, hp: 72, grade: '희귀', setId: 'forest' },
  forestBoots: { id: 'forestBoots', name: '덩굴 장화', slot: 'boots', atk: 3, def: 14, hp: 62, grade: '희귀', setId: 'forest' },
  desertSword: { id: 'desertSword', name: '태양 유적 검', slot: 'weapon', atk: 71, def: 5, hp: 43, grade: '영웅', setId: 'desert' },
  desertArmor: { id: 'desertArmor', name: '황금 유적 갑옷', slot: 'armor', atk: 0, def: 61, hp: 220, grade: '영웅', setId: 'desert' },
  desertHelm: { id: 'desertHelm', name: '태양 투구', slot: 'helmet', atk: 15, def: 40, hp: 147, grade: '영웅', setId: 'desert' },
  desertBoots: { id: 'desertBoots', name: '모래바람 장화', slot: 'boots', atk: 9, def: 29, hp: 122, grade: '영웅', setId: 'desert' },
  snowSword: { id: 'snowSword', name: '빙결 룬검', slot: 'weapon', atk: 114, def: 8, hp: 72, grade: '영웅', setId: 'snow' },
  snowArmor: { id: 'snowArmor', name: '설원 수호 갑옷', slot: 'armor', atk: 0, def: 97, hp: 368, grade: '영웅', setId: 'snow' },
  snowHelm: { id: 'snowHelm', name: '서리 왕관', slot: 'helmet', atk: 23, def: 64, hp: 237, grade: '영웅', setId: 'snow' },
  snowBoots: { id: 'snowBoots', name: '눈보라 장화', slot: 'boots', atk: 14, def: 47, hp: 195, grade: '영웅', setId: 'snow' },
  abyssSword: { id: 'abyssSword', name: '심연 룬검', slot: 'weapon', atk: 68, def: 5, hp: 45, grade: '전설', setId: 'abyss' },
  abyssArmor: { id: 'abyssArmor', name: '심연 군주 갑옷', slot: 'armor', atk: 4, def: 58, hp: 230, grade: '전설', setId: 'abyss' },
  abyssHelm: { id: 'abyssHelm', name: '심연 왕관', slot: 'helmet', atk: 15, def: 39, hp: 150, grade: '전설', setId: 'abyss' },
  abyssBoots: { id: 'abyssBoots', name: '공허 장화', slot: 'boots', atk: 9, def: 29, hp: 120, grade: '전설', setId: 'abyss' },
  abyssRing: { id: 'abyssRing', name: '심연 룬 반지', slot: 'ring', atk: 18, def: 4, hp: 60, grade: '전설', setId: 'abyss' },
  abyssNeck: { id: 'abyssNeck', name: '새벽 등대 목걸이', slot: 'necklace', atk: 10, def: 8, hp: 180, grade: '전설', setId: 'abyss' },
  canyonSword: { id: 'canyonSword', name: '협곡 룬검', slot: 'weapon', atk: 213, def: 14, hp: 139, grade: '신화', setId: 'canyon' },
  canyonArmor: { id: 'canyonArmor', name: '붉은 협곡 갑옷', slot: 'armor', atk: 12, def: 181, hp: 720, grade: '신화', setId: 'canyon' },
  canyonHelm: { id: 'canyonHelm', name: '거신 왕관', slot: 'helmet', atk: 46, def: 120, hp: 464, grade: '신화', setId: 'canyon' },
  canyonBoots: { id: 'canyonBoots', name: '협곡 질주 장화', slot: 'boots', atk: 28, def: 90, hp: 371, grade: '신화', setId: 'canyon' },
  canyonRing: { id: 'canyonRing', name: '협곡 룬 반지', slot: 'ring', atk: 55, def: 14, hp: 186, grade: '신화', setId: 'canyon' },
  canyonNeck: { id: 'canyonNeck', name: '새벽 협곡 목걸이', slot: 'necklace', atk: 32, def: 26, hp: 558, grade: '신화', setId: 'canyon' },
  ruinsSword: { id: 'ruinsSword', name: '황혼 룬검', slot: 'weapon', atk: 241, def: 16, hp: 165, grade: '신화', setId: 'ruins' },
  ruinsArmor: { id: 'ruinsArmor', name: '황혼 기사 갑옷', slot: 'armor', atk: 14, def: 204, hp: 827, grade: '신화', setId: 'ruins' },
  ruinsHelm: { id: 'ruinsHelm', name: '폐허 군주 왕관', slot: 'helmet', atk: 53, def: 137, hp: 534, grade: '신화', setId: 'ruins' },
  ruinsBoots: { id: 'ruinsBoots', name: '황혼 질주 장화', slot: 'boots', atk: 31, def: 103, hp: 428, grade: '신화', setId: 'ruins' },
  ruinsRing: { id: 'ruinsRing', name: '황혼 룬 반지', slot: 'ring', atk: 64, def: 16, hp: 214, grade: '신화', setId: 'ruins' },
  ruinsNeck: { id: 'ruinsNeck', name: '새벽 황혼 목걸이', slot: 'necklace', atk: 37, def: 30, hp: 641, grade: '신화', setId: 'ruins' },
  plateauSword: { id: 'plateauSword', name: '별빛 룬검', slot: 'weapon', atk: 278, def: 18, hp: 190, grade: '신화', setId: 'plateau' },
  plateauArmor: { id: 'plateauArmor', name: '별빛 기사 갑옷', slot: 'armor', atk: 16, def: 235, hp: 952, grade: '신화', setId: 'plateau' },
  plateauHelm: { id: 'plateauHelm', name: '파수꾼 왕관', slot: 'helmet', atk: 61, def: 158, hp: 614, grade: '신화', setId: 'plateau' },
  plateauBoots: { id: 'plateauBoots', name: '별빛 질주 장화', slot: 'boots', atk: 36, def: 119, hp: 492, grade: '신화', setId: 'plateau' },
  plateauRing: { id: 'plateauRing', name: '별빛 룬 반지', slot: 'ring', atk: 74, def: 18, hp: 246, grade: '신화', setId: 'plateau' },
  plateauNeck: { id: 'plateauNeck', name: '새벽 별빛 목걸이', slot: 'necklace', atk: 43, def: 35, hp: 738, grade: '신화', setId: 'plateau' },
  citadelSword: { id: 'citadelSword', name: '월광 검', slot: 'weapon', atk: 361, def: 23, hp: 247, grade: '신화', setId: 'citadel', tier: 1 },
  citadelHelm: { id: 'citadelHelm', name: '월광 투구', slot: 'helmet', atk: 79, def: 205, hp: 798, grade: '신화', setId: 'citadel', tier: 1 },
  citadelArmor: { id: 'citadelArmor', name: '월광 갑옷', slot: 'armor', atk: 21, def: 306, hp: 1238, grade: '신화', setId: 'citadel', tier: 1 },
  citadelBoots: { id: 'citadelBoots', name: '월광 장화', slot: 'boots', atk: 47, def: 155, hp: 640, grade: '신화', setId: 'citadel', tier: 1 },
  citadelRing: { id: 'citadelRing', name: '월광 반지', slot: 'ring', atk: 96, def: 23, hp: 320, grade: '신화', setId: 'citadel', tier: 1 },
  citadelNeck: { id: 'citadelNeck', name: '월광 목걸이', slot: 'necklace', atk: 56, def: 46, hp: 959, grade: '신화', setId: 'citadel', tier: 1 },
  trenchSword: { id: 'trenchSword', name: '성해 검', slot: 'weapon', atk: 473, def: 31, hp: 323, grade: '신화', setId: 'trench', tier: 2 },
  trenchHelm: { id: 'trenchHelm', name: '성해 투구', slot: 'helmet', atk: 104, def: 269, hp: 1044, grade: '신화', setId: 'trench', tier: 2 },
  trenchArmor: { id: 'trenchArmor', name: '성해 갑옷', slot: 'armor', atk: 27, def: 400, hp: 1618, grade: '신화', setId: 'trench', tier: 2 },
  trenchBoots: { id: 'trenchBoots', name: '성해 장화', slot: 'boots', atk: 61, def: 202, hp: 836, grade: '신화', setId: 'trench', tier: 2 },
  trenchRing: { id: 'trenchRing', name: '성해 반지', slot: 'ring', atk: 126, def: 31, hp: 418, grade: '신화', setId: 'trench', tier: 2 },
  trenchNeck: { id: 'trenchNeck', name: '성해 목걸이', slot: 'necklace', atk: 73, def: 60, hp: 1255, grade: '신화', setId: 'trench', tier: 2 },
  forgeSword: { id: 'forgeSword', name: '용금 검', slot: 'weapon', atk: 612, def: 40, hp: 418, grade: '신화', setId: 'forge', tier: 3 },
  forgeHelm: { id: 'forgeHelm', name: '용금 투구', slot: 'helmet', atk: 134, def: 348, hp: 1351, grade: '신화', setId: 'forge', tier: 3 },
  forgeArmor: { id: 'forgeArmor', name: '용금 갑옷', slot: 'armor', atk: 35, def: 517, hp: 2094, grade: '신화', setId: 'forge', tier: 3 },
  forgeBoots: { id: 'forgeBoots', name: '용금 장화', slot: 'boots', atk: 79, def: 262, hp: 1082, grade: '신화', setId: 'forge', tier: 3 },
  forgeRing: { id: 'forgeRing', name: '용금 반지', slot: 'ring', atk: 163, def: 40, hp: 541, grade: '신화', setId: 'forge', tier: 3 },
  forgeNeck: { id: 'forgeNeck', name: '용금 목걸이', slot: 'necklace', atk: 95, def: 77, hp: 1624, grade: '신화', setId: 'forge', tier: 3 },
  stormSword: { id: 'stormSword', name: '폭풍 검', slot: 'weapon', atk: 792, def: 51, hp: 542, grade: '초월', setId: 'storm', tier: 4 },
  stormHelm: { id: 'stormHelm', name: '폭풍 투구', slot: 'helmet', atk: 174, def: 450, hp: 1750, grade: '초월', setId: 'storm', tier: 4 },
  stormArmor: { id: 'stormArmor', name: '폭풍 갑옷', slot: 'armor', atk: 46, def: 670, hp: 2713, grade: '초월', setId: 'storm', tier: 4 },
  stormBoots: { id: 'stormBoots', name: '폭풍 장화', slot: 'boots', atk: 103, def: 339, hp: 1402, grade: '초월', setId: 'storm', tier: 4 },
  stormRing: { id: 'stormRing', name: '폭풍 반지', slot: 'ring', atk: 211, def: 51, hp: 701, grade: '초월', setId: 'storm', tier: 4 },
  stormNeck: { id: 'stormNeck', name: '폭풍 목걸이', slot: 'necklace', atk: 123, def: 100, hp: 2103, grade: '초월', setId: 'storm', tier: 4 },
  templeSword: { id: 'templeSword', name: '태초 검', slot: 'weapon', atk: 1029, def: 67, hp: 703, grade: '초월', setId: 'temple', tier: 5 },
  templeHelm: { id: 'templeHelm', name: '태초 투구', slot: 'helmet', atk: 226, def: 585, hp: 2272, grade: '초월', setId: 'temple', tier: 5 },
  templeArmor: { id: 'templeArmor', name: '태초 갑옷', slot: 'armor', atk: 59, def: 870, hp: 3522, grade: '초월', setId: 'temple', tier: 5 },
  templeBoots: { id: 'templeBoots', name: '태초 장화', slot: 'boots', atk: 133, def: 440, hp: 1820, grade: '초월', setId: 'temple', tier: 5 },
  templeRing: { id: 'templeRing', name: '태초 반지', slot: 'ring', atk: 274, def: 67, hp: 910, grade: '초월', setId: 'temple', tier: 5 },
  templeNeck: { id: 'templeNeck', name: '태초 목걸이', slot: 'necklace', atk: 159, def: 130, hp: 2731, grade: '초월', setId: 'temple', tier: 5 },
  transcendentSword: { id: 'transcendentSword', name: '초월신 검', slot: 'weapon', atk: 1279, def: 83, hp: 874, grade: '초월', setId: 'transcendent', tier: 6 },
  transcendentHelm: { id: 'transcendentHelm', name: '초월신 투구', slot: 'helmet', atk: 281, def: 727, hp: 2824, grade: '초월', setId: 'transcendent', tier: 6 },
  transcendentArmor: { id: 'transcendentArmor', name: '초월신 갑옷', slot: 'armor', atk: 74, def: 1081, hp: 4379, grade: '초월', setId: 'transcendent', tier: 6 },
  transcendentBoots: { id: 'transcendentBoots', name: '초월신 장화', slot: 'boots', atk: 166, def: 547, hp: 2263, grade: '초월', setId: 'transcendent', tier: 6 },
  transcendentRing: { id: 'transcendentRing', name: '초월신 반지', slot: 'ring', atk: 340, def: 83, hp: 1132, grade: '초월', setId: 'transcendent', tier: 6 },
  transcendentNeck: { id: 'transcendentNeck', name: '초월신 목걸이', slot: 'necklace', atk: 198, def: 161, hp: 3395, grade: '초월', setId: 'transcendent', tier: 6 },
} as Record<string, ItemDef>);
export const SETS: Record<string, { name: string; two: string; four: string }> = {
  meadow: { name: '초원 세트', two: '공격 +5%', four: '체력 +10%' },
  dawn: { name: '여명 세트', two: '공격 +10%', four: '체력 +18%, 방어 +10%' },
  forest: { name: '숲지기 세트', two: '공격 +12%', four: '체력 +20%, 방어 +12%' },
  desert: { name: '태양 유적 세트', two: '공격 +16%', four: '체력 +24%, 방어 +15%' },
  snow: { name: '설원 수호 세트', two: '공격 +20%', four: '체력 +30%, 방어 +20%' },
  abyss: { name: '심연 룬 세트', two: '공격 +28%', four: '체력 +40%, 방어 +28%' },
  canyon: { name: '붉은 협곡 세트', two: '공격 +36%', four: '체력 +50%, 방어 +36%' },
  ruins: { name: '황혼 폐허 세트', two: '공격 +44%', four: '체력 +60%, 방어 +44%' },
  plateau: { name: '별빛 고원 세트', two: '공격 +52%', four: '체력 +70%, 방어 +52%' },
  citadel: { name: '월광 세트', two: '공격 +60%', four: '체력 +80%, 방어 +60%' },
  trench: { name: '성해 세트', two: '공격 +68%', four: '체력 +90%, 방어 +68%' },
  forge: { name: '용금 세트', two: '공격 +76%', four: '체력 +100%, 방어 +76%' },
  storm: { name: '폭풍 세트', two: '공격 +84%', four: '체력 +110%, 방어 +84%, 치명 +3%' },
  temple: { name: '태초 세트', two: '공격 +92%', four: '체력 +120%, 방어 +92%, 치명 +5%' },
  transcendent: { name: '초월신 세트', two: '공격 +100%', four: '체력 +130%, 방어 +100%, 치명 +6%, 보스 피해 +8%' },
};
export const DROP_POOL_NORMAL = ['sword1', 'staff1', 'bow1', 'armor1', 'helm1', 'boots1', 'ring1', 'neck1'];
export const DROP_POOL_BOSS = ['sword2', 'armor2', 'helm2', 'boots2', 'ring2', 'neck2'];
export const REGION_DROPS: Record<string, { normal: string[]; boss: string[] }> = {
  meadow: { normal: DROP_POOL_NORMAL, boss: DROP_POOL_BOSS },
  forest: { normal: ['forestSword', 'forestArmor', 'forestHelm', 'forestBoots', 'ring2', 'neck2'], boss: ['forestSword', 'forestArmor', 'forestHelm', 'forestBoots'] },
  desert: { normal: ['desertSword', 'desertArmor', 'desertHelm', 'desertBoots', 'ring2', 'neck2'], boss: ['desertSword', 'desertArmor', 'desertHelm', 'desertBoots'] },
  snow: { normal: ['snowSword', 'snowArmor', 'snowHelm', 'snowBoots', 'ring2', 'neck2'], boss: ['snowSword', 'snowArmor', 'snowHelm', 'snowBoots'] },
  dungeon: { normal: ['abyssSword', 'abyssArmor', 'abyssHelm', 'abyssBoots', 'abyssRing', 'abyssNeck'], boss: ['abyssSword', 'abyssArmor', 'abyssHelm', 'abyssBoots', 'abyssRing', 'abyssNeck'] },
  canyon: { normal: ['canyonSword', 'canyonArmor', 'canyonHelm', 'canyonBoots', 'canyonRing', 'canyonNeck'], boss: ['canyonSword', 'canyonArmor', 'canyonHelm', 'canyonBoots', 'canyonRing', 'canyonNeck'] },
  ruins: { normal: ['ruinsSword', 'ruinsArmor', 'ruinsHelm', 'ruinsBoots', 'ruinsRing', 'ruinsNeck'], boss: ['ruinsSword', 'ruinsArmor', 'ruinsHelm', 'ruinsBoots', 'ruinsRing', 'ruinsNeck'] },
  plateau: { normal: ['plateauSword', 'plateauHelm', 'plateauArmor', 'plateauBoots', 'plateauRing', 'plateauNeck'], boss: ['plateauSword', 'plateauHelm', 'plateauArmor', 'plateauBoots', 'plateauRing', 'plateauNeck'] },
  citadel: { normal: ['citadelSword', 'citadelHelm', 'citadelArmor', 'citadelBoots', 'citadelRing', 'citadelNeck'], boss: ['citadelSword', 'citadelHelm', 'citadelArmor', 'citadelBoots', 'citadelRing', 'citadelNeck'] },
  trench: { normal: ['trenchSword', 'trenchHelm', 'trenchArmor', 'trenchBoots', 'trenchRing', 'trenchNeck'], boss: ['trenchSword', 'trenchHelm', 'trenchArmor', 'trenchBoots', 'trenchRing', 'trenchNeck'] },
  forge: { normal: ['forgeSword', 'forgeHelm', 'forgeArmor', 'forgeBoots', 'forgeRing', 'forgeNeck'], boss: ['forgeSword', 'forgeHelm', 'forgeArmor', 'forgeBoots', 'forgeRing', 'forgeNeck'] },
  storm: { normal: ['stormSword', 'stormHelm', 'stormArmor', 'stormBoots', 'stormRing', 'stormNeck'], boss: ['stormSword', 'stormHelm', 'stormArmor', 'stormBoots', 'stormRing', 'stormNeck'] },
  temple: { normal: ['templeSword', 'templeHelm', 'templeArmor', 'templeBoots', 'templeRing', 'templeNeck'], boss: ['templeSword', 'templeHelm', 'templeArmor', 'templeBoots', 'templeRing', 'templeNeck'] },
};

// ---------- companions ----------
export type RoleId = 'tank' | 'dps' | 'healer' | 'support';
export interface CompanionDef {
  id: string; name: string; role: RoleId; roleName: string; sprite: string;
  desc: string; cost: number; unlockLevel: number; unlockHint: string; hpMult: number; atkMult: number; defMult: number; spd: number;
}
export const COMPANIONS: CompanionDef[] = [
  { id: 'ria', name: '리아', role: 'healer', roleName: '힐러', sprite: 'comp-ria',
    desc: '마을의 치유사. 아군 체력이 낮으면 회복한다', cost: 0, unlockLevel: 20, unlockHint: 'Lv.20 재회 후 합류 (초원 마을의 치유사)', hpMult: 0.8, atkMult: 0.55, defMult: 0.8, spd: 58 },
  { id: 'kai', name: '카이', role: 'dps', roleName: '딜러', sprite: 'comp-kai',
    desc: '떠돌이 소서러. 광역 마법으로 적을 쓸어버린다', cost: 200, unlockLevel: 30, unlockHint: '서리 설원에서 조난한 카이 구조', hpMult: 0.85, atkMult: 0.95, defMult: 0.75, spd: 64 },
  { id: 'somi', name: '솜이', role: 'support', roleName: '서포터', sprite: 'comp-somi',
    desc: '룬을 읽는 비숑 프리제. 아군 공격을 강화한다', cost: 100, unlockLevel: 1, unlockHint: '모험 시작부터 함께하는 작은 서포터', hpMult: 0.7, atkMult: 0.45, defMult: 0.9, spd: 78 },
];
export const MAX_PARTY = 4; // hero + up to 3 companions

// ---------- idle ----------
export const IDLE_CAP_HOURS = 36;

export type QuestStage = 'talk' | 'hunt' | 'boss' | 'light' | 'done';
export const QUEST_TEXT: Record<QuestStage, string> = {
  talk: '마을의 리아와 이야기하기',
  hunt: '초원 몬스터 처치',
  boss: '유적의 등대 수호자 처치',
  light: '룬 등대에 불 켜기',
  done: '새벽 초원에 빛이 돌아왔다!',
};
// Meadow pacing: 30 hunt kills (multi-mob battles) + raised meadow EXP puts
// the boss quest at about Lv.8-9; boss + lighthouse rewards reach Lv.10 so
// the forest gate opens with no dead zone.
export const HUNT_GOAL = 30;
export const LIGHTHOUSE_EXP = 6500;


// ---------- Phase 3: regions / quests / dungeon / builds ----------
export type RegionId = 'meadow' | 'forest' | 'desert' | 'snow' | 'dungeon' | 'canyon' | 'ruins' | 'plateau' | 'citadel' | 'trench' | 'forge' | 'storm' | 'temple';
export interface RegionDef {
  id: RegionId; name: string; y0: number; y1: number; entrance: { x: number; y: number };
  recommendedLevel: number; bossId: string; unlockText: string;
  minimap: string; minimapAccent: string; portal: { x: number; y: number };
  levelCap?: number; scale?: ScaleRates; chainRate?: number; rangeLabel?: string; npcName?: string;
}
export const REGIONS: RegionDef[] = [
  { id: 'meadow', name: '새벽 초원', y0: 0, y1: 2340, entrance: { x: 430, y: 1010 }, recommendedLevel: 1,
    bossId: 'boss', unlockText: '처음부터 개방', minimap: '#5d9c4a', minimapAccent: '#3f7d38', portal: { x: 1240, y: 2240 } },
  { id: 'forest', name: '안개숲', y0: 2340, y1: 3510, entrance: { x: 780, y: 2770 }, recommendedLevel: 10,
    bossId: 'forestBoss', unlockText: '새벽 초원 등대 재점화', minimap: '#245c38', minimapAccent: '#123d27', portal: { x: 1240, y: 3410 } },
  { id: 'desert', name: '태양 유적 사막', y0: 3510, y1: 4680, entrance: { x: 780, y: 3940 }, recommendedLevel: 20,
    bossId: 'desertBoss', unlockText: '숲의 고대 엔트 처치', minimap: '#dfb765', minimapAccent: '#b9853d', portal: { x: 1240, y: 4580 } },
  { id: 'snow', name: '서리 설원', y0: 4680, y1: 5850, entrance: { x: 780, y: 5110 }, recommendedLevel: 30,
    bossId: 'snowBoss', unlockText: '모래무덤 리치 처치', minimap: '#dceef8', minimapAccent: '#8fc3dd', portal: { x: 1240, y: 5750 } },
  { id: 'dungeon', name: '룬 심연 던전', y0: 5850, y1: 7020, entrance: { x: 780, y: 6280 }, recommendedLevel: 40,
    bossId: 'dungeonBoss', unlockText: '빙결 골렘 처치', minimap: '#343a4a', minimapAccent: '#6b4fa1', portal: { x: 1240, y: 6920 } },
  { id: 'canyon', name: '룬 협곡', y0: 7020, y1: 8190, entrance: { x: 780, y: 7450 }, recommendedLevel: 50,
    bossId: 'canyonBoss', unlockText: '심연의 룬 군주 처치', minimap: '#b85c38', minimapAccent: '#7d3a22', portal: { x: 1240, y: 8090 } },
  { id: 'ruins', name: '황혼 폐허', y0: 8190, y1: 9360, entrance: { x: 780, y: 8620 }, recommendedLevel: 60,
    bossId: 'ruinsBoss', unlockText: '협곡의 룬 거신 처치', minimap: '#6b5578', minimapAccent: '#3d2f4a', portal: { x: 1240, y: 9260 } },
  { id: 'plateau', name: '별빛 고원', y0: 9360, y1: 10530, entrance: { x: 780, y: 9790 }, recommendedLevel: 70,
    bossId: 'plateauBoss', unlockText: '황혼의 폐허 군주 처치', minimap: '#2e4a7a', minimapAccent: '#16283f', portal: { x: 1240, y: 10430 },
    levelCap: 100, rangeLabel: '70-100' },
  { id: 'citadel', name: '달빛 성채', y0: 10530, y1: 11700, entrance: { x: 780, y: 10960 }, recommendedLevel: 100,
    bossId: 'citadelBoss', unlockText: '별의 파수꾼 처치', minimap: '#3d3f6e', minimapAccent: '#c9d4ff', portal: { x: 1240, y: 11600 },
    levelCap: 120, scale: ENDGAME_RATES, chainRate: 0.25, rangeLabel: '100-120', npcName: '달빛 파수자 셀라' },
  { id: 'trench', name: '별바다 해구', y0: 11700, y1: 12870, entrance: { x: 780, y: 12130 }, recommendedLevel: 120,
    bossId: 'trenchBoss', unlockText: '월영 성주 셀린 처치', minimap: '#1d5c6e', minimapAccent: '#7af0e0', portal: { x: 1240, y: 12770 },
    levelCap: 140, scale: ENDGAME_RATES, chainRate: 0.25, rangeLabel: '120-140', npcName: '해구 탐색가 하린' },
  { id: 'forge', name: '용암 대장간', y0: 12870, y1: 14040, entrance: { x: 780, y: 13300 }, recommendedLevel: 140,
    bossId: 'forgeBoss', unlockText: '별바다 포식자 나하르 처치', minimap: '#7a2a1a', minimapAccent: '#ffb347', portal: { x: 1240, y: 13940 },
    levelCap: 160, scale: ENDGAME_RATES, chainRate: 0.25, rangeLabel: '140-160', npcName: '대장간 기공 토른' },
  { id: 'storm', name: '폭풍 유적', y0: 14040, y1: 15210, entrance: { x: 780, y: 14470 }, recommendedLevel: 160,
    bossId: 'stormBoss', unlockText: '대장장이 거신 포르곤 처치', minimap: '#3a3f7a', minimapAccent: '#fff3a8', portal: { x: 1240, y: 15110 },
    levelCap: 180, scale: ENDGAME_RATES, chainRate: 0.25, rangeLabel: '160-180', npcName: '폭풍 관측자 벨' },
  { id: 'temple', name: '태초의 신전', y0: 15210, y1: 16380, entrance: { x: 780, y: 15640 }, recommendedLevel: 180,
    bossId: 'templeBoss', unlockText: '폭풍의 눈 조른 처치', minimap: '#8a8f9e', minimapAccent: '#ffe9a8', portal: { x: 1240, y: 16280 },
    levelCap: 200, scale: ENDGAME_RATES, chainRate: 0.25, rangeLabel: '180-200', npcName: '신전 수호 사제 아린' },
];
// Stage 21 batch2 [21-1]: temple 입장 좌표(780,15640)와 주간 레이드 제단이
// 정확히 겹쳐 '태초신 제단 (주간 레이드)' 라벨이 영웅 이름표를 가리던 결함 수정.
// 제단을 입장점에서 160px 아래(y0+590)로 분리해 진입 즉시 라벨이 겹치지 않는다.
export const TEMPLE_RAID_ALTAR_OFFSET = { x: 780, dy: 590 } as const;
export const regionById = (id: RegionId): RegionDef => REGIONS.find(r => r.id === id)!;
export const regionAtY = (y: number): RegionDef => REGIONS.find(r => y >= r.y0 && y < r.y1) ?? REGIONS[REGIONS.length - 1];

export type QuestKind = 'main' | 'sub' | 'explore' | 'daily';
export interface QuestDef {
  id: string; kind: QuestKind; title: string; desc: string; counter: string; goal: number;
  gold: number; exp: number; essence: number; unlockLevel: number; regionId?: RegionId;
}
export const QUESTS: QuestDef[] = [
  { id: 'main_forest', kind: 'main', title: '안개숲의 등대길', desc: '숲의 고대 엔트 처치', counter: 'boss_forest', goal: 1, gold: 968, exp: 1129, essence: 49, unlockLevel: 10, regionId: 'forest' },
  { id: 'main_desert', kind: 'main', title: '태양 유적의 봉인', desc: '모래무덤 리치 처치', counter: 'boss_desert', goal: 1, gold: 2098, exp: 2517, essence: 94, unlockLevel: 20, regionId: 'desert' },
  { id: 'main_snow', kind: 'main', title: '서리 설원의 심장', desc: '빙결 골렘 처치', counter: 'boss_snow', goal: 1, gold: 3557, exp: 4268, essence: 154, unlockLevel: 30, regionId: 'snow' },
  { id: 'main_dungeon', kind: 'main', title: '심연의 룬 군주', desc: '심연의 룬 군주 처치', counter: 'boss_dungeon', goal: 1, gold: 6350, exp: 7619, essence: 254, unlockLevel: 40, regionId: 'dungeon' },
  { id: 'main_canyon', kind: 'main', title: '붉은 협곡의 거신', desc: '협곡의 룬 거신 처치', counter: 'boss_canyon', goal: 1, gold: 9288, exp: 11610, essence: 371, unlockLevel: 50, regionId: 'canyon' },
  { id: 'main_ruins', kind: 'main', title: '황혼 폐허의 군주', desc: '황혼의 폐허 군주 처치', counter: 'boss_ruins', goal: 1, gold: 15547, exp: 19434, essence: 506, unlockLevel: 60, regionId: 'ruins' },
  { id: 'main_plateau', kind: 'main', title: '별빛 고원의 파수꾼', desc: '별의 파수꾼 처치', counter: 'boss_plateau', goal: 1, gold: 24800, exp: 31000, essence: 680, unlockLevel: 70, regionId: 'plateau' },
  { id: 'main_citadel', kind: 'main', title: '달빛 성채의 월영 성주', desc: '월영 성주 셀린 처치', counter: 'boss_citadel', goal: 1, gold: 120000, exp: 156800, essence: 100, unlockLevel: 100, regionId: 'citadel' },
  { id: 'main_trench', kind: 'main', title: '별바다 해구의 포식자', desc: '별바다 포식자 나하르 처치', counter: 'boss_trench', goal: 1, gold: 210000, exp: 240000, essence: 200, unlockLevel: 120, regionId: 'trench' },
  { id: 'main_forge', kind: 'main', title: '용암 대장간의 거신', desc: '대장장이 거신 포르곤 처치', counter: 'boss_forge', goal: 1, gold: 360000, exp: 352000, essence: 300, unlockLevel: 140, regionId: 'forge' },
  { id: 'main_storm', kind: 'main', title: '폭풍 유적의 눈', desc: '폭풍의 눈 조른 처치', counter: 'boss_storm', goal: 1, gold: 600000, exp: 520000, essence: 400, unlockLevel: 160, regionId: 'storm' },
  { id: 'main_temple', kind: 'main', title: '태초의 신전의 룬 군주', desc: '태초의 룬 군주 아우렐 처치', counter: 'boss_temple', goal: 1, gold: 975000, exp: 768000, essence: 500, unlockLevel: 180, regionId: 'temple' },
  { id: 'sub_hunt20', kind: 'sub', title: '초원의 수호자', desc: '몬스터 20마리 처치', counter: 'kills', goal: 20, gold: 500, exp: 500, essence: 20, unlockLevel: 1 },
  { id: 'sub_elite3', kind: 'sub', title: '정예 사냥꾼', desc: '정예 몬스터 3마리 처치', counter: 'eliteKills', goal: 3, gold: 900, exp: 900, essence: 35, unlockLevel: 20 },
  { id: 'sub_gather8', kind: 'sub', title: '룬 약초 수집', desc: '채집 오브젝트 8회 수집', counter: 'gathered', goal: 8, gold: 450, exp: 450, essence: 25, unlockLevel: 5 },
  { id: 'sub_dungeon2', kind: 'sub', title: '심연 탐사대', desc: '룬 심연 던전 2회 클리어', counter: 'dungeonClears', goal: 2, gold: 1800, exp: 1800, essence: 80, unlockLevel: 40 },
  { id: 'explore_regions', kind: 'explore', title: '아우렐리아 탐험가', desc: '지역 13곳 모두 방문', counter: 'regionsVisited', goal: 13, gold: 1200, exp: 1200, essence: 50, unlockLevel: 50 },
  { id: 'explore_events6', kind: 'explore', title: '숨겨진 이야기', desc: '탐험 이벤트 6회 발견', counter: 'eventsFound', goal: 6, gold: 700, exp: 700, essence: 30, unlockLevel: 20 },
  { id: 'explore_chests5', kind: 'explore', title: '보물 사냥꾼', desc: '지역 보물상자 5개 열기', counter: 'chestsOpened', goal: 5, gold: 800, exp: 800, essence: 35, unlockLevel: 10 },
  { id: 'daily_kills', kind: 'daily', title: '오늘의 사냥', desc: '몬스터 10마리 처치', counter: 'dailyKills', goal: 10, gold: 350, exp: 350, essence: 15, unlockLevel: 1 },
  { id: 'daily_gather', kind: 'daily', title: '오늘의 채집', desc: '채집 3회', counter: 'dailyGathered', goal: 3, gold: 250, exp: 250, essence: 12, unlockLevel: 5 },
  { id: 'daily_dungeon', kind: 'daily', title: '오늘의 던전', desc: '던전 1회 클리어', counter: 'dailyDungeon', goal: 1, gold: 700, exp: 700, essence: 30, unlockLevel: 40 },
];

// ---------- r95 expedition chain (post-boss pacing) ----------
// User feedback: after a region boss, grinding normal mobs until the next
// region entry level is boring. Each region gets a 4-step expedition chain
// (hunt / elite / explore / hunt II) whose EXP covers 65% of the boss->next
// entry gap; kills made during the chain cover most of the rest, so the
// pure-grind remainder drops to near zero (see BALANCE_TABLES.md pacing sim).
const expNeedAt = expForLevel;
export const expeditionGapExp = (recommendedLevel: number): number => {
  let total = 0;
  for (let l = recommendedLevel + 3; l < recommendedLevel + 10; l++) total += expNeedAt(l);
  return total;
};
for (const region of REGIONS.slice(1)) {
  const chainExp = Math.round(expeditionGapExp(region.recommendedLevel) * (region.chainRate ?? 0.65));
  const share = (pct: number) => Math.round(chainExp * pct);
  const gold = (pct: number) => Math.round(chainExp * pct * 0.5);
  const ess = (pct: number) => Math.max(10, Math.round(chainExp * pct / 90));
  const next = REGIONS[REGIONS.indexOf(region) + 1];
  const goalText = next ? `${next.name} 입장 Lv.${next.recommendedLevel}까지` : '최종 성장 구간';
  QUESTS.push(
    { id: `exp_${region.id}_1`, kind: 'sub', title: `${region.name} 원정 I · 토벌`, desc: `${region.name} 몬스터 12마리 처치 (${goalText})`, counter: `kills_${region.id}`, goal: 12, gold: gold(0.2), exp: share(0.2), essence: ess(0.2), unlockLevel: region.recommendedLevel, regionId: region.id },
    { id: `exp_${region.id}_2`, kind: 'sub', title: `${region.name} 원정 II · 정예 토벌`, desc: `${region.name} 정예 몬스터 2마리 처치 (★ 표시)`, counter: `elite_${region.id}`, goal: 2, gold: gold(0.2), exp: share(0.2), essence: ess(0.2), unlockLevel: region.recommendedLevel, regionId: region.id },
    { id: `exp_${region.id}_3`, kind: 'sub', title: `${region.name} 원정 III · 탐험`, desc: `${region.name} 탐험 이벤트·채집·보물상자 합계 3회`, counter: `explore_${region.id}`, goal: 3, gold: gold(0.2), exp: share(0.2), essence: ess(0.2), unlockLevel: region.recommendedLevel, regionId: region.id },
    { id: `exp_${region.id}_4`, kind: 'sub', title: `${region.name} 원정 IV · 마무리 토벌`, desc: `${region.name} 몬스터 누적 30마리 처치 (${goalText})`, counter: `kills_${region.id}`, goal: 30, gold: gold(0.4), exp: share(0.4), essence: ess(0.4), unlockLevel: region.recommendedLevel, regionId: region.id },
  );
}

export interface DungeonWave { monsterId: string; count: number; elite?: boolean; label: string; }
export const DUNGEON_FLOORS: DungeonWave[] = [
  { monsterId: 'dungeonSkeleton', count: 2, label: '심연 1층 · 해골기사' },
  { monsterId: 'dungeonGoblin', count: 3, label: '심연 2층 · 룬 고블린' },
  { monsterId: 'dungeonPlant', count: 2, elite: true, label: '심연 3층 · 정예 식인꽃' },
  { monsterId: 'dungeonSkeleton', count: 2, elite: true, label: '심연 4층 · 중간보스 정예 해골기사' },
  { monsterId: 'dungeonBoss', count: 1, label: '심연 5층 · 최종보스 룬 군주' },
];
export const DUNGEON_WAVES = DUNGEON_FLOORS;
export const DUNGEON_DIFF_NAMES = ['일반', '어려움', '악몽', '심연'];

export type BuildPresetId = 'single' | 'aoe' | 'survival';
export const BUILD_PRESETS: Record<BuildPresetId, { name: string; desc: string }> = {
  single: { name: '단일 집중', desc: '보스전용 단일 강타 우선 투자·장착' },
  aoe: { name: '광역 섬멸', desc: '던전·무리전용 광역 스킬 우선 투자·장착' },
  survival: { name: '생존 유지', desc: '회복·보호막과 방어 패시브 우선 투자·장착' },
};
export type SpecializationId = 'assault' | 'guard' | 'swift';
export const SPECIALIZATIONS: Record<SpecializationId, { name: string; desc: string }> = {
  assault: { name: '돌격 특화', desc: '공격 +12%' },
  guard: { name: '수호 특화', desc: '체력 +15%, 방어 +12%' },
  swift: { name: '신속 특화', desc: '속도 +12, 치명타 +6%' },
};

// ---------- consumables (potions) ----------
// Stackable consumables are separate from equipment instances (items):
// no uid/plus/options, just a count in the save. Reference: mobile RPG
// quick-slot potions with cooldown + auto-use threshold; tiers unlock
// progressively like companions/regions.
export interface ConsumableDef {
  id: string; name: string; desc: string; hpPct: number; mpPct: number;
  price: number; unlockLevel: number; color: string; cleanse?: boolean; essencePrice?: number;
}
export const CONSUMABLES: ConsumableDef[] = [
  { id: 'hpPotion', name: '체력 물약', desc: '체력 35% 회복', hpPct: 0.35, mpPct: 0, price: 60, unlockLevel: 1, color: '#e5484d' },
  { id: 'mpPotion', name: '마나 물약', desc: '마나 50% 회복', hpPct: 0, mpPct: 0.5, price: 50, unlockLevel: 5, color: '#3e8ef7' },
  { id: 'hpPotionL', name: '상급 체력 물약', desc: '체력 60% 회복', hpPct: 0.6, mpPct: 0, price: 220, unlockLevel: 20, color: '#ff7a45' },
  { id: 'cleansePotion', name: '정화의 물약', desc: '아군 전체 디버프·도트 해제', hpPct: 0, mpPct: 0, price: 1500, essencePrice: 300, unlockLevel: 120, color: '#7af0c9', cleanse: true },
];
export const consumableById = (id: string): ConsumableDef | undefined => CONSUMABLES.find(c => c.id === id);
export const POTION_COOLDOWN_MS = 8000;
export const AUTO_POTION_HP_RATIO = 0.35;
// Recommended level shown as a band (1-10, 10-20, ... 60-70), not a single level.
export const regionLevelRange = (recommendedLevel: number, rangeLabel?: string): string =>
  (() => { const r = (rangeLabel ?? (recommendedLevel <= 1 ? '1-10' : `${recommendedLevel}-${recommendedLevel + 10}`)).replace('-', '–'); return `Lv.${r}`; })();
