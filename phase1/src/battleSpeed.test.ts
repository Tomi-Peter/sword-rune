import { describe, it, expect } from 'vitest';
import { ALLOWED_SPEEDS, normalizeBattleSpeed, nextBattleSpeed, battleSpeedFactor, scaleBattleMs } from './battleSpeed';

describe('Stage 12 battle speed helpers (×1 / ×1.5 / ×2)', () => {
  it('ALLOWED_SPEEDS is exactly ×1/×1.5/×2', () => {
    expect([...ALLOWED_SPEEDS]).toEqual([1, 1.5, 2]);
  });

  it('normalizeBattleSpeed keeps 1/1.5/2 and defaults legacy or invalid values to 1', () => {
    expect(normalizeBattleSpeed(1)).toBe(1);
    expect(normalizeBattleSpeed(1.5)).toBe(1.5);
    expect(normalizeBattleSpeed(2)).toBe(2);
    expect(normalizeBattleSpeed('1.5')).toBe(1.5);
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
    expect(normalizeBattleSpeed(1.25)).toBe(1);
    expect(normalizeBattleSpeed(Number.NaN)).toBe(1);
    expect(normalizeBattleSpeed(Number.POSITIVE_INFINITY)).toBe(1);
    expect(normalizeBattleSpeed('')).toBe(1);
    expect(normalizeBattleSpeed('fast')).toBe(1);
    expect(normalizeBattleSpeed(true)).toBe(1);
  });

  it('normalizeBattleSpeed clamps the legacy ×3 save to ×2 instead of dropping to ×1', () => {
    expect(normalizeBattleSpeed(3)).toBe(2);
    expect(normalizeBattleSpeed('3')).toBe(2);
    const legacy = JSON.parse(JSON.stringify({ level: 12, battleSpeed: 3 }));
    expect(normalizeBattleSpeed(legacy.battleSpeed)).toBe(2);
  });

  it('nextBattleSpeed cycles 1 → 1.5 → 2 → 1', () => {
    expect(nextBattleSpeed(1)).toBe(1.5);
    expect(nextBattleSpeed(1.5)).toBe(2);
    expect(nextBattleSpeed(2)).toBe(1);
    let s: 1 | 1.5 | 2 = 1;
    for (let i = 0; i < 6; i++) s = nextBattleSpeed(s);
    expect(s).toBe(1);
    // invalid input starts from normalized ×1
    expect(nextBattleSpeed(undefined)).toBe(1.5);
    expect(nextBattleSpeed(99)).toBe(1.5);
    // legacy ×3 loads as ×2, so the next tap returns to ×1
    expect(nextBattleSpeed(3)).toBe(1);
  });

  it('battleSpeedFactor maps ×1/×1.5/×2 to the pacing curve 1.25 / 1.55 / 1.85', () => {
    expect(battleSpeedFactor(1)).toBe(1.25);
    expect(battleSpeedFactor(1.5)).toBe(1.55);
    expect(battleSpeedFactor(2)).toBe(1.85);
  });

  it('scaleBattleMs divides by the pacing factor with a safe positive floor', () => {
    expect(scaleBattleMs(12000, 1)).toBe(9600);
    expect(scaleBattleMs(12000, 1.5)).toBe(7742);
    expect(scaleBattleMs(12000, 2)).toBe(6486);
    expect(scaleBattleMs(1000, 1)).toBe(800);
    expect(scaleBattleMs(1000, 2)).toBe(541);
    expect(scaleBattleMs(1200, 1.5)).toBe(774);
    expect(scaleBattleMs(900, 1.5)).toBe(581);
    expect(scaleBattleMs(900, 2)).toBe(486);
    expect(scaleBattleMs(170, 2)).toBe(92);
    expect(scaleBattleMs(190, 2)).toBe(103);
    expect(scaleBattleMs(1400, 2)).toBe(757);
    // legacy ×3 input clamps to ×2 pacing
    expect(scaleBattleMs(1000, 3)).toBe(541);
    // floor: never zero or negative
    expect(scaleBattleMs(1, 2)).toBe(1);
    expect(scaleBattleMs(1, 1.5)).toBe(1);
    expect(scaleBattleMs(0, 2)).toBe(1);
    expect(scaleBattleMs(-100, 2)).toBe(1);
    expect(scaleBattleMs(Number.NaN, 2)).toBe(1);
    // invalid speed falls back to ×1 pacing
    expect(scaleBattleMs(500, 0)).toBe(400);
    expect(scaleBattleMs(500, 99)).toBe(400);
  });

  it('save JSON round-trip keeps a valid speed and migrates missing legacy field to 1', () => {
    const legacy = JSON.parse(JSON.stringify({ level: 12, gold: 340 }));
    expect(normalizeBattleSpeed(legacy.battleSpeed)).toBe(1);
    const saved = JSON.parse(JSON.stringify({ level: 12, battleSpeed: 1.5 }));
    expect(normalizeBattleSpeed(saved.battleSpeed)).toBe(1.5);
    const oldMax = JSON.parse(JSON.stringify({ level: 12, battleSpeed: 3 }));
    expect(normalizeBattleSpeed(oldMax.battleSpeed)).toBe(2);
  });
});
