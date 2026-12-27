// Domain layer: pure game rules, no Phaser / DOM dependency.

export interface Stats {
  level: number; hp: number; maxHp: number; mp: number; maxMp: number;
  atk: number; def: number; spd: number; critRate: number; critDmg: number;
}

export function heroStats(level: number, equipAtk = 0, equipDef = 0): Stats {
  const l = Math.max(1, level);
  return {
    level: l,
    maxHp: 120 + (l - 1) * 22, hp: 120 + (l - 1) * 22,
    maxMp: 40 + (l - 1) * 6, mp: 40 + (l - 1) * 6,
    atk: 18 + (l - 1) * 4 + equipAtk,
    def: 6 + (l - 1) * 2 + equipDef,
    spd: 62 + (l - 1) * 2,
    critRate: 0.15, critDmg: 1.8,
  };
}

export function expForLevel(level: number): number {
  return Math.round(60 * Math.pow(level, 1.45));
}

// GP-007/QA-041 experience balance: content far below the hero level pays
// sharply less EXP so repeating low-level dungeons cannot outpace new
// content. Gold/items are NOT reduced — low-level gear farming stays open.
// Gap = hero level - content level. 30+ gap floor is 1% (screenshot cut off;
// chosen as the minimum so EXP never reads as a hard zero).
export function expRateForLevelGap(heroLevel: number, contentLevel: number): number {
  const gap = Math.floor(heroLevel) - Math.floor(contentLevel);
  if (gap <= 3) return 1;
  if (gap <= 7) return 0.8;
  if (gap <= 12) return 0.5;
  if (gap <= 19) return 0.2;
  if (gap <= 29) return 0.05;
  return 0.01;
}
export function adjustedExp(baseExp: number, heroLevel: number, contentLevel: number): number {
  if (baseExp <= 0) return 0;
  return Math.max(1, Math.round(baseExp * expRateForLevelGap(heroLevel, contentLevel)));
}
// Abyss dungeon content level by floor/difficulty (floor 1..5, diff 0..3).
// Normal floor 5 = Lv.18 boss content; each difficulty tier adds 5 levels so
// higher tiers stay relevant longer. Endless floors keep rising past 5.
export function dungeonRecommendedLevel(floor: number, diff: number): number {
  return 39 + Math.max(1, Math.floor(floor)) + Math.max(0, Math.floor(diff)) * 8; // dungeon rec Lv.40, floor5 boss Lv.44
}

export interface LevelResult { level: number; exp: number; levelsGained: number; }
export function gainExp(level: number, exp: number, amount: number): LevelResult {
  let lv = level, e = exp + amount, gained = 0;
  while (e >= expForLevel(lv)) { e -= expForLevel(lv); lv++; gained++; }
  return { level: lv, exp: e, levelsGained: gained };
}

// Seeded RNG (mulberry32) so battles are reproducible.
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface HitResult { damage: number; crit: boolean; blocked: boolean; }
export function calcDamage(
  atk: number, def: number, skillMult: number,
  critRate: number, critDmg: number, rng: () => number,
  blockRate = 0,
): HitResult {
  const variance = 0.9 + rng() * 0.2;
  let dmg = Math.max(1, (atk * skillMult - def * 0.6) * variance);
  const crit = rng() < critRate;
  if (crit) dmg *= critDmg;
  const blocked = rng() < blockRate;
  if (blocked) dmg *= 0.5; // blocked hits deal half and lose crit bonus in effect
  return { damage: Math.round(dmg), crit: crit && !blocked, blocked };
}

// ATB gauge: fills at spd per second, action at 100.
export function atbAdvance(gauge: number, spd: number, dtSec: number): number {
  return Math.min(100, gauge + spd * 0.55 * dtSec);
}
export function atbReady(gauge: number): boolean { return gauge >= 100; }

export function combatPower(s: Stats): number {
  return Math.round(s.atk * 12 + s.def * 9 + s.maxHp * 1.6 + s.spd * 3 + s.critRate * 400);
}

