import { describe, it, expect } from 'vitest';
import { ALLOWED_SPEEDS, normalizeBattleSpeed, nextBattleSpeed, scaleBattleMs } from './battleSpeed';

describe('Stage 12 battle speed helpers', () => {
  it('ALLOWED_SPEEDS is exactly ×1/×2/×3', () => {
    expect([...ALLOWED_SPEEDS]).toEqual([1, 2, 3]);
  });

  it('normalizeBattleSpeed keeps 1/2/3 and defaults legacy or invalid values to 1', () => {
    expect(normalizeBattleSpeed(1)).toBe(1);
    expect(normalizeBattleSpeed(2)).toBe(2);
    expect(normalizeBattleSpeed(3)).toBe(3);
    expect(normalizeBattleSpeed('2')).toBe(2);
    // legacy saves missing the field
    expect(normalizeBattleSpeed(undefined)).toBe(1);
    expect(normalizeBattleSpeed(null)).toBe(1);
    expect(normalizeBattleSpeed(({} as { battleSpeed?: number }).battleSpeed)).toBe(1);
    // corrupt / out-of-range values
    expect(normalizeBattleSpeed(0)).toBe(1);
    expect(normalizeBattleSpeed(4)).toBe(1);
    expect(normalizeBattleSpeed(-3)).toBe(1);
    expect(normalizeBattleSpeed(2.5)).toBe(1);
    expect(normalizeBattleSpeed(Number.NaN)).toBe(1);
    expect(normalizeBattleSpeed(Number.POSITIVE_INFINITY)).toBe(1);
    expect(normalizeBattleSpeed('')).toBe(1);
    expect(normalizeBattleSpeed('fast')).toBe(1);
    expect(normalizeBattleSpeed(true)).toBe(1);
  });

  it('nextBattleSpeed cycles 1 → 2 → 3 → 1', () => {
    expect(nextBattleSpeed(1)).toBe(2);
    expect(nextBattleSpeed(2)).toBe(3);
    expect(nextBattleSpeed(3)).toBe(1);
    let s: 1 | 2 | 3 = 1;
    for (let i = 0; i < 6; i++) s = nextBattleSpeed(s);
    expect(s).toBe(1);
    // invalid input starts from normalized ×1
    expect(nextBattleSpeed(undefined)).toBe(2);
    expect(nextBattleSpeed(99)).toBe(2);
  });

  it('scaleBattleMs divides by speed with a safe positive floor', () => {
    expect(scaleBattleMs(1000, 1)).toBe(1000);
    expect(scaleBattleMs(1000, 2)).toBe(500);
    expect(scaleBattleMs(1000, 3)).toBe(333);
    expect(scaleBattleMs(1200, 3)).toBe(400);
    expect(scaleBattleMs(900, 2)).toBe(450);
    expect(scaleBattleMs(170, 2)).toBe(85);
    expect(scaleBattleMs(190, 3)).toBe(63);
    expect(scaleBattleMs(1400, 3)).toBe(467);
    // floor: never zero or negative
    expect(scaleBattleMs(1, 3)).toBe(1);
    expect(scaleBattleMs(0, 3)).toBe(1);
    expect(scaleBattleMs(-100, 2)).toBe(1);
    expect(scaleBattleMs(Number.NaN, 2)).toBe(1);
    // invalid speed falls back to ×1 pacing
    expect(scaleBattleMs(500, 0)).toBe(500);
    expect(scaleBattleMs(500, 99)).toBe(500);
  });

  it('save JSON round-trip keeps a valid speed and migrates missing legacy field to 1', () => {
    const legacy = JSON.parse(JSON.stringify({ level: 12, gold: 340 }));
    expect(normalizeBattleSpeed(legacy.battleSpeed)).toBe(1);
    const saved = JSON.parse(JSON.stringify({ level: 12, battleSpeed: 3 }));
    expect(normalizeBattleSpeed(saved.battleSpeed)).toBe(3);
  });
});
