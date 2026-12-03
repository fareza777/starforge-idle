import { BarterOutpostId, ResourceCost } from '../types/game';
import { ITEMS } from './skills';
import { HULL_TIERS } from './shipEvolution';

// ==================== 1. GALACTIC TRADE BULLETIN (TIMED ECONOMIC EVENTS) ====================

export interface GalacticTradeEventDef {
  id: string;
  title: string;
  ticker: string;
  accent: string;
  durationSec: number;
  affectedItemIds: string[];
  affectedCategories?: Array<'ore' | 'gas' | 'component' | 'ration' | 'artifact' | 'munition'>;
  sellBonusMult: number; // e.g. 1.35 = +35% sell & convoy profit
  convoyBonusMult: number;
}

export const GALACTIC_TRADE_EVENTS: GalacticTradeEventDef[] = [
  {
    id: 'evt_solar_surge',
    title: 'Helios Thermal Surge',
    ticker: 'CORONA FLARE ALERT: Cryo-Ice Shards, Gases & Coolant Cells surging +35% across frontier ports!',
    accent: '#38bdf8',
    durationSec: 720,
    affectedItemIds: ['cryo_crystal', 'cryo_med_pack', 'helium3_gas', 'deuterium_gas', 'xenon_ion_gas'],
    affectedCategories: ['gas'],
    sellBonusMult: 1.35,
    convoyBonusMult: 1.22,
  },
  {
    id: 'evt_drydock_boom',
    title: 'Frontier Drydock Construction Boom',
    ticker: 'SHIPYARD DEMAND SPIKE: Refined Alloys, Plates & Hull Composites trading +32% above baseline!',
    accent: '#f6c445',
    durationSec: 720,
    affectedItemIds: ['ferrite_plate', 'cobalt_steel_bar', 'titanium_alloy', 'tungsten_plate', 'iridium_bulkhead', 'aether_composite'],
    affectedCategories: ['component'],
    sellBonusMult: 1.32,
    convoyBonusMult: 1.20,
  },
  {
    id: 'evt_bio_famine',
    title: 'Outer Colony Hydroponic Shortage',
    ticker: 'COLONY RELIEF ORDER: Hydroponic Bio-Algae & Repair Rations paying +40% emergency premium!',
    accent: '#34d399',
    durationSec: 720,
    affectedItemIds: ['bio_algae', 'emergency_sealant', 'patch_gel', 'nano_repair_kit', 'aether_regen_pack'],
    affectedCategories: ['ration'],
    sellBonusMult: 1.40,
    convoyBonusMult: 1.25,
  },
  {
    id: 'evt_munitions_rush',
    title: 'Mid-Rim Blockade Munitions Rush',
    ticker: 'FLEET MOBILIZATION: Rail Slugs, Plasma Warheads & Photonic Cells surging +38% on defense exchanges!',
    accent: '#f45b69',
    durationSec: 720,
    affectedItemIds: ['solar_cell_charge', 'railgun_slug_pack', 'plasma_warhead', 'antimatter_torpedo'],
    affectedCategories: ['munition'],
    sellBonusMult: 1.38,
    convoyBonusMult: 1.24,
  },
  {
    id: 'evt_precursor_rush',
    title: 'Aether Science Telemetry Rush',
    ticker: 'RESEARCH GRANT ACTIVE: Nav-Data Cores, Ciphers & Rare Ores commanding +36% clearinghouse payouts!',
    accent: '#c084fc',
    durationSec: 720,
    affectedItemIds: ['nav_data_core', 'precursor_cipher', 'xeno_relic', 'void_quartz', 'aetherium_crystal'],
    affectedCategories: ['artifact'],
    sellBonusMult: 1.36,
    convoyBonusMult: 1.22,
  },
  {
    id: 'evt_ore_retooling',
    title: 'Heavy Foundry Ore Shortage',
    ticker: 'SMELTER QUOTA OPEN: Raw Ferrite, Cobalt, Titanium & Tungsten Ores paying +34% at orbital foundries!',
    accent: '#fb923c',
    durationSec: 720,
    affectedItemIds: ['ferrite_ore', 'copper_ferrite_ore', 'cobalt_ore', 'titanium_ore', 'tungsten_ore', 'iridium_ore'],
    affectedCategories: ['ore'],
    sellBonusMult: 1.34,
    convoyBonusMult: 1.20,
  },
];

export const TRADE_EVENT_MAP: Record<string, GalacticTradeEventDef> = Object.fromEntries(
  GALACTIC_TRADE_EVENTS.map((e) => [e.id, e])
);

