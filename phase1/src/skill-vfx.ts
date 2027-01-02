// Stage 21 batch2 [21-4]: per-skill VFX specifications (pure data, unit-tested).
// Every active skill in SKILLS (4 classes × 8) owns a distinct kind + palette
// so the battle renderer never reuses one generic slash arc for every skill.
import type { ClassId } from './data';

export type SkillVfxKind =
  | 'whirlRing' | 'runeSlam' | 'dawnPillars' | 'dawnCross'
  | 'chargeDash' | 'crescentWave' | 'bloodRune' | 'heavenSword'
  | 'flameRing' | 'frostShard' | 'hexBarrier' | 'meteorFall'
  | 'chainBolt' | 'iceLance' | 'manaFountain' | 'meteorRain'
  | 'shieldSlam' | 'stoneWall' | 'holyCross' | 'judgePillar'
  | 'earthCrack' | 'wallRam' | 'dawnHalo' | 'lighthouseSweep'
  | 'arrowFan' | 'pierceShot' | 'windSwirl' | 'arrowRain'
  | 'rapidVolley' | 'poisonDart' | 'snareTrap' | 'starSnipe';

export interface SkillVfxSpec {
  id: string;
  kind: SkillVfxKind;
  /** Main stroke / particle colour. */
  color: number;
  /** Highlight / secondary colour. */
  accent: number;
  /** Coarse visual family (kept distinct within a class where it matters). */
  shape: 'arc' | 'sigil' | 'beam' | 'cross' | 'dash' | 'wave' | 'sword' | 'ring' | 'shard'
    | 'hex' | 'orb' | 'bolt' | 'shield' | 'wall' | 'halo' | 'arrow' | 'swirl' | 'trap' | 'star';
  motion: 'spin' | 'slam' | 'rise' | 'cross' | 'dash' | 'wave' | 'drop' | 'pierce'
    | 'orbit' | 'chain' | 'rain' | 'fan';
}

