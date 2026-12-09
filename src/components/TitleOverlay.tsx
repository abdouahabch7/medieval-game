import {
  ArrowLeft,
  Coins,
  RefreshCw,
  RotateCcw,
  Shield,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getArmorById, getWeaponById } from '../game/gear';
import {
  createInitialBracket,
  getBracketRoundLabel,
} from '../game/rivals';
import type { DuelMode, RivalConfig, TournamentSave } from '../game/types';
import { CloisterTitleLockup, HeraldicCrest } from './HeraldicCrest';
import { TournamentBracket } from './TournamentBracket';

interface TitleOverlayProps {
  duelMode: DuelMode;
  selectedRival: RivalConfig;
  save: TournamentSave;
  muted: boolean;
  onChangeMode: (mode: DuelMode) => void;
  onNewFreeChallenger: () => void;
  onNewTournament: () => void;
  onStartDuel: () => void;
  onOpenArmory: () => void;
  onToggleMute: () => void;
  onBackToMenu: () => void;
}

export function TitleOverlay({
  duelMode,
  selectedRival,
  save,
  muted,
  onChangeMode,
  onNewFreeChallenger,
  onNewTournament,
  onStartDuel,
  onOpenArmory,
  onToggleMute,
  onBackToMenu,
}: TitleOverlayProps) {
  const bracket = save.bracket ?? createInitialBracket();
  const equippedWeapon = getWeaponById(save.equippedWeaponId);
  const equippedArmor = getArmorById(save.equippedArmorId);
  const isTournamentBlocked = duelMode === 'tournament' && (bracket.eliminated || bracket.champion);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-5 md:p-8">
      {/* Top Bar: Command Panel (Left) + Treasury & Audio Controls (Right) */}
      <div className="flex items-start justify-between gap-6">
        <div className="pointer-events-auto bg-[#1B1612]/90 border border-[#D4A24C]/28 rounded-xl px-6 py-5 max-w-xl shadow-2xl">
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4A24C] hover:text-[#F4D99B] transition-colors mb-3 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Play Menu</span>
          </button>
          <CloisterTitleLockup />
          <p className="mt-2.5 text-sm text-[#E5DDD0]/90 leading-relaxed max-w-md">
            {duelMode === 'tournament'
              ? '25-Player Elimination Tournament. One defeat ends your run—claim the Grand Final crown without falling.'
              : 'Unlimited Free Duels. Face an endless stream of procedural challengers to earn Florins for the Armory.'}
          </p>

          {/* Mode Selector */}
          <div className="mt-4 inline-flex p-1 rounded-lg bg-[#130F0C] border border-[#F5EFE6]/12">
            <button
              type="button"
              onClick={() => onChangeMode('free')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                duelMode === 'free'
                  ? 'bg-[#D4A24C] text-[#1C1814]'
                  : 'text-[#D6CBB8] hover:text-[#F5EFE6]'
              }`}
            >
              Free Duels (Unlimited)
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('tournament')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                duelMode === 'tournament'
                  ? 'bg-[#D4A24C] text-[#1C1814]'
                  : 'text-[#D6CBB8] hover:text-[#F5EFE6]'
              }`}
            >
              25-Player Tournament
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {isTournamentBlocked ? (
              <button
                type="button"
                onClick={onNewTournament}
                className="inline-flex items-center gap-2.5 bg-[#D4A24C] hover:bg-[#E2B25F] active:scale-[0.99] text-[#1C1814] font-semibold text-sm px-6 py-3 rounded-lg transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Start New 25-Player Tournament</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartDuel}
                className="inline-flex items-center gap-2.5 bg-[#D4A24C] hover:bg-[#E2B25F] active:scale-[0.99] text-[#1C1814] font-semibold text-sm px-6 py-3 rounded-lg transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5EFE6]"
              >
                <Swords className="w-4 h-4" />
                <span>
                  {duelMode === 'free'
                    ? `Duel ${selectedRival.name}`
                    : `Enter ${getBracketRoundLabel(bracket.round)}`}
                </span>
              </button>
            )}

            {duelMode === 'free' && (
              <button
                type="button"
                onClick={onNewFreeChallenger}
                className="inline-flex items-center gap-2 bg-[#2A221B] hover:bg-[#362C23] border border-[#D4A24C]/40 text-[#F5EFE6] font-semibold text-sm px-4 py-3 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-4 h-4 text-[#D4A24C]" />
                <span>New Challenger</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenArmory}
              className="inline-flex items-center gap-2 bg-[#2A221B] hover:bg-[#362C23] border border-[#D4A24C]/40 text-[#F5EFE6] font-semibold text-sm px-4 py-3 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Shield className="w-4 h-4 text-[#D4A24C]" />
              <span>Armory</span>
            </button>
          </div>

          <div className="mt-3.5 pt-3 border-t border-[#F5EFE6]/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#C8BCAA]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[#9B9080]">Loadout</span>
              <span className="text-[#F5EFE6] font-medium">{equippedWeapon.name}</span>
              <span aria-hidden="true" className="text-[#D4A24C]/60">·</span>
              <span className="text-[#F5EFE6] font-medium">{equippedArmor.name}</span>
            </div>
            <span className="text-[#F4D99B] font-[var(--font-mono)] tabular-nums">
              Purse +{selectedRival.purseReward}F
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenArmory}
            className="inline-flex items-center gap-2 h-11 px-4 rounded-lg bg-[#1B1612]/90 border border-[#D4A24C]/35 hover:border-[#D4A24C]/75 text-[#F4D99B] text-sm font-[var(--font-mono)] tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Coins className="w-4 h-4 text-[#D4A24C]" />
            <span>{save.florins} Florins</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="w-11 h-11 rounded-lg bg-[#1B1612]/90 border border-[#D4A24C]/28 text-[#F5EFE6] hover:border-[#D4A24C]/65 flex items-center justify-center transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Bottom Dock: Tournament Bracket OR Free Duel Challenger Card */}
      <div className="flex flex-col items-center gap-2.5 w-full max-w-5xl mx-auto">
        <div className="pointer-events-auto w-full bg-[#1B1612]/92 border border-[#D4A24C]/28 rounded-xl p-4 shadow-2xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-3 mb-3 border-b border-[#F5EFE6]/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-[#D4A24C] shrink-0">
                <HeraldicCrest shape={selectedRival.crest} className="w-5 h-5" />
              </span>
              <span className="font-[var(--font-display)] text-base font-semibold text-[#F5EFE6] truncate">
                {selectedRival.name}
              </span>
              <span className="text-xs text-[#C8BCAA] truncate">
                — {selectedRival.title}
              </span>
            </div>
            <div className="text-xs text-[#D4A24C] font-medium shrink-0">
              {selectedRival.styleNote}
            </div>
          </div>

          {duelMode === 'tournament' ? (
            <TournamentBracket bracket={bracket} />
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#C8BCAA]">
              <div>
                <span className="text-[#F4D99B] font-semibold">Unlimited Free Duels:</span>{' '}
                Every victory or reroll generates a new challenger scaled to your{' '}
                <span className="text-[#F5EFE6] font-[var(--font-mono)]">{save.freeDuelWins}</span>{' '}
                free duel wins.
              </div>
              <div className="font-[var(--font-mono)] text-[#F4D99B] shrink-0">
                HP {selectedRival.maxHp} · Stamina {selectedRival.maxStamina} · Weapon:{' '}
                {selectedRival.weaponStyle ?? 'arming'}
              </div>
            </div>
          )}
        </div>

        <p className="text-xs text-[#E5DDD0]/90 bg-[#1B1612]/88 border border-[#F5EFE6]/12 px-4 py-1.5 rounded-lg tracking-wide text-center tabular-nums">
          WASD Move · Mouse or Q/R/E Guard · LMB Slash (Shift Heavy) · F Thrust · RMB Block/Parry · Space Dodge
        </p>
      </div>
    </div>
  );
}
