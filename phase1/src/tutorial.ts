// Early story / 솜이 tutorial (SC-001 ~ SC-004) — pure data + state helpers.
// Storyboard: docs/development-plan/story/STORY_EARLY_STORYBOARD_V1_20261229.md
// (appendix script). No Phaser / DOM dependency so it can be unit-tested.

export type TutorialStage =
  | 'sc001'         // SC-001 cutscene pending
  | 'sc001_fight'   // #koSpot on first 이끼 슬라임 POI → user taps to fight
  | 'sc002'         // SC-002 cutscene pending (after SC-001 battle win)
  | 'sc002_skill'   // ambush battle + #koSpot on .skillBtn (.skillBtn 1회 사용)
  | 'sc003'         // SC-003 cutscene pending (after weapon drop)
  | 'sc003_equip'   // #koSpot on nav bag → user equips the weapon
  | 'sc004'         // SC-004 cutscene pending (after equip)
  | 'sc004_auto'    // choice '자동사냥 먼저 켜기' → #koSpot on #autoHuntHud
  | 'sc004_skill'   // choice '스킬 먼저 배우기' → #koSpot on nav hero(skill)
  | 'done';

export const TUTORIAL_STAGES: readonly TutorialStage[] = [
  'sc001', 'sc001_fight', 'sc002', 'sc002_skill', 'sc003', 'sc003_equip',
  'sc004', 'sc004_auto', 'sc004_skill', 'done',
];

export type TutorialCutsceneId = 'sc001' | 'sc002' | 'sc003' | 'sc004';
export type TutorialChoiceId = 'auto' | 'skill';

export interface TutorialLine {
  /** Empty string = narration (no speaker slot / name area cleared). */
  speaker: string;
  text: string;
  narration?: boolean;
}

export interface TutorialScript {
  id: TutorialCutsceneId;
  portrait?: 'somi';
  lines: readonly TutorialLine[];
  choices?: boolean;
}

/** Exact lines from the storyboard appendix (대본 v1 원문). One line per page. */
export const TUTORIAL_SCRIPTS: Record<TutorialCutsceneId, TutorialScript> = {
  sc001: {
    id: 'sc001',
    lines: [
      { speaker: '', text: '룬이 깨진 그날, 초원의 빛이 흔들렸다.', narration: true },
      { speaker: '', text: '손에 잡힌 건 오래된 검 한 자루.', narration: true },
      { speaker: '주인공', text: '…일단, 앞에 놀석부터 쥐어 보자.' },
    ],
  },
  sc002: {
    id: 'sc002',
    portrait: 'somi',
    lines: [
      { speaker: '솜이', text: '멍! 주인님, 혼자선 안 댐요!' },
      { speaker: '솜이', text: '제가 옆에 있을게요!' },
      { speaker: '', text: '작은 서포터, 솜이가 파티에 합류했다.', narration: true },
    ],
  },
  sc003: {
    id: 'sc003',
    portrait: 'somi',
    lines: [
      { speaker: '솜이', text: '와, 반짝반짝해졌어요!' },
      { speaker: '솜이', text: '이제 훨씬 세졌겠는데요?' },
    ],
  },
  sc004: {
    id: 'sc004',
    portrait: 'somi',
    choices: true,
    lines: [
      { speaker: '솜이', text: '주인님은 어떤 식으로 싸우는 게 좋아요?' },
    ],
  },
};

export const TUTORIAL_CHOICES: readonly { id: TutorialChoiceId; label: string }[] = [
  { id: 'auto', label: '자동사냥 먼저 켜기' },
  { id: 'skill', label: '스킬 먼저 배우기' },
];

export const TUTORIAL_FINAL_LINE: TutorialLine = {
  speaker: '솜이', text: '앞으로 쭉 옆에서 지켜 줄게요! 멍!',
};

