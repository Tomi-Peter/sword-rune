// Data layer: definitions separated from logic (data-driven design).

export interface MonsterDef {
  id: string; name: string; sprite: string; hp: number; atk: number; def: number;
  spd: number; exp: number; gold: number; scale: number; level: number; boss?: boolean;
  regionId?: RegionId; tint?: number; pattern?: string;
}
export const MONSTERS: Record<string, MonsterDef> = {
  slime: { id: 'slime', name: '이끼 슬라임', sprite: 'foe-slime', hp: 55, atk: 11, def: 2, spd: 42, exp: 34, gold: 14, scale: 0.62, level: 1 },
  shroom: { id: 'shroom', name: '버섯 요정', sprite: 'foe-shroom', hp: 70, atk: 14, def: 3, spd: 50, exp: 46, gold: 18, scale: 0.66, level: 2 },
  wolf: { id: 'wolf', name: '초원 늑대', sprite: 'foe-wolf', hp: 88, atk: 17, def: 4, spd: 68, exp: 62, gold: 24, scale: 0.72, level: 3 },
  boss: { id: 'boss', name: '등대 수호자 엔트', sprite: 'boss-ent', hp: 820, atk: 31, def: 8, spd: 46, exp: 320, gold: 220, scale: 1.55, level: 5, boss: true, regionId: 'meadow', pattern: '대지 강타' },
  forestPlant: { id: 'forestPlant', name: '숲 식인꽃', sprite: 'foe-plant', hp: 215, atk: 27, def: 8, spd: 52, exp: 105, gold: 42, scale: 0.72, level: 5, regionId: 'forest', tint: 0xb8ffc4 },
  forestGoblin: { id: 'forestGoblin', name: '숲 고블린', sprite: 'foe-goblin', hp: 240, atk: 31, def: 9, spd: 72, exp: 125, gold: 55, scale: 0.7, level: 6, regionId: 'forest' },
  forestWolf: { id: 'forestWolf', name: '그림자 늑대', sprite: 'foe-wolf', hp: 275, atk: 36, def: 10, spd: 82, exp: 150, gold: 62, scale: 0.76, level: 7, regionId: 'forest', tint: 0x9fb8ff },
  forestBoss: { id: 'forestBoss', name: '숲의 고대 엔트', sprite: 'boss-ent', hp: 1550, atk: 49, def: 15, spd: 48, exp: 720, gold: 520, scale: 1.65, level: 8, boss: true, regionId: 'forest', tint: 0x8fe6a0, pattern: '뿌리 강타' },
  desertGoblin: { id: 'desertGoblin', name: '모래 고블린', sprite: 'foe-goblin', hp: 370, atk: 43, def: 14, spd: 76, exp: 210, gold: 95, scale: 0.72, level: 8, regionId: 'desert', tint: 0xffd28a },
  desertSkeleton: { id: 'desertSkeleton', name: '유적 해골병', sprite: 'foe-skeleton', hp: 435, atk: 48, def: 17, spd: 58, exp: 250, gold: 110, scale: 0.74, level: 9, regionId: 'desert', tint: 0xffe4ae },
  desertPlant: { id: 'desertPlant', name: '선인장 식인꽃', sprite: 'foe-plant', hp: 480, atk: 52, def: 16, spd: 50, exp: 285, gold: 125, scale: 0.78, level: 10, regionId: 'desert', tint: 0xffc46b },
  desertBoss: { id: 'desertBoss', name: '모래무덤 리치', sprite: 'boss-lich', hp: 2650, atk: 70, def: 22, spd: 55, exp: 1250, gold: 950, scale: 1.6, level: 11, boss: true, regionId: 'desert', tint: 0xffd9a0, pattern: '모래 폭풍' },
  snowWolf: { id: 'snowWolf', name: '설원 늑대', sprite: 'foe-wolf', hp: 630, atk: 63, def: 22, spd: 88, exp: 380, gold: 160, scale: 0.8, level: 11, regionId: 'snow', tint: 0xd9f3ff },
  snowSkeleton: { id: 'snowSkeleton', name: '얼어붙은 해골병', sprite: 'foe-skeleton', hp: 715, atk: 67, def: 26, spd: 60, exp: 440, gold: 185, scale: 0.78, level: 12, regionId: 'snow', tint: 0xbfe9ff },
  snowShroom: { id: 'snowShroom', name: '서리 버섯 요정', sprite: 'foe-shroom', hp: 660, atk: 71, def: 23, spd: 68, exp: 470, gold: 200, scale: 0.74, level: 13, regionId: 'snow', tint: 0xc9f7ff },
  snowBoss: { id: 'snowBoss', name: '빙결 골렘', sprite: 'boss-golem', hp: 4050, atk: 96, def: 32, spd: 50, exp: 1900, gold: 1450, scale: 1.7, level: 14, boss: true, regionId: 'snow', tint: 0xbfe9ff, pattern: '빙하 강타' },
  dungeonSkeleton: { id: 'dungeonSkeleton', name: '심연 해골기사', sprite: 'foe-skeleton', hp: 960, atk: 89, def: 34, spd: 68, exp: 650, gold: 270, scale: 0.82, level: 14, regionId: 'dungeon', tint: 0xc9a7ff },
  dungeonGoblin: { id: 'dungeonGoblin', name: '룬 고블린', sprite: 'foe-goblin', hp: 885, atk: 95, def: 30, spd: 90, exp: 700, gold: 320, scale: 0.76, level: 15, regionId: 'dungeon', tint: 0xb99aff },
  dungeonPlant: { id: 'dungeonPlant', name: '심연 식인꽃', sprite: 'foe-plant', hp: 1050, atk: 99, def: 36, spd: 58, exp: 760, gold: 340, scale: 0.84, level: 16, regionId: 'dungeon', tint: 0xd0a2ff },
  dungeonBoss: { id: 'dungeonBoss', name: '심연의 룬 군주', sprite: 'boss-abyss', hp: 6500, atk: 133, def: 44, spd: 62, exp: 3000, gold: 2400, scale: 1.8, level: 18, boss: true, regionId: 'dungeon', pattern: '심연 폭발' },
  // Phase 8 (END-001) first region: 룬 협곡, recommended Lv.20.
  // Stats extrapolate the dungeon tier (normal HP 885~1050 / boss 6500) so a
  // Lv.20 party with abyss gear fights ~10s normals and a ~45s boss.
  canyonGoblin: { id: 'canyonGoblin', name: '협곡 약탈자', sprite: 'foe-goblin', hp: 1650, atk: 122, def: 52, spd: 92, exp: 1150, gold: 470, scale: 0.78, level: 19, regionId: 'canyon', tint: 0xffb37a },
  canyonSkeleton: { id: 'canyonSkeleton', name: '협곡 룬 기사', sprite: 'foe-skeleton', hp: 1850, atk: 130, def: 60, spd: 70, exp: 1300, gold: 540, scale: 0.84, level: 21, regionId: 'canyon', tint: 0xffc9a3 },
  canyonPlant: { id: 'canyonPlant', name: '붉은 룬 식인꽃', sprite: 'foe-plant', hp: 2050, atk: 138, def: 56, spd: 60, exp: 1450, gold: 600, scale: 0.86, level: 22, regionId: 'canyon', tint: 0xff9d7a },
  canyonBoss: { id: 'canyonBoss', name: '협곡의 룬 거신', sprite: 'boss-golem', hp: 11200, atk: 176, def: 72, spd: 56, exp: 5200, gold: 4200, scale: 1.85, level: 24, boss: true, regionId: 'canyon', tint: 0xffa36b, pattern: '협곡 붕괴' },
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
export const ADVANCE_LEVEL = 5;
export const ADVANCE_GOLD = 300;
export const SECOND_ADVANCE_LEVEL = 10;
export const SECOND_ADVANCE_GOLD = 1500;
export const SPECIALIZE_LEVEL = 8;
// Phase 8 advancement review (END-001/QA-041): early Lv.5/10 advancement is
// kept for class identity (MapleStory-style early milestones); the user-set
// Lv.50/100 milestones become separate awakening tiers unlocked with their
// content band, gated by a trial (region boss) rather than level+gold alone.
export const AWAKEN_LEVEL = 50;
export const TRUE_AWAKEN_LEVEL = 100;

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
  { id: 'firering', classId: 'mage', name: '화염 고리', icon: '🔥', mp: 9, cooldown: 6, mult: 1.45, aoe: true, desc: '모든 적에게 화염 피해' },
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
  grade: string; setId?: string;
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
  forestSword: { id: 'forestSword', name: '숲지기 검', slot: 'weapon', atk: 22, def: 0, hp: 15, grade: '희귀', setId: 'forest' },
  forestArmor: { id: 'forestArmor', name: '이끼 갑옷', slot: 'armor', atk: 0, def: 19, hp: 70, grade: '희귀', setId: 'forest' },
  forestHelm: { id: 'forestHelm', name: '숲의 왕관', slot: 'helmet', atk: 4, def: 12, hp: 45, grade: '희귀', setId: 'forest' },
  forestBoots: { id: 'forestBoots', name: '덩굴 장화', slot: 'boots', atk: 2, def: 9, hp: 38, grade: '희귀', setId: 'forest' },
  desertSword: { id: 'desertSword', name: '태양 유적 검', slot: 'weapon', atk: 34, def: 2, hp: 20, grade: '영웅', setId: 'desert' },
  desertArmor: { id: 'desertArmor', name: '황금 유적 갑옷', slot: 'armor', atk: 0, def: 29, hp: 105, grade: '영웅', setId: 'desert' },
  desertHelm: { id: 'desertHelm', name: '태양 투구', slot: 'helmet', atk: 7, def: 19, hp: 70, grade: '영웅', setId: 'desert' },
  desertBoots: { id: 'desertBoots', name: '모래바람 장화', slot: 'boots', atk: 4, def: 14, hp: 58, grade: '영웅', setId: 'desert' },
  snowSword: { id: 'snowSword', name: '빙결 룬검', slot: 'weapon', atk: 48, def: 3, hp: 30, grade: '영웅', setId: 'snow' },
  snowArmor: { id: 'snowArmor', name: '설원 수호 갑옷', slot: 'armor', atk: 0, def: 41, hp: 155, grade: '영웅', setId: 'snow' },
  snowHelm: { id: 'snowHelm', name: '서리 왕관', slot: 'helmet', atk: 10, def: 27, hp: 100, grade: '영웅', setId: 'snow' },
  snowBoots: { id: 'snowBoots', name: '눈보라 장화', slot: 'boots', atk: 6, def: 20, hp: 82, grade: '영웅', setId: 'snow' },
  abyssSword: { id: 'abyssSword', name: '심연 룬검', slot: 'weapon', atk: 68, def: 5, hp: 45, grade: '전설', setId: 'abyss' },
  abyssArmor: { id: 'abyssArmor', name: '심연 군주 갑옷', slot: 'armor', atk: 4, def: 58, hp: 230, grade: '전설', setId: 'abyss' },
  abyssHelm: { id: 'abyssHelm', name: '심연 왕관', slot: 'helmet', atk: 15, def: 39, hp: 150, grade: '전설', setId: 'abyss' },
  abyssBoots: { id: 'abyssBoots', name: '공허 장화', slot: 'boots', atk: 9, def: 29, hp: 120, grade: '전설', setId: 'abyss' },
  abyssRing: { id: 'abyssRing', name: '심연 룬 반지', slot: 'ring', atk: 18, def: 4, hp: 60, grade: '전설', setId: 'abyss' },
  abyssNeck: { id: 'abyssNeck', name: '새벽 등대 목걸이', slot: 'necklace', atk: 10, def: 8, hp: 180, grade: '전설', setId: 'abyss' },
  canyonSword: { id: 'canyonSword', name: '협곡 룬검', slot: 'weapon', atk: 92, def: 6, hp: 60, grade: '신화', setId: 'canyon' },
  canyonArmor: { id: 'canyonArmor', name: '붉은 협곡 갑옷', slot: 'armor', atk: 5, def: 78, hp: 310, grade: '신화', setId: 'canyon' },
  canyonHelm: { id: 'canyonHelm', name: '거신 왕관', slot: 'helmet', atk: 20, def: 52, hp: 200, grade: '신화', setId: 'canyon' },
  canyonBoots: { id: 'canyonBoots', name: '협곡 질주 장화', slot: 'boots', atk: 12, def: 39, hp: 160, grade: '신화', setId: 'canyon' },
  canyonRing: { id: 'canyonRing', name: '협곡 룬 반지', slot: 'ring', atk: 24, def: 6, hp: 80, grade: '신화', setId: 'canyon' },
  canyonNeck: { id: 'canyonNeck', name: '새벽 협곡 목걸이', slot: 'necklace', atk: 14, def: 11, hp: 240, grade: '신화', setId: 'canyon' },
} as Record<string, ItemDef>);
export const SETS: Record<string, { name: string; two: string; four: string }> = {
  meadow: { name: '초원 세트', two: '공격 +5%', four: '체력 +10%' },
  dawn: { name: '여명 세트', two: '공격 +10%', four: '체력 +18%, 방어 +10%' },
  forest: { name: '숲지기 세트', two: '공격 +12%', four: '체력 +20%, 방어 +12%' },
  desert: { name: '태양 유적 세트', two: '공격 +16%', four: '체력 +24%, 방어 +15%' },
  snow: { name: '설원 수호 세트', two: '공격 +20%', four: '체력 +30%, 방어 +20%' },
  abyss: { name: '심연 룬 세트', two: '공격 +28%', four: '체력 +40%, 방어 +28%' },
  canyon: { name: '붉은 협곡 세트', two: '공격 +36%', four: '체력 +50%, 방어 +36%' },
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
};