export interface Drop { gold: number; exp: number; itemId: string | null; }
export function rollDrop(baseGold: number, baseExp: number, rng: () => number, itemPool: string[]): Drop {
  const gold = Math.round(baseGold * (0.8 + rng() * 0.5));
  const itemId = itemPool.length && rng() < 0.45 ? itemPool[Math.floor(rng() * itemPool.length)] : null;
  return { gold, exp: baseExp, itemId };
}

// ---------- Phase 2: progression ----------
export interface ClassMult { hpMult: number; mpMult: number; atkMult: number; defMult: number; spdAdd: number; critAdd: number; }
export interface EquipBonus { atk: number; def: number; hp: number; }
export interface PassiveBonus { atkPct: number; hpPct: number; defPct: number; critAdd: number; spdAdd: number; }
export const NO_PASSIVE: PassiveBonus = { atkPct: 0, hpPct: 0, defPct: 0, critAdd: 0, spdAdd: 0 };

export interface BuildBonus { atkPct: number; hpPct: number; defPct: number; critAdd: number; spdAdd: number; }
export const NO_BUILD: BuildBonus = { atkPct: 0, hpPct: 0, defPct: 0, critAdd: 0, spdAdd: 0 };
export function specializationBonus(id: string | null): BuildBonus {
  if (id === 'assault') return { ...NO_BUILD, atkPct: 0.12 };
  if (id === 'guard') return { ...NO_BUILD, hpPct: 0.15, defPct: 0.12 };
  if (id === 'swift') return { ...NO_BUILD, critAdd: 0.06, spdAdd: 12 };
  return NO_BUILD;
}
export function classStats(level: number, cls: ClassMult, equip: EquipBonus, passive: PassiveBonus, advanced: boolean,
                           setBonus: { atkPct: number; hpPct: number; defPct: number },
                           secondAdvanced = false, build: BuildBonus = NO_BUILD): Stats {
  const base = heroStats(level, 0, 0);
  const adv = (advanced ? 1.15 : 1) * (secondAdvanced ? 1.18 : 1);
  const maxHp = Math.round((base.maxHp * cls.hpMult + equip.hp) * (1 + passive.hpPct + setBonus.hpPct + build.hpPct) * adv);
  const maxMp = Math.round(base.maxMp * cls.mpMult * adv);
  return {
    level: base.level, hp: maxHp, maxHp, mp: maxMp, maxMp,
    atk: Math.round((base.atk * cls.atkMult + equip.atk) * (1 + passive.atkPct + setBonus.atkPct + build.atkPct) * adv),
    def: Math.round((base.def * cls.defMult + equip.def) * (1 + passive.defPct + setBonus.defPct + build.defPct) * adv),
    spd: base.spd + cls.spdAdd + passive.spdAdd + build.spdAdd + (advanced ? 5 : 0) + (secondAdvanced ? 6 : 0),
    critRate: Math.min(0.75, base.critRate + cls.critAdd + passive.critAdd + build.critAdd + (advanced ? 0.05 : 0) + (secondAdvanced ? 0.04 : 0)),
    critDmg: base.critDmg,
  };
}

// Skill points: 3 at level 1 (so the first build exists), +1 per level after.
export function skillPointsForLevel(level: number): number { return 4 + Math.max(1, level) * 2; }
export function skillMultAtLevel(baseMult: number, skillLevel: number): number {
  return baseMult * (1 + 0.18 * Math.max(0, skillLevel - 1));
}
// Awakening (각성, merged into advancement Lv.50/100 in r94): the advancement
// capstone skill awakens — +30% damage after 1st advancement, +60% after 2nd.
export function awakenedSkillMult(baseMult: number, skillLevel: number, advanced: boolean, secondAdvanced: boolean): number {
  const awaken = secondAdvanced ? 1.6 : advanced ? 1.3 : 1;
  return skillMultAtLevel(baseMult, skillLevel) * awaken;
}

