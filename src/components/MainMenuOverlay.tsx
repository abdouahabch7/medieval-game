import { ArrowRight, BookOpen, Coins, Shield, Swords, Trophy, Volume2, VolumeX } from 'lucide-react';
import { getArmorById, getWeaponById } from '../game/gear';
import { TOURNAMENT_RIVALS } from '../game/rivals';
import type { DuelMode, TournamentSave } from '../game/types';
import { CloisterTitleLockup } from './HeraldicCrest';

interface MainMenuOverlayProps {
  save: TournamentSave;
  muted: boolean;
  onEnterLists: (mode: DuelMode) => void;
  onOpenArmory: () => void;
  onOpenControls: () => void;
  onToggleMute: () => void;
}

export function MainMenuOverlay({
  save,
  muted,
  onEnterLists,
  onOpenArmory,
  onOpenControls,
  onToggleMute,
}: MainMenuOverlayProps) {
  const defeatedCount = TOURNAMENT_RIVALS.filter((r) => save.records[r.id]?.defeated).length;
  const equippedWeapon = getWeaponById(save.equippedWeaponId);
  const equippedArmor = getArmorById(save.equippedArmorId);
  const nextBoutLabel =
    defeatedCount >= TOURNAMENT_RIVALS.length
      ? 'Champion'
      : `Bout ${save.unlockedIndex + 1} / ${TOURNAMENT_RIVALS.length}`;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-5 md:p-8">
      {/* Top Row: Main Menu Card (Left) + Treasury & Audio Controls (Right) */}
      <div className="flex items-start justify-between gap-6">
        <div className="pointer-events-auto w-full max-w-md bg-[#1B1612]/94 border border-[#D4A24C]/32 rounded-xl px-6 py-6 shadow-2xl">
          <CloisterTitleLockup />

          <p className="mt-3 text-sm text-[#E5DDD0]/90 leading-relaxed">
            Step into the sun-dappled abbey courtyard. Match your rival&apos;s angle, time your
            parries, and forge a knightly legacy.
          </p>

          <p className="mt-3 text-xs text-[#D6CBB8] tabular-nums">
            <span>{defeatedCount} / {TOURNAMENT_RIVALS.length} Rivals Defeated</span>
            <span aria-hidden="true" className="mx-2 text-[#D4A24C]/60">·</span>
            <span>{save.freeDuelWins} Free Duels Won</span>
          </p>

          <nav aria-label="Main Menu" className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => onEnterLists('tournament')}
              className="w-full flex items-center justify-between gap-3 bg-[#D4A24C] hover:bg-[#E2B25F] active:scale-[0.99] text-[#1C1814] font-semibold text-sm px-4 py-3.5 rounded-lg transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5EFE6]"
            >
              <span className="inline-flex items-center gap-2.5">
                <Trophy className="w-4 h-4 shrink-0" />
                <span>Tournament Ladder</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-[var(--font-mono)] tabular-nums text-[#2A2016]">
                <span>{nextBoutLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onEnterLists('free')}
              className="w-full flex items-center justify-between gap-3 bg-[#2A221B] hover:bg-[#352B22] border border-[#D4A24C]/35 text-[#F5EFE6] font-semibold text-sm px-4 py-3 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="inline-flex items-center gap-2.5">
                <Swords className="w-4 h-4 text-[#D4A24C] shrink-0" />
                <span>Free Duels</span>
              </span>
              <span className="text-xs font-[var(--font-mono)] text-[#F4D99B]">
                Spar for Florins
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
              onClick={onOpenControls}
              className="w-full flex items-center justify-between gap-3 bg-[#241D17] hover:bg-[#302720] border border-[#F5EFE6]/14 text-[#E5DDD0] font-medium text-sm px-4 py-3 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="inline-flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-[#D4A24C] shrink-0" />
                <span>Combat Guide &amp; Audio</span>
              </span>
              <span className="text-xs text-[#B8AC99]">Controls &amp; Volume</span>
            </button>
          </nav>

          <div className="mt-5 pt-3.5 border-t border-[#F5EFE6]/10 flex flex-wrap items-center gap-2 text-xs text-[#C8BCAA]">
            <span className="text-[#9B9080]">Equipped</span>
            <span className="text-[#F5EFE6] font-medium">{equippedWeapon.name}</span>
            <span aria-hidden="true" className="text-[#D4A24C]/60">·</span>
            <span className="text-[#F5EFE6] font-medium">{equippedArmor.name}</span>
          </div>
        </div>

        {/* Top-Right Treasury & Mute */}
        <div className="pointer-events-auto flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenArmory}
            className="inline-flex items-center gap-2 h-11 px-4 rounded-lg bg-[#1B1612]/92 border border-[#D4A24C]/35 hover:border-[#D4A24C]/75 text-[#F4D99B] text-sm font-[var(--font-mono)] tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Coins className="w-4 h-4 text-[#D4A24C]" />
            <span>{save.florins} Florins</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="w-11 h-11 rounded-lg bg-[#1B1612]/92 border border-[#D4A24C]/28 text-[#F5EFE6] hover:border-[#D4A24C]/65 flex items-center justify-center transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Bottom Whisper Hint */}
      <div className="flex justify-center">
        <p className="text-xs text-[#E5DDD0]/85 bg-[#1B1612]/88 border border-[#F5EFE6]/12 px-4 py-1.5 rounded-lg tracking-wide text-center">
          Press Enter to open the Tournament Lists
        </p>
      </div>
    </div>
  );
}