export function pickNextTradeEvent(prevId?: string): GalacticTradeEventDef {
  const pool = GALACTIC_TRADE_EVENTS.filter((e) => e.id !== prevId);
  return pool[Math.floor(Math.random() * pool.length)] ?? GALACTIC_TRADE_EVENTS[0];
}

// ==================== 2. REGIONAL SUPPLY & DEMAND ACROSS ALL 25 SECTORS ====================

export interface SectorEconomyProfile {
  sectorId: number;
  biomeLabel: string;
  surplusCats: Array<'ore' | 'gas' | 'component' | 'ration' | 'artifact' | 'munition'>;
  shortageCats: Array<'ore' | 'gas' | 'component' | 'ration' | 'artifact' | 'munition'>;
  surplusItems: string[];
  shortageItems: string[];
}

export function getSectorEconomyProfile(sectorId: number): SectorEconomyProfile {
  const mod = (sectorId - 1) % 6;
  if (mod === 0) {
    return {
      sectorId,
      biomeLabel: 'Heavy Asteroid Mining Belt',
      surplusCats: ['ore'],
      shortageCats: ['ration', 'gas'],
      surplusItems: ['ferrite_ore', 'salvage_scrap', 'cobalt_ore'],
      shortageItems: ['bio_algae', 'patch_gel', 'cryo_crystal'],
    };
  }
  if (mod === 1) {
    return {
      sectorId,
      biomeLabel: 'Corsair Munitions Corridor',
      surplusCats: ['munition'],
      shortageCats: ['component', 'ration'],
      surplusItems: ['railgun_slug_pack', 'salvage_scrap'],
      shortageItems: ['ferrite_plate', 'titanium_alloy', 'nano_repair_kit'],
    };
  }
  if (mod === 2) {
    return {
      sectorId,
      biomeLabel: 'Cryo-Comet & Glacial Expanse',
      surplusCats: ['gas'],
      shortageCats: ['ore', 'munition'],
      surplusItems: ['cryo_crystal', 'helium3_gas', 'deuterium_gas'],
      shortageItems: ['ferrite_plate', 'cobalt_steel_bar', 'plasma_warhead'],
    };
  }
  if (mod === 3) {
    return {
      sectorId,
      biomeLabel: 'Gas Giant & Refinery Reach',
      surplusCats: ['gas', 'component'],
      shortageCats: ['ration', 'artifact'],
      surplusItems: ['helium3_gas', 'xenon_ion_gas', 'optic_lens'],
      shortageItems: ['bio_algae', 'nav_data_core', 'cryo_med_pack'],
    };
  }
  if (mod === 4) {
    return {
      sectorId,
      biomeLabel: 'Solar Corona & Industrial Foundry',
      surplusCats: ['component', 'munition'],
      shortageCats: ['gas', 'ration'],
      surplusItems: ['solar_cell_charge', 'ferrite_plate', 'tungsten_plate'],
      shortageItems: ['cryo_crystal', 'bio_algae', 'deuterium_gas'],
    };
  }
  return {
    sectorId,
    biomeLabel: 'Deep-Core Bio & Precursor Sector',
    surplusCats: ['ration', 'artifact'],
    shortageCats: ['component', 'munition'],
    surplusItems: ['bio_algae', 'nav_data_core', 'precursor_cipher'],
    shortageItems: ['titanium_alloy', 'iridium_bulkhead', 'plasma_warhead'],
  };
}

export interface PriceQuote {
  buyMult: number;
  sellMult: number;
  buyPrice: number;
  sellPrice: number;
  tag: 'SURPLUS' | 'NORMAL' | 'HIGH DEMAND' | 'SHORTAGE' | 'EVENT SURGE';
  tagColor: string;
  eventBoosted: boolean;
}

