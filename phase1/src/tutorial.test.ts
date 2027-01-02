import { describe, it, expect } from 'vitest';
import {
  CutsceneQueue, TUTORIAL_CHOICES, TUTORIAL_MAX_LINES_PER_PAGE, TUTORIAL_SCRIPTS,
  TUTORIAL_FINAL_LINE, TUTORIAL_MOVE_GUIDE, isTutorialCutsceneId, isTutorialStage,
  resolveTutorialState, stageAfterChoice, stageAfterCutscene, stageAfterEquip, stageAfterFight,
  stageNeedsCutscene, tutorialPages,
} from './tutorial';

describe('tutorial save migration (tutorialDone)', () => {
  it('brand-new save starts the tutorial (tutorialDone=false, sc001)', () => {
    expect(resolveTutorialState({ tutorialDone: false, tutorialStage: 'sc001', level: 1, quest: 'talk', hunt: 0 }))
      .toEqual({ tutorialDone: false, tutorialStage: 'sc001' });
    // fresh save without an explicit tutorialStage still starts at SC-001
    expect(resolveTutorialState({ tutorialDone: false, level: 1, quest: 'talk' }))
      .toEqual({ tutorialDone: false, tutorialStage: 'sc001' });
  });

  it('legacy progressed saves default to tutorialDone=true (never interrupted)', () => {
    // legacy save: no tutorial fields at all
    expect(resolveTutorialState({ level: 5, quest: 'talk', hunt: 0 })).toEqual({ tutorialDone: true, tutorialStage: 'done' });
    expect(resolveTutorialState({ level: 1, quest: 'hunt', hunt: 0 })).toEqual({ tutorialDone: true, tutorialStage: 'done' });
    expect(resolveTutorialState({ level: 1, quest: 'talk', hunt: 2 })).toEqual({ tutorialDone: true, tutorialStage: 'done' });
    expect(resolveTutorialState({ level: 1, quest: 'talk', counters: { kills: 1 } })).toEqual({ tutorialDone: true, tutorialStage: 'done' });
    expect(resolveTutorialState({ level: 1, quest: 'done' })).toEqual({ tutorialDone: true, tutorialStage: 'done' });
    expect(resolveTutorialState({ level: 12, quest: 'light', hunt: 3, counters: { kills: 40 } }))
      .toEqual({ tutorialDone: true, tutorialStage: 'done' });
  });

  it('legacy save with zero progress starts the tutorial', () => {
    expect(resolveTutorialState({ level: 1, quest: 'talk', hunt: 0, counters: {} }))
      .toEqual({ tutorialDone: false, tutorialStage: 'sc001' });
    expect(resolveTutorialState(null)).toEqual({ tutorialDone: false, tutorialStage: 'sc001' });
  });

  it('explicit tutorialDone=true always wins and clears any in-flight stage', () => {
    expect(resolveTutorialState({ tutorialDone: true, tutorialStage: 'sc002', level: 1, quest: 'talk' }))
      .toEqual({ tutorialDone: true, tutorialStage: 'done' });
  });

  it('in-flight tutorial resumes its persisted stage (or sc001 when invalid)', () => {
    expect(resolveTutorialState({ tutorialDone: false, tutorialStage: 'sc003_equip' }))
      .toEqual({ tutorialDone: false, tutorialStage: 'sc003_equip' });
    expect(resolveTutorialState({ tutorialDone: false, tutorialStage: 'bogus' }))
      .toEqual({ tutorialDone: false, tutorialStage: 'sc001' });
  });
});

describe('tutorial stage machine', () => {
  it('recognises valid stages and cutscene ids', () => {
    expect(isTutorialStage('sc004_auto')).toBe(true);
    expect(isTutorialStage('done')).toBe(true);
    expect(isTutorialStage('sc999')).toBe(false);
    expect(isTutorialCutsceneId('sc002')).toBe(true);
    expect(isTutorialCutsceneId('sc004_auto')).toBe(false);
    expect(stageNeedsCutscene('sc001')).toBe(true);
    expect(stageNeedsCutscene('sc001_fight')).toBe(false);
  });

  it('walks SC-001 → SC-002 → SC-003 → SC-004 → done transitions', () => {
    expect(stageAfterCutscene('sc001')).toBe('sc001_fight');
    expect(stageAfterFight('sc001_fight')).toBe('sc002');
    expect(stageAfterCutscene('sc002')).toBe('sc002_skill');
    expect(stageAfterFight('sc002_skill')).toBe('sc003');
    expect(stageAfterCutscene('sc003')).toBe('sc003_equip');
    expect(stageAfterEquip('sc003_equip')).toBe('sc004');
    expect(stageAfterCutscene('sc004', 'auto')).toBe('sc004_auto');
    expect(stageAfterCutscene('sc004', 'skill')).toBe('sc004_skill');
    expect(stageAfterChoice('auto')).toBe('sc004_auto');
    expect(stageAfterChoice('skill')).toBe('sc004_skill');
  });

  it('leaves unrelated stages untouched', () => {
    expect(stageAfterFight('sc003_equip')).toBe('sc003_equip');
    expect(stageAfterEquip('sc002')).toBe('sc002');
  });
});

