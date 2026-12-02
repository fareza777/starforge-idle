import React, { useEffect, useState } from 'react';
import { useGameStore } from './store/useGameStore';
import { GalacticStageCanvas } from './components/GalacticStageCanvas';
import { TopHeaderBar } from './components/TopHeaderBar';
import { LeftSkillRail } from './components/LeftSkillRail';
import { BottomTelemetryBar } from './components/BottomTelemetryBar';
import { ActiveCombatMiniHud } from './components/ActiveCombatMiniHud';
import { RareDropBanner } from './components/RareDropBanner';
import { DualSplashScreen } from './components/DualSplashScreen';
import { SkillView } from './views/SkillView';
import { StarMapView } from './views/StarMapView';
import { CombatView } from './views/CombatView';
import { ShipyardView } from './views/ShipyardView';
import { QuestsView } from './views/QuestsView';
import { AscensionView, CodexView } from './views/CodexAndAscensionViews';
import {
  AchievementsView,
  CargoView,
  MarketView,
  ModalsOverlay,
  SettingsView,
} from './views/UtilityViews';

export function App() {
  const [showSplash, setShowSplash] = useState(true);
  const activeView = useGameStore((s) => s.activeView);

  // Boot: load saved campaign + run 60fps deterministic tick loop + 15s auto-save + hotkeys
  useEffect(() => {
    const store = useGameStore.getState();
    store.loadGame();

    let rafId = 0;
    let lastNow = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;
      useGameStore.getState().tick(dt, Date.now());
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    const saveInterval = window.setInterval(() => {
      useGameStore.getState().saveGame();
    }, 15000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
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
      window.clearInterval(saveInterval);
      window.removeEventListener('keydown', onKeyDown);
      useGameStore.getState().saveGame();
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Full-Bleed Dynamic Zone & Skill Animated Space Stage */}
      <GalacticStageCanvas />

      {/* Dual Splash Sequence (Game Emblem -> F7 Developer) */}
      {showSplash && <DualSplashScreen onComplete={() => setShowSplash(false)} />}

      {/* Glowing Rare / Epic / Legendary Drop Celebration Card Tween */}
      <RareDropBanner />

      {/* Melvor Idle 2 Top Global Banner */}
      <TopHeaderBar />

      {/* Main Content Area: Ultra-Slim Left 50-Skill Icon Rail + Bespoke Floating Views */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', position: 'relative', zIndex: 10 }}>
        <LeftSkillRail />
        <main style={{ flex: 1, minWidth: 0, height: '100%', overflow: 'hidden' }}>
          {activeView === 'starmap' && <StarMapView />}
          {activeView === 'skill' && <SkillView />}
          {activeView === 'combat' && <CombatView />}
          {activeView === 'shipyard' && <ShipyardView />}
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

      {/* Melvor Idle 2 Bottom Live Telemetry Ticker Bar */}
      <BottomTelemetryBar />

      {/* Onboarding, Daily Supply, Mastery Guild & Offline Sync Modals */}
      <ModalsOverlay />
    </div>
  );
}

export default App;
