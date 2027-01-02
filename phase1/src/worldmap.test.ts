import { describe, it, expect } from 'vitest';
import { REGIONS, RegionId } from './data';
import {
  WORLD_MAP_META, MEADOW_LANDMARKS, buildWorldMapNodes, visibleWorldMapNodes,
  mapGeometry, constrainMapCamera, meadowLandmarkPoints, WorldMapInput,
} from './worldmap';

const ALL_BOSSES = {
  forest: true, desert: true, snow: true, dungeon: true, canyon: true, ruins: true,
  plateau: true, citadel: true, trench: true, forge: true, storm: true, temple: true,
};

const input = (over: Partial<WorldMapInput> = {}): WorldMapInput => ({
  level: 1, currentId: 'meadow', unlocked: ['meadow'], clearedBosses: {}, lighthouseLit: false,
  ...over,
});

describe('worldmap model — 확정 시안(fa182837) 노드·해금 조건 정합', () => {
  it('지역 노드는 실제 REGIONS 13곳과 1:1 이고 좌표·아이콘이 시안과 같다', () => {
    const nodes = buildWorldMapNodes(input());
    expect(nodes).toHaveLength(13);
    expect(nodes.map(n => n.id)).toEqual(REGIONS.map(r => r.id));
    expect(WORLD_MAP_META.meadow).toEqual({ x: 18, y: 83, iconKey: 'obj-lighthouse' });
    expect(WORLD_MAP_META.temple).toEqual({ x: 47, y: 8, iconKey: 'obj-temple-pillar' });
    // 시안 mapNodes 좌표 순서 그대로
    expect(nodes.map(n => [n.x, n.y])).toEqual([
      [18, 83], [48, 76], [84, 77], [82, 56], [52, 54], [17, 56], [18, 36],
      [49, 34], [84, 34], [89, 17], [65, 17], [23, 16], [47, 8],
    ]);
    expect(nodes.every(n => n.iconKey.length > 0)).toBe(true);
  });

  it('필요 레벨(lv)은 시안의 예시 레벨이 아니라 실제 REGIONS.recommendedLevel 과 정확히 일치한다', () => {
    const nodes = buildWorldMapNodes(input());
    expect(nodes.map(n => n.lv)).toEqual(REGIONS.map(r => r.recommendedLevel));
    expect(nodes.map(n => n.lv)).toEqual([1, 10, 20, 30, 40, 50, 60, 70, 100, 120, 140, 160, 180]);
    expect(nodes.map(n => n.unlockText)).toEqual(REGIONS.map(r => r.unlockText));
  });

  it('신규 Lv.1 세이브: 초원만 해금, 다음 지역(안개숲)은 잠금+필요 레벨 표시, 나머지는 안개', () => {
    const nodes = buildWorldMapNodes(input());
    const meadow = nodes[0], forest = nodes[1];
    expect(meadow.status).toBe('here');
    expect(meadow.markerLabel).toBe('현재 위치');
    expect(meadow.buttonLabel).toBe('현재 지역');
    expect(meadow.canTravel).toBe(false);
    expect(forest.unlocked).toBe(false);
    expect(forest.status).toBe('locked');
    expect(forest.locked).toBe(true);
    expect(forest.markerLabel).toBe('Lv.10');
    expect(forest.footerSub).toBe(`잠김 · ${REGIONS[1].unlockText}`);
    expect(forest.buttonLabel).toBe('잠김');
    expect(nodes.slice(1).every(n => n.locked && !n.canTravel)).toBe(true);
    // 시안 worldEligible: 해금 지역 + 다음 1곳만 노출
    expect(nodes.filter(n => n.visible).map(n => n.id)).toEqual(['meadow', 'forest']);
  });

  it('중반 세이브: 해금됐지만 레벨 부족한 지역은 level-locked 로 구분된다', () => {
    // 숲·사막 보스 처치 → 서리 설원까지 해금, 현재 Lv.22 → 서리(30)/협곡? 던전 다음 잠금
    const nodes = buildWorldMapNodes(input({
      level: 22, currentId: 'meadow', unlocked: ['meadow', 'forest', 'desert', 'snow'],
      clearedBosses: { forest: true, desert: true }, lighthouseLit: true,
    }));
    const by = (id: RegionId) => nodes.find(n => n.id === id)!;
    expect(by('meadow').status).toBe('here');
    expect(by('forest').status).toBe('travelable');
    expect(by('forest').markerLabel).toBe('안개숲');
    expect(by('forest').footerSub).toBe('Lv.10 · 이동 가능');
    expect(by('forest').canTravel).toBe(true);
    expect(by('desert').status).toBe('travelable');
    expect(by('snow').status).toBe('level-locked');
    expect(by('snow').markerLabel).toBe('Lv.30');
    expect(by('snow').footerSub).toBe('Lv.30 필요 · 이동 불가');
    expect(by('snow').buttonLabel).toBe('잠김');
    // 해금 목록 밖 첫 지역(던전)이 다음 잠금 1곳으로 노출
    expect(by('dungeon').status).toBe('locked');
    expect(nodes.filter(n => n.visible).map(n => n.id))
      .toEqual(['meadow', 'forest', 'desert', 'snow', 'dungeon']);
  });

  it('전지역 해금 + 만렙: 13지역 모두 이동 가능(현재 지역 제외)하고 잠금 없음', () => {
    const nodes = buildWorldMapNodes(input({
      level: 200, currentId: 'temple', unlocked: REGIONS.map(r => r.id),
      clearedBosses: ALL_BOSSES, lighthouseLit: true,
    }));
    expect(nodes.filter(n => n.visible)).toHaveLength(13);
    expect(nodes.every(n => !n.locked)).toBe(true);
    expect(nodes.every(n => n.status === 'travelable' || n.status === 'here')).toBe(true);
    expect(nodes.find(n => n.id === 'temple')!.status).toBe('here');
    expect(nodes.filter(n => n.canTravel)).toHaveLength(12);
  });

  it('전지역 해금이어도 레벨이 낮으면 실제 recommendedLevel 기준으로 level-locked 로 막힌다', () => {
    const nodes = buildWorldMapNodes(input({
      level: 120, currentId: 'meadow', unlocked: REGIONS.map(r => r.id),
      clearedBosses: ALL_BOSSES, lighthouseLit: true,
    }));
    expect(nodes.find(n => n.id === 'trench')!.status).toBe('travelable');
    for (const [id, lv] of [['forge', 140], ['storm', 160], ['temple', 180]] as Array<[RegionId, number]>) {
      const n = nodes.find(x => x.id === id)!;
      expect(n.status).toBe('level-locked');
      expect(n.markerLabel).toBe(`Lv.${lv}`);
      expect(n.footerSub).toBe(`Lv.${lv} 필요 · 이동 불가`);
    }
    expect(nodes.find(n => n.id === 'meadow')!.status).toBe('here');
  });

  it('현재 지역이 잠금 조건 밖이어도(테스트 그랜트) here 가 우선한다', () => {
    const nodes = buildWorldMapNodes(input({ level: 1, currentId: 'snow', unlocked: ['meadow'], clearedBosses: {} }));
    const snow = nodes.find(n => n.id === 'snow')!;
    expect(snow.status).toBe('here');
    expect(snow.here).toBe(true);
    expect(snow.visible).toBe(false);
  });
});