// ---------- companions ----------
export type RoleId = 'tank' | 'dps' | 'healer' | 'support';
export interface CompanionDef {
  id: string; name: string; role: RoleId; roleName: string; sprite: string;
  desc: string; cost: number; hpMult: number; atkMult: number; defMult: number; spd: number;
}
export const COMPANIONS: CompanionDef[] = [
  { id: 'ria', name: '리아', role: 'healer', roleName: '힐러', sprite: 'comp-ria',
    desc: '마을의 치유사. 아군 체력이 낮으면 회복한다', cost: 0, hpMult: 0.8, atkMult: 0.55, defMult: 0.8, spd: 58 },
  { id: 'kai', name: '카이', role: 'dps', roleName: '딜러', sprite: 'comp-kai',
    desc: '떠돌이 소서러. 광역 마법으로 적을 쓸어버린다', cost: 200, hpMult: 0.85, atkMult: 0.95, defMult: 0.75, spd: 64 },
  { id: 'somi', name: '솜이', role: 'support', roleName: '서포터', sprite: 'comp-somi',
    desc: '룬을 읽는 비숑 프리제. 아군 공격을 강화한다', cost: 100, hpMult: 0.7, atkMult: 0.45, defMult: 0.9, spd: 78 },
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
export const HUNT_GOAL = 3;


// ---------- Phase 3: regions / quests / dungeon / builds ----------
export type RegionId = 'meadow' | 'forest' | 'desert' | 'snow' | 'dungeon' | 'canyon';
export interface RegionDef {
  id: RegionId; name: string; y0: number; y1: number; entrance: { x: number; y: number };
  recommendedLevel: number; bossId: string; unlockText: string;
  minimap: string; minimapAccent: string; portal: { x: number; y: number };
}
export const REGIONS: RegionDef[] = [
  { id: 'meadow', name: '새벽 초원', y0: 0, y1: 2340, entrance: { x: 430, y: 1010 }, recommendedLevel: 1,
    bossId: 'boss', unlockText: '처음부터 개방', minimap: '#5d9c4a', minimapAccent: '#3f7d38', portal: { x: 1240, y: 2240 } },
  { id: 'forest', name: '안개숲', y0: 2340, y1: 3510, entrance: { x: 780, y: 2770 }, recommendedLevel: 5,
    bossId: 'forestBoss', unlockText: '새벽 초원 등대 재점화', minimap: '#245c38', minimapAccent: '#123d27', portal: { x: 1240, y: 3410 } },
  { id: 'desert', name: '태양 유적 사막', y0: 3510, y1: 4680, entrance: { x: 780, y: 3940 }, recommendedLevel: 8,
    bossId: 'desertBoss', unlockText: '숲의 고대 엔트 처치', minimap: '#dfb765', minimapAccent: '#b9853d', portal: { x: 1240, y: 4580 } },
  { id: 'snow', name: '서리 설원', y0: 4680, y1: 5850, entrance: { x: 780, y: 5110 }, recommendedLevel: 11,
    bossId: 'snowBoss', unlockText: '모래무덤 리치 처치', minimap: '#dceef8', minimapAccent: '#8fc3dd', portal: { x: 1240, y: 5750 } },
  { id: 'dungeon', name: '룬 심연 던전', y0: 5850, y1: 7020, entrance: { x: 780, y: 6280 }, recommendedLevel: 14,
    bossId: 'dungeonBoss', unlockText: '빙결 골렘 처치', minimap: '#343a4a', minimapAccent: '#6b4fa1', portal: { x: 1240, y: 6920 } },
  { id: 'canyon', name: '룬 협곡', y0: 7020, y1: 8190, entrance: { x: 780, y: 7450 }, recommendedLevel: 20,
    bossId: 'canyonBoss', unlockText: '심연의 룬 군주 처치', minimap: '#b85c38', minimapAccent: '#7d3a22', portal: { x: 1240, y: 8090 } },
];
export const regionById = (id: RegionId): RegionDef => REGIONS.find(r => r.id === id)!;
export const regionAtY = (y: number): RegionDef => REGIONS.find(r => y >= r.y0 && y < r.y1) ?? REGIONS[REGIONS.length - 1];

export type QuestKind = 'main' | 'sub' | 'explore' | 'daily';
export interface QuestDef {
  id: string; kind: QuestKind; title: string; desc: string; counter: string; goal: number;
  gold: number; exp: number; essence: number;
}
export const QUESTS: QuestDef[] = [
  { id: 'main_forest', kind: 'main', title: '안개숲의 등대길', desc: '숲의 고대 엔트 처치', counter: 'boss_forest', goal: 1, gold: 600, exp: 700, essence: 30 },
  { id: 'main_desert', kind: 'main', title: '태양 유적의 봉인', desc: '모래무덤 리치 처치', counter: 'boss_desert', goal: 1, gold: 1000, exp: 1200, essence: 45 },
  { id: 'main_snow', kind: 'main', title: '서리 설원의 심장', desc: '빙결 골렘 처치', counter: 'boss_snow', goal: 1, gold: 1500, exp: 1800, essence: 65 },
  { id: 'main_dungeon', kind: 'main', title: '심연의 룬 군주', desc: '심연의 룬 군주 처치', counter: 'boss_dungeon', goal: 1, gold: 2500, exp: 3000, essence: 100 },
  { id: 'main_canyon', kind: 'main', title: '붉은 협곡의 거신', desc: '협곡의 룬 거신 처치', counter: 'boss_canyon', goal: 1, gold: 4000, exp: 5000, essence: 160 },
  { id: 'sub_hunt20', kind: 'sub', title: '초원의 수호자', desc: '몬스터 20마리 처치', counter: 'kills', goal: 20, gold: 500, exp: 500, essence: 20 },
  { id: 'sub_elite3', kind: 'sub', title: '정예 사냥꾼', desc: '정예 몬스터 3마리 처치', counter: 'eliteKills', goal: 3, gold: 900, exp: 900, essence: 35 },
  { id: 'sub_gather8', kind: 'sub', title: '룬 약초 수집', desc: '채집 오브젝트 8회 수집', counter: 'gathered', goal: 8, gold: 450, exp: 450, essence: 25 },
  { id: 'sub_dungeon2', kind: 'sub', title: '심연 탐사대', desc: '룬 심연 던전 2회 클리어', counter: 'dungeonClears', goal: 2, gold: 1800, exp: 1800, essence: 80 },
  { id: 'explore_regions', kind: 'explore', title: '아우렐리아 탐험가', desc: '지역 5곳 모두 방문', counter: 'regionsVisited', goal: 5, gold: 1200, exp: 1200, essence: 50 },
  { id: 'explore_events6', kind: 'explore', title: '숨겨진 이야기', desc: '탐험 이벤트 6회 발견', counter: 'eventsFound', goal: 6, gold: 700, exp: 700, essence: 30 },
  { id: 'explore_chests5', kind: 'explore', title: '보물 사냥꾼', desc: '지역 보물상자 5개 열기', counter: 'chestsOpened', goal: 5, gold: 800, exp: 800, essence: 35 },
  { id: 'daily_kills', kind: 'daily', title: '오늘의 사냥', desc: '몬스터 10마리 처치', counter: 'dailyKills', goal: 10, gold: 350, exp: 350, essence: 15 },
  { id: 'daily_gather', kind: 'daily', title: '오늘의 채집', desc: '채집 3회', counter: 'dailyGathered', goal: 3, gold: 250, exp: 250, essence: 12 },
  { id: 'daily_dungeon', kind: 'daily', title: '오늘의 던전', desc: '던전 1회 클리어', counter: 'dailyDungeon', goal: 1, gold: 700, exp: 700, essence: 30 },
];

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
