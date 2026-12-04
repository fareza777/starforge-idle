export type SkillCategory = 'combat' | 'extraction' | 'fabrication' | 'science' | 'operations';

export type ActiveView =
  | 'starmap'
  | 'skill'
  | 'combat'
  | 'shipyard'
  | 'stronghold'
  | 'cargo'
  | 'market'
  | 'missions'
  | 'achievements'
  | 'codex'
  | 'ascension'
  | 'settings';

export type SceneAnimKind =
  | 'combat_fire'
  | 'mining_laser'
  | 'siphon_beam'
  | 'salvage_claw'
  | 'forge_arc'
  | 'star_scan'
  | 'probe_deploy'
  | 'trade_warp'
  | 'repair_nanites'
  | 'quantum_pulse';

export interface ResourceCost {
  itemId: string;
  qty: number;
}

export interface SkillActionDef {
  id: string;
  skillId: string;
  name: string;
  levelReq: number;
  baseTime: number; // seconds
  xp: number;
  masteryXp: number;
  creditsReward: number;
  inputs?: ResourceCost[];
  /** Alternate salvage-based recipe (fabrication / combat / operations) */
  altInputs?: ResourceCost[];
  /** 0..11 operation tier inside its skill */
  tier: number;
  outputItemId?: string;
  outputQty?: number;
  bonusDropId?: string;
  bonusDropChance?: number;
  propAsset: string;
  animKind: SceneAnimKind;
  flavor: string;
}

export interface SkillUnlockReq {
  type: 'starter' | 'skill_level' | 'sector_boss' | 'hull_tier';
  skillId?: string;
  level?: number;
  sectorId?: number;
  hullTier?: number;
  label: string;
}

export interface SkillDef {
  id: string;
  name: string;
  shortName: string;
  category: SkillCategory;
  accent: string;
  icon: string;
  description: string;
  propAsset: string;
  animKind: SceneAnimKind;
  unlockReq: SkillUnlockReq;
  actions: SkillActionDef[];
}

export interface ItemDef {
  id: string;
  name: string;
  category: 'ore' | 'gas' | 'component' | 'ration' | 'blueprint' | 'artifact' | 'munition';
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  sellValue: number;
  healAmount?: number; // for repair/ration items
  color: string;
  description: string;
}

export interface EnemyDrop {
  itemId: string;
  minQty: number;
  maxQty: number;
  chance: number; // 0..1
}

export interface EnemyDef {
  id: string;
  sectorId: number;
  orderIndex: number; // 0..5 regular, 6 = boss, 99 = ace rival
  isBoss: boolean;
  isRival?: boolean;
  rivalId?: string;
  rivalTier?: number;
  rivalSpeaker?: RadioSpeakerId;
  rivalShipName?: string;
  rivalAdaptation?: string;
  rivalTaunt?: string;
  rivalDebrief?: string;
  name: string;
  title: string;
  level: number;
  maxHp: number;
  maxShield: number;
  attackPower: number;
  attackInterval: number; // seconds
  defense: number;
  xpReward: number;
  creditsReward: number;
  asset: string;
  phases?: string[];
  drops: EnemyDrop[];
  weakness: CombatStyle;
}

export interface SectorDef {
  id: number;
  name: string;
  subtitle: string;
  dangerLevel: string;
  nebulaColors: [string, string, string];
  unlockHullBlueprint?: number;
  enemies: EnemyDef[];
}

export type CombatStyle = 'kinetic' | 'energy' | 'ordnance' | 'drone';
export type CombatStance = 'balanced' | 'overcharge' | 'defensive' | 'evasive';

export type ShipModuleFamily =
  | 'turret'
  | 'missile'
  | 'shield'
  | 'mining'
  | 'armor'
  | 'engine'
  | 'radar'
  | 'drone'
  | 'lance'
  | 'capacitor'
  | 'cargo_pod'
  | 'point_def'
  | 'reactor'
  | 'cloaking';

export interface HullTierDef {
  tier: number;
  name: string;
  classTitle: string;
  asset: string;
  creditsCost: number;
  alloyItemId: string;
  alloyCost: number;
  blueprintItemId?: 'boss_blueprint' | 'omega_blueprint';
  blueprintCost?: number;
  requiredSectorCleared: number; // 0 for T1
  bonuses: {
    maxHp: number;
    maxShield: number;
    attackBonus: number;
    actionSpeedPct: number;
    lootBonusPct: number;
  };
  lore: string;
}

export interface ShipModuleDef {
  family: ShipModuleFamily;
  name: string;
  description: string;
  maxLevel: number;
  baseCredits: number;
  baseAlloyCost: number;
  alloyItemId: string;
  statPerLevelLabel: string;
}

