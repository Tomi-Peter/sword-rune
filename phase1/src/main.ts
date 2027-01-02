import Phaser from 'phaser';
import './app-base.css';
import './character-g3.css';
import './common-ui.css';
import './app.css';
import './design-common-ui.css';
import './tutorial.css';
import './worldmap.css';
import './cloud-save.css';
import './battle-result.css';
import { PATCH_NOTES, CURRENT_PATCH, currentPatchVersion } from './patch-notes';
import {
  CutsceneQueue, TUTORIAL_SCRIPTS, TUTORIAL_CHOICES, TUTORIAL_FINAL_LINE, TUTORIAL_MOVE_GUIDE,
  TUTORIAL_REWARD, TUTORIAL_WEAPON_ID, TutorialChoiceId, TutorialCutsceneId, TutorialLine, TutorialStage,
  resolveTutorialState, stageAfterChoice, stageAfterCutscene, stageAfterEquip, stageAfterFight, stageNeedsCutscene,
  joinSomiOnTutorial, tutorialSomiJoined,
} from './tutorial';
import { TUTORIAL_ATTENDANCE_NOTICE, afterTutorialPopups, entryAttendanceAllowed } from './entryFlow';
import { CODEX_PAGES, codexPage, codexEntries, codexKills, codexProgress, recordCodexKills, codexRegisterNotice,
  codexReward, codexClaimableRegions, claimCodexReward, normalizeCodexClaimed } from './codex';
// Perf: skill icons (2.6MB of PNG data URLs) are a lazy chunk, loaded at
// idle after title ready / on first skill-panel open, not in the boot bundle.
let SKILL_ICON_DATA: Record<number, string> = {};
let skillIconsPromise: Promise<void> | null = null;
function loadSkillIcons(): Promise<void> {
  if (!skillIconsPromise) {
    skillIconsPromise = import('./skill-icons')
      .then(m => { SKILL_ICON_DATA = m.SKILL_ICON_DATA; })
      .catch(() => { skillIconsPromise = null; });
  }
  return skillIconsPromise;
}
import { gainExp, expForLevel, makeRng, calcDamage, atbAdvance, combatPower, rollDrop, Stats,
  classStats, skillPointsForLevel, skillMultAtLevel, enhancedStat, enhanceCost, decomposeYield,
  itemScore, setBonusFor, companionStats, companionEnhanceCost, idleReward, PassiveBonus,
  unlockedRegions, questReady, dailyKey, isNewDaily, eliteStats, dungeonReward,
  buildPresetOrder, dungeonFloorReward, dungeonFinalReward, dungeonDifficultyMult, endlessFloorMult, FOCUS_BONUS, autoHuntShouldStop, estimateTtk, adjustedExp, expRateForLevelGap, dungeonRecommendedLevel, companionUnlocked, regionEntryAllowed, questVisible, visibleWithNextLocked, potionRestore, potionUsable, rollPotionDrop, autoPotionShouldUse, reviveStats, bossReady, regionLevelCap, regionLevelCapOf, scaledMonsterStats, MAX_LEVEL, AFFIXES, applyAffixes, affixHooks, nextPhase, dotTick, thornDamage, infiniteContentLevel, endlessAtkMult, endlessMilestoneReward, towerRecLevel, weekKeyKst, kstDateKey, normalizeAttendance, claimAttendance, AttendanceState, ATTENDANCE_REWARDS, attendanceNextDay, nextKstResetMs, bountyTarget, rollItemOptions, refineCost, recommendedCpForRegion, AWAKEN_NODES, awakenBonus, awakenSpSpent, maxEnhancePlus, AffixId, skillTreeBranch, skillTreePrereq, skillTreePrereqs, skillTreeCell, skillTreeTier, awakenedSkillMult, offlineHuntReward, deathGoldLoss, potentialScore, MILESTONE_LEVELS, milestoneReward } from './domain';
import { MONSTERS, SKILLS, PASSIVES, ITEMS, SETS, SLOT_NAMES, CLASSES, COMPANIONS,
  REGION_DROPS, ADVANCE_LEVEL, ADVANCE_GOLD, SECOND_ADVANCE_LEVEL, SECOND_ADVANCE_GOLD, AWAKEN_LEVEL, TRUE_AWAKEN_LEVEL,
  MAX_SKILL_LEVEL, MAX_EQUIP_ACTIVE, MAX_EQUIP_PASSIVE, QUEST_TEXT, HUNT_GOAL, LIGHTHOUSE_EXP,
  REGIONS, QUESTS, DUNGEON_WAVES, DUNGEON_DIFF_NAMES, BUILD_PRESETS, regionById, regionAtY,
  QuestStage, MonsterDef, ClassId, SlotId, RegionId, RegionDef, BuildPresetId, SpecializationId, CONSUMABLES, consumableById, POTION_COOLDOWN_MS, regionLevelRange, SkillDef, TEMPLE_RAID_ALTAR_OFFSET } from './data';
import { advancementStageOf, heroAdvArtKey, heroBaseArtKey, resolveHeroArtKey, type AdvancementStage } from './hero-art';
import { skillVfxFor, type SkillVfxSpec } from './skill-vfx';
import { bossPatternStyle, type BossPatternStyle } from './boss-patterns';
import { type NpcArtId, npcArtIdForPoi, npcTextureKey, isNpcArtTextureKey, resolveNpcTextureKey } from './npc-art';
import { battleResultHtml, type BattleResultModel, type BattleSummary } from './battle-result';
import { isNewerSave, pickNewestSave } from './save';
import { salePrice, sellNeedsConfirm, sellConfirmDanger, dismantleGoldCost, potionPurchaseBlock } from './sell';
import {
  buildWorldMapNodes, visibleWorldMapNodes, mapGeometry, constrainMapCamera, initialWorldMapCamera, meadowLandmarkPoints,
  WorldMapNode, WorldMapLandmarkPoint, WorldMapLayer, WORLD_MAP_META,
} from './worldmap';
import worldMapArt from './assets/worldmap-fa182837.webp?url';
import { normalizeBattleSpeed, nextBattleSpeed, scaleBattleMs, battleSpeedFactor, BattleSpeed } from './battleSpeed';
import { battleModeBadge, battleEntryToast, bountyReward, type BattleCtxKind } from './bountyMode';
import { AudioManager, type BgmScene, type SfxId } from './audioManager';
import { BUILD_ID } from './buildInfo';
import {
  STORY_MONSTERS, STORY_MONSTER_BY_ID, storyMonsterAssetUrl, storyMonsterTextureKey, StoryMonsterId,
} from './story-monsters';
import { OnlineClient, LocalAdapter, LocalAuthoritativeServer, WebSocketAdapter, SupabaseAdapter, SUPABASE_URL,
  browserStore, CharacterSnapshot, CommandResult } from './online';
import { CloudSaveController, CloudStatus, CloudViewState, CloudSummary, summarizeCloudSave, checksumOfSave,
  formatPlayTime, formatCloudTime } from './cloudSave';
import {
  supabase, getCloudSession, cloudSignOut, consumeCloudAuthRedirect, ensureFreshCloudSession,
  createSupabaseCloudTransport, cloudStorage, cloudRedirectUrl, CLOUD_LINK_PROMPT_KEY, CLOUD_LOCAL_BACKUP_KEY,
} from './cloudSupabase';
import { FILTER_B_ICON, GRADE_B_FRAME, ITEM_B_ICON, bAssetData, bBagFrameUrl, bBagIconUrl,
  bEnemySpriteUrl, bEnemyTextureKey, bHudIconUrl, bPotionIconUrl, bWorldBgData, bWorldBgKey, bWorldObjData,
  applyBAssetDom, loadBAssetPack, loadBAssetPackHead, loadHudLitePack, worldDecorTexture, worldPoiTexture, worldRegionTextureKeys,
  WORLD_B_BG_LEGACY, WORLD_B_SHARED_KEYS } from './b-assets';
// C-03/F-03: one number formatter for every screen (ko-KR commas).
const fmtNum = (n: number): string => Math.round(n).toLocaleString('ko-KR');
// Stage 14.5: HTML escape for the cloud-save cards/modals (values come from saves and the server).
const escHtml = (t: string): string => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
interface MapPinItem {
  type: 'region' | 'landmark' | 'poi' | 'player'; id: string; x: number; y: number;
  label: string; aria: string; here?: boolean; locked?: boolean; chosen: boolean;
  iconUrl?: string; symbol?: string;
}
const fmtTextNums = (t: string): string => t.replace(/\d{4,}/g, m => Number(m).toLocaleString('ko-KR'));

import bgField from '../../assets/bg-field-hd.webp?url';
// Stage 1: approved title logo (468b2222 title/sword-rune-logo.webp, sha256 3604a37f…d520, 111,868 bytes).
// Raw bytes are bundled as an emitted asset (?url) and assigned to #titleLogo at module load below.
import titleLogoApproved from './assets/title-logo-approved.webp?url';
// Stage 2: approved nav character icon (468b2222 bag-icon/helmet_steel_round.webp,
// sha256 8b5bdb99…d348, 30,026 bytes) — exact approved bytes, bundled so the
// entry gate does not wait for the core (bag) pack.
import navCharacterApproved from './assets/nav-character-approved.webp?url';
// Stage 4: approved promotion art 8종 (468b2222 docs/development-plan/references/ui-redesign-v1/promotion-art/*.webp)
// — git blob SHA 원문 그대로(재제작·재해석 없음). 전직 1차/2차 카드 + Stage 21 batch2부터
// 필드·전투·HUD 초상화(전직 단계 반영)에도 같은 승인 원화를 재사용한다.
import promoKnight1 from './assets/promotion-art/knight-stage1.webp?url';
import promoKnight2 from './assets/promotion-art/knight-stage2.webp?url';
import promoMage1 from './assets/promotion-art/mage-stage1.webp?url';
import promoMage2 from './assets/promotion-art/mage-stage2.webp?url';
import promoGuardian1 from './assets/promotion-art/guardian-stage1.webp?url';
import promoGuardian2 from './assets/promotion-art/guardian-stage2.webp?url';
import promoArcher1 from './assets/promotion-art/archer-stage1.webp?url';
import promoArcher2 from './assets/promotion-art/archer-stage2.webp?url';
const PROMO_ART: Record<ClassId, [string, string]> = {
  swordsman: [promoKnight1, promoKnight2], mage: [promoMage1, promoMage2],
  guardian: [promoGuardian1, promoGuardian2], archer: [promoArcher1, promoArcher2],
};
// Stage 21 batch2 [21-3]: advancement texture keys → approved promotion art URL.
// Base hero art uses the existing hero-*-f originals; 1차/2차 전직은 -adv1/-adv2 키로
// 같은 승인 원화를 Phaser 텍스처로 적재해 필드·전투 외형과 HUD 초상화에 반영한다.
const HERO_ART_URL: Record<string, string> = {
  'hero-knight': heroKnight, 'hero-mage': heroMage, 'hero-guardian': heroGuardian, 'hero-archer': heroArcher,
  'hero-knight-adv1': promoKnight1, 'hero-knight-adv2': promoKnight2,
  'hero-mage-adv1': promoMage1, 'hero-mage-adv2': promoMage2,
  'hero-guardian-adv1': promoGuardian1, 'hero-guardian-adv2': promoGuardian2,
  'hero-archer-adv1': promoArcher1, 'hero-archer-adv2': promoArcher2,
};
const BASE_PORTRAITS: Record<ClassId, string> = {
  swordsman: heroKnight, mage: heroMage, guardian: heroGuardian, archer: heroArcher,
};
/** Approved HUD/job-card portrait for a class + advancement stage. */
function heroPortraitUrlFor(classId: ClassId, stage: AdvancementStage): string {
  return stage === 0 ? BASE_PORTRAITS[classId] : (PROMO_ART[classId][stage - 1] ?? BASE_PORTRAITS[classId]);
}
// Approved 468b2222 preview.js atMap: skill-atlas/atlas.webp (동일 SHA 이미지) 좌표(%) 10종.
const DESIGN_ATLAS: Record<string, [number, number]> = {
  heavy: [50, 100], whirl: [100, 0], p_blade: [25, 0], p_guardstance: [50, 0], p_runeedge: [75, 0],
  p_vital: [0, 100], p_warriorheart: [0, 0], awn_atk: [75, 100], awn_def: [50, 100], awn_reso: [100, 100],
};
import { skillAtlas } from './skill-atlas';
import bgForest from '../../assets/bg-forest-crop-hd.webp?url';
import bgDesert from '../../assets/bg-desert-crop-hd.webp?url';
import bgSnow from '../../assets/bg-snow-crop-hd.webp?url';
import bgDungeon from '../../assets/bg-dungeon-crop-hd.webp?url';
import bgCanyon from '../../assets/bg-canyon.webp?url';
import bgRuins from '../../assets/bg-ruins.webp?url';
import bgPlateau from '../../assets/bg-plateau.webp?url';
// G4 character integration candidate (develop only, NOT deployed): approved
// B안 originals 36c11f9 art/characters-b-v1, bytes unmodified (SHA-256 in
// qa/character-g4/CHARACTER_G4_QA.md). Female files map to legacy texture
// keys; male keys are registered only — appearance selection/SaveState
// (APPEARANCE_SELECTION_PLAN.md) is not approved, so no UI/save change.
import heroKnight from '../../assets/hero-knight-f.webp?url';
import heroMage from '../../assets/hero-mage-f.webp?url';
import heroGuardian from '../../assets/hero-guardian-f.webp?url';
import heroArcher from '../../assets/hero-archer-f.webp?url';
import compRia from '../../assets/comp-ria.webp?url';
import compKai from '../../assets/comp-kai.webp?url';
import npcGirl from '../../assets/npc-girl.webp?url';
// Stage 21 3차 [21-3]: 지역 안내 NPC 12명 전용 원화(투명 WebP, 420px, 경량).
import npcNoa from './assets/npc/npc-noa.webp?url';
import npcSera from './assets/npc/npc-sera.webp?url';
import npcRumi from './assets/npc/npc-rumi.webp?url';
import npcEve from './assets/npc/npc-eve.webp?url';
import npcRen from './assets/npc/npc-ren.webp?url';
import npcSein from './assets/npc/npc-sein.webp?url';
import npcLuna from './assets/npc/npc-luna.webp?url';
import npcCitadel from './assets/npc/npc-citadel.webp?url';
import npcTrench from './assets/npc/npc-trench.webp?url';
import npcForge from './assets/npc/npc-forge.webp?url';
import npcStorm from './assets/npc/npc-storm.webp?url';
import npcTemple from './assets/npc/npc-temple.webp?url';
const NPC_ART_URLS: Record<NpcArtId, string> = {
  noa: npcNoa, sera: npcSera, rumi: npcRumi, eve: npcEve, ren: npcRen, sein: npcSein,
  luna: npcLuna, citadel: npcCitadel, trench: npcTrench, forge: npcForge, storm: npcStorm, temple: npcTemple,
};
import compSomi from '../../assets/comp-somi.webp?url'; // left-facing original; flip exception kept
import heroKnightM from '../../assets/hero-knight-m.webp?url';
import heroMageM from '../../assets/hero-mage-m.webp?url';
import heroGuardianM from '../../assets/hero-guardian-m.webp?url';
import heroArcherM from '../../assets/hero-archer-m.webp?url';
import foeSlime from '../../assets/foe-slime.webp?url';
import foeSlimeB from '../../assets/foe-slime-b.webp?url';
import foeShroom from '../../assets/foe-shroom.webp?url';
import foeShroomB from '../../assets/foe-shroom-b.webp?url';
import foeWolf from '../../assets/foe-wolf.webp?url';
import foeWolfB from '../../assets/foe-wolf-b.webp?url';
import bossEnt from '../../assets/boss-ent.webp?url';
import bossEntB from '../../assets/boss-ent-b.webp?url';
import foeGoblin from '../../assets/foe-goblin.webp?url';
import foeGoblinB from '../../assets/foe-goblin-b.webp?url';
import foePlant from '../../assets/foe-plant.webp?url';
import foePlantB from '../../assets/foe-plant-b.webp?url';
import foeSkeleton from '../../assets/foe-skeleton.webp?url';
import foeSkeletonB from '../../assets/foe-skeleton-b.webp?url';
import bossGolem from '../../assets/boss-golem.webp?url';
import bossGolemB from '../../assets/boss-golem-b.webp?url';
import bossLich from '../../assets/boss-lich.webp?url';
import bossIceGolem from '../../assets/boss-ice-golem.webp?url';
import bossIceGolemB from '../../assets/boss-ice-golem-b.webp?url';
import bossSandLich from '../../assets/boss-sand-lich.webp?url';
import bossSandLichB from '../../assets/boss-sand-lich-b.webp?url';
import bossAbyss from '../../assets/boss-abyss.webp?url';
import bossAbyssB from '../../assets/boss-abyss-b.webp?url';
import FoeEmberSpirit from '../../assets/foe-ember-spirit.webp?url';
import FoeSparkImp from '../../assets/foe-spark-imp.webp?url';
import FoeMoltenGolem from '../../assets/foe-molten-golem.webp?url';
import FoeAnvilGuardian from '../../assets/foe-anvil-guardian.webp?url';
import FoeForgeForeman from '../../assets/foe-forge-foreman.webp?url';
import BossForgeColossus from '../../assets/boss-forge-colossus.webp?url';
import FoeLightningSpirit from '../../assets/foe-lightning-spirit.webp?url';
import FoeLightningRodStatue from '../../assets/foe-lightning-rod-statue.webp?url';
import FoeStormFalcon from '../../assets/foe-storm-falcon.webp?url';
import FoeGaleTitan from '../../assets/foe-gale-titan.webp?url';
import FoeThunderDrummer from '../../assets/foe-thunder-drummer.webp?url';
import BossEyeOfStorm from '../../assets/boss-eye-of-storm.webp?url';
import FoeJudgementEye from '../../assets/foe-judgement-eye.webp?url';
import FoePrimeHound from '../../assets/foe-prime-hound.webp?url';
import FoeRuneStatue from '../../assets/foe-rune-statue.webp?url';
import FoeOathKnight from '../../assets/foe-oath-knight.webp?url';
import FoeStarPriest from '../../assets/foe-star-priest.webp?url';
import BossPrimeRuneLord from '../../assets/boss-prime-rune-lord.webp?url';
import BossAstelShadow from '../../assets/boss-astel-shadow.webp?url';
import BossChaosEcho from '../../assets/boss-chaos-echo.webp?url';
import FoeDesertBandit from '../../assets/foe-desert-bandit.webp?url';
import FoeDesertSandSpirit from '../../assets/foe-desert-sand-spirit.webp?url';
import FoeDesertMummy from '../../assets/foe-desert-mummy.webp?url';
import FoeDesertScorpion from '../../assets/foe-desert-scorpion.webp?url';
import FoeDesertScarab from '../../assets/foe-desert-scarab.webp?url';
import BossDuneLich from '../../assets/boss-dune-lich.webp?url';
import FoeFrostFox from '../../assets/foe-frost-fox.webp?url';
import FoeBlizzardWisp from '../../assets/foe-blizzard-wisp.webp?url';
import FoeSnowYeti from '../../assets/foe-snow-yeti.webp?url';
import FoeGlacierBat from '../../assets/foe-glacier-bat.webp?url';
import FoeIcicleGolem from '../../assets/foe-icicle-golem.webp?url';
import BossFrostGiant from '../../assets/boss-frost-giant.webp?url';
import FoeChainKnight from '../../assets/foe-chain-knight.webp?url';
import FoeBatSwarm from '../../assets/foe-bat-swarm.webp?url';
import FoeAbyssGargoyle from '../../assets/foe-abyss-gargoyle.webp?url';
import FoeShadowMage from '../../assets/foe-shadow-mage.webp?url';
import FoeAbyssLeech from '../../assets/foe-abyss-leech.webp?url';
import FoeGazeHorror from '../../assets/foe-gaze-horror.webp?url';
import BossAbyssLord from '../../assets/boss-abyss-lord.webp?url';
import FoeCanyonLizard from '../../assets/foe-canyon-lizard.webp?url';
import FoeStoneGolem from '../../assets/foe-stone-golem.webp?url';
import FoeRockHarpy from '../../assets/foe-rock-harpy.webp?url';
import FoeCanyonHawk from '../../assets/foe-canyon-hawk.webp?url';
import FoeCanyonIbex from '../../assets/foe-canyon-ibex.webp?url';
import FoeMagmaBeetle from '../../assets/foe-magma-beetle.webp?url';
import BossCanyonTitan from '../../assets/boss-canyon-titan.webp?url';
import FoeArmorWraith from '../../assets/foe-armor-wraith.webp?url';
import FoeGhostButler from '../../assets/foe-ghost-butler.webp?url';
import FoeRavenKnight from '../../assets/foe-raven-knight.webp?url';
import FoePhantomHound from '../../assets/foe-phantom-hound.webp?url';
import FoeCandleWisp from '../../assets/foe-candle-wisp.webp?url';
import FoeBrokenBell from '../../assets/foe-broken-bell.webp?url';
import FoeDuskIdol from '../../assets/foe-dusk-idol.webp?url';
import BossRuinsLord from '../../assets/boss-ruins-lord.webp?url';
import FoeZodiacLion from '../../assets/foe-zodiac-lion.webp?url';
import FoeStarWisp from '../../assets/foe-star-wisp.webp?url';
import FoeSkyGriffin from '../../assets/foe-sky-griffin.webp?url';
import FoeMeteorElemental from '../../assets/foe-meteor-elemental.webp?url';
import FoeSkyWhale from '../../assets/foe-sky-whale.webp?url';
import FoeCrystalWyvern from '../../assets/foe-crystal-wyvern.webp?url';
import FoeConstellationKeeper from '../../assets/foe-constellation-keeper.webp?url';
import FoeCrystalGolem from '../../assets/foe-crystal-golem.webp?url';
import BossStarWarden from '../../assets/boss-star-warden.webp?url';
import FoeMoonHound from '../../assets/foe-moon-hound.webp?url';
import FoeCitadelKnight from '../../assets/foe-citadel-knight.webp?url';
import FoeSilverStatue from '../../assets/foe-silver-statue.webp?url';
import FoeMoonWeaver from '../../assets/foe-moon-weaver.webp?url';
import BossLunarSovereign from '../../assets/boss-lunar-sovereign.webp?url';
import FoeCoralBeast from '../../assets/foe-coral-beast.webp?url';
import FoeStarJelly from '../../assets/foe-star-jelly.webp?url';
import FoeTrenchCrab from '../../assets/foe-trench-crab.webp?url';
import FoeStarShark from '../../assets/foe-star-shark.webp?url';
import FoeTrenchGuide from '../../assets/foe-trench-guide.webp?url';
import BossTrenchNahar from '../../assets/boss-trench-nahar.webp?url';
import FoeMeadowFox from '../../assets/foe-meadow-fox.webp?url';
import FoeFogOwl from '../../assets/foe-fog-owl.webp?url';
import FoeDuneJackal from '../../assets/foe-dune-jackal.webp?url';
import FoeSnowHare from '../../assets/foe-snow-hare.webp?url';
import FoeAbyssMoth from '../../assets/foe-abyss-moth.webp?url';
import FoeCanyonGoat from '../../assets/foe-canyon-goat.webp?url';
import FoeRuinsCat from '../../assets/foe-ruins-cat.webp?url';
import FoePlateauDeer from '../../assets/foe-plateau-deer.webp?url';
import FoeMoonMoth from '../../assets/foe-moon-moth.webp?url';
import FoeTrenchOctopus from '../../assets/foe-trench-octopus.webp?url';
import FoeForgeSalamander from '../../assets/foe-forge-salamander.webp?url';
import FoeStormRabbit from '../../assets/foe-storm-rabbit.webp?url';
import FoeTempleSerpent from '../../assets/foe-temple-serpent.webp?url';
import objCottage from '../../assets/obj-cottage.webp?url';
import objLighthouse from '../../assets/obj-lighthouse.webp?url';
import objWell from '../../assets/obj-well.webp?url';
import objSignpost from '../../assets/obj-signpost.webp?url';
import objPine from '../../assets/obj-pine.webp?url';
import objTree from '../../assets/obj-tree.webp?url';
import objBush from '../../assets/obj-bush.webp?url';
import objRock from '../../assets/obj-rock.webp?url';
import objFlowers from '../../assets/obj-flowers.webp?url';
import objMushroom from '../../assets/obj-mushroom.webp?url';
import objStump from '../../assets/obj-stump.webp?url';
import propChest from '../../assets/prop-chest.webp?url';
import propStatue from '../../assets/prop-statue.webp?url';
import propPortal from '../../assets/prop-portal.webp?url';
import bgCitadel from '../../assets/bg-citadel.webp?url';
import bgTrench from '../../assets/bg-trench.webp?url';
import bgForge from '../../assets/bg-forge.webp?url';
import bgStorm from '../../assets/bg-storm.webp?url';
import bgTemple from '../../assets/bg-temple.webp?url';
import foeForestWolf from '../../assets/foe-forest-wolf.webp?url';
import foeForestShroom from '../../assets/foe-forest-shroom.webp?url';
import bossForestEnt from '../../assets/boss-forest-ent.webp?url';
import foeForestPlant from '../../assets/foe-forest-plant.webp?url';
import objMoonCrystal from '../../assets/obj-moon-crystal.webp?url';
import objCoralPearl from '../../assets/obj-coral-pearl.webp?url';
import objAnvil from '../../assets/obj-anvil.webp?url';
import objStormRod from '../../assets/obj-storm-rod.webp?url';
import objTemplePillar from '../../assets/obj-temple-pillar.webp?url';
import propChestMoon from '../../assets/prop-chest-moon.webp?url';

// r98: assign title art immediately at module load (before Phaser preload)
// so the title picture does not appear late.
{
  const art: Record<string, string> = {
    titleBg: bgField, titleHero: heroKnight,
    titleLighthouse: objLighthouse, titleSomi: compSomi,
    titleLogo: titleLogoApproved,
    navHeroIcon: navCharacterApproved,
    idleRewardIcon: propChestMoon,
  };
  for (const [id, url] of Object.entries(art)) {
    const img = document.getElementById(id) as HTMLImageElement | null;
    if (img && !img.src) {
      img.decoding = 'async'; img.src = url;
      // Stage 3 P2: 타이틀 이미지는 CSS 가 opacity:0/visibility:hidden 으로 숨겨 두고,
      // load→decode() 완료 + complete·naturalWidth>0 을 확인한 뒤에만 .t-ready 로 공개한다
      // (디코드 전 깨진 로고·빈 이미지 박스가 약 0.1초 노출되던 문제).
      if (img.closest('#titleScreen')) {
        const reveal = () => { if (img.complete && img.naturalWidth > 0) img.classList.add('t-ready'); };
        img.addEventListener('load', () => { img.decode().then(reveal, reveal); }, { once: true });
        if (img.complete) img.decode().then(reveal, reveal);
      }
    }
  }
}


// Title loading state: start button shows real Phaser preload progress,
// enables only after create() finishes, and offers retry on load failure.
let titleLoadFailures = 0;
function titleStartBtn(): HTMLButtonElement | null {
  return document.getElementById('titleStart') as HTMLButtonElement | null;
}
function setTitleLoading(pct: number): void {
  const btn = titleStartBtn(); if (!btn || btn.dataset.ready) return;
  const v = Math.max(0, Math.min(100, Math.round(pct)));
  // Progress is informational only: the button stays tappable during
  // loading and a tap queues auto-entry the moment create() finishes
  // (pre-PR19 immediate-entry behaviour). No forced wait on the button.
  btn.disabled = false;
  btn.style.setProperty('--load-pct', `${v}%`);
  btn.textContent = btn.dataset.queued ? '준비되면 자동 시작' : `로딩 중… ${v}%`;
}
function setTitleReady(): void {
  const btn = titleStartBtn(); if (!btn) return;
  if (titleLoadFailures > 0) { setTitleError(); return; }
  btn.dataset.ready = '1';
  btn.disabled = false;
  btn.classList.remove('title-error');
  btn.style.setProperty('--load-pct', '100%');
  btn.textContent = '모험 시작';
  const err = document.getElementById('titleError');
  if (err) err.hidden = true;
  // Non-essential asset packs load sequentially only after this point,
  // so they never compete with title/essential bandwidth.
  const w = window as unknown as { __srTitleReady?: boolean };
  w.__srTitleReady = true;
  window.dispatchEvent(new Event('sr:title-ready'));
  if (btn.dataset.queued) { delete btn.dataset.queued; btn.click(); }
}
function setTitleError(): void {
  const btn = titleStartBtn(); if (!btn) return;
  btn.dataset.ready = 'error';
  btn.disabled = false;
  btn.classList.add('title-error');
  btn.textContent = '다시 시도';
  btn.onclick = () => location.reload();
  const err = document.getElementById('titleError');
  if (err) {
    err.hidden = false;
    err.textContent = `에셋 로딩에 실패했습니다 (${titleLoadFailures}개). 네트워크를 확인한 뒤 다시 시도해 주세요.`;
  }
}
// Candidate identity: when served from a pinned-commit URL (raw.githack
// .../<40-hex>/phase1/qa/integrated/execution.html) the runtime commit is
// that head SHA, so loader/runtime/head identity match exactly.
const RUNTIME_COMMIT = location.pathname.match(/\/([0-9a-f]{40})\//)?.[1] ?? __BUILD_COMMIT__;
{
  const ver = document.getElementById('titleVersion');
  if (ver) ver.textContent = __QA_BUILD__ ? `QA · ${currentPatchVersion()} · ${RUNTIME_COMMIT.slice(0,7)}` : currentPatchVersion();
  setTitleLoading(0);
}

const WORLD_W = 1560, WORLD_H = 16380; // Lv.200: 13 regions
const $ = (id: string) => document.getElementById(id)!;

export interface ItemInst { uid: string; defId: string; plus: number; optAtk: number; optDef: number; optHp: number; opts?: Record<string, number>; refineCount?: number; }
interface CompanionState { recruited: boolean; deployed: boolean; plus: number; hp: number; }
// QA-042 (ISS-01): an unclaimed offline-hunt settlement is snapshotted into
// the save so closing the dialog (X/Escape/nav), autosave refreshing
// lastSeen, or reloading can never erase the reward. Claiming clears the
// snapshot in the same save mutation that grants it (idempotent, once).
interface PendingOfflineHunt {
  token: number; elapsedMs: number; regionId: RegionId; regionName: string;
  levelBefore: number; itemIds: string[];
  reward: { minutes: number; huntedMinutes: number; kills: number; eliteKills: number;
    exp: number; gold: number; essence: number; itemDrops: number;
    potionDrops: number; potionsUsed: number; stoppedEarly: boolean;
    levelAfter: number; expAfter: number;
    potionsBought?: number; goldSpentOnPotions?: number; overflowGold?: number };
}
interface SaveState {
  v: number; level: number; exp: number; gold: number; essence: number; hp: number; mp: number;
  quest: QuestStage; hunt: number; x: number; y: number;
  classId: ClassId; advanced: Record<string, boolean>;
  skillLevels: Record<string, number>; equippedActive: string[]; equippedPassive: string[];
  items: ItemInst[]; equipped: Record<string, string | null>;
  consumables: Record<string, number>;
  companions: Record<string, CompanionState>;
  chestOpened: boolean; lighthouseLit: boolean; sound: boolean;
  quality: 'auto' | 'high' | 'low'; shakeFx: boolean; showFps: boolean;
  idleSince: number; lastSeen: number; autoHunt: boolean; autoBattle?: boolean;
  // Stage 12: battle / auto-hunt speed preference ×1/×1.5/×2 (legacy saves default ×1; old ×3 clamps to ×2).
  battleSpeed: BattleSpeed;
  pendingOfflineHunt?: PendingOfflineHunt | null;
  lastHuntRegion?: string;
  bossFails?: Record<string, { count: number; level: number }>;
  milestonesClaimed?: number[];
  spExchanged?: number;
  // Phase 3
  clearedBosses: Record<string, boolean>; visitedRegions: string[];
  counters: Record<string, number>; claimedQuests: string[]; codexClaimed: Record<string, boolean>; dailyDate: string;
  openedChests: string[]; foundEvents: string[]; dungeonClears: number;
  dungeonBestFloor: number; dungeonUnlockedDiff: number; endlessBest: number; companionMode: string;
  advanced2: Record<string, boolean>; specialization: SpecializationId | null;
  tower?: { week: string; highest: number; claimed: number[]; best: number };
  bossRush?: { week: string; cleared: boolean; bestMs: number; claimed: boolean };
  bounty?: { dailyKey: string; dailyDone: boolean; weeklyKey: string; weeklyDone: boolean };
  endlessMilestones?: number[]; raid?: { week: string; cleared: boolean };
  attendance?: AttendanceState;
  buildPreset: BuildPresetId | null;
  // Early story / 솜이 tutorial (SC-001~SC-004). Legacy saves without these
  // fields migrate to tutorialDone=true when they already carry progress.
  tutorialDone: boolean;
  tutorialStage: TutorialStage;
  tutorialRewardClaimed?: boolean;
  tutorialWeaponUid?: string | null;
  // Stage 14.5: cloud save — one-time account link prompt flag + play time shown in the sync summary.
  cloudLinkPrompted?: boolean;
  playSeconds?: number;
  // Phase 5 online
  onlineName: string; onlineFriendCode: string; serverUrl: string;
  revision: number; savedAt: number; writerId: string; epoch: number;
  // legacy v1 fields (migration only)
  bag?: string[]; weapon?: string | null; armor?: string | null;
}
let uidSeq = 0;
const makeItem = (defId: string, rng?: () => number): ItemInst => {
  const def = ITEMS[defId];
  const roll = rng ?? Math.random;
  const rare = def.grade !== '일반';
  return {
    uid: `it${Date.now().toString(36)}${(uidSeq++).toString(36)}${Math.floor(roll() * 1e6).toString(36)}`,
    defId, plus: 0,
    optAtk: roll() < 0.5 ? Math.floor(roll() * (rare ? 5 : 3)) : 0,
    optDef: roll() < 0.5 ? Math.floor(roll() * (rare ? 4 : 2)) : 0,
    optHp: roll() < 0.5 ? Math.floor(roll() * (rare ? 25 : 12)) : 0,
    ...((def.tier ?? 0) >= 1 ? { opts: rollItemOptions(def.tier ?? 0, roll), refineCount: 0 } : {}),
  };
};
const freshSave = (): SaveState => ({
  v: 5, level: 1, exp: 0, gold: 30, essence: 10, hp: 120, mp: 40,
  quest: 'talk', hunt: 0, x: 430, y: 1010,
  classId: 'swordsman', advanced: {},
  skillLevels: { whirl: 1, heavy: 1, heal: 1 },
  equippedActive: ['whirl', 'heavy', 'heal'], equippedPassive: [],
  items: [], equipped: { weapon: null, helmet: null, armor: null, boots: null, ring: null, necklace: null },
  consumables: { hpPotion: 3 },
  companions: {
    ria: { recruited: false, deployed: false, plus: 0, hp: 9999 },
    kai: { recruited: false, deployed: false, plus: 0, hp: 9999 },
    somi: { recruited: false, deployed: false, plus: 0, hp: 9999 },
  },
  chestOpened: false, lighthouseLit: false, sound: true, quality: 'auto', shakeFx: true, showFps: false,
  idleSince: Date.now(), lastSeen: Date.now(), autoHunt: false, autoBattle: true, battleSpeed: 1, pendingOfflineHunt: null,
  clearedBosses: {}, visitedRegions: ['meadow'], counters: {}, claimedQuests: [], codexClaimed: {},
  dailyDate: dailyKey(), openedChests: [], foundEvents: [], dungeonClears: 0,
  dungeonBestFloor: 0, dungeonUnlockedDiff: 0, endlessBest: 0, companionMode: 'balanced',
  advanced2: {}, specialization: null, buildPreset: null,
  tower: { week: '', highest: 0, claimed: [], best: 0 },
  bossRush: { week: '', cleared: false, bestMs: 0, claimed: false },
  bounty: { dailyKey: '', dailyDone: false, weeklyKey: '', weeklyDone: false },
  endlessMilestones: [], raid: { week: '', cleared: false },
  attendance: { day: 0, lastClaimDate: '', cycle: 1 },
  tutorialDone: false, tutorialStage: 'sc001', tutorialRewardClaimed: false, tutorialWeaponUid: null,
  cloudLinkPrompted: false, playSeconds: 0,
  onlineName: '', onlineFriendCode: '', serverUrl: '',
  revision: 0, savedAt: 0, writerId: '', epoch: 0,
});
function migrateSave(raw: Partial<SaveState>): SaveState {
  const base = freshSave();
  const s: SaveState = { ...base, ...raw, v: 5 } as SaveState;
  s.gold = Math.floor(s.gold ?? 0); s.essence = Math.floor(s.essence ?? 0); s.exp = Math.floor(s.exp ?? 0);
  s.quality = raw.quality ?? 'auto'; s.shakeFx = raw.shakeFx ?? true; s.showFps = raw.showFps ?? false;
  s.advanced = raw.advanced ?? {}; s.skillLevels = raw.skillLevels ?? base.skillLevels;
  s.equippedActive = raw.equippedActive ?? base.equippedActive;
  s.equippedPassive = raw.equippedPassive ?? [];
  s.companions = { ...base.companions, ...(raw.companions ?? {}) };
  s.equipped = { ...base.equipped, ...(raw.equipped ?? {}) };
  s.consumables = { ...(raw.consumables ?? { hpPotion: 3 }) };
  for (const k of Object.keys(s.consumables)) s.consumables[k] = Math.max(0, Math.floor(s.consumables[k] ?? 0));
  if (!raw.items) {
    // v1 -> v2: bag ids become instances, weapon/armor become equipped instances
    s.items = [];
    for (const id of raw.bag ?? []) if (ITEMS[id]) s.items.push(makeItem(id));
    const equipLegacy = (id: string | null | undefined) => {
      if (!id || !ITEMS[id]) return;
      let inst = s.items.find(i => i.defId === id);
      if (!inst) { inst = makeItem(id); s.items.push(inst); }
      s.equipped[ITEMS[id].slot] = inst.uid;
    };
    equipLegacy(raw.weapon); equipLegacy(raw.armor);
  }
  s.clearedBosses = raw.clearedBosses ?? {};
  if (raw.quest === 'done' || raw.lighthouseLit) s.lighthouseLit = true;
  s.visitedRegions = raw.visitedRegions?.length ? raw.visitedRegions : ['meadow'];
  s.counters = raw.counters ?? {}; s.claimedQuests = raw.claimedQuests ?? [];
  // Stage 14 (도감 1B): 레거시 세이브는 {} 기본값. 구 스펙의 claimedCodex 배열도 있으면 흡수한다.
  s.codexClaimed = normalizeCodexClaimed(raw.codexClaimed ?? (raw as { claimedCodex?: unknown }).claimedCodex);
  s.openedChests = raw.openedChests ?? (raw.chestOpened ? ['meadow'] : []);
  s.foundEvents = raw.foundEvents ?? []; s.dungeonClears = raw.dungeonClears ?? 0;
  s.dungeonBestFloor = raw.dungeonBestFloor ?? 0; s.dungeonUnlockedDiff = raw.dungeonUnlockedDiff ?? 0;
  s.endlessBest = raw.endlessBest ?? 0; s.companionMode = raw.companionMode ?? 'balanced';
  s.advanced2 = raw.advanced2 ?? {}; s.specialization = raw.specialization ?? null;
  s.buildPreset = raw.buildPreset ?? null;
  // Lv.200 endgame fields: optional, defaults preserve Lv.100 saves as-is.
  s.tower = raw.tower ?? { week: '', highest: 0, claimed: [], best: 0 };
  s.bossRush = raw.bossRush ?? { week: '', cleared: false, bestMs: 0, claimed: false };
  s.bounty = raw.bounty ?? { dailyKey: '', dailyDone: false, weeklyKey: '', weeklyDone: false };
  s.endlessMilestones = Array.isArray(raw.endlessMilestones) ? raw.endlessMilestones : [];
  s.raid = raw.raid ?? { week: '', cleared: false };
  s.attendance = normalizeAttendance(raw.attendance);
  // Early story tutorial: brand-new saves start SC-001; existing saves that
  // carry progress (level/quest/hunt/kills) default to tutorialDone=true so
  // they are never interrupted by the tutorial cutscenes.
  const tut = resolveTutorialState({
    tutorialDone: raw.tutorialDone, tutorialStage: raw.tutorialStage,
    level: raw.level, quest: raw.quest, hunt: raw.hunt, counters: raw.counters,
  });
  s.tutorialDone = tut.tutorialDone; s.tutorialStage = tut.tutorialStage;
  s.tutorialRewardClaimed = typeof raw.tutorialRewardClaimed === 'boolean' ? raw.tutorialRewardClaimed : tut.tutorialDone;
  s.tutorialWeaponUid = typeof raw.tutorialWeaponUid === 'string' ? raw.tutorialWeaponUid : null;
  // Stage 14.5: cloud save link prompt flag + play time (legacy saves default to 0).
  s.cloudLinkPrompted = raw.cloudLinkPrompted === true;
  s.playSeconds = Math.max(0, Math.floor(typeof raw.playSeconds === 'number' && Number.isFinite(raw.playSeconds) ? raw.playSeconds : 0));
  // Balance 20261228 optional fields: old saves default without loss.
  s.lastHuntRegion = raw.lastHuntRegion ?? s.visitedRegions[s.visitedRegions.length - 1] ?? 'meadow';
  s.bossFails = raw.bossFails ?? {};
  s.milestonesClaimed = Array.isArray(raw.milestonesClaimed) ? raw.milestonesClaimed : [];
  s.spExchanged = Math.max(0, Math.floor(raw.spExchanged ?? 0));
  s.autoBattle = raw.autoBattle ?? true;
  s.battleSpeed = normalizeBattleSpeed(raw.battleSpeed);
  s.level = Math.min(MAX_LEVEL, Math.max(1, Math.floor(s.level || 1)));
  { const lv = gainExp(s.level, 0, s.exp); s.level = lv.level; s.exp = lv.exp; s.gold += lv.overflowGold; }
  // 솜이 story join (SC-002~): legacy saves past/completed the tutorial already
  // had "솜이가 파티에 합류했다" but never got her — grant owned for free (no gold),
  // deploy only when a party slot is free (never bench anyone / never reset owned).
  if (tutorialSomiJoined(s.tutorialDone, s.tutorialStage)) {
    const joined = joinSomiOnTutorial(s.companions);
    if (joined.newlyRecruited) {
      const def = COMPANIONS.find(c => c.id === 'somi')!;
      const st = s.companions.somi;
      st.hp = companionStats(s.level, def.hpMult, def.atkMult, def.defMult, def.spd, st.plus ?? 0).maxHp;
    }
  }
  s.dailyDate = raw.dailyDate ?? dailyKey();
  if (isNewDaily(s.dailyDate)) {
    s.dailyDate = dailyKey();
    s.counters.dailyKills = 0; s.counters.dailyGathered = 0; s.counters.dailyDungeon = 0;
    s.claimedQuests = s.claimedQuests.filter(id => !id.startsWith('daily_'));
  }
  s.counters.regionsVisited = s.visitedRegions.length;
  s.counters.chestsOpened = s.openedChests.length;
  s.counters.eventsFound = s.foundEvents.length;
  s.counters.dungeonClears = s.dungeonClears;
  // QA-042: keep a valid unclaimed offline settlement across save versions;
  // drop malformed snapshots instead of breaking the load.
  const po = raw.pendingOfflineHunt;
  s.pendingOfflineHunt = (po && Number.isFinite(po.token) && po.reward
    && Number.isFinite(po.reward.gold) && Array.isArray(po.itemIds))
    ? { ...po, itemIds: po.itemIds.filter(id => ITEMS[id]) } : null;
  s.idleSince = raw.idleSince ?? Date.now();
  s.onlineName = raw.onlineName ?? ''; s.onlineFriendCode = raw.onlineFriendCode ?? '';
  s.serverUrl = raw.serverUrl ?? '';
  s.revision = raw.revision ?? 0; s.savedAt = raw.savedAt ?? 0; s.writerId = raw.writerId ?? ''; s.epoch = raw.epoch ?? 0;
  delete s.bag; delete s.weapon; delete s.armor;
  return s;
}

// ---------- persistence: revision-coordinated IndexedDB + LocalStorage ----------
// QA-001: saves carry revision/savedAt/writerId. Load picks the newest of the
// two stores; a stale tab detects a newer revision before writing and adopts
// it instead of overwriting (no rollback). IDB writes are transaction-tracked.
const IS_QA = __QA_BUILD__ || /(^|\/)qa(\/|$)/.test(location.pathname);
(window as unknown as { __SR_BUILD__?: unknown }).__SR_BUILD__ =
  { commit: RUNTIME_COMMIT, qa: IS_QA, patch: currentPatchVersion() };
const LS_KEY = IS_QA ? 'sword-rune-qa-save-v1' : 'sword-rune-save-v1';
const TAB_ID = `tab-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
let lastIdbWrite: Promise<boolean> = Promise.resolve(true);
function idbOpen(): Promise<IDBDatabase | null> {
  return new Promise(resolve => {
    try {
      const req = indexedDB.open(IS_QA ? 'sword-rune-qa' : 'sword-rune', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      setTimeout(() => resolve(null), 1500);
    } catch { resolve(null); }
  });
}
function idbWrite(s: SaveState): Promise<boolean> {
  const prev = lastIdbWrite;
  lastIdbWrite = (async () => { await prev.catch(() => false);
    const db = await idbOpen();
    if (!db) return false;
    return new Promise<boolean>(resolve => {
      try {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(JSON.stringify(s), 'save');
        tx.oncomplete = () => resolve(true);   // transaction completion verified
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch { resolve(false); }
    });
  })();
  return lastIdbWrite;
}
async function idbReadRaw(): Promise<string | null> {
  const db = await idbOpen();
  if (!db) return null;
  return new Promise(resolve => {
    try {
      const get = db.transaction('kv').objectStore('kv').get('save');
      get.onsuccess = () => resolve((get.result as string) ?? null);
      get.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}
async function idbClearSave(): Promise<boolean> {
  const db = await idbOpen();
  if (!db) return false;
  const deleted = await new Promise<boolean>(resolve => {
    try {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').delete('save');
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch { resolve(false); }
  });
  if (!deleted) return false;
  return (await idbReadRaw()) === null; // verify deletion actually landed
}
function lsReadSave(): SaveState | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? migrateSave(JSON.parse(raw)) : null;
  } catch { return null; }
}
async function loadSave(): Promise<SaveState> {
  const fromLs = lsReadSave();
  let fromIdb: SaveState | null = null;
  try {
    const raw = await idbReadRaw();
    if (raw) fromIdb = migrateSave(JSON.parse(raw));
  } catch { /* LS copy still applies */ }
  return pickNewestSave(fromIdb, fromLs) ?? freshSave();
}

// ---------- audio: Stage 9.5 (ART-002) single AudioManager (approved BGM/SFX files) ----------
// No synthesized BGM timer remains; all BGM/SFX go through this one manager.
const audio = new AudioManager({
  baseUrl: typeof document !== 'undefined' ? new URL('./audio/', document.baseURI).href : './audio/',
  // Stage 16: ?v=<build id> on every BGM/SFX URL so a new deploy never reuses old cached audio.
  version: BUILD_ID,
});

interface Obstacle { x: number; y: number; r: number; }
interface Poi {
  kind: 'monster' | 'boss' | 'npc' | 'chest' | 'statue' | 'lighthouse' | 'portal' | 'event' | 'gather' | 'dungeon';
  id?: string; regionId?: RegionId; elite?: boolean; npcName?: string; affixes?: AffixId[];
  x: number; y: number; monsterId?: string; count?: number;
  sprite: Phaser.GameObjects.Sprite; label: NamePlate | Phaser.GameObjects.Text;
  shadow?: Phaser.GameObjects.Ellipse;
  alive: boolean; respawnAt: number; cooldownUntil: number; labelBaseY?: number;
}
interface Ally {
  id: string; name: string; role: string; hp: number; maxHp: number; atk: number; def: number;
  spd: number; gauge: number; acts: number; dead: boolean;
  sprite: Phaser.GameObjects.Sprite; bar: Phaser.GameObjects.Graphics;
  nameText: NamePlate; homeX: number; homeY: number;
  baseX?: number; baseY?: number;
  shadow: Phaser.GameObjects.Ellipse;
}
interface Foe {
  def: MonsterDef; hp: number; maxHp: number; gauge: number; acts: number;
  shield?: number; affixes?: AffixId[]; dmgTakenMult?: number; phaseIdx?: number;
  phaseAtkMult?: number; phaseSpdMult?: number; summoned?: boolean; firstStruck?: boolean;
  sprite: Phaser.GameObjects.Sprite; bar: Phaser.GameObjects.Graphics;
  name: NamePlate; homeX: number; homeY: number; dead: boolean; labelDy?: number; labelLx?: number;
  baseX?: number; baseY?: number;
  shadow?: Phaser.GameObjects.Ellipse;
}


type AnimState = 'idle' | 'walk' | 'run' | 'attack' | 'cast' | 'skill' | 'hit' | 'dodge' | 'victory' | 'defeat';
interface AnimFrame { dx?: number; dy?: number; rot?: number; sx?: number; sy?: number; skew?: number; alpha?: number; }
const ANIM_FRAMES: Record<AnimState, AnimFrame[]> = {
  idle: [{}, { dy: -0.012, sy: 1.012 }, { dy: -0.02, sy: 1.02 }, { dy: -0.012, sy: 1.012 }],
  walk: [
    { rot: -0.05, sy: 0.985 }, { dy: -0.05, rot: 0.02 }, { dy: -0.015, rot: 0.055, sy: 1.01 },
    { rot: 0.05, sy: 0.985 }, { dy: -0.05, rot: -0.02 }, { dy: -0.015, rot: -0.055, sy: 1.01 },
  ],
  run: [
    { rot: 0.1, sy: 0.96, sx: 1.04 }, { dy: -0.09, rot: 0.16 }, { dy: -0.03, rot: 0.12, sy: 1.03 },
    { rot: 0.1, sy: 0.96, sx: 1.04 }, { dy: -0.09, rot: 0.16 }, { dy: -0.03, rot: 0.12, sy: 1.03 },
  ],
  attack: [
    { dx: -0.05, rot: -0.16, sy: 0.97 }, { dx: 0.07, rot: 0.1, skew: -0.22, sx: 1.1 },
    { dx: 0.13, rot: 0.24, skew: -0.3, sx: 1.14, sy: 0.98 }, { dx: 0.03, rot: 0.05 },
  ],
  cast: [
    { dy: 0.01, sy: 0.97 }, { dy: -0.05, rot: -0.06, sy: 1.04 },
    { dy: -0.09, rot: 0.06, sy: 1.07, sx: 1.03 }, { dy: -0.03, sy: 1.02 },
  ],
  skill: [
    { dy: 0.02, sy: 0.93, sx: 1.06 }, { dy: -0.1, rot: -0.28, sy: 1.06 },
    { dy: -0.14, rot: 0.3, skew: -0.25, sx: 1.12 }, { dy: -0.06, rot: 0.14, skew: -0.12 },
    { dy: -0.01, rot: 0.03 },
  ],
  hit: [
    { dx: -0.09, rot: -0.14, skew: 0.28, sy: 0.95 }, { dx: -0.05, rot: -0.07, skew: 0.14 },
    { dx: -0.01, rot: -0.02 },
  ],
  dodge: [
    { dx: -0.1, rot: -0.18, alpha: 0.75 }, { dx: -0.2, dy: -0.05, rot: -0.24, alpha: 0.5 },
    { dx: -0.14, dy: -0.02, rot: -0.12, alpha: 0.8 }, { dx: -0.03, alpha: 1 },
  ],
  victory: [
    { dy: 0.01, sy: 0.95 }, { dy: -0.2, rot: -0.08, sy: 1.05 },
    { dy: -0.24, rot: 0.08, sy: 1.05 }, { dy: -0.02, sy: 1.01 },
  ],
  defeat: [
    { rot: 0.35, dy: 0.01, alpha: 0.95 }, { rot: 0.85, dy: 0.05, alpha: 0.85 },
    { rot: 1.35, dy: 0.1, alpha: 0.7 },
  ],
};
const ANIM_RATE: Record<AnimState, number> = {
  idle: 6, walk: 10, run: 14, attack: 12, cast: 10, skill: 12, hit: 12, dodge: 14, victory: 8, defeat: 6,
};
const CHAR_KEYS = new Set(['foe-slime','foe-shroom','foe-wolf','foe-goblin','foe-plant','foe-skeleton','boss-ent','boss-golem','boss-abyss','boss-ice-golem','boss-sand-lich', 'hero-knight', 'hero-mage', 'hero-guardian', 'hero-archer', 'hero-knight-adv1', 'hero-knight-adv2', 'hero-mage-adv1', 'hero-mage-adv2', 'hero-guardian-adv1', 'hero-guardian-adv2', 'hero-archer-adv1', 'hero-archer-adv2', 'hero-knight-m', 'hero-mage-m', 'hero-guardian-m', 'hero-archer-m', 'comp-ria', 'comp-kai',
  'npc-girl', 'comp-somi', 'npc-noa', 'npc-sera', 'npc-rumi', 'npc-eve', 'npc-ren', 'npc-sein', 'npc-luna', 'npc-citadel', 'npc-trench', 'npc-forge', 'npc-storm', 'npc-temple', 'foe-slime-b', 'foe-shroom-b', 'foe-wolf-b', 'foe-goblin-b', 'foe-plant-b', 'foe-skeleton-b',
  'boss-ent-b', 'boss-golem-b', 'boss-lich', 'boss-abyss-b', 'boss-ice-golem-b', 'boss-sand-lich-b', 'foe-ember-spirit', 'foe-spark-imp', 'foe-molten-golem', 'foe-anvil-guardian', 'foe-forge-foreman', 'boss-forge-colossus', 'foe-lightning-spirit', 'foe-lightning-rod-statue', 'foe-storm-falcon', 'foe-gale-titan', 'foe-thunder-drummer', 'boss-eye-of-storm', 'foe-judgement-eye', 'foe-prime-hound', 'foe-rune-statue', 'foe-oath-knight', 'foe-star-priest', 'boss-prime-rune-lord', 'boss-astel-shadow', 'boss-chaos-echo', 'foe-desert-bandit', 'foe-desert-sand-spirit', 'foe-desert-mummy', 'foe-desert-scorpion', 'foe-desert-scarab', 'boss-dune-lich', 'foe-frost-fox', 'foe-blizzard-wisp', 'foe-snow-yeti', 'foe-glacier-bat', 'foe-icicle-golem', 'boss-frost-giant', 'foe-chain-knight', 'foe-bat-swarm', 'foe-abyss-gargoyle', 'foe-shadow-mage', 'foe-abyss-leech', 'foe-gaze-horror', 'boss-abyss-lord', 'foe-canyon-lizard', 'foe-stone-golem', 'foe-rock-harpy', 'foe-canyon-hawk', 'foe-canyon-ibex', 'foe-magma-beetle', 'boss-canyon-titan', 'foe-armor-wraith', 'foe-ghost-butler', 'foe-raven-knight', 'foe-phantom-hound', 'foe-candle-wisp', 'foe-broken-bell', 'foe-dusk-idol', 'boss-ruins-lord', 'foe-zodiac-lion', 'foe-star-wisp', 'foe-sky-griffin', 'foe-meteor-elemental', 'foe-sky-whale', 'foe-crystal-wyvern', 'foe-constellation-keeper', 'foe-crystal-golem', 'foe-moon-hound', 'foe-citadel-knight', 'foe-silver-statue', 'foe-moon-weaver', 'boss-lunar-sovereign', 'foe-coral-beast', 'foe-star-jelly', 'foe-trench-crab', 'foe-star-shark', 'foe-trench-guide', 'boss-trench-nahar', 'boss-star-warden', 'foe-meadow-fox', 'foe-fog-owl', 'foe-dune-jackal', 'foe-snow-hare', 'foe-abyss-moth', 'foe-canyon-goat', 'foe-ruins-cat', 'foe-plateau-deer', 'foe-moon-moth', 'foe-trench-octopus', 'foe-forge-salamander', 'foe-storm-rabbit', 'foe-temple-serpent']);

// Monster roster Batch3/4 fallback (spec appendix A): missing new texture
// falls back to the legacy -b sprite so the screen never breaks.
const SPRITE_FALLBACK: Record<string, string> = { 'foe-moon-hound': 'foe-wolf-b', 'foe-citadel-knight': 'foe-skeleton-b', 'foe-silver-statue': 'boss-golem-b', 'foe-moon-weaver': 'foe-plant-b', 'boss-lunar-sovereign': 'boss-lich', 'foe-coral-beast': 'foe-plant-b', 'foe-star-jelly': 'foe-slime-b', 'foe-trench-crab': 'foe-goblin-b', 'foe-star-shark': 'foe-wolf-b', 'foe-trench-guide': 'foe-skeleton-b', 'boss-trench-nahar': 'boss-abyss-b', 'foe-desert-bandit': 'foe-goblin-b', 'foe-desert-sand-spirit': 'foe-shroom-b', 'foe-desert-mummy': 'foe-skeleton-b', 'foe-desert-scorpion': 'foe-wolf-b', 'foe-desert-scarab': 'foe-plant-b', 'boss-dune-lich': 'boss-sand-lich-b', 'foe-frost-fox': 'foe-wolf-b', 'foe-blizzard-wisp': 'foe-goblin-b', 'foe-snow-yeti': 'foe-skeleton-b', 'foe-glacier-bat': 'foe-shroom-b', 'foe-icicle-golem': 'foe-plant-b', 'boss-frost-giant': 'boss-ice-golem-b', 'foe-chain-knight': 'foe-skeleton-b', 'foe-bat-swarm': 'foe-shroom-b', 'foe-abyss-gargoyle': 'foe-goblin-b', 'foe-shadow-mage': 'foe-wolf-b', 'foe-abyss-leech': 'foe-slime-b', 'foe-gaze-horror': 'foe-plant-b', 'boss-abyss-lord': 'boss-abyss-b', 'foe-canyon-lizard': 'foe-goblin-b', 'foe-stone-golem': 'foe-shroom-b', 'foe-rock-harpy': 'foe-skeleton-b', 'foe-canyon-hawk': 'foe-wolf-b', 'foe-canyon-ibex': 'foe-slime-b', 'foe-magma-beetle': 'foe-plant-b', 'boss-canyon-titan': 'boss-golem-b', 'foe-armor-wraith': 'foe-skeleton-b', 'foe-ghost-butler': 'foe-shroom-b', 'foe-raven-knight': 'foe-goblin-b', 'foe-phantom-hound': 'foe-wolf-b', 'foe-candle-wisp': 'foe-slime-b', 'foe-broken-bell': 'foe-plant-b', 'foe-dusk-idol': 'boss-ent-b', 'boss-ruins-lord': 'boss-lich', 'foe-zodiac-lion': 'foe-skeleton-b', 'foe-star-wisp': 'foe-shroom-b', 'foe-sky-griffin': 'foe-goblin-b', 'foe-meteor-elemental': 'foe-wolf-b', 'foe-sky-whale': 'foe-slime-b', 'foe-crystal-wyvern': 'foe-plant-b', 'foe-constellation-keeper': 'boss-ent-b', 'foe-crystal-golem': 'boss-golem-b', 'boss-star-warden': 'boss-abyss-b', 'foe-meadow-fox': 'foe-wolf-b', 'foe-fog-owl': 'foe-wolf-b', 'foe-dune-jackal': 'foe-wolf-b', 'foe-snow-hare': 'foe-wolf-b', 'foe-abyss-moth': 'foe-wolf-b', 'foe-canyon-goat': 'foe-wolf-b', 'foe-ruins-cat': 'foe-wolf-b', 'foe-plateau-deer': 'foe-wolf-b', 'foe-moon-moth': 'foe-wolf-b', 'foe-trench-octopus': 'foe-wolf-b', 'foe-forge-salamander': 'foe-wolf-b', 'foe-storm-rabbit': 'foe-wolf-b', 'foe-temple-serpent': 'foe-wolf-b' };

// 2단계(승인 468b2222) 이름표·HP 바 기준 — preview.html .actor .name / .hp 와 동일 값:
// .name 11px/800 #fff8ed, bg rgba(36,49,68,.851), padding 2px 6px, border 1px rgba(183,162,117,.396), radius 4px, nowrap
// .hp 58×5(적 94×5), bg #3b4a38, fill #39d28c(적 #f0715a), radius 3px, 이름표 아래 gap 2px
const PLATE = {
  font: '"Pretendard Variable", Pretendard, "Malgun Gothic", sans-serif',
  padX: 6, padY: 2, radius: 4, border: 1,
  fill: 0x243144, fillAlpha: 0.851, line: 0xb7a275, lineAlpha: 0.396,
  hpH: 5, hpRadius: 3, hpBg: 0x3b4a38, hpHero: 0x39d28c, hpFoe: 0xf0715a,
  hpW: 58, hpFoeW: 94, gap: 2,
};
class NamePlate extends Phaser.GameObjects.Container {
  readonly isNamePlate = true; // 빌드 minify 후에도 QA/레이아웃에서 종류 판별용
  private labelText: Phaser.GameObjects.Text;
  private plateBg: Phaser.GameObjects.Graphics;
  private plateK = 0;
  constructor(scene: Phaser.Scene, x: number, y: number, text: string) {
    super(scene, x, y);
    this.plateBg = new Phaser.GameObjects.Graphics(scene);
    this.labelText = new Phaser.GameObjects.Text(scene, 0, 0, text, {
      fontFamily: PLATE.font, fontSize: '11px', fontStyle: '800', color: '#fff8ed',
    });
    this.labelText.setOrigin(0.5, 0);
    this.add([this.plateBg, this.labelText]);
    if (scene.children) scene.add.existing(this);
    this.relayout();
  }
  get text(): string { return this.labelText.text; }
  setText(t: string): this {
    if (this.labelText.text !== t) { this.labelText.setText(t); this.relayout(); }
    return this;
  }
  // 게임 캔버스는 논리 390px 폭을 FIT 스케일로 그린다 — 승인 시안의 CSS px 값(11px 폰트, 15.4px 줄높이,
  // padding 2/6, border 1, radius 4)을 논리 단위로 환산(k = 논리px / CSS px)해 화면에서 1:1 크기로 보이게 한다.
  private cssK(): number {
    const sc = this.scene;
    const canvas = sc?.game?.canvas as HTMLCanvasElement | undefined;
    const cw = canvas?.clientWidth || 0;
    if (sc && cw > 0 && sc.scale.width > 0) return sc.scale.width / cw;
    const ds = sc?.scale?.displayScale?.x;
    return ds && ds > 0 ? 1 / ds : 1;
  }
  relayout(): void {
    const k = this.cssK();
    if (Math.abs(this.plateK - k) > 0.001) {
      this.plateK = k;
      this.labelText.setFontSize(Math.round(11 * k * 100) / 100);
    }
    const tw = Math.ceil(this.labelText.width), th = Math.ceil(this.labelText.height);
    const padX = PLATE.padX * k, padY = PLATE.padY * k, bd = PLATE.border * k, radius = PLATE.radius * k;
    const lineH = Math.max(th, 15.4 * k); // 승인 .name line-height(1.4 × 11px) = 15.4 CSS px
    const w = tw + (padX + bd) * 2;
    const h = lineH + (padY + bd) * 2;
    const g = this.plateBg;
    g.clear();
    g.fillStyle(PLATE.fill, PLATE.fillAlpha);
    g.fillRoundedRect(-w / 2, 0, w, h, radius);
    g.lineStyle(bd, PLATE.line, PLATE.lineAlpha);
    g.strokeRoundedRect(-w / 2 + bd / 2, bd / 2, w - bd, h - bd, radius);
    this.labelText.setPosition(0, (h - th) / 2);
    this.setSize(w, h);
  }
}
class GameScene extends Phaser.Scene {
  save!: SaveState;
  hero!: Phaser.GameObjects.Container;
  heroSprite!: Phaser.GameObjects.Sprite;
  pet!: Phaser.GameObjects.Sprite;
  followers: Array<{ id: string; img: Phaser.GameObjects.Sprite }> = [];
  fog!: Phaser.GameObjects.RenderTexture;
  obstacles: Obstacle[] = [];
  pois: Poi[] = [];
  moveTarget: { x: number; y: number } | null = null;
  pathPts: Array<{ x: number; y: number }> = []; pathKey = '';
  keys!: Record<string, Phaser.Input.Keyboard.Key>;
  facing = 1;
  walkPhase = 0;
  explored = new Set<string>();
  nearPoi: Poi | null = null;
  dialogueOpen = false;
  dialogueSuspended = false;
  dlgShow: (() => void) | null = null;
  dlgShown = false;
  // battle
  inBattle = false;
  battleIsBoss = false;
  // Auto-hunt/continuous battles: keep the battle BGM during a short exit grace
  // so back-to-back fights do not restart the same track.
  battleBgmHold: { scene: 'battle' | 'boss'; until: number } | null = null;
  battleId = 0;
  foes: Foe[] = [];
  allies: Ally[] = [];
  heroShield = 0;
  partyAtkBuff = 0;
  heroGauge = 0;
  heroStatsCache!: Stats;
  cooldowns: Record<string, number> = {};
  queuedSkill: string | null = null;
  autoBattle = true;
  heroBar: Phaser.GameObjects.Graphics | null = null;
  heroName: NamePlate | null = null;
  fieldUiTimer = 0;
  fadedDecor: Phaser.GameObjects.Image[] = [];
  // Stage 12: saved preference ×1/×1.5/×2; tutorial cutscenes keep ×1 pacing
  // without overwriting the saved preference. `battleSpeed` is the in-battle
  // pacing scale (1 outside battle or during the tutorial).
  savedBattleSpeed(): BattleSpeed { return normalizeBattleSpeed(this.save?.battleSpeed); }
  effectiveBattleSpeed(): BattleSpeed { return this.tutActive() ? 1 : this.savedBattleSpeed(); }
  get battleSpeed(): BattleSpeed { return this.inBattle ? this.effectiveBattleSpeed() : 1; }
  set battleSpeed(v: BattleSpeed) { this.save.battleSpeed = normalizeBattleSpeed(v); this.syncBattleSpeedHud(); this.applyBattlePacing(); }
  applyBattlePacing(): void {
    if (this.hitStopTimer !== null) return; // hitStop restores the current scale itself
    const s = this.inBattle ? battleSpeedFactor(this.effectiveBattleSpeed()) : 1;
    this.tweens.timeScale = s; this.time.timeScale = s; this.anims.globalTimeScale = s;
  }
  syncBattleSpeedHud(): void {
    const b = document.getElementById('battleSpeedBtn');
    if (!b) return;
    const shown = this.effectiveBattleSpeed();
    const tut = this.tutActive();
    b.setAttribute('data-speed', String(shown));
    b.setAttribute('aria-label', `전투 배속 ×${shown}${tut ? ' (튜토리얼 중 기본 속도)' : ''}`);
    const st = b.querySelector('.hud-speed-state');
    if (st) st.textContent = `×${shown}`;
  }
  cycleBattleSpeed(): void {
    const next = nextBattleSpeed(this.savedBattleSpeed());
    this.save.battleSpeed = next;
    this.persist();
    this.syncBattleSpeedHud();
    this.applyBattlePacing();
    this.toast(`전투 배속 ×${next}`);
  }
  battlePoi: Poi | null = null;
  dungeonWave = -1; dungeonDiff = 0; dungeonEndless = false;
  battleCtx: { kind: BattleCtxKind;
    floor?: number; monsterId?: string; affixes?: AffixId[]; count?: number;
    rushIdx?: number; startedAt?: number; label?: string } = { kind: 'field' };
  // 2027-01-02: 실제로 진행 중인 전투의 모드(전환 토스트·배지 정리용). endBattleCleanup 에서 field 로 복귀.
  battleKindShown: BattleCtxKind = 'field';
  heroDotStacks = 0; heroDefBreak = 0; heroDefBreakTurns = 0; cleanseCdUntil = 0; focusFoe = 0; resetting = false; questMove = false; interactWait = false; petDir = 1; huntSession = { kills: 0, gold: 0, exp: 0 };
  acting = false;
  // QA_FIELD_BATTLE_RENDERING_20261228: active damage-number boxes (R05)
  // and queued toast messages (R09) so neither stacks on itself.
  damageBoxes: Array<{ x: number; y: number; w: number; h: number; until: number }> = [];
  toastQueue: string[] = [];
  rng = makeRng(Date.now() % 100000);
  saveTimer = 0;
  minimapTimer = 0;
  // Phase 4: animation / vfx / performance
  animReady = new Set<string>();
  // Stage 21 batch2: tracked battle FX (cleared with 0 leaks on battle end),
  // advancement art load guards and last-played VFX/Boss-pattern markers (QA).
  fxObjects = new Set<Phaser.GameObjects.GameObject>();
  heroArtRequested = new Set<string>();
  heroArtFailed = new Set<string>();
  lastSkillVfx: { id: string; kind: string; shape: string; color: number; at: number } | null = null;
  lastBossPattern: { id: string; kind: string; shape: string; at: number } | null = null;
  charFrac = new Map<string, number>();
  decor: Phaser.GameObjects.Image[] = [];
  butterflies: Phaser.GameObjects.Arc[] = [];
  effectiveQuality: 'high' | 'low' = 'high';
  fpsTimer = 0; fpsLowTime = 0; battleUiTimer = 0; cullTimer = 0; dustTimer = 0;
  lastFogX = -999; lastFogY = -999;
  heroAnimState = '';
  hitStopTimer: number | null = null;
  // Phase 5 online
  online!: OnlineClient;
  // Stage 14.5: Kakao account link + Supabase cloud save (never blocks local play).
  cloud!: CloudSaveController;
  cloudInterval = 0;
  cloudPrevStatus: CloudStatus = 'guest';
  cloudSeenLevel: number | null = null;
  cloudSeenEquip = '';
  cloudLinkPromptPending = false;
  cloudLinkPromptTimer = 0;
  cloudLinkPromptTries = 0;
  cloudLinkPromptAfterAttendance = false;
  cloudLastOAuthUrl = '';
  cloudBootstrapped = false;
  remoteSprites = new Map<string, { img: Phaser.GameObjects.Sprite; label: NamePlate; tx: number; ty: number }>();
  onlineTimer = 0; onlineMoveTimer = 0;
  isSaveLeader = true; leaderRetryTimer = 0;
  heroTab: 'stats'|'class'|'skill' = 'stats'; skillSel: string | null = null; openNav: string | null = null; bagFilter: string = 'all'; bagSort: string = 'score'; questTab: string = 'main';
  // Stage 13 (도감 1A): 마지막으로 연 도감 페이지(지역). null이면 현재 지역으로 시작한다.
  codexRegion: RegionId | null = null;
  selectedItemUid: string | null = null; partySel: string = 'ria'; lastRegionId: string = '';
  // QA-036: preview candidate is separate from the actual class; tapping a
  // candidate never switches. classDetail separates preset/specialization.
  classPreview: ClassId | null = null;
  classDetail: 'preset' | 'spec' | null = null;
  panelScroll = 0;
  bagSetOpen = false; bagFilterOpen = false; bagScroll = 0; potionCooldownUntil = 0;
  bagPopup: 'item' | 'potion' | 'set' | 'bulk' | 'attendance' | 'party-detail' | 'party-enhance' | 'party-recruit' | 'play-help' | null = null;
  _attOutsideClick: ((ev: MouseEvent) => void) | null = null;
  // Stage 4 Final(c89592b9 `footer.remove()`): 캐릭터 모달은 #modalFoot 를 DOM 에서 떼어내고,
  // 다른 모달(직업·스킬·가방·확인 등)을 열 때 #modalBody 뒤 원래 자리에 다시 붙인다.
  modalFootRef: HTMLElement | null = null;
  // 확정 월드맵 시안(fa182837 #map): 월드/필드 레이어 카메라와 선택 항목.
  mapLayer: WorldMapLayer = 'world';
  mapCam = { x: 0.5, y: 0.5, zoom: 1 };
  mapSel: { type: 'region' | 'landmark' | 'poi' | 'player'; id: string } = { type: 'region', id: 'meadow' };
  heroAngle = -Math.PI / 2; decorPts: Array<{ key: string; x: number; y: number }> = [];
  // QA-035: delayed battle-result callbacks are tokenised; a newer battle,
  // travel or reset invalidates older ones, and a result never covers an
  // open menu or a running battle (it waits as pendingResult instead).
  resultToken = 0;
  pendingResult: { token: number; show: () => void } | null = null;
  // Stage 21 3차 [21-4]: 전투 결과 배너 요약(소요 시간·처치 수·최대 데미지)용 실측 추적.
  battleStartedAt = 0;
  battleKills = 0;
  battleMaxHit = 0;
  // Stage 21 3차 [21-3]: 로드에 실패한 텍스처 키. 전용 NPC 원화 누락 시 npc-girl 로 안전 폴백한다.
  failedTextureKeys = new Set<string>();
  // r101 offline auto-hunt: elapsed time captured at load / tab return,
  // before any persist() refreshes lastSeen and would erase it.
  offlinePendingMs = 0; offlineToken = 0; hiddenAt = 0;
  // QA-042: a second offline period that ends while an earlier settlement
  // is still unclaimed queues behind it instead of overwriting it.
  deferredOfflineMs = 0; deferredOfflineToken = 0;
  offlineSettlementOpen = false;
  attendanceTimer = 0; attendanceQueued = false; attNotice = ''; attReceipt = ''; attPackTried = false;
  // Early story / 솜이 tutorial (SC-001~SC-004): one cutscene at a time, queued.
  cutsceneQueue = new CutsceneQueue<TutorialStage>();
  tutorialDialogue: { scene: TutorialCutsceneId; lines: TutorialLine[]; i: number; choicesShown: boolean; choice?: TutorialChoiceId; final?: boolean } | null = null;
  tutorialSpot: { kind: 'poi'; poi: Poi } | { kind: 'dom'; selector: string } | null = null;
  tutorialKoRect: { left: number; top: number; right: number; bottom: number } | null = null;
  tutorialGateUntil = 0;
  tutorialEntryPending = false;
  tutorialAutoHuntPrev: boolean | null = null;
  tutorialAutoChosen = false;
  tutorialNextBattleAt = 0;
  tutorialSkillUsed = false;
  // Patch notes are an independent panel opened from settings; closing
  // it (X/Escape) returns to settings instead of closing the menu.
  patchNotesOpen = false;
  enemyLoading = new Set<string>(); enemyFailed = new Set<string>();
  bgImages = new Map<string, Phaser.GameObjects.Image>();
  worldLoading = new Set<string>(); worldApplied = new Set<string>();
  textureQueue: Array<{ queue: Array<[string, string]>; resolve: () => void }> = [];
  deferredTextures: Array<[string, string]> = [];
  textureLoading = false;

  constructor() { super('game'); }

  init(data: { save: SaveState }): void {
    this.save = data.save;
    const pending = this.save.pendingOfflineHunt;
    if (pending) {
      // QA-042: re-present the exact unclaimed settlement after reload.
      this.offlinePendingMs = pending.elapsedMs;
      this.offlineToken = pending.token;
      // Time since the snapshot was stored is a separate later period.
      if (this.save.autoHunt && this.save.lastSeen > pending.token) {
        const later = Math.max(0, Date.now() - this.save.lastSeen);
        if (later >= 5 * 60000) { this.deferredOfflineMs = later; this.deferredOfflineToken = this.save.lastSeen; }
      }
    } else if (this.save.autoHunt && this.save.lastSeen > 0) {
      this.offlinePendingMs = Math.max(0, Date.now() - this.save.lastSeen);
      this.offlineToken = this.save.lastSeen;
    }
  }

  preload(): void {
    performance.mark('sr:preload-start');
    const imgs: Record<string, string> = {
      'bg-field': bgField, 'bg-forest': bgForest, 'bg-desert': bgDesert, 'bg-snow': bgSnow, 'bg-dungeon': bgDungeon, 'bg-canyon': bgCanyon, 'bg-ruins': bgRuins, 'bg-plateau': bgPlateau, 'hero-knight': heroKnight, 'hero-mage': heroMage, 'hero-guardian': heroGuardian,
      'hero-archer': heroArcher, 'hero-knight-adv1': promoKnight1, 'hero-knight-adv2': promoKnight2, 'hero-mage-adv1': promoMage1, 'hero-mage-adv2': promoMage2, 'hero-guardian-adv1': promoGuardian1, 'hero-guardian-adv2': promoGuardian2, 'hero-archer-adv1': promoArcher1, 'hero-archer-adv2': promoArcher2, 'hero-knight-m': heroKnightM, 'hero-mage-m': heroMageM, 'hero-guardian-m': heroGuardianM, 'hero-archer-m': heroArcherM, 'comp-ria': compRia, 'comp-kai': compKai, 'npc-girl': npcGirl, 'comp-somi': compSomi,
      'foe-slime': foeSlime, 'foe-slime-b': foeSlimeB, 'foe-shroom': foeShroom, 'foe-shroom-b': foeShroomB, 'foe-wolf': foeWolf, 'foe-wolf-b': foeWolfB, 'boss-ent': bossEnt, 'boss-ent-b': bossEntB,
      'foe-goblin': foeGoblin, 'foe-goblin-b': foeGoblinB, 'foe-plant': foePlant, 'foe-plant-b': foePlantB, 'foe-skeleton': foeSkeleton, 'foe-skeleton-b': foeSkeletonB,
      'boss-golem': bossGolem, 'boss-golem-b': bossGolemB, 'boss-lich': bossLich, 'boss-abyss': bossAbyss, 'boss-abyss-b': bossAbyssB, 'boss-ice-golem': bossIceGolem, 'boss-ice-golem-b': bossIceGolemB, 'boss-sand-lich': bossSandLich, 'boss-sand-lich-b': bossSandLichB, 'foe-ember-spirit': FoeEmberSpirit, 'foe-spark-imp': FoeSparkImp, 'foe-molten-golem': FoeMoltenGolem, 'foe-anvil-guardian': FoeAnvilGuardian, 'foe-forge-foreman': FoeForgeForeman, 'boss-forge-colossus': BossForgeColossus, 'foe-lightning-spirit': FoeLightningSpirit, 'foe-lightning-rod-statue': FoeLightningRodStatue, 'foe-storm-falcon': FoeStormFalcon, 'foe-gale-titan': FoeGaleTitan, 'foe-thunder-drummer': FoeThunderDrummer, 'boss-eye-of-storm': BossEyeOfStorm, 'foe-judgement-eye': FoeJudgementEye, 'foe-prime-hound': FoePrimeHound, 'foe-rune-statue': FoeRuneStatue, 'foe-oath-knight': FoeOathKnight, 'foe-star-priest': FoeStarPriest, 'boss-prime-rune-lord': BossPrimeRuneLord, 'boss-astel-shadow': BossAstelShadow, 'boss-chaos-echo': BossChaosEcho, 'foe-desert-bandit': FoeDesertBandit, 'foe-desert-sand-spirit': FoeDesertSandSpirit, 'foe-desert-mummy': FoeDesertMummy, 'foe-desert-scorpion': FoeDesertScorpion, 'foe-desert-scarab': FoeDesertScarab, 'boss-dune-lich': BossDuneLich, 'foe-frost-fox': FoeFrostFox, 'foe-blizzard-wisp': FoeBlizzardWisp, 'foe-snow-yeti': FoeSnowYeti, 'foe-glacier-bat': FoeGlacierBat, 'foe-icicle-golem': FoeIcicleGolem, 'boss-frost-giant': BossFrostGiant, 'foe-chain-knight': FoeChainKnight, 'foe-bat-swarm': FoeBatSwarm, 'foe-abyss-gargoyle': FoeAbyssGargoyle, 'foe-shadow-mage': FoeShadowMage, 'foe-abyss-leech': FoeAbyssLeech, 'foe-gaze-horror': FoeGazeHorror, 'boss-abyss-lord': BossAbyssLord, 'foe-canyon-lizard': FoeCanyonLizard, 'foe-stone-golem': FoeStoneGolem, 'foe-rock-harpy': FoeRockHarpy, 'foe-canyon-hawk': FoeCanyonHawk, 'foe-canyon-ibex': FoeCanyonIbex, 'foe-magma-beetle': FoeMagmaBeetle, 'boss-canyon-titan': BossCanyonTitan, 'foe-armor-wraith': FoeArmorWraith, 'foe-ghost-butler': FoeGhostButler, 'foe-raven-knight': FoeRavenKnight, 'foe-phantom-hound': FoePhantomHound, 'foe-candle-wisp': FoeCandleWisp, 'foe-broken-bell': FoeBrokenBell, 'foe-dusk-idol': FoeDuskIdol, 'boss-ruins-lord': BossRuinsLord, 'foe-zodiac-lion': FoeZodiacLion, 'foe-star-wisp': FoeStarWisp, 'foe-sky-griffin': FoeSkyGriffin, 'foe-meteor-elemental': FoeMeteorElemental, 'foe-sky-whale': FoeSkyWhale, 'foe-crystal-wyvern': FoeCrystalWyvern, 'foe-constellation-keeper': FoeConstellationKeeper, 'foe-crystal-golem': FoeCrystalGolem, 'foe-moon-hound': FoeMoonHound, 'foe-citadel-knight': FoeCitadelKnight, 'foe-silver-statue': FoeSilverStatue, 'foe-moon-weaver': FoeMoonWeaver, 'boss-lunar-sovereign': BossLunarSovereign, 'foe-coral-beast': FoeCoralBeast, 'foe-star-jelly': FoeStarJelly, 'foe-trench-crab': FoeTrenchCrab, 'foe-star-shark': FoeStarShark, 'foe-trench-guide': FoeTrenchGuide, 'boss-trench-nahar': BossTrenchNahar, 'boss-star-warden': BossStarWarden, 'foe-meadow-fox': FoeMeadowFox, 'foe-fog-owl': FoeFogOwl, 'foe-dune-jackal': FoeDuneJackal, 'foe-snow-hare': FoeSnowHare, 'foe-abyss-moth': FoeAbyssMoth, 'foe-canyon-goat': FoeCanyonGoat, 'foe-ruins-cat': FoeRuinsCat, 'foe-plateau-deer': FoePlateauDeer, 'foe-moon-moth': FoeMoonMoth, 'foe-trench-octopus': FoeTrenchOctopus, 'foe-forge-salamander': FoeForgeSalamander, 'foe-storm-rabbit': FoeStormRabbit, 'foe-temple-serpent': FoeTempleSerpent,
      'obj-cottage': objCottage, 'obj-lighthouse': objLighthouse, 'obj-well': objWell,
      // Stage 21 3차 [21-3]: 지역 안내 NPC 12명 전용 원화.
      'npc-noa': npcNoa, 'npc-sera': npcSera, 'npc-rumi': npcRumi, 'npc-eve': npcEve, 'npc-ren': npcRen,
      'npc-sein': npcSein, 'npc-luna': npcLuna, 'npc-citadel': npcCitadel, 'npc-trench': npcTrench,
      'npc-forge': npcForge, 'npc-storm': npcStorm, 'npc-temple': npcTemple,
      'obj-signpost': objSignpost, 'obj-pine': objPine, 'obj-tree': objTree, 'obj-bush': objBush,
      'obj-rock': objRock, 'obj-flowers': objFlowers, 'obj-mushroom': objMushroom,
      'obj-stump': objStump, 'prop-chest': propChest, 'prop-statue': propStatue, 'prop-portal': propPortal,
      'bg-citadel': bgCitadel, 'bg-trench': bgTrench, 'bg-forge': bgForge, 'bg-storm': bgStorm, 'bg-temple': bgTemple,
      'foe-forest-wolf': foeForestWolf, 'foe-forest-shroom': foeForestShroom, 'boss-forest-ent': bossForestEnt, 'foe-forest-plant': foeForestPlant,
      'obj-moon-crystal': objMoonCrystal, 'obj-coral-pearl': objCoralPearl, 'obj-anvil': objAnvil, 'obj-storm-rod': objStormRod, 'obj-temple-pillar': objTemplePillar, 'prop-chest-moon': propChestMoon,
    };
    this.load.on(Phaser.Loader.Events.PROGRESS, (v: number) => setTitleLoading(v * 100));
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file?: { key?: string }) => {
      titleLoadFailures++;
      if (file?.key) this.failedTextureKeys.add(file.key);
    });
    // Perf: only title + hero/companions/objects + start-region art blocks
    // title ready. Other regions' legacy foe/boss/bg textures (~5MB) load
    // in the background after ready and swap into POIs/backgrounds in
    // place (loadDeferredTextures); B-asset originals swap over them as
    // before. Graphics bytes and gameplay are unchanged.
    const startRegionId0 = regionAtY(this.save.y).id;
    const regionBgKey: Record<string, string> = { meadow: 'bg-field', forest: 'bg-forest',
      desert: 'bg-desert', snow: 'bg-snow', dungeon: 'bg-dungeon', canyon: 'bg-canyon',
      ruins: 'bg-ruins', plateau: 'bg-plateau', citadel: 'bg-citadel', trench: 'bg-trench',
      forge: 'bg-forge', storm: 'bg-storm', temple: 'bg-temple' };
    const critical = new Set<string>(['bg-field', regionBgKey[startRegionId0]]);
    // Perf: start-region foe textures do not block title ready. They are
    // deferred (alpha 0 until swap, never a white box) and load on entry
    // via loadDeferredTextures(region) + the B enemy pack. Only the
    // current class hero blocks ready; other heroes, decor and props
    // arrive in the first deferred batches after entry.
    const heroKey: Record<string, string> = { swordsman: 'hero-knight', mage: 'hero-mage',
      guardian: 'hero-guardian', archer: 'hero-archer' };
    critical.add(heroKey[this.save.classId] ?? 'hero-knight');
    // Stage 21 batch2 [21-3]: current advancement art blocks title ready too
    // (one ~80KB original) so the field never flashes the base look on entry.
    critical.add(heroAdvArtKey(this.save.classId, this.heroAdvStage()));
    critical.add('obj-lighthouse');
    for (const [k, url] of Object.entries(imgs)) {
      if (critical.has(k) || k === 'comp-somi') {
        this.load.image(k, url);
      } else {
        this.deferredTextures.push([k, url]);
      }
    }
    const startRegionId = startRegionId0;
    const startBg = bWorldBgData(startRegionId);
    if (startBg) this.load.image(bWorldBgKey(startRegionId), startBg);
    for (const tex of worldRegionTextureKeys(startRegionId)) {
      const data = bWorldObjData(tex);
      if (data) this.load.image(tex, data);
    }
    for (const monster of Object.values(MONSTERS)) {
      if ((monster.regionId ?? 'meadow') !== startRegionId) continue;
      const data = bAssetData(`enemy:${monster.id}`);
      if (data) this.load.image(bEnemyTextureKey(monster.id), data);
    }
  }

  itemByUid(uid: string | null): ItemInst | null {
    return uid ? this.save.items.find(i => i.uid === uid) ?? null : null;
  }
  instStats(inst: ItemInst): { atk: number; def: number; hp: number } {
    const d = ITEMS[inst.defId];
    return {
      atk: enhancedStat(d.atk, inst.plus) + (inst.optAtk ?? 0),
      def: enhancedStat(d.def, inst.plus) + (inst.optDef ?? 0),
      hp: enhancedStat(d.hp, inst.plus) + (inst.optHp ?? 0),
    };
  }
  equipBonus(): { atk: number; def: number; hp: number } {
    const total = { atk: 0, def: 0, hp: 0 };
    for (const uid of Object.values(this.save.equipped)) {
      const inst = this.itemByUid(uid); if (!inst) continue;
      const st = this.instStats(inst);
      total.atk += st.atk; total.def += st.def; total.hp += st.hp;
    }
    return total;
  }
  setCounts(): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const uid of Object.values(this.save.equipped)) {
      const inst = this.itemByUid(uid); if (!inst) continue;
      const setId = ITEMS[inst.defId].setId;
      if (setId) counts[setId] = (counts[setId] ?? 0) + 1;
    }
    return counts;
  }
  passiveBonusFor(classId: ClassId, equipped: string[]): PassiveBonus {
    const b: PassiveBonus = { atkPct: 0, hpPct: 0, defPct: 0, critAdd: 0, spdAdd: 0 };
    for (const id of equipped) {
      const def = PASSIVES.find(x => x.id === id); if (!def || def.classId !== classId) continue;
      const lv = this.save.skillLevels[id] ?? 0;
      b.atkPct += (def.atkPct ?? 0) * lv; b.hpPct += (def.hpPct ?? 0) * lv;
      b.defPct += (def.defPct ?? 0) * lv; b.critAdd += (def.critAdd ?? 0) * lv;
      b.spdAdd += (def.spdAdd ?? 0) * lv;
    }
    // Lv.200: starlight awakening + equipped item options (percent/crit/spd).
    const aw = awakenBonus(this.save.skillLevels);
    b.atkPct += aw.atkPct; b.hpPct += aw.hpPct; b.defPct += aw.defPct; b.critAdd += aw.critAdd;
    for (const uid of Object.values(this.save.equipped)) {
      const inst = this.itemByUid(uid); if (!inst?.opts) continue;
      b.atkPct += (inst.opts.atkPct ?? 0) / 100; b.hpPct += (inst.opts.hpPct ?? 0) / 100;
      b.defPct += (inst.opts.defPct ?? 0) / 100; b.critAdd += (inst.opts.crit ?? 0) / 100;
      b.spdAdd += inst.opts.spd ?? 0;
    }
    return b;
  }
  passiveBonus(): PassiveBonus { return this.passiveBonusFor(this.save.classId, this.save.equippedPassive); }
  classDef() { return CLASSES[this.save.classId]; }
  // QA-039: single stage-name source; base name never disappears.
  stageNameOf(classId: ClassId): string {
    const c = CLASSES[classId];
    return this.save.advanced2[classId] ? c.secondName : this.save.advanced[classId] ? c.advancedName : c.name;
  }
  stageLabelOf(classId: ClassId): string {
    return this.save.advanced2[classId] ? '2차 전직' : this.save.advanced[classId] ? '1차 전직' : '기본';
  }
  statsFor(classId: ClassId, adv: boolean, adv2: boolean, equippedPassive: string[]): Stats {
    return classStats(this.save.level, CLASSES[classId], this.equipBonus(),
      this.passiveBonusFor(classId, equippedPassive), adv, setBonusFor(this.setCounts()),
      adv2);
  }
  // QA-038/040: exact switch outcome, computed before any mutation.
  switchPlan(classId: ClassId) {
    const learned = SKILLS.filter(k => k.classId === classId && (this.save.skillLevels[k.id] ?? 0) > 0);
    const autoLearn = !learned.length && this.skillPoints().available > 0
      ? SKILLS.find(k => k.classId === classId)! : null;
    const actives = (autoLearn ? [autoLearn] : learned).slice(0, MAX_EQUIP_ACTIVE);
    const passives = PASSIVES.filter(k => k.classId === classId && (this.save.skillLevels[k.id] ?? 0) > 0)
      .slice(0, MAX_EQUIP_PASSIVE);
    const after = this.statsFor(classId, !!this.save.advanced[classId], !!this.save.advanced2[classId],
      passives.map(k => k.id));
    return { actives, passives, autoLearn, after, spCost: autoLearn ? 1 : 0 };
  }
  // QA-040: exact preset outcome (SP, investments, equip lists) precomputed.
  presetPlan(preset: BuildPresetId) {
    const levels = { ...this.save.skillLevels };
    let avail = this.skillPoints().available;
    const changes: Array<{ id: string; from: number; to: number }> = [];
    const invest = (id: string) => {
      const from = this.save.skillLevels[id] ?? 0;
      levels[id] = (levels[id] ?? 0) + 1; avail--;
      const at = changes.find(c => c.id === id);
      if (at) at.to = levels[id]; else changes.push({ id, from, to: levels[id] });
    };
    const actives = SKILLS.filter(k => k.classId === this.save.classId);
    const passives = PASSIVES.filter(k => k.classId === this.save.classId);
    const order = buildPresetOrder(preset, actives.map(k => k.id));
    for (let pass = 0; pass < 4; pass++) {
      for (const id of order) {
        const idx = actives.findIndex(k => k.id === id);
        if (idx === 3 && !this.save.advanced[this.save.classId]) continue;
        const preIds = skillTreePrereqs('active', idx).map(pre =>
          (pre.kind === 'active' ? actives[pre.index] : passives[pre.index])?.id);
        if ((levels[id] ?? 0) < 1 && preIds.some(preId => preId && (levels[preId] ?? 0) < 1)) continue;
        if ((levels[id] ?? 0) < MAX_SKILL_LEVEL && avail > 0) invest(id);
      }
    }
    const equippedActive = order.filter(id => (levels[id] ?? 0) > 0).slice(0, MAX_EQUIP_ACTIVE);
    const passiveOrder = preset === 'survival' ? [...passives].reverse() : passives;
    for (const passive of passiveOrder) {
      const preIds = skillTreePrereqs('passive', passives.indexOf(passive)).map(pre =>
        (pre.kind === 'active' ? actives[pre.index] : passives[pre.index])?.id);
      if ((levels[passive.id] ?? 0) < 1 && preIds.some(preId => preId && (levels[preId] ?? 0) < 1)) continue;
      if ((levels[passive.id] ?? 0) < 1 && avail > 0) invest(passive.id);
    }
    const equippedPassive = passiveOrder.filter(k => (levels[k.id] ?? 0) > 0)
      .slice(0, MAX_EQUIP_PASSIVE).map(k => k.id);
    return { levels, changes, spCost: this.skillPoints().available - avail, equippedActive, equippedPassive };
  }
  className(): string { return this.stageNameOf(this.save.classId); }
  equipOptTotal(key: string): number {
    let t = 0;
    for (const uid of Object.values(this.save.equipped)) { const i = this.itemByUid(uid); if (i?.opts) t += i.opts[key] ?? 0; }
    return t;
  }
  unlocked(): string[] { return unlockedRegions(this.save.lighthouseLit, this.save.clearedBosses); }
  levelGateText(region: { name: string; recommendedLevel: number }): string {
    return `${this.particle(region.name, '은는')} Lv.${region.recommendedLevel}부터 입장할 수 있다 (현재 Lv.${this.save.level}, ${region.recommendedLevel - this.save.level}레벨 부족)`;
  }
  currentRegion() { return regionAtY(this.hero?.y ?? this.save.y); }
  // Stage 9.5: single BGM scene selector (title > cutscene > battle/boss > village/field).
  desiredBgmScene(): BgmScene {
    if (document.body.classList.contains('title-on')) return 'title';
    if (this.tutorialDialogue) return 'cutscene';
    if (this.inBattle) return this.battleIsBoss ? 'boss' : 'battle';
    if (this.battleBgmHold) {
      if (Date.now() < this.battleBgmHold.until) return this.battleBgmHold.scene;
      this.battleBgmHold = null;
    }
    return this.currentRegion()?.id === 'meadow' ? 'village' : 'field';
  }
  updateAudioScene(): void { audio.setScene(this.desiredBgmScene()); }
  heroAttackSfx(): SfxId {
    return this.save.classId === 'archer' ? 'bow_attack' : this.save.classId === 'mage' ? 'magic_attack' : 'sword_slash';
  }
  addCounter(key: string, amount = 1): void {
    this.save.counters[key] = (this.save.counters[key] ?? 0) + amount;
  }
  clearedRegionCount(): number {
    return REGIONS.filter(r => r.id !== 'meadow' && this.save.clearedBosses[r.id]).length;
  }
  idleContentLevel(): number {
    // GP-007: idle EXP is anchored to the highest unlocked region, so a
    // high-level hero cannot farm full EXP from low-level content offline.
    const ids = this.unlocked();
    return Math.max(1, ...REGIONS.filter(r => ids.includes(r.id)).map(r => r.recommendedLevel));
  }
  stats(): Stats {
    const st = classStats(this.save.level, this.classDef(), this.equipBonus(), this.passiveBonus(),
      !!this.save.advanced[this.save.classId], setBonusFor(this.setCounts()),
      !!this.save.advanced2[this.save.classId]);
    this.save.hp = Math.min(this.save.hp, st.maxHp); this.save.mp = Math.min(this.save.mp, st.maxMp);
    st.hp = this.save.hp; st.mp = this.save.mp;
    return st;
  }
  skillPoints(): { total: number; spent: number; available: number } {
    const total = skillPointsForLevel(this.save.level);
    const awnRanks = AWAKEN_NODES.reduce((a, n) => a + Math.min(n.maxRank, this.save.skillLevels[n.id] ?? 0), 0);
    const spent = Object.values(this.save.skillLevels).reduce((a, b) => a + b, 0) - awnRanks
      + awakenSpSpent(this.save.skillLevels) + (this.save.spExchanged ?? 0);
    return { total, spent, available: Math.max(0, total - spent) };
  }
  claimMilestones(): string {
    const claimed = this.save.milestonesClaimed ?? (this.save.milestonesClaimed = []);
    let text = '';
    for (const lv of MILESTONE_LEVELS) {
      if (this.save.level < lv || claimed.includes(lv)) continue;
      claimed.push(lv);
      const r = milestoneReward(lv);
      this.save.gold += r.gold; this.save.essence += r.essence;
      const g = gainExp(this.save.level, this.save.exp, r.exp);
      this.save.level = g.level; this.save.exp = g.exp; this.save.gold += g.overflowGold;
      text += `<br><b>Lv.${lv} 중간 마일스톤!</b> 골드 +${r.gold.toLocaleString()} · 정수 +${r.essence} · EXP +${r.exp.toLocaleString()}`;
    }
    return text;
  }
  equippedSkills() {
    return this.save.equippedActive
      .map(id => SKILLS.find(k => k.id === id))
      .filter((k): k is NonNullable<typeof k> => !!k && k.classId === this.save.classId && (this.save.skillLevels[k.id] ?? 0) > 0);
  }
  acquireSaveLeadership(): void {
    // Phase 4.5 Single Writer: one tab owns saving (Web Locks); other tabs
    // adopt the leader's saves. Retries so leadership passes when leader closes.
    const locks = (navigator as Navigator & { locks?: LockManager }).locks;
    if (!locks) return; // fallback: revision check in persist() still guards
    const tryAcquire = () => {
      // The visible/active tab owns saving; a reloaded active tab steals
      // leadership back from an idle background tab.
      const steal = document.visibilityState === 'visible';
      void locks.request(IS_QA ? 'sword-rune-qa-save-writer' : 'sword-rune-save-writer', steal ? { steal: true } : { ifAvailable: true }, async (lock) => {
        if (!lock) {
          if (this.isSaveLeader) this.toast('다른 탭이 저장을 담당 중 — 이 탭은 최신 저장을 따라간다');
          this.isSaveLeader = false;
          return;
        }
        this.isSaveLeader = true;
        await new Promise(() => { /* hold lock for tab lifetime */ });
      }).catch(() => { /* revision guard remains */ });
    };
    tryAcquire();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && !this.isSaveLeader) tryAcquire();
    });
    window.addEventListener('focus', () => { if (!this.isSaveLeader) tryAcquire(); });
    this.leaderRetryTimer = window.setInterval(() => { if (!this.isSaveLeader) tryAcquire(); }, 3000);
  }
  persist(): void {
    if (this.resetting) return; // QA-022: no pagehide/periodic write during reset
    // QA-001: if another tab saved a newer revision, adopt it instead of
    // overwriting with this tab's stale state.
    const stored = lsReadSave();
    if (!this.isSaveLeader) {
      if (stored && isNewerSave(stored, this.save)) this.adoptSave(stored);
      return; // Single Writer: only the leader tab writes
    }
    if (stored && stored.writerId !== TAB_ID && isNewerSave(stored, this.save)) {
      this.adoptSave(stored);
      return;
    }
    this.save.x = Math.round(this.hero.x); this.save.y = Math.round(this.hero.y);
    // QA-042 guard: never advance lastSeen past an offline period that has
    // not been snapshotted yet (title screen / battle / unopened dialog),
    // or the pending settlement would silently shrink to zero.
    const unsnapshotted = this.offlinePendingMs >= 5 * 60000 && !this.save.pendingOfflineHunt;
    if (!unsnapshotted) this.save.lastSeen = Date.now();
    this.save.revision = Math.max(this.save.revision, stored?.revision ?? 0) + 1;
    this.save.savedAt = Date.now();
    this.save.writerId = TAB_ID;
    try { localStorage.setItem(LS_KEY, JSON.stringify(this.save)); } catch { /* IDB below */ }
    void idbWrite(this.save);
    // Stage 14.5: flag local changes for the cloud scheduler (cheap, never awaited).
    this.cloud?.markDirty();
  }
  adoptSave(next: SaveState): void {
    if ((next.epoch ?? 0) > (this.save.epoch ?? 0)) { this.inBattle = false; this.dungeonWave = -1; this.questMove = false; this.interactWait = false; this.battleCtx = { kind: 'field' }; this.battleKindShown = 'field'; this.syncBattleModeBadge(null, ''); }
    this.save = next;
    // QA-042: follow the other tab's pending-settlement state so a claim
    // there cannot be presented again here.
    if (next.pendingOfflineHunt) {
      this.offlinePendingMs = next.pendingOfflineHunt.elapsedMs;
      this.offlineToken = next.pendingOfflineHunt.token;
    } else if (this.offlineToken && this.save.lastSeen > this.offlineToken) {
      this.offlinePendingMs = 0; this.offlineToken = 0;
    }
    if (this.hero) this.hero.setPosition(next.x, next.y);
    this.moveTarget = null;
    this.refreshHud(); this.refreshClassVisual(); this.refreshFollowers(); this.rebuildSkillButtons();
    this.toast('다른 탭의 최신 저장을 불러왔다');
  }


  // ---------- Phase 4: frame animation ----------
  // Frame textures are baked at runtime from the painted sprite (squash/stretch/
  // tilt/offset per frame) and played as real Phaser animations, lazily per key.
  ensureAnims(key: string, states: AnimState[]): void {
    if (!this.textures.exists(key)) return; // deferred texture: bake on arrival, never bake __MISSING
    const src = this.textures.get(key).getSourceImage() as HTMLImageElement;
    if (!src || !src.width) return;
    const scale = key.startsWith('enemy-b-') ? 0.5 : 0.75; // B originals are 420px; bake at display-friendly size
    const cw = Math.round(src.width * scale), ch = Math.round(src.height * scale);
    const padX = Math.round(cw * 0.34), padTop = Math.round(ch * 0.30), padBot = Math.round(ch * 0.06);
    const W = cw + padX * 2, H = ch + padTop + padBot;
    this.charFrac.set(key, ch / H);
    for (const state of states) {
      const animKey = `${key}-${state}`;
      if (this.animReady.has(animKey)) continue;
      this.animReady.add(animKey);
      const frames: Array<{ key: string }> = [];
      ANIM_FRAMES[state].forEach((f, i) => {
        const fk = `${animKey}-f${i}`;
        if (!this.textures.exists(fk)) {
          const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
          const ctx = canvas.getContext('2d')!;
          ctx.translate(W / 2 + (f.dx ?? 0) * ch, H - padBot + (f.dy ?? 0) * ch);
          ctx.rotate(f.rot ?? 0);
          ctx.transform(1, 0, f.skew ?? 0, 1, 0, 0);
          ctx.scale(f.sx ?? 1, f.sy ?? 1);
          ctx.globalAlpha = f.alpha ?? 1;
          ctx.drawImage(src, -cw / 2, -ch, cw, ch);
          this.textures.addCanvas(fk, canvas);
        }
        frames.push({ key: fk });
      });
      if (!this.anims.exists(animKey)) {
        this.anims.create({ key: animKey, frames, frameRate: ANIM_RATE[state],
          repeat: (state === 'idle' || state === 'walk' || state === 'run' || state === 'victory') ? -1 : 0 });
      }
    }
  }
  fitChar(sprite: Phaser.GameObjects.Sprite, targetH: number): void {
    const key = sprite.getData('charKey') as string;
    const frac = this.charFrac.get(key) ?? 0.74;
    sprite.setData('targetH', targetH);
    sprite.setScale(targetH / (sprite.height * frac));
  }
  resolveSpriteKey(key: string): string {
    if (!this.textures.exists(key) && SPRITE_FALLBACK[key]) return SPRITE_FALLBACK[key];
    // Batch1 fallback: a missing -b texture falls back to the legacy sprite.
    if (key.endsWith('-b') && !this.textures.exists(key)) return key.slice(0, -2);
    return key;
  }
  makeChar(rawKey: string, x: number, y: number, targetH: number,
           states: AnimState[] = ['idle', 'walk', 'run', 'attack', 'cast', 'skill', 'hit', 'dodge', 'victory', 'defeat']): Phaser.GameObjects.Sprite {
    const key = this.resolveSpriteKey(rawKey);
    void states; // lazy: non-idle states bake in playChar on first use
    this.ensureAnims(key, ['idle']);
    const frameReady = this.textures.exists(`${key}-idle-f0`);
    const sprite = this.add.sprite(x, y, frameReady ? `${key}-idle-f0` : '__DEFAULT').setOrigin(0.5, 1);
    if (!frameReady) sprite.setAlpha(0); // deferred: swapped in by loadDeferredTextures
    sprite.setData('charKey', key);
    this.fitChar(sprite, targetH);
    if (frameReady) sprite.play(`${key}-idle`);
    return sprite;
  }
  playChar(sprite: Phaser.GameObjects.Sprite, state: AnimState, ignoreIfPlaying = true): void {
    const key = sprite.getData('charKey') as string | undefined;
    if (!key || !sprite.active) return;
    this.ensureAnims(key, [state]);
    const animKey = `${key}-${state}`;
    if (!this.anims.exists(animKey)) return; // deferred texture not arrived yet
    if (ignoreIfPlaying && sprite.anims.currentAnim?.key === animKey && sprite.anims.isPlaying) return;
    sprite.play(animKey);
  }
  makeMonsterChar(def: MonsterDef, x: number, y: number, targetH: number,
                  states: AnimState[] = ['idle', 'attack', 'hit', 'defeat'],
                  loadIfMissing = true): Phaser.GameObjects.Sprite {
    const key = bEnemyTextureKey(def.id);
    if (loadIfMissing && !this.textures.exists(key)) this.loadEnemyTextures([def.id]);
    const sprite = this.makeChar(this.textures.exists(key) ? key : def.sprite, x, y, targetH, states);
    sprite.setData('monsterId', def.id);
    sprite.clearTint(); // B originals must never be tinted/recolored.
    return sprite;
  }
  // R07: Phaser Loader COMPLETE is global, so concurrent batches used to
  // finish each other's callbacks before their own textures existed
  // (storm/temple stayed on legacy art, marked applied, never retried).
  // Serialize every runtime texture batch; a batch resolves only after
  // its own files complete. Combat/skill/auto-hunt logic is untouched.
  loadTexturesQueued(queue: Array<[string, string]>, priority = false): Promise<void> {
    return new Promise(resolve => {
      const item = { queue, resolve };
      if (priority) this.textureQueue.unshift(item);
      else this.textureQueue.push(item);
      void this.pumpTextureQueue();
    });
  }
  async pumpTextureQueue(): Promise<void> {
    if (this.textureLoading) return;
    this.textureLoading = true;
    try {
      while (this.textureQueue.length) {
        const item = this.textureQueue.shift()!;
        await new Promise<void>(resolve => {
          const todo = item.queue.filter(([key]) => !this.textures.exists(key));
          if (!todo.length) { resolve(); return; }
          const start = () => {
            for (const [key, data] of todo) this.load.image(key, data);
            this.load.once(Phaser.Loader.Events.COMPLETE, () => resolve());
            if (!this.load.isLoading()) this.load.start();
          };
          if (this.load.isLoading()) {
            this.load.once(Phaser.Loader.Events.COMPLETE, start);
          } else start();
        });
        item.resolve();
      }
    } finally {
      this.textureLoading = false;
    }
  }
  // Perf: background-load deferred legacy textures in small batches after
  // title ready, swapping each batch into waiting POIs/foes/backgrounds.
  loadDeferredTextures(regionId: string = this.currentRegion().id): void {
    // Perf: only the entered region's legacy textures (+ shared decor /
    // hero / companion art) download now; other regions stay deferred
    // until that region is entered (loadRegionEnemies calls this).
    const regionBgKey: Record<string, string> = { meadow: 'bg-field', forest: 'bg-forest',
      desert: 'bg-desert', snow: 'bg-snow', dungeon: 'bg-dungeon', canyon: 'bg-canyon',
      ruins: 'bg-ruins', plateau: 'bg-plateau', citadel: 'bg-citadel', trench: 'bg-trench',
      forge: 'bg-forge', storm: 'bg-storm', temple: 'bg-temple' };
    const wanted = new Set<string>([regionBgKey[regionId]]);
    for (const m of Object.values(MONSTERS)) {
      if ((m.regionId ?? 'meadow') !== regionId) continue;
      wanted.add(m.sprite);
      if (SPRITE_FALLBACK[m.sprite]) wanted.add(SPRITE_FALLBACK[m.sprite]);
    }
    const rank = (k: string) => /^(foe-|boss-)/.test(k) ? 0
      : /^(obj-|prop-)/.test(k) ? 1 : k.startsWith('bg-') ? 2 : 3;
    const queue: Array<[string, string]> = [];
    this.deferredTextures = this.deferredTextures.filter(([k, url]) => {
      if (wanted.has(k) || /^(obj-|prop-|hero-|comp-|npc-)/.test(k)) {
        queue.push([k, url]); return false;
      }
      return true;
    });
    queue.sort((a, b) => rank(a[0]) - rank(b[0]));
    if (!queue.length) return;
    void (async () => {
      for (let i = 0; i < queue.length; i += 16) {
        const batch = queue.slice(i, i + 16);
        await this.loadTexturesQueued(batch);
        this.swapDeferredTextures(batch.map(([k]) => k));
      }
    })();
  }
  swapDeferredTextures(keys: string[]): void {
    const wanted = new Set(keys);
    const regionBgKey: Record<string, string> = { meadow: 'bg-field', forest: 'bg-forest',
      desert: 'bg-desert', snow: 'bg-snow', dungeon: 'bg-dungeon', canyon: 'bg-canyon',
      ruins: 'bg-ruins', plateau: 'bg-plateau', citadel: 'bg-citadel', trench: 'bg-trench',
      forge: 'bg-forge', storm: 'bg-storm', temple: 'bg-temple' };
    for (const region of REGIONS) {
      const legacy = regionBgKey[region.id];
      const img = this.bgImages.get(region.id);
      if (!img || !wanted.has(legacy) || !this.textures.exists(legacy)) continue;
      if (img.texture.key === '__MISSING' || img.texture.key === '__DEFAULT') {
        img.setTexture(legacy);
        this.fitRegionBg(img, region);
      }
    }
    const applyCharKey = (sprite: Phaser.GameObjects.Sprite, key: string) => {
      if (!this.textures.exists(key)) return;
      if (sprite.texture.key === `${key}-idle-f0`) return;
      this.ensureAnims(key, ['idle']);
      if (!this.textures.exists(`${key}-idle-f0`)) return;
      sprite.setTexture(`${key}-idle-f0`);
      this.fitChar(sprite, (sprite.getData('targetH') as number) || 64);
      sprite.setAlpha(1);
      this.playChar(sprite, 'idle', false);
    };
    const fixSprite = (sprite: Phaser.GameObjects.Sprite) => {
      const key = sprite.getData('charKey') as string | undefined;
      if (!key || !wanted.has(key) || !this.textures.exists(key)) return;
      applyCharKey(sprite, key);
    };
    for (const img of this.decor) {
      const legacyKey = img.getData('legacyKey') as string | undefined;
      if (!legacyKey || !wanted.has(legacyKey) || !this.textures.exists(legacyKey)) continue;
      if (img.texture.key !== '__MISSING' && img.texture.key !== '__DEFAULT') continue;
      img.setTexture(legacyKey);
      img.setScale((((img.getData('objH') as number) || 100) * 0.85) / img.height);
      img.setAlpha(1);
    }
    if (this.heroSprite) fixSprite(this.heroSprite);
    if (this.pet) fixSprite(this.pet);
    for (const f of this.followers) fixSprite(f.img);
    for (const poi of this.pois) {
      // Stage 21 3차 [21-3]: 전용 NPC 원화 로드가 실패하면 기존 npc-girl 로 안전 폴백한다.
      // (아직 로드 전인 지연 텍스처는 failedTextureKeys 에 없으므로 건드리지 않는다.)
      const ck = poi.sprite.getData('charKey') as string | undefined;
      if (poi.kind === 'npc' && ck && isNpcArtTextureKey(ck)
        && !this.textures.exists(ck) && this.failedTextureKeys.has(ck)) {
        const fb = resolveNpcTextureKey(poi.id, (k) => this.textures.exists(k));
        if (fb !== ck) { poi.sprite.setData('charKey', fb); applyCharKey(poi.sprite, fb); continue; }
      }
      fixSprite(poi.sprite);
    }
    for (const foe of this.foes) fixSprite(foe.sprite);
    for (const ally of this.allies) fixSprite(ally.sprite);
  }
  // Stage 09 — Story v2 경량 스토리 몬스터(PR #37 채택) 1종을 기존 직렬 텍스처 큐로
  // 지연 로드한다. 기존 MONSTERS/도감/일반 필드 외형·키(enemy-b-*)는 건드리지 않으며,
  // 초기 패키지/HUD 로딩에는 포함되지 않는다(장면 러너 연결 전에는 QA 핸들에서만 호출).
  loadStoryMonsterTexture(id: StoryMonsterId): Promise<boolean> {
    if (!STORY_MONSTER_BY_ID.has(id)) return Promise.resolve(false);
    const key = storyMonsterTextureKey(id);
    if (this.textures.exists(key)) return Promise.resolve(true);
    return this.loadTexturesQueued([[key, storyMonsterAssetUrl(id)]], true)
      .then(() => this.textures.exists(key));
  }
  loadEnemyTextures(ids: string[]): void {
    const missing = [...new Set(ids)].filter(id => MONSTERS[id]
      && !this.textures.exists(bEnemyTextureKey(id))
      && !this.enemyLoading.has(id) && !this.enemyFailed.has(id));
    if (!missing.length) return;
    for (const id of missing) this.enemyLoading.add(id);
    const regions = [...new Set(missing.map(id => MONSTERS[id].regionId ?? 'meadow'))];
    void Promise.all(regions.map(region => loadBAssetPack(region))).then(() => {
      const ready = missing.filter(id => bAssetData(`enemy:${id}`));
      for (const id of missing) {
        if (!ready.includes(id)) {
          this.enemyFailed.add(id); // keep legacy sprite; never break the screen
          this.enemyLoading.delete(id);
        }
      }
      if (!ready.length) return;
      void this.loadTexturesQueued(ready.map(id =>
        [bEnemyTextureKey(id), bAssetData(`enemy:${id}`)!] as [string, string]))
        .then(() => {
          for (const id of ready) this.enemyLoading.delete(id);
          this.swapEnemyTextures(ready);
        });
    });
  }
  swapEnemyTextures(ids: string[]): void {
    const wanted = new Set(ids);
    for (const poi of this.pois) {
      if (!poi.monsterId || !wanted.has(poi.monsterId)) continue;
      const key = bEnemyTextureKey(poi.monsterId);
      if (!this.textures.exists(key) || poi.sprite.getData('charKey') === key) continue;
      const targetH = (poi.sprite.getData('targetH') as number) || 64;
      this.ensureAnims(key, ['idle']);
      poi.sprite.setData('charKey', key);
      poi.sprite.setTexture(`${key}-idle-f0`);
      this.fitChar(poi.sprite, targetH);
      poi.sprite.clearTint(); poi.sprite.setAlpha(1);
      this.playChar(poi.sprite, 'idle', false);
    }
    this.foes.forEach((foe, i) => {
      if (!wanted.has(foe.def.id) || foe.dead) return;
      const key = bEnemyTextureKey(foe.def.id);
      if (!this.textures.exists(key) || foe.sprite.getData('charKey') === key) return;
      const targetH = (foe.sprite.getData('targetH') as number) || 64;
      this.ensureAnims(key, ['idle']);
      foe.sprite.setData('charKey', key);
      foe.sprite.setTexture(`${key}-idle-f0`);
      this.fitChar(foe.sprite, targetH);
      foe.sprite.clearTint(); foe.sprite.setAlpha(1);
      this.playChar(foe.sprite, 'idle', false);
      const img = document.querySelector(`#atb-foe-${i} .atbIcon`) as HTMLImageElement | null;
      if (img) img.src = bEnemySpriteUrl(foe.def.id);
    });
  }
  // R07: same residency bound for enemy B textures; sequential region
  // traversal otherwise accumulates every region's decoded sprites and
  // OOM-crashes the renderer. Far POIs revert to legacy sprites and
  // reload the exact originals on re-entry. Combat logic untouched.
  // Issue #43: every live field/battle sprite that can still show or play
  // a character key. Frame eviction must never pull textures/anims out
  // from under one of these.
  private liveCharSprites(): Phaser.GameObjects.Sprite[] {
    const out: Phaser.GameObjects.Sprite[] = [];
    const add = (sp?: Phaser.GameObjects.Sprite) => { if (sp && sp.active) out.push(sp); };
    for (const p of this.pois) add(p.sprite);
    for (const f of this.foes) add(f.sprite);
    for (const a of this.allies) add(a.sprite);
    for (const f of this.followers) add(f.img);
    add(this.heroSprite); add(this.pet);
    return out;
  }
  // True while a live sprite still references the key's baked frames/animation.
  // includeBase also counts a sprite showing the base texture itself.
  private charKeyInUse(key: string, includeBase = false): boolean {
    const prefix = `${key}-`;
    return this.liveCharSprites().some(sp => {
      const tk = sp.texture?.key ?? '';
      if (includeBase && tk === key) return true;
      if (tk.startsWith(prefix)) return true;
      return sp.anims?.isPlaying === true
        && (sp.anims.currentAnim?.key ?? '').startsWith(prefix);
    });
  }
  evictCharFrames(key: string): void {
    // Order matters: detach any remaining anim first, then remove the anims
    // while the frame textures still exist, then drop the frame textures.
    // Removing textures first makes Phaser's globalRemove -> setCurrentFrame
    // read a destroyed Frame (Frame.realWidth null). Callers skip this when
    // charKeyInUse(key) reports a live user, so shared keys stay intact.
    for (const sp of this.liveCharSprites()) {
      const tk = sp.texture?.key ?? '';
      if (tk.startsWith(`${key}-`)
        || (sp.anims?.isPlaying === true && (sp.anims.currentAnim?.key ?? '').startsWith(`${key}-`))) {
        sp.anims.stop();
        if (this.textures.exists(key)) sp.setTexture(key);
      }
    }
    for (const state of ['idle', 'attack', 'hit', 'defeat']) {
      const animKey = `${key}-${state}`;
      if (this.anims.exists(animKey)) this.anims.remove(animKey);
      this.animReady.delete(animKey);
    }
    for (const sp of this.liveCharSprites()) {
      if (sp.anims?.currentAnim && !this.anims.exists(sp.anims.currentAnim.key)) sp.anims.currentAnim = null;
    }
    for (const texKey of Object.keys(this.textures.list)) {
      if (texKey.startsWith(`${key}-`) && this.textures.exists(texKey)) this.textures.remove(texKey);
    }
    this.charFrac.delete(key);
  }
  evictFarEnemyTextures(currentId: string): void {
    const idx = REGIONS.findIndex(r => r.id === currentId);
    if (idx < 0) return;
    const nearSprites = new Set(Object.values(MONSTERS)
      .filter(d => Math.abs(REGIONS.findIndex(r => r.id === (d.regionId ?? 'meadow')) - idx) <= 1)
      .map(d => d.sprite));
    for (const def of Object.values(MONSTERS)) {
      const rid = def.regionId ?? 'meadow';
      const dist = Math.abs(REGIONS.findIndex(r => r.id === rid) - idx);
      if (dist <= 1 || this.enemyLoading.has(def.id)) continue;
      if (this.foes.some(f => f.def.id === def.id && !f.dead)) continue;
      const key = bEnemyTextureKey(def.id);
      if (this.textures.exists(key)) {
        for (const poi of this.pois) {
          if (poi.monsterId !== def.id) continue;
          if (poi.sprite.getData('charKey') !== key) continue;
          const targetH = (poi.sprite.getData('targetH') as number) || 64;
          this.ensureAnims(def.sprite, ['idle']);
          poi.sprite.setData('charKey', def.sprite);
          poi.sprite.setTexture(`${def.sprite}-idle-f0`);
          this.fitChar(poi.sprite, targetH);
          this.playChar(poi.sprite, 'idle', false);
        }
        if (!this.charKeyInUse(key, true)) {
          this.evictCharFrames(key);
          if (this.textures.exists(key)) this.textures.remove(key);
        }
      }
      // Legacy baked frames for far species are the bulk of retained
      // canvas memory; rebake on re-entry. Shared legacy sprites and
      // anything a live POI/foe is showing are kept.
      if (!nearSprites.has(def.sprite)
        && !this.pois.some(pp => pp.sprite.getData('charKey') === def.sprite
          && Math.abs(REGIONS.findIndex(r => r.id === pp.regionId) - idx) <= 1)
        && !this.foes.some(f => f.sprite.getData('charKey') === def.sprite)) {
        // far POIs showing the legacy sprite must stop animating it first
        for (const poi of this.pois) {
          if (poi.monsterId !== def.id) continue;
          if (poi.sprite.getData('charKey') === def.sprite) {
            poi.sprite.anims.stop();
            if (this.textures.exists(def.sprite)) {
              const targetH = (poi.sprite.getData('targetH') as number) || 64;
              poi.sprite.setTexture(def.sprite);
              poi.sprite.setScale(targetH / poi.sprite.height);
            }
          }
        }
        // Shared legacy keys (SPRITE_FALLBACK aliases) can still be animated by
        // another monster's POIs; keep the frames until their last user leaves.
        if (!this.charKeyInUse(def.sprite, false)) this.evictCharFrames(def.sprite);
      }
    }
  }
  loadRegionEnemies(regionId: string, neighbors = true): void {
    this.evictFarEnemyTextures(regionId);
    this.loadDeferredTextures(regionId);
    this.loadWorldRegion(regionId);
    const ids = Object.values(MONSTERS)
      .filter(m => (m.regionId ?? 'meadow') === regionId).map(m => m.id);
    this.loadEnemyTextures(ids);
    if (!neighbors) return;
    const idx = REGIONS.findIndex(r => r.id === regionId);
    for (const next of [REGIONS[idx - 1], REGIONS[idx + 1]]) {
      if (!next) continue;
      // Perf: neighbour world/enemy prefetch is delayed so it never
      // competes with the entered region's packs or the HUD gate.
      // Entering the neighbour loads it immediately via this method.
      window.setTimeout(() => {
        // Issue #43: a delayed prefetch for a neighbour the player already left
        // behind would evict against that stale region and could strip the
        // current region's textures. Only prefetch while it is still adjacent.
        const curIdx = REGIONS.findIndex(r => r.id === regionAtY(this.save.y).id);
        const preIdx = REGIONS.findIndex(r => r.id === next.id);
        if (Math.abs(preIdx - curIdx) <= 1) this.loadRegionEnemies(next.id, false);
      }, 8000);
    }
  }
  // r129: B안 world art per region. Legacy art shows first; when the
  // region pack arrives, background/decor/POI textures swap to the exact
  // registered originals (tint removed). Coordinates, colliders, POI IDs,
  // labels, visibility, and handlers never change. Pack failure keeps
  // the legacy art and never breaks the screen.
  // R07: decoded B world textures are large; keeping all 13 regions
  // resident OOM-crashed the renderer during sequential region QA.
  // Keep current +/-1 region, evict the rest back to legacy art (the
  // exact originals reload from the pack registry on re-entry).
  evictFarWorldRegions(currentId: string): void {
    const idx = REGIONS.findIndex(r => r.id === currentId);
    if (idx < 0) return;
    for (const region of REGIONS) {
      const dist = Math.abs(REGIONS.findIndex(r => r.id === region.id) - idx);
      if (dist <= 1 || this.worldLoading.has(region.id)) continue;
      if (!this.worldApplied.has(region.id)
        && !this.textures.exists(bWorldBgKey(region.id))) continue;
      const bgImg = this.bgImages.get(region.id);
      const legacy = WORLD_B_BG_LEGACY[region.id];
      if (bgImg && legacy && bgImg.texture?.key === bWorldBgKey(region.id)) {
        bgImg.setTexture(legacy);
        this.fitRegionBg(bgImg, region);
      }
      for (const img of this.decor) {
        if (!img.active || !img.getData('worldTex')) continue;
        if (regionAtY(img.y).id !== region.id) continue;
        const legacyKey = img.getData('legacyKey') as string | undefined;
        if (!legacyKey || !this.textures.exists(legacyKey)) continue;
        img.setTexture(legacyKey);
        img.setScale((((img.getData('objH') as number) || 100) * 0.85) / img.height);
        img.setData('worldTex', undefined);
      }
      for (const poi of this.pois) {
        if (poi.regionId !== region.id || !poi.sprite.getData('worldTex')) continue;
        const legacyKey = poi.sprite.getData('legacyKey') as string | undefined;
        if (!legacyKey || !this.textures.exists(legacyKey)) continue;
        poi.sprite.setTexture(legacyKey);
        poi.sprite.setScale((((poi.sprite.getData('poiH') as number) || 72) * 0.85)
          / poi.sprite.height);
        poi.sprite.setData('worldTex', undefined);
      }
      if (this.textures.exists(bWorldBgKey(region.id))) {
        this.textures.remove(bWorldBgKey(region.id));
      }
      for (const tex of worldRegionTextureKeys(region.id)) {
        if (WORLD_B_SHARED_KEYS.has(tex)) continue;
        const stillUsed = this.decor.some(d => d.active && d.texture?.key === tex)
          || this.pois.some(pp => pp.sprite.texture?.key === tex);
        if (!stillUsed && this.textures.exists(tex)) this.textures.remove(tex);
      }
      this.worldApplied.delete(region.id);
    }
  }
  loadWorldRegion(regionId: string): void {
    this.evictFarWorldRegions(regionId);
    if (this.worldApplied.has(regionId) || this.worldLoading.has(regionId)) return;
    this.worldLoading.add(regionId);
    void (async () => {
      try {
        await loadBAssetPackHead(`world-${regionId}`);
        // R07: background first, on its own. It used to wait behind every
        // decor/POI texture in the same Loader batch, so under load the
        // last regions (storm/temple) were still on legacy art long
        // after entry while earlier regions had already swapped.
        const bgData = bWorldBgData(regionId);
        if (bgData && !this.textures.exists(bWorldBgKey(regionId))) {
          await this.loadTexturesQueued([[bWorldBgKey(regionId), bgData]], true);
        }
        this.swapWorldRegionBg(regionId);
        await Promise.all([loadBAssetPack(`world-${regionId}`),
          loadBAssetPack('world-shared')]);
        const heroIdx = REGIONS.findIndex(r => r.id === regionAtY(this.save.y).id);
        const thisIdx = REGIONS.findIndex(r => r.id === regionId);
        if (Math.abs(thisIdx - heroIdx) > 1) return;
        const queue: Array<[string, string]> = [];
        for (const tex of worldRegionTextureKeys(regionId)) {
          const data = bWorldObjData(tex);
          if (data && !this.textures.exists(tex)) queue.push([tex, data]);
        }
        if (queue.length) await this.loadTexturesQueued(queue);
        this.swapWorldRegion(regionId);
        this.evictFarWorldRegions(regionAtY(this.save.y).id);
      } finally {
        this.worldLoading.delete(regionId);
      }
    })();
  }
  // R07: fit a region background without non-uniform stretch. The crop
  // rectangle takes the region aspect ratio from the centre of the source
  // (full frame when the source already matches, as every B original
  // does), then scales uniformly to the region plate. World coordinates,
  // region bounds and the original bytes are unchanged.
  fitRegionBg(img: Phaser.GameObjects.Image, region: RegionDef): void {
    const src = img.texture.getSourceImage() as HTMLImageElement;
    const rh = region.y1 - region.y0;
    const target = WORLD_W / rh;
    const iw = src.width || WORLD_W, ih = src.height || rh;
    let cw = iw, ch = Math.round(iw / target);
    if (ch > ih) { ch = ih; cw = Math.round(ih * target); }
    img.setCrop(Math.round((iw - cw) / 2), Math.round((ih - ch) / 2), cw, ch);
    img.setPosition(0, region.y0);
    img.setDisplaySize(WORLD_W, rh);
  }
  swapWorldRegionBg(regionId: string): boolean {
    const region = REGIONS.find(r => r.id === regionId);
    const bgImg = this.bgImages.get(regionId);
    if (!region || !bgImg || !this.textures.exists(bWorldBgKey(regionId))) return false;
    if (bgImg.texture.key !== bWorldBgKey(regionId)) {
      bgImg.setTexture(bWorldBgKey(regionId));
      this.fitRegionBg(bgImg, region);
      bgImg.clearTint();
    }
    return true;
  }
  swapWorldRegion(regionId: string): void {
    const region = REGIONS.find(r => r.id === regionId);
    if (!region) return;
    const bgOk = this.swapWorldRegionBg(regionId);
    for (const img of this.decor) {
      if (!img.active || img.getData('isPoi') || img.getData('worldTex')) continue;
      if (regionAtY(img.y).id !== regionId) continue;
      const tex = worldDecorTexture(regionId, img.getData('legacyKey') as string);
      if (!tex || !this.textures.exists(tex)) continue;
      const h = (img.getData('objH') as number) || 100;
      img.setTexture(tex);
      img.setScale((h * 0.85) / img.height);
      img.clearTint(); img.setAlpha(1);
      img.setData('worldTex', tex);
    }
    for (const poi of this.pois) {
      if (poi.regionId !== regionId || poi.monsterId) continue;
      if (poi.kind === 'npc' || poi.kind === 'boss' || poi.kind === 'monster') continue;
      const tex = worldPoiTexture(regionId, poi.kind, poi.id);
      if (!tex || !this.textures.exists(tex)) continue;
      if (poi.sprite.getData('worldTex') === tex) continue;
      const h = (poi.sprite.getData('poiH') as number) || 72;
      poi.sprite.setTexture(tex);
      poi.sprite.setScale((h * 0.85) / poi.sprite.height);
      poi.sprite.clearTint(); poi.sprite.setAlpha(1);
      poi.sprite.setData('worldTex', tex);
    }
    // R07: never mark applied while the B background is missing; the
    // next entry retries instead of keeping legacy art forever.
    if (bgOk) this.worldApplied.add(regionId);
  }
  heroAnim(state: AnimState): void {
    if (this.heroAnimState === state && (state === 'idle' || state === 'walk' || state === 'run')) return;
    this.heroAnimState = state;
    this.playChar(this.heroSprite, state, state === 'idle' || state === 'walk' || state === 'run');
  }
  particleScale(): number { return this.effectiveQuality === 'low' ? 0.35 : 1; }
  burst(x: number, y: number, color: number, count = 14, speed = 130, life = 460): void {
    const n = Math.max(2, Math.round(count * this.particleScale()));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = speed * (0.35 + Math.random() * 0.85);
      const c = this.fxTrack(this.add.circle(x, y, 2 + Math.random() * 3.5, color, 0.95).setDepth(5950));
      this.tweens.add({ targets: c, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.7 + 26,
        alpha: 0, scale: 0.3, duration: life * (0.7 + Math.random() * 0.6),
        ease: 'Quad.easeOut', onComplete: () => this.fxDrop(c) });
    }
  }
  shockwave(x: number, y: number, color = 0xffe9b0, radius = 64): void {
    if (this.effectiveQuality === 'low') return;
    const ring = this.fxTrack(this.add.circle(x, y, 12, color, 0).setStrokeStyle(4, color, 0.9).setDepth(5940));
    this.tweens.add({ targets: ring, scale: radius / 12, alpha: 0, duration: 340,
      ease: 'Quad.easeOut', onComplete: () => this.fxDrop(ring) });
  }
  hitStop(ms: number): void {
    if (this.effectiveQuality === 'low' || ms <= 0) return;
    const speed = this.inBattle ? this.effectiveBattleSpeed() : 1;
    const scale = battleSpeedFactor(speed);
    this.tweens.timeScale = 0.06 * scale; this.time.timeScale = 0.06 * scale; this.anims.globalTimeScale = 0.06 * scale;
    if (this.hitStopTimer !== null) window.clearTimeout(this.hitStopTimer);
    this.hitStopTimer = window.setTimeout(() => {
      const s = this.inBattle ? battleSpeedFactor(this.effectiveBattleSpeed()) : 1;
      this.tweens.timeScale = s; this.time.timeScale = s; this.anims.globalTimeScale = s; this.hitStopTimer = null;
    }, scaleBattleMs(ms, speed));
  }
  shakeFx(duration: number, intensity: number): void {
    if (!this.save.shakeFx) return;
    this.cameras.main.shake(duration, intensity * (this.effectiveQuality === 'low' ? 0.5 : 1));
  }
  projectile(x1: number, y1: number, x2: number, y2: number, color: number): Promise<void> {
    const orb = this.fxTrack(this.add.circle(x1, y1, 9, color, 0.95).setDepth(5960));
    const glow = this.fxTrack(this.add.circle(x1, y1, 17, color, 0.3).setDepth(5959));
    return new Promise(resolve => {
      this.tweens.add({ targets: [orb, glow], x: x2, y: y2, duration: 230,
        ease: 'Quad.easeIn',
        onUpdate: () => { if (this.effectiveQuality === 'high' && Math.random() < 0.7) this.burst(orb.x, orb.y, color, 1, 22, 260); },
        onComplete: () => { this.fxDrop(orb); this.fxDrop(glow); this.burst(x2, y2, color, 16, 120); resolve(); } });
    });
  }
  addObj(key: string, x: number, y: number, h: number, collideR = 0): Phaser.GameObjects.Image {
    if (collideR > 0) this.add.ellipse(x, y - 4, collideR * 1.9, collideR * 0.55, 0x000000, 0.22).setDepth(y - 1);
    const img = this.add.image(x, y, key).setOrigin(0.5, 1);
    if (!this.textures.exists(key)) img.setAlpha(0); // deferred: swapDeferredTextures restores
    img.setScale((h * 0.85) / img.height); img.setDepth(y);
    img.setData('legacyKey', key); img.setData('objH', h);
    this.decor.push(img); this.decorPts.push({ key, x, y });
    if (collideR > 0) this.obstacles.push({ x, y: y - 6, r: collideR });
    return img;
  }
  addLabel(x: number, y: number, text: string, color = '#ffffff', size = 15): Phaser.GameObjects.Text {
    return this.add.text(x, y, text, {
      fontFamily: '"Pretendard Variable", Pretendard, "Malgun Gothic", sans-serif', fontSize: `${size}px`, fontStyle: '600',
      color, stroke: '#1c2b1c', strokeThickness: 4,
    }).setOrigin(0.5, 0).setDepth(y + 500);
  }
  relayoutNamePlates(): void {
    this.heroName?.relayout();
    for (const p of this.pois) if (p.label instanceof NamePlate) p.label.relayout();
    for (const f of this.foes) f.name?.relayout();
    for (const a of this.allies) a.nameText?.relayout();
    for (const r of this.remoteSprites.values()) r.label?.relayout();
  }
  addNamePlate(x: number, y: number, text: string, depth?: number): NamePlate {
    const p = new NamePlate(this, x, y, text);
    p.setDepth(depth ?? (y + 500));
    return p;
  }
  // 승인 #field/#battle 모두 플레이어 HP 바(.actor.player .hp 58×5 green)를 표시한다.
  drawHeroHpBar(): void {
    if (!this.heroBar) return;
    const st = this.stats();
    const top = 6 + (this.heroName?.height ?? 21) + PLATE.gap * this.cssK();
    this.heroBar.clear();
    this.drawHpBar(this.heroBar, 0, top, PLATE.hpW, this.save.hp / st.maxHp, PLATE.hpHero);
  }
  // HOLD 844×390: 상호작용 버튼("리아와 대화하기")이 플레이어 이름표·HP 바와 겹치면
  // (가로 소형 화면) 같은 높이에서 안전한 좌/우 위치로 비킨다 — 이름표·HP 바는 그대로.
  heroPlateCssBox(): { x: number; y: number; w: number; h: number } | null {
    if (!this.heroName) return null;
    const view = this.cameras.main.worldView;
    if (!view.width || !window.innerWidth || !window.innerHeight) return null;
    const sx = window.innerWidth / view.width, sy = window.innerHeight / view.height;
    const k = this.cssK();
    const w = Math.max(this.heroName.width, PLATE.hpW * k);
    const h = this.heroName.height + (PLATE.gap + PLATE.hpH) * k;
    return { x: (this.hero.x - w / 2 - view.x) * sx, y: (this.hero.y + 6 - view.y) * sy, w: w * sx, h: h * sy };
  }
  placeInteractBtn(btn: HTMLElement): void {
    btn.classList.remove('avoid-plate', 'avoid-plate-left');
    const p = this.heroPlateCssBox();
    if (!p) return;
    const hit = (r: DOMRect) => r.left < p.x + p.w && r.right > p.x && r.top < p.y + p.h && r.bottom > p.y;
    if (!hit(btn.getBoundingClientRect())) return;
    btn.classList.add('avoid-plate');
    if (!hit(btn.getBoundingClientRect())) return;
    btn.classList.remove('avoid-plate');
    btn.classList.add('avoid-plate-left');
    if (!hit(btn.getBoundingClientRect())) return;
    btn.classList.remove('avoid-plate-left');
  }
  // 승인 .actor .hp 와 동일: 트랙 #3b4a38 5px radius 3, 채움 색만 캐릭터/적 구분.
  cssK(): number {
    const canvas = this.game?.canvas as HTMLCanvasElement | undefined;
    const cw = canvas?.clientWidth || 0;
    return cw > 0 && this.scale.width > 0 ? this.scale.width / cw : 1;
  }
  drawHpBar(g: Phaser.GameObjects.Graphics, cx: number, top: number, bwCss: number, ratio: number, fill: number): void {
    const k = this.cssK();
    const bw = bwCss * k, h = PLATE.hpH * k, rad = PLATE.hpRadius * k;
    const r = Math.max(0, Math.min(1, ratio));
    g.fillStyle(PLATE.hpBg, 1); g.fillRoundedRect(cx - bw / 2, top, bw, h, rad);
    if (r > 0) {
      const fw = bw * r;
      g.fillStyle(fill, 1); g.fillRoundedRect(cx - bw / 2, top, fw, h, Math.min(rad, fw / 2));
    }
  }
  addPoi(kind: Poi['kind'], x: number, y: number, spriteKey: string, h: number,
         label: string, monsterId?: string, count = 1,
         opts: { id?: string; elite?: boolean; npcName?: string; tint?: number; affixes?: AffixId[] } = {}): Poi {
    const monsterDef = monsterId ? MONSTERS[monsterId] : undefined;
    let poiShadow: Phaser.GameObjects.Ellipse | undefined;
    if (monsterDef || CHAR_KEYS.has(spriteKey)) {
      poiShadow = this.add.ellipse(x, y - 2, h * 0.52, h * 0.16, 0x000000, 0.28).setDepth(y - 1);
    }
    const sprite = monsterDef
      ? this.makeMonsterChar(monsterDef, x, y, Math.round(h * 0.88), ['idle', 'attack', 'hit', 'defeat'], false)
      : CHAR_KEYS.has(spriteKey)
        ? this.makeChar(spriteKey, x, y, Math.round(h * 0.88), ['idle', 'attack', 'hit', 'defeat'])
        : (this.addObj(spriteKey, x, y, h) as unknown as Phaser.GameObjects.Sprite);
    sprite.setDepth(y);
    sprite.setData('isPoi', true); sprite.setData('poiKind', kind);
    sprite.setData('poiId', opts.id); sprite.setData('poiH', h);
    // Stage 21 3차 [21-3]: 전용 NPC 원화는 틴트하지 않는다(틴트는 폴백/장식 용도로만 유지).
    if (!monsterDef && opts.tint && !(kind === 'npc' && isNpcArtTextureKey(spriteKey))) sprite.setTint(opts.tint);
    // Monster/boss nameplates sit above the sprite head (feet anchor y,
    // sprite height h*0.88) so they never overlap the hero standing at
    // the feet; other POI labels stay below the object.
    const lblY = kind === 'monster' || kind === 'boss' ? y - Math.round(h * 0.88) - 28 : y + 4;
    // 승인 468b2222 .name 플레이트: NPC·몬스터·보스 이름표. 상호작용 오브젝트 라벨은 기존 라벨 유지.
    const isPlate = kind === 'monster' || kind === 'boss' || kind === 'npc';
    const lbl: Poi['label'] = isPlate ? this.addNamePlate(x, lblY, label) : this.addLabel(x, lblY, label, '#ffe9b0');
    const poi: Poi = { kind, x, y, monsterId, count, sprite, label: lbl, shadow: poiShadow, alive: true, respawnAt: 0,
      cooldownUntil: this.time.now + 4000, id: opts.id, elite: opts.elite, npcName: opts.npcName, affixes: opts.affixes,
      regionId: regionAtY(y).id, labelBaseY: lblY };
    this.pois.push(poi);
    return poi;
  }

  create(): void {
    performance.mark('sr:create-start');
    audio.bindDocument(document as unknown as { hidden: boolean; addEventListener(type: string, listener: () => void): void });
    audio.bindGesture(window as unknown as { addEventListener(type: string, listener: () => void, options?: unknown): void },
      () => !document.body.classList.contains('title-on'));
    audio.setEnabled(this.save.sound);
    this.updateAudioScene();
    this.online = new OnlineClient(this.save.serverUrl.includes('supabase.co')
      ? new SupabaseAdapter(this.save.serverUrl)
      : this.save.serverUrl
        ? new WebSocketAdapter(this.save.serverUrl)
        : new LocalAdapter(new LocalAuthoritativeServer(browserStore())));
    if (this.save.serverUrl) {
      // Render free tier may need ~1min to wake; play continues offline meanwhile.
      window.setTimeout(() => this.toast('온라인 서버 깨우는 중… (최대 1분)'), 1200);
    }
    void this.online.send({ type: 'snapshot' }).then(r => {
      if (!r.ok && this.online.adapter.kind === 'websocket') { this.fallbackToLocal(); return; }
      if (r.snapshot?.me) {
        this.online.account = { accountId: r.snapshot.me.accountId, name: r.snapshot.me.name,
          friendCode: this.save.onlineFriendCode };
      }
    });
    // Stage 14.5: Kakao link + Supabase cloud save (optional, guest play untouched).
    this.initCloudSave();
    // ground: hand-painted field map as world base
    const bg = this.add.image(0, 0, 'bg-field').setOrigin(0, 0).setDepth(-1000);
    this.fitRegionBg(bg, REGIONS[0]);
    this.bgImages.set('meadow', bg);
    // Phase 3 region terrain: one proportional crop per region (no mirrored seam)
    // r126: dedicated plates for Lv.200 regions (tint fallback retired).
    const regionBg: Record<string, [string, number?]> = { forest: ['bg-forest'], desert: ['bg-desert'], snow: ['bg-snow'],
      dungeon: ['bg-dungeon'], canyon: ['bg-canyon'], ruins: ['bg-ruins'], plateau: ['bg-plateau'],
      citadel: ['bg-citadel'], trench: ['bg-trench'], forge: ['bg-forge'],
      storm: ['bg-storm'], temple: ['bg-temple'] };
    for (const region of REGIONS.slice(1)) {
      const [tex, tint] = regionBg[region.id] ?? ['bg-field'];
      const img = this.add.image(0, region.y0, tex).setOrigin(0, 0).setDepth(-1000);
      this.fitRegionBg(img, region);
      if (tint) img.setTint(tint);
      this.bgImages.set(region.id, img);
    }
    const startRegion = regionAtY(this.save.y);
    this.cameras.main.setBounds(0, startRegion.y0, WORLD_W, startRegion.y1 - startRegion.y0);
    this.cameras.main.setBackgroundColor('#79b657');

    // ---- village (north-west meadow) ----
    this.addObj('obj-cottage', 285, 760, 215, 78);
    this.addObj('obj-cottage', 585, 700, 185, 66);
    this.addObj('obj-well', 440, 905, 105, 40);
    this.addObj('obj-signpost', 520, 1010, 95, 14);
    this.addObj('obj-lighthouse', 845, 640, 300, 62);
    // ---- nature dressing / obstacles ----
    const nature: Array<[string, number, number, number, number]> = [
      ['obj-pine', 150, 560, 150, 30], ['obj-tree', 700, 830, 140, 34],
      ['obj-pine', 980, 760, 160, 32], ['obj-tree', 180, 1180, 150, 36],
      ['obj-pine', 1320, 1080, 170, 34], ['obj-tree', 1180, 1420, 150, 36],
      ['obj-pine', 260, 1620, 160, 32], ['obj-rock', 760, 1180, 95, 44],
      ['obj-rock', 520, 1850, 110, 50], ['obj-pine', 1400, 1750, 170, 34],
      ['obj-tree', 150, 2050, 160, 38], ['obj-pine', 640, 2150, 150, 32],
      ['obj-bush', 360, 1120, 70, 0], ['obj-flowers', 640, 960, 80, 0],
      ['obj-flowers', 300, 1400, 90, 0], ['obj-mushroom', 880, 1330, 70, 0],
      ['obj-bush', 1050, 1850, 80, 0], ['obj-flowers', 480, 2050, 90, 0],
      ['obj-stump', 900, 1000, 70, 26], ['obj-bush', 1250, 1250, 75, 0],
    ];
    for (const [k, x, y, h, r] of nature) this.addObj(k, x, y, h, r);
    // r126: dedicated region props (non-colliding dressing, entrance sightlines kept clear)
    const regionProps: Array<[string, number, number, number]> = [
      ['obj-moon-crystal', 320, 10820, 120], ['obj-moon-crystal', 1260, 11380, 100],
      ['obj-coral-pearl', 330, 11990, 110], ['obj-coral-pearl', 1250, 12560, 95],
      ['obj-anvil', 330, 13160, 105], ['obj-anvil', 1260, 13730, 95],
      ['obj-storm-rod', 330, 14330, 140], ['obj-storm-rod', 1260, 14900, 120],
      ['obj-temple-pillar', 330, 15500, 150], ['obj-temple-pillar', 1260, 16070, 135],
    ];
    for (const [k, x, y, h] of regionProps) this.addObj(k, x, y, h, 0);
    // r86: meadow pond removed (user) — portal path must stay open.
    // Non-colliding dressing where the pond used to be.
    this.addObj('obj-flowers', 950, 2050, 90, 0); this.addObj('obj-bush', 1150, 2150, 85, 0);
    this.addObj('obj-flowers', 820, 2220, 80, 0); this.addObj('obj-bush', 1050, 1960, 75, 0);

    // ---- POIs ----
    this.addPoi('npc', 455, 965, 'comp-ria', 78, '리아'); // village Ria reuses approved Ria original; guide NPCs keep npc-girl
    this.addPoi('lighthouse', 845, 655, 'prop-portal', 1, '룬 등대').sprite.setVisible(false);
    this.addPoi('monster', 720, 1280, 'foe-slime-b', 62, '이끼 슬라임', 'slime', 2);
    this.addPoi('monster', 430, 1520, 'foe-shroom-b', 70, '버섯 요정', 'shroom', 2);
    this.addPoi('monster', 980, 1620, 'foe-wolf-b', 76, '초원 늑대', 'wolf', 2);
    this.addPoi('monster', 330, 1880, 'foe-slime-b', 62, '이끼 슬라임', 'slime', 3);
    this.addPoi('monster', 1180, 1420, 'foe-meadow-fox', 68, '새벽 여우', 'meadowFox', 2);
    this.addPoi('boss', 1075, 815, 'boss-ent-b', 175, '등대 수호자', 'boss', 1);
    this.addPoi('chest', 240, 1980, 'prop-chest', 72, '보물상자', undefined, 1, { id: 'meadow' });
    this.addPoi('statue', 700, 1960, 'prop-statue', 110, '여신상');
    // ---- Phase 3 regions: environment, monsters, bosses, events ----
    const tinted = (key: string, x: number, y: number, h: number, r: number, tint: number) => {
      const img = this.addObj(key, x, y, h, r); img.setTint(tint); return img;
    };
    // entrance dressing so each region reads immediately on arrival
    tinted('obj-flowers', 500, 2860, 85, 0, 0xb8ffd0); tinted('obj-bush', 1080, 2880, 90, 0, 0x5fbf7d);
    tinted('obj-rock', 480, 4030, 105, 48, 0xffd28a); tinted('obj-bush', 1100, 4050, 85, 0, 0xd9a95c);
    tinted('obj-pine', 470, 5200, 165, 34, 0xd9f3ff); tinted('obj-rock', 1100, 5220, 110, 50, 0xe8f7ff);
    tinted('obj-mushroom', 470, 6370, 90, 0, 0xc9a7ff); tinted('obj-rock', 1080, 6390, 120, 54, 0x8d7bb8);
    tinted('obj-rock', 480, 7540, 130, 58, 0xe08a5a); tinted('obj-mushroom', 1090, 7560, 90, 0, 0xffb37a);
    tinted('obj-rock', 480, 8710, 130, 58, 0x9a86c9); tinted('obj-mushroom', 1090, 8730, 90, 0, 0xd8b8ff);
    tinted('obj-rock', 480, 9880, 130, 58, 0x5a7ab8); tinted('obj-mushroom', 1090, 9900, 90, 0, 0xa8d8ff);
    // forest (2340-3510)
    tinted('obj-pine', 180, 2580, 190, 38, 0x7fd69a); tinted('obj-tree', 1320, 2620, 180, 40, 0x69c98a);
    tinted('obj-mushroom', 360, 2920, 95, 0, 0x9fffe0); tinted('obj-bush', 1180, 3020, 95, 0, 0x5fbf7d);
    tinted('obj-pine', 240, 3320, 185, 38, 0x7fd69a); tinted('obj-rock', 1260, 3340, 110, 50, 0x8fb8a0);
    tinted('obj-flowers', 620, 3180, 90, 0, 0xb8ffd0);
    this.addPoi('npc', 560, 2580, 'npc-noa', 78, '숲지기 노아', undefined, 1, { id: 'noa', npcName: '숲지기 노아' });
    this.addPoi('monster', 420, 2820, 'foe-forest-plant', 78, '숲 식인꽃', 'forestPlant', 2);
    this.addPoi('monster', 1050, 2920, 'foe-goblin-b', 76, '숲 고블린', 'forestGoblin', 2);
    this.addPoi('monster', 650, 3180, 'foe-forest-wolf', 82, '그림자 늑대', 'forestWolf', 2);
    this.addPoi('monster', 1240, 2720, 'foe-goblin-b', 88, '★ 정예 숲 고블린', 'forestGoblin', 1, { elite: true });
    this.addPoi('boss', 780, 3280, 'boss-forest-ent', 190, '숲의 고대 엔트', 'forestBoss', 1);
    this.addPoi('chest', 250, 3420, 'prop-chest', 72, '숲 보물상자', undefined, 1, { id: 'forest' });
    this.addPoi('event', 1220, 3180, 'obj-tree', 105, '빛나는 고목', undefined, 1, { id: 'forest_tree', tint: 0x9fffe0 });
    this.addPoi('gather', 330, 3060, 'obj-mushroom', 72, '룬 버섯 채집', undefined, 1, { id: 'forest_gather', tint: 0x9fffe0 });
    this.addPoi('statue', 980, 2580, 'prop-statue', 105, '숲 여신상', undefined, 1, { tint: 0xb8ffc4 });
    // desert (3510-4680)
    tinted('obj-rock', 200, 3780, 130, 58, 0xffd28a); tinted('obj-stump', 1300, 3820, 95, 34, 0xe8b96b);
    tinted('obj-rock', 1180, 4220, 145, 64, 0xffcf87); tinted('obj-bush', 300, 4380, 85, 0, 0xd9a95c);
    tinted('obj-signpost', 620, 4020, 100, 14, 0xffe0a3); tinted('obj-flowers', 900, 4420, 80, 0, 0xffd28a);
    this.addPoi('npc', 560, 3760, 'npc-sera', 78, '유적학자 세라', undefined, 1, { id: 'sera', npcName: '유적학자 세라' });
    this.addPoi('monster', 430, 4020, 'foe-goblin-b', 78, '모래 고블린', 'desertGoblin', 2);
    this.addPoi('monster', 1080, 4100, 'foe-skeleton-b', 82, '유적 해골병', 'desertSkeleton', 2);
    this.addPoi('monster', 650, 4380, 'foe-plant-b', 86, '선인장 식인꽃', 'desertPlant', 2);
    this.addPoi('monster', 1280, 3920, 'foe-skeleton-b', 94, '★ 정예 유적 해골병', 'desertSkeleton', 1, { elite: true });
    this.addPoi('boss', 780, 4450, 'boss-sand-lich-b', 185, '모래무덤 리치', 'desertBoss', 1);
    this.addPoi('chest', 250, 4580, 'prop-chest', 72, '유적 보물상자', undefined, 1, { id: 'desert' });
    this.addPoi('event', 1240, 4380, 'obj-rock', 105, '태양 비석', undefined, 1, { id: 'desert_stone', tint: 0xffd28a });
    this.addPoi('gather', 330, 4240, 'obj-flowers', 72, '사막 꽃 채집', undefined, 1, { id: 'desert_gather', tint: 0xffc46b });
    this.addPoi('statue', 1000, 3760, 'prop-statue', 105, '사막 여신상', undefined, 1, { tint: 0xffd9a0 });
    // snow (4680-5850)
    tinted('obj-pine', 190, 4940, 190, 38, 0xd9f3ff); tinted('obj-pine', 1340, 4980, 185, 38, 0xc9ecff);
    tinted('obj-rock', 300, 5380, 125, 56, 0xe8f7ff); tinted('obj-tree', 1240, 5420, 170, 40, 0xd9f3ff);
    tinted('obj-bush', 620, 5220, 85, 0, 0xeaf9ff); tinted('obj-flowers', 980, 5560, 80, 0, 0xbfe9ff);
    this.addPoi('npc', 560, 4940, 'npc-rumi', 78, '설원 안내자 루미', undefined, 1, { id: 'rumi', npcName: '설원 안내자 루미' });
    this.addPoi('monster', 430, 5200, 'foe-wolf-b', 84, '설원 늑대', 'snowWolf', 2);
    this.addPoi('monster', 1080, 5280, 'foe-skeleton-b', 84, '얼어붙은 해골병', 'snowSkeleton', 2);
    this.addPoi('monster', 650, 5540, 'foe-shroom-b', 80, '서리 버섯 요정', 'snowShroom', 2);
    this.addPoi('monster', 1280, 5100, 'foe-wolf-b', 96, '★ 정예 설원 늑대', 'snowWolf', 1, { elite: true });
    this.addPoi('boss', 780, 5620, 'boss-ice-golem-b', 200, '빙결 골렘', 'snowBoss', 1);
    this.addPoi('chest', 250, 5760, 'prop-chest', 72, '설원 보물상자', undefined, 1, { id: 'snow' });
    this.addPoi('event', 1240, 5560, 'obj-rock', 105, '얼음 거울', undefined, 1, { id: 'snow_mirror', tint: 0xbfe9ff });
    this.addPoi('gather', 330, 5420, 'obj-mushroom', 72, '서리 약초 채집', undefined, 1, { id: 'snow_gather', tint: 0xc9f7ff });
    this.addPoi('statue', 1000, 4940, 'prop-statue', 105, '설원 여신상', undefined, 1, { tint: 0xd9f3ff });
    // dungeon (5850-7020)
    tinted('obj-rock', 200, 6120, 140, 62, 0x8d7bb8); tinted('obj-mushroom', 1320, 6160, 100, 0, 0xc9a7ff);
    tinted('obj-rock', 1220, 6600, 150, 66, 0x7d6aa8); tinted('obj-stump', 300, 6760, 95, 34, 0x9a86c9);
    tinted('obj-bush', 620, 6400, 85, 0, 0x6b4fa1);
    this.addPoi('npc', 560, 6120, 'npc-eve', 78, '심연 기록자 이브', undefined, 1, { id: 'eve', npcName: '심연 기록자 이브' });
    this.addPoi('monster', 430, 6380, 'foe-skeleton-b', 88, '심연 해골기사', 'dungeonSkeleton', 2);
    this.addPoi('monster', 1080, 6460, 'foe-goblin-b', 82, '룬 고블린', 'dungeonGoblin', 2);
    this.addPoi('monster', 650, 6720, 'foe-plant-b', 92, '심연 식인꽃', 'dungeonPlant', 2);
    this.addPoi('monster', 1280, 6280, 'foe-skeleton-b', 100, '★ 정예 심연 해골기사', 'dungeonSkeleton', 1, { elite: true });
    this.addPoi('boss', 780, 6790, 'boss-abyss-b', 205, '심연의 룬 군주', 'dungeonBoss', 1);
    this.addPoi('chest', 250, 6920, 'prop-chest', 72, '심연 보물상자', undefined, 1, { id: 'dungeon' });
    this.addPoi('event', 1240, 6720, 'obj-rock', 110, '심연 룬석', undefined, 1, { id: 'dungeon_rune', tint: 0xc9a7ff });
    this.addPoi('gather', 330, 6580, 'obj-rock', 72, '심연 수정 채집', undefined, 1, { id: 'dungeon_gather', tint: 0xc9a7ff });
    this.addPoi('statue', 1000, 6120, 'prop-statue', 110, '심연 여신상', undefined, 1, { tint: 0xc9a7ff });
    this.addPoi('dungeon', 1240, 6220, 'prop-portal', 110, '룬 심연 던전 입장', undefined, 1, { id: 'abyss_dungeon' });
    // canyon (7020-8190) — Phase 8 END-001 first region, recommended Lv.20
    tinted('obj-rock', 190, 7300, 170, 72, 0xc96a42); tinted('obj-rock', 1360, 7340, 180, 76, 0xb85c38);
    tinted('obj-rock', 260, 7860, 150, 64, 0xd97a4e); tinted('obj-stump', 1280, 7900, 95, 34, 0xa85a38);
    tinted('obj-bush', 620, 7580, 85, 0, 0xc9854d); tinted('obj-flowers', 960, 7980, 80, 0, 0xffb37a);
    this.addPoi('npc', 560, 7300, 'npc-ren', 78, '협곡 탐사자 렌', undefined, 1, { id: 'ren', npcName: '협곡 탐사자 렌' });
    this.addPoi('monster', 430, 7560, 'foe-goblin-b', 84, '협곡 약탈자', 'canyonGoblin', 2);
    this.addPoi('monster', 1080, 7640, 'foe-skeleton-b', 90, '협곡 룬 기사', 'canyonSkeleton', 2);
    this.addPoi('monster', 650, 7900, 'foe-plant-b', 94, '붉은 룬 식인꽃', 'canyonPlant', 2);
    this.addPoi('monster', 1280, 7460, 'foe-skeleton-b', 102, '★ 정예 협곡 룬 기사', 'canyonSkeleton', 1, { elite: true });
    this.addPoi('boss', 780, 7970, 'boss-golem-b', 215, '협곡의 룬 거신', 'canyonBoss', 1);
    this.addPoi('chest', 250, 8100, 'prop-chest', 72, '협곡 보물상자', undefined, 1, { id: 'canyon' });
    this.addPoi('event', 1240, 7900, 'obj-rock', 110, '협곡 룬 비석', undefined, 1, { id: 'canyon_stone', tint: 0xffb37a });
    this.addPoi('gather', 330, 7760, 'obj-rock', 72, '협곡 룬 수정 채집', undefined, 1, { id: 'canyon_gather', tint: 0xffb37a });
    this.addPoi('statue', 1000, 7300, 'prop-statue', 110, '협곡 여신상', undefined, 1, { tint: 0xffc9a3 });
    // ruins (8190-9360) — Phase 8 END-001 second region, recommended Lv.30
    tinted('obj-rock', 190, 8470, 170, 72, 0x7d6aa8); tinted('obj-rock', 1360, 8510, 180, 76, 0x6b5578);
    tinted('obj-stump', 260, 9030, 110, 38, 0x8d7bb8); tinted('obj-rock', 1280, 9070, 150, 64, 0x7d6aa8);
    tinted('obj-bush', 620, 8750, 85, 0, 0x6b5578); tinted('obj-flowers', 960, 9150, 80, 0, 0xd8b8ff);
    this.addPoi('npc', 560, 8470, 'npc-sein', 78, '폐허 기록자 세인', undefined, 1, { id: 'sein', npcName: '폐허 기록자 세인' });
    this.addPoi('monster', 430, 8730, 'foe-skeleton-b', 90, '황혼 기사 망령', 'ruinsSkeleton', 2);
    this.addPoi('monster', 1080, 8810, 'foe-goblin-b', 86, '폐허 약탈자', 'ruinsGoblin', 2);
    this.addPoi('monster', 650, 9070, 'foe-plant-b', 96, '황혼 룬 식인꽃', 'ruinsPlant', 2);
    this.addPoi('monster', 1280, 8630, 'foe-skeleton-b', 104, '★ 정예 황혼 기사 망령', 'ruinsSkeleton', 1, { elite: true });
    this.addPoi('boss', 780, 9140, 'boss-lich', 220, '황혼의 폐허 군주', 'ruinsBoss', 1);
    this.addPoi('chest', 250, 9270, 'prop-chest', 72, '폐허 보물상자', undefined, 1, { id: 'ruins' });
    this.addPoi('event', 1240, 9070, 'obj-rock', 110, '황혼 룬 비석', undefined, 1, { id: 'ruins_stone', tint: 0xd8b8ff });
    this.addPoi('gather', 330, 8930, 'obj-rock', 72, '황혼 룬 수정 채집', undefined, 1, { id: 'ruins_gather', tint: 0xd8b8ff });
    this.addPoi('statue', 1000, 8470, 'prop-statue', 110, '폐허 여신상', undefined, 1, { tint: 0xd8b8ff });
    // plateau (9360-10530) — Phase 8 END-001 third region, recommended Lv.70
    tinted('obj-rock', 190, 9640, 170, 72, 0x4a6a9a); tinted('obj-pine', 1360, 9680, 185, 38, 0x8fc9ff);
    tinted('obj-rock', 260, 10200, 150, 64, 0x5a7ab8); tinted('obj-pine', 1280, 10240, 180, 38, 0xa8d8ff);
    tinted('obj-bush', 620, 9920, 85, 0, 0x3d5a8a); tinted('obj-flowers', 960, 10320, 80, 0, 0xa8d8ff);
    this.addPoi('npc', 560, 9640, 'npc-luna', 78, '별빛 관측자 루나', undefined, 1, { id: 'luna', npcName: '별빛 관측자 루나' });
    this.addPoi('monster', 430, 9900, 'foe-skeleton-b', 92, '별빛 기사 망령', 'plateauSkeleton', 2);
    this.addPoi('monster', 1080, 9980, 'foe-goblin-b', 88, '고원 약탈자', 'plateauGoblin', 2);
    this.addPoi('monster', 650, 10240, 'foe-plant-b', 98, '별꽃 식인꽃', 'plateauPlant', 2);
    this.addPoi('monster', 1280, 9800, 'foe-skeleton-b', 106, '★ 정예 별빛 기사 망령', 'plateauSkeleton', 1, { elite: true });
    this.addPoi('boss', 780, 10310, 'boss-abyss-b', 225, '별의 파수꾼', 'plateauBoss', 1);
    this.addPoi('chest', 250, 10440, 'prop-chest', 72, '고원 보물상자', undefined, 1, { id: 'plateau' });
    this.addPoi('event', 1240, 10240, 'obj-rock', 110, '별빛 관측 비석', undefined, 1, { id: 'plateau_stone', tint: 0xa8d8ff });
    this.addPoi('gather', 330, 10100, 'obj-rock', 72, '별결정 채집', undefined, 1, { id: 'plateau_gather', tint: 0xa8d8ff });
    this.addPoi('statue', 1000, 9640, 'prop-statue', 110, '고원 여신상', undefined, 1, { tint: 0xa8d8ff });
    // Lv.200: five endgame regions generated from data (spec POI offsets).
    {
      const eliteSpec: Record<string, [string, AffixId[]]> = {
        citadel: ['citadelKnight', ['ironhide']], trench: ['trenchGuide', ['summoner']],
        forge: ['forgeGolem', ['frenzy']], storm: ['stormDrummer', ['warded']],
        temple: ['templeKnight', ['regen', 'ironhide']],
      };
      const decoTint: Record<string, number> = { citadel: 0xb9c4ff, trench: 0x5fe0d0, forge: 0xff9a3a, storm: 0xd8d0ff, temple: 0xffe9a8 };
      for (const region of REGIONS.filter(r => (r.levelCap ?? 0) >= 120)) {
        const y0 = region.y0, y1 = region.y1, tint = decoTint[region.id];
        tinted('obj-rock', 190, y0 + 300, 170, 72, tint); tinted('obj-pine', 1360, y0 + 320, 185, 38, tint);
        tinted('obj-rock', 260, y0 + 940, 150, 64, tint); tinted('obj-bush', 620, y0 + 700, 85, 0, tint);
        // Stage 21 3차 [21-3]: Lv.200 5개 지역 안내 NPC도 전용 원화 키(‘npc-<지역>’)를 쓴다.
        this.addPoi('npc', 560, y0 + 280, npcTextureKey(region.id as NpcArtId), 78, region.npcName ?? '안내자', undefined, 1,
          { id: `${region.id}_npc`, npcName: region.npcName });
        const normals = Object.values(MONSTERS).filter(m => m.regionId === region.id && m.id !== region.bossId
          && !['raidAstel', 'towerMirror'].includes(m.id));
        const spots: Array<[number, number]> = [[430, 540], [1080, 620], [650, 880], [900, 760], [300, 700]];
        normals.forEach((m, i) => {
          const [x, dy] = spots[i % spots.length];
          this.addPoi('monster', x, y0 + dy, m.sprite, Math.round(88 * (m.scale ?? 1)), m.name, m.id, 2);
        });
        const [eliteId, affixes] = eliteSpec[region.id];
        const em = MONSTERS[eliteId];
        this.addPoi('monster', 1280, y0 + 440, em.sprite, 112, `★ ${affixes.map(a => AFFIXES[a].name).join(' ')} ${em.name}`,
          eliteId, 1, { elite: true, affixes });
        const boss = MONSTERS[region.bossId];
        this.addPoi('boss', 780, y1 - 220, boss.sprite, 230, boss.name, boss.id, 1);
        this.addPoi('chest', 250, y1 - 90, 'prop-chest', 72, `${region.name} 보물상자`, undefined, 1, { id: region.id });
        this.addPoi('event', 1240, y1 - 290, 'obj-rock', 110, `${region.name} 비석`, undefined, 1, { id: `${region.id}_stone`, tint });
        this.addPoi('gather', 330, y0 + 740, 'obj-rock', 72, `${region.name} 채집`, undefined, 1, { id: `${region.id}_gather`, tint });
        this.addPoi('statue', 1000, y0 + 280, 'prop-statue', 110, `${region.name} 여신상`, undefined, 1, { tint });
        if (region.id === 'temple') {
          // Stage 21 batch2 [21-1]: entrance (780,15640)과 160px 분리 — 라벨 겹침 없음.
          this.addPoi('event', TEMPLE_RAID_ALTAR_OFFSET.x, y0 + TEMPLE_RAID_ALTAR_OFFSET.dy, 'prop-portal', 110, '태초신 제단 (주간 레이드)', undefined, 1, { id: 'raid_altar', tint: 0xffd76a });
        }
      }
    }
    // r86: denser field monsters (2 extra spawns per region)
    const extraSpawns: Array<[number, number, string, string, string]> = [
      [560, 1750, 'foe-slime-b', '이끼 슬라임', 'slime'], [1180, 1900, 'foe-wolf-b', '초원 늑대', 'wolf'],
      [520, 3050, 'foe-forest-plant', '숲 식인꽃', 'forestPlant'], [1150, 2650, 'foe-goblin-b', '숲 고블린', 'forestGoblin'],
      [540, 4250, 'foe-goblin-b', '모래 고블린', 'desertGoblin'], [1120, 3850, 'foe-skeleton-b', '유적 해골병', 'desertSkeleton'],
      [540, 5400, 'foe-wolf-b', '설원 늑대', 'snowWolf'], [1120, 5020, 'foe-shroom-b', '서리 버섯 요정', 'snowShroom'],
      [540, 6570, 'foe-skeleton-b', '심연 해골기사', 'dungeonSkeleton'], [1120, 6190, 'foe-goblin-b', '룬 고블린', 'dungeonGoblin'],
      [540, 7740, 'foe-goblin-b', '협곡 약탈자', 'canyonGoblin'], [1120, 7360, 'foe-skeleton-b', '협곡 룬 기사', 'canyonSkeleton'],
      [540, 8910, 'foe-skeleton-b', '황혼 기사 망령', 'ruinsSkeleton'], [1120, 8530, 'foe-goblin-b', '폐허 약탈자', 'ruinsGoblin'],
      [540, 10080, 'foe-skeleton-b', '별빛 기사 망령', 'plateauSkeleton'], [1120, 9700, 'foe-goblin-b', '고원 약탈자', 'plateauGoblin'],
    ];
    for (const [x, y, tex, name, mid] of extraSpawns) this.addPoi('monster', x, y, tex, 76, name, mid, 2);
    // Later regions: more monster types (forest 4, desert/snow 5, dungeon/canyon 6, ruins 7)
    const typeSpawns: Array<[number, number, string, string, string]> = [
      [900, 3300, 'foe-forest-shroom', '안개 버섯 요정', 'forestShroom'],
      [900, 4500, 'foe-wolf-b', '사막 늑대', 'desertWolf'], [300, 4150, 'foe-shroom-b', '모래 버섯 요정', 'desertShroom'],
      [900, 5670, 'foe-goblin-b', '설원 약탈자', 'snowGoblin'], [300, 5320, 'foe-plant-b', '빙결 식인꽃', 'snowPlant'],
      [900, 6840, 'foe-wolf-b', '심연 늑대', 'dungeonWolf'], [300, 6490, 'foe-shroom-b', '룬 버섯 요정', 'dungeonShroom'], [1150, 6680, 'foe-slime-b', '심연 슬라임', 'dungeonSlime'],
      [900, 8010, 'foe-wolf-b', '협곡 늑대', 'canyonWolf'], [300, 7660, 'foe-shroom-b', '붉은 버섯 요정', 'canyonShroom'], [1150, 7850, 'foe-slime-b', '용암 슬라임', 'canyonSlime'],
      [900, 9180, 'foe-wolf-b', '황혼 늑대', 'ruinsWolf'], [300, 8830, 'foe-shroom-b', '폐허 버섯 요정', 'ruinsShroom'], [1150, 9020, 'foe-slime-b', '황혼 슬라임', 'ruinsSlime'], [520, 9250, 'boss-ent-b', '황혼 고목 정령', 'ruinsEnt'],
      [900, 10350, 'foe-wolf-b', '별빛 늑대', 'plateauWolf'], [300, 10000, 'foe-shroom-b', '별가루 버섯 요정', 'plateauShroom'], [1150, 10190, 'foe-slime-b', '별빛 슬라임', 'plateauSlime'], [520, 10420, 'boss-ent-b', '별빛 고목 정령', 'plateauEnt'], [1180, 10400, 'boss-golem-b', '별결정 골렘', 'plateauGolem'],
      // Stage 11: 도감 60종 중 필드 미출현 7종 정식 배치(지역별 1종, 입구·기존 POI와 220px 이상 이격).
      [830, 3050, 'foe-fog-owl', '안개 올빼미', 'forestOwl'],
      [830, 4200, 'foe-dune-jackal', '모래 자칼', 'desertJackal'],
      [830, 5370, 'foe-snow-hare', '눈토끼 기사', 'snowHare'],
      [830, 6540, 'foe-abyss-moth', '심연 나방', 'dungeonMoth'],
      [830, 7710, 'foe-canyon-goat', '협곡 산양', 'canyonGoat'],
      [830, 8880, 'foe-ruins-cat', '폐허 고양이 망령', 'ruinsCat'],
      [830, 10050, 'foe-plateau-deer', '별빛 사슴', 'plateauDeer'],
    ];
    for (const [x, y, tex, name, mid] of typeSpawns) this.addPoi('monster', x, y, tex, 78, name, mid, 2);
    // meadow event/gather + region portals (travel is the region gate)
    this.addPoi('event', 1240, 1320, 'obj-rock', 100, '바람의 돌', undefined, 1, { id: 'meadow_wind' });
    this.addPoi('gather', 300, 1260, 'obj-flowers', 72, '초원 약초 채집', undefined, 1, { id: 'meadow_gather' });
    for (const region of REGIONS) {
      this.addPoi('portal', region.portal.x, region.portal.y, 'prop-portal', 100,
        region.id === REGIONS[REGIONS.length - 1].id ? '지역 이동 포털' : '다음 지역 포털', undefined, 1, { id: region.id });
    }
    // boundaries are crossed through portals, not by walking into a locked region
    const boundaryTints = [0x7fd69a, 0xffd28a, 0xd9f3ff, 0x9a86c9, 0xe08a5a, 0xb79ad9, 0x8fc9ff, 0xb9c4ff, 0x5fe0d0, 0xff9a3a, 0xd8d0ff, 0xffe9a8];
    [2340, 3510, 4680, 5850, 7020, 8190, 9360, 10530, 11700, 12870, 14040, 15210].forEach((y, bi) => {
      for (let x = 40; x < WORLD_W; x += 80) this.obstacles.push({ x, y, r: 52 });
      for (let x = 90, i = 0; x < WORLD_W; x += 155, i++) {
        const img = this.addObj(i % 2 ? 'obj-rock' : 'obj-pine', x, y + 42, i % 2 ? 105 : 145, 0);
        img.setTint(boundaryTints[bi]);
      }
    });
    for (const chest of this.pois.filter(pp => pp.kind === 'chest')) {
      const chestId = chest.id ?? 'meadow';
      if (this.save.openedChests.includes(chestId)) {
        chest.alive = false; chest.sprite.setAlpha(0.45); chest.label.setText('빈 상자');
      }
    }
    for (const bossPoi of this.pois.filter(pp => pp.kind === 'boss' && pp.regionId && pp.regionId !== 'meadow')) {
      if (this.save.clearedBosses[bossPoi.regionId!]) {
        bossPoi.alive = false; bossPoi.sprite.setVisible(false); bossPoi.label.setVisible(false);
        bossPoi.shadow?.setVisible(false);
      }
    }
    // idle bobbing for monsters / npc
    for (const p of this.pois) {
      if (p.kind === 'portal' || p.kind === 'dungeon') {
        this.tweens.add({ targets: p.sprite, y: p.y - 6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }

    // ---- hero ----
    const shadow = this.add.ellipse(0, 2, 44, 14, 0x000000, 0.3);
    this.heroSprite = this.makeChar(this.heroArtKey(), 0, 0, 70);
    const name = new NamePlate(this, 0, 6, '토미');
    this.heroName = name;
    this.heroBar = this.add.graphics();
    this.hero = this.add.container(this.save.x, this.save.y, [shadow, this.heroSprite, name, this.heroBar]);
    this.drawHeroHpBar();
    this.autoBattle = this.save.autoBattle ?? true;
    this.hero.setDepth(this.hero.y);
    this.pet = this.makeChar('comp-somi', this.save.x - 46, this.save.y + 8, 34,
      ['idle', 'walk', 'run', 'attack', 'cast', 'hit', 'victory']);
    this.refreshFollowers();

    // ---- fog of war ----
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    for (let r = 170; r > 0; r -= 5) {
      g.fillStyle(0xffffff, 0.03); g.fillCircle(170, 170, r);
    }
    g.generateTexture('fog-brush', 340, 340); g.destroy();
    this.fog = this.add.renderTexture(0, startRegion.y0, WORLD_W, startRegion.y1 - startRegion.y0).setOrigin(0, 0).setDepth(4000);
    this.fog.fill(0x0d1f2b, this.save.lighthouseLit ? 0.08 : 0.32);
    for (let x = 180; x < 1000; x += 90) for (let y = 420; y < 1150; y += 90) this.eraseFog(x, y, 1.6);
    this.eraseFog(this.save.x, this.save.y, 1.6);

    this.cameras.main.startFollow(this.hero, true, 0.09, 0.09);
    this.cameras.main.setZoom(1);

    // butterflies for life
    for (let i = 0; i < 6; i++) {
      const bx = 200 + Math.random() * 1100, by = 700 + Math.random() * 1300;
      const dot = this.add.circle(bx, by, 4, i % 2 ? 0xffd1ec : 0xbfe3ff, 0.9).setDepth(3900);
      this.butterflies.push(dot);
      this.tweens.add({
        targets: dot, x: bx + 90 - Math.random() * 180, y: by - 60 + Math.random() * 120,
        duration: 2600 + Math.random() * 2000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    }

    // ---- input ----
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      audio.unlock();
      if (this.inBattle || this.dialogueOpen) return;
      if (this.tutActive()) {
        // Cutscene spotlight: only a tap inside the spotlight hole passes through
        // to its target (the world POI); other field taps are ignored.
        if (this.tutorialSpot?.kind === 'poi') {
          const cr = this.game.canvas.getBoundingClientRect();
          const cssX = cr.left + pointer.x * (cr.width / this.scale.width);
          const cssY = cr.top + pointer.y * (cr.height / this.scale.height);
          const kr = this.tutorialKoRect;
          if (!kr || cssX < kr.left - 8 || cssX > kr.right + 8 || cssY < kr.top - 8 || cssY > kr.bottom + 8) return;
        } else return;
      }
      if (pointer.y > this.scale.height - 84) return; // nav area
      const wp = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      this.moveTarget = { x: Phaser.Math.Clamp(wp.x, 40, WORLD_W - 40), y: Phaser.Math.Clamp(wp.y, 60, WORLD_H - 30) };
      const ring = this.add.circle(this.moveTarget.x, this.moveTarget.y, 10, 0xffffff, 0)
        .setStrokeStyle(3, 0xffe9b0, 0.95).setDepth(3950);
      this.tweens.add({ targets: ring, scale: 2.2, alpha: 0, duration: 450, onComplete: () => ring.destroy() });
    });
    const kb = this.input.keyboard!;
    this.keys = {
      up: kb.addKey('W'), down: kb.addKey('S'), left: kb.addKey('A'), right: kb.addKey('D'),
      up2: kb.addKey('UP'), down2: kb.addKey('DOWN'), left2: kb.addKey('LEFT'), right2: kb.addKey('RIGHT'),
      shift: kb.addKey('SHIFT'),
    };

    performance.mark('sr:create-world-done');
    this.bindUi();
    performance.mark('sr:create-ui-done');
    this.applyQuality();
    this.scale.on('resize', () => {
      this.cameras.main.setViewport(0, 0, this.scale.width, this.scale.height);
      this.fitHeroName();
      this.relayoutNamePlates();
    });
    window.addEventListener('resize', () => {
      const sheet = document.getElementById('itemSheet');
      if (sheet && sheet.classList.contains('open')) {
        // #46(TR-01): 전체화면 승인 팝업(#itemSheet.menu-pop)은 리사이즈 때 인라인 bottom을 비워 CSS inset:0(전체 뷰포트)을 유지한다.
        if (sheet.classList.contains('menu-pop')) sheet.style.bottom = '';
        else this.fitItemSheetToBagRow();
      }
      if (this.openNav === 'hero' && this.heroTab === 'skill') this.layoutHeroSkillTree();
      else if (this.openNav === 'hero' && this.heroTab === 'stats'
        && $('modal').classList.contains('open') && $('modal').classList.contains('character-modal')) this.showHeroPanel();
      if ($('modal').classList.contains('open')) this.syncMenuScrollRails();
      this.layoutBattleModeBadge();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.hiddenAt = Date.now(); this.persist(); return; }
      // r101: returning from background with auto-hunt ON settles the hunt.
      if (this.hiddenAt > 0 && this.save.autoHunt) {
        const elapsed = Date.now() - this.hiddenAt;
        if (elapsed >= 5 * 60000) {
          if (this.save.pendingOfflineHunt) {
            // QA-042: queue behind the unclaimed settlement, never overwrite.
            this.deferredOfflineMs = elapsed; this.deferredOfflineToken = this.hiddenAt;
          } else {
            this.offlinePendingMs = elapsed; this.offlineToken = this.hiddenAt;
          }
          window.setTimeout(() => this.checkIdleSettlement(), 400);
        }
      }
      this.hiddenAt = 0;
    });
    window.addEventListener('pagehide', () => this.persist());
    this.acquireSaveLeadership();
    window.addEventListener('storage', (e) => {
      if (e.key !== LS_KEY || !e.newValue) return;
      try {
        const incoming = migrateSave(JSON.parse(e.newValue));
        if (incoming.writerId !== TAB_ID && isNewerSave(incoming, this.save) && (!this.inBattle || (incoming.epoch ?? 0) > (this.save.epoch ?? 0))) {
          this.adoptSave(incoming);
        }
      } catch { /* ignore malformed */ }
    });
    this.lastRegionId = this.currentRegion().id;
    this.refreshHud();
    this.refreshClassVisual();
    this.checkIdleSettlement();
    $('loading').style.display = 'none';
    // Essential-art gate: core HUD/menu B-assets must load AND decode
    // before entry is offered, so no white placeholder boxes appear in
    // the first seconds of play. Non-essential packs stay lazy below.
    // A slow/failed core pack never hangs entry: placeholders remain
    // opacity:0 (img[data-b-asset]:not(.b-loaded)) instead of white.
    setTitleLoading(96);
    const finishTitleReady = () => {
      performance.mark('sr:title-ready');
      setTitleReady();
      // Perf: no non-essential download competes with the essential HUD
      // decode gate. Region/menu/skill packs start on entry (or at once
      // when QA hides the title), then load on demand per region/menu.
      const startBackground = () => {
        this.loadRegionEnemies(this.lastRegionId);
        const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
        const loadIconsAndRebuild = () => {
          void loadSkillIcons().then(() => { if (Object.keys(SKILL_ICON_DATA).length) this.rebuildSkillButtons(); });
        };
        if (idle) idle(loadIconsAndRebuild);
        window.setTimeout(loadIconsAndRebuild, 1200); // idle 이 렌더 부하로 굶어도 승인 스킬 아이콘이 늦지 않게
        window.setTimeout(() => { void loadBAssetPack('core'); }, 8000); // menu packs: on-demand first, idle prefetch later
      };
      const w = window as unknown as { __srEntered?: boolean };
      if (w.__srEntered || document.getElementById('titleScreen')?.style.display === 'none') startBackground();
      else {
        window.addEventListener('sr:entered', startBackground, { once: true });
        // Perf: the world renders behind the opaque title screen; its
        // first WebGL frame (texture upload + full display list) blocked
        // the main thread for seconds on slow GPUs, delaying the entry
        // click itself. Sleep the loop until entry; DOM title/HUD and
        // the entry gate are unaffected.
        this.game.loop.sleep();
      }
    };
    // Essential HUD art (core-1..5) started downloading at boot in
    // parallel and swaps in on arrival (applyBAssetDom). Entry is NOT
    // gated on its decode: the no-timeout essential gate added for the
    // white-box fix made title ready wait for ~3MB of packs competing
    // with background downloads (31s at 4Mbps). Placeholders are
    // transparent (opacity:0), never white boxes.
    void loadHudLitePack().then(() => {
      this.refreshPotionBtn(); this.refreshHud(); syncShellVars();
    });
    finishTitleReady();
    if (this.save.quest === 'talk') this.toast('마을의 리아에게 가보자');
    // QA / debug handle: dev build, or localhost with ?qa=1 only (QA-005).
    const qaEnabled = import.meta.env.DEV || IS_QA
      || ((location.hostname === 'localhost' || location.hostname === '127.0.0.1')
        && new URLSearchParams(location.search).get('qa') === '1');
    if (qaEnabled) (window as unknown as { __game: unknown }).__game = {
      scene: this,
      audio: () => audio.state(),
      state: () => ({ ...this.save, inBattle: this.inBattle, x: Math.round(this.hero.x), y: Math.round(this.hero.y) }),
      teleport: (x: number, y: number) => { this.hero.setPosition(x, y); this.moveTarget = null; },
      reset: () => { void this.resetGame(); },
      grant: (g: Partial<SaveState>) => { Object.assign(this.save, g); this.persist(); this.refreshHud(); this.refreshFollowers(); },
      setIdleHours: (h: number) => { this.save.idleSince = Date.now() - h * 3600_000; this.persist(); this.checkIdleSettlement(); },
      setOfflineHuntHours: (h: number) => { this.offlinePendingMs = h * 3600_000; this.offlineToken = Date.now() - h * 3600_000; this.checkIdleSettlement(); },
      travel: (id: RegionId) => this.travelTo(id),
      startDungeon: () => this.startDungeon(),
      region: () => this.currentRegion().id,
      fps: () => Math.round(this.game.loop.actualFps),
      quality: () => this.effectiveQuality,
      heroAnim: () => this.heroSprite.anims.currentAnim?.key ?? '',
      animCount: () => this.animReady.size,
      heroArt: () => ({
        stage: this.heroAdvStage(), desired: this.heroDesiredArtKey(), key: this.heroSprite.getData('charKey'),
        portraitSrc: (document.getElementById('portrait') as HTMLImageElement | null)?.src ?? '',
        failed: [...this.heroArtFailed], pending: [...this.heroArtRequested],
      }),
      fx: () => ({ active: this.fxObjects.size, lastSkillVfx: this.lastSkillVfx, lastBossPattern: this.lastBossPattern }),
      online: () => ({ mode: this.online.adapter.kind, account: this.online.account,
        snapshot: this.online.snapshot, remotes: this.remoteSprites.size }),
      onlineSend: (cmd: never) => this.online.send(cmd),
      showOnline: () => this.showOnlinePanel(),
      // Stage 14.5 cloud save QA hooks (read/act on the real controller).
      cloud: () => {
        const modalEl = document.getElementById('modal');
        const modalShown = !!modalEl && modalEl.style.display === 'flex';
        return {
          ...this.cloud.state,
          oauthUrl: this.cloudLastOAuthUrl,
          linkPromptVisible: modalShown && modalEl!.classList.contains('cloud-link-modal'),
          conflictModalOpen: modalShown && modalEl!.classList.contains('cloud-conflict-modal'),
          linkModalOpen: modalShown && modalEl!.classList.contains('cloud-link-modal'),
          linkPrompted: !!this.save.cloudLinkPrompted,
          bootstrapped: this.cloudBootstrapped,
        };
      },
      cloudOpenSettings: () => this.showSettingsPanel(),
      cloudOpenConflict: () => this.showCloudConflictModal(),
      cloudSaveNow: () => this.cloud.saveNow(),
      cloudResolve: (choice: 'local' | 'server') => this.cloud.resolveConflict(choice),
      cloudNotify: (reason: string) => this.cloud.notifyGrowthEvent(reason),
      cloudTick: () => this.cloudTick(),
      openAttendance: () => this.showAttendancePanel(),
      maybeOpenAttendance: () => this.maybeOpenAttendance(),
      persistNow: () => this.persist(),
      idbSettled: () => lastIdbWrite,
      tabId: TAB_ID,
      bAssets: () => ({
        enemyLoaded: Object.values(MONSTERS).filter(m => this.textures.exists(bEnemyTextureKey(m.id))).length,
        enemyLoading: [...this.enemyLoading], enemyFailed: [...this.enemyFailed],
        poiEnemyKeys: this.pois.filter(p => p.monsterId).map(p => p.sprite.getData('charKey')),
        worldApplied: [...this.worldApplied],
        worldBgKeys: [...this.bgImages.entries()].map(([id, img]) => `${id}:${img.texture.key}`),
        worldDecor: this.decor.filter(d => d.getData('worldTex')).length,
        worldPoi: this.pois.filter(pp => pp.sprite.getData('worldTex')).length,
        decorTotal: this.decor.length,
      }),
      showBag: () => this.showBagPanel(),
      tutorial: () => ({ done: this.save.tutorialDone, stage: this.save.tutorialStage, dialogue: !!this.tutorialDialogue,
        spot: this.tutorialSpot?.kind ?? null, spotSelector: this.tutorialSpot?.kind === 'dom' ? this.tutorialSpot.selector : null,
        spotRect: this.tutorialKoRect,
        skipVisible: !(document.getElementById('koSkip') as HTMLButtonElement | null)?.hidden }),
      storyMonsters: () => STORY_MONSTERS.map(m => {
        const key = storyMonsterTextureKey(m.id);
        const loaded = this.textures.exists(key);
        const src = loaded ? this.textures.get(key).getSourceImage() as { width: number; height: number } : null;
        return { id: m.id, name: m.name, baseMonsterId: m.baseMonsterId, sceneId: m.sceneId,
          url: storyMonsterAssetUrl(m.id), key, loaded,
          naturalWidth: src ? src.width : null, naturalHeight: src ? src.height : null };
      }),
      loadStoryMonster: (id: StoryMonsterId) => this.loadStoryMonsterTexture(id),
    };
  }

  // ---------- Stage 21 batch2 [21-3]: advancement appearance ----------
  heroAdvStage(): AdvancementStage {
    return advancementStageOf(this.save.classId, this.save);
  }
  heroDesiredArtKey(): string {
    return heroAdvArtKey(this.save.classId, this.heroAdvStage());
  }
  /** Field/battle texture key; missing advancement art falls back to base hero. */
  heroArtKey(): string {
    return resolveHeroArtKey(this.save.classId, this.heroAdvStage(),
      (k) => this.textures.exists(k) && !this.heroArtFailed.has(k));
  }
  /** HUD / party / ATB portrait URL for the current class + advancement stage. */
  heroPortraitUrl(classId: ClassId = this.save.classId, stage: AdvancementStage = this.heroAdvStage()): string {
    return heroPortraitUrlFor(classId, stage);
  }
  // Loads a missing hero or advancement texture through the serialized queue.
  // A failed load is remembered and permanently falls back to the base hero
  // original (never a blank hero, never a retry loop).
  ensureHeroArtLoaded(key: string): void {
    if (this.textures.exists(key) || this.heroArtRequested.has(key) || this.heroArtFailed.has(key)) return;
    const url = HERO_ART_URL[key];
    if (!url) { this.heroArtFailed.add(key); return; }
    this.heroArtRequested.add(key);
    void this.loadTexturesQueued([[key, url]], true).then(() => {
      this.heroArtRequested.delete(key);
      if (!this.textures.exists(key)) { this.heroArtFailed.add(key); return; }
      this.heroArtFailed.delete(key);
      if (this.heroDesiredArtKey() === key && this.heroSprite) this.refreshClassVisual();
    });
  }
  refreshClassVisual(): void {
    const want = this.heroDesiredArtKey();
    if (!this.textures.exists(want)) this.ensureHeroArtLoaded(want);
    const sprite = this.heroArtKey();
    if (this.heroSprite.getData('charKey') !== sprite && this.textures.exists(sprite)) {
      this.ensureAnims(sprite, ['idle']);
      if (this.textures.exists(`${sprite}-idle-f0`)) {
        this.heroSprite.setData('charKey', sprite);
        this.heroSprite.setTexture(`${sprite}-idle-f0`);
        this.fitChar(this.heroSprite, 70);
        this.heroSprite.setAlpha(1);
        this.heroAnimState = '';
        this.heroAnim(this.inBattle ? 'idle' : 'idle');
        this.burst(this.hero.x, this.hero.y - 50, 0x7ae8ff, 18, 110);
      }
    }
    ($('portrait') as HTMLImageElement).src = this.heroPortraitUrl();
    $('heroName').textContent = `토미 · ${this.className()}`;
    this.fitHeroName();
  }
  // R01: long 2nd-advancement names (룬 블레이드마스터, 등대 성기사단장)
  // ellipsised inside the nameplate at 320-390px. Shrink only the name
  // font until the full text fits; plate/currency geometry is unchanged,
  // so no overlap is introduced. Short names keep the CSS size.
  fitHeroName(): void {
    const el = $('heroName');
    el.style.fontSize = '';
    let size = parseFloat(getComputedStyle(el).fontSize) || 15;
    while (el.scrollWidth > el.clientWidth && size > 9) {
      size -= 0.5;
      el.style.fontSize = `${size}px`;
    }
  }
  petVisible(): boolean { const st=this.save.companions.somi; return !!(st?.recruited && st.deployed); } // GP-007: pet only once somi is recruited & deployed (unlock Lv.1)
  refreshFollowers(): void {
    for (const f of this.followers) f.img.destroy();
    this.followers = [];
    for (const def of COMPANIONS) {
      const st = this.save.companions[def.id];
      if (!st?.recruited || !st.deployed || def.id === 'somi') continue;
      const img = this.makeChar(def.sprite, this.hero.x - 60, this.hero.y + 14, 56,
        ['idle', 'walk', 'run', 'attack', 'cast', 'hit', 'victory']);
      if (this.inBattle) img.setVisible(false); // QA-034: no field sprite over battle allies
      this.followers.push({ id: def.id, img });
    }
    if (this.pet) this.pet.setVisible(this.petVisible() && !this.inBattle);
    const npc = this.pois.find(pp => pp.kind === 'npc');
    if (npc) { const joined = this.save.companions.ria.recruited; npc.sprite.setVisible(!joined); npc.label.setVisible(!joined); }
  }
  idleRewardNow(elapsedMs: number) {
    const region = REGIONS.filter(r => this.unlocked().includes(r.id)).slice(-1)[0] ?? REGIONS[0];
    const foes = Object.values(MONSTERS).filter(m => !m.boss && (m.regionId ?? 'meadow') === region.id)
      .map(m => scaledMonsterStats(m, this.save.level, regionLevelCapOf(region)));
    const avg = (f: (m: MonsterDef) => number) => foes.length ? foes.reduce((a, m) => a + f(m), 0) / foes.length : undefined;
    return idleReward(this.save.level, elapsedMs, this.save.lighthouseLit, 36,
      this.clearedRegionCount(), this.idleContentLevel(), avg(m => m.gold), avg(m => m.exp));
  }
  checkIdleSettlement(): void {
    this.tutorialEntryPending = false; // entry settlement/attendance decision has run
    if (document.body.classList.contains('title-on')) return; // r95: not over the title
    if (this.battleLocked('방치 보상 수령')) return;
    // r101: auto-hunt ON at exit -> offline hunt settlement replaces the
    // idle reward for the same period (no double payment).
    if ((this.save.pendingOfflineHunt || this.save.autoHunt) && this.offlinePendingMs >= 5 * 60000) {
      this.attendanceQueued = true; // attendance opens after settlement (1B queue)
      this.showOfflineHuntSettlement();
      return;
    }
    const reward = this.idleRewardNow(Date.now() - this.save.idleSince);
    if (reward.minutes < 5) { this.maybeOpenAttendance(); return; }
    this.attendanceQueued = true;
    this.showIdleRewardDialog();
  }
  // Stage 2: right round HUD button (방치 보상) opens the same settlement
  // dialog on demand. Same guards/token as the automatic path, so a second
  // tap after claiming yields nothing (idleSince reset → 0분 누적).
  openIdleReward(): void {
    if (document.body.classList.contains('title-on')) return;
    if (this.modalOpen()) { this.hideModal(); }
    if ((this.save.pendingOfflineHunt || this.save.autoHunt) && this.offlinePendingMs >= 5 * 60000) {
      this.showOfflineHuntSettlement();
      return;
    }
    const reward = this.idleRewardNow(Date.now() - this.save.idleSince);
    if (reward.minutes < 5) { this.toast(`방치 보상은 5분부터 (현재 ${reward.minutes}분 누적)`); return; }
    this.showIdleRewardDialog();
  }
  showIdleRewardDialog(): void {
    const reward = this.idleRewardNow(Date.now() - this.save.idleSince);
    if (reward.minutes < 5) return;
    const hours = Math.floor(reward.minutes / 60), mins = reward.minutes % 60;
    this.showModal('방치 보상 정산', `
      <p>자리를 비운 동안 등대지기들이 초원을 지켰다.<br>
      누적 시간 <b>${hours}시간 ${mins}분</b> (최대 36시간${this.save.lighthouseLit ? ', 등대 보너스 x2' : ''})</p>
      <div class="statGrid">
        <span>골드 <b>+${reward.gold}</b></span><span>경험치 <b>+${reward.exp}</b></span>
        <span>룬 정수 <b>+${reward.essence}</b></span><span>레벨 <b>${this.save.level}</b></span>
      </div>
      <div class="row"><button class="btn primary" id="idleClaim">보상 받기</button></div>`, 'dialog');
    const claimToken = this.save.idleSince;
    $('idleClaim').onclick = () => {
      if (this.save.idleSince !== claimToken) { this.hideModal(); this.toast('이미 정산된 보상이다'); return; }
      const reward = this.idleRewardNow(Date.now() - claimToken);
      this.save.idleSince = Date.now();
      this.save.gold += reward.gold; this.save.essence += reward.essence;
      const lv = gainExp(this.save.level, this.save.exp, reward.exp);
      this.save.level = lv.level; this.save.exp = lv.exp;
      if (lv.levelsGained > 0) { const st = this.stats(); this.save.hp = st.maxHp; this.save.mp = st.maxMp; audio.playSfx('level_up'); }
      audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.hideModal();
      this.toast(`방치 보상 수령! 골드 +${reward.gold}`);
    };
  }
  // Attendance 1A: claim logic only (panel/auto-open UI is 1B).
  claimAttendanceReward(nowMs = Date.now()): boolean {
    const result = claimAttendance(normalizeAttendance(this.save.attendance), kstDateKey(nowMs));
    if (!result) return false;
    this.save.attendance = result.state;
    this.save.gold += result.reward.gold;
    this.save.essence += result.reward.essence;
    if (result.reward.consumableId && result.reward.consumableQty) {
      const id = result.reward.consumableId;
      this.save.consumables[id] = (this.save.consumables[id] ?? 0) + result.reward.consumableQty;
    }
    this.persist(); this.refreshHud(); this.refreshPotionBtn();
    return true;
  }
  // Attendance 1B: panel, countdown, auto-open queue, quest badge entry.
  attendanceClaimableDay(nowMs = Date.now()): number {
    return attendanceNextDay(normalizeAttendance(this.save.attendance), kstDateKey(nowMs));
  }
  clearAttendanceTimer(): void {
    if (this.attendanceTimer) { window.clearInterval(this.attendanceTimer); this.attendanceTimer = 0; }
  }
  attendanceRewardText(day: number): string {
    const r = ATTENDANCE_REWARDS[day - 1];
    const item = r.consumableId ? ` · ${consumableById(r.consumableId)?.name ?? r.consumableId} ×${r.consumableQty}` : '';
    return `골드 ${r.gold.toLocaleString()} · 룬 정수 ${r.essence.toLocaleString()}${item}`;
  }
  attendanceCountdownText(nowMs = Date.now()): string {
    const remain = Math.max(0, nextKstResetMs(nowMs) - nowMs);
    const h = Math.floor(remain / 3600000), m = Math.floor(remain % 3600000 / 60000), sec = Math.floor(remain % 60000 / 1000);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }
  showAttendancePanel(): void {
    // 승인 .att-pop 아이콘(물약)은 core 팩(potion:*)에서 온다 — 아직 없으면 한 번만 로드 후 다시 그린다.
    if (!bAssetData('potion:hpPotion') && !this.attPackTried) {
      this.attPackTried = true;
      void loadBAssetPack('core').then(ok => { if (ok && this.bagPopup === 'attendance') this.showAttendancePanel(); });
    }
    const state = normalizeAttendance(this.save.attendance);
    const nextDay = this.attendanceClaimableDay();
    // After Day 7 claimed, the next cycle starts unclaimed (progress 0/7).
    const claimedUpTo = nextDay === 1 && state.day >= 7 ? 0 : state.day;
    const status = (d: number) => d <= claimedUpTo ? 'claimed' : d === nextDay ? 'claimable' : 'locked';
    const mark = (d: number) => status(d) === 'claimed' ? '✓ 받음' : status(d) === 'claimable' ? '오늘 받기' : '대기';
    const info = (d: number) => {
      const r = ATTENDANCE_REWARDS[d - 1];
      // 출석 보상 표시 라벨: 승인 시안 문구('상급 물약') — 지급 아이템 자체는 hpPotionL(상급 체력 물약) 그대로.
      const potName = r.consumableId === 'hpPotionL' ? '상급 물약' : (r.consumableId ? (consumableById(r.consumableId)?.name ?? r.consumableId) : '');
      const pot = r.consumableId ? `<span>${potName} ×${r.consumableQty}</span>` : '';
      return `<span>${r.gold.toLocaleString()}G · 정수 ${r.essence.toLocaleString()}</span>${pot}`;
    };
    const icon = (d: number) => {
      const r = ATTENDANCE_REWARDS[d - 1];
      return r.consumableId ? bPotionIconUrl(r.consumableId) : d === 3 ? bHudIconUrl('essence_gem') : bHudIconUrl('gold_coin');
    };
    const money = (src: string, n: number) => `<span class="money"><img src="${src}" alt="" draggable="false"><span>${n.toLocaleString()}</span></span>`;
    const cell = (d: number) => `<button type="button" class="card att-cell ${status(d)}" data-att-day="${d}" aria-label="Day ${d} · ${mark(d)}"><b class="att-day">DAY ${d}</b><span class="att-icon"><img src="${icon(d)}" alt="" draggable="false"></span><span class="att-value">${info(d)}</span><span class="att-state">${mark(d)}</span></button>`;
    const segments = Array.from({ length: 7 }, (_, i) => `<i class="${i < claimedUpTo ? 'on' : ''}"></i>`).join('');
    const notice = this.attNotice ? `<p class="att-receipt att-notice" role="status">${this.attNotice}</p>`
      : this.attReceipt ? `<p class="att-receipt" role="status">${this.attReceipt}</p>` : '';
    const body = `<div class="card att-progress"><div class="row spread"><strong>누적 ${state.day} / 7일 · ${state.cycle}주차</strong><span class="tiny">${state.day === 7 ? '주기 완료' : `${7 - state.day}일 남음`}</span></div><div class="att-segments" aria-label="${state.day}/7">${segments}</div></div>`
      + `<div class="att-grid">${[1, 2, 3, 4, 5, 6].map(cell).join('')}</div>`
      + `<button type="button" class="att-wide ${status(7)}" data-att-day="7" aria-label="Day 7 · ${mark(7)}"><span class="att-icon"><img src="${propChestMoon}" alt="" draggable="false"></span><span><b class="att-day">DAY 7 · 룬 보급 상자</b><span class="att-value">${info(7)}</span></span><span class="att-state">${mark(7)}</span></button>`
      + `<p class="att-rule">하루 빠져도 이어서 받아요 · 매일 00:00(KST) 초기화</p>${notice}`;
    const foot = nextDay
      ? `<button type="button" class="btn primary" id="attClaimBtn">Day ${nextDay} 보상 받기</button>`
      : `<div class="att-countdown" id="attCountdown" role="timer" aria-live="off">다음 출석까지 ${this.attendanceCountdownText()}</div>`;
    const overlay = `<div class="pop-overlay" role="dialog" aria-modal="true" aria-label="7일 출석"><section class="pop att-pop"><div class="mhead"><h2>7일 출석</h2><div class="att-currency">${money(bHudIconUrl('gold_coin'), this.save.gold)}${money(bHudIconUrl('essence_gem'), Math.floor(this.save.essence))}</div><button type="button" class="close" id="attPopClose" aria-label="닫기"><span>×</span></button></div><div class="pop-body">${body}</div><div class="foot">${foot}</div></section></div>`;
    const sheet = $('itemSheet');
    this.attNotice = '';
    sheet.innerHTML = overlay;
    sheet.classList.add('open', 'menu-pop');
    this.bagPopup = 'attendance';
    this.syncMenuScrollRails();
    this.syncDialogueLayer();
    this.reanchorToast();
    const ov = sheet.querySelector('.pop-overlay') as HTMLElement | null;
    if (ov) ov.onclick = (e) => { if (e.target === ov) this.closeBagPopup(); };
    const closeBtn = document.getElementById('attPopClose'); if (closeBtn) closeBtn.onclick = () => this.closeBagPopup();
    sheet.querySelectorAll<HTMLButtonElement>('[data-att-day]').forEach(b => {
      b.onclick = () => {
        const d = Number(b.dataset.attDay);
        if (d === this.attendanceClaimableDay()) { this.claimAttendanceFromPopup(d); return; }
        this.attReceipt = '';
        this.attNotice = `Day ${d} · ${d <= claimedUpTo ? '이미 받은 보상입니다.' : '아직 받을 수 없습니다.'}`;
        this.showAttendancePanel();
      };
    });
    const claimBtn = document.getElementById('attClaimBtn') as HTMLButtonElement | null;
    if (claimBtn && nextDay) claimBtn.onclick = () => { claimBtn.disabled = true; this.claimAttendanceFromPopup(nextDay); };
    if (!nextDay) {
      this.clearAttendanceTimer();
      this.attendanceTimer = window.setInterval(() => {
        const el = document.getElementById('attCountdown');
        if (!el || this.bagPopup !== 'attendance') { this.clearAttendanceTimer(); return; }
        if (this.attendanceClaimableDay()) { this.clearAttendanceTimer(); this.showAttendancePanel(); return; }
        el.textContent = `다음 출석까지 ${this.attendanceCountdownText()}`;
      }, 1000);
    }
  }
  claimAttendanceFromPopup(day: number): void {
    const goldBefore = this.save.gold;
    if (this.claimAttendanceReward()) {
      audio.playSfx('item_pickup');
      const r = ATTENDANCE_REWARDS[day - 1];
      const pot = r.consumableId ? ` · ${consumableById(r.consumableId)?.name ?? r.consumableId} ×${r.consumableQty}` : '';
      this.attNotice = '';
      this.attReceipt = `+${(this.save.gold - goldBefore).toLocaleString()}G · 정수 +${r.essence.toLocaleString()}${pot}`;
      this.toast(`출석 보상 수령! 골드 +${(this.save.gold - goldBefore).toLocaleString()}`);
    }
    this.showAttendancePanel();
  }
  // Auto-open once per KST day, only when claimable, behind
  // dialogue/tutorial and settlement (queued by checkIdleSettlement).
  // Returns true when the popup actually opened.
  maybeOpenAttendance(notice = ''): boolean {
    // QA 빌드(/qa/·QA_BUILD)에서는 자동 팝업을 건너뛴다: 자동 열림 검증은 운영 경로(루트 index.html)에서 따로 확인하고,
    // QA 게이트·고정 검증기(PR #41)는 메뉴 진입을 팝업이 가리지 않게 한다(수동 출석 버튼·수령·카운트다운은 QA에서도 동일).
    if (IS_QA) return false;
    // 2027-01-02: 신규 유저는 튜토리얼(SC-001~SC-004 또는 #koSkip)을 먼저 끝낸다.
    if (!entryAttendanceAllowed(this.save.tutorialDone)) return false;
    if (document.body.classList.contains('title-on') || this.dialogueOpen || this.modalOpen() || this.menuPopOpen()) return false;
    const todayKey = kstDateKey(Date.now());
    const state = normalizeAttendance(this.save.attendance);
    if (state.lastAutoOpenDate === todayKey) return false;
    if (!attendanceNextDay(state, todayKey)) return false;
    this.save.attendance = { ...state, lastAutoOpenDate: todayKey };
    this.persist();
    this.attNotice = notice; // '' for the normal entry popup, the one-line guide right after the tutorial
    this.showAttendancePanel();
    return true;
  }
  // 2027-01-02: 튜토리얼 종료/스킵 직후 팝업 순서 — 출석 보상(1줄 안내) → 닫은 뒤 계정 연동 1회 안내.
  // 두 팝업이 동시에 겹치지 않도록, 계정 연동 안내는 출석 팝업이 닫힌 뒤에만 예약한다.
  runPostTutorialPopups(): void {
    const todayKey = kstDateKey(Date.now());
    const state = normalizeAttendance(this.save.attendance);
    const seq = afterTutorialPopups({
      tutorialDone: this.save.tutorialDone,
      attendanceClaimable: !!attendanceNextDay(state, todayKey),
      attendanceAutoOpenedToday: state.lastAutoOpenDate === todayKey,
      cloudLinkPromptSeen: this.cloudLinkPromptSeen(),
      cloudLinked: !!this.cloud?.state.userId,
    });
    const cloudNext = seq.includes('cloud-link');
    if (seq[0] === 'attendance' && this.maybeOpenAttendance(TUTORIAL_ATTENDANCE_NOTICE)) {
      this.cloudLinkPromptAfterAttendance = cloudNext;
      return;
    }
    this.cloudLinkPromptAfterAttendance = false;
    if (cloudNext) this.maybeScheduleCloudLinkPrompt(700);
  }
// r101 offline auto-hunt settlement (ROADMAP 2.8): the hero kept hunting
  // the current region's normal monsters while the game was closed.
  showOfflineHuntSettlement(): void {
    // QA-042: reuse the stored snapshot verbatim when one exists so the
    // reward shown after X-close + reload is identical, never re-rolled.
    let pending = this.save.pendingOfflineHunt ?? null;
    if (!pending) {
      const region = regionAtY(this.save.y);
      const foes = Object.values(MONSTERS)
        .filter(m => !m.boss && (m.regionId ?? 'meadow') === region.id)
        .map(m => scaledMonsterStats(m, this.save.level, regionLevelCapOf(region)));
      if (!foes.length) { this.offlinePendingMs = 0; return; }
      const avg = (f: (m: MonsterDef) => number) => foes.reduce((a, m) => a + f(m), 0) / foes.length;
      const st = this.stats();
      const partyAtk = st.atk + COMPANIONS
        .filter(c => this.save.companions[c.id].recruited && this.save.companions[c.id].deployed)
        .reduce((a, c) => a + companionStats(this.save.level, c.hpMult, c.atkMult, c.defMult, c.spd,
          this.save.companions[c.id].plus).atk * 0.7, 0);
      const hpPotions = this.potionCount('hpPotion') + this.potionCount('hpPotionL');
      const healPct = hpPotions > 0
        ? (this.potionCount('hpPotion') * 0.35 + this.potionCount('hpPotionL') * 0.6) / hpPotions : 0.35;
      const reward = offlineHuntReward({
        level: this.save.level, exp: this.save.exp, elapsedMs: this.offlinePendingMs,
        heroAtk: partyAtk, heroDef: st.def, heroSpd: st.spd,
        heroHp: this.save.hp, heroMaxHp: st.maxHp,
        potions: hpPotions, potionHealPct: healPct,
        foe: { level: Math.round(avg(m => m.level)), hp: avg(m => m.hp), atk: avg(m => m.atk),
          def: avg(m => m.def), spd: avg(m => m.spd), exp: avg(m => m.exp), gold: avg(m => m.gold) },
        recommendedLevel: region.recommendedLevel,
        goldAvailable: this.save.gold, potionPrice: 220,
      });
      if (reward.kills <= 0) {
        // Too hurt to hunt safely: fall back to the idle reward path.
        this.offlinePendingMs = 0;
        this.toast('체력이 낮아 오프라인 자동사냥을 하지 못했다');
        this.checkIdleSettlement();
        return;
      }
      const pool = REGION_DROPS[region.id].normal;
      pending = {
        token: this.offlineToken, elapsedMs: this.offlinePendingMs,
        regionId: region.id, regionName: region.name, levelBefore: this.save.level,
        itemIds: Array.from({ length: reward.itemDrops },
          () => pool[Math.floor(this.rng() * pool.length)]),
        reward,
      };
      // Snapshot BEFORE showing: from here lastSeen may advance freely,
      // the unclaimed reward lives in the save itself (QA-042).
      this.save.pendingOfflineHunt = pending;
      this.persist();
    }
    const reward = pending.reward;
    const itemIds = pending.itemIds;
    const itemNames = itemIds.map(id => ITEMS[id].name);
    const hours = Math.floor(reward.minutes / 60), mins = reward.minutes % 60;
    this.showModal('오프라인 자동사냥 정산', `
      <p>게임을 끈 동안 <b>${pending.regionName}</b>에서 자동사냥을 이어갔다.<br>
      누적 시간 <b>${hours}시간 ${mins}분</b> (최대 12시간 · 효율 60%${reward.stoppedEarly ? ' · 물약/체력 부족으로 조기 종료' : ''})</p>
      <div class="statGrid">
        <span>처치 <b>${reward.kills}마리</b></span><span>경험치 <b>+${reward.exp.toLocaleString()}</b></span>
        <span>골드 <b>+${reward.gold.toLocaleString()}</b></span><span>룬 정수 <b>+${reward.essence}</b></span>
        <span>레벨 <b>${pending.levelBefore} → ${reward.levelAfter}</b></span><span>정예 처치 <b>${reward.eliteKills}마리</b></span>
      </div>
      <p class="rewardNotes">${itemNames.length ? `장비 획득: <b>${itemNames.join(', ')}</b><br>` : ''}물약 드롭 +${reward.potionDrops}개 · 사냥 중 물약 사용 -${reward.potionsUsed}개<br>✕로 닫아도 보상은 보관되며 다음 접속 때 다시 표시된다.</p>
      <div class="row"><button class="bigBtn" id="offlineClaim">정산 받기</button></div>`, 'dialog');
    this.offlineSettlementOpen = true;
    const claimToken = pending.token;
    $('offlineClaim').onclick = () => {
      const cur = this.save.pendingOfflineHunt;
      if (!cur || cur.token !== claimToken) {
        this.offlineSettlementOpen = false;
        this.hideModal(); this.toast('이미 정산된 보상이다'); return;
      }
      // Clear + grant in one save mutation, then persist once (QA-042).
      this.save.pendingOfflineHunt = null;
      this.offlinePendingMs = 0; this.offlineToken = 0;
      this.offlineSettlementOpen = false;
      this.save.idleSince = Date.now(); // idle reward does not double-pay
      this.save.gold += reward.gold - (reward.goldSpentOnPotions ?? 0); this.save.essence += reward.essence;
      const levelBeforeClaim = this.save.level;
      this.save.level = Math.max(this.save.level, reward.levelAfter);
      if (reward.levelAfter > levelBeforeClaim) this.save.exp = reward.expAfter;
      else { const lv = gainExp(this.save.level, this.save.exp, reward.exp); this.save.level = lv.level; this.save.exp = lv.exp; }
      if (this.save.level > levelBeforeClaim) { const ns = this.stats(); this.save.hp = ns.maxHp; this.save.mp = ns.maxMp; audio.playSfx('level_up'); }
      for (const id of itemIds) this.save.items.push(makeItem(id, this.rng));
      // potions: consume basic first, then large; drops are basic potions
      let toUse = reward.potionsUsed;
      const useBasic = Math.min(toUse, this.potionCount('hpPotion'));
      this.save.consumables.hpPotion = this.potionCount('hpPotion') - useBasic; toUse -= useBasic;
      if (toUse > 0) this.save.consumables.hpPotionL = Math.max(0, this.potionCount('hpPotionL') - toUse);
      this.save.consumables.hpPotion = this.potionCount('hpPotion') + reward.potionDrops;
      this.addCounter('kills', reward.kills); this.addCounter('dailyKills', reward.kills);
      this.addCounter(`kills_${pending.regionId}`, reward.kills);
      if (reward.eliteKills > 0) {
        this.addCounter('eliteKills', reward.eliteKills);
        this.addCounter(`elite_${pending.regionId}`, reward.eliteKills);
      }
      if (this.save.quest === 'hunt' && pending.regionId === 'meadow') {
        this.save.hunt += reward.kills;
        if (this.save.hunt >= HUNT_GOAL) this.save.quest = 'boss';
      }
      audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.refreshPotionBtn(); this.hideModal();
      this.toast(`오프라인 자동사냥 정산! ${reward.kills}처치 · 골드 +${reward.gold.toLocaleString()}`);
      // A queued later period settles next, in order (QA-042).
      if (this.deferredOfflineMs >= 5 * 60000) {
        this.offlinePendingMs = this.deferredOfflineMs; this.offlineToken = this.deferredOfflineToken;
        this.deferredOfflineMs = 0; this.deferredOfflineToken = 0;
        window.setTimeout(() => this.checkIdleSettlement(), 400);
      }
    };
  }
  resetFog(region: { y0: number; y1: number }): void {
    this.fog.setPosition(0, region.y0);
    this.fog.resize(WORLD_W, region.y1 - region.y0);
    this.fog.clear();
    this.fog.fill(0x0d1f2b, this.save.lighthouseLit ? 0.08 : 0.32);
    this.lastFogX = -999; this.lastFogY = -999;
  }
  eraseFog(x: number, y: number, scale = 1): void {
    if (scale === 1 && Math.hypot(x - this.lastFogX, y - this.lastFogY) < 26) return;
    if (scale === 1) { this.lastFogX = x; this.lastFogY = y; }
    this.fog.erase('fog-brush', x - 170, y - this.fog.y - 170);
    if (scale !== 1) return;
    const key = `${Math.floor(x / 130)},${Math.floor(y / 130)}`;
    this.explored.add(key);
  }

  // ---------- DOM UI ----------
  applyQuality(): void {
    this.effectiveQuality = this.save.quality === 'low' ? 'low' : 'high';
    this.butterflies.forEach((b, i) => b.setVisible(this.effectiveQuality === 'high' || i < 2));
    const fpsEl = document.getElementById('fpsMeter');
    if (fpsEl) fpsEl.style.display = this.save.showFps ? 'block' : 'none';
  }
  toastTimer = 0;
  lastToast = '';
  toast(msg: string): void {
    msg = fmtTextNums(msg); // F-03: 4+ digit numbers always comma-formatted
    const el = $('toast');
    if (msg === this.lastToast && el.style.display === 'block') return;
    if (el.style.display === 'block') {
      // R09: queue instead of overwriting/stacking; keep at most two
      // pending notices so 3x auto-hunt cannot bury the HUD.
      if (!this.toastQueue.includes(msg)) {
        this.toastQueue.push(msg);
        if (this.toastQueue.length > 2) this.toastQueue.shift();
      }
      return;
    }
    this.showToast(msg);
  }
  showToast(msg: string): void {
    this.lastToast = msg;
    const el = $('toast'); el.textContent = msg; el.style.display = 'block';
    this.anchorToast(el);
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      el.style.display = 'none'; this.lastToast = '';
      const next = this.toastQueue.shift();
      if (next) this.showToast(next);
    }, 2600);
  }
  potionCount(id: string): number { return this.save.consumables?.[id] ?? 0; }
  bestHpPotionId(): string {
    const ratio = this.save.hp / Math.max(1, this.stats().maxHp);
    if (ratio <= 0.35 && this.potionCount('hpPotion') > 0) return 'hpPotion';
    if (this.potionCount('hpPotionL') > 0 && this.save.level >= 20) return 'hpPotionL';
    return 'hpPotion';
  }
  usePotion(id: string, silent = false): boolean {
    const def = consumableById(id); if (!def) return false;
    if (def.cleanse) {
      if (this.potionCount(id) <= 0) { if (!silent) this.toast(`${this.particle(def.name, '이가')} 없다 · 가방에서 구매`); return false; }
      if (Date.now() < this.cleanseCdUntil) { if (!silent) this.toast('정화 물약 쿨다운 중'); return false; }
      this.save.consumables[id] = this.potionCount(id) - 1;
      this.cleanseCdUntil = Date.now() + 12000;
      this.heroDotStacks = 0; this.heroDefBreak = 0; this.heroDefBreakTurns = 0;
      audio.playSfx('potion_use');
      this.toast(`${def.name} 사용 · 디버프 해제 (남은 ${this.potionCount(id)}개)`);
      this.persist(); this.refreshHud();
      return true;
    }
    const st = this.stats(); const now = Date.now();
    const cur = def.hpPct > 0 ? this.save.hp : this.save.mp;
    const max = def.hpPct > 0 ? st.maxHp : st.maxMp;
    if (!potionUsable(this.potionCount(id), this.potionCooldownUntil, now, cur, max)) {
      if (!silent) this.toast(this.potionCount(id) <= 0 ? `${this.particle(def.name, '이가')} 없다 · 가방에서 구매` : now < this.potionCooldownUntil ? '물약 쿨다운 중' : '이미 가득 찼다');
      return false;
    }
    this.save.consumables[id] = this.potionCount(id) - 1;
    this.potionCooldownUntil = now + POTION_COOLDOWN_MS;
    if (def.hpPct > 0) this.save.hp = Math.min(st.maxHp, this.save.hp + potionRestore(st.maxHp, def.hpPct));
    if (def.mpPct > 0) this.save.mp = Math.min(st.maxMp, this.save.mp + potionRestore(st.maxMp, def.mpPct));
    audio.playSfx('potion_use');
    this.toast(`${def.name} 사용 · ${def.desc} (남은 ${this.potionCount(id)}개)`);
    this.persist(); this.refreshHud(); this.refreshPotionBtn();
    return true;
  }
  buyPotion(id: string): boolean {
    const def = consumableById(id); if (!def) return false;
    // ② 정화의 물약(essencePrice 300): 골드·룬 정수를 둘 다 확인한 뒤 원자적으로 함께 차감한다.
    const block = potionPurchaseBlock(def, { level: this.save.level, gold: this.save.gold, essence: this.save.essence });
    if (block === 'locked') { this.toast(`Lv.${def.unlockLevel}부터 구매할 수 있다`); return false; }
    if (block === 'gold') { this.toast(`골드가 부족하다 (${def.price.toLocaleString()}G 필요)`); return false; }
    if (block === 'essence') { this.toast(`룬 정수가 부족하다 (${(def.essencePrice ?? 0).toLocaleString()} 필요)`); return false; }
    this.save.gold -= def.price;
    if ((def.essencePrice ?? 0) > 0) this.save.essence -= def.essencePrice!;
    this.save.consumables[id] = this.potionCount(id) + 1;
    audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.refreshPotionBtn();
    this.toast(`${def.name} 구매 · 보유 ${this.potionCount(id)}개`);
    return true;
  }
  // r107: potions live in the inventory grid like equipment; tapping a
  // potion cell opens this use/buy popup (same sheet as equipment detail).
  bItemArt(defId: string, frameOverride?: string): string {
    const def = ITEMS[defId];
    if (!def) return this.bEmptyArt();
    const frame = frameOverride ?? GRADE_B_FRAME[def.grade] ?? 'slate';
    const icon = ITEM_B_ICON[defId];
    const iconScale = defId === 'staff1' ? ' bAssetIcon--staff'
      : defId === 'bow1' ? ' bAssetIcon--bow' : '';
    const inner = icon
      ? `<img class="bAssetIcon${iconScale}" data-b-icon="${icon}" src="${bBagIconUrl(icon)}" alt="" draggable="false">`
      : `<span class="bAssetIcon bAssetSvg">${this.itemIconSvg(def.slot, def.id)}</span>`;
    return `<span class="bAsset"><img class="bAssetFrame" src="${bBagFrameUrl(frame)}" alt="" draggable="false">${inner}</span>`;
  }
  bEmptyArt(): string {
    return `<span class="bAsset"><img class="bAssetFrame" src="${bBagFrameUrl('slate')}" alt="" draggable="false"><span class="emptySlotMark">·</span></span>`;
  }
  bPotionArt(id: string): string {
    const frame = id === 'mpPotion' ? 'blue' : id === 'hpPotionL' ? 'purple'
      : id === 'cleansePotion' ? 'gold' : 'green';
    return `<span class="bAsset"><img class="bAssetFrame" src="${bBagFrameUrl(frame)}" alt="" draggable="false"><img class="bAssetIcon" src="${bPotionIconUrl(id)}" alt="" draggable="false"></span>`;
  }
  potionFrame(id: string): string {
    return id === 'mpPotion' ? 'blue' : id === 'hpPotionL' ? 'purple'
      : id === 'cleansePotion' ? 'gold' : 'green';
  }
  showPotionDetail(id: string): void {
    const def = consumableById(id); if (!def) { this.hideItemSheet(); return; }
    const count = this.potionCount(id);
    const locked = this.save.level < def.unlockLevel;
    const essencePrice = def.essencePrice ?? 0;
    const buyBlocked = potionPurchaseBlock(def, { level: this.save.level, gold: this.save.gold, essence: this.save.essence }) !== null;
    const costLabel = `${def.price.toLocaleString()}G${essencePrice > 0 ? ` · 룬 정수 ${essencePrice.toLocaleString()}` : ''}`;
    const shortLabel = `${def.price.toLocaleString()}G${essencePrice > 0 ? `+정수 ${essencePrice.toLocaleString()}` : ''}`;
    const sheet = $('itemSheet');
    const tile = `<span class="slot" style="--frame:url('${bBagFrameUrl(this.potionFrame(id))}')"><img src="${bPotionIconUrl(id)}" alt="" draggable="false"><span class="slotbadge">×${count}</span></span>`;
    sheet.innerHTML = `
    <section class="pop item-pop" role="dialog" aria-modal="true" aria-label="${def.name} 상세">
      <div class="mhead"><h2>${def.name}</h2><button type="button" class="close" id="itemSheetClose" aria-label="상세 닫기"><span>×</span></button></div>
      <div class="pop-body">
        <div class="row item-head">
          <div class="item-tile">${tile}<span>${def.name}</span></div>
          <div class="grow"><h3>${def.name} <em>×${count}</em></h3>
            <div class="small">물약 · 보유 ${count}개${locked ? ` · Lv.${def.unlockLevel} 해금` : ''}</div>
            ${locked ? `<span class="tag">Lv.${def.unlockLevel} 해금</span>` : '<span class="tag green">사용 가능</span>'}
          </div>
        </div>
        <div class="pnote">${def.desc}<br>구매 비용: ${costLabel}${essencePrice > 0 && this.save.essence < essencePrice ? `<br><b style="color:#b03a2e">룬 정수 부족 (${Math.floor(this.save.essence).toLocaleString()} / ${essencePrice.toLocaleString()})</b>` : ''}</div>
        ${this.inBattle ? '<div class="battleNotice">전투 중 — 장비 변경은 즉시 전투 수치에 반영된다.</div>' : ''}
      </div>
      <div class="foot">
        <button type="button" class="btn" id="potionDetailBuy" ${locked || buyBlocked ? 'disabled' : ''}>구매 (${shortLabel})</button>
        <button type="button" class="btn primary" id="potionDetailUse" ${count > 0 && !locked ? '' : 'disabled'}>사용</button>
      </div>
    </section>`;
    sheet.classList.add('open');
    this.bagPopup = 'potion';
    this.fitItemSheetToBagRow();
    sheet.onclick = (e) => { if (e.target === sheet) this.closeBagPopup(); };
    $('itemSheetClose').onclick = () => this.closeBagPopup();
    const use = document.getElementById('potionDetailUse');
    if (use) use.onclick = () => { if (this.usePotion(id)) { this.showBagPanel(); this.showPotionDetail(id); } };
    const buy = document.getElementById('potionDetailBuy');
    if (buy) buy.onclick = () => { if (this.buyPotion(id)) { this.showBagPanel(); this.showPotionDetail(id); } };
  }
  refreshPotionBtn(): void {
    const b = document.getElementById('potionBtn') as HTMLButtonElement | null; if (!b) return;
    const id = this.bestHpPotionId(); const def = consumableById(id)!;
    const cd = Math.max(0, Math.ceil((this.potionCooldownUntil - Date.now()) / 1000));
    const pData = bAssetData(`potion:${id}`);
    const pIcon = pData ? `<img src="${pData}" data-b-asset="potion:${id}" alt="" draggable="false">` : this.potionIconSvg(id);
    b.innerHTML = `<span class="ic potionQuickIc">${pIcon}</span><span class="nm">물약</span><span class="mp mp-cost">${cd > 0 ? cd + '초' : '×' + this.potionCount(id)}</span>`;
    applyBAssetDom();
    const pImg = b.querySelector<HTMLImageElement>('.potionQuickIc img');
    if (pImg) pImg.onerror = () => { pImg.outerHTML = this.potionIconSvg(id); };
    b.disabled = this.potionCount(id) <= 0;
    b.setAttribute('aria-label', `${def.name} ${this.potionCount(id)}개 보유, 눌러서 사용`);
  }
  refreshHud(): void {
    const s = this.stats();
    $('heroName').textContent = `토미 · ${this.className()}`;
    this.fitHeroName();
    $('lvBadge').textContent = `Lv.${this.save.level}`;
    const hpPct = Math.max(0, Math.min(100, (this.save.hp / s.maxHp) * 100));
    const mpPct = Math.max(0, Math.min(100, (this.save.mp / s.maxMp) * 100));
    $('hpFill').style.clipPath = `inset(0 ${100 - hpPct}% 0 0)`;
    $('mpFill').style.clipPath = `inset(0 ${100 - mpPct}% 0 0)`;
    $('power').textContent = `전투력 ${combatPower(s).toLocaleString()}`;
    // Stage 2: currency (.currency > .money ×2) is static markup with the
    // approved hud-icon assets (data-b-asset → applyBAssetDom); only the
    // amount text is updated so decoded <img> nodes are never recreated.
    $('goldAmt').textContent = this.save.gold.toLocaleString();
    $('essenceAmt').textContent = Math.floor(this.save.essence).toLocaleString();
    const q = this.save.quest;
    $('questText').innerHTML = this.currentObjectiveHtml();
    $('questTitle').textContent = q === 'done' ? '새벽의 등대 여정' : '무인도의 여정 (1)';
    this.refreshGlobalXp();
    this.drawMinimap();
  }
  // Stage 4 Final(승인 c89592b9): 타이틀 제외 전 화면 공통 하단 경험치 바 — 실데이터 표시.
  // 승인 표기 `EXP 2,430 / 9,708 (25%)`: 현재/필요 실제 값 + 정수 %, fill = clamp(current/required,0,1) × 고정 트랙.
  // 만렙(MAX_LEVEL)은 `EXP MAX`·100%, 0/Infinity 분모 방어.
  refreshGlobalXp(): void {
    const el = document.getElementById('globalXp');
    if (!el) return;
    const fill = el.querySelector<HTMLElement>('.draft-xp-fill');
    const val = document.getElementById('globalXpValue');
    const maxed = this.save.level >= MAX_LEVEL;
    const need = maxed ? 0 : expForLevel(this.save.level);
    const cur = Math.max(0, Math.floor(this.save.exp));
    const ratio = need > 0 ? Math.max(0, Math.min(1, cur / need)) : 0;
    const pct = maxed ? 100 : need > 0 ? Math.floor(ratio * 100) : 0;
    const text = maxed ? 'EXP MAX' : `EXP ${fmtNum(cur)} / ${fmtNum(need)} (${pct}%)`;
    if (val) val.textContent = text;
    if (fill) fill.style.width = maxed ? '100%' : `${(ratio * 100).toFixed(4)}%`;
    el.setAttribute('aria-valuemin', '0');
    el.setAttribute('aria-valuemax', maxed ? '100' : String(need));
    el.setAttribute('aria-valuenow', maxed ? '100' : String(cur));
    el.setAttribute('aria-valuetext', maxed ? 'MAX' : `${fmtNum(cur)} / ${fmtNum(need)} (${pct}%)`);
  }
  drawMinimap(): void {
    const cv = $('minimap') as HTMLCanvasElement;
    const ctx = cv.getContext('2d')!;
    // r102: 376px backing store, 188 logical coords (retina-sharp minimap)
    const W = 188, H = 188;
    ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const region = this.currentRegion();
    const art = this.mapArt(region.id);
    const sx = (x: number) => (x / WORLD_W) * W;
    const sy = (y: number) => ((y - region.y0) / (region.y1 - region.y0)) * H;
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, W * 0.3, H);
    g.addColorStop(0, art.ground); g.addColorStop(1, art.ground2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // real decor silhouettes (same coordinate transform as region map)
    for (const d of this.decorPts) {
      if (d.y < region.y0 || d.y >= region.y1) continue;
      if (d.key === 'obj-tree' || d.key === 'obj-pine' || d.key === 'obj-bush') {
        ctx.fillStyle = region.id === 'snow' ? '#5d84a5' : region.id === 'dungeon' ? '#6b4fa1' : '#1f5c38';
        const x = sx(d.x), y = sy(d.y);
        ctx.beginPath(); ctx.moveTo(x - 7, y + 6); ctx.lineTo(x, y - 10); ctx.lineTo(x + 7, y + 6); ctx.closePath(); ctx.fill();
      } else if (d.key === 'obj-rock') {
        ctx.fillStyle = 'rgba(90,100,110,.9)';
        ctx.beginPath(); ctx.ellipse(sx(d.x), sy(d.y), 6, 4.5, 0, 0, 7); ctx.fill();
      } else if (d.key === 'obj-cottage' || d.key === 'obj-lighthouse') {
        ctx.fillStyle = '#f0e2c4'; ctx.fillRect(sx(d.x) - 6, sy(d.y) - 5, 12, 10);
        ctx.fillStyle = '#a8542e'; ctx.beginPath();
        ctx.moveTo(sx(d.x) - 8, sy(d.y) - 5); ctx.lineTo(sx(d.x), sy(d.y) - 13); ctx.lineTo(sx(d.x) + 8, sy(d.y) - 5);
        ctx.closePath(); ctx.fill();
      }
    }
    const target = this.questTarget();
    const badge = (x: number, y: number, fill: string, glyph: string, r = 13) => {
      ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = `bold ${r + 3}px Malgun Gothic, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(glyph, x, y + 1);
    };
    for (const poi of this.pois) {
      if (!poi.alive || poi.regionId !== region.id) continue;
      if (poi === target) continue;
      if (poi.kind === 'boss') badge(sx(poi.x), sy(poi.y), '#c0392b', '⚔', 14);
      else if (poi.kind === 'portal') badge(sx(poi.x), sy(poi.y), '#2470a8', '◆', 12);
      else if (poi.kind === 'dungeon') badge(sx(poi.x), sy(poi.y), '#5b3a8a', '⬟', 12);
      else if (poi.kind === 'npc') badge(sx(poi.x), sy(poi.y), '#b8860b', '!', 11);
    }
    if (target && target.regionId === region.id) {
      ctx.strokeStyle = 'rgba(255,217,122,.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx(target.x), sy(target.y), 20, 0, 7); ctx.stroke();
      badge(sx(target.x), sy(target.y), '#e8a33d', '★', 15);
    }
    // player direction arrow at real position
    const px = sx(this.hero.x), py = sy(this.hero.y);
    ctx.save(); ctx.translate(px, py); ctx.rotate(this.heroAngle + Math.PI / 2);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#274b8f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(11, 12); ctx.lineTo(0, 6); ctx.lineTo(-11, 12);
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.fillStyle = 'rgba(20,32,26,.72)';
    ctx.beginPath(); ctx.arc(W - 17, 17, 13, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 15px Malgun Gothic, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('N', W - 17, 18);
    const localName = region.id === 'meadow'
      ? (this.hero.x > 1020 && this.hero.y < 1120 ? '등대 유적' : this.hero.y < 1080 ? '새벽 마을' : '새벽 초원')
      : region.name;
    $('regionLabel').textContent = `${localName} · ${regionLevelRange(region.recommendedLevel, region.rangeLabel)}`;
  }
  // QA-032: 'panel' = full-height management menu, 'dialog' = short
  // content-height result/confirm popup (never full screen).
  showModal(title: string, html: string, kind: 'panel' | 'dialog' = 'panel'): void {
    syncShellVars();
    this.clearAttendanceTimer();
    // Stage 5: 메뉴 팝업(#itemSheet.menu-pop: 7일 출석·동료 팝업·플레이 안내)이 떠 있을 때 모달을 열면 팝업을 먼저 닫는다.
    if (document.getElementById('itemSheet')?.classList.contains('menu-pop')) this.hideItemSheet();
    if (!['방치 보상 정산', '오프라인 자동사냥 정산', '매일 출석'].includes(title)) this.attendanceQueued = false;
    this.offlineSettlementOpen = false; // QA-042: only the settlement dialog sets this
    if (title !== '패치 내역') this.patchNotesOpen = false;
    // preserve scroll position when re-rendering the same panel
    // (e.g. repeated companion enhance clicks must not jump to top)
    const body = $('modalBody');
    const samePanel = kind === 'panel' && this.modalOpen() && $('modalTitle').textContent === title;
    const prevScroll = samePanel ? body.scrollTop : 0;
    const modal = $('modal');
    modal.classList.remove('mapModal', 'map-modal', 'challenge-modal', 'bag-modal', 'character-modal', 'jobs-modal', 'skill-modal', 'party-modal', 'quest-modal', 'settings-modal', 'codex-tab',
      'draft-character', 'draft-outside', 'draft-passive-clip', 'cloud-conflict-modal', 'cloud-link-modal'); // Stage 4 Final c89592b9 상태 클래스 초기화
    $('modalTitle').textContent = title;
    $('modalHead').style.display = '';
    // Stage 3: 헤더 chip·하단 footer 는 가방(승인 bag-modal)에서만 사용한다.
    const headChip = document.getElementById('modalHeadChip');
    if (headChip) { headChip.hidden = true; headChip.textContent = ''; }
    const modalFoot = this.modalFootRef ?? document.getElementById('modalFoot');
    if (modalFoot) {
      this.modalFootRef = modalFoot;
      if (!modalFoot.isConnected) body.insertAdjacentElement('afterend', modalFoot);
      modalFoot.hidden = true; modalFoot.innerHTML = '';
    }
    const skillSp = document.getElementById('modalSkillSp');
    if (skillSp) { skillSp.hidden = true; skillSp.innerHTML = ''; }
    const attEntryBtn = document.getElementById('modalAttEntry') as HTMLButtonElement | null;
    if (attEntryBtn) { attEntryBtn.hidden = true; attEntryBtn.onclick = null; }
    body.classList.remove('fit');
    const headIcon = document.getElementById('modalHeadIcon') as HTMLImageElement | null;
    if (headIcon) {
      const iconUrl = title === '도전' || title === '지도' ? bHudIconUrl('nav_adventure') : title === '가방' ? bHudIconUrl('nav_bag')
        : title === '동료 · 파티' ? bHudIconUrl('nav_companions') : title === '퀘스트' ? bHudIconUrl('nav_quests')
        : title === '설정' || title === '패치 내역' ? bHudIconUrl('nav_settings') : '';
      if (iconUrl) { headIcon.src = iconUrl; headIcon.hidden = false; } else { headIcon.hidden = true; headIcon.removeAttribute('src'); }
    }
    body.innerHTML = html;
    modal.classList.toggle('modal-dialog', kind === 'dialog');
    modal.style.display = 'flex'; modal.classList.add('open'); // B-03 toast placement key
    body.scrollTop = prevScroll;
    if (prevScroll > 0) requestAnimationFrame(() => { body.scrollTop = prevScroll; });
    this.syncDialogueLayer();
    this.reanchorToast();
  }
  // X / Escape: the patch-notes panel is a child of settings, so closing
  // it returns to the settings panel; every other panel closes outright.
  closeModal(): void {
    if (this.battleResultOpen() && $('modal').style.display !== 'flex') { this.closeBattleResult(); return; }
    if (this.patchNotesOpen && this.modalOpen()) {
      this.patchNotesOpen = false;
      this.showSettingsPanel();
      return;
    }
    this.hideModal();
  }
  hideModal(): void {
    this.clearAttendanceTimer();
    this.patchNotesOpen = false;
    this.bagFilterOpen = false;
    // QA-042: closing the settlement dialog defers it; the snapshot stays
    // in the save and is re-presented on next entry, reward intact.
    if (this.offlineSettlementOpen && this.save.pendingOfflineHunt) {
      this.offlineSettlementOpen = false;
      this.toast('오프라인 정산 보상은 보관됐다. 다음 접속 때 다시 표시된다');
    }
    this.openNav = null;
    $('modal').style.display = 'none'; $('modal').classList.remove('open');
    this.hideItemSheet();
    document.querySelectorAll('.navBtn').forEach(b => b.classList.remove('active'));
    // QA-035: a battle result that waited behind this menu shows now.
    if (this.pendingResult && !this.inBattle) {
      const pending = this.pendingResult; this.pendingResult = null;
      if (pending.token === this.resultToken) pending.show();
    }
    // Attendance queue: settlement claimed or X-closed -> open once if
    // still claimable today (maybeOpenAttendance re-checks every guard).
    if (this.attendanceQueued && !this.pendingResult && !this.dialogueOpen
      && !document.body.classList.contains('title-on') && this.deferredOfflineMs < 5 * 60000) {
      this.attendanceQueued = false;
      window.setTimeout(() => this.maybeOpenAttendance(), 60);
    }
    this.syncDialogueLayer();
    this.reanchorToast();
    this.onOverlayClosed();
  }
  hideItemSheet(): void {
    const wasAttendance = this.bagPopup === 'attendance';
    if (this._attOutsideClick) { document.removeEventListener('click', this._attOutsideClick, true); this._attOutsideClick = null; }
    if (wasAttendance) { this.clearAttendanceTimer(); this.attNotice = ''; this.attReceipt = ''; this.attPackTried = false; }
    const sheet = document.getElementById('itemSheet');
    if (sheet) { sheet.classList.remove('open', 'menu-pop'); sheet.innerHTML = ''; sheet.style.bottom = ''; }
    this.bagPopup = null;
    this.syncDialogueLayer();
    this.reanchorToast();
    // QA-035/Stage 5 HOLD: 팝업 뒤에 대기하던 전투 결과는 팝업이 닫히고 메뉴도 없을 때 표시한다.
    if (!this.modalOpen() && this.pendingResult && !this.inBattle) {
      const pending = this.pendingResult; this.pendingResult = null;
      if (pending.token === this.resultToken) pending.show();
    }
    this.onOverlayClosed();
    // After the post-tutorial attendance popup closes, offer the one-time account link prompt.
    if (wasAttendance && this.cloudLinkPromptAfterAttendance) {
      this.cloudLinkPromptAfterAttendance = false;
      this.maybeScheduleCloudLinkPrompt(250);
    }
  }
  // P1(가방 하단 버튼 잘림): 아이템 상세 팝업(#itemSheet)은 가방 하단 3버튼 줄(#modalFoot)을
  // 덮지 않고 그 위 영역만 덮는다 — 상세가 열려 있어도 3버튼은 항상 보이고 누를 수 있다.
  // (1-B 결정: 승인 468b2222 팝업 모양은 그대로, overlay 하단만 footer 상단에 맞춤)
  fitItemSheetToBagRow(): void {
    const sheet = document.getElementById('itemSheet');
    if (!sheet) return;
    // #46(TR-01): 가방 아이템 상세(#itemSheet.open:not(.menu-pop)) 전용으로만 적용 — 전체화면 menu-pop 은 건드리지 않는다.
    if (sheet.classList.contains('menu-pop')) { sheet.style.bottom = ''; return; }
    const row = document.getElementById('modalFoot') as HTMLElement | null;
    if (!row || row.hidden) { sheet.style.bottom = ''; return; }
    const r = row.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    sheet.style.bottom = `${Math.max(0, Math.round(vh - r.top))}px`;
  }
  // QA-034 (정책 변경 2026-12-27): equipment/skill changes are allowed in
  // battle and apply immediately (stats are computed live); party/class/
  // economy changes stay blocked. Returns true if blocked.
  syncAutoHuntHud(): void {
    this.autoBattle = this.save.autoBattle ?? true;
    const b = document.getElementById('autoHuntHud');
    if (b) {
      const on = !!this.save.autoHunt;
      const st = b.querySelector('.hud-auto-state');
      if (st) st.textContent = on ? 'ON' : 'OFF';
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', `자동사냥 ${on ? 'ON' : 'OFF'}`);
    }
    this.syncBattleSpeedHud();
  }
  toggleAutoHunt(): void {
    // B-01: auto-hunt (field) and battle auto are separate; turning
    // auto-hunt off must not freeze the first battle.
    this.save.autoHunt = !this.save.autoHunt;
    this.persist(); this.syncAutoHuntHud();
    this.toast(this.save.autoHunt ? '자동사냥 ON · 게임을 꺼도 최대 12시간 오프라인 사냥' : '자동사냥 OFF · 전투 오토는 유지된다');
  }
  battleLocked(_action: string): boolean {
    // All menus/actions are usable during battle (user directive r93):
    // equipment, skills, advancement, class switch, party, rewards, map.
    return false;
  }
  battleNoticeHtml(): string {
    // Menu use during battle remains enabled; no banner text or reserved height.
    return '';
  }
  // QA-035: schedule a battle-end result; stale tokens are dropped and the
  // result waits instead of covering an open menu or a new battle.
  scheduleResult(delayMs: number, show: () => void): void {
    const token = ++this.resultToken;
    const delay = scaleBattleMs(delayMs, this.effectiveBattleSpeed());
    window.setTimeout(() => {
      if (token !== this.resultToken) return; // superseded by newer state
      if (this.inBattle || this.modalOpen() || this.menuPopOpen()) {
        this.pendingResult = { token, show };
        this.toast('전투 결과 대기 중 — 메뉴를 닫으면 표시된다 (보상은 이미 지급됨)');
        return;
      }
      show();
    }, delay);
  }
  invalidatePendingResult(): void {
    this.resultToken++;
    this.pendingResult = null;
  }
  // ---------- Stage 21 3차 [21-4]: 전투 결과 전용 배너 ----------
  battleResultOpen(): boolean {
    return !!document.getElementById('battleResult')?.classList.contains('show');
  }
  /** 이번 전투의 실측 요약. 추적 전(0) 값은 항목에서 빠진다(가짜 수치 없음). */
  battleSummary(): BattleSummary {
    const s: BattleSummary = {};
    if (this.battleStartedAt > 0) s.elapsedMs = Math.max(0, Math.round(performance.now() - this.battleStartedAt));
    if (this.battleKills > 0) s.kills = this.battleKills;
    if (this.battleMaxHit > 0) s.maxHit = Math.round(this.battleMaxHit);
    return s;
  }
  battleSubtitle(defs: Array<{ name: string }>): string {
    const names = [...new Set(defs.map(d => d.name))];
    if (!names.length) return '';
    return names.length <= 2 ? names.join(' · ') : `${names.slice(0, 2).join(' · ')} 외 ${names.length - 2}종`;
  }
  showBattleResult(model: BattleResultModel): void {
    const el = document.getElementById('battleResult');
    if (!el) return;
    el.innerHTML = battleResultHtml(model);
    el.classList.toggle('is-victory', model.tone === 'victory');
    el.classList.toggle('is-defeat', model.tone === 'defeat');
    el.classList.add('show');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('battle-result-on');
    const confirmId = model.confirmId ?? (model.tone === 'victory' ? 'victoryOk' : 'defeatOk');
    const btn = document.getElementById(confirmId);
    if (btn) btn.onclick = () => { audio.playSfx('ui_tap'); this.closeBattleResult(); };
  }
  closeBattleResult(): void {
    const el = document.getElementById('battleResult');
    if (!el) return;
    el.classList.remove('show', 'is-victory', 'is-defeat');
    el.innerHTML = '';
    el.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('battle-result-on');
    this.syncDialogueLayer();
    this.onOverlayClosed();
    // QA-035: another result that waited behind this overlay shows now.
    if (this.pendingResult && !this.inBattle) {
      const pending = this.pendingResult; this.pendingResult = null;
      if (pending.token === this.resultToken) pending.show();
    }
    if (this.attendanceQueued && !this.pendingResult && !this.dialogueOpen
      && !document.body.classList.contains('title-on') && this.deferredOfflineMs < 5 * 60000) {
      this.attendanceQueued = false;
      window.setTimeout(() => this.maybeOpenAttendance(), 60);
    }
  }
  modalOpen(): boolean { return $('modal').style.display === 'flex' || this.battleResultOpen(); }
  tabsHtml(active: string, tabs: Array<[string, string]>): string {
    return `<div class="tabs">${tabs.map(([id, label]) =>
      `<button class="tabBtn ${active === id ? 'active' : ''}" data-tab="${id}">${label}</button>`).join('')}</div>`;
  }
  bindTabs(fn: (id: string) => void): void {
    document.querySelectorAll('[data-tab]').forEach(b => {
      (b as HTMLButtonElement).onclick = () => fn((b as HTMLElement).dataset.tab!);
    });
  }
  skillIconSvg(id: string): string {
    const paths: Record<string, string> = {
      whirl: '<path d="M20 12a8 8 0 11-2.3-5.6M20 3v5h-5"/>',
      heavy: '<path d="M5 19L17 7M14 4l6 6-3 1-4-4z"/>',
      heal: '<path d="M12 3v18M5 10h14M7 21c3-2 7-2 10 0"/>',
      dawnblade: '<path d="M4 18h16M6 18a6 6 0 0112 0M12 5V3M5 8l-1.5-1.5M19 8l1.5-1.5"/>',
      firering: '<path d="M12 3c2 4 6 6 6 10a6 6 0 11-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-2 0-4 0-6z"/>',
      frostbolt: '<path d="M12 3v18M5 7l14 10M19 7L5 17M12 3l-2 3M12 3l2 3M12 21l-2-3M12 21l2-3"/>',
      manashield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
      meteor: '<circle cx="16" cy="16" r="4.5"/><path d="M13 13L4 4M16 10L9 3M10 16L3 9"/>',
      shieldbash: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM9 12h6"/>',
      tauntwall: '<path d="M4 20V9l4 3V9l4 3V9l4 3V9l4 3v8zM4 20h16"/>',
      holylight: '<circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.5 5.5l2 2M16.5 16.5l2 2M18.5 5.5l-2 2M7.5 16.5l-2 2"/>',
      judgement: '<path d="M12 4v13M6 7h12M6 7l-3 6a4 4 0 006 0zM18 7l-3 6a4 4 0 006 0zM8 21h8"/>',
      multishot: '<path d="M4 20L18 6M14 5h5v5M4 14L14 4M10 4h4v4M10 20L20 10M16 10h4v4"/>',
      pierce: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
      windstep: '<path d="M3 8h11a3 3 0 10-3-3M2 13h15a3 3 0 11-3 3M4 18h7"/>',
      arrowrain: '<path d="M6 3v10M3.5 10L6 13l2.5-3M12 3v13M9.5 13L12 16l2.5-3M18 3v10M15.5 10L18 13l2.5-3"/>',
      p_blade: '<path d="M5 19L17 7M14 4l6 6-3 1-4-4zM5 15l4 4"/>',
      p_vital: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z"/>',
      p_arcane: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11"/>',
      p_focus: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
      p_iron: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM8 12h8"/>',
      p_fort: '<path d="M5 21V8l3 2V8l4 3 4-3v2l3-2v13zM10 21v-5a2 2 0 014 0v5"/>',
      p_eagle: '<path d="M3 15c5-7 13-9 18-8-2 6-8 11-15 11l3-4-6 1z"/><circle cx="16" cy="9" r="1.4"/>',
      p_swift: '<path d="M3 8h11a3 3 0 10-3-3M2 13h15a3 3 0 11-3 3M4 18h7"/>',
      p_runeedge: '<path d="M12 3l5 9-5 9-5-9zM12 8v8"/>',
      p_guardstance: '<path d="M6 21V10l6-6 6 6v11M6 21h12M12 21v-7"/>',
      p_dawnwill: '<circle cx="12" cy="13" r="4"/><path d="M4 20h16M12 4V2M5 8L3.5 6.5M19 8l1.5-1.5"/>',
      p_starlight: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
      p_manaward: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 8l4 2.2v4.6L12 17l-4-2.2v-4.6z"/>',
      p_lifecircle: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/>',
      p_counter: '<path d="M5 5l9 9M19 5l-9 9M14 4l6 6-3 1-4-4zM4 14l6 6-1-3-4-4z"/>',
      p_lighthousewall: '<path d="M9 21l1.5-12h3L15 21M8 21h8M10 9l-4-2M14 9l4-2M12 9V5"/>',
      p_unyielding: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10zM12 8v6"/>',
      p_hunter: '<path d="M4 20C10 14 15 9 20 4M20 4h-6M20 4v6M6 13l5 5"/>',
      p_windcloak: '<path d="M5 20c0-8 4-14 14-16-1 10-6 15-14 16zM5 20c3-5 7-9 11-12"/>',
      p_forestlife: '<circle cx="12" cy="10" r="3"/><path d="M12 13v8M7 21c1-3 3-4 5-4s4 1 5 4M6 7c2 0 3 1 4 3M18 7c-2 0-3 1-4 3"/>',
      p_dawnedge: '<path d="M5 19L17 7M14 4l6 6-3 1-4-4zM4 21h16M7 21a5 5 0 0110 0"/>',
      p_ironwill: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM12 8v8"/>',
      p_warriorheart: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10zM5 5l14 14"/>',
      p_critblade: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM18 18l3 3"/>',
      p_swiftblade: '<path d="M3 8h10M2 13h14M4 18h8M15 5l6 6-6 6"/>',
      p_lighthouserune: '<path d="M9 21l1.5-11h3L15 21M8 21h8M12 3l2 4h-4zM5 7l4 1M19 7l-4 1"/>',
      p_ember: '<path d="M12 21a5 5 0 005-5c0-3-2-5-5-8-3 3-5 5-5 8a5 5 0 005 5zM12 3v3"/>',
      p_frostward: '<path d="M12 3v18M5 7l14 10M19 7L5 17M12 3l-2 3M12 3l2 3"/>',
      p_manaheart: '<circle cx="12" cy="12" r="8"/><path d="M12 17s-4-2.6-4-5.5A2.3 2.3 0 0112 10a2.3 2.3 0 014 1.5C16 14.4 12 17 12 17z"/>',
      p_arcaneeye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
      p_galecast: '<path d="M3 8h11a3 3 0 10-3-3M2 13h15a3 3 0 11-3 3M4 18h7M17 4l3 3-3 3"/>',
      p_starrune: '<path d="M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/><circle cx="12" cy="12" r="2"/>',
      p_oath: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM9 12l2 2 4-4"/>',
      p_bulwark: '<path d="M4 21V9h4V6h4v3h4V6h4v15zM4 21h16M10 21v-6h4v6"/>',
      p_shieldedge: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM7 17L17 7"/>',
      p_aegis: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 8l4 2.2v4.6L12 17l-4-2.2v-4.6z"/>',
      p_steadfast: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10zM8 21h8"/>',
      p_dawnwall: '<path d="M4 21V12h16v9M4 21h16M8 12a4 4 0 018 0M12 4V2"/>',
      p_sharpshot: '<circle cx="12" cy="12" r="8"/><path d="M12 12L20 4M15 4h5v5"/>',
      p_camouflage: '<path d="M5 20c0-8 4-14 14-16-1 10-6 15-14 16zM5 20c3-5 7-9 11-12M8 14h.1M14 8h.1"/>',
      p_wildheart: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10zM7 6c1-2 3-3 5-3"/>',
      p_deadeye: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r=".5"/>',
      p_tailwind: '<path d="M3 8h11a3 3 0 10-3-3M2 13h15a3 3 0 11-3 3M4 18h10"/>',
      p_moonarrow: '<path d="M19 4a8 8 0 10 1 12A9 9 0 0119 4zM5 19L17 7M14 4l6 6"/>',
      chargeblade: '<path d="M4 12h13M13 6l6 6-6 6M4 7l5 5-5 5"/>',
      swordwave: '<path d="M3 8c4-3 8 3 12 0M3 13c4-3 8 3 12 0M3 18c4-3 8 3 12 0M18 5l3 7-3 7"/>',
      bloodoath: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10zM12 7v7M8.5 10.5h7"/>',
      heavensword: '<path d="M12 3v13M8 8l4-5 4 5M7 16h10M9 21l3-3 3 3"/>',
      chainlightning: '<path d="M13 3L6 13h5l-2 8 8-11h-5z"/>',
      icespear: '<path d="M5 19L17 7M17 7l-6 1M17 7l-1 6M8 8l3 3M5 13l3 3"/>',
      manaspring: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v3M12 17v3"/>',
      meteorshower: '<circle cx="17" cy="17" r="3.5"/><circle cx="9" cy="18" r="2.5"/><path d="M14 14L5 5M17 13L11 4M7 15L3 9"/>',
      earthslam: '<path d="M4 18h16M7 18l3-6 2 4 3-7 2 9M12 3v4"/>',
      wallcharge: '<path d="M5 21V8l4 3V8l4 3V8l4 3v10zM3 13h6M6 10l3 3-3 3"/>',
      dawnprayer: '<path d="M6 20a6 6 0 0112 0M4 20h16M12 8V4M12 4l-2 2M12 4l2 2"/>',
      lighthousejudge: '<path d="M9 21l1.5-11h3L15 21M8 21h8M5 7l4 1M19 7l-4 1M12 3l1.5 3h-3z"/>',
      rapidshot: '<path d="M3 18L16 5M13 4h5v5M3 12L12 3M9 3h4v4M9 21L20 10M16 10h4v4"/>',
      poisonarrow: '<path d="M4 20L18 6M14 5h5v5M9 15c2 0 4 2 4 4M6 12c3 0 5 2 6 5"/>',
      snaretrap: '<path d="M4 18a8 6 0 0116 0M4 18h16M8 14l2 4M16 14l-2 4M12 12v6"/>',
      starsnipe: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><circle cx="12" cy="11" r="1.5"/>',
      p_bladedance: '<path d="M20 12a8 8 0 11-2.3-5.6M20 3v5h-5M12 9v6M9 12h6"/>',
      p_stonebody: '<path d="M6 20l2-12h8l2 12zM6 20h12M10 12h4"/>',
      p_parry: '<path d="M5 5l10 10M19 5L9 15M15 19l4-4M5 19l4-4"/>',
      p_berserk: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10zM7 4l3 4M17 4l-3 4"/>',
      p_windstep2: '<path d="M3 9h11M2 14h15M5 19h8M17 6l4 4-4 4"/>',
      p_dawnchampion: '<circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M18 6l-2 2"/>',
      p_flameheart: '<path d="M12 21a5 5 0 005-5c0-3-2-5-5-8-3 3-5 5-5 8a5 5 0 005 5zM12 14s-2-1.3-2-2.8A1.4 1.4 0 0112 10a1.4 1.4 0 012 1.2C14 12.7 12 14 12 14z"/>',
      p_frostbody: '<path d="M12 3v18M6 6l12 12M18 6L6 18M12 7l-2-2M12 7l2-2"/>',
      p_runicshield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM12 8l3 4-3 4-3-4z"/>',
      p_stormmind: '<path d="M13 3L6 13h5l-2 8 8-11h-5zM4 5l2 2M20 5l-2 2"/>',
      p_swiftchant: '<path d="M4 8h10M3 13h14M5 18h8M18 5l3 3-3 3"/>',
      p_dawnsage: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM12 8l1 2.5L15.5 11 13 12l-1 2.5L11 12 8.5 11 11 10.5z"/>',
      p_ironwall: '<path d="M4 21V9h4V6h4v3h4V6h4v15zM4 15h16M8 9v6M16 9v6"/>',
      p_giantheart: '<path d="M12 21s-8-5-8-11a4.5 4.5 0 018-3 4.5 4.5 0 018 3c0 6-8 11-8 11z"/>',
      p_thorns: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM8 8l-2-2M16 8l2-2M12 7V4"/>',
      p_sacredward: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM12 8v7M8.5 11.5h7"/>',
      p_heavystep: '<path d="M7 20V10a3 3 0 016 0v10M7 20h10M17 20v-6"/>',
      p_lighthousekeeper: '<path d="M9 21l1.5-12h3L15 21M8 21h8M12 4a2 2 0 102 2M6 6l3 1M18 6l-3 1"/>',
      p_windarrow: '<path d="M4 20C10 14 15 9 20 4M20 4h-6M20 4v6M3 9h8M3 14h6"/>',
      p_foreststep: '<path d="M12 21v-8M12 13c-4 0-7-3-7-8 5 0 7 3 7 8zM12 11c0-4 2-7 7-7 0 5-3 7-7 7z"/>',
      p_leatherward: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM8 10h8M8 14h8"/>',
      p_hawkeye2: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r=".6"/>',
      p_wildvital: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10zM5 21c2-1 4-1 7 0 3-1 5-1 7 0"/>',
      p_dawnranger: '<path d="M6 20a6 6 0 0112 0M4 20h16M5 19L17 7M14 4l6 6-3 1-4-4z"/>',
      basic: '<path d="M5 19L17 7M14 4l6 6-3 1-4-4zM5 15l4 4"/>',
    };
    return `<svg viewBox="0 0 24 24">${paths[id] ?? '<path d="M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>'}</svg>`;
  }
  // r99 icon/weapon redesign. Reference rules (mobile RPG item icons):
  // silhouette first, one bold motif, weapons on the canvas diagonal,
  // thick dark outline + rim highlight so icons read at 28-44px, material
  // colour says tier while a soft aura behind the item says rarity grade.
  itemIconSvg(slot: string, defId = ''): string {
    const A: Record<string, [string, string, string, string]> = {
      sword1: ['#e6efdc', '#7d8b74', '#5d9c4a', 'leaf'], sword2: ['#eaf3ff', '#7d93ad', '#57b6e8', 'rune'],
      staff1: ['#c98d52', '#6e4520', '#7ac74f', 'sprout'], bow1: ['#c98d52', '#6e4520', '#a8dcff', 'wind'],
      armor1: ['#c98d52', '#6e4520', '#d9b380', 'stitch'], armor2: ['#a9c6e4', '#4d6b8f', '#ffd97a', 'lighthouse'],
      helm1: ['#c98d52', '#6e4520', '#d9b380', 'cap'], helm2: ['#dbe9f7', '#6d87a5', '#ffd97a', 'plume'],
      boots1: ['#b9834a', '#5f3d1c', '#c9a24d', 'strap'], boots2: ['#93a9c2', '#43586e', '#ffd97a', 'wing'],
      ring1: ['#e2ecd8', '#7d8b74', '#9fe8ff', 'drop'], ring2: ['#f4d67c', '#9a7414', '#57b6e8', 'rune'],
      neck1: ['#f4d67c', '#9a7414', '#ff9fb8', 'flower'], neck2: ['#f4d67c', '#9a7414', '#ffd97a', 'lighthouse'],
      forestSword: ['#cdeabb', '#4d7a3a', '#7ac74f', 'vine'], forestArmor: ['#74a85e', '#2e4d26', '#a8dc8a', 'moss'],
      forestHelm: ['#84b56a', '#33512a', '#ffd97a', 'crownLeaf'], forestBoots: ['#74985c', '#2e4222', '#a8dc8a', 'vine'],
      desertSword: ['#ffe3a3', '#b9853d', '#ff9a3d', 'sun'], desertArmor: ['#f4d67c', '#9a7414', '#fff0c0', 'sun'],
      desertHelm: ['#ffe3a3', '#b9853d', '#ff9a3d', 'sunCrown'], desertBoots: ['#eab96e', '#8a5f24', '#fff0c0', 'wing'],
      snowSword: ['#e6f7ff', '#6da8cc', '#ffffff', 'ice'], snowArmor: ['#cfe6f5', '#5d84a5', '#ffffff', 'snow'],
      snowHelm: ['#eef8ff', '#7da8c4', '#ffffff', 'iceCrown'], snowBoots: ['#bfdcf0', '#4d6b84', '#ffffff', 'fur'],
      abyssSword: ['#7a6aa8', '#241a3d', '#c99aff', 'abyssRune'], abyssArmor: ['#77689e', '#241a3d', '#c99aff', 'abyssRune'],
      abyssHelm: ['#6a5c94', '#1d1533', '#c99aff', 'darkCrown'], abyssBoots: ['#60538a', '#1d1533', '#c99aff', 'void'],
      abyssRing: ['#8a76b8', '#241a3d', '#c99aff', 'abyssRune'], abyssNeck: ['#f4d67c', '#8a5f24', '#ffe9a8', 'lighthouse'],
      canyonSword: ['#f5a878', '#7d3418', '#ffd9a8', 'canyon'], canyonArmor: ['#e07f52', '#6e2f1a', '#ffd9a8', 'canyon'],
      canyonHelm: ['#eda06e', '#6e2f1a', '#ffe9a8', 'darkCrown'], canyonBoots: ['#d1734a', '#5c2812', '#ffd9a8', 'void'],
      canyonRing: ['#f4bc55', '#7d3418', '#ffd9a8', 'canyon'], canyonNeck: ['#f4d67c', '#7d3418', '#ffe9a8', 'lighthouse'],
      ruinsSword: ['#b3a0d9', '#372a52', '#e8d9ff', 'ruins'], ruinsArmor: ['#9a86c4', '#2e2440', '#e8d9ff', 'ruins'],
      ruinsHelm: ['#bba8e0', '#2e2440', '#ffe9a8', 'darkCrown'], ruinsBoots: ['#8a76ab', '#2a1f3d', '#e8d9ff', 'void'],
      ruinsRing: ['#cdb4ea', '#372a52', '#e8d9ff', 'ruins'], ruinsNeck: ['#f4d67c', '#372a52', '#ffe9a8', 'lighthouse'],
      plateauSword: ['#b8e0ff', '#1d3355', '#e8f6ff', 'star'], plateauArmor: ['#8fc9f5', '#16283f', '#e8f6ff', 'star'],
      plateauHelm: ['#c9e8ff', '#16283f', '#ffe9a8', 'starCrown'], plateauBoots: ['#7ab8e8', '#122238', '#e8f6ff', 'star'],
      plateauRing: ['#d6f0ff', '#1d3355', '#e8f6ff', 'star'], plateauNeck: ['#f4d67c', '#1d3355', '#ffe9a8', 'lighthouse'],
    };
    const [c, d, a, motif] = A[defId] ?? ['#e2eaf2', '#6d7d90', '#ffd97a', 'rune'];
    const kind = slot === 'weapon'
      ? (/staff|wand/i.test(defId) ? 'staff' : /bow/i.test(defId) ? 'bow' : 'sword')
      : slot;
    const gid = 'ig' + (defId || slot).replace(/[^a-z0-9]/gi, '');
    const O = '#1d1408'; // shared dark outline
    const grade = ITEMS[defId]?.grade ?? '';
    const aura = grade === '신화' ? '#e85a84' : grade === '전설' ? '#e8a33d'
      : grade === '영웅' ? '#a86fd6' : grade === '희귀' ? '#4fa8e8' : '';
    const gem = (x: number, y: number, r: number, fill = a) =>
      `<path d="M${x} ${y - r} L${x + r * 0.82} ${y} L${x} ${y + r} L${x - r * 0.82} ${y} Z" fill="${fill}" stroke="${O}" stroke-width="1.3" stroke-linejoin="round"/><path d="M${x} ${y - r} L${x + r * 0.82} ${y} L${x} ${y} Z" fill="#fff" opacity=".45"/>`;
    const emblem = (x: number, y: number) => {
      switch (motif) {
        case 'sun': case 'sunCrown': case 'canyon':
          return `<circle cx="${x}" cy="${y}" r="5" fill="${a}" stroke="${O}" stroke-width="1.3"/><path d="M${x} ${y - 9}v3.4M${x} ${y + 5.6}v3.4M${x - 9} ${y}h3.4M${x + 5.6} ${y}h3.4M${x - 6.4} ${y - 6.4}l2.4 2.4M${x + 4} ${y + 4}l2.4 2.4M${x + 6.4} ${y - 6.4}l-2.4 2.4M${x - 4} ${y + 4}l-2.4 2.4" stroke="${a}" stroke-width="2.2" stroke-linecap="round"/>`;
        case 'snow': case 'ice': case 'iceCrown':
          return `<path d="M${x} ${y - 8}v16M${x - 7} ${y - 4}l14 8M${x + 7} ${y - 4}l-14 8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="2.4" fill="#dff3ff" stroke="${O}" stroke-width="1"/>`;
        case 'leaf': case 'vine': case 'moss': case 'crownLeaf': case 'sprout':
          return `<path d="M${x} ${y + 7} C ${x - 8} ${y} ${x - 5} ${y - 8} ${x + 6} ${y - 8} C ${x + 7} ${y + 2} ${x + 5} ${y + 7} ${x} ${y + 7} Z" fill="${a}" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/><path d="M${x} ${y + 7} C ${x} ${y} ${x + 2} ${y - 4} ${x + 6} ${y - 8}" fill="none" stroke="${d}" stroke-width="1.6"/>`;
        case 'lighthouse':
          return `<path d="M${x - 3.6} ${y + 8} L${x - 2} ${y - 3} h4 L${x + 3.6} ${y + 8} Z" fill="#f7efdb" stroke="${O}" stroke-width="1.3" stroke-linejoin="round"/><path d="M${x - 2.9} ${y + 2.4} h5.8" stroke="#c0392b" stroke-width="2.8"/><circle cx="${x}" cy="${y - 6}" r="3.1" fill="${a}" stroke="${O}" stroke-width="1.2"/><path d="M${x - 9} ${y - 8} L${x - 3.4} ${y - 6} M${x + 9} ${y - 8} L${x + 3.4} ${y - 6}" stroke="${a}" stroke-width="2" stroke-linecap="round"/>`;
        case 'star': case 'starCrown':
          return `<path d="M${x} ${y - 9} L${x + 2.6} ${y - 2.6} L${x + 9} ${y} L${x + 2.6} ${y + 2.6} L${x} ${y + 9} L${x - 2.6} ${y + 2.6} L${x - 9} ${y} L${x - 2.6} ${y - 2.6} Z" fill="${a}" stroke="${O}" stroke-width="1.3" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`;
        case 'abyssRune': case 'darkCrown': case 'void': case 'ruins':
          return `<path d="M${x} ${y - 8} L${x + 6} ${y} L${x} ${y + 8} L${x - 6} ${y} Z" fill="rgba(20,12,40,.55)" stroke="${a}" stroke-width="2.2" stroke-linejoin="round"/><path d="M${x} ${y - 8}v16M${x - 6} ${y}h12" stroke="${a}" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="2.1" fill="${a}"/>`;
        case 'flower':
          return `<circle cx="${x}" cy="${y - 4.6}" r="3.6" fill="${a}" stroke="${O}" stroke-width="1.2"/><circle cx="${x - 4.6}" cy="${y}" r="3.6" fill="${a}" stroke="${O}" stroke-width="1.2"/><circle cx="${x + 4.6}" cy="${y}" r="3.6" fill="${a}" stroke="${O}" stroke-width="1.2"/><circle cx="${x}" cy="${y + 4.6}" r="3.6" fill="${a}" stroke="${O}" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="2.6" fill="#ffe9a8" stroke="${O}" stroke-width="1.1"/>`;
        default: return gem(x, y, 6);
      }
    };
    let body = '';
    // Original designs per ITEM_DESIGN_REFERENCE_20261227 proposals,
    // applied to existing defIds (no new IDs / stats / economy change).
    if (defId === 'sword1') {
      // 이음새 새벽검 direction: short straight blade, one wide shoulder,
      // matte steel + brass guard, single asymmetric rune below the spine.
      body = `<path d="M16 34 L34 8 L43 4 L41 15 L27 36 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M16 34 L27 36 L24 29 Z" fill="${d}" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M21 32 L36 12" stroke="#fff" stroke-width="2.2" opacity=".55" stroke-linecap="round"/>
        <path d="M30 23 l4-2 M29 27 l3 1" stroke="#57b6e8" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M10 28 L22 40" stroke="#c9a24d" stroke-width="5.6" stroke-linecap="round"/>
        <circle cx="10" cy="28" r="2.7" fill="#c9a24d" stroke="${O}" stroke-width="1.4"/><circle cx="22" cy="40" r="2.7" fill="#c9a24d" stroke="${O}" stroke-width="1.4"/>
        <path d="M15 38 L8 45" stroke="#4a2f16" stroke-width="5.6" stroke-linecap="round"/>${gem(6, 45.6, 3.4, '#7ac74f')}`;
    } else if (defId === 'staff1') {
      // 물결 렌즈 지팡이 direction: teal wood shaft, asymmetric open ring,
      // large milky lens, one short rune mid-shaft.
      body = `<path d="M11 46 L29 19" stroke="#2e5d54" stroke-width="7" stroke-linecap="round"/>
        <path d="M11 46 L29 19" stroke="#3f8a76" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M18 35 l5 2 M22 28 l4 1.6" stroke="#a8dcff" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M30 20 C 21 17 20 6 27 2.5 C 35 6 41 12 40 20" fill="none" stroke="#2e5d54" stroke-width="4.4" stroke-linecap="round"/>
        <ellipse cx="31" cy="12" rx="7.6" ry="8.6" fill="#eaf7f2" stroke="${O}" stroke-width="2"/>
        <ellipse cx="31" cy="12" rx="4.6" ry="5.6" fill="#9fe8d8"/>
        <circle cx="28.4" cy="8.6" r="2.2" fill="#fff" opacity=".85"/>
        <path d="M22 16 C 17 12 12 12 9 15 C 12 19 18 19 22 16 Z" fill="#5d9c4a" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>`;
    } else if (defId === 'bow1') {
      // 바람매듭 활 direction: one kinked limb, dark wood, teal knot above grip.
      body = `<path d="M19 2 L10 18 L13 27 L18 46" fill="none" stroke="${O}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M19 2 L10 18 L13 27 L18 46" fill="none" stroke="url(#${gid})" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M19 2 L18 46" stroke="#f7efdb" stroke-width="1.8"/>
        <path d="M12 24 H42" stroke="${O}" stroke-width="5" stroke-linecap="round"/>
        <path d="M12 24 H42" stroke="#eef4fa" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M36 17 L45 24 L36 31 Z" fill="${a}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="12.4" cy="20" r="3.6" fill="#2e8a76" stroke="${O}" stroke-width="1.6"/>
        <path d="M12 23 l-4 6 M14 23 l1 7" stroke="#2e8a76" stroke-width="2.6" stroke-linecap="round"/>`;
    } else if (defId === 'canyonArmor') {
      // 층리 수호 갑옷 direction: stacked trapezoid strata plates.
      body = `<path d="M15 4 L5 10 L9 20 H39 L43 10 L33 4 A9 7 0 0124 11 A9 7 0 0115 4 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M9 20 H39 L37 28 H11 Z" fill="${c}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M11 28 H37 L35.4 36 H12.6 Z" fill="${d}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M12.6 36 H35.4 L34 44 H14 Z" fill="${c}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M14 24 h20 M16 32 h16" stroke="${a}" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
        <path d="M24 12 v5 M21 14.5 h6" stroke="${a}" stroke-width="2.2" stroke-linecap="round"/>`;
    } else if (defId === 'plateauRing') {
      // 별틈 반지 direction: thick asymmetric band, large navy square stone.
      body = `<path d="M24 17 a14 13.4 0 1 1 -9.8 4.2" fill="none" stroke="${O}" stroke-width="9"/>
        <path d="M24 17 a14 13.4 0 1 1 -9.8 4.2" fill="none" stroke="url(#${gid})" stroke-width="5.8"/>
        <path d="M15 24 a13.4 12.8 0 0 1 7-6" fill="none" stroke="#fff6d8" stroke-width="2.4" opacity=".85" stroke-linecap="round"/>
        <rect x="17.5" y="2.5" width="13" height="13" rx="2" transform="rotate(8 24 9)" fill="#1d3355" stroke="${O}" stroke-width="2"/>
        <path d="M20 5.5 L28 5.5 L24 13 Z" fill="#7ab8e8" opacity=".8"/>
        <path d="M24 5.8 l1 2.2 2.2 1 -2.2 1 -1 2.2 -1-2.2 -2.2-1 2.2-1 Z" fill="#e8f6ff"/>`;
    } else if (defId === 'snowHelm') {
      // 서릿결 투구 direction: low wide brow guard, asymmetric ice plates.
      body = `<path d="M5 30 L11 12 L19 24 L26 8 L31 22 L40 14 L43 30 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M26 8 L31 22 L24 26 Z" fill="#fff" opacity=".65"/>
        <rect x="3" y="29" width="42" height="8" rx="3" fill="${d}" stroke="${O}" stroke-width="1.9"/>
        <path d="M8 40 v4 M40 40 v4" stroke="${d}" stroke-width="4.4" stroke-linecap="round"/>${gem(24, 33, 4, '#dff3ff')}`;
    } else if (defId === 'snowBoots') {
      // 서릿결 장화 direction: folded diagonal cuff, wide toe.
      body = `<path d="M13 10 h16 v16 l15 8 v10 H5 v-11 l8-7 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M11 3 h20 l-3 10 H14 Z" fill="#f4fbff" stroke="${O}" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="M14 13 l14-8" stroke="#bfe9ff" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M5 44 h39" stroke="${O}" stroke-width="4.6" stroke-linecap="round"/>
        <path d="M15 22 h14 M15 29 h14" stroke="${a}" stroke-width="2.6" stroke-linecap="round"/>`;
    }
    else if (kind === 'sword') {
      // Distinct blade silhouette per tier family, all on the diagonal.
      const blade =
        motif === 'leaf' || motif === 'vine'
          ? `<path d="M15 35 C 25 27 36 15 43 3 C 44 17 36 32 23 40 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><path d="M19 34 C 27 26 35 16 40 7" fill="none" stroke="#fff" stroke-width="2" opacity=".55" stroke-linecap="round"/><path d="M25 29 q3 1 5-1 M30 22 q3 1 5-1" stroke="${a}" stroke-width="2" fill="none" stroke-linecap="round"/>`
        : motif === 'sun'
          ? `<path d="M14 32 L34 6 L44 3 L42 14 L22 38 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><path d="M20 33 L37 10" stroke="#fff" stroke-width="2.2" opacity=".6" stroke-linecap="round"/>${emblem(33, 16)}`
        : motif === 'ice'
          ? `<path d="M16 35 L39 3 L44 11 L25 39 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><path d="M39 3 L28 26 L25 39 M28 26 L44 11 M33 15 l4 6 M27 24 l5 3" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>`
        : motif === 'abyssRune'
          ? `<path d="M15 36 L35 7 l3 4 4-6 1 9 L24 39 Z" fill="url(#${gid})" stroke="${a}" stroke-width="2" stroke-linejoin="round"/><path d="M23 31 l5-2 M27 24 l5-2 M31 17 l5-2" stroke="${a}" stroke-width="2.4" stroke-linecap="round"/>`
        : motif === 'canyon'
          ? `<path d="M13 30 L30 5 L45 6 L40 20 L22 39 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><path d="M19 32 L34 12" stroke="#fff" stroke-width="2.2" opacity=".5" stroke-linecap="round"/><path d="M28 24 l6-3 M33 16 l6-3" stroke="${a}" stroke-width="2.4" stroke-linecap="round"/>`
        : motif === 'star'
          ? `<path d="M15 36 L38 5 L44 4 L42 14 L24 39 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><path d="M21 33 L38 12" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round"/>${emblem(32, 18)}`
        : motif === 'ruins'
          ? `<path d="M15 36 L36 6 L39 12 L43 5 L42 15 L24 39 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><path d="M21 33 L36 13" stroke="#fff" stroke-width="2" opacity=".55" stroke-linecap="round"/>${gem(31, 20, 4.4)}`
          : `<path d="M15 35 L38 6 L44 3 L42 13 L23 38 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><path d="M20 34 L38 11" stroke="#fff" stroke-width="2.2" opacity=".6" stroke-linecap="round"/><path d="M29 21 l4-5 M30 25 l5-2" stroke="${a}" stroke-width="2.4" stroke-linecap="round"/>`;
      body = blade +
        `<path d="M10 29 L21 40" stroke="${a}" stroke-width="5.4" stroke-linecap="round"/><path d="M10 29 L21 40" stroke="${O}" stroke-width="5.4" stroke-linecap="round" opacity="0"/>
         <circle cx="10" cy="29" r="2.6" fill="${a}" stroke="${O}" stroke-width="1.4"/><circle cx="21" cy="40" r="2.6" fill="${a}" stroke="${O}" stroke-width="1.4"/>
         <path d="M14 38 L7 45" stroke="#4a2f16" stroke-width="5.6" stroke-linecap="round"/>
         <path d="M12 36 l3.4 3.4 M9.6 39.4 l3.4 3.4" stroke="#e8c98a" stroke-width="1.8" stroke-linecap="round"/>${gem(5.6, 45.4, 3.6)}`;
    } else if (kind === 'staff') {
      body = `<path d="M12 46 L30 17" stroke="${d}" stroke-width="7" stroke-linecap="round"/>
        <path d="M12 46 L30 17" stroke="url(#${gid})" stroke-width="4.4" stroke-linecap="round"/>
        <path d="M17 37 l5 2.4 M21.5 29 l5 2.4" stroke="${O}" stroke-width="2" stroke-linecap="round"/>
        <path d="M26 20 C 22 14 23 7 28 3 M40 20 C 44 14 43 7 38 3" fill="none" stroke="${d}" stroke-width="3.6" stroke-linecap="round"/>
        <circle cx="33" cy="12" r="9" fill="${a}" stroke="${O}" stroke-width="2.2"/>
        <circle cx="30" cy="9" r="3" fill="#fff" opacity=".65"/>
        <path d="M33 5 C 30 9 30 14 33 18 C 36 14 36 9 33 5 Z" fill="#2e6b34"/>
        <path d="M24 13 C 19 9 13 9 10 13 C 14 17 20 17 24 13 Z" fill="#5d9c4a" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>`;
    } else if (kind === 'bow') {
      body = `<path d="M17 3 C 5 15 5 33 17 45" fill="none" stroke="${O}" stroke-width="8" stroke-linecap="round"/>
        <path d="M17 3 C 5 15 5 33 17 45" fill="none" stroke="url(#${gid})" stroke-width="5" stroke-linecap="round"/>
        <path d="M17 3 L17 45" stroke="#f7efdb" stroke-width="1.8"/>
        <path d="M14 24 H42" stroke="${O}" stroke-width="5" stroke-linecap="round"/>
        <path d="M14 24 H42" stroke="#eef4fa" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M36 17 L45 24 L36 31 Z" fill="${a}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M17 19 l-7-5 M17 29 l-7 5" stroke="${a}" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="11" cy="24" r="3.4" fill="${d}" stroke="${O}" stroke-width="1.6"/>`;
    } else if (kind === 'helmet') {
      if (motif === 'cap') body = `<path d="M7 31 a17 15 0 0134 0 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><path d="M3 33 h42" stroke="${d}" stroke-width="6" stroke-linecap="round"/><path d="M24 16 v14 M14 20 l4 11 M34 20 l-4 11" stroke="${d}" stroke-width="2"/><path d="M13 24 a13 11 0 016-6" fill="none" stroke="#fff" stroke-width="2.4" opacity=".5" stroke-linecap="round"/>${gem(24, 33, 3.6)}`;
      else if (motif.includes('Crown') || motif === 'darkCrown') {
        const spikes = motif === 'iceCrown' ? 'M6 38 L9 10 L17 25 L24 4 L31 25 L39 10 L42 38 Z'
          : motif === 'darkCrown' ? 'M5 39 L8 8 L16 23 L20 13 L24 3 L28 13 L32 23 L40 8 L43 39 Z'
          : motif === 'sunCrown' ? 'M5 39 L10 12 L17 26 L24 6 L31 26 L38 12 L43 39 Z'
          : 'M5 39 L9 14 L17 27 L24 10 L31 27 L39 14 L43 39 Z';
        body = `<path d="${spikes}" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><rect x="5" y="37" width="38" height="7" rx="2.6" fill="${d}" stroke="${O}" stroke-width="1.8"/>${gem(24, 31, 5)}${gem(13, 34, 3.2)}${gem(35, 34, 3.2)}`;
      } else body = `<path d="M6 38 a18 18 0 0136 0 v5 H6 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M24 20 C 24 9 32 3 42 2 C 38 10 32 16 24 20 Z" fill="${a}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M15 43 V30 M24 43 V27 M33 43 V30" stroke="${d}" stroke-width="3.2" stroke-linecap="round"/><rect x="5" y="41" width="38" height="5" rx="2.4" fill="${d}" stroke="${O}" stroke-width="1.6"/>
        <path d="M12 30 a14 14 0 015-8" fill="none" stroke="#fff" stroke-width="2.4" opacity=".55" stroke-linecap="round"/>`;
    } else if (kind === 'armor') {
      body = `<path d="M15 4 L5 10 L10 21 V44 H38 V21 L43 10 L33 4 A9 7 0 0124 11 A9 7 0 0115 4 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M10 21 L24 28 L38 21 M24 28 V44" fill="none" stroke="${d}" stroke-width="2" opacity=".8"/>
        <path d="M12 38 h24" stroke="${d}" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M13 13 L11 34" stroke="#fff" stroke-width="2.6" opacity=".4" stroke-linecap="round"/>
        <path d="M4 12 a7 6 0 0 1 11-4 l-1 9 a7 6 0 0 1-10-5 Z" fill="${d}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M44 12 a7 6 0 0 0-11-4 l1 9 a7 6 0 0 0 10-5 Z" fill="${d}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>${emblem(24, 25)}`;
      if (motif === 'stitch') body += `<path d="M13 13 l5 5 M35 13 l-5 5" stroke="${a}" stroke-width="2.2" stroke-linecap="round"/>`;
      if (motif === 'moss') body += `<circle cx="13" cy="15" r="4" fill="${a}" stroke="${O}" stroke-width="1.3"/><circle cx="36" cy="35" r="3.6" fill="${a}" stroke="${O}" stroke-width="1.3"/>`;
    } else if (kind === 'boots') {
      body = `<path d="M6 8 h11 v17 l10 6 v10 H1 v-9 l5-6 Z" fill="${d}" stroke="${O}" stroke-width="2" stroke-linejoin="round" opacity=".75"/>
        <path d="M17 4 h15 v21 l14 7 v11 H9 v-10 l8-7 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="15" y="3" width="19" height="8" rx="3" fill="${motif === 'fur' ? '#f4fbff' : d}" stroke="${O}" stroke-width="1.8"/>
        <path d="M6 43 h37" stroke="${O}" stroke-width="4.6" stroke-linecap="round"/>
        <path d="M14 17 h15 M14 24 h15" stroke="${a}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M17 13 v16" stroke="#fff" stroke-width="2.4" opacity=".4" stroke-linecap="round"/>`;
      if (motif === 'wing') body += `<path d="M13 21 C 5 17 2 10 3 3 C 9 7 13 13 14 19 Z" fill="${a}" stroke="${O}" stroke-width="1.7" stroke-linejoin="round"/>`;
      if (motif === 'vine') body += `<path d="M14 33 C 21 28 29 30 36 36" fill="none" stroke="${a}" stroke-width="2.6" stroke-linecap="round"/><circle cx="25" cy="29" r="3.2" fill="${a}" stroke="${O}" stroke-width="1.3"/>`;
      if (motif === 'void') body += emblem(25, 33);
    } else if (kind === 'ring') {
      body = `<circle cx="24" cy="31" r="13.5" fill="none" stroke="${O}" stroke-width="8.6"/>
        <circle cx="24" cy="31" r="13.5" fill="none" stroke="url(#${gid})" stroke-width="5.6"/>
        <path d="M14 23 a13.5 13.5 0 0110-5.6" fill="none" stroke="#fff6d8" stroke-width="2.4" opacity=".85" stroke-linecap="round"/>${emblem(24, 12)}`;
    } else if (motif === 'lighthouse') { // necklace: brass trapezoid pendant, milky vertical window, leather cord
      body = `<path d="M7 3 A19 19 0 0041 3" fill="none" stroke="#4a2f16" stroke-width="4.6"/>
        <path d="M7 3 A19 19 0 0041 3" fill="none" stroke="#8a5f24" stroke-width="2.4"/>
        <path d="M17 20 h14 l3 24 H14 Z" fill="url(#${gid})" stroke="${O}" stroke-width="2.1" stroke-linejoin="round"/>
        <rect x="20.6" y="25" width="6.8" height="14" rx="3.2" fill="#f7efdb" stroke="${O}" stroke-width="1.5"/>
        <circle cx="24" cy="29.4" r="2.3" fill="${a}" stroke="${O}" stroke-width="1.1"/>
        <path d="M14 20 h20" stroke="${d}" stroke-width="3" stroke-linecap="round"/>`;
    } else { // necklace
      body = `<path d="M7 4 A19 19 0 0041 4" fill="none" stroke="${O}" stroke-width="5"/>
        <path d="M7 4 A19 19 0 0041 4" fill="none" stroke="url(#${gid})" stroke-width="2.8"/>
        <circle cx="11" cy="14" r="2.4" fill="${c}" stroke="${O}" stroke-width="1.2"/><circle cx="37" cy="14" r="2.4" fill="${c}" stroke="${O}" stroke-width="1.2"/>
        <circle cx="24" cy="31" r="11" fill="rgba(20,14,6,.28)" stroke="${a}" stroke-width="1.6"/>${emblem(24, 31)}`;
    }
    const defs = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.28" stop-color="${c}"/><stop offset="0.72" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></linearGradient><radialGradient id="${gid}g" cx="0.5" cy="0.42" r="0.55"><stop offset="0" stop-color="${aura || a}" stop-opacity=".38"/><stop offset="0.7" stop-color="${aura || a}" stop-opacity=".14"/><stop offset="1" stop-color="${aura || a}" stop-opacity="0"/></radialGradient></defs>`;
    // B-05: staff/bow fallback SVGs sit inside the B frame like the
    // illustrated icons; no dark glow disc / inner rect behind them.
    const bare = defId === 'staff1' || defId === 'bow1';
    const glow = bare ? '' : `<circle cx="24" cy="23" r="22" fill="url(#${gid}g)"/>` + (aura ? `<circle cx="24" cy="23" r="21.5" fill="none" stroke="${aura}" stroke-width="1.3" opacity=".45"/>` : '');
    const shadow = `<ellipse cx="24" cy="45" rx="15" ry="3" fill="rgba(0,0,0,.35)"/>`;
    // Grade symbol (shape + colour, readable in grayscale / at 28px):
    // 희귀 circle, 영웅 triangle, 전설 diamond, 신화 star. Bottom-left,
    // away from equipped (top-left) and +N (bottom-right) badges.
    const gradeMark = grade === '희귀' ? `<circle cx="6" cy="42" r="3.4" fill="${aura}" stroke="${O}" stroke-width="1.4"/>`
      : grade === '영웅' ? `<path d="M6 38.4 L10 45.2 H2 Z" fill="${aura}" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>`
      : grade === '전설' ? `<path d="M6 38.2 L10 42 L6 45.8 L2 42 Z" fill="${aura}" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>`
      : grade === '신화' ? `<path d="M6 37.8 L7.5 40.5 L10.4 42 L7.5 43.5 L6 46.2 L4.5 43.5 L1.6 42 L4.5 40.5 Z" fill="${aura}" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/>` : '';
    const sparkle = (grade === '전설' || grade === '신화' || grade === '영웅')
      ? `<path d="M40 6 l1.4 3.6 3.6 1.4 -3.6 1.4 L40 16 l-1.4-3.6 -3.6-1.4 3.6-1.4 Z" fill="#fff3c4" opacity=".95"/><path d="M8 12 l1 2.6 2.6 1 -2.6 1 L8 19.2 7 16.6 4.4 15.6 7 14.6 Z" fill="#fff" opacity=".8"/>` : '';
    return `<svg viewBox="0 0 48 48" aria-hidden="true">${defs}${glow}${bare ? '' : `<rect x="1.6" y="1.6" width="44.8" height="44.8" rx="9" fill="none" stroke="${aura || 'rgba(255,255,255,.28)'}" stroke-width="1.6" opacity=".8"/>`}<ellipse cx="17" cy="9" rx="13" ry="6" fill="#fff" opacity=".14"/>${shadow}<g transform="translate(-2.4,-2.6) scale(1.1)">${body}</g>${sparkle}${gradeMark}</svg>`;
  }
  // Potion bottle icons: distinct silhouettes per kind (round belly / tall
  // flask / ornate large bottle), glass highlight, liquid gradient, bubbles.
  potionIconSvg(id: string): string {
    const O = '#2a1608';
    if (id === 'mpPotion') return `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="pmp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd8ff"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs>
      <ellipse cx="24" cy="45" rx="11" ry="2.6" fill="rgba(0,0,0,.35)"/>
      <rect x="20" y="3" width="8" height="7" rx="2" fill="#b98a52" stroke="${O}" stroke-width="1.8"/>
      <path d="M20.5 10 h7 v6 l6.5 12 a9 9 0 0 1 -8 13.4 h-4 a9 9 0 0 1 -8-13.4 L20.5 16 Z" fill="rgba(190,225,255,.35)" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M16.4 27 l3.4-6.4 h8.4 l3.4 6.4 a7.4 7.4 0 0 1 -6.6 11 h-2 a7.4 7.4 0 0 1 -6.6-11 Z" fill="url(#pmp)"/>
      <path d="M24 25 l1.7 3.6 3.8.5 -2.8 2.6.7 3.8 -3.4-1.9 -3.4 1.9.7-3.8 -2.8-2.6 3.8-.5 Z" fill="#eaf7ff" stroke="${O}" stroke-width="1.1" stroke-linejoin="round"/>
      <path d="M18.6 18 C 17 24 17.4 30 19.6 35" fill="none" stroke="#fff" stroke-width="2.6" opacity=".75" stroke-linecap="round"/>
      <circle cx="29" cy="34" r="1.7" fill="#cfeaff" opacity=".9"/><circle cx="20" cy="38" r="1.3" fill="#cfeaff" opacity=".8"/></svg>`;
    if (id === 'hpPotionL') return `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="phpl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a8a"/><stop offset="1" stop-color="#c81e3a"/></linearGradient></defs>
      <ellipse cx="24" cy="45.5" rx="14" ry="2.8" fill="rgba(0,0,0,.35)"/>
      <path d="M24 1.5 l2.6 3.4 -2.6 3.4 -2.6-3.4 Z" fill="#ffd97a" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>
      <rect x="19" y="8" width="10" height="6" rx="2" fill="#8a5a24" stroke="${O}" stroke-width="1.8"/>
      <path d="M19.5 14 h9 l3.5 6 a15.5 13.5 0 1 1 -16 0 Z" fill="rgba(255,215,200,.35)" stroke="${O}" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M13.4 26 a12.6 10.8 0 1 0 21.2 0 Z" fill="url(#phpl)"/>
      <path d="M10.6 24.5 h26.8" stroke="#ffd97a" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M22.2 29 h3.6 v3.4 h3.4 v3.6 h-3.4 v3.4 h-3.6 V36 h-3.4 v-3.6 h3.4 Z" fill="#fff" stroke="${O}" stroke-width="1.1" stroke-linejoin="round"/>
      <path d="M14.5 21 C 12.6 27 13.4 33.5 16.4 38" fill="none" stroke="#fff" stroke-width="2.8" opacity=".8" stroke-linecap="round"/>
      <circle cx="31" cy="33" r="1.8" fill="#ffd9d2" opacity=".9"/><circle cx="18" cy="39.5" r="1.4" fill="#ffd9d2" opacity=".85"/></svg>`;
    return `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="php" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a7a"/><stop offset="1" stop-color="#d92c3a"/></linearGradient></defs>
      <ellipse cx="24" cy="45" rx="12.5" ry="2.7" fill="rgba(0,0,0,.35)"/>
      <rect x="20" y="4" width="8" height="7" rx="2" fill="#b98a52" stroke="${O}" stroke-width="1.8"/>
      <path d="M20.5 11 h7 l2.6 5.4 a14 13 0 1 1 -12.2 0 Z" fill="rgba(255,220,205,.35)" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M14.6 25.5 a11.2 10.2 0 1 0 18.8 0 Z" fill="url(#php)"/>
      <path d="M24 36.6 c-4.6-3.4-7-5.9-7-8.6 a3.9 3.9 0 0 1 7-2.4 a3.9 3.9 0 0 1 7 2.4 c0 2.7-2.4 5.2-7 8.6 Z" fill="#fff" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M15.8 20 C 14.4 26 15.2 32 17.8 36.4" fill="none" stroke="#fff" stroke-width="2.7" opacity=".8" stroke-linecap="round"/>
      <circle cx="30.5" cy="32" r="1.7" fill="#ffd9d2" opacity=".9"/><circle cx="19" cy="38.6" r="1.3" fill="#ffd9d2" opacity=".85"/></svg>`;
  }
  bindUi(): void {
    const title = document.getElementById('titleScreen');
    if (title) {
      // title art assigned at module load (r98)
      if (new URLSearchParams(location.search).get('qa') === '1') { title.style.display = 'none'; document.body.classList.remove('title-on'); }
      const start = document.getElementById('titleStart');
      if (start) start.onclick = async () => {
        performance.mark('sr:entry-click');
        // Entry gate: essential HUD lite pack must be decoded so the first
        // field frame has zero missing HUD/currency/nav art (no placeholder).
        const ok = await loadHudLitePack();
        performance.mark('sr:entry-hud-ok');
        if (!ok) { setTitleError(); return; }
        const imgs = [...document.querySelectorAll<HTMLImageElement>(
          '#profile img[data-b-asset], #currency img[data-b-asset], #nav img')];
        await Promise.all(imgs.map(i => i.decode().catch(() => undefined)));
        performance.mark('sr:entry-decoded');
        const w = window as unknown as { __srEntered?: boolean };
        w.__srEntered = true;
        window.dispatchEvent(new Event('sr:entered'));
        syncShellVars();
        // Early story: wait for the entry popups (attendance/offline settlement) to
        // open first; set the gate BEFORE loop.wake() (wake steps a frame immediately,
        // and that frame must not start SC-001 ahead of the attendance popup).
        this.tutorialGateUntil = Date.now() + 1200;
        this.tutorialEntryPending = true; // cleared by checkIdleSettlement (entry popups decided)
        title.classList.add('hide'); document.body.classList.remove('title-on');
        this.updateAudioScene();
        audio.unlock();
        audio.playSfx('ui_tap');
        this.game.loop.wake();
        window.setTimeout(() => { title.style.display = 'none'; }, 600);
        // idle settlement waits behind the title; show it after starting
        window.setTimeout(() => this.checkIdleSettlement(), 650);
      };
    }
    const openMap = () => { if (this.tutActive()) return; this.showFullMap(); };
    const mm = document.getElementById('minimapWrap'); if (mm) { mm.onclick = openMap; }
    const rl = document.getElementById('regionLabel'); if (rl) rl.onclick = openMap;
    const ah = document.getElementById('autoHuntHud'); if (ah) ah.onclick = () => {
      audio.unlock();
      if (this.save.tutorialStage === 'sc004_auto') { this.finishTutorialAutoHunt(); return; }
      if (this.tutActive()) return; // cutscene: ignore other taps
      this.toggleAutoHunt();
    };
    const idleBtn = document.getElementById('idleRewardBtn'); if (idleBtn) idleBtn.onclick = () => { if (this.tutActive()) return; audio.unlock(); this.openIdleReward(); };
    const koSkipBtn = document.getElementById('koSkip'); if (koSkipBtn) koSkipBtn.onclick = () => this.skipTutorial();
    // Tap anywhere on the dialogue sheet advances (the #dlgNext button stays).
    const dlgSheet = $('dialogue');
    dlgSheet.addEventListener('click', (e) => {
      if (!this.dialogueOpen) return;
      const t = e.target as HTMLElement | null;
      if (t && t.closest && (t.closest('#dlgNext') || t.closest('.ko-choice') || t.closest('#dlgChoices'))) return;
      if (this.tutorialDialogue) { audio.playSfx('ui_tap'); this.advanceTutorialDialogue(); return; }
      ($('dlgNext') as HTMLButtonElement | null)?.click();
    });
    this.syncAutoHuntHud();
    $('modalClose').onclick = () => { audio.playSfx('ui_tap'); this.closeModal(); };
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const confirm = document.getElementById('bagConfirm');
      if (confirm) { confirm.remove(); return; }
      // Stage 3: 분류 메뉴가 열려 있으면 메뉴만 먼저 닫는다 (G1-07-B 키보드 접근).
      if (this.bagFilterOpen) {
        this.bagFilterOpen = false;
        if ($('modal').classList.contains('bag-modal')) this.showBagPanel();
        return;
      }
      const sheet = document.getElementById('itemSheet');
      if (sheet?.classList.contains('open')) { this.closeBagPopup(); return; }
      if (this.battleResultOpen()) { this.closeBattleResult(); return; }
      if (this.modalOpen()) this.closeModal();
    });
    // Stage 3: 분류 메뉴 바깥 터치/클릭 시 메뉴만 닫는다 (승인 preview.js 와 동일, G1-07-B).
    document.addEventListener('click', (e) => {
      if (!this.bagFilterOpen) return;
      const t = e.target as Element | null;
      if (t && t.closest && t.closest('.bagChips2')) return;
      e.preventDefault(); e.stopPropagation();
      this.bagFilterOpen = false;
      if ($('modal').classList.contains('bag-modal')) this.showBagPanel();
    }, true);
    document.querySelectorAll('.navBtn').forEach(btn => {
      (btn as HTMLButtonElement).onclick = () => {
        audio.unlock(); audio.playSfx('ui_tap');
        const nav = (btn as HTMLElement).dataset.nav;
        if (this.tutActive()) {
          const bagOk = this.save.tutorialStage === 'sc003_equip' && nav === 'bag';
          const heroOk = this.save.tutorialStage === 'sc004_skill' && nav === 'hero';
          if (!bagOk && !heroOk) return; // cutscene: nav taps ignored
          if (bagOk) this.clearTutorialSpot(false);
          if (heroOk) { this.heroTab = 'skill'; this.completeTutorialFinal(); }
        }
        if (this.openNav === nav && this.modalOpen()) { this.hideModal(); return; }
        this.openNav = nav ?? null;
        document.querySelectorAll('.navBtn').forEach(b => b.classList.toggle('active', b === btn));
        if (nav === 'challenge') this.showChallengePanel();
        else if (nav === 'hero') { void loadBAssetPack('core').then(() => { applyBAssetDom(); if (this.openNav === 'hero') this.showHeroPanel(); }); this.showHeroPanel(); }
        else if (nav === 'bag') { void loadBAssetPack('core').then(() => applyBAssetDom()); this.showBagPanel(); }
        else if (nav === 'party') this.showPartyPanel();
        else if (nav === 'quest') { if (this.questTab === 'travel') this.questTab = 'main'; this.showQuestPanel(); }
        else if (nav === 'settings') this.showSettingsPanel();
        else if (nav === 'online') this.showOnlinePanel();
      };
    });
    $('questChip').onclick = () => {
      if (this.tutActive()) return;
      if (this.moveTarget || this.interactWait) { this.moveTarget = null; this.questMove = false; this.interactWait = false; this.toast('자동 이동 취소'); return; }
      const target = this.questTarget();
      if (target) { this.questMove = true; this.interactWait = false; this.moveTarget = { x: target.x, y: target.y + 70 }; this.toast('목표로 이동 중 · 다시 누르면 취소'); }
    };
    ($('interactLabel') as HTMLButtonElement).onclick = () => { if (this.tutActive()) return; this.interactWait = false; this.questMove = false; if (this.nearPoi) this.interact(this.nearPoi); };
    ($('battleSpeedBtn') as HTMLButtonElement).onclick = () => {
      audio.unlock();
      if (this.tutActive()) { this.toast('튜토리얼 중에는 배속을 바꿀 수 없어요'); return; }
      this.cycleBattleSpeed();
    };
    ($('fleeBtn') as HTMLButtonElement).onclick = () => this.tryFlee();
    this.rebuildSkillButtons();
  }
  rebuildSkillButtons(): void {
    // Stage 2: approved round action buttons (.round / .round.potion) with
    // .nm name, .mp-cost badge and the existing .cd cooldown overlay.
    const wrap = $('battleBtns');
    wrap.innerHTML = '';
    const basic = document.createElement('button');
    basic.type = 'button'; basic.className = 'round skillBtn'; basic.id = 'skill-basic';
    basic.setAttribute('aria-label', '기본공격');
    // 승인 468b2222 전투 시안: 기본 공격 = bag-icon/weapon_ice_sword.webp (원본 바이트, core 팩).
    const basicIcon = bAssetData('bag-icon:weapon_ice_sword');
    basic.innerHTML = `<span class="ic">${basicIcon
      ? `<img class="skillPng" src="${basicIcon}" data-b-asset="bag-icon:weapon_ice_sword" alt="" draggable="false">`
      : this.skillIconSvg('basic')}</span><span class="nm">기본공격</span>`;
    basic.onclick = () => this.queueSkill('basic');
    wrap.appendChild(basic);
    for (const sk of this.equippedSkills()) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'round skillBtn'; b.id = `skill-${sk.id}`;
      b.setAttribute('aria-label', `${sk.name} MP ${sk.mp}`);
      const idx = SKILLS.filter(k => k.classId === this.save.classId).indexOf(sk);
      const png = this.skillIconPng('active', idx, sk.id);
      b.innerHTML = `<span class="ic">${png ? `<img class="skillPng" src="${png}" alt="" draggable="false">` : this.skillIconSvg(sk.id)}</span><span class="nm">${sk.name}</span><span class="mp mp-cost">MP ${sk.mp}</span><span class="cd"></span>`;
      b.onclick = () => this.queueSkill(sk.id);
      wrap.appendChild(b);
    }
    const pot = document.createElement('button');
    pot.type = 'button'; pot.className = 'round potion skillBtn potionBtn'; pot.id = 'potionBtn';
    pot.onclick = () => this.usePotion(this.bestHpPotionId());
    wrap.appendChild(pot);
    this.refreshPotionBtn();
    // HOLD: img[data-b-asset] stays opacity:0 until applyBAssetDom() adds
    // .b-loaded; the buttons above are fresh nodes, so run it after rebuild.
    applyBAssetDom();
    // Perf: skill icons (1.34MB) never compete with title/HUD/entry;
    // they load at idle after entry (finishTitleReady) or on skill tab.
    const entered = (window as unknown as { __srEntered?: boolean }).__srEntered
      || document.getElementById('titleScreen')?.style.display === 'none';
    if (entered && !Object.keys(SKILL_ICON_DATA).length) void loadSkillIcons().then(() => { if (Object.keys(SKILL_ICON_DATA).length) this.rebuildSkillButtons(); });
    // 승인 전투 아이콘 원본(기본공격 weapon_ice_sword·물약 hpPotion)은 core(lite-menu) 팩에 있다.
    // 아직 도착 전이면 위 SVG 대체로 표시되고, 팩이 오면 원본으로 다시 그린다.
    if (!basicIcon || !bAssetData(`potion:${this.bestHpPotionId()}`)) this.ensureCoreBattleIcons();
  }
  coreBattleIconReq = false;
  ensureCoreBattleIcons(): void {
    if (this.coreBattleIconReq) return;
    this.coreBattleIconReq = true;
    void loadBAssetPack('core').then(() => {
      this.coreBattleIconReq = false;
      if (bAssetData('bag-icon:weapon_ice_sword')) { applyBAssetDom(); this.rebuildSkillButtons(); }
    });
  }
  questTarget(): Poi | null {
    const q = this.save.quest;
    if (q === 'talk') return this.pois.find(p => p.kind === 'npc') ?? null;
    if (q === 'hunt') return this.pois.find(p => p.kind === 'monster' && p.alive) ?? null;
    if (q === 'boss') return this.pois.find(p => p.kind === 'boss') ?? null;
    if (q === 'light') return this.pois.find(p => p.kind === 'lighthouse') ?? null;
    const next = REGIONS.slice(1).find(r => !this.save.clearedBosses[r.id]);
    if (!next) return this.pois.find(p => p.kind === 'dungeon') ?? null;
    if (this.currentRegion().id !== next.id) {
      return this.pois.find(p => p.kind === 'portal' && p.regionId === this.currentRegion().id) ?? null;
    }
    return this.pois.find(p => p.kind === 'boss' && p.regionId === next.id && p.alive) ?? null;
  }

  // Auto-hunt quest priority: while a quest objective exists, auto mode
  // goes to the quest target first instead of nearby monsters.
  questPriorityTarget(): Poi | null {
    const q = this.save.quest;
    if (q === 'hunt') {
      const monsters = this.pois.filter(p => p.kind === 'monster' && p.alive && p.regionId === this.currentRegion().id)
        .sort((a, b) => Math.hypot(a.x - this.hero.x, a.y - this.hero.y) - Math.hypot(b.x - this.hero.x, b.y - this.hero.y));
      return monsters[0] ?? null;
    }
    if (q === 'boss') {
      const bossPoi = this.questTarget();
      if (bossPoi && !this.bossReadyFor(bossPoi)) return this.nearestMonsterPoi() ?? bossPoi;
      return bossPoi;
    }
    if (q !== 'done') return this.questTarget();
    const next = REGIONS.slice(1).find(r => !this.save.clearedBosses[r.id]);
    if (!next) return this.nearestMonsterPoi(); // all cleared: hunt highest reached region
    if (this.currentRegion().id !== next.id && !regionEntryAllowed(this.save.level, next.recommendedLevel)) {
      return this.nearestMonsterPoi(); // level-gated: grow in best reached region, never meadow trap
    }
    const target = this.questTarget();
    if (target?.kind === 'boss' && !this.bossReadyFor(target)) {
      return this.nearestMonsterPoi() ?? target; // grow on nearby monsters first
    }
    return target;
  }
  bossReadyFor(poi: Poi): boolean {
    const def = poi.monsterId ? MONSTERS[poi.monsterId] : null;
    if (!def) return true;
    const st = this.stats();
    // companions add roughly 40% party damage when deployed
    const partyAtk = st.atk * (1 + 0.4 * COMPANIONS.filter(c => this.save.companions[c.id].recruited && this.save.companions[c.id].deployed).length / 3);
    const region = regionById(poi.regionId ?? def.regionId ?? this.currentRegion().id);
    const scaled = scaledMonsterStats(def, this.save.level, regionLevelCapOf(region));
    const fail = this.save.bossFails?.[region.id];
    if (fail && fail.count >= 2 && this.save.level < fail.level + 2) return false; // consecutive-loss guard
    const summonHpTotal = (def.phases ?? []).reduce((a, ph) => a + (ph.summon
      ? (MONSTERS[ph.summon.id]?.hp ?? 0) * ph.summon.count : 0), 0);
    return bossReady(this.save.level, partyAtk, st.spd, st.maxHp,
      { ...scaled, phases: def.phases, summonHpTotal });
  }
  bestHuntRegion() {
    const last = REGIONS.find(r => r.id === this.save.lastHuntRegion);
    if (last && last.id !== 'meadow') return last;
    const reached = REGIONS.filter(r => this.save.visitedRegions.includes(r.id) || this.save.clearedBosses[r.id]);
    return reached[reached.length - 1] ?? REGIONS[0];
  }
  nearestMonsterPoi(): Poi | null {
    return this.pois.filter(p => p.kind === 'monster' && p.alive && p.regionId === this.currentRegion().id)
      .sort((a, b) => Math.hypot(a.x - this.hero.x, a.y - this.hero.y) - Math.hypot(b.x - this.hero.x, b.y - this.hero.y))[0] ?? null;
  }
  currentObjectiveHtml(): string {
    const q = this.save.quest;
    if (q === 'hunt') return `${QUEST_TEXT[q]} <b>${Math.min(this.save.hunt, HUNT_GOAL)}/${HUNT_GOAL}</b>`;
    if (q === 'boss') {
      const bossPoi = this.pois.find(p => p.kind === 'boss' && p.regionId === 'meadow');
      return bossPoi && !this.bossReadyFor(bossPoi)
        ? `등대 수호자 엔트 Lv.9 · 주변 몬스터 사냥해 성장하자`
        : QUEST_TEXT[q];
    }
    return q === 'done' ? this.mainObjectiveText() : QUEST_TEXT[q];
  }
  particle(word: string, pair: '이가' | '을를' | '으로' | '은는'): string {
    const last = word.trim().slice(-1); const code = last.charCodeAt(0) - 0xac00;
    const hasBatchim = code >= 0 && code <= 11171 && code % 28 !== 0;
    if (pair === '이가') return word + (hasBatchim ? '이' : '가');
    if (pair === '을를') return word + (hasBatchim ? '을' : '를');
    if (pair === '은는') return word + (hasBatchim ? '은' : '는');
    return word + (hasBatchim && code % 28 !== 8 ? '으로' : '로');
  }
  mainObjectiveText(): string {
    const next = REGIONS.slice(1).find(r => !this.save.clearedBosses[r.id]);
    if (!next) return this.save.level >= 200 ? '태초의 신전 사냥 · 무한 심연/시련의 탑/보스 러시 도전' : '태초의 신전에서 성장해 Lv.200을 향해 가자';
    const boss = MONSTERS[next.bossId];
    if (this.currentRegion().id === next.id) {
      const bossPoi = this.pois.find(p => p.kind === 'boss' && p.regionId === next.id);
      return bossPoi && !this.bossReadyFor(bossPoi)
        ? `${this.particle(boss.name, '이가')} 강하다 · 주변 몬스터 사냥해 성장하자`
        : `${next.name}: ${boss.name} 처치`;
    }
    if (regionEntryAllowed(this.save.level, next.recommendedLevel)) return `${this.particle(next.name, '으로')} 이동해 ${boss.name} 처치`;
    // r95 pacing: point at the expedition chain instead of plain grinding.
    const exp = QUESTS.find(q => q.id.startsWith('exp_') && !this.save.claimedQuests.includes(q.id)
      && q.regionId && this.unlocked().includes(q.regionId) && this.save.level >= q.unlockLevel);
    return exp
      ? `${exp.title} ${Math.min(this.questProgress(exp.counter), exp.goal)}/${exp.goal} · ${next.name} Lv.${next.recommendedLevel}`
      : `${next.name} 입장 Lv.${next.recommendedLevel} 필요`;
  }
  showRegionBanner(name: string, sub: string): void {
    const el = document.getElementById('regionBanner'); if (!el) return;
    el.querySelector('.rbName')!.textContent = name;
    el.querySelector('.rbSub')!.textContent = sub;
    el.classList.add('show');
    window.setTimeout(() => el.classList.remove('show'), 2100);
  }
  travelTo(id: RegionId): void {
    const region = regionById(id);
    if (!region) { this.toast('알 수 없는 지역이다'); return; }
    // r108: validate first; a blocked travel must not end the battle.
    if (!this.unlocked().includes(id)) {
      this.toast(`잠김: ${region.unlockText} 후 개방`);
      return;
    }
    if (id !== this.currentRegion().id && !regionEntryAllowed(this.save.level, region.recommendedLevel)) {
      this.toast(`입장 불가: ${this.levelGateText(region)}`);
      return;
    }
    if (this.inBattle) { this.dungeonWave = -1; this.endBattleCleanup(); this.battleCtx = { kind: 'field' }; }
    this.battleBgmHold = null;
    this.invalidatePendingResult();
    this.hero.setPosition(region.entrance.x, region.entrance.y);
    this.save.lastHuntRegion = id;
    this.moveTarget = null;
    this.pet.setPosition(region.entrance.x - 48, region.entrance.y + 10);
    this.followers.forEach((f, i) => f.img.setPosition(region.entrance.x - 62 - i * 44, region.entrance.y + 12 + i * 6));
    if (!this.save.visitedRegions.includes(id)) this.save.visitedRegions.push(id);
    this.save.counters.regionsVisited = this.save.visitedRegions.length;
    this.resetFog(region);
    this.eraseFog(region.entrance.x, region.entrance.y, 1.6);
    this.cameras.main.setBounds(0, region.y0, WORLD_W, region.y1 - region.y0);
    this.cameras.main.centerOn(region.entrance.x, region.entrance.y);
    this.lastRegionId = id; this.loadRegionEnemies(id);
    this.updateAudioScene();
    audio.playSfx('ui_tap'); this.hideModal(); this.persist(); this.refreshHud();
    this.showRegionBanner(region.name, `권장 ${regionLevelRange(region.recommendedLevel, region.rangeLabel)}`);
  }
  questProgress(counter: string): number {
    if (counter.startsWith('boss_')) return this.save.clearedBosses[counter.slice(5)] ? 1 : 0;
    return this.save.counters[counter] ?? 0;
  }
  claimQuest(id: string): void {
    if (this.battleLocked('퀘스트 보상 수령')) return;
    const quest = QUESTS.find(q => q.id === id); if (!quest) return;
    if (!questReady(this.questProgress(quest.counter), quest.goal, this.save.claimedQuests.includes(id))) {
      this.toast('아직 완료하지 못한 퀘스트다'); return;
    }
    this.save.claimedQuests.push(id);
    this.save.gold += quest.gold; this.save.essence += quest.essence;
    const lv = gainExp(this.save.level, this.save.exp, quest.exp);
    this.save.level = lv.level; this.save.exp = lv.exp;
    if (lv.levelsGained > 0) { const st = this.stats(); this.save.hp = st.maxHp; this.save.mp = st.maxMp; audio.playSfx('level_up'); }
    audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.showQuestPanel();
    this.toast(`퀘스트 보상 수령! 골드 +${quest.gold}`);
  }
  showMapPanel(): void { this.showTravelPanel(); }
  // ===== QA-028 / Phase 7.1-C: world map, region map, minimap =====
  // Data-driven art metadata: adding a Phase 8 region = one REGIONS entry
  // plus one MAP_ART entry; no map code changes. World map is a schematic
  // (1080x1440, 3:4); region map/minimap use real world coordinates.
  mapArt(id: string): { ground: string; ground2: string; accent: string; node: [number, number] } {
    const art: Record<string, { ground: string; ground2: string; accent: string; node: [number, number] }> = {
      meadow: { ground: '#79b657', ground2: '#4d8a3d', accent: '#ffe9a8', node: [0.30, 0.07] },
      forest: { ground: '#2e6b45', ground2: '#173d28', accent: '#9fffe0', node: [0.70, 0.19] },
      desert: { ground: '#e3bc72', ground2: '#b9853d', accent: '#fff0c0', node: [0.28, 0.31] },
      snow: { ground: '#cfe6f4', ground2: '#7fa8c4', accent: '#ffffff', node: [0.72, 0.43] },
      dungeon: { ground: '#453a63', ground2: '#211a38', accent: '#c99aff', node: [0.30, 0.55] },
      canyon: { ground: '#c96a42', ground2: '#7d3a22', accent: '#ffd9a8', node: [0.70, 0.67] },
      ruins: { ground: '#7a5f74', ground2: '#3a2c3e', accent: '#f0d9a8', node: [0.30, 0.78] },
      plateau: { ground: '#2e4a7a', ground2: '#101f38', accent: '#a8d8ff', node: [0.68, 0.90] },
      citadel: { ground: '#4a4a8a', ground2: '#1c1c42', accent: '#e6e9ff', node: [0.30, 0.62] },
      trench: { ground: '#14555c', ground2: '#07282e', accent: '#5fe0d0', node: [0.70, 0.69] },
      forge: { ground: '#6e3418', ground2: '#2e1408', accent: '#ffb03a', node: [0.30, 0.76] },
      storm: { ground: '#4a4470', ground2: '#1e1a38', accent: '#d8d0ff', node: [0.70, 0.83] },
      temple: { ground: '#6e5c2a', ground2: '#2e2408', accent: '#ffe9a8', node: [0.50, 0.92] },
    };
    const base = art[id] ?? art.meadow;
    const idx = REGIONS.findIndex(r => r.id === id);
    if (idx < 0) return base;
    const x = id === 'temple' ? 0.50 : idx % 2 ? 0.70 : 0.30;
    return { ...base, node: [x, 0.055 + idx * (0.885 / Math.max(1, REGIONS.length - 1))] };
  }
  seeded(seed: number): () => number {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  drawMapLandmark(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, s: number, accent: string): void {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(10,20,14,.28)';
    ctx.beginPath(); ctx.ellipse(3, 20, 20, 6, 0, 0, 7); ctx.fill(); // r102 ground shadow
    ctx.lineJoin = 'round';
    if (kind === 'tree' || kind === 'pine') {
      ctx.fillStyle = '#5f3d1c'; ctx.fillRect(-2.5, 6, 5, 10);
      ctx.fillStyle = kind === 'pine' ? '#1f5c38' : '#2e7d46';
      for (const [w, yy] of [[26, 8], [20, -4], [13, -15]] as Array<[number, number]>) {
        ctx.beginPath(); ctx.moveTo(-w / 2, yy); ctx.lineTo(0, yy - 16); ctx.lineTo(w / 2, yy); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,.28)';
      ctx.beginPath(); ctx.moveTo(0, -31); ctx.lineTo(5, -19); ctx.lineTo(-1, -19); ctx.closePath(); ctx.fill();
    } else if (kind === 'house') {
      ctx.fillStyle = '#f0e2c4'; ctx.fillRect(-17, -4, 34, 22);
      ctx.fillStyle = '#a8542e'; ctx.beginPath(); ctx.moveTo(-21, -4); ctx.lineTo(0, -21); ctx.lineTo(21, -4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6e4520'; ctx.fillRect(-4.5, 5, 9, 13);
      ctx.fillStyle = '#ffd97a'; ctx.fillRect(-13, 2, 7, 7); ctx.fillRect(7, 2, 7, 7);
    } else if (kind === 'lighthouse') {
      ctx.fillStyle = '#f4ead2'; ctx.beginPath(); ctx.moveTo(-8, 24); ctx.lineTo(-5, -14); ctx.lineTo(5, -14); ctx.lineTo(8, 24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c0392b'; ctx.fillRect(-6.6, -2, 13.2, 7); ctx.fillRect(-7.6, 12, 15.2, 7);
      ctx.fillStyle = '#3a2c14'; ctx.fillRect(-6, -21, 12, 8);
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, -17, 4.6, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,233,168,.75)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-5, -17); ctx.lineTo(-30, -25); ctx.moveTo(5, -17); ctx.lineTo(30, -25); ctx.stroke();
    } else if (kind === 'ruin') {
      ctx.fillStyle = '#d9c49a';
      for (const dx of [-20, -7, 7, 20]) { ctx.fillRect(dx - 3.4, -14, 6.8, 32); ctx.fillRect(dx - 5, -19, 10, 5); }
      ctx.fillRect(-27, -25, 54, 6);
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, -8, 5.5, 0, 7); ctx.fill();
    } else if (kind === 'peak') {
      ctx.fillStyle = '#a8c8de'; ctx.beginPath(); ctx.moveTo(-28, 20); ctx.lineTo(0, -26); ctx.lineTo(28, 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-10, -9); ctx.lineTo(0, -26); ctx.lineTo(10, -9); ctx.lineTo(4, -13); ctx.lineTo(0, -8); ctx.lineTo(-5, -13); ctx.closePath(); ctx.fill();
    } else if (kind === 'crystal') {
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.moveTo(-6, 20); ctx.lineTo(0, -24); ctx.lineTo(7, 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.45)';
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(3, 4); ctx.lineTo(0, 20); ctx.lineTo(-3, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7d5fc9';
      ctx.beginPath(); ctx.moveTo(-18, 20); ctx.lineTo(-12, -8); ctx.lineTo(-5, 20); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(8, 20); ctx.lineTo(15, -4); ctx.lineTo(20, 20); ctx.closePath(); ctx.fill();
    } else if (kind === 'portal') {
      ctx.strokeStyle = accent; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.ellipse(0, 0, 13, 20, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 7.5, 14, 0, 0, 7); ctx.stroke();
    } else if (kind === 'rock') {
      ctx.fillStyle = '#8d99a6'; ctx.beginPath();
      ctx.moveTo(-18, 14); ctx.lineTo(-10, -8); ctx.lineTo(4, -15); ctx.lineTo(18, 2); ctx.lineTo(15, 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath();
      ctx.moveTo(-10, -8); ctx.lineTo(4, -15); ctx.lineTo(8, -2); ctx.lineTo(-4, 0); ctx.closePath(); ctx.fill();
    } else if (kind === 'bigtree') {
      ctx.strokeStyle = '#4a3018'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 22); ctx.quadraticCurveTo(-3, 2, -14, -12);
      ctx.moveTo(0, 22); ctx.quadraticCurveTo(4, 0, 15, -14);
      ctx.moveTo(0, 10); ctx.lineTo(0, -18); ctx.stroke();
      ctx.fillStyle = '#2e6b45';
      for (const [cx, cy, r] of [[-16, -18, 15], [16, -20, 16], [0, -30, 18]] as Array<[number, number, number]>) {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
      }
      ctx.fillStyle = 'rgba(230,245,240,.35)';
      ctx.beginPath(); ctx.ellipse(0, 14, 30, 7, 0, 0, 7); ctx.fill();
    } else if (kind === 'arch') {
      ctx.fillStyle = '#c9a86a';
      ctx.fillRect(-24, -6, 9, 28); ctx.fillRect(15, -2, 9, 24);
      ctx.beginPath(); ctx.arc(0, -4, 24, Math.PI * 1.02, Math.PI * 1.72); ctx.lineTo(6, -14); ctx.lineTo(-12, -22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, -24, 5, 0, 7); ctx.fill();
    } else if (kind === 'icewall') {
      ctx.fillStyle = '#bcdcf2';
      ctx.beginPath(); ctx.moveTo(-30, 20); ctx.lineTo(-22, -18); ctx.lineTo(-8, -6); ctx.lineTo(2, -26); ctx.lineTo(14, -8); ctx.lineTo(24, -16); ctx.lineTo(30, 20); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(70,110,150,.8)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(-4, 14); ctx.moveTo(14, -8); ctx.lineTo(10, 16); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(-4, -16); ctx.lineTo(2, -26); ctx.lineTo(8, -15); ctx.lineTo(2, -18); ctx.closePath(); ctx.fill();
    } else if (kind === 'ring') {
      ctx.strokeStyle = '#9a8fb8'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(0, -2, 21, Math.PI * 0.15, Math.PI * 1.55); ctx.stroke();
      ctx.strokeStyle = '#6e6390'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(0, -2, 21, Math.PI * 1.7, Math.PI * 2.05); ctx.stroke();
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, -2, 5.5, 0, 7); ctx.fill();
    } else if (kind === 'cliff') {
      const bands: Array<[string, number]> = [['#c96a42', -22], ['#a84e2c', -10], ['#7d3a22', 3], ['#5c2a18', 15]];
      for (const [col, yy] of bands) {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(-30, yy + 12); ctx.lineTo(-18, yy); ctx.lineTo(10, yy + 3); ctx.lineTo(30, yy - 2); ctx.lineTo(30, yy + 12); ctx.closePath(); ctx.fill();
      }
    } else if (kind === 'gate') {
      ctx.save(); ctx.rotate(-0.07);
      ctx.fillStyle = '#b8a888'; ctx.fillRect(-24, -16, 9, 38); ctx.fillRect(15, -10, 9, 32);
      ctx.fillRect(-28, -24, 56, 8);
      ctx.fillStyle = '#8a7a5c'; ctx.fillRect(-24, -16, 9, 6); ctx.fillRect(15, -10, 9, 6);
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, -20, 4.5, 0, 7); ctx.fill();
      ctx.restore();
    } else if (kind === 'pillar') {
      ctx.fillStyle = '#a8c4de'; ctx.fillRect(-5, -8, 10, 30);
      ctx.fillStyle = '#7fa0c0'; ctx.fillRect(-9, -14, 18, 7); ctx.fillRect(-9, 20, 18, 5);
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(3.4, -20); ctx.lineTo(12, -19); ctx.lineTo(5, -14); ctx.lineTo(7, -5); ctx.lineTo(0, -10); ctx.lineTo(-7, -5); ctx.lineTo(-5, -14); ctx.lineTo(-12, -19); ctx.lineTo(-3.4, -20); ctx.closePath(); ctx.fill();
    } else if (kind === 'dune') {
      ctx.strokeStyle = 'rgba(154,116,20,.55)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-30, 8); ctx.quadraticCurveTo(-8, -10, 16, 2); ctx.quadraticCurveTo(26, 7, 34, 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-24, 18); ctx.quadraticCurveTo(0, 4, 28, 15); ctx.stroke();
    }
    ctx.restore();
  }
  paintWorldMap(cv: HTMLCanvasElement): void {
    const ctx = cv.getContext('2d')!;
    // r119: the scroll canvas is authored at its displayed aspect ratio.
    // 1080x3024 logical coords (5:14) match the ~350x980 CSS box, so the
    // x/y display scales are identical and landmarks cannot stretch.
    const W = 1080, H = 3024;
    const zonePitch = H * 0.885 / Math.max(1, REGIONS.length - 1);
    ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const sea = ctx.createLinearGradient(0, 0, 0, H);
    sea.addColorStop(0, '#7fb3b0'); sea.addColorStop(1, '#3d7a80');
    ctx.fillStyle = sea; ctx.fillRect(0, 0, W, H);
    const rnd = this.seeded(20261227);
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const x = rnd() * W, y = rnd() * H, r = 14 + rnd() * 26;
      ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.15, Math.PI * 0.7); ctx.stroke();
    }
    // island silhouette (organic, not stacked rectangles)
    const island = new Path2D();
    island.moveTo(W * 0.18, H * 0.035);
    island.bezierCurveTo(W * 0.62, H * 0.01, W * 0.95, H * 0.10, W * 0.93, H * 0.26);
    island.bezierCurveTo(W * 0.91, H * 0.42, W * 0.97, H * 0.55, W * 0.90, H * 0.70);
    island.bezierCurveTo(W * 0.82, H * 0.84, W * 0.90, H * 0.94, W * 0.62, H * 0.975);
    island.bezierCurveTo(W * 0.36, H * 1.0, W * 0.07, H * 0.94, W * 0.09, H * 0.80);
    island.bezierCurveTo(W * 0.11, H * 0.66, W * 0.03, H * 0.55, W * 0.08, H * 0.40);
    island.bezierCurveTo(W * 0.11, H * 0.27, W * 0.05, H * 0.10, W * 0.18, H * 0.035);
    ctx.save(); ctx.clip(island);
    // terrain zones as overlapping organic blobs in progression order
    REGIONS.forEach((r, i) => {
      const art = this.mapArt(r.id);
      const cy = H * (0.055 + i * (0.885 / Math.max(1, REGIONS.length - 1)));
      const g = ctx.createRadialGradient(W * 0.5, cy, 60, W * 0.5, cy, W * 0.62);
      g.addColorStop(0, art.ground); g.addColorStop(1, art.ground2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(W * (i % 2 ? 0.56 : 0.44), cy, W * 0.46, zonePitch * 0.66, (i % 2 ? -1 : 1) * 0.10, 0, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(W * (i % 2 ? 0.34 : 0.66), cy + zonePitch * 0.24, W * 0.30, zonePitch * 0.45, 0.2, 0, 7);
      ctx.fill();
    });
    // terrain texture + landmarks per zone
    const marks: Record<string, string[]> = {
      meadow: ['tree', 'house', 'lighthouse', 'house', 'tree', 'tree'],
      forest: ['pine', 'bigtree', 'pine', 'pine', 'bigtree', 'pine'],
      desert: ['dune', 'arch', 'dune', 'rock', 'arch', 'dune'],
      snow: ['peak', 'icewall', 'pine', 'peak', 'icewall', 'pine'],
      dungeon: ['crystal', 'ring', 'portal', 'crystal', 'ring', 'crystal'],
      canyon: ['cliff', 'rock', 'cliff', 'crystal', 'rock', 'cliff'],
      ruins: ['gate', 'ruin', 'crystal', 'gate', 'rock', 'ruin'],
      plateau: ['pillar', 'crystal', 'pine', 'pillar', 'portal', 'crystal'],
      citadel: ['pillar', 'gate', 'crystal', 'pillar', 'portal', 'gate'],
      trench: ['crystal', 'ring', 'portal', 'crystal', 'rock', 'ring'],
      forge: ['cliff', 'rock', 'crystal', 'cliff', 'gate', 'rock'],
      storm: ['ring', 'pillar', 'rock', 'ring', 'portal', 'pillar'],
      temple: ['pillar', 'gate', 'crystal', 'portal', 'pillar', 'gate'],
    };
    REGIONS.forEach((r, i) => {
      const art = this.mapArt(r.id);
      const cy = H * (0.055 + i * (0.885 / Math.max(1, REGIONS.length - 1)));
      const zr = this.seeded(1000 + i * 77);
      for (let k = 0; k < 46; k++) {
        ctx.fillStyle = k % 3 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.10)';
        ctx.beginPath();
        ctx.ellipse(W * (0.16 + zr() * 0.68), cy + (zr() - 0.5) * zonePitch * 0.92,
          8 + zr() * 30, 4 + zr() * 10, zr() * 3, 0, 7);
        ctx.fill();
      }
      if (r.id === 'forest') { // fog wisps
        ctx.fillStyle = 'rgba(230,245,240,.30)';
        for (let k = 0; k < 7; k++) {
          ctx.beginPath();
          ctx.ellipse(W * (0.24 + zr() * 0.52), cy + (zr() - 0.5) * zonePitch * 0.78, 90 + zr() * 90, 15 + zr() * 12, 0, 0, 7);
          ctx.fill();
        }
      }
      (marks[r.id] ?? ['rock', 'tree']).forEach((m, k) => {
        const x = W * (0.20 + ((k * 37 + i * 13) % 60) / 100);
        const y = cy + ((k % 3) - 1) * zonePitch * 0.27 + (k % 2) * 14;
        this.drawMapLandmark(ctx, m, x, y, m === 'lighthouse' || m === 'ruin' ? 1.9 : 1.55, art.accent);
      });
      // contour rings for terrain relief
      ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 2;
      for (const rr of [0.30, 0.40, 0.50]) {
        ctx.beginPath();
        ctx.ellipse(W * (i % 2 ? 0.56 : 0.44), cy, W * rr, W * rr * 0.36, (i % 2 ? -1 : 1) * 0.10, 0, 7);
        ctx.stroke();
      }
      if (!this.unlocked().includes(r.id)) {
        ctx.fillStyle = 'rgba(10,18,26,.30)';
        ctx.beginPath(); ctx.ellipse(W * 0.5, cy, W * 0.55, zonePitch * 0.66, 0, 0, 7); ctx.fill();
      }
    });
    // progression path through nodes (schematic, not walkability)
    ctx.strokeStyle = 'rgba(255,240,200,.92)'; ctx.lineWidth = 7; ctx.setLineDash([2, 17]);
    ctx.lineCap = 'round'; ctx.beginPath();
    REGIONS.forEach((r, i) => {
      const [nx, ny] = this.mapArt(r.id).node;
      if (i === 0) ctx.moveTo(nx * W, ny * H);
      else {
        const [px, py] = this.mapArt(REGIONS[i - 1].id).node;
        ctx.quadraticCurveTo(((px + nx) / 2 + (i % 2 ? 0.09 : -0.09)) * W, ((py + ny) / 2) * H, nx * W, ny * H);
      }
    });
    ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    ctx.strokeStyle = '#e8d9ae'; ctx.lineWidth = 10; ctx.stroke(island);
    ctx.strokeStyle = 'rgba(90,64,32,.85)'; ctx.lineWidth = 3.5; ctx.stroke(island);
    // compass rose
    ctx.save(); ctx.translate(W * 0.90, H * 0.034);
    ctx.fillStyle = '#fff7dd'; ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 48, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b03a2e'; ctx.beginPath();
    ctx.moveTo(0, -39); ctx.lineTo(11, 0); ctx.lineTo(-11, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2c14'; ctx.font = 'bold 32px Malgun Gothic, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('N', 0, 34);
    ctx.restore();
  }
  paintRegionMap(cv: HTMLCanvasElement, region: (typeof REGIONS)[number]): void {
    const ctx = cv.getContext('2d')!;
    // r102: 1560px backing store, 780 logical coords
    const W = 780, H = Math.round(780 * (region.y1 - region.y0) / WORLD_W);
    ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const art = this.mapArt(region.id);
    const sx = (x: number) => (x / WORLD_W) * W;
    const sy = (y: number) => ((y - region.y0) / (region.y1 - region.y0)) * H;
    const g = ctx.createLinearGradient(0, 0, W * 0.3, H);
    g.addColorStop(0, art.ground); g.addColorStop(1, art.ground2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const rnd = this.seeded(region.y0 + 31);
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = i % 3 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.07)';
      ctx.beginPath();
      ctx.ellipse(rnd() * W, rnd() * H, 10 + rnd() * 42, 5 + rnd() * 15, rnd() * 3, 0, 7);
      ctx.fill();
    }
    if (region.id === 'forest') {
      ctx.fillStyle = 'rgba(230,245,240,.26)';
      for (let i = 0; i < 9; i++) {
        ctx.beginPath(); ctx.ellipse(rnd() * W, rnd() * H, 70 + rnd() * 90, 13 + rnd() * 12, 0, 0, 7); ctx.fill();
      }
    }
    if (region.id === 'desert') {
      for (let i = 0; i < 9; i++) this.drawMapLandmark(ctx, 'dune', rnd() * W, rnd() * H, 1.1, art.accent);
    }
    // real decor objects at their world coordinates
    const decorKind: Record<string, string> = {
      'obj-tree': 'tree', 'obj-pine': 'pine', 'obj-rock': 'rock', 'obj-cottage': 'house',
      'obj-lighthouse': 'lighthouse', 'obj-bush': 'tree', 'obj-mushroom': 'crystal',
    };
    for (const d of this.decorPts) {
      if (d.y < region.y0 || d.y >= region.y1) continue;
      const kind = decorKind[d.key]; if (!kind) continue;
      const s = kind === 'lighthouse' ? 1.5 : kind === 'house' ? 1.35 : 1.05;
      this.drawMapLandmark(ctx, kind, sx(d.x), sy(d.y), s,
        region.id === 'dungeon' ? '#c99aff' : '#ffe9a8');
    }
    // r108: route lines are the real BFS auto-move path (computePath, same
    // obstacle grid as quest/portal auto-move), not decorative curves.
    const drawPath = (pts: Array<{ x: number; y: number }>, from: { x: number; y: number }) => {
      ctx.beginPath(); ctx.moveTo(sx(from.x), sy(from.y));
      for (const pt of pts) ctx.lineTo(sx(pt.x), sy(pt.y));
      ctx.stroke();
    };
    const routePois = this.pois.filter(pp => pp.regionId === region.id && pp.alive
      && (pp.kind === 'boss' || pp.kind === 'portal' || pp.kind === 'dungeon' || pp.kind === 'lighthouse'));
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,240,200,.8)'; ctx.lineWidth = 4;
    ctx.setLineDash([1, 11]);
    for (const pp of routePois) drawPath(this.computePath(pp.x, pp.y, region.entrance), region.entrance);
    ctx.setLineDash([]);
    const target = this.questTarget();
    if (target && target.regionId === region.id) {
      ctx.strokeStyle = 'rgba(255,190,60,.95)'; ctx.lineWidth = 5;
      ctx.setLineDash([10, 7]);
      drawPath(this.computePath(target.x, target.y), { x: this.hero.x, y: this.hero.y });
      ctx.setLineDash([]);
    }
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,18,14,.28)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(232,217,174,.9)'; ctx.lineWidth = 5; ctx.strokeRect(2.5, 2.5, W - 5, H - 5);
  }
  mapPoiIcon(kind: string): string {
    return ({ npc: '!', boss: '⚔', portal: '◆', dungeon: '⬟', lighthouse: '✦',
      chest: '▣', event: '✧', gather: '❀', statue: '♱', monster: '•' } as Record<string, string>)[kind] ?? '•';
  }
  // ===== 확정 월드맵 시안(fa182837 #map) =====
  // 시안 preview.js #map 의 카메라(팬·줌·핀치)·마커·안개·툴바·하단 상세를 실제 게임 데이터에 연결한다.
  // - 월드 레이어: fa182837 지도 이미지 + REGIONS 13개 노드(해금/필요 레벨은 실제 코드 조건)
  // - 필드 레이어: 실제 지역 필드 배경(월드와 동일 1560×rh 좌표계) + 현재 위치·POI·목표 마커
  showFullMap(): void {
    const cur = this.currentRegion();
    this.mapLayer = 'world';
    this.mapCam = { x: 0.5, y: 0.5, zoom: 1 };
    this.mapSel = { type: 'region', id: cur.id };
    this.showModal('지도', `
      <div class="zm-viewport" tabindex="0" aria-label="확대 축소 및 드래그 가능한 지도">
        <div class="zm-art"></div>
        <div class="zm-fog"></div>
        <div class="zm-pins"></div>
      </div>
      <div class="zm-toolbar">
        <div class="zm-status"><span class="zm-context"></span><span class="zm-scale"></span></div>
        <div class="zm-tools" aria-label="지도 조작">
          <button type="button" class="zm-home" data-map-act="home" aria-label="내 위치로 이동">⌖</button>
          <button type="button" data-map-act="zoom-in" aria-label="지도 확대">+</button>
          <button type="button" data-map-act="zoom-out" aria-label="지도 축소">−</button>
        </div>
      </div>`);
    $('modal').classList.add('mapModal', 'map-modal');
    $('modalBody').classList.add('fit');
    const headChip = document.getElementById('modalHeadChip');
    if (headChip) { headChip.hidden = false; headChip.innerHTML = `<span class="zm-level">Lv.${this.save.level}</span>`; }
    this.attachFooter('<div class="zm-footer" aria-live="polite"></div>');
    const foot = this.modalFootRef ?? document.getElementById('modalFoot');
    if (foot) {
      foot.onclick = (ev: MouseEvent) => {
        const t = ev.target as Element | null;
        if (!t || !t.closest) return;
        const travel = t.closest('[data-map-travel]') as HTMLElement | null;
        if (travel) { audio.playSfx('ui_tap'); this.travelTo(travel.dataset.mapTravel as RegionId); return; }
        if (t.closest('[data-map-dungeon]')) { audio.playSfx('ui_tap'); this.showTravelPanel(); return; }
      };
    }
    const vp = document.querySelector('#modalBody .zm-viewport') as HTMLElement | null;
    if (vp) {
      // 첫 화면(cover 스케일 zoom 1): 현재 위치·다음 잠금 등 핵심 마커가 뷰포트 안에 들어오도록 카메라 중심을 맞춘다.
      this.mapCam = initialWorldMapCamera(vp.clientWidth, vp.clientHeight, this.mapNodesModel());
      this.bindWorldMap(vp);
    }
    document.querySelectorAll<HTMLButtonElement>('#modalBody .zm-tools [data-map-act]').forEach(b => {
      b.onclick = (e) => { e.preventDefault(); audio.playSfx('ui_tap'); this.mapAct(b.dataset.mapAct!); };
    });
    this.paintMapUI();
  }
  clampNum(v: number, lo: number, hi: number): number { return Math.max(lo, Math.min(hi, v)); }
  mapEsc(s: string): string {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  }
  mapNodesModel(): WorldMapNode[] {
    return buildWorldMapNodes({
      level: this.save.level, currentId: this.currentRegion().id,
      unlocked: this.unlocked(), clearedBosses: this.save.clearedBosses, lighthouseLit: this.save.lighthouseLit,
    });
  }
  mapAspect(): number {
    if (this.mapLayer === 'world') return 1;
    const cur = this.currentRegion();
    return WORLD_W / Math.max(1, cur.y1 - cur.y0);
  }
  mapConstrained(vp: HTMLElement) {
    const raw = mapGeometry(vp.clientWidth, vp.clientHeight, this.mapAspect(), this.mapLayer, this.mapCam.zoom);
    const c = constrainMapCamera(raw, this.mapCam.x, this.mapCam.y);
    this.mapCam.x = c.x; this.mapCam.y = c.y;
    return c;
  }
  bindWorldMap(vp: HTMLElement): void {
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => { if (vp.isConnected) this.paintMapUI(); else observer.disconnect(); });
      observer.observe(vp);
    }
    const points = new Map<number, { x: number; y: number }>();
    let candidate: string | null = null, dragged = false, start: { x: number; y: number } | null = null;
    const pt = (e: PointerEvent) => { const r = vp.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
    vp.addEventListener('pointerdown', (e) => {
      if ((e.button !== 0 && e.pointerType === 'mouse') || (e.target as Element).closest('.zm-tools')) return;
      const p = pt(e);
      if (!points.size) {
        start = p;
        candidate = (e.target as Element).closest('[data-map-act]')?.getAttribute('data-map-act') ?? null;
        dragged = false;
      } else { dragged = true; candidate = null; }
      points.set(e.pointerId, p);
      try { vp.setPointerCapture(e.pointerId); } catch { /* pointer capture may be unavailable */ }
      vp.classList.add('dragging');
    });
    vp.addEventListener('pointermove', (e) => {
      if (!points.has(e.pointerId)) return;
      const old = points.get(e.pointerId)!, p = pt(e);
      if (points.size >= 2) {
        const other = [...points].find(([id]) => id !== e.pointerId)?.[1];
        if (other) {
          const d0 = dist(old, other), d1 = dist(p, other);
          if (d0 > 4 && d1 > 4) {
            this.mapZoomAt(this.clampNum(d1 / d0, .75, 1.33), (old.x + other.x) / 2, (old.y + other.y) / 2);
            this.mapPan((p.x - old.x) / 2, (p.y - old.y) / 2);
          }
        }
        dragged = true; candidate = null;
      } else {
        if (!dragged && start && dist(p, start) > 5) { dragged = true; candidate = null; }
        if (dragged) this.mapPan(p.x - old.x, p.y - old.y);
      }
      points.set(e.pointerId, p);
    });
    const end = (e: PointerEvent) => {
      if (!points.has(e.pointerId)) return;
      const action = (!dragged && points.size === 1 && e.type === 'pointerup') ? candidate : null;
      points.delete(e.pointerId);
      if (!points.size) {
        vp.classList.remove('dragging'); candidate = null; start = null;
        if (action) this.mapAct(action);
      }
    };
    vp.addEventListener('pointerup', end); vp.addEventListener('pointercancel', end); vp.addEventListener('lostpointercapture', end);
    vp.addEventListener('click', (e) => {
      if (e.detail > 0 && !(e.target as Element).closest('.zm-tools')) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    vp.addEventListener('wheel', (e) => {
      if ((e.target as Element).closest('.zm-tools')) return;
      e.preventDefault();
      const p = pt(e as unknown as PointerEvent);
      this.mapZoomAt(Math.exp(this.clampNum(-e.deltaY * .002, -.4, .4)), p.x, p.y);
    }, { passive: false });
    vp.addEventListener('keydown', (e) => {
      if (e.target !== vp) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-'].includes(e.key)) {
        e.preventDefault();
        if (e.key === '+' || e.key === '=') this.mapZoomAt(1.55);
        else if (e.key === '-') this.mapZoomAt(1 / 1.55);
        else this.mapPan(e.key === 'ArrowLeft' ? 30 : e.key === 'ArrowRight' ? -30 : 0,
          e.key === 'ArrowUp' ? 30 : e.key === 'ArrowDown' ? -30 : 0);
      }
    });
  }
  mapAct(action: string): void {
    const idx = action.indexOf(':');
    const name = idx < 0 ? action : action.slice(0, idx);
    const val = idx < 0 ? '' : action.slice(idx + 1);
    if (name === 'select') {
      const nodes = this.mapNodesModel();
      if (nodes.some(n => n.id === val && n.visible)) this.mapSel = { type: 'region', id: val };
    } else if (name === 'landmark') {
      this.mapSel = { type: 'landmark', id: val || '0' };
    } else if (name === 'poi') {
      this.mapSel = { type: 'poi', id: val };
    } else if (name === 'player') {
      this.mapSel = { type: 'player', id: '0' };
    } else if (name === 'zoom-in') {
      this.mapZoomAt(1.55); return;
    } else if (name === 'zoom-out') {
      this.mapZoomAt(1 / 1.55); return;
    } else if (name === 'home') {
      this.mapHome(); return;
    }
    this.paintMapUI();
  }
  mapHome(): void {
    const cur = this.currentRegion();
    const rh = Math.max(1, cur.y1 - cur.y0);
    this.mapLayer = 'field';
    this.mapSel = { type: 'player', id: '0' };
    this.mapCam = {
      x: this.clampNum(this.hero.x / WORLD_W, 0, 1),
      y: this.clampNum((this.hero.y - cur.y0) / rh, 0, 1),
      zoom: 1.55,
    };
    this.paintMapUI();
  }
  mapZoomAt(factor: number, px?: number, py?: number): void {
    const vp = document.querySelector('#modalBody .zm-viewport') as HTMLElement | null;
    if (!vp) return;
    const g = this.mapConstrained(vp);
    px = px ?? g.w / 2; py = py ?? g.h / 2;
    const ax = (px - g.left) / g.pw, ay = (py - g.top) / g.ph;
    const raw = this.mapCam.zoom * factor;
    const cur = this.currentRegion();
    const curNode = WORLD_MAP_META[cur.id];
    if (this.mapLayer === 'field' && raw < .95) {
      this.mapLayer = 'world';
      this.mapCam = { x: curNode.x / 100, y: curNode.y / 100, zoom: 3.4 };
      this.mapSel = { type: 'region', id: cur.id };
      this.paintMapUI(); return;
    }
    if (this.mapLayer === 'world' && raw >= 4.8
      && Math.min(Math.hypot(ax - curNode.x / 100, ay - curNode.y / 100),
        Math.hypot(this.mapCam.x - curNode.x / 100, this.mapCam.y - curNode.y / 100)) < .20) {
      const rh = Math.max(1, cur.y1 - cur.y0);
      this.mapLayer = 'field';
      this.mapSel = { type: 'player', id: '0' };
      this.mapCam = {
        x: this.clampNum(this.hero.x / WORLD_W, 0, 1),
        y: this.clampNum((this.hero.y - cur.y0) / rh, 0, 1),
        zoom: 1.30,
      };
      this.paintMapUI(); return;
    }
    this.mapCam.zoom = this.clampNum(raw, 1, this.mapLayer === 'field' ? 4 : 8);
    const next = mapGeometry(g.w, g.h, this.mapAspect(), this.mapLayer, this.mapCam.zoom);
    this.mapCam.x = ax - (px - g.w / 2) / next.pw;
    this.mapCam.y = ay - (py - g.h / 2) / next.ph;
    this.paintMapUI();
  }
  mapPan(dx: number, dy: number): void {
    const vp = document.querySelector('#modalBody .zm-viewport') as HTMLElement | null;
    if (!vp) return;
    const g = mapGeometry(vp.clientWidth, vp.clientHeight, this.mapAspect(), this.mapLayer, this.mapCam.zoom);
    this.mapCam.x -= dx / g.pw; this.mapCam.y -= dy / g.ph;
    this.paintMapUI();
  }
  mapIconUrl(key: string): string {
    const m: Record<string, string> = {
      'obj-lighthouse': objLighthouse, 'obj-tree': objTree, 'prop-statue': propStatue, 'obj-pine': objPine,
      'prop-portal': propPortal, 'obj-rock': objRock, 'obj-moon-crystal': objMoonCrystal,
      'prop-chest-moon': propChestMoon, 'obj-coral-pearl': objCoralPearl, 'obj-anvil': objAnvil,
      'obj-storm-rod': objStormRod, 'obj-temple-pillar': objTemplePillar, 'obj-cottage': objCottage, 'obj-well': objWell,
    };
    return m[key] ?? '';
  }
  mapFieldArtUrl(region: RegionDef): string {
    // 확정 시안 fa182837 필드 레이어와 같이 실제 지역 필드 배경(게임 월드와 동일 좌표계 1560×rh)을 쓴다.
    const art: Record<RegionId, string> = {
      meadow: bgField, forest: bgForest, desert: bgDesert, snow: bgSnow, dungeon: bgDungeon,
      canyon: bgCanyon, ruins: bgRuins, plateau: bgPlateau, citadel: bgCitadel,
      trench: bgTrench, forge: bgForge, storm: bgStorm, temple: bgTemple,
    };
    return art[region.id] ?? bgField;
  }
  mapPoiIconUrl(kind: string, id?: string): string {
    if (kind === 'lighthouse') return objLighthouse;
    if (kind === 'npc') {
      // Stage 21 3차 [21-3]: 필드 지도 핀도 NPC 전용 원화를 쓴다(리아는 comp-ria, 그 외 미등록은 npc-girl 폴백).
      const artId = npcArtIdForPoi(id);
      return artId ? NPC_ART_URLS[artId] : (id === 'ria' ? compRia : npcGirl);
    }
    if (kind === 'portal' || kind === 'dungeon') return propPortal;
    if (kind === 'chest') return propChest;
    if (kind === 'statue') return propStatue;
    if (kind === 'event') return objRock;
    if (kind === 'gather') return objFlowers;
    return '';
  }
  mapWorldItems(nodes: WorldMapNode[]): MapPinItem[] {
    const shown = visibleWorldMapNodes(nodes, this.mapCam.zoom, this.mapCam.x, this.mapCam.y);
    const out: MapPinItem[] = shown.map(n => ({
      type: 'region', id: n.id, x: n.x / 100, y: n.y / 100, label: n.markerLabel, aria: n.ariaLabel,
      here: n.status === 'here', locked: n.locked,
      chosen: this.mapSel.type === 'region' && this.mapSel.id === n.id,
      iconUrl: n.status === 'here' || n.locked ? '' : this.mapIconUrl(n.iconKey),
    }));
    const curNode = nodes.find(n => n.here);
    if (this.mapCam.zoom >= 2.6 && curNode && curNode.id === 'meadow'
      && Math.hypot(this.mapCam.x - curNode.x / 100, this.mapCam.y - curNode.y / 100) < .30) {
      for (const p of meadowLandmarkPoints() as WorldMapLandmarkPoint[]) {
        out.push({
          type: 'landmark', id: p.id, x: p.nx, y: p.ny, label: p.label, aria: p.label,
          chosen: this.mapSel.type === 'landmark' && this.mapSel.id === p.id,
          iconUrl: this.mapIconUrl(p.iconKey),
        });
      }
    }
    return out;
  }
  mapFieldItems(): MapPinItem[] {
    const region = this.currentRegion(); const rh = Math.max(1, region.y1 - region.y0);
    const target = this.questTarget();
    const kinds = ['npc', 'boss', 'portal', 'dungeon', 'lighthouse', 'chest', 'event', 'gather', 'statue'];
    const out: MapPinItem[] = [];
    for (const p of this.pois) {
      if (p.regionId !== region.id || !p.alive || !kinds.includes(p.kind)) continue;
      const key = `${p.kind}:${p.id ?? p.x + ',' + p.y}`;
      const isTarget = target === p;
      const iconUrl = isTarget ? '' : this.mapPoiIconUrl(p.kind, p.id);
      out.push({
        type: 'poi', id: key, x: p.x / WORLD_W, y: (p.y - region.y0) / rh,
        label: p.label.text, aria: p.label.text,
        chosen: this.mapSel.type === 'poi' && this.mapSel.id === key,
        iconUrl, symbol: iconUrl ? '' : (isTarget ? '★' : this.mapPoiIcon(p.kind)),
      });
    }
    out.push({
      type: 'player', id: '0', x: this.hero.x / WORLD_W, y: (this.hero.y - region.y0) / rh,
      label: '내 위치', aria: '내 위치', here: true, chosen: this.mapSel.type === 'player',
    });
    return out;
  }
  findMapPoi(key: string): Poi | null {
    const region = this.currentRegion();
    const kinds = ['npc', 'boss', 'portal', 'dungeon', 'lighthouse', 'chest', 'event', 'gather', 'statue'];
    return this.pois.find(p => p.regionId === region.id && p.alive && kinds.includes(p.kind)
      && `${p.kind}:${p.id ?? p.x + ',' + p.y}` === key) ?? null;
  }
  mapPinMarkup(o: MapPinItem, x: number, y: number): string {
    const cls = 'zm-pin ' + (o.here ? 'here ' : o.locked ? 'locked ' : '') + (o.chosen ? 'chosen' : '');
    const act = o.type === 'region' ? `select:${o.id}` : o.type === 'landmark' ? `landmark:${o.id}`
      : o.type === 'player' ? 'player' : `poi:${o.id}`;
    const mark = o.here ? '<span class="zm-arrow" aria-hidden="true">➤</span>'
      : o.iconUrl ? `<span class="zm-icon" aria-hidden="true"><img src="${o.iconUrl}" alt="" draggable="false"></span>`
        : o.symbol ? `<span class="zm-icon zm-sym" aria-hidden="true">${this.mapEsc(o.symbol)}</span>` : '';
    const name = (o.locked ? '<i class="zm-lock" aria-hidden="true"></i>' : '') + this.mapEsc(o.label);
    return `<button type="button" class="${cls}" style="left:${x}px;top:${y}px" data-zm-key="${this.mapEsc(o.type + '-' + o.id)}" data-map-act="${this.mapEsc(act)}" aria-label="${this.mapEsc(o.aria)}" aria-pressed="${o.chosen}">${mark}<span class="zm-tag">${name}</span></button>`;
  }
  mapFooterHtml(nodes: WorldMapNode[]): string {
    const info = (name: string, sub: string, action = '') =>
      `<div class="zm-info"><strong>${this.mapEsc(name)}</strong><span>${this.mapEsc(sub)}</span></div>${action}`;
    if (this.mapSel.type === 'poi') {
      const p = this.findMapPoi(this.mapSel.id);
      if (p) {
        const kindName: Record<string, string> = { npc: 'NPC', boss: '보스', portal: '포털', dungeon: '던전 입장',
          lighthouse: '지역 내 탐험 지점', chest: '보물상자', event: '탐험 흔적', gather: '채집', statue: '여신상' };
        const target = this.questTarget();
        const extra = p.kind === 'portal' ? ' · 월드맵에서 지역을 선택해 이동할 수 있다'
          : p.kind === 'dungeon' ? ' · 월드맵에서 룬 심연을 선택해 던전 메뉴로'
            : target === p ? ' · 현재 퀘스트 목표' : '';
        return info(p.label.text, `${kindName[p.kind] ?? p.kind}${extra}`);
      }
    }
    if (this.mapSel.type === 'landmark') {
      const lm = meadowLandmarkPoints()[Number(this.mapSel.id)];
      if (lm) return info(lm.label, '지역 내 탐험 지점');
    }
    if (this.mapSel.type === 'player') return info('내 위치', '현재 필드의 캐릭터 위치');
    const node = nodes.find(n => n.id === this.mapSel.id) ?? nodes.find(n => n.here) ?? nodes[0];
    let action: string;
    if (node.status === 'travelable') {
      action = (node.id === 'dungeon' ? '<button type="button" class="btn map-dungeon-btn" data-map-dungeon>던전 메뉴</button>' : '')
        + `<button type="button" class="btn primary" data-map-travel="${node.id}">${this.mapEsc(node.buttonLabel)}</button>`;
    } else {
      action = `<button type="button" class="btn" disabled>${this.mapEsc(node.buttonLabel)}</button>`;
    }
    return info(node.footerTitle, node.footerSub, action);
  }
  paintMapUI(): void {
    const vp = document.querySelector('#modalBody .zm-viewport') as HTMLElement | null;
    if (!vp || !vp.clientWidth || !vp.clientHeight) return;
    const curRegion = this.currentRegion();
    const g = this.mapConstrained(vp);
    const art = vp.querySelector('.zm-art') as HTMLElement | null;
    if (art) {
      const field = this.mapLayer === 'field';
      const source = field ? this.mapFieldArtUrl(curRegion) : worldMapArt;
      const regionKey = field ? curRegion.id : '';
      if (art.dataset.layer !== this.mapLayer || art.dataset.region !== regionKey) {
        art.style.backgroundImage = `url("${source}")`;
        art.dataset.layer = this.mapLayer;
        art.dataset.region = regionKey;
        vp.dataset.layer = this.mapLayer;
      }
      Object.assign(art.style, { left: g.left + 'px', top: g.top + 'px', width: g.pw + 'px', height: g.ph + 'px' });
    }
    const nodes = this.mapNodesModel();
    const fogBox = vp.querySelector('.zm-fog') as HTMLElement | null;
    if (fogBox) {
      const fogIds = this.mapLayer === 'field' ? [] : nodes.map((n, i) => (n.visible ? -1 : i)).filter(i => i >= 0);
      const fogSig = fogIds.join(',');
      if (fogBox.dataset.signature !== fogSig) {
        fogBox.innerHTML = fogIds.map(() => '<span></span>').join('');
        fogBox.dataset.signature = fogSig;
      }
      const fogSize = Math.min(220, g.pw * .25);
      fogIds.forEach((idx, j) => {
        const el = fogBox.children[j] as HTMLElement | undefined;
        if (!el) return;
        const n = nodes[idx];
        Object.assign(el.style, {
          left: (g.left + n.x / 100 * g.pw) + 'px', top: (g.top + n.y / 100 * g.ph) + 'px',
          width: fogSize + 'px', height: fogSize + 'px',
        });
      });
    }
    const items = this.mapLayer === 'field' ? this.mapFieldItems() : this.mapWorldItems(nodes);
    const pinBox = vp.querySelector('.zm-pins') as HTMLElement | null;
    if (pinBox) {
      const sig = this.mapLayer + '|' + items.map(o => [o.type, o.id, o.label, o.here, o.locked, o.chosen, o.iconUrl, o.symbol].join(':')).join('|');
      if (pinBox.dataset.signature !== sig) {
        pinBox.innerHTML = items.map(o => this.mapPinMarkup(o, 0, 0)).join('');
        pinBox.dataset.signature = sig;
      }
      const pins = [...pinBox.children] as HTMLElement[];
      items.forEach((o, i) => {
        const el = pins[i]; if (!el) return;
        const x = g.left + o.x * g.pw, y = g.top + o.y * g.ph;
        const visible = x >= 0 && x <= g.w && y >= 0 && y <= g.h;
        el.style.display = visible ? 'flex' : 'none';
        if (!visible) return;
        // 핀 실측 크기 48×48 의 절반(24px) 만큼 안쪽으로 클램프해야 마커가 뷰포트 가장자리에서 잘리지 않는다.
        const halfW = Math.min(24, g.w / 2), halfH = Math.min(24, g.h / 2);
        const px = this.clampNum(x, halfW, g.w - halfW), py = this.clampNum(y, halfH, g.h - halfH);
        el.style.left = px + 'px'; el.style.top = py + 'px';
        const tag = el.querySelector('.zm-tag') as HTMLElement | null;
        if (tag) {
          const half = tag.offsetWidth / 2;
          const labelX = this.clampNum(px, half + 4, Math.max(half + 4, g.w - half - 4));
          tag.style.transform = `translateX(${labelX - px}px)`;
        }
      });
    }
    const contextEl = document.querySelector('#modalBody .zm-context') as HTMLElement | null;
    const scaleEl = document.querySelector('#modalBody .zm-scale') as HTMLElement | null;
    const field = this.mapLayer === 'field';
    if (field) {
      if (contextEl) contextEl.textContent = `${curRegion.name} · 필드`;
      if (scaleEl) scaleEl.textContent = `필드 · ${this.mapCam.zoom.toFixed(1)}×`;
    } else {
      let context = '아우렐리아';
      if (this.mapCam.zoom >= 2.6) {
        let best: WorldMapNode | null = null, bestD = Infinity;
        for (const n of nodes) {
          const d = Math.hypot(n.x / 100 - this.mapCam.x, n.y / 100 - this.mapCam.y);
          if (d < bestD) { bestD = d; best = n; }
        }
        if (best) context = best.name;
      }
      if (contextEl) contextEl.textContent = context;
      if (scaleEl) scaleEl.textContent = `${this.mapCam.zoom >= 2.6 ? '지역' : '전체'} · ${this.mapCam.zoom.toFixed(1)}×`;
    }
    const minus = document.querySelector('#modalBody [data-map-act="zoom-out"]') as HTMLButtonElement | null;
    const plus = document.querySelector('#modalBody [data-map-act="zoom-in"]') as HTMLButtonElement | null;
    if (minus) minus.disabled = !field && this.mapCam.zoom <= 1.001;
    if (plus) plus.disabled = field ? this.mapCam.zoom >= 3.99 : this.mapCam.zoom >= 7.99;
    const footEl = document.querySelector('#modalFoot .zm-footer') as HTMLElement | null;
    if (footEl) footEl.innerHTML = this.mapFooterHtml(nodes);
  }

  questKindVisible(kind: 'main' | 'sub' | 'explore' | 'daily') {
    return QUESTS.filter(q => q.kind === kind).sort((a, b) => a.unlockLevel - b.unlockLevel)
      .filter(q => questVisible(q.regionId ? 1 : q.unlockLevel, this.save.level,
        this.save.claimedQuests.includes(q.id), this.questProgress(q.counter),
        !q.regionId || this.unlocked().includes(q.regionId)));
  }
  showQuestPanel(): void {
    this.setNavActive('quest');
    this.hideItemSheet();
    if (!['main', 'sub', 'explore', 'daily', 'codex'].includes(this.questTab)) this.questTab = 'main';
    const kinds: Array<['main' | 'sub' | 'explore' | 'daily' | 'codex', string]> = [['main', '메인'], ['sub', '서브'], ['explore', '탐험'], ['daily', '일일'], ['codex', '도감']];
    const codexClaimNoti = codexClaimableRegions(this.save).length > 0;
    const tabs = `<div class="tabs">${kinds.map(([id, label]) =>
      `<button type="button" class="tab${this.questTab === id ? ' selected' : ''}" data-quest-tab="${id}" aria-pressed="${this.questTab === id}"${id === 'codex' && codexClaimNoti ? ' aria-label="도감 (받을 보상 있음)"' : ''}>${label}${id === 'codex' && codexClaimNoti ? '<span class="att-dot codex-dot" aria-hidden="true"></span>' : ''}</button>`).join('')}</div>`;
    if (this.questTab === 'codex') { this.showCodexPanel(tabs); return; }
    const kind = this.questTab as 'main' | 'sub' | 'explore' | 'daily';
    const shown = this.questKindVisible(kind);
    const cards = shown.map(q => {
      const progress = Math.min(this.questProgress(q.counter), q.goal);
      const claimed = this.save.claimedQuests.includes(q.id);
      const ready = questReady(progress, q.goal, claimed);
      const pct = claimed ? 100 : Math.round((progress / q.goal) * 100);
      const action = ready
        ? `<button type="button" class="btn primary" data-claim="${q.id}">보상 받기</button>`
        : claimed ? `<button type="button" class="btn" disabled>완료</button>` : `<span class="tag">진행 중</span>`;
      return `<article class="card quest-card"><div class="quest-heading"><span class="quest-title">${q.title}</span>${action}</div><div class="quest-progress"><div class="small">${q.desc} <b>${progress}/${q.goal}</b></div><div class="progress"><span style="width:${pct}%"></span></div></div><div class="reward"><span class="money"><img src="${bHudIconUrl('gold_coin')}" alt="" draggable="false"><span>${q.gold.toLocaleString()}</span></span><span>EXP ${q.exp.toLocaleString()}</span><span class="money"><img src="${bHudIconUrl('essence_gem')}" alt="" draggable="false"><span>${q.essence.toLocaleString()}</span></span></div></article>`;
    }).join('');
    const nextLocked = REGIONS.find(r => !this.unlocked().includes(r.id));
    const objectiveText = this.currentObjectiveHtml().replace(/<[^>]*>/g, '');
    const goal = kind === 'main'
      ? `<div class="goal"><span class="small">현재 목표</span>　${objectiveText}<br><span class="small">다음 지역 · ${nextLocked ? nextLocked.name : '없음'}</span></div>` : '';
    const body = `<div class="quest-fixed">${tabs}${goal}</div><div class="quest-list scroll-rail" aria-label="퀘스트 목록">${cards || '<div class="card small">표시할 퀘스트가 없다.</div>'}</div>`;
    this.showModal('퀘스트', body);
    const modal = $('modal');
    modal.classList.add('quest-modal');
    // 승인 퀘스트 헤더: 출석 att-entry (claimable 일 때만 빨간 점)
    this.syncQuestAttendanceEntry();
    const footEl = this.attachFooter(`<button type="button" class="btn primary" id="questClaimAll">보상 일괄 받기</button><button type="button" class="btn" id="questOpenMap">지도 보기</button>`);
    const claimAll = document.getElementById('questClaimAll');
    if (claimAll) claimAll.onclick = () => this.claimAllReadyQuests();
    const openMap = document.getElementById('questOpenMap');
    if (openMap) openMap.onclick = () => this.showFullMap();
    modal.querySelectorAll<HTMLButtonElement>('[data-quest-tab]').forEach(b => {
      b.onclick = () => { this.questTab = b.dataset.questTab!; this.showQuestPanel(); };
    });
    modal.querySelectorAll<HTMLButtonElement>('[data-claim]').forEach(b => {
      b.onclick = () => this.claimQuest(b.dataset.claim!);
    });
    this.syncMenuScrollRails();
    void footEl;
  }
  // 승인 퀘스트 헤더의 출석 att-entry 바인딩(퀘스트·도감 탭 공통).
  syncQuestAttendanceEntry(): void {
    const attEntry = document.getElementById('modalAttEntry') as HTMLButtonElement | null;
    if (attEntry) {
      attEntry.hidden = false;
      const dot = attEntry.querySelector('.att-dot') as HTMLElement | null;
      if (dot) dot.hidden = !this.attendanceClaimableDay();
      attEntry.onclick = () => this.showAttendancePanel();
    }
  }
  // Stage 13 — 몬스터 도감 1A. 퀘스트 패널의 `도감` 탭 본문만 교체한다(새 내비 탭 없음).
  // 등재(카운터·토스트)는 전투 승리부(winBattle), 표시는 기존 승인 카드/색 토큰 재사용.
  // 1B(완성 판정·claimedCodex·받기/보상)는 이 단계에 없다.
  showCodexPanel(tabs: string): void {
    if (!this.codexRegion || !codexPage(this.codexRegion)) {
      const cur = this.currentRegion().id;
      this.codexRegion = codexPage(cur) ? cur : CODEX_PAGES[0].regionId;
    }
    const regionId = this.codexRegion;
    const region = regionById(regionId);
    const counters = this.save.counters;
    const regionButtons = CODEX_PAGES.map(p => {
      const pr = codexProgress(counters, p.regionId);
      const sel = p.regionId === regionId;
      return `<button type="button" class="tab codex-region${sel ? ' selected' : ''}" data-codex-region="${p.regionId}" aria-pressed="${sel}">` +
        `<span>${p.shortName}</span><span class="codex-region-count">${pr.registered}/${pr.total}</span></button>`;
    }).join('');
    const page = codexProgress(counters, regionId);
    const reward = codexReward(regionId) ?? { gold: 0, essence: 0 };
    const claimed = this.save.codexClaimed?.[regionId] === true;
    const complete = page.total > 0 && page.registered >= page.total;
    const canClaim = complete && !claimed;
    const claimLabel = claimed ? '수령 완료 ✓' : canClaim ? '보상 받기' : '미달성';
    const pct = page.total > 0 ? Math.round((page.registered / page.total) * 100) : 0;
    const rewardPreview = `골드 ${reward.gold.toLocaleString()} · 정수 ${reward.essence.toLocaleString()}`;
    const cards = codexEntries(regionId).map(e => {
      const kills = codexKills(counters, e.id);
      const reg = kills > 0;
      const cls = `card codex-card${reg ? '' : ' unregistered'}${e.boss ? ' boss' : ''}`;
      return `<article class="${cls}" data-codex-card="${e.id}" data-registered="${reg ? '1' : '0'}">` +
        `<span class="codex-no">${e.no}</span>` +
        `<img class="codex-sprite" src="${bEnemySpriteUrl(e.id)}" data-codex-sprite="${e.id}" alt="" draggable="false">` +
        (reg ? `<div class="codex-name">${e.def.name}</div><div class="codex-sub">×${kills}</div>`
             : `<div class="codex-name">???</div><div class="codex-sub">Lv.${e.def.level}</div>`) +
        `</article>`;
    }).join('');
    const body = `<div class="quest-fixed">${tabs}<div class="codex-regions" role="group" aria-label="도감 지역">${regionButtons}</div></div>` +
      `<div class="quest-list scroll-rail codex-scroll" aria-label="몬스터 도감">` +
      `<div class="codex-head">` +
        `<div class="codex-info"><div class="codex-title-row"><b>${region.name} 도감</b><span class="tag">${page.registered}/${page.total}</span></div>` +
        `<div class="progress codex-progress" role="progressbar" aria-label="${region.name} 도감 진행률" aria-valuemin="0" aria-valuemax="${page.total}" aria-valuenow="${page.registered}"><span style="width:${pct}%"></span></div></div>` +
        `<div class="codex-reward"><span class="codex-reward-preview">보상: ${rewardPreview}</span>` +
        `<button type="button" class="btn${canClaim ? ' primary' : ''} codex-claim" data-codex-claim="${regionId}" data-state="${claimed ? 'claimed' : canClaim ? 'claimable' : 'locked'}" ${canClaim ? '' : 'disabled'} aria-label="${region.name} 도감 완성 보상 ${claimLabel} · ${rewardPreview}">${claimLabel}</button></div>` +
      `</div>` +
      `<div class="codex-grid">${cards}</div></div>`;
    this.showModal('퀘스트', body);
    const modal = $('modal');
    modal.classList.add('quest-modal', 'codex-tab');
    this.detachFooter();
    this.syncQuestAttendanceEntry();
    modal.querySelectorAll<HTMLButtonElement>('[data-quest-tab]').forEach(b => {
      b.onclick = () => { this.questTab = b.dataset.questTab!; this.showQuestPanel(); };
    });
    modal.querySelectorAll<HTMLButtonElement>('[data-codex-region]').forEach(b => {
      b.onclick = () => { this.codexRegion = b.dataset.codexRegion as RegionId; this.showQuestPanel(); };
    });
    modal.querySelectorAll<HTMLButtonElement>('[data-codex-claim]').forEach(b => {
      b.onclick = () => this.claimCodexRegion(b.dataset.codexClaim as RegionId);
    });
    this.syncMenuScrollRails();
    // 카드 스프라이트는 그 지역의 기존 적 팩(assets-b/lite-enemies-<region>.js)을 그대로 쓴다.
    void loadBAssetPack(regionId).then(() => this.fillCodexSprites());
    this.fillCodexSprites();
  }
  // Stage 14 (도감 1B): 완성 보상 수령. 순수 함수 claimCodexReward 가 미달성·중복을 거절하고,
  // 성공 시에만 즉시 골드/정수 반영 → 저장 → 토스트. 버튼은 재렌더로 '수령 완료 ✓' 전환.
  claimCodexRegion(regionId: RegionId): void {
    const res = claimCodexReward(this.save, regionId);
    if (!res.ok) {
      if (res.reason === 'already-claimed') this.toast('이미 수령한 도감 완성 보상이다');
      else if (res.reason === 'incomplete') this.toast('도감을 모두 등재해야 보상을 받을 수 있다');
      return;
    }
    audio.playSfx('item_pickup');
    this.persist();
    this.refreshHud();
    this.showQuestPanel();
    this.toast(res.text ?? '도감 완성 보상 수령!');
  }
  fillCodexSprites(): void {
    document.querySelectorAll<HTMLImageElement>('#modalBody .codex-sprite').forEach(img => {
      const id = img.dataset.codexSprite;
      if (!id) return;
      const data = bAssetData(`enemy:${id}`);
      if (data && img.getAttribute('src') !== data) img.src = data;
    });
  }
  claimAllReadyQuests(): void {
    const kinds: Array<'main' | 'sub' | 'explore' | 'daily'> = ['main', 'sub', 'explore', 'daily'];
    const ready = kinds.flatMap(k => this.questKindVisible(k))
      .filter(q => questReady(this.questProgress(q.counter), q.goal, this.save.claimedQuests.includes(q.id)));
    if (!ready.length) { this.toast('받을 수 있는 퀘스트 보상이 없다'); return; }
    let gold = 0, essence = 0, levelled = 0;
    for (const q of ready) {
      this.save.claimedQuests.push(q.id);
      this.save.gold += q.gold; this.save.essence += q.essence; gold += q.gold; essence += q.essence;
      const lv = gainExp(this.save.level, this.save.exp, q.exp);
      this.save.level = lv.level; this.save.exp = lv.exp; levelled += lv.levelsGained;
    }
    if (levelled > 0) { const st = this.stats(); this.save.hp = st.maxHp; this.save.mp = st.maxMp; audio.playSfx('level_up'); }
    audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.showQuestPanel();
    this.toast(`퀘스트 보상 ${ready.length}건 수령! 골드 +${gold.toLocaleString()}`);
  }
  // 레거시 지역 이동·던전 난이도·무한 심연 패널 (승인 5메뉴 밖 — 지도 모달의 던전 메뉴에서만 진입).
  showTravelPanel(): void {
    this.setNavActive('quest');
    this.hideItemSheet();
    const tabs = '';
    const body = visibleWithNextLocked(REGIONS, r => this.unlocked().includes(r.id)).map(r => {
      const unlocked = this.unlocked().includes(r.id);
      const cleared = r.id === 'meadow' ? this.save.lighthouseLit : !!this.save.clearedBosses[r.id];
      const levelOk = regionEntryAllowed(this.save.level, r.recommendedLevel);
      const isCur = r.id === this.currentRegion().id;
      return `<div class="itemRow questCard"><span><b>${r.name}</b> · 권장 ${regionLevelRange(r.recommendedLevel, r.rangeLabel)} ${cleared ? '· 클리어' : ''}<br>${!unlocked ? `잠김: ${r.unlockText}` : !levelOk && !isCur ? `입장 불가: ${this.levelGateText(r)}` : `보스 ${MONSTERS[r.bossId].name}`}</span>
        <button class="equipBtn" data-travel="${r.id}" ${unlocked && (levelOk || isCur) ? '' : 'disabled'}>${!unlocked ? '잠김' : !levelOk && !isCur ? `Lv.${r.recommendedLevel} 필요` : '이동'}</button></div>`;
    }).join('') + (this.unlocked().includes('dungeon') ? `<div class="itemRow questCard"><span><b>룬 심연 던전</b> 5층 · 최고 ${this.save.dungeonBestFloor}층 · 클리어 ${this.save.dungeonClears}회<br>무한 심연 최고 ${this.save.endlessBest}층</span></div>
      <div class="diffGrid">${DUNGEON_DIFF_NAMES.filter((n, i) => i <= this.save.dungeonUnlockedDiff + 1).map((n, i) => `<button class="equipBtn" data-dungeon-diff="${i}" ${this.unlocked().includes('dungeon') && i <= this.save.dungeonUnlockedDiff ? '' : 'disabled'}>${n}${i > this.save.dungeonUnlockedDiff ? ' (잠김)' : ''}</button>`).join('')}
      ${this.save.dungeonClears > 0 ? '<button class="equipBtn" id="endlessBtn">무한 심연</button>' : ''}</div>` : '')
      + this.endgamePanelHtml();
    this.showModal('지도 · 지역 이동', `${tabs}${body}`);
    document.querySelectorAll('[data-travel]').forEach(b => {
      (b as HTMLButtonElement).onclick = () => this.travelTo((b as HTMLElement).dataset.travel as RegionId);
    });
    document.querySelectorAll('[data-dungeon-diff]').forEach(b => {
      (b as HTMLButtonElement).onclick = () => this.startDungeon(Number((b as HTMLElement).dataset.dungeonDiff), false);
    });
    const eb = document.getElementById('endlessBtn');
    if (eb) eb.onclick = () => this.startDungeon(0, true);
    this.bindEndgameButtons();
  }
  bindEndgameButtons(): void {
    const bind = (id: string, fn: () => void) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    bind('towerBtn', () => this.startTower());
    bind('towerSweepBtn', () => this.sweepTower());
    bind('rushBtn', () => this.startBossRush(0));
    bind('bountyDailyBtn', () => this.startBounty('daily'));
    bind('bountyWeeklyBtn', () => this.startBounty('weekly'));
    bind('raidBtn', () => this.startRaid());
  }
  // Stage 2: 하단 `도전` 탭 — 승인 challenge-modal 셸(.challenge-card 4장)에
  // 기존 엔드게임 4콘텐츠(시련의 탑 · 보스 러시 · 현상금 · 주간 레이드)를
  // 그대로 연결한다. 버튼 id/핸들러는 showQuestPanel 과 동일(bindEndgameButtons).
  // Stage 5: 승인 목업에 footer 가 없는 화면(도전·동료)은 빈 <footer id="modalFoot"> 자체를 DOM 에서 분리한다.
  // 다른 모달(가방·캐릭터·퀘스트·설정 등)을 열 때 showModal 이 참조를 같은 위치(#modalBody 뒤)로 재부착한다.
  detachFooter(): HTMLElement | null {
    const f = this.modalFootRef ?? document.getElementById('modalFoot');
    if (f) { this.modalFootRef = f; if (f.isConnected) f.remove(); }
    return f;
  }
  attachFooter(html: string): HTMLElement | null {
    const body = $('modalBody');
    let f = this.modalFootRef ?? document.getElementById('modalFoot');
    if (!f) return null;
    this.modalFootRef = f;
    if (!f.isConnected) body.insertAdjacentElement('afterend', f);
    f.innerHTML = html; f.hidden = false;
    return f;
  }
  // 승인 preview.js syncScrollRails(): 스크롤되는 .body/.quest-list/.pop-body 에 승인 레일(--sr-rail-margin/padding) 적용.
  // 승인 목업의 목록 폭(x·w)과 동일하게 맞추는 용도 — DOM 구조·색·폰트는 건드리지 않는다.
  applyScrollRail(el: HTMLElement): void {
    el.classList.remove('sr-scroll-live', 'sr-scroll-fit');
    el.style.removeProperty('--sr-rail-margin'); el.style.removeProperty('--sr-rail-padding');
    const before = getComputedStyle(el);
    if (!['auto', 'scroll'].includes(before.overflowY) || el.scrollHeight <= el.clientHeight + 1) { el.classList.add('sr-scroll-fit'); return; }
    el.classList.add('sr-scroll-live');
    const cs = getComputedStyle(el);
    const border = (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0);
    const nativeHalf = Math.max(0, (el.offsetWidth - el.clientWidth - border) / 2);
    const clearance = Math.max(4, nativeHalf);
    const split = matchMedia('(orientation:landscape)').matches;
    const mayExtend = !el.matches('.tree-body,.bulk-list') && !(split && el.matches('.region-list,.jobs-content')) && !el.closest('.att-pop,.set-pop');
    const shell = el.closest('.modal,.pop') as HTMLElement | null;
    const outerPad = shell ? Math.min(parseFloat(getComputedStyle(shell).paddingLeft) || 0, parseFloat(getComputedStyle(shell).paddingRight) || 0) : 0;
    const borrow = mayExtend ? Math.min(clearance, Math.max(0, outerPad - 1)) : 0;
    el.style.setProperty('--sr-rail-margin', `${-borrow}px`);
    el.style.setProperty('--sr-rail-padding', `${Math.max(0, clearance - nativeHalf)}px`);
  }
  syncMenuScrollRails(): void {
    const modal = $('modal');
    if (modal && modal.classList.contains('open') && modal.matches('.challenge-modal,.party-modal,.quest-modal,.settings-modal')) {
      const body = modal.querySelector('.body') as HTMLElement | null;
      if (body) this.applyScrollRail(body);
      modal.querySelectorAll<HTMLElement>('.quest-list').forEach(el => this.applyScrollRail(el));
    }
    const sheet = $('itemSheet');
    sheet?.querySelectorAll<HTMLElement>('.pop-body').forEach(el => this.applyScrollRail(el));
  }
  showChallengePanel(): void {
    this.setNavActive('challenge');
    this.hideItemSheet();
    this.syncEndgameResets();
    const towerOk = !!this.save.clearedBosses.plateau && this.save.level >= 80;
    const rushOk = !!this.save.clearedBosses.citadel && this.save.level >= 100;
    const raidOk = !!this.save.clearedBosses.temple;
    const t = this.save.tower!, r = this.save.bossRush!, b = this.save.bounty!;
    const nextFloor = Math.min(50, t.highest + 1);
    const tagHtml = (open: boolean) => `<span class="tag${open ? ' blue' : ''}">${open ? '확인' : '잠김'}</span>`;
    const card = (name: string, desc: string, icon: string, open: boolean, actions: string) => `
      <article class="card challenge-card">
        <img src="${icon}" alt="" draggable="false">
        <div class="challenge-copy">
          <div class="challenge-heading"><h3>${name}</h3>${tagHtml(open)}</div>
          <div class="small">${desc}</div>
        </div>
        ${actions}
      </article>`;
    const towerDesc = towerOk
      ? `별빛 고원 보스 처치 · Lv.80<br>이번 주 ${t.highest}층 · 최고 ${t.best}층 · 다음 ${nextFloor}층 권장 Lv.${towerRecLevel(nextFloor)}`
      : '별빛 고원 보스 처치 · Lv.80';
    const rushDesc = rushOk
      ? `신규 보스 5연전 · ${r.cleared ? `이번 주 완주${r.bestMs ? ` · 최고 ${(r.bestMs / 1000).toFixed(1)}초` : ''}` : '이번 주 미완주'}`
      : 'Lv.100 필요';
    // 2027-01-02: 진행 중인 현상금 강조 + 대상 구분(정예 ×3 / 보스 변종) + 예상 보상(실제 지급 공식과 동일).
    const activeBounty = this.inBattle ? this.battleCtx.kind : null;
    const dailyActive = activeBounty === 'bountyDaily', weeklyActive = activeBounty === 'bountyWeekly';
    const dailyPlan = this.bountyPlan('daily'), weeklyPlan = this.bountyPlan('weekly');
    // 좁은 화면(≤340 세로·가로 2열)에서는 같은 수치를 축약 표기(G/룬)로 바꿔 카드 넘침(미세 스크롤)을 막는다.
    const bountyLine = (kind: 'daily' | 'weekly', done: boolean, active: boolean, gold: number, essence: number) => {
      if (done) return `<span class="bounty-line">${kind === 'daily' ? '일일' : '주간'} 완료 ✓</span>`;
      const g = gold.toLocaleString(), e = essence.toLocaleString();
      return kind === 'daily'
        ? `<span class="bounty-line full${active ? ' live' : ''}">일일 · 정예 ×3 · 골드 +${g} · 정수 +${e}</span>`
          + `<span class="bounty-line compact${active ? ' live' : ''}">일일 정예×3 · ${g}G · ${e}룬</span>`
        : `<span class="bounty-line full${active ? ' live' : ''}">주간 · 변종 보스 · 골드 +${g} · 정수 +${e}</span>`
          + `<span class="bounty-line compact${active ? ' live' : ''}">주간 변종보스 · ${g}G · ${e}룬</span>`;
    };
    const bountyDesc = bountyLine('daily', b.dailyDone, dailyActive, dailyPlan.gold, dailyPlan.essence)
      + bountyLine('weekly', b.weeklyDone, weeklyActive, weeklyPlan.gold, weeklyPlan.essence);
    const raidDesc = raidOk
      ? `태초신의 그림자 아스텔 Lv.200 · 권장 전투력 520,000+<br>${this.save.raid!.cleared ? '이번 주 클리어 ✓' : '이번 주 미클리어 · 초월신 장비 확정'}`
      : '기존 주간 해금 조건 적용';
    // FUNCTIONAL_PRESERVATION_DEVIATION (사용자 확인 대기): 시련의 탑(도전+소탕)·현상금(일일+주간)은
    // 실제 게임에 두 기능이 있어 승인 시안의 단일 버튼 대신 같은 액션 열에 44px 버튼 2개를 둔다.
    const html = [
      card('시련의 탑', towerDesc, objLighthouse, towerOk,
        `<div class="challenge-actions"><button type="button" class="btn" id="towerBtn" ${towerOk ? '' : 'disabled'}>도전</button>`
        + `<button type="button" class="btn" id="towerSweepBtn" ${towerOk && t.best > 10 ? '' : 'disabled'}>소탕</button></div>`),
      card('보스 러시', rushDesc, bossAbyss, rushOk,
        `<button type="button" class="btn" id="rushBtn" ${rushOk ? '' : 'disabled'}>시작</button>`),
      card(`현상금${dailyActive ? ' <span class="tag blue bounty-live">일일 진행 중</span>' : weeklyActive ? ' <span class="tag blue bounty-live">주간 진행 중</span>' : ''}`, bountyDesc, bHudIconUrl('nav_quests'), true,
        `<div class="challenge-actions"><button type="button" class="btn${dailyActive ? ' active' : ''}" id="bountyDailyBtn" ${b.dailyDone ? 'disabled' : ''}${dailyActive ? ' aria-pressed="true"' : ''}>일일${dailyActive ? '<small class="bounty-live-tag">진행 중</small>' : ''}</button>`
        + `<button type="button" class="btn${weeklyActive ? ' active' : ''}" id="bountyWeeklyBtn" ${b.weeklyDone ? 'disabled' : ''}${weeklyActive ? ' aria-pressed="true"' : ''}>주간${weeklyActive ? '<small class="bounty-live-tag">진행 중</small>' : ''}</button></div>`),
      card('주간 레이드', raidDesc, bossForestEnt, raidOk,
        `<button type="button" class="btn" id="raidBtn" ${raidOk && !this.save.raid!.cleared ? '' : 'disabled'}>도전</button>`),
    ].join('');
    this.showModal('도전', html);
    $('modal').classList.add('challenge-modal');
    this.detachFooter();
    this.syncMenuScrollRails();
    this.bindEndgameButtons();
  }
  startDungeon(diff = 0, endless = false): void {
    if (this.battleLocked('던전 입장')) return;
    this.invalidatePendingResult();
    if (!this.unlocked().includes('dungeon')) { this.toast('빙결 골렘을 처치하면 던전이 열린다'); return; }
    if (!regionEntryAllowed(this.save.level, regionById('dungeon').recommendedLevel)) {
      this.toast(`입장 불가: ${this.levelGateText(regionById('dungeon'))}`); return;
    }
    this.hideModal();
    this.hero.setPosition(780, 6520); this.moveTarget = null;
    this.pet.setPosition(732, 6530);
    this.followers.forEach((f, i) => f.img.setPosition(718 - i * 44, 6532 + i * 6));
    this.dungeonWave = 0; this.dungeonDiff = diff; this.dungeonEndless = endless;
    this.toast(endless ? '무한 심연 1층' : `${DUNGEON_DIFF_NAMES[diff]} · ${DUNGEON_WAVES[0].label}`);
    const poi = this.pois.find(p => p.kind === 'dungeon')!;
    this.startBattle(poi);
  }
  // ---- Lv.200 endgame entries (tower / boss rush / bounty / raid) ----
  syncEndgameResets(): void {
    const wk = weekKeyKst(Date.now());
    if (this.save.tower!.week !== wk) this.save.tower = { week: wk, highest: 0, claimed: [], best: this.save.tower!.best };
    if (this.save.bossRush!.week !== wk) this.save.bossRush = { week: wk, cleared: false, bestMs: this.save.bossRush!.bestMs, claimed: false };
    if (this.save.raid!.week !== wk) this.save.raid = { week: wk, cleared: false };
    const dk = dailyKey();
    if (this.save.bounty!.dailyKey !== dk) { this.save.bounty!.dailyKey = dk; this.save.bounty!.dailyDone = false; }
    if (this.save.bounty!.weeklyKey !== wk) { this.save.bounty!.weeklyKey = wk; this.save.bounty!.weeklyDone = false; }
  }
  endgamePanelHtml(): string {
    this.syncEndgameResets();
    const towerOk = !!this.save.clearedBosses.plateau && this.save.level >= 80;
    const rushOk = !!this.save.clearedBosses.citadel && this.save.level >= 100;
    const raidOk = !!this.save.clearedBosses.temple;
    const t = this.save.tower!, r = this.save.bossRush!, b = this.save.bounty!;
    const nextFloor = Math.min(50, t.highest + 1);
    return `<div class="itemRow questCard"><span><b>시련의 탑</b> 50층 · 이번 주 ${t.highest}층 · 최고 ${t.best}층<br>
      ${towerOk ? `다음 ${nextFloor}층 권장 Lv.${towerRecLevel(nextFloor)} · 월요일 00:00(KST) 초기화` : '별빛 고원 보스 처치 + Lv.80 필요'}</span>
      <span><button class="equipBtn" id="towerBtn" ${towerOk ? '' : 'disabled'}>도전</button>
      <button class="equipBtn" id="towerSweepBtn" ${towerOk && t.best > 10 ? '' : 'disabled'}>소탕</button></span></div>
      <div class="itemRow questCard"><span><b>보스 러시</b> 신규 보스 5연전 · ${r.cleared ? `이번 주 완주${r.bestMs ? ` · 최고 ${(r.bestMs / 1000).toFixed(1)}초` : ''}` : '이번 주 미완주'}<br>
      ${rushOk ? '체력 80% 보스 연속전 · 2보스마다 체력 20% 회복' : '달빛 성채 보스 처치 + Lv.100 필요'}</span>
      <button class="equipBtn" id="rushBtn" ${rushOk ? '' : 'disabled'}>시작</button></div>
      <div class="itemRow questCard"><span><b>현상금</b> 일일 ${b.dailyDone ? '완료 ✓' : '정예 x3'} · 주간 ${b.weeklyDone ? '완료 ✓' : '보스 변종 (접두사 2개)'}</span>
      <span><button class="equipBtn" id="bountyDailyBtn" ${b.dailyDone ? 'disabled' : ''}>일일</button>
      <button class="equipBtn" id="bountyWeeklyBtn" ${b.weeklyDone ? 'disabled' : ''}>주간</button></span></div>
      <div class="itemRow questCard"><span><b>주간 레이드</b> 태초신의 그림자 아스텔 Lv.200 · 권장 전투력 520,000+<br>
      ${raidOk ? (this.save.raid!.cleared ? '이번 주 클리어 ✓' : '이번 주 미클리어 · 초월신 장비 확정') : '태초의 신전 보스 처치 필요'}</span>
      <button class="equipBtn" id="raidBtn" ${raidOk && !this.save.raid!.cleared ? '' : 'disabled'}>도전</button></div>`;
  }
  private endgamePoi(): Poi {
    return this.pois.find(p => p.kind === 'dungeon') ?? this.pois[0];
  }
  startTower(): void {
    if (this.battleLocked('시련의 탑')) return;
    this.syncEndgameResets();
    const floor = Math.min(50, this.save.tower!.highest + 1);
    const rec = towerRecLevel(floor);
    const order: AffixId[] = ['ironhide', 'frenzy', 'vampiric', 'glacial', 'volatile', 'regen', 'summoner', 'warded'];
    const affixes = [order[floor % order.length]];
    if (floor >= 21) affixes.push(order[(floor + 3) % order.length]);
    let monsterId: string;
    if (floor === 50) monsterId = 'towerMirror';
    else if (floor % 10 === 0) {
      const bosses = Object.values(MONSTERS).filter(m => m.boss && m.level <= rec + 24
        && !['raidAstel', 'towerMirror'].includes(m.id));
      monsterId = (bosses[bosses.length - 1] ?? MONSTERS.plateauBoss).id;
    } else {
      const pool = Object.values(MONSTERS).filter(m => !m.boss && m.level >= rec - 25 && m.level <= rec + 25);
      monsterId = pool[(floor * 5) % pool.length].id;
    }
    this.hideModal(); this.invalidatePendingResult();
    this.battleCtx = { kind: 'tower', floor, monsterId, affixes, count: 1, label: `시련의 탑 ${floor}층` };
    this.dungeonWave = -1; this.dungeonEndless = false;
    this.startBattle(this.endgamePoi());
  }
  sweepTower(): void {
    this.syncEndgameResets();
    const t = this.save.tower!;
    const upto = Math.max(0, t.best - 10);
    if (upto <= t.highest) { this.toast('소탕할 층이 없다'); return; }
    let gold = 0, essence = 0;
    for (let f = t.highest + 1; f <= upto; f++) {
      if (!t.claimed.includes(f)) {
        t.claimed.push(f);
        gold += Math.round(20000 * (1 + f / 10) * 0.6);
        essence += Math.round(100 * (1 + f / 10) * 0.6);
      }
    }
    t.highest = upto;
    this.save.gold += gold; this.save.essence += essence;
    audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.showQuestPanel();
    this.toast(`탑 소탕 완료 · ${upto}층까지 골드 +${gold.toLocaleString()} · 정수 +${essence}`);
  }
  startBossRush(idx: number, startedAt?: number): void {
    if (idx === 0 && this.battleLocked('보스 러시')) return;
    this.syncEndgameResets();
    const bosses = ['citadelBoss', 'trenchBoss', 'forgeBoss', 'stormBoss', 'templeBoss'];
    const order: AffixId[] = ['frenzy', 'vampiric', 'glacial', 'warded', 'regen'];
    this.hideModal(); this.invalidatePendingResult();
    this.battleCtx = { kind: 'rush', monsterId: bosses[idx], affixes: [order[idx]], count: 1,
      rushIdx: idx, startedAt: startedAt ?? Date.now(), label: `보스 러시 ${idx + 1}/5` };
    this.dungeonWave = -1; this.dungeonEndless = false;
    this.startBattle(this.endgamePoi());
  }
  // 2027-01-02: 전투 상단 모드 배지 — 특수 모드일 때만 표시하고 field·비전투에서는 완전히 숨긴다.
  syncBattleModeBadge(ctx: { kind: BattleCtxKind; floor?: number; rushIdx?: number; affixes?: AffixId[]; label?: string } | null, monsterName: string): void {
    const el = document.getElementById('battleModeBadge');
    if (!el) return;
    const info = this.inBattle && ctx ? battleModeBadge(ctx, monsterName) : null;
    if (!info) {
      el.hidden = true;
      el.removeAttribute('data-tone');
      el.removeAttribute('aria-label');
      const t = el.querySelector('.bmb-title') as HTMLElement | null, sm = el.querySelector('.bmb-sub') as HTMLElement | null;
      if (t) t.textContent = '';
      if (sm) { sm.textContent = ''; sm.hidden = true; }
      return;
    }
    el.dataset.tone = info.tone;
    const title = el.querySelector('.bmb-title') as HTMLElement | null;
    const sub = el.querySelector('.bmb-sub') as HTMLElement | null;
    if (title) title.textContent = info.title;
    if (sub) { sub.textContent = info.sub; sub.hidden = !info.sub; }
    el.setAttribute('aria-label', info.sub ? `${info.title} · ${info.sub}` : info.title);
    el.hidden = false;
    this.layoutBattleModeBadge();
  }
  // 2027-01-02: 전투 모드 배지 위치 보정 — 몬스터 스프라이트·이름표·HP 바와 HUD를 가리지 않는 빈 자리로 옮긴다.
  // 세로: HUD 바로 아래, ATB 패널 오른쪽 ~ 지역 라벨 왼쪽 사이 빈 열 중앙.
  // 가로: 지역 라벨 왼쪽 빈 공간(몬스터 무리 오른쪽)에 오른쪽 정렬.
  // 빈 폭이 모자라면 제목 1줄 컴팩트(12px→10px)로 줄여 맞춘다.
  layoutBattleModeBadge(): void {
    const el = document.getElementById('battleModeBadge');
    if (!el || el.hidden) return;
    const sr = document.getElementById('shell')?.getBoundingClientRect();
    const box = (id: string): DOMRect | null => {
      const r = document.getElementById(id)?.getBoundingClientRect();
      return r && r.width > 2 && r.height > 2 ? r : null;
    };
    const hud = box('hudTop'), atb = box('atbWrap'), reg = box('regionLabel');
    const vw = window.innerWidth, vh = window.innerHeight;
    const sl = sr?.left ?? 0, st = sr?.top ?? 0;
    // 전투 시작 직후처럼 ATB 패널이 아직 숨겨져 있으면 승인 CSS 값(좌 8 + min(148,42%), 우 8+95)으로 계산한다.
    const atbR = atb ? atb.right - sl : 8 + Math.min(148, vw * 0.42);
    const regL = reg ? reg.left - sl : vw - 103;
    const topCss = Math.round((hud ? hud.bottom - st : 89) + 4);
    el.style.top = `${topCss}px`;
    const land = vw > vh;
    const tiers: Array<[string, number]> = [['', 4], ['compact', 5], ['compact-xs', 5]];
    for (const [cls, gap] of tiers) {
      el.classList.toggle('compact', cls === 'compact');
      el.classList.toggle('compact-xs', cls === 'compact-xs');
      const w = el.getBoundingClientRect().width;
      if (land) {
        // 가로: 지역 라벨 왼쪽에 오른쪽 정렬(ATB 오른쪽을 넘어서면 ATB 오른쪽부터).
        let left = regL - gap - w;
        if (left < atbR + gap) left = atbR + gap;
        if (left + w <= regL - 2 && left + w <= vw - 4) { el.style.left = `${left + w / 2}px`; return; }
      } else {
        const l = atbR + gap, r = regL - gap;
        if (r - l >= w) { el.style.left = `${(l + r) / 2}px`; return; }
      }
    }
    // 최후 폴백: 상단 빈 열에 들어가지 못하는 좁은 화면(예: 320px + 지역명이 긴 후반 지역)에서만
    // HUD·몬스터·이름표·배너를 모두 피하는 빈 격자 자리를 찾아 상단 중앙에서 가장 가까운 곳에 둔다.
    el.classList.add('compact-xs');
    const w = el.getBoundingClientRect().width, h = el.getBoundingClientRect().height;
    const obs: Array<{ l: number; t: number; r: number; b: number }> = [];
    for (const id of ['hudTop', 'profile', 'currency', 'minimapWrap', 'regionLabel', 'atbWrap', 'quickLeft', 'quickRight', 'battleBtns', 'nav', 'globalXp', 'toast', 'regionBanner', 'fpsMeter']) {
      const e = document.getElementById(id); if (!e) continue;
      const cs = getComputedStyle(e);
      if (id === 'regionBanner') { if (!e.classList.contains('show')) continue; }
      else if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
      const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
      obs.push({ l: r.left - sl, t: r.top - st, r: r.right - sl, b: r.bottom - st });
    }
    const cam = this.cameras.main, cv = this.game.canvas?.getBoundingClientRect();
    if (cam && cv && cam.worldView.width > 0) {
      const view = cam.worldView;
      const wr = (x: number, y: number, ww: number, hh: number) => ({ l: cv.left + (x - view.x) * (cv.width / view.width) - sl, t: cv.top + (y - view.y) * (cv.height / view.height) - st, r: cv.left + (x + ww - view.x) * (cv.width / view.width) - sl, b: cv.top + (y + hh - view.y) * (cv.height / view.height) - st });
      const k = this.cssK();
      for (const f of this.foes) {
        if (f.dead || !f.sprite?.active) continue;
        const sb = f.sprite.getBounds(); obs.push(wr(sb.x, sb.y, sb.width, sb.height));
        if (f.name?.active) obs.push(wr(f.name.x - f.name.width / 2, f.name.y, f.name.width, f.name.height));
        const lx = f.labelLx ?? f.name.x;
        obs.push(wr(lx - 47 * k, f.name.y + f.name.height + 2 * k, 94 * k, 5 * k));
      }
      for (const a of this.allies) { if (a.dead || !a.sprite?.active) continue; const sb = a.sprite.getBounds(); obs.push(wr(sb.x, sb.y, sb.width, sb.height)); }
      if (this.heroSprite?.active) { const sb = this.heroSprite.getBounds(); obs.push(wr(sb.x, sb.y, sb.width, sb.height)); }
    }
    const hit = (x: number, y: number) => obs.some(o => Math.min(x + w, o.r) - Math.max(x, o.l) > -4 && Math.min(y + h, o.b) - Math.max(y, o.t) > -4);
    const prefX = (atbR + regL) / 2 - w / 2;
    let best: { d: number; x: number; y: number } | null = null;
    for (let y = topCss; y <= vh - h - 4; y += 6) {
      for (let x = 4; x <= vw - w - 4; x += 6) {
        if (hit(x, y)) continue;
        const d = (x - prefX) ** 2 + (y - topCss) ** 2 * 2;
        if (!best || d < best.d) best = { d, x, y };
      }
    }
    if (best) { el.style.left = `${best.x + w / 2}px`; el.style.top = `${best.y}px`; return; }
    const mid = (atbR + Math.min(regL, vw - 4) + 5) / 2;
    el.style.left = `${Math.max(w / 2 + 2, Math.min(vw - w / 2 - 2, mid))}px`;
  }
  // 현상금 대상·보상 — startBounty() 와 도전 창 미리보기가 같은 계산을 쓰도록 단일화한다.
  bountyPlan(kind: 'daily' | 'weekly'): { monsterId: string; monsterName: string; affixes: AffixId[]; gold: number; essence: number } {
    const unlockedIds = this.unlocked();
    const pool: Record<string, string[]> = {};
    for (const r of REGIONS) {
      if (!unlockedIds.includes(r.id)) continue;
      pool[r.id] = kind === 'weekly' ? [r.bossId]
        : Object.values(MONSTERS).filter(m => m.regionId === r.id && !m.boss).map(m => m.id);
      if (!pool[r.id].length) pool[r.id] = [r.bossId];
    }
    const key = kind === 'daily' ? this.save.bounty!.dailyKey : this.save.bounty!.weeklyKey;
    const target = bountyTarget(kind, key, unlockedIds, pool);
    const def = target ? MONSTERS[target.monsterId] : null;
    const band = regionById(def?.regionId ?? 'meadow').recommendedLevel;
    const reward = bountyReward(kind, band);
    return { monsterId: target?.monsterId ?? '', monsterName: def?.name ?? '', affixes: target?.affixes ?? [], gold: reward.gold, essence: reward.essence };
  }
  startBounty(kind: 'daily' | 'weekly'): void {
    if (this.battleLocked('현상금')) return;
    this.syncEndgameResets();
    const plan = this.bountyPlan(kind);
    if (!plan.monsterId) { this.toast('현상금 대상이 없다'); return; }
    this.hideModal(); this.invalidatePendingResult();
    this.battleCtx = { kind: kind === 'daily' ? 'bountyDaily' : 'bountyWeekly',
      monsterId: plan.monsterId, affixes: plan.affixes, count: kind === 'daily' ? 3 : 1,
      label: kind === 'daily' ? '일일 현상금' : '주간 현상금' };
    this.dungeonWave = -1; this.dungeonEndless = false;
    this.startBattle(this.endgamePoi());
  }
  startRaid(): void {
    if (this.battleLocked('주간 레이드')) return;
    this.syncEndgameResets();
    this.hideModal(); this.invalidatePendingResult();
    this.battleCtx = { kind: 'raid', monsterId: 'raidAstel', affixes: [], count: 1, label: '주간 레이드' };
    this.dungeonWave = -1; this.dungeonEndless = false;
    this.startBattle(this.endgamePoi());
  }
  applyBuildPreset(preset: BuildPresetId): void {
    const plan = this.presetPlan(preset);
    this.save.skillLevels = plan.levels;
    this.save.equippedActive = plan.equippedActive;
    this.save.equippedPassive = plan.equippedPassive;
    this.save.buildPreset = preset; this.classDetail = null;
    audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.rebuildSkillButtons(); this.showHeroPanel();
    this.toast(`${BUILD_PRESETS[preset].name} 빌드 적용! (SP ${plan.spCost} 사용)`);
  }
  secondAdvance(): void {
    // advancement allowed during battle, like equipment/skill changes
    if (this.save.advanced2[this.save.classId]) return;
    if (!this.save.advanced[this.save.classId]) { this.toast('먼저 1차 전직을 해야 한다'); return; }
    if (this.save.level < SECOND_ADVANCE_LEVEL) { this.toast(`2차 전직은 Lv.${SECOND_ADVANCE_LEVEL}부터`); return; }
    if (this.save.gold < SECOND_ADVANCE_GOLD) { this.toast(`2차 전직 비용 골드 ${SECOND_ADVANCE_GOLD} 필요`); return; }
    this.save.gold -= SECOND_ADVANCE_GOLD;
    this.save.advanced2[this.save.classId] = true;
    const st = this.stats(); this.save.hp = st.maxHp; this.save.mp = st.maxMp;
    audio.playSfx('class_advance'); this.sparkle(this.hero.x, this.hero.y - 70, 0xc9a7ff);
    this.heroJobStage = null;
    this.persist(); this.refreshHud(); this.refreshClassVisual(); this.showHeroPanel();
    this.toast(`2차 전직 완료! ${this.className()}`);
  }
  switchClass(classId: ClassId): void {
    if (this.battleLocked('직업 전환')) return;
    if (classId === this.save.classId) return;
    const before = this.stats();
    const hpRatio = this.save.hp / before.maxHp, mpRatio = this.save.mp / before.maxMp;
    const plan = this.switchPlan(classId);
    if (plan.autoLearn) this.save.skillLevels[plan.autoLearn.id] = 1;
    this.save.classId = classId;
    this.classPreview = classId;
    this.save.equippedActive = plan.actives.map(k => k.id);
    // QA-038: equipped passives always belong to the current class;
    // other classes' investments are kept, just not equipped.
    this.save.equippedPassive = plan.passives.map(k => k.id);
    const after = this.stats();
    this.save.hp = Math.max(1, Math.round(after.maxHp * hpRatio));
    this.save.mp = Math.round(after.maxMp * mpRatio);
    this.heroJobStage = null;
    audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.refreshClassVisual(); this.rebuildSkillButtons();
    this.toast(`${this.className()}(으)로 전환!`);
    this.showHeroPanel();
  }
  investSkill(id: string): void {
    const cur = this.save.skillLevels[id] ?? 0;
    if (cur >= MAX_SKILL_LEVEL) { this.toast('최대 레벨이다'); return; }
    if (this.skillPoints().available <= 0) { this.toast('스킬 포인트가 부족하다. 레벨업하자'); return; }
    const actives = SKILLS.filter(k => k.classId === this.save.classId);
    const passives = PASSIVES.filter(k => k.classId === this.save.classId);
    const idx = actives.findIndex(k => k.id === id);
    const pIdx = passives.findIndex(k => k.id === id);
    if (idx === 3 && !this.save.advanced[this.save.classId]) { this.toast('전직 후 배울 수 있다'); return; }
    const preDefs = (idx >= 0 ? skillTreePrereqs('active', idx)
      : skillTreePrereqs('passive', pIdx))
      .map(pre => pre.kind === 'active' ? actives[pre.index] : passives[pre.index]);
    const missing = preDefs.find(d => d && (this.save.skillLevels[d.id] ?? 0) < 1);
    if (missing && cur < 1) {
      this.toast(`먼저 ${missing.name}을(를) 배워야 한다`); return;
    }
    this.save.skillLevels[id] = cur + 1;
    // r115: no manual equip button. Learning/levelling a skill equips it
    // automatically; if the slot list is full the lowest-level equipped
    // skill of the same kind is swapped out.
    const list = idx >= 0 ? this.save.equippedActive : this.save.equippedPassive;
    const max = idx >= 0 ? MAX_EQUIP_ACTIVE : MAX_EQUIP_PASSIVE;
    if (!list.includes(id)) {
      if (list.length >= max) {
        let low = 0;
        list.forEach((e, i) => {
          if ((this.save.skillLevels[e] ?? 0) <= (this.save.skillLevels[list[low]] ?? 0)) low = i;
        });
        list.splice(low, 1);
      }
      list.push(id);
    }
    audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.rebuildSkillButtons(); this.showHeroPanel();
  }
  toggleEquipSkill(id: string, passive: boolean): void {
    const list = passive ? this.save.equippedPassive : this.save.equippedActive;
    const max = passive ? MAX_EQUIP_PASSIVE : MAX_EQUIP_ACTIVE;
    const at = list.indexOf(id);
    if (at >= 0) list.splice(at, 1);
    else {
      if ((this.save.skillLevels[id] ?? 0) < 1) { this.toast('먼저 스킬을 배워야 한다'); return; }
      if (list.length >= max) { this.toast(`최대 ${max}개까지 장착 가능`); return; }
      list.push(id);
    }
    audio.playSfx('ui_tap');
    this.persist(); this.refreshHud(); this.rebuildSkillButtons(); this.showHeroPanel();
  }
  advanceClass(): void {
    // advancement allowed during battle, like equipment/skill changes
    if (this.save.advanced[this.save.classId]) return;
    if (this.save.level < ADVANCE_LEVEL) { this.toast(`전직은 Lv.${ADVANCE_LEVEL}부터`); return; }
    if (this.save.gold < ADVANCE_GOLD) { this.toast(`전직 비용 골드 ${ADVANCE_GOLD} 필요`); return; }
    this.save.gold -= ADVANCE_GOLD;
    this.save.advanced[this.save.classId] = true;
    const st = this.stats(); this.save.hp = st.maxHp; this.save.mp = st.maxMp;
    this.heroJobStage = null;
    audio.playSfx('class_advance'); this.sparkle(this.hero.x, this.hero.y - 70, 0xffd93d);
    this.persist(); this.refreshHud(); this.refreshClassVisual();
    this.toast(`전직 완료! ${this.className()}`);
    this.showHeroPanel();
  }
  // Character G3: approved G2 965ab95 integrated with real data/domain/save.
  // Skill icons: art/skills-b-v1 bc8c248 PNG 25 (active 8 + passive 17 by
  // class index; awaken 5 reuse skill-21..25 as in the approved prototype).
  skillKind: 'active' | 'passive' | 'awaken' = 'active';
  skillIconPng(kind: string, index: number, id = ''): string {
    // manifest name mapping for swordsman actives; other classes reuse the
    // approved 25-icon set by index (no new art invented).
    // 승인 468b2222 전투 시안 매핑(preview.js battleTools): 회전 베기=skill/1, 룬 강타=skill/2, 새벽의 빛=skill/3.
    const byId: Record<string, number> = { whirl: 1, heavy: 2, heal: 3, chargeblade: 4,
      swordwave: 5, dawnblade: 6, bloodoath: 22, heavensword: 23 };
    const n = byId[id] ?? (kind === 'active' ? index + 1
      : kind === 'passive' ? 7 + index : 21 + index);
    return SKILL_ICON_DATA[n] ?? '';
  }
  resetSkills(): void {
    const actives = SKILLS.filter(k => k.classId === this.save.classId);
    const passives = PASSIVES.filter(k => k.classId === this.save.classId);
    const invested = [...actives, ...passives]
      .reduce((a, k) => a + (this.save.skillLevels[k.id] ?? 0), 0);
    if (!invested) { this.toast('초기화할 스킬 투자가 없다'); return; }
    this.showModal('스킬 초기화 확인',
      `<p>${this.className()} 액티브·패시브 투자 <b>${invested} SP</b>를 되돌립니다.<br>별빛 각성과 다른 직업 투자는 유지됩니다.</p>
       <div class="row"><button class="bigBtn" id="confirmYes">초기화 확정</button><button class="bigBtn" id="confirmNo">취소</button></div>`, 'dialog');
    document.getElementById('confirmYes')!.onclick = (e) => {
      (e.target as HTMLButtonElement).disabled = true;
      for (const k of [...actives, ...passives]) delete this.save.skillLevels[k.id];
      this.save.equippedActive = []; this.save.equippedPassive = [];
      const st = this.stats();
      this.save.hp = Math.min(this.save.hp, st.maxHp); this.save.mp = Math.min(this.save.mp, st.maxMp);
      audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.rebuildSkillButtons();
      this.heroTab = 'skill'; this.showHeroPanel();
      this.toast(`스킬 초기화 완료 · SP ${invested} 반환`);
    };
    document.getElementById('confirmNo')!.onclick = () => this.showHeroPanel();
  }
  setNavActive(nav: string): void {
    this.openNav = nav;
    document.querySelectorAll('.navBtn').forEach(b =>
      b.classList.toggle('active', (b as HTMLElement).dataset.nav === nav));
  }
  // Stage 4 — 승인 468b2222 캐릭터·직업·전직·스킬(character-modal · jobs-modal · skill-modal).
  // 기존 기능·데이터·로직(장비 상세, 직업 전환·전직, 스킬 강화·초기화, 내부 프리셋 계산·적용)은 그대로 두고
  // 표시 DOM/CSS 만 승인 시안 구조로 복원한다. 특화 메뉴·특화 보너스·자동빌드 중복 버튼·
  // 캐릭터 성장/자동사냥 4행은 2026-12-29 확정에 따라 제거(세이브 필드는 호환용으로 유지).
  // Stage 21-5(2027-01-02 STAGE21-DESIGN-HANDOFF): 스킬 탭 [추천 스킬 빌드] 진입 버튼·팝업 UI 제거.
  // 내부 프리셋 데이터(BUILD_PRESETS·buildPreset 필드·presetPlan/applyBuildPreset)는 세이브 호환용으로 유지.
  heroJobStage: number | null = null;
  heroTreeNodes: Array<{ id: string; lv: number; row: number; col: number; prereqIds: string[] }> = [];
  heroSelInfo: { name: string; kind: string; prereqs: Array<{ id: string; name: string; lv: number }>; unlockLevel?: number } | null = null;
  showHeroPanel(): void {
    this.setNavActive('hero');
    this.hideItemSheet();
    if (this.heroTab === 'skill' && !Object.keys(SKILL_ICON_DATA).length) {
      void loadSkillIcons().then(() => {
        if (this.openNav === 'hero' && this.heroTab === 'skill') this.showHeroPanel();
      });
    }
    const pts = this.skillPoints();
    const tabList: Array<[typeof this.heroTab, string]> = [['stats', '캐릭터'], ['class', '직업·전직'], ['skill', '스킬']];
    const tabs = `<div class="tabs" role="tablist" aria-label="캐릭터 메뉴">${tabList.map(([id, label]) =>
      `<button type="button" class="tab${this.heroTab === id ? ' selected' : ''}" data-hero-tab="${id}" aria-pressed="${this.heroTab === id}">${label}</button>`).join('')}</div>`;
    let body = '', foot = '';
    // Stage 4 Final(승인 c89592b9): 캐릭터는 먼저 승인 468b2222 레이아웃(가방 열기 footer 포함)으로 렌더해
    // paperdoll·doll-layout 높이를 실측한 뒤 applyCharacterDraft() 에서 XP·footer 없는 최종 구조로 바꾼다(목업과 동일 절차).
    if (this.heroTab === 'stats') { body = this.heroStatsHtml(); foot = '<button type="button" class="btn primary" id="openBagFromHero">가방 열기</button>'; }
    else if (this.heroTab === 'class') { const j = this.heroJobsHtml(); body = j.body; foot = j.foot; }
    else { const k = this.heroSkillsHtml(pts); body = k.body; foot = k.foot; }
    const modalCls = this.heroTab === 'stats' ? 'character-modal' : this.heroTab === 'class' ? 'jobs-modal' : 'skill-modal';
    this.showModal(`토미 · ${this.className()}`, tabs + body);
    const modal = $('modal');
    modal.classList.add(modalCls);
    if (this.heroTab === 'skill') modal.classList.add('draft-passive-clip'); // 승인 c89592b9: 패시브 아트만 원형 클리핑
    const bodyEl = $('modalBody');
    bodyEl.classList.toggle('fit', this.heroTab === 'skill');
    const headIcon = document.getElementById('modalHeadIcon') as HTMLImageElement | null;
    if (headIcon) { headIcon.src = navCharacterApproved; headIcon.alt = ''; headIcon.hidden = false; }
    const footEl = document.getElementById('modalFoot');
    if (footEl) { footEl.innerHTML = foot; footEl.hidden = !foot; }
    if (this.heroTab === 'stats') this.applyCharacterDraft();
    const spBtn = document.getElementById('modalSkillSp') as HTMLButtonElement | null;
    if (spBtn) {
      spBtn.hidden = this.heroTab !== 'skill';
      if (this.heroTab === 'skill') {
        spBtn.innerHTML = `<b>SP ${pts.available}</b><span>교환 ›</span>`;
        spBtn.setAttribute('aria-label', `보유 SP ${pts.available}, SP 교환`);
        spBtn.onclick = () => this.showSpExchangePopup();
      }
    }
    document.querySelectorAll('[data-hero-tab]').forEach(b => {
      (b as HTMLButtonElement).onclick = () => {
        this.heroTab = (b as HTMLElement).dataset.heroTab as typeof this.heroTab;
        this.heroJobStage = null; this.classDetail = null; this.hideItemSheet();
        this.showHeroPanel();
      };
    });
    if (this.heroTab === 'skill') this.bindHeroSkills();
    else if (this.heroTab === 'class') { this.bindHeroJobs(); this.syncHeroJobsRail(); }
    else this.bindHeroStats();
  }
  // Stage 4 Final(승인 c89592b9 preview-character-xp-final.html applyCharacterDraft() 그대로):
  // 468b2222 승인 레이아웃에서 paperdoll·doll-layout 높이를 실측(--xp-reserve:0 기준선)해 --draft-paper-h /
  // --draft-layout-h 로 고정한 뒤 draft-character 로 전환한다. 전신 아트·6슬롯 크기는 승인 그대로 보존되고,
  // 캐릭터 모달의 XP 행·`가방 열기` footer 는 제거되며 남는 높이는 능력치 6칸(2행)에 배분된다.
  applyCharacterDraft(): void {
    const modal = $('modal');
    const paper = modal.querySelector<HTMLElement>('.paperdoll');
    const layout = modal.querySelector<HTMLElement>('.doll-layout');
    const summary = modal.querySelector<HTMLElement>('.character-summary');
    const power = modal.querySelector<HTMLElement>('.power-card');
    if (!paper || !layout || !summary || !power) return;
    modal.style.setProperty('--xp-reserve', '0px');
    const paperH = paper.getBoundingClientRect().height;
    const layoutH = layout.getBoundingClientRect().height;
    modal.style.setProperty('--draft-paper-h', `${paperH}px`);
    modal.style.setProperty('--draft-layout-h', `${layoutH}px`);
    modal.classList.add('draft-character', 'draft-outside');
    const lvl = power.querySelector('.tag')?.textContent ?? `Lv.${this.save.level}`;
    const value = power.querySelector('strong')?.textContent ?? fmtNum(combatPower(this.stats()));
    power.innerHTML = `<span class="tag blue draft-level-badge">${lvl}</span><div class="draft-power-pair"><span>전투력</span><strong>${value}</strong></div>`;
    const footEl = this.modalFootRef ?? document.getElementById('modalFoot');
    if (footEl) {
      this.modalFootRef = footEl;
      footEl.innerHTML = ''; footEl.hidden = true;
      footEl.remove(); // c89592b9 `footer.remove()`: 캐릭터 모달에서는 footer 요소 자체를 DOM 에서 제거
    }
    modal.style.removeProperty('--xp-reserve');
  }
  // ① 캐릭터 — 승인 character(): 전신 중앙 paperdoll(좌 3·우 3 장비 슬롯) + character-summary(전투력·Lv·6능력치).
  // 경험치는 공통 하단 경험치 바(전 화면)에만 표시하고 모달 안에는 두지 않는다(c89592b9).
  // 성장·자동사냥 4행은 승인 시안에 없는 중복 UI라 제거 — 기능은 스킬 탭(별빛 각성·SP 교환)·필드 HUD(방치 보상·자동사냥)에 그대로 있다.
  heroStatsHtml(): string {
    const s = this.stats();
    const expMax = this.save.level >= MAX_LEVEL;
    const expNeed = expMax ? 0 : expForLevel(this.save.level);
    const expPct = expNeed ? Math.min(100, this.save.exp / expNeed * 100) : 100;
    const expText = expMax ? 'MAX' : `${fmtNum(this.save.exp)}/${fmtNum(expNeed)}`;
    // Stage 21 batch2 [21-3]: 전신 아트도 전직 단계에 맞춘 승인 원화를 사용한다.
    const heroFullArt = this.heroPortraitUrl();
    const slotOrder: SlotId[] = ['helmet', 'weapon', 'boots', 'necklace', 'armor', 'ring'];
    const doll = (slot: SlotId) => {
      const inst = this.itemByUid(this.save.equipped[slot]);
      const it = inst ? ITEMS[inst.defId] : null;
      const frame = it ? (GRADE_B_FRAME[it.grade] ?? 'slate') : 'slate';
      const icon = inst ? ITEM_B_ICON[inst.defId] : '';
      const iconCls = inst && inst.defId === 'staff1' ? ' class="bAssetIcon--staff"'
        : inst && inst.defId === 'bow1' ? ' class="bAssetIcon--bow"' : '';
      const art = inst && icon
        ? `<img${iconCls} data-b-icon="${icon}" src="${bBagIconUrl(icon)}" alt="" draggable="false">${inst.plus ? `<span class="slotbadge">+${inst.plus}</span>` : ''}`
        : '<span class="emptySlotMark">·</span>';
      return `<button type="button" class="doll-slot" data-gear-uid="${inst?.uid ?? ''}" ${inst ? '' : 'disabled'}
        aria-label="${SLOT_NAMES[slot]} ${it ? it.name : '비어 있음'}">
        <span class="doll-label">${SLOT_NAMES[slot]}</span>
        <span class="slot" style="--frame:url('${bBagFrameUrl(frame)}')">${art}</span></button>`;
    };
    // 6능력치: 승인 .stat 그대로. 게임 수치가 길어질 때(예: "1,234/6,074")만 줄임표 대신 글자만 살짝 줄여 한 줄 유지.
    const stat = (label: string, value: string) => {
      const cls = value.length >= 12 ? ' stat--xl' : value.length >= 10 ? ' stat--l' : value.length >= 8 ? ' stat--m' : '';
      return `<div class="stat${cls}"><span>${label}</span><b>${value}</b></div>`;
    };
    return `<section class="card paperdoll">
        <div class="doll-layout">
          <div class="doll-side">${slotOrder.slice(0, 3).map(doll).join('')}</div>
          <div class="doll-hero"><img class="full-hero" src="${heroFullArt}" alt="토미 전신"></div>
          <div class="doll-side">${slotOrder.slice(3).map(doll).join('')}</div>
        </div></section>
      <section class="card character-summary">
        <div class="power-card${expText.length > 17 ? ' long' : ''}"><span>전투력 <span class="tag blue">Lv.${this.save.level}</span></span><div class="power-xp${expText.length > 17 ? ' long' : ''}" role="img" aria-label="경험치 ${expText}"><div class="bar"><div class="fill" style="width:${expPct.toFixed(1)}%"></div></div><b class="exp-val">${expText}</b></div><strong>${fmtNum(combatPower(s))}</strong></div>
        <div class="stats" aria-label="능력치">
          ${stat('체력', fmtNum(s.maxHp))}${stat('마나', fmtNum(s.maxMp))}${stat('공격', fmtNum(s.atk))}
          ${stat('방어', fmtNum(s.def))}${stat('속도', fmtNum(s.spd))}${stat('치명타', `${Math.round(s.critRate * 100)}%`)}
        </div>
      </section>`;
  }
  bindHeroStats(): void {
    document.querySelectorAll('[data-gear-uid]').forEach(b => {
      (b as HTMLButtonElement).onclick = () => {
        const uid = (b as HTMLElement).dataset.gearUid;
        if (uid) this.showItemDetail(uid);
      };
    });
  }
  // ② 직업·전직 — 승인 jobs: job-picker(4직업) + jobs-v2(기본/1차/2차 승인 전직 아트) + job-summary
  // / foot = [직업 변경][1차·2차 전직]. 특화 메뉴·자동빌드 중복 버튼은 2026-12-29 확정에 따라 제거.
  // 스킬 탭 [추천 스킬 빌드] 진입 UI도 2027-01-02 Stage 21-5 확정에 따라 제거(내부 프리셋 데이터만 유지).
  heroJobsHtml(): { body: string; foot: string } {
    const s = this.stats();
    const selId = this.classPreview ?? this.save.classId;
    const sel = CLASSES[selId];
    const isCurrent = selId === this.save.classId;
    const adv1 = !!this.save.advanced[selId], adv2 = !!this.save.advanced2[selId];
    const achieved = adv2 ? 2 : adv1 ? 1 : 0;
    const nextStage: 1 | 2 | null = achieved === 0 ? 1 : achieved === 1 ? 2 : null;
    const defaultStage = isCurrent && nextStage ? nextStage : achieved;
    const stage = Math.max(this.heroJobStage ?? defaultStage, achieved, 0);
    const portraits: Record<ClassId, string> = {
      swordsman: heroKnight, mage: heroMage, guardian: heroGuardian, archer: heroArcher,
    };
    const classIds: ClassId[] = ['swordsman', 'mage', 'guardian', 'archer'];
    const classIconIds: Record<ClassId, string> = {
      swordsman: 'weapon_ice_sword', mage: 'weapon_sprout_staff', guardian: 'armor_cobalt_plate', archer: 'weapon_wind_bow',
    };
    const jobPicker = classIds.map(cid => {
      const isSel = cid === selId; const curClass = cid === this.save.classId;
      return `<button type="button" class="job-choice${isSel ? ' selected' : ''}" data-pick-class="${cid}" aria-pressed="${isSel}" aria-label="${CLASSES[cid].name} ${curClass ? '현재' : '미리보기'}"><img src="${bBagIconUrl(classIconIds[cid])}" alt="" draggable="false"><span><b>${CLASSES[cid].name}</b>${curClass ? '<small>현재</small>' : ''}</span></button>`;
    }).join('');
    const stageName = (i: number) => i === 0 ? sel.name : i === 1 ? sel.advancedName : sel.secondName;
    const stageTag = (i: number): { text: string; cls: string } => {
      if (i === 0) return adv1 || adv2 ? { text: '완료', cls: ' green' } : isCurrent ? { text: '현재 직업', cls: ' blue' } : { text: '기본 직업', cls: '' };
      if (i === 1) return adv2 ? { text: '완료', cls: ' green' } : adv1 ? { text: '현재', cls: ' blue' } : { text: '잠금', cls: '' };
      return adv2 ? { text: '현재', cls: ' blue' } : { text: '잠금', cls: '' };
    };
    const cards = [0, 1, 2].map(i => {
      const tg = stageTag(i);
      const art = i === 0
        ? `<img src="${portraits[selId]}" alt="${stageName(0)} 캐릭터">`
        : `<img class="promotion-sprite" src="${PROMO_ART[selId][i - 1]}" alt="${stageName(i)} 캐릭터">`;
      const req = i === 0 ? '' : `<div class="stage-requirement"><span class="stage-condition">Lv.${i === 1 ? ADVANCE_LEVEL : SECOND_ADVANCE_LEVEL}</span><b class="stage-cost">${fmtNum(i === 1 ? ADVANCE_GOLD : SECOND_ADVANCE_GOLD)} G</b></div>`;
      return `<button type="button" class="card job job-stage${stage === i ? ' selected' : ''}" data-job-stage="${i}" aria-pressed="${stage === i}">
        <div class="stage-head"><span class="stage-label">${['기본', '1차', '2차'][i]}</span><span class="tag${tg.cls}">${tg.text}</span></div>
        ${art}<strong>${stageName(i)}</strong>${req}</button>`;
    }).join('');
    // 실제 수치 미리보기: 현재(현재 직업·현재 단계) → 선택 직업·선택 단계.
    const passivesAfter = isCurrent ? this.save.equippedPassive : this.switchPlan(selId).passives.map(k => k.id);
    const after = this.statsFor(selId, stage >= 1, stage >= 2, passivesAfter);
    const delta = (label: string, a: number, b: number, pct = false) =>
      `<span><small>${label}</small><b>${pct ? `${Math.round(a * 100)}%` : fmtNum(a)}→${pct ? `${Math.round(b * 100)}%` : fmtNum(b)}</b></span>`;
    const deltas = delta('공격', s.atk, after.atk) + delta('방어', s.def, after.def)
      + delta('HP', s.maxHp, after.maxHp) + delta('MP', s.maxMp, after.maxMp)
      + delta('속도', s.spd, after.spd) + delta('치명', s.critRate, after.critRate, true);
    const gold = this.save.gold;
    const nextLv = nextStage === 1 ? ADVANCE_LEVEL : nextStage === 2 ? SECOND_ADVANCE_LEVEL : 0;
    const nextGold = nextStage === 1 ? ADVANCE_GOLD : nextStage === 2 ? SECOND_ADVANCE_GOLD : 0;
    const ready = isCurrent && nextStage !== null && this.save.level >= nextLv && gold >= nextGold;
    const plan = isCurrent ? null : this.switchPlan(selId);
    let fundsLeft = '';
    if (!isCurrent) fundsLeft = `직업 변경 · ${plan!.autoLearn ? 'SP 1 자동 학습' : '골드 없음'}`;
    else if (nextStage === null) fundsLeft = '전직 완료';
    else fundsLeft = this.save.level < nextLv ? `Lv.${nextLv} 필요`
      : gold < nextGold ? `골드 ${fmtNum(nextGold)} 부족` : `Lv.${nextLv} · 골드 ${fmtNum(nextGold)}`;
    const money = `<span class="money"><img src="${bHudIconUrl('gold_coin')}" alt="" draggable="false"><span>${fmtNum(gold)} G</span></span>`;
    const jobSummary = `<div class="card job-summary">
        <div class="row spread"><b>단계별 성장</b><span class="small">${['기본', '1차 전직', '2차 전직'][stage]} 미리보기</span></div>
        <div class="job-power"><span>전투력 ${fmtNum(combatPower(s))}</span><b>→ ${fmtNum(combatPower(after))}</b></div>
        <div class="job-deltas">${deltas}</div>
        <div class="row spread job-funds"><span>${fundsLeft}</span><b>보유 ${money}</b></div>
      </div>`;
    const body = `<div class="job-picker">${jobPicker}</div>
      <div class="jobs-content">
        <div class="class-grid jobs-v2">${cards}</div>
        ${jobSummary}
      </div>`;
    const switchBtn = `<button type="button" class="btn${!isCurrent ? ' primary' : ''}" id="classSwitchBtn" ${isCurrent ? 'disabled' : ''}>직업 변경</button>`;
    const advLabel = isCurrent
      ? (nextStage === 2 ? '2차 전직' : nextStage === 1 ? '1차 전직' : '전직 완료')
      : (stage === 2 ? '2차 전직' : '1차 전직');
    const advBtn = `<button type="button" class="btn primary" id="classAdvBtn" ${isCurrent && ready ? '' : 'disabled'}>${advLabel}</button>`;
    return { body, foot: switchBtn + advBtn };
  }
  bindHeroJobs(): void {
    document.querySelectorAll('[data-pick-class]').forEach(b => {
      (b as HTMLButtonElement).onclick = () => {
        this.classPreview = (b as HTMLElement).dataset.pickClass as ClassId;
        this.heroJobStage = null; this.showHeroPanel();
      };
    });
    document.querySelectorAll('[data-job-stage]').forEach(b => {
      (b as HTMLButtonElement).onclick = () => {
        this.heroJobStage = Number((b as HTMLElement).dataset.jobStage); this.showHeroPanel();
      };
    });
    const switchBtn = document.getElementById('classSwitchBtn') as HTMLButtonElement | null;
    if (switchBtn && !switchBtn.disabled) switchBtn.onclick = () => {
      const selId = this.classPreview ?? this.save.classId;
      const plan = this.switchPlan(selId);
      const cur = this.stats();
      this.showModal('직업 전환 확인', `<p><b>${this.classDef().name} · ${this.className()}</b> → <b>${CLASSES[selId].name} · ${this.stageNameOf(selId)}</b><br>
        전투력 ${combatPower(cur).toLocaleString()} → ${combatPower(plan.after).toLocaleString()} · 공격 ${cur.atk}→${plan.after.atk} · 방어 ${cur.def}→${plan.after.def} · 체력 ${cur.maxHp}→${plan.after.maxHp}<br>
        장착 액티브: ${plan.actives.map(k => k.name).join(', ') || '기본 공격만'}<br>
        장착 패시브: ${plan.passives.map(k => k.name).join(', ') || '없음'}<br>
        SP 소비: <b>${plan.spCost}개</b>${plan.autoLearn ? ` (${plan.autoLearn.name} 자동 학습)` : ''} · 골드 소비 없음<br>
        HP/MP는 비율 유지 · 장비·전직·스킬 투자 이력 유지 · 프리셋 유지</p>
        <div class="row"><button class="bigBtn" id="confirmYes">전환 확정</button><button class="bigBtn" id="confirmNo">취소</button></div>`, 'dialog');
      document.getElementById('confirmYes')!.onclick = (e) => { (e.target as HTMLButtonElement).disabled = true; this.switchClass(selId); };
      document.getElementById('confirmNo')!.onclick = () => this.showHeroPanel();
    };
    const advBtn = document.getElementById('classAdvBtn') as HTMLButtonElement | null;
    if (advBtn && !advBtn.disabled) advBtn.onclick = () => {
      const selId = this.save.classId;
      const second = !!this.save.advanced[selId];
      const gold = second ? SECOND_ADVANCE_GOLD : ADVANCE_GOLD;
      const cur = this.stats();
      const after = this.statsFor(selId, true, second, this.save.equippedPassive);
      const advSkill = SKILLS.filter(k => k.classId === selId)[3];
      this.showModal('전직 확인', `<p><b>${this.className()}</b> → <b>${second ? CLASSES[selId].secondName : CLASSES[selId].advancedName}</b><br>
        전투력 ${combatPower(cur).toLocaleString()} → ${combatPower(after).toLocaleString()} · 공격 ${cur.atk}→${after.atk} · 방어 ${cur.def}→${after.def} · 체력 ${cur.maxHp}→${after.maxHp} · 속도 ${cur.spd}→${after.spd}<br>
        ${second ? '신규 스킬 없음 · 능력치 강화' : `해금 스킬: ${advSkill.name} (스킬 탭에서 SP로 학습)`}<br>
        골드 <b>${gold.toLocaleString()}</b> 소비 (잔여 ${(this.save.gold - gold).toLocaleString()}) · HP/MP 전회복</p>
        <div class="row"><button class="bigBtn" id="confirmYes">전직 확정</button><button class="bigBtn" id="confirmNo">취소</button></div>`, 'dialog');
      document.getElementById('confirmYes')!.onclick = (e) => {
        (e.target as HTMLButtonElement).disabled = true;
        if (second) this.secondAdvance(); else this.advanceClass();
      };
      document.getElementById('confirmNo')!.onclick = () => this.showHeroPanel();
    };
  }
  // ③ 스킬 — 승인 skill-modal: 통합 트리(30노드: 액티브 8·패시브 17·각성 5) + skill-info + foot [초기화][강화] + 헤더 SP 교환.
  // (2027-01-02 21-5: [추천 스킬 빌드] 진입 제거 — foot 2버튼.)
  heroSkillsHtml(pts: { available: number; total: number }): { body: string; foot: string } {
    const actives = SKILLS.filter(k => k.classId === this.save.classId);
    const passives = PASSIVES.filter(k => k.classId === this.save.classId);
    type Node = { id: string; name: string; kind: 'active' | 'passive' | 'awaken';
      index: number; lv: number; max: number; locked: boolean; desc: string; meta: string; prereqText: string; prereqs: {kind:'active'|'passive';id:string;name:string;lv:number}[]; effect: (lv: number) => string };
    const prereqMissing = (kind: 'active' | 'passive', index: number) =>
      skillTreePrereqs(kind, index).some(pre => {
        const def = pre.kind === 'active' ? actives[pre.index] : passives[pre.index];
        return def && (this.save.skillLevels[def.id] ?? 0) < 1;
      });
    const prereqText = (kind: 'active' | 'passive', index: number) =>
      skillTreePrereqs(kind, index).map(pre => {
        const def = pre.kind === 'active' ? actives[pre.index] : passives[pre.index];
        return def ? `${def.name} Lv.1 (현재 ${this.save.skillLevels[def.id] ?? 0})` : '';
      }).filter(Boolean).join(' · ');
    const prereqList = (kind: 'active' | 'passive', index: number) =>
      skillTreePrereqs(kind, index).map(pre => {
        const def = pre.kind === 'active' ? actives[pre.index] : passives[pre.index];
        return def ? { kind: pre.kind, id: def.id, name: def.name, lv: this.save.skillLevels[def.id] ?? 0 } : null;
      }).filter((x): x is {kind:'active'|'passive';id:string;name:string;lv:number} => !!x);
    const activeEffect = (i: number) => (lv: number) => {
      if (lv <= 0) return '미습득';
      const k = actives[i]; const scale = 1 + 0.18 * (lv - 1);
      if (k.heal) return `체력 ${Math.round(k.heal * scale * 100)}% 회복`;
      if (k.shield) return `보호막 ${Math.round(k.shield * scale * 100)}%`;
      const aw = i === 3 ? (this.save.advanced2[this.save.classId] ? 1.6
        : this.save.advanced[this.save.classId] ? 1.3 : 1) : 1;
      return `${k.aoe ? '광역' : '단일'} ×${(k.mult * scale * aw).toFixed(2)}`;
    };
    const passiveEffect = (i: number) => (lv: number) => {
      if (lv <= 0) return '미습득';
      const d = passives[i]; const parts: string[] = [];
      if (d.atkPct) parts.push(`공격 +${Math.round(d.atkPct * lv * 100)}%`);
      if (d.hpPct) parts.push(`체력 +${Math.round(d.hpPct * lv * 100)}%`);
      if (d.defPct) parts.push(`방어 +${Math.round(d.defPct * lv * 100)}%`);
      if (d.critAdd) parts.push(`치명타 +${Math.round(d.critAdd * lv * 100)}%`);
      if (d.spdAdd) parts.push(`속도 +${d.spdAdd * lv}`);
      return parts.join(' · ');
    };
    const nodes: Node[] = [
      ...actives.map((k, i): Node => ({ id: k.id, name: k.name, kind: 'active', index: i,
          lv: this.save.skillLevels[k.id] ?? 0, max: MAX_SKILL_LEVEL,
          locked: prereqMissing('active', i) || (i === 3 && !this.save.advanced[this.save.classId]),
          desc: k.desc, meta: `액티브 · MP ${k.mp} · 쿨 ${k.cooldown}초`, prereqText: [prereqText('active', i), i === 3 && !this.save.advanced[this.save.classId] ? '1차 전직 필요' : ''].filter(Boolean).join(' · '), prereqs: prereqList('active', i), effect: activeEffect(i) })),
      ...passives.map((k, i): Node => ({ id: k.id, name: k.name, kind: 'passive', index: i,
          lv: this.save.skillLevels[k.id] ?? 0, max: MAX_SKILL_LEVEL,
          locked: prereqMissing('passive', i), desc: k.desc, meta: '패시브 · 상시 적용', prereqText: prereqText('passive', i), prereqs: prereqList('passive', i), effect: passiveEffect(i) })),
      ...AWAKEN_NODES.map((n, i): Node => ({ id: n.id, name: n.name, kind: 'awaken', index: i,
          lv: Math.min(n.maxRank, this.save.skillLevels[n.id] ?? 0), max: n.maxRank,
          locked: this.save.level < n.unlockLevel, desc: '별빛 각성 노드', meta: `각성 · Lv.${n.unlockLevel}+ 해금`, prereqText: `캐릭터 Lv.${n.unlockLevel} 필요 (현재 Lv.${this.save.level})`, prereqs: [],
          effect: (lv: number) => lv <= 0 ? `Lv.${n.unlockLevel} 해금`
            : [n.hpPct ? `체력 +${Math.round(n.hpPct * lv * 100)}%` : '',
               n.atkPct ? `공격 +${(n.atkPct * lv * 100).toFixed(1)}%` : '',
               n.defPct ? `방어 +${Math.round(n.defPct * lv * 100)}%` : '',
               n.critAdd ? `치명타 +${Math.round(n.critAdd * lv * 100)}%p` : '']
              .filter(Boolean).join(' · ') })),
    ];
    if (!this.skillSel || !nodes.some(n => n.id === this.skillSel))
      this.skillSel = (nodes.find(n => !n.locked && n.lv < n.max) ?? nodes[0]).id;
    const sel = nodes.find(n => n.id === this.skillSel)!;
    // 승인 layoutTree(): 12 일반행(82px) + 2 각성행(94px) + 58.
    const canvasH = 12 * 82 + 2 * 94 + 58;
    const cells = nodes.map(n => {
      let row: number, col: number;
      if (n.kind === 'awaken') { row = n.index < 3 ? 12 : 13; col = [-1, 0, 1, -0.5, 0.5][n.index]; }
      else { const c = skillTreeCell(n.kind, n.index); row = c.row; col = c.col; }
      return { id: n.id, lv: n.lv, row, col, prereqIds: n.prereqs.map(p => p.id) };
    });
    this.heroTreeNodes = cells;
    const nodeHtml = nodes.map(n =>
      `<button type="button" class="node ${n.kind}${n.lv >= n.max ? ' maxed' : ''}${n.locked && n.lv < 1 ? ' locked' : ''}${sel.id === n.id ? ' selected' : ''}" data-skill-node="${n.id}" data-kind="${n.kind}" aria-label="${n.name} ${n.lv}/${n.max}" aria-pressed="${sel.id === n.id}">
        <span class="nodebox">${this.heroNodeArt(n)}<span class="rank">${n.lv}/${n.max}</span>${n.lv >= n.max ? '<span class="maxRibbon">MAX</span>' : ''}</span>
        <span class="node-name">${n.name}</span></button>`).join('');
    const awn = sel.kind === 'awaken' ? AWAKEN_NODES[sel.index] : null;
    const spCost = awn ? awn.spPerRank : 1;
    const meta = `SP ${spCost} · ${sel.kind === 'active' ? `액티브 · MP ${actives[sel.index].mp}` : sel.kind === 'passive' ? '패시브' : '각성'}`;
    const effNow = sel.lv > 0 ? sel.effect(sel.lv) : '미습득';
    const effNext = sel.effect(sel.lv + 1);
    const desc = `${sel.desc} · ${effNow}${sel.lv < sel.max ? ` → ${effNext}` : ' (최대)'}`;
    const prereqBtn = sel.kind === 'awaken'
      ? '<button type="button" class="prereq-link" id="prereqTrigger" aria-label="해금 조건 보기">해금 조건 ›</button>'
      : sel.prereqs.length
        ? `<button type="button" class="prereq-link" id="prereqTrigger" aria-label="선행 조건 ${sel.prereqs.length}개 보기">선행 ${sel.prereqs.length} ›</button>`
        : '<span class="prereq-none">선행 없음</span>';
    this.heroSelInfo = {
      name: sel.name, kind: sel.kind,
      prereqs: sel.prereqs.map(p => ({ id: p.id, name: p.name, lv: p.lv })),
      unlockLevel: awn ? awn.unlockLevel : undefined,
    };
    const body = `<div class="tree-body" id="tree-body"><div class="tree-canvas" id="tree-canvas" style="min-height:${canvasH}px">${nodeHtml}</div></div>
      <div class="skill-info" aria-label="선택한 스킬 정보">
        <div class="skill-info-copy">
          <div class="skill-info-name"><b>${sel.name}</b><span class="skill-meta">${meta}</span></div>
          <div class="skill-info-desc">${desc}</div>
        </div>
        ${prereqBtn}
      </div>`;
    const cost = awn ? awn.spPerRank : 1;
    const ctaOff = (sel.locked && sel.lv < 1) || sel.lv >= sel.max || pts.available < cost;
    const ctaText = sel.lv >= sel.max ? '최대 레벨이에요'
      : sel.locked && sel.lv < 1 ? (awn ? `Lv.${awn.unlockLevel} 해금` : '선행 스킬 필요')
      : pts.available < cost ? 'SP가 부족해요' : '강화';
    const foot = `<button type="button" class="btn" id="skillReset">초기화</button><button type="button" class="btn primary" data-invest="${sel.id}" ${ctaOff ? 'disabled' : ''}>${ctaText}</button>`;
    return { body, foot };
  }
  // 승인 nodeArt: 468b2222 preview.js atMap(10종)은 승인 스킬 아틀라스(동일 SHA 이미지) 좌표,
  // 나머지는 승인 nodeArt(n,i) 그대로 스킬 트리 30노드 순서 i 의 skill/((i%25)+1).webp.
  // (아틀라스 10종 외 노드는 승인도 id 가 아니라 트리 배열 위치로 아이콘을 고른다.)
  heroNodeArt(n: { kind: string; index: number; id: string; name: string }): string {
    const pos = DESIGN_ATLAS[n.id];
    if (pos) return `<span class="nodeart" style="background-image:url(${skillAtlas});background-position:${pos[0]}% ${pos[1]}%;background-size:500% 200%" role="img" aria-label="${n.name} 아이콘"></span>`;
    const gi = n.kind === 'active' ? n.index : n.kind === 'passive' ? 8 + n.index : 25 + n.index;
    return `<img class="nodeart" src="${SKILL_ICON_DATA[(gi % 25) + 1] ?? ''}" alt="">`;
  }
  bindHeroSkills(): void {
    document.querySelectorAll('[data-skill-node]').forEach(b => {
      (b as HTMLButtonElement).onclick = () => {
        this.skillSel = (b as HTMLElement).dataset.skillNode!;
        this.showHeroPanel();
      };
    });
    const skillReset = document.getElementById('skillReset');
    if (skillReset) skillReset.onclick = () => this.resetSkills();
    const prereqTrigger = document.getElementById('prereqTrigger');
    if (prereqTrigger) prereqTrigger.onclick = () => this.showPrereqPopup();
    document.querySelectorAll('[data-invest]').forEach(b => {
      (b as HTMLButtonElement).onclick = () => {
        const btn = b as HTMLButtonElement;
        if (btn.dataset.armed !== '1') {
          btn.dataset.armed = '1'; btn.textContent = '정말 투자?';
          setTimeout(() => { if (btn.isConnected) this.showHeroPanel(); }, 3000);
          return;
        }
        const id = btn.dataset.invest!;
        const awn = AWAKEN_NODES.find(n => n.id === id);
        if (awn) {
          const rank = this.save.skillLevels[awn.id] ?? 0;
          if (this.save.level < awn.unlockLevel || rank >= awn.maxRank) return;
          if (this.skillPoints().available < awn.spPerRank) { this.toast('SP가 부족하다'); return; }
          this.save.skillLevels[awn.id] = rank + 1;
          const st = this.stats(); this.save.hp = Math.min(st.maxHp, this.save.hp);
          audio.playSfx('level_up'); this.persist(); this.refreshHud(); this.showHeroPanel();
          this.toast(`${awn.name} ${rank + 1}랭크!`);
        } else this.investSkill(id);
      };
    });
    this.layoutHeroSkillTree();
  }
  // 승인 mockup 의 syncScrollRails(): 가로 분할(jobs-content)에서 실제로 스크롤될 때만
  // 승인 레일 여백(--sr-scroll-side 4px)만큼 좌우 안쪽 여백을 둔다(스크롤 없으면 0).
  syncHeroJobsRail(): void {
    const jc = document.querySelector<HTMLElement>('.jobs-content');
    if (!jc) return;
    const live = jc.scrollHeight > jc.clientHeight + 1;
    const split = window.matchMedia('(orientation:landscape)').matches;
    jc.classList.toggle('rail-split', live && split);
  }
  // 승인 layoutTree(): nodes left/top px(x = w/2 + col·min(w·.32,(w-80)/2)) + span.edge 선행 연결선.
  layoutHeroSkillTree(): void {
    const c = document.getElementById('tree-canvas');
    const bodyEl = document.getElementById('tree-body');
    if (!c || !bodyEl) return;
    const w = c.clientWidth;
    const canvasH = 12 * 82 + 2 * 94 + 58;
    c.style.minHeight = `${canvasH}px`;
    const coords = new Map<string, [number, number]>();
    for (const n of this.heroTreeNodes) {
      const x = w / 2 + n.col * Math.min(w * .32, (w - 80) / 2);
      const y = n.row < 12 ? canvasH - 18 - (n.row + 1) * 82 : (13 - n.row) * 94 + 22;
      coords.set(n.id, [x, y]);
      const el = c.querySelector<HTMLElement>(`[data-skill-node="${n.id}"]`);
      if (el) { el.style.left = `${x}px`; el.style.top = `${y}px`; }
    }
    c.querySelectorAll('.edge').forEach(e => e.remove());
    for (const n of this.heroTreeNodes) {
      for (const pid of n.prereqIds) {
        const a = coords.get(pid), b = coords.get(n.id);
        if (!a || !b) continue;
        const x1 = a[0], y1 = a[1], x2 = b[0], y2 = b[1] + 48;
        const dx = x2 - x1, dy = y2 - y1;
        const e = document.createElement('span');
        e.className = `edge${n.lv ? '' : ' locked-edge'}`;
        e.dataset.edge = `${pid}>${n.id}`;
        e.style.cssText = `left:${x1}px;top:${y1}px;width:${Math.hypot(dx, dy)}px;transform:rotate(${Math.atan2(dy, dx)}rad)`;
        c.prepend(e);
      }
    }
    const selEl = c.querySelector<HTMLElement>('.node.selected');
    if (selEl) {
      const top = selEl.offsetTop, bottom = top + selEl.offsetHeight;
      if (top < bodyEl.scrollTop + 4 || bottom > bodyEl.scrollTop + bodyEl.clientHeight - 4)
        bodyEl.scrollTop = Math.max(0, top - (bodyEl.clientHeight - selEl.offsetHeight) / 2);
    } else bodyEl.scrollTop = bodyEl.scrollHeight;
  }
  heroSheetOpen(html: string): void {
    const sheet = $('itemSheet');
    sheet.innerHTML = html;
    sheet.style.bottom = '';
    sheet.classList.add('open');
    this.bagPopup = null;
    sheet.onclick = (e) => { if (e.target === sheet) this.hideItemSheet(); };
  }
  // 승인 선행 조건 팝업: 선행 스킬별 현재 Lv·충족 여부 + 탭하면 해당 노드로 이동(기존 동작 유지).
  showPrereqPopup(): void {
    const info = this.heroSelInfo;
    if (!info) return;
    const rows = info.kind === 'awaken'
      ? `<div class="card row spread prereq-item static"><b>캐릭터 Lv.${info.unlockLevel ?? 100} 필요</b><span class="small">현재 Lv.${this.save.level}${this.save.level >= (info.unlockLevel ?? 100) ? ' · ✓ 충족' : ' · 미충족'}</span></div>`
      : info.prereqs.length
        ? info.prereqs.map(p => `<button type="button" class="card row spread prereq-item" data-prereq-id="${p.id}"><b>${p.name}</b><span class="small">${p.lv >= 1 ? '✓ 충족' : '미충족 · 필요 Lv.1'} · 현재 Lv.${p.lv} ›</span></button>`).join('')
        : '<div class="card small">선행 조건 없음</div>';
    this.heroSheetOpen(`<section class="pop prereq-pop" role="dialog" aria-modal="true" aria-label="${info.kind === 'awaken' ? '해금 조건' : '선행 조건'}">
      <div class="mhead"><h2>${info.kind === 'awaken' ? '해금 조건' : '선행 조건'}</h2><button type="button" class="close" id="prereqClose" aria-label="닫기"><span>×</span></button></div>
      <div class="pop-body">${rows}</div>
      <div class="foot"><button type="button" class="btn primary" id="prereqCloseFoot">닫기</button></div></section>`);
    $('prereqClose').onclick = () => this.hideItemSheet();
    $('prereqCloseFoot').onclick = () => this.hideItemSheet();
    document.querySelectorAll('[data-prereq-id]').forEach(b => {
      (b as HTMLButtonElement).onclick = () => {
        this.skillSel = (b as HTMLElement).dataset.prereqId ?? null;
        this.hideItemSheet(); this.showHeroPanel();
      };
    });
  }
  // 승인 skill-sp(SP N 교환 ›) 확인 팝업 — 교환 로직은 기존 SP 교환과 동일(1 SP → 룬 정수 +300).
  showSpExchangePopup(): void {
    const pts = this.skillPoints();
    this.heroSheetOpen(`<section class="pop sp-pop" role="dialog" aria-modal="true" aria-label="SP 교환">
      <div class="mhead"><h2>SP 교환</h2><button type="button" class="close" id="spExClose" aria-label="닫기"><span>×</span></button></div>
      <div class="pop-body">
        <div class="card">
          <div class="row spread"><b>보유 SP</b><b>${pts.available}</b></div>
          <div class="row spread"><span>교환 1회</span><b>1 SP → 룬 정수 +300</b></div>
          <div class="small">교환 후 SP ${Math.max(0, pts.available - 1)} · 룬 정수 ${fmtNum(this.save.essence + 300)}</div>
        </div>
      </div>
      <div class="foot"><button type="button" class="btn" id="spExNo">취소</button><button type="button" class="btn primary" id="spExYes" ${pts.available > 0 ? '' : 'disabled'}>교환</button></div></section>`);
    $('spExClose').onclick = () => this.hideItemSheet();
    $('spExNo').onclick = () => this.hideItemSheet();
    const yes = document.getElementById('spExYes') as HTMLButtonElement | null;
    if (yes && !yes.disabled) yes.onclick = () => {
      if (this.skillPoints().available <= 0) { this.toast('교환할 SP가 없다'); return; }
      this.save.spExchanged = (this.save.spExchanged ?? 0) + 1;
      this.save.essence += 300;
      audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.hideItemSheet(); this.showHeroPanel();
      this.toast('SP 1 → 룬 정수 +300');
    };
  }
  bestItemForSlot(slot: SlotId): ItemInst | null {
    const candidates = this.save.items.filter(i => ITEMS[i.defId].slot === slot);
    if (!candidates.length) return null;
    return candidates.reduce((a, b) => {
      const sa = this.instStats(a), sb = this.instStats(b);
      const pa = potentialScore(sa.atk, sa.def, sa.hp, a.plus, ITEMS[a.defId].grade);
      const pb = potentialScore(sb.atk, sb.def, sb.hp, b.plus, ITEMS[b.defId].grade);
      return pb > pa ? b : a;
    });
  }
  autoEquipBest(): void {
    const changes: Array<{ slot: SlotId; from: ItemInst | null; to: ItemInst }> = [];
    for (const slot of Object.keys(SLOT_NAMES) as SlotId[]) {
      const best = this.bestItemForSlot(slot);
      if (best && this.save.equipped[slot] !== best.uid) {
        changes.push({ slot, from: this.itemByUid(this.save.equipped[slot]), to: best });
      }
    }
    if (!changes.length) { this.toast('이미 최상의 장비다'); return; }
    const nameOf = (inst: ItemInst | null) => inst ? `${ITEMS[inst.defId].name}${inst.plus ? ` +${inst.plus}` : ''}` : '비어 있음';
    const rows = changes.map(c =>
      `<div class="itemRow"><span><b>${SLOT_NAMES[c.slot]}</b><br>${nameOf(c.from)} → <b>${nameOf(c.to)}</b></span></div>`).join('');
    this.showModal('자동 장착 미리보기',
      `<p class="rewardNotes">최대 강화 시 잠재 점수가 가장 높은 장비로 ${changes.length}개 교체한다.</p>${rows}
       <div class="row"><button class="bigBtn" id="autoEquipYes">교체 적용</button>
       <button class="bigBtn" id="autoEquipNo">취소</button></div>`, 'dialog');
    document.getElementById('autoEquipYes')!.onclick = () => {
      for (const c of changes) this.save.equipped[c.slot] = c.to.uid;
      audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.showBagPanel();
      this.toast(`자동 장착 완료 (${changes.length}개 교체)`);
    };
    document.getElementById('autoEquipNo')!.onclick = () => this.showBagPanel();
  }
  enhanceItem(uid: string): void {
    const inst = this.itemByUid(uid); if (!inst) return;
    if (inst.plus >= maxEnhancePlus(ITEMS[inst.defId].grade)) { this.toast('최대 강화 단계다'); return; }
    const cost = enhanceCost(inst.plus, ITEMS[inst.defId].tier ?? 0);
    if (this.save.gold < cost.gold || this.save.essence < cost.essence) {
      this.toast(`강화 비용 부족 (골드 ${cost.gold}, 정수 ${cost.essence})`); return;
    }
    this.save.gold -= cost.gold; this.save.essence -= cost.essence; inst.plus++;
    audio.playSfx('equip_enhance'); this.persist(); this.refreshHud(); this.selectedItemUid = uid; this.showBagPanel(); this.showItemDetail(uid);
    this.toast(`${ITEMS[inst.defId].name} +${inst.plus} 강화 성공!`);
  }
  refineItem(uid: string): void {
    const inst = this.itemByUid(uid); if (!inst) return;
    const tier = ITEMS[inst.defId].tier ?? 0;
    if (tier < 4) { this.toast('초월 장비(T4 이상)만 재련할 수 있다'); return; }
    const cost = refineCost(tier);
    if (this.save.gold < cost.gold || this.save.essence < cost.essence) {
      this.toast(`재련 비용 부족 (골드 ${cost.gold.toLocaleString()} · 정수 ${cost.essence})`); return;
    }
    this.save.gold -= cost.gold; this.save.essence -= cost.essence;
    inst.opts = rollItemOptions(tier, this.rng);
    inst.refineCount = (inst.refineCount ?? 0) + 1;
    audio.playSfx('equip_enhance'); this.persist(); this.refreshHud(); this.showBagPanel(); this.showItemDetail(uid);
    this.toast('옵션 재련 완료!');
  }
  // G1 popup: confirm overlay above the item popup (z 55 > popup 45)
  bagConfirm(title: string, rowsHtml: string, onYes: () => void, opts?: { danger?: boolean; yesLabel?: string }): void {
    document.getElementById('bagConfirm')?.remove();
    const el = document.createElement('div');
    el.id = 'bagConfirm'; el.className = `bagConfirm${opts?.danger ? ' danger' : ''}`;
    el.innerHTML = `<div class="box${opts?.danger ? ' danger' : ''}" role="dialog" aria-modal="true" aria-label="${title}">
      <h2>${title}</h2><div class="rows">${rowsHtml}</div>
      <div class="btns"><button id="bagConfirmNo">취소</button><button class="${opts?.danger ? 'danger' : 'gold'}" id="bagConfirmYes">${opts?.yesLabel ?? '적용'}</button></div></div>`;
    document.body.appendChild(el);
    el.onclick = (e) => { if (e.target === el) el.remove(); };
    document.getElementById('bagConfirmNo')!.onclick = () => { el.remove(); this.toast('취소했습니다'); };
    document.getElementById('bagConfirmYes')!.onclick = () => { el.remove(); onYes(); };
  }
  closeBagPopup(): void {
    this.selectedItemUid = null;
    this.hideItemSheet();
    document.querySelectorAll('.bag-cell.selected').forEach(c => c.classList.remove('selected'));
  }
  decomposeItem(uid: string): void {
    const inst = this.itemByUid(uid); if (!inst) return;
    if (Object.values(this.save.equipped).includes(uid)) { this.toast('장착 중인 장비는 분해 불가'); return; }
    const yieldEssence = decomposeYield(ITEMS[inst.defId].grade, inst.plus);
    const fee = dismantleGoldCost(inst);
    const it = ITEMS[inst.defId];
    this.bagConfirm('장비 분해 확인',
      `<div>${it.name}${inst.plus ? ` +${inst.plus}` : ''} (${it.grade})를 분해합니다.</div><div>룬 정수 +${yieldEssence.toLocaleString()}</div><div>분해 수수료 골드 -${fee.toLocaleString()} (보유 ${this.save.gold.toLocaleString()}G)</div><div>분해한 장비는 되돌릴 수 없습니다.</div>`,
      () => {
        // 판매·분해 경합/중복 클릭 대비: 콜백에서 UID·보유·미장착·수수료를 다시 확인한다.
        const cur = this.itemByUid(uid);
        if (!cur || Object.values(this.save.equipped).includes(uid)) return;
        const curFee = dismantleGoldCost(cur);
        if (this.save.gold < curFee) { this.toast(`분해 수수료 골드 ${curFee.toLocaleString()} 필요`); return; }
        this.save.items = this.save.items.filter(i => i.uid !== uid);
        if (this.selectedItemUid === uid) this.selectedItemUid = null;
        this.save.gold -= curFee;
        this.save.essence += yieldEssence;
        audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.hideItemSheet(); this.showBagPanel();
        this.toast(`분해 완료! 룬 정수 +${yieldEssence}${curFee > 0 ? ` · 골드 -${curFee.toLocaleString()}` : ''}`);
      });
  }
  // 15번: 장비 단일 판매(무수수료, 골드 획득, 룬 정수 무변경).
  // 일반·희귀 +0 은 즉시 판매, 영웅 이상 또는 +1 이상은 확인창(신화 이상/+5 이상은 danger 강조).
  sellItem(uid: string): void {
    const inst = this.itemByUid(uid); if (!inst) return;
    if (Object.values(this.save.equipped).includes(uid)) { this.toast('장착 중인 장비는 판매 불가'); return; }
    const it = ITEMS[inst.defId];
    this.selectedItemUid = uid;
    const doSell = () => {
      // 콜백 내 UID + 보유 + 미장착 재확인(중복 클릭·판매↔분해 경합 차단).
      const cur = this.itemByUid(uid);
      if (!cur) return;
      if (Object.values(this.save.equipped).includes(uid)) { this.toast('장착 중인 장비는 판매 불가'); return; }
      const curDef = ITEMS[cur.defId];
      const price = salePrice(cur.defId, cur.plus);
      this.save.items = this.save.items.filter(i => i.uid !== uid);
      if (this.selectedItemUid === uid) this.selectedItemUid = null;
      this.save.gold += price;
      audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.hideItemSheet(); this.showBagPanel();
      this.toast(`판매 완료! ${curDef.name}${cur.plus ? ` +${cur.plus}` : ''} · 골드 +${price.toLocaleString()}`);
    };
    if (!sellNeedsConfirm(it.grade, inst.plus)) { doSell(); return; }
    const price = salePrice(inst.defId, inst.plus);
    this.bagConfirm('장비 판매 확인',
      `<div>${it.name}${inst.plus ? ` +${inst.plus}` : ''} (${it.grade})를 판매합니다.</div><div>판매가: ${price.toLocaleString()}G</div><div>룬 정수 변동 없음</div><div>판매한 장비는 되돌릴 수 없습니다.</div>`,
      doSell, { danger: sellConfirmDanger(it.grade, inst.plus), yesLabel: '판매' });
  }
  equipItem(uid: string): void {
    const inst = this.itemByUid(uid); if (!inst) return;
    this.save.equipped[ITEMS[inst.defId].slot] = inst.uid;
    audio.playSfx('item_pickup'); this.persist(); this.refreshHud(); this.selectedItemUid = uid; this.showBagPanel(); this.showItemDetail(uid);
    this.toast(`${ITEMS[inst.defId].name} 장착!`);
    // SC-003 → SC-004: equipping the tutorial weapon queues the final cutscene
    // (it starts once the bag modal closes, never overlapping it).
    if (this.save.tutorialStage === 'sc003_equip' && this.save.tutorialWeaponUid === uid) {
      this.save.tutorialStage = stageAfterEquip('sc003_equip');
      this.persist();
      this.cutsceneQueue.enqueue('sc004');
      this.tutorialGateUntil = Date.now() + 120;
    }
  }
  // 승인 468b2222 팝업(.pop + mhead + pop-body + foot)으로 상세 표시. 내용은 기존 G1·V2 상세 정보 유지.
  showItemDetail(uid: string): void {
    const inst = this.itemByUid(uid); if (!inst) { this.hideItemSheet(); return; }
    this.selectedItemUid = uid;
    document.querySelectorAll('.bag-cell').forEach(c =>
      c.classList.toggle('selected', (c as HTMLElement).dataset.item === uid));
    const it = ITEMS[inst.defId];
    const st = this.instStats(inst);
    const equipped = this.save.equipped[it.slot] === inst.uid;
    const cur = this.itemByUid(this.save.equipped[it.slot]);
    const curSt = cur ? this.instStats(cur) : { atk: 0, def: 0, hp: 0 };
    const score = Math.round(itemScore(st.atk, st.def, st.hp));
    const curScore = cur ? Math.round(itemScore(curSt.atk, curSt.def, curSt.hp)) : 0;
    const pot = Math.round(potentialScore(st.atk, st.def, st.hp, inst.plus, it.grade));
    const curPot = cur ? Math.round(potentialScore(curSt.atk, curSt.def, curSt.hp, cur.plus, ITEMS[cur.defId].grade)) : 0;
    const cost = enhanceCost(inst.plus, it.tier ?? 0);
    const yieldEssence = decomposeYield(it.grade, inst.plus);
    const sellPrice = salePrice(inst.defId, inst.plus);
    const maxed = inst.plus >= maxEnhancePlus(it.grade);
    const lack = this.save.gold < cost.gold || this.save.essence < cost.essence;
    const fmt = (n: number) => n.toLocaleString();
    const dif = (v: number) => equipped ? '—' : `${v > 0 ? '+' : ''}${fmt(v)}`;
    const cls = (v: number) => v > 0 ? 'pos' : v < 0 ? 'neg' : 'neu';
    const row = (lab: string, val: number, d: number) =>
      `<span class="lab">${lab}</span><span class="val">${fmt(val)}</span><span class="dif ${cls(d)}">${dif(d)}</span>`;
    const setCount = it.setId ? (this.setCounts()[it.setId] ?? 0) : 0;
    const optText = inst.opts && Object.keys(inst.opts).length
      ? `부가 옵션: ${Object.entries(inst.opts).map(([k, v]) =>
          `${({ atkPct: '공격%', hpPct: '체력%', defPct: '방어%', crit: '치명타%', spd: '속도', bossDmg: '보스피해%', pen: '방어관통%' } as Record<string, string>)[k] ?? k} +${v}`).join(' · ')}${inst.refineCount ? ` · 재련 ${inst.refineCount}회` : ''}`
      : '부가 옵션 없음';
    const setText = it.setId
      ? `${SETS[it.setId].name} ${setCount}/6<br>2세트: ${SETS[it.setId].two} · 4세트: ${SETS[it.setId].four}`
      : '세트 없음';
    const frame = GRADE_B_FRAME[it.grade] ?? 'slate';
    const icon = ITEM_B_ICON[inst.defId];
    const iconCls = inst.defId === 'staff1' ? ' class="bAssetIcon--staff"' : inst.defId === 'bow1' ? ' class="bAssetIcon--bow"' : '';
    const art = icon
      ? `<img${iconCls} data-b-icon="${icon}" src="${bBagIconUrl(icon)}" alt="" draggable="false">`
      : `<span class="bAssetSvg">${this.itemIconSvg(it.slot, it.id)}</span>`;
    const tile = `<span class="slot" style="--frame:url('${bBagFrameUrl(frame)}')">${art}${inst.plus ? `<span class="slotbadge">+${inst.plus}</span>` : ''}</span>`;
    const gradeTag = it.grade === '일반' ? '' : ' blue';
    const sheet = $('itemSheet');
    sheet.innerHTML = `
    <section class="pop item-pop" role="dialog" aria-modal="true" aria-label="${it.name} 상세">
      <div class="mhead"><h2>${it.name}${inst.plus ? ` +${inst.plus}` : ''}</h2>
        <button type="button" class="close" id="itemSheetClose" aria-label="상세 닫기"><span>×</span></button></div>
      <div class="pop-body">
        <div class="row item-head">
          <div class="item-tile">${tile}<span>${it.name}</span></div>
          <div class="grow"><h3>${it.name}${inst.plus ? ` <em>+${inst.plus}</em>` : ''}</h3>
            <div class="small">${SLOT_NAMES[it.slot]}${it.setId ? ` · ${SETS[it.setId].name}` : ''}</div>
            <span class="tag${gradeTag}">${it.grade}</span>
          </div>
        </div>
        <div class="card row spread item-compare"><span>전투력 비교</span><b>${equipped ? '✓ 현재 장착 중' : cur ? `${ITEMS[cur.defId].name}${cur.plus ? ` +${cur.plus}` : ''} 대비` : '비교 장착품 없음'}</b></div>
        <div class="pstats">
          ${row('공격력', st.atk, st.atk - curSt.atk)}
          ${row('방어력', st.def, st.def - curSt.def)}
          ${row('HP', st.hp, st.hp - curSt.hp)}
          <span class="sep"></span>
          ${row('전투력', score, score - curScore)}
          ${row('잠재(강화 제외)', pot, pot - curPot)}
          <span class="lab">판매가</span><span class="val" style="grid-column:2/4">${fmt(sellPrice)}G</span>
          <span class="lab">강화 비용</span><span class="val" style="grid-column:2/4">${maxed ? '최대 강화' : `${fmt(cost.gold)}G · 정수 ${fmt(cost.essence)}`}</span>
        </div>
        <div class="pnote">${optText} · <b>${setText}</b></div>
        ${this.inBattle ? '<div class="battleNotice">전투 중 — 장비 변경은 즉시 전투 수치에 반영된다.</div>' : ''}
        ${(it.tier ?? 0) >= 4 ? `<button type="button" class="btn refineBtn" id="detailRefine">옵션 재련 (골드 ${refineCost(it.tier!).gold.toLocaleString()}·정수 ${refineCost(it.tier!).essence})</button>` : ''}
      </div>
      <div class="foot">
        <button type="button" class="btn" id="detailEnhance" ${maxed || lack ? 'disabled' : ''}>${maxed ? '최대 강화' : lack ? '강화 · 부족' : '강화'}</button>
        <button type="button" class="btn primary" id="detailEquip" ${equipped ? 'disabled' : ''}>${equipped ? '장착 중' : '장착'}</button>
        <button type="button" class="btn" id="detailSell" ${equipped ? 'disabled' : ''}>${equipped ? '판매 불가' : '판매'}</button>
        <button type="button" class="btn" id="detailDecompose" ${equipped ? 'disabled' : ''}>${equipped ? '분해 불가' : `분해 (+${yieldEssence})`}</button>
      </div>
    </section>`;
    sheet.classList.add('open');
    this.bagPopup = 'item';
    this.fitItemSheetToBagRow();
    sheet.onclick = (e) => { if (e.target === sheet) this.closeBagPopup(); };
    $('itemSheetClose').onclick = () => this.closeBagPopup();
    const eq = document.getElementById('detailEquip'); if (eq) eq.onclick = () => this.equipItem(uid);
    const en = document.getElementById('detailEnhance'); if (en) en.onclick = () => this.enhanceItem(uid);
    const se = document.getElementById('detailSell'); if (se) se.onclick = () => this.sellItem(uid);
    const de = document.getElementById('detailDecompose'); if (de) de.onclick = () => this.decomposeItem(uid);
    const rf = document.getElementById('detailRefine'); if (rf) rf.onclick = () => this.refineItem(uid);
  }
  // 2-A: 세트 자세히 = 승인 468b2222 .pop.set-pop 팝업
  showSetPopup(): void {
    const counts = this.setCounts();
    const entries = Object.entries(counts).filter(([id]) => !!SETS[id]).sort((a, b) => b[1] - a[1]);
    const active = entries.filter(([, n]) => n >= 2).length;
    const cards = entries.map(([id, n]) => `
      <div class="card set-card">
        <div class="set-heading"><b>${SETS[id].name}</b><span class="set-count">${n}개 장착</span></div>
        <div class="set-effect ${n >= 2 ? 'on' : ''}"><b>2세트</b><span>${SETS[id].two}</span><small>${n >= 2 ? '적용' : '미적용'}</small></div>
        <div class="set-effect ${n >= 4 ? 'on' : ''}"><b>4세트</b><span>${SETS[id].four}</span><small>${n >= 4 ? '적용' : '미적용'}</small></div>
      </div>`).join('');
    const sheet = $('itemSheet');
    sheet.innerHTML = `
    <section class="pop set-pop" role="dialog" aria-modal="true" aria-label="세트 자세히">
      <div class="mhead"><h2>세트 자세히</h2><button type="button" class="close" id="setPopClose" aria-label="닫기"><span>×</span></button></div>
      <div class="pop-body">
        <div class="set-summary row spread"><b>장착 세트 ${entries.length}종</b><span class="tag${active ? ' green' : ''}">효과 적용 ${active}종</span></div>
        <div class="set-list" aria-label="장착 세트별 효과">${cards || '<div class="card small">현재 장착 중인 세트가 없습니다.</div>'}</div>
      </div>
      <div class="foot"><button type="button" class="btn primary" id="setPopCloseFoot">닫기</button></div>
    </section>`;
    sheet.classList.add('open');
    this.bagPopup = 'set';
    this.fitItemSheetToBagRow();
    sheet.onclick = (e) => { if (e.target === sheet) this.closeBagPopup(); };
    $('setPopClose').onclick = () => this.closeBagPopup();
    $('setPopCloseFoot').onclick = () => this.closeBagPopup();
  }
  // 3-A: 잉여 일괄 분해 = 승인 468b2222 .pop.bulk-pop 팝업 (전체 화면 덮음 + 중복 실행 가드)
  bulkSurplus(): { surplus: ItemInst[]; fee: number; gain: number } {
    const equippedUids = new Set(Object.values(this.save.equipped));
    const surplus = this.save.items.filter(i => !equippedUids.has(i.uid) && i.plus === 0);
    // ① 단건 분해와 같은 헬퍼(dismantleGoldCost)로 수수료를 합산한다.
    const fee = surplus.reduce((a, i) => a + dismantleGoldCost(i), 0);
    const gain = surplus.reduce((a, i) => a + decomposeYield(ITEMS[i.defId].grade, i.plus), 0);
    return { surplus, fee, gain };
  }
  showBulkPopup(): void {
    const { surplus, fee, gain } = this.bulkSurplus();
    if (!surplus.length) { this.toast('분해할 잉여 장비(+0, 미장착)가 없다'); return; }
    const shortGold = this.save.gold < fee;
    const groups = new Map<string, number>();
    for (const i of surplus) groups.set(i.defId, (groups.get(i.defId) ?? 0) + 1);
    const list = [...groups.entries()].map(([defId, count]) => {
      const it = ITEMS[defId];
      const frame = GRADE_B_FRAME[it.grade] ?? 'slate';
      const icon = ITEM_B_ICON[defId];
      return `<div class="bulk-item" data-count="${count}"><span class="bulk-icon" style="background-image:url('${bBagFrameUrl(frame)}')">${icon ? `<img class="${defId === 'staff1' ? 'bAssetIcon--staff' : defId === 'bow1' ? 'bAssetIcon--bow' : ''}" data-b-icon="${icon}" src="${bBagIconUrl(icon)}" alt="" draggable="false">` : ''}</span><span class="bulk-name">${it.name}</span><b>×${count.toLocaleString()}</b></div>`;
    }).join('');
    const sheet = $('itemSheet');
    sheet.innerHTML = `
    <section class="pop bulk-pop" role="dialog" aria-modal="true" aria-label="잉여 일괄 분해">
      <div class="mhead"><h2>잉여 일괄 분해</h2><button type="button" class="close" id="bulkClose" aria-label="닫기"><span>×</span></button></div>
      <div class="pop-body">
        <div class="bulk-summary">
          <div class="row spread"><b>분해 대상 <small class="bulk-note">+0 · 미장착</small></b><strong>${surplus.length.toLocaleString()}개 <small>· ${groups.size}종</small></strong></div>
          <div class="row spread bulk-fee"><span>수수료 골드</span><b>-${fee.toLocaleString()}</b></div>
          <div class="row spread bulk-fee"><span>룬 정수</span><b>+${gain.toLocaleString()}</b></div>
          ${shortGold ? '<div class="row spread bulk-short">골드가 부족합니다</div>' : ''}
        </div>
        <div class="bulk-list" aria-label="분해 대상별 수량">${list}</div>
      </div>
      <div class="foot"><button type="button" class="btn" id="bulkNo">취소</button><button type="button" class="btn primary" id="bulkYes" ${shortGold ? 'disabled' : ''}>분해 확인</button></div>
    </section>`;
    sheet.classList.add('open');
    this.bagPopup = 'bulk';
    sheet.style.bottom = '0px';
    let applied = false;
    sheet.onclick = (e) => { if (e.target === sheet && !applied) this.closeBagPopup(); };
    $('bulkClose').onclick = () => { if (!applied) this.closeBagPopup(); };
    $('bulkNo').onclick = () => { if (!applied) this.closeBagPopup(); };
    const yes = $('bulkYes') as HTMLButtonElement;
    yes.onclick = () => {
      if (applied) return;
      const cur = this.bulkSurplus();
      if (!cur.surplus.length) { applied = true; this.closeBagPopup(); return; }
      if (this.save.gold < cur.fee) { this.toast(`분해 수수료 골드 ${cur.fee.toLocaleString()} 필요`); return; }
      applied = true;
      const ids = new Set(cur.surplus.map(i => i.uid));
      this.save.gold -= cur.fee; this.save.essence += cur.gain;
      this.save.items = this.save.items.filter(i => !ids.has(i.uid));
      if (this.selectedItemUid && ids.has(this.selectedItemUid)) this.selectedItemUid = null;
      audio.playSfx('item_pickup'); this.persist(); this.refreshHud();
      this.closeBagPopup();
      this.showBagPanel();
      this.toast(`잉여 ${cur.surplus.length}개 분해 · 정수 +${cur.gain} · 수수료 골드 -${cur.fee.toLocaleString()}`);
    };
  }
  // Stage 3 (ROADMAP 03): 가방 = 승인 468b2222 bag-modal DOM/CSS
  // (공통 mhead + chip + .bag-filter.bagChips2 + .bag-grid>.bag-cell>.slot + .foot 3버튼).
  // 기존 G1·V2 기능(필터·정렬·선택 상세·자동 장착·잉여 일괄 분해·세트 자세히·물약) 유지.
  showBagPanel(resetScroll = false): void {
    this.setNavActive('bag');
    const prevWrap = document.getElementById('bagGridWrap');
    if (prevWrap && !resetScroll) this.bagScroll = prevWrap.scrollTop;
    if (resetScroll) this.bagScroll = 0;
    const counts = this.setCounts();
    const setEntries = Object.entries(counts);
    const activeSets = setEntries.filter(([, n]) => n >= 2);
    const setSummary = activeSets.length
      ? activeSets.map(([id, n]) => `${SETS[id].name} ${n}개 보너스 적용 중`).join(' · ')
      : '활성 세트 없음 (같은 세트 2개부터 보너스)';
    const items = this.save.items.filter(inst => this.bagFilter === 'all' || ITEMS[inst.defId].slot === this.bagFilter)
      .sort((a, b) => {
        const gradeRank: Record<string, number> = { '일반': 0, '희귀': 1, '영웅': 2, '전설': 3, '신화': 4, '초월': 5 };
        if (this.bagSort === 'grade') return (gradeRank[ITEMS[b.defId].grade] ?? 0) - (gradeRank[ITEMS[a.defId].grade] ?? 0) || b.plus - a.plus;
        if (this.bagSort === 'plus') return b.plus - a.plus;
        if (this.bagSort === 'name') return ITEMS[a.defId].name.localeCompare(ITEMS[b.defId].name, 'ko');
        const sa = this.instStats(a), sb = this.instStats(b);
        return itemScore(sb.atk, sb.def, sb.hp) - itemScore(sa.atk, sa.def, sa.hp);
      });
    const potionList = (this.bagFilter === 'all' || this.bagFilter === 'consumable')
      ? CONSUMABLES.filter((c, i) => this.save.level >= c.unlockLevel || this.potionCount(c.id) > 0
          || i === CONSUMABLES.findIndex(x => this.save.level < x.unlockLevel && this.potionCount(x.id) <= 0))
      : [];
    const potionCells = potionList.map(c => {
          const locked = this.save.level < c.unlockLevel;
          const count = this.potionCount(c.id);
          return `<button type="button" class="bag-cell potionCell${locked ? ' isLocked' : ''}" data-potion-cell="${c.id}"
            aria-label="${c.name} ${count}개 보유${locked ? `, Lv.${c.unlockLevel} 해금` : ', 눌러서 사용·구매'}">
            <span class="slot" style="--frame:url('${bBagFrameUrl(this.potionFrame(c.id))}')"><img src="${bPotionIconUrl(c.id)}" alt="" draggable="false"><span class="slotbadge">${locked ? `Lv.${c.unlockLevel}` : `×${count}`}</span></span>
            <span>${c.name}</span>
          </button>`;
        }).join('');
    const cells = items.map(inst => {
      const it = ITEMS[inst.defId];
      const st = this.instStats(inst);
      const equipped = this.save.equipped[it.slot] === inst.uid;
      const cur = this.itemByUid(this.save.equipped[it.slot]);
      const curSt = cur ? this.instStats(cur) : { atk: 0, def: 0, hp: 0 };
      const delta = Math.round(potentialScore(st.atk, st.def, st.hp, inst.plus, it.grade)
        - (cur ? potentialScore(curSt.atk, curSt.def, curSt.hp, cur.plus, ITEMS[cur.defId].grade) : 0));
      const frame = GRADE_B_FRAME[it.grade] ?? 'slate';
      const icon = ITEM_B_ICON[inst.defId];
      const iconCls = inst.defId === 'staff1' ? ' class="bAssetIcon--staff"' : inst.defId === 'bow1' ? ' class="bAssetIcon--bow"' : '';
      const art = icon
        ? `<img${iconCls} data-b-icon="${icon}" src="${bBagIconUrl(icon)}" alt="" draggable="false">`
        : `<span class="bAssetSvg">${this.itemIconSvg(it.slot, it.id)}</span>`;
      const upBetter = !equipped && delta > 0;
      // 승인 tile(): 장착 ✓ = .check(금), 텍스트 배지(+N/↑) = .slotbadge. 강화 수치(+N)가 있으면
      // 슬롯badge 는 +N, "더 좋음 ↑"은 왼쪽 원형 배지(check up)로 유지한다.
      const checkHtml = equipped ? '<span class="check">✓</span>' : (upBetter && inst.plus ? '<span class="check up">↑</span>' : '');
      const badge = inst.plus ? `+${inst.plus}` : (upBetter ? '↑' : '');
      return `<button type="button" class="bag-cell${equipped ? ' isEquipped' : ''}${this.selectedItemUid === inst.uid ? ' selected' : ''}"
        data-item="${inst.uid}" aria-label="${it.name}${inst.plus ? ` +${inst.plus}` : ''} ${it.grade} ${SLOT_NAMES[it.slot]}${equipped ? ' 장착 중' : delta > 0 ? ` 장착품보다 잠재 점수 ${delta} 높음` : ''}">
        <span class="slot" style="--frame:url('${bBagFrameUrl(frame)}')">${art}${checkHtml}${badge ? `<span class="slotbadge">${badge}</span>` : ''}</span>
        <span>${it.name}</span>
      </button>`;
    }).join('');
    const emptyMsg = (!items.length && !potionList.length) ? '<p class="emptyBag">해당 종류의 장비가 없다.<br>몬스터를 처치하면 장비를 얻을 수 있다.</p>' : '';
    const filters: Array<[string, string]> = [['all', '전체'],
      ...(Object.keys(SLOT_NAMES) as SlotId[]).map(slot => [slot, SLOT_NAMES[slot]] as [string, string]),
      ['consumable', '물약']];
    const curFilter = filters.find(([id]) => id === this.bagFilter) ?? filters[0];
    const sorts: Array<[string, string]> = [['score', '전투력순'], ['grade', '등급순'], ['plus', '강화순'], ['name', '이름순']];
    const curSort = sorts.find(([id]) => id === this.bagSort) ?? sorts[0];
    const filterIcon = (id: string) => id === 'consumable'
      ? `<img src="${bPotionIconUrl('hpPotion')}" alt="" draggable="false">`
      : `<img src="${bHudIconUrl(FILTER_B_ICON[id])}" alt="" draggable="false">`;
    const fmenu = this.bagFilterOpen
      ? `<div class="fmenu" id="bagFilterMenu" role="listbox" aria-label="분류">${filters.map(([id, label]) =>
          `<button type="button" data-bag-filter="${id}" role="option" aria-selected="${this.bagFilter === id}" class="${this.bagFilter === id ? 'sel' : ''}">${filterIcon(id)}${label}${this.bagFilter === id ? '<span class="chk">✓</span>' : ''}</button>`).join('')}</div>`
      : '';
    const totalPotions = CONSUMABLES.reduce((a, c) => a + this.potionCount(c.id), 0);
    this.showModal('가방', `
      ${this.battleNoticeHtml()}
      <div class="bag-filter bagChips2">
        <button type="button" class="btn filter bagChip2" id="bagFilterBtn" aria-haspopup="listbox" aria-expanded="${this.bagFilterOpen}" aria-label="분류 선택, 현재 ${curFilter[1]}">${filterIcon(curFilter[0])}<span>${curFilter[1]}</span><span class="caret">▾</span></button>
        <button type="button" class="btn bagChip2" id="bagSortBtn" aria-label="정렬 변경, 현재 ${curSort[1]}"><span>${curSort[1]}</span><span class="caret">⇅</span></button>
        ${fmenu}
      </div>
      <div class="bag-grid" id="bagGridWrap" aria-label="아이템 목록 스크롤 영역">${potionCells}${cells}${emptyMsg}</div>`);
    const modal = $('modal');
    modal.classList.add('bag-modal');
    const headChip = document.getElementById('modalHeadChip');
    if (headChip) { headChip.textContent = `장비 ${this.save.items.length} · 물약 ${totalPotions}`; headChip.hidden = false; }
    const foot = document.getElementById('modalFoot');
    if (foot) {
      foot.innerHTML = `
        <button type="button" class="btn primary" id="autoEquipBtn" aria-label="자동 장착 (잠재 점수 기준)">자동 장착</button>
        <button type="button" class="btn" id="autoDecomposeBtn">잉여 일괄 분해</button>
        <button type="button" class="btn" id="setToggle" aria-label="세트 ${setSummary}">세트 자세히</button>`;
      foot.hidden = false;
    }
    const wrap = document.getElementById('bagGridWrap');
    if (wrap) wrap.scrollTop = this.bagScroll;
    // SC-003: pulse the tutorial weapon cell so the player finds it at a glance.
    if (this.save.tutorialStage === 'sc003_equip' && this.save.tutorialWeaponUid) {
      const cell = document.querySelector(`.bag-cell[data-item="${this.save.tutorialWeaponUid}"]`);
      if (cell) cell.classList.add('ko-item-target');
    }
    const bulkOpen = () => this.bagPopup === 'bulk';
    document.querySelectorAll('[data-potion-cell]').forEach(b => {
      (b as HTMLButtonElement).onclick = () => { if (bulkOpen()) return; this.showPotionDetail((b as HTMLElement).dataset.potionCell!); };
    });
    document.querySelectorAll('[data-item]').forEach(b => {
      (b as HTMLButtonElement).onclick = () => { if (bulkOpen()) return; this.showItemDetail((b as HTMLElement).dataset.item!); };
    });
    $('bagFilterBtn').onclick = (e) => { if (bulkOpen()) return; e.stopPropagation(); this.bagFilterOpen = !this.bagFilterOpen; this.showBagPanel(); };
    document.querySelectorAll('[data-bag-filter]').forEach(b => {
      (b as HTMLButtonElement).onclick = () => {
        if (bulkOpen()) return;
        this.bagFilter = (b as HTMLElement).dataset.bagFilter!;
        this.bagFilterOpen = false; this.hideItemSheet(); this.selectedItemUid = null;
        this.showBagPanel(true);
      };
    });
    $('bagSortBtn').onclick = () => {
      if (bulkOpen()) return;
      const i = sorts.findIndex(([id]) => id === this.bagSort);
      this.bagSort = sorts[(i + 1) % sorts.length][0];
      this.bagFilterOpen = false;
      this.showBagPanel(true);
    };
    $('autoEquipBtn').onclick = () => { if (bulkOpen()) return; this.closeBagPopup(); this.autoEquipBest(); };
    $('autoDecomposeBtn').onclick = () => { if (bulkOpen()) return; this.closeBagPopup(); this.showBulkPopup(); };
    $('setToggle').onclick = () => { if (bulkOpen()) return; this.closeBagPopup(); this.showSetPopup(); };
  }
  showPartyPanel(): void {
    this.setNavActive('party');
    this.hideItemSheet();
    const deployedCount = COMPANIONS.filter(c => this.save.companions[c.id].recruited && this.save.companions[c.id].deployed).length;
    const sprites: Record<string, string> = { ria: compRia, kai: compKai, somi: compSomi };
    const ordered = [...COMPANIONS].sort((a, b) => a.unlockLevel - b.unlockLevel);
    const heroPortrait = this.heroPortraitUrl();
    const coin = bHudIconUrl('gold_coin');
    const money = (n: number) => `<span class="money"><img src="${coin}" alt="" draggable="false"><span>${n.toLocaleString()}</span></span>`;
    const person = (src: string, name: string, locked: boolean, off: boolean) =>
      `<div class="party-person${locked ? ' locked' : ''}${off && !locked ? ' on-bench' : ''}"><div class="party-art"><img src="${src}" alt="${locked ? '잠긴 동료' : name}" draggable="false"></div><span class="tag blue">${name}</span></div>`;
    const line = `<div class="party-line" aria-label="파티 4자리">${person(heroPortrait, '토미', false, false)}${ordered.map(def => {
      const st = this.save.companions[def.id];
      const unlocked = companionUnlocked(this.save.level, def.unlockLevel, st.recruited);
      return person(sprites[def.id], unlocked ? def.name : `Lv.${def.unlockLevel}`, !unlocked, !(st.recruited && st.deployed));
    }).join('')}</div>`;
    const aiModes: Array<[string, string]> = [['balanced', '균형'], ['attack', '공격'], ['support', '지원']];
    const actions = `<div class="party-actions"><b>파티 ${1 + deployedCount}/4</b>${aiModes.map(([id, n]) =>
      `<button type="button" class="btn${this.save.companionMode === id ? ' navy' : ''}" data-aimode="${id}" aria-pressed="${this.save.companionMode === id}">${n}</button>`).join('')}</div>`;
    const cards = ordered.map(def => {
      const st = this.save.companions[def.id];
      const unlocked = companionUnlocked(this.save.level, def.unlockLevel, st.recruited);
      const locked = !unlocked;
      const cs = companionStats(this.save.level, def.hpMult, def.atkMult, def.defMult, def.spd, st.plus ?? 0);
      const hp = Math.min(st.hp, cs.maxHp);
      const cost = companionEnhanceCost(st.plus);
      const state = locked ? '잠김' : !st.recruited ? '영입 가능' : st.deployed ? '파티 중' : '대기 중';
      const title = locked ? '???' : def.name;
      const tagCls = st.recruited && st.deployed ? 'green' : locked ? '' : 'blue';
      const info = st.recruited
        ? `<div class="companion-stats"><span>HP <b>${Math.ceil(hp).toLocaleString()}/${cs.maxHp.toLocaleString()}</b></span><span>공 <b>${cs.atk.toLocaleString()}</b></span><span>방 <b>${cs.def.toLocaleString()}</b></span></div>`
        : `<div class="companion-req">${locked ? `Lv.${def.unlockLevel} · ${this.companionReqHint(def.id)}` : `영입 비용 ${money(def.cost)}`}</div>`;
      const controls = locked
        ? `<button type="button" class="btn" data-pdetail="${def.id}" aria-label="${title} ${def.roleName} 해금 조건 보기">해금 조건 ›</button>`
        : !st.recruited
          ? `<button type="button" class="btn primary" data-precruit="${def.id}" aria-label="${def.name} 영입 ${def.cost.toLocaleString()} 골드" ${this.save.gold < def.cost ? 'disabled' : ''}>영입 ${money(def.cost)}</button>`
          : `<button type="button" class="btn" data-deploy="${def.id}" aria-label="${def.name} ${st.deployed ? '배치 해제' : '파티 배치'}">${st.deployed ? '배치 해제' : '파티 배치'}</button>`
            + `<button type="button" class="btn primary" data-penhance="${def.id}" aria-label="${def.name} 강화 ${cost.toLocaleString()} 골드${this.save.gold < cost ? ' · 골드 부족, 예상 능력치 보기' : ''}"><span>강화</span>${money(cost)}</button>`;
      return `<article class="card party-companion${locked ? ' is-locked' : ''}" data-companion="${def.id}" aria-label="${title} ${def.roleName} ${state}"><button type="button" class="companion-portrait" data-pdetail="${def.id}" aria-label="${title} ${def.roleName} ${locked ? '해금 조건' : '상세 정보'}"><img${locked ? ' class="locked-art"' : ''} alt="${locked ? '잠긴 동료' : def.name}" src="${sprites[def.id]}" draggable="false"></button><div class="companion-info"><div class="companion-title"><b>${title}</b><span>${def.roleName}${st.recruited ? ` +${st.plus ?? 0}` : ''}</span><span class="tag${tagCls ? ' ' + tagCls : ''}">${state}</span></div>${info}</div><div class="companion-controls">${controls}</div></article>`;
    }).join('');
    this.showModal('동료 · 파티', `${line}${actions}<div class="companion-list" aria-label="동료 3명 관리">${cards}</div>`);
    $('modal').classList.add('party-modal');
    this.detachFooter();
    this.syncMenuScrollRails();
    const modalEl = $('modal');
    modalEl.querySelectorAll<HTMLButtonElement>('[data-aimode]').forEach(b => {
      b.onclick = () => { if (this.battleLocked('AI 모드')) return; this.save.companionMode = b.dataset.aimode!; this.persist(); this.showPartyPanel(); };
    });
    modalEl.querySelectorAll<HTMLButtonElement>('[data-pdetail]').forEach(b => { b.onclick = () => this.showPartyDetailPopup(b.dataset.pdetail!); });
    modalEl.querySelectorAll<HTMLButtonElement>('[data-penhance]').forEach(b => { b.onclick = () => this.showPartyEnhancePopup(b.dataset.penhance!); });
    modalEl.querySelectorAll<HTMLButtonElement>('[data-precruit]').forEach(b => { b.onclick = () => this.showPartyRecruitPopup(b.dataset.precruit!); });
    modalEl.querySelectorAll<HTMLButtonElement>('[data-deploy]').forEach(b => {
      b.onclick = () => {
        if (this.battleLocked('파티 배치')) return;
        const id = b.dataset.deploy!;
        const st = this.save.companions[id];
        if (!st.deployed && deployedCount >= 3) { this.toast('파티는 최대 4인이다'); return; }
        st.deployed = !st.deployed;
        this.persist(); this.refreshFollowers(); this.showPartyPanel();
      };
    });
  }
  // 승인 시안의 동료 카드 짧은 해금 문구(전체 게임 해금 조건은 상세 팝업 def.unlockHint 에 그대로 표시).
  companionReqHint(id: string): string { return ({ ria: '재회', somi: '처음부터 합류', kai: '설원에서 구조' } as Record<string, string>)[id] ?? ''; }
  companionSprite(id: string): string { return ({ ria: compRia, kai: compKai, somi: compSomi } as Record<string, string>)[id] ?? compRia; }
  showMenuPop(overlayHtml: string, popup: 'party-detail' | 'party-enhance' | 'party-recruit' | 'play-help'): HTMLElement {
    const sheet = $('itemSheet');
    sheet.innerHTML = overlayHtml;
    sheet.classList.add('open', 'menu-pop');
    this.bagPopup = popup;
    const ov = sheet.querySelector('.pop-overlay') as HTMLElement | null;
    if (ov) ov.onclick = (e) => { if (e.target === ov) this.closeBagPopup(); };
    sheet.querySelectorAll<HTMLButtonElement>('[data-pop-close]').forEach(b => { b.onclick = () => this.closeBagPopup(); });
    this.syncDialogueLayer();
    this.reanchorToast();
    return sheet;
  }
  showPartyDetailPopup(id: string): void {
    const def = COMPANIONS.find(c => c.id === id); if (!def) return;
    const st = this.save.companions[id];
    const locked = !companionUnlocked(this.save.level, def.unlockLevel, st.recruited);
    const sprite = this.companionSprite(id);
    const title = locked ? '동료 해금 조건' : `${def.name} · ${def.roleName}`;
    let body = '';
    if (locked) {
      body = `<div class="card"><div class="row"><img class="pop-icon locked-art" alt="잠긴 동료" src="${sprite}" draggable="false"><div><b>??? · ${def.roleName}</b><div class="small">Lv.${def.unlockLevel} 해금 · 현재 Lv.${this.save.level}</div></div></div><p class="small">${def.unlockHint}</p></div>`;
    } else if (st.recruited) {
      const cs = companionStats(this.save.level, def.hpMult, def.atkMult, def.defMult, def.spd, st.plus ?? 0);
      const hp = Math.min(st.hp, cs.maxHp);
      const cost = companionEnhanceCost(st.plus);
      body = `<div class="card"><div class="row"><img class="pop-icon" alt="${def.name}" src="${sprite}" draggable="false"><div><b>${def.name} · ${def.roleName}</b><div class="small">${def.desc}</div></div></div><p class="small">HP ${Math.ceil(hp).toLocaleString()}/${cs.maxHp.toLocaleString()} · 공격 ${cs.atk.toLocaleString()} · 방어 ${cs.def.toLocaleString()} · 강화 비용 ${cost.toLocaleString()} G</p></div>`;
    } else {
      body = `<div class="card"><div class="row"><img class="pop-icon" alt="${def.name}" src="${sprite}" draggable="false"><div><b>${def.name} · ${def.roleName}</b><div class="small">${def.desc}</div></div></div><p class="small">영입 비용 ${def.cost.toLocaleString()} G</p></div>`;
    }
    const overlay = `<div class="pop-overlay" role="dialog" aria-modal="true" aria-label="${title}"><section class="pop"><div class="mhead"><h2>${title}</h2><button type="button" class="close" data-pop-close aria-label="닫기"><span>×</span></button></div><div class="pop-body">${body}</div><div class="foot"><button type="button" class="btn primary" data-pop-close>닫기</button></div></section></div>`;
    this.showMenuPop(overlay, 'party-detail');
  }
  showPartyEnhancePopup(id: string): void {
    const def = COMPANIONS.find(c => c.id === id); if (!def) return;
    const st = this.save.companions[id]; if (!st.recruited) return;
    const plus = st.plus ?? 0;
    const cost = companionEnhanceCost(plus);
    const gold = this.save.gold;
    const coin = bHudIconUrl('gold_coin');
    const money = (n: number) => `<span class="money"><img src="${coin}" alt="" draggable="false"><span>${n.toLocaleString()}</span></span>`;
    const cs = companionStats(this.save.level, def.hpMult, def.atkMult, def.defMult, def.spd, plus);
    const nx = companionStats(this.save.level, def.hpMult, def.atkMult, def.defMult, def.spd, plus + 1);
    const rows: Array<[string, number, number]> = [['최대 HP', cs.maxHp, nx.maxHp], ['공격', cs.atk, nx.atk], ['방어', cs.def, nx.def]];
    const title = `${def.name} 강화`;
    const body = `<div class="card companion-upgrade-card"><div class="row spread"><b>강화 단계</b><b>+${plus} → +${plus + 1}</b></div><div class="companion-upgrade-stats"><div class="upgrade-label">능력치</div><div class="upgrade-label">현재</div><div class="upgrade-label">강화 후</div><div class="upgrade-label">증가</div>${rows.map(([n, a, b]) => `<span>${n}</span><b>${a.toLocaleString()}</b><b>${b.toLocaleString()}</b><b class="upgrade-gain">+${(b - a).toLocaleString()}</b>`).join('')}</div><div class="small">강화 시 체력 전부 회복 · 속도/치명타 변경 없음</div><div class="row spread"><span>강화 비용</span><b>${money(cost)}</b></div><div class="row spread"><span>보유 골드</span><b>${money(gold)}</b></div>${gold < cost ? `<div class="upgrade-shortfall">골드 ${(cost - gold).toLocaleString()} 부족</div>` : `<div class="small">강화 후 보유 골드 ${(gold - cost).toLocaleString()}</div>`}</div><p class="small">강화 확인 시 골드가 차감되고 체력이 가득 회복된다.</p>`;
    const overlay = `<div class="pop-overlay" role="dialog" aria-modal="true" aria-label="${title}"><section class="pop"><div class="mhead"><h2>${title}</h2><button type="button" class="close" data-pop-close aria-label="닫기"><span>×</span></button></div><div class="pop-body">${body}</div><div class="foot"><button type="button" class="btn" data-pop-close>취소</button><button type="button" class="btn primary" id="partyEnhOk" ${gold < cost ? 'disabled' : ''}>강화 확인</button></div></section></div>`;
    this.showMenuPop(overlay, 'party-enhance');
    const ok = document.getElementById('partyEnhOk') as HTMLButtonElement | null;
    if (ok) ok.onclick = () => {
      if (this.battleLocked('동료 강화')) return;
      const cur = this.save.companions[id];
      const c = companionEnhanceCost(cur.plus ?? 0);
      if (this.save.gold < c) { this.toast(`골드 ${c} 필요`); return; }
      this.save.gold -= c; cur.plus = (cur.plus ?? 0) + 1;
      cur.hp = companionStats(this.save.level, def.hpMult, def.atkMult, def.defMult, def.spd, cur.plus).maxHp;
      audio.playSfx('equip_enhance'); this.persist();
      this.hideItemSheet();
      this.showPartyPanel();
      this.toast(`${def.name} +${cur.plus} 강화!`);
    };
  }
  showPartyRecruitPopup(id: string): void {
    const def = COMPANIONS.find(c => c.id === id); if (!def) return;
    const st = this.save.companions[id]; if (st.recruited) return;
    const gold = this.save.gold;
    const coin = bHudIconUrl('gold_coin');
    const title = `${def.name} 영입`;
    const m = (n: number) => `<span class="money"><img src="${coin}" alt="" draggable="false"><span>${n.toLocaleString()}</span></span>`;
    const body = `<div class="card"><b>${def.name} · ${def.roleName}</b><div class="row spread"><span>영입 비용</span><b>${m(def.cost)}</b></div><div class="small">보유 골드 ${gold.toLocaleString()}</div></div><p class="small">영입 확인 시 골드가 차감되고 파티에 합류한다.</p>`;
    const overlay = `<div class="pop-overlay" role="dialog" aria-modal="true" aria-label="${title}"><section class="pop"><div class="mhead"><h2>${title}</h2><button type="button" class="close" data-pop-close aria-label="닫기"><span>×</span></button></div><div class="pop-body">${body}</div><div class="foot"><button type="button" class="btn" data-pop-close>취소</button><button type="button" class="btn primary" id="partyRecruitOk" ${gold < def.cost ? 'disabled' : ''}>영입 확인</button></div></section></div>`;
    this.showMenuPop(overlay, 'party-recruit');
    const ok = document.getElementById('partyRecruitOk') as HTMLButtonElement | null;
    if (ok) ok.onclick = () => {
      if (this.battleLocked('동료 영입')) return;
      if (!companionUnlocked(this.save.level, def.unlockLevel, this.save.companions[def.id].recruited)) { this.toast(`Lv.${def.unlockLevel} 해금 · ${def.unlockHint}`); return; }
      if (def.id === 'ria' && this.save.quest === 'talk') { this.toast('먼저 리아와 이야기하자'); return; }
      if (this.save.gold < def.cost) { this.toast(`골드 ${def.cost} 필요`); return; }
      this.save.gold -= def.cost;
      const s = this.save.companions[def.id];
      s.recruited = true; s.deployed = true;
      s.hp = companionStats(this.save.level, def.hpMult, def.atkMult, def.defMult, def.spd, s.plus ?? 0).maxHp;
      audio.playSfx('level_up'); this.persist(); this.refreshHud(); this.refreshFollowers();
      this.hideItemSheet();
      this.showPartyPanel();
      this.toast(`${def.name} 영입! 파티에 합류했다`);
    };
  }
  // ---------- Phase 5: online (account / friends / party / shared world / co-op) ----------
  characterSnapshot(): CharacterSnapshot {
    return { ...this.save, saveVersion: this.save.v, x: Math.round(this.hero.x), y: Math.round(this.hero.y) } as unknown as CharacterSnapshot;
  }
  applyServerCharacter(c: CharacterSnapshot): void {
    if (this.battleLocked('서버 캐릭터 불러오기')) return;
    // Server is authoritative for progression; merge it over the local save.
    const merged = migrateSave({ ...this.save, ...(c as Partial<SaveState>) });
    this.save = merged;
    this.persist(); this.refreshHud(); this.refreshClassVisual(); this.refreshFollowers(); this.rebuildSkillButtons();
  }
  fallbackToLocal(): void {
    this.online.adapter = new LocalAdapter(new LocalAuthoritativeServer(browserStore()));
    this.online.account = null;
    this.toast('서버 연결 실패 — 로컬 모드로 전환했다');
    void this.online.send({ type: 'snapshot' }).then(r => {
      if (r.snapshot?.me) this.online.account = { accountId: r.snapshot.me.accountId,
        name: r.snapshot.me.name, friendCode: this.save.onlineFriendCode };
      if ($('modalTitle').textContent?.startsWith('온라인')) this.showOnlinePanel();
    });
  }
  async onlineAction(cmd: Parameters<OnlineClient['send']>[0], after?: (r: CommandResult) => void): Promise<void> {
    let r = await this.online.send(cmd);
    if (!r.ok && this.online.adapter.kind === 'websocket' && (r.error ?? '').includes('연결 실패')) {
      this.fallbackToLocal();
      r = await this.online.send(cmd); // retry once in local mode
    }
    if (!r.ok) { this.toast(r.error ?? '온라인 오류'); }
    else if (r.message) this.toast(r.message);
    if (r.ok && r.accountId) {
      this.save.onlineName = r.name ?? this.save.onlineName;
      this.save.onlineFriendCode = r.friendCode ?? this.save.onlineFriendCode;
      this.persist();
    }
    after?.(r);
    if ($('modalTitle').textContent?.startsWith('온라인')) this.showOnlinePanel();
  }
  showOnlinePanel(): void {
    const snap = this.online.snapshot;
    const me = snap?.me;
    const party = snap?.party;
    const esc = (t: string) => t.replace(/[<>&"]/g, '');
    const worldRows = (snap?.worldPlayers ?? []).map(w => `
      <div class="itemRow"><span><b>${esc(w.name)}</b> Lv.${w.level} ${w.isBot ? '(시뮬레이션)' : ''}<br>공유 월드에서 탐험 중</span>
      <span><button class="equipBtn" data-invite="${w.accountId}">파티 초대</button></span></div>`).join('')
      || '<p>공유 월드에 다른 플레이어가 없다.</p>';
    const friendRows = (snap?.friends ?? []).map(f => `
      <div class="itemRow"><span><b>${esc(f.name)}</b> Lv.${f.level} · ${f.friendCode}<br>${f.online ? '온라인' : '오프라인'}</span>
      <span><button class="equipBtn" data-invite="${f.accountId}">파티 초대</button></span></div>`).join('')
      || '<p>아직 친구가 없다. 친구 코드로 추가해 보자.</p>';
    const partyRows = party ? party.members.map(m => `
      <div class="itemRow"><span><b>${esc(m.name)}</b> Lv.${m.level}${m.accountId === party.leaderId ? ' · 파티장' : ''}${m.isBot ? ' (시뮬레이션)' : ''}</span></div>`).join('')
      : '<p>파티가 없다. 만들거나 초대 코드로 합류하자.</p>';
    this.showModal('온라인 · 협동', `
      ${this.battleNoticeHtml()}<p>연결: <b>${this.online.modeLabel}</b><br>
      ${me ? `계정 <b>${esc(me.name)}</b> · 친구 코드 <b>${esc(this.online.account?.friendCode || this.save.onlineFriendCode || '-')}</b> · 서버 캐릭터 버전 ${snap?.characterVersion ?? 0}`
           : '로그인하면 서버 저장·파티·협동 가능.'}</p>
      ${me ? '' : `
      <div class="row"><input id="onlineName" class="onlineInput" placeholder="이름 (2~12자)" value="${esc(this.save.onlineName)}" maxlength="12">
      <input id="onlinePass" class="onlineInput" type="password" placeholder="비밀번호 (가입/로그인)"></div>
      <div class="row">
        <button class="bigBtn" id="onlineRegister">가입</button>
        <button class="bigBtn" id="onlineLogin">로그인</button>
        <button class="bigBtn" id="onlineGuest">게스트로 시작</button>
      </div>`}
      ${me ? `
      <div class="row">
        <button class="bigBtn" id="onlineSave">서버에 저장</button>
        <button class="bigBtn" id="onlineLoad">서버에서 불러오기</button>
        <button class="bigBtn" id="onlineLogout">로그아웃</button>
      </div>
      <p style="margin-top:8px"><b>친구</b></p>
      <div class="row"><input id="friendCode" class="onlineInput" placeholder="친구 코드 (SR-12345)">
      <button class="bigBtn" id="addFriendBtn">친구 추가</button></div>
      ${friendRows}
      <p style="margin-top:8px"><b>파티</b>${party ? ` · 초대 코드 <b>${party.code}</b> · ${party.members.length}/4인` : ''}</p>
      ${partyRows}
      <div class="row">
        ${party ? '<button class="bigBtn" id="leavePartyBtn">파티 나가기</button>'
                : '<button class="bigBtn" id="createPartyBtn">파티 만들기</button>'}
        <input id="partyCode" class="onlineInput" placeholder="파티 코드 (PT-12345)">
        <button class="bigBtn" id="joinPartyBtn">코드로 합류</button>
      </div>
      <p style="margin-top:8px"><b>협동 던전</b> · 2인 이상 · 3웨이브${this.online.adapter.kind === 'local-sim' ? ' · 시뮬레이션(보상 미반영)' : ''}</p>
      <div class="row"><button class="bigBtn" id="coopBtn" ${party && party.members.length >= 2 ? '' : 'disabled'}>협동 던전 시작${party && party.members.length >= 2 ? '' : ' (파티 2인 이상 필요)'}</button></div>
      <p style="margin-top:8px"><b>공유 월드</b></p>
      ${worldRows}` : `
      <p style="margin-top:12px"><b>공유 월드</b> · 같은 월드를 탐험 중인 플레이어</p>
      ${worldRows}`}
      <p style="margin-top:8px"><b>실서버</b> · Supabase (Seoul)</p>
      <div class="row"><button class="bigBtn" id="supabaseBtn">Supabase 실서버로 연결</button></div>
      <p style="margin-top:12px">실서버 주소 (비우면 로컬 시뮬레이션)</p>
      <div class="row"><input id="serverUrl" class="onlineInput" placeholder="https://your-server.example.com" value="${esc(this.save.serverUrl)}">
      <button class="bigBtn" id="serverUrlBtn">적용 후 재시작</button></div>`);
    const val = (id: string) => ($(id) as HTMLInputElement | null)?.value.trim() ?? '';
    if (!me) {
      $('onlineRegister').onclick = () => void this.onlineAction({ type: 'register', name: val('onlineName'), password: val('onlinePass') });
      $('onlineLogin').onclick = () => void this.onlineAction({ type: 'login', name: val('onlineName'), password: val('onlinePass') },
        r => { if (r.ok && r.character) this.applyServerCharacter(r.character); });
      $('onlineGuest').onclick = () => void this.onlineAction({ type: 'guest', name: val('onlineName') || '토미' });
    } else {
      $('onlineSave').onclick = () => void this.onlineAction({ type: 'saveCharacter', character: this.characterSnapshot() });
      $('onlineLoad').onclick = () => void this.onlineAction({ type: 'loadCharacter' },
        r => { if (r.ok && r.character) { this.applyServerCharacter(r.character); this.toast('서버 캐릭터를 불러왔다'); } else if (r.ok) this.toast('서버에 저장된 캐릭터가 없다'); });
      $('onlineLogout').onclick = () => void this.onlineAction({ type: 'logout' });
      $('addFriendBtn').onclick = () => void this.onlineAction({ type: 'addFriend', friendCode: val('friendCode') });
      const createBtn = document.getElementById('createPartyBtn');
      if (createBtn) createBtn.onclick = () => void this.onlineAction({ type: 'createParty' });
      const leaveBtn = document.getElementById('leavePartyBtn');
      if (leaveBtn) leaveBtn.onclick = () => void this.onlineAction({ type: 'leaveParty' });
      $('joinPartyBtn').onclick = () => void this.onlineAction({ type: 'joinParty', code: val('partyCode') });
      $('coopBtn').onclick = () => void this.startCoopDungeon();
    }
    document.querySelectorAll('[data-invite]').forEach(b => {
      (b as HTMLButtonElement).onclick = () => {
        if (!this.online.snapshot?.me) { this.toast('먼저 로그인해 주세요'); return; }
        void this.onlineAction({ type: 'inviteToParty', accountId: (b as HTMLElement).dataset.invite! });
      };
    });
    $('supabaseBtn').onclick = () => {
      if (this.battleLocked('서버 전환')) return;
      this.save.serverUrl = SUPABASE_URL; this.persist();
      this.toast('Supabase 실서버 적용, 재시작한다');
      window.setTimeout(() => location.reload(), 500);
    };
    $('serverUrlBtn').onclick = () => {
      if (this.battleLocked('서버 전환')) return;
      this.save.serverUrl = val('serverUrl'); this.persist();
      this.toast(this.save.serverUrl ? '실서버 주소 적용, 재시작한다' : '로컬 시뮬레이션으로 재시작한다');
      window.setTimeout(() => location.reload(), 500);
    };
  }
  async startCoopDungeon(): Promise<void> {
    if (this.battleLocked('협동 던전')) return;
    // Upload first so the server resolves from its authoritative character.
    const up = await this.online.send({ type: 'saveCharacter', character: this.characterSnapshot() });
    if (!up.ok) { this.toast(up.error ?? '서버 저장 실패'); return; }
    const r = await this.online.send({ type: 'startCoopDungeon' });
    if (!r.ok || !r.coop) { this.toast(r.error ?? '협동 던전 시작 실패'); return; }
    const coop = r.coop;
    const isSim = this.online.adapter.kind === 'local-sim';
    if (!isSim) this.applyServerCharacter(coop.character); // QA-016: sim rewards never touch the real save
    const myReward = this.online.account ? coop.rewards[this.online.account.accountId] : undefined;
    const log = coop.events.slice(-14).map(e => `${e.text}`).join('<br>');
    audio.playSfx(coop.victory ? 'boss_victory' : 'battle_defeat');
    this.showModal(coop.victory ? '협동 던전 클리어!' : '협동 던전 실패', `
      <p>${coop.wavesCleared}/3 웨이브 클리어 · ${isSim ? '시뮬레이션 테스트 (보상 미반영)' : '서버 정산 완료'}</p>
      ${myReward ? `<div class="statGrid"><span>골드 <b>+${myReward.gold}</b></span><span>경험치 <b>+${myReward.exp}</b></span>
      <span>룬 정수 <b>+${myReward.essence}</b></span><span>레벨 <b>${this.save.level}</b></span></div>` : ''}
      <p style="font-size:13px;line-height:1.5">${log}</p>
      <div class="row"><button class="bigBtn" id="coopBackBtn">온라인 화면으로</button></div>`, 'dialog');
    $('coopBackBtn').onclick = () => this.showOnlinePanel();
  }
  syncRemotePlayers(dt: number): void {
    this.onlineTimer -= dt; this.onlineMoveTimer -= dt;
    if (this.onlineTimer <= 0) {
      this.onlineTimer = this.online.adapter.kind === 'local-sim' ? 0.25 : 2;
      this.online.tickLocal(0.25);
      if (this.online.adapter.kind !== 'local-sim' && this.online.account) {
        void this.online.send({ type: 'snapshot' });
      }
    }
    if (this.onlineMoveTimer <= 0 && this.online.snapshot?.me) {
      this.onlineMoveTimer = 1.5;
      void this.online.send({ type: 'move', x: Math.round(this.hero.x), y: Math.round(this.hero.y) });
    }
    const snap = this.online.snapshot;
    if (!snap) return;
    const partyIds = new Set((snap.party?.members ?? []).map(m => m.accountId));
    const seen = new Set<string>();
    // r98+r102: simulated bots (새벽지기/룬탐험가/바람궁수) are completely
    // removed from the field — double-block by flag, bot id, and name so a
    // stale snapshot/cache can never resurrect them. Real players still show.
    const BOT_NAMES = new Set(['새벽지기', '룬탐험가', '바람궁수']);
    for (const w of snap.worldPlayers.filter(p => !p.isBot
      && !p.accountId.startsWith('bot-') && !BOT_NAMES.has(p.name))) {
      seen.add(w.accountId);
      let rec = this.remoteSprites.get(w.accountId);
      if (!rec) {
        const img = this.makeChar(w.sprite, w.x, w.y, 74, ['idle', 'walk', 'run']);
        const label = new NamePlate(this, w.x, w.y + 4, `${w.name} Lv.${w.level}`);
        label.setDepth(w.y + 1);
        rec = { img, label, tx: w.x, ty: w.y };
        this.remoteSprites.set(w.accountId, rec);
      }
      rec.tx = w.x; rec.ty = w.y;
      rec.label.setText(`${partyIds.has(w.accountId) ? '👥 ' : ''}${w.name} Lv.${w.level}`);
      const dx = rec.tx - rec.img.x, dy = rec.ty - rec.img.y;
      const d = Math.hypot(dx, dy);
      if (d > 400) { rec.img.setPosition(rec.tx, rec.ty); }
      else {
        rec.img.x += dx * Math.min(1, dt * 3);
        rec.img.y += dy * Math.min(1, dt * 3);
      }
      if (Math.abs(dx) > 2) rec.img.setFlipX(dx < 0);
      this.playChar(rec.img, d > 26 ? 'walk' : 'idle');
      rec.img.setDepth(rec.img.y);
      rec.label.setPosition(rec.img.x, rec.img.y + 4);
      rec.label.setDepth(rec.img.y + 1);
      const view = this.cameras.main.worldView;
      const vis = rec.img.x > view.x - 160 && rec.img.x < view.right + 160
        && rec.img.y > view.y - 160 && rec.img.y < view.bottom + 160;
      rec.img.setVisible(vis); rec.label.setVisible(vis);
    }
    for (const [id, rec] of this.remoteSprites) {
      if (!seen.has(id)) { rec.img.destroy(); rec.label.destroy(); this.remoteSprites.delete(id); }
    }
  }

  confirmReset(): void {
    this.showModal('처음부터 시작할까?', `
      <p>현재 진행 상황(레벨 ${this.save.level} · 골드 ${this.save.gold})이 모두 지워진다.<br>
      초기화 전에 백업 파일을 내려받을 수 있다.</p>
      <div class="row"><button class="bigBtn" id="resetBackupBtn">백업 다운로드</button></div>
      <div class="row">
        <button class="bigBtn dangerBtn" id="resetConfirmBtn">초기화 확인</button>
        <button class="bigBtn" id="resetCancelBtn">취소</button>
      </div>`, 'dialog');
    $('resetBackupBtn').onclick = () => {
      const blob = new Blob([JSON.stringify(this.save, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `sword-rune-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      this.toast('백업 파일을 내려받았다');
    };
    $('resetCancelBtn').onclick = () => this.showSettingsPanel();
    $('resetConfirmBtn').onclick = () => void this.resetGame();
  }
  async resetGame(): Promise<void> {
    if (this.battleLocked('초기화')) return;
    this.invalidatePendingResult();
    // QA-022/FIX-003: block every other writer (pagehide, periodic, other
    // tabs via epoch) so the old position/state cannot resurrect after reset.
    if (this.resetting) return;
    this.resetting = true;
    const nextEpoch = (this.save.epoch ?? 0) + 1;
    const nextRevision = this.save.revision + 1;
    this.moveTarget = null; this.questMove = false; this.interactWait = false;
    this.dungeonWave = -1; this.inBattle = false; this.battleCtx = { kind: 'field' }; this.battleKindShown = 'field'; this.syncBattleModeBadge(null, '');
    this.hero.setPosition(430, 1010);
    this.pet.setPosition(384, 1020);
    try { localStorage.removeItem(LS_KEY); } catch { /* verified below */ }
    const idbCleared = await idbClearSave();
    this.save = freshSave();
    this.save.epoch = nextEpoch;
    this.save.revision = nextRevision; this.save.savedAt = Date.now(); this.save.writerId = TAB_ID;
    try { localStorage.setItem(LS_KEY, JSON.stringify(this.save)); } catch { /* IDB below */ }
    const idbWritten = await idbWrite(this.save);
    if (!idbCleared || !idbWritten) {
      this.resetting = false;
      this.toast('초기화 저장 확인에 실패했다. 다시 시도해 주세요');
      return;
    }
    location.reload();
  }
  // ======================= Stage 14.5: Kakao link + Supabase cloud save =======================
  // Guest play is unchanged: nothing here runs unless the player links a Kakao account,
  // and every cloud failure only updates the status shown in Settings (never blocks play
  // or the LocalStorage/IndexedDB save).
  cloudRegionName(): string {
    const id = this.save?.lastHuntRegion ?? '';
    return REGIONS.find(r => r.id === id)?.name ?? '';
  }
  cloudLocalSummary(): CloudSummary {
    return summarizeCloudSave(this.save, this.cloudRegionName());
  }
  async cloudAccessToken(): Promise<string | null> {
    const s = await ensureFreshCloudSession();
    return s?.accessToken ?? null;
  }
  initCloudSave(): void {
    this.cloudPrevStatus = 'guest';
    this.cloud = new CloudSaveController({
      transport: createSupabaseCloudTransport(() => this.cloudAccessToken()),
      storage: cloudStorage(),
      now: () => Date.now(),
      isOnline: () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false),
      getLocal: () => ({ save: this.save, summary: this.cloudLocalSummary(), checksum: checksumOfSave(this.save) }),
      applyRemote: (raw) => this.cloudApplyRemoteSave(raw),
      backupLocal: (raw) => this.cloudBackupLocal(raw),
      onChange: () => this.onCloudStateChanged(),
    });
    this.cloudSeenLevel = this.save.level;
    this.cloudSeenEquip = `${JSON.stringify(this.save.equipped)}|${this.save.items?.length ?? 0}`;
    this.cloud.setUser(getCloudSession()?.user?.id ?? null);
    window.addEventListener('online', () => { this.cloud?.setOnline(true); });
    window.addEventListener('offline', () => { this.cloud?.setOnline(false); });
    this.cloudInterval = window.setInterval(() => this.cloudTick(), 5000);
    void this.cloudBootstrap();
  }
  async cloudBootstrap(): Promise<void> {
    try {
      const redirect = await consumeCloudAuthRedirect();
      if (redirect.error) this.toast(redirect.error);
      const session = await ensureFreshCloudSession();
      const uid = session?.user?.id ?? null;
      if (uid !== this.cloud.state.userId) this.cloud.setUser(uid);
      this.cloudBootstrapped = true;
      if (uid) await this.cloud.sync('boot', { autoRestore: true });
      this.refreshCloudAccountCard();
      // Returning players (tutorial already done) who never saw the link prompt get it once.
      this.maybeScheduleCloudLinkPrompt(2200);
    } catch { /* cloud bootstrap must never block the game */ }
  }
  cloudTick(): void {
    if (!this.cloud) return;
    this.cloudWatchGrowth();
    this.cloud.tick(Date.now());
    if (this.cloudLinkPromptPending) this.tryShowCloudLinkPrompt();
  }
  // Growth / equipment / reward watcher (polled every 5s): feeds the debounced event hook.
  cloudWatchGrowth(): void {
    if (!this.cloud?.state.userId) return;
    const lv = this.save.level;
    const eq = `${JSON.stringify(this.save.equipped)}|${this.save.items?.length ?? 0}`;
    if (this.cloudSeenLevel !== null && lv > this.cloudSeenLevel) this.cloud.notifyGrowthEvent('levelup');
    if (this.cloudSeenEquip !== '' && eq !== this.cloudSeenEquip) this.cloud.notifyGrowthEvent('equip');
    this.cloudSeenLevel = lv;
    this.cloudSeenEquip = eq;
  }
  cloudBackupLocal(raw: unknown): void {
    try { localStorage.setItem(CLOUD_LOCAL_BACKUP_KEY, JSON.stringify({ savedAt: Date.now(), save: raw })); } catch { /* quota: best effort */ }
  }
  cloudApplyRemoteSave(raw: unknown): void {
    if (!raw || typeof raw !== 'object') return;
    const next = migrateSave(raw as Partial<SaveState>);
    next.revision = Math.max(this.save.revision, next.revision || 0) + 1;
    next.savedAt = Date.now(); next.writerId = TAB_ID;
    this.save = next;
    if (this.hero) this.hero.setPosition(next.x, next.y);
    this.moveTarget = null;
    try { localStorage.setItem(LS_KEY, JSON.stringify(this.save)); } catch { /* IDB below */ }
    void idbWrite(this.save);
    this.cloudSeenLevel = next.level;
    this.cloudSeenEquip = `${JSON.stringify(next.equipped)}|${next.items?.length ?? 0}`;
    this.refreshHud(); this.refreshClassVisual(); this.refreshFollowers(); this.rebuildSkillButtons(); this.syncAutoHuntHud();
  }
  cloudStatusLabel(st: CloudViewState): string {
    switch (st.status) {
      case 'guest': return '게스트 · 로컬 저장';
      case 'idle': return '연동됨 · 저장 대기';
      case 'dirty': return '변경됨 · 저장 대기';
      case 'syncing': return '저장 중…';
      case 'synced': return '동기화됨';
      case 'offline': return '오프라인 · 기기에 저장 중';
      case 'conflict': return '충돌 — 선택 필요';
      case 'remote-newer': return '서버에 더 최신 저장 있음';
      case 'error': return '저장 오류';
      default: return '저장 대기';
    }
  }
  onCloudStateChanged(): void {
    const st = this.cloud?.state;
    if (st && st.status !== this.cloudPrevStatus) {
      // While a menu/dialog is open (or still on the title screen) a toast would sit on
      // top of it; the Settings account card (and the comparison dialog) already show the state.
      const canToast = !this.modalOpen() && !document.body.classList.contains('title-on');
      if (st.status === 'conflict' && this.cloudPrevStatus !== 'conflict' && canToast) {
        this.toast('저장 충돌이 감지됐어요. 설정 › 계정 · 클라우드 저장에서 선택해 주세요');
      } else if (st.status === 'remote-newer' && this.cloudPrevStatus !== 'remote-newer' && canToast) {
        this.toast('서버에 더 최신 저장이 있어요. 설정 › 계정 · 클라우드 저장에서 불러올 수 있어요');
      }
      this.cloudPrevStatus = st.status;
    }
    this.refreshCloudAccountCard();
  }
  cloudAccountCardHtml(): string {
    const st = this.cloud?.state;
    if (!st || !st.userId || st.status === 'guest') {
      return `<div class="cloud-line"><strong class="cloud-title">게스트 · 로컬 저장</strong></div>`
        + `<p class="cloud-desc">이 기기에만 저장되고 있어요. 카카오로 연동하면 다른 기기에서도 이어서 모험할 수 있어요.</p>`
        + `<div class="cloud-actions"><button type="button" class="btn primary cloud-btn" id="cloudKakaoLink">카카오로 계정 연동</button></div>`;
    }
    const session = getCloudSession();
    const who = session?.user?.nickname ? `카카오 · ${session.user.nickname}` : '카카오 계정 연동됨';
    const local = this.cloudLocalSummary();
    const pending = st.conflict ?? st.remoteOffer;
    const label = this.cloudStatusLabel(st);
    const tone = st.status === 'synced' ? 'ok' : st.status === 'conflict' || st.status === 'error' ? 'err' : st.status === 'remote-newer' ? 'warn' : 'wait';
    return `<div class="cloud-line"><strong class="cloud-title" id="cloudAccountName">${escHtml(who)}</strong><span class="cloud-badge cloud-tone-${tone}" id="cloudStatusBadge">${escHtml(label)}</span></div>`
      + `<dl class="cloud-facts">`
      + `<div><dt>상태</dt><dd id="cloudStatusText">${escHtml(label)}</dd></div>`
      + `<div><dt>마지막 서버 저장</dt><dd id="cloudLastSync">${escHtml(st.lastSyncAt ? formatCloudTime(st.lastSyncAt) : '기록 없음')}</dd></div>`
      + `<div><dt>현재 저장</dt><dd>Lv.${local.level} · 골드 ${fmtNum(local.gold)}</dd></div>`
      + (st.revision ? `<div><dt>서버 버전</dt><dd>revision ${st.revision}</dd></div>` : '')
      + `</dl>`
      + (st.lastError ? `<p class="cloud-error" role="status">${escHtml(st.lastError)}</p>` : '')
      + (pending ? `<button type="button" class="btn danger cloud-btn cloud-conflict-open" id="cloudOpenConflict">${st.conflict ? '충돌 비교하고 선택하기' : '서버 최신 저장 비교하기'}</button>` : '')
      + `<div class="cloud-actions">`
      + `<button type="button" class="btn primary cloud-btn" id="cloudSaveNow"${st.status === 'syncing' ? ' disabled' : ''}>수동 저장</button>`
      + `<button type="button" class="btn cloud-btn" id="cloudLogout">로그아웃</button>`
      + `</div>`;
  }
  bindCloudAccountCard(): void {
    const on = (id: string, fn: () => void) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    on('cloudKakaoLink', () => { void this.cloudLinkKakao(); });
    on('cloudSaveNow', () => { void this.cloudManualSave(); });
    on('cloudLogout', () => { void this.cloudLogout(); });
    on('cloudOpenConflict', () => this.showCloudConflictModal());
  }
  refreshCloudAccountCard(): void {
    const card = document.getElementById('cloudAccountCard');
    if (!card) return;
    card.innerHTML = this.cloudAccountCardHtml();
    this.bindCloudAccountCard();
  }
  async cloudLinkKakao(): Promise<void> {
    audio.playSfx('ui_tap');
    try {
      const res = await supabase.auth.signInWithOAuth({ provider: 'kakao', options: { redirectTo: cloudRedirectUrl() } });
      this.cloudLastOAuthUrl = res.data.url;
      this.toast('카카오 로그인 화면으로 이동합니다…');
    } catch {
      this.toast('카카오 연동을 시작하지 못했어요. 잠시 후 다시 시도해 주세요');
    }
  }
  async cloudManualSave(): Promise<void> {
    if (!this.cloud?.state.userId) return;
    audio.playSfx('ui_tap');
    this.toast('서버에 저장하는 중…');
    const status = await this.cloud.saveNow();
    if (status === 'synced') this.toast('서버에 저장했다');
    else if (status === 'conflict' || status === 'remote-newer') this.showCloudConflictModal();
    else if (status === 'offline') this.toast('오프라인 상태 — 온라인으로 돌아오면 자동으로 저장돼요');
    else this.toast(this.cloud.state.lastError ? `서버 저장 실패: ${this.cloud.state.lastError}` : '서버 저장에 실패했다');
  }
  async cloudLogout(): Promise<void> {
    audio.playSfx('ui_tap');
    await cloudSignOut(); // clears the local session first, then revokes server-side (best effort)
    this.cloud.setUser(null);
    this.refreshCloudAccountCard();
    this.toast('카카오 연동을 해제했다. 게임은 이 기기에 계속 저장된다');
  }
  // One-time link prompt after the tutorial (SC-004 completion or skip). Never shown again once seen.
  cloudLinkPromptSeen(): boolean {
    if (this.save.cloudLinkPrompted === true) return true;
    try { return localStorage.getItem(CLOUD_LINK_PROMPT_KEY) === '1'; } catch { return false; }
  }
  maybeScheduleCloudLinkPrompt(delayMs: number): void {
    if (!this.save.tutorialDone || this.cloudLinkPromptSeen()) return;
    if (this.cloud?.state.userId) return; // already linked
    this.cloudLinkPromptPending = true;
    this.cloudLinkPromptTries = 0;
    window.clearTimeout(this.cloudLinkPromptTimer);
    this.cloudLinkPromptTimer = window.setTimeout(() => this.tryShowCloudLinkPrompt(), delayMs);
  }
  tryShowCloudLinkPrompt(): void {
    if (!this.cloudLinkPromptPending) return;
    if (!this.save.tutorialDone || this.cloudLinkPromptSeen() || this.cloud?.state.userId) { this.cloudLinkPromptPending = false; return; }
    if (document.body.classList.contains('title-on')) return; // try again later from cloudTick once entered
    const busy = this.modalOpen() || this.menuPopOpen() || this.dialogueOpen || this.inBattle || !!this.pendingResult || this.offlineSettlementOpen;
    if (busy) {
      if (++this.cloudLinkPromptTries > 40) { this.cloudLinkPromptPending = false; return; }
      this.cloudLinkPromptTimer = window.setTimeout(() => this.tryShowCloudLinkPrompt(), 700);
      return;
    }
    this.cloudLinkPromptPending = false;
    this.showCloudLinkPrompt();
  }
  showCloudLinkPrompt(): void {
    // Flag is written the moment the prompt is shown (save + localStorage), so closing it with X
    // or reloading never brings it back.
    this.save.cloudLinkPrompted = true;
    try { localStorage.setItem(CLOUD_LINK_PROMPT_KEY, '1'); } catch { /* save flag still set */ }
    this.persist();
    const html = `<section class="cloud-link-prompt" aria-label="계정 연동 안내">`
      + `<p class="cloud-link-lead">모험 기록이 이 기기에만 저장되고 있어요.</p>`
      + `<p class="cloud-link-desc">카카오로 연동하면 다른 기기에서도 이어서 모험할 수 있고, 기기를 바꿔도 기록이 남아요.</p>`
      + `<div class="cloud-actions cloud-link-actions">`
      + `<button type="button" class="bigBtn" id="cloudLinkKakaoBtn">카카오로 연동</button>`
      + `<button type="button" class="btn" id="cloudLinkLaterBtn">나중에 하기</button>`
      + `</div>`
      + `<p class="cloud-note">나중에 설정 › 계정 · 클라우드 저장에서 언제든 연동할 수 있어요.</p>`
      + `</section>`;
    this.showModal('계정 연동', html, 'dialog');
    $('modal').classList.add('cloud-link-modal');
    $('cloudLinkKakaoBtn').onclick = () => { void this.cloudLinkKakao(); };
    $('cloudLinkLaterBtn').onclick = () => {
      audio.playSfx('ui_tap');
      this.hideModal();
      this.toast('나중에 설정 › 계정 · 클라우드 저장에서 연동할 수 있어요');
    };
  }
  showCloudConflictModal(): void {
    const st = this.cloud?.state;
    const c = st?.conflict ?? st?.remoteOffer ?? null;
    if (!st || !c) return;
    const lead = c.reason === 'both-changed'
      ? '이 기기와 서버가 모두 바뀌었어요. 어느 저장을 쓸지 직접 선택해 주세요.'
      : c.reason === 'remote-newer'
        ? '서버에 더 최신 저장이 있어요. 불러오면 지금 기기 저장은 백업으로 남아요.'
        : '이 카카오 계정에 이미 다른 저장이 있어요. 둘 중 어느 것을 쓸지 선택해 주세요.';
    const local = this.cloudLocalSummary();
    const server = c.remote.summary;
    const side = (title: string, s: CloudSummary, time: number, cls: string) => `<div class="cloud-side ${cls}"><h4>${escHtml(title)}</h4><dl>`
      + `<div><dt>레벨</dt><dd>Lv.${s.level}</dd></div>`
      + `<div><dt>골드</dt><dd>${fmtNum(s.gold)}</dd></div>`
      + `<div><dt>지역</dt><dd>${escHtml(s.region || '-')}</dd></div>`
      + `<div><dt>플레이 시간</dt><dd>${escHtml(formatPlayTime(s.playSeconds))}</dd></div>`
      + `<div><dt>마지막 저장</dt><dd>${escHtml(formatCloudTime(time))}</dd></div>`
      + `</dl></div>`;
    const html = `<section class="cloud-conflict" aria-label="저장 충돌 비교">`
      + `<p class="cloud-conflict-lead">${escHtml(lead)}</p>`
      + `<div class="cloud-compare">${side('이 기기', local, this.save.savedAt, 'cloud-side-local')}${side('서버', server, c.remote.updatedAt, 'cloud-side-server')}</div>`
      + `<div class="cloud-conflict-actions">`
      + `<button type="button" class="bigBtn" id="cloudPickLocal">내 기기 데이터로 덮어쓰기</button>`
      + `<button type="button" class="bigBtn" id="cloudPickServer">서버 데이터 불러오기</button>`
      + `<button type="button" class="btn" id="cloudPickCancel">취소</button>`
      + `</div>`
      + `<p class="cloud-note">서버 데이터를 불러오면 지금 기기 저장은 백업으로 남겨요. 취소하면 아무것도 바뀌지 않아요.</p>`
      + `</section>`;
    this.showModal('저장 충돌', html, 'dialog');
    $('modal').classList.add('cloud-conflict-modal');
    $('cloudPickLocal').onclick = () => { void this.cloudResolveChoice('local'); };
    $('cloudPickServer').onclick = () => { void this.cloudResolveChoice('server'); };
    $('cloudPickCancel').onclick = () => {
      audio.playSfx('ui_tap');
      // Cancel changes nothing: the conflict stays pending and can be resolved later from Settings.
      // hideModal() clears openNav, so remember where we came from first.
      const backToSettings = this.openNav === 'settings';
      this.hideModal();
      if (backToSettings) this.showSettingsPanel();
    };
  }
  async cloudResolveChoice(choice: 'local' | 'server'): Promise<void> {
    audio.playSfx('ui_tap');
    const r = await this.cloud.resolveConflict(choice);
    if (r === 'ok') {
      this.toast(choice === 'local' ? '내 기기 데이터로 서버를 덮어썼다' : '서버 데이터를 불러왔다 (이전 기기 저장은 백업으로 보관)');
      this.openNav = 'settings';
      this.showSettingsPanel();
      return;
    }
    if (r === 'conflict') {
      this.toast('그 사이 서버 저장이 또 바뀌었다. 최신 내용으로 다시 비교한다');
      this.openNav = 'settings';
      this.showCloudConflictModal();
      return;
    }
    this.toast(this.cloud.state.lastError ? `처리하지 못했다: ${this.cloud.state.lastError}` : '처리하지 못했다. 잠시 후 다시 시도해 주세요');
  }
  showSettingsPanel(): void {
    this.setNavActive('settings');
    this.hideItemSheet();
    const toggle = (label: string, id: string, key: 'sound' | 'autoHunt' | 'shakeFx' | 'showFps') => {
      const v = !!this.save[key];
      return `<div class="settings-row"><strong>${label}</strong><button type="button" class="btn${v ? ' navy' : ''}" id="${id}" aria-label="${label}: ${v ? 'ON' : 'OFF'}" aria-pressed="${v}">${v ? 'ON' : 'OFF'}</button></div>`;
    };
    const quality = this.save.quality === 'auto' ? '자동' : this.save.quality === 'high' ? '높음' : '낮음';
    // Stage 5 HOLD: v9 디자인 요구에 따라 사용자 노출 'FPS 표시' 행을 제거한다(승인 4행 레이아웃).
    // 내부 성능 측정 코드·세이브 showFps 필드·fpsMeter 표시 로직은 그대로 보존한다(UI 토글만 없음).
    const core = toggle('소리', 'soundToggle', 'sound') + toggle('자동사냥', 'autoHuntToggle', 'autoHunt')
      + `<div class="settings-row"><strong>그래픽 품질</strong><button type="button" class="btn navy" id="qualityToggle" aria-label="그래픽 품질: ${quality}">${quality}</button></div>`
      + toggle('화면 흔들림', 'shakeToggle', 'shakeFx');
    // FUNCTIONAL_PRESERVATION_DEVIATION (사용자 확인 대기): 패치 내역 행의 현재 버전 표기 유지.
    const links = `<button type="button" class="settings-row settings-link" id="patchNotesOpen" aria-label="패치 내역 보기, 현재 버전 ${currentPatchVersion()}"><strong>패치 내역 <span class="settings-ver" id="patchCurrentVersion">현재 ${currentPatchVersion()}</span></strong><span class="settings-chevron" aria-hidden="true">›</span></button>`
      + `<button type="button" class="settings-row settings-link" id="installSettingsBtn"><strong>앱 설치</strong><span class="settings-chevron" aria-hidden="true">›</span></button>`
      + `<button type="button" class="settings-row settings-link" id="playHelpBtn"><strong>플레이 안내</strong><span class="settings-chevron" aria-hidden="true">›</span></button>`;
    const body = `<section class="settings-group settings-game" aria-label="게임 환경"><h3 class="settings-group-title">게임 환경</h3><div class="card settings-core">${core}</div></section>`
      + `<section class="settings-group settings-info" aria-label="게임 정보"><h3 class="settings-group-title">게임 정보</h3><div class="card settings-links">${links}</div></section>`
      + `<section class="settings-group settings-cloud" aria-label="계정 · 클라우드 저장"><h3 class="settings-group-title">계정 · 클라우드 저장</h3><div class="card settings-account" id="cloudAccountCard">${this.cloudAccountCardHtml()}</div></section>`;
    this.showModal('설정', body);
    $('modal').classList.add('settings-modal');
    this.attachFooter(`<button type="button" class="btn danger" id="saveReset">처음부터 초기화</button>`);
    $('soundToggle').onclick = () => {
      this.save.sound = !this.save.sound; audio.setEnabled(this.save.sound);
      this.persist(); this.showSettingsPanel();
    };
    $('autoHuntToggle').onclick = () => { this.toggleAutoHunt(); this.showSettingsPanel(); };
    $('qualityToggle').onclick = () => {
      this.save.quality = this.save.quality === 'auto' ? 'high' : this.save.quality === 'high' ? 'low' : 'auto';
      this.applyQuality(); this.persist(); this.showSettingsPanel();
    };
    $('shakeToggle').onclick = () => {
      this.save.shakeFx = !this.save.shakeFx; this.persist(); this.showSettingsPanel();
    };
    $('saveReset').onclick = () => { if (!this.battleLocked('초기화')) this.confirmReset(); };
    $('patchNotesOpen').onclick = () => this.showPatchNotesPanel();
    $('installSettingsBtn').onclick = () => { void (window as unknown as { __srInstall?: () => Promise<void> }).__srInstall?.(); };
    $('playHelpBtn').onclick = () => this.showPlayHelpPopup();
    this.bindCloudAccountCard();
    this.syncMenuScrollRails();
  }
  showPlayHelpPopup(): void {
    const title = '플레이 안내';
    const body = `<div class="card"><b>조작</b><div class="small">이동 탭 · 키보드 WASD · 퀘스트 칩을 누르면 목표까지 자동으로 이동한다.</div></div><div class="card"><b>자동사냥 · 방치 보상</b><div class="small">자동사냥 ON이면 게임을 종료해도 최대 12시간까지 오프라인 사냥을 정산한다. 방치 보상은 최대 36시간까지 쌓인다.</div></div>`;
    const overlay = `<div class="pop-overlay" role="dialog" aria-modal="true" aria-label="${title}"><section class="pop"><div class="mhead"><h2>${title}</h2><button type="button" class="close" data-pop-close aria-label="닫기"><span>×</span></button></div><div class="pop-body">${body}</div><div class="foot"><button type="button" class="btn primary" data-pop-close>닫기</button></div></section></div>`;
    this.showMenuPop(overlay, 'play-help');
  }
  // Independent patch-notes menu opened from settings (settings itself
  // shows only the button + current version). Same 'panel' modal shell as
  // the bag standard (height/position/header/close via common-ui.css);
  // closing returns to settings (see closeModal). Version/date/changes
  // come from patch-notes.ts, the same source as the title version,
  // newest first.
  showPatchNotesPanel(): void {
    this.setNavActive('settings');
    this.patchNotesOpen = true;
    const entry = (n: typeof CURRENT_PATCH, current: boolean) => `
      <div class="patchEntry">
        <div class="patchHead"><span class="patchVer">${n.version}${current ? ' · 현재 버전' : ''}</span><span class="patchDate">${n.date} 배포</span></div>
        <ul class="patchList">${n.changes.map(c => `<li>${c}</li>`).join('')}</ul>
      </div>`;
    this.showModal('패치 내역', `
      <section class="patchNotes" aria-label="패치 내역">
        <div class="card patchCard">
          ${PATCH_NOTES.map((n, i) => entry(n, i === 0)).join('')}
        </div>
      </section>`);
  }

  // ---------- early story / 솜이 tutorial (SC-001 ~ SC-004) ----------
  // Storyboard: docs/development-plan/story/STORY_EARLY_STORYBOARD_V1_20261229.md
  // One cutscene at a time via cutsceneQueue; overlays (#modal / #itemSheet menupop /
  // offline settlement / attendance) always win and the queue waits until they close.
  /** SC-002 story join: 솜이 becomes owned (free — no gold) and deployed if a slot is free. */
  joinTutorialSomi(): boolean {
    const joined = joinSomiOnTutorial(this.save.companions);
    if (!joined.newlyRecruited) return false;
    const def = COMPANIONS.find(c => c.id === 'somi')!;
    const st = this.save.companions.somi;
    st.hp = companionStats(this.save.level, def.hpMult, def.atkMult, def.defMult, def.spd, st.plus ?? 0).maxHp;
    return true;
  }
  tutActive(): boolean { return this.save.tutorialStage !== 'done'; }
  tutStageNeedsCutscene(stage: TutorialStage): stage is TutorialCutsceneId {
    return stageNeedsCutscene(stage);
  }
  tutCanStartCutscene(): boolean {
    if (!this.tutActive()) return false;
    if (this.tutorialEntryPending) return false;
    if (Date.now() < this.tutorialGateUntil) return false;
    if (this.dialogueOpen || this.dialogueSuspended) return false;
    if (document.body.classList.contains('title-on')) return false;
    if (this.inBattle || this.pendingResult || this.offlineSettlementOpen || this.attendanceQueued) return false;
    if (this.modalOpen() || this.menuPopOpen()) return false;
    return true;
  }
  onOverlayClosed(): void {
    if (!this.tutActive()) return;
    window.setTimeout(() => { this.tutorialTick(); }, 160);
  }
  tutorialTick(): void {
    if (!this.hero || !this.cameras?.main) return;
    if (!this.tutActive()) { this.clearTutorialUi(); return; }
    const stage = this.save.tutorialStage;
    // Queue the stage cutscene (deduped) and start the next one when clear.
    if (!this.tutorialDialogue && this.tutStageNeedsCutscene(stage)) this.cutsceneQueue.enqueue(stage);
    if (!this.tutorialDialogue && this.cutsceneQueue.size > 0 && this.tutCanStartCutscene()) {
      const next = this.cutsceneQueue.startNext();
      if (next === stage && this.tutStageNeedsCutscene(next)) {
        this.startTutorialCutscene(next);
      } else if (next) {
        this.cutsceneQueue.finish();
      }
    }
    // Stage interactions (spotlights / scripted battle) once the dialogue sheet is closed.
    if (!this.tutorialDialogue) {
      if (stage === 'sc001_fight' && !this.tutorialSpot && !this.inBattle && this.tutCanStartCutscene()) {
        this.showTutorialSlimeSpot();
      } else if (stage === 'sc002_skill' && !this.inBattle && this.tutCanStartCutscene() && Date.now() >= this.tutorialNextBattleAt) {
        this.startTutorialBattle2();
      } else if (stage === 'sc003_equip' && !this.tutorialSpot && !this.inBattle && this.tutCanStartCutscene()) {
        this.setTutorialSpot({ kind: 'dom', selector: '[data-nav="bag"]' });
      } else if (stage === 'sc004_auto' && !this.tutorialSpot && !this.inBattle && this.tutCanStartCutscene()) {
        this.setTutorialSpot({ kind: 'dom', selector: '#autoHuntHud' });
      } else if (stage === 'sc004_skill' && !this.tutorialSpot && !this.inBattle && this.tutCanStartCutscene()) {
        this.setTutorialSpot({ kind: 'dom', selector: '[data-nav="hero"]' });
      }
    }
    this.syncTutorialUi();
  }
  clearTutorialUi(): void {
    document.body.classList.remove('cutscene-on', 'ko-dialogue-on');
    const spot = document.getElementById('koSpot'); if (spot) spot.hidden = true;
    const skip = document.getElementById('koSkip'); if (skip) skip.hidden = true;
    this.tutorialKoRect = null;
  }
  syncTutorialUi(): void {
    const active = this.tutActive();
    if (document.body.classList.contains('cutscene-on') !== active) document.body.classList.toggle('cutscene-on', active);
    if (!active) document.body.classList.remove('ko-dialogue-on');
    const skip = document.getElementById('koSkip');
    if (skip) {
      const showSkip = active && !this.modalOpen() && !this.menuPopOpen()
        && !document.body.classList.contains('title-on')
        && (!!this.tutorialDialogue || !!this.tutorialSpot || (this.save.tutorialStage === 'sc002_skill' && this.inBattle));
      if (skip.hidden === showSkip) skip.hidden = !showSkip;
    }
    const spot = document.getElementById('koSpot');
    if (spot) { const hide = !this.tutorialSpot; if (spot.hidden !== hide) spot.hidden = hide; }
  }
  startTutorialCutscene(scene: TutorialCutsceneId): void {
    const script = TUTORIAL_SCRIPTS[scene];
    // "작은 서포터, 솜이가 파티에 합류했다" — SC-002 plays only after she joins for real.
    if (scene === 'sc002' && this.joinTutorialSomi()) { this.persist(); this.refreshFollowers(); }
    // Preserve autoHunt across cutscenes: remember and turn it off while the cutscene plays.
    if (this.tutorialAutoHuntPrev === null) {
      this.tutorialAutoHuntPrev = !!this.save.autoHunt;
      if (this.save.autoHunt) { this.save.autoHunt = false; this.syncAutoHuntHud(); this.persist(); }
    }
    this.tutorialDialogue = { scene, lines: [...script.lines], i: 0, choicesShown: false };
    this.dialogueOpen = true; this.moveTarget = null; this.questMove = false; this.interactWait = false;
    document.body.classList.add('dialogue-on', 'cutscene-on', 'ko-dialogue-on');
    this.updateAudioScene();
    const portrait = document.getElementById('dlgPortrait');
    const pimg = document.getElementById('dlgPortraitImg') as HTMLImageElement | null;
    if (portrait && pimg) {
      if (script.portrait === 'somi') {
        if (pimg.getAttribute('src') !== compSomi) pimg.src = compSomi;
        pimg.alt = '솜이';
        portrait.classList.remove('show'); void portrait.offsetWidth; // restart the 0.25s right slide
        portrait.classList.add('show');
      } else { portrait.classList.remove('show'); }
    }
    if (scene === 'sc002') this.pulseRedVignette();
    this.dlgShow = () => this.renderTutorialDialogue();
    this.dlgShown = true; this.dialogueSuspended = false;
    ($('dlgNext') as HTMLButtonElement).onclick = () => {
      if (!this.tutorialDialogue) return;
      audio.playSfx('ui_tap');
      this.advanceTutorialDialogue();
    };
    const choices = $('dlgChoices'); choices.hidden = true; choices.innerHTML = '';
    this.renderTutorialDialogue();
    this.syncTutorialUi();
  }
  renderTutorialDialogue(): void {
    const td = this.tutorialDialogue; if (!td) return;
    const line = td.lines[td.i];
    const nameEl = $('dlgName');
    nameEl.textContent = line.speaker || '';
    nameEl.style.display = line.speaker ? '' : 'none';
    const textEl = $('dlgText');
    textEl.textContent = line.text;
    textEl.classList.toggle('ko-narration', !line.speaker);
    $('dialogue').style.display = 'block';
    const nextBtn = $('dlgNext') as HTMLButtonElement;
    nextBtn.style.display = '';
    $('dlgChoices').hidden = true;
    $('dlgChoices').innerHTML = '';
    const isLast = td.i === td.lines.length - 1;
    const hasChoices = td.scene === 'sc004' && !td.final;
    nextBtn.textContent = hasChoices && isLast ? '다음' : isLast ? '확인' : '다음';
    this.syncTutorialUi();
  }
  advanceTutorialDialogue(): void {
    const td = this.tutorialDialogue; if (!td) return;
    if (td.choicesShown) return; // must pick one of the two choices
    if (td.i < td.lines.length - 1) { td.i++; this.renderTutorialDialogue(); return; }
    if (td.scene === 'sc004' && !td.final) { this.showTutorialChoices(); return; }
    this.finishTutorialCutscene();
  }
  showTutorialChoices(): void {
    const td = this.tutorialDialogue; if (!td) return;
    td.choicesShown = true;
    const nextBtn = $('dlgNext') as HTMLButtonElement; nextBtn.style.display = 'none';
    const row = $('dlgChoices'); row.hidden = false; row.innerHTML = '';
    for (const c of TUTORIAL_CHOICES) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'bigBtn ko-choice'; b.dataset.koChoice = c.id;
      b.setAttribute('aria-label', c.label); b.textContent = c.label;
      b.onclick = (e) => {
        e.stopPropagation();
        if (!this.tutorialDialogue || !this.tutorialDialogue.choicesShown) return;
        audio.playSfx('ui_tap');
        this.chooseTutorialOption(c.id);
      };
      row.appendChild(b);
    }
  }
  chooseTutorialOption(choice: TutorialChoiceId): void {
    const td = this.tutorialDialogue; if (!td) return;
    td.choice = choice;
    // Completion reward (idempotent) — same payout as #koSkip.
    if (this.grantTutorialCompletion()) {
      this.toast(`튜토리얼 완료 보상! 골드 +${TUTORIAL_REWARD.gold} · 룬 정수 +${TUTORIAL_REWARD.essence} · 체력 물약 +${TUTORIAL_REWARD.consumableQty}`);
      this.refreshHud();
    }
    // Final 솜이 line, then the branch spotlight after the sheet closes.
    this.tutorialDialogue = { scene: 'sc004', lines: [{ ...TUTORIAL_FINAL_LINE }], i: 0, choicesShown: false, choice, final: true };
    this.renderTutorialDialogue();
    ($('dlgNext') as HTMLButtonElement).textContent = '확인';
  }
  finishTutorialCutscene(): void {
    const td = this.tutorialDialogue; if (!td) return;
    const scene = td.scene; const choice = td.choice;
    this.tutorialDialogue = null;
    this.closeTutorialDialogueUi();
    this.save.tutorialStage = stageAfterCutscene(scene, choice);
    this.persist();
    this.updateAudioScene();
    this.cutsceneQueue.finish();
    this.tutorialGateUntil = Date.now() + 120;
    if (scene === 'sc001') this.toast(TUTORIAL_MOVE_GUIDE);
    this.syncTutorialUi();
  }
  closeTutorialDialogueUi(): void {
    const dlg = $('dialogue'); if (dlg) dlg.style.display = 'none';
    this.dialogueOpen = false; this.dlgShow = null; this.dialogueSuspended = false; this.dlgShown = false;
    document.body.classList.remove('dialogue-on', 'ko-dialogue-on');
    const choices = document.getElementById('dlgChoices'); if (choices) { choices.hidden = true; choices.innerHTML = ''; }
    const nextBtn = document.getElementById('dlgNext') as HTMLButtonElement | null; if (nextBtn) nextBtn.style.display = '';
    const nameEl = document.getElementById('dlgName'); if (nameEl) nameEl.style.display = '';
    const textEl = document.getElementById('dlgText'); if (textEl) textEl.classList.remove('ko-narration');
    const p = document.getElementById('dlgPortrait'); if (p) p.classList.remove('show');
  }
  pulseRedVignette(): void {
    const v = document.getElementById('vignette'); if (!v) return;
    v.hidden = false; v.classList.remove('ko-red'); void v.offsetWidth; v.classList.add('ko-red');
    window.setTimeout(() => { v.classList.remove('ko-red'); v.hidden = true; }, 1150);
  }
  pickTutorialSlimePoi(): Poi | null {
    const meadow = this.pois.filter(p => p.kind === 'monster' && p.alive && (p.regionId ?? 'meadow') === 'meadow');
    const slimes = meadow.filter(p => p.monsterId === 'slime');
    const pool = slimes.length ? slimes : meadow;
    return pool.sort((a, b) => Math.hypot(a.x - this.hero.x, a.y - this.hero.y) - Math.hypot(b.x - this.hero.x, b.y - this.hero.y))[0] ?? null;
  }
  showTutorialSlimeSpot(): void {
    const poi = this.pickTutorialSlimePoi();
    if (poi) this.setTutorialSpot({ kind: 'poi', poi });
  }
  setTutorialSpot(spot: NonNullable<GameScene['tutorialSpot']>): void {
    this.tutorialSpot = spot;
    if (spot.kind === 'poi') {
      const cam = this.cameras.main;
      cam.stopFollow();
      cam.pan(spot.poi.x, spot.poi.y - 24, 420, 'Sine.easeInOut');
    }
    this.updateTutorialSpot();
    this.syncTutorialUi();
  }
  clearTutorialSpot(restoreCamera = true): void {
    const wasPoi = this.tutorialSpot?.kind === 'poi';
    this.tutorialSpot = null; this.tutorialKoRect = null;
    const spot = document.getElementById('koSpot'); if (spot) spot.hidden = true;
    if (wasPoi && restoreCamera && this.cameras?.main) this.cameras.main.startFollow(this.hero, true, 0.09, 0.09);
  }
  updateTutorialSpot(): void {
    const spot = this.tutorialSpot; if (!spot) return;
    const hole = document.getElementById('koHole') as HTMLElement | null;
    if (!hole) return;
    let left = 0, top = 0, width = 0, height = 0;
    if (spot.kind === 'poi') {
      if (!this.game?.canvas || !this.cameras?.main) return;
      const cam = this.cameras.main; const sprite = spot.poi.sprite;
      const cr = this.game.canvas.getBoundingClientRect();
      const sx = cr.width / this.scale.width, sy = cr.height / this.scale.height;
      const cx = cr.left + (sprite.x - cam.scrollX) * cam.zoom * sx;
      const cy = cr.top + (sprite.y - sprite.displayHeight / 2 - cam.scrollY) * cam.zoom * sy;
      width = Phaser.Math.Clamp(Math.max(76, sprite.displayWidth * cam.zoom * sx * 1.6), 60, Math.max(60, cr.width - 8));
      height = Phaser.Math.Clamp(Math.max(76, sprite.displayHeight * cam.zoom * sy * 1.6), 60, Math.max(60, cr.height - 8));
      left = cx - width / 2; top = cy - height / 2;
    } else {
      const el = document.querySelector(spot.selector) as HTMLElement | null;
      if (!el) { hole.style.display = 'none'; return; }
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) { hole.style.display = 'none'; return; }
      const pad = 6;
      left = r.left - pad; top = r.top - pad; width = r.width + pad * 2; height = r.height + pad * 2;
    }
    const vw = window.innerWidth || 390, vh = window.innerHeight || 844;
    left = Phaser.Math.Clamp(left, 2, Math.max(2, vw - width - 2));
    top = Phaser.Math.Clamp(top, 2, Math.max(2, vh - height - 2));
    hole.style.display = 'block';
    hole.style.left = `${left}px`; hole.style.top = `${top}px`;
    hole.style.width = `${width}px`; hole.style.height = `${height}px`;
    this.tutorialKoRect = { left, top, right: left + width, bottom: top + height };
  }
  showTutorialSkillSpot(): void {
    const sk = this.equippedSkills()[0];
    const id = sk ? `skill-${sk.id}` : 'skill-basic';
    if (document.getElementById(id)) this.setTutorialSpot({ kind: 'dom', selector: `#${id}` });
  }
  startTutorialBattle2(): void {
    if (this.inBattle) return;
    const poi = this.pickTutorialSlimePoi();
    if (!poi) { this.tutorialNextBattleAt = Date.now() + 800; return; }
    // SC-002 spotlight teaches the skill button: make sure the first active
    // skill is actually usable (MP) so the highlighted .skillBtn is not disabled.
    const sk = this.equippedSkills()[0];
    if (sk && this.save.mp < sk.mp) {
      this.save.mp = Math.min(this.stats().maxMp, Math.max(this.save.mp, sk.mp));
      this.refreshHud(); this.persist();
    }
    this.tutorialNextBattleAt = Date.now() + 1500;
    this.battleCtx = { kind: 'field' };
    this.startBattle(poi);
  }
  finishTutorialBattle(which: 1 | 2): void {
    this.clearTutorialSpot(true);
    if (which === 1) {
      this.save.tutorialStage = stageAfterFight('sc001_fight'); // 'sc002'
      this.persist();
      this.cutsceneQueue.enqueue('sc002');
    } else {
      const uid = this.grantTutorialWeapon();
      this.save.tutorialStage = stageAfterFight('sc002_skill'); // 'sc003'
      this.persist();
      this.cutsceneQueue.enqueue('sc003');
      if (uid) this.toast(`장비 획득: ${ITEMS[TUTORIAL_WEAPON_ID].name} [${ITEMS[TUTORIAL_WEAPON_ID].grade}] (가방에서 장착)`);
    }
    this.tutorialGateUntil = Date.now() + 450; // let the victory pose play, then queue starts
    this.syncTutorialUi();
  }
  grantTutorialWeapon(): string | null {
    const cur = this.save.tutorialWeaponUid;
    if (cur && this.save.items.some(i => i.uid === cur)) return cur;
    const inst = makeItem(TUTORIAL_WEAPON_ID, this.rng);
    this.save.items.push(inst);
    this.save.tutorialWeaponUid = inst.uid;
    return inst.uid;
  }
  grantTutorialCompletion(): boolean {
    if (this.save.tutorialRewardClaimed) return false;
    this.save.tutorialRewardClaimed = true;
    this.save.gold += TUTORIAL_REWARD.gold;
    this.save.essence += TUTORIAL_REWARD.essence;
    const id = TUTORIAL_REWARD.consumableId;
    this.save.consumables[id] = (this.save.consumables[id] ?? 0) + TUTORIAL_REWARD.consumableQty;
    this.persist();
    return true;
  }
  finishTutorialAutoHunt(): void {
    // SC-004 branch '자동사냥 먼저 켜기': the tap on #autoHuntHud turns auto-hunt ON for real.
    this.tutorialAutoChosen = true;
    this.save.autoHunt = true; this.syncAutoHuntHud();
    this.completeTutorialFinal();
  }
  completeTutorialFinal(): void {
    if (this.save.tutorialStage === 'done' && this.save.tutorialDone) { this.syncTutorialUi(); return; }
    this.clearTutorialSpot(true);
    this.tutorialDialogue = null;
    this.closeTutorialDialogueUi();
    this.cutsceneQueue.clear();
    this.save.tutorialStage = 'done';
    this.save.tutorialDone = true;
    // Restore the pre-cutscene autoHunt state unless the player chose to turn it on.
    if (this.tutorialAutoHuntPrev !== null) {
      if (!this.tutorialAutoChosen) this.save.autoHunt = this.tutorialAutoHuntPrev;
      this.tutorialAutoHuntPrev = null;
    }
    this.tutorialAutoChosen = false;
    // Grace after the cutscene: a respawned slime next to the hero must not
    // start a field battle the instant the tutorial UI clears.
    for (const p of this.pois) {
      if (p.kind === 'monster' && p.alive && Math.hypot(p.x - this.hero.x, p.y - this.hero.y) < 140) {
        p.cooldownUntil = Math.max(p.cooldownUntil, this.time.now + 5000);
      }
    }
    this.joinTutorialSomi();
    this.persist(); this.refreshHud(); this.syncAutoHuntHud(); this.refreshFollowers();
    this.applyBattlePacing();
    this.updateAudioScene();
    document.body.classList.remove('cutscene-on', 'ko-dialogue-on', 'dialogue-on');
    this.syncTutorialUi();
    // Stage 14.5: one-time Kakao link prompt right after the tutorial finishes.
    // 2027-01-02: attendance reward popup (with guide line) first, then the link prompt after it closes.
    this.cloud?.notifyGrowthEvent('tutorial-reward');
    this.runPostTutorialPopups();
    this.toast('튜토리얼 완료! 이제 자유롭게 모험할 수 있어요');
  }
  skipTutorial(): void {
    if (!this.tutActive()) return;
    audio.playSfx('ui_tap');
    this.clearTutorialSpot(true);
    this.tutorialDialogue = null;
    this.closeTutorialDialogueUi();
    this.cutsceneQueue.clear();
    // Same payout as a full completion (SC-002 weapon + SC-004 completion reward + 솜이 합류).
    this.joinTutorialSomi();
    this.grantTutorialWeapon();
    const paid = this.grantTutorialCompletion();
    this.save.tutorialStage = 'done';
    this.save.tutorialDone = true;
    if (this.tutorialAutoHuntPrev !== null) { this.save.autoHunt = this.tutorialAutoHuntPrev; this.tutorialAutoHuntPrev = null; }
    this.tutorialAutoChosen = false;
    for (const p of this.pois) {
      if (p.kind === 'monster' && p.alive && Math.hypot(p.x - this.hero.x, p.y - this.hero.y) < 140) {
        p.cooldownUntil = Math.max(p.cooldownUntil, this.time.now + 5000);
      }
    }
    this.persist(); this.refreshHud(); this.refreshFollowers(); this.syncAutoHuntHud(); this.rebuildSkillButtons();
    this.applyBattlePacing();
    this.updateAudioScene();
    document.body.classList.remove('cutscene-on', 'ko-dialogue-on', 'dialogue-on');
    this.syncTutorialUi();
    // Stage 14.5: one-time Kakao link prompt right after the tutorial is skipped.
    // 2027-01-02: attendance reward popup (with guide line) first, then the link prompt after it closes.
    this.cloud?.notifyGrowthEvent('tutorial-reward');
    this.runPostTutorialPopups();
    this.toast(paid ? '튜토리얼을 건너뛰었습니다 · 보상이 지급됐어요' : '튜토리얼을 건너뛰었습니다');
  }

  // ---------- dialogue / interaction ----------
  // Stage 21 3차 [21-3]: 대화 시트(#dialogue) 초상화에 화자 원화를 연결한다(없으면 숨김).
  setDialoguePortrait(src: string | null, alt = ''): void {
    const el = document.getElementById('dlgPortrait');
    const img = document.getElementById('dlgPortraitImg') as HTMLImageElement | null;
    if (!el || !img) return;
    if (!src) { el.classList.remove('show'); return; }
    if (img.getAttribute('src') !== src) img.src = src;
    img.alt = alt;
    el.classList.remove('show'); void el.offsetWidth; // restart the 0.25s slide-in
    el.classList.add('show');
  }
  npcPortraitUrl(poiId: string | undefined): string | undefined {
    const id = npcArtIdForPoi(poiId);
    return id ? NPC_ART_URLS[id] : undefined;
  }
  dialogue(lines: Array<[string, string]>, onDone?: () => void, portraitSrc?: string): void {
    this.dialogueOpen = true; this.moveTarget = null;
    document.body.classList.add('dialogue-on');
    this.setDialoguePortrait(portraitSrc ?? null, lines[0]?.[0] ?? '');
    let i = 0;
    const show = () => {
      $('dlgName').textContent = lines[i][0];
      $('dlgText').textContent = lines[i][1];
      $('dialogue').style.display = 'block';
      ($('dlgNext') as HTMLButtonElement).textContent = i === lines.length - 1 ? '확인' : '다음';
    };
    this.dlgShow = show; this.dlgShown = false; this.dialogueSuspended = false;
    ($('dlgNext') as HTMLButtonElement).onclick = () => {
      if (!this.dialogueOpen) return; // Stage 5 HOLD: 완료된 대화의 재클릭으로 onDone(퀘스트 진행·보상)이 중복 실행되지 않게
      audio.playSfx('ui_tap');
      i++;
      if (i >= lines.length) {
        $('dialogue').style.display = 'none'; this.dialogueOpen = false;
        this.dlgShow = null; this.dialogueSuspended = false; this.dlgShown = false;
        document.body.classList.remove('dialogue-on');
        document.getElementById('dlgPortrait')?.classList.remove('show');
        onDone?.();
      } else show();
    };
    // Stage 5 HOLD 표시 우선순위: 메뉴 모달·팝업이 열려 있으면 NPC 대화는 보이기만 지연(숨김)하고 닫히면 같은 줄에서 복원한다.
    this.syncDialogueLayer();
  }
  // Stage 5 HOLD: 우선순위 체인 — 확인 팝업 > 출석/방치/전투결과 > 메뉴 모달 > NPC 대화 > 필드/전투.
  // 대화는 상태(현재 줄·onDone 콜백)를 그대로 보존한 채 표시만 지연하므로 대사·퀘스트 진행·보상 누락/중복이 없다.
  menuPopOpen(): boolean {
    return !!document.getElementById('itemSheet')?.classList.contains('menu-pop');
  }
  dialogueBlocked(): boolean {
    const sheet = document.getElementById('itemSheet');
    return this.modalOpen() || !!sheet?.classList.contains('open');
  }
  syncDialogueLayer(): void {
    const el = $('dialogue'); if (!el || !this.dlgShow) return;
    if (this.dialogueBlocked()) {
      if (el.style.display !== 'none') el.style.display = 'none';
      this.dialogueSuspended = true; this.dlgShown = false;
      return;
    }
    if (this.dialogueOpen && !this.dlgShown) {
      this.dialogueSuspended = false; this.dlgShown = true;
      this.dlgShow();
    }
  }
  // Stage 5 HOLD: 팝업(#itemSheet.menu-pop)이 열려 있으면 토스트를 팝업 헤더(제목·닫기) 아래에 띄운다.
  anchorToast(el: HTMLElement): void {
    const head = document.querySelector('#itemSheet.menu-pop .pop .mhead') as HTMLElement | null;
    const r = head ? head.getBoundingClientRect() : null;
    if (head && r && r.height > 0) {
      el.style.setProperty('--toast-top', `${Math.round(r.bottom + 4)}px`);
      el.classList.add('toast-under-pop');
    } else {
      el.classList.remove('toast-under-pop');
      el.style.removeProperty('--toast-top');
    }
  }
  reanchorToast(): void {
    const t = $('toast');
    if (t && t.style.display === 'block') this.anchorToast(t);
  }
  interact(poi: Poi): void {
    audio.unlock();
    if (poi.kind === 'npc' && (!poi.id || poi.id === 'ria')) {
      if (this.save.quest === 'talk') {
        this.dialogue([
          ['리아', '토미! 드디어 왔구나. 안개 때문에 등대 불이 꺼져서 초원에 몬스터가 늘었어.'],
          ['리아', `먼저 초원 몬스터 ${HUNT_GOAL}마리를 처치해줘. 화면을 눌러 이동하고, 몬스터에게 다가가면 전투가 시작돼.`],
          ['리아', '그다음 유적의 등대 수호자를 물리치고, 룬 등대에 불을 켜줘!'],
        ], () => {
          this.save.quest = 'hunt'; audio.playSfx('item_pickup'); this.persist(); this.refreshHud();
          this.toast(`퀘스트: 초원 몬스터 처치 0/${HUNT_GOAL}`);
        }, compRia);
      } else if (this.save.quest === 'done') {
        this.dialogue([['리아', '등대에 불이 켜졌어! 마을이 다시 밝아졌어. 고마워, 토미!']], undefined, compRia);
      } else {
        this.dialogue([['리아', '힘내! 퀘스트 칩을 누르면 목표까지 자동으로 이동해.']], undefined, compRia);
        const s = this.stats(); this.save.hp = s.maxHp; this.save.mp = s.maxMp;
        this.refreshHud(); this.toast('리아가 체력을 회복해줬다');
      }
    } else if (poi.kind === 'npc' && poi.id && poi.id !== 'ria') {
      const region = regionById(poi.regionId ?? 'meadow');
      const boss = MONSTERS[region.bossId];
      this.dialogue([
        [poi.npcName ?? '안내자', `${region.name}에 온 걸 환영해. 권장 레벨 구간은 ${regionLevelRange(region.recommendedLevel, region.rangeLabel)}이야.`],
        [poi.npcName ?? '안내자', this.save.clearedBosses[region.id]
          ? '이 지역의 보스는 이미 물리쳤어. 퀘스트 화면에서 다음 지역으로 이동할 수 있어.'
          : `지역 보스 ${boss.name}을(를) 처치하면 다음 지역이 열려. 정예 몬스터와 탐험 이벤트도 찾아봐.`],
      ], undefined, this.npcPortraitUrl(poi.id));
      const st = this.stats(); this.save.hp = st.maxHp; this.save.mp = st.maxMp;
      this.persist(); this.refreshHud(); this.toast('체력·마나 회복!');
    } else if (poi.kind === 'portal') {
      this.showMapPanel();
    } else if (poi.kind === 'dungeon') {
      this.startDungeon();
    } else if (poi.id === 'raid_altar') {
      this.syncEndgameResets();
      if (!this.save.clearedBosses.temple) this.toast('태초의 룬 군주 아우렐을 처치하면 레이드가 열린다');
      else if (this.save.raid!.cleared) this.toast('이번 주 레이드 클리어 완료 · 월요일 00:00(KST) 초기화');
      else this.startRaid();
    } else if (poi.kind === 'event' && poi.alive) {
      const first = !this.save.foundEvents.includes(poi.id!);
      if (first) {
        this.save.foundEvents.push(poi.id!);
        this.save.counters.eventsFound = this.save.foundEvents.length;
      }
      this.addCounter(`explore_${poi.regionId ?? 'meadow'}`);
      const region = regionById(poi.regionId ?? 'meadow');
      const gold = first ? 120 + region.recommendedLevel * 35 : 25;
      const essence = first ? 8 + region.recommendedLevel : 2;
      this.save.gold += gold; this.save.essence += essence;
      const st = this.stats(); this.save.hp = Math.min(st.maxHp, this.save.hp + st.maxHp * 0.35);
      poi.alive = false; poi.sprite.setAlpha(0.45); poi.label.setText('발견한 흔적');
      poi.respawnAt = this.time.now + 30000;
      audio.playSfx('item_pickup'); this.sparkle(poi.x, poi.y - 70, 0x7ae8ff);
      this.persist(); this.refreshHud();
      this.showModal('탐험 이벤트 발견!', `<p class="rewardNotes">${first ? '숨겨진 룬의 흔적을 발견했다.' : '룬의 흔적이 다시 빛난다.'}</p><div class="rewardGrid"><div>골드<b>+${gold}</b></div><div>룬 정수<b>+${essence}</b></div><div>체력<b>+35%</b></div></div><div class="row"><button class="bigBtn" onclick="document.getElementById('modalClose').click()">확인</button></div>`, 'dialog');
    } else if (poi.kind === 'gather' && poi.alive) {
      const region = regionById(poi.regionId ?? 'meadow');
      const gold = 18 + region.recommendedLevel * 6;
      const essence = 3 + Math.floor(region.recommendedLevel / 2);
      this.save.gold += gold; this.save.essence += essence;
      this.addCounter('gathered'); this.addCounter('dailyGathered'); this.addCounter(`explore_${region.id}`);
      poi.alive = false; poi.sprite.setAlpha(0.35); poi.label.setText('채집 완료');
      poi.respawnAt = this.time.now + 20000;
      audio.playSfx('item_pickup'); this.sparkle(poi.x, poi.y - 45, 0x8dff9a);
      this.persist(); this.refreshHud();
      this.toast(`채집 완료! 골드 +${gold}, 정수 +${essence}`);
    } else if (poi.kind === 'chest' && poi.alive) {
      poi.alive = false; poi.sprite.setAlpha(0.45); poi.label.setText('빈 상자');
      const chestId = poi.id ?? 'meadow';
      if (!this.save.openedChests.includes(chestId)) this.save.openedChests.push(chestId);
      this.save.counters.chestsOpened = this.save.openedChests.length;
      this.addCounter(`explore_${poi.regionId ?? 'meadow'}`);
      if (chestId === 'meadow') this.save.chestOpened = true;
      const region = regionById(poi.regionId ?? 'meadow');
      const gold = 120 + region.recommendedLevel * 45;
      const pool = REGION_DROPS[region.id].boss;
      const itemId = chestId === 'meadow' ? 'armor1' : pool[Math.floor(this.rng() * pool.length)];
      this.save.gold += gold;
      this.save.items.push(makeItem(itemId, this.rng));
      audio.playSfx('item_pickup'); this.persist(); this.refreshHud();
      this.showModal('보물상자', `<div class="rewardGrid"><div>골드<b>+${gold}</b></div><div>장비<b>${ITEMS[itemId].grade}</b></div><div>획득<b>1개</b></div></div><p class="rewardNotes"><b>${ITEMS[itemId].name}</b> [${ITEMS[itemId].grade}] 획득!<br>가방에서 비교·장착할 수 있다.</p><div class="row"><button class="bigBtn" onclick="document.getElementById('modalClose').click()">확인</button></div>`, 'dialog');
    } else if (poi.kind === 'statue') {
      const s = this.stats(); this.save.hp = s.maxHp; this.save.mp = s.maxMp;
      audio.playSfx('heal'); this.persist(); this.refreshHud();
      this.toast('여신상의 축복으로 체력·마나 회복!');
      this.sparkle(this.hero.x, this.hero.y - 50, 0xffe9b0);
    } else if (poi.kind === 'lighthouse') {
      if (this.save.quest === 'light') {
        this.save.quest = 'done'; this.save.lighthouseLit = true;
        const lv = gainExp(this.save.level, this.save.exp, LIGHTHOUSE_EXP);
        this.save.level = lv.level; this.save.exp = lv.exp;
        audio.playSfx('level_up'); this.persist(); this.refreshHud();
        this.fog.clear(); this.fog.fill(0x0d1f2b, 0.1);
        this.sparkle(845, 420, 0x7ae8ff); this.sparkle(845, 520, 0xffe9b0);
        this.cameras.main.flash(600, 255, 240, 190);
        this.showModal('등대 재점화!', '<p class="rewardNotes">룬 등대에 불이 켜지며 안개가 걷혔다.<br>새벽 초원에 빛이 돌아왔다.<br><b>안개숲 포털이 열렸다.</b> 퀘스트 화면이나 남쪽 포털에서 이동할 수 있다.</p><div class="row"><button class="bigBtn" onclick="document.getElementById(\'modalClose\').click()">확인</button></div>', 'dialog');
      } else if (this.save.quest === 'done') {
        this.toast('등대가 밝게 빛나고 있다');
      } else {
        this.toast('수호자를 먼저 물리쳐야 불을 켤 수 있다');
      }
    }
  }
  sparkle(x: number, y: number, color: number): void {
    const n = Math.max(3, Math.round(16 * this.particleScale()));
    for (let i = 0; i < n; i++) {
      const c = this.fxTrack(this.add.circle(x, y, 3 + Math.random() * 3, color, 0.95).setDepth(6000));
      this.tweens.add({
        targets: c, x: x + (Math.random() - 0.5) * 150, y: y - 40 - Math.random() * 110,
        alpha: 0, duration: 800 + Math.random() * 500, onComplete: () => this.fxDrop(c),
      });
    }
  }

  // ---------- battle ----------
  startBattle(poi: Poi): void {
    // 2027-01-02: 일일↔주간 현상금 전환 안내용 — 정리 전에 직전 전투 모드를 잡아 둔다.
    const prevBattleKind: BattleCtxKind | null = this.inBattle ? this.battleKindShown : null;
    if (this.inBattle) this.endBattleCleanup(); // 전투 중 도전/던전/현상금 진입 시 기존 전투 정리 후 새 전투 시작
    if (this.pendingResult) this.toast('이전 전투 보상은 이미 지급됨');
    this.invalidatePendingResult();
    if (poi.kind !== 'dungeon') this.dungeonWave = -1;
    const ctx = this.battleCtx;
    const floor = this.dungeonWave + 1;
    // ISS-06: endless floors pick templates by content level, not wave cycle.
    let endlessAffixes: AffixId[] = [];
    let wave = this.dungeonWave >= 0 ? DUNGEON_WAVES[this.dungeonWave % DUNGEON_WAVES.length] : null;
    if (this.dungeonEndless && this.dungeonWave >= 0) {
      const content = infiniteContentLevel(floor);
      const pool = content >= 100
        ? Object.values(MONSTERS).filter(m => !m.boss && (m.level >= 100) && m.level <= content + 23
            && !['raidAstel', 'towerMirror'].includes(m.id))
        : DUNGEON_WAVES.map(w => MONSTERS[w.monsterId]);
      const tpl = pool[(floor * 7) % pool.length];
      const isBossFloor = floor % 10 === 0;
      const bossTpl = isBossFloor
        ? (floor % 25 === 0 && content >= 180 ? MONSTERS.templeBoss
          : Object.values(MONSTERS).filter(m => m.boss && m.level <= content + 24
              && !['raidAstel', 'towerMirror'].includes(m.id)).pop() ?? tpl)
        : tpl;
      wave = { monsterId: bossTpl.id, count: isBossFloor ? 1 : 2, elite: floor % 5 === 0 && !isBossFloor,
        label: `무한 심연 ${floor}층` } as typeof wave;
      if (floor % 5 === 0) {
        const order: AffixId[] = ['ironhide', 'frenzy', 'vampiric', 'glacial', 'volatile', 'regen', 'summoner', 'warded'];
        endlessAffixes = [order[Math.floor(floor / 5) % order.length]];
        if (floor >= 100) endlessAffixes.push(order[(Math.floor(floor / 5) + 3) % order.length]);
      }
    }
    const baseDef = MONSTERS[ctx.monsterId ?? wave?.monsterId ?? poi.monsterId!];
    const scaleRegion = regionById(baseDef.regionId ?? poi.regionId ?? this.currentRegion().id);
    const cap = regionLevelCapOf(scaleRegion);
    let scaledDef: MonsterDef;
    if (ctx.kind === 'tower') {
      const rec = towerRecLevel(ctx.floor ?? 1);
      scaledDef = scaledMonsterStats(baseDef, rec, rec, scaleRegion.scale);
    } else if (this.dungeonEndless && this.dungeonWave >= 0) {
      const content = infiniteContentLevel(floor);
      scaledDef = scaledMonsterStats(baseDef, content, content, scaleRegion.scale);
    } else if (ctx.kind === 'rush' || ctx.kind === 'raid') {
      scaledDef = baseDef; // fixed endgame stats
    } else {
      scaledDef = scaledMonsterStats(baseDef, this.save.level, cap, scaleRegion.scale);
    }
    const isElite = !!(wave?.elite || poi.elite || ctx.kind === 'tower' && (ctx.floor ?? 0) % 10 !== 0
      || ctx.kind === 'bountyDaily');
    let def: MonsterDef = isElite ? eliteStats(scaledDef) : scaledDef;
    if (ctx.kind === 'rush') def = { ...def, hp: Math.round(def.hp * 0.8), phases: undefined, summonId: undefined };
    if (wave && !this.dungeonEndless) { const m = dungeonDifficultyMult(this.dungeonDiff) * (1 + this.dungeonWave * 0.12);
      def = { ...def, hp: Math.round(def.hp * m), atk: Math.round(def.atk * (1 + (m - 1) * 0.6)), exp: Math.round(def.exp * m), gold: Math.round(def.gold * m) }; }
    if (this.dungeonEndless && this.dungeonWave >= 0) {
      const m = endlessFloorMult(floor);
      def = { ...def, hp: Math.round(def.hp * m), atk: Math.round(def.atk * endlessAtkMult(floor)),
        exp: Math.round(def.exp * m), gold: Math.round(def.gold * m) };
    }
    const battleAffixes: AffixId[] = ctx.affixes ?? poi.affixes ?? endlessAffixes;
    this.loadEnemyTextures([baseDef.id, ...(baseDef.summonId ? [baseDef.summonId] : [])]);
    if (battleAffixes.length) def = applyAffixes(def, battleAffixes);
    this.heroDotStacks = 0; this.heroDefBreak = 0; this.heroDefBreakTurns = 0;
    this.inBattle = true; this.battlePoi = poi; this.battleId++;
    // Stage 21 3차 [21-4]: 전투 결과 배너 요약용 실측값 초기화.
    this.battleStartedAt = performance.now(); this.battleKills = 0; this.battleMaxHit = 0;
    this.battleIsBoss = !!def.boss;
    this.battleKindShown = ctx.kind;
    this.syncBattleModeBadge(ctx, def.name);
    this.battleBgmHold = null;
    this.updateAudioScene();
    this.applyBattlePacing(); this.syncBattleSpeedHud();
    { const t = document.getElementById('toast'); if (t) t.style.display = 'none'; window.clearTimeout(this.toastTimer); } // F-08 no stale arrival toast in battle
    document.body.classList.add('battle');
    // foreground trees/rocks near the arena must not cover fighters/nameplates
    this.fadedDecor = this.decor.filter(img => img.active
      && Math.hypot(img.x - this.hero.x, img.y - this.hero.y) < 360);
    for (const img of this.fadedDecor) img.setAlpha(0.16);
    if (def.boss) {
      this.showRegionBanner(def.name, '보스 출현');
      this.cameras.main.flash(350, 255, 220, 160);
      this.shakeFx(220, 0.004);
    }
    for (const pp of this.pois) { pp.sprite.setVisible(false); pp.label.setVisible(false); pp.shadow?.setVisible(false); } // QA-023/R06: field POIs and their ground shadows must not overlap battle
    this.moveTarget = null; this.heroGauge = 30; this.queuedSkill = null;
    this.heroShield = 0; this.partyAtkBuff = 0;
    for (const f of this.followers) f.img.setVisible(false);
    // r102: 솜이 appears exactly once — in battle the deployed companion
    // ally is 솜이, so the field pet sprite stays hidden (no duplicate).
    this.pet.setVisible(false);
    this.cooldowns = {}; this.acting = false;
    this.heroStatsCache = this.stats();
    document.body.classList.add('in-battle');
    if (this.tutActive()) {
      this.clearTutorialSpot(true);
      if (this.save.tutorialStage === 'sc002_skill' && ctx.kind === 'field') {
        // SC-002 → SC-003 interaction: highlight the battle skill button (.skillBtn)
        window.setTimeout(() => {
          if (this.inBattle && this.save.tutorialStage === 'sc002_skill') this.showTutorialSkillSpot();
        }, 350);
      }
    }
    $('questChip').style.display = 'none';
    $('interactBtn').style.display = 'none';
    this.heroAnimState = ''; this.heroAnim('idle');
    const landscape = this.scale.width > this.scale.height;
    // QA-002: landscape height is short; pull foes closer and zoom out so
    // every ally and foe stays inside the view.
    // 2단계 P1: 좁은 세로 화면(320·360 CSS px)에서는 전투 HUD(좌상단 ATB·프로필, 우측 미니맵·지역 라벨)에
    // 보스·몬스터 본체가 가리지 않도록 전투 카메라만 최소 축소한다(필드 카메라·이동 구조 불변).
    const battleZoom = landscape ? 0.92
      : window.innerWidth <= 340 ? 0.78 : window.innerWidth <= 370 ? 0.86 : 0.98;
    this.cameras.main.zoomTo(battleZoom, 450);
    this.cameras.main.setFollowOffset(0, landscape ? 30 : -18);
    if (def.boss) audio.playSfx('boss_appear');
    // 2027-01-02: 특수 모드(bountyDaily/bountyWeekly/tower/rush/raid)는 보스여도 진입 토스트를 1회 반드시 띄운다.
    const entryToast = battleEntryToast({ kind: ctx.kind, label: ctx.label, monsterName: def.name, prevKind: prevBattleKind });
    if (entryToast) this.toast(entryToast);
    else if (!def.boss) this.toast(ctx.label ? `${ctx.label} · ${def.name}` : this.dungeonEndless && wave ? `무한 심연 ${floor}층 · ${def.name}` : wave ? wave.label : `${poi.elite ? '정예 ' : ''}${def.name} 무리와 전투!`);
    const n = ctx.count ?? wave?.count ?? poi.count ?? 1;
    this.foes = [];
    this.damageBoxes = [];
    // R03/R08: wider arc + deeper label stagger so adjacent nameplates
    // (135px wide) never overlap; formation clamped inside the current
    // region so a battle at the region edge cannot push foes off-camera.
    const battleRegion = this.currentRegion();
    const homes: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < n; i++) {
      const angle = -Math.PI / 2 + (i - (n - 1) / 2) * (n > 2 ? 0.92 : 1.5);
      const dist = landscape ? (def.boss ? 88 : 104) : (def.boss ? 100 : 132);
      // Hero-centred view estimate: worldView lags after teleports/zoom
      // transitions and pushed the boss under the ATB panel.
      const vw = this.cameras.main.worldView.width || this.scale.width;
      const view0 = { x: this.hero.x - vw / 2, right: this.hero.x + vw / 2 };
      homes.push({
        x: Phaser.Math.Clamp(this.hero.x + Math.cos(angle) * dist,
          Math.max(78, view0.x + 72),
          Math.min(WORLD_W - 78, view0.right - (landscape ? 72 : 108))),
        y: Phaser.Math.Clamp(this.hero.y + Math.sin(angle) * dist - (landscape ? 4 : 12),
          battleRegion.y0 + (def.boss ? 108 : 88), battleRegion.y1 - 72),
      });
    }
    // Edge clamping can stack two foes on one point; separate bodies by
    // at least 60px, pushing inward/downward inside the region.
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < homes.length; i++) {
        for (let j = i + 1; j < homes.length; j++) {
          const dx = homes[j].x - homes[i].x, dy = homes[j].y - homes[i].y;
          const d = Math.hypot(dx, dy);
          if (d >= 60) continue;
          const push = 60 - d;
          const ux = d > 0.01 ? dx / d : 1, uy = d > 0.01 ? dy / d : 0.45;
          homes[j].x = Phaser.Math.Clamp(homes[j].x + ux * push, 78, WORLD_W - 78);
          homes[j].y = Phaser.Math.Clamp(homes[j].y + uy * push,
            battleRegion.y0 + (def.boss ? 108 : 88), battleRegion.y1 - 72);
          if (Math.hypot(homes[j].x - homes[i].x, homes[j].y - homes[i].y) < 60) {
            homes[j].y = Phaser.Math.Clamp(homes[j].y + 44,
              battleRegion.y0 + (def.boss ? 108 : 88), battleRegion.y1 - 72);
          }
        }
      }
    }
    const placedBodies: Array<{ x: number; y: number; w: number; h: number }> = [];
    const heroBodyBox = this.charContentWorldBox(this.heroSprite, this.hero.x + this.heroSprite.x, this.hero.y + this.heroSprite.y);
    for (let i = 0; i < n; i++) {
      let fx = homes[i].x, fy = homes[i].y;
      // R02/R04: short drop-in at the home anchor; body, nameplate, HP bar
      // and shadow share one alpha lifecycle so none is visible alone.
      const sprite = this.makeMonsterChar(def, fx, fy - 44, def.boss ? 118 : poi.elite || wave?.elite ? 76 : 64,
        ['idle', 'attack', 'hit', 'defeat']).setDepth(5000 + fy);
      // 2단계 P1: 본체(아트 박스)가 전투 HUD·플레이어·다른 적 몸체에 가리지 않도록 최소 이동.
      // 이름표/HP 바(layoutBattleLabels)와 공격 연출은 바뀐 homeX/homeY 를 따른다.
      {
        const spot = this.avoidBodyHud(sprite, fx, fy, placedBodies, heroBodyBox, battleRegion);
        if (spot.x !== fx || spot.y !== fy) {
          fx = spot.x; fy = spot.y;
          sprite.setPosition(fx, fy - 44); sprite.setDepth(5000 + fy);
        }
        placedBodies.push(this.charContentWorldBox(sprite, fx, fy));
      }
      sprite.setAlpha(0);
      const shadow = this.add.ellipse(fx, fy + 2, def.boss ? 110 : 52, 16, 0x000000, 0.3).setDepth(4999 + fy);
      shadow.setData('foeShadow', true);
      shadow.setAlpha(0);
      const labelDy = n > 1 ? (i % 2) * 30 : 0;
      const affixPrefix = battleAffixes.length ? `★ ${battleAffixes.map(a => AFFIXES[a].name).join(' ')} ` : (poi.elite || wave?.elite ? '★ 정예 ' : '');
      const name = this.addNamePlate(fx, fy - (def.boss ? 132 : 72) + labelDy, `${affixPrefix}${def.name} Lv.${def.level}`, 22000);
      name.setAlpha(0);
      const bar = this.add.graphics().setDepth(22000);
      bar.setAlpha(0);
      const foe: Foe = { def, hp: def.hp, maxHp: def.hp, gauge: 10 + i * 8, acts: 0, sprite, bar, name, homeX: fx, homeY: fy, baseX: homes[i].x, baseY: homes[i].y, dead: false, labelDy, shield: 0, affixes: battleAffixes, dmgTakenMult: (def as MonsterDef & { dmgTakenMult?: number }).dmgTakenMult ?? 1, phaseIdx: -1, phaseAtkMult: 1, phaseSpdMult: 1, shadow };
      this.foes.push(foe);
      sprite.setInteractive({ useHandCursor: true });
      sprite.on('pointerdown', () => { this.focusFoe = this.foes.indexOf(foe); this.toast(`집중 대상: ${foe.def.name} (피해 +15%)`); });
      this.tweens.add({ targets: sprite, y: fy, alpha: 1, duration: 340, ease: 'Bounce.easeOut' });
      this.tweens.add({ targets: [name, shadow, bar], alpha: 1, duration: 300, delay: 50 });
    }
    // party companions join the battle
    this.allies = [];
    const deployed = COMPANIONS.filter(c => this.save.companions[c.id].recruited && this.save.companions[c.id].deployed);
    deployed.forEach((cdef, i) => {
      const cst = this.save.companions[cdef.id];
      const cs = companionStats(this.save.level, cdef.hpMult, cdef.atkMult, cdef.defMult, cdef.spd, cst.plus);
      const offsets: Array<[number, number]> = landscape ? [[-86, 8], [86, 8], [0, 48]] : [[-80, 16], [80, 16], [0, 82]];
      const ax0 = Phaser.Math.Clamp(this.hero.x + offsets[i][0], 64, WORLD_W - 64);
      const ay0 = Phaser.Math.Clamp(this.hero.y + offsets[i][1], battleRegion.y0 + 72, battleRegion.y1 - 60);
      const allySprite = this.makeChar(cdef.sprite, ax0, ay0, cdef.id === 'somi' ? 40 : 62,
        ['idle', 'attack', 'cast', 'hit', 'dodge', 'victory', 'defeat']).setDepth(5000 + ay0);
      let ax = ax0, ay = ay0;
      {
        const spot = this.avoidBodyHud(allySprite, ax0, ay0, placedBodies, heroBodyBox, battleRegion);
        if (spot.x !== ax || spot.y !== ay) {
          ax = spot.x; ay = spot.y; allySprite.setPosition(ax, ay); allySprite.setDepth(5000 + ay);
        }
        placedBodies.push(this.charContentWorldBox(allySprite, ax, ay));
      }
      const shadow = this.add.ellipse(ax, ay + 2, 44, 13, 0x000000, 0.3).setDepth(4999 + ay);
      const sprite = allySprite;
      const nameText = this.addNamePlate(ax, ay + 6, cdef.name, 22000);
      const bar = this.add.graphics().setDepth(22000);
      const hp = Math.min(Math.max(1, cst.hp), cs.maxHp);
      this.allies.push({ id: cdef.id, name: cdef.name, role: cdef.role, hp, maxHp: cs.maxHp,
        atk: cs.atk, def: cs.def, spd: cs.spd, gauge: 15 + i * 10, acts: 0, dead: false,
        sprite, bar, nameText, homeX: ax, homeY: ay, baseX: ax0, baseY: ay0, shadow });
    });
    if (def.boss) { this.shakeFx(350, 0.006); this.shockwave(this.hero.x, this.hero.y - 40, 0xff7a6b, 130); }
    // 승인 468b2222 전투 아이콘(스킬 skill/1~3 등)은 lazy 청크다 — 전투 시작 시 아직 없으면 받아서 버튼을 다시 그린다.
    if (!Object.keys(SKILL_ICON_DATA).length) {
      void loadSkillIcons().then(() => { if (Object.keys(SKILL_ICON_DATA).length) this.rebuildSkillButtons(); });
    }
    this.layoutBattleModeBadge();
    this.layoutBattleLabels();
    this.buildAtbIcons();
    this.refreshBattleUi();
    // 전투 카메라 zoomTo(450ms) 완료 후 도착한 시야 기준으로 본체 배치를 한 번 더 확정한다.
    const token = this.battleId;
    this.time.delayedCall(480, () => { if (this.inBattle && this.battleId === token) this.relayoutBattleBodies(); });
    // 카메라 follow lerp 가 시야를 마저 맞춘 뒤(≈1.3s) 한 번 더 확정 — 늦게 남은 ±2px 접촉까지 제거.
    this.time.delayedCall(1300, () => { if (this.inBattle && this.battleId === token) this.relayoutBattleBodies(); });
  }
  // 2단계 P1: 본체(아트) 박스 계산 — 프레임의 투명 패딩(좌우 34%씩, 위 30%·아래 6%)을 뺀 실제 그림 영역(월드 좌표).
  charContentWorldBox(sprite: Phaser.GameObjects.Sprite, wx: number, wy: number): { x: number; y: number; w: number; h: number } {
    const frac = this.charFrac.get(sprite.getData('charKey') as string) ?? 0.74;
    const w = sprite.displayWidth / 1.68;
    const h = sprite.displayHeight * frac;
    const bottom = wy - 0.06 * h;
    return { x: wx - w / 2, y: bottom - h, w, h };
  }
  // 2단계 P1: 몬스터·보스·동료 본체가 전투 HUD(프로필·화폐·미니맵·지역 라벨·조작/스킬 버튼·ATB·nav)나
  // 플레이어·다른 몬스터 몸체에 가리지 않도록, 가까운 후보 오프셋 중 처음 겹치지 않는 자리를 고른다.
  // 전투 화면 안에서만 최소 이동하고(필드 이동·월드 구조 불변), 자리를 못 찾으면 원래 위치를 유지한다.
  avoidBodyHud(sprite: Phaser.GameObjects.Sprite, homeX: number, homeY: number,
               placed: Array<{ x: number; y: number; w: number; h: number }>, heroBox: { x: number; y: number; w: number; h: number },
               region: { y0: number; y1: number }): { x: number; y: number } {
    const view = this.cameras.main.worldView;
    const iw = window.innerWidth, ih = window.innerHeight;
    if (!view.width || !iw || !ih) return { x: homeX, y: homeY };
    const sx = iw / view.width, sy = ih / Math.max(1, view.height);
    const blockers: Array<{ x: number; y: number; w: number; h: number }> = [heroBox, ...placed];
    for (const id of ['profile', 'currency', 'minimapWrap', 'regionLabel', 'quickLeft', 'quickRight', 'atbWrap', 'questChip', 'interactBtn', 'nav', 'battleModeBadge']) {
      const el = document.getElementById(id);
      if (!el) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      blockers.push({ x: view.x + r.left / sx, y: view.y + r.top / sy, w: r.width / sx, h: r.height / sy });
    }
    const frac = this.charFrac.get(sprite.getData('charKey') as string) ?? 0.74;
    const w = sprite.displayWidth / 1.68, h = sprite.displayHeight * frac;
    const boxAt = (wx: number, wy: number) => ({ x: wx - w / 2, y: wy - 0.06 * h - h, w, h });
    // 3 CSS px 여유(PAD)를 두고 검사해 카메라 lerp 잔차(±2px)·반올림 접촉까지 피한다.
    const padX = 3 / sx, padY = 3 / sy;
    const ovl = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
      Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > -padX && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > -padY;
    const ok = (wx: number, wy: number) => {
      const b = boxAt(wx, wy);
      if (b.x < view.x + 2 || b.x + b.w > view.right - 2 || b.y < view.y + 2 || b.y + b.h > view.bottom - 2) return false;
      if (b.y < region.y0 + 8 || wy > region.y1 - 40) return false;
      for (const o of blockers) if (ovl(b, o)) return false;
      return true;
    };
    if (ok(homeX, homeY)) return { x: homeX, y: homeY };
    const steps = [4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80, 84, 88, 92, 96];
    const cands: Array<[number, number, number]> = [];
    for (const ay of [0, ...steps, ...steps.map(v => -v)])
      for (const ax of [0, ...steps, ...steps.map(v => -v)])
        cands.push([Math.abs(ax) + Math.abs(ay) + (ax < 0 ? 0.5 : 0), ax, ay]);
    cands.sort((a, b) => a[0] - b[0]);
    for (const [, ax, ay] of cands) {
      if (ax === 0 && ay === 0) continue;
      const nx = homeX + ax / sx, ny = homeY + ay / sy;
      if (ok(nx, ny)) return { x: nx, y: ny };
    }
    return { x: homeX, y: homeY };
  }
  // 전투 카메라 zoomTo 완료 뒤 본체 배치를 기준 위치(baseX/baseY)에서 다시 계산해 확정한다.
  relayoutBattleBodies(): void {
    const view = this.cameras.main.worldView;
    if (!view.width || !window.innerWidth || !window.innerHeight) return;
    const battleRegion = this.currentRegion();
    const heroBox = this.charContentWorldBox(this.heroSprite, this.hero.x + this.heroSprite.x, this.hero.y + this.heroSprite.y);
    const placed: Array<{ x: number; y: number; w: number; h: number }> = [];
    let changed = false;
    for (const f of this.foes) {
      if (f.dead || !f.sprite || !f.sprite.active) continue;
      const bx = f.baseX ?? f.homeX, by = f.baseY ?? f.homeY;
      const spot = this.avoidBodyHud(f.sprite, bx, by, placed, heroBox, battleRegion);
      if (Math.abs(f.homeX - spot.x) > 0.01 || Math.abs(f.homeY - spot.y) > 0.01) {
        f.homeX = spot.x; f.homeY = spot.y;
        f.sprite.setPosition(spot.x, spot.y); f.sprite.setDepth(5000 + spot.y);
        f.shadow?.setPosition(spot.x, spot.y + 2); f.shadow?.setDepth(4999 + spot.y);
        changed = true;
      }
      placed.push(this.charContentWorldBox(f.sprite, spot.x, spot.y));
    }
    for (const a of this.allies) {
      if (a.dead || !a.sprite || !a.sprite.active) continue;
      const bx = a.baseX ?? a.homeX, by = a.baseY ?? a.homeY;
      const spot = this.avoidBodyHud(a.sprite, bx, by, placed, heroBox, battleRegion);
      if (Math.abs(a.homeX - spot.x) > 0.01 || Math.abs(a.homeY - spot.y) > 0.01) {
        a.homeX = spot.x; a.homeY = spot.y;
        a.sprite.setPosition(spot.x, spot.y); a.sprite.setDepth(5000 + spot.y);
        a.shadow?.setPosition(spot.x, spot.y + 2); a.shadow?.setDepth(4999 + spot.y);
        changed = true;
      }
      placed.push(this.charContentWorldBox(a.sprite, spot.x, spot.y));
    }
    if (changed) { this.layoutBattleLabels(); this.refreshBattleUi(); }
  }
  // R03: choose each foe nameplate row so its box overlaps neither the
  // hero, allies, nor another foe nameplate. Rows are offsets from the
  // feet anchor; the HP bar follows the chosen row in refreshBattleUi.
  hudWorldBoxes(): Array<{ x: number; y: number; w: number; h: number }> {
    const view = this.cameras.main.worldView;
    if (!view.width || !window.innerWidth) return [];
    const sx = view.width / window.innerWidth;
    const sy = view.height / Math.max(1, window.innerHeight);
    const boxes: Array<{ x: number; y: number; w: number; h: number }> = [];
    for (const id of ['profile', 'atbWrap', 'currency', 'minimapWrap', 'regionLabel', 'quickLeft', 'quickRight', 'nav', 'questChip', 'interactBtn', 'battleModeBadge']) {
      const el = document.getElementById(id);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      boxes.push({ x: view.x + r.left * sx, y: view.y + r.top * sy,
        w: r.width * sx, h: r.height * sy });
    }
    return boxes;
  }
  foeLabelY(f: Foe): number { return f.homeY - (f.def.boss ? 132 : 72) + (f.labelDy ?? 0); }
  // R04/R08: 이름표/HP 바 중심 X는 카메라 뷰 안으로 클램프하고, 스프라이트 앵커에서 ±48 월드px 을 넘지 않는다.
  // BTL-R134-04: 세로 화면의 오른쪽 스킬 버튼 열(46px+8px+8px)은 이름표 금지 영역.
  clampBattleLabelX(x: number, width: number): number {
    const view = this.cameras.main.worldView;
    if (!view.width || view.width <= width + 4) return x;
    const cssRatio = this.scale.width / Math.max(1, window.innerWidth);
    const rightInset = this.scale.height > this.scale.width
      ? 68 * cssRatio / Math.max(0.5, this.cameras.main.zoom) : 2;
    const clamped = Phaser.Math.Clamp(x, view.x + width / 2 + 2,
      view.right - rightInset - width / 2);
    return Phaser.Math.Clamp(clamped, x - 48, x + 48);
  }
  layoutBattleLabels(): void {
    type Box = { x: number; y: number; w: number; h: number };
    const k = this.cssK();
    const view = this.cameras.main.worldView;
    const hw = Math.max(this.heroName?.width ?? 0, PLATE.hpW * k);
    const hh = (this.heroName?.height ?? 21) + (PLATE.gap + PLATE.hpH) * k;
    const placed: Box[] = [
      { x: this.hero.x - 34, y: this.hero.y - 74, w: 68, h: 104 },
      // 승인 .actor .name/.hp 실제 박스(이름표+HP 바) — 적·동료 이름표가 플레이어 HP 바를 덮지 않게.
      { x: this.hero.x - hw / 2, y: this.hero.y + 6, w: hw, h: hh },
      ...this.allies.map(a => {
        const aw = Math.max(a.nameText.width, PLATE.hpW * k);
        const ah = a.nameText.height + (PLATE.gap + PLATE.hpH) * k;
        return { x: a.homeX - aw / 2, y: a.homeY + 6, w: aw, h: ah };
      }),
      // HUD no-entry zones: DOM rects (profile, attack-order panel,
      // minimap/currency, battle buttons, bottom nav, quest bar, interact button)
      // converted to world coordinates so nameplates never slide under the HUD.
      ...this.hudWorldBoxes(),
    ];
    // HOLD 320×568: ATB 패널(약 73 CSS px)이 보스 이름표 자리를 덮는 소형 화면에서는
    // ATB 하단 아래까지 행 후보를 넓힌다(기존 ±60px 로는 빈 자리를 찾지 못했다).
    // 다수 적 전투에서는 행만으로 좁은 화면에서 겹치므로 가로 후보도 함께 본다 — 후보 X는
    // refreshBattleUi 와 동일한 clampBattleLabelX 결과를 기준으로 계산해 실제 렌더 위치와 일치시킨다.
    const rows = [0, -30, 30, -60, 60, -90, 90, -120, 120, -150, 150, -180, 180, -210, 210, -240, 240];
    const dxs = [0, -24, 24, -48, 48];
    for (const f of this.foes) {
      if (f.dead || !f.name.active) continue;
      const w = Math.max(f.name.width, PLATE.hpFoeW * k);
      const bh = f.name.height + (PLATE.gap + PLATE.hpH) * k;
      const baseY = f.homeY - (f.def.boss ? 132 : 72);
      const baseLx = this.clampBattleLabelX(f.homeX, w);
      let bestDy = 0, bestLx = baseLx, bestOverlap = Infinity;
      for (const dy of rows) {
        for (const dx of dxs) {
          const lx = view.width > 0 ? Phaser.Math.Clamp(baseLx + dx, view.x + w / 2 + 2, view.right - w / 2 - 2) : baseLx + dx;
          const box: Box = { x: lx - w / 2, y: baseY + dy, w, h: bh };
          // 화면 밖으로 나가는 후보는 제외(안 보이는 위치가 '무겹침'으로 선택되지 않게).
          if (view.width > 0 && (box.y < view.y + 2 || box.y + box.h > view.bottom - 2
            || box.x < view.x + 2 || box.x + box.w > view.right - 2)) continue;
          let overlapArea = 0;
          for (const b of placed) {
            const ox = Math.min(box.x + box.w, b.x + b.w) - Math.max(box.x, b.x);
            const oy = Math.min(box.y + box.h, b.y + b.h) - Math.max(box.y, b.y);
            if (ox > 0 && oy > 0) overlapArea += ox * oy;
          }
          if (overlapArea < bestOverlap) { bestOverlap = overlapArea; bestDy = dy; bestLx = lx; }
          if (overlapArea === 0) break;
        }
        if (bestOverlap === 0) break;
      }
      f.labelDy = bestDy; f.labelLx = bestLx;
      placed.push({ x: bestLx - w / 2, y: baseY + bestDy, w, h: bh });
    }
  }
  buildAtbIcons(): void {
    const track = $('atbTrack'); track.innerHTML = '';
    const mkUnit = (id: string, src: string, foe = false) => {
      const unit = document.createElement('span');
      unit.className = 'atbUnit'; unit.id = id;
      const img = document.createElement('img');
      img.className = 'atbIcon' + (foe ? ' foe' : ''); img.src = src;
      const badge = document.createElement('span');
      badge.className = 'atbBadge'; badge.textContent = '-';
      unit.appendChild(img); unit.appendChild(badge);
      track.appendChild(unit);
      return unit;
    };
    mkUnit('atb-hero', this.heroPortraitUrl());
    this.allies.forEach((a, i) => {
      const unit = mkUnit(`atb-ally-${i}`, a.id === 'ria' ? compRia : a.id === 'kai' ? compKai : compSomi);
      (unit.querySelector('.atbIcon') as HTMLElement).style.borderColor = '#7ac7ff';
    });
    this.foes.forEach((f, i) => {
      const unit = mkUnit(`atb-foe-${i}`, bEnemySpriteUrl(f.def.id), true);
      const img = unit.querySelector('.atbIcon') as HTMLImageElement;
      img.onerror = () => { img.onerror = null; img.src = ({ 'foe-slime': foeSlime, 'foe-slime-b': foeSlimeB, 'foe-shroom': foeShroom, 'foe-shroom-b': foeShroomB, 'foe-wolf': foeWolf, 'foe-wolf-b': foeWolfB, 'boss-ent': bossEnt, 'boss-ent-b': bossEntB,
        'foe-goblin': foeGoblin, 'foe-goblin-b': foeGoblinB, 'foe-plant': foePlant, 'foe-plant-b': foePlantB, 'foe-skeleton': foeSkeleton, 'foe-skeleton-b': foeSkeletonB,
        'boss-golem': bossGolem, 'boss-golem-b': bossGolemB, 'boss-lich': bossLich, 'boss-abyss': bossAbyss, 'boss-abyss-b': bossAbyssB, 'boss-ice-golem': bossIceGolem, 'boss-ice-golem-b': bossIceGolemB, 'boss-sand-lich-b': bossSandLichB, 'foe-ember-spirit': FoeEmberSpirit, 'foe-spark-imp': FoeSparkImp, 'foe-molten-golem': FoeMoltenGolem, 'foe-anvil-guardian': FoeAnvilGuardian, 'foe-forge-foreman': FoeForgeForeman, 'boss-forge-colossus': BossForgeColossus, 'foe-lightning-spirit': FoeLightningSpirit, 'foe-lightning-rod-statue': FoeLightningRodStatue, 'foe-storm-falcon': FoeStormFalcon, 'foe-gale-titan': FoeGaleTitan, 'foe-thunder-drummer': FoeThunderDrummer, 'boss-eye-of-storm': BossEyeOfStorm, 'foe-judgement-eye': FoeJudgementEye, 'foe-prime-hound': FoePrimeHound, 'foe-rune-statue': FoeRuneStatue, 'foe-oath-knight': FoeOathKnight, 'foe-star-priest': FoeStarPriest, 'boss-prime-rune-lord': BossPrimeRuneLord, 'boss-astel-shadow': BossAstelShadow, 'boss-chaos-echo': BossChaosEcho, 'foe-desert-bandit': FoeDesertBandit, 'foe-desert-sand-spirit': FoeDesertSandSpirit, 'foe-desert-mummy': FoeDesertMummy, 'foe-desert-scorpion': FoeDesertScorpion, 'foe-desert-scarab': FoeDesertScarab, 'boss-dune-lich': BossDuneLich, 'foe-frost-fox': FoeFrostFox, 'foe-blizzard-wisp': FoeBlizzardWisp, 'foe-snow-yeti': FoeSnowYeti, 'foe-glacier-bat': FoeGlacierBat, 'foe-icicle-golem': FoeIcicleGolem, 'boss-frost-giant': BossFrostGiant, 'foe-chain-knight': FoeChainKnight, 'foe-bat-swarm': FoeBatSwarm, 'foe-abyss-gargoyle': FoeAbyssGargoyle, 'foe-shadow-mage': FoeShadowMage, 'foe-abyss-leech': FoeAbyssLeech, 'foe-gaze-horror': FoeGazeHorror, 'boss-abyss-lord': BossAbyssLord, 'foe-canyon-lizard': FoeCanyonLizard, 'foe-stone-golem': FoeStoneGolem, 'foe-rock-harpy': FoeRockHarpy, 'foe-canyon-hawk': FoeCanyonHawk, 'foe-canyon-ibex': FoeCanyonIbex, 'foe-magma-beetle': FoeMagmaBeetle, 'boss-canyon-titan': BossCanyonTitan, 'foe-armor-wraith': FoeArmorWraith, 'foe-ghost-butler': FoeGhostButler, 'foe-raven-knight': FoeRavenKnight, 'foe-phantom-hound': FoePhantomHound, 'foe-candle-wisp': FoeCandleWisp, 'foe-broken-bell': FoeBrokenBell, 'foe-dusk-idol': FoeDuskIdol, 'boss-ruins-lord': BossRuinsLord, 'foe-zodiac-lion': FoeZodiacLion, 'foe-star-wisp': FoeStarWisp, 'foe-sky-griffin': FoeSkyGriffin, 'foe-meteor-elemental': FoeMeteorElemental, 'foe-sky-whale': FoeSkyWhale, 'foe-crystal-wyvern': FoeCrystalWyvern, 'foe-constellation-keeper': FoeConstellationKeeper, 'foe-crystal-golem': FoeCrystalGolem, 'boss-star-warden': BossStarWarden } as Record<string, string>)[f.def.sprite] ?? foeSlime; };
    });
    $('atbLabel').textContent = this.dungeonWave >= 0 ? (this.dungeonEndless ? `무한 심연 ${this.dungeonWave + 1}층` : `${DUNGEON_WAVES[this.dungeonWave].label} (${this.dungeonWave + 1}/5)`) : this.battlePoi?.kind === 'boss' ? `보스전 — ${this.foes[0]?.def.name ?? ''}` : '공격 순서';
  }
  refreshBattleUi(): void {
    this.drawHeroHpBar();
    this.layoutBattleLabels();
    const track = $('atbTrack');
    const w = track.clientWidth || 300;
    const heroIcon = $('atb-hero');
    if (heroIcon) heroIcon.style.left = `${12 + (this.heroGauge / 100) * (w - 24)}px`;
    // R04/R08: nameplate + HP bar share the home (feet) anchor, never the
    // lunging sprite position, and the label centre is clamped inside the
    // camera view so edge battles cannot clip it. The sprite and shadow
    // stay at home; only the label shifts, by at most half its width.
    this.foes.forEach((f, i) => {
      const el = document.getElementById(`atb-foe-${i}`);
      if (el) { el.style.left = `${12 + (f.gauge / 100) * (w - 24)}px`; el.style.opacity = f.dead ? '0.25' : '1'; }
      f.bar.clear();
      if (!f.dead && f.name.active) {
        const bw = PLATE.hpFoeW;
        const fw = Math.max(f.name.width, PLATE.hpFoeW * this.cssK());
        const lx = f.labelLx ?? this.clampBattleLabelX(f.homeX, fw);
        const ny = this.foeLabelY(f);
        f.name.setPosition(lx, ny);
        this.drawHpBar(f.bar, lx, ny + f.name.height + PLATE.gap * this.cssK(), bw, f.hp / f.maxHp, PLATE.hpFoe);
      }
    });
    this.allies.forEach((a, i) => {
      const el = document.getElementById(`atb-ally-${i}`);
      if (el) { el.style.left = `${12 + (a.gauge / 100) * (w - 24)}px`; el.style.opacity = a.dead ? '0.25' : '1'; }
      a.bar.clear();
      if (!a.dead) {
        const bw = PLATE.hpW;
        const lx = this.clampBattleLabelX(a.homeX, Math.max(a.nameText.width, PLATE.hpW * this.cssK()));
        const ny = a.homeY + 6;
        a.nameText.setPosition(lx, ny);
        this.drawHpBar(a.bar, lx, ny + a.nameText.height + PLATE.gap * this.cssK(), bw, a.hp / a.maxHp, PLATE.hpHero);
      }
    });
    for (const sk of this.equippedSkills()) {
      const btn = document.getElementById(`skill-${sk.id}`) as HTMLButtonElement | null;
      if (!btn) continue;
      const cd = this.cooldowns[sk.id] ?? 0;
      const cdEl = btn.querySelector('.cd') as HTMLElement;
      cdEl.style.display = cd > 0 ? 'flex' : 'none';
      cdEl.textContent = cd > 0 ? String(Math.ceil(cd)) : '';
      // Disabled iff MP short OR cooldown running (matches queueSkill
      // guards, which stay as the logic layer). Visual states differ:
      // .noMp flags the MP cost, .onCooldown keeps the dark .cd overlay
      // with remaining seconds; both classes can apply at once.
      btn.disabled = this.save.mp < sk.mp || cd > 0;
      btn.classList.toggle('noMp', this.save.mp < sk.mp);
      btn.classList.toggle('onCooldown', cd > 0);
      btn.setAttribute('aria-disabled', String(btn.disabled));
      btn.classList.toggle('queued', this.queuedSkill === sk.id);
    }
    const basic = document.getElementById('skill-basic');
    basic?.classList.toggle('queued', this.queuedSkill === 'basic');
    this.refreshHud();
    // attack order: rank by time until gauge fills; 1 = next, highlighted
    const eta = (gauge: number, spd: number) => (100 - gauge) / Math.max(1, spd * 0.55);
    const order: Array<{ id: string; name: string; eta: number }> = [
      { id: 'atb-hero', name: '토미', eta: eta(this.heroGauge, this.stats().spd) },
      ...this.allies.filter(a => !a.dead).map((a) => ({ id: `atb-ally-${this.allies.indexOf(a)}`, name: a.name, eta: eta(a.gauge, a.spd) })),
      ...this.foes.filter(f => !f.dead).map((f) => ({ id: `atb-foe-${this.foes.indexOf(f)}`, name: f.def.name, eta: eta(f.gauge, f.def.spd) })),
    ].sort((a, b) => a.eta - b.eta);
    order.forEach((o, rank) => {
      const el = document.getElementById(o.id);
      if (!el) return;
      el.classList.toggle('next', rank === 0);
      const tw = ($('atbTrack') as HTMLElement | null)?.clientWidth ?? 200;
      const slot = order.length > 1 ? (tw - 24) / (order.length - 1) : 24;
      const unitSize = Math.max(14, Math.min(20, slot - 4));
      el.style.width = `${unitSize}px`; el.style.height = `${unitSize}px`;
      const iconEl = el.querySelector('.atbIcon') as HTMLElement | null;
      if (iconEl) { iconEl.style.width = `${unitSize}px`; iconEl.style.height = `${unitSize}px`; }
      el.style.left = `${order.length > 1 ? 12 + (rank / (order.length - 1)) * (tw - 24) : tw / 2}px`;
      el.style.zIndex = rank === 0 ? '3' : '1';
      const badge = el.querySelector('.atbBadge');
      if (badge) badge.textContent = String(rank + 1);
    });
    const nextEl = document.getElementById('atbNext');
    if (nextEl) nextEl.textContent = order.length ? `다음 차례: ${order[0].name}` : '';
  }
  queueSkill(id: string): void {
    if (!this.inBattle) return;
    audio.unlock();
    if (this.save.tutorialStage === 'sc002_skill' && id !== 'basic' && this.tutorialSpot?.kind === 'dom') {
      this.tutorialSkillUsed = true;
      this.clearTutorialSpot(); // spotlight on .skillBtn cleared once the skill is queued
    }
    if (id !== 'basic') {
      const sk = SKILLS.find(k => k.id === id)!;
      if ((this.cooldowns[id] ?? 0) > 0) { this.toast(`${sk.name} 재사용 대기 중`); return; }
      if (this.save.mp < sk.mp) { this.toast('마나가 부족하다'); return; }
    }
    this.queuedSkill = id;
    audio.playSfx('ui_tap');
    this.refreshBattleUi();
  }
  damageNumber(x: number, y: number, text: string, color = '#ffffff', big = false): void {
    text = fmtTextNums(text); // F-03/F-07 comma formatting
    // R05: bounding-box lane allocation. Simultaneous numbers (damage,
    // crit, thorns, shield, DoT) try deterministic offsets around the
    // anchor and take the first slot that overlaps no live number, so
    // they stay individually readable at 1x and 3x. Values, timing and
    // combat order are unchanged.
    const now = this.time.now;
    this.damageBoxes = this.damageBoxes.filter(b => b.until > now);
    const estW = Math.max(34, text.length * (big ? 19 : 13.5));
    const estH = big ? 64 : 30; // includes the crit caption above big hits
    const slots: Array<[number, number]> = [[0, 0], [-56, -30], [56, -30],
      [-64, 34], [64, 34], [0, -64], [-70, -96], [70, -96], [0, 72],
      [-116, -30], [116, -30], [0, -128], [-116, 40], [116, 40]];
    // Keep numbers inside the visible field, clear of the top HUD/ATB
    // panel and the bottom nav, even when lanes push them outward.
    const view = this.cameras.main.worldView;
    const clampX = (cx: number) => view.width > estW + 8
      ? Phaser.Math.Clamp(cx, view.x + estW / 2 + 4, view.right - estW / 2 - 4) : cx;
    const clampY = (cy: number) => view.height > 360
      ? Phaser.Math.Clamp(cy, view.y + 214, view.bottom - 196) : cy;
    let px = clampX(x), py = clampY(y), bestOverlap = Infinity;
    for (const [dx, dy] of slots) {
      const cx = clampX(x + dx), cy = clampY(y + dy);
      let overlapArea = 0;
      const obstacles = [...this.damageBoxes,
        ...this.foes.filter(f => !f.dead).map(f => ({ x: f.name.x, y: f.name.y + 12, w: f.name.width + 16, h: 44 })),
        ...this.allies.filter(a => !a.dead).map(a => ({ x: a.nameText.x, y: a.nameText.y + 12, w: a.nameText.width + 16, h: 44 }))];
      for (const b of obstacles) {
        const ox = (b.w + estW) / 2 + 4 - Math.abs(b.x - cx);
        const oy = (b.h + estH) / 2 + 2 - Math.abs(b.y - cy);
        if (ox > 0 && oy > 0) overlapArea += ox * oy;
      }
      if (overlapArea < bestOverlap) { bestOverlap = overlapArea; px = cx; py = cy; }
      if (overlapArea === 0) break;
    }
    this.damageBoxes.push({ x: px, y: py, w: estW, h: estH, until: now + 780 });
    const t = this.add.text(px, py, text, {
      fontFamily: '"Pretendard Variable", Pretendard, "Malgun Gothic", sans-serif', fontSize: big ? '30px' : '21px', fontStyle: '600',
      color, stroke: '#20140a', strokeThickness: 5,
    }).setOrigin(0.5).setDepth(23000).setScale(big ? 1.35 : 1.15);
    this.tweens.add({ targets: t, scale: big ? 1.1 : 1, duration: 130, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, y: py - 68, alpha: 0, duration: 880, delay: 90, onComplete: () => t.destroy() });
    if (big && /^[\d,]+$/.test(text)) {
      const c = this.add.text(px, py - 34, '치명타!', {
        fontFamily: '"Pretendard Variable", Pretendard, "Malgun Gothic", sans-serif', fontSize: '15px', fontStyle: '600',
        color: '#ffd93d', stroke: '#20140a', strokeThickness: 4,
      }).setOrigin(0.5).setDepth(23000);
      this.tweens.add({ targets: c, y: py - 92, alpha: 0, duration: 820, onComplete: () => c.destroy() });
    }
  }
  slashFx(x: number, y: number, color = 0xffe9b0, big = false): void {
    for (let k = 0; k < (big ? 2 : 1); k++) {
      const arc = this.fxTrack(this.add.graphics().setDepth(5900));
      arc.lineStyle(big ? 10 : 7, color, 0.95);
      arc.beginPath(); arc.arc(x, y, (big ? 56 : 42) + k * 16, -0.5 + k * 0.9, 2.1 + k * 0.9, false); arc.strokePath();
      arc.setPosition(x, y); arc.setScale(0.7);
      this.tweens.add({ targets: arc, alpha: 0, scale: 1.45, angle: big ? 26 : 14, duration: 280,
        ease: 'Quad.easeOut', onComplete: () => this.fxDrop(arc) });
    }
    this.burst(x, y, color, big ? 22 : 11, big ? 190 : 130, 420);
    if (big) this.shockwave(x, y, color, 92);
  }
  // ---------- Stage 21 batch2 [21-4]: tracked VFX plumbing ----------
  // Every effect object created for skills / boss patterns is registered here
  // so endBattleCleanup can destroy it and stop its tweens (0 leaked objects).
  fxTrack<T extends Phaser.GameObjects.GameObject>(obj: T): T { this.fxObjects.add(obj); return obj; }
  fxDrop(obj: Phaser.GameObjects.GameObject | null | undefined): void {
    if (!obj || !this.fxObjects.has(obj)) return;
    this.fxObjects.delete(obj);
    (obj as unknown as { destroy: () => void }).destroy();
  }
  clearBattleFx(): void {
    for (const obj of [...this.fxObjects]) {
      this.fxObjects.delete(obj);
      this.tweens.killTweensOf(obj as object);
      try { (obj as unknown as { destroy: () => void }).destroy(); } catch { /* already destroyed */ }
    }
    this.fxObjects.clear();
  }
  fxWait(ms: number): Promise<void> {
    return new Promise(resolve => { this.time.delayedCall(Math.max(1, ms), () => resolve()); });
  }
  private fxGfx(depth = 5950): Phaser.GameObjects.Graphics { return this.fxTrack(this.add.graphics().setDepth(depth + 16000)); }
  private fxCircle(x: number, y: number, r: number, color: number, alpha = 1, depth = 5960): Phaser.GameObjects.Arc {
    return this.fxTrack(this.add.circle(x, y, r, color, alpha).setDepth(depth + 16000));
  }
  private fxRing(x: number, y: number, r: number, color: number, thickness = 4, alpha = 0.9, depth = 5940): Phaser.GameObjects.Arc {
    return this.fxTrack(this.add.circle(x, y, r, color, 0).setStrokeStyle(thickness, color, alpha).setDepth(depth + 16000));
  }
  private fxStroke(g: Phaser.GameObjects.Graphics, pts: Array<[number, number]>, close = false): void {
    if (!pts.length) return;
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    if (close) g.closePath();
    g.strokePath();
  }
  private fxFill(g: Phaser.GameObjects.Graphics, pts: Array<[number, number]>): void {
    if (pts.length < 3) return;
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath(); g.fillPath();
  }
  private fxPoly(cx: number, cy: number, r: number, sides: number, rot = -Math.PI / 2): Array<[number, number]> {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < sides; i++) { const a = rot + (i * Math.PI * 2) / sides; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return pts;
  }
  private fxStar(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, points: number, inner = 0.45, rot = -Math.PI / 2): void {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < points * 2; i++) { const a = rot + (Math.PI * i) / points; const rr = i % 2 === 0 ? r : r * inner; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    this.fxFill(g, pts);
  }
  private fxArrow(g: Phaser.GameObjects.Graphics, x1: number, y1: number, x2: number, y2: number, head = 10): void {
    const a = Math.atan2(y2 - y1, x2 - x1);
    this.fxStroke(g, [[x1, y1], [x2, y2]]);
    this.fxFill(g, [[x2, y2], [x2 - Math.cos(a - 0.5) * head, y2 - Math.sin(a - 0.5) * head], [x2 - Math.cos(a + 0.5) * head, y2 - Math.sin(a + 0.5) * head]]);
  }
  private fxSparks(x: number, y: number, color: number, count: number, speed: number, life: number,
                   opts: { angle?: number; spread?: number; gravity?: number; depth?: number; size?: number } = {}): void {
    const n = Math.max(1, Math.round(count * this.particleScale()));
    for (let i = 0; i < n; i++) {
      const a = opts.angle !== undefined ? opts.angle + (Math.random() - 0.5) * (opts.spread ?? 0.6) : Math.random() * Math.PI * 2;
      const d = speed * (0.35 + Math.random() * 0.8);
      const c = this.fxCircle(x, y, (opts.size ?? 3) * (0.65 + Math.random() * 0.7), color, 0.95, opts.depth ?? 5955);
      this.tweens.add({ targets: c, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d + (opts.gravity ?? 26), alpha: 0, scale: 0.3,
        duration: life * (0.7 + Math.random() * 0.55), ease: 'Quad.easeOut', onComplete: () => this.fxDrop(c) });
    }
  }
  private fxDoubleRing(x: number, y: number, color: number, accent: number, radius: number, dur = 360): void {
    const r1 = this.fxRing(x, y, radius * 0.35, color, 4, 0.9, 5945);
    this.tweens.add({ targets: r1, scale: 1 / 0.35, alpha: 0, duration: dur, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(r1) });
    const r2 = this.fxRing(x, y, radius * 0.2, accent, 2, 0.9, 5946);
    this.tweens.add({ targets: r2, scale: 1 / 0.2, alpha: 0, duration: dur + 70, delay: 60, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(r2) });
  }
  // Per-target impact for the active skill: shape + colour come from the
  // skill's own VFX spec (the old re-used slash arc is no longer used here).
  skillImpactFx(sk: SkillDef, x: number, y: number, crit: boolean): void {
    const spec = skillVfxFor(sk.id, sk.classId);
    const r = crit ? 1.35 : 1;
    const ring = this.fxRing(x, y, 12, spec.color, 3, 0.9, 5958);
    this.tweens.add({ targets: ring, scale: 2.4 + (crit ? 0.5 : 0), alpha: 0, duration: 240, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(ring) });
    const g = this.fxGfx(5962).setPosition(x, y);
    g.fillStyle(spec.accent, 0.95);
    if (spec.shape === 'cross' || spec.shape === 'sigil') {
      g.fillRect(-3 * r, -15 * r, 6 * r, 30 * r); g.fillRect(-15 * r, -3 * r, 30 * r, 6 * r);
    } else if (spec.shape === 'star') {
      this.fxStar(g, 0, 0, 17 * r, 4, 0.28);
    } else if (spec.shape === 'hex') {
      this.fxStar(g, 0, 0, 16 * r, 6, 0.5);
    } else if (spec.shape === 'arrow') {
      this.fxFill(g, [[14 * r, 0], [-6 * r, -6 * r], [-2 * r, 0], [-6 * r, 6 * r]]);
    } else if (spec.shape === 'shard') {
      this.fxFill(g, [[15 * r, 0], [-3 * r, -5 * r], [-10 * r, 0], [-3 * r, 5 * r]]);
    } else if (spec.shape === 'trap') {
      g.lineStyle(3, spec.accent, 0.95); g.strokeCircle(0, 0, 14 * r); this.fxStar(g, 0, 0, 9 * r, 8, 0.5);
    } else {
      this.fxStar(g, 0, 0, 15 * r, 5, 0.45);
    }
    g.setScale(0.6);
    this.tweens.add({ targets: g, scale: crit ? 1.9 : 1.5, angle: 30, alpha: 0, duration: 250, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
    this.fxSparks(x, y, spec.color, crit ? 9 : 6, crit ? 120 : 95, 320, { size: 2.6 });
    if (crit) this.fxSparks(x, y, spec.accent, 4, 70, 340, { size: 2 });
  }
  // Stage 21 batch2 [21-4]: per-skill VFX. 32 active skills (4 classes × 8)
  // each get their own shape + palette + motion instead of one shared slash arc.
  // All objects are tracked (fxObjects) and every timer waits on the scaled
  // scene clock, so ×1/×1.5/×2 battle speed and hit-stop apply naturally and
  // endBattleCleanup removes everything with 0 leaks.
  async playSkillVfx(sk: SkillDef, hx: number, hy: number, targets: Array<{ x: number; y: number }>): Promise<void> {
    const spec = skillVfxFor(sk.id, sk.classId);
    const id = this.battleId;
    const live = () => this.inBattle && this.battleId === id;
    const ts = targets.length ? targets : [{ x: hx + 70, y: hy - 30 }];
    const tx = ts[0].x, ty = ts[0].y;
    const ang = Math.atan2(ty - hy, tx - hx);
    this.lastSkillVfx = { id: sk.id, kind: spec.kind, shape: spec.shape, color: spec.color, at: this.time.now };
    const C = spec.color, A = spec.accent;
    switch (spec.kind) {
      case 'whirlRing': {
        const g = this.fxGfx(5960).setPosition(tx, ty - 10);
        for (let k = 0; k < 3; k++) {
          g.lineStyle(9 - k * 2.5, k === 1 ? A : C, 0.95 - k * 0.15);
          g.beginPath(); g.arc(0, 0, 32 + k * 14, k * 0.9, k * 0.9 + 4.6, false); g.strokePath();
        }
        g.lineStyle(3, A, 0.8);
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4;
          g.beginPath(); g.moveTo(Math.cos(a) * 22, Math.sin(a) * 22); g.lineTo(Math.cos(a) * (54 + (k % 2) * 10), Math.sin(a) * (54 + (k % 2) * 10)); g.strokePath();
        }
        g.setScale(0.55);
        this.tweens.add({ targets: g, scale: 1.55, angle: 340, alpha: 0, duration: 400, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        this.fxDoubleRing(tx, ty - 10, C, A, 92);
        this.fxSparks(tx, ty - 10, C, 10, 130, 380, { size: 2.6 });
        await this.fxWait(110);
        break;
      }
      case 'runeSlam': {
        const sig = this.fxGfx(5945).setPosition(tx, ty + 26);
        sig.lineStyle(3, C, 0.95); sig.strokeCircle(0, 0, 46); sig.strokeCircle(0, 0, 30);
        this.fxStroke(sig, this.fxPoly(0, 0, 44, 4), true);
        sig.lineStyle(2, A, 0.9); this.fxStroke(sig, [[-52, 0], [52, 0]]); this.fxStroke(sig, [[0, -52], [0, 52]]);
        sig.fillStyle(A, 0.95);
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; sig.fillCircle(Math.cos(a) * 44, Math.sin(a) * 44, 4); }
        sig.setScale(0.6);
        this.tweens.add({ targets: sig, scale: 1.25, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(sig) });
        const blade = this.fxGfx(5962).setPosition(tx, ty - 8);
        blade.lineStyle(12, C, 0.95); blade.beginPath(); blade.moveTo(-16, -72); blade.lineTo(16, 46); blade.strokePath();
        blade.lineStyle(4, A, 1); blade.beginPath(); blade.moveTo(-16, -72); blade.lineTo(16, 46); blade.strokePath();
        blade.setScale(0.8);
        this.tweens.add({ targets: blade, scaleY: 1.2, scaleX: 1.1, alpha: 0, duration: 300, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(blade) });
        const crack = this.fxGfx(5944).setPosition(tx, ty + 30); crack.lineStyle(3, A, 0.9);
        for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3; this.fxStroke(crack, [[Math.cos(a) * 12, Math.sin(a) * 6], [Math.cos(a) * 34, Math.sin(a) * 16], [Math.cos(a) * 56, Math.sin(a) * 14]]); }
        this.tweens.add({ targets: crack, alpha: 0, scale: 1.2, duration: 420, onComplete: () => this.fxDrop(crack) });
        this.fxSparks(tx, ty - 10, C, 12, 150, 380, { angle: -Math.PI / 2, spread: 2.2, size: 2.8 });
        await this.fxWait(150);
        break;
      }
      case 'dawnPillars': {
        const g = this.fxGfx(5958).setPosition(tx, ty);
        for (let k = -2; k <= 2; k++) {
          const x = k * 16;
          g.fillStyle(k % 2 === 0 ? A : C, 0.32); g.fillRect(x - 4, -150 + Math.abs(k) * 18, 8, 150);
          g.lineStyle(2, A, 0.85); g.beginPath(); g.moveTo(x, -6); g.lineTo(x, -146 + Math.abs(k) * 18); g.strokePath();
        }
        g.setScale(1, 0.4);
        this.tweens.add({ targets: g, scaleY: 1, alpha: 0, duration: 620, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        this.fxDoubleRing(tx, ty, C, A, 76);
        this.fxSparks(tx, ty - 20, A, 16, 150, 620, { angle: -Math.PI / 2, spread: 1.4, size: 3 });
        await this.fxWait(170);
        break;
      }
      case 'dawnCross': {
        for (const t of ts.slice(0, 4)) {
          const g = this.fxGfx(5962).setPosition(t.x, t.y);
          for (let k = 0; k < 5; k++) {
            const a = -0.9 + k * 0.45;
            g.lineStyle(k % 2 ? 6 : 8, k % 2 ? A : C, 0.92);
            const dx = Math.cos(a + 0.7) * 66, dy = Math.sin(a + 0.7) * 66;
            g.beginPath(); g.moveTo(-dx, -dy); g.lineTo(dx, dy); g.strokePath();
          }
          g.fillStyle(A, 0.95); this.fxStar(g, 0, 0, 22, 8, 0.4);
          g.setScale(0.5).setAngle(-18);
          this.tweens.add({ targets: g, scale: 1.4, angle: 22, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        }
        this.fxDoubleRing(tx, ty, C, A, 100);
        this.fxSparks(tx, ty, C, 12, 140, 420, { size: 3 });
        await this.fxWait(120);
        break;
      }
      case 'chargeDash': {
        const g = this.fxGfx(5960).setPosition(hx, hy);
        for (let k = -2; k <= 2; k++) {
          const off = k * 12;
          const x1 = -Math.sin(ang) * off, y1 = Math.cos(ang) * off;
          g.lineStyle(k === 0 ? 6 : 3, k === 0 ? A : C, 0.9);
          g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + Math.cos(ang) * (42 + (2 - Math.abs(k)) * 16), y1 + Math.sin(ang) * (42 + (2 - Math.abs(k)) * 16)); g.strokePath();
        }
        const len = Math.min(190, Math.max(70, Math.hypot(tx - hx, ty - hy)));
        g.lineStyle(7, A, 0.95); this.fxArrow(g, Math.cos(ang) * 20, Math.sin(ang) * 20, Math.cos(ang) * len, Math.sin(ang) * len, 16);
        this.tweens.add({ targets: g, x: hx + Math.cos(ang) * 46, y: hy + Math.sin(ang) * 46, alpha: 0, duration: 260, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        this.fxSparks(tx, ty, C, 8, 110, 300, { angle: ang, spread: 1.2, gravity: 0, size: 2.4 });
        await this.fxWait(130);
        break;
      }
      case 'crescentWave': {
        for (let k = 0; k < 3; k++) {
          const g = this.fxGfx(5960);
          g.lineStyle(10 - k * 2.5, k === 1 ? A : C, 0.95);
          g.beginPath(); g.arc(0, 0, 44 + k * 10, -0.95, 0.95, false); g.strokePath();
          g.setPosition(hx, hy).setRotation(ang); g.setScale(0.7);
          this.tweens.add({ targets: g, x: tx, y: ty, scale: 1.55, alpha: 0, duration: 300, delay: k * 60, ease: 'Quad.easeIn', onComplete: () => this.fxDrop(g) });
        }
        this.fxSparks(tx, ty, C, 10, 120, 360, { size: 2.4, gravity: 10 });
        await this.fxWait(180 + 60 * Math.min(2, ts.length - 1));
        break;
      }
      case 'bloodRune': {
        const g = this.fxGfx(5956).setPosition(tx, ty);
        g.lineStyle(4, C, 0.95); g.strokeCircle(0, 0, 42);
        g.lineStyle(2, A, 0.9); g.strokeCircle(0, 0, 26);
        this.fxStroke(g, this.fxPoly(0, 0, 40, 4, 0), true);
        g.fillStyle(A, 0.95);
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; g.fillCircle(Math.cos(a) * 40, Math.sin(a) * 40, 4.5); }
        g.fillStyle(C, 0.95); this.fxStar(g, 0, -8, 16, 4, 0.35, Math.PI / 2);
        g.setScale(0.55);
        this.tweens.add({ targets: g, scale: 1.35, angle: 55, alpha: 0, duration: 560, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        this.fxSparks(tx, ty, C, 16, 120, 560, { angle: -Math.PI / 2, spread: 1.8, gravity: 55, size: 3.2 });
        this.fxSparks(tx, ty, A, 8, 80, 480, { angle: -Math.PI / 2, spread: 1.2, gravity: 30, size: 2 });
        await this.fxWait(180);
        break;
      }
      case 'heavenSword': {
        ts.slice(0, 4).forEach((t, i) => {
          this.time.delayedCall(i * 70, () => {
            if (!live()) return;
            const g = this.fxGfx(5964).setPosition(t.x, t.y - 190);
            g.lineStyle(11, C, 0.95); g.beginPath(); g.moveTo(0, -56); g.lineTo(0, 46); g.strokePath();
            g.lineStyle(4, A, 1); g.beginPath(); g.moveTo(0, -56); g.lineTo(0, 46); g.strokePath();
            g.lineStyle(8, C, 0.95); g.beginPath(); g.moveTo(-22, -32); g.lineTo(22, -32); g.strokePath();
            g.lineStyle(5, A, 0.95); g.beginPath(); g.moveTo(0, -56); g.lineTo(0, -70); g.strokePath();
            g.fillStyle(A, 0.95); this.fxFill(g, [[0, 54], [-12, 32], [12, 32]]);
            this.tweens.add({ targets: g, y: t.y - 10, alpha: { from: 0.2, to: 1 }, duration: 260, ease: 'Quad.easeIn', onComplete: () => {
              this.fxDrop(g);
              if (!live()) return;
              const hitG = this.fxGfx(5962).setPosition(t.x, t.y);
              hitG.fillStyle(A, 0.95); this.fxStar(hitG, 0, 0, 24, 6, 0.4);
              hitG.setScale(0.4);
              this.tweens.add({ targets: hitG, scale: 1.7, angle: 30, alpha: 0, duration: 320, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(hitG) });
              this.fxDoubleRing(t.x, t.y, C, A, 62, 320);
              this.fxSparks(t.x, t.y, C, 10, 130, 330, { size: 2.6 });
            } });
          });
        });
        await this.fxWait(230 + 70 * Math.min(3, ts.length - 1));
        break;
      }
      case 'flameRing': {
        for (const t of ts.slice(0, 4)) {
          const g = this.fxGfx(5955).setPosition(t.x, t.y);
          g.lineStyle(6, C, 0.95); g.strokeCircle(0, 0, 34);
          g.lineStyle(3, A, 0.9); g.strokeCircle(0, 0, 46);
          g.fillStyle(C, 0.85);
          for (let k = 0; k < 10; k++) {
            const a = k * Math.PI / 5 + 0.1, r0 = 46, h = 14 + (k % 3) * 9;
            this.fxFill(g, [[Math.cos(a - 0.12) * r0, Math.sin(a - 0.12) * r0], [Math.cos(a) * (r0 + h), Math.sin(a) * (r0 + h)], [Math.cos(a + 0.12) * r0, Math.sin(a + 0.12) * r0]]);
          }
          g.setScale(0.45);
          this.tweens.add({ targets: g, scale: 1.5, angle: 28, alpha: 0, duration: 460, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
          this.fxSparks(t.x, t.y - 10, A, 10, 120, 460, { angle: -Math.PI / 2, spread: 1.6, gravity: 20, size: 2.8 });
        }
        this.fxDoubleRing(tx, ty, C, A, 100);
        await this.fxWait(130);
        break;
      }
      case 'frostShard': {
        const g = this.fxGfx(5964);
        g.lineStyle(3, A, 0.5); g.strokeCircle(0, 0, 16);
        g.fillStyle(C, 0.95);
        this.fxFill(g, [[26, 0], [-6, -12], [-24, 0], [-6, 12]]);
        g.fillStyle(A, 0.95); this.fxFill(g, [[20, 0], [-2, -5], [-12, 0], [-2, 5]]);
        g.setPosition(hx, hy).setRotation(ang);
        this.tweens.add({ targets: g, x: tx, y: ty, duration: 210, ease: 'Quad.easeIn', onComplete: () => {
          this.fxDrop(g);
          if (!live()) return;
          const burst = this.fxGfx(5962).setPosition(tx, ty);
          burst.lineStyle(3.5, A, 0.95);
          for (let k = 0; k < 6; k++) {
            const a = k * Math.PI / 3;
            this.fxStroke(burst, [[Math.cos(a) * 8, Math.sin(a) * 8], [Math.cos(a) * 34, Math.sin(a) * 34]]);
            burst.beginPath(); burst.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); burst.lineTo(Math.cos(a + 0.6) * 28, Math.sin(a + 0.6) * 28); burst.strokePath();
          }
          burst.setScale(0.5);
          this.tweens.add({ targets: burst, scale: 1.5, angle: 40, alpha: 0, duration: 320, onComplete: () => this.fxDrop(burst) });
          this.fxSparks(tx, ty, C, 12, 120, 340, { size: 2.6 });
          this.fxSparks(tx, ty, A, 6, 70, 300, { size: 2 });
        } });
        await this.fxWait(215);
        break;
      }
      case 'hexBarrier': {
        const g = this.fxGfx(5958).setPosition(tx, ty - 44);
        g.lineStyle(4, C, 0.95); this.fxStroke(g, this.fxPoly(0, 0, 48, 6), true);
        g.lineStyle(2, A, 0.9); this.fxStroke(g, this.fxPoly(0, 0, 34, 6, 0), true);
        g.fillStyle(A, 0.9); this.fxStar(g, 0, 0, 15, 6, 0.5);
        for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; g.fillStyle(C, 0.95); this.fxStar(g, Math.cos(a) * 48, Math.sin(a) * 48, 6, 4, 0.4, a); }
        g.setScale(0.5);
        this.tweens.add({ targets: g, scale: 1.12, angle: 60, duration: 520, ease: 'Quad.easeOut' });
        this.tweens.add({ targets: g, alpha: 0, duration: 420, delay: 260, onComplete: () => this.fxDrop(g) });
        this.fxDoubleRing(tx, ty - 44, C, A, 70);
        this.fxSparks(tx, ty - 50, C, 10, 90, 520, { angle: -Math.PI / 2, spread: 1.5, gravity: 10, size: 2.6 });
        await this.fxWait(160);
        break;
      }
      case 'meteorFall': {
        ts.slice(0, 3).forEach((t, i) => {
          const D = i * 90;
          const g = this.fxGfx(5964).setPosition(t.x - 105, t.y - 165);
          g.fillStyle(A, 0.45); g.fillCircle(0, 0, 19);
          g.fillStyle(C, 0.95); g.fillCircle(0, 0, 11);
          g.fillStyle(0xfff0b0, 0.95); g.fillCircle(-2, -2, 5);
          g.lineStyle(9, C, 0.55); g.beginPath(); g.moveTo(8, 14); g.lineTo(44, 78); g.strokePath();
          g.lineStyle(3, A, 0.8); g.beginPath(); g.moveTo(8, 14); g.lineTo(44, 78); g.strokePath();
          this.tweens.add({ targets: g, x: t.x, y: t.y - 6, duration: 280, delay: D, ease: 'Quad.easeIn', onComplete: () => {
            this.fxDrop(g);
            if (!live()) return;
            this.fxDoubleRing(t.x, t.y, C, A, 84, 340);
            const boom = this.fxGfx(5956).setPosition(t.x, t.y);
            boom.fillStyle(A, 0.95); this.fxStar(boom, 0, 0, 30, 8, 0.42);
            boom.setScale(0.4);
            this.tweens.add({ targets: boom, scale: 1.65, angle: 35, alpha: 0, duration: 340, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(boom) });
            this.fxSparks(t.x, t.y, C, 14, 150, 380, { angle: -Math.PI / 2, spread: 2.8, size: 3 });
          } });
        });
        await this.fxWait(300 + 90 * Math.min(2, ts.length - 1));
        break;
      }
      case 'chainBolt': {
        let px = hx, py = hy - 20;
        ts.slice(0, 4).forEach((t, i) => {
          const x1 = px, y1 = py, x2 = t.x, y2 = t.y;
          const g = this.fxGfx(5962);
          const dx = x2 - x1, dy = y2 - y1, dist = Math.max(24, Math.hypot(dx, dy));
          const nx = -dy / dist, ny = dx / dist;
          const pts: Array<[number, number]> = [[x1, y1]];
          for (let k = 1; k <= 4; k++) {
            const f = k / 5; const j = (k % 2 ? 1 : -1) * (8 + (k * 13) % 12);
            pts.push([x1 + dx * f + nx * j, y1 + dy * f + ny * j]);
          }
          pts.push([x2, y2]);
          g.lineStyle(9, A, 0.45); this.fxStroke(g, pts);
          g.lineStyle(3.5, C, 0.95); this.fxStroke(g, pts);
          g.lineStyle(1.5, 0xffffff, 0.95); this.fxStroke(g, pts);
          this.tweens.add({ targets: g, alpha: 0, duration: 260, delay: i * 55, onComplete: () => this.fxDrop(g) });
          const flash = this.fxRing(x2, y2, 14, C, 3, 0.95, 5958);
          this.tweens.add({ targets: flash, scale: 2.4, alpha: 0, duration: 260, delay: i * 55, onComplete: () => this.fxDrop(flash) });
          px = x2; py = y2;
        });
        await this.fxWait(110);
        break;
      }
      case 'iceLance': {
        const g = this.fxGfx(5964);
        g.fillStyle(C, 0.95);
        this.fxFill(g, [[42, 0], [4, -10], [-30, -4], [-30, 4], [4, 10]]);
        g.fillStyle(A, 0.95); this.fxFill(g, [[40, 0], [2, -4], [-26, 0], [2, 4]]);
        g.lineStyle(2, A, 0.9); this.fxStroke(g, [[-10, -8], [6, 0], [-10, 8]]);
        g.setPosition(hx, hy).setRotation(ang);
        this.tweens.add({ targets: g, x: tx, y: ty, duration: 220, ease: 'Quad.easeIn', onComplete: () => {
          this.fxDrop(g);
          if (!live()) return;
          const spikes = this.fxGfx(5956).setPosition(tx, ty);
          spikes.fillStyle(C, 0.9);
          for (let k = 0; k < 4; k++) { const x = -24 + k * 16; const h = 22 + (k % 2) * 14; this.fxFill(spikes, [[x - 6, 22], [x, 22 - h], [x + 6, 22]]); }
          spikes.setScale(0.4);
          this.tweens.add({ targets: spikes, scale: 1.25, alpha: 0, duration: 340, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(spikes) });
          this.fxDoubleRing(tx, ty, C, A, 72);
          this.fxSparks(tx, ty, A, 10, 110, 320, { size: 2.4 });
        } });
        await this.fxWait(225);
        break;
      }
      case 'manaFountain': {
        for (let k = 0; k < 3; k++) {
          const ring = this.fxRing(tx, ty, 16, k === 1 ? A : C, 3, 0.9, 5942);
          this.tweens.add({ targets: ring, scale: 4.2, alpha: 0, duration: 520, delay: k * 110, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(ring) });
        }
        const g = this.fxGfx(5958).setPosition(tx, ty);
        g.lineStyle(3, C, 0.8); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -104); g.strokePath();
        g.lineStyle(2, A, 0.9);
        for (let k = 0; k < 5; k++) { const y = -18 - k * 18; g.beginPath(); g.moveTo(-12 + (k % 2) * 6, y); g.lineTo(12 - (k % 2) * 6, y); g.strokePath(); }
        this.tweens.add({ targets: g, alpha: 0, scaleY: 1.15, duration: 480, delay: 120, onComplete: () => this.fxDrop(g) });
        this.fxSparks(tx, ty - 20, C, 16, 150, 520, { angle: -Math.PI / 2, spread: 0.8, gravity: 40, size: 3 });
        this.fxSparks(tx, ty - 20, A, 8, 90, 460, { angle: -Math.PI / 2, spread: 1.2, gravity: 30, size: 2.2 });
        await this.fxWait(170);
        break;
      }
      case 'meteorRain': {
        for (let k = 0; k < 6; k++) {
          const t = ts[k % ts.length];
          const ox = ((k * 37) % 110) - 55, oy = ((k * 29) % 70) - 35;
          const ex = t.x + ox, ey = t.y + oy - 8;
          const D = k * 55;
          const g = this.fxGfx(5964).setPosition(ex - 54, ey - 118);
          g.fillStyle(C, 0.95); g.fillCircle(0, 0, 6); g.fillStyle(A, 0.95); g.fillCircle(-1, -1, 3);
          g.lineStyle(6, C, 0.5); g.beginPath(); g.moveTo(4, 8); g.lineTo(26, 50); g.strokePath();
          this.tweens.add({ targets: g, x: ex, y: ey, duration: 240, delay: D, ease: 'Quad.easeIn', onComplete: () => {
            this.fxDrop(g);
            if (!live()) return;
            const f = this.fxRing(ex, ey, 10, A, 2.5, 0.95, 5956);
            this.tweens.add({ targets: f, scale: 3.2, alpha: 0, duration: 240, onComplete: () => this.fxDrop(f) });
            this.fxSparks(ex, ey, C, 5, 80, 260, { size: 2.2 });
          } });
        }
        await this.fxWait(300);
        break;
      }
      case 'shieldSlam': {
        const g = this.fxGfx(5960).setPosition(tx, ty);
        g.lineStyle(8, C, 0.95); this.fxStroke(g, [[-30, -34], [30, -34], [35, -6], [25, 21], [0, 39], [-25, 21], [-35, -6]], true);
        g.lineStyle(4, A, 0.95); this.fxStroke(g, [[-14, -18], [14, -18], [16, -4], [0, 14], [-16, -4]], true);
        g.fillStyle(A, 0.95); this.fxStar(g, 0, -2, 14, 4, 0.4);
        g.setScale(0.45); g.setAngle(-10);
        this.tweens.add({ targets: g, scale: 1.6, angle: 8, alpha: 0, duration: 400, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        this.fxDoubleRing(tx, ty, C, A, 96);
        this.fxSparks(tx, ty, C, 12, 150, 360, { angle: ang, spread: 1.6, gravity: 20, size: 3 });
        await this.fxWait(130);
        break;
      }
      case 'stoneWall': {
        const g = this.fxGfx(5956).setPosition(tx, ty + 40);
        for (let k = -2; k <= 2; k++) {
          const x = k * 26 - 13;
          g.fillStyle(C, 0.9); g.fillRoundedRect(x, -76, 24, 76, 4);
          g.fillStyle(A, 0.45); g.fillRect(x + 3, -70, 18, 8);
          g.lineStyle(2, 0x5f4f32, 0.7); g.beginPath(); g.moveTo(x + 3, -44); g.lineTo(x + 21, -44); g.moveTo(x + 3, -22); g.lineTo(x + 21, -22); g.strokePath();
        }
        g.lineStyle(4, A, 0.8); g.beginPath(); g.moveTo(-74, 0); g.lineTo(74, 0); g.strokePath();
        this.tweens.add({ targets: g, y: ty - 6, duration: 210, ease: 'Back.easeOut' });
        this.tweens.add({ targets: g, alpha: 0, duration: 300, delay: 360, onComplete: () => this.fxDrop(g) });
        this.fxSparks(tx, ty, C, 10, 100, 380, { angle: -Math.PI / 2, spread: 2.4, gravity: 30, size: 2.8 });
        await this.fxWait(170);
        break;
      }
      case 'holyCross': {
        const g = this.fxGfx(5958).setPosition(tx, ty);
        g.fillStyle(C, 0.38); g.fillRect(-10, -150, 20, 150); g.fillRect(-54, -112, 108, 18);
        g.fillStyle(A, 0.95); g.fillRect(-4, -146, 8, 142); g.fillRect(-46, -109, 92, 12);
        g.lineStyle(3, A, 0.9); g.strokeCircle(0, -84, 40);
        g.setScale(0.6);
        this.tweens.add({ targets: g, scale: 1.12, alpha: 0, duration: 600, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        this.fxDoubleRing(tx, ty, C, A, 84);
        this.fxSparks(tx, ty - 30, A, 14, 130, 560, { angle: -Math.PI / 2, spread: 1.5, size: 2.8 });
        const pluses: Array<[number, number]> = [[-46, -30], [44, -44], [0, -136], [-30, -110], [32, -100]];
        pluses.forEach(([x, y], i) => {
          const p = this.fxGfx(5962).setPosition(tx + x, ty + y);
          p.fillStyle(i % 2 ? A : C, 0.95); p.fillRect(-2.5, -9, 5, 18); p.fillRect(-9, -2.5, 18, 5);
          p.setScale(0.4);
          this.tweens.add({ targets: p, y: ty + y - 26, scale: 1, alpha: 0, duration: 520, delay: i * 50, onComplete: () => this.fxDrop(p) });
        });
        await this.fxWait(180);
        break;
      }
      case 'judgePillar': {
        for (const t of ts.slice(0, 4)) {
          const g = this.fxGfx(5958).setPosition(t.x, t.y);
          g.fillStyle(C, 0.3); g.fillRect(-26, -170, 52, 200);
          g.fillStyle(A, 0.9); g.fillRect(-8, -178, 16, 200);
          g.lineStyle(3, A, 0.9); g.strokeCircle(0, -86, 34); g.beginPath(); g.moveTo(-26, -86); g.lineTo(26, -86); g.strokePath();
          g.setScale(1, 0.2);
          this.tweens.add({ targets: g, scaleY: 1, alpha: 0, duration: 520, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
          this.fxDoubleRing(t.x, t.y, C, A, 90);
          this.fxSparks(t.x, t.y - 20, C, 10, 130, 420, { angle: -Math.PI / 2, spread: 1.2, size: 2.8 });
        }
        await this.fxWait(150);
        break;
      }
      case 'earthCrack': {
        for (const t of ts.slice(0, 4)) {
          const g = this.fxGfx(5944).setPosition(t.x, t.y + 26);
          g.fillStyle(C, 0.18); g.fillCircle(0, 0, 40);
          for (let k = 0; k < 8; k++) {
            const a = k * Math.PI / 4 + 0.2; const r1 = 34 + (k % 2) * 10, r2 = 74 + (k % 3) * 14;
            const pts: Array<[number, number]> = [[Math.cos(a) * 10, Math.sin(a) * 5], [Math.cos(a) * r1 + (k % 2 ? 9 : -9), Math.sin(a) * r1 * 0.55], [Math.cos(a) * r2, Math.sin(a) * r2 * 0.6]];
            g.lineStyle(7, A, 0.85); this.fxStroke(g, pts);
            g.lineStyle(3.5, C, 0.98); this.fxStroke(g, pts);
          }
          g.fillStyle(C, 0.95);
          for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.55; const rx = Math.cos(a) * 52, ry = Math.sin(a) * 30; this.fxFill(g, [[rx - 8, ry + 6], [rx, ry - 12], [rx + 8, ry + 6]]); }
          g.lineStyle(3, A, 0.95); g.strokeCircle(0, 0, 24);
          g.setScale(0.45);
          this.tweens.add({ targets: g, scale: 1.35, alpha: 0, duration: 440, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
          const dust = this.fxRing(t.x, t.y + 24, 16, C, 6, 0.8, 5942);
          dust.setScale(1, 0.45);
          this.tweens.add({ targets: dust, scaleX: 6.5, scaleY: 3.2, alpha: 0, duration: 440, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(dust) });
          this.fxSparks(t.x, t.y + 10, C, 14, 140, 420, { angle: -Math.PI / 2, spread: 2.4, gravity: 70, size: 3.8 });
        }
        await this.fxWait(140);
        break;
      }
      case 'wallRam': {
        const g = this.fxGfx(5960);
        g.fillStyle(C, 0.9); g.fillRoundedRect(-16, -54, 32, 62, 4);
        g.fillStyle(A, 0.45); g.fillRect(-12, -48, 24, 8);
        g.lineStyle(2, A, 0.8); g.beginPath(); g.moveTo(-12, -26); g.lineTo(12, -26); g.moveTo(-12, -10); g.lineTo(12, -10); g.strokePath();
        g.lineStyle(4, A, 0.75);
        for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(-30 - k * 8, k * 22); g.lineTo(-56 - k * 8, k * 22); g.strokePath(); }
        g.setPosition(hx, hy - 24);
        this.tweens.add({ targets: g, x: tx, y: ty - 22, duration: 210, ease: 'Quad.easeIn', onComplete: () => {
          this.fxDrop(g);
          if (!live()) return;
          this.fxDoubleRing(tx, ty, C, A, 80);
          this.fxSparks(tx, ty, C, 12, 130, 340, { angle: ang, spread: 1.8, gravity: 20, size: 2.8 });
        } });
        await this.fxWait(212);
        break;
      }
      case 'dawnHalo': {
        const halo = this.fxRing(tx, ty - 86, 34, C, 4, 0.95, 5958); halo.setScale(1.3, 0.38);
        this.tweens.add({ targets: halo, scaleX: 1.9, scaleY: 0.55, alpha: 0, duration: 620, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(halo) });
        const halo2 = this.fxRing(tx, ty - 86, 22, A, 3, 0.95, 5959); halo2.setScale(1.3, 0.38);
        this.tweens.add({ targets: halo2, scaleX: 1.7, scaleY: 0.5, alpha: 0, duration: 560, delay: 90, onComplete: () => this.fxDrop(halo2) });
        const g = this.fxGfx(5957).setPosition(tx, ty - 86);
        g.lineStyle(3, C, 0.9);
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; const r0 = 28, r1 = 44 + (k % 2) * 10; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 0.35); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 * 0.35); g.strokePath(); }
        this.tweens.add({ targets: g, alpha: 0, scale: 1.25, duration: 520, delay: 80, onComplete: () => this.fxDrop(g) });
        this.fxSparks(tx, ty - 40, A, 16, 110, 620, { angle: -Math.PI / 2, spread: 1.8, gravity: -20, size: 2.8 });
        this.fxDoubleRing(tx, ty, C, A, 70);
        await this.fxWait(200);
        break;
      }
      case 'lighthouseSweep': {
        const spread = 0.32, len = 250;
        const g = this.fxGfx(5956).setPosition(hx, hy - 10);
        g.fillStyle(C, 0.34);
        this.fxFill(g, [[0, 0], [Math.cos(-spread) * len, Math.sin(-spread) * len], [Math.cos(spread) * len, Math.sin(spread) * len]]);
        g.fillStyle(A, 0.55);
        this.fxFill(g, [[0, 0], [Math.cos(-spread * 0.4) * len, Math.sin(-spread * 0.4) * len], [Math.cos(spread * 0.4) * len, Math.sin(spread * 0.4) * len]]);
        g.lineStyle(3, A, 0.9); this.fxStroke(g, [[0, 0], [Math.cos(-spread) * len, Math.sin(-spread) * len]]); this.fxStroke(g, [[0, 0], [Math.cos(spread) * len, Math.sin(spread) * len]]);
        g.setRotation(ang - 0.9);
        this.tweens.add({ targets: g, rotation: ang + 0.9, alpha: 0, duration: 520, ease: 'Sine.easeInOut', onComplete: () => this.fxDrop(g) });
        const flare = this.fxGfx(5962).setPosition(tx, ty - 30);
        flare.fillStyle(A, 0.95); this.fxStar(flare, 0, 0, 20, 4, 0.3);
        flare.setScale(0.5);
        this.tweens.add({ targets: flare, scale: 1.5, angle: 45, alpha: 0, duration: 380, onComplete: () => this.fxDrop(flare) });
        this.fxDoubleRing(tx, ty, C, A, 100);
        await this.fxWait(180);
        break;
      }
      case 'arrowFan': {
        for (let k = 0; k < 5; k++) {
          const t = ts[k % ts.length];
          const dx = t.x - hx, dy = t.y - hy;
          const rot = Math.atan2(dy, dx) + (k - 2) * 0.16;
          const dist = Math.max(60, Math.hypot(dx, dy));
          const g = this.fxGfx(5964);
          g.lineStyle(3, C, 0.95); g.fillStyle(A, 0.95);
          this.fxArrow(g, 0, 0, Math.min(dist, 130), 0, 10);
          g.setPosition(hx, hy).setRotation(rot); g.fillStyle(A, 0.95);
          g.lineStyle(3, C, 0.95);
          const reach = Math.min(190, dist + 40);
          this.tweens.add({ targets: g, x: hx + Math.cos(rot) * reach, y: hy + Math.sin(rot) * reach, alpha: 0, duration: 220, delay: k * 22, ease: 'Quad.easeIn', onComplete: () => this.fxDrop(g) });
        }
        this.fxSparks(tx, ty, C, 8, 100, 300, { size: 2.2 });
        await this.fxWait(230);
        break;
      }
      case 'pierceShot': {
        const dist = Math.max(80, Math.hypot(tx - hx, ty - hy));
        const g = this.fxGfx(5964);
        g.lineStyle(9, C, 0.95); g.fillStyle(A, 0.95);
        this.fxArrow(g, 0, 0, dist + 120, 0, 26);
        g.lineStyle(3.5, A, 0.95);
        g.beginPath(); g.moveTo(0, -11); g.lineTo(dist + 90, -11); g.strokePath();
        g.beginPath(); g.moveTo(0, 11); g.lineTo(dist + 90, 11); g.strokePath();
        g.setPosition(hx, hy).setRotation(ang); g.setScale(0.15, 1);
        this.tweens.add({ targets: g, scaleX: 1, alpha: 0, duration: 280, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        const line = this.fxGfx(5960).setPosition(tx, ty); line.lineStyle(4, A, 0.95);
        this.fxStroke(line, [[-26, -26], [26, 26]]); this.fxStroke(line, [[-26, 26], [26, -26]]);
        line.setScale(0.5);
        this.tweens.add({ targets: line, scale: 1.6, alpha: 0, duration: 270, onComplete: () => this.fxDrop(line) });
        this.fxSparks(tx, ty, A, 10, 120, 310, { size: 2.6 });
        await this.fxWait(210);
        break;
      }
      case 'windSwirl': {
        for (let k = 0; k < 3; k++) {
          const g = this.fxGfx(5956).setPosition(tx, ty - 34);
          g.lineStyle(5 - k, k === 1 ? A : C, 0.9);
          g.beginPath(); g.arc(0, 0, 26 + k * 14, k * 1.1, k * 1.1 + 3.4, false); g.strokePath();
          g.setScale(0.55);
          this.tweens.add({ targets: g, scale: 1.45, angle: 150, alpha: 0, duration: 500, delay: k * 60, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        }
        const leaf = this.fxGfx(5960).setPosition(tx, ty - 30);
        leaf.fillStyle(C, 0.9);
        for (let k = 0; k < 5; k++) { const a = k * 1.3, r = 34 + (k % 2) * 14; this.fxFill(leaf, [[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a + 0.4) * (r + 9), Math.sin(a + 0.4) * (r + 9) - 5], [Math.cos(a + 0.8) * r, Math.sin(a + 0.8) * r]]); }
        leaf.setScale(0.6);
        this.tweens.add({ targets: leaf, scale: 1.4, angle: 120, alpha: 0, duration: 480, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(leaf) });
        this.fxDoubleRing(tx, ty, C, A, 70);
        this.fxSparks(tx, ty - 20, C, 12, 110, 480, { angle: -Math.PI / 2, spread: 2.4, gravity: -18, size: 2.6 });
        await this.fxWait(180);
        break;
      }
      case 'arrowRain': {
        for (let k = 0; k < 8; k++) {
          const t = ts[k % ts.length];
          const ox = ((k * 41) % 120) - 60, ex = t.x + ox;
          const ey = t.y + 16 + (k % 2) * 8;
          const D = k * 45;
          const g = this.fxGfx(5964);
          g.lineStyle(4, C, 0.95); g.fillStyle(A, 0.95);
          this.fxArrow(g, 0, -52, 0, 0, 13);
          g.setPosition(ex, ey - 170);
          this.tweens.add({ targets: g, y: ey, alpha: { from: 0.4, to: 0.95 }, duration: 230, delay: D, ease: 'Quad.easeIn', onComplete: () => {
            this.fxDrop(g);
            if (!live()) return;
            const tick = this.fxGfx(5956).setPosition(ex, ey);
            tick.lineStyle(3, A, 0.95); this.fxStroke(tick, [[-12, 0], [0, -8], [12, 0]]);
            tick.setScale(0.5);
            this.tweens.add({ targets: tick, scale: 1.3, alpha: 0, duration: 220, onComplete: () => this.fxDrop(tick) });
            this.fxSparks(ex, ey, C, 4, 70, 240, { angle: -Math.PI / 2, spread: 1.8, size: 2 });
          } });
        }
        await this.fxWait(300);
        break;
      }
      case 'rapidVolley': {
        for (let k = 0; k < 3; k++) {
          const t = ts[k % ts.length];
          const rot = Math.atan2(t.y - hy, t.x - hx);
          const g = this.fxGfx(5964);
          g.lineStyle(4.5, C, 0.95); g.fillStyle(A, 0.95);
          this.fxArrow(g, 0, 0, 40, 0, 12);
          g.setPosition(hx, hy).setRotation(rot);
          this.tweens.add({ targets: g, x: t.x, y: t.y, alpha: 0, duration: 160, delay: k * 65, ease: 'Quad.easeIn', onComplete: () => {
            this.fxDrop(g);
            if (!live()) return;
            const spark = this.fxRing(t.x, t.y, 8, A, 2.5, 0.95, 5958);
            this.tweens.add({ targets: spark, scale: 3, alpha: 0, duration: 220, delay: k * 65, onComplete: () => this.fxDrop(spark) });
          } });
        }
        await this.fxWait(240);
        break;
      }
      case 'poisonDart': {
        const orb = this.fxGfx(5964).setPosition(hx, hy);
        orb.fillStyle(C, 0.95); orb.fillCircle(0, 0, 12);
        orb.fillStyle(A, 0.95); orb.fillCircle(-2, -2, 6);
        orb.lineStyle(3, A, 0.9); orb.strokeCircle(0, 0, 17);
        let bubbles = 0;
        this.tweens.add({ targets: orb, x: tx, y: ty, duration: 230, ease: 'Quad.easeIn',
          onUpdate: () => {
            if (!live() || bubbles++ % 2 !== 0) return;
            const b = this.fxCircle(orb.x + (Math.random() - 0.5) * 14, orb.y + (Math.random() - 0.5) * 14, 3.5 + Math.random() * 3, Math.random() < 0.5 ? C : A, 0.85, 5954);
            this.tweens.add({ targets: b, y: b.y - 18, alpha: 0, duration: 300, onComplete: () => this.fxDrop(b) });
          },
          onComplete: () => {
            this.fxDrop(orb);
            if (!live()) return;
            for (let k = 0; k < 3; k++) { const cloud = this.fxCircle(tx + (k - 1) * 18, ty - 6 - k * 8, 20, k % 2 ? C : A, 0.42, 5950); this.tweens.add({ targets: cloud, scale: 2, alpha: 0, duration: 440 + k * 60, onComplete: () => this.fxDrop(cloud) }); }
            this.fxSparks(tx, ty, C, 12, 90, 420, { angle: -Math.PI / 2, spread: 1.4, gravity: -20, size: 2.8 });
            this.fxDoubleRing(tx, ty, C, A, 66, 320);
          } });
        await this.fxWait(228);
        break;
      }
      case 'snareTrap': {
        const g = this.fxGfx(5954).setPosition(tx, ty + 18);
        g.lineStyle(4, C, 0.95); g.strokeCircle(0, 0, 34);
        g.fillStyle(C, 0.9);
        for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; this.fxFill(g, [[Math.cos(a) * 34, Math.sin(a) * 34], [Math.cos(a + 0.18) * 46, Math.sin(a + 0.18) * 46], [Math.cos(a - 0.18) * 46, Math.sin(a - 0.18) * 46]]); }
        g.lineStyle(3, A, 0.9); g.beginPath(); g.moveTo(-30, -18); g.lineTo(30, 18); g.moveTo(-30, 18); g.lineTo(30, -18); g.strokePath();
        g.setScale(0.35);
        this.tweens.add({ targets: g, scale: 1.15, angle: 40, duration: 260, ease: 'Back.easeOut' });
        this.tweens.add({ targets: g, alpha: 0, duration: 300, delay: 360, onComplete: () => this.fxDrop(g) });
        this.fxDoubleRing(tx, ty + 18, C, A, 60);
        this.fxSparks(tx, ty, C, 8, 80, 360, { angle: -Math.PI / 2, spread: 2.2, gravity: 20, size: 2.4 });
        await this.fxWait(160);
        break;
      }
      case 'starSnipe': {
        const g = this.fxGfx(5962);
        g.lineStyle(10, C, 0.45); g.beginPath(); g.moveTo(hx, hy); g.lineTo(tx, ty); g.strokePath();
        g.lineStyle(3.5, A, 0.98); g.beginPath(); g.moveTo(hx, hy); g.lineTo(tx, ty); g.strokePath();
        g.fillStyle(A, 0.98);
        this.fxStar(g, tx, ty, 26, 4, 0.3);
        this.fxStar(g, hx, hy, 14, 4, 0.3);
        this.tweens.add({ targets: g, alpha: 0, duration: 360, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        const sp = this.fxGfx(5964).setPosition(tx, ty);
        sp.fillStyle(A, 0.98); this.fxStar(sp, 0, 0, 18, 4, 0.28);
        sp.setScale(0.4);
        this.tweens.add({ targets: sp, scale: 1.8, angle: 45, alpha: 0, duration: 340, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(sp) });
        for (let k = 0; k < 6; k++) { const f = (k + 1) / 7; this.fxSparks(hx + (tx - hx) * f, hy + (ty - hy) * f, C, 3, 50, 340, { size: 2.2 }); }
        this.fxSparks(tx, ty, A, 10, 100, 340, { size: 2.6 });
        await this.fxWait(130);
        break;
      }
      default:
        await this.fxWait(60);
    }
  }
  // Stage 21 batch2 [21-4]: boss patternId telegraph + cast. Previously the
  // patternId field was never read and every boss showed the same red ring.
  private bossPatternFor(foe: Foe): BossPatternStyle {
    const style = bossPatternStyle(foe.def.patternId);
    this.lastBossPattern = { id: foe.def.patternId ?? foe.def.id, kind: style.kind, shape: style.shape, at: this.time.now };
    return style;
  }
  async playBossPatternTelegraph(style: BossPatternStyle, foe: Foe): Promise<void> {
    const cx = this.hero.x, cy = this.hero.y - 10;
    const C = style.color, A = style.accent;
    switch (style.kind) {
      case 'lunarCross': {
        const g = this.fxGfx(5950);
        g.fillStyle(C, 0.2); g.fillRoundedRect(-128, -13, 256, 26, 8); g.fillRoundedRect(-13, -128, 26, 256, 8);
        g.lineStyle(3, C, 0.95); g.strokeRoundedRect(-128, -13, 256, 26, 8); g.strokeRoundedRect(-13, -128, 26, 256, 8);
        g.lineStyle(2, A, 0.95);
        g.beginPath(); g.moveTo(-110, 0); g.lineTo(110, 0); g.moveTo(0, -110); g.lineTo(0, 110); g.strokePath();
        g.beginPath(); g.arc(-52, 0, 26, -1.1, 1.1, false); g.strokePath();
        g.beginPath(); g.arc(52, 0, 26, Math.PI - 1.1, Math.PI + 1.1, false); g.strokePath();
        g.setPosition(cx, cy).setScale(0.6);
        this.tweens.add({ targets: g, scale: 1, alpha: { from: 0.35, to: 0.95 }, duration: 220, yoyo: true, repeat: 1, onComplete: () => this.fxDrop(g) });
        break;
      }
      case 'tidalRings': {
        const g = this.fxGfx(5950);
        g.lineStyle(4, C, 0.95); g.strokeCircle(0, 0, 36);
        g.lineStyle(3, C, 0.8); g.strokeCircle(0, 0, 60);
        g.lineStyle(2, A, 0.75); g.strokeCircle(0, 0, 86);
        g.lineStyle(2, A, 0.9);
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); g.lineTo(Math.cos(a) * 38, Math.sin(a) * 38); g.strokePath(); }
        g.setPosition(cx, cy).setScale(0.55);
        this.tweens.add({ targets: g, scale: 1, alpha: { from: 0.35, to: 0.95 }, duration: 220, yoyo: true, repeat: 1, onComplete: () => this.fxDrop(g) });
        break;
      }
      case 'forgeFan': {
        const bx = foe.homeX, by = foe.homeY - 40;
        const a0 = Math.atan2(cy - by, cx - bx);
        const R = Math.max(150, Math.hypot(cx - bx, cy - by) + 44);
        const g = this.fxGfx(5950);
        const p1: [number, number] = [Math.cos(a0 - 0.42) * R, Math.sin(a0 - 0.42) * R];
        const p2: [number, number] = [Math.cos(a0) * R * 1.04, Math.sin(a0) * R * 1.04];
        const p3: [number, number] = [Math.cos(a0 + 0.42) * R, Math.sin(a0 + 0.42) * R];
        g.fillStyle(C, 0.22); this.fxFill(g, [[0, 0], p1, p2, p3]);
        g.lineStyle(3, C, 0.95); this.fxStroke(g, [p1, p2, p3]);
        g.lineStyle(2, A, 0.8);
        for (let k = -2; k <= 2; k++) { const a = a0 + k * 0.14; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92); g.strokePath(); }
        g.setPosition(bx, by).setScale(0.85);
        this.tweens.add({ targets: g, scale: 1, alpha: { from: 0.35, to: 0.9 }, duration: 220, yoyo: true, repeat: 1, onComplete: () => this.fxDrop(g) });
        break;
      }
      case 'stormStrikes': {
        const spots: Array<[number, number]> = [[0, 0], [-72, -46], [74, -34], [-46, 52], [52, 58]];
        for (const [dx, dy] of spots) {
          const g = this.fxGfx(5950).setPosition(cx + dx, cy + dy);
          g.lineStyle(3, C, 0.95); g.strokeCircle(0, 0, 22);
          g.lineStyle(2, A, 0.9); this.fxStroke(g, this.fxPoly(0, 0, 22, 6));
          g.lineStyle(3, C, 0.95); this.fxStroke(g, [[4, -12], [-4, -2], [3, 0], [-4, 12]]);
          g.setScale(0.5);
          this.tweens.add({ targets: g, scale: 1, alpha: { from: 0.25, to: 0.95 }, duration: 220, yoyo: true, repeat: 1, onComplete: () => this.fxDrop(g) });
        }
        break;
      }
      case 'runeDiamond': {
        const g = this.fxGfx(5952).setPosition(cx, cy);
        g.lineStyle(4, C, 0.95); this.fxStroke(g, this.fxPoly(0, 0, 74, 4), true);
        g.lineStyle(3, A, 0.9); this.fxStroke(g, this.fxPoly(0, 0, 52, 4, 0), true);
        g.lineStyle(2, C, 0.9); g.strokeCircle(0, 0, 26);
        g.fillStyle(A, 0.95);
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.fillCircle(Math.cos(a) * 74, Math.sin(a) * 74, 5); g.fillCircle(Math.cos(a + Math.PI / 4) * 36, Math.sin(a + Math.PI / 4) * 36, 3); }
        g.setScale(0.5);
        this.tweens.add({ targets: g, scale: 1, alpha: { from: 0.35, to: 0.95 }, angle: 180, duration: 225, yoyo: true, repeat: 1, onComplete: () => this.fxDrop(g) });
        break;
      }
      case 'globalBeam': {
        const view = this.cameras.main.worldView;
        const vx = view.x, vw = view.width;
        const g = this.fxGfx(5950).setPosition(vx, cy);
        g.fillStyle(C, 0.18); g.fillRect(0, -30, vw, 60);
        g.lineStyle(3, C, 0.95); g.beginPath(); g.moveTo(0, -30); g.lineTo(vw, -30); g.moveTo(0, 30); g.lineTo(vw, 30); g.strokePath();
        g.lineStyle(2, A, 0.9); for (let x = 0; x < vw; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(Math.min(vw, x + 13), 0); g.strokePath(); }
        g.fillStyle(C, 0.5); g.fillRect(cx - vx - 2, -120, 4, 240);
        g.setScale(1, 0.7);
        this.tweens.add({ targets: g, scaleY: 1, alpha: { from: 0.35, to: 0.95 }, duration: 225, yoyo: true, repeat: 1, onComplete: () => this.fxDrop(g) });
        break;
      }
      case 'chaosSpiral': {
        const g = this.fxGfx(5952).setPosition(cx, cy);
        for (let k = 0; k < 3; k++) {
          g.lineStyle(4, k % 2 ? A : C, 0.9);
          const r = 30 + k * 16; const start = k * (Math.PI * 2 / 3);
          g.beginPath(); g.arc(0, 0, r, start, start + 2.2, false); g.strokePath();
        }
        g.lineStyle(2, A, 0.8); g.strokeCircle(0, 0, 78);
        g.setScale(0.55);
        this.tweens.add({ targets: g, scale: 1, alpha: { from: 0.35, to: 0.95 }, angle: 180, duration: 225, yoyo: true, repeat: 1, onComplete: () => this.fxDrop(g) });
        break;
      }
      default: {
        const warn = this.fxTrack(this.add.circle(cx, cy, 78, 0xe23b2e, 0.28).setDepth(4950)
          .setStrokeStyle(3, 0xe23b2e, 0.9));
        this.tweens.add({ targets: warn, alpha: 0.55, duration: 450, yoyo: true, repeat: 1, onComplete: () => this.fxDrop(warn) });
        break;
      }
    }
    await this.fxWait(900);
  }
  playBossPatternCast(style: BossPatternStyle, foe: Foe, hx: number, hy: number): void {
    const C = style.color, A = style.accent;
    const bx = foe.homeX, by = foe.homeY - 40;
    switch (style.kind) {
      case 'lunarCross': {
        const g = this.fxGfx(5962).setPosition(hx, hy - 30);
        g.lineStyle(24, C, 0.45); this.fxStroke(g, [[-130, 0], [130, 0]]); this.fxStroke(g, [[0, -130], [0, 130]]);
        g.lineStyle(8, A, 0.95); this.fxStroke(g, [[-130, 0], [130, 0]]); this.fxStroke(g, [[0, -130], [0, 130]]);
        g.setScale(0.3);
        this.tweens.add({ targets: g, scale: 1.2, alpha: 0, duration: 400, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        this.fxDoubleRing(hx, hy - 30, C, A, 120, 360);
        for (const s of [-1, 1]) {
          const m = this.fxRing(hx + s * 44, hy - 30, 30, A, 3, 0.95, 5956);
          this.tweens.add({ targets: m, scale: 2.1, alpha: 0, duration: 420, onComplete: () => this.fxDrop(m) });
        }
        this.fxSparks(hx, hy - 30, C, 14, 170, 420, { size: 3 });
        break;
      }
      case 'tidalRings': {
        for (let k = 0; k < 4; k++) {
          const ring = this.fxRing(hx, hy - 20, 22, k % 2 ? A : C, 5 - k, 0.95, 5945);
          this.tweens.add({ targets: ring, scale: 6.5 - k, alpha: 0, duration: 520 + k * 60, delay: k * 70, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(ring) });
        }
        this.fxSparks(hx, hy - 10, C, 16, 130, 560, { angle: -Math.PI / 2, spread: 1.8, gravity: 30, size: 3.2 });
        this.fxSparks(hx, hy - 10, A, 8, 80, 520, { angle: -Math.PI / 2, spread: 1.2, gravity: 20, size: 2.4 });
        break;
      }
      case 'forgeFan': {
        const a0 = Math.atan2(hy - by, hx - bx);
        const R = Math.max(190, Math.hypot(hx - bx, hy - by) + 70);
        const g = this.fxGfx(5958).setPosition(bx, by);
        const p1: [number, number] = [Math.cos(a0 - 0.42) * R, Math.sin(a0 - 0.42) * R];
        const p2: [number, number] = [Math.cos(a0) * R * 1.06, Math.sin(a0) * R * 1.06];
        const p3: [number, number] = [Math.cos(a0 + 0.42) * R, Math.sin(a0 + 0.42) * R];
        g.fillStyle(C, 0.45); this.fxFill(g, [[0, 0], p1, p2, p3]);
        g.fillStyle(A, 0.65); this.fxFill(g, [[0, 0], [Math.cos(a0 - 0.18) * R * 0.9, Math.sin(a0 - 0.18) * R * 0.9], [Math.cos(a0 + 0.18) * R * 0.9, Math.sin(a0 + 0.18) * R * 0.9]]);
        g.lineStyle(4, A, 0.95); this.fxStroke(g, [p1, p2, p3]);
        g.lineStyle(3, A, 0.9);
        for (let k = -2; k <= 2; k++) { const a = a0 + k * 0.15; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95); g.strokePath(); }
        g.setScale(0.35);
        this.tweens.add({ targets: g, scale: 1.1, alpha: 0, duration: 460, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        this.fxSparks(hx, hy - 20, C, 18, 190, 460, { angle: a0, spread: 0.9, gravity: 16, size: 3.2 });
        this.fxSparks(hx, hy - 20, A, 10, 120, 420, { angle: a0, spread: 0.7, gravity: 6, size: 2.4 });
        this.fxDoubleRing(hx, hy - 20, C, A, 110, 360);
        break;
      }
      case 'stormStrikes': {
        const spots: Array<[number, number]> = [[0, 0], [-72, -46], [74, -34], [-46, 52], [52, 58]];
        spots.forEach(([dx, dy], i) => {
          const x = hx + dx, y = hy + dy - 24;
          const g = this.fxGfx(5964);
          const pts: Array<[number, number]> = [[x, y - 250]];
          for (let k = 1; k <= 5; k++) { const f = k / 6; pts.push([x + (k % 2 ? 14 : -12) + ((i * 7) % 9 - 4), y - 250 + 250 * f]); }
          pts.push([x, y]);
          g.lineStyle(10, A, 0.4); this.fxStroke(g, pts);
          g.lineStyle(4, C, 0.98); this.fxStroke(g, pts);
          g.lineStyle(1.5, 0xffffff, 0.95); this.fxStroke(g, pts);
          this.tweens.add({ targets: g, alpha: 0, duration: 330, delay: i * 45, onComplete: () => this.fxDrop(g) });
          const flash = this.fxRing(x, y, 14, C, 3, 0.95, 5958);
          this.tweens.add({ targets: flash, scale: 3.2, alpha: 0, duration: 340, delay: i * 45, onComplete: () => this.fxDrop(flash) });
        });
        this.fxSparks(hx, hy - 30, C, 18, 160, 420, { size: 2.8, gravity: 20 });
        break;
      }
      case 'runeDiamond': {
        const g = this.fxGfx(5960).setPosition(hx, hy - 30);
        g.lineStyle(6, C, 0.95); this.fxStroke(g, this.fxPoly(0, 0, 58, 4), true);
        g.lineStyle(3, A, 0.95); this.fxStroke(g, this.fxPoly(0, 0, 36, 4, 0), true);
        g.lineStyle(4, A, 0.85);
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; this.fxStroke(g, [[Math.cos(a) * 40, Math.sin(a) * 40], [Math.cos(a) * 120, Math.sin(a) * 120]]); }
        g.setScale(0.35);
        this.tweens.add({ targets: g, scale: 1.25, angle: 90, alpha: 0, duration: 460, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        this.fxDoubleRing(hx, hy - 30, C, A, 120, 380);
        this.fxSparks(hx, hy - 30, C, 16, 150, 440, { size: 2.8 });
        break;
      }
      case 'globalBeam': {
        const view = this.cameras.main.worldView;
        const vx = view.x, vw = view.width, y = hy - 30;
        const g = this.fxGfx(5964).setPosition(vx, y);
        g.fillStyle(C, 0.5); g.fillRect(0, -28, vw, 56);
        g.fillStyle(0xffffff, 0.95); g.fillRect(0, -10, vw, 20);
        g.lineStyle(3, A, 0.95); g.beginPath(); g.moveTo(0, -28); g.lineTo(vw, -28); g.moveTo(0, 28); g.lineTo(vw, 28); g.strokePath();
        g.setScale(1, 0.15);
        this.tweens.add({ targets: g, scaleY: 1.6, alpha: 0, duration: 520, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        this.fxDoubleRing(hx, hy - 30, C, A, 150, 420);
        this.fxSparks(hx, hy - 30, C, 20, 190, 460, { size: 3 });
        break;
      }
      case 'chaosSpiral': {
        for (let k = 0; k < 2; k++) {
          const g = this.fxGfx(5958).setPosition(hx, hy - 30);
          for (let j = 0; j < 3; j++) { g.lineStyle(5 - j, j % 2 ? A : C, 0.9); const r = 26 + j * 16; g.beginPath(); g.arc(0, 0, r, j * 2.1, j * 2.1 + 2.4, false); g.strokePath(); }
          g.setScale(0.35).setAngle(k ? 60 : 0);
          this.tweens.add({ targets: g, scale: 1.6, angle: k ? -210 : 210, alpha: 0, duration: 480, ease: 'Quad.easeOut', onComplete: () => this.fxDrop(g) });
        }
        this.fxDoubleRing(hx, hy - 30, C, A, 120, 380);
        this.fxSparks(hx, hy - 30, C, 10, 140, 440, { size: 2.8 });
        this.fxSparks(hx, hy - 30, A, 10, 140, 440, { size: 2.8 });
        break;
      }
      default: {
        this.shockwave(hx, hy - 30, 0xff7a6b, 110);
        break;
      }
    }
  }
  tweenP(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise(resolve => { this.tweens.add({ ...config, onComplete: () => resolve() }); });
  }
  async heroAct(): Promise<void> {
    const id = this.battleId;
    this.acting = true;
    if (this.heroDotStacks > 0) {
      const tick = dotTick(this.heroDotStacks, this.stats().maxHp);
      this.save.hp -= tick;
      this.damageNumber(this.hero.x, this.hero.y - 150, `독 -${tick} (${this.heroDotStacks}중첩)`, '#b8ff7a');
      if (this.heroDotStacks >= 2 && this.potionCount('cleansePotion') > 0
          && Date.now() >= this.cleanseCdUntil && this.save.autoHunt) this.usePotion('cleansePotion', true);
      this.refreshBattleUi();
      if (this.save.hp <= 0) { this.acting = false; this.loseBattle(); return; }
    }
    if (this.heroDefBreakTurns > 0 && --this.heroDefBreakTurns === 0) this.heroDefBreak = 0;
    const alive = this.foes.filter(f => !f.dead);
    if (!alive.length) { this.acting = false; return; }
    if (autoPotionShouldUse(this.save.autoHunt, this.save.hp / Math.max(1, this.stats().maxHp),
        this.potionCount(this.bestHpPotionId()), this.potionCooldownUntil, Date.now())) {
      this.usePotion(this.bestHpPotionId(), true);
    }
    let skillId = this.queuedSkill;
    this.queuedSkill = null;
    // SC-002 skill tutorial: keep the highlighted first skill off cooldown until
    // the player taps it once (the tutorial asks for a real 1회 사용).
    const tutorialSkillHold = this.save.tutorialStage === 'sc002_skill' && !this.tutorialSkillUsed;
    if (!skillId && this.autoBattle && !tutorialSkillHold) {
      const s = this.stats();
      const ready = this.equippedSkills().filter(k => (this.cooldowns[k.id] ?? 0) <= 0 && this.save.mp >= k.mp);
      const healSk = ready.find(k => k.heal);
      const shieldSk = ready.find(k => k.shield);
      const aoeSk = ready.find(k => k.aoe);
      const singleSk = ready.filter(k => !k.aoe && !k.heal && !k.shield).sort((a, b) => b.mult - a.mult)[0];
      if (this.save.hp < s.maxHp * 0.4 && healSk) skillId = healSk.id;
      else if (this.heroShield <= 0 && this.save.hp < s.maxHp * 0.65 && shieldSk) skillId = shieldSk.id;
      else if (alive.length > 1 && aoeSk) skillId = aoeSk.id;
      else if (singleSk) skillId = singleSk.id;
      else skillId = 'basic';
    }
    if (!skillId) skillId = 'basic';
    const sk = SKILLS.find(k => k.id === skillId);
    const s = this.stats();
    const homeX = this.hero.x, homeY = this.hero.y;
    if (sk?.shield) {
      this.heroAnim('cast');
      this.save.mp -= sk.mp; this.cooldowns[sk.id] = sk.cooldown;
      this.heroShield += Math.round(s.maxHp * sk.shield * (1 + 0.18 * ((this.save.skillLevels[sk.id] ?? 1) - 1)));
      audio.playSfx('guard_block');
      const shieldVfx = this.playSkillVfx(sk, homeX, homeY - 60, [{ x: homeX, y: homeY }]);
      this.damageNumber(homeX, homeY - 110, `보호막 +${this.heroShield}`, '#7ac7ff', true);
      await this.tweenP({ targets: this.heroSprite, y: -8, duration: 170, yoyo: true }); this.heroSprite.y = 0;
      await shieldVfx;
      if (id !== this.battleId) return;
    } else if (sk?.heal) {
      this.heroAnim('cast');
      this.save.mp -= sk.mp; this.cooldowns[sk.id] = sk.cooldown;
      const amount = Math.round(s.maxHp * sk.heal);
      this.save.hp = Math.min(s.maxHp, this.save.hp + amount);
      audio.playSfx('heal');
      const healVfx = this.playSkillVfx(sk, homeX, homeY - 60, [{ x: homeX, y: homeY }]);
      this.damageNumber(homeX, homeY - 110, `+${amount}`, '#8dff9a', true);
      await this.tweenP({ targets: this.heroSprite, y: -8, duration: 170, yoyo: true }); this.heroSprite.y = 0;
      await healVfx;
      if (id !== this.battleId) return;
    } else {
      const focus = this.foes[this.focusFoe] && !this.foes[this.focusFoe].dead ? this.foes[this.focusFoe] : alive[0];
      const targets = sk?.aoe ? alive : [focus];
      const tx = targets[0].sprite.x, ty = targets[0].sprite.y;
      this.heroSprite.setFlipX(tx < homeX);
      this.heroAnim(sk ? 'skill' : 'attack');
      const ranged = this.save.classId === 'mage' || this.save.classId === 'archer';
      const elemColor = this.save.classId === 'mage' ? 0xff9a3d : this.save.classId === 'archer' ? 0x8dff9a
        : this.save.classId === 'guardian' ? 0xffe9a3 : 0x7ae8ff;
      const vfxTargets = targets.map(t => ({ x: t.sprite.x, y: t.sprite.y - 45 }));
      if (ranged) {
        // Stage 21 batch2 [21-4]: skills use their own VFX instead of the shared orb.
        if (sk) await this.playSkillVfx(sk, homeX, homeY - 58, vfxTargets);
        else await this.projectile(homeX, homeY - 58, tx, ty - 48, elemColor);
      } else {
        // lunge with afterimage trail
        if (this.effectiveQuality === 'high') {
          const ghost = this.fxTrack(this.add.sprite(homeX, homeY, this.heroSprite.texture.key)
            .setOrigin(0.5, 1).setScale(this.heroSprite.scaleX, this.heroSprite.scaleY)
            .setFlipX(this.heroSprite.flipX).setAlpha(0.4).setDepth(4990).setTint(0x7ae8ff));
          this.tweens.add({ targets: ghost, alpha: 0, duration: 300, onComplete: () => this.fxDrop(ghost) });
        }
        await this.tweenP({ targets: this.hero, x: homeX + (tx - homeX) * 0.55, y: homeY + (ty - homeY) * 0.55, duration: 170, ease: 'Quad.easeOut' });
        if (sk) await this.playSkillVfx(sk, homeX, homeY, vfxTargets);
      }
      if (id !== this.battleId) return;
      if (sk) { this.save.mp -= sk.mp; this.cooldowns[sk.id] = sk.cooldown; }
      audio.playSfx(this.heroAttackSfx());
      for (const foe of targets) {
        const mult = sk ? awakenedSkillMult(sk.mult, this.save.skillLevels[sk.id] ?? 1, !!this.save.advanced[this.save.classId] && SKILLS.filter(x => x.classId === this.save.classId)[3]?.id === sk.id, !!this.save.advanced2[this.save.classId] && SKILLS.filter(x => x.classId === this.save.classId)[3]?.id === sk.id) : 1;
        if (!sk && foe.def.archetype === 'assassin' && this.rng() < 0.25) {
          audio.playSfx('evade_dodge');
          this.damageNumber(foe.sprite.x, foe.sprite.y - 105, '회피!', '#7ae8ff', true);
          continue;
        }
        const bossBonus = foe.def.boss ? 1 + (setBonusFor(this.setCounts()).bossDmg ?? 0) + this.equipOptTotal('bossDmg') / 100 : 1;
        const penDef = Math.round(foe.def.def * (1 - Math.min(0.6, this.equipOptTotal('pen') / 100)));
        const hit = calcDamage(s.atk * (1 + this.partyAtkBuff) * bossBonus * (foe === focus && !this.autoBattle ? FOCUS_BONUS : 1), penDef, mult, s.critRate, s.critDmg, this.rng);
        this.damageFoe(foe, hit.damage, s.maxHp, true);
        if (sk) this.skillImpactFx(sk, foe.sprite.x, foe.sprite.y - 45, hit.crit);
        else this.slashFx(foe.sprite.x, foe.sprite.y - 45, 0xffe9b0, hit.crit);
        this.damageNumber(foe.sprite.x, foe.sprite.y - 105, String(hit.damage), hit.crit ? '#ffd93d' : '#ffffff', hit.crit);
        if (hit.crit) { audio.playSfx('critical_hit'); this.hitStop(85); }
        else if (sk) this.hitStop(40);
        if (foe.hp > 0) this.playChar(foe.sprite, 'hit', false);
        this.tweens.add({ targets: foe.sprite, x: foe.homeX + (foe.homeX > homeX ? 14 : -14), duration: 70, yoyo: true });
        foe.sprite.setTintFill(0xffffff);
        this.time.delayedCall(90, () => foe.sprite.clearTint());
      }
      this.shakeFx(90, 0.0025);
      await this.tweenP({ targets: this.hero, x: homeX, y: homeY, duration: 200, ease: 'Quad.easeInOut' });
    }
    this.save.mp = Math.min(s.maxMp, this.save.mp + 1.5);
    if (id === this.battleId && this.inBattle) { this.heroAnimState = ''; this.heroAnim('idle'); }
    this.acting = false;
    this.refreshBattleUi();
    if (this.foes.every(f => f.dead)) this.winBattle();
  }
  // Lv.200: single damage path — shield, dmg-taken mult, thorns, glacial,
  // volatile, boss phases. Existing foes (no affix/phase) behave as before.
  damageFoe(foe: Foe, raw: number, attackerMaxHp: number, isHero = false): number {
    let dmg = Math.max(1, Math.round(raw * (foe.dmgTakenMult ?? 1)));
    if ((foe.shield ?? 0) > 0) {
      const absorbed = Math.min(foe.shield!, dmg);
      foe.shield! -= absorbed; dmg -= absorbed;
      if (absorbed > 0) this.damageNumber(foe.sprite.x, foe.sprite.y - 130, `보호막 -${absorbed}`, '#7ac7ff');
    }
    foe.hp -= dmg;
    if (dmg > this.battleMaxHit) this.battleMaxHit = dmg; // Stage 21 3차 [21-4]: 전투 최대 데미지 추적
    if (foe.def.archetype === 'warden' && dmg > 0) {
      const th = thornDamage(dmg, attackerMaxHp);
      if (isHero) { this.save.hp -= th; this.damageNumber(this.hero.x, this.hero.y - 140, `가시 -${th}`, '#ffb3a3'); }
    }
    if (isHero && foe.affixes?.includes('glacial') && this.rng() < 0.25) {
      this.heroGauge = Math.max(0, this.heroGauge - 20);
      this.damageNumber(this.hero.x, this.hero.y - 140, '빙결! 행동 지연', '#a8e8ff');
    }
    // boss phases
    const ph = nextPhase(foe.def.phases, Math.max(0, foe.hp) / foe.maxHp, foe.phaseIdx ?? -1);
    if (ph >= 0 && foe.hp > 0) {
      foe.phaseIdx = ph;
      const p = foe.def.phases![ph];
      this.showRegionBanner(foe.def.name, p.name);
      this.toast(`${foe.def.name} — ${p.name}!`);
      if (p.shieldPct) foe.shield = (foe.shield ?? 0) + Math.round(foe.maxHp * p.shieldPct);
      if (p.dmgTakenMult) foe.dmgTakenMult = p.dmgTakenMult;
      if (p.atkMult) foe.phaseAtkMult = p.atkMult;
      if (p.spdMult) foe.phaseSpdMult = p.spdMult;
      if (p.summon) for (let i = 0; i < p.summon.count; i++) this.summonFoe(p.summon.id, foe);
      if (p.aoeBig) {
        const st = this.stats();
        const blast = Math.round(st.maxHp * 0.15);
        this.save.hp -= blast;
        this.damageNumber(this.hero.x, this.hero.y - 150, `광역 -${blast}`, '#ff8a7a', true);
        this.shockwave(foe.homeX, foe.homeY - 40, 0xff7a6b, 150);
      }
    }
    if (foe.hp <= 0 && !foe.dead) {
      if (foe.affixes?.includes('volatile')) {
        const st = this.stats();
        const blast = Math.round(st.maxHp * 0.18);
        this.time.delayedCall(1200, () => {
          if (!this.inBattle) return;
          this.save.hp -= blast;
          this.damageNumber(this.hero.x, this.hero.y - 150, `폭발 -${blast}`, '#ffb03a', true);
          this.refreshBattleUi();
          if (this.save.hp <= 0) this.loseBattle();
        });
        this.toast('폭발 접두사! 1.2초 후 폭발한다');
      }
      this.killFoe(foe);
    }
    return dmg;
  }
  summonFoe(monsterId: string, from: Foe, hpPct = 1, atkPct = 1): void {
    if (this.foes.filter(f => !f.dead).length >= 4) return; // field cap
    const base = MONSTERS[monsterId]; if (!base) return;
    const region = regionById(base.regionId ?? 'meadow');
    let def = scaledMonsterStats(base, this.save.level, regionLevelCapOf(region), region.scale);
    def = { ...def, hp: Math.round(def.hp * hpPct), atk: Math.round(def.atk * atkPct), exp: 0, gold: 0 };
    // R03/R08: pick a summon slot that keeps clear of living foes and
    // stays inside the region instead of a purely random offset.
    const curRegion = this.currentRegion();
    const aliveFoes = this.foes.filter(f => !f.dead);
    const candidates: Array<[number, number]> = [[-96, 40], [96, 40], [0, 84], [-128, -6], [128, -6], [0, -84]];
    let fx = Phaser.Math.Clamp(from.homeX, 78, WORLD_W - 78);
    let fy = Phaser.Math.Clamp(from.homeY + 64, curRegion.y0 + 88, curRegion.y1 - 72);
    for (const [dx, dy] of candidates) {
      const cx = Phaser.Math.Clamp(from.homeX + dx, 78, WORLD_W - 78);
      const cy = Phaser.Math.Clamp(from.homeY + dy, curRegion.y0 + 88, curRegion.y1 - 72);
      if (aliveFoes.every(f => Math.hypot(f.homeX - cx, f.homeY - cy) > 88)) { fx = cx; fy = cy; break; }
    }
    const sprite = this.makeMonsterChar(def, fx, fy - 44, 60, ['idle', 'attack', 'hit', 'defeat']).setDepth(5000 + fy);
    sprite.setAlpha(0);
    const shadow = this.add.ellipse(fx, fy + 2, 52, 16, 0x000000, 0.3).setDepth(4999);
    shadow.setData('foeShadow', true);
    shadow.setAlpha(0);
    const labelDy = 0;
    const name = this.addNamePlate(fx, fy - (def.boss ? 132 : 72) + labelDy, `${def.name} Lv.${def.level}`, 5600);
    name.setAlpha(0);
    const bar = this.add.graphics().setDepth(22000);
    bar.setAlpha(0);
    const foe: Foe = { def, hp: def.hp, maxHp: def.hp, gauge: 5, acts: 0, sprite, bar, name,
      homeX: fx, homeY: fy, dead: false, labelDy, shield: 0, affixes: [], dmgTakenMult: 1,
      phaseIdx: -1, phaseAtkMult: 1, phaseSpdMult: 1, summoned: true, shadow };
    sprite.setInteractive({ useHandCursor: true });
    sprite.on('pointerdown', () => { this.focusFoe = this.foes.indexOf(foe); });
    this.foes.push(foe);
    this.tweens.add({ targets: sprite, y: fy, alpha: 1, duration: 340, ease: 'Bounce.easeOut' });
    this.tweens.add({ targets: [name, shadow, bar], alpha: 1, duration: 300, delay: 50 });
    this.layoutBattleLabels();
    this.buildAtbIcons();
    this.refreshBattleUi();
    this.toast(`${def.name} 소환!`);
  }
  killFoe(foe: Foe): void {
    if (foe.dead) return;
    this.battleKills++; // Stage 21 3차 [21-4]: 전투 처치 수 추적
    foe.dead = true; foe.bar.clear(); foe.bar.setVisible(false); foe.name.setVisible(false); foe.name.destroy();
    this.playChar(foe.sprite, 'defeat', false);
    this.burst(foe.homeX, foe.homeY - 46, 0xffd97a, 20, 160, 560);
    const shadow = foe.shadow;
    // R06: the ground shadow fades in place; it must not float up with
    // the body or outlive it.
    this.tweens.add({
      targets: foe.sprite, alpha: 0, y: '-=26', duration: 550,
      onComplete: () => foe.sprite.destroy(),
    });
    if (shadow) this.tweens.add({
      targets: shadow, alpha: 0, duration: 420,
      onComplete: () => shadow.destroy(),
    });
    this.sparkle(foe.homeX, foe.homeY - 50, 0xffd97a);
  }
  async compAct(ally: Ally): Promise<void> {
    const id = this.battleId;
    this.acting = true; ally.acts++;
    const alive = this.foes.filter(f => !f.dead);
    if (!alive.length || ally.dead) { this.acting = false; return; }
    const s = this.stats();
    // healer: heal the most wounded party member
    if (ally.role === 'healer') {
      const wounded: Array<{ name: string; ratio: number; heal: (n: number) => void; x: number; y: number }> = [
        { name: '토미', ratio: this.save.hp / s.maxHp, x: this.hero.x, y: this.hero.y,
          heal: (n: number) => { this.save.hp = Math.min(s.maxHp, this.save.hp + n); } },
        ...this.allies.filter(a => !a.dead).map(a => ({
          name: a.name, ratio: a.hp / a.maxHp, x: a.homeX, y: a.homeY,
          heal: (n: number) => { a.hp = Math.min(a.maxHp, a.hp + n); },
        })),
      ].sort((a, b) => a.ratio - b.ratio);
      if (wounded[0].ratio < (this.save.companionMode === 'support' ? 0.8 : this.save.companionMode === 'attack' ? 0.4 : 0.62)) {
        const amount = Math.round(s.maxHp * 0.28);
        wounded[0].heal(amount);
        this.playChar(ally.sprite, 'cast', false);
        audio.playSfx('heal'); this.sparkle(wounded[0].x, wounded[0].y - 55, 0x8dff9a);
        this.damageNumber(wounded[0].x, wounded[0].y - 105, `+${amount}`, '#8dff9a', true);
        await this.tweenP({ targets: ally.sprite, y: ally.homeY - 12, duration: 150, yoyo: true });
        if (!ally.dead) this.playChar(ally.sprite, 'idle', false);
        this.acting = false; this.refreshBattleUi();
        return;
      }
    }
    // support: buff party attack every 3rd action
    if (ally.role === 'support' && ally.acts % (this.save.companionMode === 'support' ? 2 : 3) === 1) {
      this.partyAtkBuff = Math.min(0.3, this.partyAtkBuff + 0.1);
      this.playChar(ally.sprite, 'cast', false);
      audio.playSfx('magic_attack'); this.sparkle(this.hero.x, this.hero.y - 60, 0xffd97a);
      this.damageNumber(this.hero.x, this.hero.y - 110, '공격 강화!', '#ffd97a', true);
      await this.tweenP({ targets: ally.sprite, y: ally.homeY - 12, duration: 150, yoyo: true });
      this.acting = false; this.refreshBattleUi();
      return;
    }
    const aoe = ally.role === 'dps' && alive.length > 1 && ally.acts % 2 === 0;
    const targets = aoe ? alive : [alive[0]];
    const tx = targets[0].sprite.x, ty = targets[0].sprite.y;
    this.playChar(ally.sprite, 'attack', false);
    if (ally.id === 'kai' || ally.id === 'ria') {
      await this.projectile(ally.homeX, ally.homeY - 52, tx, ty - 48, ally.id === 'kai' ? 0xc79aff : 0x8dff9a);
    } else {
      await this.tweenP({ targets: ally.sprite, x: ally.homeX + (tx - ally.homeX) * 0.5, y: ally.homeY + (ty - ally.homeY) * 0.5, duration: 160, ease: 'Quad.easeOut' });
    }
    if (id !== this.battleId) return;
    audio.playSfx(ally.id === 'kai' ? 'bow_attack' : ally.id === 'ria' ? 'magic_attack' : 'sword_slash');
    for (const foe of targets) {
      const mult = ally.role === 'dps' ? (aoe ? 1.25 : 1.7) : ally.role === 'healer' ? 0.9 : 1.0;
      const hit = calcDamage(ally.atk * (1 + this.partyAtkBuff), foe.def.def, mult, 0.1, 1.7, this.rng);
      this.damageFoe(foe, hit.damage, ally.maxHp, false);
      if (foe.hp > 0) this.playChar(foe.sprite, 'hit', false);
      if (hit.crit) this.hitStop(60);
      this.slashFx(foe.sprite.x, foe.sprite.y - 45, ally.role === 'dps' ? 0xc79aff : 0xbfe3ff, hit.crit);
      this.damageNumber(foe.sprite.x, foe.sprite.y - 105, String(hit.damage), hit.crit ? '#ffd93d' : '#cfe8ff', hit.crit);
      foe.sprite.setTintFill(0xffffff);
      this.time.delayedCall(90, () => foe.sprite.clearTint());
    }
    await this.tweenP({ targets: ally.sprite, x: ally.homeX, y: ally.homeY, duration: 190, ease: 'Quad.easeInOut' });
    if (!ally.dead) this.playChar(ally.sprite, 'idle', false);
    this.acting = false;
    this.refreshBattleUi();
    if (this.foes.every(f => f.dead)) this.winBattle();
  }
  async foeAct(foe: Foe): Promise<void> {
    const id = this.battleId;
    this.acting = true; foe.acts++;
    const s = this.stats();
    // Lv.200 archetype / affix hooks (no-op for legacy foes)
    if (foe.affixes?.includes('regen') && foe.hp > 0) {
      const heal = Math.round(foe.maxHp * 0.03);
      foe.hp = Math.min(foe.maxHp, foe.hp + heal);
      this.damageNumber(foe.sprite.x, foe.sprite.y - 130, `재생 +${heal}`, '#8dff9a');
    }
    if ((foe.def.archetype === 'warden' || foe.affixes?.includes('warded')) && foe.acts % 2 === 0) {
      for (const ally of this.foes.filter(f => !f.dead)) {
        ally.shield = (ally.shield ?? 0) + Math.round(ally.maxHp * 0.12);
      }
      this.toast(`${foe.def.name}의 수호막!`);
    }
    if (foe.def.archetype === 'commander' && foe.acts % 3 === 0 && foe.def.summonId) {
      if (this.foes.filter(f => !f.dead && f.summoned).length < 2) this.summonFoe(foe.def.summonId, foe);
    }
    if (foe.affixes?.includes('summoner') && foe.acts % 3 === 0) {
      if (this.foes.filter(f => !f.dead && f.summoned).length < 2) {
        this.summonFoe(foe.def.summonId ?? foe.def.id, foe, 0.25, 0.6);
      }
    }
    if (foe.def.archetype === 'caster' && foe.acts % 2 === 0) {
      this.heroDotStacks = Math.min(3, this.heroDotStacks + 1);
      this.toast(`독 중첩 ${this.heroDotStacks}/3 — 정화 물약으로 해제`);
    }
    if (foe.def.archetype === 'bruiser' && foe.acts % 3 === 0) {
      this.heroDefBreak = Math.min(0.24, this.heroDefBreak + 0.12);
      this.heroDefBreakTurns = 3;
      this.toast(`방어 파괴 -${Math.round(this.heroDefBreak * 100)}%`);
    }
    const enraged = foe.def.boss && foe.hp < foe.maxHp * 0.3;
    const bigAttack = foe.def.boss && foe.acts % 3 === 0;
    const patternStyle = bigAttack ? this.bossPatternFor(foe) : null;
    if (bigAttack && patternStyle) {
      this.toast(`${foe.def.name}의 ${foe.def.pattern ?? '강타'} 예고!`);
      await this.playBossPatternTelegraph(patternStyle, foe);
      if (id !== this.battleId || foe.dead) { this.acting = false; return; }
    }
    // target: guardian taunts; otherwise random party member
    const aliveAllies = this.allies.filter(a => !a.dead);
    const taunt = this.save.classId === 'guardian' && this.rng() < 0.7;
    const targetAlly = !taunt && aliveAllies.length && this.rng() < aliveAllies.length / (aliveAllies.length + 1)
      ? aliveAllies[Math.floor(this.rng() * aliveAllies.length)] : null;
    const hx = targetAlly ? targetAlly.homeX : this.hero.x;
    const hy = targetAlly ? targetAlly.homeY : this.hero.y;
    this.playChar(foe.sprite, 'attack', false);
    await this.tweenP({ targets: foe.sprite, x: foe.homeX + (hx - foe.homeX) * 0.5, y: foe.homeY + (hy - foe.homeY) * 0.5, duration: 180, ease: 'Quad.easeOut' });
    if (id !== this.battleId) return;
    // dodge: hero class-based, allies flat
    const dodgeChance = targetAlly ? 0.08
      : this.save.classId === 'archer' ? 0.15 : this.save.classId === 'mage' ? 0.08
      : this.save.classId === 'guardian' ? 0.05 : 0.10;
    if (!bigAttack && this.rng() < dodgeChance) {
      this.damageNumber(hx, hy - 115, '회피!', '#7ae8ff', true);
      if (targetAlly) this.playChar(targetAlly.sprite, 'dodge', false);
      else { this.heroAnimState = ''; this.heroAnim('dodge'); }
      audio.playSfx('evade_dodge');
      await this.tweenP({ targets: foe.sprite, x: foe.homeX, y: foe.homeY, duration: 210, ease: 'Quad.easeInOut' });
      if (!foe.dead) this.playChar(foe.sprite, 'idle', false);
      if (targetAlly && !targetAlly.dead) this.playChar(targetAlly.sprite, 'idle', false);
      if (!targetAlly) { this.heroAnimState = ''; this.heroAnim('idle'); }
      this.acting = false; this.refreshBattleUi();
      return;
    }
    const targetDef = targetAlly ? targetAlly.def : Math.round(s.def * (1 - this.heroDefBreak));
    const commanderAura = this.foes.some(f => !f.dead && f !== foe && f.def.archetype === 'commander') ? 1.15 : 1;
    const frenzy = foe.affixes?.includes('frenzy') && foe.hp < foe.maxHp * 0.35 ? 1.45 : 1;
    const assassinFirst = foe.def.archetype === 'assassin' && !foe.firstStruck;
    if (assassinFirst) foe.firstStruck = true;
    const hit = calcDamage(foe.def.atk * (enraged ? 1.25 : 1) * commanderAura * frenzy * (foe.phaseAtkMult ?? 1),
      assassinFirst ? Math.round(targetDef * 0.7) : targetDef,
      (bigAttack ? 1.35 : 1) * (assassinFirst ? 1.6 : 1), assassinFirst ? 1 : 0.08, 1.6, this.rng);
    if (foe.affixes?.includes('vampiric')) {
      foe.hp = Math.min(foe.maxHp, foe.hp + Math.round(hit.damage * 0.3));
    }
    audio.playSfx('player_hurt'); this.slashFx(hx, hy - 50, 0xff9a7a);
    if (targetAlly) {
      targetAlly.hp -= hit.damage;
      this.damageNumber(hx, hy - 115, String(hit.damage), '#ff8a7a', hit.crit || bigAttack);
      this.playChar(targetAlly.sprite, targetAlly.hp <= 0 ? 'defeat' : 'hit', false);
      targetAlly.sprite.setTint(0xffc4b8);
      this.time.delayedCall(80, () => targetAlly.sprite.clearTint());
      if (targetAlly.hp <= 0 && !targetAlly.dead) {
        targetAlly.dead = true; targetAlly.bar.clear();
        this.toast(`${targetAlly.name} 쓰러졌다!`);
        this.tweens.add({ targets: [targetAlly.sprite, targetAlly.shadow, targetAlly.nameText], alpha: 0.35, duration: 500 });
      }
    } else {
      let dmg = hit.damage;
      if (this.heroShield > 0) {
        const absorbed = Math.min(this.heroShield, dmg);
        this.heroShield -= absorbed; dmg -= absorbed;
        if (absorbed > 0) { audio.playSfx('guard_block'); this.damageNumber(hx, hy - 140, `보호막 -${absorbed}`, '#7ac7ff'); }
      }
      this.save.hp -= dmg;
      this.damageNumber(hx, hy - 115, String(dmg), '#ff8a7a', hit.crit || bigAttack);
      this.heroAnimState = ''; this.heroAnim('hit');
      this.heroSprite.setTint(0xffc4b8);
      this.time.delayedCall(80, () => this.heroSprite.clearTint());
    }
    this.shakeFx(bigAttack ? 220 : 110, bigAttack ? 0.007 : 0.0035);
    if (bigAttack) { this.hitStop(70); this.playBossPatternCast(patternStyle ?? bossPatternStyle(foe.def.patternId), foe, hx, hy); }
    await this.tweenP({ targets: foe.sprite, x: foe.homeX, y: foe.homeY, duration: 210, ease: 'Quad.easeInOut' });
    if (!foe.dead) this.playChar(foe.sprite, 'idle', false);
    if (targetAlly && !targetAlly.dead) this.playChar(targetAlly.sprite, 'idle', false);
    if (!targetAlly && this.save.hp > 0) { this.heroAnimState = ''; this.heroAnim('idle'); }
    this.acting = false;
    this.refreshBattleUi();
    if (this.save.hp <= 0) this.loseBattle();
  }
  endBattleCleanup(): void {
    this.battleId++;
    // Stage 21 batch2: destroy every tracked skill/boss VFX and stop its tween (0 leaks).
    this.clearBattleFx();
    // Stage 12: never leak the battle pacing accelerator into field/UI timers.
    if (this.hitStopTimer !== null) { window.clearTimeout(this.hitStopTimer); this.hitStopTimer = null; }
    this.tweens.timeScale = 1; this.time.timeScale = 1; this.anims.globalTimeScale = 1;
    for (const pp of this.pois) if (pp.alive) { pp.sprite.setVisible(true); pp.label.setVisible(true); pp.shadow?.setVisible(true); }
    for (const f of this.foes) {
      f.sprite.destroy(); f.bar.destroy(); f.name.destroy();
      f.shadow?.destroy();
    }
    for (const a of this.allies) {
      const cst = this.save.companions[a.id];
      cst.hp = a.dead ? Math.ceil(a.maxHp * 0.5) : Math.max(1, Math.ceil(a.hp));
      a.sprite.destroy(); a.bar.destroy(); a.nameText.destroy(); a.shadow.destroy();
    }
    this.allies = []; this.heroShield = 0; this.partyAtkBuff = 0;
    document.body.classList.remove('battle');
    for (const img of this.fadedDecor) if (img.active) img.setAlpha(1);
    this.fadedDecor = [];
    this.heroBar?.clear();
    this.foes = []; this.inBattle = false; this.acting = false; this.battleIsBoss = false;
    this.battleKindShown = 'field';
    this.syncBattleModeBadge(null, '');
    this.refreshFollowers(); // QA-034: field sprites rebuilt once from saved party
    this.pet.setVisible(this.petVisible());
    document.body.classList.remove('in-battle');
    $('questChip').style.display = '';
    this.cameras.main.zoomTo(1, 450);
    this.cameras.main.setFollowOffset(0, 0);
  }
  winBattle(): void {
    if (!this.inBattle) return; // QA-035: reward settles exactly once
    // Stage 21 3차 [21-4]: 정산 전에 이번 전투의 실측 요약(소요 시간·처치 수·최대 데미지)을 캡처한다.
    const battleSummary = this.battleSummary();
    const poi = this.battlePoi!;
    const ctx = this.battleCtx;
    const waveIndex = this.dungeonWave;
    // Early story tutorial battles (SC-001 slime → SC-002, SC-002 skill battle → SC-003).
    const tutorialFight1 = this.save.tutorialStage === 'sc001_fight' && ctx.kind === 'field';
    const tutorialFight2 = this.save.tutorialStage === 'sc002_skill' && ctx.kind === 'field';
    const defs = this.foes.map(f => f.def);
    // GP-007/QA-041: level-gap EXP penalty per foe. Dungeon difficulty and
    // endless floors raise the content level; gold/items stay unreduced so
    // low-level gear farming remains worthwhile.
    const contentBonus = waveIndex >= 0
      ? this.dungeonDiff * 5 + (this.dungeonEndless ? Math.max(0, waveIndex - 4) : 0) : 0;
    const totalExp = defs.reduce((a, d) => a + adjustedExp(d.exp, this.save.level, d.level + contentBonus), 0);
    const rawExp = defs.reduce((a, d) => a + d.exp, 0);
    const expRate = rawExp > 0 ? totalExp / rawExp : 1;
    const regionId = (ctx.kind !== 'field' ? defs[0].regionId : poi.regionId ?? defs[0].regionId) ?? 'meadow';
    const pool = poi.kind === 'boss' || waveIndex === DUNGEON_WAVES.length - 1
      ? REGION_DROPS[regionId].boss : REGION_DROPS[regionId].normal;
    const drop = rollDrop(defs.reduce((a, d) => a + d.gold, 0), totalExp, this.rng, pool);
    this.save.gold += drop.gold;
    const lv = gainExp(this.save.level, this.save.exp, drop.exp);
    const leveled = lv.levelsGained > 0;
    this.save.level = lv.level; this.save.exp = lv.exp;
    if (lv.overflowGold > 0) this.save.gold += lv.overflowGold; // Lv.200 MAX overflow -> gold
    if (leveled) { const st = this.stats(); this.save.hp = st.maxHp; this.save.mp = st.maxMp; }
    const milestoneText = this.claimMilestones();
    let itemText = expRate < 0.995
      ? `<br>레벨 차이로 경험치 ${Math.round(expRate * 100)}% 지급 (골드·장비 파밍은 그대로)` : '';
    if (drop.itemId) {
      const inst = makeItem(drop.itemId, this.rng);
      this.save.items.push(inst);
      itemText += `<br>장비 획득: <b>${ITEMS[drop.itemId].name}</b> [${ITEMS[drop.itemId].grade}] (가방에서 비교·장착)`;
    }
    const essenceGain = poi.kind === 'boss' || waveIndex >= 0 ? 12 + regionById(regionId).recommendedLevel : 2 + Math.floor(regionById(regionId).recommendedLevel / 3);
    this.save.essence += essenceGain;
    itemText += `<br>룬 정수 +${essenceGain}` + milestoneText;
    const potionDrop = rollPotionDrop(this.rng, poi.kind === 'boss', this.save.level);
    if (potionDrop) {
      this.save.consumables[potionDrop] = this.potionCount(potionDrop) + 1;
      itemText += `<br>물약 획득: <b>${consumableById(potionDrop)!.name}</b> (보유 ${this.potionCount(potionDrop)}개)`;
    }
    // quest counters
    this.addCounter('kills', defs.length); this.addCounter('dailyKills', defs.length);
    this.addCounter(`kills_${regionId}`, defs.length); // r95 expedition chain
    if (poi.elite || ctx.affixes?.length || (waveIndex >= 0 && DUNGEON_WAVES[waveIndex % DUNGEON_WAVES.length].elite)) { this.addCounter('eliteKills', defs.length); this.addCounter(`elite_${regionId}`, defs.length); }
    // Stage 13 (도감 1A): 60종 allowlist 처치를 counters['codex_'+id]에 누적(소환수·Lv.100+ 제외).
    const codexNew = recordCodexKills(this.save.counters, defs.map(d => d.id));
    if (waveIndex < 0 && ctx.kind === 'field') {
      poi.alive = false; poi.sprite.setVisible(false); poi.label.setVisible(false); poi.shadow?.setVisible(false);
      poi.respawnAt = poi.kind === 'boss' ? Infinity : this.time.now + scaleBattleMs(12000, this.effectiveBattleSpeed()); // r86 fast respawn
    }
    if (this.save.quest === 'hunt' && poi.kind === 'monster' && regionId === 'meadow') {
      this.save.hunt += defs.length;
      if (this.save.hunt >= HUNT_GOAL) {
        this.save.quest = 'boss'; audio.playSfx('item_pickup');
        itemText += '<br><b>퀘스트 완료!</b> 유적의 등대 수호자를 처치하자.';
      }
    }
    if (poi.kind === 'boss' && regionId === 'meadow' && this.save.quest === 'boss') {
      this.save.quest = 'light'; audio.playSfx('item_pickup');
      itemText += '<br><b>수호자 격파!</b> 룬 등대에 불을 켜자.';
    }
    if (poi.kind === 'boss' && regionId !== 'meadow' && waveIndex < 0 && ctx.kind === 'field') {
      const firstClear = !this.save.clearedBosses[regionId];
      this.save.clearedBosses[regionId] = true;
      if (this.save.bossFails) delete this.save.bossFails[regionId];
      const next = REGIONS[REGIONS.findIndex(r => r.id === regionId) + 1];
      audio.playSfx('item_pickup');
      itemText += firstClear
        ? `<br><b>${regionById(regionId).name} 보스 격파!</b>${next ? ` ${next.name} 포털이 열렸다.` : ' 아우렐리아에 새벽이 돌아왔다!'}`
        : '<br>지역 보스를 다시 물리쳤다.';
    }
    // Lv.200 endgame context rewards (weekly/daily resets checked at entry)
    const grantT6 = () => {
      const owned = new Set(this.save.items.map(i => ITEMS[i.defId].slot));
      const pool6 = Object.values(ITEMS).filter(i => i.tier === 6);
      const pick = pool6.find(i => !owned.has(i.slot)) ?? pool6[Math.floor(this.rng() * pool6.length)];
      this.save.items.push(makeItem(pick.id, this.rng));
      itemText += `<br>초월신 장비 획득: <b>${pick.name}</b> [초월]`;
    };
    if (ctx.kind === 'tower') {
      const f = ctx.floor ?? 1;
      const t = this.save.tower!;
      t.highest = Math.max(t.highest, f); t.best = Math.max(t.best, f);
      if (!t.claimed.includes(f)) {
        t.claimed.push(f);
        const g = Math.round(20000 * (1 + f / 10)), e = Math.round(100 * (1 + f / 10));
        this.save.gold += g; this.save.essence += e;
        itemText += `<br>시련의 탑 ${f}층 보상 골드 +${g.toLocaleString()} · 정수 +${e}`;
        if (f === 50) grantT6();
      }
    } else if (ctx.kind === 'raid') {
      if (!this.save.raid!.cleared) {
        this.save.raid!.cleared = true;
        this.save.essence += 30000;
        itemText += '<br>주간 레이드 보상 정수 +30,000';
        grantT6();
      }
    } else if (ctx.kind === 'bountyDaily') {
      this.save.bounty!.dailyDone = true;
      const band = regionById(regionId).recommendedLevel;
      const { gold: g, essence: e } = bountyReward('daily', band);
      this.save.gold += g; this.save.essence += e;
      itemText += `<br>일일 현상금 보상 골드 +${g.toLocaleString()} · 정수 +${e}`;
    } else if (ctx.kind === 'bountyWeekly') {
      this.save.bounty!.weeklyDone = true;
      const band = regionById(regionId).recommendedLevel;
      const { gold: g, essence: e } = bountyReward('weekly', band);
      this.save.gold += g; this.save.essence += e;
      itemText += `<br>주간 현상금 보상 골드 +${g.toLocaleString()} · 정수 +${e}`;
      if (band >= 180) grantT6();
    } else if (ctx.kind === 'rush' && (ctx.rushIdx ?? 0) >= 4) {
      const ms = Date.now() - (ctx.startedAt ?? Date.now());
      const r = this.save.bossRush!;
      r.cleared = true; r.bestMs = r.bestMs ? Math.min(r.bestMs, ms) : ms;
      if (!r.claimed) {
        r.claimed = true;
        const tierBonus = ms < 180000 ? 2 : ms < 300000 ? 1.5 : 1;
        const g = Math.round(1000000 * tierBonus), e = Math.round(10000 * tierBonus);
        this.save.gold += g; this.save.essence += e;
        itemText += `<br>보스 러시 완주 ${(ms / 1000).toFixed(1)}초 · 주간 보상 골드 +${g.toLocaleString()} · 정수 +${e}`;
      }
    }
    if (lv.overflowGold > 0) itemText += `<br>MAX 레벨 초과 경험치 → 골드 +${lv.overflowGold.toLocaleString()}`;
    const bossWin = poi.kind === 'boss' || waveIndex === DUNGEON_WAVES.length - 1 || defs.some(d => d.boss);
    // Keep battle BGM through a short exit grace so back-to-back auto-hunt fights
    // do not restart the same track; boss victories hold the boss track briefly.
    this.battleBgmHold = { scene: this.battleIsBoss ? 'boss' : 'battle', until: Date.now() + 2500 };
    this.endBattleCleanup();
    this.updateAudioScene();
    this.persist(); this.refreshHud();
    // 도감 첫 등재 토스트는 그 몬스터의 첫 처치 때만 1회(이후 재처치는 조용히 누적).
    for (const id of codexNew) { const n = codexRegisterNotice(this.save.counters, id); if (n) this.toast(n.text); }
    // victory pose + confetti before the result modal
    this.heroAnimState = ''; this.heroAnim('victory');
    this.burst(this.hero.x, this.hero.y - 70, 0xffd93d, 26, 170, 700);
    this.burst(this.hero.x, this.hero.y - 70, 0x7ae8ff, 18, 140, 700);
    { const bid = this.battleId; window.setTimeout(() => { if (!this.inBattle && bid === this.battleId) { this.heroAnimState = ''; this.heroAnim('idle'); } }, scaleBattleMs(1400, this.effectiveBattleSpeed())); }
    audio.playSfx('item_pickup');
    if (bossWin) audio.playSfx('boss_victory');
    if (leveled) { audio.playSfx('level_up'); this.sparkle(this.hero.x, this.hero.y - 70, 0xffd93d); }
    const rewardText = `경험치 +${drop.exp} · 골드 +${drop.gold}${itemText}${leveled ? `<br><b>레벨 업! Lv.${this.save.level}</b> 체력·마나 회복` : ''}`;
    const rewardNotesRaw = itemText.replace(`<br>룬 정수 +${essenceGain}`, '').replace(/^<br>/, '');
    const rewardNotesHtml = `${rewardNotesRaw}${leveled ? `<br><b>레벨 업! Lv.${this.save.level}</b> 체력·마나 회복` : ''}`;
    const rewardHtml = `<div class="rewardGrid"><div>경험치<b>+${drop.exp}</b></div><div>골드<b>+${drop.gold}</b></div><div>룬 정수<b>+${essenceGain}</b></div></div>`
      + (rewardNotesRaw || leveled ? `<p class="rewardNotes">${rewardNotesHtml}</p>` : '');
    if (tutorialFight1 || tutorialFight2) {
      // Tutorial victory: no blocking result modal — the next cutscene queued
      // right after the victory pose (queued cleanly, one cutscene at a time).
      this.finishTutorialBattle(tutorialFight1 ? 1 : 2);
      return;
    }
    if (waveIndex >= 0) {
      const floor = waveIndex + 1;
      const fr = dungeonFloorReward(floor, this.dungeonDiff, this.save.level);
      this.save.gold += fr.gold; this.save.essence += fr.essence;
      const flv = gainExp(this.save.level, this.save.exp, fr.exp);
      this.save.level = flv.level; this.save.exp = flv.exp;
      if (flv.overflowGold > 0) this.save.gold += flv.overflowGold;
      if (this.dungeonEndless && floor % 5 === 0 && !(this.save.endlessMilestones ?? []).includes(floor)) {
        this.save.endlessMilestones = [...(this.save.endlessMilestones ?? []), floor];
        const ms = endlessMilestoneReward(floor);
        this.save.gold += ms.gold; this.save.essence += ms.essence;
        this.toast(`무한 심연 ${floor}층 마일스톤! 골드 +${ms.gold.toLocaleString()} · 정수 +${ms.essence}`);
        if (ms.gear) {
          const poolM = REGION_DROPS[regionId]?.boss ?? REGION_DROPS.dungeon.boss;
          this.save.items.push(makeItem(poolM[Math.floor(this.rng() * poolM.length)], this.rng));
        }
        this.persist();
      }
      if (this.dungeonEndless) this.save.endlessBest = Math.max(this.save.endlessBest, floor);
      else this.save.dungeonBestFloor = Math.max(this.save.dungeonBestFloor, floor);
      const isFinal = !this.dungeonEndless && waveIndex === DUNGEON_WAVES.length - 1;
      if (!isFinal) {
        const st = this.stats();
        this.save.hp = Math.min(st.maxHp, this.save.hp + st.maxHp * 0.25);
        this.save.mp = Math.min(st.maxMp, this.save.mp + st.maxMp * 0.35);
        this.persist(); this.refreshHud();
        const nextLabel = this.dungeonEndless ? `무한 심연 ${floor + 1}층` : DUNGEON_WAVES[waveIndex + 1].label;
        if (this.save.autoHunt && this.dungeonEndless && (floor + 1) % 10 === 0
            && this.save.hp / this.stats().maxHp < 0.5) {
          this.toast(`${floor}층 클리어! 다음 층 보스전 — 체력이 낮아 자동 진행 중지`);
          this.scheduleResult(650, () => {
            this.showModal(`무한 심연 ${floor}층 클리어!`,
              `${rewardHtml}<p class="rewardNotes">다음 층은 보스전이다. 체력을 회복하고 진행하자.</p>
               <div class="row"><button class="bigBtn" id="nextWaveBtn">${nextLabel} 시작</button><button class="bigBtn" id="dungeonExitBtn">던전 나가기</button></div>`, 'dialog');
            document.getElementById('nextWaveBtn')!.onclick = () => { this.hideModal(); this.dungeonWave = waveIndex + 1; this.startBattle(poi); };
            document.getElementById('dungeonExitBtn')!.onclick = () => { this.dungeonWave = -1; this.hideModal(); };
          });
          return;
        }
        if (this.save.autoHunt) {
          this.toast(`${floor}층 클리어! 층 보상 +${fr.gold}G · 다음 층 진행`);
          { const token = ++this.resultToken;
            window.setTimeout(() => {
              if (token !== this.resultToken || this.inBattle || this.modalOpen()) return;
              this.dungeonWave = waveIndex + 1; this.startBattle(poi);
            }, scaleBattleMs(900, this.effectiveBattleSpeed())); }
          return;
        }
        this.scheduleResult(650, () => {
          this.showModal(`${this.dungeonEndless ? `무한 심연 ${floor}층` : DUNGEON_WAVES[waveIndex].label} 클리어!`,
            `${rewardHtml}<p class="rewardNotes"><b>층 보상</b> 골드 +${fr.gold} · 경험치 +${fr.exp} · 정수 +${fr.essence}<br>체력 25% · 마나 35% 회복 · 진행 ${this.dungeonEndless ? `${floor}층` : `${floor}/5층`}</p>
             <div class="row"><button class="bigBtn" id="nextWaveBtn">${nextLabel} 시작</button><button class="bigBtn" id="dungeonExitBtn">던전 나가기</button></div>`, 'dialog');
          document.getElementById('nextWaveBtn')!.onclick = () => { this.hideModal(); this.dungeonWave = waveIndex + 1; this.startBattle(poi); };
          document.getElementById('dungeonExitBtn')!.onclick = () => { this.dungeonWave = -1; this.hideModal(); this.toast('던전을 나왔다. 층 보상은 유지된다'); };
        });
        return;
      }
      const firstClear = this.save.dungeonClears === 0;
      const reward = dungeonFinalReward(this.dungeonDiff, this.save.dungeonClears, this.save.level);
      this.save.dungeonClears++;
      this.save.counters.dungeonClears = this.save.dungeonClears;
      this.addCounter('dailyDungeon');
      if (this.dungeonDiff >= this.save.dungeonUnlockedDiff && this.save.dungeonUnlockedDiff < DUNGEON_DIFF_NAMES.length - 1) this.save.dungeonUnlockedDiff++;
      this.save.gold += reward.gold; this.save.essence += reward.essence;
      const dlv = gainExp(this.save.level, this.save.exp, reward.exp);
      this.save.level = dlv.level; this.save.exp = dlv.exp;
      const guaranteed = REGION_DROPS.dungeon.boss[Math.floor(this.rng() * REGION_DROPS.dungeon.boss.length)];
      this.save.items.push(makeItem(guaranteed, this.rng));
      this.dungeonWave = -1;
      this.persist(); this.refreshHud(); audio.playSfx('level_up');
      this.scheduleResult(650, () => this.showModal('룬 심연 던전 클리어!',
        `${rewardHtml}<p class="rewardNotes"><b>5층 최종 보상</b> 골드 +${reward.gold} · 경험치 +${reward.exp} · 룬 정수 +${reward.essence}<br>
         확정 장비: <b>${ITEMS[guaranteed].name}</b> [${ITEMS[guaranteed].grade}]<br>누적 클리어 ${this.save.dungeonClears}회 · 최고 ${this.save.dungeonBestFloor}층<br>상위 난이도와 무한 심연이 열렸다. 재도전은 퀘스트 화면에서 선택.</p>
         <div class="row"><button class="bigBtn" onclick="document.getElementById('modalClose').click()">확인</button></div>`, 'dialog'));
      return;
    }
    if (ctx.kind === 'rush' && (ctx.rushIdx ?? 0) < 4) {
      const nextIdx = (ctx.rushIdx ?? 0) + 1;
      if (nextIdx % 2 === 0) {
        const st = this.stats();
        this.save.hp = Math.min(st.maxHp, this.save.hp + st.maxHp * 0.2);
      }
      this.persist(); this.refreshHud();
      this.toast(`보스 러시 ${nextIdx}/5 격파! 다음 보스 등장`);
      const token = ++this.resultToken;
      window.setTimeout(() => {
        if (token !== this.resultToken || this.inBattle || this.modalOpen()) return;
        this.startBossRush(nextIdx, ctx.startedAt);
      }, scaleBattleMs(1100, this.effectiveBattleSpeed()));
      return;
    }
    if (ctx.kind !== 'field') {
      this.battleCtx = { kind: 'field' };
      // Stage 21 3차 [21-4]: 공통 showModal 대신 전투 결과 전용 배너로 표시한다(보상 정산은 그대로).
      this.scheduleResult(650, () => {
        this.showBattleResult({
          tone: 'victory', title: ctx.label ? `${ctx.label} 클리어!` : '전투 승리!',
          subtitle: this.battleSubtitle(defs),
          rewards: { exp: drop.exp, gold: drop.gold, essence: essenceGain },
          notesHtml: rewardNotesRaw || leveled ? rewardNotesHtml : '',
          summary: battleSummary,
        });
      });
      return;
    }
    this.huntSession.kills += defs.length; this.huntSession.gold += drop.gold; this.huntSession.exp += drop.exp;
    if (autoPotionShouldUse(this.save.autoHunt, this.save.hp / this.stats().maxHp,
        this.potionCount(this.bestHpPotionId()), this.potionCooldownUntil, Date.now())) {
      this.usePotion(this.bestHpPotionId(), true);
    }
    if (this.save.autoHunt && autoHuntShouldStop(this.save.hp / this.stats().maxHp, regionById(regionId).recommendedLevel)) {
      this.save.autoHunt = false; this.persist(); this.syncAutoHuntHud();
      this.toast(`체력이 낮아 자동 사냥 중지 · 누적 처치 ${this.huntSession.kills} 골드 +${this.huntSession.gold}`);
      return;
    }
    if (this.save.autoHunt) {
      // QA-003: auto hunt settles rewards without a blocking popup.
      this.toast(`승리! +${drop.exp}EXP +${drop.gold}G · 누적 ${this.huntSession.kills}처치 +${this.huntSession.gold}G${leveled ? ` · Lv.${this.save.level}` : ''}`);
      return;
    }
    this.scheduleResult(650, () => {
      this.showBattleResult({
        tone: 'victory', title: poi.kind === 'boss' ? '보스 격파!' : '전투 승리!',
        subtitle: this.battleSubtitle(defs),
        rewards: { exp: drop.exp, gold: drop.gold, essence: essenceGain },
        notesHtml: rewardNotesRaw || leveled ? rewardNotesHtml : '',
        summary: battleSummary,
      });
    });
  }
  loseBattle(): void {
    if (!this.inBattle) return;
    // Stage 21 3차 [21-4]: 정리 전에 이번 전투의 실측 요약을 캡처한다.
    const battleSummary = this.battleSummary();
    if (this.tutActive()) this.clearTutorialSpot(true);
    const poi = this.battlePoi!;
    const wasDungeon = this.dungeonWave >= 0; this.dungeonWave = -1; this.battleCtx = { kind: 'field' };
    poi.cooldownUntil = this.time.now + 6000;
    this.battleBgmHold = null;
    this.endBattleCleanup();
    this.updateAudioScene();
    audio.playSfx('battle_defeat');
    const s = this.stats();
    const revived = reviveStats(s.maxHp, s.maxMp); this.save.hp = revived.hp; this.save.mp = revived.mp; // 부활 시 HP/MP 전량 회복
    const lost = deathGoldLoss(this.save.gold, this.save.level);
    this.save.gold -= lost;
    if (poi.kind === 'boss' && poi.regionId) {
      const fails = this.save.bossFails ?? (this.save.bossFails = {});
      const prev = fails[poi.regionId];
      fails[poi.regionId] = { count: (prev?.count ?? 0) + 1, level: this.save.level };
    }
    const homeRegion = wasDungeon ? regionById('dungeon') : this.bestHuntRegion();
    this.hero.setPosition(homeRegion.entrance.x, homeRegion.entrance.y); this.moveTarget = null;
    this.resetFog(homeRegion); this.eraseFog(this.hero.x, this.hero.y, 1.6);
    this.cameras.main.setBounds(0, homeRegion.y0, WORLD_W, homeRegion.y1 - homeRegion.y0);
    this.persist(); this.refreshHud();
    this.heroAnimState = ''; this.heroAnim('defeat');
    { const bid = this.battleId; window.setTimeout(() => { if (!this.inBattle && bid === this.battleId) { this.heroAnimState = ''; this.heroAnim('idle'); } }, scaleBattleMs(1600, this.effectiveBattleSpeed())); }
    this.scheduleResult(750, () => this.showBattleResult({
      tone: 'defeat', title: '쓰러졌다…',
      subtitle: `${homeRegion.name} 입구로 귀환`,
      notesHtml: `${homeRegion.name} 입구로 돌아왔다. 체력·마나가 전량 회복됐다.<br>패배 보상금으로 <b>${lost.toLocaleString()}골드</b>를 잃었다. (보유 골드 3% · 레벨별 상한)<br>권장 레벨보다 높은 지역에서는 물약을 챙기고, 위험하면 전투 중 <b>도망</b> 버튼으로 퇴각하자.`,
      summary: battleSummary,
    }));
  }
  tryFlee(): void {
    if (!this.inBattle || this.acting) return;
    if (this.battlePoi?.kind === 'boss' || (!this.dungeonEndless && this.dungeonWave === DUNGEON_WAVES.length - 1)) { this.toast('최종보스전에서는 도망칠 수 없다'); return; }
    if (this.rng() < 0.75) {
      this.battlePoi!.cooldownUntil = this.time.now + 6000;
      this.dungeonWave = -1; this.battleCtx = { kind: 'field' };
      this.battleBgmHold = null;
      this.endBattleCleanup(); this.updateAudioScene(); this.toast('무사히 도망쳤다');
    } else {
      this.toast('도망에 실패했다!');
      this.heroGauge = 0;
    }
  }

  updatePerf(dt: number): void {
    // FPS meter + adaptive quality (auto mode drops to low under sustained low fps)
    this.fpsTimer -= dt;
    if (this.fpsTimer <= 0) {
      this.fpsTimer = 0.5;
      const fps = this.game.loop.actualFps;
      if (this.save.showFps) {
        const el = document.getElementById('fpsMeter');
        if (el) el.textContent = `${Math.round(fps)} FPS · ${this.effectiveQuality}`;
      }
      if (this.save.quality === 'auto') {
        if (fps > 0 && fps < 42) {
          this.fpsLowTime += 0.5;
          if (this.fpsLowTime >= 3 && this.effectiveQuality !== 'low') {
            this.effectiveQuality = 'low'; this.applyQuality(); this.effectiveQuality = 'low';
            this.toast('품질을 낮췄다 (설정에서 변경 가능)');
          }
        } else this.fpsLowTime = Math.max(0, this.fpsLowTime - 0.5);
      }
    }
    // off-screen culling for decor + POIs (4x/sec)
    this.cullTimer -= dt;
    if (this.cullTimer <= 0) {
      this.cullTimer = 0.25;
      const view = this.cameras.main.worldView;
      const m = 260;
      for (const img of this.decor) {
        if (!img.active) continue;
        img.setVisible(img.x > view.x - m && img.x < view.right + m && img.y > view.y - m && img.y < view.bottom + m);
      }
      if (!this.inBattle) {
        for (const poi of this.pois) {
          if (!poi.alive) continue;
          const vis = poi.x > view.x - m && poi.x < view.right + m && poi.y > view.y - m && poi.y < view.bottom + m;
          const screenY = (poi.y - view.y) * this.cameras.main.zoom;
          poi.sprite.setVisible(vis);
          poi.label.setVisible(vis && screenY > 178 && screenY < this.scale.height - 96);
        }
      }
    }
  }

  // 2단계(승인 468b2222): 필드 이름표(토미·NPC·몬스터/보스) bounding box 충돌 0.
  // 우선순위 토미(고정) > NPC > 몬스터/보스 > (고정 장애물) 기타 POI 라벨. 겹치면
  // ±24px 행 오프셋으로 빈 자리를 찾는다 — 위치만 옮기고 로직·크기는 그대로.
  layoutFieldLabels(): void {
    if (!this.heroName || !this.hero) return;
    type Box = { x: number; y: number; w: number; h: number };
    const k = this.cssK();
    const view = this.cameras.main.worldView;
    // 토미 박스는 이름표+HP 바 전체(HP 바가 이름표보다 넓다).
    const hw = Math.max(this.heroName.width, PLATE.hpW * k);
    const hh = this.heroName.height + (PLATE.gap + PLATE.hpH) * k;
    // HUD·조작 버튼도 이름표 금지 영역 — 소형/가로 화면에서 지역 라벨·퀘스트 바·
    // 대화 버튼·자동사냥/방치 버튼·하단 nav 가 필드 이름표와 겹치지 않게 한다.
    const placed: Box[] = [...this.hudWorldBoxes(), { x: this.hero.x - hw / 2, y: this.hero.y + 6, w: hw, h: hh }];
    const prio: Record<string, number> = { npc: 0, monster: 1, boss: 1 };
    const items = this.pois
      .filter(p => p.alive && p.label instanceof NamePlate && p.label.visible && prio[p.kind] !== undefined)
      .sort((a, b) => (prio[a.kind] - prio[b.kind])
        || (Math.abs(a.x - this.hero.x) + Math.abs(a.y - this.hero.y)) - (Math.abs(b.x - this.hero.x) + Math.abs(b.y - this.hero.y)));
    const step = Math.ceil(((this.heroName?.height ?? 23) + 2));
    const rows = [0, -step, step, -2 * step, 2 * step, -3 * step, 3 * step, -4 * step, 4 * step, -5 * step, 5 * step, -6 * step, 6 * step];
    for (const p of items) {
      const lbl = p.label as NamePlate;
      const w = lbl.width, h = lbl.height;
      const bx = lbl.x;
      const baseY = p.kind === 'boss' ? (p.labelBaseY ?? p.label.y) : p.sprite.y + 4;
      let bestY = baseY, bestOv = Infinity;
      for (const dy of rows) {
        const y = baseY + dy;
        // 화면 밖으로 나가는 후보는 제외(안 보이는 위치가 '무겹침'으로 선택되지 않게).
        if (view.width > 0 && (y < view.y + 2 || y + h > view.bottom - 2)) continue;
        let ov = 0;
        for (const b of placed) {
          const ox = Math.min(bx + w / 2, b.x + b.w) - Math.max(bx - w / 2, b.x);
          const oy = Math.min(y + h, b.y + b.h) - Math.max(y, b.y);
          if (ox > 0 && oy > 0) ov += ox * oy;
        }
        if (ov < bestOv) { bestOv = ov; bestY = y; }
        if (ov === 0) break;
      }
      lbl.setPosition(bx, bestY);
      placed.push({ x: bx - w / 2, y: bestY, w, h });
    }
    // 상호작용 POI 라벨(포털·던전·채집·상자·비석·여신상·등대·이벤트)도 HUD·이름표와 겹치면
    // 같은 행 오프셋으로 비킨다 — 360×730 '초원 약초 채집' 처럼 자동사냥/퀘스트 바 밑에
    // 깔리던 라벨이 있었다. 기준 위치(labelBaseY)에서 매 프레임 재계산하므로 누적 이동은 없다.
    for (const p of this.pois) {
      if (!p.alive || p.label.visible !== true || p.label instanceof NamePlate) continue;
      if (!(p.kind === 'portal' || p.kind === 'dungeon' || p.kind === 'event' || p.kind === 'gather'
        || p.kind === 'chest' || p.kind === 'statue' || p.kind === 'lighthouse')) continue;
      const lbl = p.label;
      const w = lbl.width, h = lbl.height;
      const moving = p.kind === 'portal' || p.kind === 'dungeon';
      const bx = moving && view.width > w + 4 && p.x > view.x - 20 && p.x < view.right + 20
        ? Phaser.Math.Clamp(p.x, view.x + w / 2 + 2, view.right - w / 2 - 2) : p.x;
      const baseY = moving ? p.sprite.y + 4 : (p.labelBaseY ?? lbl.y);
      let bestY = baseY, bestOv = Infinity;
      for (const dy of rows) {
        const y = baseY + dy;
        if (view.width > 0 && (y < view.y + 2 || y + h > view.bottom - 2)) continue;
        let ov = 0;
        for (const b of placed) {
          const ox = Math.min(bx + w / 2, b.x + b.w) - Math.max(bx - w / 2, b.x);
          const oy = Math.min(y + h, b.y + b.h) - Math.max(y, b.y);
          if (ox > 0 && oy > 0) ov += ox * oy;
        }
        if (ov < bestOv) { bestOv = ov; bestY = y; }
        if (ov === 0) break;
      }
      lbl.setPosition(bx, bestY);
      placed.push({ x: bx - w / 2, y: bestY, w, h });
    }
  }

  // ---------- main loop ----------

  // r86: grid BFS path around obstacles for auto-move (portal/quest/hunt).
  computePath(tx: number, ty: number, from?: { x: number; y: number }): Array<{ x: number; y: number }> {
    const region = regionAtY(from?.y ?? this.hero.y);
    const step = 60, x0 = 60, y0 = region.y0 + 60;
    const cols = Math.floor((WORLD_W - 120) / step) + 1;
    const rows = Math.floor((region.y1 - region.y0 - 120) / step) + 1;
    const blocked = (x: number, y: number) =>
      this.obstacles.some(o => Math.hypot(x - o.x, y - o.y) < o.r + 24);
    const cell = (x: number, y: number) => ({
      c: Math.max(0, Math.min(cols - 1, Math.round((x - x0) / step))),
      r: Math.max(0, Math.min(rows - 1, Math.round((y - y0) / step))),
    });
    const start = cell(from?.x ?? this.hero.x, from?.y ?? this.hero.y), goal = cell(tx, ty);
    const key = (c: number, r: number) => r * cols + c;
    const prev = new Map<number, number>(); const seen = new Set([key(start.c, start.r)]);
    const queue = [start];
    while (queue.length) {
      const cur = queue.shift()!;
      if (cur.c === goal.c && cur.r === goal.r) break;
      for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
        const c = cur.c + dc, r = cur.r + dr;
        if (c < 0 || r < 0 || c >= cols || r >= rows || seen.has(key(c, r))) continue;
        const x = x0 + c * step, y = y0 + r * step;
        if (blocked(x, y) && !(c === goal.c && r === goal.r)) continue;
        seen.add(key(c, r)); prev.set(key(c, r), key(cur.c, cur.r)); queue.push({ c, r });
      }
    }
    if (!seen.has(key(goal.c, goal.r))) return [{ x: tx, y: ty }];
    const pts: Array<{ x: number; y: number }> = [];
    let k: number | undefined = key(goal.c, goal.r);
    while (k !== undefined && k !== key(start.c, start.r)) {
      pts.push({ x: x0 + (k % cols) * step, y: y0 + Math.floor(k / cols) * step });
      k = prev.get(k);
    }
    pts.reverse(); pts.push({ x: tx, y: ty });
    return pts;
  }
  update(time: number, deltaMs: number): void {
    if (document.body.classList.contains('title-on')) return; // B-05
    this.updateAudioScene();
    if (this.tutActive() || this.tutorialDialogue || this.tutorialSpot) { this.tutorialTick(); this.updateTutorialSpot(); }
    const dt = Math.min(0.05, deltaMs / 1000);
    // Stage 14.5: play time for the cloud save summary (volatile compare-safe: counts as content).
    this.save.playSeconds = (this.save.playSeconds ?? 0) + dt;
    if (this.hero) {
      const regionId = this.currentRegion().id;
      if (regionId !== this.lastRegionId) {
        this.lastRegionId = regionId;
        this.loadRegionEnemies(regionId);
      }
    }
    // respawns
    for (const p of this.pois) {
      if (!p.alive && (p.kind === 'monster' || p.kind === 'event' || p.kind === 'gather') && time > p.respawnAt) {
        p.alive = true; p.sprite.setVisible(!this.inBattle); p.label.setVisible(!this.inBattle);
        p.shadow?.setVisible(!this.inBattle); p.sprite.setAlpha(1);
        if (p.kind === 'event') p.label.setText(p.id === 'meadow_wind' ? '바람의 돌' : '탐험 흔적');
        if (p.kind === 'gather') p.label.setText('채집 오브젝트');
        p.cooldownUntil = time + scaleBattleMs(3000, this.effectiveBattleSpeed());
      }
      if (p.alive && (p.kind === 'monster' || p.kind === 'npc' || p.kind === 'portal' || p.kind === 'dungeon')) {
        // R08: only the label is clamped, and only while its sprite is
        // actually in view, so exploration entry/exit stays natural.
        const view = this.cameras.main.worldView;
        let lx = p.sprite.x;
        if (view.width > p.label.width + 4 && lx > view.x - 20 && lx < view.right + 20) {
          lx = Phaser.Math.Clamp(lx, view.x + p.label.width / 2 + 2, view.right - p.label.width / 2 - 2);
        }
        p.label.setPosition(lx, p.sprite.y + 4);
      }
    }
    if (!this.inBattle) this.layoutFieldLabels();

    if (this.inBattle) {
      if (this.modalOpen() || this.dialogueOpen) return; // panel pauses battle
      const bdt = dt * battleSpeedFactor(this.battleSpeed);
      for (const k of Object.keys(this.cooldowns)) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - bdt);
      if (!this.acting) {
        const s = this.stats();
        this.heroGauge = atbAdvance(this.heroGauge, s.spd, bdt);
        for (const f of this.foes) if (!f.dead) f.gauge = atbAdvance(f.gauge, f.def.spd, bdt);
        for (const a of this.allies) if (!a.dead) a.gauge = atbAdvance(a.gauge, a.spd, bdt);
        if (this.heroGauge >= 100 && (this.autoBattle || this.queuedSkill)) {
          this.heroGauge = 0; void this.heroAct();
        } else {
          const readyAlly = this.allies.find(a => !a.dead && a.gauge >= 100);
          const ready = this.foes.find(f => !f.dead && f.gauge >= 100);
          if (readyAlly && (!ready || readyAlly.gauge >= ready.gauge)) {
            readyAlly.gauge = 0; void this.compAct(readyAlly);
          } else if (ready) { ready.gauge = 0; void this.foeAct(ready); }
        }
      }
      this.battleUiTimer -= dt;
      if (this.battleUiTimer <= 0) { this.battleUiTimer = 0.1; this.refreshBattleUi(); }
      this.updatePerf(dt);
      return;
    }

    // 필드에서도 플레이어 HP 바를 유지(승인 #field .actor.player .hp) — 0.1s 주기로만 다시 그린다.
    this.fieldUiTimer -= dt;
    if (this.fieldUiTimer <= 0) { this.fieldUiTimer = 0.1; this.drawHeroHpBar(); }

    // ---- exploration movement ----
    // Stage 12: auto-hunt travel between targets follows the saved battle speed
    // (tutorial keeps normal pacing). Manual walking stays at the base speed.
    const huntTravelSpeed = this.save.autoHunt && !this.tutActive() ? battleSpeedFactor(this.effectiveBattleSpeed()) : 1;
    let vx = 0, vy = 0;
    if (!this.dialogueOpen && !(this.tutActive() && this.tutorialSpot?.kind !== 'poi')) {
      if (this.keys.left.isDown || this.keys.left2.isDown) vx -= 1;
      if (this.keys.right.isDown || this.keys.right2.isDown) vx += 1;
      if (this.keys.up.isDown || this.keys.up2.isDown) vy -= 1;
      if (this.keys.down.isDown || this.keys.down2.isDown) vy += 1;
      if (vx || vy) { this.moveTarget = null; this.questMove = false; this.interactWait = false; }
      else if (this.moveTarget) {
        const dx = this.moveTarget.x - this.hero.x, dy = this.moveTarget.y - this.hero.y;
        const d = Math.hypot(dx, dy);
        if (d < (this.questMove ? 64 : 12 * huntTravelSpeed)) { this.moveTarget = null; this.pathPts = []; this.pathKey = ''; if (this.questMove) { this.questMove = false; this.interactWait = true; this.toast(this.save.autoHunt ? '목표에 도착했다. 자동사냥을 이어간다' : '목표에 도착했다. 버튼을 눌러 진행하자'); } }
        else {
          const pk = `${Math.round(this.moveTarget.x)},${Math.round(this.moveTarget.y)}`;
          if (pk !== this.pathKey) { this.pathKey = pk; this.pathPts = this.computePath(this.moveTarget.x, this.moveTarget.y); }
          while (this.pathPts.length > 1 && Math.hypot(this.pathPts[0].x - this.hero.x, this.pathPts[0].y - this.hero.y) < 34) this.pathPts.shift();
          const wp = this.pathPts[0] ?? this.moveTarget;
          const wx = wp.x - this.hero.x, wy = wp.y - this.hero.y, wd = Math.hypot(wx, wy) || 1;
          vx = wx / wd; vy = wy / wd;
        }
      }
    }
    const moving = vx !== 0 || vy !== 0;
    const targetDist = this.moveTarget ? Math.hypot(this.moveTarget.x - this.hero.x, this.moveTarget.y - this.hero.y) : 0;
    const running = moving && (this.keys.shift.isDown || targetDist > 240);
    if (moving) {
      const len = Math.hypot(vx, vy); vx /= len; vy /= len;
      const speed = (running ? 305 : 215) * huntTravelSpeed;
      let nx = Phaser.Math.Clamp(this.hero.x + vx * speed * dt, 36, WORLD_W - 36);
      let ny = Phaser.Math.Clamp(this.hero.y + vy * speed * dt, 70, WORLD_H - 26);
      for (const o of this.obstacles) {
        const dx = nx - o.x, dy = ny - o.y, d = Math.hypot(dx, dy), min = o.r + 16;
        if (d > 0 && d < min) { nx = o.x + (dx / d) * min; ny = o.y + (dy / d) * min; }
      }
      this.hero.setPosition(nx, ny);
      if (vx !== 0) this.facing = vx > 0 ? 1 : -1;
      this.heroAngle = Math.atan2(vy, vx);
      this.walkPhase += dt * (running ? 15 : 11) * huntTravelSpeed;
      this.heroSprite.setFlipX(this.facing < 0);
      this.heroAnim(running ? 'run' : 'walk');
      if (running && this.effectiveQuality === 'high') {
        this.dustTimer -= dt;
        if (this.dustTimer <= 0) { this.dustTimer = 0.14; this.burst(this.hero.x - this.facing * 14, this.hero.y - 2, 0xd8c9a3, 2, 34, 320); }
      }
    } else {
      this.heroAnim('idle');
    }
    this.hero.setDepth(this.inBattle ? 5000 + this.hero.y : this.hero.y); // F-01 same depth space as battle foes/allies
    // pet follows
    const petTx = this.hero.x + this.facing * 48, petTy = this.hero.y + 12; // r102: opposite side from companions
    const petDx = (petTx - this.pet.x) * Math.min(1, dt * 4);
    this.pet.x += petDx;
    this.pet.y += (petTy - this.pet.y) * Math.min(1, dt * 4) - (moving ? Math.abs(Math.sin(this.walkPhase * 1.4)) * 0.6 : 0);
    this.pet.setDepth(this.pet.y);
    if (Math.abs(petDx) > 0.35) this.petDir = petDx > 0 ? 1 : -1; // QA-024 hysteresis
    // 솜이 원본 스프라이트는 왼쪽을 보고 있어(머리 왼쪽·꼬리 오른쪽)
    // 다른 캐릭터와 반대로, 오른쪽으로 갈 때 뒤집어야 거꾸로 가지 않는다.
    this.pet.setFlipX(this.petDir > 0);
    this.playChar(this.pet, moving ? (running ? 'run' : 'walk') : 'idle');
    this.followers.forEach((f, i) => {
      const tx = this.hero.x - this.facing * (66 + i * 58), ty = this.hero.y + 16 + i * 18;
      const fdx = (tx - f.img.x) * Math.min(1, dt * 3.2);
      f.img.x += fdx;
      f.img.y += (ty - f.img.y) * Math.min(1, dt * 3.2);
      f.img.setDepth(f.img.y);
      if (Math.abs(fdx) > 0.35) f.img.setFlipX(fdx < 0);
      this.playChar(f.img, moving ? (running ? 'run' : 'walk') : 'idle');
    });
    // auto hunt: quest objective first; only hunt nearby monsters when
    // no quest target remains
    if (this.save.autoHunt && !this.dialogueOpen && !this.modalOpen()) {
      const best = this.bestHuntRegion();
      const nextUncleared = REGIONS.slice(1).find(r => !this.save.clearedBosses[r.id]);
      if (best.id !== this.currentRegion().id
          && (!nextUncleared || !regionEntryAllowed(this.save.level, nextUncleared.recommendedLevel)
            || this.currentRegion().recommendedLevel < best.recommendedLevel)) {
        this.travelTo(best.id); return;
      }
      const qt = this.questPriorityTarget();
      if (qt && this.interactWait) {
        this.interactWait = false;
        if (qt.kind === 'portal') {
          const next = REGIONS.slice(1).find(r => !this.save.clearedBosses[r.id]);
          if (next) this.travelTo(next.id);
        } else if (qt.kind === 'npc' || qt.kind === 'lighthouse') {
          this.interact(qt);
        }
      } else if (qt && !this.moveTarget && !this.questMove) {
        if (qt.kind === 'monster' || qt.kind === 'boss') {
          this.moveTarget = { x: qt.x, y: qt.y + 40 };
        } else {
          this.questMove = true;
          this.moveTarget = { x: qt.x, y: qt.y + 70 };
        }
      } else if (!qt && !this.moveTarget && !this.questMove && !this.interactWait) {
        const targets = this.pois.filter(pp => pp.kind === 'monster' && pp.alive && pp.regionId === this.currentRegion().id && time > pp.cooldownUntil)
          .sort((a, b) => Math.hypot(a.x - this.hero.x, a.y - this.hero.y) - Math.hypot(b.x - this.hero.x, b.y - this.hero.y));
        if (targets.length) this.moveTarget = { x: targets[0].x, y: targets[0].y + 40 };
      }
    }

    this.eraseFog(this.hero.x, this.hero.y);

    // ---- proximity ----
    this.nearPoi = null;
    for (const p of this.pois) {
      if (!p.alive) continue;
      const d = Math.hypot(p.x - this.hero.x, p.y - this.hero.y);
      const autoQuest = this.save.autoHunt ? this.questPriorityTarget() : null;
      if ((p.kind === 'monster' || p.kind === 'boss') && d < 98 && time > p.cooldownUntil && !this.dialogueOpen && !this.modalOpen()
        && !(this.tutActive() && this.save.tutorialStage !== 'sc001_fight') // tutorial: only the SC-001 spotlight slime may start a field battle
        && !(autoQuest && p !== autoQuest)
        && !((this.questMove || this.interactWait) && this.save.quest !== 'hunt' && this.save.quest !== 'boss')) {
        if (p.kind === 'boss' && p.regionId === 'meadow' && this.save.quest !== 'boss') {
          if (this.save.quest !== 'light' && this.save.quest !== 'done') {
            this.toast('수호자가 잠들어 있다. 먼저 몬스터를 처치하자'); p.cooldownUntil = time + 5000;
          }
          // meadow boss already defeated: no repeat field battle
        } else {
          this.startBattle(p);
          return;
        }
      }
      const interactRange = p.kind === 'lighthouse' || p.kind === 'portal' || p.kind === 'dungeon' ? 150 : 105;
      if ((p.kind === 'npc' || p.kind === 'chest' || p.kind === 'statue' || p.kind === 'lighthouse' || p.kind === 'portal' || p.kind === 'event' || p.kind === 'gather' || p.kind === 'dungeon') && d < interactRange) {
        this.nearPoi = p;
      }
    }
    const btn = $('interactBtn');
    if (this.nearPoi && !this.dialogueOpen && !this.modalOpen()) {
      btn.style.display = 'block';
      ($('interactLabel') as HTMLButtonElement).textContent =
        this.nearPoi.kind === 'npc' ? `${this.nearPoi.npcName ?? '리아'}와 대화하기`
        : this.nearPoi.kind === 'chest' ? '보물상자 열기'
        : this.nearPoi.kind === 'portal' ? '지역 이동'
        : this.nearPoi.kind === 'dungeon' ? '던전 입장'
        : this.nearPoi.kind === 'event' ? '탐험 흔적 조사'
        : this.nearPoi.kind === 'gather' ? '채집하기'
        : this.nearPoi.kind === 'statue' ? '여신상 기도하기' : '룬 등대 살펴보기';
      this.placeInteractBtn(btn);
    } else btn.style.display = 'none';

    this.syncRemotePlayers(dt);
    this.updatePerf(dt);
    // periodic save + minimap
    this.saveTimer += dt; this.minimapTimer += dt;
    if (this.saveTimer > 4) { this.saveTimer = 0; this.persist(); }
    if (this.minimapTimer > 0.35) { this.minimapTimer = 0; this.drawMinimap(); }
  }
}

function viewportSize(): { width: number; height: number } {
  const vv = window.visualViewport;
  return {
    width: Math.max(1, Math.round(vv?.width ?? window.innerWidth)),
    height: Math.max(1, Math.round(vv?.height ?? window.innerHeight)),
  };
}
// Stage 2: approved shell reads --modal-top / --atb-top from the live HUD
// height (preview.js: max(82, hud.bottom + 6)); recomputed on resize/entry.
function syncShellVars(): void {
  const shell = document.getElementById('shell'); if (!shell) return;
  const hud = shell.querySelector('.hud'); if (!hud) return;
  const bottom = Math.ceil(hud.getBoundingClientRect().bottom - shell.getBoundingClientRect().top);
  shell.style.setProperty('--modal-top', `${Math.max(82, bottom + 6)}px`);
  document.body.style.setProperty('--modal-top', `${Math.max(82, bottom + 6)}px`);
  shell.style.setProperty('--atb-top', `${Math.max(82, bottom + 6)}px`);
  shell.style.setProperty('--fps-top', `${bottom + (document.body.classList.contains('in-battle') ? 80 : 8)}px`);
}
function gameSize(): { width: number; height: number } {
  const vp = viewportSize();
  const aspect = vp.width / vp.height;
  if (aspect >= 1) return { width: Math.min(920, Math.round(390 * aspect)), height: 390 };
  return { width: 390, height: Math.min(920, Math.round(390 / aspect)) };
}
async function boot(): Promise<void> {
  performance.mark('sr:boot');
  // Perf: essential HUD/menu packs download+parse in parallel with save
  // load, Phaser preload and create() instead of starting after create().
  void loadHudLitePack().then(() => {
    // Kick essential HUD decode immediately on pack arrival, in parallel
    // with Phaser preload/create; the entry gate then reuses the result.
    const imgs = [...document.querySelectorAll<HTMLImageElement>(
      '#profile img[data-b-asset], #currency img[data-b-asset], #nav img')];
    performance.mark('sr:essential-decode-kick');
    void Promise.all([...new Map(imgs.map(i => [i.src, i])).values()]
      .map(i => i.decode().catch(() => undefined)))
      .then(() => performance.mark('sr:essential-decoded'));
  });
  const save = await loadSave();
  performance.mark('sr:save-loaded');
  // Perf: B-asset packs (~10.9MB for core+start region) no longer block
  // Phaser boot / title ready. Core loads in parallel and swaps HUD/bag
  // art in on arrival (applyBAssetDom); region enemy/world packs are
  // loaded by create() -> loadRegionEnemies and swap legacy art in place.
  // A pack failure never blocks entry: legacy sprites/SVG remain.
  // (core/region packs start after title ready; see create())
  const size = gameSize();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: size.width, height: size.height,
    backgroundColor: '#79b657',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    fps: { target: 60 },
    render: { antialias: true, powerPreference: 'high-performance' },
    scene: [],
    callbacks: { postBoot: (g) => { g.scene.add('game', GameScene, true, { save }); } },
  });
  let resizeTimer = 0;
  const applyResize = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      const next = gameSize();
      if (Math.abs(next.width - game.scale.width) > 2 || Math.abs(next.height - game.scale.height) > 2) {
        game.scale.setGameSize(next.width, next.height);
      }
      game.scale.refresh(); // always recompute FIT style: no stale stretch
    }, 60);
  };
  window.addEventListener('resize', applyResize);
  window.addEventListener('orientationchange', applyResize);
  window.visualViewport?.addEventListener('resize', applyResize);
  syncShellVars();
  window.addEventListener('resize', syncShellVars);
  window.addEventListener('orientationchange', syncShellVars);
  document.fonts?.ready.then(() => syncShellVars()).catch(() => undefined);
}
// PWA: service worker (offline) + install prompt
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  if (IS_QA) {
    window.addEventListener('load', () => {
      // QA separation: a production SW (scope /sword-rune/) registered from
      // an earlier prod visit also controls /qa/. Unregister it and reload
      // once so the QA SW (scope /qa/) is the only controller; the prod
      // registration is recreated on the next production visit.
      const ctrl = navigator.serviceWorker.controller;
      if (ctrl && !new URL(ctrl.scriptURL).pathname.endsWith('/qa-sw.js')
          && !sessionStorage.getItem('sr-qa-sw-handoff')) {
        sessionStorage.setItem('sr-qa-sw-handoff', '1');
        navigator.serviceWorker.getRegistrations()
          .then(rs => Promise.all(rs.filter(r => !r.scope.endsWith('/qa/')).map(r => r.unregister())))
          .then(() => location.reload()).catch(() => undefined);
        return;
      }
      navigator.serviceWorker.register(`./qa-sw.js?v=${__BUILD_COMMIT__}`, { scope: './' })
        .catch(() => { /* offline unsupported */ });
    });
  } else {
    // Stage 16: versioned script URL + updateViaCache:'none' so each deploy's
    // SW (new cache name from its build id) installs right away and drops the
    // old cache — the old './sw.js' with a hardcoded cache name never updated.
    // Register immediately instead of on window load so activation (and old
    // cache purge) finishes while the title screen is still preloading.
    // If the page loaded under an older SW (script URL without this build id),
    // reload once on the title screen after the new SW claims so the first
    // tap never plays audio from the old SW's ignoreSearch cache.
    const ctrl = navigator.serviceWorker.controller;
    const reloadKey = `sr-sw-reloaded-${BUILD_ID}`;
    if (ctrl && !ctrl.scriptURL.includes(`v=${BUILD_ID}`)) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if ((window as unknown as { __srEntered?: boolean }).__srEntered) return;
        try {
          if (sessionStorage.getItem(reloadKey)) return;
          sessionStorage.setItem(reloadKey, '1');
        } catch { return; }
        location.reload();
      }, { once: true });
    }
    navigator.serviceWorker.register(`./sw.js?v=${BUILD_ID}`, { updateViaCache: 'none' })
      .catch(() => { /* offline unsupported */ });
  }
}
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}
let deferredInstall: BeforeInstallPromptEvent | null = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstall = e as BeforeInstallPromptEvent;
});
// Install entry lives only in Settings (no always-on HUD button).
(window as unknown as { __srInstall: () => Promise<void> }).__srInstall = async () => {
  if (!deferredInstall) return;
  await deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
};
void boot();
