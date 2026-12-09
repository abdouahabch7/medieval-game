import {
  Bell,
  Coins,
  Keyboard,
  RotateCcw,
  Settings,
  Shield,
  Sliders,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEFAULT_GAME_SETTINGS, DEFAULT_KEY_BINDINGS } from '../game/rivals';
import type { GameSettings, KeyBindings } from '../game/types';

interface ControlsModalProps {
  muted: boolean;
  volume: number;
  settings: GameSettings;
  onChangeSettings: (next: GameSettings) => void;
  onClose: () => void;
  onToggleMute: () => void;
  onChangeVolume: (next: number) => void;
  onTestParry: () => void;
  onTestBell: () => void;
  onTestCoin: () => void;
  onResetSave: () => void;
}

const KEY_BINDING_ROWS: Array<{ key: keyof KeyBindings; label: string; detail: string }> = [
  { key: 'moveForward', label: 'Move Forward', detail: 'Advance toward your opponent.' },
  { key: 'moveBackward', label: 'Move Backward', detail: 'Step back to create spacing.' },
  { key: 'moveLeft', label: 'Strafe Left', detail: 'Circle left around the duelists’ center.' },
  { key: 'moveRight', label: 'Strafe Right', detail: 'Circle right around the duelists’ center.' },
  { key: 'stanceLeft', label: 'Left Guard', detail: 'Set blade guard to the left side.' },
  { key: 'stanceTop', label: 'Top Guard', detail: 'Set blade guard overhead.' },
  { key: 'stanceRight', label: 'Right Guard', detail: 'Set blade guard to the right side.' },
  { key: 'thrust', label: 'Quick Thrust', detail: 'Direct center-line lunge.' },
  { key: 'heavy', label: 'Heavy Cleave', detail: 'Guard-crushing heavy swing (or Shift + LMB).' },
  { key: 'dodge', label: 'Sidestep Dodge', detail: 'Quick evasive step with brief invulnerability.' },
  { key: 'block', label: 'Block / Timed Parry', detail: 'Hold to block or tap just before impact (or RMB).' },
];

function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'Space') return 'Space';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
  return code;
}

