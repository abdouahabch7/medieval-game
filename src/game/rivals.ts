import { ARMORS, WEAPONS } from './gear';
import type { RivalConfig, TournamentSave } from './types';

export const TOURNAMENT_RIVALS: RivalConfig[] = [
  {
    id: 'cedric',
    index: 0,
    name: 'Brother Cedric',
    title: 'Novice of the Herb Garden',
    motto: 'Steady feet, honest steel, and chamomile tea at vespers.',
    styleNote: 'Measured overhead swings with clear windups. Ideal for learning parries.',
    crest: 'sun',
    tabardColor: 0x4f6d4a,
    trimColor: 0xd4a24c,
    steelTint: 0xc2c8ce,
    plumeColor: 0xe6dcc8,
    helmStyle: 'open',
    weaponStyle: 'arming',
    weaponScale: 0.96,
    purseReward: 45,
    maxHp: 90,
    maxStamina: 95,
    staminaRegen: 16,
    moveSpeed: 3.1,
    damageMult: 0.85,
    windupLight: 0.56,
    windupHeavy: 0.82,
    guardSwitchSpeed: 4.5,
    parrySkill: 0.08,
    feintChance: 0.0,
    heavyChance: 0.16,
    aggression: 0.45,
  },
  {
    id: 'isolde',
    index: 1,
    name: 'Dame Isolde',
    title: 'Warden of the Willow Gate',
    motto: 'The bough that yields in wind snaps the careless blade.',
    styleNote: 'Crisp lateral cuts and brisk footwork. Watch her left-right transitions.',
    crest: 'willow',
    tabardColor: 0x355c6e,
    trimColor: 0xd9c79e,
    steelTint: 0xcfd6dc,
    plumeColor: 0x628ea0,
    helmStyle: 'sallet',
    weaponStyle: 'bastard',
    weaponScale: 1.02,
    purseReward: 70,
    maxHp: 105,
    maxStamina: 110,
    staminaRegen: 19,
    moveSpeed: 3.65,
    damageMult: 0.95,
    windupLight: 0.48,
    windupHeavy: 0.74,
    guardSwitchSpeed: 6.5,
    parrySkill: 0.2,
    feintChance: 0.14,
    heavyChance: 0.22,
    aggression: 0.58,
  },
  {
    id: 'rowan',
    index: 2,
    name: 'Sir Rowan',
    title: 'Bulwark of the Belltower',
    motto: 'Strike my shield if you wish; stone remembers every crack.',
    styleNote: 'Patient defender with heavy guard-crushing blows. Bait his stamina low.',
    crest: 'tower',
    tabardColor: 0x7c3b2e,
    trimColor: 0xc89a45,
    steelTint: 0xadb4bc,
    plumeColor: 0xb24a36,
    helmStyle: 'greathelm',
    weaponStyle: 'claymore',
    weaponScale: 1.12,
    purseReward: 95,
    maxHp: 125,
    maxStamina: 115,
    staminaRegen: 15,
    moveSpeed: 2.95,
    damageMult: 1.12,
    windupLight: 0.52,
    windupHeavy: 0.76,
    guardSwitchSpeed: 5.5,
    parrySkill: 0.26,
    feintChance: 0.12,
    heavyChance: 0.42,
    aggression: 0.52,
  },
  {
    id: 'vespera',
    index: 3,
    name: 'Vespera of Dusk',
    title: 'Courier of the Cloister',
    motto: 'Two feints in sunlight are worth a hundred heavy blows.',
    styleNote: 'Deceptive feints mid-windup and rapid lunging thrusts.',
    crest: 'crescent',
    tabardColor: 0x4b3b5c,
    trimColor: 0xdfba6c,
    steelTint: 0xbec7d4,
    plumeColor: 0x9b7eb5,
    helmStyle: 'pointed',
    weaponStyle: 'estoc',
    weaponScale: 1.04,
    purseReward: 125,
    maxHp: 110,
    maxStamina: 125,
    staminaRegen: 22,
    moveSpeed: 3.9,
    damageMult: 1.02,
    windupLight: 0.42,
    windupHeavy: 0.68,
    guardSwitchSpeed: 8.5,
    parrySkill: 0.32,
    feintChance: 0.34,
    heavyChance: 0.2,
    aggression: 0.72,
  },
  {
    id: 'aldous',
    index: 4,
    name: 'Grand Prior Aldous',
    title: 'Master of the Cloister Lists',
    motto: 'Discipline is grace under iron.',
    styleNote: 'Balances patient parries, feinted angles, and punishing ripostes.',
    crest: 'chalice',
    tabardColor: 0x8a6427,
    trimColor: 0xf4e3b8,
    steelTint: 0xdbe1e8,
    plumeColor: 0xf2d184,
    helmStyle: 'crowned',
    weaponStyle: 'gilded',
    weaponScale: 1.08,
    purseReward: 160,
    maxHp: 140,
    maxStamina: 135,
    staminaRegen: 21,
    moveSpeed: 3.55,
    damageMult: 1.18,
    windupLight: 0.43,
    windupHeavy: 0.66,
    guardSwitchSpeed: 8.8,
    parrySkill: 0.4,
    feintChance: 0.28,
    heavyChance: 0.3,
    aggression: 0.68,
  },
];

