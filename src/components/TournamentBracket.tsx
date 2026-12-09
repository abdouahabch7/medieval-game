import { Check, Crown, Maximize2, Skull, Swords, Trophy, X } from 'lucide-react';
import { useState } from 'react';
import { getBracketRoundLabel, TOURNAMENT_RIVALS } from '../game/rivals';
import type { TournamentBracketState } from '../game/types';

interface BracketSlot {
  label: string;
  seedLabel?: string;
  isPlayer?: boolean;
  isWinner?: boolean;
  isEliminated?: boolean;
  isCurrentOpponent?: boolean;
}

interface BracketMatch {
  id: string;
  top: BracketSlot;
  bottom: BracketSlot;
  isPlayerMatch?: boolean;
  isActive?: boolean;
}

function getRivalShort(index: number): { name: string; seed: string } {
  const r = TOURNAMENT_RIVALS[index];
  if (!r) return { name: 'TBD', seed: '-' };
  return { name: r.name, seed: `#${r.index + 1}` };
}

function buildPlayerPathColumns(bracket: TournamentBracketState) {
  const curOpp = getRivalShort(bracket.currentOpponentIndex);
  const aliveSet = new Set(bracket.aliveIndices);

  const playerWonR = (r: number) => bracket.champion || bracket.round > r;
  const playerLostR = (r: number) => bracket.eliminated && bracket.round === r;

  const makePlayerSlot = (r: number): BracketSlot => ({
    label: 'You (Challenger)',
    seedLabel: 'YOU',
    isPlayer: true,
    isWinner: playerWonR(r),
    isEliminated: playerLostR(r),
  });

  // Pick representative opponents for each round along the player's branch
  const oppR1 = bracket.round === 1 ? curOpp : getRivalShort(0);
  const oppR2 = bracket.round === 2 ? curOpp : bracket.round > 2 ? getRivalShort(5) : { name: 'R25 Winner', seed: 'TBD' };
  const oppR3 = bracket.round === 3 ? curOpp : bracket.round > 3 ? getRivalShort(12) : { name: 'R16 Winner', seed: 'TBD' };
  const oppR4 = bracket.round === 4 ? curOpp : bracket.round > 4 ? getRivalShort(19) : { name: 'QF Winner', seed: 'TBD' };
  const oppR5 = bracket.round === 5 ? curOpp : getRivalShort(24);

  const rounds: Array<{ round: number; title: string; matches: BracketMatch[] }> = [
    {
      round: 1,
      title: 'Round of 25',
      matches: [
        {
          id: 'p-r1',
          isPlayerMatch: true,
          isActive: bracket.round === 1 && !bracket.eliminated && !bracket.champion,
          top: makePlayerSlot(1),
          bottom: {
            label: oppR1.name,
            seedLabel: oppR1.seed,
            isCurrentOpponent: bracket.round === 1 && !bracket.eliminated,
            isEliminated: playerWonR(1),
            isWinner: playerLostR(1),
          },
        },
        {
          id: 'o-r1',
          top: {
            label: TOURNAMENT_RIVALS[5].name,
            seedLabel: '#6',
            isWinner: bracket.round > 1,
          },
          bottom: {
            label: TOURNAMENT_RIVALS[1].name,
            seedLabel: '#2',
            isEliminated: bracket.round > 1 && !aliveSet.has(1),
          },
        },
      ],
    },
    {
      round: 2,
      title: 'Round of 16',
      matches: [
        {
          id: 'p-r2',
          isPlayerMatch: true,
          isActive: bracket.round === 2 && !bracket.eliminated && !bracket.champion,
          top: bracket.round >= 2 ? makePlayerSlot(2) : { label: 'Winner M1', seedLabel: 'TBD' },
          bottom: {
            label: oppR2.name,
            seedLabel: oppR2.seed,
            isCurrentOpponent: bracket.round === 2 && !bracket.eliminated,
            isEliminated: playerWonR(2),
            isWinner: playerLostR(2),
          },
        },
        {
          id: 'o-r2',
          top: {
            label: TOURNAMENT_RIVALS[12].name,
            seedLabel: '#13',
            isWinner: bracket.round > 2,
          },
          bottom: {
            label: TOURNAMENT_RIVALS[8].name,
            seedLabel: '#9',
            isEliminated: bracket.round > 2 && !aliveSet.has(8),
          },
        },
      ],
    },
    {
      round: 3,
      title: 'Quarterfinals',
      matches: [
        {
          id: 'p-r3',
          isPlayerMatch: true,
          isActive: bracket.round === 3 && !bracket.eliminated && !bracket.champion,
          top: bracket.round >= 3 ? makePlayerSlot(3) : { label: 'Winner R16', seedLabel: 'TBD' },
          bottom: {
            label: oppR3.name,
            seedLabel: oppR3.seed,
            isCurrentOpponent: bracket.round === 3 && !bracket.eliminated,
            isEliminated: playerWonR(3),
            isWinner: playerLostR(3),
          },
        },
        {
          id: 'o-r3',
          top: {
            label: TOURNAMENT_RIVALS[19].name,
            seedLabel: '#20',
            isWinner: bracket.round > 3,
          },
          bottom: {
            label: TOURNAMENT_RIVALS[15].name,
            seedLabel: '#16',
            isEliminated: bracket.round > 3 && !aliveSet.has(15),
          },
        },
      ],
    },
    {
      round: 4,
      title: 'Semifinals',
      matches: [
        {
          id: 'p-r4',
          isPlayerMatch: true,
          isActive: bracket.round === 4 && !bracket.eliminated && !bracket.champion,
          top: bracket.round >= 4 ? makePlayerSlot(4) : { label: 'Winner QF', seedLabel: 'TBD' },
          bottom: {
            label: oppR4.name,
            seedLabel: oppR4.seed,
            isCurrentOpponent: bracket.round === 4 && !bracket.eliminated,
            isEliminated: playerWonR(4),
            isWinner: playerLostR(4),
          },
        },
        {
          id: 'o-r4',
          top: {
            label: TOURNAMENT_RIVALS[24].name,
            seedLabel: '#25',
            isWinner: bracket.round > 4,
          },
          bottom: {
            label: TOURNAMENT_RIVALS[22].name,
            seedLabel: '#23',
            isEliminated: bracket.round > 4 && !aliveSet.has(22),
          },
        },
      ],
    },
    {
      round: 5,
      title: 'Grand Final',
      matches: [
        {
          id: 'p-r5',
          isPlayerMatch: true,
          isActive: bracket.round === 5 && !bracket.eliminated && !bracket.champion,
          top: bracket.round >= 5 ? makePlayerSlot(5) : { label: 'Semifinalist A', seedLabel: 'TBD' },
          bottom: {
            label: oppR5.name,
            seedLabel: oppR5.seed,
            isCurrentOpponent: bracket.round === 5 && !bracket.eliminated && !bracket.champion,
            isEliminated: bracket.champion,
            isWinner: playerLostR(5),
          },
        },
      ],
    },
  ];

  return rounds;
}

