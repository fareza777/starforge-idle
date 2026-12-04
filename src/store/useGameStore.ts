import { create } from 'zustand';
import {
  ActiveExpedition,
  ActiveView,
  ArmadaFormationId,
  ArmadaRole,
  ArmadaState,
  AutoChainStep,
  AutopilotRules,
  BossGauntletState,
  BossSubsystemId,
  BossSubsystemState,
  ChallengeProtocolId,
  CombatEventVfx,
  CombatStance,
  CombatStyle,
  EconomyState,
  EscortDroneSlot,
  FleetEmblemId,
  GuidedOnboardingState,
  GuidedOnboardingStepId,
  LootPopup,
  MainViewMode,
  MegastructureId,
  NewCampaignConfig,
  OwnedShipPart,
  Phase6EndgameState,
  RadioSpeakerId,
  ReactorGridCellKind,
  ReactorGridState,
  ShipLoadoutPreset,
  ShipModuleFamily,
  ShipPaintScheme,
  SkillProgress,
  StartingDoctrineId,
  StasisVaultChoice,
  StoryState,
  StrongholdBuildingKind,
  StrongholdSystemState,
  SubComponentSelection,
  TelemetryEntry,
  ThemeMode,
} from '../types/game';
import {
  canScoutTile,
  computeStrongholdStats,
  createInitialPlanetStronghold,
  createInitialStrongholdState,
  getStrongholdBuildingCost,
  isPlanetUnlockedForLanding,
  STRONGHOLD_BUILDING_MAP,
  STRONGHOLD_PLANET_MAP,
  STRONGHOLD_PLANETS,
} from '../data/phase5Stronghold';
import { createSiegeWave } from './sim/strongholdStep';
import {
  CHALLENGE_PROTOCOL_MAP,
  createDeepVoidEncounter,
  createInitialPhase6State,
  decodeBlueprintShareCode,
  encodeBlueprintShareCode,
  getMegastructureStageCost,
  MASTERY_WEB_NODE_MAP,
  MEGASTRUCTURE_MAP,
  SharedBlueprintCard,
} from '../data/phase6Endgame';
import { computeCitadelPower, createEndlessDefenseWave } from './sim/endgameStep';
import { ITEMS, levelFromXp, MAX_SKILL_LEVEL, SKILL_MAP, SKILLS, XP_TABLE } from '../data/skills';
import { ALL_ENEMIES, ENEMY_MAP, getRivalEnemyId, SECTORS } from '../data/combat';
import { HULL_TIERS, SHIP_MODULES } from '../data/shipEvolution';
import { ACHIEVEMENTS, DAILY_REWARDS, isMissionCompleted, MISSIONS } from '../data/questsAndAchievements';
import { computeDisciplineEffects, getDiscountedHullAlloyCost } from '../data/disciplineEffects';
import { createRandomAnomaly, SectorAnomaly } from '../data/starmapData';
import { LOOTED_PART_ALLOY_REFUND, MODULAR_SYNERGIES, PART_BLUEPRINT_MAP, RARITY_META, SHIP_PAINT_SCHEMES, SHIP_PART_BLUEPRINTS } from '../data/shipParts';
import { ASCENSION_PERKS, EXPEDITIONS, getPlanetVisitReward, UNCHARTED_PLANETS } from '../data/endgameSystems';
import { DOCTRINE_MAP } from '../data/campaignSetup';
import {
  ACE_RIVAL_COMMANDERS,
  BLACK_BOX_INVESTIGATIONS,
  ENGINEER_BUILD_TRIALS,
  FACTION_STORYLINES,
  getStoryOpStageProgress,
  MULTI_STAGE_STORY_OPS,
  STORY_CHAPTERS,
  STORY_CHAPTER_MAP,
} from '../data/storyPhase2';
import {
  BARTER_OUTPOSTS,
  BULK_SUPPLY_CONTRACTS,
  computeConvoyEconomics,
  GALACTIC_TRADE_EVENTS,
  getDiscountedBarterCost,
  getMaxConvoySlots,
  getOutpostRank,
  getSectorPriceQuote,
  getUnlockedConvoyCommodities,
} from '../data/economyPhase3';
import {
  BOSS_GAUNTLET_MAP,
  buildAutoChainQueue,
  createInitialArmadaState,
  createInitialBossSubsystems,
  ESCORT_DRONE_BLUEPRINTS,
  isCombatStyleUnlockedPure,
  isReactorGridCellUnlocked,
  previewSubComponentCraft,
  REACTOR_GRID_MODULE_MAP,
  isAutopilotRuleUnlocked,
} from '../data/phase4Systems';
import { sfxEngine } from '../audio/sfxEngine';
import {
  deleteSlotRaw,
  ensureSlotMigration,
  getActiveSlotId,
  readSlotRaw,
  SaveSlotId,
  setActiveSlotId,
  writeSlotRaw,
} from './saveSlots';
import { computeShipStats, ShipComputedStats } from './sim/shipStats';
import { uid } from './sim/ids';
import { simulateStep } from './sim/simulateStep';
import { runChunkedCatchUp } from './sim/catchUp';
import {
  LogisticsRoute,
  RESEARCH_MAP,
  researchCost,
  VeinState,
  poolCostForNextLevel,
  offlineCapSec,
} from '../data/progression';
import { getActionModifiers, getLogisticsSlotCount, resolveRecipe } from './sim/modifiers';

export interface ActiveSkillTask {
  skillId: string;
  actionId: string;
  elapsed: number;
  duration: number;
  pulseUntil: number; // holds bar at 100% for crisp visual completion!
  reconStage: number; // 0=Scan, 1=Track, 2=Intercept
  recipe?: 0 | 1; // 0 = standard feedstock, 1 = salvage recipe
  sessionCycles?: number;
  sessionXp?: number;
  sessionCredits?: number;
  sessionItems?: Record<string, number>;
  lastDrop?: { itemId?: string; label: string; qty: number; color: string };
}

export interface ActiveCombatState {
  enemyId: string;
  paused: boolean;
  enemyHp: number;
  enemyMaxHp: number;
  enemyShield: number;
  enemyMaxShield: number;
  enemyPhaseIndex: number;
  respawnTimer: number; // > 0 while enemy is destroyed & next enemy is warping in!
  respawnDuration: number;
  sessionKills: number;
  sessionCredits: number;
  sessionItems: Record<string, number>;
  lastLootDrop?: { itemId?: string; label: string; qty: number; color: string; killedName: string };
  playerAttackElapsed: number;
  playerAttackInterval: number;
  playerPulseUntil: number;
  enemyAttackElapsed: number;
  enemyAttackInterval: number;
  enemyPulseUntil: number;
  combatLog: { id: string; text: string; color: string; time: string }[];
  // Boss Siege-Strike mechanic (phase II+): telegraphed charge that Shield Surge can parry
  bossChargeIn?: number;
  bossCharging?: boolean;
  bossChargeElapsed?: number;
  bossChargeWindup?: number;
  parried?: boolean;
  enemyStunUntil?: number;
  // Phase 4: Boss Subsystem Targeting & Perfect Parry Chains!
  targetSubsystem?: BossSubsystemId;
  subsystems?: Record<Exclude<BossSubsystemId, 'hull'>, BossSubsystemState>;
  parryChain?: number;
  parryBuffUntil?: number;
}

export interface LevelUpEvent {
  id: string;
  skillId: string;
  level: number;
  at: number;
}

export interface CatchUpState {
  reason: 'offline' | 'background';
  totalSec: number;
  doneSec: number;
}

export interface OfflineReport {
  secondsAway: number;
  effectiveSec?: number;
  activityName: string;
  cyclesCompleted: number;
  xpGained: number;
  creditsGained: number;
  enemiesDefeated: number;
  itemsGained: Record<string, number>;
  itemsConsumed?: Record<string, number>;
  levelsGained?: { skillId: string; from: number; to: number }[];
  researchGained?: number;
  cappedAtSec?: number;
  cargoCapped?: boolean;
  cargoStackCap?: number;
  retreated?: boolean;
}

export interface BountyContract {
  enemyId: string;
  targetCount: number;
  currentCount: number;
  rewardCredits: number;
}

export interface StageLootDrop {
  id: string;
  itemId?: string;
  label: string;
  qty: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  color: string;
  source: 'skill' | 'combat';
  skillId?: string;
  timestamp: number;
}

export interface RareDropNotification {
  id: string;
  itemId?: string;
  title: string;
  subtitle: string;
  rarity: 'rare' | 'epic' | 'legendary';
  color: string;
  qty: number;
  timestamp: number;
}

export interface GameState {
  // Navigation & UI
  activeView: MainViewMode;
  selectedSkillId: string;
  selectedSectorId: number;
  theme: ThemeMode;
  sfxEnabled: boolean;
  ambienceEnabled: boolean;
  volume: number;
  showOnboarding: boolean;
  showDailyModal: boolean;
  showMasteryModal: boolean;
  offlineReport: OfflineReport | null;

  // Player Economy & Inventory
  credits: number;
  inventory: Record<string, number>;
  equippedRepairItemId: string;
  autoRepairThresholdPct: number;

  // Flagship State (True Modular RPG Built Hero Ship!)
  ship: {
    name: string;
    registryCode: string;
    emblem: FleetEmblemId;
    doctrine: StartingDoctrineId;
    hullTier: number; // 1..10 active silhouette
    paint: ShipPaintScheme;
    currentHp: number;
    currentShield: number;
    modules: Record<ShipModuleFamily, number>; // visual/legacy enhancement levels
  };
  activeSlotId: SaveSlotId;
  guidedOnboarding: GuidedOnboardingState;
  story: StoryState;
  economy: EconomyState;
  rivalVictoryBanner: {
    speaker: RadioSpeakerId;
    name: string;
    shipName: string;
    tier: number;
    debrief: string;
    credits: number;
    accent: string;
  } | null;
  unlockedHulls: number[]; // all hulls the player has engineered & can freely swap between!
  discoveredBlueprints: string[]; // discovered ShipPartBlueprint ids
  ownedParts: OwnedShipPart[]; // RPG ship equipment inventory
  equippedParts: Partial<Record<ShipModuleFamily, string>>; // slot -> OwnedShipPart.uid
  loadoutPresets: ShipLoadoutPreset[];

  // Parallel Automated Escort Drones (1..3 simultaneous background tasks — fabricated/commissioned before deployment!)
  ownedDroneCount: number;
  escortDrones: EscortDroneSlot[];

  // Active Tactile Super-Triggers & Visual Juice
  overdriveCharge: number; // 0..100 for Combat Overdrive Barrage / Shield Surge
  resonanceCharge: number; // 0..100 for Skill Hyper-Resonance 5x Harvest
  screenShakeUntil: number;

  // Uncharted Mystery Planets, Timed Expeditions & Horizon Ascension Prestige
  exploredPlanets: string[];
  planetCooldowns: Record<string, number>;
  activeExpeditions: ActiveExpedition[];
  ascensionCount: number;
  quantumPoints: number;
  ascensionPerks: Record<string, number>;

  // Combat Settings
  combatStyle: CombatStyle;
  combatStance: CombatStance;
  directives: {
    precisionLock: boolean;
    aegisHarmonic: boolean;
    salvageOverride: boolean;
  };
  bounty: BountyContract;

  // 50 Skills Progress
  skills: Record<string, SkillProgress>;

  // Active Tasks
  activeSkillTask: ActiveSkillTask | null;
  activeCombat: ActiveCombatState | null;

  // Progression & Unlocks
  enemyKillCounts: Record<string, number>;
  highestSectorBossCleared: number;
  claimedMissions: string[];
  unlockedAchievements: string[];
  claimedAchievements: string[];
  dailyStreak: number;
  lastDailyClaimDate: string | null;

  // Per-Page Interactive Spotlight Onboarding Tours
  completedPageTours: Record<string, boolean>;
  replayingPageTour: ActiveView | null;

  // Star Cartography Permanent Nodes (0..5 per constellation)
  starNodes: Record<string, number>;

  // Category mechanics: extraction veins, science research, operations logistics
  veins: Record<string, VeinState>;
  researchPoints: number;
  researchNodes: Record<string, number>;
  logisticsRoutes: LogisticsRoute[];
  levelUpEvent: LevelUpEvent | null;
  catchUp: CatchUpState | null;

  // Phase 4: Armada Roster, Internal Hull Reactor Grid, Boss Gauntlet, Auto-Chain & Autopilot
  armada: ArmadaState;
  reactorGrid: ReactorGridState;
  bossGauntlet: BossGauntletState | null;
  clearedGauntletIds: string[];
  /** Epoch ms until each gauntlet can be launched again. */
  gauntletCooldowns: Record<string, number>;
  autoChainQueue: AutoChainStep[];
  autopilot: AutopilotRules;
  showTelemetryModal: boolean;

  // Phase 5: Planetary Landing & 3D Hex-Grid Stronghold Builder
  stronghold: StrongholdSystemState;

  // Phase 6: 3D Orbital Megastructures, Deep-Void S26+, Endless Defense, Mastery Web & Share Codes
  endgame: Phase6EndgameState;

  // Telemetry & Live FX
  telemetry: TelemetryEntry[];
  lootPopups: LootPopup[];
  stageLootDrops: StageLootDrop[];
  rareDropBanner: RareDropNotification | null;
  vfxQueue: CombatEventVfx[];
  sectorAnomalies: SectorAnomaly[];
  nextAnomalyAt: number;
  stats: {
    totalActionsCompleted: number;
    totalEnemiesDefeated: number;
    totalBossesDefeated: number;
    totalCreditsEarned: number;
    totalDamageDealt: number;
    startedAt: number;
    lastSavedAt: number;
  };

  // Derived Helpers
  isSkillUnlocked: (skillId: string) => boolean;
  isEnemyUnlocked: (enemyId: string) => boolean;
  isCombatStyleUnlocked: (style: CombatStyle) => boolean;
  getShipComputedStats: () => ShipComputedStats;
  getTotalSkillLevel: () => number;
  getUnlockedSkillCount: () => number;
  getMaxDroneSlots: () => number;
  getActiveSynergies: () => typeof MODULAR_SYNERGIES;
  getEffectiveModuleVisualTiers: () => Record<ShipModuleFamily, number>;
  getPendingQuantumPoints: () => number;
  getSkillMilestoneSummary: () => { r25: number; r50: number; r75: number; r100: number; totalBonusPct: number };

  // Actions
  setView: (view: MainViewMode) => void;
  selectSkill: (skillId: string) => void;
  selectSector: (sectorId: number) => void;
  setTheme: (theme: ThemeMode) => void;
  setAudioConfig: (sfx: boolean, ambience: boolean, volume: number) => void;
  dismissOnboarding: () => void;
  setShowDailyModal: (v: boolean) => void;
  setShowMasteryModal: (v: boolean) => void;
  dismissOfflineReport: () => void;
  dismissRareDropBanner: () => void;

  startSkillAction: (skillId: string, actionId: string) => void;
  stopSkillAction: () => void;

  startCombat: (enemyId: string) => void;
  stopCombat: () => void;
  togglePauseCombat: () => void;
  setCombatStyle: (style: CombatStyle) => void;
  setCombatStance: (stance: CombatStance) => void;
  toggleDirective: (key: 'precisionLock' | 'aegisHarmonic' | 'salvageOverride') => void;
  setEquippedRepairItem: (itemId: string) => void;
  setAutoRepairThreshold: (pct: number) => void;
  manualRepair: () => void;

  // True RPG Ship Builder, Crafting, Equipping, Paint & Presets
  evolveHull: () => boolean;
  selectHull: (tier: number) => void;
  setShipPaint: (paint: ShipPaintScheme) => void;
  upgradeModule: (family: ShipModuleFamily) => boolean;
  craftShipPart: (blueprintId: string) => boolean;
  equipShipPart: (partUid: string) => void;
  unequipShipPart: (family: ShipModuleFamily) => void;
  enhanceShipPart: (partUid: string) => boolean;
  salvageShipPart: (partUid: string) => void;
  saveLoadoutPreset: (idx: number) => void;
  applyLoadoutPreset: (idx: number) => void;

  // Parallel Escort Drones, Bursts, Uncharted Planets, Expeditions & Ascension
  buildEscortDrone: (slotIndex: number) => boolean;
  assignDroneTask: (slotIndex: number, skillId: string, actionId: string) => void;
  stopDroneTask: (slotIndex: number) => void;
  triggerCombatOverdrive: () => void;
  triggerShieldSurge: () => void;
  triggerSkillResonance: () => void;
  exploreUnchartedPlanet: (planetId: string) => boolean;
  startExpedition: (defId: string) => boolean;
  claimExpedition: (expId: string) => boolean;
  buyAscensionPerk: (perkId: string) => boolean;
  performAscension: () => boolean;

  upgradeStarNode: (nodeId: string) => boolean;
  scanAnomaly: (anomalyId: string) => boolean;

  sellItem: (itemId: string, qty: number, sectorId?: number) => void;
  buyMarketItem: (itemId: string, qty: number, sectorId?: number) => void;
  executeBarterTrade: (tradeId: string) => boolean;
  fulfillSupplyContract: (contractId: string) => boolean;
  launchTradeConvoy: (
    slotIndex: number,
    cfg: { hullTier: number; fromSectorId: number; toSectorId: number; itemId: string; escorted: boolean }
  ) => boolean;
  recallTradeConvoy: (slotIndex: number) => void;
  claimStageDriftBonus: (skillId: string) => { credits: number; itemId?: string; qty: number; label: string };
  claimMission: (missionId: string) => void;
  claimAchievement: (achievementId: string) => boolean;
  claimAllAchievements: () => number;
  claimDailyReward: () => void;

  tick: (dtSec: number, nowMs: number) => void;
  runCatchUp: (seconds: number, reason: 'offline' | 'background') => void;
  setActiveRecipe: (recipe: 0 | 1) => void;
  spendMasteryPool: (skillId: string, actionId: string) => boolean;
  buyResearch: (nodeId: string) => boolean;
  setLogisticsRoute: (slot: number, itemId: string | null, reserve: number) => void;
  getLogisticsSlots: () => number;
  dismissLevelUp: () => void;
  completeGuidedStep: (step: GuidedOnboardingStepId) => void;
  dismissGuidedOnboarding: () => void;
  toggleOnboardingSpotlight: () => void;
  replayGuidedOnboarding: () => void;
  openStoryChapter: (chapterId: string) => void;
  completeStoryChapter: (chapterId: string, choice?: Exclude<StasisVaultChoice, null>) => void;

  // Phase 4 Actions
  setBossTargetSubsystem: (sub: BossSubsystemId) => void;
  startBossGauntlet: (gauntletId: string) => boolean;
  setArmadaFormation: (formation: ArmadaFormationId) => void;
  assignArmadaShipRole: (hullTier: number, role: ArmadaRole) => void;
  renameArmadaShip: (hullTier: number, name: string) => void;
  forgeCustomPart: (sel: SubComponentSelection, customName?: string) => boolean;
  installReactorGridCell: (cellIndex: number, kind: ReactorGridCellKind) => boolean;
  removeReactorGridCell: (cellIndex: number) => void;
  startAutoChain: (skillId: string, actionId: string, batchCount?: number) => boolean;
  clearAutoChainQueue: () => void;
  toggleAutopilotRule: (key: keyof AutopilotRules) => void;
  setShowTelemetryModal: (v: boolean) => void;

  // Phase 5 Stronghold Actions
  selectStrongholdPlanet: (planetId: string) => void;
  landOnPlanet: (planetId: string) => boolean;
  buildStrongholdStructure: (planetId: string, hexKey: string, kind: StrongholdBuildingKind) => boolean;
  upgradeStrongholdStructure: (planetId: string, hexKey: string) => boolean;
  demolishStrongholdStructure: (planetId: string, hexKey: string) => boolean;
  dispatchRover: (planetId: string, hexKey: string) => boolean;
  autoScoutStronghold: (planetId: string) => boolean;
  collectStrongholdBuffer: (planetId: string) => boolean;
  triggerStrongholdSiege: (planetId: string) => boolean;
  fireStrongholdOrbitalStrike: (planetId: string) => boolean;

