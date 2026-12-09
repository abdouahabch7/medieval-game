import { ArrowLeft, Check, Coins, Lock, Shield, Swords, Volume2, VolumeX } from 'lucide-react';
import { getArmorById, getWeaponById } from '../game/gear';
import { FREE_DUEL_CHALLENGERS, TOURNAMENT_RIVALS } from '../game/rivals';
import type { DuelMode, TournamentSave } from '../game/types';
import { CloisterTitleLockup, HeraldicCrest } from './HeraldicCrest';

interface TitleOverlayProps {
  duelMode: DuelMode;
  selectedRivalIndex: number;
  save: TournamentSave;
  muted: boolean;
  onChangeMode: (mode: DuelMode) => void;
  onSelectRival: (index: number) => void;
  onStartDuel: () => void;
  onOpenArmory: () => void;
  onToggleMute: () => void;
  onBackToMenu: () => void;
}

function formatBestTime(sec: number | null): string {
  if (sec === null) return 'Undefeated';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function TitleOverlay({
  duelMode,
  selectedRivalIndex,
  save,
  muted,
  onChangeMode,
  onSelectRival,
  onStartDuel,
  onOpenArmory,
  onToggleMute,
  onBackToMenu,
}: TitleOverlayProps) {
  const roster = duelMode === 'free' ? FREE_DUEL_CHALLENGERS : TOURNAMENT_RIVALS;
  const selectedRival = roster[selectedRivalIndex] ?? roster[0];
  const defeatedCount = TOURNAMENT_RIVALS.filter((r) => save.records[r.id]?.defeated).length;
  const equippedWeapon = getWeaponById(save.equippedWeaponId);
  const equippedArmor = getArmorById(save.equippedArmorId);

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
            <span>Main Menu</span>
          </button>
          <CloisterTitleLockup />
          <p className="mt-2.5 text-sm text-[#E5DDD0]/90 leading-relaxed max-w-md">
            Sunlit swordplay in the abbey courtyard. Match your rival&apos;s angle, time your parry,
            and invest earned Florins into masterwork steel and plate.
          </p>

          {/* Mode Selector */}
          <div className="mt-4 inline-flex p-1 rounded-lg bg-[#130F0C] border border-[#F5EFE6]/12">
            <button
              type="button"
              onClick={() => onChangeMode('tournament')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                duelMode === 'tournament'
                  ? 'bg-[#D4A24C] text-[#1C1814]'
                  : 'text-[#D6CBB8] hover:text-[#F5EFE6]'
              }`}
            >
              Tournament Ladder
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('free')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                duelMode === 'free'
                  ? 'bg-[#D4A24C] text-[#1C1814]'
                  : 'text-[#D6CBB8] hover:text-[#F5EFE6]'
              }`}
            >
              Free Duels
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartDuel}
              className="inline-flex items-center gap-2.5 bg-[#D4A24C] hover:bg-[#E2B25F] active:scale-[0.99] text-[#1C1814] font-semibold text-sm px-6 py-3 rounded-lg transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5EFE6]"
            >
              <Swords className="w-4 h-4" />
              <span>{duelMode === 'free' ? 'Start Free Duel' : 'Enter the Lists'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenArmory}
              className="inline-flex items-center gap-2 bg-[#2A221B] hover:bg-[#362C23] border border-[#D4A24C]/40 text-[#F5EFE6] font-semibold text-sm px-4 py-3 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Shield className="w-4 h-4 text-[#D4A24C]" />
              <span>Armory</span>
            </button>

            <div className="text-xs text-[#D6CBB8] tabular-nums">
              {duelMode === 'tournament' ? (
                <span>{defeatedCount} / {TOURNAMENT_RIVALS.length} Rivals Defeated</span>
              ) : (
                <span>{save.freeDuelWins} Free Duels Won</span>
              )}
              <span aria-hidden="true" className="mx-2 text-[#D4A24C]/60">·</span>
              <span className="text-[#F4D99B]">Purse +{selectedRival.purseReward}F</span>
            </div>
          </div>

          <div className="mt-3.5 pt-3 border-t border-[#F5EFE6]/10 flex flex-wrap items-center gap-2 text-xs text-[#C8BCAA]">
            <span className="text-[#9B9080]">Loadout</span>
            <span className="text-[#F5EFE6] font-medium">{equippedWeapon.name}</span>
            <span aria-hidden="true" className="text-[#D4A24C]/60">·</span>
            <span className="text-[#F5EFE6] font-medium">{equippedArmor.name}</span>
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

      {/* Bottom Roster Dock + Clean Single-Line Controls */}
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

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {roster.map((rival) => {
              const unlocked = duelMode === 'free' || rival.index <= save.unlockedIndex;
              const rec = save.records[rival.id];
              const isSelected = rival.index === selectedRivalIndex;

              return (
                <button
                  key={rival.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectRival(rival.index)}
                  className={`text-left px-3 py-2.5 rounded-lg border transition-all duration-150 cursor-pointer disabled:cursor-not-allowed ${
                    isSelected
                      ? 'bg-[#2E251D] border-[#D4A24C] text-[#F5EFE6] shadow-md'
                      : unlocked
                        ? 'bg-[#221C17]/85 border-[#F5EFE6]/12 text-[#E5DDD0] hover:border-[#D4A24C]/55'
                        : 'bg-[#171310]/75 border-[#F5EFE6]/6 text-[#9B9080]/55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <span className="text-[11px] font-[var(--font-mono)] tabular-nums text-[#D4A24C]">
                      {duelMode === 'free' ? `+${rival.purseReward}F Purse` : `Bout ${rival.index + 1}`}
                    </span>
                    {!unlocked ? (
                      <Lock className="w-3.5 h-3.5 text-[#9B9080]/60 shrink-0" />
                    ) : rec?.defeated ? (
                      <Check className="w-3.5 h-3.5 text-[#7FB077] shrink-0" />
                    ) : (
                      <HeraldicCrest shape={rival.crest} className="w-3.5 h-3.5 text-[#D4A24C]/65 shrink-0" />
                    )}
                  </div>
                  <div className="text-xs font-semibold truncate">{rival.name}</div>
                  <div className="text-[11px] text-[#B8AC99] tabular-nums mt-0.5 truncate">
                    {!unlocked
                      ? 'Locked'
                      : rec?.defeated
                        ? `Best ${formatBestTime(rec.bestTimeSec)}`
                        : duelMode === 'free'
                          ? 'Open Sparring'
                          : `+${rival.purseReward}F Purse`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-[#E5DDD0]/90 bg-[#1B1612]/88 border border-[#F5EFE6]/12 px-4 py-1.5 rounded-lg tracking-wide text-center tabular-nums">
          WASD Move · Mouse or Q/R/E Guard · LMB Slash (Shift Heavy) · F Thrust · RMB Block/Parry · Space Dodge
        </p>
      </div>
    </div>
  );
}
