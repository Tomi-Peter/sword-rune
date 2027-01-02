import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { MONSTERS } from './data';
import { CODEX_MONSTER_IDS, CODEX_PAGES, codexRegionOf, codexRegisterNotice, isCodexMonster, recordCodexKills } from './codex';
import { TUTORIAL_CHOICES, TUTORIAL_SCRIPTS, stageAfterChoice, stageAfterCutscene } from './tutorial';
import {
  STORY_MONSTERS, STORY_MONSTER_BY_ID, STORY_MONSTER_BY_SCENE, STORY_MONSTER_SOURCE,
  isStoryMonsterId, resolveStoryMonsterPresentation, storyMonsterAssetUrl, storyMonsterForScene,
  storyMonsterTextureKey,
} from './story-monsters';

interface ManifestItem {
  id: string;
  name: string;
  baseMonsterTemplateCandidate: string;
  sceneCandidate: string;
  runtime: { path: string; width: number; height: number; bytes: number; sha256: string; channels: string };
  targetBytes: number;
  sizeTargetMet: boolean;
}
interface Manifest {
  runtimeTotalBytes: number;
  items: ManifestItem[];
}

const MANIFEST = JSON.parse(
  readFileSync(new URL('../../art/story-monsters-v1/manifest.json', import.meta.url), 'utf8'),
) as Manifest;

const sha256 = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

/** RIFF/WEBP 헤더에서 실제 치수·알파 유무를 읽는다(외부 의존성 없음). */
function webpInfo(bytes: Uint8Array): { format: string; width: number; height: number; alpha: boolean; riffBytes: number } {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  expect(ascii(0, 4)).toBe('RIFF');
  expect(ascii(8, 12)).toBe('WEBP');
  const riffBytes = (bytes[4] | (bytes[5] << 8) | (bytes[6] << 16) | (bytes[7] << 24)) >>> 0;
  const chunk = ascii(12, 16);
  if (chunk === 'VP8X') {
    const flags = bytes[20];
    const width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
    const height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
    return { format: chunk, width, height, alpha: !!(flags & 0x10), riffBytes };
  }
  throw new Error(`unexpected WebP chunk ${chunk}`);
}

describe('Stage 09 Story v2 몬스터 5종 — PR #37 manifest 고정', () => {
  it('정확히 5종이며 PR #37 runtime manifest와 항목·수치·해시가 1:1 일치한다', () => {
    expect(STORY_MONSTERS).toHaveLength(5);
    expect(MANIFEST.items).toHaveLength(5);
    expect(STORY_MONSTERS.map(m => m.id).sort()).toEqual(MANIFEST.items.map(i => i.id).sort());
    for (const def of STORY_MONSTERS) {
      const item = MANIFEST.items.find(i => i.id === def.id)!;
      expect(item, def.id).toBeTruthy();
      expect(def.name).toBe(item.name);
      expect(def.baseMonsterId).toBe(item.baseMonsterTemplateCandidate);
      if (def.sceneId === 'future-only') expect(item.sceneCandidate).toBe('future-only');
      else expect(item.sceneCandidate.startsWith(def.sceneId)).toBe(true);
      expect(item.runtime.path).toBe(`runtime/${def.id}.webp`);
      expect(def.assetPath).toBe(`story-monsters/${def.id}.webp`);
      expect(def.width).toBe(item.runtime.width);
      expect(def.height).toBe(item.runtime.height);
      expect(def.bytes).toBe(item.runtime.bytes);
      expect(def.sha256).toBe(item.runtime.sha256);
      expect(def.targetBytes).toBe(item.targetBytes);
      expect(item.sizeTargetMet).toBe(true);
      expect(def.bytes).toBeLessThanOrEqual(def.targetBytes);
    }
    const total = STORY_MONSTERS.reduce((sum, m) => sum + m.bytes, 0);
    expect(total).toBe(STORY_MONSTER_SOURCE.runtimeTotalBytes);
    expect(total).toBe(MANIFEST.runtimeTotalBytes);
    expect(total).toBe(181068);
    expect(total).toBeLessThanOrEqual(295 * 1024);
    expect(STORY_MONSTER_SOURCE.pr).toBe(37);
    expect(STORY_MONSTER_SOURCE.manifestSha256).toBe(sha256(
      readFileSync(new URL('../../art/story-monsters-v1/manifest.json', import.meta.url)),
    ));
  });
});