// Equipment instance math
export function enhancedStat(base: number, plus: number): number {
  return Math.round(base * (1 + 0.12 * plus));
}
export function enhanceCost(plus: number): { gold: number; essence: number } {
  return { gold: 40 + plus * 35, essence: 2 + plus * 2 };
}
export function decomposeYield(grade: string, plus: number): number {
  const base = grade === '신화' ? 60 : grade === '전설' ? 42 : grade === '영웅' ? 26 : grade === '희귀' ? 14 : 6;
  return base + plus * 3;
}
export function itemScore(atk: number, def: number, hp: number): number {
  return atk * 12 + def * 9 + hp * 1.6;
}
export function setBonusFor(counts: Record<string, number>): { atkPct: number; hpPct: number; defPct: number } {
  let atkPct = 0, hpPct = 0, defPct = 0;
  if ((counts.meadow ?? 0) >= 2) atkPct += 0.05;
  if ((counts.meadow ?? 0) >= 4) hpPct += 0.10;
  if ((counts.dawn ?? 0) >= 2) atkPct += 0.10;
  if ((counts.dawn ?? 0) >= 4) { hpPct += 0.18; defPct += 0.10; }
  const tiers: Array<[string, number, number, number]> = [
    ['forest', 0.12, 0.20, 0.12], ['desert', 0.16, 0.24, 0.15],
    ['snow', 0.20, 0.30, 0.20], ['abyss', 0.28, 0.40, 0.28], ['canyon', 0.36, 0.50, 0.36], ['ruins', 0.44, 0.60, 0.44], ['plateau', 0.52, 0.70, 0.52],
  ];
  for (const [id, atk2, hp4, def4] of tiers) {
    if ((counts[id] ?? 0) >= 2) atkPct += atk2;
    if ((counts[id] ?? 0) >= 4) { hpPct += hp4; defPct += def4; }
  }
  return { atkPct, hpPct, defPct };
}

// Companion stats scale with hero level and their own enhancement.
export function companionStats(level: number, hpMult: number, atkMult: number, defMult: number, spd: number, plus: number): Stats {
  const base = heroStats(level, 0, 0);
  const m = 1 + 0.15 * plus;
  const maxHp = Math.round(base.maxHp * hpMult * m);
  return {
    level: base.level, hp: maxHp, maxHp, mp: 30, maxMp: 30,
    atk: Math.round(base.atk * atkMult * m), def: Math.round(base.def * defMult * m),
    spd, critRate: 0.1, critDmg: 1.7,
  };
}
export function companionEnhanceCost(plus: number): number { return 80 + plus * 70; }

// Idle / offline rewards: per-minute rates, lighthouse doubles, capped hours.
export interface IdleReward { minutes: number; gold: number; exp: number; essence: number; }
export function idleReward(level: number, elapsedMs: number, lighthouseLit: boolean, capHours = 36, clearedRegions = 0,
                           contentLevel = level): IdleReward {
  const cappedMs = Math.min(Math.max(0, elapsedMs), capHours * 3600 * 1000);
  const minutes = Math.floor(cappedMs / 60000);
  const mult = (lighthouseLit ? 2 : 1) * (1 + Math.max(0, clearedRegions) * 0.25);
  // GP-007: rates follow the highest unlocked content, not the hero level,
  // and EXP takes the same level-gap penalty as field/dungeon/co-op kills.
  const content = Math.max(1, Math.floor(contentLevel));
  const rawExp = Math.floor(minutes * (1 + content * 0.4) * mult);
  return {
    minutes,
    gold: Math.floor(minutes * (0.5 + content * 0.25) * mult),
    exp: rawExp > 0 ? adjustedExp(rawExp, level, content) : 0,
    essence: Math.floor(Math.floor(minutes / 10) * mult),
  };
}


