// Stage 21 batch2 [21-3]: advancement appearance helpers (pure, unit-tested).
// The approved promotion art (8 originals already used on the job cards) is
// now reused for the field / battle / HUD portrait according to the saved
// advancement stage. No new binary art is created.
import { CLASSES, type ClassId } from './data';

export type AdvancementStage = 0 | 1 | 2;

export interface AdvancementFlags {
  advanced?: Record<string, boolean>;
  advanced2?: Record<string, boolean>;
}

/** 0 = base class, 1 = first advancement, 2 = second advancement. */
export function advancementStageOf(classId: ClassId, flags: AdvancementFlags): AdvancementStage {
  if (flags.advanced2?.[classId]) return 2;
  if (flags.advanced?.[classId]) return 1;
  return 0;
}

/** Base Phaser texture key (existing hero-*-f original). */
export function heroBaseArtKey(classId: ClassId): string {
  return CLASSES[classId].sprite;
}

/** Texture key for the advancement stage: base key or `${base}-adv1|adv2`. */
export function heroAdvArtKey(classId: ClassId, stage: AdvancementStage): string {
  const base = heroBaseArtKey(classId);
  return stage === 0 ? base : `${base}-adv${stage}`;
}

/**
 * Safe resolution for the field sprite: use the advancement art only when its
 * texture is really available, otherwise fall back to the base hero original.
 * Missing / failed keys can never blank the hero.
 */
export function resolveHeroArtKey(classId: ClassId, stage: AdvancementStage,
                                   exists: (key: string) => boolean): string {
  const want = heroAdvArtKey(classId, stage);
  if (want === heroBaseArtKey(classId)) return want;
  return exists(want) ? want : heroBaseArtKey(classId);
}

/** All 8 advancement texture keys (4 classes × 1st/2nd advancement). */
export const HERO_ADV_ART_KEYS: readonly string[] = (Object.keys(CLASSES) as ClassId[])
  .flatMap(id => [heroAdvArtKey(id, 1), heroAdvArtKey(id, 2)]);