export function getSectorPriceQuote(
  sectorId: number,
  itemId: string,
  activeEventId: string
): PriceQuote {
  const item = ITEMS[itemId];
  const baseSell = item?.sellValue ?? 10;
  // Wide realistic spread (3.4× base buy) guarantees zero buy->sell infinite money exploits across all 25 sectors!
  const baseBuy = Math.round(baseSell * 3.4);
  const prof = getSectorEconomyProfile(sectorId);

  let mult = 1.0;
  const depthBonus = 1 + Math.min(0.18, (sectorId - 1) * 0.0075);

  if (prof.shortageItems.includes(itemId)) mult = 1.32;
  else if (prof.surplusItems.includes(itemId)) mult = 0.82;
  else if (item && prof.shortageCats.includes(item.category as never)) mult = 1.18;
  else if (item && prof.surplusCats.includes(item.category as never)) mult = 0.89;

  const ev = TRADE_EVENT_MAP[activeEventId];
  const eventBoosted = Boolean(
    ev &&
      (ev.affectedItemIds.includes(itemId) ||
        (item && ev.affectedCategories?.includes(item.category as never)))
  );
  const finalSellMult = mult * depthBonus * (eventBoosted ? ev.sellBonusMult : 1);
  const finalBuyMult = mult * (eventBoosted ? 1.22 : 1);

  let tag: PriceQuote['tag'] = 'NORMAL';
  let tagColor = '#94a3b8';
  if (eventBoosted) {
    tag = 'EVENT SURGE';
    tagColor = ev.accent;
  } else if (mult >= 1.28) {
    tag = 'SHORTAGE';
    tagColor = '#34d399';
  } else if (mult >= 1.14) {
    tag = 'HIGH DEMAND';
    tagColor = '#f6c445';
  } else if (mult <= 0.89) {
    tag = 'SURPLUS';
    tagColor = '#38bdf8';
  }

  return {
    buyMult: finalBuyMult,
    sellMult: finalSellMult,
    buyPrice: Math.max(3, Math.round(baseBuy * finalBuyMult)),
    sellPrice: Math.max(1, Math.round(baseSell * finalSellMult)),
    tag,
    tagColor,
    eventBoosted,
  };
}

// ==================== 3. FOUR DIRECT BARTER OUTPOSTS & STANDING RANKS ====================

export const OUTPOST_RANK_XP = [0, 120, 340, 720, 1300] as const; // Rank 1..5

export function getOutpostRank(xp: number): { rank: number; nextXp: number | null; discountPct: number } {
  let rank = 1;
  for (let i = 1; i < OUTPOST_RANK_XP.length; i++) {
    if (xp >= OUTPOST_RANK_XP[i]) rank = i + 1;
  }
  const nextXp = rank < OUTPOST_RANK_XP.length ? OUTPOST_RANK_XP[rank] : null;
  const discountPct = (rank - 1) * 5; // 0%, 5%, 10%, 15%, 20% input savings!
  return { rank, nextXp, discountPct };
}

export interface BarterTradeDef {
  id: string;
  outpostId: BarterOutpostId;
  minRank: number;
  title: string;
  give: ResourceCost[];
  receiveItems: ResourceCost[];
  receiveCredits?: number;
  receiveBlueprintId?: string;
  standingGain: number;
  note: string;
}

export interface BarterOutpostDef {
  id: BarterOutpostId;
  name: string;
  sectorAnchor: string;
  specialty: string;
  tagline: string;
  accent: string;
  trades: BarterTradeDef[];
}

