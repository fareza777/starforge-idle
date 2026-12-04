import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Clipboard,
  Compass,
  Cpu,
  Crosshair,
  Flame,
  Layers,
  Lock,
  Network,
  Orbit,
  RotateCcw,
  Search,
  Share2,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import {
  CHALLENGE_PROTOCOLS,
  computeMasteryWebBonuses,
  computeMegastructureBonuses,
  createDeepVoidEncounter,
  getDeepVoidModifiers,
  getMegastructureStageCost,
  getProtocolRewardMult,
  getVeteranRankTitle,
  MASTERY_WEB_NODE_MAP,
  MASTERY_WEB_NODES,
  MEGASTRUCTURE_MAP,
  MEGASTRUCTURES,
  SharedBlueprintCard,
} from '../data/phase6Endgame';
import { computeStrongholdStats } from '../data/phase5Stronghold';
import { computeDisciplineEffectsCached } from '../data/disciplineEffects';
import { HULL_TIERS } from '../data/shipEvolution';
import { ITEMS } from '../data/skills';
import { ChallengeProtocolId, MegastructureId } from '../types/game';
import { MegastructureStageCanvas } from '../components/MegastructureStageCanvas';
import { ItemBakedIcon } from '../components/SkillIcon';

type EndgameTabId = 'megastructures' | 'deep_void' | 'endless' | 'mastery_web' | 'protocols' | 'ascension';

interface EndgameHubViewProps {
  ascensionContent: React.ReactNode;
}

