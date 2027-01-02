import { describe, it, expect } from 'vitest';
import { battleModeBadge, battleEntryToast, bountyReward } from './bountyMode';

describe('bounty battle mode helpers (일일/주간 현상금 전투 구분)', () => {
  it('field(일반 전투)에서는 배지를 표시하지 않는다', () => {
    expect(battleModeBadge({ kind: 'field' }, '이끼 슬라임')).toBeNull();
  });

  it('일일 현상금 배지: 청록/골드 톤 · 정예 ×3 · 몬스터명', () => {
    const b = battleModeBadge({ kind: 'bountyDaily', affixes: ['frenzy'] }, '안개 올빼미');
    expect(b).toEqual({ tone: 'daily', title: '일일 현상금', sub: '정예 ×3 · 안개 올빼미' });
  });

  it('주간 현상금 배지: 보라/크림슨 톤 · 변종 보스 · 접두사 2개', () => {
    const b = battleModeBadge({ kind: 'bountyWeekly', affixes: ['ironhide', 'vampiric'] }, '등대 수호자 엔트');
    expect(b).toEqual({ tone: 'weekly', title: '주간 현상금', sub: '변종 보스 · 강철피부 흡혈' });
    // 접두사가 없으면 부제는 '변종 보스'만
    expect(battleModeBadge({ kind: 'bountyWeekly' }, '등대 수호자 엔트'))
      .toEqual({ tone: 'weekly', title: '주간 현상금', sub: '변종 보스' });
  });

  it('시련의 탑·보스 러시·주간 레이드 배지 문구', () => {
    expect(battleModeBadge({ kind: 'tower', floor: 12, affixes: ['warded'] }, '늪 도마뱀'))
      .toEqual({ tone: 'tower', title: '시련의 탑 12층', sub: '변종 수호' });
    expect(battleModeBadge({ kind: 'rush', rushIdx: 2, affixes: ['glacial'] }, '빙결 군주'))
      .toEqual({ tone: 'rush', title: '보스 러시 3/5', sub: '변종 빙결' });
    expect(battleModeBadge({ kind: 'raid', affixes: [] }, '아스텔'))
      .toEqual({ tone: 'raid', title: '주간 레이드', sub: '아스텔' });
  });

  it('현상금 보상 미리보기는 winBattle 지급 공식과 동일하다', () => {
    // 일일: 30000 + band*1000 골드, 200 + band*5 정수
    expect(bountyReward('daily', 1)).toEqual({ gold: 31000, essence: 205 });
    expect(bountyReward('daily', 100)).toEqual({ gold: 130000, essence: 700 });
    // 주간: 300000 + band*5000 골드, 3000 + band*50 정수
    expect(bountyReward('weekly', 1)).toEqual({ gold: 305000, essence: 3050 });
    expect(bountyReward('weekly', 180)).toEqual({ gold: 1200000, essence: 12000 });
  });

  it('진입 토스트: 특수 모드는 보스여도 반드시 1회, 전환은 "전환" 문구', () => {
    expect(battleEntryToast({ kind: 'bountyDaily', monsterName: '안개 올빼미' }))
      .toBe('일일 현상금 시작 · 안개 올빼미');
    expect(battleEntryToast({ kind: 'bountyWeekly', monsterName: '등대 수호자 엔트' }))
      .toBe('주간 현상금 시작 · 등대 수호자 엔트');
    expect(battleEntryToast({ kind: 'bountyDaily', monsterName: '안개 버섯 요정', prevKind: 'bountyWeekly' }))
      .toBe('일일 현상금으로 전환 · 안개 버섯 요정');
    expect(battleEntryToast({ kind: 'bountyWeekly', monsterName: '등대 수호자 엔트', prevKind: 'bountyDaily' }))
      .toBe('주간 현상금으로 전환 · 등대 수호자 엔트');
    expect(battleEntryToast({ kind: 'tower', label: '시련의 탑 7층', monsterName: '늪 도마뱀' }))
      .toBe('시련의 탑 7층 시작 · 늪 도마뱀');
    expect(battleEntryToast({ kind: 'rush', label: '보스 러시 1/5', monsterName: '월광 소환사' }))
      .toBe('보스 러시 1/5 시작 · 월광 소환사');
    expect(battleEntryToast({ kind: 'raid', label: '주간 레이드', monsterName: '아스텔' }))
      .toBe('주간 레이드 시작 · 아스텔');
    // 일반 필드·던전은 기존 규칙 유지 → null
    expect(battleEntryToast({ kind: 'field', monsterName: '안개 올빼미' })).toBeNull();
  });
});