export const BARTER_OUTPOSTS: BarterOutpostDef[] = [
  {
    id: 'verdant_bio',
    name: 'Verdant Hydroponics Exchange',
    sectorAnchor: 'S06 Emerald Bio-Drift',
    specialty: 'Exo-Botany & Bio-Rations',
    tagline: 'Converts Hydroponic Bio-Algae & organic rations directly into hull alloys, medical kits, and armor schematics.',
    accent: '#34d399',
    trades: [
      {
        id: 'barter_bio_1',
        outpostId: 'verdant_bio',
        minRank: 1,
        title: 'Bio-Algae → Patch Gel Crate',
        give: [{ itemId: 'bio_algae', qty: 14 }],
        receiveItems: [{ itemId: 'patch_gel', qty: 6 }],
        standingGain: 16,
        note: 'Turns Exo-Botany harvests into instant combat survivability.',
      },
      {
        id: 'barter_bio_2',
        outpostId: 'verdant_bio',
        minRank: 1,
        title: 'Bio-Algae → Ferrite Plates',
        give: [{ itemId: 'bio_algae', qty: 18 }],
        receiveItems: [{ itemId: 'ferrite_plate', qty: 9 }],
        standingGain: 20,
        note: 'Colony trade-in for structural drydock plates.',
      },
      {
        id: 'barter_bio_3',
        outpostId: 'verdant_bio',
        minRank: 2,
        title: 'Bio-Rations → Titanium Alloy',
        give: [{ itemId: 'bio_algae', qty: 28 }, { itemId: 'patch_gel', qty: 5 }],
        receiveItems: [{ itemId: 'titanium_alloy', qty: 9 }],
        standingGain: 34,
        note: 'High-value mid-rim hull reinforcement barter.',
      },
      {
        id: 'barter_bio_4',
        outpostId: 'verdant_bio',
        minRank: 3,
        title: 'Bio-Supply → Aether Regen Pack',
        give: [{ itemId: 'bio_algae', qty: 48 }, { itemId: 'cryo_crystal', qty: 10 }],
        receiveItems: [{ itemId: 'aether_regen_pack', qty: 5 }],
        standingGain: 50,
        note: 'Elite medical injector bartered directly from colony labs.',
      },
      {
        id: 'barter_bio_bp',
        outpostId: 'verdant_bio',
        minRank: 3,
        title: 'Guild Charter: Mk-II Reactive Armor BP',
        give: [{ itemId: 'bio_algae', qty: 75 }, { itemId: 'titanium_alloy', qty: 14 }],
        receiveItems: [{ itemId: 'nano_repair_kit', qty: 10 }],
        receiveBlueprintId: 'bp_armor_mk2',
        standingGain: 75,
        note: 'Deterministic Blueprint exchange—unlocks Rare 3D Flank Armor.',
      },
    ],
  },
  {
    id: 'cryo_syndicate',
    name: 'Cryo-Gas Cryogenics Syndicate',
    sectorAnchor: 'S03 Cryo-Comet Expanse',
    specialty: 'Ice, Cryo & Siphoned Gases',
    tagline: 'Rewards Ice Harvesting, Gas Siphoning, and Munitions with high-energy ordnance & shield components.',
    accent: '#38bdf8',
    trades: [
      {
        id: 'barter_cryo_1',
        outpostId: 'cryo_syndicate',
        minRank: 1,
        title: 'Helium-3 → Photonic Charge Cells',
        give: [{ itemId: 'helium3_gas', qty: 14 }],
        receiveItems: [{ itemId: 'solar_cell_charge', qty: 9 }],
        standingGain: 16,
        note: 'Fuels Tactical Combat Directives directly from Gas Siphoning.',
      },
      {
        id: 'barter_cryo_2',
        outpostId: 'cryo_syndicate',
        minRank: 1,
        title: 'Cryo-Ice & Photonic Cells → Cobalt-Steel',
        give: [{ itemId: 'cryo_crystal', qty: 10 }, { itemId: 'solar_cell_charge', qty: 6 }],
        receiveItems: [{ itemId: 'cobalt_steel_bar', qty: 10 }],
        standingGain: 22,
        note: 'Cryo-quenched steel bars for early hull & part forging.',
      },
      {
        id: 'barter_cryo_3',
        outpostId: 'cryo_syndicate',
        minRank: 2,
        title: 'Deuterium & Rail Slugs → Plasma Warheads',
        give: [{ itemId: 'deuterium_gas', qty: 14 }, { itemId: 'railgun_slug_pack', qty: 12 }],
        receiveItems: [{ itemId: 'plasma_warhead', qty: 10 }],
        standingGain: 38,
        note: 'Up-tiers kinetic slugs & fuel into guided Plasma Warheads.',
      },
      {
        id: 'barter_cryo_4',
        outpostId: 'cryo_syndicate',
        minRank: 3,
        title: 'Nebula Gas → Fusion Coils & Lenses',
        give: [{ itemId: 'xenon_ion_gas', qty: 20 }, { itemId: 'cryo_crystal', qty: 18 }],
        receiveItems: [{ itemId: 'fusion_coil', qty: 6 }, { itemId: 'optic_lens', qty: 8 }],
        standingGain: 54,
        note: 'Precision components for advanced Beam Lances & Shields.',
      },
      {
        id: 'barter_cryo_bp',
        outpostId: 'cryo_syndicate',
        minRank: 3,
        title: 'Syndicate Vault: Mk-II Aegis Shield BP',
        give: [{ itemId: 'cryo_crystal', qty: 55 }, { itemId: 'helium3_gas', qty: 45 }],
        receiveItems: [{ itemId: 'cryo_med_pack', qty: 8 }],
        receiveBlueprintId: 'bp_shield_mk2',
        standingGain: 80,
        note: 'Unlocks Rare Mk-II Hex-Deflector Shield blueprint deterministically.',
      },
    ],
  },
  {
    id: 'salvage_guild',
    name: 'Outer Belt Salvage & Foundry Guild',
    sectorAnchor: 'S01 Outer Scrap Belt',
    specialty: 'Ores, Scrap & Industrial Salvage',
    tagline: 'Converts raw Ferrite, Rail Slugs, and Derelict Scrap into refined alloys, Nav-Data Cores, and industrial rigs.',
    accent: '#f6c445',
    trades: [
      {
        id: 'barter_salv_1',
        outpostId: 'salvage_guild',
        minRank: 1,
        title: 'Ferrite Ore → Ferrite Plates & Sealant',
        give: [{ itemId: 'ferrite_ore', qty: 24 }],
        receiveItems: [{ itemId: 'ferrite_plate', qty: 8 }, { itemId: 'emergency_sealant', qty: 5 }],
        standingGain: 15,
        note: 'Instant smelter swap without waiting on furnace queues.',
      },
      {
        id: 'barter_salv_2',
        outpostId: 'salvage_guild',
        minRank: 1,
        title: 'Hull Scrap → Encrypted Nav-Data Cores',
        give: [{ itemId: 'salvage_scrap', qty: 22 }],
        receiveItems: [{ itemId: 'nav_data_core', qty: 3 }],
        standingGain: 22,
        note: 'Feeds Constellation Star Nodes directly from Salvaging.',
      },
      {
        id: 'barter_salv_3',
        outpostId: 'salvage_guild',
        minRank: 2,
        title: 'Refined Ferrite & Rail Slugs → Tungsten',
        give: [{ itemId: 'ferrite_plate', qty: 30 }, { itemId: 'railgun_slug_pack', qty: 10 }],
        receiveItems: [{ itemId: 'tungsten_plate', qty: 10 }],
        standingGain: 38,
        note: 'Up-tiers surplus frontier plates & munitions into Mid-Rim armor.',
      },
      {
        id: 'barter_salv_4',
        outpostId: 'salvage_guild',
        minRank: 3,
        title: 'Heavy Scrap → Autonomous Drone Frames',
        give: [{ itemId: 'salvage_scrap', qty: 45 }, { itemId: 'titanium_alloy', qty: 16 }],
        receiveItems: [{ itemId: 'drone_chassis', qty: 4 }],
        standingGain: 56,
        note: 'Essential components for high-tier Escort Drone bays.',
      },
      {
        id: 'barter_salv_bp',
        outpostId: 'salvage_guild',
        minRank: 2,
        title: 'Guild Charter: Mk-II Extraction Laser BP',
        give: [{ itemId: 'ferrite_plate', qty: 48 }, { itemId: 'salvage_scrap', qty: 36 }],
        receiveItems: [{ itemId: 'railgun_slug_pack', qty: 14 }],
        receiveBlueprintId: 'bp_mining_mk2',
        standingGain: 70,
        note: 'Unlocks Rare Mk-II Mining Laser blueprint for massive yield.',
      },
    ],
  },
  {
    id: 'precursor_clearing',
    name: 'Precursor Quantum Clearinghouse',
    sectorAnchor: 'S12 Mid-Rim Relay Vault',
    specialty: 'Telemetry Cores, Relics & Boss Schematics',
    tagline: 'High-clearance exchange turning Nav-Data Cores, Xeno Relics & Boss Blueprints into Apex Alloys and Epic schematics.',
    accent: '#c084fc',
    trades: [
      {
        id: 'barter_prec_1',
        outpostId: 'precursor_clearing',
        minRank: 1,
        title: 'Nav-Data Cores → Micro-Processors',
        give: [{ itemId: 'nav_data_core', qty: 6 }],
        receiveItems: [{ itemId: 'micro_processor', qty: 6 }],
        standingGain: 22,
        note: 'Converts Cartography telemetry into Ship Builder processors.',
      },
      {
        id: 'barter_prec_2',
        outpostId: 'precursor_clearing',
        minRank: 1,
        title: 'Boss Blueprint → Structural Alloy Cache',
        give: [{ itemId: 'boss_blueprint', qty: 1 }],
        receiveItems: [{ itemId: 'titanium_alloy', qty: 14 }, { itemId: 'iridium_bulkhead', qty: 6 }],
        standingGain: 45,
        note: 'Turns duplicate Sector Boss Blueprints into instant hull evolution alloys.',
      },
      {
        id: 'barter_prec_3',
        outpostId: 'precursor_clearing',
        minRank: 2,
        title: 'Ancient Xeno Relics → Aether & Starforge',
        give: [{ itemId: 'xeno_relic', qty: 4 }, { itemId: 'precursor_cipher', qty: 4 }],
        receiveItems: [{ itemId: 'aether_composite', qty: 10 }, { itemId: 'starforge_ingot', qty: 2 }],
        standingGain: 60,
        note: 'Unlocks endgame hull alloys directly from Archaeology & Deep-Core relics.',
      },
      {
        id: 'barter_prec_4',
        outpostId: 'precursor_clearing',
        minRank: 3,
        title: 'Aether & Ciphers → Sovereign Nanites',
        give: [{ itemId: 'aetherium_crystal', qty: 12 }, { itemId: 'precursor_cipher', qty: 6 }],
        receiveItems: [{ itemId: 'sovereign_nanites', qty: 8 }],
        standingGain: 68,
        note: 'Top-tier combat hull repair nanites for Deep-Core bosses.',
      },
      {
        id: 'barter_prec_bp',
        outpostId: 'precursor_clearing',
        minRank: 4,
        title: 'Omega Archive: Mk-III Plasma Capacitor BP',
        give: [{ itemId: 'precursor_cipher', qty: 14 }, { itemId: 'boss_blueprint', qty: 2 }],
        receiveItems: [{ itemId: 'antimatter_torpedo', qty: 8 }],
        receiveBlueprintId: 'bp_capacitor_mk3',
        standingGain: 110,
        note: 'Unlocks Epic Mk-III Plasma Capacitor blueprint deterministically.',
      },
    ],
  },
];

