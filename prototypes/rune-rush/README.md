# Sword & Rune — Rune Rush prototype
Separate 3-minute browser prototype; no production Sword & Rune modifications.
Original game artwork reused from the user-owned Sword & Rune QA build
`9e73ddf0439868773249648ab7d0341b92d337fc`. Meadow backdrop extracted from
the build's lite-world-meadow asset pack. No new audio, external services, or DB.
Run dist/index.html on a static HTTP server. Mobile: tap/drag to move or use joystick; four manual skill buttons.
Desktop: WASD/arrows, 1/2/3/Space. Basic attacks automatic. Level-up choices and
equipment apply per run; best score uses localStorage only.

V2: tap or drag the arena to set a movement destination; joystick and keyboard override it. Faster player movement, attacks, spawn cadence, and skill recovery.

V3: boss arrives at 90 seconds, 180-second deadline, more frequent waves and elites, telegraphed targeted and area attacks, enrage below 45% HP or after 45 seconds of boss combat. No production integration.

Smoke test: run `node tests/smoke.cjs` from this directory. Play locally: `python -m http.server 8000 -d dist` then open localhost:8000.

V4 mobile-first: compact HUD, responsive joystick and skill controls, icon-only build chips on mobile, safe-area offsets, short landscape layout, and viewport-aware camera. Existing 3-minute encounter and artwork preserved.
Future (not implemented): dedicated frame-by-frame idle/walk/hit/boss animation assets.

V5 portrait fit: full-width portrait webviews (including desktop-width viewport reporting), maximum 1.95:1 height-to-width playfield, and proportional UI/camera scaling.

V6 (superseded): procedural dodge roll with fading afterimages and a directional alternating sword-sweep pose, using the existing hero image (not new frame-by-frame animation). Combat timing, cooldowns, and collision behavior retained.

V7: eight individually illustrated hero poses in an alpha sprite atlas; attack anticipation, swing, follow-through and ready; dodge crouch, tuck, landing and recovery. Whole-character rotation removed; feet anchors and horizontal facing retained. Combat mechanics unchanged.

V8: five overhead downward-chop sprites and five shoulder-roll sprites including a genuinely inverted tucked frame. Downward sword-trail effect follows the side of the character. Attack frame timing adapts to faster attacks. Roll follows its starting direction with ground-contact poses; duplicate hero afterimages removed. Damage, cooldown, dash duration and speed retained.

V9: independent ten-frame slash combo atlas, alternating downward and upward strikes with illustrated sword smears. Damage and contact sparks now occur on the active swing (~40% of attack animation); attack checks range at impact, and dodge cancels a pending strike. V8 roll atlas and dodge duration, movement, cooldown, and invulnerability remain unchanged.

V10: compact shoulder guards, weight-balanced and focused swordfighter poses, quicker five-frame attacks (230 ms maximum; first contact at 24% / about 55 ms instead of 136 ms), and a consistent low combat guard when idle. Damage, attack interval (460 ms base), cooldowns, and the unchanged V8 roll art/animation remain intact.

V11: preserves the 180-second run, six 30-second waves, 90-second boss arrival, automatic basic attacks and three-choice level-ups. Adds circular spin, forward cone blade wave, targeted thunder (tap for automatic targeting or drag to aim), and the existing roll/dash, each with independent cooldowns. Consecutive kills build a 3-second combo. A single weapon slot supports drop cards, immediate equip/stat replacement or salvage without an inventory. Terrain changes automatically at 30/60/90 seconds (meadow, forest, ruins, sanctum). Skill upgrades appear among level-up choices. Initial tuning increases enemy density and boss HP to 2400. Alternate weapon blades use overlays on the existing hero poses, not bespoke full animation atlases. Automated tests cover combat, skills, gear, combo, region and mocked rendering; real-device play balance remains to be checked.

V12: new six-frame locomotion atlas (natural gathered-foot ready posture and four distinct running frames), distance-driven foot cadence, and revised ten-frame down/up slash atlas with step-in, weight transfer and recovered stance. The original V8 roll and combat hit/cooldown timing are unchanged. Gear comparison estimates basic attack DPS including damage, speed, crit, and a modest range multiplier. A candidate with >1% estimated improvement auto-equips after 3 active combat seconds; manual equip/disassemble remains available, lower-ranked candidates do not auto-equip, and pause/level-up freezes the countdown. Compact delta-only loot card.

V13: every weapon card gets one three-active-second deadline from pickup. At the deadline an improvement above the existing 1% aggregate threshold equips automatically; an inferior/equal weapon is dismissed without changing the equipped weapon or automatically salvaging it. Either manual action cancels the pending timer, and dismissing an item frees the pending slot for subsequent drops. Countdown text shows which action will occur. Versioned script/style URLs avoid using cached V11/V12 files.

V14: the four existing equipment sprites are directly rendered in the hero’s hand using pose-specific grip points and blade rotation. Weapon-free body atlases preserve the walk/attack/roll poses, and the previous baked atlases remain load-time fallbacks. Removes the artificial 1950-unit border line and all world-coordinate clamps on touch, movement, dash, targeting, enemies and knockback. Nearby deterministic terrain chunks populate the open field with a bounded scenery cache; enemies far outside the visible area are removed from the spawn cap and a distant boss re-enters offscreen without HP reset. Run timing and skills unchanged.

V15: every level-up displays three choices for three real seconds while combat is paused. If no manual choice is made, the highest estimated utility among those offered is applied exactly once; utility estimates attack/skill output, crowd vs upcoming boss, health urgency, movement/evasion and early pickup value against the current build. The selected option is highlighted. Touch and drag movement remain active but the decorative dashed path and target circle are no longer drawn.

V16: original illustrated skill icons, circular jewel controls with clockwise cooldown recovery, and distinct golden spinning crescents, cyan blade fans, violet lightning rune/strike effects and blue dash streaks. Visual-only effect lifetimes increased; existing skill damage, hit areas, timings, cooldowns, and roll mechanics retained.

V17: weapon and power offers resolve automatically after two seconds (weapon countdown advances during active combat only; upgrade countdown uses real time while the modal pauses combat). Four original painted transparent spell textures are animated with moving/scaling, additive highlights, volume glow, solid fragments, and distinct enemy-hit explosions instead of primarily line-art shapes. All existing skill damage, targeting, cooldowns, and encounter timings are retained.

V18: same painted effects with approximately 28% smaller display radius (also bounded by the shorter viewport dimension), less additive glare, fewer particles and shorter visual lifetimes. Skill visuals render behind characters, enemies, health bars and pickups. The thunder targeting indicator still represents its actual hit radius. Damage, attack range, skill cooldowns and two-second automatic decisions are unchanged.

V19: rotation skill now uses two opposing attack pose sequences with the equipped sword; an open crescent energy ribbon is attached to the exact grip and blade tip for each frame and follows the moving hero, instead of rendering the independent fire vortex. The ribbon is cancelled if a roll or another skill interrupts the pose. Circular damage range and cooldown are unchanged. Initial level-up requires 18 XP instead of 6; subsequent thresholds rise progressively, and automatic upgrade windows are spaced at least 8 active combat seconds apart, with surplus experience retained and the two-second selection countdown unchanged.

V20: the spin cut uses a new original asymmetric painted golden-white blade crescent, aligned at its bright interior to the actual equipped weapon tip in each attack frame. Brief directional after-cut and shards, plus two restrained camera impacts at active frames, replace the thin procedural hoop. Effects remain below actors and bounded to the immediate combat area. Damage, range, cooldown, progression and selection timers are unchanged.
