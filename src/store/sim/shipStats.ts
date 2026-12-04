import {
  ArmadaState,
  CombatStance,
  CombatStyle,
  FleetEmblemId,
  OwnedShipPart,
  Phase6EndgameState,
  ReactorGridState,
  ShipModuleFamily,
  StartingDoctrineId,
  StasisVaultChoice,
} from '../../types/game';
import { HULL_TIERS } from '../../data/shipEvolution';
import { SECTOR_BONUSES } from '../../data/starmapData';
import { MODULAR_SYNERGIES, PART_BLUEPRINT_MAP, PART_ENHANCE_STEP } from '../../data/shipParts';
import { computeDisciplineEffectsCached } from '../../data/disciplineEffects';
import { DOCTRINE_MAP, EMBLEM_MAP } from '../../data/campaignSetup';
import { computeArmadaBonuses, computeReactorGridBonuses } from '../../data/phase4Systems';
import { computeMasteryWebBonuses, computeMegastructureBonuses } from '../../data/phase6Endgame';
import { SkillProgress } from '../../types/game';

/** Part families boosted by Weaponry Assembly (attack) and Shield Engineering (shield). */
const WEAPON_PART_FAMILIES: ReadonlySet<ShipModuleFamily> = new Set<ShipModuleFamily>(['turret', 'lance', 'missile']);
const SHIELD_PART_FAMILIES: ReadonlySet<ShipModuleFamily> = new Set<ShipModuleFamily>(['shield', 'point_def']);

/** Everything the flagship stat sheet depends on (a structural subset of GameState). */
export interface ShipStatsInput {
  ship: { hullTier: number; modules: Record<ShipModuleFamily, number>; doctrine?: StartingDoctrineId; emblem?: FleetEmblemId };
  story?: { stasisChoice?: StasisVaultChoice };
  skills: Record<string, SkillProgress>;
  combatStyle: CombatStyle;
  combatStance: CombatStance;
  directives: { precisionLock: boolean; aegisHarmonic: boolean; salvageOverride: boolean };
  inventory: Record<string, number>;
  starNodes: Record<string, number>;
  highestSectorBossCleared: number;
  selectedSectorId: number;
  equippedParts: Partial<Record<ShipModuleFamily, string>>;
  ownedParts: OwnedShipPart[];
  enemyKillCounts: Record<string, number>;
  ascensionPerks: Record<string, number>;
  unlockedHulls?: number[];
  armada?: ArmadaState;
  reactorGrid?: ReactorGridState;
  endgame?: Phase6EndgameState;
}

export interface ShipComputedStats {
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
}

