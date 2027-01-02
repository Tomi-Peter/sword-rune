import { describe, it, expect } from 'vitest';
import {
  TUTORIAL_ATTENDANCE_NOTICE, afterTutorialPopups, entryAttendanceAllowed,
  type AfterTutorialPopupState,
} from './entryFlow';

const base: AfterTutorialPopupState = {
  tutorialDone: true,
  attendanceClaimable: true,
  attendanceAutoOpenedToday: false,
  cloudLinkPromptSeen: false,
  cloudLinked: false,
};

describe('entry popup gate (tutorial first)', () => {
  it('new player (!tutorialDone): entry attendance auto-open is blocked so SC-001 runs first', () => {
    expect(entryAttendanceAllowed(false)).toBe(false);
    expect(afterTutorialPopups({ ...base, tutorialDone: false })).toEqual([]);
  });

  it('existing player (tutorialDone): entry attendance auto-open is allowed (regression)', () => {
    expect(entryAttendanceAllowed(true)).toBe(true);
  });
});

describe('post-tutorial popup order (attendance → cloud link)', () => {
  it('tutorial end / skip: attendance popup first, cloud link prompt after it', () => {
    const seq = afterTutorialPopups(base);
    expect(seq).toEqual(['attendance', 'cloud-link']);
    expect(seq[0]).toBe('attendance');
    expect(seq.indexOf('cloud-link')).toBeGreaterThan(seq.indexOf('attendance'));
  });

  it('attendance already claimed/auto-opened today: only the cloud link prompt', () => {
    expect(afterTutorialPopups({ ...base, attendanceClaimable: false })).toEqual(['cloud-link']);
    expect(afterTutorialPopups({ ...base, attendanceAutoOpenedToday: true })).toEqual(['cloud-link']);
  });

  it('cloud link already linked or prompt already seen: only attendance', () => {
    expect(afterTutorialPopups({ ...base, cloudLinked: true })).toEqual(['attendance']);
    expect(afterTutorialPopups({ ...base, cloudLinkPromptSeen: true })).toEqual(['attendance']);
  });

  it('nothing left to show: empty sequence', () => {
    expect(afterTutorialPopups({
      ...base, attendanceClaimable: false, cloudLinkPromptSeen: true,
    })).toEqual([]);
  });

  it('notice is a single short Korean line mentioning the daily attendance gift', () => {
    expect(TUTORIAL_ATTENDANCE_NOTICE).toBe('모험 준비 보상으로 매일 출석 선물을 받을 수 있어요!');
    expect(TUTORIAL_ATTENDANCE_NOTICE).not.toMatch(/\n/);
    expect(TUTORIAL_ATTENDANCE_NOTICE.length).toBeLessThanOrEqual(40);
  });
});
