// 솜이 튜토리얼 합류(SC-002) ↔ 동료 시스템 정합:
// 스토리에서 "작은 서포터, 솜이가 파티에 합류했다"고 말한 뒤에도 동료 탭에서
// 다시 영입(100G)을 요구하던 불일치를 자동 영입·배치로 고친다.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  joinSomiOnTutorial, tutorialSomiJoined, TUTORIAL_MAX_DEPLOYED_COMPANIONS,
  TUTORIAL_STAGES, type TutorialCompanionSlot, type TutorialStage,
} from './tutorial';

const mainSrc = readFileSync(new URL('./main.ts', import.meta.url), 'utf8');

const slot = (recruited = false, deployed = false, plus = 0, hp = 9999): TutorialCompanionSlot =>
  ({ recruited, deployed, plus, hp });

const freshCompanions = () => ({
  ria: slot(),
  kai: slot(),
  somi: slot(),
});

describe('솜이 튜토리얼 자동 합류 (joinSomiOnTutorial)', () => {
  it('신규 Lv.1: 미영입 솜이 → 자동 영입 + 파티 자동 배치', () => {
    const c = freshCompanions();
    const r = joinSomiOnTutorial(c);
    expect(r).toEqual({ changed: true, newlyRecruited: true, newlyDeployed: true });
    expect(c.somi.recruited).toBe(true);
    expect(c.somi.deployed).toBe(true);
    // other companions untouched
    expect(c.ria).toEqual(slot());
    expect(c.kai).toEqual(slot());
  });

  it('골드/비용 인자 없이 상태만 바꾼다 (무료 합류 — 영입 비용 차감 없음)', () => {
    // helper signature takes only companions (+ slot limit) and mutates no currency field
    expect(joinSomiOnTutorial.length).toBeLessThanOrEqual(2);
    const c = freshCompanions();
    const wallet = { gold: 30 };
    joinSomiOnTutorial(c);
    expect(wallet.gold).toBe(30);
    // main join method must never deduct gold
    const method = mainSrc.match(/joinTutorialSomi\(\): boolean \{[\s\S]*?\n  \}/)?.[0] ?? '';
    expect(method).not.toBe('');
    expect(method).not.toMatch(/gold\s*[-+*\/]?=/);
    expect(method).toContain('companionStats');
  });

  it('중복 합류 금지·멱등: 두 번째 호출은 아무것도 바꾸지 않는다', () => {
    const c = freshCompanions();
    expect(joinSomiOnTutorial(c).newlyRecruited).toBe(true);
    c.somi.plus = 2;
    c.somi.hp = 123;
    const snapshot = JSON.parse(JSON.stringify(c));
    const again = joinSomiOnTutorial(c);
    expect(again).toEqual({ changed: false, newlyRecruited: false, newlyDeployed: false });
    expect(c).toEqual(snapshot);
  });

  it('이미 영입된 솜이는 배치/강화/HP를 절대 초기화하지 않는다', () => {
    // deployed + enhanced
    const a = freshCompanions();
    a.somi = slot(true, true, 3, 77);
    expect(joinSomiOnTutorial(a).changed).toBe(false);
    expect(a.somi).toEqual(slot(true, true, 3, 77));
    // recruited but intentionally benched — stay benched
    const b = freshCompanions();
    b.somi = slot(true, false, 1, 42);
    expect(joinSomiOnTutorial(b).changed).toBe(false);
    expect(b.somi).toEqual(slot(true, false, 1, 42));
  });

  it('파티 슬롯 여유 있음(다른 동료 2명 배치) → 세 번째 자리로 자동 배치', () => {
    const c = freshCompanions();
    c.ria = slot(true, true);
    c.kai = slot(true, true);
    const r = joinSomiOnTutorial(c);
    expect(r).toEqual({ changed: true, newlyRecruited: true, newlyDeployed: true });
    expect(c.somi.recruited).toBe(true);
    expect(c.somi.deployed).toBe(true);
  });

  it('파티 만석 레거시 보호: 다른 동료를 빼지 않고 솜이는 owned만 보장(deployed=false)', () => {
    const c = {
      ria: slot(true, true, 2, 300),
      kai: slot(true, true, 1, 250),
      guest: slot(true, true, 0, 200), // 3명 이미 배치 = 파티 만석 (hero + 3)
      somi: slot(),
    };
    const beforeOthers = JSON.parse(JSON.stringify({ ria: c.ria, kai: c.kai, guest: c.guest }));
    const r = joinSomiOnTutorial(c);
    expect(r).toEqual({ changed: true, newlyRecruited: true, newlyDeployed: false });
    expect(c.somi.recruited).toBe(true);
    expect(c.somi.deployed).toBe(false);
    // 기존 배치 동료 3명은 그대로 (누구도 강제 해제/초기화되지 않음)
    expect({ ria: c.ria, kai: c.kai, guest: c.guest }).toEqual(beforeOthers);
    expect(TUTORIAL_MAX_DEPLOYED_COMPANIONS).toBe(3);
  });

  it('somi 슬롯이 없는 비정상 레거시 데이터에서도 안전(변경 없음)', () => {
    const c: Record<string, TutorialCompanionSlot | undefined> = { ria: slot(), kai: slot() };
    expect(joinSomiOnTutorial(c)).toEqual({ changed: false, newlyRecruited: false, newlyDeployed: false });
    expect(c.somi).toBeUndefined();
  });
});