describe('worldmap marker subset — 시안 밀집 방지 규칙', () => {
  it('zoom 1.0 에서 노출 노드가 6개를 넘으면 현재 지역 + 다음 잠금 + 가까운 순 6개만', () => {
    const nodes = buildWorldMapNodes(input({
      level: 200, currentId: 'meadow', unlocked: REGIONS.map(r => r.id),
      clearedBosses: ALL_BOSSES, lighthouseLit: true,
    }));
    const shown = visibleWorldMapNodes(nodes, 1, 0.5, 0.5);
    expect(shown).toHaveLength(6);
    expect(shown[0].id).toBe('meadow');
    // 나머지는 카메라 중심(0.5,0.5)에서 가까운 순
    const dist = (id: RegionId) => {
      const n = nodes.find(x => x.id === id)!;
      return Math.hypot(n.x / 100 - 0.5, n.y / 100 - 0.5);
    };
    const rest = shown.slice(1).map(n => n.id);
    const sorted = nodes.filter(n => n.id !== 'meadow').sort((a, b) => dist(a.id) - dist(b.id)).map(n => n.id);
    expect(rest).toEqual(sorted.slice(0, 5));
    expect(shown.some(n => n.id === 'dungeon')).toBe(true);
  });

  it('zoom 1.0 이라도 노출 노드가 6개 이하면 모두 표시하고, zoom 1.65 이상은 전부 표시', () => {
    const fresh = buildWorldMapNodes(input());
    expect(visibleWorldMapNodes(fresh, 1, 0.5, 0.5)).toHaveLength(2);
    const all = buildWorldMapNodes(input({
      level: 200, currentId: 'meadow', unlocked: REGIONS.map(r => r.id),
      clearedBosses: ALL_BOSSES, lighthouseLit: true,
    }));
    expect(visibleWorldMapNodes(all, 1.65, 0.5, 0.5)).toHaveLength(13);
  });

  it('잠금 지역이 일부 있으면 다음 잠금 1곳을 유지한다', () => {
    const nodes = buildWorldMapNodes(input({
      level: 120, currentId: 'meadow', unlocked: REGIONS.map(r => r.id),
      clearedBosses: ALL_BOSSES, lighthouseLit: true,
    }));
    const shown = visibleWorldMapNodes(nodes, 1, 0.5, 0.5);
    expect(shown).toHaveLength(6);
    expect(shown[0].id).toBe('meadow');
    // 첫 잠금 = forge(Lv.140)
    expect(shown.some(n => n.id === 'forge' && n.locked)).toBe(true);
  });
});