export const FREE_DUEL_CHALLENGERS: RivalConfig[] = [
  {
    id: 'free_hal',
    index: 0,
    name: 'Squire Hal',
    title: 'Free Sparring · Initiate',
    motto: 'One more bout before supper—loser sweeps the courtyard!',
    styleNote: 'Friendly sparring rhythm with predictable slashes. Pays 35 Florins.',
    crest: 'sun',
    tabardColor: 0x5f6b47,
    trimColor: 0xd4a24c,
    steelTint: 0xc5cbd2,
    plumeColor: 0xd8cdb8,
    helmStyle: 'open',
    weaponStyle: 'arming',
    weaponScale: 0.96,
    purseReward: 35,
    maxHp: 85,
    maxStamina: 90,
    staminaRegen: 15,
    moveSpeed: 3.05,
    damageMult: 0.8,
    windupLight: 0.57,
    windupHeavy: 0.84,
    guardSwitchSpeed: 4.2,
    parrySkill: 0.06,
    feintChance: 0.0,
    heavyChance: 0.14,
    aggression: 0.44,
  },
  {
    id: 'free_beatrice',
    index: 1,
    name: 'Sister Beatrice',
    title: 'Free Sparring · Adept',
    motto: 'Quiet breathing keeps the wrist true from dawn to dusk.',
    styleNote: 'Balanced guard switching and crisp thrusts. Pays 60 Florins.',
    crest: 'willow',
    tabardColor: 0x3b6069,
    trimColor: 0xe2d0a2,
    steelTint: 0xd2d8de,
    plumeColor: 0x87aeb8,
    helmStyle: 'sallet',
    weaponStyle: 'estoc',
    weaponScale: 1.0,
    purseReward: 60,
    maxHp: 100,
    maxStamina: 110,
    staminaRegen: 19,
    moveSpeed: 3.6,
    damageMult: 0.92,
    windupLight: 0.49,
    windupHeavy: 0.74,
    guardSwitchSpeed: 6.0,
    parrySkill: 0.18,
    feintChance: 0.12,
    heavyChance: 0.2,
    aggression: 0.56,
  },
  {
    id: 'free_barnaby',
    index: 2,
    name: 'Barnaby the Hedge',
    title: 'Free Sparring · Veteran',
    motto: 'Good coin and honest steel—what else does a knight need?',
    styleNote: 'Swings heavy claymore cleaves with deliberate pauses. Pays 90 Florins.',
    crest: 'tower',
    tabardColor: 0x6e4332,
    trimColor: 0xc99c4c,
    steelTint: 0xb6bec6,
    plumeColor: 0xba6549,
    helmStyle: 'greathelm',
    weaponStyle: 'claymore',
    weaponScale: 1.12,
    purseReward: 90,
    maxHp: 120,
    maxStamina: 115,
    staminaRegen: 16,
    moveSpeed: 3.15,
    damageMult: 1.08,
    windupLight: 0.5,
    windupHeavy: 0.72,
    guardSwitchSpeed: 6.2,
    parrySkill: 0.24,
    feintChance: 0.16,
    heavyChance: 0.36,
    aggression: 0.58,
  },
  {
    id: 'free_caelum',
    index: 3,
    name: 'Caelum of Verona',
    title: 'Free Sparring · Master',
    motto: 'A clever feint buys half a step; half a step wins the lists.',
    styleNote: 'Aggressive feints and fast angle changes. Pays 125 Florins.',
    crest: 'crescent',
    tabardColor: 0x4b4166,
    trimColor: 0xe6c478,
    steelTint: 0xcad3df,
    plumeColor: 0xa48fc7,
    helmStyle: 'pointed',
    weaponStyle: 'bastard',
    weaponScale: 1.06,
    purseReward: 125,
    maxHp: 118,
    maxStamina: 130,
    staminaRegen: 22,
    moveSpeed: 3.85,
    damageMult: 1.08,
    windupLight: 0.43,
    windupHeavy: 0.68,
    guardSwitchSpeed: 8.2,
    parrySkill: 0.33,
    feintChance: 0.3,
    heavyChance: 0.24,
    aggression: 0.7,
  },
  {
    id: 'free_godfrey',
    index: 4,
    name: 'Sir Godfrey the Iron',
    title: 'Free Sparring · Champion',
    motto: 'Step forward with courage, and earn a champion’s purse.',
    styleNote: 'High-stakes champion duel with gilded longsword. Pays 170 Florins.',
    crest: 'chalice',
    tabardColor: 0x7a5926,
    trimColor: 0xf4e3b8,
    steelTint: 0xe0e6ed,
    plumeColor: 0xf0ce7c,
    helmStyle: 'crowned',
    weaponStyle: 'gilded',
    weaponScale: 1.1,
    purseReward: 170,
    maxHp: 142,
    maxStamina: 135,
    staminaRegen: 22,
    moveSpeed: 3.6,
    damageMult: 1.18,
    windupLight: 0.42,
    windupHeavy: 0.65,
    guardSwitchSpeed: 8.8,
    parrySkill: 0.38,
    feintChance: 0.28,
    heavyChance: 0.3,
    aggression: 0.68,
  },
];