// ---------- Phase 3: regions / quests / dungeon ----------
export const REGION_ORDER = ['meadow', 'forest', 'desert', 'snow', 'dungeon', 'canyon', 'ruins', 'plateau'] as const;
export function unlockedRegions(lighthouseLit: boolean, clearedBosses: Record<string, boolean>): string[] {
  const out = ['meadow'];
  if (!lighthouseLit) return out;
  out.push('forest');
  if (!clearedBosses.forest) return out;
  out.push('desert');
  if (!clearedBosses.desert) return out;
  out.push('snow');
  if (!clearedBosses.snow) return out;
  out.push('dungeon');
  if (!clearedBosses.dungeon) return out;
  out.push('canyon');
  if (!clearedBosses.canyon) return out;
  out.push('ruins');
  if (!clearedBosses.ruins) return out;
  out.push('plateau');
  return out;
}
export function questReady(progress: number, goal: number, claimed: boolean): boolean {
  return !claimed && progress >= goal;
}
export function dailyKey(date = new Date()): string {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, '0'), d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
export function isNewDaily(savedKey: string, date = new Date()): boolean {
  return savedKey !== dailyKey(date);
}
export function eliteStats<T extends { hp: number; atk: number; def: number; exp: number; gold: number }>(base: T): T {
  return { ...base, hp: Math.round(base.hp * 1.8), atk: Math.round(base.atk * 1.25),
    def: Math.round(base.def * 1.3), exp: Math.round(base.exp * 2), gold: Math.round(base.gold * 2) };
}
export function dungeonReward(clears: number): { gold: number; exp: number; essence: number } {
  // GP-007: first-clear bonus is separate; repeat clears pay a fixed lower
  // reward. Cumulative clears never raise EXP/gold without bound.
  return clears <= 0
    ? { gold: 900, exp: 1100, essence: 45 }
    : { gold: 600, exp: 700, essence: 30 };
}
export function buildPresetOrder(preset: string, skillIds: string[]): string[] {
  // skillIds are class actives in data order: [aoe-ish, single, sustain, advanced] for every class
  const order = preset === 'single' ? [1, 3, 0, 2] : preset === 'survival' ? [2, 0, 1, 3] : [0, 3, 1, 2];
  const rest = skillIds.map((_, i) => i).filter(i => !order.includes(i));
  return [...order, ...rest].map(i => skillIds[i]).filter(Boolean);
}

// ---------- Phase 6.9 gameplay polish ----------
// GP-012 abyss dungeon: 5 floors, difficulty tiers, endless separate.
export const DUNGEON_FLOOR_COUNT = 5;
export function dungeonDifficultyMult(diff: number): number { return 1 + Math.max(0, diff) * 0.45; }
export function dungeonFloorReward(floor: number, diff: number, heroLevel?: number): { gold: number; exp: number; essence: number } {
  const f = Math.max(1, floor), m = dungeonDifficultyMult(diff);
  const rawExp = Math.round((140 + Math.min(f, DUNGEON_FLOOR_COUNT) * 70) * m);
  return { gold: Math.round((120 + Math.min(f, DUNGEON_FLOOR_COUNT) * 60) * m),
    exp: heroLevel == null ? rawExp : adjustedExp(rawExp, heroLevel, dungeonRecommendedLevel(f, diff)),
    essence: Math.round((6 + Math.min(f, DUNGEON_FLOOR_COUNT) * 3) * m) };
}
export function dungeonFinalReward(diff: number, clears: number, heroLevel?: number): { gold: number; exp: number; essence: number } {
  const base = dungeonReward(clears), m = dungeonDifficultyMult(diff);
  const rawExp = Math.round(base.exp * m);
  return { gold: Math.round(base.gold * m),
    exp: heroLevel == null ? rawExp : adjustedExp(rawExp, heroLevel, dungeonRecommendedLevel(DUNGEON_FLOOR_COUNT, diff)),
    essence: Math.round(base.essence * m) };
}
export function endlessFloorMult(floor: number): number { return 1 + Math.max(0, floor - 1) * 0.18; }
// GP-002 manual focus: attacking the player-selected target deals bonus.
export const FOCUS_BONUS = 1.15;
// GP-003 auto hunt safety stop.
export function autoHuntShouldStop(hpRatio: number): boolean { return hpRatio < 0.3; }
// GP-010 balance helper: estimated seconds to kill.
export function estimateTtk(atk: number, def: number, foeHp: number, spd: number): number {
  const perHit = Math.max(1, atk - def * 0.6);
  const hits = Math.ceil(foeHp / perHit);
  const interval = 100 / Math.max(1, spd * 0.55);
  return Math.round(hits * interval * 10) / 10;
}
// GP-006 preset preview: points that would be spent given available points.
export function presetSpendPreview(available: number, slots: number): number {
  return Math.max(0, Math.min(available, slots));
}

