import { create } from 'zustand';
import {
  ActiveExpedition,
  CombatEventVfx,
  CombatStance,
  CombatStyle,
  EscortDroneSlot,
  LootPopup,
  MainViewMode,
  OwnedShipPart,
  ShipLoadoutPreset,
  ShipModuleFamily,
  ShipPaintScheme,
  SkillProgress,
  TelemetryEntry,
  ThemeMode,
} from '../types/game';
import { ITEMS, levelFromXp, MAX_SKILL_LEVEL, SKILL_MAP, SKILLS, XP_TABLE } from '../data/skills';
import { ALL_ENEMIES, ENEMY_MAP, SECTORS } from '../data/combat';
import { HULL_TIERS, SHIP_MODULES } from '../data/shipEvolution';
import { ACHIEVEMENTS, DAILY_REWARDS, MISSIONS } from '../data/questsAndAchievements';
import { createRandomAnomaly, SECTOR_BONUSES, SectorAnomaly } from '../data/starmapData';
import { MODULAR_SYNERGIES, PART_BLUEPRINT_MAP, RARITY_META, SHIP_PAINT_SCHEMES, SHIP_PART_BLUEPRINTS } from '../data/shipParts';
import { ASCENSION_PERKS, EXPEDITIONS, UNCHARTED_PLANETS } from '../data/endgameSystems';
import { sfxEngine } from '../audio/sfxEngine';

export interface ActiveSkillTask {
  skillId: string;
  actionId: string;
  elapsed: number;
  duration: number;
  pulseUntil: number; // holds bar at 100% for crisp visual completion!
  reconStage: number; // 0=Scan, 1=Track, 2=Intercept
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
}

export interface OfflineReport {
  secondsAway: number;
  activityName: string;
  cyclesCompleted: number;
  xpGained: number;
  creditsGained: number;
  enemiesDefeated: number;
  itemsGained: Record<string, number>;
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
    hullTier: number; // 1..10 active silhouette
    paint: ShipPaintScheme;
    currentHp: number;
    currentShield: number;
    modules: Record<ShipModuleFamily, number>; // visual/legacy enhancement levels
  };
  unlockedHulls: number[]; // all hulls the player has engineered & can freely swap between!
  discoveredBlueprints: string[]; // discovered ShipPartBlueprint ids
  ownedParts: OwnedShipPart[]; // RPG ship equipment inventory
  equippedParts: Partial<Record<ShipModuleFamily, string>>; // slot -> OwnedShipPart.uid
  loadoutPresets: ShipLoadoutPreset[];

  // Parallel Automated Escort Drones (1..3 simultaneous background tasks!)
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
  dailyStreak: number;
  lastDailyClaimDate: string | null;

  // Star Cartography Permanent Nodes (0..5 per constellation)
  starNodes: Record<string, number>;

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
  getShipComputedStats: () => {
    maxHp: number;
    maxShield: number;
    shieldRegenPerSec: number;
    attackPower: number;
    attackInterval: number;
    defense: number;
    critChance: number;
    actionSpeedMult: number;
    xpMult: number;
    lootBonusMult: number;
    doubleOutputChance: number;
    combatLevel: number;
  };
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

  sellItem: (itemId: string, qty: number) => void;
  buyMarketItem: (itemId: string, qty: number) => void;
  claimMission: (missionId: string) => void;
  claimDailyReward: () => void;

  tick: (dtSec: number, nowMs: number) => void;
  saveGame: () => void;
  loadGame: () => void;
  exportSave: () => string;
  importSave: (json: string) => boolean;
  resetSave: () => void;
}

const SAVE_KEY = 'starforge_idle_horizon_v1';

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

let uidCounter = 1;
function uid(prefix: string) {
  uidCounter += 1;
  return `${prefix}_${Date.now()}_${uidCounter}`;
}