/** Uncached evaluation — used for "what if I equip this?" previews. */
export function computeShipStatsUncached(st: ShipStatsInput): ShipComputedStats {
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

  // Discipline signatures: Weaponry/Shield part tuning, Nanotech enhance scaling, Reactor/Cryo grid output.
  const fx = computeDisciplineEffectsCached(st.skills);
  const enhanceStep = PART_ENHANCE_STEP + fx.enhanceScalingAdd;

  // Aggregate equipped RPG Ship Parts + Modular Set Synergies!
  let eqAtkFlat = 0, eqAtkPct = 0, eqHpFlat = 0, eqHpPct = 0, eqShdFlat = 0, eqShdPct = 0;
  let eqDefFlat = 0, eqCritPct = 0, eqSpdPct = 0, eqXpPct = 0, eqLootPct = 0, eqDoublePct = 0;
  const equippedFamilies = new Set<ShipModuleFamily>();
  for (const [fam, pUid] of Object.entries(st.equippedParts ?? {})) {
    if (!pUid) continue;
    const part = (st.ownedParts ?? []).find((p) => p.uid === pUid);
    if (!part) continue;
    const bp = PART_BLUEPRINT_MAP[part.blueprintId];
    const pStats = part.customStats ?? bp?.stats;
    if (!pStats) continue;
    equippedFamilies.add(fam as ShipModuleFamily);
    const em = 1 + (part.enhanceLevel ?? 0) * enhanceStep;
    const atkTune = WEAPON_PART_FAMILIES.has(fam as ShipModuleFamily) ? 1 + fx.weaponPartBonusPct : 1;
    const shdTune = SHIELD_PART_FAMILIES.has(fam as ShipModuleFamily) ? 1 + fx.shieldPartBonusPct : 1;
    eqAtkFlat += (pStats.attackFlat ?? 0) * em * atkTune;
    eqAtkPct += (pStats.attackPct ?? 0) * em * atkTune;
    eqHpFlat += (pStats.hpFlat ?? 0) * em;
    eqHpPct += (pStats.hpPct ?? 0) * em;
    eqShdFlat += (pStats.shieldFlat ?? 0) * em * shdTune;
    eqShdPct += (pStats.shieldPct ?? 0) * em * shdTune;
    eqDefFlat += (pStats.defenseFlat ?? 0) * em;
    eqCritPct += (pStats.critPct ?? 0) * em;
    eqSpdPct += (pStats.speedPct ?? 0) * em;
    eqXpPct += (pStats.xpPct ?? 0) * em;
    eqLootPct += (pStats.lootPct ?? 0) * em;
    eqDoublePct += (pStats.doubleOutputPct ?? 0) * em;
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

  const doc = st.ship.doctrine ? DOCTRINE_MAP[st.ship.doctrine]?.bonuses : undefined;
  const emb = st.ship.emblem ? EMBLEM_MAP[st.ship.emblem]?.bonuses : undefined;
  const stasis = st.story?.stasisChoice ?? null;
  const stasisAtk = stasis === 'armada_overclock' ? 0.20 : 0;
  const stasisShd = stasis === 'armada_overclock' ? 0.20 : 0;
  const stasisXp = stasis === 'colony_recovery' ? 0.20 : 0;
  const stasisLoot = stasis === 'colony_recovery' ? 0.20 : 0;

  // Phase 4: Armada Formation + Wingman Escorts & Internal Hull Reactor Grid Adjacency Bonuses!
  const armadaB = computeArmadaBonuses(st.armada, st.unlockedHulls ?? [st.ship.hullTier], st.ship.hullTier);
  const gridB = computeReactorGridBonuses(st.reactorGrid, st.ship.hullTier, fx.reactorGridMult);

  // Phase 6: 3D Orbital Megastructures, Engineering Mastery Web Keystones & NG+ Challenge Protocols!
  const megaB = computeMegastructureBonuses(st.endgame?.megastructures);
  const webB = computeMasteryWebBonuses(st.endgame?.unlockedMasteryNodes);
  const armMult = webB.armadaBonusMult;
  const protos = new Set(st.endgame?.activeProtocols ?? []);
  const glassAtk = protos.has('proto_glass_cannon') ? 0.35 : 0;
  const glassDef = protos.has('proto_glass_cannon') ? -0.40 : 0;
  const lightHp = protos.has('proto_light_hull') ? -0.30 : 0;
  const lightSpd = protos.has('proto_light_hull') ? 0.20 : 0;

  const maxHp = Math.max(
    40,
    Math.round(
      (hull.bonuses.maxHp + hullSkill * 12 + eqHpFlat) *
        Math.max(
          0.35,
          1 + mArmor * 0.07 + mPointDef * 0.05 + eqHpPct + ascFire + (doc?.hpPct ?? 0) + (emb?.hpPct ?? 0) + (secBonus.hpMult ?? 0) + megaB.hpPct + webB.hpPct + glassDef + lightHp
        )
    )
  );
  const maxShield = Math.max(
    15,
    Math.round(
      (hull.bonuses.maxShield + shieldSkill * 7 + eqShdFlat) *
        Math.max(
          0.35,
          1 + mShield * 0.08 + starShield * 0.05 + eqShdPct + ascFire + (doc?.shieldPct ?? 0) + (emb?.shieldPct ?? 0) + stasisShd + armadaB.shieldPct * armMult + gridB.shieldPct + (secBonus.shieldMult ?? 0) + megaB.shieldPct + webB.shieldPct + glassDef
        )
    )
  );
  const baseRegenRate = Math.min(
    0.024,
    0.005 + mShield * 0.00045 + mReactor * 0.00035 + (st.directives.aegisHarmonic ? 0.006 : 0)
  );
  const finalRegenRate = Math.min(
    0.038,
    baseRegenRate * (1 + (doc?.shieldRegenPct ?? 0) + gridB.shieldRegenPct + webB.shieldRegenPct)
  );
  const shieldRegenPerSec = Math.max(1, Math.round(maxShield * finalRegenRate));

  let attackPower = Math.max(
    4,
    Math.round(
      (hull.bonuses.attackBonus + weaponSkill * 2.6 + mDrone * 2 + mLance * 3 + eqAtkFlat + armadaB.wingmanAttackFlat * armMult) *
        Math.max(
          0.5,
          1 + mTurret * 0.06 + mMissile * 0.04 + mLance * 0.07 + eqAtkPct + starVega * 0.05 + milestoneBonus + bossMasteryAtk + ascFire + (doc?.attackPct ?? 0) + (emb?.attackPct ?? 0) + stasisAtk + armadaB.attackPct * armMult + gridB.attackPct + (secBonus.atkMult ?? 0) + megaB.attackPct + webB.attackPct + glassAtk
        )
    )
  );
  if (st.combatStance === 'overcharge') attackPower = Math.round(attackPower * 1.15);
  if (st.combatStance === 'defensive') attackPower = Math.round(attackPower * 0.88);
  if (st.directives.precisionLock && (st.inventory.solar_cell_charge ?? 0) > 0) {
    attackPower = Math.round(attackPower * 1.15);
  }

  let defense = Math.round((hull.tier * 4 + hullSkill * 1.0 + pilotSkill * 0.8 + mArmor * 4 + mPointDef * 6 + eqDefFlat) * (1 + armadaB.defensePct * armMult + gridB.defensePct + webB.defensePct));
  if (st.combatStance === 'defensive') defense = Math.round(defense * 1.30);
  if (st.combatStance === 'overcharge') defense = Math.round(defense * 0.85);

  const critChance = Math.min(0.88, 0.06 + mMissile * 0.015 + mCapacitor * 0.018 + mCloaking * 0.012 + eqCritPct + armadaB.critPct * armMult + gridB.critPct + megaB.critPct + webB.critPct + lightSpd + (doc?.critPct ?? 0) + (emb?.critPct ?? 0) + radarSkill * 0.002 + (st.combatStance === 'evasive' ? 0.05 : 0));
  const actionSpeedMult =
    1 +
    hull.bonuses.actionSpeedPct / 100 +
    mEngine * 0.02 +
    mMining * 0.015 +
    mReactor * 0.025 +
    eqSpdPct +
    milestoneBonus +
    ascSpd +
    armadaB.actionSpeedPct * armMult +
    gridB.actionSpeedPct +
    megaB.speedPct +
    webB.speedPct +
    lightSpd +
    (doc?.actionSpeedPct ?? 0) +
    (emb?.actionSpeedPct ?? 0) +
    (propulsionSkill - 1) * 0.003 +
    (warpSkill - 1) * 0.004 +
    starSpeed * 0.03 +
    (secBonus.actionSpeedAdd ?? 0);

  const attackInterval = Number(Math.max(0.55, 2.50 / Math.max(0.5, 1 + mEngine * 0.018 + mCapacitor * 0.022 + eqSpdPct * 0.6 + armadaB.fireRatePct * armMult + gridB.fireRatePct + webB.fireRatePct + (pilotSkill - 1) * 0.004)).toFixed(2));
  const xpMult = 1 + mRadar * 0.03 + mCloaking * 0.035 + eqXpPct + milestoneBonus + ascXp + megaB.xpPct + webB.xpPct + (doc?.xpPct ?? 0) + (emb?.xpPct ?? 0) + stasisXp + (crewSkill - 1) * 0.005 + (researchSkill - 1) * 0.004 + starXp * 0.04 + (secBonus.xpAdd ?? 0);
  const lootBonusMult =
    1 +
    hull.bonuses.lootBonusPct / 100 +
    mRadar * 0.03 +
    mCargoPod * 0.035 +
    eqLootPct +
    ascLoot +
    armadaB.lootPct * armMult +
    megaB.lootPct +
    webB.lootPct +
    (doc?.lootPct ?? 0) +
    (emb?.lootPct ?? 0) +
    stasisLoot +
    starLoot * 0.05 +
    (secBonus.lootAdd ?? 0) +
    (st.directives.salvageOverride && (st.inventory.solar_cell_charge ?? 0) > 0 ? 0.20 : 0);
  const doubleOutputChance = Math.min(0.92, mDrone * 0.03 + mMining * 0.015 + mCargoPod * 0.015 + eqDoublePct + ascDouble + armadaB.doubleOutputPct * armMult + megaB.doubleOutputPct + webB.doubleOutputPct + (doc?.doubleOutputPct ?? 0) + (emb?.doubleOutputPct ?? 0) + (st.starNodes.orion_yield ?? 0) * 0.04 + (secBonus.doubleOutputAdd ?? 0));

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
}

// ---- Memoization: the stat sheet is recomputed only when one of its inputs changes ----
let lastDeps: unknown[] | null = null;
let lastResult: ShipComputedStats | null = null;

function depsOf(st: ShipStatsInput): unknown[] {
  return [
    st.ship.hullTier,
    st.ship.modules,
    st.ship.doctrine,
    st.ship.emblem,
    st.story?.stasisChoice,
    st.skills,
    st.combatStyle,
    st.combatStance,
    st.directives,
    (st.inventory.solar_cell_charge ?? 0) > 0,
    st.starNodes,
    st.highestSectorBossCleared,
    st.selectedSectorId,
    st.equippedParts,
    st.ownedParts,
    st.enemyKillCounts,
    st.ascensionPerks,
    st.unlockedHulls,
    st.armada,
    st.reactorGrid,
    st.endgame?.megastructures,
    st.endgame?.unlockedMasteryNodes,
    st.endgame?.activeProtocols,
  ];
}

export function computeShipStats(st: ShipStatsInput): ShipComputedStats {
  const deps = depsOf(st);
  if (lastDeps && lastResult && deps.every((d, i) => d === lastDeps![i])) return lastResult;
  lastDeps = deps;
  lastResult = computeShipStatsUncached(st);
  return lastResult;
}