export const SKILL_VFX: Record<string, SkillVfxSpec> = {
  // 검사 (steel / dawn gold / blood crimson / pale sky sword)
  whirl:        { id: 'whirl', kind: 'whirlRing', color: 0x7ae8ff, accent: 0xe8fbff, shape: 'arc', motion: 'spin' },
  heavy:        { id: 'heavy', kind: 'runeSlam', color: 0xffd76a, accent: 0xfff3c2, shape: 'sigil', motion: 'slam' },
  heal:         { id: 'heal', kind: 'dawnPillars', color: 0xffe9a0, accent: 0xfffbe0, shape: 'beam', motion: 'rise' },
  dawnblade:    { id: 'dawnblade', kind: 'dawnCross', color: 0xffb347, accent: 0xfff1c2, shape: 'cross', motion: 'cross' },
  chargeblade:  { id: 'chargeblade', kind: 'chargeDash', color: 0x9fe8ff, accent: 0xffffff, shape: 'dash', motion: 'dash' },
  swordwave:    { id: 'swordwave', kind: 'crescentWave', color: 0x6fd8ff, accent: 0xd8f6ff, shape: 'wave', motion: 'wave' },
  bloodoath:    { id: 'bloodoath', kind: 'bloodRune', color: 0xff4d6d, accent: 0xffb3c1, shape: 'sigil', motion: 'rise' },
  heavensword:  { id: 'heavensword', kind: 'heavenSword', color: 0xdfefff, accent: 0xffffff, shape: 'sword', motion: 'drop' },

  // 마법사 (fire / frost / arcane / lightning)
  firering:     { id: 'firering', kind: 'flameRing', color: 0xff7a2a, accent: 0xffd35a, shape: 'ring', motion: 'spin' },
  frostbolt:    { id: 'frostbolt', kind: 'frostShard', color: 0xa8e8ff, accent: 0xffffff, shape: 'shard', motion: 'pierce' },
  manashield:   { id: 'manashield', kind: 'hexBarrier', color: 0x8ab4ff, accent: 0xd0e0ff, shape: 'hex', motion: 'orbit' },
  meteor:       { id: 'meteor', kind: 'meteorFall', color: 0xff6a2a, accent: 0xffd35a, shape: 'orb', motion: 'drop' },
  chainlightning: { id: 'chainlightning', kind: 'chainBolt', color: 0xfff36a, accent: 0xb79aff, shape: 'bolt', motion: 'chain' },
  icespear:     { id: 'icespear', kind: 'iceLance', color: 0x7fd8ff, accent: 0xe8fbff, shape: 'shard', motion: 'pierce' },
  manaspring:   { id: 'manaspring', kind: 'manaFountain', color: 0x5fb8ff, accent: 0xcfeaff, shape: 'ring', motion: 'rise' },
  meteorshower: { id: 'meteorshower', kind: 'meteorRain', color: 0xffae4a, accent: 0xffe28a, shape: 'orb', motion: 'rain' },

  // 수호자 (holy gold / stone / beacon light)
  shieldbash:   { id: 'shieldbash', kind: 'shieldSlam', color: 0xffe7a0, accent: 0xfff8dd, shape: 'shield', motion: 'slam' },
  tauntwall:    { id: 'tauntwall', kind: 'stoneWall', color: 0xd9c08a, accent: 0xfff0c8, shape: 'wall', motion: 'rise' },
  holylight:    { id: 'holylight', kind: 'holyCross', color: 0xfff2b0, accent: 0xffffff, shape: 'cross', motion: 'rise' },
  judgement:    { id: 'judgement', kind: 'judgePillar', color: 0xffd93d, accent: 0xfff7c8, shape: 'beam', motion: 'drop' },
  earthslam:    { id: 'earthslam', kind: 'earthCrack', color: 0xe0b978, accent: 0x7a5a2a, shape: 'ring', motion: 'slam' },
  wallcharge:   { id: 'wallcharge', kind: 'wallRam', color: 0xbfe3ff, accent: 0xffffff, shape: 'wall', motion: 'dash' },
  dawnprayer:   { id: 'dawnprayer', kind: 'dawnHalo', color: 0xffdf9a, accent: 0xfff7dd, shape: 'halo', motion: 'rise' },
  lighthousejudge: { id: 'lighthousejudge', kind: 'lighthouseSweep', color: 0xfff6c8, accent: 0xffe28a, shape: 'beam', motion: 'orbit' },

  // 궁수 (wind green / poison / star light)
  multishot:    { id: 'multishot', kind: 'arrowFan', color: 0x8dff9a, accent: 0xe0ffe0, shape: 'arrow', motion: 'fan' },
  pierce:       { id: 'pierce', kind: 'pierceShot', color: 0xb8ffb0, accent: 0xffffff, shape: 'arrow', motion: 'pierce' },
  windstep:     { id: 'windstep', kind: 'windSwirl', color: 0x8dff9a, accent: 0xd8ffd8, shape: 'swirl', motion: 'spin' },
  arrowrain:    { id: 'arrowrain', kind: 'arrowRain', color: 0xa8ff8d, accent: 0xe8ffe0, shape: 'arrow', motion: 'rain' },
  rapidshot:    { id: 'rapidshot', kind: 'rapidVolley', color: 0xd8ffb0, accent: 0xffffff, shape: 'arrow', motion: 'fan' },
  poisonarrow:  { id: 'poisonarrow', kind: 'poisonDart', color: 0xa6ff5a, accent: 0xb06aff, shape: 'orb', motion: 'pierce' },
  snaretrap:    { id: 'snaretrap', kind: 'snareTrap', color: 0xc9d68a, accent: 0x6f8a4a, shape: 'trap', motion: 'slam' },
  starsnipe:    { id: 'starsnipe', kind: 'starSnipe', color: 0xfff7c2, accent: 0xffe28a, shape: 'star', motion: 'pierce' },
};

const CLASS_FALLBACK: Record<ClassId, SkillVfxSpec> = {
  swordsman: { id: 'fallback-swordsman', kind: 'crescentWave', color: 0x7ae8ff, accent: 0xe8fbff, shape: 'wave', motion: 'wave' },
  mage: { id: 'fallback-mage', kind: 'hexBarrier', color: 0xff9a3d, accent: 0xffe0b0, shape: 'hex', motion: 'orbit' },
  guardian: { id: 'fallback-guardian', kind: 'shieldSlam', color: 0xffe9a3, accent: 0xfff8dd, shape: 'shield', motion: 'slam' },
  archer: { id: 'fallback-archer', kind: 'arrowFan', color: 0x8dff9a, accent: 0xe0ffe0, shape: 'arrow', motion: 'fan' },
};

/** A skill always resolves to a spec; unknown ids keep a class-coloured fallback. */
export function skillVfxFor(id: string, classId?: ClassId): SkillVfxSpec {
  return SKILL_VFX[id] ?? CLASS_FALLBACK[classId ?? 'swordsman'];
}

/** Unique visual signature per spec (kind + colours) — used by unit tests. */
export function skillVfxSignature(spec: SkillVfxSpec): string {
  return `${spec.kind}:${spec.color}:${spec.accent}`;
}