// Region entry gate: recommended level is a hard entry requirement
// (Lv.19 cannot enter a Lv.40 region). Already-inside legacy saves are
// not kicked out; only new entry/travel is blocked.
export function regionEntryAllowed(level: number, recommendedLevel: number): boolean {
  return level >= recommendedLevel;
}

// GP-007 companion unlock gates: recruited companions stay (legacy saves), others need level.
export function companionUnlocked(level: number, unlockLevel: number, recruited: boolean): boolean {
  return recruited || level >= unlockLevel;
}

// Progressive list reveal: future entries stay hidden until unlocked one by
// one; only the next locked entry may show as a teaser (regions/companions).
export function questVisible(unlockLevel: number, level: number, claimed: boolean,
                             progress: number, regionUnlocked: boolean): boolean {
  return claimed || progress > 0 || (level >= unlockLevel && regionUnlocked);
}
export function visibleWithNextLocked<T>(items: T[], isUnlocked: (item: T) => boolean): T[] {
  const out: T[] = []; let teaserShown = false;
  for (const item of items) {
    if (isUnlocked(item)) out.push(item);
    else if (!teaserShown) { out.push(item); teaserShown = true; }
  }
  return out;
}

// ---------- potions / revive (ROADMAP 2.6, GP-007/GP-002) ----------
export function potionRestore(max: number, pct: number): number {
  return Math.max(0, Math.round(max * pct));
}
export function potionUsable(count: number, cooldownUntil: number, now: number,
                             current: number, max: number): boolean {
  return count > 0 && now >= cooldownUntil && current < max;
}
// Drop table: normal kills sometimes drop a basic potion, bosses always
// drop the best unlocked tier. Returns consumable id or null.
export function rollPotionDrop(rng: () => number, boss: boolean, level: number): string | null {
  if (boss) return level >= 20 ? 'hpPotionL' : 'hpPotion';
  const r = rng();
  if (r < 0.18) return 'hpPotion';
  if (r < 0.26 && level >= 5) return 'mpPotion';
  return null;
}
export function autoPotionShouldUse(autoHunt: boolean, hpRatio: number, count: number,
                                    cooldownUntil: number, now: number): boolean {
  return autoHunt && hpRatio < 0.35 && count > 0 && now >= cooldownUntil;
}
// Revive policy: defeat revives at full HP/MP (gold loss kept elsewhere).
export function reviveStats(maxHp: number, maxMp: number): { hp: number; mp: number } {
  return { hp: maxHp, mp: maxMp };
}
// Boss readiness for auto-hunt: if the party cannot realistically kill the
// boss yet, auto-hunt farms nearby monsters to grow instead of wiping.
export function bossReady(heroLevel: number, heroAtk: number, heroSpd: number, heroMaxHp: number,
                          boss: { level: number; hp: number; atk: number; def: number }): boolean {
  if (heroLevel < boss.level - 2) return false;
  if (estimateTtk(heroAtk, boss.def, boss.hp, heroSpd) > 75) return false;
  if (Math.max(1, boss.atk) > heroMaxHp * 0.4) return false;
  return true;
}

