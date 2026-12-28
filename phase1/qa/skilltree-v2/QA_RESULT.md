# Skill-tree awakening v2 implementation candidate QA

- Design: design/skill-tree-awakening-v2 @ 083b3f0 (prototype.html, graphics.css, skill-icons-atlas.png blob 9cd76ed)
- Base: QA-034 PR #14 head 1c69948 (separate branch work/skilltree-awakening-v2-impl; QA-034 candidate preserved, not modified)
- Live: r137 aa0580e unchanged. No merge/deploy.
- Common metrics: main AGENTS.md, UI_METRICS_STANDARD.md, ui-metrics.json checked. Proposal status PROPOSED_NOT_APPROVED_FOR_RUNTIME / NOT_MEASURED; only fixed requirements applied (360x674, 360x730, 390x844 regression, touch >=44, overflowX 0). Screen-specific node geometry from approved design.

## Implementation
- Upward growth retained from real data: basic bottom, advanced top, awakening topmost band.
- Active square (radius 11px, 48px), passive circle (50%, 48px), awaken large gold frame (16px, 58px).
- Dark fantasy palette from graphics.css; red capsules removed; prereq borderless list with check/lock, level right-aligned, AND labelled, tap-to-jump retained.
- Detail: name+stage -> current -> next -> prereq list. Bottom auto-build/reset/enhance retained.
- Atlas 5x2 semantic mapping only (README rule): heavy=burst, whirl=rush, p_blade=strike, p_guardstance=guard, p_runeedge=rune, p_vital=fort, p_warriorheart=origin, awn_atk=blade, awn_def=warden, awn_reso=arcane. All other skills keep existing B icons. Example names/values not used.
- Atlas referenced at fixed design SHA raw URL (binary not pushable via connector); before merge, copy atlas into runtime assets. QA sandbox tunnel blocks raw.githubusercontent, so atlas pixels are NOT_TESTED in local captures (black medallions); phone execution loads raw URL.
- Skills/prereqs/stats/awaken conditions/combat/save unchanged (data.ts/domain.ts untouched).

## Results (stv2-followup.json)
- Unit tests 104/104 PASS, tsc PASS, vite build PASS.
- Prereq exhaustive 148/148 PASS, FAIL 0 (4 classes, cross-tab jump).
- 360x674 / 360x730 / 390x844: overflowX 0, node name clip 0, broken images 0.
- Tree scroll ranges 360x674: active 49, passive 327, awaken 67. 360x730: 49/271/49. 390x844: 49/157/49.
- HP normalization preserved 930/930; Lv.32 awaken entry disabled (QA-034).
- Invest transition: heavy Lv0->1, SP 57->56, auto-equipped (two-tap confirm).
- Windstep -> bloodoath cross-tab jump PASS at all viewports.
- Console errors in local QA are asset-pack 404/tunnel only (execution loader preloads production packs); no JS page errors recorded separately. NOT_TESTED: real device, atlas pixel load in sandbox, ChatGPT independent QA, Design Freeze verifier, Actions (pending PR).