describe('Stage 09 Story v2 몬스터 5종 — 도감 60종·기존 몬스터 96종 격리', () => {
  it('MONSTERS 96종과 도감 60종 allowlist는 그대로이고 스토리 5종은 어디에도 등록되지 않는다', () => {
    expect(Object.keys(MONSTERS)).toHaveLength(96);
    expect(CODEX_MONSTER_IDS.size).toBe(60);
    expect(CODEX_PAGES.map(p => p.monsterIds.length)).toEqual([5, 6, 7, 7, 8, 8, 9, 10]);
    for (const def of STORY_MONSTERS) {
      expect(MONSTERS[def.id], def.id).toBeUndefined();
      expect(isCodexMonster(def.id), def.id).toBe(false);
      expect(codexRegionOf(def.id), def.id).toBeNull();
      expect(codexRegisterNotice({}, def.id), def.id).toBeNull();
      // 스토리 별칭은 기존 도감/보스 이름과 다르다(이름 덮어쓰기 없음).
      expect(Object.values(MONSTERS).some(m => m.name === def.name), def.name).toBe(false);
      expect(Object.values(MONSTERS).some(m => m.id === def.id), def.id).toBe(false);
    }
    expect(isStoryMonsterId('story-rift-slime')).toBe(true);
    expect(isStoryMonsterId('slime')).toBe(false);
  });

  it('스토리 id 처치를 도감 카운터에 넣어도 60종 allowlist 밖이라 기록되지 않는다', () => {
    const counters: Record<string, number> = {};
    const added = recordCodexKills(counters, STORY_MONSTERS.map(m => m.id));
    expect(added).toEqual([]);
    expect(counters).toEqual({});
    // 기존 몬스터 id는 같은 함수에서 정상 누적된다(함수 회귀 없음).
    const live: Record<string, number> = {};
    expect(recordCodexKills(live, ['slime'])).toEqual(['slime']);
    expect(live.codex_slime).toBe(1);
  });
});

describe('Stage 09 Story v2 몬스터 5종 — 장면 매핑·템플릿 권위 보존', () => {
  it('baseMonsterId는 기존 MONSTERS 템플릿을 그대로 가리키고 수치·이름을 바꾸지 않는다', () => {
    const expected: Record<string, string> = {
      'story-rift-slime': 'slime',
      'story-rune-ent': 'forestBoss',
      'story-forgotten-knight': 'desertSkeleton',
      'story-rift-tracker': 'snowWolf',
      'story-rift-watcher': 'canyonBoss',
    };
    for (const def of STORY_MONSTERS) {
      expect(def.baseMonsterId).toBe(expected[def.id]);
      const template = MONSTERS[def.baseMonsterId];
      expect(template, def.id).toBeTruthy();
      expect(template.id).toBe(def.baseMonsterId);
      expect(def.name).not.toBe(template.name);
    }
    // 충돌 QA 문서의 기준 레벨·보스 표시 그대로.
    expect(MONSTERS.slime.level).toBe(1);
    expect(MONSTERS.forestBoss.level).toBe(13);
    expect(MONSTERS.forestBoss.boss).toBe(true);
    expect(MONSTERS.desertSkeleton.level).toBe(21);
    expect(MONSTERS.snowWolf.level).toBe(30);
    expect(MONSTERS.canyonBoss.level).toBe(54);
    expect(MONSTERS.canyonBoss.boss).toBe(true);
  });

  it('활성 장면은 SC-001/SC-010/SC-050뿐이고 SC-020/SC-030은 비어 있다(추가 전투 금지)', () => {
    expect([...STORY_MONSTER_BY_SCENE.keys()]).toEqual(['SC-001', 'SC-010', 'SC-050']);
    expect(storyMonsterForScene('SC-001')!.id).toBe('story-rift-slime');
    expect(storyMonsterForScene('SC-010')!.id).toBe('story-rune-ent');
    expect(storyMonsterForScene('SC-050')!.id).toBe('story-rift-watcher');
    for (const empty of ['SC-002', 'SC-003', 'SC-004', 'SC-020', 'SC-030', 'SC-999']) {
      expect(storyMonsterForScene(empty), empty).toBeUndefined();
      expect(resolveStoryMonsterPresentation(empty), empty).toBeNull();
    }
    // 향후 슬롯 2종은 어떤 활성 장면에도 연결되지 않는다.
    const active = new Set([...STORY_MONSTER_BY_SCENE.values()].map(m => m.id));
    expect(active.has('story-forgotten-knight')).toBe(false);
    expect(active.has('story-rift-tracker')).toBe(false);

    const sc001 = resolveStoryMonsterPresentation('SC-001')!;
    expect(sc001.template).toBe(MONSTERS.slime);
    expect(sc001.art.id).toBe('story-rift-slime');
    expect(resolveStoryMonsterPresentation('SC-010')!.template).toBe(MONSTERS.forestBoss);
    expect(resolveStoryMonsterPresentation('SC-050')!.template).toBe(MONSTERS.canyonBoss);
  });

  it('텍스처 키는 기존 enemy-b-* 와 겹치지 않고 URL은 상대 경로 정적 파일이다', () => {
    const keys = STORY_MONSTERS.map(m => storyMonsterTextureKey(m.id));
    expect(new Set(keys).size).toBe(5);
    for (const def of STORY_MONSTERS) {
      const key = storyMonsterTextureKey(def.id);
      expect(key).toBe(`story-monster-${def.id}`);
      expect(key).not.toBe(`enemy-b-${def.baseMonsterId}`);
      expect(key.startsWith('enemy-b-')).toBe(false);
      expect(storyMonsterAssetUrl(def.id)).toBe(def.assetPath);
      expect(storyMonsterAssetUrl(def.id)).toMatch(/^story-monsters\/story-[a-z-]+\.webp$/);
    }
    const src = readFileSync(new URL('./story-monsters.ts', import.meta.url), 'utf8');
    expect(src).not.toContain('data:image');
    expect(src).not.toContain('base64,');
    expect(STORY_MONSTER_BY_ID.size).toBe(5);
  });
});

