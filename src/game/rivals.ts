import { ARMORS, WEAPONS } from './gear';
import type {
  CrestShape,
  GameSettings,
  HelmStyle,
  RivalConfig,
  TournamentBracketState,
  TournamentSave,
  WeaponStyle,
} from './types';

export const BASE_TOURNAMENT_RIVALS: RivalConfig[] = [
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

const EXTRA_TOURNAMENT_SEEDS: Array<{
  name: string;
  title: string;
  motto: string;
  styleNote: string;
  crest: CrestShape;
  tabard: number;
  trim: number;
  plume: number;
  helm: HelmStyle;
  weapon: WeaponStyle;
}> = [
  { name: 'Brother Anselm', title: 'Cellarer of the Cloister', motto: 'Patience ferments the sharpest vintage.', styleNote: 'Broad falchion chops with steady footwork.', crest: 'chalice', tabard: 0x4b5c43, trim: 0xd4a24c, plume: 0xded3bd, helm: 'open', weapon: 'falchion' },
  { name: 'Lady Astrid', title: 'Shieldmaiden of the North Gate', motto: 'Oak and ash bend; iron breaks.', styleNote: 'Sweeping battle axe cleaves that test your guard.', crest: 'sun', tabard: 0x365266, trim: 0xd8c69e, plume: 0x7ba4bf, helm: 'sallet', weapon: 'battleaxe' },
  { name: 'Brother Thomas', title: 'Bellringer of St. Jude', motto: 'Every toll marks a fallen blade.', styleNote: 'Heavy morningstar strikes that drain stamina.', crest: 'tower', tabard: 0x6b3a2e, trim: 0xc99c4c, plume: 0xc2634b, helm: 'greathelm', weapon: 'morningstar' },
  { name: 'Serena of the Vale', title: 'Outrider of the Abbey', motto: 'Speed is the truest armor.', styleNote: 'Swift cavalry sabre arcs and quick retreats.', crest: 'willow', tabard: 0x2f5e58, trim: 0xe3cf9e, plume: 0x74b3aa, helm: 'open', weapon: 'sabre' },
  { name: 'Sir Gareth', title: 'Warden of the South Bridge', motto: 'None cross the ford unchallenged.', styleNote: 'Balanced bastard sword pressure.', crest: 'tower', tabard: 0x5c4230, trim: 0xd4a24c, plume: 0xc99c4c, helm: 'sallet', weapon: 'bastard' },
  { name: 'Hakon Redbeard', title: 'Varangian Pilgrim', motto: 'The bearded axe hooks the careless shield.', styleNote: 'Long-hafted Dane axe with wide overhead swings.', crest: 'crescent', tabard: 0x702d28, trim: 0xd9c28c, plume: 0xb8443b, helm: 'open', weapon: 'beardedaxe' },
  { name: 'Dame Eleanor', title: 'Mistress of the Falconry', motto: 'Strike once, clean as a stooping hawk.', styleNote: 'Deceptive estoc thrusts and rapid feints.', crest: 'willow', tabard: 0x453b63, trim: 0xe2c374, plume: 0x9b89cf, helm: 'pointed', weapon: 'estoc' },
  { name: 'Sir Baldwin', title: 'Knight of the Stone Keep', motto: 'Steel yields to the hammer’s rhythm.', styleNote: 'Armor-piercing Lucerne warhammer.', crest: 'tower', tabard: 0x3b444f, trim: 0xd4a24c, plume: 0x8ea0b5, helm: 'greathelm', weapon: 'warhammer' },
  { name: 'Marcus of Ravenna', title: 'Condottiere Duelist', motto: 'A flame blade dances past every parry.', styleNote: 'Long-reach flamberge with feinted angles.', crest: 'sun', tabard: 0x6e313e, trim: 0xead296, plume: 0xd46a7e, helm: 'sallet', weapon: 'flamberge' },
  { name: 'Sir Ulric', title: 'Justiciar of the Shire', motto: 'The law of iron knows no appeal.', styleNote: 'Punishing executioner broadsword cleaves.', crest: 'chalice', tabard: 0x2b292e, trim: 0xc99c4c, plume: 0x8c8791, helm: 'greathelm', weapon: 'executioner' },
  { name: 'Sister Clara', title: 'Sentinel of the Nave', motto: 'Hold the center line, and the storm passes.', styleNote: 'Disciplined halberd reach and crisp thrusts.', crest: 'chalice', tabard: 0x2d4e66, trim: 0xf0ddb0, plume: 0x7ca7c7, helm: 'pointed', weapon: 'halberd' },
  { name: 'Torvald Ironhand', title: 'Champion of the Fjord', motto: 'Two edges, one verdict.', styleNote: 'Crushing double greataxe sweeps.', crest: 'crescent', tabard: 0x5c3626, trim: 0xd9b05b, plume: 0xc96f44, helm: 'greathelm', weapon: 'greataxe' },
  { name: 'Lord Cassian', title: 'Viscount of the Marches', motto: 'Grace in the wrist, thunder in the step.', styleNote: 'Relentless sabre flurries and timed parries.', crest: 'sun', tabard: 0x4f355c, trim: 0xf2d994, plume: 0xb78cd1, helm: 'crowned', weapon: 'sabre' },
  { name: 'Dame Beatrix', title: 'Templar Standard-Bearer', motto: 'By dawn’s light, the lists are ours.', styleNote: 'High-stamina claymore pressure.', crest: 'sun', tabard: 0xd4cbb8, trim: 0x9e3226, plume: 0xa9382a, helm: 'greathelm', weapon: 'claymore' },
  { name: 'Sir Reynard', title: 'The Fox of Mirewood', motto: 'Look high, and feel steel from the flank.', styleNote: 'High feint rate with curved falchion.', crest: 'crescent', tabard: 0x6b4728, trim: 0xe2bc6b, plume: 0xd18c47, helm: 'pointed', weapon: 'falchion' },
  { name: 'Commander Godfrey', title: 'Marshal of the Abbey Guard', motto: 'No wall stands forever against the hammer.', styleNote: 'Measured parries and warhammer ripostes.', crest: 'tower', tabard: 0x2b453c, trim: 0xe6cf95, plume: 0x6ea390, helm: 'sallet', weapon: 'warhammer' },
  { name: 'Valeria of Milan', title: 'Grand Fencer of the Lists', motto: 'Every opening is an invitation.', styleNote: 'Lightning estoc thrusts and tight defense.', crest: 'willow', tabard: 0x22384f, trim: 0xf0d284, plume: 0x628ec2, helm: 'sallet', weapon: 'estoc' },
  { name: 'Sir Dietrich', title: 'Palatine Zweihander', motto: 'Walk through the fire of the flame-blade.', styleNote: 'Wide flamberge arcs and heavy cleaves.', crest: 'tower', tabard: 0x59262c, trim: 0xf4dc9c, plume: 0xd45b68, helm: 'pointed', weapon: 'flamberge' },
  { name: 'High Inquisitor Vane', title: 'Keeper of the Belltower', motto: 'Only the unbroken survive the final bell.', styleNote: 'Masterful halberd reach and punishing feints.', crest: 'chalice', tabard: 0x242026, trim: 0xf0c96e, plume: 0xf0c96e, helm: 'crowned', weapon: 'halberd' },
  { name: 'Sovereign Aurelius', title: 'Undefeated Lord of the 25 Lists', motto: 'Twenty-four challengers have knelt; step into the sun.', styleNote: 'Grand Final Champion wielding the Sovereign Greataxe.', crest: 'sun', tabard: 0x7c201b, trim: 0xf9e5a8, plume: 0xfaf0d4, helm: 'crowned', weapon: 'greataxe' },
];

export const TOURNAMENT_RIVALS: RivalConfig[] = [
  ...BASE_TOURNAMENT_RIVALS,
  ...EXTRA_TOURNAMENT_SEEDS.map((seed, i): RivalConfig => {
    const idx = BASE_TOURNAMENT_RIVALS.length + i; // 5..24
    const t = idx / 24; // 0..1
    return {
      id: `tourney_${idx + 1}`,
      index: idx,
      name: seed.name,
      title: seed.title,
      motto: seed.motto,
      styleNote: seed.styleNote,
      crest: seed.crest,
      tabardColor: seed.tabard,
      trimColor: seed.trim,
      steelTint: idx >= 20 ? 0xe8edf4 : 0xcbd3dc,
      plumeColor: seed.plume,
      helmStyle: seed.helm,
      weaponStyle: seed.weapon,
      weaponScale: 1.0 + t * 0.16,
      purseReward: Math.round(55 + t * 245),
      maxHp: Math.round(105 + t * 135),
      maxStamina: Math.round(105 + t * 75),
      staminaRegen: Math.round(18 + t * 12),
      moveSpeed: Number((3.2 + t * 0.85).toFixed(2)),
      damageMult: Number((0.95 + t * 0.45).toFixed(2)),
      windupLight: Number((0.5 - t * 0.12).toFixed(2)),
      windupHeavy: Number((0.76 - t * 0.15).toFixed(2)),
      guardSwitchSpeed: Number((5.8 + t * 4.2).toFixed(1)),
      parrySkill: Number((0.18 + t * 0.34).toFixed(2)),
      feintChance: Number((0.12 + t * 0.28).toFixed(2)),
      heavyChance: Number((0.2 + t * 0.2).toFixed(2)),
      aggression: Number((0.52 + t * 0.3).toFixed(2)),
    };
  }),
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
const SETTINGS_KEY = 'cloister_of_steel_settings_v1';

export const DEFAULT_KEY_BINDINGS = {
  moveForward: 'KeyW',
  moveBackward: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  stanceLeft: 'KeyQ',
  stanceTop: 'KeyR',
  stanceRight: 'KeyE',
  thrust: 'Space',
  heavy: 'KeyF',
  dodge: 'KeyH',
  block: 'KeyK',
};

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  mouseSensitivity: 1.0,
  invertGuardY: false,
  cameraFov: 52,
  shadowsEnabled: true,
  keyBindings: { ...DEFAULT_KEY_BINDINGS },
};

export function loadGameSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_GAME_SETTINGS, keyBindings: { ...DEFAULT_KEY_BINDINGS } };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      mouseSensitivity:
        typeof parsed.mouseSensitivity === 'number' && Number.isFinite(parsed.mouseSensitivity)
          ? Math.max(0.3, Math.min(2.5, parsed.mouseSensitivity))
          : DEFAULT_GAME_SETTINGS.mouseSensitivity,
      invertGuardY:
        typeof parsed.invertGuardY === 'boolean' ? parsed.invertGuardY : DEFAULT_GAME_SETTINGS.invertGuardY,
      cameraFov:
        typeof parsed.cameraFov === 'number' && Number.isFinite(parsed.cameraFov)
          ? Math.max(42, Math.min(72, Math.round(parsed.cameraFov)))
          : DEFAULT_GAME_SETTINGS.cameraFov,
      shadowsEnabled:
        typeof parsed.shadowsEnabled === 'boolean' ? parsed.shadowsEnabled : DEFAULT_GAME_SETTINGS.shadowsEnabled,
      keyBindings: {
        ...DEFAULT_KEY_BINDINGS,
        ...(parsed.keyBindings && typeof parsed.keyBindings === 'object' ? parsed.keyBindings : {}),
      },
    };
  } catch {
    return { ...DEFAULT_GAME_SETTINGS, keyBindings: { ...DEFAULT_KEY_BINDINGS } };
  }
}