export const BARTER_OUTPOST_MAP: Record<BarterOutpostId, BarterOutpostDef> = Object.fromEntries(
  BARTER_OUTPOSTS.map((o) => [o.id, o])
) as Record<BarterOutpostId, BarterOutpostDef>;

export function getDiscountedBarterCost(give: ResourceCost[], rank: number): ResourceCost[] {
  const mult = Math.max(0.8, 1 - (rank - 1) * 0.05);
  return give.map((g) => ({
    itemId: g.itemId,
    qty: Math.max(1, Math.round(g.qty * mult)),
  }));
}

// ==================== 4. DETERMINISTIC BULK SUPPLY CONTRACTS (TIGHT FAIR-VALUE PAYOUTS!) ====================

export interface BulkSupplyContractDef {
  id: string;
  outpostId: BarterOutpostId;
  tier: 1 | 2 | 3;
  title: string;
  description: string;
  deliver: ResourceCost[];
  rewardCredits: number;
  rewardStanding: number;
  rewardItems: ResourceCost[];
}

export const BULK_SUPPLY_CONTRACTS: BulkSupplyContractDef[] = [
  {
    id: 'con_salv_1',
    outpostId: 'salvage_guild',
    tier: 1,
    title: 'Outer Belt Ferrite Bulk Order',
    description: 'Supply raw Ferrite Ore to keep Orbital Foundry 04 smelting at capacity.',
    deliver: [{ itemId: 'ferrite_ore', qty: 40 }],
    rewardCredits: 320,
    rewardStanding: 40,
    rewardItems: [{ itemId: 'ferrite_plate', qty: 6 }],
  },
  {
    id: 'con_salv_2',
    outpostId: 'salvage_guild',
    tier: 2,
    title: 'Drydock Alloy Bulk Shipment',
    description: 'Deliver refined plates and hull scrap for frontier freighter construction.',
    deliver: [{ itemId: 'ferrite_plate', qty: 32 }, { itemId: 'salvage_scrap', qty: 24 }],
    rewardCredits: 1550,
    rewardStanding: 75,
    rewardItems: [{ itemId: 'titanium_alloy', qty: 6 }],
  },
  {
    id: 'con_bio_1',
    outpostId: 'verdant_bio',
    tier: 1,
    title: 'Frontier Colony Algae Relief',
    description: 'Ship fresh Hydroponic Bio-Algae to outer mining habitats.',
    deliver: [{ itemId: 'bio_algae', qty: 35 }],
    rewardCredits: 460,
    rewardStanding: 45,
    rewardItems: [{ itemId: 'patch_gel', qty: 6 }],
  },
  {
    id: 'con_bio_2',
    outpostId: 'verdant_bio',
    tier: 2,
    title: 'Orbital Med-Bay Restock',
    description: 'Deliver bio-rations and repair sealants to forward patrol medical bays.',
    deliver: [{ itemId: 'bio_algae', qty: 50 }, { itemId: 'patch_gel', qty: 14 }],
    rewardCredits: 1250,
    rewardStanding: 85,
    rewardItems: [{ itemId: 'nano_repair_kit', qty: 8 }],
  },
  {
    id: 'con_cryo_1',
    outpostId: 'cryo_syndicate',
    tier: 1,
    title: 'Coolant Manifold Refill',
    description: 'Deliver Helium-3 canisters and Cryo-Ice shards to Helios thermal sinks.',
    deliver: [{ itemId: 'helium3_gas', qty: 28 }, { itemId: 'cryo_crystal', qty: 16 }],
    rewardCredits: 980,
    rewardStanding: 58,
    rewardItems: [{ itemId: 'solar_cell_charge', qty: 10 }],
  },
  {
    id: 'con_cryo_2',
    outpostId: 'cryo_syndicate',
    tier: 2,
    title: 'Deep-Rim Cryo & Munition Reserve',
    description: 'Bulk shipment of Deuterium fuel and Rail Slugs for escort cruisers.',
    deliver: [{ itemId: 'deuterium_gas', qty: 24 }, { itemId: 'railgun_slug_pack', qty: 18 }],
    rewardCredits: 3200,
    rewardStanding: 105,
    rewardItems: [{ itemId: 'plasma_warhead', qty: 8 }],
  },
  {
    id: 'con_prec_1',
    outpostId: 'precursor_clearing',
    tier: 2,
    title: 'Relay Telemetry Archive',
    description: 'Submit Encrypted Nav-Data Cores to map Mid-Rim jump-lane drift.',
    deliver: [{ itemId: 'nav_data_core', qty: 10 }],
    rewardCredits: 1450,
    rewardStanding: 85,
    rewardItems: [{ itemId: 'micro_processor', qty: 5 }],
  },
  {
    id: 'con_prec_2',
    outpostId: 'precursor_clearing',
    tier: 3,
    title: 'Ancient Relic & Quantum Requisition',
    description: 'Deliver Precursor Ciphers and Ancient Machinery Relics for Omega research.',
    deliver: [{ itemId: 'precursor_cipher', qty: 8 }, { itemId: 'xeno_relic', qty: 4 }],
    rewardCredits: 8800,
    rewardStanding: 165,
    rewardItems: [{ itemId: 'aether_composite', qty: 8 }, { itemId: 'sovereign_nanites', qty: 4 }],
  },
];

