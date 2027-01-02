import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BUILD_PRESETS } from './data';

// Stage 21-5 (2027-01-02 STAGE21-DESIGN-HANDOFF): 스킬 탭 [추천 스킬 빌드] 진입/팝업 UI 제거.
// 내부 프리셋 데이터·계산·세이브 호환(buildPreset)은 보존한다는 계약을 소스 수준에서 고정한다.
const main = readFileSync(new URL('./main.ts', import.meta.url), 'utf8');

describe('Stage 21-5 — 스킬 탭 추천 스킬 빌드 진입 UI 제거', () => {
  it('스킬 탭 foot 에 추천 스킬 빌드 버튼이 없고 [초기화][강화] 2버튼만 있다', () => {
    expect(main).not.toContain('skillPresetEntry');
    expect(main).not.toContain('showBuildPopup');
    expect(main).not.toContain('build-pop');
    expect(main).toMatch(/id="skillReset">초기화<\/button><button type="button" class="btn primary" data-invest=/);
  });

  it('내부 프리셋 데이터·계산·적용·세이브 호환은 그대로 유지한다', () => {
    expect(Object.keys(BUILD_PRESETS).sort()).toEqual(['aoe', 'single', 'survival']);
    expect(main).toContain('presetPlan(preset: BuildPresetId)');
    expect(main).toContain('applyBuildPreset(preset: BuildPresetId): void');
    expect(main).toContain('s.buildPreset = raw.buildPreset ?? null');
    expect(main).toContain('this.save.buildPreset = preset;');
  });
});