describe('튜토리얼 합류 시점 (tutorialSomiJoined)', () => {
  it('SC-001 / SC-001 전투 전에는 아직 합류 전', () => {
    expect(tutorialSomiJoined(false, 'sc001')).toBe(false);
    expect(tutorialSomiJoined(false, 'sc001_fight')).toBe(false);
  });

  it('SC-002부터 모든 이후 단계·완료는 합류 후', () => {
    const joinedStages: TutorialStage[] = ['sc002', 'sc002_skill', 'sc003', 'sc003_equip', 'sc004', 'sc004_auto', 'sc004_skill', 'done'];
    for (const s of joinedStages) expect(tutorialSomiJoined(false, s), s).toBe(true);
    expect(TUTORIAL_STAGES.filter(s => tutorialSomiJoined(false, s))).toEqual(joinedStages);
    expect(tutorialSomiJoined(true, 'sc001')).toBe(true);
  });
});

describe('main.ts 배선 (튜토리얼 표시 시점·완료·스킵·세이브 마이그레이션)', () => {
  it('SC-002 컷신 시작 시 자동 합류', () => {
    expect(mainSrc).toContain("if (scene === 'sc002' && this.joinTutorialSomi())");
  });

  it('튜토리얼 완료(completeTutorialFinal)와 스킵(skipTutorial) 모두 자동 합류', () => {
    const complete = mainSrc.match(/completeTutorialFinal\(\): void \{[\s\S]*?\n  \}/)?.[0] ?? '';
    const skip = mainSrc.match(/skipTutorial\(\): void \{[\s\S]*?\n  \}/)?.[0] ?? '';
    expect(complete).toContain('this.joinTutorialSomi()');
    expect(complete.indexOf('this.joinTutorialSomi()')).toBeLessThan(complete.indexOf('this.persist()'));
    expect(skip).toContain('this.joinTutorialSomi()');
    expect(skip.indexOf('this.joinTutorialSomi()')).toBeLessThan(skip.indexOf('this.persist()'));
  });

  it('기존 세이브 마이그레이션: 튜토리얼 완료/SC-002 이후 레거시 세이브도 자동 영입', () => {
    const migrate = mainSrc.match(/function migrateSave[\s\S]*?\n\}/)?.[0] ?? '';
    expect(migrate).toContain('tutorialSomiJoined(s.tutorialDone, s.tutorialStage)');
    expect(migrate).toContain('joinSomiOnTutorial(s.companions)');
    expect(migrate).toContain('companionStats(s.level, def.hpMult');
  });

  it('자동 합류 경로 어디에도 골드 차감이 없다', () => {
    // joinTutorialSomi method body (above) + cutscene/skip/complete have no gold mutation tied to somi
    const skip = mainSrc.match(/skipTutorial\(\): void \{[\s\S]*?\n  \}/)?.[0] ?? '';
    expect(skip).not.toMatch(/somi[\s\S]{0,120}gold\s*-=/i);
    expect(mainSrc).not.toContain('somi.cost');
  });
});
