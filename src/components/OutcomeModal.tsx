import { ArrowRight, Coins, Play, RotateCcw, Shield, Trophy } from 'lucide-react';
import { getBracketRoundLabel } from '../game/rivals';
import type {
  BoutRewardSummary,
  HudSnapshot,
  RivalConfig,
  TournamentBracketState,
} from '../game/types';
import { HeraldicCrest } from './HeraldicCrest';

interface OutcomeModalProps {
  hud: HudSnapshot;
  activeRival: RivalConfig;
  bracket?: TournamentBracketState;
  reward: BoutRewardSummary | null;
  florins: number;
  onResume: () => void;
  onRematch: () => void;
  onNextRival: () => void;
  onNewTournament: () => void;
  onOpenArmory: () => void;
  onReturnToTitle: () => void;
  onReturnToMainMenu: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function OutcomeModal({
  hud,
  activeRival,
  bracket,
  reward,
  florins,
  onResume,
  onRematch,
  onNextRival,
  onNewTournament,
  onOpenArmory,
  onReturnToTitle,
  onReturnToMainMenu,
}: OutcomeModalProps) {
  const rival = activeRival;

  if (hud.screen === 'paused') {
    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#120F0C]/70 p-6">
        <div className="w-full max-w-md bg-[#1B1612] border border-[#D4A24C]/35 rounded-xl p-6 shadow-2xl">
          <p className="text-xs font-medium text-[#D4A24C]">
            {hud.duelMode === 'free' ? 'Free Duel Paused' : 'Bout Paused'}
          </p>
          <h2 className="font-[var(--font-display)] text-2xl font-semibold text-[#F5EFE6]">
            {rival.name}
          </h2>
          <p className="mt-1.5 text-sm text-[#C8BCAA]">{rival.styleNote}</p>

          <div className="mt-5 pt-4 border-t border-[#F5EFE6]/10 text-xs text-[#D6CBB8] space-y-2">
            <div className="flex justify-between">
              <span>Move &amp; Footwork</span>
              <span className="font-[var(--font-mono)] text-[#F5EFE6]">WASD / Arrows</span>
            </div>
            <div className="flex justify-between">
              <span>Guard &amp; Swing Angle</span>
              <span className="font-[var(--font-mono)] text-[#F5EFE6]">Mouse or Q / R / E</span>
            </div>
            <div className="flex justify-between">
              <span>Slash / Heavy / Thrust</span>
              <span className="font-[var(--font-mono)] text-[#F5EFE6]">LMB / Shift+LMB / F</span>
            </div>
            <div className="flex justify-between">
              <span>Block &amp; Timed Parry</span>
              <span className="font-[var(--font-mono)] text-[#F5EFE6]">Hold or Tap RMB (or K)</span>
            </div>
            <div className="flex justify-between">
              <span>Sidestep Dodge</span>
              <span className="font-[var(--font-mono)] text-[#F5EFE6]">Space</span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#D4A24C] hover:bg-[#E2B25F] text-[#1C1814] font-semibold text-sm px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Resume Duel</span>
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRematch}
                className="inline-flex items-center justify-center gap-2 bg-[#2A221B] hover:bg-[#352B22] border border-[#F5EFE6]/15 text-[#F5EFE6] font-medium text-sm px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Bout</span>
              </button>
              <button
                type="button"
                onClick={onReturnToTitle}
                className="inline-flex items-center justify-center bg-[#2A221B] hover:bg-[#352B22] border border-[#F5EFE6]/15 text-[#E5DDD0] font-medium text-sm px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                <span>Cloister Lists</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onReturnToMainMenu}
              className="w-full inline-flex items-center justify-center bg-[#221C16] hover:bg-[#2E251D] border border-[#F5EFE6]/12 text-[#C8BCAA] hover:text-[#F5EFE6] font-medium text-sm px-4 py-2 rounded-lg transition-colors cursor-pointer"
            >
              <span>Main Menu</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isVictory = hud.screen === 'victory';
  const isTournament = hud.duelMode === 'tournament';
  const isTournamentComplete = isTournament && isVictory && Boolean(bracket?.champion);
  const isEliminated = isTournament && !isVictory;
  const canAdvanceTournament = isTournament && isVictory && !isTournamentComplete;
  const nextRoundLabel = bracket ? getBracketRoundLabel(bracket.round) : 'Next Round';

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#120F0C]/65 p-6">
      <div className="w-full max-w-md bg-[#1B1612] border border-[#D4A24C]/40 rounded-xl p-6 shadow-2xl">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-lg bg-[#2A221B] border border-[#D4A24C]/40 flex items-center justify-center text-[#D4A24C] shrink-0">
            {isTournamentComplete ? (
              <Trophy className="w-5 h-5" />
            ) : (
              <HeraldicCrest shape={rival.crest} className="w-6 h-6" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#D4A24C]">
              {isTournamentComplete
                ? 'Grand Champion of the 25 Lists'
                : isEliminated
                  ? `Eliminated in ${getBracketRoundLabel(bracket?.round ?? 1)}`
                  : isVictory
                    ? hud.duelMode === 'free'
                      ? 'Free Duel Won'
                      : 'Bracket Bout Won'
                    : 'Free Duel Yielded'}
            </p>
            <h2 className="font-[var(--font-display)] text-2xl font-semibold text-[#F5EFE6] truncate">
              {isVictory ? `${rival.name} Salutes You` : `${rival.name} Prevails`}
            </h2>
          </div>
        </div>

        <p className="mt-3 text-sm text-[#C8BCAA] italic">&ldquo;{rival.motto}&rdquo;</p>

        {/* Clean Hairline Metric Row (single elevation, no nested cards-in-cards clutter) */}
        <div className="mt-5 py-3.5 border-y border-[#F5EFE6]/10 grid grid-cols-3 gap-4">
          <div>
            <div className="text-[11px] text-[#B8AC99]">Time</div>
            <div className="mt-0.5 text-lg font-[var(--font-mono)] font-semibold tabular-nums text-[#F5EFE6]">
              {formatDuration(hud.elapsedSec)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#B8AC99]">Parries</div>
            <div className="mt-0.5 text-lg font-[var(--font-mono)] font-semibold tabular-nums text-[#D4A24C]">
              {hud.parriesLanded}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#B8AC99]">Blocks</div>
            <div className="mt-0.5 text-lg font-[var(--font-mono)] font-semibold tabular-nums text-[#F5EFE6]">
              {hud.blocksLanded}
            </div>
          </div>
        </div>

        {/* Florins Purse Breakdown */}
        {reward && (
          <div className="py-3.5 border-b border-[#F5EFE6]/10">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F4D99B] tabular-nums">
                <Coins className="w-4 h-4 text-[#D4A24C]" />
                <span>+{reward.totalFlorins} Florins Earned</span>
              </div>
              <span className="text-xs font-[var(--font-mono)] tabular-nums text-[#D6CBB8]">
                Treasury: {florins}F
              </span>
            </div>
            {reward.totalFlorins > 0 && (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-[var(--font-mono)] tabular-nums text-[#C8BCAA]">
                {reward.basePurse > 0 && (
                  <span>
                    {isVictory ? 'Bout Purse' : 'Sparring Stipend'}: +{reward.basePurse}F
                  </span>
                )}
                {reward.parryBonus > 0 && <span>Parry Bonus: +{reward.parryBonus}F</span>}
                {reward.firstClearBonus > 0 && (
                  <span className="text-[#F4D99B]">First Clear: +{reward.firstClearBonus}F</span>
                )}
              </div>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          {hud.duelMode === 'free' ? (
            <button
              type="button"
              onClick={onNextRival}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#D4A24C] hover:bg-[#E2B25F] text-[#1C1814] font-semibold text-sm px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              <span>{isVictory ? 'Next Challenger' : 'New Challenger'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : canAdvanceTournament ? (
            <button
              type="button"
              onClick={onNextRival}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#D4A24C] hover:bg-[#E2B25F] text-[#1C1814] font-semibold text-sm px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              <span>Advance to {nextRoundLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onNewTournament}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#D4A24C] hover:bg-[#E2B25F] text-[#1C1814] font-semibold text-sm px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Start New 25-Player Tournament</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            {hud.duelMode === 'free' ? (
              <button
                type="button"
                onClick={onRematch}
                className="inline-flex items-center justify-center gap-2 bg-[#2A221B] hover:bg-[#352B22] border border-[#F5EFE6]/15 text-[#F5EFE6] font-medium text-sm px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Rematch</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenArmory}
                className="inline-flex items-center justify-center gap-2 bg-[#2A221B] hover:bg-[#352B22] border border-[#D4A24C]/35 text-[#F4D99B] font-medium text-sm px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                <Shield className="w-4 h-4 text-[#D4A24C]" />
                <span>Armory</span>
              </button>
            )}

            <button
              type="button"
              onClick={onReturnToTitle}
              className="inline-flex items-center justify-center bg-[#2A221B] hover:bg-[#352B22] border border-[#F5EFE6]/15 text-[#E5DDD0] font-medium text-sm px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              <span>Cloister Lists</span>
            </button>
          </div>

          {(hud.duelMode === 'free' || canAdvanceTournament) && (
            <button
              type="button"
              onClick={onOpenArmory}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#251E18] hover:bg-[#302720] border border-[#D4A24C]/30 text-[#F4D99B] font-medium text-sm px-4 py-2 rounded-lg transition-colors cursor-pointer"
            >
              <Shield className="w-4 h-4 text-[#D4A24C]" />
              <span>Visit Abbey Armory ({florins}F)</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReturnToMainMenu}
            className="w-full inline-flex items-center justify-center bg-[#221C16] hover:bg-[#2E251D] border border-[#F5EFE6]/12 text-[#C8BCAA] hover:text-[#F5EFE6] font-medium text-sm px-4 py-2 rounded-lg transition-colors cursor-pointer"
          >
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}
