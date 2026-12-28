# Character skill concept QA (2026-12-28)

- Base: develop `5ab63d681ae93b9147e87061d47d00d1c032c632`; main refs `7c580ade27cfff603b2b93ec3ee0ce785378eb48`.
- References checked: user attachments 3, `character-g2-mockup-20261228` stats/class/skill, `CHARACTER_G2_UNIFIED_SPEC_20261228.md`, `art/skills-b-v1/manifest.json` PNG 25.
- Concept applied: SP/preset/reset header, active/passive/awaken subtabs, top selected detail card, cream parchment tree, tier rail, connectors, icon + n/max + name + MAX, bottom detail/upgrade CTA.
- Data preserved: real counts active 8 / passive 17 / awaken 5 (attachments show prototype 9/11/5; hiding real skills would change function/save, so counts were not faked). B안 PNG icons only, naturalWidth 256.
- 390x844: stats/class/skill overflowX 0; tree 352x373.75; active/awaken scroll 0; passive roomy revision: internal scroll canvas 600px (scroll range 228px), node icon 56px box / 50px img (was 48/44), row pitch ~150px (was ~93px), 5-col x 14/32/50/68/86, all 17 nodes retained, selected node auto-scrolled into view; broken 0; console errors 0.
- 844x390: tree 806x340 in scrollable body; nodes/icons PASS; console errors 0. 320x568 measured in prior run: nodes/icons PASS, tree scrolls in small height.
- State transitions PASS: passive invest p_vital 2->3 / -1SP, detail modal, heal invest +1/-1SP, awaken +1/-2SP, reset cancel/confirm SP refund + awaken kept, SP exchange, auto-hunt toggle, specialization, class switch cancel, gear popup, bag/battle regression.
- Unit tests 104/104 PASS; Vite build PASS.
- QA fails: [].
- NOT_TESTED: real-device address bar/rotation/touch feel, ChatGPT independent QA, Design Freeze verifier, other classes visual check, Actions until PR checks complete.
- Merge/deploy: not done; approval required.