const fmtPct = (v: number) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`;

/**
 * Isolated 10Hz live panel for Endless Orbital Defense so high-frequency wave updates
 * NEVER re-render the surrounding EndgameHubView or sibling tabs.
 */
const EndlessDefenseLivePanel: React.FC = () => {
  const activeEndless = useGameStore((s) => s.endgame.activeEndless);
  const endlessBestWave = useGameStore((s) => s.endgame.endlessBestWave);
  const endlessMilestoneClaimed = useGameStore((s) => s.endgame.endlessMilestoneClaimed);
  const activeProtocols = useGameStore((s) => s.endgame.activeProtocols);
  const megastructures = useGameStore((s) => s.endgame.megastructures);
  const colonies = useGameStore((s) => s.stronghold.colonies);
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const getShipComputedStats = useGameStore((s) => s.getShipComputedStats);
  const startEndlessDefense = useGameStore((s) => s.startEndlessDefense);
  const stopEndlessDefense = useGameStore((s) => s.stopEndlessDefense);
  const triggerCitadelOvercharge = useGameStore((s) => s.triggerCitadelOvercharge);
  const triggerAetherBarrage = useGameStore((s) => s.triggerAetherBarrage);

  const shipStats = getShipComputedStats();
  const mega = computeMegastructureBonuses(megastructures);
  const now = Date.now();

  let strongholdDps = 0;
  let strongholdShield = 0;
  for (const col of Object.values(colonies ?? {})) {
    if (!col.landed) continue;
    const st = computeStrongholdStats(col, now, 1.0);
    strongholdDps += st.defenseDps;
    strongholdShield += st.maxShield;
  }
  const flagshipDps = shipStats.attackPower / Math.max(0.5, shipStats.attackInterval);
  const citadelDps = Math.round(
    (flagshipDps * 1.45 + strongholdDps * 1.2 + 35) * (1 + mega.attackPct + mega.totalStages * 0.06)
  );
  const citadelMaxHp = Math.round((shipStats.maxHp * 2.4 + 650) * (1 + mega.hpPct));
  const citadelMaxShield = Math.round((shipStats.maxShield * 2.2 + strongholdShield * 1.3 + 420) * (1 + mega.shieldPct));
  const protoMult = getProtocolRewardMult(activeProtocols);

  const ocActive = Boolean(activeEndless && activeEndless.overchargeUntil > now);
  const ocCdSec = activeEndless ? Math.max(0, Math.ceil((activeEndless.overchargeReadyAt - now) / 1000)) : 0;
  const barrageCdSec = activeEndless ? Math.max(0, Math.ceil((activeEndless.barrageReadyAt - now) / 1000)) : 0;

  const milestones = [5, 10, 15, 20, 25, 30, 40, 50];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Combined Citadel Firepower Card */}
      <div className="baked-panel" style={{ padding: 13 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span className="font-display" style={{ fontSize: 16, fontWeight: 800, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 7 }}>
            <ShieldAlert size={17} /> STARFORGE CITADEL TELEMETRY
          </span>
          <span style={{ fontSize: 12, fontWeight: 800, color: '#f6c445' }}>
            Best Record: Wave {endlessBestWave}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 10 }}>
          <div className="melvor-well" style={{ padding: '7px 9px' }}>
            <div style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>CITADEL DPS</div>
            <div className="font-display" style={{ fontSize: 17, fontWeight: 800, color: ocActive ? '#fde047' : '#38bdf8' }}>
              {Math.round(citadelDps * (ocActive ? 1.5 : 1)).toLocaleString()}/s
            </div>
          </div>
          <div className="melvor-well" style={{ padding: '7px 9px' }}>
            <div style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>CITADEL SHIELD</div>
            <div className="font-display" style={{ fontSize: 17, fontWeight: 800, color: '#7dd3fc' }}>
              {activeEndless ? Math.round(activeEndless.citadelShield).toLocaleString() : citadelMaxShield.toLocaleString()}
            </div>
          </div>
          <div className="melvor-well" style={{ padding: '7px 9px' }}>
            <div style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>CITADEL HULL</div>
            <div className="font-display" style={{ fontSize: 17, fontWeight: 800, color: '#6ee7b7' }}>
              {activeEndless ? Math.round(activeEndless.citadelHp).toLocaleString() : citadelMaxHp.toLocaleString()}
            </div>
          </div>
        </div>

        <div style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 10 }}>
          Citadel combat rating fuses your <strong>Flagship DPS</strong>, all landed <strong>Stronghold Turret Grids</strong>, and <strong>Megastructure Stages</strong>. Reward Multiplier: <strong style={{ color: '#f6c445' }}>{protoMult.toFixed(2)}×</strong>.
        </div>

        {activeEndless ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {/* Live Wave Header */}
            <div
              className="baked-card"
              style={{
                padding: 10,
                borderColor: ocActive ? '#f6c445' : '#38bdf8',
                background: ocActive ? 'rgba(180, 120, 22, 0.20)' : 'rgba(14, 116, 144, 0.16)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span className="font-display" style={{ fontSize: 15.5, fontWeight: 800, color: '#ffffff' }}>
                  WAVE {activeEndless.wave} IN PROGRESS
                  {ocActive && <span style={{ marginLeft: 8, color: '#fde047', fontSize: 12 }}>⚡ OVERCHARGED +50%</span>}
                </span>
                <span style={{ fontSize: 12, fontWeight: 800, color: '#fda4af' }}>
                  Hostiles: {activeEndless.enemiesRemaining}/{activeEndless.enemiesTotal} • {activeEndless.enemyDps} DPS
                </span>
              </div>

              {/* Hostile Target HP Bar */}
              <div style={{ fontSize: 11, color: '#cbd5e1', display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span>Active Hostile Lead Ship</span>
                <span>{Math.max(0, Math.round(activeEndless.enemyHp)).toLocaleString()} / {activeEndless.enemyMaxHp.toLocaleString()} HP</span>
              </div>
              <div style={{ height: 8, borderRadius: 99, background: 'rgba(15, 23, 42, 0.9)', overflow: 'hidden', marginBottom: 8 }}>
                <div
                  style={{
                    height: '100%',
                    width: `${Math.max(0, Math.min(100, (activeEndless.enemyHp / Math.max(1, activeEndless.enemyMaxHp)) * 100))}%`,
                    background: 'linear-gradient(90deg, #e11d48, #fb7185)',
                    transition: 'width 0.12s linear',
                  }}
                />
              </div>

              {/* Citadel Shield & Hull Bars */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 10.5, color: '#7dd3fc', display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                    <span>Shield</span>
                    <span>{Math.round((activeEndless.citadelShield / Math.max(1, activeEndless.citadelMaxShield)) * 100)}%</span>
                  </div>
                  <div style={{ height: 7, borderRadius: 99, background: 'rgba(15, 23, 42, 0.9)', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.max(0, Math.min(100, (activeEndless.citadelShield / Math.max(1, activeEndless.citadelMaxShield)) * 100))}%`,
                        background: 'linear-gradient(90deg, #0284c7, #38bdf8)',
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 10.5, color: '#6ee7b7', display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                    <span>Hull Integrity</span>
                    <span>{Math.round((activeEndless.citadelHp / Math.max(1, activeEndless.citadelMaxHp)) * 100)}%</span>
                  </div>
                  <div style={{ height: 7, borderRadius: 99, background: 'rgba(15, 23, 42, 0.9)', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.max(0, Math.min(100, (activeEndless.citadelHp / Math.max(1, activeEndless.citadelMaxHp)) * 100))}%`,
                        background: 'linear-gradient(90deg, #059669, #34d399)',
                      }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 8, fontSize: 11.5, color: '#f6c445', fontWeight: 700, display: 'flex', justifyContent: 'space-between' }}>
                <span>Sortie Earnings: +{activeEndless.creditsEarned.toLocaleString()} CR</span>
                <span>Mastery Cores Earned: +{activeEndless.coresEarned}</span>
              </div>
            </div>

            {/* Active Tactical Citadel Abilities */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                className="baked-btn baked-btn-gold"
                disabled={ocCdSec > 0}
                onClick={() => triggerCitadelOvercharge()}
                style={{ width: '100%', padding: '8px 10px' }}
              >
                <Zap size={14} /> {ocCdSec > 0 ? `Overcharge (${ocCdSec}s)` : 'Citadel Overcharge (+50%)'}
              </button>
              <button
                className="baked-btn baked-btn-primary"
                disabled={barrageCdSec > 0}
                onClick={() => triggerAetherBarrage()}
                style={{ width: '100%', padding: '8px 10px' }}
              >
                <Flame size={14} /> {barrageCdSec > 0 ? `Barrage (${barrageCdSec}s)` : 'Aether Barrage (-35% HP)'}
              </button>
            </div>

            <button
              className="baked-btn baked-btn-danger"
              onClick={() => stopEndlessDefense()}
              style={{ width: '100%', padding: '7px 10px' }}
            >
              Withdraw Citadel Fleet (Bank All Rewards)
            </button>
          </div>
        ) : highestSectorBossCleared < 3 ? (
          <div
            className="baked-card"
            style={{ padding: 11, borderColor: '#f45b69', display: 'flex', alignItems: 'center', gap: 8, color: '#fda4af', fontSize: 12, fontWeight: 700 }}
          >
            <Lock size={15} />
            <span>
              Clear the <strong>Sector 03 Boss</strong> to commission the Starforge Orbital Citadel and unlock Endless Defense! (Progress: S{highestSectorBossCleared}/3)
            </span>
          </div>
        ) : (
          <button
            className="baked-btn baked-btn-gold"
            onClick={() => startEndlessDefense()}
            style={{ width: '100%', padding: '10px 14px', fontSize: 14 }}
          >
            <Swords size={15} /> Launch Endless Orbital Defense (Wave 1+)
          </button>
        )}
      </div>

      {/* Deterministic Wave 5/10/15... Milestone Ladder */}
      <div className="baked-panel" style={{ padding: 12 }}>
        <div className="font-display" style={{ fontSize: 14, fontWeight: 800, color: '#f6c445', marginBottom: 7, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Award size={15} /> DETERMINISTIC CITADEL WAVE MILESTONES
        </div>
        <div style={{ fontSize: 11.5, color: '#cbd5e1', marginBottom: 8 }}>
          Every 5th wave cleared grants guaranteed <strong>Engineering Mastery Cores</strong> + <strong>Quantum Points (QP)</strong> scaled by active Challenge Protocols!
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
          {milestones.map((w) => {
            const claimed = endlessMilestoneClaimed >= w;
            const nextUp = !claimed && w === Math.ceil((endlessMilestoneClaimed + 1) / 5) * 5;
            return (
              <div
                key={w}
                className="melvor-well"
                style={{
                  padding: '6px 7px',
                  textAlign: 'center',
                  border: `1px solid ${claimed ? '#34d399' : nextUp ? '#f6c445' : 'rgba(148,178,214,0.2)'}`,
                  background: claimed ? 'rgba(16, 185, 129, 0.16)' : undefined,
                }}
              >
                <div className="font-display" style={{ fontSize: 12.5, fontWeight: 800, color: claimed ? '#6ee7b7' : nextUp ? '#fde047' : '#e2e8f0' }}>
                  Wave {w}
                </div>
                <div style={{ fontSize: 10.5, color: claimed ? '#6ee7b7' : '#94a3b8', fontWeight: 700 }}>
                  {claimed ? 'CLAIMED ✓' : `+1 Core • +${1 + Math.floor(w / 10)} QP`}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const EndgameHubView: React.FC<EndgameHubViewProps> = ({ ascensionContent }) => {
  const [tab, setTab] = useState<EndgameTabId>('megastructures');
  const [selectedMegaId, setSelectedMegaId] = useState<MegastructureId>('dyson_swarm');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('art_calib');
  const [generatedCode, setGeneratedCode] = useState<string>('');
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);
  const [inspectInput, setInspectInput] = useState<string>('');
  const [inspectedCard, setInspectedCard] = useState<SharedBlueprintCard | null>(null);
  const [inspectError, setInspectError] = useState<string>('');

  // Primitive / low-frequency subscriptions (NO activeEndless here — stays 60fps!)
  const megastructures = useGameStore((s) => s.endgame.megastructures);
  const skills = useGameStore((s) => s.skills);
  const deepVoidMaxDepth = useGameStore((s) => s.endgame.deepVoidMaxDepth);
  const deepVoidSelectedDepth = useGameStore((s) => s.endgame.deepVoidSelectedDepth);
  const deepVoidClears = useGameStore((s) => s.endgame.deepVoidClears);
  const voidEssence = useGameStore((s) => s.endgame.voidEssence);
  const endlessBestWave = useGameStore((s) => s.endgame.endlessBestWave);
  const endlessRunning = useGameStore((s) => Boolean(s.endgame.activeEndless));
  const masteryCoresTotal = useGameStore((s) => s.endgame.masteryCoresTotal);
  const unlockedMasteryNodes = useGameStore((s) => s.endgame.unlockedMasteryNodes);
  const activeProtocols = useGameStore((s) => s.endgame.activeProtocols);
  const hullRegistry = useGameStore((s) => s.endgame.hullRegistry);

  const credits = useGameStore((s) => s.credits);
  const inventory = useGameStore((s) => s.inventory);
  const quantumPoints = useGameStore((s) => s.quantumPoints);
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const ship = useGameStore((s) => s.ship);

  const buildMegastructureStage = useGameStore((s) => s.buildMegastructureStage);
  const setDeepVoidDepth = useGameStore((s) => s.setDeepVoidDepth);
  const launchDeepVoidSortie = useGameStore((s) => s.launchDeepVoidSortie);
  const unlockMasteryWebNode = useGameStore((s) => s.unlockMasteryWebNode);
  const respecMasteryWeb = useGameStore((s) => s.respecMasteryWeb);
  const toggleChallengeProtocol = useGameStore((s) => s.toggleChallengeProtocol);
  const generateBlueprintShareCode = useGameStore((s) => s.generateBlueprintShareCode);
  const inspectBlueprintShareCode = useGameStore((s) => s.inspectBlueprintShareCode);

  const megaBonuses = useMemo(() => computeMegastructureBonuses(megastructures), [megastructures]);
  const webBonuses = useMemo(() => computeMasteryWebBonuses(unlockedMasteryNodes), [unlockedMasteryNodes]);
  const protoMult = useMemo(() => getProtocolRewardMult(activeProtocols), [activeProtocols]);

  const spentCores = useMemo(
    () => unlockedMasteryNodes.reduce((sum, id) => sum + (MASTERY_WEB_NODE_MAP[id]?.costCores ?? 1), 0),
    [unlockedMasteryNodes]
  );
  const unspentCores = Math.max(0, masteryCoresTotal - spentCores);

  const veteran = useMemo(
    () =>
      getVeteranRankTitle({
        highestSectorBossCleared,
        deepVoidMaxDepth,
        endlessBestWave,
        megaStages: megaBonuses.totalStages,
      }),
    [highestSectorBossCleared, deepVoidMaxDepth, endlessBestWave, megaBonuses.totalStages]
  );

  const selectedMega = MEGASTRUCTURE_MAP[selectedMegaId];
  const selectedMegaStage = megastructures[selectedMegaId] ?? 0;

  const voidPreview = useMemo(() => createDeepVoidEncounter(deepVoidSelectedDepth), [deepVoidSelectedDepth]);
  const voidMods = useMemo(() => getDeepVoidModifiers(deepVoidSelectedDepth), [deepVoidSelectedDepth]);
  const maxSelectableDepth = Math.max(1, deepVoidMaxDepth + 1);
  const deepVoidUnlocked = highestSectorBossCleared >= 25;

  const selectedNode = MASTERY_WEB_NODE_MAP[selectedNodeId] ?? MASTERY_WEB_NODES[0];
  const unlockedSet = useMemo(() => new Set(unlockedMasteryNodes), [unlockedMasteryNodes]);

  const handleGenerateCode = () => {
    const code = generateBlueprintShareCode();
    setGeneratedCode(code);
    setInspectInput(code);
    setInspectedCard(inspectBlueprintShareCode(code));
    setInspectError('');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedNotice(true);
    window.setTimeout(() => setCopiedNotice(false), 2400);
  };

  const handleInspectCode = () => {
    const card = inspectBlueprintShareCode(inspectInput);
    if (!card) {
      setInspectedCard(null);
      setInspectError('Invalid STARWRIGHT Blueprint Code. Codes must begin with "SW1-".');
      return;
    }
    setInspectError('');
    setInspectedCard(card);
  };

  const tabs: Array<{ id: EndgameTabId; label: string; icon: React.ReactNode; badge?: string; accent: string }> = [
    {
      id: 'megastructures',
      label: 'Megastructures',
      icon: <Orbit size={14} />,
      badge: megaBonuses.totalStages > 0 ? `STG ${megaBonuses.totalStages}` : undefined,
      accent: '#f6c445',
    },
    {
      id: 'deep_void',
      label: 'Deep-Void S26+',
      icon: <Crosshair size={14} />,
      badge: deepVoidMaxDepth > 0 ? `D${deepVoidMaxDepth}` : undefined,
      accent: '#c084fc',
    },
    {
      id: 'endless',
      label: 'Endless Defense',
      icon: <ShieldAlert size={14} />,
      badge: endlessRunning ? 'LIVE' : endlessBestWave > 0 ? `W${endlessBestWave}` : undefined,
      accent: '#38bdf8',
    },
    {
      id: 'mastery_web',
      label: 'Mastery Web',
      icon: <Network size={14} />,
      badge: unspentCores > 0 ? `${unspentCores} CORE` : `${unlockedMasteryNodes.length}/12`,
      accent: '#34d399',
    },
    {
      id: 'protocols',
      label: 'Protocols & Share',
      icon: <Share2 size={14} />,
      badge: activeProtocols.length > 0 ? `${protoMult.toFixed(2)}×` : undefined,
      accent: '#fb7185',
    },
    {
      id: 'ascension',
      label: 'Ascension & Armada',
      icon: <Compass size={14} />,
      badge: quantumPoints > 0 ? `${quantumPoints} QP` : undefined,
      accent: '#f59e0b',
    },
  ];

  return (
    <div className="endgame-hub" style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '10px 12px', gap: 10, overflow: 'hidden' }}>
      {/* ==================== TOP COMMAND IDENTITY & RESOURCE STRIP ==================== */}
      <div
        data-tour="endgame-identity"
        className="baked-panel"
        style={{
          padding: '8px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              background: `${veteran.badgeColor}20`,
              border: `1px solid ${veteran.badgeColor}`,
              color: veteran.badgeColor,
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.07em',
              whiteSpace: 'nowrap',
            }}
          >
            ★ {veteran.title}
          </div>
          <div style={{ fontSize: 12.5, color: '#cbd5e1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            <strong style={{ color: '#ffffff' }}>{ship.name}</strong> ({ship.registryCode}) • Sector {highestSectorBossCleared}/25
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div className="melvor-well" style={{ padding: '4px 9px', fontSize: 12, fontWeight: 800, color: '#34d399', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Cpu size={13} /> Mastery Cores: <span>{unspentCores}</span>
            <span style={{ color: '#94a3b8', fontWeight: 600 }}>/{masteryCoresTotal}</span>
          </div>
          <div className="melvor-well" style={{ padding: '4px 9px', fontSize: 12, fontWeight: 800, color: '#c084fc', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Sparkles size={13} /> Void Essence: {voidEssence.toLocaleString()}
          </div>
          <div className="melvor-well" style={{ padding: '4px 9px', fontSize: 12, fontWeight: 800, color: '#f6c445', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Zap size={13} /> {quantumPoints} QP
          </div>
          {activeProtocols.length > 0 && (
            <div
              style={{
                padding: '4px 9px',
                borderRadius: 6,
                background: 'rgba(244, 63, 94, 0.2)',
                border: '1px solid #fb7185',
                fontSize: 11.5,
                fontWeight: 800,
                color: '#fda4af',
              }}
            >
              PROTOCOL {protoMult.toFixed(2)}×
            </div>
          )}
        </div>
      </div>

      {/* ==================== 6-TAB ENDGAME NAVIGATION BAR ==================== */}
      <div data-tour="endgame-tabs" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', flexShrink: 0 }}>
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              className="endgame-tab-btn"
              onClick={() => setTab(t.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
                borderRadius: 7,
                cursor: 'pointer',
                fontFamily: 'var(--font-display)',
                fontSize: 12.5,
                fontWeight: 800,
                letterSpacing: '0.03em',
                color: active ? '#ffffff' : '#cbd5e1',
                background: active
                  ? `linear-gradient(155deg, ${t.accent}3d, rgba(12, 22, 42, 0.94))`
                  : 'rgba(13, 22, 40, 0.84)',
                border: `1.5px solid ${active ? t.accent : 'rgba(148, 178, 214, 0.24)'}`,
                boxShadow: active ? `0 0 12px ${t.accent}33` : undefined,
                transition: 'all 0.14s ease',
              }}
            >
              <span style={{ color: t.accent, display: 'inline-flex' }}>{t.icon}</span>
              <span>{t.label}</span>
              {t.badge && (
                <span
                  style={{
                    padding: '1px 6px',
                    borderRadius: 99,
                    fontSize: 10,
                    fontWeight: 800,
                    background: t.badge === 'LIVE' ? '#e11d48' : `${t.accent}28`,
                    color: t.badge === 'LIVE' ? '#ffffff' : t.accent,
                  }}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ==================== ACTIVE TAB CONTENT ==================== */}
      <div data-tour="endgame-stage" style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: 2, paddingBottom: 46 }}>
        {/* ---------- TAB 1: 3D ORBITAL MEGASTRUCTURES ---------- */}
        {tab === 'megastructures' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.08fr 1fr', gap: 12, alignItems: 'start' }}>
            {/* Left: 3D Animated Orbital Stage + Fleet Aggregate Bonuses */}
            <div data-tour="endgame-stage-hero" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <MegastructureStageCanvas
                asset={selectedMega.asset}
                title={selectedMega.name.toUpperCase()}
                subtitle={selectedMega.tagline}
                accent={selectedMega.accent}
                stage={selectedMegaStage}
                mode="megastructure"
                height={335}
              />

              <div className="baked-panel" style={{ padding: 12 }}>
                <div className="font-display" style={{ fontSize: 13.5, fontWeight: 800, color: '#7dd3fc', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Layers size={15} /> ACTIVE ORBITAL MEGASTRUCTURE FLEET BONUSES ({megaBonuses.totalStages} TOTAL STAGES)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
                  {[
                    { k: 'Attack Power', v: fmtPct(megaBonuses.attackPct), c: '#f45b69' },
                    { k: 'Deflector Shield', v: fmtPct(megaBonuses.shieldPct), c: '#38bdf8' },
                    { k: 'Max Hull HP', v: fmtPct(megaBonuses.hpPct), c: '#34d399' },
                    { k: 'Action Speed', v: fmtPct(megaBonuses.speedPct), c: '#f6c445' },
                    { k: 'Global XP & Loot', v: `${fmtPct(megaBonuses.xpPct)} / ${fmtPct(megaBonuses.lootPct)}`, c: '#c084fc' },
                    { k: 'Deep-Void Damage', v: fmtPct(megaBonuses.deepVoidDmgPct), c: '#e879f9' },
                  ].map((b) => (
                    <div key={b.k} className="melvor-well" style={{ padding: '6px 8px' }}>
                      <div style={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 700 }}>{b.k}</div>
                      <div className="font-display" style={{ fontSize: 14.5, fontWeight: 800, color: b.c }}>{b.v}</div>
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: 11.5, color: '#cbd5e1', marginTop: 8 }}>
                  Completing <strong>Stage 5</strong> of any Megastructure unlocks <strong>Infinite Overclock (OC+)</strong> tiers AND awards <strong>+1 Engineering Mastery Core</strong> (plus +1 Core every 2 Overclock tiers)!
                </div>
              </div>
            </div>

            {/* Right: 3 Megastructure Build & Overclock Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {MEGASTRUCTURES.map((m) => {
                const stg = megastructures[m.id] ?? 0;
                const cost = getMegastructureStageCost(m.id, stg, computeDisciplineEffectsCached(skills).citadelCostMult);
                const unlocked = highestSectorBossCleared >= m.minSectorCleared && ship.hullTier >= m.minHullTier;
                const hasCr = credits >= cost.credits;
                const hasMats = cost.materials.every((mat) => (inventory[mat.itemId] ?? 0) >= mat.qty);
                const canBuild = unlocked && hasCr && hasMats;
                const isSelected = selectedMegaId === m.id;

                return (
                  <div
                    key={m.id}
                    className="baked-card"
                    onClick={() => setSelectedMegaId(m.id)}
                    style={{
                      padding: 12,
                      cursor: 'pointer',
                      borderColor: isSelected ? m.accent : undefined,
                      boxShadow: isSelected ? `0 0 14px ${m.accent}2c` : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', gap: 11, alignItems: 'center', marginBottom: 8 }}>
                      <div
                        className="melvor-well"
                        style={{
                          width: 64,
                          height: 64,
                          borderRadius: 8,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          border: `1px solid ${m.accent}55`,
                        }}
                      >
                        <img src={m.asset} alt={m.name} style={{ width: 58, height: 58, objectFit: 'contain' }} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <span className="font-display" style={{ fontSize: 15, fontWeight: 800, color: '#ffffff' }}>
                            {m.name}
                          </span>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: 99,
                              fontSize: 11,
                              fontWeight: 800,
                              background: stg > 5 ? 'rgba(246,196,69,0.22)' : `${m.accent}24`,
                              color: stg > 5 ? '#fde047' : m.accent,
                            }}
                          >
                            {stg <= 5 ? `Stage ${stg}/5` : `OC +${stg - 5}`}
                          </span>
                        </div>
                        <div style={{ fontSize: 11.5, color: '#cbd5e1', marginTop: 2 }}>{m.stageBonusSummary}</div>
                        {/* 5 Stage Pips */}
                        <div style={{ display: 'flex', gap: 4, marginTop: 6, alignItems: 'center' }}>
                          {[1, 2, 3, 4, 5].map((pip) => (
                            <div
                              key={pip}
                              style={{
                                flex: 1,
                                height: 6,
                                borderRadius: 99,
                                background: stg >= pip ? m.accent : 'rgba(30, 41, 59, 0.9)',
                                boxShadow: stg >= pip ? `0 0 6px ${m.accent}88` : undefined,
                              }}
                            />
                          ))}
                          {stg > 5 && (
                            <span style={{ fontSize: 10.5, fontWeight: 800, color: '#fde047', marginLeft: 4 }}>
                              ⚡OC+{stg - 5}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {!unlocked ? (
                      <div
                        className="melvor-well"
                        style={{ padding: '7px 10px', fontSize: 12, color: '#fda4af', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}
                      >
                        <Lock size={13} /> Requires Sector {m.minSectorCleared} Boss Cleared &amp; Flagship Tier {m.minHullTier} (Current: S{highestSectorBossCleared}, T{ship.hullTier})
                      </div>
                    ) : (
                      <>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8, fontSize: 12, fontWeight: 700 }}>
                          <span style={{ color: hasCr ? '#f6c445' : '#f45b69' }}>
                            {cost.credits.toLocaleString()} CR
                          </span>
                          {cost.materials.map((mat) => {
                            const have = inventory[mat.itemId] ?? 0;
                            const ok = have >= mat.qty;
                            return (
                              <span
                                key={mat.itemId}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  color: ok ? '#e2e8f0' : '#fda4af',
                                }}
                              >
                                <ItemBakedIcon itemId={mat.itemId} size={16} />
                                {have.toLocaleString()}/{mat.qty.toLocaleString()} {ITEMS[mat.itemId]?.name ?? mat.itemId}
                              </span>
                            );
                          })}
                        </div>
                        <button
                          className={`baked-btn ${cost.isOverclock ? 'baked-btn-gold' : 'baked-btn-primary'}`}
                          style={{ width: '100%', padding: '7px 10px' }}
                          disabled={!canBuild}
                          onClick={(e) => {
                            e.stopPropagation();
                            buildMegastructureStage(m.id);
                          }}
                        >
                          <Zap size={14} /> {cost.isOverclock ? `Engage ${cost.nextStageLabel}` : `Construct ${cost.nextStageLabel}`}
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ---------- TAB 2: DEEP-VOID FRONTIER (PROCEDURAL SECTORS S26+) ---------- */}
        {tab === 'deep_void' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.12fr', gap: 12, alignItems: 'start' }}>
            {/* Left: Abyssal Rift Stage + Depth Controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <MegastructureStageCanvas
                asset="assets/baked/megastructures/mega_void_rift.webp"
                title={`DEEP-VOID FRONTIER • SECTOR ${25 + deepVoidSelectedDepth}`}
                subtitle={`Abyssal Depth ${deepVoidSelectedDepth} • Personal Best: Depth ${deepVoidMaxDepth}`}
                accent="#c084fc"
                mode="void_rift"
                height={320}
              />

              <div className="baked-panel" style={{ padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="font-display" style={{ fontSize: 13.5, fontWeight: 800, color: '#e9d5ff' }}>
                    SELECT DEEP-VOID RIFT DEPTH
                  </span>
                  <span style={{ fontSize: 12, color: '#c084fc', fontWeight: 800 }}>
                    Total Clears: {deepVoidClears}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 8 }}>
                  <button
                    className="baked-btn"
                    disabled={deepVoidSelectedDepth <= 1}
                    onClick={() => setDeepVoidDepth(Math.max(1, deepVoidSelectedDepth - 5))}
                    style={{ padding: '6px 10px' }}
                  >
                    -5
                  </button>
                  <button
                    className="baked-btn"
                    disabled={deepVoidSelectedDepth <= 1}
                    onClick={() => setDeepVoidDepth(deepVoidSelectedDepth - 1)}
                    style={{ padding: '6px 10px' }}
                  >
                    -1
                  </button>
                  <div
                    className="melvor-well font-display"
                    style={{ flex: 1, textAlign: 'center', padding: '7px 10px', fontSize: 15, fontWeight: 800, color: '#ffffff' }}
                  >
                    Depth {deepVoidSelectedDepth} (S{25 + deepVoidSelectedDepth})
                  </div>
                  <button
                    className="baked-btn"
                    disabled={deepVoidSelectedDepth >= maxSelectableDepth}
                    onClick={() => setDeepVoidDepth(deepVoidSelectedDepth + 1)}
                    style={{ padding: '6px 10px' }}
                  >
                    +1
                  </button>
                  <button
                    className="baked-btn baked-btn-primary"
                    disabled={deepVoidSelectedDepth === maxSelectableDepth}
                    onClick={() => setDeepVoidDepth(maxSelectableDepth)}
                    style={{ padding: '6px 10px' }}
                  >
                    Max (D{maxSelectableDepth})
                  </button>
                </div>

                <div style={{ fontSize: 11.5, color: '#cbd5e1' }}>
                  Hyper-Relay Deep-Void Damage Bonus: <strong style={{ color: '#e879f9' }}>{fmtPct(megaBonuses.deepVoidDmgPct)}</strong> • First clear of any new Depth awards <strong>+1 Engineering Mastery Core</strong>!
                </div>
              </div>
            </div>

            {/* Right: Procedural Boss Dossier & Modifiers */}
            <div className="baked-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 11 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div
                  className="melvor-well"
                  style={{
                    width: 82,
                    height: 82,
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1.5px solid rgba(192, 132, 252, 0.55)',
                    flexShrink: 0,
                  }}
                >
                  <img src={voidPreview.asset} alt={voidPreview.name} style={{ width: 72, height: 72, objectFit: 'contain' }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: '#c084fc', letterSpacing: '0.07em' }}>
                    PROCEDURAL SINGULARITY BOSS • LV {voidPreview.level}
                  </div>
                  <div className="font-display" style={{ fontSize: 17.5, fontWeight: 800, color: '#ffffff' }}>
                    {voidPreview.name}
                  </div>
                  <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 2 }}>
                    Primary Weakness: <strong style={{ color: '#f6c445', textTransform: 'uppercase' }}>{voidPreview.weakness}</strong> • Attack Cadence: <strong>{voidPreview.attackInterval}s</strong>
                  </div>
                </div>
              </div>

              {/* Boss Combat Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 7 }}>
                {[
                  { k: 'BOSS HULL', v: voidPreview.maxHp.toLocaleString(), c: '#fb7185' },
                  { k: 'BOSS SHIELD', v: voidPreview.maxShield.toLocaleString(), c: '#38bdf8' },
                  { k: 'ATTACK', v: voidPreview.attackPower.toLocaleString(), c: '#f97316' },
                  { k: 'DEFENSE', v: voidPreview.defense.toLocaleString(), c: '#94a3b8' },
                ].map((s) => (
                  <div key={s.k} className="melvor-well" style={{ padding: '7px 8px' }}>
                    <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 700 }}>{s.k}</div>
                    <div className="font-display" style={{ fontSize: 14, fontWeight: 800, color: s.c }}>{s.v}</div>
                  </div>
                ))}
              </div>

              {/* Rotating Void Modifiers */}
              <div>
                <div className="font-display" style={{ fontSize: 12.5, fontWeight: 800, color: '#e9d5ff', marginBottom: 6 }}>
                  ACTIVE ROTATING VOID MODIFIERS ({voidMods.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {voidMods.map((mod) => (
                    <div
                      key={mod.id}
                      className="baked-card"
                      style={{
                        padding: '8px 10px',
                        borderColor: `${mod.color}66`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <span className="font-display" style={{ fontSize: 13, fontWeight: 800, color: mod.color }}>
                        ◆ {mod.name}
                      </span>
                      <span style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 700 }}>{mod.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Guaranteed Rewards Preview */}
              <div className="melvor-well" style={{ padding: 10 }}>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: '#f6c445', marginBottom: 5 }}>
                  VICTORY PAYOUT (SCALED BY {protoMult.toFixed(2)}× PROTOCOLS)
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12, fontWeight: 700 }}>
                  <span style={{ color: '#f6c445' }}>+{Math.round(voidPreview.creditsReward * protoMult).toLocaleString()} CR</span>
                  <span style={{ color: '#c084fc' }}>+{Math.max(2, Math.round((2 + deepVoidSelectedDepth * 1.4) * protoMult))} Void Essence</span>
                  <span style={{ color: '#7dd3fc' }}>+{Math.max(1, Math.round((1 + Math.floor(deepVoidSelectedDepth / 4)) * protoMult))} QP</span>
                  {deepVoidSelectedDepth > deepVoidMaxDepth && (deepVoidSelectedDepth === 1 || deepVoidSelectedDepth % 2 === 0) && (
                    <span style={{ color: '#34d399' }}>+{Math.max(1, Math.round(1 * protoMult))} Mastery Core (Depth Milestone!)</span>
                  )}
                </div>
              </div>

              {!deepVoidUnlocked ? (
                <div
                  className="baked-card"
                  style={{ padding: 12, borderColor: '#f45b69', display: 'flex', alignItems: 'center', gap: 9, color: '#fda4af', fontSize: 12.5, fontWeight: 700 }}
                >
                  <Lock size={16} />
                  <span>
                    Clear the <strong>Sector 25 Sovereign Boss</strong> to pierce the Horizon Rift and unlock Deep-Void S26+ Sorties! (Current Progress: Sector {highestSectorBossCleared}/25)
                  </span>
                </div>
              ) : (
                <button
                  className="baked-btn baked-btn-gold"
                  onClick={() => launchDeepVoidSortie(deepVoidSelectedDepth)}
                  style={{ width: '100%', padding: '11px 14px', fontSize: 14.5 }}
                >
                  <Swords size={16} /> Launch Deep-Void Depth {deepVoidSelectedDepth} Sortie (Enter Live Arena)
                </button>
              )}
            </div>
          </div>
        )}

        {/* ---------- TAB 3: ENDLESS ORBITAL DEFENSE (STARFORGE CITADEL) ---------- */}
        {tab === 'endless' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.05fr 1fr', gap: 12, alignItems: 'start' }}>
            <MegastructureStageCanvas
              asset="assets/baked/megastructures/mega_citadel_fortress.webp"
              title="STARFORGE ORBITAL CITADEL"
              subtitle={endlessRunning ? 'LIVE SIEGE DEFENSE ACTIVE — ALL BATTERIES FIRING' : 'STANDBY — READY FOR ENDLESS WAVE PROTOCOL'}
              accent="#38bdf8"
              mode="citadel"
              height={395}
            />
            <EndlessDefenseLivePanel />
          </div>
        )}

        {/* ---------- TAB 4: ENGINEERING MASTERY WEB (12-NODE CONSTELLATION + 4 KEYSTONES) ---------- */}
        {tab === 'mastery_web' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 0.95fr', gap: 12, alignItems: 'start' }}>
            {/* Interactive SVG Constellation Canvas */}
            <div
              className="baked-panel endgame-web-stage"
              style={{
                padding: 12,
                position: 'relative',
                background: 'radial-gradient(circle at 50% 50%, rgba(18, 36, 68, 0.92), rgba(5, 10, 22, 0.98))',
                minHeight: 420,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span className="font-display" style={{ fontSize: 14, fontWeight: 800, color: '#6ee7b7', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Network size={16} /> ENGINEERING MASTERY CONSTELLATION
                </span>
                <span style={{ fontSize: 12, fontWeight: 800, color: '#f6c445', whiteSpace: 'nowrap', flexShrink: 0 }}>
                  Cores: {unspentCores}/{masteryCoresTotal}
                </span>
              </div>

              <div style={{ position: 'relative', width: '100%', height: 375 }}>
                {/* Central 3D Mastery Core Image */}
                <img
                  src="assets/baked/megastructures/mega_mastery_core.webp"
                  alt="Mastery Quantum Core"
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    width: 86,
                    height: 86,
                    transform: 'translate(-50%, -50%)',
                    objectFit: 'contain',
                    pointerEvents: 'none',
                    filter: 'drop-shadow(0 0 14px rgba(56, 189, 248, 0.45))',
                    zIndex: 2,
                  }}
                />

                <svg viewBox="-14 -8 128 118" preserveAspectRatio="xMidYMid meet" style={{ width: '100%', height: '100%', display: 'block' }}>
                  {/* Subtle concentric guide rings */}
                  <circle cx="50" cy="50" r="19" fill="none" stroke="rgba(148,178,214,0.14)" strokeWidth="0.35" strokeDasharray="1.5 1.5" />
                  <circle cx="50" cy="50" r="37" fill="none" stroke="rgba(148,178,214,0.12)" strokeWidth="0.35" strokeDasharray="1.5 1.5" />
                  <circle cx="50" cy="50" r="54" fill="none" stroke="rgba(148,178,214,0.1)" strokeWidth="0.35" />

                  {/* Branch Labels in corners — generous margins, clear of all node labels */}
                  <text x="-10" y="-2.5" fill="#fb7185" fontSize="2.7" fontWeight="800" letterSpacing="0.15">ARTILLERY</text>
                  <text x="110" y="-2.5" fill="#38bdf8" fontSize="2.7" fontWeight="800" textAnchor="end" letterSpacing="0.15">AEGIS</text>
                  <text x="-10" y="106.5" fill="#fbbf24" fontSize="2.7" fontWeight="800" letterSpacing="0.15">INDUSTRY</text>
                  <text x="110" y="106.5" fill="#34d399" fontSize="2.7" fontWeight="800" textAnchor="end" letterSpacing="0.15">ARMADA</text>

                  {/* Energy Conduits */}
                  {MASTERY_WEB_NODES.map((node) => {
                    const parents = node.requires.length > 0 ? node.requires.map((id) => MASTERY_WEB_NODE_MAP[id]) : [{ x: 50, y: 50, id: 'core' }];
                    const isUnlocked = unlockedSet.has(node.id);
                    const reqMet = node.requires.every((r) => unlockedSet.has(r));
                    return parents.map((p) => (
                      <line
                        key={`${p.id}-${node.id}`}
                        x1={p.x}
                        y1={p.y}
                        x2={node.x}
                        y2={node.y}
                        stroke={isUnlocked ? node.accent : reqMet ? `${node.accent}77` : 'rgba(100, 116, 139, 0.35)'}
                        strokeWidth={isUnlocked ? 1.15 : 0.65}
                        strokeDasharray={isUnlocked ? undefined : '1.4 1.2'}
                      />
                    ));
                  })}

                  {/* Interactive Nodes */}
                  {MASTERY_WEB_NODES.map((node) => {
                    const isUnlocked = unlockedSet.has(node.id);
                    const reqMet = node.requires.every((r) => unlockedSet.has(r));
                    const canUnlock = !isUnlocked && reqMet && unspentCores >= node.costCores;
                    const isSelected = selectedNodeId === node.id;
                    const r = node.isKeystone ? 5.2 : 3.9;

                    return (
                      <g
                        key={node.id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setSelectedNodeId(node.id)}
                      >
                        {(isSelected || canUnlock) && (
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r={r + 1.9}
                            fill="none"
                            stroke={isSelected ? '#ffffff' : node.accent}
                            strokeWidth={isSelected ? 0.8 : 0.55}
                            strokeOpacity={isSelected ? 0.95 : 0.65}
                          />
                        )}
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={r}
                          fill={isUnlocked ? node.accent : reqMet ? 'rgba(15, 28, 52, 0.96)' : 'rgba(10, 15, 28, 0.92)'}
                          stroke={isUnlocked ? '#ffffff' : reqMet ? node.accent : '#475569'}
                          strokeWidth={node.isKeystone ? 0.9 : 0.65}
                        />
                        <text
                          x={node.x}
                          y={node.y + 1.1}
                          textAnchor="middle"
                          fill={isUnlocked ? '#06101f' : reqMet ? '#ffffff' : '#64748b'}
                          fontSize={node.isKeystone ? '2.6' : '2.4'}
                          fontWeight="900"
                        >
                          {isUnlocked ? '✓' : node.costCores}
                        </text>
                        <text
                          x={node.x}
                          y={node.y + r + 3.8}
                          textAnchor="middle"
                          fill={isUnlocked ? '#ffffff' : reqMet ? '#e2e8f0' : '#94a3b8'}
                          stroke="#050b16"
                          strokeWidth="0.85"
                          paintOrder="stroke"
                          fontSize="2.35"
                          fontWeight="800"
                        >
                          {node.shortTag}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Right: Selected Node Inspector + Active Summary + Free Respec */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="baked-panel" style={{ padding: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 800,
                      letterSpacing: '0.07em',
                      color: selectedNode.accent,
                      textTransform: 'uppercase',
                    }}
                  >
                    {selectedNode.isKeystone ? '★ GAMEPLAY-CHANGING KEYSTONE' : `${selectedNode.branch} NODE`}
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#f6c445' }}>
                    Cost: {selectedNode.costCores} Core{selectedNode.costCores > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="font-display" style={{ fontSize: 17, fontWeight: 800, color: '#ffffff', marginBottom: 6 }}>
                  {selectedNode.name}
                </div>
                <div style={{ fontSize: 13, color: '#e2e8f0', lineHeight: 1.45, marginBottom: 8 }}>
                  {selectedNode.summary}
                </div>

                {selectedNode.tradeoff && (
                  <div
                    style={{
                      padding: '7px 9px',
                      borderRadius: 6,
                      background: 'rgba(244, 63, 94, 0.16)',
                      border: '1px solid rgba(251, 113, 133, 0.5)',
                      fontSize: 12,
                      color: '#fda4af',
                      fontWeight: 700,
                      marginBottom: 9,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <AlertTriangle size={14} /> {selectedNode.tradeoff}
                  </div>
                )}

                {unlockedSet.has(selectedNode.id) ? (
                  <div
                    className="melvor-well"
                    style={{ padding: '8px 10px', textAlign: 'center', color: '#6ee7b7', fontSize: 13, fontWeight: 800 }}
                  >
                    <CheckCircle2 size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> NODE ACTIVE IN MASTERY WEB
                  </div>
                ) : (
                  <button
                    className="baked-btn baked-btn-gold"
                    style={{ width: '100%', padding: '9px 12px' }}
                    disabled={
                      unspentCores < selectedNode.costCores ||
                      !selectedNode.requires.every((r) => unlockedSet.has(r))
                    }
                    onClick={() => unlockMasteryWebNode(selectedNode.id)}
                  >
                    <Zap size={14} />
                    {!selectedNode.requires.every((r) => unlockedSet.has(r))
                      ? `Requires ${selectedNode.requires.map((r) => MASTERY_WEB_NODE_MAP[r]?.name).join(', ')}`
                      : unspentCores < selectedNode.costCores
                      ? `Need ${selectedNode.costCores} Mastery Core${selectedNode.costCores > 1 ? 's' : ''}`
                      : `Unlock Node (${selectedNode.costCores} Core${selectedNode.costCores > 1 ? 's' : ''})`}
                  </button>
                )}
              </div>

              {/* Active Mastery Totals + Free Respec */}
              <div className="baked-panel" style={{ padding: 12 }}>
                <div className="font-display" style={{ fontSize: 13.5, fontWeight: 800, color: '#7dd3fc', marginBottom: 7 }}>
                  ACTIVE MASTERY WEB TOTALS
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 12, marginBottom: 10 }}>
                  <div className="melvor-well" style={{ padding: '5px 8px' }}>Attack: <strong style={{ color: '#fb7185' }}>{fmtPct(webBonuses.attackPct)}</strong></div>
                  <div className="melvor-well" style={{ padding: '5px 8px' }}>Crit Chance: <strong style={{ color: '#f6c445' }}>{fmtPct(webBonuses.critPct)}</strong></div>
                  <div className="melvor-well" style={{ padding: '5px 8px' }}>Shield / HP: <strong style={{ color: '#38bdf8' }}>{fmtPct(webBonuses.shieldPct)} / {fmtPct(webBonuses.hpPct)}</strong></div>
                  <div className="melvor-well" style={{ padding: '5px 8px' }}>Speed / 2×: <strong style={{ color: '#fbbf24' }}>{fmtPct(webBonuses.speedPct)} / {fmtPct(webBonuses.doubleOutputPct)}</strong></div>
                  <div className="melvor-well" style={{ padding: '5px 8px' }}>XP / Loot: <strong style={{ color: '#34d399' }}>{fmtPct(webBonuses.xpPct)} / {fmtPct(webBonuses.lootPct)}</strong></div>
                  <div className="melvor-well" style={{ padding: '5px 8px' }}>Armada Mult: <strong style={{ color: '#4ade80' }}>{webBonuses.armadaBonusMult.toFixed(1)}×</strong></div>
                </div>
                <button
                  className="baked-btn"
                  style={{ width: '100%', padding: '7px 10px' }}
                  disabled={unlockedMasteryNodes.length === 0}
                  onClick={() => respecMasteryWeb()}
                >
                  <RotateCcw size={13} /> Free Respec Web (Refund All {spentCores} Spent Cores)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---------- TAB 5: VETERAN IDENTITY, CHALLENGE PROTOCOLS & BLUEPRINT SHARE CODES ---------- */}
        {tab === 'protocols' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {/* Row 1: Veteran Identity + Hull Registry History */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.15fr', gap: 11 }}>
              <div className="baked-panel" style={{ padding: 13 }}>
                <div className="font-display" style={{ fontSize: 15, fontWeight: 800, color: veteran.badgeColor, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Award size={16} /> VETERAN COMMAND IDENTITY
                </div>
                <div style={{ fontSize: 12.5, color: '#cbd5e1', marginBottom: 8 }}>
                  Permanent service record for <strong style={{ color: '#ffffff' }}>{ship.name}</strong> ({ship.registryCode}).
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                  <div className="melvor-well" style={{ padding: '6px 9px' }}>
                    <div style={{ fontSize: 10.5, color: '#94a3b8' }}>HIGHEST SECTOR</div>
                    <div className="font-display" style={{ fontSize: 16, fontWeight: 800, color: '#38bdf8' }}>S{highestSectorBossCleared}/25</div>
                  </div>
                  <div className="melvor-well" style={{ padding: '6px 9px' }}>
                    <div style={{ fontSize: 10.5, color: '#94a3b8' }}>DEEP-VOID DEPTH</div>
                    <div className="font-display" style={{ fontSize: 16, fontWeight: 800, color: '#c084fc' }}>Depth {deepVoidMaxDepth}</div>
                  </div>
                  <div className="melvor-well" style={{ padding: '6px 9px' }}>
                    <div style={{ fontSize: 10.5, color: '#94a3b8' }}>CITADEL BEST WAVE</div>
                    <div className="font-display" style={{ fontSize: 16, fontWeight: 800, color: '#f6c445' }}>Wave {endlessBestWave}</div>
                  </div>
                  <div className="melvor-well" style={{ padding: '6px 9px' }}>
                    <div style={{ fontSize: 10.5, color: '#94a3b8' }}>MEGASTRUCTURE STAGES</div>
                    <div className="font-display" style={{ fontSize: 16, fontWeight: 800, color: '#34d399' }}>{megaBonuses.totalStages}</div>
                  </div>
                </div>
              </div>

              <div className="baked-panel" style={{ padding: 13 }}>
                <div className="font-display" style={{ fontSize: 15, fontWeight: 800, color: '#7dd3fc', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Shield size={16} /> FLAGSHIP HULL REGISTRY HISTORY ({hullRegistry.length}/10)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 130, overflowY: 'auto' }}>
                  {hullRegistry.map((entry) => (
                    <div
                      key={entry.hullTier}
                      className="melvor-well"
                      style={{ padding: '6px 9px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}
                    >
                      <span>
                        <strong style={{ color: '#f6c445' }}>T{entry.hullTier}</strong> · <strong style={{ color: '#ffffff' }}>{entry.hullName}</strong>
                      </span>
                      <span style={{ color: '#94a3b8', fontSize: 11 }}>
                        Commissioned {new Date(entry.commissionedAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Row 2: 4 NG+ Challenge Protocols */}
            <div className="baked-panel" style={{ padding: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span className="font-display" style={{ fontSize: 15.5, fontWeight: 800, color: '#fb7185', display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Flame size={16} /> NG+ CHALLENGE PROTOCOLS (STACKABLE REWARD MULTIPLIER: {protoMult.toFixed(2)}×)
                </span>
                <span style={{ fontSize: 12, color: '#cbd5e1' }}>
                  Active: <strong style={{ color: '#ffffff' }}>{activeProtocols.length}/4</strong>
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                {CHALLENGE_PROTOCOLS.map((proto) => {
                  const active = activeProtocols.includes(proto.id);
                  return (
                    <div
                      key={proto.id}
                      className="baked-card"
                      style={{
                        padding: 11,
                        borderColor: active ? proto.accent : undefined,
                        background: active ? `${proto.accent}1a` : undefined,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <span className="font-display" style={{ fontSize: 14.5, fontWeight: 800, color: proto.accent }}>
                            {proto.name}
                          </span>
                          <span
                            style={{
                              padding: '2px 7px',
                              borderRadius: 99,
                              fontSize: 10.5,
                              fontWeight: 800,
                              background: active ? proto.accent : 'rgba(30,41,59,0.85)',
                              color: active ? '#06101f' : '#cbd5e1',
                            }}
                          >
                            +{proto.prestigeRewardBonusPct}% REWARDS
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: '#d5e2f2', marginTop: 4, lineHeight: 1.4 }}>{proto.ruleSummary}</div>
                      </div>
                      <button
                        className={`baked-btn ${active ? 'baked-btn-danger' : 'baked-btn-primary'}`}
                        style={{ width: '100%', padding: '6px 10px', fontSize: 12 }}
                        onClick={() => toggleChallengeProtocol(proto.id as ChallengeProtocolId)}
                      >
                        {active ? 'Deactivate Protocol' : 'Engage Challenge Protocol'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Row 3: Blueprint Card & Share Codes (SW1-...) */}
            <div className="baked-panel-gold" style={{ padding: 13 }}>
              <div className="font-display" style={{ fontSize: 15.5, fontWeight: 800, color: '#f6c445', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 7 }}>
                <Share2 size={16} /> FLAGSHIP BLUEPRINT CARD &amp; SHARE CODES (SW1-...)
              </div>
              <div style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 9 }}>
                Export your Flagship Hull, Paint, Reactor Grid, Mastery Web, Megastructures &amp; Protocols into a compact offline share code — or paste any commander&apos;s code below to inspect their fleet build!
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.15fr', gap: 11 }}>
                {/* Export Box */}
                <div className="melvor-well" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <button className="baked-btn baked-btn-gold" onClick={handleGenerateCode} style={{ width: '100%', padding: '8px 12px' }}>
                    {copiedNotice ? <><Check size={14} /> Blueprint Code Copied!</> : <><Clipboard size={14} /> Generate &amp; Copy My Blueprint Code</>}
                  </button>
                  {generatedCode && (
                    <textarea
                      readOnly
                      value={generatedCode}
                      rows={3}
                      style={{
                        width: '100%',
                        resize: 'none',
                        padding: 7,
                        borderRadius: 6,
                        background: 'rgba(6, 12, 24, 0.9)',
                        border: '1px solid rgba(246, 196, 69, 0.45)',
                        color: '#fde047',
                        fontSize: 11,
                        fontFamily: 'monospace',
                      }}
                    />
                  )}
                </div>

                {/* Inspect Box */}
                <div className="melvor-well" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      value={inspectInput}
                      onChange={(e) => setInspectInput(e.target.value)}
                      placeholder="Paste SW1-... Blueprint Share Code here"
                      style={{
                        flex: 1,
                        padding: '7px 9px',
                        borderRadius: 6,
                        background: 'rgba(6, 12, 24, 0.9)',
                        border: '1px solid rgba(56, 189, 248, 0.35)',
                        color: '#ffffff',
                        fontSize: 12,
                      }}
                    />
                    <button className="baked-btn baked-btn-primary" onClick={handleInspectCode} style={{ padding: '7px 12px' }}>
                      <Search size={14} /> Inspect
                    </button>
                  </div>
                  {inspectError && <div style={{ fontSize: 11.5, color: '#fda4af', fontWeight: 700 }}>{inspectError}</div>}
                  {inspectedCard && (
                    <div
                      className="baked-card"
                      style={{ padding: 10, borderColor: '#38bdf8', display: 'flex', gap: 10, alignItems: 'center' }}
                    >
                      <img
                        src={HULL_TIERS[Math.max(0, Math.min(HULL_TIERS.length - 1, inspectedCard.hull - 1))]?.asset}
                        alt={inspectedCard.name}
                        style={{ width: 58, height: 58, objectFit: 'contain', flexShrink: 0 }}
                      />
                      <div style={{ flex: 1, minWidth: 0, fontSize: 11.5, color: '#e2e8f0' }}>
                        <div className="font-display" style={{ fontSize: 14.5, fontWeight: 800, color: '#ffffff' }}>
                          {inspectedCard.name} <span style={{ color: '#7dd3fc', fontSize: 11.5 }}>({inspectedCard.reg})</span>
                        </div>
                        <div style={{ color: '#f6c445', fontWeight: 700 }}>
                          Hull Tier {inspectedCard.hull} • Doctrine: {inspectedCard.doctrine.toUpperCase()} • Paint: {inspectedCard.paint.toUpperCase()}
                        </div>
                        <div style={{ marginTop: 3, color: '#cbd5e1' }}>
                          S{inspectedCard.sector}/25 · Deep-Void D{inspectedCard.voidDepth} · Citadel W{inspectedCard.endlessWave} · Colonies: {inspectedCard.colonies} · Mastery: {inspectedCard.mastery.length}/12 · Megas: {inspectedCard.megas.dyson_swarm + inspectedCard.megas.orbital_shipyard + inspectedCard.megas.hyper_relay}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------- TAB 6: ASCENSION & ARMADA EXPEDITIONS ---------- */}
        {tab === 'ascension' && ascensionContent}
      </div>
    </div>
  );
};
