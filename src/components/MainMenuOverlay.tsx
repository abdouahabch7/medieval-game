import {
  ArrowLeft,
  Coins,
  LogOut,
  Play,
  Settings,
  Shield,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getArmorById, getWeaponById } from '../game/gear';
import { getBracketRoundLabel, TOURNAMENT_RIVALS } from '../game/rivals';
import type { DuelMode, TournamentSave } from '../game/types';
import { CloisterTitleLockup } from './HeraldicCrest';

export type MainMenuView = 'main' | 'play' | 'quit';

interface MainMenuOverlayProps {
  menuView: MainMenuView;
  save: TournamentSave;
  muted: boolean;
  onChangeMenuView: (view: MainMenuView) => void;
  onEnterLists: (mode: DuelMode) => void;
  onOpenArmory: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

export function MainMenuOverlay({
  menuView,
  save,
  muted,
  onChangeMenuView,
  onEnterLists,
  onOpenArmory,
  onOpenSettings,
  onToggleMute,
}: MainMenuOverlayProps) {
  const equippedWeapon = getWeaponById(save.equippedWeaponId);
  const equippedArmor = getArmorById(save.equippedArmorId);
  const bracket = save.bracket;
  const roundLabel = bracket
    ? bracket.champion
      ? 'Champion'
      : bracket.eliminated
        ? 'Eliminated'
        : getBracketRoundLabel(bracket.round)
    : 'Round of 25';

  const attemptCloseTab = () => {
    try {
      window.close();
      window.open('', '_self')?.close();
    } catch {
      // Ignore browser security restrictions if tab was not script-opened
    }
    onChangeMenuView('quit');
  };

  if (menuView === 'quit') {
    return (
      <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center p-5 md:p-8 bg-[#120E0B]/70 backdrop-blur-sm">
        <div className="pointer-events-auto w-full max-w-md bg-[#1B1612]/95 border border-[#D4A24C]/40 rounded-xl px-7 py-7 shadow-[0_24px_60px_rgba(0,0,0,0.65)] text-center">
          <CloisterTitleLockup />
          <h2 className="mt-5 font-[var(--font-display)] text-2xl font-semibold text-[#F5EFE6]">
            Farewell from the Lists
          </h2>
          <p className="mt-2 text-sm text-[#D6CBB8] leading-relaxed">
            Your campaign progress, {save.florins} Florins, and Armory gear are saved automatically.
            If your browser prevented automatic tab closing, you may close this tab manually or return to the Main Menu.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={attemptCloseTab}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#2A221B] hover:bg-[#352B22] border border-[#D4A24C]/40 text-[#F4D99B] font-semibold text-sm px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-[#C7543C]" />
              <span>Close Tab</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMenuView('main')}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#D4A24C] hover:bg-[#E2B25F] text-[#1C1814] font-semibold text-sm px-5 py-3 rounded-lg transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Main Menu</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-5 md:p-8">
      {/* Top Row: Main Menu / Play Card (Left) + Treasury & Audio Controls (Right) */}
      <div className="flex items-start justify-between gap-6">
        <div className="pointer-events-auto w-full max-w-md bg-[#1B1612]/92 backdrop-blur-md border border-[#D4A24C]/35 rounded-xl px-6 py-6 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
          <CloisterTitleLockup />

          <p className="mt-3 text-sm text-[#E5DDD0]/90 leading-relaxed">
            {menuView === 'play'
              ? 'Choose your proving ground: unlimited procedural Free Duels or the 25-player Elimination Tournament.'
              : 'Step into the sun-dappled abbey courtyard. Match your rival\u2019s angle, time your parries, and claim the 25-knight crown.'}
          </p>

          {menuView === 'main' ? (
            <nav aria-label="Main Menu" className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => onChangeMenuView('play')}
                className="w-full flex items-center justify-between gap-3 bg-[#D4A24C] hover:bg-[#E2B25F] active:scale-[0.99] text-[#1C1814] font-semibold text-base px-5 py-3.5 rounded-lg transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5EFE6]"
              >
                <span className="inline-flex items-center gap-3">
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>Play</span>
                </span>
                <span className="text-xs font-[var(--font-mono)] text-[#2A2016]">
                  Free Duels · Tournament
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="w-full flex items-center justify-between gap-3 bg-[#282019] hover:bg-[#342A21] border border-[#D4A24C]/35 text-[#F5EFE6] font-semibold text-sm px-5 py-3.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="inline-flex items-center gap-3">
                  <Settings className="w-4 h-4 text-[#D4A24C] shrink-0" />
                  <span>Settings</span>
                </span>
                <span className="text-xs text-[#C8BCAA]">Controls, Camera &amp; Audio</span>
              </button>

              <button
                type="button"
                onClick={attemptCloseTab}
                className="w-full flex items-center justify-between gap-3 bg-[#221B15] hover:bg-[#30241F] border border-[#F5EFE6]/14 text-[#E5DDD0] font-medium text-sm px-5 py-3 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="inline-flex items-center gap-3">
                  <LogOut className="w-4 h-4 text-[#C7543C] shrink-0" />
                  <span>Quit</span>
                </span>
                <span className="text-xs text-[#9B9080]">Close Tab</span>
              </button>
            </nav>
          ) : (
            <nav aria-label="Play Mode Selection" className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => onEnterLists('free')}
                className="w-full flex items-center justify-between gap-3 bg-[#D4A24C] hover:bg-[#E2B25F] active:scale-[0.99] text-[#1C1814] font-semibold text-sm px-4 py-3.5 rounded-lg transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 shadow-lg"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Swords className="w-4 h-4 shrink-0" />
                  <span>Free Duels</span>
                </span>
                <span className="text-xs font-[var(--font-mono)] text-[#2A2016]">
                  Unlimited Challengers · {save.freeDuelWins} Wins
                </span>
              </button>

              <button
                type="button"
                onClick={() => onEnterLists('tournament')}
                className="w-full flex items-center justify-between gap-3 bg-[#2A221B] hover:bg-[#352B22] border border-[#D4A24C]/45 text-[#F5EFE6] font-semibold text-sm px-4 py-3.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Trophy className="w-4 h-4 text-[#D4A24C] shrink-0" />
                  <span>Tournament</span>
                </span>
                <span className="text-xs font-[var(--font-mono)] text-[#F4D99B]">
                  {TOURNAMENT_RIVALS.length}-Player Elimination · {roundLabel}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenArmory}
                className="w-full flex items-center justify-between gap-3 bg-[#241D17] hover:bg-[#302720] border border-[#F5EFE6]/14 text-[#F5EFE6] font-medium text-sm px-4 py-3 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Shield className="w-4 h-4 text-[#D4A24C] shrink-0" />
                  <span>Abbey Armory</span>
                </span>
                <span className="text-xs font-[var(--font-mono)] tabular-nums text-[#F4D99B]">
                  {save.florins}F
                </span>
              </button>

              <button
                type="button"
                onClick={() => onChangeMenuView('main')}
                className="w-full flex items-center justify-center gap-2 bg-[#1D1712] hover:bg-[#282019] border border-[#F5EFE6]/12 text-[#C8BCAA] font-medium text-xs px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Main Menu</span>
              </button>
            </nav>
          )}

          <div className="mt-5 pt-3.5 border-t border-[#F5EFE6]/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#C8BCAA]">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="text-[#9B9080]">Equipped:</span>
              <span className="text-[#F5EFE6] font-medium truncate">{equippedWeapon.name}</span>
              <span aria-hidden="true" className="text-[#D4A24C]/60">·</span>
              <span className="text-[#F5EFE6] font-medium truncate">{equippedArmor.name}</span>
            </div>
          </div>
        </div>

        {/* Top-Right Treasury & Mute */}
        <div className="pointer-events-auto flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenArmory}
            className="inline-flex items-center gap-2 h-11 px-4 rounded-lg bg-[#1B1612]/90 backdrop-blur-md border border-[#D4A24C]/35 hover:border-[#D4A24C]/75 text-[#F4D99B] text-sm font-[var(--font-mono)] tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Coins className="w-4 h-4 text-[#D4A24C]" />
            <span>{save.florins} Florins</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="w-11 h-11 rounded-lg bg-[#1B1612]/90 backdrop-blur-md border border-[#D4A24C]/28 text-[#F5EFE6] hover:border-[#D4A24C]/65 flex items-center justify-center transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Bottom Whisper Hint & Release Badge */}
      <div className="flex items-center justify-between gap-4">
        <span className="hidden sm:inline-block text-[11px] font-[var(--font-mono)] text-[#E5DDD0]/75 bg-[#1B1612]/80 backdrop-blur-sm border border-[#F5EFE6]/10 px-3 py-1 rounded-lg">
          Cloister of Steel · v1.1
        </span>
        <p className="text-xs text-[#E5DDD0]/90 bg-[#1B1612]/88 backdrop-blur-sm border border-[#F5EFE6]/12 px-4 py-1.5 rounded-lg tracking-wide text-center mx-auto sm:mx-0">
          {menuView === 'play'
            ? 'Select Free Duels or Tournament to enter the lists'
            : 'Click Play to choose Free Duels or Tournament'}
        </p>
        <span className="hidden sm:inline-block w-32" aria-hidden="true" />
      </div>
    </div>
  );
}