// ==================== 5. SUPPLY-LINKED AUTOMATED TRADE CONVOYS (ANTI-INFLATION BALANCED!) ====================

export interface ConvoyCommodityDef {
  itemId: string;
  minSector: number;
}

export const CONVOY_COMMODITIES: ConvoyCommodityDef[] = [
  { itemId: 'ferrite_ore', minSector: 1 },
  { itemId: 'ferrite_plate', minSector: 1 },
  { itemId: 'bio_algae', minSector: 1 },
  { itemId: 'helium3_gas', minSector: 2 },
  { itemId: 'cryo_crystal', minSector: 3 },
  { itemId: 'cobalt_steel_bar', minSector: 3 },
  { itemId: 'titanium_alloy', minSector: 5 },
  { itemId: 'nav_data_core', minSector: 5 },
  { itemId: 'tungsten_plate', minSector: 8 },
  { itemId: 'plasma_warhead', minSector: 9 },
  { itemId: 'iridium_bulkhead', minSector: 11 },
  { itemId: 'aether_composite', minSector: 14 },
];

export const CONVOY_COMMODITY_IDS = CONVOY_COMMODITIES.map((c) => c.itemId);

export function getUnlockedConvoyCommodities(highestSectorBossCleared: number): ConvoyCommodityDef[] {
  const maxUnlockedSector = Math.min(25, highestSectorBossCleared + 1);
  return CONVOY_COMMODITIES.filter((c) => c.minSector <= maxUnlockedSector);
}

