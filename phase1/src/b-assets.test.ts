import { describe, expect, it } from 'vitest';
import { CONSUMABLES, ITEMS, MONSTERS } from './data';
import { REGIONS } from './data';
import {
  B_ASSET_PACKS, B_BAG_ASSET_BASE, B_ENEMY_ASSET_BASE, B_HUD_ASSET_BASE,
  B_POTION_ASSET_BASE, B_WORLD_ASSET_BASE, GRADE_B_FRAME, POTION_B_IDS, ITEM_B_ICON, bEnemyTextureKey,
  worldDecorTexture, worldPoiTexture, worldRegionTextureKeys,
} from './b-assets';

describe('B안 original asset integration mapping', () => {
  it('pins bag, HUD, and enemy assets to the registered commits', () => {
    expect(B_BAG_ASSET_BASE).toContain('/538baca6a70a48546b7b6e36bb1769d3c221ab01/art/bag-b-v1');
    expect(B_HUD_ASSET_BASE).toContain('/c83c8440e1a597a66747befc836925c12dd1268a/art/hud-b-v1');
    expect(B_ENEMY_ASSET_BASE).toContain('/0bd1159e1a0a73d212dd2307a487a4b5322e319b/art/enemies-b-v1');
    expect(B_WORLD_ASSET_BASE).toContain('/be0e54449643a9ae356df59f9ccd3e391e76d302/art/world-b-v1');
    expect(B_POTION_ASSET_BASE).toContain('/b38b442e78d26873432bd8c6436cdaac2173f48d/art/potions-b-v1');
  });

  it('maps every existing equipment definition without changing item data', () => {
    expect(Object.keys(ITEM_B_ICON).sort()).toEqual(Object.keys(ITEMS).sort());
    // PR #18 registered additions: staff/bow map to original PNGs, never
    // the temporary SVG. All 86 definitions map to a registered icon.
    expect(ITEM_B_ICON.staff1).toBe('weapon_sprout_staff');
    expect(ITEM_B_ICON.bow1).toBe('weapon_wind_bow');
    expect(Object.values(ITEM_B_ICON).every(Boolean)).toBe(true);
    const used = new Set(Object.values(ITEM_B_ICON).filter(Boolean));
    expect(used.size).toBeGreaterThanOrEqual(22);
    for (const grade of new Set(Object.values(ITEMS).map((item) => item.grade))) {
      expect(GRADE_B_FRAME[grade]).toBeTruthy();
    }
  });

  it('maps the 4 registered potion originals 1:1 by consumable ID', () => {
    expect([...POTION_B_IDS].sort()).toEqual(CONSUMABLES.map((c) => c.id).sort());
    expect(new Set(POTION_B_IDS).size).toBe(4);
  });

  it('maps all 96 monsters 1:1 by existing monster ID', () => {
    const monsters = Object.values(MONSTERS);
    expect(monsters).toHaveLength(96);
    expect(new Set(monsters.map((m) => bEnemyTextureKey(m.id))).size).toBe(96);
    // Same-origin packs: core bag/HUD plus one lazy pack set per region.
    expect(B_ASSET_PACKS.core.length).toBeGreaterThan(0);
    const regions = new Set(monsters.map((m) => m.regionId ?? 'meadow'));
    for (const region of regions) expect(B_ASSET_PACKS[region]?.length).toBeGreaterThan(0);
    const files = Object.values(B_ASSET_PACKS).flat();
    expect(new Set(files).size).toBe(files.length);
  });

  it('maps B안 world art for all 13 regions by manifest rules', () => {
    expect(REGIONS).toHaveLength(13);
    const allTex = new Set<string>();
    for (const region of REGIONS) {
      expect(B_ASSET_PACKS[`world-${region.id}`]?.length).toBeGreaterThan(0);
      // every region resolves its core decor and POI art
      expect(worldDecorTexture(region.id, 'obj-rock')).toBeTruthy();
      expect(worldDecorTexture(region.id, 'obj-pine')).toBeTruthy();
      expect(worldPoiTexture(region.id, 'event')).toBeTruthy();
      expect(worldPoiTexture(region.id, 'gather')).toBeTruthy();
      expect(worldPoiTexture(region.id, 'statue')).toBeTruthy();
      expect(worldPoiTexture(region.id, 'chest')).toBeTruthy();
      expect(worldPoiTexture(region.id, 'portal')).toBeTruthy();
      for (const tex of worldRegionTextureKeys(region.id)) allTex.add(tex);
    }
    expect(B_ASSET_PACKS['world-shared']?.length).toBeGreaterThan(0);
    // 114 registered objects, each a unique texture key
    expect(allTex.size).toBe(114);
    expect(worldPoiTexture('dungeon', 'dungeon')).toBe('world-b-dungeon-portal');
    expect(worldPoiTexture('temple', 'event', 'raid_altar')).toBe('world-b-temple-altar');
    expect(worldDecorTexture('meadow', 'obj-lighthouse')).toBe('world-b-meadow-lighthouse');
    expect(worldDecorTexture('citadel', 'obj-moon-crystal')).toBe('world-b-citadel-signature');
  });
});