export function getModuleCost(family: ShipModuleFamily, currentLevel: number) {
  const def = SHIP_MODULES.find((m) => m.family === family)!;
  const credits = Math.round(def.baseCredits * Math.pow(1.36, currentLevel));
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

export const useGameStore = create<GameState>((set, get) => ({
  activeView: 'skill',
  selectedSkillId: 'asteroid_mining',
  selectedSectorId: 1,
  theme: 'deep-space',
  sfxEnabled: true,
  ambienceEnabled: false,
  volume: 0.45,
  showOnboarding: true,
  showDailyModal: false,
  showMasteryModal: false,
  offlineReport: null,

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
    targetCount: 5,
    currentCount: 0,
    rewardCredits: 95,
  },

  skills: createInitialSkills(),
  activeSkillTask: null,
  activeCombat: null,

  enemyKillCounts: {},
  highestSectorBossCleared: 0,
  claimedMissions: [],
  unlockedAchievements: [],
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

  getShipComputedStats: () => {
    const st = get();
    const hull = HULL_TIERS[Math.min(HULL_TIERS.length - 1, st.ship.hullTier - 1)];
    const m = st.ship.modules;

    const hullSkill = st.skills.hull_integrity?.level ?? 1;
    const shieldSkill = st.skills.deflector_shields?.level ?? 1;
    const pilotSkill = st.skills.evasive_piloting?.level ?? 1;
    const styleSkillId =
      st.combatStyle === 'kinetic'
        ? 'kinetic_ballistics'
        : st.combatStyle === 'energy'
        ? 'directed_energy'
        : st.combatStyle === 'ordnance'
        ? 'ordnance_missiles'
        : 'drone_warfare';
    const weaponSkill = st.skills[styleSkillId]?.level ?? 1;
    const propulsionSkill = st.skills.thruster_propulsion?.level ?? 1;
    const warpSkill = st.skills.warp_mechanics?.level ?? 1;
    const crewSkill = st.skills.crew_training?.level ?? 1;
    const radarSkill = st.skills.telemetry_radar?.level ?? 1;
    const researchSkill = st.skills.research_lab?.level ?? 1;

    const starVega = st.starNodes.vega_firepower ?? 0;
    const starShield = st.starNodes.polaris_shield ?? 0;
    const starSpeed = st.starNodes.cygnus_speed ?? 0;
    const starXp = st.starNodes.kepler_xp ?? 0;
    const starLoot = st.starNodes.horizon_loot ?? 0;
    const unlockedMaxSector = Math.min(25, st.highestSectorBossCleared + 1);
    const effectiveSectorId = st.selectedSectorId <= unlockedMaxSector ? st.selectedSectorId : unlockedMaxSector;
    const secBonus = SECTOR_BONUSES[effectiveSectorId] ?? SECTOR_BONUSES[1];

    const mArmor = m.armor ?? 0;
    const mShield = m.shield ?? 0;
    const mTurret = m.turret ?? 0;
    const mMissile = m.missile ?? 0;
    const mDrone = m.drone ?? 0;
    const mEngine = m.engine ?? 0;
    const mMining = m.mining ?? 0;
    const mRadar = m.radar ?? 0;
    const mLance = m.lance ?? 0;
    const mCapacitor = m.capacitor ?? 0;
    const mCargoPod = m.cargo_pod ?? 0;
    const mPointDef = m.point_def ?? 0;
    const mReactor = m.reactor ?? 0;
    const mCloaking = m.cloaking ?? 0;

    // Aggregate equipped RPG Ship Parts + Modular Set Synergies!
    let eqAtkFlat = 0, eqAtkPct = 0, eqHpFlat = 0, eqHpPct = 0, eqShdFlat = 0, eqShdPct = 0;
    let eqDefFlat = 0, eqCritPct = 0, eqSpdPct = 0, eqXpPct = 0, eqLootPct = 0, eqDoublePct = 0;
    const equippedFamilies = new Set<ShipModuleFamily>();
    for (const [fam, pUid] of Object.entries(st.equippedParts ?? {})) {
      if (!pUid) continue;
      const part = (st.ownedParts ?? []).find((p) => p.uid === pUid);
      if (!part) continue;
      const bp = PART_BLUEPRINT_MAP[part.blueprintId];
      if (!bp) continue;
      equippedFamilies.add(fam as ShipModuleFamily);
      const em = 1 + (part.enhanceLevel ?? 0) * 0.14;
      eqAtkFlat += (bp.stats.attackFlat ?? 0) * em;
      eqAtkPct += (bp.stats.attackPct ?? 0) * em;
      eqHpFlat += (bp.stats.hpFlat ?? 0) * em;
      eqHpPct += (bp.stats.hpPct ?? 0) * em;
      eqShdFlat += (bp.stats.shieldFlat ?? 0) * em;
      eqShdPct += (bp.stats.shieldPct ?? 0) * em;
      eqDefFlat += (bp.stats.defenseFlat ?? 0) * em;
      eqCritPct += (bp.stats.critPct ?? 0) * em;
      eqSpdPct += (bp.stats.speedPct ?? 0) * em;
      eqXpPct += (bp.stats.xpPct ?? 0) * em;
      eqLootPct += (bp.stats.lootPct ?? 0) * em;
      eqDoublePct += (bp.stats.doubleOutputPct ?? 0) * em;
    }
    for (const syn of MODULAR_SYNERGIES) {
      if (syn.requiredFamilies.every((f) => equippedFamilies.has(f))) {
        eqAtkPct += syn.bonuses.attackPct ?? 0;
        eqHpPct += syn.bonuses.hpPct ?? 0;
        eqShdPct += syn.bonuses.shieldPct ?? 0;
        eqDefFlat += syn.bonuses.defenseFlat ?? 0;
        eqCritPct += syn.bonuses.critPct ?? 0;
        eqSpdPct += syn.bonuses.speedPct ?? 0;
        eqXpPct += syn.bonuses.xpPct ?? 0;
        eqDoublePct += syn.bonuses.doubleOutputPct ?? 0;
      }
    }

    // Global Skill Rank Milestones (R25/R50/R75/R100) + Boss Mastery + Horizon Ascension Perks!
    let milestoneScore = 0;
    for (const sp of Object.values(st.skills)) {
      if (sp.level >= 25) milestoneScore += 1;
      if (sp.level >= 50) milestoneScore += 1;
      if (sp.level >= 75) milestoneScore += 1;
      if (sp.level >= 100) milestoneScore += 2;
    }
    const milestoneBonus = milestoneScore * 0.012; // +1.2% global speed, XP, ATK per milestone tier!
    const totalBossMasteryKills = Object.entries(st.enemyKillCounts)
      .filter(([eid]) => eid.endsWith('_boss'))
      .reduce((acc, [, k]) => acc + Math.min(25, k), 0);
    const bossMasteryAtk = totalBossMasteryKills * 0.004;

    const ap = st.ascensionPerks ?? {};
    const ascSpd = (ap.asc_warp_cadence ?? 0) * 0.15;
    const ascXp = (ap.asc_quantum_xp ?? 0) * 0.20;
    const ascFire = (ap.asc_sovereign_firepower ?? 0) * 0.22;
    const ascDouble = (ap.asc_double_forge ?? 0) * 0.12;
    const ascLoot = (ap.asc_credit_magnate ?? 0) * 0.30;

    const maxHp = Math.round(
      (hull.bonuses.maxHp + hullSkill * 12 + eqHpFlat) *
        (1 + mArmor * 0.07 + mPointDef * 0.05 + eqHpPct + ascFire + (secBonus.hpMult ?? 0))
    );
    const maxShield = Math.round(
      (hull.bonuses.maxShield + shieldSkill * 7 + eqShdFlat) *
        (1 + mShield * 0.08 + starShield * 0.05 + eqShdPct + ascFire + (secBonus.shieldMult ?? 0))
    );
    const shieldRegenPerSec = Math.max(1, Math.round(maxShield * (0.012 + mShield * 0.0012 + mReactor * 0.0008 + (st.directives.aegisHarmonic ? 0.015 : 0))));

    let attackPower = Math.round(
      (hull.bonuses.attackBonus + weaponSkill * 2.6 + mDrone * 2 + mLance * 3 + eqAtkFlat) *
        (1 + mTurret * 0.06 + mMissile * 0.04 + mLance * 0.07 + eqAtkPct + starVega * 0.05 + milestoneBonus + bossMasteryAtk + ascFire + (secBonus.atkMult ?? 0))
    );
    if (st.combatStance === 'overcharge') attackPower = Math.round(attackPower * 1.15);
    if (st.combatStance === 'defensive') attackPower = Math.round(attackPower * 0.88);
    if (st.directives.precisionLock && (st.inventory.solar_cell_charge ?? 0) > 0) {
      attackPower = Math.round(attackPower * 1.15);
    }

    let defense = Math.round(hull.tier * 4 + hullSkill * 1.0 + pilotSkill * 0.8 + mArmor * 4 + mPointDef * 6 + eqDefFlat);
    if (st.combatStance === 'defensive') defense = Math.round(defense * 1.30);
    if (st.combatStance === 'overcharge') defense = Math.round(defense * 0.85);

    const critChance = Math.min(0.75, 0.06 + mMissile * 0.015 + mCapacitor * 0.018 + mCloaking * 0.012 + eqCritPct + radarSkill * 0.002 + (st.combatStance === 'evasive' ? 0.05 : 0));
    const actionSpeedMult =
      1 +
      hull.bonuses.actionSpeedPct / 100 +
      mEngine * 0.02 +
      mMining * 0.015 +
      mReactor * 0.025 +
      eqSpdPct +
      milestoneBonus +
      ascSpd +
      (propulsionSkill - 1) * 0.003 +
      (warpSkill - 1) * 0.004 +
      starSpeed * 0.03 +
      (secBonus.actionSpeedAdd ?? 0);

    const attackInterval = Number(Math.max(0.82, 2.50 / (1 + mEngine * 0.018 + mCapacitor * 0.022 + eqSpdPct * 0.6 + (pilotSkill - 1) * 0.004)).toFixed(2));
    const xpMult = 1 + mRadar * 0.03 + mCloaking * 0.035 + eqXpPct + milestoneBonus + ascXp + (crewSkill - 1) * 0.005 + (researchSkill - 1) * 0.004 + starXp * 0.04 + (secBonus.xpAdd ?? 0);
    const lootBonusMult =
      1 +
      hull.bonuses.lootBonusPct / 100 +
      mRadar * 0.03 +
      mCargoPod * 0.035 +
      eqLootPct +
      ascLoot +
      starLoot * 0.05 +
      (secBonus.lootAdd ?? 0) +
      (st.directives.salvageOverride && (st.inventory.solar_cell_charge ?? 0) > 0 ? 0.20 : 0);
    const doubleOutputChance = Math.min(0.85, mDrone * 0.03 + mMining * 0.015 + mCargoPod * 0.015 + eqDoublePct + ascDouble + (st.starNodes.orion_yield ?? 0) * 0.04 + (secBonus.doubleOutputAdd ?? 0));

    const combatLevel = Math.max(
      1,
      Math.floor((hullSkill + shieldSkill + weaponSkill + pilotSkill) / 3.2 + hull.tier * 4 + equippedFamilies.size)
    );

    return {
      maxHp,
      maxShield,
      shieldRegenPerSec,
      attackPower,
      attackInterval,
      defense,
      critChance,
      actionSpeedMult,
      xpMult,
      lootBonusMult,
      doubleOutputChance,
      combatLevel,
    };
  },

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
      const eqTier = eqPart ? PART_BLUEPRINT_MAP[eqPart.blueprintId]?.visualTier ?? 1 : 0;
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

    // Check input availability
    if (action.inputs) {
      for (const cost of action.inputs) {
        if ((st.inventory[cost.itemId] ?? 0) < cost.qty) return;
      }
    }

    sfxEngine.playClick();
    const stats = st.getShipComputedStats();
    const duration = Math.max(0.65, action.baseTime / stats.actionSpeedMult);
    set({
      activeCombat: null,
      activeSkillTask: {
        skillId,
        actionId,
        elapsed: 0,
        duration,
        pulseUntil: 0,
        reconStage: 0,
        sessionCycles: 0,
        sessionXp: 0,
        sessionCredits: 0,
        sessionItems: {},
      },
    });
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
  },

  stopCombat: () => {
    sfxEngine.playClick();
    set({ activeCombat: null });
  },

  togglePauseCombat: () => {
    const c = get().activeCombat;
    if (!c) return;
    sfxEngine.playClick();
    set({ activeCombat: { ...c, paused: !c.paused } });
  },

  setCombatStyle: (combatStyle) => {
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
    if ((st.inventory[nextTier.alloyItemId] ?? 0) < nextTier.alloyCost) return false;

    sfxEngine.playUpgrade();
    const nextInv = {
      ...st.inventory,
      [nextTier.alloyItemId]: (st.inventory[nextTier.alloyItemId] ?? 0) - nextTier.alloyCost,
    };
    const nextUnlocked = st.unlockedHulls.includes(nextTier.tier)
      ? st.unlockedHulls
      : [...st.unlockedHulls, nextTier.tier];
    set({
      credits: st.credits - nextTier.creditsCost,
      inventory: nextInv,
      unlockedHulls: nextUnlocked,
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
    get().saveGame();
    return true;
  },

  salvageShipPart: (partUid) => {
    const st = get();
    const part = st.ownedParts.find((p) => p.uid === partUid);
    if (!part) return;
    const bp = PART_BLUEPRINT_MAP[part.blueprintId];
    const refundCr = Math.round((bp?.craftCredits ?? 200) * (0.45 + part.enhanceLevel * 0.08));
    const alloyId = bp?.craftInputs[0]?.itemId ?? 'ferrite_plate';
    const refundQty = Math.max(2, Math.round((bp?.craftInputs[0]?.qty ?? 4) * 0.45));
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
        { id: uid('pop'), text: `SALVAGED: +${refundCr.toLocaleString()} CR & +${refundQty} ${ITEMS[alloyId]?.name ?? alloyId}`, color: '#34d399', createdAt: Date.now() },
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

  assignDroneTask: (slotIndex, skillId, actionId) => {
    const st = get();
    const maxSlots = st.getMaxDroneSlots();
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
    set({
      overdriveCharge: Math.max(0, st.overdriveCharge - 50),
      ship: { ...st.ship, currentShield: Math.min(shipStats.maxShield, st.ship.currentShield + addShd) },
      vfxQueue: [
        ...st.vfxQueue.slice(-14),
        { id: uid('vfx'), kind: 'shield_absorb', value: `+${addShd.toLocaleString()} SHD`, color: '#38bdf8', timestamp: nowMs },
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

    // Discover an undiscovered Blueprint from this Uncharted Planet AND award a real ready-to-equip Ship Part!
    const undiscovered = planet.rewardBlueprintIds.filter((bid) => !st.discoveredBlueprints.includes(bid));
    const chosenBpId =
      undiscovered.length > 0
        ? undiscovered[0]
        : planet.rewardBlueprintIds[Math.floor(Math.random() * planet.rewardBlueprintIds.length)];
    const chosenBp = PART_BLUEPRINT_MAP[chosenBpId];

    const nextDiscovered = st.discoveredBlueprints.includes(chosenBpId)
      ? st.discoveredBlueprints
      : [...st.discoveredBlueprints, chosenBpId];

    const droppedPart: OwnedShipPart | null = chosenBp
      ? {
          uid: uid('part'),
          blueprintId: chosenBp.id,
          family: chosenBp.family,
          rarity: chosenBp.rarity,
          enhanceLevel: undiscovered.length > 0 ? 1 : 0,
          obtainedAt: nowMs,
        }
      : null;

    const nextInv = { ...st.inventory };
    for (const bi of planet.bonusItems) {
      nextInv[bi.itemId] = (nextInv[bi.itemId] ?? 0) + bi.qty;
    }

    sfxEngine.playRareDrop();
    set({
      credits: st.credits + planet.rewardCredits,
      inventory: nextInv,
      discoveredBlueprints: nextDiscovered,
      ownedParts: droppedPart ? [droppedPart, ...st.ownedParts] : st.ownedParts,
      exploredPlanets: st.exploredPlanets.includes(planetId) ? st.exploredPlanets : [...st.exploredPlanets, planetId],
      planetCooldowns: { ...st.planetCooldowns, [planetId]: nowMs + 10 * 60 * 1000 }, // 10 min cooldown
      rareDropBanner: chosenBp
        ? {
            id: uid('rare'),
            title: `${chosenBp.name} (Blueprint + 3D Part!)`,
            subtitle: `Discovered on ${planet.name.replace('??? ', '')}`,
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
          text: `UNCHARTED WORLD CLEARED: +${planet.rewardCredits.toLocaleString()} CR & ${chosenBp?.name ?? 'Blueprint'}!`,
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

  sellItem: (itemId, qty) => {
    const st = get();
    const item = ITEMS[itemId];
    const have = st.inventory[itemId] ?? 0;
    const count = Math.min(have, qty);
    if (!item || count <= 0) return;
    const earned = item.sellValue * count;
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
  },

  buyMarketItem: (itemId, qty) => {
    const st = get();
    const item = ITEMS[itemId];
    if (!item || qty <= 0) return;
    const cost = Math.round(item.sellValue * 3.5) * qty;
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
  },

  claimMission: (missionId) => {
    const st = get();
    if (st.claimedMissions.includes(missionId)) return;
    const m = MISSIONS.find((x) => x.id === missionId);
    if (!m) return;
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
    get().saveGame();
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
    const gainedCr = Math.round(anom.rewardCredits * shipStats.lootBonusMult);
    const gainedXp = Math.round(anom.rewardXp * shipStats.xpMult);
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
    const shipStats = st.getShipComputedStats();
    let changed = false;

    let credits = st.credits;
    let inventory = st.inventory;
    let skills = st.skills;
    let ship = st.ship;
    let activeSkillTask = st.activeSkillTask;
    let activeCombat = st.activeCombat;
    let enemyKillCounts = st.enemyKillCounts;
    let highestSectorBossCleared = st.highestSectorBossCleared;
    let bounty = st.bounty;
    let stats = st.stats;
    let lootPopups = st.lootPopups;
    let stageLootDrops = st.stageLootDrops;
    let rareDropBanner = st.rareDropBanner;
    let vfxQueue = st.vfxQueue;
    let telemetry = st.telemetry;
    let unlockedAchievements = st.unlockedAchievements;
    let sectorAnomalies = st.sectorAnomalies;
    let nextAnomalyAt = st.nextAnomalyAt;
    let escortDrones = st.escortDrones;
    let overdriveCharge = st.overdriveCharge;
    let resonanceCharge = st.resonanceCharge;
    let discoveredBlueprints = st.discoveredBlueprints;
    let ownedParts = st.ownedParts;
    let screenShakeUntil = st.screenShakeUntil;
    const burstChargeMult = 1 + (st.ascensionPerks?.asc_overdrive_charge ?? 0) * 0.25;

    // Live Random Sector Anomaly Lifecycle (expire old ones & spawn fresh ones every 40-65s!)
    const filteredAnoms = sectorAnomalies.filter((a) => a.expiresAt > nowMs);
    if (filteredAnoms.length !== sectorAnomalies.length) {
      sectorAnomalies = filteredAnoms;
      changed = true;
    }
    if (nowMs >= nextAnomalyAt && sectorAnomalies.length < 2) {
      const highestUnlocked = Math.min(25, highestSectorBossCleared + 1);
      const fresh = createRandomAnomaly(highestUnlocked, nowMs, sectorAnomalies.map((a) => a.sectorId));
      sectorAnomalies = [...sectorAnomalies, fresh];
      nextAnomalyAt = nowMs + 42000 + Math.floor(Math.random() * 24000);
      changed = true;
    }

    // Prune expired loot popups, stage drops & old telemetry (>10 min)
    if (lootPopups.some((p) => nowMs - p.createdAt > 3600)) {
      lootPopups = lootPopups.filter((p) => nowMs - p.createdAt <= 3600);
      changed = true;
    }
    if (stageLootDrops.some((d) => nowMs - d.timestamp > 2100)) {
      stageLootDrops = stageLootDrops.filter((d) => nowMs - d.timestamp <= 2100);
      changed = true;
    }
    if (rareDropBanner && nowMs - rareDropBanner.timestamp > 5200) {
      rareDropBanner = null;
      changed = true;
    }
    if (vfxQueue.some((v) => nowMs - v.timestamp > 1400)) {
      vfxQueue = vfxQueue.filter((v) => nowMs - v.timestamp <= 1400);
      changed = true;
    }
    if (telemetry.length > 0 && nowMs - telemetry[0].timestamp > 600000) {
      telemetry = telemetry.filter((t) => nowMs - t.timestamp <= 600000);
      changed = true;
    }

    // Passive shield regen outside combat
    if (!activeCombat && ship.currentShield < shipStats.maxShield) {
      ship = {
        ...ship,
        currentShield: Math.min(shipStats.maxShield, ship.currentShield + shipStats.shieldRegenPerSec * dtSec),
      };
      changed = true;
    }
    if (!activeCombat && ship.currentHp < shipStats.maxHp) {
      ship = {
        ...ship,
        currentHp: Math.min(shipStats.maxHp, ship.currentHp + shipStats.maxHp * 0.04 * dtSec),
      };
      changed = true;
    }

    // ==================== 1. ACTIVE SKILL EXECUTION (100% BAR GUARANTEE) ====================
    if (activeSkillTask) {
      changed = true;
      const skillDef = SKILL_MAP[activeSkillTask.skillId];
      const actionDef = skillDef?.actions.find((a) => a.id === activeSkillTask!.actionId);
      if (skillDef && actionDef) {
        const dynamicDuration = Math.max(0.65, actionDef.baseTime / shipStats.actionSpeedMult);

        // If currently holding the crisp 100% completion flash pulse, wait until pulse ends before resetting to 0%
        if (activeSkillTask.pulseUntil > nowMs) {
          // Hold visually at 100%
        } else {
          const nextElapsed = activeSkillTask.elapsed + dtSec;
          if (nextElapsed >= dynamicDuration) {
            // Check input costs before completing
            let canAfford = true;
            if (actionDef.inputs) {
              for (const c of actionDef.inputs) {
                if ((inventory[c.itemId] ?? 0) < c.qty) canAfford = false;
              }
            }

            if (!canAfford) {
              activeSkillTask = null;
              lootPopups = [
                ...lootPopups.slice(-5),
                { id: uid('pop'), text: `Stopped ${actionDef.name}: Out of materials`, color: '#f87171', createdAt: nowMs },
              ];
            } else {
              // Consume inputs
              const itemsConsumed: Record<string, number> = {};
              const itemsGained: Record<string, number> = {};
              inventory = { ...inventory };
              if (actionDef.inputs) {
                for (const c of actionDef.inputs) {
                  inventory[c.itemId] = (inventory[c.itemId] ?? 0) - c.qty;
                  itemsConsumed[c.itemId] = (itemsConsumed[c.itemId] ?? 0) + c.qty;
                }
              }

              // Award output (+ double output chance from Drone/Mining modules)
              const isDouble = Math.random() < shipStats.doubleOutputChance;
              if (actionDef.outputItemId) {
                const qty = (actionDef.outputQty ?? 1) * (isDouble ? 2 : 1);
                inventory[actionDef.outputItemId] = (inventory[actionDef.outputItemId] ?? 0) + qty;
                itemsGained[actionDef.outputItemId] = (itemsGained[actionDef.outputItemId] ?? 0) + qty;
              }
              if (actionDef.bonusDropId && Math.random() < (actionDef.bonusDropChance ?? 0) * shipStats.lootBonusMult) {
                inventory[actionDef.bonusDropId] = (inventory[actionDef.bonusDropId] ?? 0) + 1;
                itemsGained[actionDef.bonusDropId] = (itemsGained[actionDef.bonusDropId] ?? 0) + 1;
              }

              // Award XP, Mastery & Credits
              const gainedXp = Math.round(actionDef.xp * shipStats.xpMult);
              const gainedCr = Math.round(actionDef.creditsReward * shipStats.lootBonusMult);
              credits += gainedCr;

              const prevSp = skills[skillDef.id];
              const nextXp = prevSp.xp + gainedXp;
              const nextLvl = levelFromXp(nextXp);
              const leveledUp = nextLvl > prevSp.level;

              skills = {
                ...skills,
                [skillDef.id]: {
                  xp: nextXp,
                  level: nextLvl,
                  masteryPoolXp: prevSp.masteryPoolXp + actionDef.masteryXp,
                  actionMastery: {
                    ...prevSp.actionMastery,
                    [actionDef.id]: (prevSp.actionMastery[actionDef.id] ?? 0) + actionDef.masteryXp,
                  },
                },
              };

              stats = {
                ...stats,
                totalActionsCompleted: stats.totalActionsCompleted + 1,
                totalCreditsEarned: stats.totalCreditsEarned + gainedCr,
              };

              telemetry = [
                ...telemetry,
                {
                  timestamp: nowMs,
                  xpGained: gainedXp,
                  creditsGained: gainedCr,
                  damageDealt: 0,
                  itemsGained,
                  itemsConsumed,
                },
              ];

              const outDef = actionDef.outputItemId ? ITEMS[actionDef.outputItemId] : null;
              const outName = outDef ? outDef.name : actionDef.name;
              const outQty = actionDef.outputItemId ? itemsGained[actionDef.outputItemId] : 1;

              // Routine resource drops animate directly on the live stage (no redundant top-right spam);
              // only push top-right banner for Level Ups or Double Yields!
              if (leveledUp) {
                lootPopups = [
                  ...lootPopups.slice(-2),
                  {
                    id: uid('pop'),
                    text: `LEVEL UP! ${skillDef.name} Lv ${nextLvl}`,
                    color: '#f6c445',
                    createdAt: nowMs,
                  },
                ];
              } else if (isDouble) {
                lootPopups = [
                  ...lootPopups.slice(-2),
                  {
                    id: uid('pop'),
                    text: `2× BONUS YIELD: +${outQty} ${outName}`,
                    color: '#f6c445',
                    createdAt: nowMs,
                  },
                ];
              }

              // Emit floating stage drop-loot animations for EVERY gained resource & credit!
              const newDrops: StageLootDrop[] = [];
              for (const [iid, q] of Object.entries(itemsGained)) {
                const idef = ITEMS[iid];
                if (!idef) continue;
                newDrops.push({
                  id: uid('sdrop'),
                  itemId: iid,
                  label: idef.name,
                  qty: q,
                  rarity: idef.rarity,
                  color: idef.color,
                  source: 'skill',
                  skillId: skillDef.id,
                  timestamp: nowMs,
                });
                if (idef.rarity === 'rare' || idef.rarity === 'epic' || idef.rarity === 'legendary') {
                  rareDropBanner = {
                    id: uid('rare'),
                    itemId: iid,
                    title: idef.name,
                    subtitle: `Acquired from ${skillDef.name} · ${actionDef.name}`,
                    rarity: idef.rarity,
                    color: idef.color,
                    qty: q,
                    timestamp: nowMs,
                  };
                  sfxEngine.playRareDrop();
                }
              }
              if (gainedCr > 0) {
                newDrops.push({
                  id: uid('sdrop'),
                  label: 'CR',
                  qty: gainedCr,
                  rarity: 'common',
                  color: '#e5b94c',
                  source: 'skill',
                  skillId: skillDef.id,
                  timestamp: nowMs + 80,
                });
              }
              stageLootDrops = [...stageLootDrops.slice(-18), ...newDrops];
              sfxEngine.playLootPop();

              vfxQueue = [
                ...vfxQueue.slice(-14),
                {
                  id: uid('vfx'),
                  kind: leveledUp ? 'level_up' : 'skill_complete',
                  value: leveledUp ? `${skillDef.shortName} LV ${nextLvl}!` : `+${gainedXp} XP`,
                  color: leveledUp ? '#fbbf24' : skillDef.accent,
                  skillId: skillDef.id,
                  timestamp: nowMs,
                },
              ];

              if (leveledUp) sfxEngine.playUpgrade();
              else if (skillDef.category === 'extraction') sfxEngine.playComplete('mining');
              else if (skillDef.category === 'fabrication') sfxEngine.playComplete('forge');
              else sfxEngine.playComplete('scan');

              const nextSkillSessionItems = { ...(activeSkillTask.sessionItems ?? {}) };
              for (const [iid, q] of Object.entries(itemsGained)) {
                nextSkillSessionItems[iid] = (nextSkillSessionItems[iid] ?? 0) + q;
              }
              const latestSkillDrop = newDrops.find((d) => Boolean(d.itemId)) ?? newDrops[0];

              resonanceCharge = Math.min(100, resonanceCharge + 14 * burstChargeMult);
              if (leveledUp && nextLvl % 10 === 0) {
                screenShakeUntil = nowMs + 280;
                lootPopups = [
                  ...lootPopups.slice(-4),
                  { id: uid('pop'), text: `RANK ${nextLvl} MILESTONE: ${skillDef.name.toUpperCase()}!`, color: '#f6c445', createdAt: nowMs },
                ];
              }

              // Hold 100% completion pulse for 155ms BEFORE resetting elapsed cleanly to 0!
              activeSkillTask = {
                ...activeSkillTask,
                elapsed: 0,
                duration: dynamicDuration,
                pulseUntil: nowMs + 155,
                reconStage: (activeSkillTask.reconStage + 1) % 3,
                sessionCycles: (activeSkillTask.sessionCycles ?? 0) + 1,
                sessionXp: (activeSkillTask.sessionXp ?? 0) + gainedXp,
                sessionCredits: (activeSkillTask.sessionCredits ?? 0) + gainedCr,
                sessionItems: nextSkillSessionItems,
                lastDrop: latestSkillDrop
                  ? {
                      itemId: latestSkillDrop.itemId,
                      label: latestSkillDrop.label,
                      qty: latestSkillDrop.qty,
                      color: latestSkillDrop.color,
                    }
                  : activeSkillTask.lastDrop,
              };
            }
          } else {
            activeSkillTask = {
              ...activeSkillTask,
              elapsed: nextElapsed,
              duration: dynamicDuration,
            };
          }
        }
      }
    }

    // ==================== 2. ACTIVE SECTOR COMBAT (100% ATTACK BARS + BOSS PHASES) ====================
    if (activeCombat && !activeCombat.paused) {
      changed = true;
      const enemy = ENEMY_MAP[activeCombat.enemyId];
      if (enemy) {
        let c = { ...activeCombat, playerAttackInterval: shipStats.attackInterval };

        // Shield regen during combat
        if (ship.currentShield < shipStats.maxShield) {
          ship = {
            ...ship,
            currentShield: Math.min(shipStats.maxShield, ship.currentShield + shipStats.shieldRegenPerSec * dtSec),
          };
        }

        // Handle Enemy Respawn Delay (2.4s standard / 3.2s Boss) so defeated enemies explode, vanish,
        // and the next hostile warps cleanly into the arena instead of appearing instantaneously!
        if (c.respawnTimer > 0) {
          const nextTimer = Math.max(0, c.respawnTimer - dtSec);
          c.respawnTimer = nextTimer;
          c.playerAttackElapsed = 0;
          c.enemyAttackElapsed = 0;
          if (nextTimer <= 0) {
            c.enemyHp = enemy.maxHp;
            c.enemyShield = enemy.maxShield;
            c.enemyPhaseIndex = 0;
          }
          activeCombat = c;
        } else {
        // Player Attack Bar (100% pulse guarantee)
        if (c.playerPulseUntil <= nowMs) {
          const nextP = c.playerAttackElapsed + dtSec;
          if (nextP >= c.playerAttackInterval) {
            // Consume directive Photonic Charge Cells occasionally
            if ((st.directives.precisionLock || st.directives.aegisHarmonic || st.directives.salvageOverride) && (inventory.solar_cell_charge ?? 0) > 0 && Math.random() < 0.25) {
              inventory = { ...inventory, solar_cell_charge: Math.max(0, (inventory.solar_cell_charge ?? 0) - 1) };
            }

            const weaknessMult = st.combatStyle === enemy.weakness ? 1.25 : 1.0;
            const isCrit = Math.random() < shipStats.critChance;
            const rawDmg = shipStats.attackPower * weaknessMult * (0.88 + Math.random() * 0.24) * (isCrit ? 1.65 : 1.0);
            const dmg = Math.max(1, Math.round(rawDmg - enemy.defense * 0.22));

            let remDmg = dmg;
            let nextEShield = c.enemyShield;
            if (nextEShield > 0) {
              const absorbed = Math.min(nextEShield, remDmg);
              nextEShield -= absorbed;
              remDmg -= absorbed;
            }
            const nextEHp = Math.max(0, c.enemyHp - remDmg);

            // Check Boss Phase Transitions (66% and 33% HP)
            let nextPhase = c.enemyPhaseIndex;
            if (enemy.isBoss && enemy.phases) {
              const pct = nextEHp / c.enemyMaxHp;
              if (pct <= 0.33 && nextPhase < 2) {
                nextPhase = 2;
                vfxQueue = [...vfxQueue.slice(-14), { id: uid('vfx'), kind: 'boss_phase', value: enemy.phases[2], color: '#f43f5e', timestamp: nowMs }];
              } else if (pct <= 0.66 && nextPhase < 1) {
                nextPhase = 1;
                vfxQueue = [...vfxQueue.slice(-14), { id: uid('vfx'), kind: 'boss_phase', value: enemy.phases[1], color: '#fbbf24', timestamp: nowMs }];
              }
            }

            stats = { ...stats, totalDamageDealt: stats.totalDamageDealt + dmg };
            overdriveCharge = Math.min(100, overdriveCharge + (isCrit ? 16 : 11) * burstChargeMult);
            if (isCrit) screenShakeUntil = nowMs + 140;
            sfxEngine.playWeaponFire(isCrit);
            vfxQueue = [
              ...vfxQueue.slice(-14),
              {
                id: uid('vfx'),
                kind: isCrit ? 'player_crit' : 'player_hit',
                value: `${dmg}${isCrit ? '!' : ''}`,
                color: isCrit ? '#fbbf24' : '#22d3ee',
                timestamp: nowMs,
              },
            ];

            c.enemyHp = nextEHp;
            c.enemyShield = nextEShield;
            c.enemyPhaseIndex = nextPhase;
            c.playerAttackElapsed = 0;
            c.playerPulseUntil = nowMs + 145;

            telemetry = [
              ...telemetry,
              { timestamp: nowMs, xpGained: 0, creditsGained: 0, damageDealt: dmg, itemsGained: {}, itemsConsumed: {} },
            ];

            // Enemy Defeated!
            if (c.enemyHp <= 0) {
              sfxEngine.playExplosion();
              const gainedCr = Math.round(enemy.creditsReward * shipStats.lootBonusMult);
              const gainedXp = Math.round(enemy.xpReward * shipStats.xpMult);
              credits += gainedCr;

              // Grant XP to active weapon style + Hull + Shields
              const styleSkillId =
                st.combatStyle === 'kinetic'
                  ? 'kinetic_ballistics'
                  : st.combatStyle === 'energy'
                  ? 'directed_energy'
                  : st.combatStyle === 'ordnance'
                  ? 'ordnance_missiles'
                  : 'drone_warfare';

              skills = { ...skills };
              for (const [sid, frac] of [
                [styleSkillId, 0.55],
                ['hull_integrity', 0.25],
                ['deflector_shields', 0.20],
              ] as const) {
                const sp = skills[sid];
                const add = Math.max(1, Math.round(gainedXp * frac));
                const nxp = sp.xp + add;
                skills[sid] = { ...sp, xp: nxp, level: levelFromXp(nxp) };
              }

              // Roll enemy drops
              const itemsGained: Record<string, number> = {};
              inventory = { ...inventory };
              const combatDrops: StageLootDrop[] = [];
              for (const drop of enemy.drops) {
                if (Math.random() <= Math.min(1, drop.chance * shipStats.lootBonusMult)) {
                  const qty = drop.minQty + Math.floor(Math.random() * (drop.maxQty - drop.minQty + 1));
                  inventory[drop.itemId] = (inventory[drop.itemId] ?? 0) + qty;
                  itemsGained[drop.itemId] = (itemsGained[drop.itemId] ?? 0) + qty;
                  const idef = ITEMS[drop.itemId];
                  if (idef) {
                    combatDrops.push({
                      id: uid('cdrop'),
                      itemId: drop.itemId,
                      label: idef.name,
                      qty,
                      rarity: idef.rarity,
                      color: idef.color,
                      source: 'combat',
                      timestamp: nowMs,
                    });
                    if (idef.rarity === 'rare' || idef.rarity === 'epic' || idef.rarity === 'legendary') {
                      rareDropBanner = {
                        id: uid('rare'),
                        itemId: drop.itemId,
                        title: idef.name,
                        subtitle: enemy.isBoss ? `SECTOR BOSS LOOT • ${enemy.name}` : `Rare Salvage from ${enemy.name}`,
                        rarity: idef.rarity,
                        color: idef.color,
                        qty,
                        timestamp: nowMs,
                      };
                      sfxEngine.playRareDrop();
                    }
                  }
                }
              }
              combatDrops.push({
                id: uid('cdrop'),
                label: 'CR',
                qty: gainedCr,
                rarity: 'common',
                color: '#e5b94c',
                source: 'combat',
                timestamp: nowMs + 60,
              });
              stageLootDrops = [...stageLootDrops.slice(-18), ...combatDrops];

              // Accumulate live session combat tally for the floating Combat Mini-HUD!
              const nextSessionItems = { ...(c.sessionItems ?? {}) };
              for (const [itemId, q] of Object.entries(itemsGained)) {
                nextSessionItems[itemId] = (nextSessionItems[itemId] ?? 0) + q;
              }
              c.sessionKills = (c.sessionKills ?? 0) + 1;
              c.sessionCredits = (c.sessionCredits ?? 0) + gainedCr;
              c.sessionItems = nextSessionItems;
              const bestDrop = combatDrops.find((d) => Boolean(d.itemId)) ?? combatDrops[0];
              if (bestDrop) {
                c.lastLootDrop = {
                  itemId: bestDrop.itemId,
                  label: bestDrop.label,
                  qty: bestDrop.qty,
                  color: bestDrop.color,
                  killedName: enemy.name,
                };
              }

              // Track sequential unlock kills & Boss clear
              enemyKillCounts = {
                ...enemyKillCounts,
                [enemy.id]: (enemyKillCounts[enemy.id] ?? 0) + 1,
              };
              const wasFirstKill = enemyKillCounts[enemy.id] === 1;
              if (enemy.isBoss && enemy.sectorId > highestSectorBossCleared) {
                highestSectorBossCleared = enemy.sectorId;
              }

              // Check Bounty Contract progress
              if (bounty.enemyId === enemy.id) {
                const nextCount = bounty.currentCount + 1;
                if (nextCount >= bounty.targetCount) {
                  credits += bounty.rewardCredits;
                  const bSp = skills.bounty_hunting;
                  const bXp = bSp.xp + Math.round(gainedXp * 1.4);
                  skills.bounty_hunting = { ...bSp, xp: bXp, level: levelFromXp(bXp) };
                  lootPopups = [
                    ...lootPopups.slice(-5),
                    { id: uid('pop'), text: `BOUNTY COMPLETE! +${bounty.rewardCredits.toLocaleString()} CR`, color: '#fbbf24', createdAt: nowMs },
                  ];
                  // Roll next bounty from unlocked non-boss enemies
                  const nextEnemyId = enemy.orderIndex < 5 ? `s${enemy.sectorId}_e${enemy.orderIndex + 2}` : enemy.id;
                  const chosen = ENEMY_MAP[nextEnemyId] ? nextEnemyId : enemy.id;
                  bounty = {
                    enemyId: chosen,
                    targetCount: 5 + Math.min(15, Math.floor(stats.totalEnemiesDefeated / 4)),
                    currentCount: 0,
                    rewardCredits: Math.round((ENEMY_MAP[chosen]?.creditsReward ?? 50) * 6),
                  };
                } else {
                  bounty = { ...bounty, currentCount: nextCount };
                }
              }

              stats = {
                ...stats,
                totalEnemiesDefeated: stats.totalEnemiesDefeated + 1,
                totalBossesDefeated: stats.totalBossesDefeated + (enemy.isBoss ? 1 : 0),
                totalCreditsEarned: stats.totalCreditsEarned + gainedCr,
              };

              telemetry = [
                ...telemetry,
                { timestamp: nowMs, xpGained: gainedXp, creditsGained: gainedCr, damageDealt: 0, itemsGained, itemsConsumed: {} },
              ];

              const unlockNotice = wasFirstKill
                ? enemy.isBoss
                  ? ` SECTOR ${enemy.sectorId + 1} JUMP GATE UNLOCKED!`
                  : ` NEXT HOSTILE UNLOCKED!`
                : '';

              // Only trigger top-right banner on major combat unlocks / bosses (routine drops animate on battle stage!)
              if (wasFirstKill || enemy.isBoss) {
                lootPopups = [
                  ...lootPopups.slice(-2),
                  {
                    id: uid('pop'),
                    text: enemy.isBoss
                      ? `BOSS DEFEATED: ${enemy.name}! SECTOR ${enemy.sectorId + 1} OPEN!`
                      : `NEW HOSTILE UNLOCKED IN SECTOR ${String(enemy.sectorId).padStart(2, '0')}!`,
                    color: '#f6c445',
                    createdAt: nowMs,
                  },
                ];
              }

              vfxQueue = [
                ...vfxQueue.slice(-14),
                { id: uid('vfx'), kind: 'enemy_kill', value: enemy.isBoss ? 'BOSS DESTROYED!' : 'TARGET DESTROYED', color: '#fbbf24', timestamp: nowMs },
              ];

              c.combatLog = [
                {
                  id: uid('clog'),
                  text: `Destroyed ${enemy.name}! +${gainedXp} XP, +${gainedCr} CR.${unlockNotice}`,
                  color: '#4ade80',
                  time: new Date().toLocaleTimeString(),
                },
                ...c.combatLog.slice(0, 24),
              ];

              // Boss Kill Bonus: Chance to drop an actual Rare/Epic/Legendary 3D Ship Part & Discover New Blueprints!
              if (enemy.isBoss) {
                screenShakeUntil = nowMs + 420;
                const dropTier = enemy.sectorId >= 18 ? 'legendary' : enemy.sectorId >= 8 ? 'epic' : 'rare';
                const pool = SHIP_PART_BLUEPRINTS.filter((b) => b.rarity === dropTier);
                if (pool.length > 0 && (wasFirstKill || Math.random() < 0.35)) {
                  const undiscovered = pool.filter((b) => !discoveredBlueprints.includes(b.id));
                  const picked = undiscovered.length > 0 ? undiscovered[0] : pool[Math.floor(Math.random() * pool.length)];
                  if (!discoveredBlueprints.includes(picked.id)) {
                    discoveredBlueprints = [...discoveredBlueprints, picked.id];
                  }
                  const droppedPart: OwnedShipPart = {
                    uid: uid('part'),
                    blueprintId: picked.id,
                    family: picked.family,
                    rarity: picked.rarity,
                    enhanceLevel: wasFirstKill ? 1 : 0,
                    obtainedAt: nowMs,
                  };
                  ownedParts = [droppedPart, ...ownedParts];
                  rareDropBanner = {
                    id: uid('rare'),
                    title: `${picked.name} (3D Ship Part!)`,
                    subtitle: `Looted from ${enemy.name} — Equip in 3D Ship Builder!`,
                    rarity: picked.rarity === 'omega' ? 'legendary' : (picked.rarity as 'rare' | 'epic' | 'legendary'),
                    color: RARITY_META[picked.rarity].color,
                    qty: 1,
                    timestamp: nowMs,
                  };
                }
              }

              // Auto-Advance to Next Unlocked Hostile if Ascension Auto-Advance AI Perk is active!
              if (wasFirstKill && (st.ascensionPerks?.asc_auto_advance ?? 0) > 0 && !enemy.isBoss) {
                const sec = SECTORS.find((s) => s.id === enemy.sectorId);
                const nextEn = sec?.enemies[enemy.orderIndex + 1];
                if (nextEn) {
                  c.enemyId = nextEn.id;
                  c.enemyMaxHp = nextEn.maxHp;
                  c.enemyMaxShield = nextEn.maxShield;
                  c.enemyAttackInterval = nextEn.attackInterval;
                }
              }

              // Trigger Respawn Delay (enemy stays destroyed for 2.4s / Boss 3.2s before next hostile warps in!)
              c.enemyHp = 0;
              c.enemyShield = 0;
              c.enemyPhaseIndex = 0;
              c.playerAttackElapsed = 0;
              c.enemyAttackElapsed = 0;
              c.respawnDuration = enemy.isBoss ? 3.2 : 2.4;
              c.respawnTimer = c.respawnDuration;
            }
          } else {
            c.playerAttackElapsed = nextP;
          }
        }

        // Enemy Attack Bar (only fires if enemy is alive & not respawning!)
        if (c.respawnTimer > 0) {
          activeCombat = c;
        } else if (c.enemyPulseUntil <= nowMs) {
          const nextE = c.enemyAttackElapsed + dtSec;
          if (nextE >= c.enemyAttackInterval) {
            const phaseBoost = 1 + c.enemyPhaseIndex * 0.18;
            const rawEDmg = enemy.attackPower * phaseBoost * (0.85 + Math.random() * 0.3);
            const finalDmg = Math.max(1, Math.round(rawEDmg - shipStats.defense * 0.25));

            let rem = finalDmg;
            let curShield = ship.currentShield;
            let curHp = ship.currentHp;
            if (curShield > 0) {
              const abs = Math.min(curShield, rem);
              curShield -= abs;
              rem -= abs;
            }
            curHp = Math.max(0, curHp - rem);

            // Auto-Repair check (Melvor Auto-Eat)
            const repairItem = ITEMS[st.equippedRepairItemId];
            if (
              curHp > 0 &&
              curHp / shipStats.maxHp <= st.autoRepairThresholdPct / 100 &&
              repairItem?.healAmount &&
              (inventory[st.equippedRepairItemId] ?? 0) > 0
            ) {
              inventory = {
                ...inventory,
                [st.equippedRepairItemId]: (inventory[st.equippedRepairItemId] ?? 0) - 1,
              };
              curHp = Math.min(shipStats.maxHp, curHp + repairItem.healAmount);
              sfxEngine.playRepair();
              vfxQueue = [
                ...vfxQueue.slice(-14),
                { id: uid('vfx'), kind: 'repair', value: `AUTO +${repairItem.healAmount}`, color: '#4ade80', timestamp: nowMs },
              ];
            }

            ship = { ...ship, currentHp: curHp, currentShield: curShield };
            sfxEngine.playEnemyHit();
            vfxQueue = [
              ...vfxQueue.slice(-14),
              {
                id: uid('vfx'),
                kind: rem === 0 ? 'shield_absorb' : 'enemy_hit',
                value: rem === 0 ? `SHIELD -${finalDmg}` : `-${finalDmg}`,
                color: rem === 0 ? '#38bdf8' : '#f43f5e',
                timestamp: nowMs,
              },
            ];

            c.enemyAttackElapsed = 0;
            c.enemyPulseUntil = nowMs + 145;

            if (curHp <= 0) {
              // Emergency Warp Retreat — zero permanent item loss, respawn at 50% hull
              c.combatLog = [
                {
                  id: uid('clog'),
                  text: `Hull critical! Emergency Warp engaged — retreated safely to Drydock.`,
                  color: '#f43f5e',
                  time: new Date().toLocaleTimeString(),
                },
                ...c.combatLog.slice(0, 24),
              ];
              ship = { ...ship, currentHp: Math.round(shipStats.maxHp * 0.5), currentShield: shipStats.maxShield };
              activeCombat = null;
            } else {
              activeCombat = c;
            }
          } else {
            c.enemyAttackElapsed = nextE;
            activeCombat = c;
          }
        } else {
          activeCombat = c;
        }
        } // end else (not respawning)
      }
    }

    // ==================== 2.5 PARALLEL AUTOMATED ESCORT DRONES (MULTI-TASKING!) ====================
    if (escortDrones.length > 0) {
      const droneEff = 0.72 + Math.min(0.45, (skills.drone_warfare?.level ?? 1) * 0.005);
      const nextDrones: EscortDroneSlot[] = [];
      let droneUpdated = false;
      for (const dr of escortDrones) {
        const dSk = SKILL_MAP[dr.skillId];
        const dAct = dSk?.actions.find((a) => a.id === dr.actionId);
        if (!dSk || !dAct) continue;
        const dDur = Math.max(0.85, dAct.baseTime / (shipStats.actionSpeedMult * droneEff));
        const nextEl = dr.elapsed + dtSec;
        if (nextEl >= dDur) {
          // Check material inputs if any
          const canPay = !dAct.inputs || dAct.inputs.every((c) => (inventory[c.itemId] ?? 0) >= c.qty);
          if (canPay) {
            droneUpdated = true;
            inventory = { ...inventory };
            if (dAct.inputs) {
              for (const c of dAct.inputs) inventory[c.itemId] = Math.max(0, (inventory[c.itemId] ?? 0) - c.qty);
            }
            const gXp = Math.round(dAct.xp * shipStats.xpMult);
            const gCr = Math.round(dAct.creditsReward * shipStats.lootBonusMult);
            credits += gCr;
            const prevSp = skills[dSk.id];
            const nxp = (prevSp?.xp ?? 0) + gXp;
            skills = {
              ...skills,
              [dSk.id]: { ...prevSp, xp: nxp, level: levelFromXp(nxp), masteryPoolXp: (prevSp?.masteryPoolXp ?? 0) + dAct.masteryXp },
            };
            if (dAct.outputItemId) {
              const outQ = (dAct.outputQty ?? 1) * (Math.random() < shipStats.doubleOutputChance ? 2 : 1);
              inventory[dAct.outputItemId] = (inventory[dAct.outputItemId] ?? 0) + outQ;
            }
            stats = {
              ...stats,
              totalActionsCompleted: stats.totalActionsCompleted + 1,
              totalCreditsEarned: stats.totalCreditsEarned + gCr,
            };
            nextDrones.push({ ...dr, elapsed: 0, duration: dDur, sessionCycles: dr.sessionCycles + 1 });
          } else {
            nextDrones.push({ ...dr, elapsed: 0, duration: dDur });
          }
        } else {
          droneUpdated = true;
          nextDrones.push({ ...dr, elapsed: nextEl, duration: dDur });
        }
      }
      if (droneUpdated) {
        escortDrones = nextDrones;
        changed = true;
      }
    }

    // ==================== 3. ACHIEVEMENT CHECKS (STEAMWORKS SYNC) ====================
    if (changed) {
      const checkProxy = {
        stats,
        highestSectorBossCleared,
        ship,
        unlockedSkillCount: SKILLS.filter((sk) => {
          const req = sk.unlockReq;
          if (req.type === 'starter') return true;
          if (req.type === 'skill_level' && req.skillId && req.level) return (skills[req.skillId]?.level ?? 1) >= req.level;
          if (req.type === 'sector_boss' && req.sectorId) return highestSectorBossCleared >= req.sectorId;
          if (req.type === 'hull_tier' && req.hullTier) return ship.hullTier >= req.hullTier;
          return false;
        }).length,
        totalSkillLevel: Object.values(skills).reduce((a, b) => a + b.level, 0),
      };

      for (const ach of ACHIEVEMENTS) {
        if (!unlockedAchievements.includes(ach.id) && ach.check(checkProxy)) {
          unlockedAchievements = [...unlockedAchievements, ach.id];
          credits += ach.rewardCredits;
          lootPopups = [
            ...lootPopups.slice(-5),
            { id: uid('pop'), text: `ACHIEVEMENT: ${ach.title} (+${ach.rewardCredits.toLocaleString()} CR)`, color: '#fbbf24', createdAt: nowMs },
          ];
          const desk = (window as unknown as { starforgeDesktop?: { unlockAchievement: (id: string) => void } }).starforgeDesktop;
          desk?.unlockAchievement(ach.steamId);
        }
      }

      set({
        credits,
        inventory,
        skills,
        ship,
        activeSkillTask,
        activeCombat,
        enemyKillCounts,
        highestSectorBossCleared,
        bounty,
        stats,
        lootPopups,
        stageLootDrops,
        rareDropBanner,
        vfxQueue,
        telemetry,
        unlockedAchievements,
        sectorAnomalies,
        nextAnomalyAt,
        escortDrones,
        overdriveCharge,
        resonanceCharge,
        discoveredBlueprints,
        ownedParts,
        screenShakeUntil,
      });
    }
  },

  saveGame: () => {
    const st = get();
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
      activeSkillTask: st.activeSkillTask ? { skillId: st.activeSkillTask.skillId, actionId: st.activeSkillTask.actionId } : null,
      activeCombatEnemyId: st.activeCombat ? st.activeCombat.enemyId : null,
      enemyKillCounts: st.enemyKillCounts,
      highestSectorBossCleared: st.highestSectorBossCleared,
      claimedMissions: st.claimedMissions,
      unlockedAchievements: st.unlockedAchievements,
      dailyStreak: st.dailyStreak,
      lastDailyClaimDate: st.lastDailyClaimDate,
      starNodes: st.starNodes,
      theme: st.theme,
      showOnboarding: st.showOnboarding,
      stats: { ...st.stats, lastSavedAt: Date.now() },
    });
    try {
      localStorage.setItem(SAVE_KEY, payload);
    } catch {
      // ignore quota
    }
    const desk = (window as unknown as { starforgeDesktop?: { writeSave: (p: string) => void } }).starforgeDesktop;
    desk?.writeSave(payload);
  },

  loadGame: () => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data || data.version !== 1) return;

      const mergedSkills = createInitialSkills();
      if (data.skills) {
        for (const k of Object.keys(mergedSkills)) {
          if (data.skills[k]) mergedSkills[k] = data.skills[k];
        }
      }

      const now = Date.now();
      const awaySec = Math.min(86400, Math.max(0, Math.floor((now - (data.savedAt ?? now)) / 1000)));
      let offlineReport: OfflineReport | null = null;
      let credits = data.credits ?? 150;
      const inventory: Record<string, number> = { ...(data.inventory ?? {}) };

      // 100% accurate offline progression for active skill task!
      if (awaySec >= 20 && data.activeSkillTask?.skillId && data.activeSkillTask?.actionId) {
        const sk = SKILL_MAP[data.activeSkillTask.skillId];
        const act = sk?.actions.find((a) => a.id === data.activeSkillTask.actionId);
        if (sk && act && (!act.inputs || act.inputs.length === 0)) {
          const cycles = Math.floor(awaySec / act.baseTime);
          if (cycles > 0) {
            const xpGained = cycles * act.xp;
            const crGained = cycles * act.creditsReward;
            credits += crGained;
            const sp = mergedSkills[sk.id];
            const nxp = sp.xp + xpGained;
            mergedSkills[sk.id] = { ...sp, xp: nxp, level: levelFromXp(nxp), masteryPoolXp: sp.masteryPoolXp + cycles * act.masteryXp };
            const itemsGained: Record<string, number> = {};
            if (act.outputItemId) {
              const q = cycles * (act.outputQty ?? 1);
              inventory[act.outputItemId] = (inventory[act.outputItemId] ?? 0) + q;
              itemsGained[act.outputItemId] = q;
            }
            offlineReport = {
              secondsAway: awaySec,
              activityName: `${sk.name} · ${act.name}`,
              cyclesCompleted: cycles,
              xpGained,
              creditsGained: crGained,
              enemiesDefeated: 0,
              itemsGained,
            };
          }
        }
      }

      const theme: ThemeMode = data.theme ?? 'deep-space';
      document.body.className = `theme-${theme}`;

      const loadedShip = data.ship
        ? {
            ...get().ship,
            ...data.ship,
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
        dailyStreak: data.dailyStreak ?? 0,
        lastDailyClaimDate: data.lastDailyClaimDate ?? null,
        starNodes: { ...get().starNodes, ...(data.starNodes ?? {}) },
        theme,
        showOnboarding: data.showOnboarding ?? false,
        stats: data.stats ?? get().stats,
        offlineReport,
      });

      if (data.activeSkillTask?.skillId && data.activeSkillTask?.actionId) {
        get().startSkillAction(data.activeSkillTask.skillId, data.activeSkillTask.actionId);
      } else if (data.activeCombatEnemyId) {
        get().startCombat(data.activeCombatEnemyId);
      }
    } catch {
      // ignore corrupted save
    }
  },

  exportSave: () => {
    get().saveGame();
    return localStorage.getItem(SAVE_KEY) ?? '';
  },

  importSave: (json) => {
    try {
      const parsed = JSON.parse(json);
      if (parsed?.version !== 1) return false;
      localStorage.setItem(SAVE_KEY, json);
      get().loadGame();
      return true;
    } catch {
      return false;
    }
  },

  resetSave: () => {
    localStorage.removeItem(SAVE_KEY);
    window.location.reload();
  },
}));

export { XP_TABLE, MAX_SKILL_LEVEL, ALL_ENEMIES };
