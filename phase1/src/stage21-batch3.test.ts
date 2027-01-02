import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import {
  NPC_ART_IDS, NPC_ART_TEXTURE_KEYS, NPC_TEXTURE_FALLBACK, npcArtIdForPoi, npcTextureKey,
  isNpcArtTextureKey, resolveNpcTextureKey,
} from './npc-art';
import {
  BATTLE_RESULT_BANNERS, battleResultHtml, battleSummaryItems, fmtBattleNum, formatBattleElapsed,
} from './battle-result';

// Stage 21 3차 배치 (2027-01-02): [21-3] 지역 안내 NPC 12명 전용 원화(틴트 재사용 제거) ·
// [21-4] 전투 결과 전용 배너 연출(showModal 공통 다이얼로그 탈피) 계약을 고정한다.
const main = readFileSync(new URL('./main.ts', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const brCss = readFileSync(new URL('./battle-result.css', import.meta.url), 'utf8');

const GUIDE_POIS: Array<[string, string]> = [
  ['noa', 'npc-noa'], ['sera', 'npc-sera'], ['rumi', 'npc-rumi'], ['eve', 'npc-eve'],
  ['ren', 'npc-ren'], ['sein', 'npc-sein'], ['luna', 'npc-luna'],
  ['citadel_npc', 'npc-citadel'], ['trench_npc', 'npc-trench'], ['forge_npc', 'npc-forge'],
  ['storm_npc', 'npc-storm'], ['temple_npc', 'npc-temple'],
];

describe('Stage 21-3 — 지역 안내 NPC 12명 전용 원화', () => {
  it('12명 id·텍스처 키가 서로 다르고 전용 WebP 파일이 실제로 존재한다(RGBA·420px·경량)', () => {
    expect(NPC_ART_IDS).toHaveLength(12);
    expect(new Set(NPC_ART_IDS).size).toBe(12);
    expect(new Set(NPC_ART_TEXTURE_KEYS).size).toBe(12);
    const hashes = new Set<string>();
    for (const id of NPC_ART_IDS) {
      const key = npcTextureKey(id);
      expect(key).toBe(`npc-${id}`);
      expect(isNpcArtTextureKey(key)).toBe(true);
      const p = new URL(`./assets/npc/${key}.webp`, import.meta.url);
      expect(existsSync(p), key).toBe(true);
      const buf = readFileSync(p);
      // lightweight asset (existing npc-girl 28KB / comp-ria 53KB range)
      expect(buf.length).toBeGreaterThan(5000);
      expect(buf.length).toBeLessThan(64 * 1024);
      // RIFF/WEBP container, VP8X (extended, alpha) or VP8L/VP8 chunk
      expect(String.fromCharCode(...buf.subarray(0, 4))).toBe('RIFF');
      expect(String.fromCharCode(...buf.subarray(8, 12))).toBe('WEBP');
      hashes.add(createHash('sha256').update(buf).digest('hex'));
    }
    expect(hashes.size).toBe(12); // 12종 모두 서로 다른 그림
  });

  it('POI id → 전용 원화 id: 7개 지역 + Lv.200 5개 지역(_npc 규칙), 그 외는 폴백', () => {
    for (const [poiId, key] of GUIDE_POIS) bindPoi(poiId, key);
    expect(npcArtIdForPoi('ria')).toBeUndefined(); // 리아는 comp-ria 유지
    expect(npcArtIdForPoi(undefined)).toBeUndefined();
    expect(npcArtIdForPoi('unknown_npc')).toBeUndefined();
    function bindPoi(poiId: string, key: string) {
      const id = npcArtIdForPoi(poiId);
      expect(id, poiId).toBeTruthy();
      expect(npcTextureKey(id!)).toBe(key);
    }
  });

  it('누락 키는 npc-girl 로 안전하게 폴백한다', () => {
    expect(NPC_TEXTURE_FALLBACK).toBe('npc-girl');
    expect(resolveNpcTextureKey('noa', () => true)).toBe('npc-noa');
    expect(resolveNpcTextureKey('noa', () => false)).toBe('npc-girl');
    expect(resolveNpcTextureKey('citadel_npc', (k) => k === 'npc-citadel')).toBe('npc-citadel');
    expect(resolveNpcTextureKey('citadel_npc', () => false)).toBe('npc-girl');
    expect(resolveNpcTextureKey('ria', () => true)).toBe('npc-girl');
    expect(resolveNpcTextureKey(undefined, () => true)).toBe('npc-girl');
  });

  it('main.ts 가 12종 원화를 적재하고 addPoi 에서 전용 키를 쓰며 npc-girl 틴트를 제거했다', () => {
    for (const id of NPC_ART_IDS) {
      expect(main).toContain(`import npc${id[0].toUpperCase()}${id.slice(1)} from './assets/npc/npc-${id}.webp?url';`);
      expect(main).toContain(`'${npcTextureKey(id)}':`);
    }
    // 기존 npc-girl + setTint 재사용 제거: 안내 NPC addPoi 는 전용 키만 쓰고 tint 옵션이 없다.
    expect(main).not.toContain("'npc-girl', 78");
    for (const [poiId] of GUIDE_POIS.filter(([id]) => !id.endsWith('_npc'))) {
      expect(main).toContain(`id: '${poiId}'`);
    }
    expect(main).toContain('id: `${region.id}_npc`');
    expect(main).toMatch(/addPoi\('npc', 560, 2580, 'npc-noa', 78, '숲지기 노아', undefined, 1, \{ id: 'noa', npcName: '숲지기 노아' \}\)/);
    expect(main).toMatch(/addPoi\('npc', 560, 9640, 'npc-luna', 78, '별빛 관측자 루나', undefined, 1, \{ id: 'luna', npcName: '별빛 관측자 루나' \}\)/);
    expect(main).toContain("npcTextureKey(region.id as NpcArtId)");
    expect(main).not.toMatch(/addPoi\('npc', 560, y0 \+ 280, 'npc-girl'/);
    // 전용 NPC 원화 키는 CHAR_KEYS 에 포함되어 캐릭터 스프라이트로 생성된다.
    const charKeysLine = main.slice(main.indexOf('const CHAR_KEYS = new Set(['));
    for (const key of NPC_ART_TEXTURE_KEYS) expect(charKeysLine.slice(0, 4000)).toContain(`'${key}'`);
    // 틴트 가드 + 로드 실패 폴백
    expect(main).toContain("!(kind === 'npc' && isNpcArtTextureKey(spriteKey))");
    expect(main).toContain('this.failedTextureKeys.add(file.key)');
    expect(main).toContain('resolveNpcTextureKey(poi.id, (k) => this.textures.exists(k))');
  });

  it('필드 지도 핀과 #dialogue 초상화에도 NPC 전용 원화를 연결한다', () => {
    expect(main).toContain('const artId = npcArtIdForPoi(id);');
    expect(main).toContain('return artId ? NPC_ART_URLS[artId] : (id === \'ria\' ? compRia : npcGirl);');
    expect(main).toContain('this.setDialoguePortrait(portraitSrc ?? null, lines[0]?.[0] ?? \'\');');
    expect(main).toContain('undefined, this.npcPortraitUrl(poi.id));');
    expect(main).toContain('setDialoguePortrait(src: string | null, alt = \'\'): void');
    expect(html).toContain('id="dlgPortrait"');
    expect(html).toContain('id="dlgPortraitImg"');
  });
});

describe('Stage 21-4 — 전투 결과 전용 배너 연출', () => {
  it('승리/패배 배너 문구·색 구분: 승리! 골드/시안 vs 패배... 크림슨', () => {
    expect(BATTLE_RESULT_BANNERS.victory.banner).toBe('승리!');
    expect(BATTLE_RESULT_BANNERS.defeat.banner).toBe('패배...');
    expect(BATTLE_RESULT_BANNERS.victory.icon).not.toBe(BATTLE_RESULT_BANNERS.defeat.icon);
    expect(brCss).toMatch(/\.br-victory \.br-banner\{[^}]*#eac057/); // gold border
    expect(brCss).toMatch(/\.br-victory \.br-banner\{[^}]*#1fa6a4/); // cyan/teal field
    expect(brCss).toMatch(/\.br-defeat \.br-banner\{[^}]*#a82434/); // crimson
  });

  it('승리 결과 HTML: 헤더 배너 + 보상 카드 3종 강조 + 실측 요약 + 44px 이상 확인 버튼', () => {
    const out = battleResultHtml({
      tone: 'victory', title: '보스 격파!', subtitle: '등대 수호자',
      rewards: { exp: 320, gold: 225, essence: 13 },
      notesHtml: '장비 획득: <b>강철 검</b>',
      summary: { elapsedMs: 12345, kills: 3, maxHit: 456 },
    });
    expect(out).toContain('class="br-card br-victory"');
    expect(out).toContain('승리!');
    expect(out).toContain('보스 격파!');
    expect(out).toContain('등대 수호자');
    expect(out).toContain('data-reward="exp"'); expect(out).toContain('+320');
    expect(out).toContain('data-reward="gold"'); expect(out).toContain('+225');
    expect(out).toContain('data-reward="essence"'); expect(out).toContain('+13');
    expect(out).toContain('장비 획득: <b>강철 검</b>');
    expect(out).toContain('data-summary="time"'); expect(out).toContain('12.3초');
    expect(out).toContain('data-summary="kills"'); expect(out).toContain('3마리');
    expect(out).toContain('data-summary="maxHit"'); expect(out).toContain('456');
    expect(out).toContain('id="victoryOk"');
    expect(out).toContain('확인</button>');
    // 확인 버튼 터치 높이 44px 이상
    expect(brCss).toMatch(/\.br-confirm\{[^}]*min-height:46px/);
    expect(brCss).toMatch(/\.br-confirm\{[^}]*height:46px/);
    expect(brCss).toMatch(/max-height:500px\)\{[\s\S]*?\.br-confirm\{min-height:44px; height:44px;\}/);
  });

  it('패배 결과 HTML: 크림슨 배너 + 보상 카드 없음 + 실측 요약 + 확인 버튼', () => {
    const out = battleResultHtml({
      tone: 'defeat', title: '쓰러졌다…', subtitle: '새벽 초원 입구로 귀환',
      notesHtml: '패배 보상금으로 <b>1,000골드</b>를 잃었다.',
      summary: { elapsedMs: 4200, kills: 1, maxHit: 88 },
    });
    expect(out).toContain('class="br-card br-defeat"');
    expect(out).toContain('패배...');
    expect(out).toContain('쓰러졌다…');
    expect(out).not.toContain('data-reward=');
    expect(out).toContain('data-summary="time"'); expect(out).toContain('4.2초');
    expect(out).toContain('data-summary="kills"'); expect(out).toContain('1마리');
    expect(out).toContain('id="defeatOk"');
  });

  it('추적 전(0·누락) 값은 요약에 표시하지 않는다(임의 가짜 수치 금지)', () => {
    expect(battleSummaryItems({})).toEqual([]);
    expect(battleSummaryItems({ elapsedMs: 0, kills: 0, maxHit: 0 })).toEqual([]);
    const out = battleResultHtml({ tone: 'defeat', title: '쓰러졌다…', summary: {} });
    expect(out).not.toContain('class="br-summary"');
  });

  it('표기 형식: 숫자 구분·경과 시간', () => {
    expect(fmtBattleNum(1234567)).toBe('1,234,567');
    expect(fmtBattleNum(0)).toBe('0');
    expect(formatBattleElapsed(500)).toBe('0.5초');
    expect(formatBattleElapsed(12345)).toBe('12.3초');
    expect(formatBattleElapsed(65000)).toBe('1분 05초');
    expect(formatBattleElapsed(600000)).toBe('10분 00초');
  });

  it('main.ts: 전투 결과는 전용 레이어로 표시하고 정산·보상·도감·튜토리얼 로직은 그대로다', () => {
    expect(html).toContain('id="battleResult"');
    expect(main).toContain('showBattleResult(model: BattleResultModel): void');
    expect(main).toContain('closeBattleResult(): void');
    expect(main).toContain('battleResultOpen(): boolean');
    // 필드 승리·보스 격파·특수 모드 승리·패배 모두 전용 배너로 교체 (공통 다이얼로그 탈피).
    expect(main).not.toContain("this.showModal('쓰러졌다…'");
    expect(main).not.toContain("this.showModal(poi.kind === 'boss' ? '보스 격파!' : '전투 승리!'");
    expect(main).not.toContain("this.showModal(ctx.label ? `${ctx.label} 클리어!` : '전투 승리!'");
    expect(main.match(/this\.showBattleResult\(\{/g)?.length).toBe(3); // 특수모드 승리 + 필드 승리 + 패배
    expect(main).toContain("tone: 'victory', title: poi.kind === 'boss' ? '보스 격파!' : '전투 승리!'");
    expect(main).toContain("tone: 'defeat', title: '쓰러졌다…'");
    // 정산·보상 흐름 보존: 경험치/골드/정수 지급, 도감 등재, 튜토리얼 컷씬 분기.
    expect(main).toContain('this.save.gold += drop.gold;');
    expect(main).toContain('this.save.essence += essenceGain;');
    expect(main).toContain('const codexNew = recordCodexKills(this.save.counters, defs.map(d => d.id));');
    expect(main).toContain('this.finishTutorialBattle(tutorialFight1 ? 1 : 2);');
    // 실측 추적: 시작 시 초기화, 최대 데미지·처치 수 기록.
    expect(main).toMatch(/this\.battleStartedAt = performance\.now\(\); this\.battleKills = 0; this\.battleMaxHit = 0;/);
    expect(main).toContain('if (dmg > this.battleMaxHit) this.battleMaxHit = dmg;');
    expect(main).toContain('this.battleKills++;');
    expect(main).toMatch(/winBattle\(\): void \{[\s\S]*?const battleSummary = this\.battleSummary\(\);/);
    expect(main).toMatch(/loseBattle\(\): void \{[\s\S]*?const battleSummary = this\.battleSummary\(\);/);
    // 결과 배너가 떠 있는 동안 필드/메뉴 입력이 막히도록 모달 상태에 포함된다.
    expect(main).toContain("modalOpen(): boolean { return $('modal').style.display === 'flex' || this.battleResultOpen(); }");
  });
});