export function saveGameSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getBracketRoundLabel(round: number): string {
  switch (round) {
    case 1:
      return 'Round of 25';
    case 2:
      return 'Round of 16';
    case 3:
      return 'Quarterfinals';
    case 4:
      return 'Semifinals';
    case 5:
    default:
      return 'Grand Final';
  }
}

export function createInitialBracket(): TournamentBracketState {
  return {
    round: 1,
    aliveIndices: TOURNAMENT_RIVALS.map((_, i) => i), // 25 entrants (0..24)
    currentOpponentIndex: 0,
    eliminated: false,
    champion: false,
  };
}

export function advanceBracketOnWin(bracket: TournamentBracketState): TournamentBracketState {
  if (bracket.round >= 5) {
    return {
      ...bracket,
      aliveIndices: [bracket.currentOpponentIndex],
      eliminated: false,
      champion: true,
    };
  }
  const nextRound = bracket.round + 1;
  // Target surviving AI count for next round: R2=15, R3=7, R4=3, R5=1 (plus the player = 16, 8, 4, 2)
  const targetAiSurvivors = nextRound === 2 ? 15 : nextRound === 3 ? 7 : nextRound === 4 ? 3 : 1;
  const remainingPool = bracket.aliveIndices.filter((idx) => idx !== bracket.currentOpponentIndex);
  // Keep Sovereign Aurelius (24) alive until the Grand Final, and trim lower-seeded entrants
  const sortedBySeed = [...remainingPool].sort((a, b) => b - a);
  const nextAlive = sortedBySeed.slice(0, targetAiSurvivors).sort((a, b) => a - b);
  // Pick the next opponent from the middle-to-upper band of survivors (final round is always the top survivor)
  const nextOpponentIndex =
    nextRound === 5
      ? nextAlive[nextAlive.length - 1] ?? 24
      : nextAlive[Math.min(nextAlive.length - 1, Math.floor(nextAlive.length * 0.35))] ?? nextAlive[0] ?? 24;

  return {
    round: nextRound,
    aliveIndices: nextAlive,
    currentOpponentIndex: nextOpponentIndex,
    eliminated: false,
    champion: false,
  };
}