const STORAGE_KEY = 'cloister_of_steel_save_v1';

export function createInitialSave(): TournamentSave {
  const records: TournamentSave['records'] = {};
  for (const rival of [...TOURNAMENT_RIVALS, ...FREE_DUEL_CHALLENGERS]) {
    records[rival.id] = {
      defeated: false,
      bestTimeSec: null,
      bestParries: 0,
    };
  }
  return {
    unlockedIndex: 0,
    florins: 0,
    unlockedWeapons: [WEAPONS[0].id],
    unlockedArmors: [ARMORS[0].id],
    equippedWeaponId: WEAPONS[0].id,
    equippedArmorId: ARMORS[0].id,
    freeDuelWins: 0,
    records,
  };
}

export function loadTournamentSave(): TournamentSave {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as Partial<TournamentSave>;
    const base = createInitialSave();
    if (typeof parsed.unlockedIndex === 'number') {
      base.unlockedIndex = Math.max(0, Math.min(TOURNAMENT_RIVALS.length - 1, parsed.unlockedIndex));
    }
    if (typeof parsed.florins === 'number' && Number.isFinite(parsed.florins)) {
      base.florins = Math.max(0, Math.floor(parsed.florins));
    }
    if (typeof parsed.freeDuelWins === 'number' && Number.isFinite(parsed.freeDuelWins)) {
      base.freeDuelWins = Math.max(0, Math.floor(parsed.freeDuelWins));
    }
    if (Array.isArray(parsed.unlockedWeapons)) {
      const validIds = new Set(WEAPONS.map((w) => w.id));
      const merged = new Set([WEAPONS[0].id, ...parsed.unlockedWeapons.filter((id) => validIds.has(id))]);
      base.unlockedWeapons = Array.from(merged);
    }
    if (Array.isArray(parsed.unlockedArmors)) {
      const validIds = new Set(ARMORS.map((a) => a.id));
      const merged = new Set([ARMORS[0].id, ...parsed.unlockedArmors.filter((id) => validIds.has(id))]);
      base.unlockedArmors = Array.from(merged);
    }
    if (typeof parsed.equippedWeaponId === 'string' && base.unlockedWeapons.includes(parsed.equippedWeaponId)) {
      base.equippedWeaponId = parsed.equippedWeaponId;
    }
    if (typeof parsed.equippedArmorId === 'string' && base.unlockedArmors.includes(parsed.equippedArmorId)) {
      base.equippedArmorId = parsed.equippedArmorId;
    }
    if (parsed.records && typeof parsed.records === 'object') {
      for (const rival of [...TOURNAMENT_RIVALS, ...FREE_DUEL_CHALLENGERS]) {
        const rec = parsed.records[rival.id];
        if (rec) {
          base.records[rival.id] = {
            defeated: Boolean(rec.defeated),
            bestTimeSec: typeof rec.bestTimeSec === 'number' ? rec.bestTimeSec : null,
            bestParries: typeof rec.bestParries === 'number' ? rec.bestParries : 0,
          };
        }
      }
    }
    return base;
  } catch {
    return createInitialSave();
  }
}

export function saveTournamentSave(save: TournamentSave): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function resetTournamentSave(): TournamentSave {
  const fresh = createInitialSave();
  saveTournamentSave(fresh);
  return fresh;
}