export const TUTORIAL_MOVE_GUIDE = '화면을 눌러 이동하고, 몬스터에게 다가가면 전투가 시작돼.';

/** Completion reward (granted on SC-004 completion and identically on skip). */
export const TUTORIAL_REWARD = { gold: 300, essence: 30, consumableId: 'hpPotion', consumableQty: 2 } as const;

/** SC-002 reward weapon (초원의 검 — existing item, no new asset). */
export const TUTORIAL_WEAPON_ID = 'sword1';

/** Companion party slots (MAX_PARTY 4 − hero = 3 active companions). */
export const TUTORIAL_MAX_DEPLOYED_COMPANIONS = 3;

export interface TutorialCompanionSlot {
  recruited: boolean;
  deployed: boolean;
  plus: number;
  hp: number;
}

export interface TutorialSomiJoinResult {
  changed: boolean;
  newlyRecruited: boolean;
  newlyDeployed: boolean;
}

/**
 * Story join of 솜이 (SC-002 "작은 서포터, 솜이가 파티에 합류했다").
 * - Free: only companion state is touched; gold is never deducted (the 100G
 *   companion recruit cost is ignored because the story already joined her).
 * - Idempotent: an already-recruited Somi (owned/deployed/benched, plus, hp)
 *   is never added again or reset.
 * - Party capacity: a new Somi is deployed only when a companion slot is free
 *   (fewer than `maxDeployed` other deployed companions). A full-party legacy
 *   save keeps every other companion as-is and only grants owned (recruited).
 */
export function joinSomiOnTutorial<T extends TutorialCompanionSlot>(
  companions: Record<string, T | undefined>,
  maxDeployed = TUTORIAL_MAX_DEPLOYED_COMPANIONS,
): TutorialSomiJoinResult {
  const cur = companions.somi;
  if (!cur || cur.recruited) {
    return { changed: false, newlyRecruited: false, newlyDeployed: false };
  }
  const othersDeployed = Object.entries(companions).filter(([id, st]) =>
    id !== 'somi' && !!st && st.recruited && st.deployed).length;
  const canDeploy = othersDeployed < Math.max(0, Math.floor(maxDeployed));
  cur.recruited = true;
  cur.deployed = canDeploy;
  return { changed: true, newlyRecruited: true, newlyDeployed: canDeploy };
}

/** True once the tutorial story has reached the SC-002 join (or is finished). */
export function tutorialSomiJoined(tutorialDone: boolean, stage: TutorialStage): boolean {
  if (tutorialDone) return true;
  return TUTORIAL_STAGES.indexOf(stage) >= TUTORIAL_STAGES.indexOf('sc002');
}

/** One dialogue page holds at most 3 script lines. */
export const TUTORIAL_MAX_LINES_PER_PAGE = 3;

/** Split lines into dialogue pages of at most `perPage` lines (default 3). */
export function tutorialPages<T>(lines: readonly T[], perPage = TUTORIAL_MAX_LINES_PER_PAGE): T[][] {
  const size = Math.max(1, Math.floor(perPage));
  const pages: T[][] = [];
  for (let i = 0; i < lines.length; i += size) pages.push(lines.slice(i, i + size));
  return pages;
}

export function isTutorialStage(v: unknown): v is TutorialStage {
  return typeof v === 'string' && (TUTORIAL_STAGES as readonly string[]).includes(v);
}

export function isTutorialCutsceneId(v: unknown): v is TutorialCutsceneId {
  return v === 'sc001' || v === 'sc002' || v === 'sc003' || v === 'sc004';
}

export function stageNeedsCutscene(stage: TutorialStage): stage is TutorialCutsceneId {
  return stage === 'sc001' || stage === 'sc002' || stage === 'sc003' || stage === 'sc004';
}

export interface TutorialSaveShape {
  tutorialDone?: unknown;
  tutorialStage?: unknown;
  level?: unknown;
  quest?: unknown;
  hunt?: unknown;
  counters?: { kills?: unknown } | null;
}

