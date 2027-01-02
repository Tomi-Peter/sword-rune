import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { SKILLS, MONSTERS, regionById, TEMPLE_RAID_ALTAR_OFFSET, CLASSES, type ClassId } from './data';
import { SKILL_VFX, skillVfxFor, skillVfxSignature } from './skill-vfx';
import { BOSS_PATTERN_STYLES, bossPatternStyle } from './boss-patterns';
import {
  advancementStageOf, heroAdvArtKey, heroBaseArtKey, resolveHeroArtKey, HERO_ADV_ART_KEYS,
} from './hero-art';

// Stage 21 2차 배치 (2027-01-02): temple 분리(21-1) · 스킬별 고유 VFX(21-4) ·
// 보스 patternId 예고/시전(21-4) · 1·2차 전직 외형 반영(21-3) 계약을 고정한다.
const main = readFileSync(new URL('./main.ts', import.meta.url), 'utf8');

describe('Stage 21-1 — temple 입장 좌표 ↔ 주간 레이드 제단 분리', () => {
  it('제단은 temple 입장점에서 150px 이상 떨어져 있고 지역 안에 머문다', () => {
    const temple = regionById('temple');
    const altar = { x: TEMPLE_RAID_ALTAR_OFFSET.x, y: temple.y0 + TEMPLE_RAID_ALTAR_OFFSET.dy };
    expect(Math.hypot(altar.x - temple.entrance.x, altar.y - temple.entrance.y)).toBeGreaterThanOrEqual(150);
    expect(altar.y).toBeGreaterThan(temple.y0 + 60);
    expect(altar.y).toBeLessThan(temple.y1 - 60);
  });

  it('main.ts 는 분리된 오프셋을 사용하고 기존 겹침 좌표(y0+430)를 쓰지 않는다', () => {
    expect(main).toContain('TEMPLE_RAID_ALTAR_OFFSET.x, y0 + TEMPLE_RAID_ALTAR_OFFSET.dy');
    expect(main).not.toMatch(/addPoi\('event', 780, y0 \+ 430/);
  });
});

describe('Stage 21-4 — 스킬별 고유 VFX (단일 slashFx 호 재사용 탈피)', () => {
  it('4직업 액티브 32종 모두 전용 VFX 스펙을 가지고 서로 다른 종류/팔레트다', () => {
    const ids = SKILLS.map(s => s.id);
    expect(ids).toHaveLength(32);
    for (const id of ids) expect(SKILL_VFX[id], id).toBeTruthy();
    const specs = ids.map(id => SKILL_VFX[id]);
    expect(new Set(specs.map(s => s.kind)).size).toBe(ids.length);
    expect(new Set(specs.map(skillVfxSignature)).size).toBe(ids.length);
    expect(new Set(specs.map(s => s.shape)).size).toBeGreaterThanOrEqual(6);
    expect(new Set(specs.map(s => s.motion)).size).toBeGreaterThanOrEqual(8);
  });

  it('미등록 스킬은 직업색 폴백 스펙으로 안전하게 떨어진다', () => {
    expect(skillVfxFor('no-such-skill', 'mage').id).toBe('fallback-mage');
    expect(skillVfxFor('no-such-skill', 'archer').id).toBe('fallback-archer');
  });

  it('main.ts 가 모든 스킬 kind 를 구현하고 공용 slashFx 대신 전용 VFX 를 호출한다', () => {
    for (const spec of Object.values(SKILL_VFX)) expect(main).toContain(`case '${spec.kind}'`);
    expect(main).toContain('playSkillVfx(');
    expect(main).toContain('skillImpactFx(');
    expect(main).toContain('skillVfxFor(sk.id, sk.classId)');
    // 스킬 타격에는 기존 단일 호 slashFx 를 더 이상 쓰지 않는다.
    expect(main).toContain('if (sk) this.skillImpactFx(sk, foe.sprite.x, foe.sprite.y - 45, hit.crit);');
    expect(main).not.toContain("this.slashFx(foe.sprite.x, foe.sprite.y - 45, sk?.aoe ? 0x7ae8ff : 0xffe9b0");
  });
});

describe('Stage 21-4 — 보스 patternId 고유 예고·시전 연출', () => {
  it('patternId 를 가진 모든 보스가 고유 스타일을 가지고 모양/종류가 겹치지 않는다', () => {
    const ids = Object.values(MONSTERS).filter(m => m.patternId).map(m => m.patternId!);
    expect(ids.length).toBeGreaterThanOrEqual(7);
    expect(new Set(ids)).toEqual(new Set(Object.keys(BOSS_PATTERN_STYLES)));
    const styles = Object.values(BOSS_PATTERN_STYLES);
    expect(new Set(styles.map(s => s.kind)).size).toBe(styles.length);
    expect(new Set(styles.map(s => s.shape)).size).toBe(styles.length);
    expect(styles.map(s => s.shape)).toEqual(expect.arrayContaining(['cross', 'circle', 'cone', 'bolts', 'beam']));
  });

  it('patternId 없는 지역 보스는 기존 붉은 원형 경고 폴백을 유지한다', () => {
    expect(bossPatternStyle(undefined).kind).toBe('defaultRing');
    expect(bossPatternStyle('unknown').shape).toBe('ring');
    expect(bossPatternStyle('citadelBoss').kind).toBe('lunarCross');
    expect(bossPatternStyle('raidAstel').kind).toBe('globalBeam');
  });

  it('main.ts 가 foe.def.patternId 를 연결해 예고와 시전을 분기한다', () => {
    expect(main).toContain('bossPatternStyle(foe.def.patternId)');
    expect(main).toContain('playBossPatternTelegraph(');
    expect(main).toContain('playBossPatternCast(');
    for (const style of Object.values(BOSS_PATTERN_STYLES)) expect(main).toContain(`case '${style.kind}'`);
    expect(main).not.toContain("const warn = this.add.circle(this.hero.x, this.hero.y - 10, 78, 0xe23b2e, 0.28).setDepth(4950)\n        .setStrokeStyle(3, 0xe23b2e, 0.9);\n      this.toast");
  });
});

describe('Stage 21-3 — 1·2차 전직 8종 외형 반영 (필드·전투·HUD 초상화)', () => {
  it('advancementStageOf 는 세이브의 전직 플래그를 0/1/2 단계로 읽는다', () => {
    expect(advancementStageOf('swordsman', { advanced: {}, advanced2: {} })).toBe(0);
    expect(advancementStageOf('swordsman', { advanced: { swordsman: true }, advanced2: {} })).toBe(1);
    expect(advancementStageOf('swordsman', { advanced: { swordsman: true }, advanced2: { swordsman: true } })).toBe(2);
    expect(advancementStageOf('swordsman', { advanced: { swordsman: true }, advanced2: { mage: true } })).toBe(1);
    expect(advancementStageOf('mage', { advanced2: { mage: true } })).toBe(2);
  });

  it('직업 4종 × 1·2차 전직 키 8종이 기존 승인 원화 키 규칙과 맞다', () => {
    for (const c of Object.keys(CLASSES) as ClassId[]) {
      expect(heroBaseArtKey(c)).toBe(CLASSES[c].sprite);
      expect(heroAdvArtKey(c, 0)).toBe(CLASSES[c].sprite);
      expect(heroAdvArtKey(c, 1)).toBe(`${CLASSES[c].sprite}-adv1`);
      expect(heroAdvArtKey(c, 2)).toBe(`${CLASSES[c].sprite}-adv2`);
    }
    expect(HERO_ADV_ART_KEYS).toHaveLength(8);
  });

  it('누락 키 폴백: 전직 원화 텍스처가 없으면 기본 직업 원화로 안전하게 떨어진다', () => {
    expect(resolveHeroArtKey('mage', 2, () => true)).toBe('hero-mage-adv2');
    expect(resolveHeroArtKey('mage', 2, () => false)).toBe('hero-mage');
    expect(resolveHeroArtKey('archer', 1, (k) => k === 'hero-archer')).toBe('hero-archer');
    expect(resolveHeroArtKey('guardian', 0, () => false)).toBe('hero-guardian');
  });

  it('main.ts 가 전직 원화 8종을 텍스처로 적재하고 필드·전투·초상화에 반영한다', () => {
    for (const key of HERO_ADV_ART_KEYS) expect(main).toContain(key);
    expect(main).toContain("'hero-knight-adv1': promoKnight1");
    expect(main).toContain("'hero-archer-adv2': promoArcher2");
    expect(main).toContain('refreshClassVisual(): void');
    expect(main).toContain('resolveHeroArtKey(this.save.classId, this.heroAdvStage()');
    expect(main).toContain('ensureAnims(sprite');
    expect(main).toContain('ensureHeroArtLoaded(want)');
    expect(main).toContain('heroArtFailed');
    expect(main).toContain('this.heroPortraitUrl()');
    expect(main).not.toContain('this.makeChar(this.classDef().sprite, 0, 0, 70)');
    expect(main).toContain('this.makeChar(this.heroArtKey(), 0, 0, 70)');
    // 전직 완료 동작이 외형 갱신을 호출한다 (기존 회귀 방지).
    expect(main).toMatch(/secondAdvance\(\)[\s\S]*?this\.refreshClassVisual\(\)/);
    expect(main).toMatch(/advanceClass\(\)[\s\S]*?this\.refreshClassVisual\(\)/);
  });
});

describe('Stage 21 2차 배치 — VFX 정리·배속 호환', () => {
  it('전투 종료 시 추적 VFX 를 모두 제거하고, 시간은 씬 시계(배속)만 쓴다', () => {
    expect(main).toContain('clearBattleFx();');
    expect(main).toMatch(/endBattleCleanup\(\): void \{\s*this\.battleId\+\+;/);
    expect(main).toContain('this.tweens.killTweensOf(obj as object);');
    // VFX 대기·트윈은 raw setTimeout 이 아니라 씬 time/tweens 를 쓴다.
    const start = main.indexOf('async playSkillVfx(');
    const end = main.indexOf('tweenP(config', start);
    expect(start).toBeGreaterThan(0);
    const body = main.slice(start, end);
    expect(body).toContain('this.fxWait(');
    expect(body).not.toContain('window.setTimeout');
    expect(body).not.toContain('setTimeout(');
    expect(body).not.toContain('playbackRate');
  });
});