describe('tutorial script (storyboard appendix)', () => {
  it('SC-001 has 3 lines: 2 narration without a speaker + hero line', () => {
    const s = TUTORIAL_SCRIPTS.sc001;
    expect(s.lines).toHaveLength(3);
    expect(s.lines[0]).toMatchObject({ speaker: '', narration: true, text: '룬이 깨진 그날, 초원의 빛이 흔들렸다.' });
    expect(s.lines[1]).toMatchObject({ speaker: '', narration: true, text: '손에 잡힌 건 오래된 검 한 자루.' });
    expect(s.lines[2]).toMatchObject({ speaker: '주인공', text: '…일단, 앞에 놀석부터 쥐어 보자.' });
    expect(s.portrait).toBeUndefined();
  });

  it('SC-002..SC-004 carry the 솜이 portrait, SC-004 offers 2 choices', () => {
    expect(TUTORIAL_SCRIPTS.sc002.portrait).toBe('somi');
    expect(TUTORIAL_SCRIPTS.sc002.lines.map(l => l.text)).toEqual([
      '멍! 주인님, 혼자선 안 댐요!', '제가 옆에 있을게요!', '작은 서포터, 솜이가 파티에 합류했다.',
    ]);
    expect(TUTORIAL_SCRIPTS.sc003.lines.map(l => l.text)).toEqual(['와, 반짝반짝해졌어요!', '이제 훨씬 세졌겠는데요?']);
    expect(TUTORIAL_SCRIPTS.sc003.portrait).toBe('somi');
    expect(TUTORIAL_SCRIPTS.sc004.lines.map(l => l.text)).toEqual(['주인님은 어떤 식으로 싸우는 게 좋아요?']);
    expect(TUTORIAL_SCRIPTS.sc004.choices).toBe(true);
    expect(TUTORIAL_SCRIPTS.sc004.portrait).toBe('somi');
    expect(TUTORIAL_CHOICES.map(c => c.label)).toEqual(['자동사냥 먼저 켜기', '스킬 먼저 배우기']);
    expect(TUTORIAL_FINAL_LINE.text).toBe('앞으로 쭉 옆에서 지켜 줄게요! 멍!');
    expect(TUTORIAL_MOVE_GUIDE).toContain('이동');
  });

  it('dialogue pages hold at most 3 lines and each line fits a 3-line page', () => {
    for (const script of Object.values(TUTORIAL_SCRIPTS)) {
      for (const page of tutorialPages(script.lines)) expect(page.length).toBeLessThanOrEqual(TUTORIAL_MAX_LINES_PER_PAGE);
      for (const line of script.lines) expect(line.text.length).toBeLessThanOrEqual(60);
    }
    expect(TUTORIAL_FINAL_LINE.text.length).toBeLessThanOrEqual(60);
    expect(tutorialPages([1, 2, 3, 4, 5, 6, 7])).toEqual([[1, 2, 3], [4, 5, 6], [7]]);
    expect(tutorialPages([])).toEqual([]);
  });
});

describe('cutscene queue (single active, FIFO, dedupe)', () => {
  it('plays one cutscene at a time and keeps FIFO order', () => {
    const q = new CutsceneQueue<'sc001' | 'sc002' | 'sc003'>();
    expect(q.isEmpty).toBe(true);
    expect(q.enqueue('sc001')).toBe(true);
    expect(q.enqueue('sc002')).toBe(true);
    expect(q.size).toBe(2);
    expect(q.startNext()).toBe('sc001');
    expect(q.active).toBe('sc001');
    expect(q.size).toBe(1);
    // a second start while one is active returns null (never overlaps)
    expect(q.startNext()).toBeNull();
    expect(q.finish()).toBe('sc002');
    expect(q.active).toBe('sc002');
    expect(q.finish()).toBeNull();
    expect(q.isEmpty).toBe(true);
  });

  it('ignores duplicate requests for the active or queued scene', () => {
    const q = new CutsceneQueue<'sc001' | 'sc002'>();
    expect(q.enqueue('sc001')).toBe(true);
    expect(q.startNext()).toBe('sc001');
    expect(q.enqueue('sc001')).toBe(false); // already active
    expect(q.enqueue('sc002')).toBe(true);
    expect(q.enqueue('sc002')).toBe(false); // already queued
    expect(q.size).toBe(1);
    expect(q.finish()).toBe('sc002');
  });

  it('clear drops active and pending scenes (skip)', () => {
    const q = new CutsceneQueue<'sc001' | 'sc002'>();
    q.enqueue('sc001'); q.enqueue('sc002'); q.startNext();
    q.clear();
    expect(q.isEmpty).toBe(true);
    expect(q.active).toBeNull();
    expect(q.startNext()).toBeNull();
  });
});
