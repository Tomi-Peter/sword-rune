# PLAYTEST_BALANCE P1/P2/P3 fix result (2026-12-28)

Status: IMPLEMENTED candidate on develop, NOT deployed to gh-pages,
not ChatGPT-VERIFIED, release still BLOCKED.
Develop commit: 2aece0c84ff797f6aee03db26034438608fe6a67
Base: develop 0af55bf (character G4 candidate preserved), live r131 unchanged.

## P1
- Death return: revive at last hunted / highest reached region entrance
  (save.lastHuntRegion, optional), auto-hunt returns to best reached
  region when next region is level-gated or all cleared; quest target
  falls back to nearest monster instead of null (meadow trap removed).
- Boss balance: trench Nahar HP 560k->470k, ATK 6.8k->6.2k, summon 2->1,
  phase ATK x1.25->x1.15; citadel Selin HP 384k->330k, summon 2->1,
  dmgTaken 0.85->0.9; forge/storm/temple HP -5%.
- bossReadyFor: effective HP includes summons/shield/dmgTaken, effective
  ATK includes phase multiplier + big attack, threshold 28% max HP;
  uses regionLevelCapOf. Consecutive-loss guard: same boss 2 losses ->
  farm normal monsters until level+2 (save.bossFails, optional).
- Auto-equip: potential (max-enhance) score comparison; bag up-badge and
  item detail show potential + tier-transition recommendation.
- B-05 title guard in update(); B-06 boss victory uses toast flow under
  auto-hunt; B-01 battle auto decoupled from auto-hunt toggle.

## P2 (gold economy section 4.5 first)
- Idle reward unified with offline curve: foe-based ~25% of offline
  hunt instead of 1/640-1/767.
- validateCharacter caps: level <=200 (ISS-02a), gold <=1e12,
  essence <=1e8, exp <1e8 (ISS-02b). No real-server migration applied.
- Death compensation: uncapped 10% -> 3% with level cap
  (250k + 2.5k/level; Lv.200 max 750k).
- Gold sinks: option refine kept as sink with essence 500t->200t,
  auto-decompose surplus (1,000G fee/item), SP->essence exchange,
  companion enhance cost scaling, awakening rank cap 5->8 (104 SP).
- EXP curve: Lv<=100 x5, Lv.101+ factor 8+9t (100->200 total
  220.5M -> 113.7M). Existing save exp overflow levels up on load,
  no level loss. Lighthouse EXP 1,300->6,500.
- Enhancement tier multipliers to report table; endgame mob scale
  HP +5%/level, EXP +5%/level; companion late scaling.
- Potions: in-battle auto use, deficit-matched selection,
  basic drop 18%->6%; offline potion shortage auto-covered with gold,
  offline gold level-gap rate, MAX overflow EXP->gold offline too.
- Unused actives buffed (chargeblade/swordwave/heavensword/bloodoath).
- B-03 bag cell names shown, chips fit 390px, toast moved above modal,
  enhance button disabled state; B-07 Korean particles; B-04 auto
  arrival wording; all-cleared objective text updated.
- ISS-01 landscape 844x390 region map layout fixed (320x240 measured,
  overflow 0).

## P3
- Plateau levelCap 100, range 70-100.
- Mid-band milestones Lv.90/110/130/150/170/190: first-reach reward
  EXP 1.5x level requirement + gold + essence
  (save.milestonesClaimed, optional). Gatekeeper miniboss POI, region
  gimmicks, codex, set awakening, companion story: NOT implemented,
  deferred for separate approval.

## Verification
- Unit tests 104/104 PASS (new balance.test.ts 7), build PASS.
- Playwright qa_balance_20261228.py FAIL 0: title guard, objective
  particle, bag names/chips, auto-equip tier swap 6/6, death return
  trench + loss 560,000 capped, SP exchange, landscape region map,
  console errors 0.
- Screenshots local: phase1/qa/balance-20261228/01..07
  (binary evidence not pushed through text connector).
- NOT_TESTED: real device, long auto-hunt Lv.1->200 re-simulation,
  ChatGPT independent QA, Tomi approval. No gh-pages deployment
  before summary + screenshots approval.