describe('Stage 09 Story v2 몬스터 5종 — 채택 WebP 5종 바이트·치수·알파', () => {
  it('public 배치 5종이 art 원본과 바이트 동일하며 sha256·용량·치수·알파가 manifest와 일치한다', () => {
    const publicDir = new URL('../public/story-monsters/', import.meta.url);
    expect(readdirSync(publicDir).sort()).toEqual(STORY_MONSTERS.map(m => `${m.id}.webp`).sort());
    for (const def of STORY_MONSTERS) {
      const pub = readFileSync(new URL(`../public/${def.assetPath}`, import.meta.url));
      const art = readFileSync(new URL(`../../art/story-monsters-v1/runtime/${def.id}.webp`, import.meta.url));
      expect(pub.byteLength, def.id).toBe(def.bytes);
      expect(art.byteLength, def.id).toBe(def.bytes);
      expect(Array.from(pub)).toEqual(Array.from(art));
      expect(sha256(pub)).toBe(def.sha256);
      expect(sha256(art)).toBe(def.sha256);
      const info = webpInfo(pub);
      expect(info.format, def.id).toBe('VP8X');
      expect(info.alpha, def.id).toBe(true);
      expect(info.width, def.id).toBe(def.width);
      expect(info.height, def.id).toBe(def.height);
      expect(info.riffBytes, def.id).toBe(pub.byteLength - 8);
    }
  });
});

describe('Stage 09 Story v2 몬스터 5종 — 기존 튜토리얼 SC-001~004 비간섭', () => {
  it('튜토리얼 컷신 4개와 분기 계약은 그대로이고 스토리 외형은 SC-002~004에 붙지 않는다', () => {
    expect(Object.keys(TUTORIAL_SCRIPTS)).toEqual(['sc001', 'sc002', 'sc003', 'sc004']);
    expect(TUTORIAL_SCRIPTS.sc001.lines).toHaveLength(3);
    expect(TUTORIAL_SCRIPTS.sc004.choices).toBe(true);
    expect(TUTORIAL_CHOICES.map(c => c.id)).toEqual(['auto', 'skill']);
    expect(stageAfterCutscene('sc001')).toBe('sc001_fight');
    expect(stageAfterCutscene('sc004', 'auto')).toBe('sc004_auto');
    expect(stageAfterCutscene('sc004', 'skill')).toBe('sc004_skill');
    expect(stageAfterChoice('auto')).toBe('sc004_auto');
    for (const scene of ['SC-002', 'SC-003', 'SC-004']) {
      expect(storyMonsterForScene(scene), scene).toBeUndefined();
    }
    // SC-001의 스토리 외형은 튜토리얼 첫 전투에 실제로 나오는 이끼 슬라임(slime) 템플릿을 쓴다.
    expect(resolveStoryMonsterPresentation('SC-001')!.template.id).toBe('slime');
  });

  it('main.ts는 스토리 몬스터를 기존 직렬 텍스처 큐로만 지연 로드하고 MONSTERS에 등록하지 않는다', () => {
    const main = readFileSync(new URL('./main.ts', import.meta.url), 'utf8');
    expect(main).toContain("from './story-monsters'");
    expect(main).toContain('loadStoryMonsterTexture');
    expect(main).toContain('storyMonsterTextureKey');
    // 기존 96종 일반 몬스터 로딩 경로는 MONSTERS만 순회한다.
    expect(main).toContain('for (const monster of Object.values(MONSTERS))');
  });
});