export interface SkillProgress {
  xp: number;
  level: number;
  masteryPoolXp: number;
  actionMastery: Record<string, number>;
}

export interface TelemetryEntry {
  timestamp: number;
  xpGained: number;
  creditsGained: number;
  damageDealt: number;
  itemsGained: Record<string, number>;
  itemsConsumed: Record<string, number>;
}

export interface LootPopup {
  id: string;
  text: string;
  color: string;
  createdAt: number;
}

export interface CombatEventVfx {
  id: string;
  kind: 'player_hit' | 'enemy_hit' | 'player_crit' | 'shield_absorb' | 'repair' | 'skill_complete' | 'boss_phase' | 'enemy_kill' | 'level_up';
  value?: string;
  color: string;
  skillId?: string;
  timestamp: number;
}

export interface MissionDef {
  id: string;
  kind: 'main' | 'side';
  act: number;
  title: string;
  synopsis: string;
  speaker: string;
  speakerRank: string;
  portraitKind: 'engineer' | 'tactical' | 'science' | 'ai_core';
  dialogue: string[];
  completionDialogue: string[];
  requirement: {
    type: 'skill_level' | 'enemy_kills' | 'boss_clear' | 'hull_tier' | 'module_total' | 'total_level';
    targetId?: string;
    targetValue: number;
    label: string;
  };
  rewardCredits: number;
  rewardItems?: ResourceCost[];
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  steamId: string;
  category: 'progression' | 'combat' | 'ship' | 'mastery';
  rewardCredits: number;
  check: (state: any) => boolean;
}

export type ThemeMode = 'deep-space' | 'light-command' | 'tactical-amber';
export type MainViewMode =
  | 'starmap'
  | 'skill'
  | 'combat'
  | 'shipyard'
  | 'stronghold'
  | 'cargo'
  | 'market'
  | 'missions'
  | 'achievements'
  | 'codex'
  | 'ascension'
  | 'settings';

export type PartRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'omega';

export interface ShipPartStats {
  attackFlat?: number;
  attackPct?: number;
  hpFlat?: number;
  hpPct?: number;
  shieldFlat?: number;
  shieldPct?: number;
  defenseFlat?: number;
  critPct?: number;
  speedPct?: number;
  xpPct?: number;
  lootPct?: number;
  doubleOutputPct?: number;
}

export interface ShipPartBlueprint {
  id: string;
  family: ShipModuleFamily;
  name: string;
  rarity: PartRarity;
  visualTier: 1 | 2 | 3; // maps to mod_<family>_<1|2|3>.png & .glb!
  reqHullTier: number;
  discoveredByDefault: boolean;
  sourceHint: string;
  craftCredits: number;
  craftInputs: ResourceCost[];
  stats: ShipPartStats;
  lore: string;
}

export interface SubComponentSelection {
  barrelId: string;
  coreId: string;
  coolingId: string;
  frameId: string;
}

export interface OwnedShipPart {
  uid: string;
  blueprintId: string;
  family: ShipModuleFamily;
  rarity: PartRarity;
  enhanceLevel: number; // +0 .. +10 forged enhancement
  obtainedAt: number;
  /** Dropped by bosses (not crafted): salvages into alloys only, never Credits. */
  looted?: boolean;
  /** Phase 4 Sub-Component Forging fields (optional; standard blueprints omit these). */
  customName?: string;
  customStats?: ShipPartStats;
  customVisualTier?: 1 | 2 | 3;
  subComponents?: SubComponentSelection;
}

export type ShipPaintScheme =
  | 'default'
  | 'titanium_navy'
  | 'obsidian_gold'
  | 'arctic_white'
  | 'crimson_vanguard'
  | 'emerald_aether';

export interface ShipLoadoutPreset {
  id: string;
  name: string;
  hullTier: number;
  paint: ShipPaintScheme;
  equippedParts: Partial<Record<ShipModuleFamily, string>>;
}

export interface EscortDroneSlot {
  slotIndex: number;
  skillId: string;
  actionId: string;
  elapsed: number;
  duration: number;
  sessionCycles: number;
  sessionItems?: Record<string, number>;
  lastDrop?: { itemId?: string; label: string; qty: number; color: string };
}

export interface UnchartedPlanetDef {
  id: string;
  name: string;
  subtitle: string;
  regionIdx: number; // 0 = Frontier, 1 = Mid-Rim, 2 = Omega
  asset: string;
  minSectorCleared: number;
  recommendedPower: number;
  rewardBlueprintIds: string[];
  bonusItems: ResourceCost[];
  rewardCredits: number;
  color: string;
  x: number; // normalized 0..1 on Star-Map canvas
  y: number;
  lore: string;
}

