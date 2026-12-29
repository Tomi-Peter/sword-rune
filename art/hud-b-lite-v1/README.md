# B HUD lightweight runtime assets — candidate

Tomi requested that ChatGPT create a compact variant of the existing HUD art, not redesign it. Original approved artwork is pinned at `c83c8440e1a597a66747befc836925c12dd1268a` in `art/hud-b-v1`. **Original PNGs, layout, CSS, palette, object-fit, hit areas, IDs, equipment sprites and all game logic are unchanged.** This is a design asset candidate, not an implementation or deployment.

## Files
- 14 unique keys used by 20 DOM image references (#profile, #topRight, #nav), plus 3 HUD CSS backgrounds (nav_bar, currency_capsule, level_badge). 17 distinct WebP files.
- Lossless WebP with alpha; Lanczos downsampling for small icons only. Larger decorative strips retain original dimensions. No crop, recolor, new generation or lossy quantization.
- `manifest.json` maps the exact source/registry IDs, source blob and SHA-256, sizes, and derivative SHA-256.
- `hud-essential-lite.js` is a standalone, one-request registry data pack for the existing `window.__SR_B_ASSETS__` keys; it contains no gameplay logic. `comparison.png` is an asset-level side-by-side preview.

## Integration request to Muse (PR #22)
1. Use the manifest to serve only this lightweight HUD pack before entry; do not load unrelated bag/equipment/menu/world art early. Preload this pack alongside minimal title/entry assets; avoid bandwidth competition from nonessential packs until HUD is ready.
2. Preserve CSS dimensions, original source files and all semantic keys. Do not silently force old PNGs over the lightweight registry keys after loading larger packs; either split those keys out or avoid redundant downloads. Keep existing approved bag/weapon/character byte identity checks intact.
3. Do not count a transparent placeholder, missing icon, hidden icon, fallback request, or a merely enabled Start button as readiness. At the first playable frame, check all mandatory HUD nodes and background assets have decoded, stable, nonempty art.
4. The asset integrity guard must explicitly accept only the approved derivative SHA-256 and dimensions from manifest for these 17 HUD keys; report original and derivative identity separately. Do not weaken existing checks outside this precisely scoped optimization. Pin candidate source/asset/pack SHA and validate 117 cases, cold/warm/4Mbps, Android Chrome/Samsung Internet and existing saves.
5. This is a *candidate*, not approval of a new Baseline or performance budget. Validate 320/360/390/412/430 and landscape at device pixel ratios 1–3; compare same viewport and state with existing approved screenshots. No integration/merge/QA or production deployment without Tomi's authorization.

## Size
17 PNG originals sum to 1,256,038 bytes; derived WebP files sum to 460,306 bytes (-63.4%). This is the selected HUD artwork only, not a measured reduction of the complete game package or network load. Browser timings and actual game rendering are NOT_TESTED in this asset branch.