function MatchCard({ match }: { match: BracketMatch }) {
  const renderSlot = (slot: BracketSlot, isBottom: boolean) => (
    <div
      className={`flex items-center justify-between gap-1.5 px-2 py-1 text-[11px] ${
        isBottom ? 'border-t border-[#F5EFE6]/10' : ''
      } ${
        slot.isPlayer
          ? slot.isEliminated
            ? 'bg-[#381E1A]/80 text-[#F0A494] line-through'
            : 'bg-[#D4A24C]/18 text-[#F4D99B] font-semibold'
          : slot.isCurrentOpponent
            ? 'bg-[#2C2218] text-[#F5EFE6] font-semibold'
            : slot.isEliminated
              ? 'text-[#6F665A] line-through'
              : slot.isWinner
                ? 'text-[#C6E5BE]'
                : 'text-[#C8BCAA]'
      }`}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        {slot.seedLabel && (
          <span
            className={`text-[9px] font-[var(--font-mono)] px-1 rounded shrink-0 ${
              slot.isPlayer
                ? 'bg-[#D4A24C] text-[#1C1814] font-bold'
                : 'bg-[#15110E] text-[#9B9080]'
            }`}
          >
            {slot.seedLabel}
          </span>
        )}
        <span className="truncate">{slot.label}</span>
      </div>
      {slot.isWinner && <Check className="w-3 h-3 text-[#7FB077] shrink-0" />}
      {slot.isEliminated && <Skull className="w-3 h-3 text-[#C7543C] shrink-0" />}
      {slot.isCurrentOpponent && !slot.isEliminated && (
        <Swords className="w-3 h-3 text-[#D4A24C] shrink-0" />
      )}
    </div>
  );

  return (
    <div
      className={`rounded-md border overflow-hidden transition-colors ${
        match.isActive
          ? 'border-[#D4A24C] bg-[#241C15] shadow-[0_0_16px_rgba(212,162,76,0.22)]'
          : match.isPlayerMatch
            ? 'border-[#D4A24C]/35 bg-[#1B1612]'
            : 'border-[#F5EFE6]/10 bg-[#16120F]/90'
      }`}
    >
      {renderSlot(match.top, false)}
      {renderSlot(match.bottom, true)}
    </div>
  );
}