// ---------- monster level scaling (r95) ----------
// Mobs grow with the hero level, capped at the region's level-range end
// (meadow 1-10 cap 10, forest 10-20 cap 20, ..., ruins 60-70 cap 70).
// A mob never scales below its base level. Per scaled level: HP +16%,
// ATK +10%, DEF +8%, EXP/gold +12% (linear on base). Bosses scale at
// half rate so a late boss attempt stays fair. EXP level-gap correction
// uses the scaled level, so in-range farming keeps paying while a hero
// far above the cap still falls off via expRateForLevelGap.
export function regionLevelCap(recommendedLevel: number): number {
  return recommendedLevel <= 1 ? 10 : Math.floor(recommendedLevel) + 10;
}
export function scaledMonsterLevel(baseLevel: number, heroLevel: number, capLevel: number): number {
  return Math.max(Math.floor(baseLevel),
    Math.min(Math.floor(heroLevel), Math.max(Math.floor(baseLevel), Math.floor(capLevel))));
}
export interface ScalableMonster {
  level: number; hp: number; atk: number; def: number; exp: number; gold: number; boss?: boolean;
}
export function scaledMonsterStats<T extends ScalableMonster>(base: T, heroLevel: number, capLevel: number): T {
  const level = scaledMonsterLevel(base.level, heroLevel, capLevel);
  const d = (level - base.level) * (base.boss ? 0.5 : 1);
  if (d <= 0) return base;
  return { ...base, level,
    hp: Math.round(base.hp * (1 + 0.16 * d)),
    atk: Math.round(base.atk * (1 + 0.10 * d)),
    def: Math.round(base.def * (1 + 0.08 * d)),
    exp: Math.round(base.exp * (1 + 0.12 * d)),
    gold: Math.round(base.gold * (1 + 0.12 * d)) };
}

