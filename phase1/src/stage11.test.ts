// Stage 11 — 레벨별 해금 정리(솜이 Lv.1 · 리아 Lv.20 · 카이 Lv.30 · 1차 전직 Lv.50),
// 이슈 #44(리아 대사 ↔ HUNT_GOAL 정합), 도감 60종 중 필드 미출현 7종 정식 배치 검증.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  COMPANIONS, ADVANCE_LEVEL, SECOND_ADVANCE_LEVEL, MONSTERS, REGIONS, HUNT_GOAL, regionAtY,
} from './data';
import { CODEX_PAGES, CODEX_MONSTER_IDS, recordCodexKills, codexRegistered, codexProgress, codexRegisterNotice } from './codex';
import { companionUnlocked } from './domain';

const mainSrc = readFileSync(new URL('./main.ts', import.meta.url), 'utf8');
const companion = (id: string) => COMPANIONS.find(c => c.id === id)!;

interface FieldSpawn { id: string; x: number; y: number; source: string }

// main.ts create()의 필드 POI 배치: 명시적 addPoi('monster'|'boss', …) + extraSpawns/typeSpawns 튜플.
function parseFieldSpawns(src: string): FieldSpawn[] {
  const out: FieldSpawn[] = [];
  for (const m of src.matchAll(/this\.addPoi\('(?:monster|boss)',\s*(\d+),\s*(\d+),\s*'[^']*',\s*\d+,\s*'[^']*',\s*'(\w+)'/g)) {
    out.push({ x: Number(m[1]), y: Number(m[2]), id: m[3], source: 'addPoi' });
  }
  for (const name of ['extraSpawns', 'typeSpawns']) {
    const block = src.match(new RegExp(`${name}[^=]*=\\s*\\[([\\s\\S]*?)\\];`))?.[1] ?? '';
    for (const m of block.matchAll(/\[(\d+),\s*(\d+),\s*'[^']*',\s*'[^']*',\s*'(\w+)'\]/g)) {
      out.push({ x: Number(m[1]), y: Number(m[2]), id: m[3], source: name });
    }
  }
  return out;
}

function parseNumericPois(src: string): Array<{ x: number; y: number; kind: string }> {
  return [...src.matchAll(/this\.addPoi\('(\w+)',\s*(\d+),\s*(\d+),/g)]
    .map(m => ({ kind: m[1], x: Number(m[2]), y: Number(m[3]) }));
}

const fieldSpawns = parseFieldSpawns(mainSrc);
const numericPois = parseNumericPois(mainSrc);

describe('Stage 11 레벨별 해금', () => {
  it('확정 해금 레벨: 솜이 Lv.1 · 리아 Lv.20 · 카이 Lv.30', () => {
    expect(companion('somi').unlockLevel).toBe(1);
    expect(companion('ria').unlockLevel).toBe(20);
    expect(companion('kai').unlockLevel).toBe(30);
    expect(COMPANIONS.map(c => c.unlockLevel).sort((a, b) => a - b)).toEqual([1, 20, 30]);
  });

  it('companionUnlocked 경계값이 새 해금 레벨과 일치한다', () => {
    expect(companionUnlocked(1, companion('somi').unlockLevel, false)).toBe(true);
    expect(companionUnlocked(19, companion('ria').unlockLevel, false)).toBe(false);
    expect(companionUnlocked(20, companion('ria').unlockLevel, false)).toBe(true);
    expect(companionUnlocked(29, companion('kai').unlockLevel, false)).toBe(false);
    expect(companionUnlocked(30, companion('kai').unlockLevel, false)).toBe(true);
    // legacy recruited 세이브는 레벨과 무관하게 유지
    expect(companionUnlocked(1, companion('ria').unlockLevel, true)).toBe(true);
    expect(companionUnlocked(1, companion('kai').unlockLevel, true)).toBe(true);
  });

  it('unlockHint가 새 해금 조건과 맞고 옛 조건 문구가 남지 않는다', () => {
    expect(companion('somi').unlockHint).not.toContain('사막');
    expect(companion('somi').unlockHint).not.toContain('Lv.20');
    expect(companion('ria').unlockHint).toContain('Lv.20');
    expect(companion('ria').unlockHint).not.toContain('안개숲');
    expect(companion('kai').unlockHint).toBe('서리 설원에서 조난한 카이 구조');
    // 동료 카드 짧은 해금 문구도 새 조건과 일치(등대 재점화는 등대 퀘스트 문구라 별개)
    const reqHintLine = mainSrc.match(/companionReqHint\(id: string\): string \{[^\n]*/)?.[0] ?? '';
    expect(reqHintLine).not.toBe('');
    expect(reqHintLine).not.toContain('사막에서 구출');
    expect(reqHintLine).not.toContain('등대 재점화');
    expect(reqHintLine).toContain("ria: '재회'");
    expect(reqHintLine).toContain("somi: '처음부터 합류'");
    expect(mainSrc).not.toContain('no pet before Lv20');
  });

  it('1차 전직 Lv.50 · 2차 전직 Lv.100 유지', () => {
    expect(ADVANCE_LEVEL).toBe(50);
    expect(SECOND_ADVANCE_LEVEL).toBe(100);
    expect(mainSrc).toContain('this.save.level < ADVANCE_LEVEL');
    expect(mainSrc).toContain('전직은 Lv.${ADVANCE_LEVEL}부터');
  });
});

describe('이슈 #44 — 리아 대사와 퀘스트 목표(HUNT_GOAL) 정합', () => {
  it('HUNT_GOAL = 30 유지', () => {
    expect(HUNT_GOAL).toBe(30);
  });

  it('리아 대사는 HUNT_GOAL 상수를 참조하고 리터럴 "3마리"가 없다', () => {
    expect(mainSrc).not.toContain('초원 몬스터 3마리');
    const line = mainSrc.match(/\['리아', `먼저 초원 몬스터 \$\{HUNT_GOAL\}마리를 처치해줘/);
    expect(line).not.toBeNull();
    expect(mainSrc).toContain(`퀘스트: 초원 몬스터 처치 0/\${HUNT_GOAL}`);
    expect(mainSrc).toContain('Math.min(this.save.hunt, HUNT_GOAL)}/${HUNT_GOAL}');
    // 대사·완료 토스트·칩·완료 판정·오프라인 정산 모두 같은 상수 기준
    expect(mainSrc.match(/HUNT_GOAL/g)!.length).toBeGreaterThanOrEqual(5);
  });

  it('대사 문자열을 실행해도 목표 숫자와 같다', () => {
    const dialogue = `먼저 초원 몬스터 ${HUNT_GOAL}마리를 처치해줘. 화면을 눌러 이동하고, 몬스터에게 다가가면 전투가 시작돼.`;
    expect(dialogue).toContain('30마리');
    expect(dialogue).not.toContain('3마리');
  });
});

describe('Stage 11 — 도감 60종 필드 스폰 정식 배치', () => {
  it('60종 전부 일반 필드에서 최소 1회 스폰된다', () => {
    const spawned = new Set(fieldSpawns.map(s => s.id));
    const missing = [...CODEX_MONSTER_IDS].filter(id => !spawned.has(id));
    expect(missing).toEqual([]);
    expect(CODEX_MONSTER_IDS.size).toBe(60);
  });

  it('모든 필드 스폰이 도감 allowlist 종이고 자기 지역 안에 있다', () => {
    const byId = new Map(fieldSpawns.map(s => [s.id, s]));
    for (const page of CODEX_PAGES) {
      for (const id of page.monsterIds) {
        const s = byId.get(id);
        expect(s, id).toBeTruthy();
        expect(regionAtY(s!.y).id, id).toBe(page.regionId);
        expect(MONSTERS[id].regionId ?? 'meadow', id).toBe(page.regionId);
      }
    }
    // 필드 스폰 중 allowlist 밖은 없다
    for (const s of fieldSpawns) expect(CODEX_MONSTER_IDS.has(s.id), s.id).toBe(true);
  });

  it('신규 배치 7종: 지역별 1종, 지정 좌표, 서로 겹치지 않음', () => {
    const expected: Array<[string, string, number, number]> = [
      ['forestOwl', 'forest', 830, 3050],
      ['desertJackal', 'desert', 830, 4200],
      ['snowHare', 'snow', 830, 5370],
      ['dungeonMoth', 'dungeon', 830, 6540],
      ['canyonGoat', 'canyon', 830, 7710],
      ['ruinsCat', 'ruins', 830, 8880],
      ['plateauDeer', 'plateau', 830, 10050],
    ];
    for (const [id, region, x, y] of expected) {
      const hits = fieldSpawns.filter(s => s.id === id);
      expect(hits, id).toHaveLength(1);
      expect([hits[0].x, hits[0].y], id).toEqual([x, y]);
      expect(regionAtY(y).id, id).toBe(region);
      expect(MONSTERS[id].regionId, id).toBe(region);
      expect(hits[0].source, id).toBe('typeSpawns');
    }
  });

  it('신규 7종 좌표는 같은 지역 기존 POI·입구·포탈과 200px 이상 이격된다', () => {
    const newIds = ['forestOwl', 'desertJackal', 'snowHare', 'dungeonMoth', 'canyonGoat', 'ruinsCat', 'plateauDeer'];
    for (const id of newIds) {
      const s = fieldSpawns.find(v => v.id === id)!;
      const region = regionAtY(s.y);
      const others = [...numericPois, ...fieldSpawns.filter(v => !(v.x === s.x && v.y === s.y))]
        .filter(p => p.y >= region.y0 && p.y < region.y1)
        .map(p => Math.hypot(p.x - s.x, p.y - s.y));
      const dists = [...others, Math.hypot(region.entrance.x - s.x, region.entrance.y - s.y),
        Math.hypot(region.portal.x - s.x, region.portal.y - s.y)];
      expect(Math.min(...dists), id).toBeGreaterThanOrEqual(200);
    }
  });

  it('신규 7종은 도감 카운터에 정상 등재된다', () => {
    const ids = ['forestOwl', 'desertJackal', 'snowHare', 'dungeonMoth', 'canyonGoat', 'ruinsCat', 'plateauDeer'];
    const counters: Record<string, number> = {};
    expect(recordCodexKills(counters, ids)).toEqual(ids);
    for (const id of ids) {
      expect(codexRegistered(counters, id), id).toBe(true);
      expect(codexRegisterNotice(counters, id)?.text).toContain(MONSTERS[id].name);
    }
    for (const page of CODEX_PAGES) {
      if (['forest', 'desert', 'snow', 'dungeon', 'canyon', 'ruins', 'plateau'].includes(page.regionId)) {
        expect(codexProgress(counters, page.regionId).registered).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('신규 7종 스프라이트 키는 main.ts CHAR_KEYS에 등재돼 있다', () => {
    const charKeys = mainSrc.match(/const CHAR_KEYS = new Set\(\[([\s\S]*?)\]\);/)?.[1] ?? '';
    for (const id of ['forestOwl', 'desertJackal', 'snowHare', 'dungeonMoth', 'canyonGoat', 'ruinsCat', 'plateauDeer']) {
      expect(charKeys, id).toContain(`'${MONSTERS[id].sprite}'`);
    }
  });
});
