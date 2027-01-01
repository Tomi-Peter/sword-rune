// Stage 12 — battle / auto-hunt speed ×1 / ×2 / ×3.
// Pure helpers (no Phaser / DOM) so save migration and pacing can be unit-tested.
export const ALLOWED_SPEEDS = [1, 2, 3] as const;
export type BattleSpeed = (typeof ALLOWED_SPEEDS)[number];

/** Legacy saves without the field, or any corrupt value, safely fall back to ×1. */
export function normalizeBattleSpeed(raw: unknown): BattleSpeed {
  const n = typeof raw === 'number'
    ? raw
    : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : Number.NaN;
  return (ALLOWED_SPEEDS as readonly number[]).includes(n) ? (n as BattleSpeed) : 1;
}

/** Cycles ×1 → ×2 → ×3 → ×1 (unknown input starts from the normalized ×1). */
export function nextBattleSpeed(cur: unknown): BattleSpeed {
  const n = normalizeBattleSpeed(cur);
  return (n === 1 ? 2 : n === 2 ? 3 : 1) as BattleSpeed;
}

/** Scales a millisecond duration for the given speed, never below 1ms. */
export function scaleBattleMs(ms: number, speed: unknown): number {
  const s = normalizeBattleSpeed(speed);
  const v = Number.isFinite(ms) ? ms : 0;
  return Math.max(1, Math.round(v / s));
}
