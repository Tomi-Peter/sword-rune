# Character G3 integration candidate QA

- Basis (all user-approved): bag `cd6edf7` + `c1333ee` (popup X / bottom gap),
  character G2 `965ab95` (3 tabs no-scroll, skill subtabs, bc8c248 PNG 25),
  battle UI `10b91cf` (BTL-R134-01~06). Develop head before this candidate
  was `10b91cf`, which already contains `c1333ee` and `965ab95` ancestry.
- Scope: `phase1/src/main.ts` (showHeroPanel rewrite wired to real
  data.ts/domain.ts/save), `phase1/src/character-g3.css`,
  `phase1/src/skill-icons.ts` (byte-identical data-URL copies of
  art/skills-b-v1 bc8c248 PNG 25, SHA-256 verified against manifest 25/25;
  embedded because snapshot push is UTF-8 only and art/ is not on develop),
  `phase1/index.html` bag modal top 52px -> 53.25px (2 rules, see HUD gap),
  QA script/result/captures. No data/save-schema/balance change.
  gh-pages NOT deployed; live r134 unchanged.
- Real counts differ from prototype fixture: active 8 / passive 17 /
  awaken 5 per class (25 skill nodes + 5 awaken). Icons mapped by manifest
  name for swordsman actives; other classes reuse the approved set by index.
- Skill reset (prototype 초기화) implemented for real: confirm dialog,
  current-class active/passive levels cleared, SP refunded via existing
  skillPoints() computation, equipped lists cleared, awaken/other-class
  investments kept. No save schema change.

## HUD Lv badge gap (390x844, real render)

- Battle candidate `10b91cf` set `#lvBadge{height:19px}`; Lv badge bottom
  moved to 52.5px, so bag modal top 52px overlapped by -0.5px (the former
  +0.75px gap was broken by the battle candidate).
- Fix in this candidate: bag and character modal top 53.25px.
  Measured gap modal.top - lvBadge.bottom = **+0.75px** for stats/class/
  skill/bag at 390x844 (and 844x390). No overlap.

## Measured (headless Chromium, Android UA, real touch taps, 7 viewports)

- 390x844: stats/class/skill body overflow 0; skill treeWrap 463.75px
  (>=450) overflow 0 for active/passive/awaken; icons 56px (awaken 64px),
  naturalWidth 256, loaded 8/8, 17/17, 5/5.
- State transitions (numeric before/after): SP exchange -1SP/+300 essence;
  auto-hunt toggle; specialization guard + 장착 중 badge; class-switch
  cancel no-change; skill invest heal 2->3 / -1SP; awaken invest 0->1 /
  -2SP; reset cancel keeps levels; reset confirm SP 235->251, heal 0,
  awaken kept, equipped cleared; gear popup opens from stats; bag popup
  regression; battle capture with 새벽의 빛 name inside 46px button
  (scrollWidth <= clientWidth, not truncated).
- Unit tests 104/104, tsc --noEmit, vite build PASS.
- Captures: g3-stats/class/skill-active/skill-passive/skill-awaken/bag/
  battle/gear-popup 390x844 (PNG local, SVG-embedded copies pushed),
  video WebM local, g3-qa-result.json.

## NOT_TESTED

- Design Freeze independent verifier (security block, not bypassed).
- Real device Android Chrome address bar / rotation / touch feel.
- Other classes' skill icon theme fit (approved set is swordsman-themed).
- Landscape 844x390 skill tree is short (73.75px) and scrolls internally;
  no-scroll guarantee is 390x844 only. Small portrait heights also scroll
  inside treeWrap.
