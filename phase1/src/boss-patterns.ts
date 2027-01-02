// Stage 21 batch2 [21-4]: boss patternId telegraph / cast styles (pure data).
// MonsterDef.patternId was authored for the endgame bosses (and the raid /
// tower bosses) but never wired to a presentation. Each patternId now owns a
// distinct shape + palette so the warning and the hit read differently.
export type BossPatternKind =
  | 'lunarCross'      // 십자 (citadelBoss)
  | 'tidalRings'      // 원형 충격파 (trenchBoss)
  | 'forgeFan'        // 부채꼴 (forgeBoss)
  | 'stormStrikes'    // 다중 낙뢰 (stormBoss)
  | 'runeDiamond'     // 룬 마름모 (templeBoss)
  | 'globalBeam'      // 전역 빔 (raidAstel)
  | 'chaosSpiral'     // 혼돈 나선 (towerMirror)
  | 'defaultRing';    // patternId 없는 지역 보스용 기본 원형 경고

export interface BossPatternStyle {
  id: string;
  kind: BossPatternKind;
  /** Geometric shape family shown during the telegraph. */
  shape: 'cross' | 'circle' | 'cone' | 'bolts' | 'diamond' | 'beam' | 'spiral' | 'ring';
  shapeKo: string;
  color: number;
  accent: number;
}

export const BOSS_PATTERN_STYLES: Record<string, BossPatternStyle> = {
  citadelBoss: { id: 'citadelBoss', kind: 'lunarCross', shape: 'cross', shapeKo: '십자', color: 0xbfd4ff, accent: 0xe8f1ff },
  trenchBoss:  { id: 'trenchBoss', kind: 'tidalRings', shape: 'circle', shapeKo: '원형 충격파', color: 0x5fe0d0, accent: 0x9ff7ff },
  forgeBoss:   { id: 'forgeBoss', kind: 'forgeFan', shape: 'cone', shapeKo: '부채꼴', color: 0xff7a2a, accent: 0xffd35a },
  stormBoss:   { id: 'stormBoss', kind: 'stormStrikes', shape: 'bolts', shapeKo: '다중 낙뢰', color: 0xfff36a, accent: 0xb79aff },
  templeBoss:  { id: 'templeBoss', kind: 'runeDiamond', shape: 'diamond', shapeKo: '룬 마름모', color: 0xffd76a, accent: 0xfff3c2 },
  raidAstel:   { id: 'raidAstel', kind: 'globalBeam', shape: 'beam', shapeKo: '전역 빔', color: 0xfff2c0, accent: 0xffd76a },
  towerMirror: { id: 'towerMirror', kind: 'chaosSpiral', shape: 'spiral', shapeKo: '혼돈 나선', color: 0xd08aff, accent: 0x7ae8ff },
};

const DEFAULT_PATTERN: BossPatternStyle = {
  id: 'default', kind: 'defaultRing', shape: 'ring', shapeKo: '원형 경고', color: 0xe23b2e, accent: 0xffb0a0,
};

/** patternId가 있으면 고유 스타일, 없으면 기존 붉은 원형 경고를 반환한다. */
export function bossPatternStyle(patternId?: string): BossPatternStyle {
  return (patternId && BOSS_PATTERN_STYLES[patternId]) || DEFAULT_PATTERN;
}
