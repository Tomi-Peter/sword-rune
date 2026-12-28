# Sword & Rune — Common UI CSS + Compact Inventory v1

Design reference only. No production code, game data or QA-034 branch changes.

## Reference and findings
- The bag's inset navy header, gold close button, cream shell and metal slot frames are the chosen visual standard.
- Character header is flush to the frame, and its equipped-slot chrome differs from bag slots.
- Bag inventory slots have too much up/down (Y-axis) space between rows, even when most slots are empty. Horizontal gaps and slot widths are not the problem.
- Reference: QA-034 Draft PR #14 candidate 1c69948f60de65dc69bfb9caea297c96ea94ca11.
- Source inspection found duplicated cascading modal/bag rules in phase1/index.html, and separate character rules/scoped resets in phase1/src/character-g3.css. Row gap is visible in the screenshot; computed-style root cause still requires browser investigation.

## Deliverables
- common-ui.css: shared style primitives and compact inventory layout; not imported into game.
- preview.html: reference using identical embedded CSS, sample data / CSS fallback slots. Not gameplay.

## Shared style architecture

Create one authoritative runtime stylesheet, e.g. phase1/src/common-ui.css, imported once through the entry point. Use opt-in classes, design tokens and existing B-art. No duplicate local overrides for shared visual primitives. Do not use blanket !important, global button resets or unscoped .card/.badge rules.

| Common primitive | Applies to |
|---|---|
| sr-menu / header / body / footer | All standard menus: bag, character, companion, quests, settings; preserve specialized map, HUD and combat geometry |
| sr-close / title / badge | Header title, counters, dismiss action |
| sr-action / sr-tabs | Buttons, tabs, pills; cream/gold asset variants, selected/disabled |
| sr-card / sr-section-title | Content cards and heading |
| sr-slot / sr-slot__badge | Inventory + equipment: same frame art, variable slot size |
| sr-inventory-grid / cell / sr-item-name | Bag-only compact row layout |
| sr-skill-canvas | Dark graph interior only; shared navy header and cream shell |

## Bag spacing correction (required)
1. Inspect computed styles of .bag2, .bagGridWrap, .invGrid, .invCell and .nm at 360×674, 390×844 and 320×568. Identify the actual height/stretch rule, not merely reduce font size.
2. Use content-sized rows: align-content:start; align-items:start; grid-auto-rows:max-content; height:auto. The scroll wrapper may grow but grid rows must not distribute spare space.
3. Preserve existing five-column portrait layout, slot widths, column spacing and landscape behavior. In the current reference CSS the column gap is 5px; do not change the actual existing horizontal gap. Target a 6px vertical grid row gap and remove vertical track stretching / excess cell height. Empty slots do not reserve two lines of name space. Slots stay square with no overlap or cropped asset. Do not force every item to a fixed cell height.
4. Show normal names on one line when possible, wrapping up to two lines at 11px. Long unbroken Korean/English names may wrap. If over two lines, show complete name in item detail and accessible label. Detail text must not truncate.
5. Row height follows tallest occupied label; empty-only rows use slot height plus gap. Keep all slots, count, lock, rarity, filtering/sorting, and scrolling.
6. Footer stays reachable outside inventory scroll; do not obscure global nav or shrink map.

## Muse implementation and QA instructions
- Keep QA-034 Draft PR #14 and approved skill design in design/skill-tree-awakening-v2 intact. Start a separate implementation candidate on the agreed runtime baseline; do not merge design branch directly into gameplay.
- Migrate shared styles from legacy inline CSS and character-g3.css incrementally, remove duplicated rules once replaced. Existing data IDs/events, storage, combat, asset registry and native touch behavior preserved.
- Apply bag-inspired common shell across standard menus. Reuse --b-panel-cream, --b-button-cream, --b-button-gold and existing B slot frames. No double frame; preserve art.
- Match header, close, labels, colors, type, borders, radius, padding, state, touch targets (44px), scrolling and footer across standard menus. Allow feature-specific layout only.
- Keep approved skill graph dark inside shared shell; preserve active/passive/awakening and data.
- Test 360×674, 390×844, 320×568 and landscape. Compare bag/character/other menus, verify no overflow, clipped text, footer overlap or unintended map/HUD regression.
- Test empty bag, short/long/two-line names, locked potions, rarity/count, 107-item scroll, filter/sort, equipped slots, selection, auto-equip, bulk dismantle, set detail. Preserve QA-034 148 prerequisite checks, awakening and HP conditions.
- Report computed row-gap and actual vertical distance from the bottom of a slot to the top of the next row slot before vs after; confirm horizontal slot width and column gap are unchanged; include screenshots and measured mobile results with PASS/FAIL/NOT_TESTED. Avoid layering another override without addressing cause.
- Submit separate Draft PR and mobile execution candidate. No production deploy or merge before approval.

QA: source inspection and CSS static review only. Runtime migration, live mobile rendering and game regression/Actions are NOT_TESTED. Screenshot reference is described; original screenshots are not included in public repo.