/**
 * Convoy Slots unlock alongside true Fleet Growth (so retired Hulls T1..T9 become freighters!):
 *  - Slot 1: Clear Sector 01 Boss OR evolve to 2+ Hulls (puts retired Mk-I to work!)
 *  - Slot 2: Total Outpost Standing Rank >= 7 OR Clear Sector 05 Boss
 *  - Slot 3: Total Outpost Standing Rank >= 12 OR Clear Sector 11 Boss
 */
export function getMaxConvoySlots(
  totalOutpostRanks: number,
  highestSectorBossCleared: number,
  unlockedHullCount = 1
): number {
  let slots = 0;
  if (highestSectorBossCleared >= 1 || unlockedHullCount >= 2) slots = 1;
  if (totalOutpostRanks >= 7 || highestSectorBossCleared >= 5) slots = Math.max(slots, 2);
  if (totalOutpostRanks >= 12 || highestSectorBossCleared >= 11) slots = Math.max(slots, 3);
  return slots;
}

export interface ConvoyEconomics {
  batchUnits: number; // real Cargo Hold units shipped per run when stocked
  durationSec: number;
  cargoHaulCredits: number; // full profit when shipping real Cargo Hold stock (1.30x..1.72x sell value!)
  cargoHaulCrPerHr: number;
  charterCredits: number; // modest empty-hold charter fallback (never breaks economy!)
  charterCrPerHr: number;
  standingPerRun: number;
  spreadPct: number;
  escortBonusPct: number;
  eventBoosted: boolean;
}