// ---------- offline auto-hunt (r101, ROADMAP 2.8) ----------
// Leaving the game with auto-hunt ON keeps hunting: on return the elapsed
// time is settled as simulated field hunting in the region the hero stood
// in. Efficiency is 60% of online auto-hunt, capped at 12 hours, minimum
// 5 minutes. Kill speed comes from the same TTK estimate as online play;
// EXP takes the level-gap penalty (recomputed as levels are gained during
// the simulation) and mobs use the scaled stats, so offline hunting can
// never outpace actually playing the current content. Survival: expected
// incoming damage is paid from the HP pool above the 30% safety stop plus
// owned HP potions — without potions the hunt stops early instead of
// wiping. Below 30% HP at exit no offline hunt happens (idle reward path).
export const OFFLINE_HUNT_CAP_HOURS = 12;
export const OFFLINE_HUNT_EFFICIENCY = 0.6;
export interface OfflineHuntInput {
  level: number; exp: number; elapsedMs: number;
  heroAtk: number; heroDef: number; heroSpd: number;
  heroHp: number; heroMaxHp: number;
  potions: number; potionHealPct: number;
  foe: { level: number; hp: number; atk: number; def: number; spd: number; exp: number; gold: number };
  recommendedLevel: number;
}
export interface OfflineHuntReward {
  minutes: number; huntedMinutes: number; kills: number; eliteKills: number;
  exp: number; gold: number; essence: number;
  itemDrops: number; potionDrops: number; potionsUsed: number;
  stoppedEarly: boolean; levelAfter: number; expAfter: number;
}
export function offlineHuntReward(inp: OfflineHuntInput): OfflineHuntReward {
  const cappedMs = Math.min(Math.max(0, inp.elapsedMs), OFFLINE_HUNT_CAP_HOURS * 3600 * 1000);
  const minutes = Math.floor(cappedMs / 60000);
  const zero: OfflineHuntReward = { minutes, huntedMinutes: 0, kills: 0, eliteKills: 0,
    exp: 0, gold: 0, essence: 0, itemDrops: 0, potionDrops: 0, potionsUsed: 0,
    stoppedEarly: false, levelAfter: inp.level, expAfter: inp.exp };
  if (minutes < 5) return zero;
  if (inp.heroMaxHp <= 0 || inp.heroHp / inp.heroMaxHp < 0.3) return { ...zero, stoppedEarly: true };
  const ttk = estimateTtk(inp.heroAtk, inp.foe.def, inp.foe.hp, inp.heroSpd);
  const killsPerMinute = Math.min(3, Math.max(0.3, (60 / (ttk + 10)) * OFFLINE_HUNT_EFFICIENCY));
  const plannedKills = Math.floor(minutes * killsPerMinute);
  // Expected damage taken per kill (companions/skills mitigate half).
  const foeHits = ttk * (inp.foe.spd * 0.55) / 100;
  const dmgPerKill = Math.max(0, inp.foe.atk - inp.heroDef * 0.6) * foeHits * 0.5;
  const hpPool = Math.max(0, inp.heroHp - inp.heroMaxHp * 0.3);
  const healPerPotion = Math.max(1, inp.heroMaxHp * inp.potionHealPct);
  const survivalPool = hpPool + Math.max(0, inp.potions) * healPerPotion;
  const killsBySurvival = dmgPerKill > 0 ? Math.floor(survivalPool / dmgPerKill) : plannedKills;
  const kills = Math.max(0, Math.min(plannedKills, killsBySurvival));
  if (kills <= 0) return { ...zero, stoppedEarly: true };
  const healNeeded = Math.max(0, kills * dmgPerKill - hpPool);
  const potionsUsed = Math.min(Math.max(0, inp.potions), Math.ceil(healNeeded / healPerPotion));
  // EXP simulated in chunks so the level-gap penalty tightens as the hero
  // levels up during the offline hunt.
  let level = inp.level, exp = inp.exp, totalExp = 0, remaining = kills;
  while (remaining > 0) {
    const chunk = Math.min(10, remaining);
    const gained = adjustedExp(inp.foe.exp * chunk, level, inp.foe.level);
    totalExp += gained;
    const lv = gainExp(level, exp, gained);
    level = lv.level; exp = lv.exp; remaining -= chunk;
  }
  return {
    minutes,
    huntedMinutes: Math.floor(kills / killsPerMinute),
    kills,
    eliteKills: Math.floor(kills * 0.05),
    exp: totalExp,
    gold: Math.floor(kills * inp.foe.gold * 0.95),
    essence: Math.floor(kills * (2 + Math.floor(inp.recommendedLevel / 3)) / 4),
    itemDrops: Math.min(10, Math.floor(kills * 0.15)),
    potionDrops: Math.min(20, Math.floor(kills * 0.09)),
    potionsUsed,
    stoppedEarly: kills < plannedKills,
    levelAfter: level,
    expAfter: exp,
  };
}

