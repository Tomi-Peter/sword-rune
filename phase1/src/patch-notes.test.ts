import { describe, expect, it } from 'vitest';
import { PATCH_NOTES, CURRENT_PATCH } from './patch-notes';

// Mandatory QA gate: every patch deployment must update patch-notes.ts.
// These tests keep the notes well-formed so title/settings never diverge.
describe('patch notes', () => {
  it('has a current entry with 3-5 headline changes', () => {
    expect(CURRENT_PATCH).toBe(PATCH_NOTES[0]);
    expect(CURRENT_PATCH.changes.length).toBeGreaterThanOrEqual(3);
    expect(CURRENT_PATCH.changes.length).toBeLessThanOrEqual(5);
  });

  it('every entry has rN version, ISO date and 3-5 changes', () => {
    for (const n of PATCH_NOTES) {
      expect(n.version).toMatch(/^r\d+$/);
      expect(n.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(n.changes.length).toBeGreaterThanOrEqual(3);
      expect(n.changes.length).toBeLessThanOrEqual(5);
      for (const c of n.changes) expect(c.trim().length).toBeGreaterThan(0);
    }
  });

  it('is newest-first with unique, strictly decreasing versions', () => {
    const nums = PATCH_NOTES.map(n => Number(n.version.slice(1)));
    expect(new Set(nums).size).toBe(nums.length);
    for (let i = 1; i < nums.length; i++) expect(nums[i]).toBeLessThan(nums[i - 1]);
    const dates = PATCH_NOTES.map(n => n.date);
    for (let i = 1; i < dates.length; i++) expect(dates[i] <= dates[i - 1]).toBe(true);
  });

  it('keeps previous patch history viewable', () => {
    expect(PATCH_NOTES.length).toBeGreaterThanOrEqual(2);
  });
});
