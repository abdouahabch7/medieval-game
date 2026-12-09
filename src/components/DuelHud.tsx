import { Pause, Volume2, VolumeX } from 'lucide-react';
import { FREE_DUEL_CHALLENGERS, TOURNAMENT_RIVALS } from '../game/rivals';
import type { HudSnapshot, Stance } from '../game/types';
import { HeraldicCrest } from './HeraldicCrest';

interface DuelHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function StanceReticle({
  playerStance,
  isBlocking,
  telegraphStance,
  telegraphProgress,
  telegraphHeavy,
  riposteReady,
}: {
  playerStance: Stance;
  isBlocking: boolean;
  telegraphStance: Stance | null;
  telegraphProgress: number;
  telegraphHeavy: boolean;
  riposteReady: boolean;
}) {
  const activeColor = riposteReady ? '#F6D377' : isBlocking ? '#D4A24C' : '#F5EFE6';
  const threatColor = telegraphHeavy ? '#E05A3B' : '#F0A848';

  const renderSpoke = (
    stance: Stance,
    d: string,
    labelX: number,
    labelY: number,
    keyHint: string,
  ) => {
    const isPlayerHere = playerStance === stance;
    const isThreatHere = telegraphStance === stance;

    return (
      <g key={stance}>
        <path
          d={d}
          stroke={isThreatHere ? threatColor : isPlayerHere ? activeColor : 'rgba(245,239,230,0.2)'}
          strokeWidth={isPlayerHere || isThreatHere ? 4.5 : 2.2}
          strokeLinecap="round"
        />
        {isThreatHere && (
          <path
            d={d}
            stroke="#FFF4D6"
            strokeWidth={2}
            strokeLinecap="round"
            strokeOpacity={0.35 + telegraphProgress * 0.65}
          />
        )}
        <text
          x={labelX}
          y={labelY}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="9"
          fontFamily="JetBrains Mono, monospace"
          fill={isPlayerHere ? activeColor : 'rgba(245,239,230,0.42)'}
        >
          {keyHint}
        </text>
      </g>
    );
  };

  return (
    <div className="pointer-events-none fixed left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2">
      <svg viewBox="0 0 120 120" className="w-28 h-28" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={riposteReady ? '6.5' : '5'}
          fill={activeColor}
          fillOpacity={isBlocking || riposteReady ? 0.95 : 0.4}
        />
        {(isBlocking || riposteReady) && (
          <circle
            cx="60"
            cy="60"
            r="14"
            stroke={activeColor}
            strokeWidth="1.6"
            strokeOpacity="0.85"
            fill="none"
          />
        )}
        {renderSpoke('top', 'M 42 26 Q 60 15 78 26', 60, 10, 'R')}
        {renderSpoke('left', 'M 25 40 Q 14 60 25 80', 9, 60, 'Q')}
        {renderSpoke('right', 'M 95 40 Q 106 60 95 80', 111, 60, 'E')}
      </svg>
    </div>
  );
}