describe('worldmap geometry — 시안 mapGeometry / constrainMap', () => {
  it('월드 zoom 1:0 은 정사각 맵을 뷰포트 안에 맞춰 중앙 배치한다(390×844 뷰포트)', () => {
    const g = mapGeometry(360, 480, 1, 'world', 1);
    expect(g.pw).toBe(360); expect(g.ph).toBe(360);
    const c = constrainMapCamera(g, 0.5, 0.5);
    expect(c.left).toBe(0);
    expect(c.top).toBe((480 - 360) / 2);
  });

  it('월드 zoom > 1: 카메라가 맵 밖으로 나가지 않게 제한된다', () => {
    const g = mapGeometry(360, 480, 1, 'world', 2.4);
    expect(g.pw).toBeCloseTo(864);
    const c = constrainMapCamera(g, 0.5, 0.5);
    expect(c.x).toBeCloseTo(0.5);
    const edge = constrainMapCamera(g, 0, 1);
    expect(edge.x).toBeCloseTo(360 / (2 * 864));
    expect(edge.y).toBeCloseTo(1 - 480 / (2 * 864));
    // 맵이 뷰포트보다 작으면 항상 중앙
    const small = constrainMapCamera(mapGeometry(360, 480, 1, 'world', 0.5), 0.1, 0.9);
    expect(small.x).toBe(0.5); expect(small.y).toBe(0.5);
    expect(small.left).toBe((360 - 180) / 2);
  });

  it('필드 레이어는 지역 캔버스 비율(새벽 초원 1560:2340)로 뷰포트를 채우고 제한한다', () => {
    const aspect = 1560 / 2340;
    const g = mapGeometry(360, 480, aspect, 'field', 1.55);
    expect(g.bw).toBeCloseTo(360);
    expect(g.bh).toBeCloseTo(540);
    expect(g.pw).toBeCloseTo(360 * 1.55);
    expect(g.ph).toBeCloseTo(540 * 1.55);
    const c = constrainMapCamera(g, 0.5, 0.5);
    expect(c.x).toBeCloseTo(0.5);
    expect(c.y).toBeCloseTo(0.5);
  });

  it('새벽 초원 확대 지점은 시안 span(0.34) 상자 안에 위치한다', () => {
    expect(MEADOW_LANDMARKS.map(l => l.label)).toEqual(['룬 등대', '마을 광장', '해안길', '숲길']);
    const pts = meadowLandmarkPoints();
    expect(pts).toHaveLength(4);
    expect(pts.map(p => p.iconKey)).toEqual(['obj-lighthouse', 'obj-cottage', 'obj-well', 'obj-pine']);
    for (const p of pts) {
      expect(p.nx).toBeGreaterThan(0); expect(p.nx).toBeLessThan(1);
      expect(p.ny).toBeGreaterThan(0); expect(p.ny).toBeLessThan(1);
    }
  });
});
