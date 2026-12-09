import { useCallback, useEffect, useRef, useState } from 'react';
import { ArmoryModal } from './components/ArmoryModal';
import { ControlsModal } from './components/ControlsModal';
import { DuelHud } from './components/DuelHud';
import { MainMenuOverlay } from './components/MainMenuOverlay';
import { OutcomeModal } from './components/OutcomeModal';
import { TitleOverlay } from './components/TitleOverlay';
import { DuelEngine } from './game/duelEngine';
import { getArmorById, getWeaponById } from './game/gear';
import {
  FREE_DUEL_CHALLENGERS,
  loadTournamentSave,
  resetTournamentSave,
  saveTournamentSave,
  TOURNAMENT_RIVALS,
} from './game/rivals';
import type {
  ArmorItem,
  BoutRewardSummary,
  DuelMode,
  HudSnapshot,
  RivalConfig,
  TournamentSave,
  WeaponItem,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  screen: 'title',
  duelMode: 'tournament',
  rivalIndex: 0,
  player: {
    hp: 100,
    maxHp: 100,
    stamina: 100,
    maxStamina: 100,
    stance: 'top',
    phase: 'idle',
    attackKind: 'slash',
    isBlocking: false,
    isExhausted: false,
    riposteReady: false,
    telegraphStance: null,
    telegraphProgress: 0,
    telegraphHeavy: false,
  },
  rival: {
    hp: 90,
    maxHp: 90,
    stamina: 95,
    maxStamina: 95,
    stance: 'top',
    phase: 'idle',
    attackKind: 'slash',
    isBlocking: false,
    isExhausted: false,
    riposteReady: false,
    telegraphStance: null,
    telegraphProgress: 0,
    telegraphHeavy: false,
  },
  elapsedSec: 0,
  parriesLanded: 0,
  blocksLanded: 0,
  hitsLanded: 0,
  banner: null,
  webglUnavailable: false,
  pointerLocked: false,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DuelEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [save, setSave] = useState<TournamentSave>(() => loadTournamentSave());
  const [menuView, setMenuView] = useState<'main' | 'lists'>('main');
  const [duelMode, setDuelMode] = useState<DuelMode>('tournament');
  const [tournamentIndex, setTournamentIndex] = useState<number>(
    () => loadTournamentSave().unlockedIndex,
  );
  const [freeIndex, setFreeIndex] = useState<number>(0);
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [lastReward, setLastReward] = useState<BoutRewardSummary | null>(null);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);

  const selectedRivalIndex = duelMode === 'free' ? freeIndex : tournamentIndex;

  const handleMatchFinish = useCallback(
    (won: boolean, mode: DuelMode, rival: RivalConfig, elapsedSec: number, parries: number) => {
      setSave((prev) => {
        const existing = prev.records[rival.id] ?? {
          defeated: false,
          bestTimeSec: null,
          bestParries: 0,
        };

        const basePurse = won ? rival.purseReward : elapsedSec >= 6 ? 10 : 0;
        const parryBonus = won ? parries * 8 : parries * 4;
        const firstClearBonus = won && mode === 'tournament' && !existing.defeated ? 40 : 0;
        const totalFlorins = basePurse + parryBonus + firstClearBonus;

        setLastReward({
          totalFlorins,
          basePurse,
          parryBonus,
          firstClearBonus,
        });

        const next: TournamentSave = {
          ...prev,
          florins: prev.florins + totalFlorins,
          unlockedIndex:
            won && mode === 'tournament'
              ? Math.min(TOURNAMENT_RIVALS.length - 1, Math.max(prev.unlockedIndex, rival.index + 1))
              : prev.unlockedIndex,
          freeDuelWins: won && mode === 'free' ? prev.freeDuelWins + 1 : prev.freeDuelWins,
          records: { ...prev.records },
        };

        if (won) {
          next.records[rival.id] = {
            defeated: true,
            bestTimeSec:
              existing.bestTimeSec === null
                ? elapsedSec
                : Math.min(existing.bestTimeSec, elapsedSec),
            bestParries: Math.max(existing.bestParries, parries),
          };
        }

        saveTournamentSave(next);
        return next;
      });
    },
    [],
  );

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const initialSave = loadTournamentSave();
    const engine = new DuelEngine(
      mount,
      (snapshot) => setHud(snapshot),
      handleMatchFinish,
    );
    engine.setLoadout(
      getWeaponById(initialSave.equippedWeaponId),
      getArmorById(initialSave.equippedArmorId),
    );
    engine.selectMatch('tournament', initialSave.unlockedIndex);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Mount WebGL canvas once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setLoadout(
      getWeaponById(save.equippedWeaponId),
      getArmorById(save.equippedArmorId),
    );
  }, [save.equippedWeaponId, save.equippedArmorId]);

  const handleChangeMode = useCallback(
    (nextMode: DuelMode) => {
      engineRef.current?.audio.playUiClick();
      setDuelMode(nextMode);
      const nextIdx = nextMode === 'free' ? freeIndex : tournamentIndex;
      engineRef.current?.selectMatch(nextMode, nextIdx);
    },
    [freeIndex, tournamentIndex],
  );

  const handleEnterLists = useCallback(
    (mode: DuelMode) => {
      engineRef.current?.audio.playUiClick();
      setDuelMode(mode);
      setMenuView('lists');
      const nextIdx = mode === 'free' ? freeIndex : tournamentIndex;
      engineRef.current?.selectMatch(mode, nextIdx);
    },
    [freeIndex, tournamentIndex],
  );

  const handleBackToMenu = useCallback(() => {
    engineRef.current?.audio.playUiClick();
    setMenuView('main');
  }, []);

  const handleSelectRival = useCallback(
    (index: number) => {
      engineRef.current?.audio.playUiClick();
      if (duelMode === 'free') {
        setFreeIndex(index);
      } else {
        setTournamentIndex(index);
      }
      engineRef.current?.selectMatch(duelMode, index);
    },
    [duelMode],
  );

  const handleStartDuel = useCallback(() => {
    setLastReward(null);
    engineRef.current?.startDuel(duelMode, selectedRivalIndex);
  }, [duelMode, selectedRivalIndex]);

  const handleQuickPlay = useCallback(() => {
    setLastReward(null);
    setDuelMode('tournament');
    setTournamentIndex(save.unlockedIndex);
    engineRef.current?.startDuel('tournament', save.unlockedIndex);
  }, [save.unlockedIndex]);

  const handleResetSave = useCallback(() => {
    const fresh = resetTournamentSave();
    setSave(fresh);
    setDuelMode('tournament');
    setTournamentIndex(0);
    setFreeIndex(0);
    setLastReward(null);
    engineRef.current?.setLoadout(
      getWeaponById(fresh.equippedWeaponId),
      getArmorById(fresh.equippedArmorId),
    );
    engineRef.current?.selectMatch('tournament', 0);
  }, []);

  const handleBuyOrEquipWeapon = useCallback(
    (weapon: WeaponItem) => {
      const alreadyOwned = save.unlockedWeapons.includes(weapon.id);
      if (!alreadyOwned && save.florins < weapon.cost) return;

      if (alreadyOwned) {
        engineRef.current?.audio.playUiClick();
      } else {
        engineRef.current?.audio.playCoinForge();
      }

      setSave((prev) => {
        const owned = prev.unlockedWeapons.includes(weapon.id);
        if (!owned && prev.florins < weapon.cost) return prev;
        const next: TournamentSave = {
          ...prev,
          florins: owned ? prev.florins : prev.florins - weapon.cost,
          unlockedWeapons: owned ? prev.unlockedWeapons : [...prev.unlockedWeapons, weapon.id],
          equippedWeaponId: weapon.id,
        };
        saveTournamentSave(next);
        return next;
      });
    },
    [save.florins, save.unlockedWeapons],
  );

  const handleBuyOrEquipArmor = useCallback(
    (armor: ArmorItem) => {
      const alreadyOwned = save.unlockedArmors.includes(armor.id);
      if (!alreadyOwned && save.florins < armor.cost) return;

      if (alreadyOwned) {
        engineRef.current?.audio.playUiClick();
      } else {
        engineRef.current?.audio.playCoinForge();
      }

      setSave((prev) => {
        const owned = prev.unlockedArmors.includes(armor.id);
        if (!owned && prev.florins < armor.cost) return prev;
        const next: TournamentSave = {
          ...prev,
          florins: owned ? prev.florins : prev.florins - armor.cost,
          unlockedArmors: owned ? prev.unlockedArmors : [...prev.unlockedArmors, armor.id],
          equippedArmorId: armor.id,
        };
        saveTournamentSave(next);
        return next;
      });
    },
    [save.florins, save.unlockedArmors],
  );

  const handleToggleMute = useCallback(() => {
    if (!engineRef.current) return;
    engineRef.current.audio.unlock();
    const nextMuted = engineRef.current.audio.toggleMute();
    setMuted(nextMuted);
    if (!nextMuted) {
      engineRef.current.audio.playUiClick();
    }
  }, []);

  const handleChangeVolume = useCallback(
    (nextVolume: number) => {
      const clamped = Math.max(0, Math.min(1, nextVolume));
      setVolume(clamped);
      if (!engineRef.current) return;
      engineRef.current.audio.unlock();
      engineRef.current.audio.setVolume(clamped);
      if (muted && clamped > 0) {
        engineRef.current.audio.setMuted(false);
        setMuted(false);
      }
    },
    [muted],
  );

  const handleOpenArmory = useCallback(() => {
    engineRef.current?.audio.playUiClick();
    setArmoryOpen(true);
  }, []);

  const handleOpenControls = useCallback(() => {
    engineRef.current?.audio.playUiClick();
    setControlsOpen(true);
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.audio.playUiClick();
    engineRef.current?.setPaused(false);
  }, []);

  const handleRematch = useCallback(() => {
    setLastReward(null);
    engineRef.current?.startDuel(hud.duelMode, hud.rivalIndex);
  }, [hud.duelMode, hud.rivalIndex]);

  const handleNextRival = useCallback(() => {
    const roster = hud.duelMode === 'free' ? FREE_DUEL_CHALLENGERS : TOURNAMENT_RIVALS;
    const nextIdx = Math.min(roster.length - 1, hud.rivalIndex + 1);
    if (hud.duelMode === 'free') {
      setFreeIndex(nextIdx);
    } else {
      setTournamentIndex(nextIdx);
    }
    setLastReward(null);
    engineRef.current?.startDuel(hud.duelMode, nextIdx);
  }, [hud.duelMode, hud.rivalIndex]);

  const handleReturnToTitle = useCallback(() => {
    engineRef.current?.audio.playUiClick();
    setLastReward(null);
    setMenuView('lists');
    engineRef.current?.returnToTitle();
  }, []);

  const handleReturnToMainMenu = useCallback(() => {
    engineRef.current?.audio.playUiClick();
    setLastReward(null);
    setMenuView('main');
    engineRef.current?.returnToTitle();
  }, []);

  // Keyboard shortcuts for Main Menu and Cloister Lists
  useEffect(() => {
    if (hud.screen !== 'title' || armoryOpen || controlsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (menuView === 'main') {
        if (e.code === 'Enter') {
          e.preventDefault();
          handleQuickPlay();
        }
        return;
      }

      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleStartDuel();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        handleBackToMenu();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    hud.screen,
    armoryOpen,
    controlsOpen,
    menuView,
    handleQuickPlay,
    handleStartDuel,
    handleBackToMenu,
  ]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#1C1814]">
      {/* Isolated WebGL Viewport Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {hud.webglUnavailable && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#231D17] p-8 text-center">
          <div className="max-w-md border border-[#D4A24C]/30 rounded-xl p-6 bg-[#1C1814]">
            <h1 className="font-[var(--font-display)] text-2xl text-[#F5EFE6]">
              Cloister of Steel
            </h1>
            <p className="mt-2 text-sm text-[#C8BCAA]">
              WebGL hardware or software rendering is unavailable in this browser context.
              Please enable WebGL to enter the 3D dueling courtyard.
            </p>
          </div>
        </div>
      )}

      {hud.screen === 'title' && menuView === 'main' && (
        <MainMenuOverlay
          save={save}
          muted={muted}
          onQuickPlay={handleQuickPlay}
          onEnterLists={handleEnterLists}
          onOpenArmory={handleOpenArmory}
          onOpenControls={handleOpenControls}
          onToggleMute={handleToggleMute}
        />
      )}

      {hud.screen === 'title' && menuView === 'lists' && (
        <TitleOverlay
          duelMode={duelMode}
          selectedRivalIndex={selectedRivalIndex}
          save={save}
          muted={muted}
          onChangeMode={handleChangeMode}
          onSelectRival={handleSelectRival}
          onStartDuel={handleStartDuel}
          onOpenArmory={handleOpenArmory}
          onToggleMute={handleToggleMute}
          onBackToMenu={handleBackToMenu}
        />
      )}

      {hud.screen === 'playing' && (
        <DuelHud
          hud={hud}
          muted={muted}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
        />
      )}

      {(hud.screen === 'paused' || hud.screen === 'victory' || hud.screen === 'defeat') && (
        <OutcomeModal
          hud={hud}
          reward={lastReward}
          florins={save.florins}
          onResume={handleResume}
          onRematch={handleRematch}
          onNextRival={handleNextRival}
          onOpenArmory={handleOpenArmory}
          onReturnToTitle={handleReturnToTitle}
          onReturnToMainMenu={handleReturnToMainMenu}
        />
      )}

      {armoryOpen && (
        <ArmoryModal
          save={save}
          onClose={() => {
            engineRef.current?.audio.playUiClick();
            setArmoryOpen(false);
          }}
          onBuyOrEquipWeapon={handleBuyOrEquipWeapon}
          onBuyOrEquipArmor={handleBuyOrEquipArmor}
        />
      )}

      {controlsOpen && (
        <ControlsModal
          muted={muted}
          volume={volume}
          onClose={() => {
            engineRef.current?.audio.playUiClick();
            setControlsOpen(false);
          }}
          onToggleMute={handleToggleMute}
          onChangeVolume={handleChangeVolume}
          onTestParry={() => {
            engineRef.current?.audio.unlock();
            engineRef.current?.audio.playParry();
          }}
          onTestBell={() => {
            engineRef.current?.audio.unlock();
            engineRef.current?.audio.playVictoryBell();
          }}
          onTestCoin={() => {
            engineRef.current?.audio.unlock();
            engineRef.current?.audio.playCoinForge();
          }}
          onResetSave={handleResetSave}
        />
      )}
    </main>
  );
}
