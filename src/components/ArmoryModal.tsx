import { Check, Coins, Shield, Sword, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ARMORS, getArmorById, getWeaponById, WEAPONS } from '../game/gear';
import type { ArmorItem, TournamentSave, WeaponItem } from '../game/types';
import { HelmIllustration, WeaponIllustration } from './HeraldicCrest';

interface ArmoryModalProps {
  save: TournamentSave;
  onClose: () => void;
  onBuyOrEquipWeapon: (weapon: WeaponItem) => void;
  onBuyOrEquipArmor: (armor: ArmorItem) => void;
}

type ArmoryTab = 'weapons' | 'armor';

function toCssHex(colorNum: number): string {
  return `#${colorNum.toString(16).padStart(6, '0')}`;
}

function formatBonusPct(mult: number): string {
  const diff = Math.round((mult - 1) * 100);
  if (diff === 0) return 'Standard';
  return diff > 0 ? `+${diff}%` : `${diff}%`;
}

function StatBar({
  label,
  valueText,
  pct,
  highlight = false,
}: {
  label: string;
  valueText: string;
  pct: number;
  highlight?: boolean;
}) {
  const clamped = Math.max(8, Math.min(100, pct));
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-[#B8AC99]">{label}</span>
        <span
          className={`font-[var(--font-mono)] tabular-nums font-medium ${
            highlight ? 'text-[#F4D99B]' : 'text-[#F5EFE6]'
          }`}
        >
          {valueText}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-sm bg-[#2D251E] overflow-hidden">
        <div
          className={`h-full transition-[width] duration-200 ${
            highlight ? 'bg-[#D4A24C]' : 'bg-[#9A8A73]'
          }`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function ArmoryModal({
  save,
  onClose,
  onBuyOrEquipWeapon,
  onBuyOrEquipArmor,
}: ArmoryModalProps) {
  const [tab, setTab] = useState<ArmoryTab>('weapons');
  const [selectedWeaponId, setSelectedWeaponId] = useState<string>(save.equippedWeaponId);
  const [selectedArmorId, setSelectedArmorId] = useState<string>(save.equippedArmorId);

  const equippedWeapon = getWeaponById(save.equippedWeaponId);
  const equippedArmor = getArmorById(save.equippedArmorId);

  const inspectedWeapon = getWeaponById(selectedWeaponId);
  const inspectedArmor = getArmorById(selectedArmorId);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const weaponOwned = save.unlockedWeapons.includes(inspectedWeapon.id);
  const weaponEquipped = save.equippedWeaponId === inspectedWeapon.id;
  const canAffordWeapon = save.florins >= inspectedWeapon.cost;

  const armorOwned = save.unlockedArmors.includes(inspectedArmor.id);
  const armorEquipped = save.equippedArmorId === inspectedArmor.id;
  const canAffordArmor = save.florins >= inspectedArmor.cost;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#120F0C]/80 p-4 md:p-6">
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-[#1B1612] border border-[#D4A24C]/40 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-[#F5EFE6]/10 bg-[#221C16]">
          <div>
            <p className="text-xs font-medium text-[#D4A24C]">
              Saint-Aurelian Forges
            </p>
            <h2 className="font-[var(--font-display)] text-2xl font-semibold text-[#F5EFE6]">
              Abbey Armory
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#2B2219] border border-[#D4A24C]/35 text-sm font-[var(--font-mono)] tabular-nums text-[#F4D99B]">
              <Coins className="w-4 h-4 text-[#D4A24C]" />
              <span>{save.florins} Florins</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Armory"
              className="w-10 h-10 rounded-lg bg-[#2A221B] hover:bg-[#362C22] border border-[#F5EFE6]/15 text-[#E5DDD0] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Tabs + Active Loadout Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-3 bg-[#171310] border-b border-[#F5EFE6]/10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('weapons')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tab === 'weapons'
                  ? 'bg-[#D4A24C] text-[#1C1814]'
                  : 'bg-[#26201A] text-[#D6CBB8] hover:text-[#F5EFE6] border border-[#F5EFE6]/10'
              }`}
            >
              <Sword className="w-3.5 h-3.5" />
              <span>Weapons ({save.unlockedWeapons.length}/{WEAPONS.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('armor')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tab === 'armor'
                  ? 'bg-[#D4A24C] text-[#1C1814]'
                  : 'bg-[#26201A] text-[#D6CBB8] hover:text-[#F5EFE6] border border-[#F5EFE6]/10'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Armor ({save.unlockedArmors.length}/{ARMORS.length})</span>
            </button>
          </div>

          <div className="text-xs text-[#C8BCAA] truncate">
            <span>Equipped: </span>
            <span className="text-[#F5EFE6] font-medium">{equippedWeapon.name}</span>
            <span className="mx-1.5 text-[#D4A24C]/60">·</span>
            <span className="text-[#F5EFE6] font-medium">{equippedArmor.name}</span>
          </div>
        </div>

        {/* Master-Detail Forge Showcase */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
          {/* Left Selection List */}
          <div className="lg:col-span-7 lg:overflow-y-auto p-5 space-y-2.5 lg:border-r border-[#F5EFE6]/10">
            {tab === 'weapons'
              ? WEAPONS.map((weapon) => {
                  const owned = save.unlockedWeapons.includes(weapon.id);
                  const equipped = save.equippedWeaponId === weapon.id;
                  const selected = selectedWeaponId === weapon.id;

                  return (
                    <button
                      key={weapon.id}
                      type="button"
                      onClick={() => setSelectedWeaponId(weapon.id)}
                      className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#2B231B] border-[#D4A24C]'
                          : 'bg-[#221C16] border-[#F5EFE6]/10 hover:border-[#D4A24C]/45'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-4 h-4 rounded-sm border border-[#F5EFE6]/25 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${toCssHex(weapon.bladeColor)} 55%, ${toCssHex(weapon.guardColor)} 55%)`,
                            }}
                          />
                          <div className="min-w-0">
                            <div className="font-[var(--font-display)] text-sm font-semibold text-[#F5EFE6] truncate">
                              {weapon.name}
                            </div>
                            <div className="text-xs text-[#B8AC99] truncate">
                              {weapon.subtitle}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 text-xs font-[var(--font-mono)] tabular-nums">
                          {equipped ? (
                            <span className="inline-flex items-center gap-1 text-[#F4D99B] font-semibold">
                              <Check className="w-3.5 h-3.5" />
                              Equipped
                            </span>
                          ) : owned ? (
                            <span className="text-[#D6CBB8]">Owned</span>
                          ) : (
                            <span className="text-[#D4A24C] font-semibold">{weapon.cost}F</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              : ARMORS.map((armor) => {
                  const owned = save.unlockedArmors.includes(armor.id);
                  const equipped = save.equippedArmorId === armor.id;
                  const selected = selectedArmorId === armor.id;

                  return (
                    <button
                      key={armor.id}
                      type="button"
                      onClick={() => setSelectedArmorId(armor.id)}
                      className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#2B231B] border-[#D4A24C]'
                          : 'bg-[#221C16] border-[#F5EFE6]/10 hover:border-[#D4A24C]/45'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-4 h-4 rounded-sm border border-[#F5EFE6]/25 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${toCssHex(armor.tabardColor)} 55%, ${toCssHex(armor.trimColor)} 55%)`,
                            }}
                          />
                          <div className="min-w-0">
                            <div className="font-[var(--font-display)] text-sm font-semibold text-[#F5EFE6] truncate">
                              {armor.name}
                            </div>
                            <div className="text-xs text-[#B8AC99] truncate">
                              {armor.subtitle}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 text-xs font-[var(--font-mono)] tabular-nums">
                          {equipped ? (
                            <span className="inline-flex items-center gap-1 text-[#F4D99B] font-semibold">
                              <Check className="w-3.5 h-3.5" />
                              Equipped
                            </span>
                          ) : owned ? (
                            <span className="text-[#D6CBB8]">Owned</span>
                          ) : (
                            <span className="text-[#D4A24C] font-semibold">{armor.cost}F</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
          </div>

          {/* Right Inspection Panel */}
          <div className="lg:col-span-5 lg:overflow-y-auto p-6 bg-[#171310] flex flex-col justify-between gap-5">
            {tab === 'weapons' ? (
              <>
                <div>
                  <div className="flex items-center justify-center py-4 mb-4 rounded-xl bg-[#201A15] border border-[#D4A24C]/20">
                    <WeaponIllustration
                      style={inspectedWeapon.weaponStyle}
                      bladeHex={toCssHex(inspectedWeapon.bladeColor)}
                      guardHex={toCssHex(inspectedWeapon.guardColor)}
                      className="w-32 h-32"
                    />
                  </div>

                  <p className="text-xs font-medium text-[#D4A24C]">
                    {inspectedWeapon.subtitle}
                  </p>
                  <h3 className="font-[var(--font-display)] text-xl font-semibold text-[#F5EFE6] mt-0.5">
                    {inspectedWeapon.name}
                  </h3>
                  <p className="mt-2 text-xs text-[#C8BCAA] leading-relaxed">
                    {inspectedWeapon.description}
                  </p>

                  <div className="mt-5 space-y-3">
                    <StatBar
                      label="Cutting Damage"
                      valueText={formatBonusPct(inspectedWeapon.damageMult)}
                      pct={(inspectedWeapon.damageMult / 1.32) * 100}
                      highlight={inspectedWeapon.damageMult > 1.05}
                    />
                    <StatBar
                      label="Thrust Piercing"
                      valueText={formatBonusPct(inspectedWeapon.thrustMult)}
                      pct={(inspectedWeapon.thrustMult / 1.32) * 100}
                      highlight={inspectedWeapon.thrustMult > 1.1}
                    />
                    <StatBar
                      label="Blade Reach"
                      valueText={
                        inspectedWeapon.reachBonus > 0
                          ? `+${Math.round(inspectedWeapon.reachBonus * 100)}cm`
                          : 'Standard'
                      }
                      pct={45 + (inspectedWeapon.reachBonus / 0.35) * 55}
                      highlight={inspectedWeapon.reachBonus >= 0.2}
                    />
                    <StatBar
                      label="Swing Tempo"
                      valueText={formatBonusPct(inspectedWeapon.speedMult)}
                      pct={(inspectedWeapon.speedMult / 1.2) * 100}
                      highlight={inspectedWeapon.speedMult > 1.05}
                    />
                    <StatBar
                      label="Guard Break"
                      valueText={formatBonusPct(inspectedWeapon.guardBreakMult)}
                      pct={(inspectedWeapon.guardBreakMult / 1.42) * 100}
                      highlight={inspectedWeapon.guardBreakMult > 1.15}
                    />
                    {inspectedWeapon.parryBonus > 0 && (
                      <StatBar
                        label="Parry Window"
                        valueText={`+${Math.round(inspectedWeapon.parryBonus * 1000)}ms`}
                        pct={45 + (inspectedWeapon.parryBonus / 0.05) * 55}
                        highlight
                      />
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#F5EFE6]/10">
                  {weaponEquipped ? (
                    <div className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#D4A24C]/15 border border-[#D4A24C]/50 text-[#F4D99B] text-sm font-semibold">
                      <Check className="w-4 h-4" />
                      <span>Currently Equipped</span>
                    </div>
                  ) : weaponOwned ? (
                    <button
                      type="button"
                      onClick={() => onBuyOrEquipWeapon(inspectedWeapon)}
                      className="w-full px-4 py-3 rounded-lg bg-[#D4A24C] hover:bg-[#E2B25F] text-[#1C1814] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      Equip {inspectedWeapon.name}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAffordWeapon}
                      onClick={() => onBuyOrEquipWeapon(inspectedWeapon)}
                      className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold transition-colors tabular-nums ${
                        canAffordWeapon
                          ? 'bg-[#D4A24C] hover:bg-[#E2B25F] text-[#1C1814] cursor-pointer'
                          : 'bg-[#26201A] border border-[#F5EFE6]/12 text-[#9B9080] cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-4 h-4" />
                      <span>
                        {canAffordWeapon
                          ? `Forge & Equip · ${inspectedWeapon.cost} Florins`
                          : `Need ${inspectedWeapon.cost - save.florins} more Florins`}
                      </span>
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div>
                  <div className="flex items-center justify-center py-4 mb-4 rounded-xl bg-[#201A15] border border-[#D4A24C]/20">
                    <HelmIllustration
                      style={inspectedArmor.helmStyle}
                      tabardHex={toCssHex(inspectedArmor.tabardColor)}
                      trimHex={toCssHex(inspectedArmor.trimColor)}
                      steelHex={toCssHex(inspectedArmor.steelTint)}
                      className="w-32 h-32"
                    />
                  </div>

                  <p className="text-xs font-medium text-[#D4A24C]">
                    {inspectedArmor.subtitle}
                  </p>
                  <h3 className="font-[var(--font-display)] text-xl font-semibold text-[#F5EFE6] mt-0.5">
                    {inspectedArmor.name}
                  </h3>
                  <p className="mt-2 text-xs text-[#C8BCAA] leading-relaxed">
                    {inspectedArmor.description}
                  </p>

                  <div className="mt-5 space-y-3">
                    <StatBar
                      label="Max Vitality"
                      valueText={`${100 + inspectedArmor.maxHpBonus} HP`}
                      pct={((100 + inspectedArmor.maxHpBonus) / 145) * 100}
                      highlight={inspectedArmor.maxHpBonus >= 18}
                    />
                    <StatBar
                      label="Max Stamina"
                      valueText={`${100 + inspectedArmor.maxStaminaBonus} ST`}
                      pct={((100 + inspectedArmor.maxStaminaBonus) / 135) * 100}
                      highlight={inspectedArmor.maxStaminaBonus >= 18}
                    />
                    <StatBar
                      label="Breath Recovery"
                      valueText={`${22 + inspectedArmor.staminaRegenBonus} / sec`}
                      pct={((22 + inspectedArmor.staminaRegenBonus) / 28) * 100}
                      highlight={inspectedArmor.staminaRegenBonus >= 4}
                    />
                    <StatBar
                      label="Block Stability"
                      valueText={`${Math.round((1 - inspectedArmor.blockStaminaMult) * 100)}% Less Drain`}
                      pct={55 + (1 - inspectedArmor.blockStaminaMult) * 180}
                      highlight={inspectedArmor.blockStaminaMult <= 0.85}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-[#F5EFE6]/10">
                  {armorEquipped ? (
                    <div className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#D4A24C]/15 border border-[#D4A24C]/50 text-[#F4D99B] text-sm font-semibold">
                      <Check className="w-4 h-4" />
                      <span>Currently Equipped</span>
                    </div>
                  ) : armorOwned ? (
                    <button
                      type="button"
                      onClick={() => onBuyOrEquipArmor(inspectedArmor)}
                      className="w-full px-4 py-3 rounded-lg bg-[#D4A24C] hover:bg-[#E2B25F] text-[#1C1814] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      Equip {inspectedArmor.name}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAffordArmor}
                      onClick={() => onBuyOrEquipArmor(inspectedArmor)}
                      className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold transition-colors tabular-nums ${
                        canAffordArmor
                          ? 'bg-[#D4A24C] hover:bg-[#E2B25F] text-[#1C1814] cursor-pointer'
                          : 'bg-[#26201A] border border-[#F5EFE6]/12 text-[#9B9080] cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-4 h-4" />
                      <span>
                        {canAffordArmor
                          ? `Commission & Equip · ${inspectedArmor.cost} Florins`
                          : `Need ${inspectedArmor.cost - save.florins} more Florins`}
                      </span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
