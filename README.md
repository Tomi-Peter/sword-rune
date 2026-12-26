# Sword & Rune — develop branch (source)
Actual development source. Management docs: main branch `docs/development-plan/`. Deploy: `gh-pages`.
- `phase1/` TypeScript + Phaser 3 + Vite client (src/main.ts, data.ts, domain.ts, online.ts, save.ts)
- `server/` Node REST+WebSocket authoritative server (preserved; Supabase is the chosen backend, do not run both)
- `supabase/migrations/` Supabase schema (free project sword-rune, ap-northeast-2)
- `docs/` GDD, ArtStyleGuide, Architecture, DataSchema, MultiplayerStrategy, Phase45Architecture, Phase6Report, Roadmap
- Binary art assets (`assets/*.webp`, 45 files listed in ASSETS_MANIFEST.txt) are not in this branch:
  the GitHub connector push is UTF-8 text only. Local originals live in the Muse workspace
  `~/workspace/sword-rune/assets/`; deploy bundle inlines them. No secrets/.env/node_modules included.
Build: `cd phase1 && npm install && npm run build && python3 make_deploy.py`