/**
 * Realistic, Anti-Inflation Convoy Economics:
 *  - FULL CARGO HAUL: Consumes `batchUnits` of `itemId` from your Cargo Hold and sells it at destination
 *    for +25%..+72% arbitrage bonus (rewards feeding convoys with Mining, Refining, Exo-Botany, Ice & Gas!).
 *  - LIGHT CHARTER FALLBACK (when Cargo Hold is out of stock): Earns a modest, steady passive fee
 *    (~280–450 CR/hr at T1, scaling smoothly to ~90K CR/hr at T10) so convoys NEVER print wild free millions!
 */
export function computeConvoyEconomics(params: {
  hullTier: number;
  fromSectorId: number;
  toSectorId: number;
  itemId: string;
  escorted: boolean;
  activeEventId: string;
  brokerageLevel: number;
  logisticsLevel: number;
}): ConvoyEconomics {
  const tier = Math.max(1, Math.min(HULL_TIERS.length, params.hullTier));
  const item = ITEMS[params.itemId];
  const baseVal = item?.sellValue ?? 10;

  const fromQuote = getSectorPriceQuote(params.fromSectorId, params.itemId, params.activeEventId);
  const toQuote = getSectorPriceQuote(params.toSectorId, params.itemId, params.activeEventId);

  const hopDist = Math.abs(params.toSectorId - params.fromSectorId);
  const routeMult = hopDist === 0 ? 0.85 : 1 + Math.min(0.28, hopDist * 0.035);

  // Batch size pulled from Cargo Hold scales cleanly with Hull Tier (5 units at T1 -> 38 units at T10)
  const batchUnits = Math.round(5 * Math.pow(1.25, tier - 1) * (1 + Math.min(0.45, params.logisticsLevel * 0.005)));

  // Round-trip duration: 38s..68s (substantial, meaningful freight voyages!)
  const baseDur = 40 + Math.min(28, hopDist * 3.0) - Math.min(8, (tier - 1) * 0.8);
  const escortSpeed = params.escorted ? 0.85 : 1.0;
  const durationSec = Number(Math.max(24, baseDur * escortSpeed).toFixed(1));

  const escortProfitMult = params.escorted ? 1.18 : 1.0;
  const brokerageMult = 1 + Math.min(0.65, params.brokerageLevel * 0.007);
  const ev = TRADE_EVENT_MAP[params.activeEventId];
  const eventMult = toQuote.eventBoosted && ev ? ev.convoyBonusMult : 1.0;

  // Full Cargo Haul payout = sells real cargo at destination price + arbitrage/escort/brokerage premium
  const unitHaulVal = toQuote.sellPrice * 1.18 * routeMult * escortProfitMult * brokerageMult * eventMult;
  const cargoHaulCredits = Math.max(15, Math.round(batchUnits * unitHaulVal));
  const cargoHaulCrPerHr = Math.round((cargoHaulCredits / durationSec) * 3600);

  // Empty-Hold Light Charter fallback (capped tightly to ~280-420 CR/hr at T1 -> ~90K CR/hr at T10!)
  const charterBasePerRun = 3.2 * Math.pow(1.82, tier - 1);
  const charterCredits = Math.max(3, Math.round(charterBasePerRun * routeMult * escortProfitMult * brokerageMult));
  const charterCrPerHr = Math.round((charterCredits / durationSec) * 3600);

  const standingPerRun = Math.max(2, Math.round(2 + tier * 0.6 + (params.escorted ? 1 : 0)));
  const spreadPct = Math.round((toQuote.sellMult / Math.max(0.5, fromQuote.sellMult) - 1) * 100);

  return {
    batchUnits,
    durationSec,
    cargoHaulCredits,
    cargoHaulCrPerHr,
    charterCredits,
    charterCrPerHr,
    standingPerRun,
    spreadPct,
    escortBonusPct: params.escorted ? 18 : 0,
    eventBoosted: toQuote.eventBoosted,
  };
}