export interface TutorialState {
  tutorialDone: boolean;
  tutorialStage: TutorialStage;
}

/**
 * Backward compatibility for existing saves.
 * - explicit `tutorialDone` (boolean) wins; a legacy in-flight stage is kept when false.
 * - legacy saves without tutorial fields: any progress (level > 1, quest !== 'talk',
 *   hunt > 0, kills > 0) defaults to tutorialDone = true (never interrupts existing players).
 * - brand-new saves (freshSave) carry tutorialDone=false explicitly.
 */
export function resolveTutorialState(raw: TutorialSaveShape | null | undefined): TutorialState {
  const r = raw ?? {};
  if (r.tutorialDone === true) return { tutorialDone: true, tutorialStage: 'done' };
  if (r.tutorialDone === false) {
    return { tutorialDone: false, tutorialStage: isTutorialStage(r.tutorialStage) ? r.tutorialStage : 'sc001' };
  }
  const level = typeof r.level === 'number' && Number.isFinite(r.level) ? r.level : 1;
  const quest = typeof r.quest === 'string' ? r.quest : 'talk';
  const hunt = typeof r.hunt === 'number' && Number.isFinite(r.hunt) ? r.hunt : 0;
  const kills = typeof r.counters?.kills === 'number' && Number.isFinite(r.counters.kills) ? r.counters.kills : 0;
  const progressed = level > 1 || quest !== 'talk' || hunt > 0 || kills > 0;
  return progressed
    ? { tutorialDone: true, tutorialStage: 'done' }
    : { tutorialDone: false, tutorialStage: 'sc001' };
}

/** Stage transition after a tutorial cutscene closes. */
export function stageAfterCutscene(scene: TutorialCutsceneId, choice?: TutorialChoiceId): TutorialStage {
  switch (scene) {
    case 'sc001': return 'sc001_fight';
    case 'sc002': return 'sc002_skill';
    case 'sc003': return 'sc003_equip';
    case 'sc004': return choice === 'skill' ? 'sc004_skill' : 'sc004_auto';
  }
}

/** Stage transition after a tutorial field battle victory. */
export function stageAfterFight(stage: TutorialStage): TutorialStage {
  if (stage === 'sc001_fight') return 'sc002';
  if (stage === 'sc002_skill') return 'sc003';
  return stage;
}

/** Stage transition after equipping the tutorial weapon. */
export function stageAfterEquip(stage: TutorialStage): TutorialStage {
  return stage === 'sc003_equip' ? 'sc004' : stage;
}

/** Stage transition after the SC-004 choice. */
export function stageAfterChoice(choice: TutorialChoiceId): TutorialStage {
  return choice === 'skill' ? 'sc004_skill' : 'sc004_auto';
}

/**
 * Single-cutscene FIFO queue. Only one cutscene plays at a time; a request for a
 * scene that is already active or queued is ignored (no duplicate playback).
 */
export class CutsceneQueue<T extends string = string> {
  private items: T[] = [];
  private activeItem: T | null = null;

  get active(): T | null { return this.activeItem; }
  get pending(): readonly T[] { return this.items; }
  get size(): number { return this.items.length; }
  get isEmpty(): boolean { return this.activeItem === null && this.items.length === 0; }

  enqueue(item: T): boolean {
    if (this.activeItem === item || this.items.includes(item)) return false;
    this.items.push(item);
    return true;
  }

  /** Begin the next queued cutscene if none is active. Returns it or null. */
  startNext(): T | null {
    if (this.activeItem !== null) return null;
    this.activeItem = this.items.shift() ?? null;
    return this.activeItem;
  }

  /** Finish the active cutscene and immediately start the next queued one. */
  finish(): T | null {
    this.activeItem = null;
    return this.startNext();
  }

  clear(): void {
    this.items = [];
    this.activeItem = null;
  }
}