export interface ExpeditionDef {
  id: string;
  name: string;
  subtitle: string;
  durationSec: number;
  minSectorCleared: number;
  rewardCredits: number;
  rewardItems: ResourceCost[];
  rewardBlueprintPool?: string[];
  accent: string;
}

export interface ActiveExpedition {
  id: string;
  defId: string;
  startedAt: number;
  endsAt: number;
}

export interface AscensionPerkDef {
  id: string;
  name: string;
  description: string;
  maxRank: number;
  baseCost: number;
  costStep: number;
  accent: string;
}

export type StartingDoctrineId = 'prospector' | 'vanguard' | 'aegis' | 'recon';

export type FleetEmblemId =
  | 'horizon_delta'
  | 'aegis_hex'
  | 'starforge_ring'
  | 'vector_chevron'
  | 'orbital_compass'
  | 'quantum_prism';

export type GuidedOnboardingStepId =
  | 'mining'
  | 'refining'
  | 'equip'
  | 'forge'
  | 'combat'
  | 'market'
  | 'starmap'
  | 'missions';

export interface GuidedOnboardingState {
  active: boolean;
  storyOpeningDone: boolean;
  miningDone: boolean;
  refiningDone: boolean;
  equipDone: boolean;
  forgeDone: boolean;
  combatDone: boolean;
  marketDone: boolean;
  starmapDone: boolean;
  missionsDone: boolean;
  spotlightMinimized?: boolean;
  /** Tracks steps whose one-time Credit/Item reward has already been granted so replaying the guide never mints duplicate rewards. */
  rewardedSteps?: GuidedOnboardingStepId[];
}

export type RadioSpeakerId =
  | 'aria'
  | 'vex'
  | 'zero_one'
  | 'chief_engineer'
  | 'kestrel'
  | 'ironclad'
  | 'virex'
  | 'halcyon';

export type StasisVaultChoice = null | 'colony_recovery' | 'armada_overclock';

export interface StoryState {
  seenStoryIds: string[];
  activeStoryId: string | null;
  stasisChoice: StasisVaultChoice;
  decodedBlackBoxes: string[];
  claimedFactionSteps: string[];
  defeatedRivalTiers: Record<string, number>;
  completedTrials: string[];
  completedStoryOpStages: string[];
}

export type BarterOutpostId =
  | 'verdant_bio'
  | 'cryo_syndicate'
  | 'salvage_guild'
  | 'precursor_clearing';

export interface TradeConvoySlot {
  slotIndex: number;
  hullTier: number; // retired or unlocked hull T1..T10 assigned as Freighter
  fromSectorId: number;
  toSectorId: number;
  itemId: string;
  escorted: boolean; // attaches wingman escort wing for speed & profit bonus
  progress: number; // 0..1 round-trip progress (0..0.5 outbound, 0.5..1.0 return)
  durationSec: number;
  runsCompleted: number;
  totalCreditsEarned: number;
}

export interface EconomyState {
  outpostStanding: Record<BarterOutpostId, number>;
  completedContracts: Record<string, number>;
  activeEventId: string;
  eventExpiresAt: number;
  convoys: TradeConvoySlot[];
  totalBarterTrades: number;
  totalConvoyCredits: number;
}

export interface NewCampaignConfig {
  name: string;
  registryCode: string;
  emblem: FleetEmblemId;
  doctrine: StartingDoctrineId;
  paint: ShipPaintScheme;
}

// ==================== PHASE 4: TACTICAL COMBAT, ARMADA, REACTOR GRID & AUTOMATION ====================

export type BossSubsystemId = 'hull' | 'shield_core' | 'weapon_array' | 'thrusters';

export interface BossSubsystemState {
  hp: number;
  maxHp: number;
  destroyed: boolean;
}

export type ArmadaRole = 'flagship' | 'wingman_left' | 'wingman_right' | 'freighter' | 'rover_carrier' | 'reserve';

export type ArmadaFormationId = 'spearhead' | 'aegis_phalanx' | 'interceptor_delta' | 'logistics_convoy';

export interface ArmadaShipRecord {
  hullTier: number;
  customName: string;
  role: ArmadaRole;
  paint: ShipPaintScheme;
}

export interface ArmadaState {
  formation: ArmadaFormationId;
  roster: Record<number, ArmadaShipRecord>; // keyed by hullTier 1..10
}

export type ReactorGridCellKind = 'reactor' | 'coolant' | 'capacitor' | 'ammo_feeder' | 'shield_relay';

export interface ReactorGridState {
  /** 5 columns × 4 rows = 20 cells, indexed 0..19 */
  cells: Record<number, ReactorGridCellKind>;
}

