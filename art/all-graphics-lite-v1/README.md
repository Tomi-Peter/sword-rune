# Sword & Rune — 全 그래픽 경량화 v1 (asset candidate only)

## Source and scope
- Game candidate: `570b25e350c2ec5e8aed7ddbd23021fe100b86ac` (PR #22 archive).
- B-asset original pack snapshot: `72952efc8d582ca55a3d31a7b4a87b3eaa0417f9` (143 pack files; Git blob SHA verified); staff/bow core-11/12: candidate archive. Existing 17 HUD assets reused with original SHA-256 match.
- Approved title logo source: main `f0d68d05d8c952527d88221333a55b3b6c9c8108`. This is a separate title art candidate; no implicit approval to replace the currently running logo.
- 474 distinct source IDs (288 B assets + 159 legacy WebP + 25 skill icons + one atlas + one approved logo); 301 smaller and 173 already-WebP retained byte-identically. Five separate title variants, so 479 deliverable images.
- Raw image bytes: 58,086,918 → 27,094,716 (53.4% smaller; excludes separate title variants); title variants (5 including logo) 923,537 → 368,652 (60.1% smaller). Not measured network or game load time.

## Archives
Extract all five ZIP files to a temporary art staging directory, keeping paths. Manifest `assets[].id`, `source`, `source_commit`, `source_sha256`, `source_pack`, `optimized_path`, `optimized_sha256` and dimensions are the binding contract. `variant_only=true` means title-screen-only alternate, never globally replace the shared field/player asset. Retained assets are included for completeness; do not re-download them if byte-identical files already exist. `asset-qa.json` reports image-level checks; `comparison.jpg` contains side-by-side samples.
- 01-title.zip: 5 title-only variants + one lossless master logo.
- 02-hud-bag-skills.zip: 91 UI/bag/potion/skill assets (including unchanged skill atlas).
- 03-enemies.zip: 96 B enemy sprites.
- 04-world.zip: 127 B world sprites/backgrounds.
- 05-legacy.zip: 159 unchanged already optimized legacy WebP.

## Handoff to Muse — PR #22 / #25
1. Do not regenerate art, alter CSS/layout, crop/tighten transparent margins, change sprite anchors, or alter asset keys/save IDs. No game code changes are made on this art branch. Reconcile current candidate hashes before using these derivatives; if source changed, HOLD with a diff. Use existing HUD pack 17 exact derivatives, not additional duplicated downloads.
2. Title-only pack: display title promptly, separate from gameplay preload. Use the 5 files totaling 368,652 raw bytes only where approved (logo approval/design remains separate). Keep real-world source images for in-game usage. Do not introduce artificial timers, GIF, or transparent placeholders to hide asset failures.
3. HUD/navigation/currency essential assets load first; only enter when the actually visible HUD and starting region assets decode. Do not wait on entire game packs. Menu and region packs load when needed, deduplicated, with stable keys and retry behavior. Build data URLs with image/webp MIME, keep runtime mapping and natural-size/texture geometry logic compatible. For already-WebP 173 assets, preserve exact original bytes.
4. Do not load entire archives or massively inline all assets at boot. Generate runtime packs from manifest, using actual candidate source verification. Source pack origin is provenance, not authorization to use a production fallback. No fallback substitution to claim public QA PASS.
5. Verify one fixed candidate SHA in PR #22 and PR #25: 117/117 screenshots, dynamic HUD/currency/weapon/character/skill/boss overlaps, actual touch and saves, 4Mbps/100ms RTT cold/warm: title visible, start usable, game enter, complete HUD, network bytes/requests/404, placeholder count 0. Compare against previous approved screenshot and perf on equivalent conditions. Report actual times; do not relax budget/approve baseline. Mobile Chrome/Samsung Internet and public QA must remain NOT_TESTED if not directly verified.
6. No merge, production deploy, baseline change, or public QA redeployment without explicit approval.

## Asset QA
479/479 decoded, manifest/output hash verified, blank/missing 0; visible RGB MAE ≤ 3.562 and alpha max error ≤ 1 on same-size reference. PNG derived UI uses lossless WebP with specified display-fit size; 210 B sprite/object PNGs use high-quality WebP with unchanged dimensions and alpha. Source master originals remain unchanged. Title-only variants use high-quality WebP where beneficial. Actual mobile rendering, asset pack integration, performance and save compatibility NOT_TESTED.