export function eliminateBracketOnLoss(bracket: TournamentBracketState): TournamentBracketState {
  return {
    ...bracket,
    eliminated: true,
    champion: false,
  };
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FREE_FIRST_NAMES = [
  'Alden', 'Bram', 'Cedric', 'Corvus', 'Dorian', 'Edric', 'Fulk', 'Gawain',
  'Hector', 'Ivor', 'Julian', 'Lancel', 'Merek', 'Orson', 'Percival', 'Rowan',
  'Soren', 'Tristan', 'Ulric', 'Wymond', 'Astrid', 'Beatrix', 'Clara', 'Elayne',
  'Freya', 'Giselle', 'Helena', 'Isolde', 'Linnea', 'Margaux', 'Sabine', 'Valeria',
];

const FREE_EPITHETS = [
  'of the Blackthorn', 'the Ironclad', 'of Redbrook', 'the Swift', 'of Mirewood',
  'the Steadfast', 'of Ravenhall', 'the Lionhearted', 'of Whitecliff', 'the Bold',
  'of Oakhaven', 'the Silent', 'of Stonebridge', 'the Unbroken', 'of Dawnwatch', 'the Keen',
];

const FREE_MOTTOS = [
  'One clean edge settles what a hundred words cannot.',
  'Step into the ring with honor, or yield the flagstones.',
  'Steel remembers every hesitation.',
  'No herald speaks louder than a well-timed parry.',
  'Raise your guard—the cloister bells wait for no one.',
  'Fortune favors the knight who controls the center line.',
];

const FREE_COLORS = [
  { tabard: 0x4f6d4a, trim: 0xd4a24c, plume: 0xe6dcc8 },
  { tabard: 0x355c6e, trim: 0xd9c79e, plume: 0x7ba4bf },
  { tabard: 0x6e4332, trim: 0xc99c4c, plume: 0xba6549 },
  { tabard: 0x4b4166, trim: 0xe6c478, plume: 0xa48fc7 },
  { tabard: 0x7c201b, trim: 0xf4e3b8, plume: 0xd46a7e },
  { tabard: 0x2b453c, trim: 0xe6cf95, plume: 0x6ea390 },
  { tabard: 0x5c3626, trim: 0xd9b05b, plume: 0xc96f44 },
  { tabard: 0x242026, trim: 0xf0c96e, plume: 0xf0c96e },
];

const FREE_WEAPONS: WeaponStyle[] = [
  'arming', 'bastard', 'estoc', 'claymore', 'gilded',
  'falchion', 'battleaxe', 'morningstar', 'sabre', 'beardedaxe',
  'warhammer', 'flamberge', 'executioner', 'halberd', 'greataxe',
];

const FREE_HELMS: HelmStyle[] = ['open', 'sallet', 'greathelm', 'pointed', 'crowned'];
const FREE_CRESTS: CrestShape[] = ['sun', 'willow', 'tower', 'crescent', 'chalice'];

export function generateFreeChallenger(seed: number, freeDuelWins: number): RivalConfig {
  const rng = mulberry32(seed + 1013);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];

  const first = pick(FREE_FIRST_NAMES);
  const epithet = pick(FREE_EPITHETS);
  const colors = pick(FREE_COLORS);
  const weapon = pick(FREE_WEAPONS);
  const helm = pick(FREE_HELMS);
  const crest = pick(FREE_CRESTS);

  // Scale smoothly with win streak, plus slight per-challenger variance
  const tierFactor = Math.min(1, (freeDuelWins * 0.06) + rng() * 0.25);
  const rankLabel =
    tierFactor < 0.2 ? 'Initiate' :
    tierFactor < 0.4 ? 'Adept' :
    tierFactor < 0.65 ? 'Veteran' :
    tierFactor < 0.85 ? 'Master' : 'Grandmaster';

  const purse = Math.round(45 + tierFactor * 165);
  return {
    id: `free_proc_${seed}`,
    index: seed,
    name: `${first} ${epithet}`,
    title: `Free Challenger #${freeDuelWins + 1} · ${rankLabel}`,
    motto: pick(FREE_MOTTOS),
    styleNote: `Wields a ${weapon} with ${rankLabel.toLowerCase()} footwork. Pays ${purse} Florins.`,
    crest,
    tabardColor: colors.tabard,
    trimColor: colors.trim,
    steelTint: tierFactor > 0.7 ? 0xe0e6ed : 0xc8d0d8,
    plumeColor: colors.plume,
    helmStyle: helm,
    weaponStyle: weapon,
    weaponScale: Number((0.98 + tierFactor * 0.16).toFixed(2)),
    purseReward: purse,
    maxHp: Math.round(92 + tierFactor * 115),
    maxStamina: Math.round(95 + tierFactor * 65),
    staminaRegen: Math.round(16 + tierFactor * 11),
    moveSpeed: Number((3.15 + tierFactor * 0.78).toFixed(2)),
    damageMult: Number((0.88 + tierFactor * 0.42).toFixed(2)),
    windupLight: Number((0.54 - tierFactor * 0.14).toFixed(2)),
    windupHeavy: Number((0.80 - tierFactor * 0.17).toFixed(2)),
    guardSwitchSpeed: Number((4.8 + tierFactor * 4.5).toFixed(1)),
    parrySkill: Number((0.10 + tierFactor * 0.34).toFixed(2)),
    feintChance: Number((0.05 + tierFactor * 0.28).toFixed(2)),
    heavyChance: Number((0.18 + tierFactor * 0.18).toFixed(2)),
    aggression: Number((0.48 + tierFactor * 0.28).toFixed(2)),
  };
}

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
    bracket: createInitialBracket(),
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
    if (parsed.bracket && typeof parsed.bracket === 'object') {
      const b = parsed.bracket;
      if (
        typeof b.round === 'number' &&
        Array.isArray(b.aliveIndices) &&
        typeof b.currentOpponentIndex === 'number'
      ) {
        base.bracket = {
          round: Math.max(1, Math.min(5, b.round)),
          aliveIndices: b.aliveIndices.filter((n) => typeof n === 'number' && n >= 0 && n < TOURNAMENT_RIVALS.length),
          currentOpponentIndex: Math.max(0, Math.min(TOURNAMENT_RIVALS.length - 1, b.currentOpponentIndex)),
          eliminated: Boolean(b.eliminated),
          champion: Boolean(b.champion),
        };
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
