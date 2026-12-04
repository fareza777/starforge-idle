import React, { useEffect, useState } from 'react';
import { useGameStore } from './store/useGameStore';
import { applyUiScale, useUiPrefsStore } from './store/uiPrefsStore';
import { SaveSlotId } from './store/saveSlots';
import { NewCampaignConfig } from './types/game';
import { GalacticStageCanvas } from './components/GalacticStageCanvas';
import { TopHeaderBar } from './components/TopHeaderBar';
import { LeftSkillRail } from './components/LeftSkillRail';
import { BottomTelemetryBar } from './components/BottomTelemetryBar';
import { ActiveCombatMiniHud } from './components/ActiveCombatMiniHud';
import { RareDropBanner } from './components/RareDropBanner';
import { LevelUpCelebration } from './components/LevelUpCelebration';
import { LootFlyToCargo } from './components/LootFlyToCargo';
import { DualSplashScreen } from './components/DualSplashScreen';
import { GuidedOnboardingBar } from './components/GuidedOnboardingBar';
import { StoryRadioModal } from './components/StoryRadioModal';
import { PageSpotlightTour } from './components/PageSpotlightTour';
import { MainMenuScreen } from './components/menu/MainMenuScreen';
import { CinematicIntroScreen } from './components/menu/CinematicIntroScreen';
import { FlagshipSetupScreen } from './components/menu/FlagshipSetupScreen';
import { SkillView } from './views/SkillView';
import { StarMapView } from './views/StarMapView';
import { CombatView } from './views/CombatView';
import { ShipyardView } from './views/ShipyardView';
import { StrongholdView } from './views/StrongholdView';
import { QuestsView } from './views/QuestsView';
import { MarketView } from './views/MarketView';
import { AscensionView, CodexView } from './views/CodexAndAscensionViews';
import {
  AchievementsView,
  CargoView,
  ModalsOverlay,
  SettingsView,
} from './views/UtilityViews';

const MAX_STEP_SEC = 0.1;
const MAX_INLINE_GAP_SEC = 5;
const HEARTBEAT_MS = 250;

type AppScreen = 'splash' | 'menu' | 'intro_new' | 'intro_replay' | 'setup' | 'bridge';

