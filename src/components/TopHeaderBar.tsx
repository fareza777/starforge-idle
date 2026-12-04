import React, { useEffect, useState } from 'react';
import { HelpCircle, Home } from 'lucide-react';
import { useGameStore, XP_TABLE, MAX_SKILL_LEVEL } from '../store/useGameStore';
import { SKILL_MAP } from '../data/skills';
import { HULL_TIERS } from '../data/shipEvolution';
import { getStoryOpsReadyBreakdown } from '../data/storyPhase2';
import { MASTERY_WEB_NODE_MAP } from '../data/phase6Endgame';
import { PAGE_TOUR_GUIDES } from '../data/pageTourGuides';
import { getUnlockedBridgeDecks } from '../data/departments';
import { NavBakedIcon, SkillIcon } from './SkillIcon';

interface TopHeaderBarProps {
  onOpenMainMenu?: () => void;
}

export const TopHeaderBar: React.FC<TopHeaderBarProps> = ({ onOpenMainMenu }) => {
  const activeView = useGameStore((s) => s.activeView);
  const selectedSkillId = useGameStore((s) => s.selectedSkillId);
  const setView = useGameStore((s) => s.setView);
  const selectedSectorId = useGameStore((s) => s.selectedSectorId);
  const highestSectorBossCleared = useGameStore((s) => s.highestSectorBossCleared);
  const credits = useGameStore((s) => s.credits);
  const inventory = useGameStore((s) => s.inventory);
  const skills = useGameStore((s) => s.skills);
  const hullTier = useGameStore((s) => s.ship.hullTier);
  const unlockedAchievements = useGameStore((s) => s.unlockedAchievements);
  const claimedAchievements = useGameStore((s) => s.claimedAchievements);
  const unclaimedAchievementCount = unlockedAchievements.filter((id) => !claimedAchievements.includes(id)).length;
  const inCombat = useGameStore((s) => Boolean(s.activeCombat));
  const strongholdLandedCount = useGameStore((s) =>
    Object.values(s.stronghold.colonies).filter((c) => c.landed).length
  );
  const strongholdSiegeActive = useGameStore((s) =>
    Object.values(s.stronghold.colonies).some((c) => Boolean(c.activeSiege))
  );
  const endlessDefenseRunning = useGameStore((s) => Boolean(s.endgame.activeEndless));
  const unspentMasteryCores = useGameStore((s) => {
    const spent = s.endgame.unlockedMasteryNodes.reduce(
      (sum, id) => sum + (MASTERY_WEB_NODE_MAP[id]?.costCores ?? 1),
      0
    );
    return Math.max(0, s.endgame.masteryCoresTotal - spent);
  });
  const sectorAnomalies = useGameStore((s) => s.sectorAnomalies);
  const lastDailyClaimDate = useGameStore((s) => s.lastDailyClaimDate);
  const setShowDailyModal = useGameStore((s) => s.setShowDailyModal);
  const setShowMasteryModal = useGameStore((s) => s.setShowMasteryModal);
  const startPageTour = useGameStore((s) => s.startPageTour);
  const hasPageTour = Boolean(PAGE_TOUR_GUIDES[activeView]);
  const story = useGameStore((s) => s.story);
  const stats = useGameStore((s) => s.stats);
  const ascensionCount = useGameStore((s) => s.ascensionCount);
  const guidedOnboarding = useGameStore((s) => s.guidedOnboarding);
  const equippedParts = useGameStore((s) => s.equippedParts);
  const getShipComputedStats = useGameStore((s) => s.getShipComputedStats);
  const getActiveSynergies = useGameStore((s) => s.getActiveSynergies);
  const getTotalSkillLevel = useGameStore((s) => s.getTotalSkillLevel);

  const unlockedDecks = getUnlockedBridgeDecks({
    activeView,
    highestSectorBossCleared,
    hullTier,
    credits,
    ascensionCount,
    totalActionsCompleted: stats.totalActionsCompleted,
    totalEnemiesDefeated: stats.totalEnemiesDefeated,
    miningLevel: skills.asteroid_mining?.level ?? 1,
    strongholdLandedCount,
    guidedOnboarding,
  });

  const shipStats = getShipComputedStats();
  const storyOpsReady = getStoryOpsReadyBreakdown({
    highestSectorBossCleared,
    totalActions: stats.totalActionsCompleted,
    totalKills: stats.totalEnemiesDefeated,
    hullTier,
    totalSkillLevel: getTotalSkillLevel(),
    inventory,
    equippedCount: Object.keys(equippedParts).length,
    activeSynergies: getActiveSynergies().length,
    attackPower: shipStats.attackPower,
    maxShield: shipStats.maxShield,
    critChance: shipStats.critChance,
    seenStoryIds: story.seenStoryIds,
    claimedFactionSteps: story.claimedFactionSteps,
    decodedBlackBoxes: story.decodedBlackBoxes,
    defeatedRivalTiers: story.defeatedRivalTiers,
    completedTrials: story.completedTrials,
    completedStoryOpStages: story.completedStoryOpStages ?? [],
  }).total;

  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  const totalItems = Object.values(inventory).reduce((a, b) => a + b, 0);
  const skillDef = SKILL_MAP[selectedSkillId];
  const sp = skills[selectedSkillId];
  const curLvl = sp?.level ?? 1;
  const curXp = sp?.xp ?? 0;
  const prevReq = XP_TABLE[curLvl] ?? 0;
  const nextReq = XP_TABLE[Math.min(MAX_SKILL_LEVEL, curLvl + 1)] ?? prevReq + 1;
  const xpPct =
    curLvl >= MAX_SKILL_LEVEL
      ? 100
      : Math.max(0, Math.min(100, ((curXp - prevReq) / Math.max(1, nextReq - prevReq)) * 100));

  const hullDef = HULL_TIERS[Math.min(HULL_TIERS.length - 1, hullTier - 1)];
  const today = new Date().toISOString().slice(0, 10);
  const dailyReady = lastDailyClaimDate !== today;

  const viewTitle =
    activeView === 'starmap'
      ? 'Galactic Star-Map'
      : activeView === 'skill' && skillDef
      ? skillDef.name
      : activeView === 'combat'
      ? 'Sector Combat'
      : activeView === 'shipyard'
      ? '3D Ship Builder'
      : activeView === 'stronghold'
      ? 'Planetary Stronghold'
      : activeView === 'codex'
      ? 'Galactic 3D Codex'
      : activeView === 'ascension'
      ? 'Endgame & Ascension Hub'
      : activeView === 'cargo'
      ? 'Cargo Hold'
      : activeView === 'market'
      ? 'Galactic Market'
      : activeView === 'missions'
      ? 'Command Quests'
      : activeView === 'achievements'
      ? 'Command Achievements'
      : 'System Settings';

  const navBtn = (
    id: typeof activeView,
    iconId: string,
    label: string,
    sub: string,
    accent = '#38bdf8'
  ) => {
    const active = activeView === id;
    return (
      <button
        onClick={() => setView(id)}
        data-nav-anchor={id}
        className="top-nav-btn"
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '5px 7px',
          background: active
            ? `linear-gradient(155deg, ${accent}38, rgba(10, 18, 34, 0.92))`
            : 'linear-gradient(155deg, rgba(16, 28, 50, 0.80), rgba(8, 14, 28, 0.88))',
          border: `1px solid ${active ? accent : 'rgba(56, 189, 248, 0.25)'}`,
          clipPath: 'polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)',
          color: '#ffffff',
          cursor: 'pointer',
          transition: 'all 0.14s ease',
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}
      >
        <NavBakedIcon id={iconId} size={20} />
        <div style={{ textAlign: 'left', lineHeight: 1.15 }}>
          <div className="top-nav-label" style={{ fontSize: 13.5, fontWeight: 600, color: '#ffffff', display: 'flex', alignItems: 'center', gap: 5 }}>
            {label}
            {id === 'combat' && inCombat && activeView !== 'combat' && (
              <span className="live-combat-dot" title="Active Battle Running" />
            )}
            {id === 'starmap' && sectorAnomalies.length > 0 && activeView !== 'starmap' && (
              <span className="live-skill-dot" style={{ background: '#f6c445' }} title={`${sectorAnomalies.length} Active Sector Anomaly!`} />
            )}
            {id === 'missions' && storyOpsReady > 0 && (
              <span
                title={`${storyOpsReady} Story, Faction, Rival, Black-Box or Trial action(s) ready!`}
                style={{
                  minWidth: 17,
                  height: 17,
                  padding: '0 4px',
                  borderRadius: 99,
                  background: '#e11d48',
                  color: '#ffffff',
                  fontSize: 10,
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 8px rgba(244, 63, 94, 0.7)',
                }}
              >
                {storyOpsReady}
              </span>
            )}
          </div>
          <div className="top-nav-sub" style={{ fontSize: 11.5, fontWeight: 400, color: id === 'combat' && inCombat ? '#fda4af' : id === 'starmap' && sectorAnomalies.length > 0 ? '#fde047' : id === 'missions' && storyOpsReady > 0 ? '#e9d5ff' : active ? '#f8fafc' : '#b4c6df' }}>
            {id === 'combat' && inCombat && activeView !== 'combat'
              ? 'LIVE BATTLE'
              : id === 'starmap' && sectorAnomalies.length > 0 && activeView !== 'starmap'
              ? `${sectorAnomalies.length} ANOMALY!`
              : id === 'missions' && storyOpsReady > 0
              ? `${storyOpsReady} READY`
              : sub}
          </div>
        </div>
      </button>
    );
  };

  return (
    <header
      className="baked-header"
      style={{
        height: 68,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 8px',
        gap: 8,
        zIndex: 20,
        flexShrink: 0,
        overflow: 'hidden',
      }}
    >
      {/* Left Quick-Nav Bridge Controls — Progressive Unfolding keeps early bridge uncluttered */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
        {unlockedDecks.starmap &&
          navBtn('starmap', 'starmap', 'Star Map', `S${String(selectedSectorId).padStart(2, '0')} (${Math.min(25, highestSectorBossCleared + 1)}/25)`, '#22d3ee')}
        {navBtn('combat', 'combat', 'Combat', '25 Zones', '#f45b69')}
        {navBtn('shipyard', 'shipyard', 'Ship Builder', `T${hullTier} • 3D`, '#38bdf8')}
        {unlockedDecks.stronghold &&
          navBtn(
            'stronghold',
            'starmap',
            'Stronghold',
            strongholdSiegeActive ? 'SIEGE!' : `${strongholdLandedCount}/5 Worlds`,
            strongholdSiegeActive ? '#f45b69' : '#34d399'
          )}
        {navBtn('cargo', 'cargo', 'Cargo', `${totalItems.toLocaleString()}`, '#34d399')}
        {unlockedDecks.market && navBtn('market', 'market', 'Market', `${credits.toLocaleString()} CR`, '#f6c445')}
        {navBtn('missions', 'missions', 'Story & Ops', '5-Act + Ops', '#c084fc')}
      </div>

      {/* Center Active System Telemetry Core + Original Sci-Fi Rank Wing Badge (Rank 1-100) */}
      <div className="top-header-center" style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 135, maxWidth: 340, flex: 1, justifyContent: 'center', overflow: 'hidden' }}>
        {activeView === 'skill' && skillDef ? (
          <>
            <SkillIcon skillId={skillDef.id} size={32} />
            <div style={{ flex: 1, minWidth: 105, overflow: 'hidden' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2, gap: 6 }}>
                <span className="font-display" style={{ fontSize: 15.5, fontWeight: 800, color: '#ffffff', letterSpacing: '0.03em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {skillDef.name}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ flex: 1, height: 7, background: 'rgba(6, 11, 22, 0.92)', borderRadius: 3, overflow: 'hidden', border: '1px solid rgba(56, 189, 248, 0.22)' }}>
                  <div style={{ width: `${xpPct}%`, height: '100%', background: `linear-gradient(90deg, ${skillDef.accent}, #f6c445)` }} />
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#d8e3f2', whiteSpace: 'nowrap' }}>
                  {curXp.toLocaleString()}/{nextReq.toLocaleString()}
                </span>
              </div>
            </div>
            <div
              title={`System Rank ${curLvl} / ${MAX_SKILL_LEVEL}`}
              style={{
                padding: '4px 11px',
                background: 'linear-gradient(155deg, rgba(16, 30, 56, 0.92), rgba(7, 13, 26, 0.95))',
                border: `1.5px solid ${skillDef.accent}`,
                clipPath: 'polygon(7px 0, calc(100% - 7px) 0, 100% 50%, calc(100% - 7px) 100%, 7px 100%, 0 50%)',
                textAlign: 'center',
                lineHeight: 1.05,
                flexShrink: 0,
                boxShadow: `0 0 12px ${skillDef.accent}33`,
              }}
            >
              <div style={{ fontSize: 10, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.08em' }}>RANK</div>
              <div className="font-display" style={{ fontSize: 16, fontWeight: 800, color: '#ffffff' }}>
                {curLvl}<span style={{ fontSize: 11.5, color: '#94a3b8' }}>/{MAX_SKILL_LEVEL}</span>
              </div>
            </div>
          </>
        ) : (
          <div style={{ textAlign: 'center', minWidth: 0, overflow: 'hidden' }}>
            <div className="font-display top-view-title" style={{ fontSize: 19, fontWeight: 700, letterSpacing: '0.06em', color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {viewTitle.toUpperCase()}
            </div>
            <div className="top-view-sub" style={{ fontSize: 12.5, color: '#d4e0ef', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Flagship: <strong style={{ color: '#f6c445' }}>{hullDef.name}</strong>
            </div>
          </div>
        )}
      </div>

      {/* Right Utility Controls — unfolds Endgame & Codex organically as progress advances */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
        {unlockedDecks.ascension && (
          <button
            className="top-util-btn"
            onClick={() => setView('ascension')}
            title="Endgame Hub — Orbital Megastructures, Deep-Void S26+, Endless Defense, Mastery Web & Ascension"
            style={{
              ...utilBtnStyle,
              borderColor: activeView === 'ascension' ? '#f59e0b' : endlessDefenseRunning ? '#f43f5e' : unspentMasteryCores > 0 ? '#34d399' : 'rgba(148,178,214,0.28)',
              boxShadow: endlessDefenseRunning ? '0 0 10px rgba(244, 63, 94, 0.4)' : undefined,
            }}
          >
            <NavBakedIcon id="slot_drone" size={20} />
            <span className="top-util-label">Endgame</span>
            {endlessDefenseRunning ? (
              <span className="live-combat-dot" title="Endless Orbital Defense Active" />
            ) : unspentMasteryCores > 0 ? (
              <span
                title={`${unspentMasteryCores} Unspent Engineering Mastery Core(s)`}
                style={{
                  minWidth: 16,
                  height: 16,
                  padding: '0 4px',
                  borderRadius: 99,
                  background: '#10b981',
                  color: '#ffffff',
                  fontSize: 10,
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {unspentMasteryCores}
              </span>
            ) : null}
          </button>
        )}
        {unlockedDecks.codex && (
          <button className="top-util-btn" onClick={() => setView('codex')} title="Galactic 3D Codex & Milestones" style={{ ...utilBtnStyle, borderColor: activeView === 'codex' ? '#38bdf8' : 'rgba(148,178,214,0.28)' }}>
            <NavBakedIcon id="mastery" size={20} />
            <span className="top-util-label">Codex</span>
          </button>
        )}
        <button
          className="top-util-btn"
          onClick={() => setShowDailyModal(true)}
          title="Daily Command Supply"
          style={{
            ...utilBtnStyle,
            borderColor: dailyReady ? '#f6c445' : 'rgba(148,178,214,0.28)',
            boxShadow: dailyReady ? '0 0 12px rgba(246,196,69,0.38)' : undefined,
          }}
        >
          <NavBakedIcon id="daily" size={20} />
          <span className="top-util-label">Daily</span>
        </button>
        <button
          className="top-util-btn"
          onClick={() => setView('achievements')}
          title={unclaimedAchievementCount > 0 ? `${unclaimedAchievementCount} Command Achievement reward(s) ready to claim` : 'Command Achievements'}
          style={{
            ...utilBtnStyle,
            borderColor: unclaimedAchievementCount > 0 ? '#f6c445' : activeView === 'achievements' ? '#38bdf8' : 'rgba(148,178,214,0.28)',
            boxShadow: unclaimedAchievementCount > 0 ? '0 0 12px rgba(246,196,69,0.42)' : undefined,
          }}
        >
          <NavBakedIcon id="achievements" size={20} />
          <span>{unlockedAchievements.length}</span>
          {unclaimedAchievementCount > 0 && (
            <span
              style={{
                minWidth: 16,
                height: 16,
                padding: '0 4px',
                borderRadius: 99,
                background: '#f59e0b',
                color: '#08101c',
                fontSize: 10,
                fontWeight: 900,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              +{unclaimedAchievementCount}
            </span>
          )}
        </button>
        <button className="top-util-btn" onClick={() => setView('settings')} title="Settings & Save" style={utilBtnStyle}>
          <NavBakedIcon id="settings" size={20} />
        </button>
        {hasPageTour && (
          <button
            className="top-util-btn"
            onClick={() => startPageTour(activeView)}
            title="Replay Interactive Page Briefing for this Deck"
            style={{ ...utilBtnStyle, borderColor: 'rgba(56, 189, 248, 0.40)', color: '#7dd3fc' }}
          >
            <HelpCircle size={16} />
          </button>
        )}
        {onOpenMainMenu && (
          <button
            className="top-util-btn"
            onClick={onOpenMainMenu}
            title="Save & Return to Title Menu"
            style={{ ...utilBtnStyle, borderColor: 'rgba(246, 196, 69, 0.42)', color: '#fde047' }}
          >
            <Home size={16} />
          </button>
        )}
        <div
          className="top-clock-pill"
          style={{
            padding: '5px 8px',
            borderRadius: 6,
            background: 'rgba(10, 16, 29, 0.82)',
            border: '1px solid rgba(148, 178, 214, 0.26)',
            fontSize: 13,
            fontWeight: 700,
            color: '#e2e8f0',
            whiteSpace: 'nowrap',
          }}
        >
          {clockText}
        </div>
      </div>
    </header>
  );
};

const utilBtnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  padding: '5px 7px',
  borderRadius: 5,
  background: 'rgba(18, 28, 48, 0.88)',
  border: '1px solid rgba(148, 197, 255, 0.22)',
  color: '#f8fafc',
  fontSize: 12.5,
  fontWeight: 700,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};
