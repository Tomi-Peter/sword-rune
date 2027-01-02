// Sword & Rune — 확정 월드맵 시안(fa182837 #map) 반영을 위한 순수 모델/기하 모듈.
// 시안 원본: fa18283752167b8b9094f9baa4aefd481a31b879
//   docs/development-plan/references/ui-redesign-v1/preview.js (#map, mapNodes, mapGeometry, worldEligible)
// 해금/레벨 조건은 실제 게임 데이터(REGIONS · unlockedRegions · regionEntryAllowed)를 그대로 사용한다.
// 이 모듈은 DOM·Phaser·저장 상태를 건드리지 않는다.
import { REGIONS, RegionId, RegionDef } from './data';

export type WorldMapLayer = 'world' | 'field';

export interface WorldMapMeta {
  // 시안 mapNodes 좌표(맵 이미지 850×850 기준 % — x:왼쪽, y:위쪽)
  x: number;
  y: number;
  // 시안 regionProps 아이콘 키(기존 게임 오브젝트 에셋 재사용)
  iconKey: string;
}

// 시안 13개 노드 좌표·아이콘. 지역 순서는 REGIONS 순서와 동일하다.
export const WORLD_MAP_META: Record<RegionId, WorldMapMeta> = {
  meadow: { x: 18, y: 83, iconKey: 'obj-lighthouse' },
  forest: { x: 48, y: 76, iconKey: 'obj-tree' },
  desert: { x: 84, y: 77, iconKey: 'prop-statue' },
  snow: { x: 82, y: 56, iconKey: 'obj-pine' },
  dungeon: { x: 52, y: 54, iconKey: 'prop-portal' },
  canyon: { x: 17, y: 56, iconKey: 'obj-rock' },
  ruins: { x: 18, y: 36, iconKey: 'prop-statue' },
  plateau: { x: 49, y: 34, iconKey: 'obj-moon-crystal' },
  citadel: { x: 84, y: 34, iconKey: 'prop-chest-moon' },
  trench: { x: 89, y: 17, iconKey: 'obj-coral-pearl' },
  forge: { x: 65, y: 17, iconKey: 'obj-anvil' },
  storm: { x: 23, y: 16, iconKey: 'obj-storm-rod' },
  temple: { x: 47, y: 8, iconKey: 'obj-temple-pillar' },
};

// 시안 locationNames(새벽 초원 확대 시 표시되는 지역 내 탐험 지점). 좌표는 meadow 노드 주변 span 상자 기준 %.
export interface WorldMapLandmarkDef {
  x: number;
  y: number;
  label: string;
  iconKey: string;
}
export const MEADOW_LANDMARKS: WorldMapLandmarkDef[] = [
  { x: 24, y: 28, label: '룬 등대', iconKey: 'obj-lighthouse' },
  { x: 61, y: 45, label: '마을 광장', iconKey: 'obj-cottage' },
  { x: 38, y: 60, label: '해안길', iconKey: 'obj-well' },
  { x: 83, y: 20, label: '숲길', iconKey: 'obj-pine' },
];

export interface WorldMapLandmarkPoint extends WorldMapLandmarkDef {
  id: string;
  // 맵 전체 기준 0..1 정규화 좌표
  nx: number;
  ny: number;
}

export interface WorldMapInput {
  level: number;
  currentId: RegionId;
  unlocked: readonly string[];
  clearedBosses: Record<string, boolean | undefined>;
  lighthouseLit: boolean;
}

export type WorldMapStatus = 'here' | 'travelable' | 'level-locked' | 'locked';

