import { describe, it, expect } from 'vitest';
import { isNewerSave, pickNewestSave } from './save';

describe('QA-001 save coordination', () => {
  it('revision decides newest, timestamp breaks ties', () => {
    expect(isNewerSave({ revision: 5, savedAt: 100 }, { revision: 4, savedAt: 999 })).toBe(true);
    expect(isNewerSave({ revision: 4, savedAt: 999 }, { revision: 5, savedAt: 100 })).toBe(false);
    expect(isNewerSave({ revision: 5, savedAt: 200 }, { revision: 5, savedAt: 100 })).toBe(true);
    expect(isNewerSave({ revision: 5, savedAt: 100 }, { revision: 5, savedAt: 100 })).toBe(false);
    expect(isNewerSave(null, { revision: 1 })).toBe(false);
    expect(isNewerSave({ revision: 1 }, null)).toBe(true);
  });
  it('QA-022 reset epoch beats any older-generation revision', () => {
    expect(isNewerSave({ epoch: 1, revision: 1 }, { epoch: 0, revision: 999 })).toBe(true);
    expect(isNewerSave({ epoch: 0, revision: 999 }, { epoch: 1, revision: 1 })).toBe(false);
  });
  it('pickNewestSave chooses across stores regardless of source', () => {
    const idb = { revision: 3, savedAt: 300, gold: 100 };
    const ls = { revision: 7, savedAt: 200, gold: 9000 };
    expect(pickNewestSave(idb, ls)?.gold).toBe(9000);
    expect(pickNewestSave(ls, idb)?.gold).toBe(9000);
    expect(pickNewestSave(null, ls)?.gold).toBe(9000);
    expect(pickNewestSave(null, null)).toBeNull();
  });
});
