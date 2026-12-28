# PR16 + PR17 + PR19 local integration (no merge/deploy)

Base: `sword-rune-title` (PR19). Only 7 files differ across the three dirs
in `phase1/` + `phase1/src/`; everything else is byte-identical.

## File-by-file resolution
| File | Take from | Why |
|---|---|---|
| `phase1/index.html` | PR19 | title loading/error/version, no base64 title art (432KB→177KB) |
| `phase1/vite.config.ts` | PR19 | `assetsInlineLimit:4096`, lazy chunks, title preload, `__PATCH_VERSION__` |
| `phase1/src/vite-env.d.ts` | PR19 | `declare const __PATCH_VERSION__` |
| `phase1/src/common-ui.css` | PR17 latest | PR19 has older 188-line copy; PR17 adds audit fixes + capsule fix (297 lines, pure append) |
| `phase1/src/character-g3.css` | PR16 | PR17/PR19 identical older copy; PR16 appends skill-tree v2/v3 block (+106 lines) |
| `phase1/src/skill-atlas.ts` | PR16 (new) | atlas data URLs for 10 skill nodes |
| `phase1/src/main.ts` | PR19 base + hunks below | only real 3-way conflict |
| `.github/` | PR17 | title copy lacks it; `prebuild` script needs `.github/ci/restore-assets.mjs` |

## main.ts hunks
- PR19 (keep all): lazy `loadSkillIcons()`, title loading state fns,
  deferred-texture preload/`loadDeferredTextures`/`swapDeferredTextures`,
  lazy anim baking, boot without blocking B-asset packs, idle skill-icon load.
- PR17 ce210fc (re-add, missing in PR19): `setNavActive('quest'|'party'|'settings')`
  at top of `showQuestPanel`/`showPartyPanel`/`showSettingsPanel`.
  (`hero`/`bag` already present in all three.)
- PR16 (replace skill-panel block): `import { skillAtlas }`, unified
  layout-v3 graph (all 30 nodes, canvasH rows, v3Toolbar/detail/overlay
  prereq popup, atlas icons), conditional scroll-into-view, overlay handlers.
  Removes PR17/PR19 subtabs/band layout. Dead leftovers kept harmless:
  `skillKind` field + `[data-skill-kind]` handler (no such DOM anymore).

## Known interaction risks (visual QA needed)
- Import order `character-g3.css` then `common-ui.css`: common-ui overrides
  PR16 `.prereqRow` (font/min-height) and `.conceptBottom .g3Btn` (44px);
  `.chip`/skill-subtab rules in common-ui are now dead.
- PR19 lazy skill icons: non-atlas nodes show empty `skillIconPng` until
  idle/first-open load completes, then panel re-renders.
- skill-atlas is in boot bundle (~55KB data URLs), not lazy like skill-icons.

## Verification (2026-12-29, local)
- `npx tsc --noEmit` PASS
- `npx vitest run` PASS 104/104 (6 files)
- `npx vite build` PASS; dist 13MB, index.js 1,916KB (gzip 506KB),
  skill-icons lazy chunk 2,605KB, 4 title preload links injected.
- dist served locally: HTTP 200.
- NOT_TESTED: real device, visual QA 360x674/360x730/390x844 for integrated
  skill panel under common-ui, ChatGPT QA, Design Freeze verifier, Actions.

## Remaining for execution URL
1. Commit integrated tree to a candidate branch (needs root docs/AGENTS from
   PR17/main — title copy has none) and push; or reuse
   `phase1/qa/integrated/execution.html` + `parts/` loader pattern.
2. `PATCH_VERSION` env in CI so title shows real patch version.
3. Visual QA + user approval before any merge/deploy.

## Settings patch notes (2026-12-29)
- `phase1/src/patch-notes.ts` is the single data source for the title-screen
  version and the patch-notes menu. Settings shows only the patch-notes
  button + current version; the notes are an independent panel (same
  bag-standard modal shell/common CSS, newest first, version/date/3-5
  changes) and closing it (X/Escape) returns to settings.
- Mandatory QA/deployment condition: every patch release must prepend its
  entry to `patch-notes.ts`. `vite.config.ts` fails the build when
  `PATCH_VERSION` != newest entry; `patch-notes.test.ts` validates shape,
  ordering and 3-5 changes per entry.
- Common CSS only (`--sr-*` tokens, card radius/padding, 44px button).