export function App() {
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [pendingSlotId, setPendingSlotId] = useState<SaveSlotId | undefined>(undefined);
  const activeView = useGameStore((s) => s.activeView);
  const theme = useGameStore((s) => s.theme);

  // Device-level Interface Scale (Steam Deck defaults to 125% via 'auto')
  const uiScalePref = useUiPrefsStore((s) => s.uiScalePref);
  useEffect(() => {
    applyUiScale(uiScalePref);
  }, [uiScalePref]);

  // Always keep body theme class synchronized on mount & theme change
  useEffect(() => {
    document.body.className = `theme-${theme}`;
  }, [theme]);

  // Live 60fps deterministic simulation loop runs ONLY when inside the Command Bridge
  useEffect(() => {
    if (screen !== 'bridge') return;

    let rafId = 0;
    let lastWall = Date.now();
    const advance = () => {
      const st = useGameStore.getState();
      if (st.catchUp) return;
      const now = Date.now();
      const gapSec = (now - lastWall) / 1000;
      lastWall = now;
      if (gapSec <= 0) return;
      if (gapSec > MAX_INLINE_GAP_SEC) {
        st.runCatchUp(gapSec, 'background');
        return;
      }
      let remaining = gapSec;
      while (remaining > 1e-6) {
        const step = Math.min(MAX_STEP_SEC, remaining);
        remaining -= step;
        useGameStore.getState().tick(step, now - remaining * 1000);
      }
    };
    const loop = () => {
      advance();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    const heartbeat = window.setInterval(() => {
      if (document.hidden) advance();
    }, HEARTBEAT_MS);

    const saveInterval = window.setInterval(() => {
      useGameStore.getState().saveGame();
    }, 15000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (useGameStore.getState().catchUp) return;
      if (e.key === 'Enter') {
        useGameStore.getState().manualRepair();
      } else if (e.code === 'Space') {
        if (useGameStore.getState().activeCombat) {
          e.preventDefault();
          useGameStore.getState().togglePauseCombat();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearInterval(heartbeat);
      window.clearInterval(saveInterval);
      window.removeEventListener('keydown', onKeyDown);
      useGameStore.getState().saveGame();
    };
  }, [screen]);

  const handleContinueSlot = (slotId: SaveSlotId) => {
    const ok = useGameStore.getState().loadSlot(slotId);
    if (ok) {
      setScreen('bridge');
    }
  };

  const handleStartNewCampaignFlow = (slotId?: SaveSlotId) => {
    setPendingSlotId(slotId);
    setScreen('intro_new');
  };

  const handleLaunchCampaign = (slotId: SaveSlotId, config: NewCampaignConfig) => {
    useGameStore.getState().startNewCampaign(slotId, config);
    setScreen('bridge');
  };

  const handleReturnToMenu = () => {
    useGameStore.getState().saveGame();
    setScreen('menu');
  };

  // ==================== OPENING & STEAM MENU SCREENS ====================
  if (screen === 'splash') {
    return <DualSplashScreen onComplete={() => setScreen('menu')} />;
  }

  if (screen === 'menu') {
    return (
      <MainMenuScreen
        onContinue={handleContinueSlot}
        onNewCampaign={handleStartNewCampaignFlow}
        onReplayIntro={() => setScreen('intro_replay')}
      />
    );
  }

  if (screen === 'intro_new') {
    return (
      <CinematicIntroScreen
        actionLabel="Skip to Setup"
        onComplete={() => setScreen('setup')}
      />
    );
  }

  if (screen === 'intro_replay') {
    return (
      <CinematicIntroScreen
        actionLabel="Return to Menu"
        onComplete={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'setup') {
    return (
      <FlagshipSetupScreen
        initialSlotId={pendingSlotId}
        onBack={() => setScreen('menu')}
        onLaunch={handleLaunchCampaign}
      />
    );
  }

  // ==================== LIVE COMMAND BRIDGE ====================
  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Full-Bleed Dynamic Zone & Skill Animated Space Stage */}
      <GalacticStageCanvas />

      {/* Glowing Rare / Epic / Legendary Drop Celebration Card Tween */}
      <RareDropBanner />
      <LevelUpCelebration />
      <LootFlyToCargo />

      {/* Top Global Command Header */}
      <TopHeaderBar onOpenMainMenu={handleReturnToMenu} />

      {/* Guided 3-Step New Campaign Onboarding Strip (Non-Blocking) */}
      <div style={{ position: 'relative', zIndex: 15 }}>
        <GuidedOnboardingBar />
      </div>

      {/* Main Content Area: Ultra-Slim Left 50-Skill Icon Rail + Bespoke Floating Views */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', position: 'relative', zIndex: 10 }}>
        <LeftSkillRail />
        <main style={{ flex: 1, minWidth: 0, height: '100%', overflow: 'hidden' }}>
          {activeView === 'starmap' && <StarMapView />}
          {activeView === 'skill' && <SkillView />}
          {activeView === 'combat' && <CombatView />}
          {activeView === 'shipyard' && <ShipyardView />}
          {activeView === 'stronghold' && <StrongholdView />}
          {activeView === 'missions' && <QuestsView />}
          {activeView === 'cargo' && <CargoView />}
          {activeView === 'market' && <MarketView />}
          {activeView === 'achievements' && <AchievementsView />}
          {activeView === 'codex' && <CodexView />}
          {activeView === 'ascension' && <AscensionView />}
          {activeView === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Floating Live Combat Progress & Loot Overlay when browsing other views */}
      <ActiveCombatMiniHud />

      {/* Bottom Live Telemetry Ticker Bar */}
      <BottomTelemetryBar />

      {/* Daily Supply, Mastery Guild & Offline Sync Modals */}
      <ModalsOverlay />

      {/* Phase 2 AAA Story Radio Transmissions (Plays FIRST on New Campaign Entry!) */}
      <StoryRadioModal />

      {/* Per-Page Interactive Spotlight Onboarding Tour (Auto-triggers on first visit to every page!) */}
      <PageSpotlightTour />
    </div>
  );
}

export default App;
