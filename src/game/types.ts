export type Stance = 'top' | 'left' | 'right';

export type CombatPhase =
  | 'idle'
  | 'windup'
  | 'strike'
  | 'recovery'
  | 'block'
  | 'parrySuccess'
  | 'staggered'
  | 'dodge'
  | 'salute';

export type AttackKind = 'slash' | 'heavy' | 'thrust';

export type GameScreen = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type DuelMode = 'tournament' | 'free';

export type CrestShape = 'sun' | 'willow' | 'tower' | 'crescent' | 'chalice';

export type HelmStyle = 'open' | 'pointed' | 'greathelm' | 'sallet' | 'crowned';

export type WeaponStyle =
  | 'arming'
  | 'bastard'
  | 'estoc'
  | 'claymore'
  | 'gilded'
  | 'falchion'
  | 'battleaxe'
  | 'morningstar'
  | 'sabre'
  | 'beardedaxe'
  | 'warhammer'
  | 'flamberge'
  | 'executioner'
  | 'halberd'
  | 'greataxe';

export interface KeyBindings {
  moveForward: string;
  moveBackward: string;
  moveLeft: string;
  moveRight: string;
  stanceLeft: string;
  stanceTop: string;
  stanceRight: string;
  thrust: string;
  heavy: string;
  dodge: string;
  block: string;
}

export interface GameSettings {
  mouseSensitivity: number;
  invertGuardY: boolean;
  cameraFov: number;
  shadowsEnabled: boolean;
  keyBindings: KeyBindings;
}

export interface WeaponItem {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  cost: number;
  weaponStyle: WeaponStyle;
  weaponScale: number;
  bladeColor: number;
  guardColor: number;
  damageMult: number;
  thrustMult: number;
  reachBonus: number;
  speedMult: number;
  staminaCostMult: number;
  parryBonus: number;
  guardBreakMult: number;
}

export interface ArmorItem {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  cost: number;
  helmStyle: HelmStyle;
  tabardColor: number;
  trimColor: number;
  steelTint: number;
  plumeColor: number;
  maxHpBonus: number;
  maxStaminaBonus: number;
  staminaRegenBonus: number;
  blockStaminaMult: number;
}

export interface RivalConfig {
  id: string;
  index: number;
  name: string;
  title: string;
  motto: string;
  styleNote: string;
  crest: CrestShape;
  tabardColor: number;
  trimColor: number;
  steelTint: number;
  plumeColor: number;
  helmStyle: HelmStyle;
  weaponStyle?: WeaponStyle;
  weaponScale: number;
  purseReward: number;
  maxHp: number;
  maxStamina: number;
  staminaRegen: number;
  moveSpeed: number;
  damageMult: number;
  windupLight: number;
  windupHeavy: number;
  guardSwitchSpeed: number;
  parrySkill: number; // 0..1 chance to time a parry if guarding in matching stance
  feintChance: number; // 0..1 chance to switch stance mid-windup
  heavyChance: number;
  aggression: number;
}

export interface FighterSnapshot {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  stance: Stance;
  phase: CombatPhase;
  attackKind: AttackKind;
  isBlocking: boolean;
  isExhausted: boolean;
  riposteReady: boolean;
  telegraphStance: Stance | null;
  telegraphProgress: number; // 0..1
  telegraphHeavy: boolean;
}

export interface BoutBannerEvent {
  id: number;
  label: string;
  tone: 'parry' | 'guardBreak' | 'riposte' | 'exhausted' | 'clash';
}

export interface BoutRewardSummary {
  totalFlorins: number;
  basePurse: number;
  parryBonus: number;
  firstClearBonus: number;
}

export interface HudSnapshot {
  screen: GameScreen;
  duelMode: DuelMode;
  rivalIndex: number;
  player: FighterSnapshot;
  rival: FighterSnapshot;
  elapsedSec: number;
  parriesLanded: number;
  blocksLanded: number;
  hitsLanded: number;
  banner: BoutBannerEvent | null;
  webglUnavailable: boolean;
  pointerLocked: boolean;
}

export interface RivalRecord {
  defeated: boolean;
  bestTimeSec: number | null;
  bestParries: number;
}

export interface TournamentBracketState {
  round: number; // 1..5 (Round of 25 -> Round of 16 -> Quarterfinals -> Semifinals -> Grand Final)
  aliveIndices: number[]; // indices into TOURNAMENT_RIVALS still in bracket (-1 = player)
  currentOpponentIndex: number;
  eliminated: boolean;
  champion: boolean;
}

export interface TournamentSave {
  unlockedIndex: number; // 0..24
  florins: number;
  unlockedWeapons: string[];
  unlockedArmors: string[];
  equippedWeaponId: string;
  equippedArmorId: string;
  freeDuelWins: number;
  records: Record<string, RivalRecord>;
  bracket?: TournamentBracketState;
}