export function ControlsModal({
  muted,
  volume,
  settings,
  onChangeSettings,
  onClose,
  onToggleMute,
  onChangeVolume,
  onTestParry,
  onTestBell,
  onTestCoin,
  onResetSave,
}: ControlsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [listeningKey, setListeningKey] = useState<keyof KeyBindings | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (listeningKey) {
        e.preventDefault();
        e.stopPropagation();
        if (e.code === 'Escape') {
          setListeningKey(null);
          return;
        }
        onChangeSettings({
          ...settings,
          keyBindings: {
            ...settings.keyBindings,
            [listeningKey]: e.code,
          },
        });
        setListeningKey(null);
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [listeningKey, settings, onChangeSettings, onClose]);

  const volumePercent = Math.round(volume * 100);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#120F0C]/80 p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="controls-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !listeningKey) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-[#1B1612] border border-[#D4A24C]/40 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#F5EFE6]/10 bg-[#16120F]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#2A221B] border border-[#D4A24C]/40 flex items-center justify-center text-[#D4A24C]">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="controls-modal-title"
                className="font-[var(--font-display)] text-2xl font-semibold text-[#F5EFE6]"
              >
                Settings &amp; Controls
              </h2>
              <p className="text-xs text-[#C8BCAA]">
                Customize keybindings, mouse guard, camera, graphics, and audio
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="w-9 h-9 rounded-lg bg-[#251E18] hover:bg-[#322820] border border-[#F5EFE6]/15 text-[#E5DDD0] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">
          {/* Gameplay, Camera & Graphics Settings */}
          <section className="rounded-xl border border-[#D4A24C]/28 bg-[#221C16] p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#D4A24C]" />
                <h3 className="text-sm font-semibold text-[#F5EFE6]">
                  Camera, Mouse &amp; Graphics
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeSettings({
                    ...DEFAULT_GAME_SETTINGS,
                    keyBindings: { ...settings.keyBindings },
                  })
                }
                className="text-xs text-[#D4A24C] hover:text-[#F4D99B] cursor-pointer"
              >
                Reset Defaults
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg bg-[#16120F] border border-[#F5EFE6]/10 p-3">
                <div className="flex items-center justify-between text-xs mb-2">
                  <label htmlFor="mouse-sens-slider" className="text-[#E5DDD0]">
                    Mouse Guard Sensitivity
                  </label>
                  <span className="font-[var(--font-mono)] text-[#F4D99B] tabular-nums">
                    {settings.mouseSensitivity.toFixed(1)}x
                  </span>
                </div>
                <input
                  id="mouse-sens-slider"
                  type="range"
                  min={0.4}
                  max={2.2}
                  step={0.1}
                  value={settings.mouseSensitivity}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, mouseSensitivity: Number(e.target.value) })
                  }
                  className="w-full accent-[#D4A24C] cursor-pointer"
                />
              </div>

              <div className="rounded-lg bg-[#16120F] border border-[#F5EFE6]/10 p-3">
                <div className="flex items-center justify-between text-xs mb-2">
                  <label htmlFor="fov-slider" className="text-[#E5DDD0]">
                    Camera Field of View
                  </label>
                  <span className="font-[var(--font-mono)] text-[#F4D99B] tabular-nums">
                    {settings.cameraFov}°
                  </span>
                </div>
                <input
                  id="fov-slider"
                  type="range"
                  min={44}
                  max={70}
                  step={1}
                  value={settings.cameraFov}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, cameraFov: Number(e.target.value) })
                  }
                  className="w-full accent-[#D4A24C] cursor-pointer"
                />
              </div>

              <label className="rounded-lg bg-[#16120F] border border-[#F5EFE6]/10 p-3 flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="text-xs font-medium text-[#E5DDD0]">Invert Mouse Guard Y</div>
                  <div className="text-[11px] text-[#9B9080]">Flip vertical mouse motion for Top guard</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.invertGuardY}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, invertGuardY: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#D4A24C] cursor-pointer"
                />
              </label>

              <label className="rounded-lg bg-[#16120F] border border-[#F5EFE6]/10 p-3 flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="text-xs font-medium text-[#E5DDD0]">Courtyard Shadows</div>
                  <div className="text-[11px] text-[#9B9080]">Disable for higher FPS on light GPUs</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.shadowsEnabled}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, shadowsEnabled: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#D4A24C] cursor-pointer"
                />
              </label>
            </div>
          </section>

          {/* Remappable Keybindings */}
          <section>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-[#D4A24C]" />
                <h3 className="text-sm font-semibold text-[#F5EFE6]">
                  Keyboard Controls (Click a Key to Rebind)
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeSettings({
                    ...settings,
                    keyBindings: { ...DEFAULT_KEY_BINDINGS },
                  })
                }
                className="text-xs text-[#D4A24C] hover:text-[#F4D99B] cursor-pointer"
              >
                Reset Keybindings
              </button>
            </div>

            <div className="divide-y divide-[#F5EFE6]/10 rounded-xl border border-[#F5EFE6]/12 bg-[#16120F]">
              {KEY_BINDING_ROWS.map((row) => {
                const isListening = listeningKey === row.key;
                return (
                  <div
                    key={row.key}
                    className="px-4 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#F5EFE6]">{row.label}</div>
                      <div className="text-xs text-[#B8AC99]">{row.detail}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setListeningKey(isListening ? null : row.key)}
                      className={`min-w-[96px] px-3 py-1.5 rounded-lg border text-xs font-[var(--font-mono)] transition-colors cursor-pointer shrink-0 ${
                        isListening
                          ? 'bg-[#D4A24C] border-[#F4D99B] text-[#1C1814] font-semibold animate-pulse'
                          : 'bg-[#261F18] hover:bg-[#322820] border-[#D4A24C]/35 text-[#F4D99B]'
                      }`}
                    >
                      {isListening ? 'Press Key...' : formatKeyCode(settings.keyBindings[row.key])}
                    </button>
                  </div>
                );
              })}
              <div className="px-4 py-2.5 flex items-center justify-between gap-3 bg-[#1B1612]/60">
                <div>
                  <div className="text-sm font-medium text-[#F5EFE6]">Mouse Attacks &amp; Guard</div>
                  <div className="text-xs text-[#B8AC99]">
                    Left Click: Slash · Shift + Left Click: Heavy · Right Click: Block / Parry
                  </div>
                </div>
                <span className="text-xs font-[var(--font-mono)] text-[#9B9080] shrink-0">
                  Mouse
                </span>
              </div>
            </div>
          </section>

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
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#C7543C] hover:bg-[#D9654D] text-xs font-semibold text-[#F5EFE6] cursor-pointer"
                >
                  Confirm Reset
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