  // Phase 6 Endgame Actions
  buildMegastructureStage: (id: MegastructureId) => boolean;
  setDeepVoidDepth: (depth: number) => void;
  launchDeepVoidSortie: (depth?: number) => boolean;
  startEndlessDefense: () => boolean;
  stopEndlessDefense: () => void;
  triggerCitadelOvercharge: () => boolean;
  triggerAetherBarrage: () => boolean;
  unlockMasteryWebNode: (nodeId: string) => boolean;
  respecMasteryWeb: () => void;
  toggleChallengeProtocol: (protocolId: ChallengeProtocolId) => boolean;
  generateBlueprintShareCode: () => string;
  inspectBlueprintShareCode: (code: string) => SharedBlueprintCard | null;
  completePageTour: (viewId: ActiveView) => void;
  startPageTour: (viewId: ActiveView) => void;
  resetAllPageTours: () => void;
  claimFactionStep: (stepId: string) => boolean;
  decodeBlackBox: (boxId: string) => boolean;
  engageAceRival: (rivalId: string) => { ok: boolean; debrief?: string; tier?: number };
  claimBuildTrial: (trialId: string) => boolean;
  advanceStoryOpStage: (opId: string) => { ok: boolean; debriefQuote?: string };
  dismissRivalVictoryBanner: () => void;
  loadSlot: (slotId: SaveSlotId) => boolean;
  startNewCampaign: (slotId: SaveSlotId, config: NewCampaignConfig) => void;
  deleteSaveSlot: (slotId: SaveSlotId) => void;
  importSaveToSlot: (slotId: SaveSlotId, json: string) => boolean;
  saveGame: () => void;
  loadGame: () => void;
  exportSave: () => string;
  importSave: (json: string) => boolean;
  resetSave: () => void;
}

function createInitialEconomy(): EconomyState {
  const firstEv = GALACTIC_TRADE_EVENTS[0];
  return {
    outpostStanding: {
      verdant_bio: 0,
      cryo_syndicate: 0,
      salvage_guild: 0,
      precursor_clearing: 0,
    },
    completedContracts: {},
    activeEventId: firstEv.id,
    eventExpiresAt: Date.now() + firstEv.durationSec * 1000,
    convoys: [],
    totalBarterTrades: 0,
    totalConvoyCredits: 0,
  };
}

function createInitialSkills(): Record<string, SkillProgress> {
  const rec: Record<string, SkillProgress> = {};
  for (const s of SKILLS) {
    rec[s.id] = { xp: 0, level: 1, masteryPoolXp: 0, actionMastery: {} };
  }
  return rec;
}

function createInitialModules(): Record<ShipModuleFamily, number> {
  return {
    turret: 0,
    missile: 0,
    shield: 0,
    mining: 0,
    armor: 0,
    engine: 0,
    radar: 0,
    drone: 0,
    lance: 0,
    capacitor: 0,
    cargo_pod: 0,
    point_def: 0,
    reactor: 0,
    cloaking: 0,
  };
}


export function getModuleCost(family: ShipModuleFamily, currentLevel: number) {
  const def = SHIP_MODULES.find((m) => m.family === family)!;
  const credits = Math.round(def.baseCredits * Math.pow(1.42, currentLevel));
  const alloyQty = Math.max(2, Math.round(def.baseAlloyCost * Math.pow(1.18, currentLevel)));
  return { credits, alloyItemId: def.alloyItemId, alloyQty };
}

const DEFAULT_DISCOVERED_BLUEPRINTS = SHIP_PART_BLUEPRINTS.filter((b) => b.discoveredByDefault).map((b) => b.id);

function createStarterParts(): OwnedShipPart[] {
  return [
    { uid: 'starter_turret_1', blueprintId: 'bp_turret_mk1', family: 'turret', rarity: 'common', enhanceLevel: 0, obtainedAt: Date.now() },
    { uid: 'starter_mining_1', blueprintId: 'bp_mining_mk1', family: 'mining', rarity: 'common', enhanceLevel: 0, obtainedAt: Date.now() },
  ];
}

function createInitialPresets(): ShipLoadoutPreset[] {
  return [
    { id: 'preset_1', name: 'Mining Rig', hullTier: 1, paint: 'default', equippedParts: { mining: 'starter_mining_1' } },
    { id: 'preset_2', name: 'Boss Killer', hullTier: 1, paint: 'default', equippedParts: { turret: 'starter_turret_1' } },
    { id: 'preset_3', name: 'Speed Farmer', hullTier: 1, paint: 'default', equippedParts: { turret: 'starter_turret_1', mining: 'starter_mining_1' } },
  ];
}

export function getPartEnhanceCost(part: OwnedShipPart) {
  const bp = PART_BLUEPRINT_MAP[part.blueprintId];
  const baseCr = bp?.craftCredits ?? 400;
  const alloyItemId = bp?.craftInputs[0]?.itemId ?? 'ferrite_plate';
  const credits = Math.round(baseCr * 0.45 * Math.pow(1.42, part.enhanceLevel));
  const alloyQty = Math.max(2, Math.round(4 * Math.pow(1.24, part.enhanceLevel)));
  return { credits, alloyItemId, alloyQty };
}

/** Achievement scans are throttled to ~1/s on the live 60fps tick. */
const ACHIEVEMENT_CHECK_EVERY_TICKS = 60;
const OFFLINE_MIN_SEC = 20;
let liveTickCount = 0;