export function TournamentBracket({ bracket }: { bracket: TournamentBracketState }) {
  const [fullOpen, setFullOpen] = useState(false);
  const columns = buildPlayerPathColumns(bracket);
  const aliveSet = new Set(bracket.aliveIndices);

  return (
    <>
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-[var(--font-mono)]">
            {bracket.champion ? (
              <span className="inline-flex items-center gap-1.5 text-[#F4D99B] font-semibold">
                <Trophy className="w-3.5 h-3.5 text-[#D4A24C]" />
                <span>Grand Champion of the 25-Player Tournament!</span>
              </span>
            ) : bracket.eliminated ? (
              <span className="inline-flex items-center gap-1.5 text-[#F0A494] font-semibold">
                <Skull className="w-3.5 h-3.5" />
                <span>Eliminated in {getBracketRoundLabel(bracket.round)}</span>
              </span>
            ) : (
              <span className="text-[#F4D99B] font-semibold">
                {getBracketRoundLabel(bracket.round)} · {bracket.aliveIndices.length + 1} Entrants Remaining
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFullOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#2A221B] hover:bg-[#362C23] border border-[#D4A24C]/40 text-[11px] font-medium text-[#F4D99B] cursor-pointer transition-colors"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Full 25-Player Bracket</span>
          </button>
        </div>

        {/* Horizontal 5-Stage Elimination Bracket Tree */}
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[680px] grid grid-cols-5 gap-3 items-center">
            {columns.map((col, colIdx) => {
              const isCurrentRound =
                !bracket.eliminated && !bracket.champion && bracket.round === col.round;
              return (
                <div key={col.round} className="relative flex flex-col gap-2">
                  <div
                    className={`text-[10px] font-[var(--font-mono)] uppercase tracking-wider px-1.5 py-0.5 rounded text-center ${
                      isCurrentRound
                        ? 'bg-[#D4A24C] text-[#1C1814] font-bold'
                        : bracket.champion || bracket.round > col.round
                          ? 'bg-[#2C3A28]/80 text-[#C6E5BE]'
                          : 'bg-[#16120F] text-[#9B9080]'
                    }`}
                  >
                    {col.title}
                  </div>

                  <div className="flex flex-col gap-2 relative">
                    {col.matches.map((match) => (
                      <div key={match.id} className="relative">
                        <MatchCard match={match} />
                        {/* Connector line to next round */}
                        {colIdx < columns.length - 1 && (
                          <span
                            aria-hidden="true"
                            className="hidden md:block absolute top-1/2 -right-3 w-3 h-px bg-[#D4A24C]/40"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full 25-Player Bracket Modal */}
      {fullOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#120F0C]/85 p-4 md:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Full 25-Player Elimination Bracket"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFullOpen(false);
          }}
        >
          <div className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-[#1B1612] border border-[#D4A24C]/40 rounded-xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#F5EFE6]/10 bg-[#16120F]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#2A221B] border border-[#D4A24C]/40 flex items-center justify-center text-[#D4A24C]">
                  <Trophy className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-[var(--font-display)] text-xl font-semibold text-[#F5EFE6]">
                    25-Player Elimination Bracket
                  </h2>
                  <p className="text-xs text-[#C8BCAA]">
                    {getBracketRoundLabel(bracket.round)} · {bracket.aliveIndices.length + 1} of 25 Knights Remaining
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFullOpen(false)}
                aria-label="Close Bracket"
                className="w-9 h-9 rounded-lg bg-[#251E18] hover:bg-[#322820] border border-[#F5EFE6]/15 text-[#E5DDD0] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-auto p-6 space-y-6">
              {/* Visual 5-Round Tree */}
              <div className="min-w-[780px] grid grid-cols-5 gap-4 items-center">
                {columns.map((col, colIdx) => (
                  <div key={col.round} className="space-y-3">
                    <div className="text-xs font-[var(--font-mono)] text-[#F4D99B] text-center border-b border-[#D4A24C]/25 pb-1.5">
                      {col.title}
                    </div>
                    <div className="space-y-3">
                      {col.matches.map((match) => (
                        <div key={match.id} className="relative">
                          <MatchCard match={match} />
                          {colIdx < columns.length - 1 && (
                            <span
                              aria-hidden="true"
                              className="absolute top-1/2 -right-4 w-4 h-px bg-[#D4A24C]/45"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Complete 25-Knight Seeding & Elimination Ledger */}
              <div className="pt-4 border-t border-[#F5EFE6]/10">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-[#F5EFE6] flex items-center gap-2">
                    <Crown className="w-4 h-4 text-[#D4A24C]" />
                    <span>All 25 Tournament Entrants</span>
                  </h3>
                  <span className="text-xs text-[#B8AC99] font-[var(--font-mono)]">
                    Gold = Next Opponent · Strikethrough = Eliminated
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                  {TOURNAMENT_RIVALS.map((rival) => {
                    const isCurrent =
                      !bracket.eliminated &&
                      !bracket.champion &&
                      rival.index === bracket.currentOpponentIndex;
                    const isAlive = aliveSet.has(rival.index);
                    return (
                      <div
                        key={rival.id}
                        className={`px-3 py-2 rounded-lg border text-xs ${
                          isCurrent
                            ? 'bg-[#2E251D] border-[#D4A24C] text-[#F4D99B]'
                            : isAlive
                              ? 'bg-[#221C17] border-[#F5EFE6]/12 text-[#E5DDD0]'
                              : 'bg-[#15110E] border-[#F5EFE6]/5 text-[#6F665A] line-through'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-[var(--font-mono)] text-[#D4A24C]">
                          <span>Seed #{rival.index + 1}</span>
                          <span>{isCurrent ? 'NEXT' : isAlive ? 'ALIVE' : 'OUT'}</span>
                        </div>
                        <div className="font-semibold truncate mt-0.5">{rival.name}</div>
                        <div className="text-[10px] text-[#9B9080] truncate">{rival.weaponStyle}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