export interface AutoChainStep {
  id: string;
  skillId: string;
  actionId: string;
  itemId: string;
  targetQty: number;
  label: string;
}

export interface AutopilotRules {
  autoMatchWeakness: boolean;
  autoTargetSubsystem: boolean;
  autoParryAssist: boolean;
  autoAdvanceQueue: boolean;
}

export interface BossGauntletState {
  gauntletId: string;
  waveIndex: number; // 0..4 (5 bosses back-to-back)
  bossIds: string[];
  startedAt: number;
}

// ==================== PHASE 5: PLANETARY LANDING & 3D HEX-GRID STRONGHOLD BUILDER ====================

export type StrongholdBiomeId = 'frontier' | 'cryo' | 'solar' | 'emerald' | 'void';

export type HexFeatureKind = 'plain' | 'ore_vein' | 'thermal_vent' | 'ancient_vault';

export type StrongholdBuildingKind =
  | 'command_hub'
  | 'extractor'
  | 'reactor'
  | 'refinery'
  | 'shield_pylon'
  | 'railgun_turret'
  | 'orbital_elevator'
  | 'rover_depot';

export interface StrongholdHexTile {
  key: string; // `${q},${r}`
  q: number;
  r: number;
  revealed: boolean;
  feature: HexFeatureKind;
  vaultClaimed?: boolean;
  building?: {
    kind: StrongholdBuildingKind;
    level: number; // 1..5
  };
}

export interface RoverMissionState {
  targetKey: string;
  mode: 'scout' | 'excavate';
  elapsed: number;
  duration: number;
}

export interface StrongholdSiegeState {
  waveNumber: number;
  totalRaiders: number;
  raidersRemaining: number;
  raiderHp: number;
  raiderMaxHp: number;
  raiderDps: number;
  strongholdShield: number;
  strongholdMaxShield: number;
  elapsed: number;
  orbitalStrikeReadyAt: number;
  lastFireAt: number;
}

export interface PlanetStrongholdState {
  planetId: string;
  landed: boolean;
  landedAt: number;
  tiles: Record<string, StrongholdHexTile>;
  rover: {
    hexKey: string;
    mission: RoverMissionState | null;
    totalTilesRevealed: number;
    vaultsExcavated: number;
  };
  exportBufferRaw: number;
  exportBufferRefined: number;
  exportCycleElapsed: number;
  siegeThreat: number; // 0..100
  siegeWavesCleared: number;
  activeSiege: StrongholdSiegeState | null;
  overdriveUntil: number; // +25% orbital export overdrive after repelling siege!
  repairUntil: number; // brief 30s auto-repair cooldown if shields fall
  totalExportCredits: number;
  totalItemsExported: number;
}

export interface StrongholdSystemState {
  selectedPlanetId: string;
  colonies: Record<string, PlanetStrongholdState>;
  discoveredSurfaceLore: string[];
}

// ==================== PHASE 6: MEGASTRUCTURES, DEEP-VOID S26+, ENDLESS DEFENSE, MASTERY WEB & SHARE CODES ====================

export type MegastructureId = 'dyson_swarm' | 'orbital_shipyard' | 'hyper_relay';

export type ChallengeProtocolId =
  | 'proto_pure_barter'
  | 'proto_glass_cannon'
  | 'proto_boss_rush'
  | 'proto_light_hull';

export interface EndlessDefenseState {
  wave: number;
  enemiesRemaining: number;
  enemiesTotal: number;
  enemyHp: number;
  enemyMaxHp: number;
  enemyDps: number;
  citadelHp: number;
  citadelMaxHp: number;
  citadelShield: number;
  citadelMaxShield: number;
  overchargeUntil: number;
  overchargeReadyAt: number;
  barrageReadyAt: number;
  creditsEarned: number;
  coresEarned: number;
}

export interface HullRegistryEntry {
  hullTier: number;
  hullName: string;
  commissionedAt: number;
}

export interface Phase6EndgameState {
  /** Stage 0..5 + infinite Overclock (stage 6 = OC+1, etc.) */
  megastructures: Record<MegastructureId, number>;
  /** Deep-Void S26+ infinite depth progression */
  deepVoidMaxDepth: number;
  deepVoidSelectedDepth: number;
  deepVoidClears: number;
  voidEssence: number;
  /** Endless Orbital Defense state & record */
  endlessBestWave: number;
  endlessMilestoneClaimed: number; // highest multiple of 5 claimed
  activeEndless: EndlessDefenseState | null;
  /** Engineering Mastery Web */
  masteryCoresTotal: number;
  unlockedMasteryNodes: string[];
  /** Veteran Identity & NG+ Challenge Protocols */
  activeProtocols: ChallengeProtocolId[];
  hullRegistry: HullRegistryEntry[];
}