export interface WorldMapNode {
  id: RegionId;
  name: string;
  x: number;
  y: number;
  lv: number;
  iconKey: string;
  bossId: string;
  unlockText: string;
  unlocked: boolean;
  levelOk: boolean;
  here: boolean;
  cleared: boolean;
  // 시안 worldEligible: 해금된 지역 + 다음 해금 예정 1곳만 마커로 보이고 나머지는 안개.
  visible: boolean;
  status: WorldMapStatus;
  locked: boolean;
  canTravel: boolean;
  markerLabel: string;
  footerTitle: string;
  footerSub: string;
  buttonLabel: string;
  ariaLabel: string;
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

// 실제 게임 REGIONS 해금 조건(unlockedRegions 결과)과 레벨 게이트(regionEntryAllowed)를 그대로 반영한다.
export function buildWorldMapNodes(input: WorldMapInput): WorldMapNode[] {
  const unlockedSet = new Set(input.unlocked);
  // unlockedRegions 는 REGIONS 순서의 접두 목록(meadow 부터)을 돌려준다. 다음 해금 예정 1곳은 첫 잠긴 지역.
  const firstLockedIndex = REGIONS.findIndex(r => !unlockedSet.has(r.id));
  return REGIONS.map((r: RegionDef, i: number) => {
    const meta = WORLD_MAP_META[r.id];
    const here = r.id === input.currentId;
    const unlocked = unlockedSet.has(r.id);
    const levelOk = input.level >= r.recommendedLevel;
    const cleared = r.id === 'meadow' ? input.lighthouseLit : !!input.clearedBosses[r.id];
    let status: WorldMapStatus;
    if (here) status = 'here';
    else if (!unlocked) status = 'locked';
    else if (!levelOk) status = 'level-locked';
    else status = 'travelable';
    const locked = status === 'locked' || status === 'level-locked';
    const visible = unlocked || i === firstLockedIndex;
    const markerLabel = here ? '현재 위치' : locked ? `Lv.${r.recommendedLevel}` : r.name;
    const footerSub = status === 'here' ? '현재 머무는 지역'
      : status === 'travelable' ? `Lv.${r.recommendedLevel} · 이동 가능`
        : status === 'level-locked' ? `Lv.${r.recommendedLevel} 필요 · 이동 불가`
          : `잠김 · ${r.unlockText}`;
    const buttonLabel = status === 'here' ? '현재 지역' : status === 'travelable' ? '이동' : '잠김';
    const ariaLabel = `${r.name}, Lv.${r.recommendedLevel}${status === 'here' ? ', 현재 지역' : locked ? ', 잠김' : ', 이동 가능'}`;
    return {
      id: r.id, name: r.name, x: meta.x, y: meta.y, lv: r.recommendedLevel, iconKey: meta.iconKey,
      bossId: r.bossId, unlockText: r.unlockText,
      unlocked, levelOk, here, cleared, visible, status, locked,
      canTravel: status === 'travelable',
      markerLabel, footerTitle: r.name, footerSub, buttonLabel, ariaLabel,
    };
  });
}

// 시안 worldEligible + zoom<1.65·6개 초과 시 밀집 방지: 현재 지역·다음 잠금 1곳 + 카메라 중심에서 가까운 순.
export function visibleWorldMapNodes(
  nodes: readonly WorldMapNode[], zoom: number, camX: number, camY: number,
): WorldMapNode[] {
  const base = nodes.filter(n => n.visible);
  if (zoom >= 1.65 || base.length <= 6) return base;
  const keep: WorldMapNode[] = [];
  const here = base.find(n => n.here);
  if (here) keep.push(here);
  const next = base.find(n => n.locked);
  if (next && !keep.includes(next)) keep.push(next);
  const rest = base
    .filter(n => !keep.includes(n))
    .sort((a, b) => Math.hypot(a.x / 100 - camX, a.y / 100 - camY) - Math.hypot(b.x / 100 - camX, b.y / 100 - camY));
  return keep.concat(rest).slice(0, 6);
}

export interface MapGeometry {
  w: number;
  h: number;
  pw: number;
  ph: number;
  bw: number;
  bh: number;
}

// 기준 스케일은 두 레이어 모두 cover(Math.max) — 뷰포트를 빈 배경(레터박스) 없이 꽉 채운다.
// - world(1:1 정사각 맵): 세로 화면이면 높이에 맞춰 좌우 끝만 드래그로 보고, 가로 화면이면 너비에 맞춘다.
// - field(현재 지역 캔버스 비율): 뷰포트를 빈틈없이 채운다.
// zoom 하한은 1 이며 cover 라서 pw>=w, ph>=h 가 항상 성립한다(빈 여백 0).
export function mapGeometry(
  w: number, h: number, aspect: number, _layer: WorldMapLayer, zoom: number,
): MapGeometry {
  const scale = Math.max(w / aspect, h);
  const pw = scale * aspect * zoom;
  const ph = scale * zoom;
  return { w, h, pw, ph, bw: scale * aspect, bh: scale };
}

export interface MapConstrained extends MapGeometry {
  x: number;
  y: number;
  left: number;
  top: number;
}

// 시안 constrainMap: 맵이 뷰포트보다 작으면 중앙 고정, 크면 가장자리 밖으로 나가지 않게 카메라를 제한한다.
// cover 스케일에서는 pw>=w, ph>=h 라서 left∈[w-pw,0], top∈[h-ph,0] — 빈 단색 바가 드러나지 않는다.
export function constrainMapCamera(g: MapGeometry, camX: number, camY: number): MapConstrained {
  const lim = (c: number, v: number, p: number): number => (p <= v ? 0.5 : clamp(c, v / (2 * p), 1 - v / (2 * p)));
  const x = lim(camX, g.w, g.pw);
  const y = lim(camY, g.h, g.ph);
  return { ...g, x, y, left: g.w / 2 - x * g.pw, top: g.h / 2 - y * g.ph };
}

export interface MapCamera {
  x: number;
  y: number;
  zoom: number;
}

// 지도 첫 화면 카메라(cover 스케일 zoom 1).
// 현재 위치와 다음 잠금 등 노출 마커가 뷰포트 안에 자연스럽게 들어오도록 카메라 중심을 맞춘다.
// - zoom 1 에서 노출 마커가 6개를 넘으면 카메라 중심에서 가까운 순으로 추려지므로(visibleWorldMapNodes),
//   그 부분집합의 경계 상자 가운데를 카메라로 놓는 고정점을 반복해 찾는다.
// - 가로로 아주 낮은 뷰포트처럼 한 번에 다 담기 어려운 경우를 위해 격자 후보까지 평가해
//   "뷰포트 안에 들어오는 마커 수 → 여백(pad, 핀 반폭 24px)까지 지키는 수 → 중심에서 가까운 순"으로 고른다.
export function initialWorldMapCamera(
  w: number, h: number, nodes: readonly WorldMapNode[], pad = 24,
): MapCamera {
  if (!(w > 0) || !(h > 0)) return { x: 0.5, y: 0.5, zoom: 1 };
  const base = nodes.filter(n => n.visible);
  if (!base.length) return { x: 0.5, y: 0.5, zoom: 1 };
  const g = mapGeometry(w, h, 1, 'world', 1);
  const pw = g.pw, ph = g.ph;
  const cminX = w / (2 * pw), cmaxX = 1 - cminX;
  const cminY = h / (2 * ph), cmaxY = 1 - cminY;
  const bboxOf = (list: readonly WorldMapNode[]) => {
    let x0 = 1, x1 = 0, y0 = 1, y1 = 0;
    for (const n of list) {
      x0 = Math.min(x0, n.x / 100); x1 = Math.max(x1, n.x / 100);
      y0 = Math.min(y0, n.y / 100); y1 = Math.max(y1, n.y / 100);
    }
    return { x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  const fitAxis = (v: number, p: number, n0: number, n1: number, cmin: number, cmax: number): number => {
    const mid = (n0 + n1) / 2;
    const fit = (padPx: number): number | null => {
      const half = Math.max(0, (v / 2 - padPx) / p);
      const lo = Math.max(n1 - half, cmin), hi = Math.min(n0 + half, cmax);
      return lo <= hi ? clamp(mid, lo, hi) : null;
    };
    const r = fit(pad);
    if (r !== null) return r;
    const r0 = fit(0);
    return r0 !== null ? r0 : clamp(mid, cmin, cmax);
  };
  const focusOn = (shown: readonly WorldMapNode[]) => {
    const b = bboxOf(shown);
    return { x: fitAxis(w, pw, b.x0, b.x1, cminX, cmaxX), y: fitAxis(h, ph, b.y0, b.y1, cminY, cmaxY) };
  };
  const baseBB = bboxOf(base);
  const candidates: Array<{ x: number; y: number }> = [];
  let cam = { x: clamp(baseBB.cx, cminX, cmaxX), y: clamp(baseBB.cy, cminY, cmaxY) };
  for (let i = 0; i < 8; i++) {
    const next = focusOn(visibleWorldMapNodes(base, 1, cam.x, cam.y));
    candidates.push(next);
    if (Math.abs(next.x - cam.x) < 1e-6 && Math.abs(next.y - cam.y) < 1e-6) break;
    cam = next;
  }
  const stepsX = cmaxX - cminX < 1e-6 ? 0 : 8;
  const stepsY = cmaxY - cminY < 1e-6 ? 0 : 12;
  for (let i = 0; i <= stepsX; i++) {
    for (let j = 0; j <= stepsY; j++) {
      candidates.push({
        x: cminX + (cmaxX - cminX) * (stepsX ? i / stepsX : 0.5),
        y: cminY + (cmaxY - cminY) * (stepsY ? j / stepsY : 0.5),
      });
    }
  }
  const score = (c: { x: number; y: number }): [number, number, number] => {
    const shown = visibleWorldMapNodes(base, 1, c.x, c.y);
    let inside = 0, inPad = 0;
    for (const n of shown) {
      const sx = w / 2 + (n.x / 100 - c.x) * pw, sy = h / 2 + (n.y / 100 - c.y) * ph;
      if (sx >= 0 && sx <= w && sy >= 0 && sy <= h) inside++;
      if (sx >= pad && sx <= w - pad && sy >= pad && sy <= h - pad) inPad++;
    }
    return [inside, inPad, -(Math.abs(c.x - baseBB.cx) + Math.abs(c.y - baseBB.cy))];
  };
  let best = candidates[0], bestScore = score(best);
  for (let i = 1; i < candidates.length; i++) {
    const s = score(candidates[i]);
    if (s[0] > bestScore[0]
      || (s[0] === bestScore[0] && (s[1] > bestScore[1] || (s[1] === bestScore[1] && s[2] > bestScore[2])))) {
      best = candidates[i]; bestScore = s;
    }
  }
  return { x: best.x, y: best.y, zoom: 1 };
}

// 시안 mapWorldItems 의 새벽 초원 확대 지점(zoom>=2.6 이고 현재 노드 근처): span 0.34 상자 안 상대 좌표.
export function meadowLandmarkPoints(): WorldMapLandmarkPoint[] {
  const cur = WORLD_MAP_META.meadow;
  const span = 0.34;
  const left = clamp(cur.x / 100 - span / 2, 0, 1 - span);
  const top = clamp(cur.y / 100 - span / 2, 0, 1 - span);
  return MEADOW_LANDMARKS.map((p, i) => ({
    ...p, id: String(i),
    nx: left + (p.x / 100) * span,
    ny: top + (p.y / 100) * span,
  }));
}
