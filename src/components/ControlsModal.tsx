import { Bell, Coins, RotateCcw, Shield, Swords, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ControlsModalProps {
  muted: boolean;
  volume: number;
  onClose: () => void;
  onToggleMute: () => void;
  onChangeVolume: (next: number) => void;
  onTestParry: () => void;
  onTestBell: () => void;
  onTestCoin: () => void;
  onResetSave: () => void;
}

const CONTROL_ROWS: Array<{ action: string; binding: string; detail: string }> = [
  {
    action: 'Move & Footwork',
    binding: 'WASD / Arrows',
    detail: 'Circle your rival while locked on and manage steel-reach distance.',
  },
  {
    action: 'Directional Guard',
    binding: 'Mouse or Q / R / E',
    detail: 'Sweep Top, Left, or Right to match incoming angles and set your swing.',
  },
  {
    action: 'Light Slash',
    binding: 'Left Click',
    detail: 'Swift directional cut with low stamina cost.',
  },
  {
    action: 'Heavy Cleave',
    binding: 'Shift + Left Click',
    detail: 'High-impact strike that crushes blocks and punishes guard breaks.',
  },
  {
    action: 'Quick Thrust',
    binding: 'F',
    detail: 'Direct lunge along the center line to catch mid-swing openings.',
  },
  {
    action: 'Block & Timed Parry',
    binding: 'Hold or Tap RMB (or K)',
    detail: 'Hold to guard; tap just before steel lands to parry and trigger Riposte.',
  },
  {
    action: 'Sidestep Dodge',
    binding: 'Space',
    detail: 'Evade heavy cleaves with brief invulnerability frames.',
  },
];

export function ControlsModal({
  muted,
  volume,
  onClose,
  onToggleMute,
  onChangeVolume,
  onTestParry,
  onTestBell,
  onTestCoin,
  onResetSave,
}: ControlsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const volumePercent = Math.round(volume * 100);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#120F0C]/80 p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="controls-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-[#1B1612] border border-[#D4A24C]/40 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#F5EFE6]/10 bg-[#16120F]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#2A221B] border border-[#D4A24C]/40 flex items-center justify-center text-[#D4A24C]">
              <Swords className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="controls-modal-title"
                className="font-[var(--font-display)] text-2xl font-semibold text-[#F5EFE6]"
              >
                Combat Guide &amp; Acoustics
              </h2>
              <p className="text-xs text-[#C8BCAA]">
                Swordplay fundamentals, controls, and cloister sound mix
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Combat Guide"
            className="w-9 h-9 rounded-lg bg-[#251E18] hover:bg-[#322820] border border-[#F5EFE6]/15 text-[#E5DDD0] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">
          {/* Audio Controls Section */}
          <section className="rounded-xl border border-[#D4A24C]/28 bg-[#221C16] p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-[#F5EFE6]">
                  Courtyard Audio &amp; Reverb Mix
                </h3>
                <p className="text-xs text-[#C8BCAA] mt-0.5">
                  Adjust master volume or test steel and abbey bell acoustics.
                </p>
              </div>

              <button
                type="button"
                onClick={onToggleMute}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  muted
                    ? 'bg-[#2A221B] border-[#F5EFE6]/15 text-[#C8BCAA] hover:text-[#F5EFE6]'
                    : 'bg-[#D4A24C]/18 border-[#D4A24C]/55 text-[#F4D99B]'
                }`}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{muted ? 'Audio Muted' : 'Audio Active'}</span>
              </button>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <label
                htmlFor="master-volume-slider"
                className="text-xs text-[#C8BCAA] whitespace-nowrap shrink-0"
              >
                Master Volume
              </label>
              <input
                id="master-volume-slider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={volumePercent}
                onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                className="w-full accent-[#D4A24C] cursor-pointer"
              />
              <span className="w-11 text-right text-xs font-[var(--font-mono)] tabular-nums text-[#F4D99B] shrink-0">
                {volumePercent}%
              </span>
            </div>

            <div className="mt-4 pt-3.5 border-t border-[#F5EFE6]/10 flex flex-wrap items-center gap-2.5">
              <span className="text-xs text-[#9B9080] mr-1">Sound Check</span>
              <button
                type="button"
                onClick={onTestParry}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2C241D] hover:bg-[#382D24] border border-[#F5EFE6]/14 text-xs text-[#F5EFE6] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Shield className="w-3.5 h-3.5 text-[#D4A24C]" />
                <span>Parry Steel</span>
              </button>
              <button
                type="button"
                onClick={onTestBell}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2C241D] hover:bg-[#382D24] border border-[#F5EFE6]/14 text-xs text-[#F5EFE6] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Bell className="w-3.5 h-3.5 text-[#D4A24C]" />
                <span>Abbey Bell</span>
              </button>
              <button
                type="button"
                onClick={onTestCoin}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2C241D] hover:bg-[#382D24] border border-[#F5EFE6]/14 text-xs text-[#F5EFE6] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Coins className="w-3.5 h-3.5 text-[#D4A24C]" />
                <span>Purse Clink</span>
              </button>
            </div>
          </section>

          {/* Controls Table */}
          <section>
            <h3 className="text-sm font-semibold text-[#F5EFE6] mb-3">
              Swordplay &amp; Lock-On Controls
            </h3>
            <div className="divide-y divide-[#F5EFE6]/10 rounded-xl border border-[#F5EFE6]/12 bg-[#16120F]">
              {CONTROL_ROWS.map((row) => (
                <div
                  key={row.action}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                >
                  <div>
                    <div className="text-sm font-medium text-[#F5EFE6]">{row.action}</div>
                    <div className="text-xs text-[#B8AC99] mt-0.5">{row.detail}</div>
                  </div>
                  <div className="text-xs font-[var(--font-mono)] text-[#F4D99B] whitespace-nowrap shrink-0">
                    {row.binding}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Save Data Management */}
          <section className="rounded-xl border border-[#F5EFE6]/12 bg-[#16120F] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#F5EFE6]">Campaign Save Data</h3>
              <p className="text-xs text-[#B8AC99] mt-0.5">
                Progress, Florins, and Armory gear are saved automatically in your browser.
              </p>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#281E1A] hover:bg-[#382620] border border-[#C7543C]/40 text-xs font-medium text-[#F0A494] cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Progress</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-lg bg-[#261F18] hover:bg-[#332A21] border border-[#F5EFE6]/15 text-xs text-[#E5DDD0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetSave();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#A93B28] hover:bg-[#C24732] text-xs font-semibold text-[#F5EFE6] cursor-pointer"
                >
                  Confirm Reset
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#F5EFE6]/10 bg-[#16120F] flex items-center justify-between gap-4">
          <span className="text-xs text-[#B8AC99]">
            Press Esc during any duel to pause or adjust guard lock-on.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#D4A24C] hover:bg-[#E2B25F] text-[#1C1814] font-semibold text-sm cursor-pointer whitespace-nowrap shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
