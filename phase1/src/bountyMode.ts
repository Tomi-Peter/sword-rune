// Bounty / endgame battle mode UI helpers (pure, unit-tested).
// 2027-01-02: 일일/주간 현상금 전투 구분 — 상단 모드 배지 · 진입 토스트 · 도전 창 보상 미리보기.
import { AFFIXES, type AffixId } from './domain';

export type BattleCtxKind = 'field' | 'tower' | 'rush' | 'bountyDaily' | 'bountyWeekly' | 'raid';
export type BountyKind = 'daily' | 'weekly';

export interface BattleCtxLike {
  kind: BattleCtxKind;
  floor?: number;
  rushIdx?: number;
  affixes?: AffixId[];
  label?: string;
}

export type BattleModeTone = 'daily' | 'weekly' | 'tower' | 'rush' | 'raid';

export interface BattleModeBadge {
  tone: BattleModeTone;
  title: string;
  sub: string;
}

/**
 * 상단 고정 전투 모드 배지 내용. `field`(일반 필드·던전)면 null → 배지 자체를 숨긴다.
 * monsterName 은 이번 전투에 실제로 소환된 몬스터 이름(def.name)이다.
 */
export function battleModeBadge(ctx: BattleCtxLike, monsterName: string): BattleModeBadge | null {
  const affixNames = (ctx.affixes ?? [])
    .map(a => AFFIXES[a]?.name)
    .filter((n): n is string => !!n);
  switch (ctx.kind) {
    case 'bountyDaily':
      return { tone: 'daily', title: '일일 현상금', sub: `정예 ×3 · ${monsterName}` };
    case 'bountyWeekly':
      return {
        tone: 'weekly',
        title: '주간 현상금',
        sub: affixNames.length ? `변종 보스 · ${affixNames.slice(0, 2).join(' ')}` : '변종 보스',
      };
    case 'tower':
      return {
        tone: 'tower',
        title: `시련의 탑 ${ctx.floor ?? 1}층`,
        sub: affixNames.length ? `변종 ${affixNames.join(' ')}` : '',
      };
    case 'rush':
      return {
        tone: 'rush',
        title: `보스 러시 ${(ctx.rushIdx ?? 0) + 1}/5`,
        sub: affixNames.length ? `변종 ${affixNames.join(' ')}` : '',
      };
    case 'raid':
      return { tone: 'raid', title: '주간 레이드', sub: monsterName };
    default:
      return null;
  }
}

export interface BountyReward {
  gold: number;
  essence: number;
}

/**
 * 현상금 완료 보상 — winBattle() 의 지급 공식과 완전히 동일하다.
 * band = 대상 몬스터 지역의 recommendedLevel (예: 초원 1, 숲 10 …).
 */
export function bountyReward(kind: BountyKind, band: number): BountyReward {
  return kind === 'daily'
    ? { gold: 30000 + band * 1000, essence: 200 + band * 5 }
    : { gold: 300000 + band * 5000, essence: 3000 + band * 50 };
}

export interface BattleEntryToastInput {
  kind: BattleCtxKind;
  label?: string;
  monsterName: string;
  /** 직전 전투가 아직 진행 중일 때 그 모드(일일↔주간 전환 문구용). */
  prevKind?: BattleCtxKind | null;
}

/**
 * 특수 모드 진입 토스트. 보스(def.boss)여도 반드시 1회 표시한다.
 * 일반 필드·던전(field)은 null → 기존 토스트 규칙을 그대로 따른다.
 */
export function battleEntryToast(input: BattleEntryToastInput): string | null {
  const { kind, label, monsterName, prevKind } = input;
  switch (kind) {
    case 'bountyDaily':
      return `${prevKind === 'bountyWeekly' ? '일일 현상금으로 전환' : '일일 현상금 시작'} · ${monsterName}`;
    case 'bountyWeekly':
      return `${prevKind === 'bountyDaily' ? '주간 현상금으로 전환' : '주간 현상금 시작'} · ${monsterName}`;
    case 'tower':
    case 'rush':
    case 'raid':
      return label ? `${label} 시작 · ${monsterName}` : null;
    default:
      return null;
  }
}