export const useGameStore = create<GameState>((set, get) => ({
  activeView: 'skill',
  selectedSkillId: 'asteroid_mining',
  selectedSectorId: 1,
  theme: 'deep-space',
  sfxEnabled: true,
  ambienceEnabled: false,
  volume: 0.45,
  showOnboarding: false,
  showDailyModal: false,
  showMasteryModal: false,
  offlineReport: null,
  activeSlotId: getActiveSlotId(),
  guidedOnboarding: {
    active: false,
    storyOpeningDone: false,
    miningDone: false,
    refiningDone: false,
    equipDone: false,
    forgeDone: false,
    combatDone: false,
    marketDone: false,
    starmapDone: false,
    missionsDone: false,
    spotlightMinimized: false,
  },
  story: {
    seenStoryIds: [],
    activeStoryId: null,
    stasisChoice: null,
    decodedBlackBoxes: [],
    claimedFactionSteps: [],
    defeatedRivalTiers: {},
    completedTrials: [],
    completedStoryOpStages: [],
  },
  economy: createInitialEconomy(),
  rivalVictoryBanner: null,

  credits: 120,
  inventory: {
    patch_gel: 6,
    ferrite_ore: 4,
    ferrite_plate: 8,
    solar_cell_charge: 6,
  },
  equippedRepairItemId: 'patch_gel',
  autoRepairThresholdPct: 45,

  ship: {
    name: 'U.S.S. Horizon Spark',
    registryCode: 'NX-7401',
    emblem: 'horizon_delta',
    doctrine: 'prospector',
    hullTier: 1,
    paint: 'default',
    currentHp: 120,
    currentShield: 35,
    modules: createInitialModules(),
  },
  unlockedHulls: [1],
  discoveredBlueprints: [...DEFAULT_DISCOVERED_BLUEPRINTS],
  ownedParts: createStarterParts(),
  equippedParts: { turret: 'starter_turret_1', mining: 'starter_mining_1' },
  loadoutPresets: createInitialPresets(),

  ownedDroneCount: 0,
  escortDrones: [],
  overdriveCharge: 40,
  resonanceCharge: 40,
  screenShakeUntil: 0,

  exploredPlanets: [],
  planetCooldowns: {},
  activeExpeditions: [],
  ascensionCount: 0,
  quantumPoints: 0,
  ascensionPerks: {},

  combatStyle: 'kinetic',
  combatStance: 'balanced',
  directives: {
    precisionLock: false,
    aegisHarmonic: false,
    salvageOverride: false,
  },
  bounty: {
    enemyId: 's1_e1',
    targetCount: 6,
    currentCount: 0,
    rewardCredits: 15,
  },

  skills: createInitialSkills(),
  activeSkillTask: null,
  activeCombat: null,

  enemyKillCounts: {},
  highestSectorBossCleared: 0,
  claimedMissions: [],
  unlockedAchievements: [],
  claimedAchievements: [],
  dailyStreak: 0,
  lastDailyClaimDate: null,
  starNodes: {
    orion_yield: 0,
    cygnus_speed: 0,
    vega_firepower: 0,
    polaris_shield: 0,
    kepler_xp: 0,
    horizon_loot: 0,
  },

  veins: {},
  researchPoints: 0,
  researchNodes: {},
  logisticsRoutes: [],
  levelUpEvent: null,
  catchUp: null,

  armada: createInitialArmadaState('U.S.S. Horizon Spark', 1),
  reactorGrid: { cells: { 7: 'reactor' } },
  bossGauntlet: null,
  clearedGauntletIds: [],
  gauntletCooldowns: {},
  autoChainQueue: [],
  autopilot: {
    autoMatchWeakness: false,
    autoTargetSubsystem: true,
    autoParryAssist: false,
    autoAdvanceQueue: true,
  },
  showTelemetryModal: false,
  stronghold: createInitialStrongholdState(),
  endgame: createInitialPhase6State(1),
  completedPageTours: {},
  replayingPageTour: null,

  telemetry: [],
  lootPopups: [],
  stageLootDrops: [],
  rareDropBanner: null,
  vfxQueue: [],
  sectorAnomalies: [createRandomAnomaly(1, Date.now())],
  nextAnomalyAt: Date.now() + 48000,
  stats: {
    totalActionsCompleted: 0,
    totalEnemiesDefeated: 0,
    totalBossesDefeated: 0,
    totalCreditsEarned: 150,
    totalDamageDealt: 0,
    startedAt: Date.now(),
    lastSavedAt: Date.now(),
  },

  isSkillUnlocked: (skillId: string) => {
    const def = SKILL_MAP[skillId];
    if (!def) return false;
    const req = def.unlockReq;
    const st = get();
    if (req.type === 'starter') return true;
    if (req.type === 'skill_level' && req.skillId && req.level) {
      return (st.skills[req.skillId]?.level ?? 1) >= req.level;
    }
    if (req.type === 'sector_boss' && req.sectorId) {
      return st.highestSectorBossCleared >= req.sectorId;
    }
    if (req.type === 'hull_tier' && req.hullTier) {
      return st.ship.hullTier >= req.hullTier;
    }
    return false;
  },

  isEnemyUnlocked: (enemyId: string) => {
    const enemy = ENEMY_MAP[enemyId];
    if (!enemy) return false;
    const st = get();
    // First enemy of Sector 1 is always unlocked
    if (enemy.sectorId === 1 && enemy.orderIndex === 0) return true;
    // First enemy of Sector N > 1 requires Sector N-1 boss defeated
    if (enemy.orderIndex === 0) {
      return st.highestSectorBossCleared >= enemy.sectorId - 1;
    }
    // Sequential gating: requires defeating the immediately preceding enemy in the same sector!
    const sector = SECTORS.find((s) => s.id === enemy.sectorId);
    if (!sector) return false;
    const prevEnemy = sector.enemies[enemy.orderIndex - 1];
    return (st.enemyKillCounts[prevEnemy.id] ?? 0) >= 1;
  },

  isCombatStyleUnlocked: (style: CombatStyle) => isCombatStyleUnlockedPure(get(), style),

  getShipComputedStats: () => computeShipStats(get()),

  getTotalSkillLevel: () => {
    return Object.values(get().skills).reduce((acc, s) => acc + s.level, 0);
  },

  getUnlockedSkillCount: () => {
    const st = get();
    return SKILLS.filter((s) => st.isSkillUnlocked(s.id)).length;
  },

  getMaxDroneSlots: () => {
    const st = get();
    let slots = 0;
    if ((st.skills.asteroid_mining?.level ?? 1) >= 5 || st.highestSectorBossCleared >= 1) slots += 1;
    if (st.highestSectorBossCleared >= 8) slots += 1;
    if (st.highestSectorBossCleared >= 16) slots += 1;
    slots += st.ascensionPerks?.asc_extra_drone ?? 0;
    return Math.min(3, slots);
  },

  getActiveSynergies: () => {
    const st = get();
    const fams = new Set<ShipModuleFamily>();
    for (const [fam, pUid] of Object.entries(st.equippedParts ?? {})) {
      if (pUid && st.ownedParts.some((p) => p.uid === pUid)) fams.add(fam as ShipModuleFamily);
    }
    return MODULAR_SYNERGIES.filter((syn) => syn.requiredFamilies.every((f) => fams.has(f)));
  },

  getEffectiveModuleVisualTiers: () => {
    const st = get();
    const res = createInitialModules();
    for (const fam of Object.keys(res) as ShipModuleFamily[]) {
      const legacyLv = st.ship.modules[fam] ?? 0;
      const legacyTier = legacyLv <= 0 ? 0 : legacyLv <= 5 ? 1 : legacyLv <= 14 ? 2 : 3;
      const eqUid = st.equippedParts?.[fam];
      const eqPart = eqUid ? st.ownedParts.find((p) => p.uid === eqUid) : null;
      const eqTier = eqPart ? (eqPart.customVisualTier ?? PART_BLUEPRINT_MAP[eqPart.blueprintId]?.visualTier ?? 1) : 0;
      res[fam] = Math.max(legacyTier, eqTier);
    }
    return res;
  },

  getPendingQuantumPoints: () => {
    const st = get();
    if (st.highestSectorBossCleared < 8) return 0;
    const totalLvl = Object.values(st.skills).reduce((a, b) => a + b.level, 0);
    return Math.max(1, Math.floor((st.highestSectorBossCleared - 7) * 1.4 + totalLvl / 120));
  },

  getSkillMilestoneSummary: () => {
    const st = get();
    let r25 = 0, r50 = 0, r75 = 0, r100 = 0;
    for (const sp of Object.values(st.skills)) {
      if (sp.level >= 25) r25++;
      if (sp.level >= 50) r50++;
      if (sp.level >= 75) r75++;
      if (sp.level >= 100) r100++;
    }
    const score = r25 + r50 + r75 + r100 * 2;
    return { r25, r50, r75, r100, totalBonusPct: Number((score * 1.2).toFixed(1)) };
  },

  setView: (view) => {
    sfxEngine.playClick();
    set({ activeView: view });
    const go = get().guidedOnboarding;
    if (go.active && go.storyOpeningDone) {
      if (view === 'starmap' && !go.starmapDone) get().completeGuidedStep('starmap');
      else if (view === 'missions' && !go.missionsDone) get().completeGuidedStep('missions');
      else if ((view === 'market' || view === 'cargo') && !go.marketDone) get().completeGuidedStep('market');
    }
  },

  selectSkill: (skillId) => {
    sfxEngine.playClick();
    set({ selectedSkillId: skillId, activeView: 'skill' });
  },

  selectSector: (sectorId) => {
    sfxEngine.playClick();
    set({ selectedSectorId: sectorId });
  },

  setTheme: (theme) => {
    sfxEngine.playClick();
    document.body.className = `theme-${theme}`;
    set({ theme });
  },

  setAudioConfig: (sfxEnabled, ambienceEnabled, volume) => {
    sfxEngine.setConfig(sfxEnabled, ambienceEnabled, volume);
    set({ sfxEnabled, ambienceEnabled, volume });
  },

  dismissOnboarding: () => {
    sfxEngine.playClick();
    set({ showOnboarding: false });
  },

  setShowDailyModal: (v) => {
    sfxEngine.playClick();
    set({ showDailyModal: v });
  },

  setShowMasteryModal: (v) => {
    sfxEngine.playClick();
    set({ showMasteryModal: v });
  },

  dismissOfflineReport: () => {
    sfxEngine.playClick();
    set({ offlineReport: null });
  },

  dismissRareDropBanner: () => {
    set({ rareDropBanner: null });
  },

  startSkillAction: (skillId, actionId) => {
    const st = get();
    if (!st.isSkillUnlocked(skillId)) return;
    const skill = SKILL_MAP[skillId];
    const action = skill?.actions.find((a) => a.id === actionId);
    if (!skill || !action) return;
    if ((st.skills[skillId]?.level ?? 1) < action.levelReq) return;

    // Either the standard or the salvage recipe must be affordable
    const paid = resolveRecipe(st.inventory, action, 0);
    if (!paid) return;

    sfxEngine.playClick();
    const duration = getActionModifiers(skill, action, st.skills[skillId], st.getShipComputedStats(), st.researchNodes).duration;
    set({
      activeCombat: null,
      activeSkillTask: {
        skillId,
        actionId,
        elapsed: 0,
        duration,
        pulseUntil: 0,
        reconStage: 0,
        recipe: paid.recipe,
        sessionCycles: 0,
        sessionXp: 0,
        sessionCredits: 0,
        sessionItems: {},
      },
    });
    if (skillId === 'asteroid_mining' && st.guidedOnboarding.active && !st.guidedOnboarding.miningDone) {
      get().completeGuidedStep('mining');
    } else if (skillId === 'ore_refining' && st.guidedOnboarding.active && !st.guidedOnboarding.refiningDone) {
      get().completeGuidedStep('refining');
    }
  },

  stopSkillAction: () => {
    sfxEngine.playClick();
    set({ activeSkillTask: null });
  },

  startCombat: (enemyId) => {
    const st = get();
    if (!st.isEnemyUnlocked(enemyId)) return;
    const enemy = ENEMY_MAP[enemyId];
    if (!enemy) return;

    sfxEngine.playClick();
    const stats = st.getShipComputedStats();
    const hp = st.ship.currentHp <= 0 ? stats.maxHp : Math.min(stats.maxHp, st.ship.currentHp);
    const shield = Math.min(stats.maxShield, Math.max(st.ship.currentShield, Math.round(stats.maxShield * 0.5)));

    set({
      activeSkillTask: null,
      activeView: 'combat',
      selectedSectorId: enemy.sectorId,
      ship: { ...st.ship, currentHp: hp, currentShield: shield },
      activeCombat: {
        enemyId,
        paused: false,
        enemyHp: enemy.maxHp,
        enemyMaxHp: enemy.maxHp,
        enemyShield: enemy.maxShield,
        enemyMaxShield: enemy.maxShield,
        enemyPhaseIndex: 0,
        respawnTimer: 0,
        respawnDuration: enemy.isBoss ? 3.2 : 2.4,
        sessionKills: 0,
        sessionCredits: 0,
        sessionItems: {},
        playerAttackElapsed: 0,
        playerAttackInterval: stats.attackInterval,
        playerPulseUntil: 0,
        enemyAttackElapsed: 0,
        enemyAttackInterval: enemy.attackInterval,
        enemyPulseUntil: 0,
        targetSubsystem: enemy.isBoss ? 'shield_core' : 'hull',
        subsystems: enemy.isBoss ? createInitialBossSubsystems(enemy.maxHp) : undefined,
        parryChain: 0,
        parryBuffUntil: 0,
        combatLog: [
          {
            id: uid('clog'),
            text: `Engaged ${enemy.name} (Lv ${enemy.level}) in Sector ${String(enemy.sectorId).padStart(2, '0')}!`,
            color: enemy.isBoss ? '#fbbf24' : '#38bdf8',
            time: new Date().toLocaleTimeString(),
          },
        ],
      },
    });
    if (st.guidedOnboarding.active && !st.guidedOnboarding.combatDone) {
      get().completeGuidedStep('combat');
    }
  },

  stopCombat: () => {
    sfxEngine.playClick();
    set({ activeCombat: null, bossGauntlet: null });
  },

  togglePauseCombat: () => {
    const c = get().activeCombat;
    if (!c) return;
    sfxEngine.playClick();
    set({ activeCombat: { ...c, paused: !c.paused } });
  },

  setCombatStyle: (combatStyle) => {
    if (!get().isCombatStyleUnlocked(combatStyle)) return;
    sfxEngine.playClick();
    set({ combatStyle });
  },

  setCombatStance: (combatStance) => {
    sfxEngine.playClick();
    set({ combatStance });
  },

  toggleDirective: (key) => {
    sfxEngine.playClick();
    const d = get().directives;
    set({ directives: { ...d, [key]: !d[key] } });
  },

  setEquippedRepairItem: (itemId) => {
    sfxEngine.playClick();
    set({ equippedRepairItemId: itemId });
  },

  setAutoRepairThreshold: (pct) => {
    set({ autoRepairThresholdPct: Math.max(10, Math.min(90, pct)) });
  },

  manualRepair: () => {
    const st = get();
    const item = ITEMS[st.equippedRepairItemId];
    const qty = st.inventory[st.equippedRepairItemId] ?? 0;
    if (!item || !item.healAmount || qty <= 0) return;
    const stats = st.getShipComputedStats();
    if (st.ship.currentHp >= stats.maxHp) return;

    sfxEngine.playRepair();
    const nextHp = Math.min(stats.maxHp, st.ship.currentHp + item.healAmount);
    const healed = nextHp - st.ship.currentHp;
    set({
      inventory: { ...st.inventory, [st.equippedRepairItemId]: qty - 1 },
      ship: { ...st.ship, currentHp: nextHp },
      vfxQueue: [
        ...st.vfxQueue.slice(-14),
        { id: uid('vfx'), kind: 'repair', value: `+${healed} HP`, color: '#4ade80', timestamp: Date.now() },
      ],
    });
  },

  evolveHull: () => {
    const st = get();
    if (st.ship.hullTier >= HULL_TIERS.length) return false;
    const nextTier = HULL_TIERS[st.ship.hullTier]; // 0-indexed so hullTier=1 -> index 1 (Tier 2)
    if (st.highestSectorBossCleared < nextTier.requiredSectorCleared) return false;
    if (st.credits < nextTier.creditsCost) return false;
    const alloyNeed = getDiscountedHullAlloyCost(nextTier.alloyCost, computeDisciplineEffects(st.skills));
    if ((st.inventory[nextTier.alloyItemId] ?? 0) < alloyNeed) return false;
    if (nextTier.blueprintItemId && (nextTier.blueprintCost ?? 0) > 0) {
      if ((st.inventory[nextTier.blueprintItemId] ?? 0) < (nextTier.blueprintCost ?? 0)) return false;
    }

    sfxEngine.playUpgrade();
    const nextInv = {
      ...st.inventory,
      [nextTier.alloyItemId]: (st.inventory[nextTier.alloyItemId] ?? 0) - alloyNeed,
    };
    if (nextTier.blueprintItemId && (nextTier.blueprintCost ?? 0) > 0) {
      nextInv[nextTier.blueprintItemId] = Math.max(0, (nextInv[nextTier.blueprintItemId] ?? 0) - (nextTier.blueprintCost ?? 0));
    }
    const nextUnlocked = st.unlockedHulls.includes(nextTier.tier)
      ? st.unlockedHulls
      : [...st.unlockedHulls, nextTier.tier];
    const nextRoster = { ...st.armada.roster };
    const prevTier = st.ship.hullTier;
    const hasLeft = Object.values(nextRoster).some((r) => r.role === 'wingman_left');
    if (nextRoster[prevTier]) {
      nextRoster[prevTier] = { ...nextRoster[prevTier], role: hasLeft ? 'reserve' : 'wingman_left' };
    }
    nextRoster[nextTier.tier] = {
      hullTier: nextTier.tier,
      customName: nextRoster[nextTier.tier]?.customName ?? nextTier.name,
      role: 'flagship',
      paint: st.ship.paint,
    };
    set({
      credits: st.credits - nextTier.creditsCost,
      inventory: nextInv,
      unlockedHulls: nextUnlocked,
      armada: { ...st.armada, roster: nextRoster },
      endgame: {
        ...st.endgame,
        hullRegistry: st.endgame.hullRegistry.some((h) => h.hullTier === nextTier.tier)
          ? st.endgame.hullRegistry
          : [...st.endgame.hullRegistry, { hullTier: nextTier.tier, hullName: nextTier.name, commissionedAt: Date.now() }],
      },
      ship: {
        ...st.ship,
        hullTier: nextTier.tier,
        currentHp: nextTier.bonuses.maxHp,
        currentShield: nextTier.bonuses.maxShield,
      },
      lootPopups: [
        ...st.lootPopups.slice(-5),
        { id: uid('pop'), text: `FLAGSHIP EVOLVED: ${nextTier.name}!`, color: '#fbbf24', createdAt: Date.now() },
      ],
      vfxQueue: [
        ...st.vfxQueue.slice(-14),
        { id: uid('vfx'), kind: 'level_up', value: `TIER ${nextTier.tier} HULL!`, color: '#fbbf24', timestamp: Date.now() },
      ],
    });
    get().saveGame();
    return true;
  },

  selectHull: (tier) => {
    const st = get();
    const maxAllowed = Math.max(st.ship.hullTier, ...st.unlockedHulls);
    if (!st.unlockedHulls.includes(tier) && tier > maxAllowed) return;
    sfxEngine.playClick();
    set({ ship: { ...st.ship, hullTier: tier } });
    get().saveGame();
  },

  setShipPaint: (paint) => {
    const st = get();
    const def = SHIP_PAINT_SCHEMES.find((p) => p.id === paint);
    if (!def || st.highestSectorBossCleared < def.minBossCleared) return;
    sfxEngine.playUpgrade();
    set({
      ship: { ...st.ship, paint },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `Hull Coating Applied: ${def.name}`, color: def.accentSwatch, createdAt: Date.now() },
      ],
    });
    get().saveGame();
  },

  craftShipPart: (blueprintId) => {
    const st = get();
    const bp = PART_BLUEPRINT_MAP[blueprintId];
    if (!bp) return false;
    if (!st.discoveredBlueprints.includes(blueprintId)) return false;
    if (Math.max(st.ship.hullTier, ...st.unlockedHulls) < bp.reqHullTier) return false;
    if (st.credits < bp.craftCredits) return false;
    for (const c of bp.craftInputs) {
      if ((st.inventory[c.itemId] ?? 0) < c.qty) return false;
    }

    const nextInv = { ...st.inventory };
    for (const c of bp.craftInputs) {
      nextInv[c.itemId] = Math.max(0, (nextInv[c.itemId] ?? 0) - c.qty);
    }

    // Engineering Mastery bonus: higher Fabrication rank grants deterministic bonus starting enhancement (+1/+2)!
    const forgeRank = Math.max(st.skills.hull_forging?.level ?? 1, st.skills.weaponry_assembly?.level ?? 1);
    const bonusEnh = forgeRank >= 70 ? 2 : forgeRank >= 30 ? 1 : 0;

    const newPart: OwnedShipPart = {
      uid: uid('part'),
      blueprintId: bp.id,
      family: bp.family,
      rarity: bp.rarity,
      enhanceLevel: bonusEnh,
      obtainedAt: Date.now(),
    };
    const rarityColor = RARITY_META[bp.rarity].color;
    // Auto-equip if that slot is currently empty!
    const nextEquipped = { ...st.equippedParts };
    if (!nextEquipped[bp.family]) {
      nextEquipped[bp.family] = newPart.uid;
    }

    sfxEngine.playUpgrade();
    set({
      credits: st.credits - bp.craftCredits,
      inventory: nextInv,
      ownedParts: [newPart, ...st.ownedParts],
      equippedParts: nextEquipped,
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `CRAFTED 3D PART: ${bp.name}${bonusEnh > 0 ? ` (+${bonusEnh})` : ''}!`,
          color: rarityColor,
          createdAt: Date.now(),
        },
      ],
    });
    if (st.guidedOnboarding.active) {
      if (!st.guidedOnboarding.equipDone) get().completeGuidedStep('equip');
      if (!st.guidedOnboarding.forgeDone) get().completeGuidedStep('forge');
    }
    get().saveGame();
    return true;
  },

  equipShipPart: (partUid) => {
    const st = get();
    const part = st.ownedParts.find((p) => p.uid === partUid);
    if (!part) return;
    const bp = PART_BLUEPRINT_MAP[part.blueprintId];
    sfxEngine.playUpgrade();
    set({
      equippedParts: { ...st.equippedParts, [part.family]: part.uid },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `MOUNTED ON FLAGSHIP: ${bp?.name ?? part.family}`,
          color: RARITY_META[part.rarity].color,
          createdAt: Date.now(),
        },
      ],
    });
    if (st.guidedOnboarding.active && !st.guidedOnboarding.equipDone) {
      get().completeGuidedStep('equip');
    }
    get().saveGame();
  },

  unequipShipPart: (family) => {
    const st = get();
    if (!st.equippedParts[family]) return;
    sfxEngine.playClick();
    const next = { ...st.equippedParts };
    delete next[family];
    set({ equippedParts: next });
    get().saveGame();
  },

  enhanceShipPart: (partUid) => {
    const st = get();
    const part = st.ownedParts.find((p) => p.uid === partUid);
    if (!part || part.enhanceLevel >= 10) return false;
    const cost = getPartEnhanceCost(part);
    if (st.credits < cost.credits || (st.inventory[cost.alloyItemId] ?? 0) < cost.alloyQty) return false;

    sfxEngine.playUpgrade();
    const bp = PART_BLUEPRINT_MAP[part.blueprintId];
    set({
      credits: st.credits - cost.credits,
      inventory: {
        ...st.inventory,
        [cost.alloyItemId]: (st.inventory[cost.alloyItemId] ?? 0) - cost.alloyQty,
      },
      ownedParts: st.ownedParts.map((p) => (p.uid === partUid ? { ...p, enhanceLevel: p.enhanceLevel + 1 } : p)),
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `ENHANCED: ${bp?.name ?? 'Part'} +${part.enhanceLevel + 1}!`,
          color: '#f6c445',
          createdAt: Date.now(),
        },
      ],
    });
    if (st.guidedOnboarding.active) {
      if (!st.guidedOnboarding.equipDone) get().completeGuidedStep('equip');
      if (!st.guidedOnboarding.forgeDone) get().completeGuidedStep('forge');
    }
    get().saveGame();
    return true;
  },

  salvageShipPart: (partUid) => {
    const st = get();
    const part = st.ownedParts.find((p) => p.uid === partUid);
    if (!part) return;
    const bp = PART_BLUEPRINT_MAP[part.blueprintId];
    const customPrev = !bp && part.subComponents ? previewSubComponentCraft(part.subComponents, part.customName) : null;
    const baseCraftCr = bp?.craftCredits ?? (customPrev?.valid ? customPrev.creditsCost : 200);
    // Boss-looted parts were free: they break down into alloys only, so salvage can never print Credits.
    const refundCr = part.looted ? 0 : Math.round(baseCraftCr * (0.45 + Math.min(0.35, part.enhanceLevel * 0.08)));
    const primaryInput = bp?.craftInputs[0] ?? (customPrev?.valid ? customPrev.materials[0] : undefined);
    const alloyId = primaryInput?.itemId ?? 'ferrite_plate';
    const salvFx = computeDisciplineEffects(st.skills);
    const refundQty = Math.max(
      2,
      Math.round((primaryInput?.qty ?? 4) * (part.looted ? LOOTED_PART_ALLOY_REFUND : 0.45) * (1 + salvFx.salvageAlloyBonusPct))
    );
    const nextEq = { ...st.equippedParts };
    if (nextEq[part.family] === partUid) delete nextEq[part.family];

    sfxEngine.playClick();
    set({
      credits: st.credits + refundCr,
      inventory: { ...st.inventory, [alloyId]: (st.inventory[alloyId] ?? 0) + refundQty },
      ownedParts: st.ownedParts.filter((p) => p.uid !== partUid),
      equippedParts: nextEq,
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: refundCr > 0
            ? `SALVAGED: +${refundCr.toLocaleString()} CR & +${refundQty} ${ITEMS[alloyId]?.name ?? alloyId}`
            : `SALVAGED LOOT: +${refundQty} ${ITEMS[alloyId]?.name ?? alloyId}`,
          color: '#34d399',
          createdAt: Date.now(),
        },
      ],
    });
    get().saveGame();
  },

  saveLoadoutPreset: (idx) => {
    const st = get();
    const presets = [...st.loadoutPresets];
    if (!presets[idx]) return;
    presets[idx] = {
      ...presets[idx],
      hullTier: st.ship.hullTier,
      paint: st.ship.paint,
      equippedParts: { ...st.equippedParts },
    };
    sfxEngine.playClick();
    set({
      loadoutPresets: presets,
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `Loadout Preset Saved: ${presets[idx].name}`, color: '#38bdf8', createdAt: Date.now() },
      ],
    });
    get().saveGame();
  },

  applyLoadoutPreset: (idx) => {
    const st = get();
    const p = st.loadoutPresets[idx];
    if (!p) return;
    // Filter out any salvaged part uids
    const validEq: Partial<Record<ShipModuleFamily, string>> = {};
    for (const [fam, pUid] of Object.entries(p.equippedParts ?? {})) {
      if (pUid && st.ownedParts.some((op) => op.uid === pUid)) {
        validEq[fam as ShipModuleFamily] = pUid;
      }
    }
    sfxEngine.playUpgrade();
    set({
      ship: {
        ...st.ship,
        hullTier: st.unlockedHulls.includes(p.hullTier) ? p.hullTier : st.ship.hullTier,
        paint: p.paint,
      },
      equippedParts: validEq,
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `Activated Loadout: ${p.name}!`, color: '#6ee7b7', createdAt: Date.now() },
      ],
    });
    get().saveGame();
  },

  buildEscortDrone: (slotIndex) => {
    const st = get();
    const maxSlots = st.getMaxDroneSlots();
    if (slotIndex < 0 || slotIndex >= maxSlots) return false;
    if (slotIndex !== st.ownedDroneCount) return false;
    const bp = ESCORT_DRONE_BLUEPRINTS[slotIndex];
    if (!bp) return false;
    if (st.credits < bp.creditsCost) return false;
    for (const m of bp.materials) {
      if ((st.inventory[m.itemId] ?? 0) < m.qty) return false;
    }
    const nextInv = { ...st.inventory };
    for (const m of bp.materials) {
      nextInv[m.itemId] = Math.max(0, (nextInv[m.itemId] ?? 0) - m.qty);
    }
    sfxEngine.playUpgrade();
    set({
      credits: st.credits - bp.creditsCost,
      inventory: nextInv,
      ownedDroneCount: st.ownedDroneCount + 1,
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `ESCORT DRONE #${slotIndex + 1} FABRICATED: ${bp.name}!`, color: bp.accent, createdAt: Date.now() },
      ],
    });
    get().saveGame();
    return true;
  },

  assignDroneTask: (slotIndex, skillId, actionId) => {
    const st = get();
    const maxSlots = Math.min(st.getMaxDroneSlots(), st.ownedDroneCount);
    if (slotIndex < 0 || slotIndex >= maxSlots) return;
    const sk = SKILL_MAP[skillId];
    const act = sk?.actions.find((a) => a.id === actionId);
    if (!sk || !act || !st.isSkillUnlocked(skillId) || (st.skills[skillId]?.level ?? 1) < act.levelReq) return;
    const stats = st.getShipComputedStats();
    const droneEff = 0.72 + Math.min(0.45, (st.skills.drone_warfare?.level ?? 1) * 0.005);
    const dur = Math.max(0.85, act.baseTime / (stats.actionSpeedMult * droneEff));
    const filtered = st.escortDrones.filter((d) => d.slotIndex !== slotIndex);
    sfxEngine.playUpgrade();
    set({
      escortDrones: [...filtered, { slotIndex, skillId, actionId, elapsed: 0, duration: dur, sessionCycles: 0 }],
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `ESCORT DRONE #${slotIndex + 1} DEPLOYED: ${sk.shortName} · ${act.name}`, color: '#34d399', createdAt: Date.now() },
      ],
    });
    if (skillId === 'asteroid_mining' && st.guidedOnboarding.active && !st.guidedOnboarding.miningDone) {
      get().completeGuidedStep('mining');
    } else if (skillId === 'ore_refining' && st.guidedOnboarding.active && !st.guidedOnboarding.refiningDone) {
      get().completeGuidedStep('refining');
    }
  },

  stopDroneTask: (slotIndex) => {
    sfxEngine.playClick();
    set((st) => ({ escortDrones: st.escortDrones.filter((d) => d.slotIndex !== slotIndex) }));
  },

  triggerCombatOverdrive: () => {
    const st = get();
    if (!st.activeCombat || st.activeCombat.respawnTimer > 0 || st.overdriveCharge < 100) return;
    const enemy = ENEMY_MAP[st.activeCombat.enemyId];
    if (!enemy) return;
    const shipStats = st.getShipComputedStats();
    const dmg = Math.max(10, Math.round(shipStats.attackPower * 3.6 - enemy.defense * 0.15));
    let rem = dmg;
    let nextEShd = st.activeCombat.enemyShield;
    if (nextEShd > 0) {
      const abs = Math.min(nextEShd, rem);
      nextEShd -= abs;
      rem -= abs;
    }
    const nextEHp = Math.max(1, st.activeCombat.enemyHp - rem); // leave 1 HP or kill next tick cleanly
    const nowMs = Date.now();
    sfxEngine.playWeaponFire(true);
    set({
      overdriveCharge: 0,
      screenShakeUntil: nowMs + 420,
      activeCombat: {
        ...st.activeCombat,
        enemyHp: nextEHp,
        enemyShield: nextEShd,
        playerAttackElapsed: st.activeCombat.playerAttackInterval, // finish immediately if 1 HP!
      },
      vfxQueue: [
        ...st.vfxQueue.slice(-14),
        { id: uid('vfx'), kind: 'player_crit', value: `OVERDRIVE ${dmg.toLocaleString()}!`, color: '#f6c445', timestamp: nowMs },
      ],
    });
  },

  triggerShieldSurge: () => {
    const st = get();
    if (st.overdriveCharge < 50) return;
    const shipStats = st.getShipComputedStats();
    const addShd = Math.round(shipStats.maxShield * 0.45);
    const nowMs = Date.now();
    sfxEngine.playRepair();
    const parrying = Boolean(st.activeCombat?.bossCharging);
    set({
      ...(parrying && st.activeCombat ? { activeCombat: { ...st.activeCombat, parried: true } } : {}),
      overdriveCharge: Math.max(0, st.overdriveCharge - 50),
      ship: { ...st.ship, currentShield: Math.min(shipStats.maxShield, st.ship.currentShield + addShd) },
      vfxQueue: [
        ...st.vfxQueue.slice(-14),
        {
          id: uid('vfx'),
          kind: 'shield_absorb',
          value: parrying ? 'PARRY STANCE LOCKED!' : `+${addShd.toLocaleString()} SHD`,
          color: '#38bdf8',
          timestamp: nowMs,
        },
      ],
    });
  },

  triggerSkillResonance: () => {
    const st = get();
    if (!st.activeSkillTask || st.resonanceCharge < 100) return;
    const sk = SKILL_MAP[st.activeSkillTask.skillId];
    const act = sk?.actions.find((a) => a.id === st.activeSkillTask!.actionId);
    if (!sk || !act) return;
    const shipStats = st.getShipComputedStats();
    const mult = 5;
    const gainedXp = Math.round(act.xp * shipStats.xpMult * mult);
    const gainedCr = Math.round(act.creditsReward * shipStats.lootBonusMult * mult);
    const prevSp = st.skills[sk.id];
    const nxp = (prevSp?.xp ?? 0) + gainedXp;
    const nlvl = levelFromXp(nxp);
    const nextInv = { ...st.inventory };
    if (act.outputItemId) {
      nextInv[act.outputItemId] = (nextInv[act.outputItemId] ?? 0) + (act.outputQty ?? 1) * mult;
    }
    if (act.bonusDropId) {
      nextInv[act.bonusDropId] = (nextInv[act.bonusDropId] ?? 0) + 2;
    }
    const nowMs = Date.now();
    sfxEngine.playRareDrop();
    set({
      resonanceCharge: 0,
      screenShakeUntil: nowMs + 320,
      credits: st.credits + gainedCr,
      inventory: nextInv,
      skills: { ...st.skills, [sk.id]: { ...prevSp, xp: nxp, level: nlvl } },
      vfxQueue: [
        ...st.vfxQueue.slice(-14),
        { id: uid('vfx'), kind: 'level_up', value: `5× HYPER-PULSE! +${gainedXp} XP`, color: '#f6c445', skillId: sk.id, timestamp: nowMs },
      ],
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `HYPER-RESONANCE HARVEST: 5× Yield & +${gainedXp.toLocaleString()} XP!`, color: '#f6c445', createdAt: nowMs },
      ],
    });
  },

  exploreUnchartedPlanet: (planetId) => {
    const st = get();
    const planet = UNCHARTED_PLANETS.find((p) => p.id === planetId);
    if (!planet) return false;
    if (st.highestSectorBossCleared < planet.minSectorCleared) return false;
    const nowMs = Date.now();
    const cdUntil = st.planetCooldowns[planetId] ?? 0;
    if (nowMs < cdUntil) return false;

    // Discovery visits reveal one new Blueprint (craft it in the Ship Builder); revisits are a slow, small trickle.
    const visit = getPlanetVisitReward(planet, st.discoveredBlueprints, computeDisciplineEffects(st.skills).planetCooldownMult);
    const chosenBpId = planet.rewardBlueprintIds.find((bid) => !st.discoveredBlueprints.includes(bid));
    const chosenBp = chosenBpId ? PART_BLUEPRINT_MAP[chosenBpId] : undefined;
    const nextDiscovered = chosenBpId ? [...st.discoveredBlueprints, chosenBpId] : st.discoveredBlueprints;

    const nextInv = { ...st.inventory };
    for (const bi of planet.bonusItems) {
      nextInv[bi.itemId] = (nextInv[bi.itemId] ?? 0) + bi.qty;
    }

    sfxEngine.playRareDrop();
    set({
      credits: st.credits + visit.credits,
      inventory: nextInv,
      discoveredBlueprints: nextDiscovered,
      stats: { ...st.stats, totalCreditsEarned: st.stats.totalCreditsEarned + visit.credits },
      exploredPlanets: st.exploredPlanets.includes(planetId) ? st.exploredPlanets : [...st.exploredPlanets, planetId],
      planetCooldowns: { ...st.planetCooldowns, [planetId]: nowMs + visit.cooldownMs },
      rareDropBanner: chosenBp
        ? {
            id: uid('rare'),
            title: `${chosenBp.name} Blueprint Discovered!`,
            subtitle: `Found on ${planet.name.replace('??? ', '')} — craft it in the 3D Ship Builder`,
            rarity: chosenBp.rarity === 'omega' ? 'legendary' : (chosenBp.rarity as 'rare' | 'epic' | 'legendary'),
            color: RARITY_META[chosenBp.rarity].color,
            qty: 1,
            timestamp: nowMs,
          }
        : st.rareDropBanner,
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: chosenBp
            ? `UNCHARTED WORLD CHARTED: +${visit.credits.toLocaleString()} CR & ${chosenBp.name} Blueprint!`
            : `RESURVEY COMPLETE: +${visit.credits.toLocaleString()} CR & supplies`,
          color: planet.color,
          createdAt: nowMs,
        },
      ],
    });
    get().saveGame();
    return true;
  },

  startExpedition: (defId) => {
    const st = get();
    const def = EXPEDITIONS.find((e) => e.id === defId);
    if (!def || st.highestSectorBossCleared < def.minSectorCleared) return false;
    if (st.activeExpeditions.length >= 2) return false;
    if (st.activeExpeditions.some((a) => a.defId === defId)) return false;
    const nowMs = Date.now();
    sfxEngine.playUpgrade();
    set({
      activeExpeditions: [...st.activeExpeditions, { id: uid('exp'), defId, startedAt: nowMs, endsAt: nowMs + def.durationSec * 1000 }],
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `ARMADA EXPEDITION LAUNCHED: ${def.name}`, color: def.accent, createdAt: nowMs },
      ],
    });
    get().saveGame();
    return true;
  },

  claimExpedition: (expId) => {
    const st = get();
    const active = st.activeExpeditions.find((e) => e.id === expId);
    if (!active || Date.now() < active.endsAt) return false;
    const def = EXPEDITIONS.find((e) => e.id === active.defId);
    if (!def) return false;

    const nextInv = { ...st.inventory };
    for (const ri of def.rewardItems) {
      nextInv[ri.itemId] = (nextInv[ri.itemId] ?? 0) + ri.qty;
    }

    let nextDiscovered = st.discoveredBlueprints;
    let bpMsg = '';
    if (def.rewardBlueprintPool && def.rewardBlueprintPool.length > 0) {
      const missing = def.rewardBlueprintPool.filter((id) => !nextDiscovered.includes(id));
      if (missing.length > 0) {
        const gainedId = missing[0];
        nextDiscovered = [...nextDiscovered, gainedId];
        bpMsg = ` + Blueprint: ${PART_BLUEPRINT_MAP[gainedId]?.name ?? gainedId}`;
      }
    }

    sfxEngine.playRareDrop();
    set({
      credits: st.credits + def.rewardCredits,
      inventory: nextInv,
      discoveredBlueprints: nextDiscovered,
      activeExpeditions: st.activeExpeditions.filter((e) => e.id !== expId),
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `EXPEDITION RETURNED: +${def.rewardCredits.toLocaleString()} CR${bpMsg}!`, color: def.accent, createdAt: Date.now() },
      ],
    });
    get().saveGame();
    return true;
  },

  buyAscensionPerk: (perkId) => {
    const st = get();
    const def = ASCENSION_PERKS.find((p) => p.id === perkId);
    if (!def) return false;
    const cur = st.ascensionPerks[perkId] ?? 0;
    if (cur >= def.maxRank) return false;
    const cost = def.baseCost + cur * def.costStep;
    if (st.quantumPoints < cost) return false;
    sfxEngine.playUpgrade();
    set({
      quantumPoints: st.quantumPoints - cost,
      ascensionPerks: { ...st.ascensionPerks, [perkId]: cur + 1 },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `ASCENSION PERK UPGRADED: ${def.name} (Rank ${cur + 1})!`, color: def.accent, createdAt: Date.now() },
      ],
    });
    get().saveGame();
    return true;
  },

  performAscension: () => {
    const st = get();
    const pending = st.getPendingQuantumPoints();
    if (pending <= 0) return false;
    sfxEngine.playRareDrop();
    // Horizon Protocol Ascension: Keep ALL Discovered Blueprints, Unlocked Paints, Owned Epic/Legendary Parts, Achievements, Star Nodes & Quantum Perks!
    const keptParts = st.ownedParts.filter((p) => p.rarity === 'epic' || p.rarity === 'legendary' || p.rarity === 'omega');
    const keptEquipped: Partial<Record<ShipModuleFamily, string>> = {};
    for (const p of keptParts) {
      if (!keptEquipped[p.family]) keptEquipped[p.family] = p.uid;
    }
    set({
      ascensionCount: st.ascensionCount + 1,
      quantumPoints: st.quantumPoints + pending,
      credits: 1500 * (st.ascensionCount + 1),
      inventory: { patch_gel: 20, ferrite_plate: 25, solar_cell_charge: 15 },
      ship: {
        ...st.ship,
        hullTier: 1,
        currentHp: 120,
        currentShield: 35,
        modules: createInitialModules(),
      },
      unlockedHulls: [1],
      ownedParts: keptParts.length > 0 ? keptParts : createStarterParts(),
      equippedParts: keptParts.length > 0 ? keptEquipped : { turret: 'starter_turret_1', mining: 'starter_mining_1' },
      skills: createInitialSkills(),
      activeSkillTask: null,
      activeCombat: null,
      ownedDroneCount: 0,
  escortDrones: [],
      selectedSectorId: 1,
      highestSectorBossCleared: 0,
      enemyKillCounts: {},
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `HORIZON ASCENSION #${st.ascensionCount + 1} COMPLETE! +${pending} QUANTUM POINTS!`, color: '#c084fc', createdAt: Date.now() },
      ],
    });
    get().saveGame();
    return true;
  },

  upgradeModule: (family) => {
    const st = get();
    const def = SHIP_MODULES.find((m) => m.family === family);
    if (!def) return false;
    const cur = st.ship.modules[family] ?? 0;
    if (cur >= def.maxLevel) return false;
    const cost = getModuleCost(family, cur);
    if (st.credits < cost.credits) return false;
    if ((st.inventory[cost.alloyItemId] ?? 0) < cost.alloyQty) return false;

    sfxEngine.playUpgrade();
    const nextModules = { ...st.ship.modules, [family]: cur + 1 };
    const nextInv = {
      ...st.inventory,
      [cost.alloyItemId]: (st.inventory[cost.alloyItemId] ?? 0) - cost.alloyQty,
    };
    set({
      credits: st.credits - cost.credits,
      inventory: nextInv,
      ship: { ...st.ship, modules: nextModules },
      lootPopups: [
        ...st.lootPopups.slice(-5),
        { id: uid('pop'), text: `${def.name} Lv ${cur + 1} Installed!`, color: '#22d3ee', createdAt: Date.now() },
      ],
      vfxQueue: [
        ...st.vfxQueue.slice(-14),
        { id: uid('vfx'), kind: 'level_up', value: `${family.toUpperCase()} +1`, color: '#22d3ee', timestamp: Date.now() },
      ],
    });
    if (st.guidedOnboarding.active && !st.guidedOnboarding.forgeDone) {
      get().completeGuidedStep('forge');
    }
    get().saveGame();
    return true;
  },

  upgradeStarNode: (nodeId) => {
    const st = get();
    const cur = st.starNodes[nodeId] ?? 0;
    if (cur >= 5) return false;
    const coreCost = cur + 1;
    if ((st.inventory.nav_data_core ?? 0) < coreCost) return false;
    sfxEngine.playUpgrade();
    set({
      inventory: { ...st.inventory, nav_data_core: (st.inventory.nav_data_core ?? 0) - coreCost },
      starNodes: { ...st.starNodes, [nodeId]: cur + 1 },
      lootPopups: [
        ...st.lootPopups.slice(-5),
        { id: uid('pop'), text: `Star Node Calibrated (Rank ${cur + 1}/5)`, color: '#a855f7', createdAt: Date.now() },
      ],
    });
    return true;
  },

  sellItem: (itemId, qty, sectorId) => {
    const st = get();
    const item = ITEMS[itemId];
    const have = st.inventory[itemId] ?? 0;
    const count = Math.min(have, qty);
    if (!item || count <= 0) return;
    const unitPrice =
      sectorId != null
        ? getSectorPriceQuote(sectorId, itemId, st.economy.activeEventId).sellPrice
        : item.sellValue;
    const earned = unitPrice * count;
    sfxEngine.playClick();
    set({
      credits: st.credits + earned,
      inventory: { ...st.inventory, [itemId]: have - count },
      stats: { ...st.stats, totalCreditsEarned: st.stats.totalCreditsEarned + earned },
      lootPopups: [
        ...st.lootPopups.slice(-5),
        { id: uid('pop'), text: `+${earned.toLocaleString()} CR`, color: '#fbbf24', createdAt: Date.now() },
      ],
    });
    if (st.guidedOnboarding.active && !st.guidedOnboarding.marketDone) {
      get().completeGuidedStep('market');
    }
  },

  buyMarketItem: (itemId, qty, sectorId) => {
    const st = get();
    if (st.endgame?.activeProtocols?.includes('proto_pure_barter')) {
      set({
        lootPopups: [
          ...st.lootPopups.slice(-4),
          { id: uid('pop'), text: 'PURE BARTER PROTOCOL ACTIVE: Cash market purchases are disabled!', color: '#f45b69', createdAt: Date.now() },
        ],
      });
      return;
    }
    const item = ITEMS[itemId];
    if (!item || qty <= 0) return;
    const unitCost =
      sectorId != null
        ? getSectorPriceQuote(sectorId, itemId, st.economy.activeEventId).buyPrice
        : Math.round(item.sellValue * 3.5);
    const cost = unitCost * qty;
    if (st.credits < cost) return;
    sfxEngine.playClick();
    set({
      credits: st.credits - cost,
      inventory: { ...st.inventory, [itemId]: (st.inventory[itemId] ?? 0) + qty },
      lootPopups: [
        ...st.lootPopups.slice(-5),
        { id: uid('pop'), text: `Purchased ${qty}× ${item.name}`, color: '#38bdf8', createdAt: Date.now() },
      ],
    });
    if (st.guidedOnboarding.active && !st.guidedOnboarding.marketDone) {
      get().completeGuidedStep('market');
    }
  },

  executeBarterTrade: (tradeId) => {
    const st = get();
    const outpost = BARTER_OUTPOSTS.find((o) => o.trades.some((t) => t.id === tradeId));
    const trade = outpost?.trades.find((t) => t.id === tradeId);
    if (!outpost || !trade) return false;

    const standingXp = st.economy.outpostStanding[outpost.id] ?? 0;
    const { rank } = getOutpostRank(standingXp);
    if (rank < trade.minRank) return false;
    if (trade.receiveBlueprintId && st.discoveredBlueprints.includes(trade.receiveBlueprintId)) {
      // Allow repeating item reward if desired, or prevent duplicate BP waste
    }

    const reqCosts = getDiscountedBarterCost(trade.give, rank);
    for (const c of reqCosts) {
      if ((st.inventory[c.itemId] ?? 0) < c.qty) return false;
    }

    const nextInv = { ...st.inventory };
    for (const c of reqCosts) {
      nextInv[c.itemId] = Math.max(0, (nextInv[c.itemId] ?? 0) - c.qty);
    }
    for (const r of trade.receiveItems) {
      nextInv[r.itemId] = (nextInv[r.itemId] ?? 0) + r.qty;
    }
    const nextBps =
      trade.receiveBlueprintId && !st.discoveredBlueprints.includes(trade.receiveBlueprintId)
        ? [...st.discoveredBlueprints, trade.receiveBlueprintId]
        : st.discoveredBlueprints;

    sfxEngine.playUpgrade();
    set({
      credits: st.credits + (trade.receiveCredits ?? 0),
      inventory: nextInv,
      discoveredBlueprints: nextBps,
      economy: {
        ...st.economy,
        outpostStanding: {
          ...st.economy.outpostStanding,
          [outpost.id]: standingXp + trade.standingGain,
        },
        totalBarterTrades: st.economy.totalBarterTrades + 1,
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `BARTER COMPLETE: ${trade.title} (+${trade.standingGain} Standing)`,
          color: outpost.accent,
          createdAt: Date.now(),
        },
      ],
    });
    if (st.guidedOnboarding.active && !st.guidedOnboarding.marketDone) {
      get().completeGuidedStep('market');
    }
    get().saveGame();
    return true;
  },

  fulfillSupplyContract: (contractId) => {
    const st = get();
    const con = BULK_SUPPLY_CONTRACTS.find((c) => c.id === contractId);
    if (!con) return false;
    for (const req of con.deliver) {
      if ((st.inventory[req.itemId] ?? 0) < req.qty) return false;
    }
    const nextInv = { ...st.inventory };
    for (const req of con.deliver) {
      nextInv[req.itemId] = Math.max(0, (nextInv[req.itemId] ?? 0) - req.qty);
    }
    for (const rw of con.rewardItems) {
      nextInv[rw.itemId] = (nextInv[rw.itemId] ?? 0) + rw.qty;
    }

    const prevStanding = st.economy.outpostStanding[con.outpostId] ?? 0;
    const prevCount = st.economy.completedContracts[con.id] ?? 0;

    sfxEngine.playUpgrade();
    set({
      credits: st.credits + con.rewardCredits,
      inventory: nextInv,
      stats: { ...st.stats, totalCreditsEarned: st.stats.totalCreditsEarned + con.rewardCredits },
      economy: {
        ...st.economy,
        outpostStanding: {
          ...st.economy.outpostStanding,
          [con.outpostId]: prevStanding + con.rewardStanding,
        },
        completedContracts: {
          ...st.economy.completedContracts,
          [con.id]: prevCount + 1,
        },
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `SUPPLY CONTRACT DELIVERED: +${con.rewardCredits.toLocaleString()} CR & +${con.rewardStanding} Standing!`,
          color: '#34d399',
          createdAt: Date.now(),
        },
      ],
    });
    if (st.guidedOnboarding.active && !st.guidedOnboarding.marketDone) {
      get().completeGuidedStep('market');
    }
    get().saveGame();
    return true;
  },

  launchTradeConvoy: (slotIndex, cfg) => {
    const st = get();
    const totalRanks = Object.values(st.economy.outpostStanding).reduce(
      (acc, xp) => acc + getOutpostRank(xp).rank,
      0
    );
    const maxSlots = getMaxConvoySlots(totalRanks, st.highestSectorBossCleared, st.unlockedHulls.length);
    if (slotIndex < 0 || slotIndex >= maxSlots) return false;
    if (!st.unlockedHulls.includes(cfg.hullTier)) return false;

    const allowedItems = getUnlockedConvoyCommodities(st.highestSectorBossCleared);
    if (!allowedItems.some((m) => m.itemId === cfg.itemId)) return false;

    const maxSector = Math.min(25, st.highestSectorBossCleared + 1);
    const fromS = Math.max(1, Math.min(maxSector, cfg.fromSectorId));
    const toS = Math.max(1, Math.min(maxSector, cfg.toSectorId));

    const calc = computeConvoyEconomics({
      hullTier: cfg.hullTier,
      fromSectorId: fromS,
      toSectorId: toS,
      itemId: cfg.itemId,
      escorted: cfg.escorted,
      activeEventId: st.economy.activeEventId,
      brokerageLevel: st.skills.trade_brokerage?.level ?? 1,
      logisticsLevel: st.skills.cargo_logistics?.level ?? 1,
    });

    const filtered = st.economy.convoys.filter((c) => c.slotIndex !== slotIndex);
    const nextConvoy = {
      slotIndex,
      hullTier: cfg.hullTier,
      fromSectorId: fromS,
      toSectorId: toS,
      itemId: cfg.itemId,
      escorted: cfg.escorted,
      progress: 0,
      durationSec: calc.durationSec,
      runsCompleted: 0,
      totalCreditsEarned: 0,
    };

    sfxEngine.playDrydockLock();
    set({
      economy: {
        ...st.economy,
        convoys: [...filtered, nextConvoy].sort((a, b) => a.slotIndex - b.slotIndex),
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `CONVOY #${slotIndex + 1} LAUNCHED: S${String(fromS).padStart(2, '0')} ↔ S${String(toS).padStart(2, '0')} (Haul +${calc.cargoHaulCredits.toLocaleString()} CR / ${calc.durationSec}s)`,
          color: '#f6c445',
          createdAt: Date.now(),
        },
      ],
    });
    get().saveGame();
    return true;
  },

  recallTradeConvoy: (slotIndex) => {
    const st = get();
    sfxEngine.playClick();
    set({
      economy: {
        ...st.economy,
        convoys: st.economy.convoys.filter((c) => c.slotIndex !== slotIndex),
      },
    });
    get().saveGame();
  },

  claimStageDriftBonus: (skillId) => {
    const st = get();
    const sk = SKILL_MAP[skillId];
    const activeAct =
      st.activeSkillTask?.skillId === skillId
        ? sk?.actions.find((a) => a.id === st.activeSkillTask?.actionId)
        : sk?.actions[0];
    const shipStats = st.getShipComputedStats();
    const qty = Math.max(1, (activeAct?.outputQty ?? 1) * 2);
    const itemId = activeAct?.outputItemId;
    const itemVal = itemId ? (ITEMS[itemId]?.sellValue ?? 3) : 3;
    const credits = Math.max(
      5,
      Math.round(((activeAct?.creditsReward ?? 0) * 1.1 + itemVal * 0.85) * shipStats.lootBonusMult)
    );
    const inv = { ...st.inventory };
    if (itemId) inv[itemId] = (inv[itemId] ?? 0) + qty;
    const label = itemId ? `+${qty} ${ITEMS[itemId]?.name ?? itemId} & +${credits} CR` : `+${credits} CR`;

    sfxEngine.playRareDrop();
    set({
      credits: st.credits + credits,
      inventory: inv,
      resonanceCharge: Math.min(100, st.resonanceCharge + 20),
      stats: { ...st.stats, totalCreditsEarned: st.stats.totalCreditsEarned + credits },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `DRIFT ANOMALY HARVESTED: ${label} (+20% Pulse)!`,
          color: '#f6c445',
          createdAt: Date.now(),
        },
      ],
    });
    return { credits, itemId, qty, label };
  },

  claimMission: (missionId) => {
    const st = get();
    if (st.claimedMissions.includes(missionId)) return;
    const m = MISSIONS.find((x) => x.id === missionId);
    if (!m || !isMissionCompleted(m, st)) return;
    sfxEngine.playUpgrade();
    const nextInv = { ...st.inventory };
    if (m.rewardItems) {
      for (const r of m.rewardItems) {
        nextInv[r.itemId] = (nextInv[r.itemId] ?? 0) + r.qty;
      }
    }
    set({
      credits: st.credits + m.rewardCredits,
      inventory: nextInv,
      claimedMissions: [...st.claimedMissions, missionId],
      stats: { ...st.stats, totalCreditsEarned: st.stats.totalCreditsEarned + m.rewardCredits },
      lootPopups: [
        ...st.lootPopups.slice(-5),
        { id: uid('pop'), text: `Mission Claimed: +${m.rewardCredits.toLocaleString()} CR`, color: '#4ade80', createdAt: Date.now() },
      ],
    });
    if (st.guidedOnboarding.active && !st.guidedOnboarding.missionsDone) {
      get().completeGuidedStep('missions');
    }
    get().saveGame();
  },

  claimAchievement: (achievementId) => {
    const st = get();
    if (!st.unlockedAchievements.includes(achievementId) || st.claimedAchievements.includes(achievementId)) return false;
    const ach = ACHIEVEMENTS.find((x) => x.id === achievementId);
    if (!ach) return false;
    sfxEngine.playUpgrade();
    set({
      credits: st.credits + ach.rewardCredits,
      claimedAchievements: [...st.claimedAchievements, achievementId],
      stats: { ...st.stats, totalCreditsEarned: st.stats.totalCreditsEarned + ach.rewardCredits },
      lootPopups: [
        ...st.lootPopups.slice(-5),
        { id: uid('pop'), text: `Commendation Claimed: +${ach.rewardCredits.toLocaleString()} CR`, color: '#f6c445', createdAt: Date.now() },
      ],
    });
    get().saveGame();
    return true;
  },

  claimAllAchievements: () => {
    const st = get();
    const unclaimed = ACHIEVEMENTS.filter(
      (a) => st.unlockedAchievements.includes(a.id) && !st.claimedAchievements.includes(a.id)
    );
    if (unclaimed.length === 0) return 0;
    const totalCr = unclaimed.reduce((acc, a) => acc + a.rewardCredits, 0);
    sfxEngine.playUpgrade();
    set({
      credits: st.credits + totalCr,
      claimedAchievements: [...st.claimedAchievements, ...unclaimed.map((a) => a.id)],
      stats: { ...st.stats, totalCreditsEarned: st.stats.totalCreditsEarned + totalCr },
      lootPopups: [
        ...st.lootPopups.slice(-5),
        { id: uid('pop'), text: `${unclaimed.length} Commendations Claimed: +${totalCr.toLocaleString()} CR`, color: '#f6c445', createdAt: Date.now() },
      ],
    });
    get().saveGame();
    return totalCr;
  },

  claimDailyReward: () => {
    const st = get();
    const today = new Date().toISOString().slice(0, 10);
    if (st.lastDailyClaimDate === today) return;
    const dayIndex = st.dailyStreak % DAILY_REWARDS.length;
    const reward = DAILY_REWARDS[dayIndex];
    sfxEngine.playUpgrade();
    set({
      credits: st.credits + reward.credits,
      inventory: {
        ...st.inventory,
        [reward.itemId]: (st.inventory[reward.itemId] ?? 0) + reward.qty,
      },
      dailyStreak: st.dailyStreak + 1,
      lastDailyClaimDate: today,
      stats: { ...st.stats, totalCreditsEarned: st.stats.totalCreditsEarned + reward.credits },
      lootPopups: [
        ...st.lootPopups.slice(-5),
        { id: uid('pop'), text: `Daily Supply Claimed: +${reward.credits.toLocaleString()} CR!`, color: '#fbbf24', createdAt: Date.now() },
      ],
    });
    get().saveGame();
  },

  scanAnomaly: (anomalyId: string) => {
    const st = get();
    const anom = st.sectorAnomalies.find((a) => a.id === anomalyId);
    if (!anom) return false;
    const maxUnlocked = Math.min(25, st.highestSectorBossCleared + 1);
    if (anom.sectorId > maxUnlocked) return false;

    const shipStats = st.getShipComputedStats();
    const anomFx = computeDisciplineEffects(st.skills);
    const gainedCr = Math.round(anom.rewardCredits * shipStats.lootBonusMult * anomFx.anomalyRewardMult);
    const gainedXp = Math.round(anom.rewardXp * shipStats.xpMult * anomFx.anomalyRewardMult);
    const itemDef = ITEMS[anom.rewardItemId];

    // Award Cartography XP (or Mining XP if Cartography not unlocked yet)
    const xpTargetId = st.isSkillUnlocked('star_cartography') ? 'star_cartography' : 'asteroid_mining';
    const prevSp = st.skills[xpTargetId];
    const nextXp = (prevSp?.xp ?? 0) + gainedXp;
    const nextLvl = levelFromXp(nextXp);

    sfxEngine.playRareDrop();
    set({
      selectedSectorId: anom.sectorId,
      credits: st.credits + gainedCr,
      inventory: {
        ...st.inventory,
        [anom.rewardItemId]: (st.inventory[anom.rewardItemId] ?? 0) + anom.rewardItemQty,
      },
      skills: {
        ...st.skills,
        [xpTargetId]: { ...prevSp, xp: nextXp, level: nextLvl },
      },
      sectorAnomalies: st.sectorAnomalies.filter((a) => a.id !== anomalyId),
      nextAnomalyAt: Date.now() + 38000 + Math.floor(Math.random() * 24000),
      stats: {
        ...st.stats,
        totalCreditsEarned: st.stats.totalCreditsEarned + gainedCr,
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `ANOMALY SCANNED: +${gainedCr} CR & +${anom.rewardItemQty} ${itemDef?.name ?? anom.rewardItemId}!`,
          color: anom.color,
          createdAt: Date.now(),
        },
      ],
    });
    return true;
  },

  tick: (dtSec, nowMs) => {
    const st = get();
    if (st.catchUp) return; // bulk re-simulation owns the world until it finishes
    liveTickCount += 1;
    const prevKills = st.stats.totalEnemiesDefeated;
    const prevActions = st.stats.totalActionsCompleted;
    const prevEnemyId = st.activeCombat?.enemyId ?? null;
    const prevEnemyKills = prevEnemyId ? st.enemyKillCounts[prevEnemyId] ?? 0 : 0;
    const patch = simulateStep(st, dtSec, nowMs, {
      silent: false,
      checkAchievements: liveTickCount % ACHIEVEMENT_CHECK_EVERY_TICKS === 0,
    });
    if (patch) {
      set(patch);
      const after = get();

      // Record live Ace Rival Duel victory & raise celebratory Rival Radio Debrief Banner!
      if (prevEnemyId && (after.enemyKillCounts[prevEnemyId] ?? 0) > prevEnemyKills) {
        const defeated = ENEMY_MAP[prevEnemyId];
        if (defeated?.isRival && defeated.rivalId && defeated.rivalTier) {
          const rivalMeta = ACE_RIVAL_COMMANDERS.find((r) => r.id === defeated.rivalId);
          const prevTier = after.story.defeatedRivalTiers[defeated.rivalId] ?? 0;
          if (defeated.rivalTier > prevTier) {
            sfxEngine.playRareDrop();
            set({
              story: {
                ...after.story,
                defeatedRivalTiers: {
                  ...after.story.defeatedRivalTiers,
                  [defeated.rivalId]: defeated.rivalTier,
                },
              },
              rivalVictoryBanner: {
                speaker: defeated.rivalSpeaker ?? 'kestrel',
                name: rivalMeta?.name ?? defeated.name,
                shipName: defeated.rivalShipName ?? 'Rival Vessel',
                tier: defeated.rivalTier,
                debrief: defeated.rivalDebrief ?? 'Clean engagement, Captain.',
                credits: defeated.creditsReward,
                accent: rivalMeta?.accent ?? '#f6c445',
              },
            });
            get().saveGame();
          }
        }
      }
      if (after.guidedOnboarding.active) {
        if (!after.guidedOnboarding.miningDone && after.activeSkillTask?.skillId === 'asteroid_mining' && after.stats.totalActionsCompleted > prevActions) {
          after.completeGuidedStep('mining');
        }
        if (!after.guidedOnboarding.refiningDone && after.activeSkillTask?.skillId === 'ore_refining' && after.stats.totalActionsCompleted > prevActions) {
          after.completeGuidedStep('refining');
        }
        if (!after.guidedOnboarding.combatDone && after.stats.totalEnemiesDefeated > prevKills) {
          after.completeGuidedStep('combat');
        }
      }
      // Auto-trigger next 5-Act story transmission upon clearing milestone sector bosses
      if (!after.story.activeStoryId) {
        const nextChapter = STORY_CHAPTERS.find(
          (ch) =>
            ch.triggerSectorCleared > 0 &&
            after.highestSectorBossCleared >= ch.triggerSectorCleared &&
            !after.story.seenStoryIds.includes(ch.id)
        );
        if (nextChapter) {
          sfxEngine.playRadioStatic();
          set((s) => ({ story: { ...s.story, activeStoryId: nextChapter.id } }));
        }
      }
    }
  },

  runCatchUp: (seconds, reason) => {
    const st = get();
    const cap = offlineCapSec(st.researchNodes, st.ship.hullTier);
    const capped = Math.min(seconds, cap);
    runChunkedCatchUp({ get, set }, capped, reason, seconds > cap ? cap : undefined);
  },

  setActiveRecipe: (recipe) => {
    const task = get().activeSkillTask;
    if (!task) return;
    sfxEngine.playClick();
    set({ activeSkillTask: { ...task, recipe } });
  },

  spendMasteryPool: (skillId, actionId) => {
    const st = get();
    const skill = SKILL_MAP[skillId];
    const action = skill?.actions.find((a) => a.id === actionId);
    const sp = st.skills[skillId];
    if (!skill || !action || !sp) return false;
    const cur = sp.actionMastery[actionId] ?? 0;
    const cost = poolCostForNextLevel(cur, action);
    if (cost === null || sp.masteryPoolXp < cost) return false;
    sfxEngine.playUpgrade();
    set({
      skills: {
        ...st.skills,
        [skillId]: {
          ...sp,
          masteryPoolXp: sp.masteryPoolXp - cost,
          actionMastery: { ...sp.actionMastery, [actionId]: cur + cost },
        },
      },
    });
    return true;
  },

  buyResearch: (nodeId) => {
    const st = get();
    const node = RESEARCH_MAP[nodeId];
    if (!node) return false;
    const rank = st.researchNodes[nodeId] ?? 0;
    if (rank >= node.maxRank) return false;
    if (node.requires && (st.researchNodes[node.requires] ?? 0) < 1) return false;
    const cost = researchCost(node, rank);
    if (st.researchPoints < cost) return false;
    sfxEngine.playUpgrade();
    set({
      researchPoints: st.researchPoints - cost,
      researchNodes: { ...st.researchNodes, [nodeId]: rank + 1 },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `RESEARCH COMPLETE: ${node.name} (Rank ${rank + 1}/${node.maxRank})`, color: node.accent, createdAt: Date.now() },
      ],
    });
    return true;
  },

  setLogisticsRoute: (slot, itemId, reserve) => {
    const st = get();
    if (slot < 0 || slot >= st.getLogisticsSlots()) return;
    sfxEngine.playClick();
    const safeReserve = Math.max(0, Math.floor(Number.isFinite(reserve) ? reserve : 0));
    const existing = st.logisticsRoutes.find((r) => r.slot === slot);
    const route: LogisticsRoute = existing
      ? { ...existing, itemId, reserve: safeReserve, progress: itemId === existing.itemId ? existing.progress : 0 }
      : { slot, itemId, reserve: safeReserve, progress: 0, soldTotal: 0, creditsTotal: 0 };
    set({ logisticsRoutes: [...st.logisticsRoutes.filter((r) => r.slot !== slot), route].sort((a, b) => a.slot - b.slot) });
  },

  getLogisticsSlots: () => getLogisticsSlotCount(get()),

  dismissLevelUp: () => set({ levelUpEvent: null }),

  completeGuidedStep: (step) => {
    const st = get();
    const go = st.guidedOnboarding;
    if (!go.active) return;
    const flagMap: Record<GuidedOnboardingStepId, keyof GuidedOnboardingState> = {
      mining: 'miningDone',
      refining: 'refiningDone',
      equip: 'equipDone',
      forge: 'forgeDone',
      combat: 'combatDone',
      market: 'marketDone',
      starmap: 'starmapDone',
      missions: 'missionsDone',
    };
    const flagKey = flagMap[step];
    if (go[flagKey]) return;

    const prevRewarded = go.rewardedSteps ?? [];
    const alreadyRewarded = prevRewarded.includes(step);
    const nextGo: GuidedOnboardingState = {
      ...go,
      [flagKey]: true,
      rewardedSteps: alreadyRewarded ? prevRewarded : [...prevRewarded, step],
    };
    const allDone =
      nextGo.miningDone &&
      nextGo.refiningDone &&
      nextGo.equipDone &&
      nextGo.forgeDone &&
      nextGo.combatDone &&
      nextGo.marketDone &&
      nextGo.starmapDone &&
      nextGo.missionsDone;

    const rewardMap: Record<GuidedOnboardingStepId, { cr: number; itemId?: string; qty?: number; label: string }> = {
      mining: { cr: 30, itemId: 'ferrite_ore', qty: 8, label: 'STAGE 1/8 COMPLETE: Extraction Laser Online!' },
      refining: { cr: 40, itemId: 'ferrite_plate', qty: 4, label: 'STAGE 2/8 COMPLETE: Foundry Production Chain Online!' },
      equip: { cr: 45, itemId: 'ferrite_plate', qty: 4, label: 'STAGE 3/8 COMPLETE: 3D Hardpoint Mounted!' },
      forge: { cr: 50, itemId: 'nav_data_core', qty: 1, label: 'STAGE 4/8 COMPLETE: Blueprint Forge & Tuning Mastered!' },
      combat: { cr: 55, itemId: 'patch_gel', qty: 8, label: 'STAGE 5/8 COMPLETE: First Hostile Neutralized!' },
      market: { cr: 60, itemId: 'bio_algae', qty: 10, label: 'STAGE 6/8 COMPLETE: Cargo & Exchange Ready!' },
      starmap: { cr: 65, itemId: 'cryo_crystal', qty: 4, label: 'STAGE 7/8 COMPLETE: Galactic Star-Map Calibrated!' },
      missions: { cr: 75, itemId: 'titanium_alloy', qty: 2, label: 'ACADEMY GRADUATED! Starwright Command Certified!' },
    };
    const rw = rewardMap[step];
    const grantedCr = alreadyRewarded ? 0 : rw.cr;
    const inv = { ...st.inventory };
    if (!alreadyRewarded && rw.itemId && rw.qty) {
      inv[rw.itemId] = (inv[rw.itemId] ?? 0) + rw.qty;
    }

    sfxEngine.playUpgrade();
    set({
      guidedOnboarding: nextGo,
      credits: st.credits + grantedCr,
      inventory: inv,
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: alreadyRewarded
            ? `${rw.label} (Replay Review)`
            : allDone
            ? `STARWRIGHT ACADEMY COMPLETE (8/8)! +${grantedCr} CR — Full Command Unlocked!`
            : `${rw.label} (+${grantedCr} CR)`,
          color: '#34d399',
          createdAt: Date.now(),
        },
      ],
    });
    get().saveGame();
  },

  dismissGuidedOnboarding: () => {
    const st = get();
    set({ guidedOnboarding: { ...st.guidedOnboarding, active: false, spotlightMinimized: false } });
    get().saveGame();
  },

  toggleOnboardingSpotlight: () => {
    const st = get();
    sfxEngine.playClick();
    set({
      guidedOnboarding: {
        ...st.guidedOnboarding,
        spotlightMinimized: !st.guidedOnboarding.spotlightMinimized,
      },
    });
  },

  replayGuidedOnboarding: () => {
    const st = get();
    const go = st.guidedOnboarding;
    // Preserve all previously rewarded steps (and migrate already-done flags from legacy saves)
    const legacyDone: GuidedOnboardingStepId[] = [];
    if (go.miningDone) legacyDone.push('mining');
    if (go.refiningDone) legacyDone.push('refining');
    if (go.equipDone) legacyDone.push('equip');
    if (go.forgeDone) legacyDone.push('forge');
    if (go.combatDone) legacyDone.push('combat');
    if (go.marketDone) legacyDone.push('market');
    if (go.starmapDone) legacyDone.push('starmap');
    if (go.missionsDone) legacyDone.push('missions');
    const rewardedSteps = Array.from(new Set([...(go.rewardedSteps ?? []), ...legacyDone]));

    sfxEngine.playClick();
    set({
      activeView: 'skill',
      selectedSkillId: 'asteroid_mining',
      guidedOnboarding: {
        active: true,
        storyOpeningDone: true,
        miningDone: false,
        refiningDone: false,
        equipDone: false,
        forgeDone: false,
        combatDone: false,
        marketDone: false,
        starmapDone: false,
        missionsDone: false,
        spotlightMinimized: false,
        rewardedSteps,
      },
    });
    get().saveGame();
  },

  openStoryChapter: (chapterId) => {
    if (!STORY_CHAPTER_MAP[chapterId]) return;
    sfxEngine.playRadioStatic();
    set((s) => ({ story: { ...s.story, activeStoryId: chapterId } }));
  },

  completeStoryChapter: (chapterId, choice) => {
    const st = get();
    const seen = st.story.seenStoryIds.includes(chapterId)
      ? st.story.seenStoryIds
      : [...st.story.seenStoryIds, chapterId];
    let bonusCr = 0;
    let nextChoice = st.story.stasisChoice;
    const popups = [...st.lootPopups];
    if (choice && !st.story.stasisChoice) {
      nextChoice = choice;
      bonusCr = 4500;
      popups.push({
        id: uid('pop'),
        text:
          choice === 'colony_recovery'
            ? 'EXECUTIVE ORDER: COLONY ARKS PRESERVED (+20% XP & LOOT, +4,500 CR)'
            : 'EXECUTIVE ORDER: ARMADA OVERCLOCKED (+20% ATK & SHIELD, +4,500 CR)',
        color: choice === 'colony_recovery' ? '#34d399' : '#f45b69',
        createdAt: Date.now(),
      });
    }
    const nextGuided =
      chapterId === 'act1_opening'
        ? { ...st.guidedOnboarding, storyOpeningDone: true }
        : st.guidedOnboarding;

    sfxEngine.playClick();
    set({
      credits: st.credits + bonusCr,
      guidedOnboarding: nextGuided,
      story: {
        ...st.story,
        seenStoryIds: seen,
        activeStoryId: null,
        stasisChoice: nextChoice,
      },
      lootPopups: popups.slice(-5),
    });
    get().saveGame();
  },

  claimFactionStep: (stepId) => {
    const st = get();
    if (st.story.claimedFactionSteps.includes(stepId)) return false;
    const step = FACTION_STORYLINES.flatMap((f) => f.steps).find((x) => x.id === stepId);
    if (!step) return false;
    const cur =
      step.reqType === 'actions'
        ? st.stats.totalActionsCompleted
        : step.reqType === 'kills'
        ? st.stats.totalEnemiesDefeated
        : step.reqType === 'boss_clear'
        ? st.highestSectorBossCleared
        : step.reqType === 'hull_tier'
        ? st.ship.hullTier
        : st.getTotalSkillLevel();
    if (cur < step.reqValue) return false;

    const nextInv = { ...st.inventory };
    for (const r of step.rewardItems) {
      nextInv[r.itemId] = (nextInv[r.itemId] ?? 0) + r.qty;
    }
    const nextBps =
      step.rewardBlueprintId && !st.discoveredBlueprints.includes(step.rewardBlueprintId)
        ? [...st.discoveredBlueprints, step.rewardBlueprintId]
        : st.discoveredBlueprints;

    sfxEngine.playRareDrop();
    set({
      credits: st.credits + step.rewardCredits,
      inventory: nextInv,
      discoveredBlueprints: nextBps,
      story: {
        ...st.story,
        claimedFactionSteps: [...st.story.claimedFactionSteps, stepId],
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `FACTION CONTRACT COMPLETE: ${step.title} (+${step.rewardCredits.toLocaleString()} CR)`,
          color: '#34d399',
          createdAt: Date.now(),
        },
      ],
    });
    get().saveGame();
    return true;
  },

  decodeBlackBox: (boxId) => {
    const st = get();
    if (st.story.decodedBlackBoxes.includes(boxId)) return false;
    const box = BLACK_BOX_INVESTIGATIONS.find((b) => b.id === boxId);
    if (!box) return false;
    if (st.highestSectorBossCleared < box.unlockSectorCleared) return false;
    for (const c of box.decodeCost) {
      if ((st.inventory[c.itemId] ?? 0) < c.qty) return false;
    }
    const nextInv = { ...st.inventory };
    for (const c of box.decodeCost) {
      nextInv[c.itemId] = Math.max(0, (nextInv[c.itemId] ?? 0) - c.qty);
    }
    for (const r of box.rewardItems) {
      nextInv[r.itemId] = (nextInv[r.itemId] ?? 0) + r.qty;
    }
    const nextBps =
      box.rewardBlueprintId && !st.discoveredBlueprints.includes(box.rewardBlueprintId)
        ? [...st.discoveredBlueprints, box.rewardBlueprintId]
        : st.discoveredBlueprints;

    sfxEngine.playRadioStatic();
    sfxEngine.playRareDrop();
    set({
      credits: st.credits + box.rewardCredits,
      inventory: nextInv,
      discoveredBlueprints: nextBps,
      story: {
        ...st.story,
        decodedBlackBoxes: [...st.story.decodedBlackBoxes, boxId],
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `BLACK-BOX DECODED: ${box.code} (+${box.rewardCredits.toLocaleString()} CR)`,
          color: box.accent,
          createdAt: Date.now(),
        },
      ],
    });
    get().saveGame();
    return true;
  },

  engageAceRival: (rivalId) => {
    const st = get();
    const rival = ACE_RIVAL_COMMANDERS.find((r) => r.id === rivalId);
    if (!rival) return { ok: false };
    const defeatedTier = st.story.defeatedRivalTiers[rivalId] ?? 0;
    const nextTier = rival.tiers.find((t) => t.tier === defeatedTier + 1);
    if (!nextTier) return { ok: false };
    if (st.highestSectorBossCleared + 1 < nextTier.sectorReq) {
      return { ok: false };
    }
    const enemyId = getRivalEnemyId(rivalId, nextTier.tier);
    const enemy = ENEMY_MAP[enemyId];
    if (!enemy) return { ok: false };

    sfxEngine.playRadioStatic();
    const stats = st.getShipComputedStats();
    const hp = st.ship.currentHp <= 0 ? stats.maxHp : Math.min(stats.maxHp, st.ship.currentHp);
    const shield = Math.min(stats.maxShield, Math.max(st.ship.currentShield, Math.round(stats.maxShield * 0.75)));

    set({
      activeSkillTask: null,
      activeView: 'combat',
      selectedSectorId: enemy.sectorId,
      rivalVictoryBanner: null,
      ship: { ...st.ship, currentHp: hp, currentShield: shield },
      activeCombat: {
        enemyId: enemy.id,
        enemyHp: enemy.maxHp,
        enemyMaxHp: enemy.maxHp,
        enemyShield: enemy.maxShield,
        enemyMaxShield: enemy.maxShield,
        enemyPhaseIndex: 0,
        playerAttackElapsed: 0,
        playerAttackInterval: stats.attackInterval,
        enemyAttackElapsed: 0,
        enemyAttackInterval: enemy.attackInterval,
        playerPulseUntil: 0,
        enemyPulseUntil: 0,
        respawnTimer: 0,
        respawnDuration: 2.5,
        paused: false,
        bossChargeIn: 7.5,
        bossCharging: false,
        bossChargeElapsed: 0,
        parried: false,
        enemyStunUntil: 0,
        sessionKills: 0,
        sessionCredits: 0,
        sessionItems: {},
        combatLog: [
          {
            id: uid('clog'),
            text: `ACE RIVAL INTERCEPT: ${rival.name} (${rival.shipName}) — "${nextTier.taunt}"`,
            color: rival.accent,
            time: new Date().toLocaleTimeString(),
          },
        ],
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `LIVE RIVAL DUEL ENGAGED: ${rival.name} (${rival.shipName})!`,
          color: rival.accent,
          createdAt: Date.now(),
        },
      ],
    });
    return { ok: true, tier: nextTier.tier };
  },

  advanceStoryOpStage: (opId) => {
    const st = get();
    const op = MULTI_STAGE_STORY_OPS.find((o) => o.id === opId);
    if (!op) return { ok: false };
    if (st.highestSectorBossCleared < op.unlockSectorCleared) return { ok: false };
    const completed = st.story.completedStoryOpStages ?? [];
    const nextStage = op.stages.find((s) => !completed.includes(s.id));
    if (!nextStage) return { ok: false };

    const prog = getStoryOpStageProgress(nextStage, {
      totalActions: st.stats.totalActionsCompleted,
      totalKills: st.stats.totalEnemiesDefeated,
      highestSectorBossCleared: st.highestSectorBossCleared,
      hullTier: st.ship.hullTier,
      totalSkillLevel: st.getTotalSkillLevel(),
      inventory: st.inventory,
    });
    if (!prog.ready) return { ok: false };

    const nextInv = { ...st.inventory };
    if (nextStage.reqType === 'deliver_item' && nextStage.deliverItemId) {
      nextInv[nextStage.deliverItemId] = Math.max(0, (nextInv[nextStage.deliverItemId] ?? 0) - nextStage.reqValue);
    }
    for (const r of nextStage.rewardItems) {
      nextInv[r.itemId] = (nextInv[r.itemId] ?? 0) + r.qty;
    }
    const nextBps =
      nextStage.rewardBlueprintId && !st.discoveredBlueprints.includes(nextStage.rewardBlueprintId)
        ? [...st.discoveredBlueprints, nextStage.rewardBlueprintId]
        : st.discoveredBlueprints;

    sfxEngine.playUpgrade();
    set({
      credits: st.credits + nextStage.rewardCredits,
      inventory: nextInv,
      discoveredBlueprints: nextBps,
      story: {
        ...st.story,
        completedStoryOpStages: [...completed, nextStage.id],
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `${op.code} [${nextStage.phaseLabel}] COMPLETE! +${nextStage.rewardCredits.toLocaleString()} CR`,
          color: op.accent,
          createdAt: Date.now(),
        },
      ],
    });
    if (st.guidedOnboarding.active && !st.guidedOnboarding.missionsDone) {
      get().completeGuidedStep('missions');
    }
    get().saveGame();
    return { ok: true, debriefQuote: nextStage.debriefQuote };
  },

  dismissRivalVictoryBanner: () => set({ rivalVictoryBanner: null }),

  setShowTelemetryModal: (v) => {
    sfxEngine.playClick();
    set({ showTelemetryModal: v });
  },

  setBossTargetSubsystem: (sub) => {
    const c = get().activeCombat;
    if (!c) return;
    sfxEngine.playClick();
    set({ activeCombat: { ...c, targetSubsystem: sub } });
  },

  startBossGauntlet: (gauntletId) => {
    const st = get();
    const g = BOSS_GAUNTLET_MAP[gauntletId];
    if (!g || st.highestSectorBossCleared < g.minSectorCleared) return false;
    if ((st.gauntletCooldowns[g.id] ?? 0) > Date.now()) return false;
    const firstBoss = ENEMY_MAP[g.bossIds[0]];
    if (!firstBoss) return false;

    sfxEngine.playRadioStatic();
    const stats = st.getShipComputedStats();
    set({
      activeSkillTask: null,
      activeView: 'combat',
      selectedSectorId: firstBoss.sectorId,
      bossGauntlet: {
        gauntletId: g.id,
        waveIndex: 0,
        bossIds: [...g.bossIds],
        startedAt: Date.now(),
      },
      ship: { ...st.ship, currentHp: stats.maxHp, currentShield: stats.maxShield },
      activeCombat: {
        enemyId: firstBoss.id,
        paused: false,
        enemyHp: firstBoss.maxHp,
        enemyMaxHp: firstBoss.maxHp,
        enemyShield: firstBoss.maxShield,
        enemyMaxShield: firstBoss.maxShield,
        enemyPhaseIndex: 0,
        respawnTimer: 0,
        respawnDuration: 2.2,
        sessionKills: 0,
        sessionCredits: 0,
        sessionItems: {},
        playerAttackElapsed: 0,
        playerAttackInterval: stats.attackInterval,
        playerPulseUntil: 0,
        enemyAttackElapsed: 0,
        enemyAttackInterval: firstBoss.attackInterval,
        enemyPulseUntil: 0,
        targetSubsystem: 'shield_core',
        subsystems: createInitialBossSubsystems(firstBoss.maxHp),
        parryChain: 0,
        parryBuffUntil: 0,
        combatLog: [
          {
            id: uid('clog'),
            text: `BOSS GAUNTLET ENGAGED: ${g.name} — Wave 1/${g.bossIds.length}: ${firstBoss.name}!`,
            color: g.accent,
            time: new Date().toLocaleTimeString(),
          },
        ],
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `BOSS GAUNTLET: ${g.name} (WAVE 1/5)`, color: g.accent, createdAt: Date.now() },
      ],
    });
    return true;
  },

  setArmadaFormation: (formation) => {
    sfxEngine.playClick();
    set((s) => ({ armada: { ...s.armada, formation } }));
    get().saveGame();
  },

  assignArmadaShipRole: (hullTier, role) => {
    const st = get();
    if (!st.unlockedHulls.includes(hullTier)) return;
    const roster = { ...st.armada.roster };
    const existing = roster[hullTier] ?? {
      hullTier,
      customName: HULL_TIERS[Math.min(HULL_TIERS.length - 1, hullTier - 1)]?.name ?? `Hull T${hullTier}`,
      role: 'reserve' as ArmadaRole,
      paint: st.ship.paint,
    };

    // Exclusive single-slot roles clear previous holder cleanly
    if (role === 'wingman_left' || role === 'wingman_right' || role === 'rover_carrier') {
      for (const k of Object.keys(roster)) {
        const tierKey = Number(k);
        if (tierKey !== hullTier && roster[tierKey]?.role === role) {
          roster[tierKey] = { ...roster[tierKey], role: 'reserve' };
        }
      }
    }
    if (role === 'flagship') {
      for (const k of Object.keys(roster)) {
        const tierKey = Number(k);
        if (tierKey !== hullTier && roster[tierKey]?.role === 'flagship') {
          roster[tierKey] = { ...roster[tierKey], role: 'reserve' };
        }
      }
      roster[hullTier] = { ...existing, role: 'flagship' };
      sfxEngine.playDrydockLock();
      set({
        armada: { ...st.armada, roster },
        ship: { ...st.ship, hullTier },
      });
      get().saveGame();
      return;
    }

    if (hullTier === st.ship.hullTier) return; // Active flagship stays Flagship unless another hull takes command
    roster[hullTier] = { ...existing, role };
    sfxEngine.playDrydockLock();
    set({ armada: { ...st.armada, roster } });
    get().saveGame();
  },

  renameArmadaShip: (hullTier, name) => {
    const st = get();
    const clean = name.trim().slice(0, 28);
    if (!clean || !st.unlockedHulls.includes(hullTier)) return;
    const prev = st.armada.roster[hullTier] ?? {
      hullTier,
      customName: clean,
      role: hullTier === st.ship.hullTier ? ('flagship' as ArmadaRole) : ('reserve' as ArmadaRole),
      paint: st.ship.paint,
    };
    set({
      armada: {
        ...st.armada,
        roster: { ...st.armada.roster, [hullTier]: { ...prev, customName: clean } },
      },
      ...(hullTier === st.ship.hullTier ? { ship: { ...st.ship, name: clean } } : {}),
    });
    get().saveGame();
  },

  forgeCustomPart: (sel, customName) => {
    const st = get();
    const prev = previewSubComponentCraft(sel, customName);
    if (!prev.valid) return false;
    if (st.ship.hullTier < prev.reqHullTier && Math.max(...st.unlockedHulls, st.ship.hullTier) < prev.reqHullTier) return false;
    if (st.credits < prev.creditsCost) return false;
    for (const m of prev.materials) {
      if ((st.inventory[m.itemId] ?? 0) < m.qty) return false;
    }

    const nextInv = { ...st.inventory };
    for (const m of prev.materials) nextInv[m.itemId] = Math.max(0, (nextInv[m.itemId] ?? 0) - m.qty);
    const part: OwnedShipPart = {
      uid: uid('cpart'),
      blueprintId: `custom_${prev.family}_t${prev.visualTier}`,
      family: prev.family,
      rarity: prev.rarity,
      enhanceLevel: 0,
      obtainedAt: Date.now(),
      customName: prev.name,
      customStats: prev.stats,
      customVisualTier: prev.visualTier,
      subComponents: { ...sel },
    };

    sfxEngine.playUpgrade();
    set({
      credits: st.credits - prev.creditsCost,
      inventory: nextInv,
      ownedParts: [part, ...st.ownedParts],
      equippedParts: { ...st.equippedParts, [part.family]: part.uid },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `CUSTOM FORGED & MOUNTED: ${prev.name}!`, color: RARITY_META[prev.rarity].color, createdAt: Date.now() },
      ],
    });
    if (st.guidedOnboarding.active) {
      if (!st.guidedOnboarding.equipDone) get().completeGuidedStep('equip');
      if (!st.guidedOnboarding.forgeDone) get().completeGuidedStep('forge');
    }
    get().saveGame();
    return true;
  },

  installReactorGridCell: (cellIndex, kind) => {
    const st = get();
    if (!isReactorGridCellUnlocked(cellIndex, st.ship.hullTier)) return false;
    const mod = REACTOR_GRID_MODULE_MAP[kind];
    if (!mod) return false;
    if (st.reactorGrid.cells[cellIndex] === kind) return false;
    if (st.credits < mod.creditsCost) return false;
    for (const m of mod.materials) {
      if ((st.inventory[m.itemId] ?? 0) < m.qty) return false;
    }
    const nextInv = { ...st.inventory };
    for (const m of mod.materials) nextInv[m.itemId] = Math.max(0, (nextInv[m.itemId] ?? 0) - m.qty);
    sfxEngine.playDrydockLock();
    set({
      credits: st.credits - mod.creditsCost,
      inventory: nextInv,
      reactorGrid: { cells: { ...st.reactorGrid.cells, [cellIndex]: kind } },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `REACTOR GRID: ${mod.name} Installed (Bay #${cellIndex + 1})`, color: mod.color, createdAt: Date.now() },
      ],
    });
    get().saveGame();
    return true;
  },

  removeReactorGridCell: (cellIndex) => {
    const st = get();
    if (!st.reactorGrid.cells[cellIndex]) return;
    const nextCells = { ...st.reactorGrid.cells };
    const removedKind = nextCells[cellIndex];
    delete nextCells[cellIndex];
    const mod = REACTOR_GRID_MODULE_MAP[removedKind];
    const refundCr = mod ? Math.round(mod.creditsCost * 0.5) : 0;
    sfxEngine.playClick();
    set({
      credits: st.credits + refundCr,
      reactorGrid: { cells: nextCells },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `Decommissioned Bay #${cellIndex + 1} (+${refundCr} CR salvage)`, color: '#94a3b8', createdAt: Date.now() },
      ],
    });
    get().saveGame();
  },

  startAutoChain: (skillId, actionId, batchCount = 10) => {
    const st = get();
    const steps = buildAutoChainQueue(skillId, actionId, batchCount, st.inventory, st.skills);
    if (steps.length === 0) return false;
    const first = steps[0];
    set({
      autoChainQueue: steps,
      autopilot: { ...st.autopilot, autoAdvanceQueue: true },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `AUTO-CHAIN QUEUED (${steps.length} stages): ${first.label}`, color: '#38bdf8', createdAt: Date.now() },
      ],
    });
    get().startSkillAction(first.skillId, first.actionId);
    return true;
  },

  clearAutoChainQueue: () => {
    sfxEngine.playClick();
    set({ autoChainQueue: [] });
  },

  toggleAutopilotRule: (key) => {
    const st = get();
    if (!st.autopilot[key] && !isAutopilotRuleUnlocked(key, st.skills)) return;
    sfxEngine.playClick();
    set((s) => ({ autopilot: { ...s.autopilot, [key]: !s.autopilot[key] } }));
    get().saveGame();
  },

  claimBuildTrial: (trialId) => {
    const st = get();
    if (st.story.completedTrials.includes(trialId)) return false;
    const trial = ENGINEER_BUILD_TRIALS.find((t) => t.id === trialId);
    if (!trial) return false;
    const stats = st.getShipComputedStats();
    const res = trial.check({
      equippedCount: Object.keys(st.equippedParts).length,
      activeSynergies: st.getActiveSynergies().length,
      attackPower: stats.attackPower,
      maxShield: stats.maxShield,
      critChance: stats.critChance,
      hullTier: st.ship.hullTier,
    });
    if (!res.done) return false;

    const nextInv = { ...st.inventory };
    for (const r of trial.rewardItems) {
      nextInv[r.itemId] = (nextInv[r.itemId] ?? 0) + r.qty;
    }
    sfxEngine.playUpgrade();
    set({
      credits: st.credits + trial.rewardCredits,
      inventory: nextInv,
      story: {
        ...st.story,
        completedTrials: [...st.story.completedTrials, trialId],
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `ENGINEERING TRIAL PASSED: ${trial.title} (+${trial.rewardCredits.toLocaleString()} CR)`,
          color: trial.accent,
          createdAt: Date.now(),
        },
      ],
    });
    get().saveGame();
    return true;
  },

  // ==================== PHASE 5: PLANETARY LANDING & 3D HEX-GRID STRONGHOLD ACTIONS ====================

  selectStrongholdPlanet: (planetId) => {
    if (!STRONGHOLD_PLANET_MAP[planetId]) return;
    sfxEngine.playClick();
    set((s) => ({ stronghold: { ...s.stronghold, selectedPlanetId: planetId } }));
  },

  landOnPlanet: (planetId) => {
    const st = get();
    const planet = STRONGHOLD_PLANET_MAP[planetId];
    if (!planet) return false;
    const prevCol = st.stronghold.colonies[planetId] ?? createInitialPlanetStronghold(planetId);
    if (prevCol.landed) return false;
    if (!isPlanetUnlockedForLanding(planet, st.highestSectorBossCleared, st.skills)) return false;
    if (st.credits < planet.landingCost.credits) return false;
    for (const m of planet.landingCost.materials) {
      if ((st.inventory[m.itemId] ?? 0) < m.qty) return false;
    }

    const nextInv = { ...st.inventory };
    for (const m of planet.landingCost.materials) {
      nextInv[m.itemId] = Math.max(0, (nextInv[m.itemId] ?? 0) - m.qty);
    }
    const now = Date.now();
    sfxEngine.playUpgrade();
    set({
      credits: st.credits - planet.landingCost.credits,
      inventory: nextInv,
      stronghold: {
        ...st.stronghold,
        selectedPlanetId: planetId,
        colonies: {
          ...st.stronghold.colonies,
          [planetId]: { ...prevCol, landed: true, landedAt: now },
        },
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `ORBITAL DROP COMPLETE: ${planet.name} Stronghold Established!`,
          color: planet.accent,
          createdAt: now,
        },
      ],
    });
    get().saveGame();
    return true;
  },

  buildStrongholdStructure: (planetId, key, kind) => {
    const st = get();
    const planet = STRONGHOLD_PLANET_MAP[planetId];
    const col = st.stronghold.colonies[planetId];
    const def = STRONGHOLD_BUILDING_MAP[kind];
    if (!planet || !col || !col.landed || !def || !def.buildable) return false;
    const tile = col.tiles[key];
    if (!tile || !tile.revealed || tile.building || tile.feature === 'ancient_vault') return false;

    const cost = getStrongholdBuildingCost(planet, kind, 1, computeDisciplineEffects(st.skills).citadelCostMult);
    if (st.credits < cost.credits) return false;
    for (const m of cost.materials) {
      if ((st.inventory[m.itemId] ?? 0) < m.qty) return false;
    }

    const nextInv = { ...st.inventory };
    for (const m of cost.materials) {
      nextInv[m.itemId] = Math.max(0, (nextInv[m.itemId] ?? 0) - m.qty);
    }
    sfxEngine.playUpgrade();
    set({
      credits: st.credits - cost.credits,
      inventory: nextInv,
      stronghold: {
        ...st.stronghold,
        colonies: {
          ...st.stronghold.colonies,
          [planetId]: {
            ...col,
            tiles: {
              ...col.tiles,
              [key]: { ...tile, building: { kind, level: 1 } },
            },
          },
        },
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `BUILT: ${def.name} on ${planet.name.split(' ')[0]}!`, color: def.accent, createdAt: Date.now() },
      ],
    });
    get().saveGame();
    return true;
  },

  upgradeStrongholdStructure: (planetId, key) => {
    const st = get();
    const planet = STRONGHOLD_PLANET_MAP[planetId];
    const col = st.stronghold.colonies[planetId];
    if (!planet || !col || !col.landed) return false;
    const tile = col.tiles[key];
    if (!tile?.building) return false;
    const def = STRONGHOLD_BUILDING_MAP[tile.building.kind];
    if (!def || tile.building.level >= def.maxLevel) return false;

    const nextLvl = tile.building.level + 1;
    const cost = getStrongholdBuildingCost(planet, tile.building.kind, nextLvl, computeDisciplineEffects(st.skills).citadelCostMult);
    if (st.credits < cost.credits) return false;
    for (const m of cost.materials) {
      if ((st.inventory[m.itemId] ?? 0) < m.qty) return false;
    }

    const nextInv = { ...st.inventory };
    for (const m of cost.materials) {
      nextInv[m.itemId] = Math.max(0, (nextInv[m.itemId] ?? 0) - m.qty);
    }
    sfxEngine.playUpgrade();
    set({
      credits: st.credits - cost.credits,
      inventory: nextInv,
      stronghold: {
        ...st.stronghold,
        colonies: {
          ...st.stronghold.colonies,
          [planetId]: {
            ...col,
            tiles: {
              ...col.tiles,
              [key]: { ...tile, building: { ...tile.building, level: nextLvl } },
            },
          },
        },
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `UPGRADED: ${def.name} Lv ${nextLvl}!`, color: def.accent, createdAt: Date.now() },
      ],
    });
    get().saveGame();
    return true;
  },

  demolishStrongholdStructure: (planetId, key) => {
    const st = get();
    const planet = STRONGHOLD_PLANET_MAP[planetId];
    const col = st.stronghold.colonies[planetId];
    if (!planet || !col || !col.landed) return false;
    const tile = col.tiles[key];
    if (!tile?.building || tile.building.kind === 'command_hub') return false;

    const cost = getStrongholdBuildingCost(planet, tile.building.kind, tile.building.level, computeDisciplineEffects(st.skills).citadelCostMult);
    const refundCr = Math.round(cost.credits * 0.5);
    const nextInv = { ...st.inventory };
    for (const m of cost.materials) {
      const rq = Math.max(1, Math.floor(m.qty * 0.5));
      nextInv[m.itemId] = (nextInv[m.itemId] ?? 0) + rq;
    }
    const nextTile = { ...tile };
    delete nextTile.building;
    sfxEngine.playClick();
    set({
      credits: st.credits + refundCr,
      inventory: nextInv,
      stronghold: {
        ...st.stronghold,
        colonies: {
          ...st.stronghold.colonies,
          [planetId]: {
            ...col,
            tiles: { ...col.tiles, [key]: nextTile },
          },
        },
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `DISMANTLED STRUCTURE (+${refundCr.toLocaleString()} CR & 50% Materials)`, color: '#94a3b8', createdAt: Date.now() },
      ],
    });
    get().saveGame();
    return true;
  },

  dispatchRover: (planetId, key) => {
    const st = get();
    const col = st.stronghold.colonies[planetId];
    if (!col || !col.landed || col.rover.mission) return false;
    const tile = col.tiles[key];
    if (!tile) return false;

    const stats = computeStrongholdStats(col, Date.now(), st.getShipComputedStats().actionSpeedMult);
    let mode: 'scout' | 'excavate' | null = null;
    if (!tile.revealed && canScoutTile(col, key)) mode = 'scout';
    else if (tile.revealed && tile.feature === 'ancient_vault' && !tile.vaultClaimed) mode = 'excavate';
    if (!mode) return false;

    const duration = mode === 'excavate' ? Number((stats.roverScanSec * 1.45).toFixed(2)) : stats.roverScanSec;
    sfxEngine.playClick();
    set({
      stronghold: {
        ...st.stronghold,
        colonies: {
          ...st.stronghold.colonies,
          [planetId]: {
            ...col,
            rover: {
              ...col.rover,
              mission: { targetKey: key, mode, elapsed: 0, duration },
            },
          },
        },
      },
    });
    return true;
  },

  autoScoutStronghold: (planetId) => {
    const st = get();
    const col = st.stronghold.colonies[planetId];
    if (!col || !col.landed || col.rover.mission) return false;
    // Prioritize unexcavated revealed Ancient Vaults first, else closest scoutable Fog-of-War hex!
    const vault = Object.values(col.tiles).find((t) => t.revealed && t.feature === 'ancient_vault' && !t.vaultClaimed);
    if (vault) return get().dispatchRover(planetId, vault.key);
    const target = Object.values(col.tiles).find((t) => canScoutTile(col, t.key));
    if (!target) return false;
    return get().dispatchRover(planetId, target.key);
  },

  collectStrongholdBuffer: (planetId) => {
    const st = get();
    const planet = STRONGHOLD_PLANET_MAP[planetId];
    const col = st.stronghold.colonies[planetId];
    if (!planet || !col || !col.landed) return false;
    const rawQty = Math.floor(col.exportBufferRaw);
    const refQty = Math.floor(col.exportBufferRefined);
    if (rawQty <= 0 && refQty <= 0) return false;

    const nextInv = { ...st.inventory };
    if (rawQty > 0) nextInv[planet.rawOreId] = (nextInv[planet.rawOreId] ?? 0) + rawQty;
    if (refQty > 0) nextInv[planet.refinedAlloyId] = (nextInv[planet.refinedAlloyId] ?? 0) + refQty;
    sfxEngine.playClick();
    set({
      inventory: nextInv,
      stronghold: {
        ...st.stronghold,
        colonies: {
          ...st.stronghold.colonies,
          [planetId]: {
            ...col,
            exportBufferRaw: col.exportBufferRaw - rawQty,
            exportBufferRefined: col.exportBufferRefined - refQty,
            totalItemsExported: col.totalItemsExported + rawQty + refQty,
          },
        },
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `COLLECTED SURFACE SILO: ${rawQty > 0 ? `+${rawQty} ${ITEMS[planet.rawOreId]?.name ?? ''}` : ''}${rawQty > 0 && refQty > 0 ? ', ' : ''}${refQty > 0 ? `+${refQty} ${ITEMS[planet.refinedAlloyId]?.name ?? ''}` : ''}`,
          color: '#34d399',
          createdAt: Date.now(),
        },
      ],
    });
    return true;
  },

  triggerStrongholdSiege: (planetId) => {
    const st = get();
    const planet = STRONGHOLD_PLANET_MAP[planetId];
    const col = st.stronghold.colonies[planetId];
    const now = Date.now();
    if (!planet || !col || !col.landed || col.activeSiege || col.repairUntil > now) return false;
    // Anti-spam economy guardrail: 90s rearm window after repelling a Siege (during first 90s of 5m Overdrive)
    const cooldownLeftSec = Math.ceil((col.overdriveUntil - 210_000 - now) / 1000);
    if (cooldownLeftSec > 0) {
      set({
        lootPopups: [
          ...st.lootPopups.slice(-4),
          { id: uid('pop'), text: `Stronghold Turrets Rearming — Next Manual Siege in ${cooldownLeftSec}s.`, color: '#f59e0b', createdAt: now },
        ],
      });
      return false;
    }
    const stats = computeStrongholdStats(col, now, st.getShipComputedStats().actionSpeedMult);
    const waveNum = col.siegeWavesCleared + 1;
    const siege = createSiegeWave(planetId, waveNum, stats.maxShield, now);
    sfxEngine.playWeaponFire(true);
    set({
      stronghold: {
        ...st.stronghold,
        colonies: {
          ...st.stronghold.colonies,
          [planetId]: { ...col, activeSiege: siege, siegeThreat: 100 },
        },
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `SIEGE WAVE #${waveNum} INBOUND: ${planet.raiderName}!`, color: '#f45b69', createdAt: now },
      ],
    });
    return true;
  },

  fireStrongholdOrbitalStrike: (planetId) => {
    const st = get();
    const col = st.stronghold.colonies[planetId];
    const now = Date.now();
    if (!col?.activeSiege || col.activeSiege.orbitalStrikeReadyAt > now) return false;
    const s = { ...col.activeSiege };
    const shipStats = st.getShipComputedStats();
    const blastDmg = Math.max(s.raiderMaxHp * 1.15, Math.round(shipStats.attackPower * 4.5));
    let remDmg = blastDmg;
    let kills = 0;
    while (remDmg > 0 && s.raidersRemaining > 0) {
      if (remDmg >= s.raiderHp) {
        remDmg -= s.raiderHp;
        s.raidersRemaining -= 1;
        kills += 1;
        s.raiderHp = s.raidersRemaining > 0 ? s.raiderMaxHp : 0;
      } else {
        s.raiderHp -= remDmg;
        remDmg = 0;
      }
    }
    s.orbitalStrikeReadyAt = now + 8000;
    s.lastFireAt = now;
    sfxEngine.playExplosion();
    set({
      screenShakeUntil: now + 240,
      stronghold: {
        ...st.stronghold,
        colonies: {
          ...st.stronghold.colonies,
          [planetId]: { ...col, activeSiege: s },
        },
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `ORBITAL BOMBARDMENT: ${Math.round(blastDmg).toLocaleString()} DMG (${kills} Raider${kills === 1 ? '' : 's'} Vaporized!)`,
          color: '#f6c445',
          createdAt: now,
        },
      ],
    });
    return true;
  },

  // ==================== PHASE 6: MEGASTRUCTURES, DEEP-VOID S26+, ENDLESS DEFENSE, MASTERY WEB & SHARE CODES ====================

  buildMegastructureStage: (id) => {
    const st = get();
    const def = MEGASTRUCTURE_MAP[id];
    if (!def) return false;
    if (st.highestSectorBossCleared < def.minSectorCleared && st.ship.hullTier < def.minHullTier) return false;
    const curStage = st.endgame.megastructures[id] ?? 0;
    const cost = getMegastructureStageCost(id, curStage, computeDisciplineEffects(st.skills).citadelCostMult);
    if (st.credits < cost.credits) return false;
    for (const m of cost.materials) {
      if ((st.inventory[m.itemId] ?? 0) < m.qty) return false;
    }

    const nextInv = { ...st.inventory };
    for (const m of cost.materials) {
      nextInv[m.itemId] = Math.max(0, (nextInv[m.itemId] ?? 0) - m.qty);
    }
    const nextStage = curStage + 1;
    sfxEngine.playUpgrade();
    set({
      credits: st.credits - cost.credits,
      inventory: nextInv,
      endgame: {
        ...st.endgame,
        megastructures: { ...st.endgame.megastructures, [id]: nextStage },
        masteryCoresTotal: st.endgame.masteryCoresTotal + 1,
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `MEGASTRUCTURE COMPLETE: ${def.shortName} ${cost.nextStageLabel} (+1 Mastery Core)!`,
          color: def.accent,
          createdAt: Date.now(),
        },
      ],
    });
    get().saveGame();
    return true;
  },

  setDeepVoidDepth: (depth) => {
    const st = get();
    const maxAllowed = Math.max(1, st.endgame.deepVoidMaxDepth + 1);
    const clamped = Math.max(1, Math.min(maxAllowed, Math.floor(depth)));
    set({ endgame: { ...st.endgame, deepVoidSelectedDepth: clamped } });
  },

  launchDeepVoidSortie: (depth) => {
    const st = get();
    const d = Math.max(1, Math.min(st.endgame.deepVoidMaxDepth + 1, Math.floor(depth ?? st.endgame.deepVoidSelectedDepth)));
    const boss = createDeepVoidEncounter(d);
    const stats = st.getShipComputedStats();
    const bossRushHpMult = st.endgame.activeProtocols.includes('proto_boss_rush') ? 1.35 : 1.0;
    const effMaxHp = Math.round(boss.maxHp * bossRushHpMult);
    sfxEngine.playWeaponFire(true);
    set({
      activeView: 'combat',
      activeSkillTask: null,
      bossGauntlet: null,
      endgame: { ...st.endgame, deepVoidSelectedDepth: d },
      activeCombat: {
        enemyId: boss.id,
        paused: false,
        enemyHp: effMaxHp,
        enemyMaxHp: effMaxHp,
        enemyShield: boss.maxShield,
        enemyMaxShield: boss.maxShield,
        enemyPhaseIndex: 0,
        respawnTimer: 0,
        respawnDuration: 3.0,
        sessionKills: 0,
        sessionCredits: 0,
        sessionItems: {},
        playerAttackElapsed: 0,
        playerAttackInterval: stats.attackInterval,
        playerPulseUntil: 0,
        enemyAttackElapsed: 0,
        enemyAttackInterval: boss.attackInterval,
        enemyPulseUntil: 0,
        bossChargeIn: 8,
        bossCharging: false,
        bossChargeElapsed: 0,
        bossChargeWindup: 2.5,
        parried: false,
        enemyStunUntil: 0,
        targetSubsystem: 'hull',
        subsystems: createInitialBossSubsystems(effMaxHp),
        parryChain: 0,
        parryBuffUntil: 0,
        combatLog: [
          {
            id: uid('clog'),
            text: `DEEP-VOID SORTIE S${25 + d}: ${boss.name} emerged from the rift!`,
            color: '#c084fc',
            time: new Date().toLocaleTimeString(),
          },
        ],
      },
    });
    return true;
  },

  startEndlessDefense: () => {
    const st = get();
    if (st.endgame.activeEndless) return false;
    // Economy & progression gate: Starforge Orbital Citadel unlocks after clearing Sector 03 Boss!
    if (st.highestSectorBossCleared < 3) {
      set({
        lootPopups: [
          ...st.lootPopups.slice(-4),
          { id: uid('pop'), text: 'Clear Sector 03 Boss to commission the Starforge Orbital Citadel!', color: '#f45b69', createdAt: Date.now() },
        ],
      });
      return false;
    }
    const stats = st.getShipComputedStats();
    const now = Date.now();
    const { citadelMaxHp, citadelMaxShield } = computeCitadelPower(
      { ...st } as unknown as Parameters<typeof computeCitadelPower>[0],
      { dtSec: 0.1, nowMs: now, shipStats: stats, researchNodes: st.researchNodes, burstChargeMult: 1, autoAdvanceQueue: true }
    );
    const wave1 = createEndlessDefenseWave(1, citadelMaxHp, citadelMaxShield, null);
    sfxEngine.playWeaponFire(true);
    set({
      endgame: { ...st.endgame, activeEndless: wave1 },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: 'ENDLESS ORBITAL DEFENSE ENGAGED — DEFEND THE STARFORGE CITADEL!', color: '#38bdf8', createdAt: now },
      ],
    });
    return true;
  },

  stopEndlessDefense: () => {
    const st = get();
    if (!st.endgame.activeEndless) return;
    const best = Math.max(st.endgame.endlessBestWave, st.endgame.activeEndless.wave - 1);
    sfxEngine.playClick();
    set({
      endgame: { ...st.endgame, endlessBestWave: best, activeEndless: null },
    });
    get().saveGame();
  },

  triggerCitadelOvercharge: () => {
    const st = get();
    const cur = st.endgame.activeEndless;
    const now = Date.now();
    if (!cur || cur.overchargeReadyAt > now) return false;
    const boostShd = Math.round(cur.citadelMaxShield * 0.28);
    sfxEngine.playUpgrade();
    set({
      endgame: {
        ...st.endgame,
        activeEndless: {
          ...cur,
          citadelShield: Math.min(cur.citadelMaxShield, cur.citadelShield + boostShd),
          overchargeUntil: now + 6000,
          overchargeReadyAt: now + 12000,
        },
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `CITADEL OVERCHARGE: +${boostShd.toLocaleString()} Shield & +50% DPS (6s)!`, color: '#38bdf8', createdAt: now },
      ],
    });
    return true;
  },

  triggerAetherBarrage: () => {
    const st = get();
    const cur = st.endgame.activeEndless;
    const now = Date.now();
    if (!cur || cur.barrageReadyAt > now) return false;
    const stats = st.getShipComputedStats();
    const { citadelDps } = computeCitadelPower(
      { ...st } as unknown as Parameters<typeof computeCitadelPower>[0],
      { dtSec: 0.1, nowMs: now, shipStats: stats, researchNodes: st.researchNodes, burstChargeMult: 1, autoAdvanceQueue: true }
    );
    let rem = Math.max(cur.enemyMaxHp, citadelDps * 6);
    let remEnemies = cur.enemiesRemaining;
    let curHp = cur.enemyHp;
    let kills = 0;
    while (rem > 0 && remEnemies > 0) {
      if (rem >= curHp) {
        rem -= curHp;
        remEnemies -= 1;
        kills += 1;
        curHp = remEnemies > 0 ? cur.enemyMaxHp : 0;
      } else {
        curHp -= rem;
        rem = 0;
      }
    }
    sfxEngine.playExplosion();
    set({
      screenShakeUntil: now + 220,
      endgame: {
        ...st.endgame,
        activeEndless: {
          ...cur,
          enemiesRemaining: remEnemies,
          enemyHp: curHp,
          barrageReadyAt: now + 15000,
        },
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `AETHER BARRAGE: ${kills} Hostile Capital${kills === 1 ? '' : 's'} Vaporized!`, color: '#f6c445', createdAt: now },
      ],
    });
    return true;
  },

  unlockMasteryWebNode: (nodeId) => {
    const st = get();
    const node = MASTERY_WEB_NODE_MAP[nodeId];
    if (!node) return false;
    if (st.endgame.unlockedMasteryNodes.includes(nodeId)) return false;
    for (const req of node.requires) {
      if (!st.endgame.unlockedMasteryNodes.includes(req)) return false;
    }
    const spent = st.endgame.unlockedMasteryNodes.reduce((acc, id) => acc + (MASTERY_WEB_NODE_MAP[id]?.costCores ?? 0), 0);
    const available = st.endgame.masteryCoresTotal - spent;
    if (available < node.costCores) return false;

    sfxEngine.playUpgrade();
    set({
      endgame: {
        ...st.endgame,
        unlockedMasteryNodes: [...st.endgame.unlockedMasteryNodes, nodeId],
      },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: `MASTERY UNLOCKED: ${node.name}!`, color: node.accent, createdAt: Date.now() },
      ],
    });
    get().saveGame();
    return true;
  },

  respecMasteryWeb: () => {
    const st = get();
    if (st.endgame.unlockedMasteryNodes.length === 0) return;
    sfxEngine.playClick();
    set({
      endgame: { ...st.endgame, unlockedMasteryNodes: [] },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        { id: uid('pop'), text: 'ENGINEERING MASTERY WEB RESET — All Mastery Cores Refunded!', color: '#38bdf8', createdAt: Date.now() },
      ],
    });
    get().saveGame();
  },

  toggleChallengeProtocol: (protocolId) => {
    const st = get();
    if (!CHALLENGE_PROTOCOL_MAP[protocolId] || st.activeCombat) return false;
    const has = st.endgame.activeProtocols.includes(protocolId);
    const next = has
      ? st.endgame.activeProtocols.filter((id) => id !== protocolId)
      : [...st.endgame.activeProtocols, protocolId];
    sfxEngine.playClick();
    set({
      endgame: { ...st.endgame, activeProtocols: next },
      lootPopups: [
        ...st.lootPopups.slice(-4),
        {
          id: uid('pop'),
          text: `${has ? 'DEACTIVATED' : 'ACTIVATED'}: ${CHALLENGE_PROTOCOL_MAP[protocolId].name}`,
          color: CHALLENGE_PROTOCOL_MAP[protocolId].accent,
          createdAt: Date.now(),
        },
      ],
    });
    get().saveGame();
    return true;
  },

  generateBlueprintShareCode: () => {
    const st = get();
    const partsMap: Partial<Record<ShipModuleFamily, string>> = {};
    for (const [fam, pUid] of Object.entries(st.equippedParts)) {
      const owned = st.ownedParts.find((p) => p.uid === pUid);
      if (owned) partsMap[fam as ShipModuleFamily] = owned.blueprintId;
    }
    const colonies = Object.values(st.stronghold.colonies).filter((c) => c.landed).length;
    return encodeBlueprintShareCode({
      v: 1,
      name: st.ship.name,
      reg: st.ship.registryCode,
      hull: st.ship.hullTier,
      paint: st.ship.paint,
      doctrine: st.ship.doctrine,
      parts: partsMap,
      grid: st.reactorGrid.cells,
      mastery: st.endgame.unlockedMasteryNodes,
      protocols: st.endgame.activeProtocols,
      megas: st.endgame.megastructures,
      colonies,
      sector: st.highestSectorBossCleared,
      voidDepth: st.endgame.deepVoidMaxDepth,
      endlessWave: st.endgame.endlessBestWave,
    });
  },

  inspectBlueprintShareCode: (code) => {
    return decodeBlueprintShareCode(code);
  },

  completePageTour: (viewId) => {
    const st = get();
    set({
      completedPageTours: { ...st.completedPageTours, [viewId]: true },
      replayingPageTour: st.replayingPageTour === viewId ? null : st.replayingPageTour,
    });
    get().saveGame();
  },

  startPageTour: (viewId) => {
    set({ replayingPageTour: viewId });
  },

  resetAllPageTours: () => {
    set({ completedPageTours: {}, replayingPageTour: get().activeView });
    get().saveGame();
  },

  startNewCampaign: (slotId, config) => {
    const doc = DOCTRINE_MAP[config.doctrine] ?? DOCTRINE_MAP.prospector;
    const now = Date.now();
    const cleanName = config.name.trim() || 'U.S.S. Horizon Spark';
    const cleanReg = config.registryCode.trim().toUpperCase() || 'NX-7401';

    // Build doctrine-specific starter 3D loadout (visually distinct per doctrine!)
    // plus 1 extra spare module ready to mount during Guided Onboarding Step 2.
    const starterParts: OwnedShipPart[] = [];
    const starterEquipped: Partial<Record<ShipModuleFamily, string>> = {};
    doc.starterBlueprints.forEach((bpId, idx) => {
      const bp = PART_BLUEPRINT_MAP[bpId];
      if (!bp) return;
      const pUid = `starter_${config.doctrine}_${bp.family}_${idx}`;
      starterParts.push({
        uid: pUid,
        blueprintId: bp.id,
        family: bp.family,
        rarity: bp.rarity,
        enhanceLevel: 0,
        obtainedAt: now,
      });
      starterEquipped[bp.family] = pUid;
    });
    const spareBp = PART_BLUEPRINT_MAP[doc.spareOnboardingBlueprint];
    if (spareBp) {
      starterParts.push({
        uid: `starter_spare_${spareBp.family}`,
        blueprintId: spareBp.id,
        family: spareBp.family,
        rarity: spareBp.rarity,
        enhanceLevel: 0,
        obtainedAt: now,
      });
    }
    const baseInv: Record<string, number> = {
      patch_gel: 8,
      ferrite_ore: 6,
      ferrite_plate: 10,
      solar_cell_charge: 8,
    };
    for (const [itemId, qty] of Object.entries(doc.starterItems)) {
      baseInv[itemId] = (baseInv[itemId] ?? 0) + qty;
    }

    setActiveSlotId(slotId);
    const initialShip = {
      name: cleanName,
      registryCode: cleanReg,
      emblem: config.emblem,
      doctrine: config.doctrine,
      hullTier: 1,
      paint: config.paint,
      currentHp: 120,
      currentShield: 35,
      modules: createInitialModules(),
    };

    set({
      activeSlotId: slotId,
      activeView: 'skill',
      selectedSkillId: 'asteroid_mining',
      selectedSectorId: 1,
      showOnboarding: false,
      showDailyModal: false,
      showMasteryModal: false,
      offlineReport: null,
      catchUp: null,
      levelUpEvent: null,
      guidedOnboarding: {
        active: true,
        storyOpeningDone: false,
        miningDone: false,
        refiningDone: false,
        equipDone: false,
        forgeDone: false,
        combatDone: false,
        marketDone: false,
        starmapDone: false,
        missionsDone: false,
        spotlightMinimized: false,
      },
      story: {
        seenStoryIds: [],
        activeStoryId: 'act1_opening',
        stasisChoice: null,
        decodedBlackBoxes: [],
        claimedFactionSteps: [],
        defeatedRivalTiers: {},
        completedTrials: [],
        completedStoryOpStages: [],
      },
      economy: createInitialEconomy(),
      rivalVictoryBanner: null,

      credits: doc.starterCredits,
      inventory: baseInv,
      equippedRepairItemId: 'patch_gel',
      autoRepairThresholdPct: 45,

      ship: initialShip,
      unlockedHulls: [1],
      discoveredBlueprints: [...DEFAULT_DISCOVERED_BLUEPRINTS],
      ownedParts: starterParts,
      equippedParts: starterEquipped,
      loadoutPresets: createInitialPresets().map((pr) => ({ ...pr, paint: config.paint })),

      ownedDroneCount: 0,
  escortDrones: [],
      overdriveCharge: 40,
      resonanceCharge: 40,
      screenShakeUntil: 0,

      exploredPlanets: [],
      planetCooldowns: {},
      activeExpeditions: [],
      ascensionCount: 0,
      quantumPoints: 0,
      ascensionPerks: {},

      combatStyle: config.doctrine === 'vanguard' ? 'kinetic' : config.doctrine === 'aegis' ? 'energy' : 'kinetic',
      combatStance: config.doctrine === 'aegis' ? 'defensive' : 'balanced',
      directives: { precisionLock: false, aegisHarmonic: false, salvageOverride: false },
      bounty: { enemyId: 's1_e1', targetCount: 6, currentCount: 0, rewardCredits: 15 },

      skills: createInitialSkills(),
      activeSkillTask: null,
      activeCombat: null,
      enemyKillCounts: {},
      highestSectorBossCleared: 0,
      claimedMissions: [],
      unlockedAchievements: [],
      claimedAchievements: [],
      dailyStreak: 0,
      lastDailyClaimDate: null,
      starNodes: {
        orion_yield: 0,
        cygnus_speed: 0,
        vega_firepower: 0,
        polaris_shield: 0,
        kepler_xp: 0,
        horizon_loot: 0,
      },
      veins: {},
      researchPoints: 0,
      researchNodes: {},
      logisticsRoutes: [],
      armada: createInitialArmadaState(cleanName, 1),
      reactorGrid: { cells: { 7: 'reactor' } },
      bossGauntlet: null,
      clearedGauntletIds: [],
      gauntletCooldowns: {},
      autoChainQueue: [],
      autopilot: {
        autoMatchWeakness: false,
        autoTargetSubsystem: true,
        autoParryAssist: false,
        autoAdvanceQueue: true,
      },
      showTelemetryModal: false,
  stronghold: createInitialStrongholdState(),
  endgame: createInitialPhase6State(1),
  completedPageTours: {},
  replayingPageTour: null,
      telemetry: [],
      lootPopups: [],
      stageLootDrops: [],
      rareDropBanner: null,
      vfxQueue: [],
      sectorAnomalies: [createRandomAnomaly(1, now)],
      nextAnomalyAt: now + 48000,
      stats: {
        totalActionsCompleted: 0,
        totalEnemiesDefeated: 0,
        totalBossesDefeated: 0,
        totalCreditsEarned: doc.starterCredits,
        totalDamageDealt: 0,
        startedAt: now,
        lastSavedAt: now,
      },
    });

    // Top off HP/Shield to doctrine-boosted maximums
    const computed = get().getShipComputedStats();
    set((s) => ({
      ship: { ...s.ship, currentHp: computed.maxHp, currentShield: computed.maxShield },
    }));
    get().saveGame();
  },

  deleteSaveSlot: (slotId) => {
    deleteSlotRaw(slotId);
  },

  saveGame: () => {
    const st = get();
    // Never persist mid-replay: that would stamp un-advanced state with "now" and lose the offline time
    if (st.catchUp) return;
    const payload = JSON.stringify({
      version: 1,
      savedAt: Date.now(),
      credits: st.credits,
      inventory: st.inventory,
      equippedRepairItemId: st.equippedRepairItemId,
      autoRepairThresholdPct: st.autoRepairThresholdPct,
      ship: st.ship,
      unlockedHulls: st.unlockedHulls,
      discoveredBlueprints: st.discoveredBlueprints,
      ownedParts: st.ownedParts,
      equippedParts: st.equippedParts,
      loadoutPresets: st.loadoutPresets,
      ownedDroneCount: st.ownedDroneCount,
      escortDrones: st.escortDrones,
      exploredPlanets: st.exploredPlanets,
      planetCooldowns: st.planetCooldowns,
      activeExpeditions: st.activeExpeditions,
      ascensionCount: st.ascensionCount,
      quantumPoints: st.quantumPoints,
      ascensionPerks: st.ascensionPerks,
      combatStyle: st.combatStyle,
      combatStance: st.combatStance,
      directives: st.directives,
      bounty: st.bounty,
      skills: st.skills,
      activeSkillTask: st.activeSkillTask
        ? { skillId: st.activeSkillTask.skillId, actionId: st.activeSkillTask.actionId, recipe: st.activeSkillTask.recipe ?? 0 }
        : null,
      veins: st.veins,
      researchPoints: st.researchPoints,
      researchNodes: st.researchNodes,
      logisticsRoutes: st.logisticsRoutes,
      activeCombatEnemyId: st.activeCombat ? st.activeCombat.enemyId : null,
      enemyKillCounts: st.enemyKillCounts,
      highestSectorBossCleared: st.highestSectorBossCleared,
      claimedMissions: st.claimedMissions,
      unlockedAchievements: st.unlockedAchievements,
      claimedAchievements: st.claimedAchievements,
      dailyStreak: st.dailyStreak,
      lastDailyClaimDate: st.lastDailyClaimDate,
      starNodes: st.starNodes,
      theme: st.theme,
      showOnboarding: st.showOnboarding,
      guidedOnboarding: st.guidedOnboarding,
      story: st.story,
      economy: st.economy,
      armada: st.armada,
      reactorGrid: st.reactorGrid,
      clearedGauntletIds: st.clearedGauntletIds,
      gauntletCooldowns: st.gauntletCooldowns,
      autoChainQueue: st.autoChainQueue,
      autopilot: st.autopilot,
      stronghold: st.stronghold,
      endgame: st.endgame,
      completedPageTours: st.completedPageTours,
      stats: { ...st.stats, lastSavedAt: Date.now() },
    });
    writeSlotRaw(st.activeSlotId, payload);
    const desk = (window as unknown as { starforgeDesktop?: { writeSave: (p: string) => void } }).starforgeDesktop;
    desk?.writeSave(payload);
  },

  loadSlot: (slotId) => {
    try {
      ensureSlotMigration();
      const raw = readSlotRaw(slotId);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (!data || data.version !== 1) return false;
      setActiveSlotId(slotId);

      const mergedSkills = createInitialSkills();
      if (data.skills) {
        for (const k of Object.keys(mergedSkills)) {
          if (data.skills[k]) mergedSkills[k] = data.skills[k];
        }
      }

      const now = Date.now();
      const awaySec = Math.max(0, Math.floor((now - (data.savedAt ?? now)) / 1000));
      const credits = data.credits ?? 150;
      const inventory: Record<string, number> = { ...(data.inventory ?? {}) };

      const theme: ThemeMode = data.theme ?? 'deep-space';
      if (typeof document !== 'undefined') {
        document.body.className = `theme-${theme}`;
      }

      const loadedShip = data.ship
        ? {
            ...get().ship,
            ...data.ship,
            registryCode: data.ship.registryCode ?? 'NX-7401',
            emblem: data.ship.emblem ?? 'horizon_delta',
            doctrine: data.ship.doctrine ?? 'prospector',
            paint: data.ship.paint ?? 'default',
            modules: { ...createInitialModules(), ...(data.ship.modules ?? {}) },
          }
        : get().ship;

      const loadedUnlockedHulls: number[] = Array.isArray(data.unlockedHulls) && data.unlockedHulls.length > 0
        ? data.unlockedHulls
        : Array.from({ length: loadedShip.hullTier }, (_, i) => i + 1);
      const loadedBlueprints: string[] = Array.from(
        new Set([...DEFAULT_DISCOVERED_BLUEPRINTS, ...(Array.isArray(data.discoveredBlueprints) ? data.discoveredBlueprints : [])])
      );
      const loadedParts: OwnedShipPart[] =
        Array.isArray(data.ownedParts) && data.ownedParts.length > 0 ? data.ownedParts : createStarterParts();
      const loadedEquipped: Partial<Record<ShipModuleFamily, string>> =
        data.equippedParts ?? (Array.isArray(data.ownedParts) ? {} : { turret: 'starter_turret_1', mining: 'starter_mining_1' });

      set({
        activeSlotId: slotId,
        activeSkillTask: null,
        activeCombat: null,
        credits,
        inventory,
        equippedRepairItemId: data.equippedRepairItemId ?? 'patch_gel',
        autoRepairThresholdPct: data.autoRepairThresholdPct ?? 45,
        ship: loadedShip,
        unlockedHulls: loadedUnlockedHulls,
        discoveredBlueprints: loadedBlueprints,
        ownedParts: loadedParts,
        equippedParts: loadedEquipped,
        loadoutPresets: Array.isArray(data.loadoutPresets) && data.loadoutPresets.length === 3 ? data.loadoutPresets : createInitialPresets(),
        ownedDroneCount: Math.max(
          Number(data.ownedDroneCount ?? 0),
          Array.isArray(data.escortDrones) ? data.escortDrones.length : 0
        ),
        escortDrones: Array.isArray(data.escortDrones) ? data.escortDrones : [],
        exploredPlanets: Array.isArray(data.exploredPlanets) ? data.exploredPlanets : [],
        planetCooldowns: data.planetCooldowns ?? {},
        activeExpeditions: Array.isArray(data.activeExpeditions) ? data.activeExpeditions : [],
        ascensionCount: data.ascensionCount ?? 0,
        quantumPoints: data.quantumPoints ?? 0,
        ascensionPerks: data.ascensionPerks ?? {},
        combatStyle: data.combatStyle ?? 'kinetic',
        combatStance: data.combatStance ?? 'balanced',
        directives: data.directives ?? get().directives,
        bounty: data.bounty ?? get().bounty,
        skills: mergedSkills,
        enemyKillCounts: data.enemyKillCounts ?? {},
        highestSectorBossCleared: data.highestSectorBossCleared ?? 0,
        claimedMissions: data.claimedMissions ?? [],
        unlockedAchievements: data.unlockedAchievements ?? [],
        claimedAchievements: data.claimedAchievements ?? data.unlockedAchievements ?? [],
        dailyStreak: data.dailyStreak ?? 0,
        lastDailyClaimDate: data.lastDailyClaimDate ?? null,
        starNodes: { ...get().starNodes, ...(data.starNodes ?? {}) },
        theme,
        showOnboarding: false,
        guidedOnboarding: data.guidedOnboarding
          ? {
              storyOpeningDone: true,
              refiningDone: false,
              forgeDone: false,
              marketDone: false,
              starmapDone: false,
              missionsDone: false,
              spotlightMinimized: false,
              ...data.guidedOnboarding,
            }
          : {
              active: false,
              storyOpeningDone: true,
              miningDone: false,
              refiningDone: false,
              equipDone: false,
              forgeDone: false,
              combatDone: false,
              marketDone: false,
              starmapDone: false,
              missionsDone: false,
              spotlightMinimized: false,
            },
        story: data.story
          ? {
              seenStoryIds: Array.isArray(data.story.seenStoryIds) ? data.story.seenStoryIds : [],
              activeStoryId: null,
              stasisChoice: data.story.stasisChoice ?? null,
              decodedBlackBoxes: Array.isArray(data.story.decodedBlackBoxes) ? data.story.decodedBlackBoxes : [],
              claimedFactionSteps: Array.isArray(data.story.claimedFactionSteps) ? data.story.claimedFactionSteps : [],
              defeatedRivalTiers: data.story.defeatedRivalTiers ?? {},
              completedTrials: Array.isArray(data.story.completedTrials) ? data.story.completedTrials : [],
              completedStoryOpStages: Array.isArray(data.story.completedStoryOpStages) ? data.story.completedStoryOpStages : [],
            }
          : {
              seenStoryIds: [],
              activeStoryId: null,
              stasisChoice: null,
              decodedBlackBoxes: [],
              claimedFactionSteps: [],
              defeatedRivalTiers: {},
              completedTrials: [],
              completedStoryOpStages: [],
            },
        economy: data.economy
          ? {
              ...createInitialEconomy(),
              ...data.economy,
              outpostStanding: {
                ...createInitialEconomy().outpostStanding,
                ...(data.economy.outpostStanding ?? {}),
              },
              completedContracts: data.economy.completedContracts ?? {},
              convoys: Array.isArray(data.economy.convoys) ? data.economy.convoys : [],
            }
          : createInitialEconomy(),
        rivalVictoryBanner: null,
        stats: data.stats ?? get().stats,
        veins: data.veins ?? {},
        researchPoints: data.researchPoints ?? 0,
        researchNodes: data.researchNodes ?? {},
        logisticsRoutes: Array.isArray(data.logisticsRoutes) ? data.logisticsRoutes : [],
        armada: data.armada
          ? {
              formation: data.armada.formation ?? 'spearhead',
              roster: data.armada.roster ?? createInitialArmadaState(loadedShip.name, loadedShip.hullTier).roster,
            }
          : createInitialArmadaState(loadedShip.name, loadedShip.hullTier),
        reactorGrid: data.reactorGrid?.cells ? { cells: data.reactorGrid.cells } : { cells: { 7: 'reactor' } },
        bossGauntlet: null,
        clearedGauntletIds: Array.isArray(data.clearedGauntletIds) ? data.clearedGauntletIds : [],
        gauntletCooldowns: data.gauntletCooldowns && typeof data.gauntletCooldowns === 'object' ? data.gauntletCooldowns : {},
        autoChainQueue: Array.isArray(data.autoChainQueue) ? data.autoChainQueue : [],
        autopilot: {
          autoMatchWeakness: false,
          autoTargetSubsystem: true,
          autoParryAssist: false,
          autoAdvanceQueue: true,
          ...(data.autopilot ?? {}),
        },
        showTelemetryModal: false,
        endgame: (() => {
          const base = createInitialPhase6State(loadedShip.hullTier);
          if (!data.endgame) return base;
          return {
            ...base,
            ...data.endgame,
            megastructures: { ...base.megastructures, ...(data.endgame.megastructures ?? {}) },
            unlockedMasteryNodes: Array.isArray(data.endgame.unlockedMasteryNodes) ? data.endgame.unlockedMasteryNodes : [],
            activeProtocols: Array.isArray(data.endgame.activeProtocols) ? data.endgame.activeProtocols : [],
            hullRegistry: Array.isArray(data.endgame.hullRegistry) && data.endgame.hullRegistry.length > 0 ? data.endgame.hullRegistry : base.hullRegistry,
            activeEndless: null,
          };
        })(),
        stronghold: (() => {
          const base = createInitialStrongholdState();
          if (!data.stronghold) return base;
          const mergedCols = { ...base.colonies };
          for (const p of STRONGHOLD_PLANETS) {
            const savedCol = data.stronghold.colonies?.[p.id];
            if (savedCol) {
              mergedCols[p.id] = {
                ...base.colonies[p.id],
                ...savedCol,
                tiles: { ...base.colonies[p.id].tiles, ...(savedCol.tiles ?? {}) },
                rover: { ...base.colonies[p.id].rover, ...(savedCol.rover ?? {}) },
                activeSiege: null,
              };
            }
          }
          return {
            selectedPlanetId: STRONGHOLD_PLANET_MAP[data.stronghold.selectedPlanetId]
              ? data.stronghold.selectedPlanetId
              : base.selectedPlanetId,
            colonies: mergedCols,
            discoveredSurfaceLore: Array.isArray(data.stronghold.discoveredSurfaceLore)
              ? data.stronghold.discoveredSurfaceLore
              : [],
          };
        })(),
        completedPageTours:
          data.completedPageTours && typeof data.completedPageTours === 'object'
            ? { ...data.completedPageTours }
            : {},
        replayingPageTour: null,
        offlineReport: null,
        catchUp: null,
      });

      if (data.activeSkillTask?.skillId && data.activeSkillTask?.actionId) {
        get().startSkillAction(data.activeSkillTask.skillId, data.activeSkillTask.actionId);
        const task = get().activeSkillTask;
        if (task && data.activeSkillTask.recipe === 1) set({ activeSkillTask: { ...task, recipe: 1 } });
      } else if (data.activeCombatEnemyId) {
        get().startCombat(data.activeCombatEnemyId);
      }

      // Offline progress: re-simulate the time away with the exact same rules as live play
      if (awaySec >= OFFLINE_MIN_SEC) get().runCatchUp(awaySec, 'offline');
      return true;
    } catch {
      return false;
    }
  },

  loadGame: () => {
    get().loadSlot(getActiveSlotId());
  },

  exportSave: () => {
    get().saveGame();
    return readSlotRaw(get().activeSlotId) ?? '';
  },

  importSaveToSlot: (slotId, json) => {
    try {
      const parsed = JSON.parse(json);
      if (parsed?.version !== 1) return false;
      writeSlotRaw(slotId, json);
      return get().loadSlot(slotId);
    } catch {
      return false;
    }
  },

  importSave: (json) => {
    return get().importSaveToSlot(get().activeSlotId, json);
  },

  resetSave: () => {
    deleteSlotRaw(get().activeSlotId);
    window.location.reload();
  },
}));

export { XP_TABLE, MAX_SKILL_LEVEL, ALL_ENEMIES };
