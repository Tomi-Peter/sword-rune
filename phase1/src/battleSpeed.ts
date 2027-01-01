// Stage 12 — battle / auto-hunt speed ×1 / ×1.5 / ×2.
// Pure helpers (no Phaser / DOM) so save migration and pacing can be unit-tested.
export const ALLOWED_SPEEDS = [1, 1.5, 2] as const;
export type BattleSpeed = (typeof ALLOWED_SPEEDS)[number];

/** Saves from the earlier ×1/×2/×3 release stored 3; it clamps to the current max (×2). */
const LEGACY_MAX_SPEED = 3;

/** Legacy saves without the field, or any corrupt value, safely fall back to ×1; legacy 3 clamps to ×2. */
export function normalizeBattleSpeed(raw: unknown): BattleSpeed {
  const n = typeof raw === 'number'
    ? raw
    : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : Number.NaN;
  if (!Number.isFinite(n)) return 1;
  if (n === LEGACY_MAX_SPEED) return 2;
  return (ALLOWED_SPEEDS as readonly number[]).includes(n) ? (n as BattleSpeed) : 1;
}

/** Cycles ×1 → ×1.5 → ×2 → ×1 (unknown input starts from the normalized ×1). */
export function nextBattleSpeed(cur: unknown): BattleSpeed {
  const n = normalizeBattleSpeed(cur);
  return (n === 1 ? 1.5 : n === 1.5 ? 2 : 1) as BattleSpeed;
}

/** Scales a millisecond duration for the given speed, never below 1ms. */
export function scaleBattleMs(ms: number, speed: unknown): number {
  const s = normalizeBattleSpeed(speed);
  const v = Number.isFinite(ms) ? ms : 0;
  return Math.max(1, Math.round(v / s));
}