export function DuelHud({ hud, muted, onToggleMute, onTogglePause }: DuelHudProps) {
  const roster = hud.duelMode === 'free' ? FREE_DUEL_CHALLENGERS : TOURNAMENT_RIVALS;
  const rival = roster[hud.rivalIndex] ?? roster[0];
  const playerHpPct = Math.max(0, Math.min(100, (hud.player.hp / hud.player.maxHp) * 100));
  const playerStamPct = Math.max(0, Math.min(100, (hud.player.stamina / hud.player.maxStamina) * 100));
  const rivalHpPct = Math.max(0, Math.min(100, (hud.rival.hp / hud.rival.maxHp) * 100));
  const rivalStamPct = Math.max(0, Math.min(100, (hud.rival.stamina / hud.rival.maxStamina) * 100));

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-5 md:p-7">
      {/* Top Row: Rival Status (Center) & Utility Controls (Top-Right) */}
      <div className="relative flex items-start justify-center">
        <div className="w-full max-w-md bg-[#1B1612]/88 border border-[#D4A24C]/28 rounded-xl px-4 py-3 shadow-xl">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[#D4A24C] shrink-0">
                <HeraldicCrest shape={rival.crest} className="w-5 h-5" />
              </span>
              <span className="font-[var(--font-display)] text-sm font-semibold text-[#F5EFE6] truncate">
                {rival.name}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs font-[var(--font-mono)] tabular-nums text-[#D6CBB8] shrink-0">
              <span className="text-[#D4A24C]">
                {hud.duelMode === 'free' ? `Free · ${rival.purseReward}F` : `Bout ${rival.index + 1}`}
              </span>
              <span aria-hidden="true" className="text-[#D4A24C]/50">·</span>
              <span>{hud.rival.hp}/{hud.rival.maxHp}</span>
              <span aria-hidden="true" className="text-[#D4A24C]/50">·</span>
              <span>{formatClock(hud.elapsedSec)}</span>
            </div>
          </div>

          <div className="relative h-2.5 w-full rounded-sm bg-[#2D251E] overflow-hidden">
            <div
              className="h-full bg-[#C84B31] transition-[width] duration-100"
              style={{ width: `${rivalHpPct}%` }}
            />
            <div className="pointer-events-none absolute inset-0 flex justify-evenly">
              <span className="w-px h-full bg-[#1B1612]/45" />
              <span className="w-px h-full bg-[#1B1612]/45" />
              <span className="w-px h-full bg-[#1B1612]/45" />
            </div>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-1.5 flex-1 rounded-sm bg-[#2D251E] overflow-hidden">
              <div
                className={`h-full transition-[width] duration-75 ${
                  hud.rival.isExhausted ? 'bg-[#D97745]' : 'bg-[#7A9E6F]'
                }`}
                style={{ width: `${rivalStamPct}%` }}
              />
            </div>
            {hud.rival.isExhausted && (
              <span className="text-[11px] font-medium text-[#F0A848]">Winded</span>
            )}
          </div>
        </div>

        {/* Top-Right Compact Controls */}
        <div className="pointer-events-auto absolute right-0 top-0 flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="w-10 h-10 rounded-lg bg-[#1B1612]/88 border border-[#D4A24C]/28 text-[#F5EFE6] hover:border-[#D4A24C]/65 flex items-center justify-center transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            aria-label="Pause duel"
            className="w-10 h-10 rounded-lg bg-[#1B1612]/88 border border-[#D4A24C]/28 text-[#F5EFE6] hover:border-[#D4A24C]/65 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Directional 3-Stance & Incoming Windup Reticle */}
      <StanceReticle
        playerStance={hud.player.stance}
        isBlocking={hud.player.isBlocking}
        telegraphStance={hud.rival.telegraphStance}
        telegraphProgress={hud.rival.telegraphProgress}
        telegraphHeavy={hud.rival.telegraphHeavy}
        riposteReady={hud.player.riposteReady}
      />

      {/* Transient Combat Event Callout */}
      {hud.banner && (
        <div className="pointer-events-none fixed left-1/2 top-[24%] -translate-x-1/2">
          <div
            className={`px-4 py-1.5 rounded-lg border text-sm font-semibold tracking-wide shadow-lg ${
              hud.banner.tone === 'parry' || hud.banner.tone === 'riposte'
                ? 'bg-[#2C2214]/95 border-[#D4A24C] text-[#F8E2A8]'
                : hud.banner.tone === 'guardBreak'
                  ? 'bg-[#361D17]/95 border-[#E06D4E] text-[#FFD8CC]'
                  : 'bg-[#1B1612]/94 border-[#F5EFE6]/25 text-[#F5EFE6]'
            }`}
          >
            {hud.banner.label}
          </div>
        </div>
      )}

      {/* Bottom Row: Player Vitality & Stamina (Bottom-Left) + Quiet Controls Strip (Bottom-Right) */}
      <div className="flex items-end justify-between gap-6">
        <div className="w-76 bg-[#1B1612]/88 border border-[#D4A24C]/28 rounded-xl px-4 py-3 shadow-xl">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-[var(--font-display)] font-semibold text-[#F5EFE6]">
              Squire Errant
            </span>
            <span className="font-[var(--font-mono)] tabular-nums text-[#E5DDD0]">
              {hud.player.hp} / {hud.player.maxHp} HP
            </span>
          </div>
          <div className="relative h-3 w-full rounded-sm bg-[#2D251E] overflow-hidden">
            <div
              className="h-full bg-[#C84B31] transition-[width] duration-100"
              style={{ width: `${playerHpPct}%` }}
            />
            <div className="pointer-events-none absolute inset-0 flex justify-evenly">
              <span className="w-px h-full bg-[#1B1612]/45" />
              <span className="w-px h-full bg-[#1B1612]/45" />
              <span className="w-px h-full bg-[#1B1612]/45" />
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between text-[11px] mb-1">
            <span className={hud.player.riposteReady ? 'text-[#F4D99B] font-medium' : 'text-[#B8AC99]'}>
              {hud.player.isExhausted
                ? 'Winded — Lower Guard'
                : hud.player.riposteReady
                  ? 'Riposte Window Open'
                  : hud.player.isBlocking
                    ? `Guarding (${hud.player.stance})`
                    : `Stance (${hud.player.stance})`}
            </span>
            <span className="font-[var(--font-mono)] tabular-nums text-[#D6CBB8]">
              {hud.player.stamina} ST
            </span>
          </div>
          <div className="h-2 w-full rounded-sm bg-[#2D251E] overflow-hidden">
            <div
              className={`h-full transition-[width] duration-75 ${
                hud.player.isExhausted
                  ? 'bg-[#D97745]'
                  : hud.player.riposteReady
                    ? 'bg-[#D4A24C]'
                    : 'bg-[#6FA068]'
              }`}
              style={{ width: `${playerStamPct}%` }}
            />
          </div>
        </div>

        <div className="hidden md:block text-xs text-[#E5DDD0]/88 bg-[#1B1612]/85 border border-[#F5EFE6]/12 px-3.5 py-2 rounded-lg tabular-nums">
          <span className={hud.pointerLocked ? 'text-[#D4A24C]' : 'text-[#F5EFE6]'}>
            {hud.pointerLocked ? 'Mouse Locked' : 'Click Arena to Lock Mouse'}
          </span>
          <span aria-hidden="true" className="mx-2 text-[#D4A24C]/60">·</span>
          <span>Parries {hud.parriesLanded}</span>
          <span aria-hidden="true" className="mx-2 text-[#D4A24C]/60">·</span>
          <span>LMB Strike</span>
          <span aria-hidden="true" className="mx-2 text-[#D4A24C]/60">·</span>
          <span>RMB Block / Parry</span>
          <span aria-hidden="true" className="mx-2 text-[#D4A24C]/60">·</span>
          <span>Space Dodge</span>
        </div>
      </div>
    </div>
  );
}
