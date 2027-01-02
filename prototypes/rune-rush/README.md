# Sword & Rune — Rune Rush prototype
Separate 3-minute browser prototype; no production Sword & Rune modifications.
Original game artwork reused from the user-owned Sword & Rune QA build
`9e73ddf0439868773249648ab7d0341b92d337fc`. Meadow backdrop extracted from
the build's lite-world-meadow asset pack. No new audio, external services, or DB.
Run dist/index.html on a static HTTP server. Mobile: joystick, dodge, rune blast.
Desktop: WASD/arrows, Space, E. Basic attacks automatic. Level-up choices apply
per run, loot buffs are per run; best score uses localStorage only.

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