// ---------- skill tree (r110 B hybrid 9-node) ----------
// User decision 2026-12-27: B hybrid, 9 nodes per class, tree that starts
// at the bottom root, branches apart and merges again on the way up
// (reference image structure only — no other game's design copied).
//   tier4:                active[3] capstone (needs advancement)
//   tier3:        passive[3]        passive[4]
//   tier2:   passive[0]  passive[2]  passive[1]
//   tier1:        active[0]        active[2]
//   tier0:                active[1] root
// Prereqs gate first learning only (callers), so existing saves that
// already learned a node keep levelling it. New passive[2..4] start
// unlearned; save skillLevels/SP/presets stay compatible.
export type SkillNodeKind = 'active' | 'passive';
// r116 SKILL_TREE_CHIIKAWA_SPEC_20261227: diamond/bottleneck DAG,
// 25 nodes/class in 12 rows (bottom->top 1-2-3-1-3-2-3-1-3-2-3-1).
// Row pitch 88px, column pitch 71px, tile 50px (spec section 2).
// Edges are the single source of truth: a node's prereqs are ALL
// connected lower nodes (first learning only, so existing saves keep
// levelling learned nodes). Capstone additionally needs advancement.
export interface SkillTreeCell { row: number; col: number }
const SKILL_TREE_CELLS: Record<string, SkillTreeCell> = {
  'active-1': { row: 0, col: 0 },
  'active-0': { row: 1, col: -0.5 }, 'active-2': { row: 1, col: 0.5 },
  'passive-0': { row: 2, col: -1 }, 'passive-2': { row: 2, col: 0 }, 'passive-1': { row: 2, col: 1 },
  'passive-5': { row: 3, col: 0 },
  'passive-3': { row: 4, col: -1 }, 'passive-7': { row: 4, col: 0 }, 'passive-4': { row: 4, col: 1 },
  'passive-6': { row: 5, col: -0.5 }, 'passive-8': { row: 5, col: 0.5 },
  'passive-9': { row: 6, col: -1 }, 'active-4': { row: 6, col: 0 }, 'passive-10': { row: 6, col: 1 },
  'active-5': { row: 7, col: 0 },
  'passive-11': { row: 8, col: -1 }, 'passive-13': { row: 8, col: 0 }, 'passive-12': { row: 8, col: 1 },
  'active-6': { row: 9, col: -0.5 }, 'passive-14': { row: 9, col: 0.5 },
  'passive-15': { row: 10, col: -1 }, 'active-7': { row: 10, col: 0 }, 'passive-16': { row: 10, col: 1 },
  'active-3': { row: 11, col: 0 },
};
const SKILL_TREE_EDGES: Record<string, Array<[SkillNodeKind, number]>> = {
  'active-0': [['active', 1]], 'active-2': [['active', 1]],
  'passive-0': [['active', 0]], 'passive-2': [['active', 0], ['active', 2]],
  'passive-1': [['active', 2]],
  'passive-5': [['passive', 0], ['passive', 2], ['passive', 1]],
  'passive-3': [['passive', 5]], 'passive-7': [['passive', 5]], 'passive-4': [['passive', 5]],
  'passive-6': [['passive', 3], ['passive', 7]], 'passive-8': [['passive', 7], ['passive', 4]],
  'passive-9': [['passive', 6]], 'active-4': [['passive', 6], ['passive', 8]],
  'passive-10': [['passive', 8]],
  'active-5': [['passive', 9], ['active', 4], ['passive', 10]],
  'passive-11': [['active', 5]], 'passive-13': [['active', 5]], 'passive-12': [['active', 5]],
  'active-6': [['passive', 11], ['passive', 13]],
  'passive-14': [['passive', 13], ['passive', 12]],
  'passive-15': [['active', 6]], 'active-7': [['active', 6], ['passive', 14]],
  'passive-16': [['passive', 14]],
  'active-3': [['passive', 15], ['active', 7], ['passive', 16]],
};
export function skillTreeCell(kind: SkillNodeKind, index: number): SkillTreeCell {
  return SKILL_TREE_CELLS[`${kind}-${index}`] ?? { row: 0, col: 0 };
}
export function skillTreeBranch(kind: SkillNodeKind, index: number): number {
  const col = skillTreeCell(kind, index).col;
  return col < 0 ? 0 : col > 0 ? 2 : 1;
}
export function skillTreeTier(kind: SkillNodeKind, index: number): number {
  return skillTreeCell(kind, index).row;
}
export function skillTreePrereqs(kind: SkillNodeKind, index: number):
  Array<{ kind: SkillNodeKind; index: number }> {
  return (SKILL_TREE_EDGES[`${kind}-${index}`] ?? []).map(([k, i]) => ({ kind: k, index: i }));
}
export function skillTreePrereq(kind: SkillNodeKind, index: number):
  { kind: SkillNodeKind; index: number } | null {
  return skillTreePrereqs(kind, index)[0] ?? null;
}
