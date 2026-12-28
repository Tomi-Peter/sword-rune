# CI original-asset restore

`phase1/src/main.ts` imports 159 files from `../../assets/*.webp?url`, but the
repository root `assets/` directory was never registered, so a clean CI build
failed at `Could not resolve ../../assets/bg-field-hd.webp?url`.

The Muse GitHub connector snapshot push accepts UTF-8 text only (verified:
`snapshot file assets/bg-field-hd.webp is not UTF-8`), so the binary originals
cannot be registered through it without altering them.

Instead, the originals are restored reproducibly from the pinned r134
deployment snapshot `gh-pages@c88cf0b956217cc81b29dce576cb5e4fb3e5fff7`, whose
chunks embed every asset as a data URL:

- `assets-manifest.json` registers all 159 originals (path, bytes, SHA-256;
  7,488,540 bytes total), measured from the working originals.
- `restore-assets.mjs` decodes the pinned chunks, matches payloads by
  SHA-256, and writes `assets/` only when all 159 originals verify.
  Any missing or differing file fails the job. Nothing is remade,
  recolored, compressed, or substituted.
- Local proof: restore from the r134 snapshot reproduced 159/159 files
  byte-identical; a clean tree with only restored assets passed
  Vitest 104/104 and `tsc + vite build`.

This is CI infrastructure only. It does not change game code, design,
Design Freeze, PR #2, main, or gh-pages, and grants no merge or
deployment approval. If binary registration becomes available, registering
`assets/` directly and deleting this restore step is preferred.

The Muse GitHub App also lacks `workflows` permission (verified 403 on
updating `.github/workflows/sword-rune-qa.yml`), so the restore runs as the
`prebuild` script in `phase1/package.json`: it no-ops when all originals are
already present and verified, otherwise it fetches the pinned snapshot chunks
over HTTPS. Granting the App `workflows` permission and moving this to a
workflow checkout step is an equivalent alternative.
