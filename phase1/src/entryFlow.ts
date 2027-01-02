// Entry / post-tutorial popup order (pure — no Phaser / DOM dependency).
// Rule (2027-01-02): a brand-new player (!tutorialDone) always plays the
// SC-001~SC-004 tutorial first; the daily attendance reward never opens ahead
// of it. When the tutorial ends or is skipped, the attendance popup opens with
// a short one-line notice, and the one-time Kakao link prompt is offered only
// after that popup is closed (never at the same time). Existing players
// (tutorialDone) keep the old entry behaviour: only unclaimed attendance.

export type EntryPopup = 'attendance' | 'cloud-link';

/** One-line notice shown at the top of the attendance popup right after the tutorial. */
export const TUTORIAL_ATTENDANCE_NOTICE = '모험 준비 보상으로 매일 출석 선물을 받을 수 있어요!';

/** Entry-time auto attendance popup is allowed only once the tutorial is finished. */
export function entryAttendanceAllowed(tutorialDone: boolean): boolean {
  return tutorialDone === true;
}

export interface AfterTutorialPopupState {
  tutorialDone: boolean;
  attendanceClaimable: boolean;
  attendanceAutoOpenedToday: boolean;
  cloudLinkPromptSeen: boolean;
  cloudLinked: boolean;
}

/**
 * Popups eligible right after the tutorial ends or is skipped, in strict
 * display order: attendance first, then the cloud link prompt (shown only
 * after the attendance popup is closed).
 */
export function afterTutorialPopups(s: AfterTutorialPopupState): EntryPopup[] {
  if (!entryAttendanceAllowed(s.tutorialDone)) return [];
  const out: EntryPopup[] = [];
  if (s.attendanceClaimable && !s.attendanceAutoOpenedToday) out.push('attendance');
  if (!s.cloudLinkPromptSeen && !s.cloudLinked) out.push('cloud-link');
  return out;
}
