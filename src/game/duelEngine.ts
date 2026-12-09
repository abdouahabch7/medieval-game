import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DuelAudioEngine } from './audio';
import { ARMORS, WEAPONS } from './gear';
import { createKnightRig, type KnightRig } from './knightRig';
import { createParticleSystem, type ParticleSystem } from './particles';
import { DEFAULT_GAME_SETTINGS, FREE_DUEL_CHALLENGERS, TOURNAMENT_RIVALS } from './rivals';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import type {
  ArmorItem,
  AttackKind,
  BoutBannerEvent,
  CombatPhase,
  DuelMode,
  FighterSnapshot,
  GameScreen,
  GameSettings,
  HudSnapshot,
  RivalConfig,
  Stance,
  WeaponItem,
} from './types';
import { createCloisterWorld, type CloisterWorld } from './world';

interface InternalFighter {
  isPlayer: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  stance: Stance;
  phase: CombatPhase;
  phaseTimer: number;
  phaseDuration: number;
  attackKind: AttackKind;
  strikeHitEvaluated: boolean;
  feintEvaluated: boolean;
  isBlocking: boolean;
  blockPressedAt: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  staminaRegen: number;
  isExhausted: boolean;
  exhaustedFlash: number;
  riposteTimer: number;
  hitFlash: number;
  moveSpeedNorm: number;
  strafeSign: number;
  dodgeDir: THREE.Vector3;
  rig: KnightRig;
}

interface AiBrain {
  decisionTimer: number;
  strafeDir: number;
  strafeTimer: number;
  desiredStance: Stance;
  stanceAdaptTimer: number;
  wantBlockTimer: number;
  retreatTimer: number;
}

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _camCurrentLook = new THREE.Vector3();
const _sparkPos = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class DuelEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onMatchFinish: (
    won: boolean,
    mode: DuelMode,
    rival: RivalConfig,
    elapsedSec: number,
    parries: number,
  ) => void;

  private isSoftwareGl = false;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private envMap: THREE.Texture | null = null;
  private textures: ProceduralTextureSet | null = null;
  private world: CloisterWorld | null = null;
  private particles: ParticleSystem | null = null;
  public readonly audio = new DuelAudioEngine();

  private player!: InternalFighter;
  private rival!: InternalFighter;
  private duelMode: DuelMode = 'tournament';
  private currentRivalIndex = 0;
  private rivalConfig: RivalConfig = TOURNAMENT_RIVALS[0];
  private customRivalConfig: RivalConfig | null = null;
  private settings: GameSettings = {
    ...DEFAULT_GAME_SETTINGS,
    keyBindings: { ...DEFAULT_GAME_SETTINGS.keyBindings },
  };
  private equippedWeapon: WeaponItem = WEAPONS[0];
  private equippedArmor: ArmorItem = ARMORS[0];
  private ai: AiBrain = {
    decisionTimer: 0.4,
    strafeDir: 1,
    strafeTimer: 1.5,
    desiredStance: 'top',
    stanceAdaptTimer: 0.25,
    wantBlockTimer: 0,
    retreatTimer: 0,
  };

  private screen: GameScreen = 'title';
  private webglUnavailable = false;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private boutElapsed = 0;
  private hitstopTimer = 0;
  private cameraShake = 0;
  private hudSyncTimer = 0;

  private parriesLanded = 0;
  private blocksLanded = 0;
  private hitsLanded = 0;
  private bannerId = 0;
  private activeBanner: BoutBannerEvent | null = null;
  private bannerTimer = 0;

  // Input state: separate held vs edge-triggered buffered actions
  private heldKeys = new Set<string>();
  private rmbHeld = false;
  private pointerLocked = false;
  private lastMouseClientX: number | null = null;
  private lastMouseClientY: number | null = null;
  private mouseAccumX = 0;
  private mouseAccumY = 0;
  private attackBufferTimer = 0;
  private attackBufferKind: AttackKind = 'slash';
  private dodgeBufferTimer = 0;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onMatchFinish: (
      won: boolean,
      mode: DuelMode,
      rival: RivalConfig,
      elapsedSec: number,
      parries: number,
    ) => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onMatchFinish = onMatchFinish;

    this.initScene();
    this.bindEvents();
    this.emitHud();
    this.startLoop();
  }

  private initScene(): void {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.isSoftwareGl = detectSoftwareGl();

    try {
      const renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = !this.isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';

      this.container.appendChild(renderer.domElement);
      this.renderer = renderer;

      renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

      const scene = new THREE.Scene();
      this.scene = scene;

      const camera = new THREE.PerspectiveCamera(this.settings.cameraFov, width / height, 0.1, 140);
      camera.position.set(0, 3.2, 8.5);
      this.camera = camera;

      // Mandatory Studio Environment Reflections (RoomEnvironment)
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      this.envMap = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = this.envMap;
      pmremGenerator.dispose();

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      this.textures = createProceduralTextures(maxAniso);
      this.world = createCloisterWorld(scene, this.textures, this.isSoftwareGl);
      this.particles = createParticleSystem(scene);

      this.spawnFighters(this.currentRivalIndex);

      if (!this.isSoftwareGl) {
        renderer.compile(scene, camera);
      }
    } catch {
      this.webglUnavailable = true;
    }
  }

  private getActiveRoster(): RivalConfig[] {
    return this.duelMode === 'free' ? FREE_DUEL_CHALLENGERS : TOURNAMENT_RIVALS;
  }

  private spawnFighters(rivalIndex: number, overrideRival?: RivalConfig): void {
    if (!this.scene || !this.textures) return;
    if (this.player) this.player.rig.dispose();
    if (this.rival) this.rival.rig.dispose();

    const roster = this.getActiveRoster();
    if (overrideRival) {
      this.customRivalConfig = overrideRival;
      this.currentRivalIndex = overrideRival.index;
      this.rivalConfig = overrideRival;
    } else if (this.duelMode === 'free' && this.customRivalConfig) {
      this.currentRivalIndex = this.customRivalConfig.index;
      this.rivalConfig = this.customRivalConfig;
    } else {
      this.customRivalConfig = null;
      this.currentRivalIndex = Math.max(0, Math.min(roster.length - 1, rivalIndex));
      this.rivalConfig = roster[this.currentRivalIndex] ?? roster[0];
    }

    const playerMaxHp = 100 + this.equippedArmor.maxHpBonus;
    const playerMaxStam = 100 + this.equippedArmor.maxStaminaBonus;
    const playerStamRegen = 22 + this.equippedArmor.staminaRegenBonus;

    const playerRig = createKnightRig(
      {
        tabardColor: this.equippedArmor.tabardColor,
        trimColor: this.equippedArmor.trimColor,
        steelTint: this.equippedArmor.steelTint,
        plumeColor: this.equippedArmor.plumeColor,
        helmStyle: this.equippedArmor.helmStyle,
        weaponStyle: this.equippedWeapon.weaponStyle,
        weaponScale: this.equippedWeapon.weaponScale,
        bladeColor: this.equippedWeapon.bladeColor,
        guardColor: this.equippedWeapon.guardColor,
      },
      this.textures,
    );
    this.scene.add(playerRig.root);

    const rivalRig = createKnightRig(
      {
        tabardColor: this.rivalConfig.tabardColor,
        trimColor: this.rivalConfig.trimColor,
        steelTint: this.rivalConfig.steelTint,
        plumeColor: this.rivalConfig.plumeColor,
        helmStyle: this.rivalConfig.helmStyle,
        weaponStyle: this.rivalConfig.weaponStyle ?? 'arming',
        weaponScale: this.rivalConfig.weaponScale,
      },
      this.textures,
    );
    this.scene.add(rivalRig.root);

    this.player = {
      isPlayer: true,
      pos: new THREE.Vector3(0, 0, 2.3),
      vel: new THREE.Vector3(),
      yaw: Math.PI,
      stance: 'top',
      phase: 'idle',
      phaseTimer: 0,
      phaseDuration: 0,
      attackKind: 'slash',
      strikeHitEvaluated: false,
      feintEvaluated: false,
      isBlocking: false,
      blockPressedAt: -10,
      hp: playerMaxHp,
      maxHp: playerMaxHp,
      stamina: playerMaxStam,
      maxStamina: playerMaxStam,
      staminaRegen: playerStamRegen,
      isExhausted: false,
      exhaustedFlash: 0,
      riposteTimer: 0,
      hitFlash: 0,
      moveSpeedNorm: 0,
      strafeSign: 0,
      dodgeDir: new THREE.Vector3(),
      rig: playerRig,
    };

    this.rival = {
      isPlayer: false,
      pos: new THREE.Vector3(0, 0, -2.3),
      vel: new THREE.Vector3(),
      yaw: 0,
      stance: 'top',
      phase: 'idle',
      phaseTimer: 0,
      phaseDuration: 0,
      attackKind: 'slash',
      strikeHitEvaluated: false,
      feintEvaluated: false,
      isBlocking: false,
      blockPressedAt: -10,
      hp: this.rivalConfig.maxHp,
      maxHp: this.rivalConfig.maxHp,
      stamina: this.rivalConfig.maxStamina,
      maxStamina: this.rivalConfig.maxStamina,
      staminaRegen: this.rivalConfig.staminaRegen,
      isExhausted: false,
      exhaustedFlash: 0,
      riposteTimer: 0,
      hitFlash: 0,
      moveSpeedNorm: 0,
      strafeSign: 0,
      dodgeDir: new THREE.Vector3(),
      rig: rivalRig,
    };

    this.syncFighterTransforms();
  }

  public setSettings(next: GameSettings): void {
    this.settings = {
      ...next,
      keyBindings: { ...next.keyBindings },
    };
    if (this.camera) {
      this.camera.fov = this.settings.cameraFov;
      this.camera.updateProjectionMatrix();
    }
    if (this.renderer && !this.isSoftwareGl) {
      this.renderer.shadowMap.enabled = this.settings.shadowsEnabled;
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  public setLoadout(weapon: WeaponItem, armor: ArmorItem): void {
    this.equippedWeapon = weapon;
    this.equippedArmor = armor;
    if (this.screen === 'title' || this.screen === 'victory' || this.screen === 'defeat') {
      this.spawnFighters(this.currentRivalIndex, this.customRivalConfig ?? undefined);
      this.emitHud();
    }
  }

  public selectMatch(mode: DuelMode, index: number): void {
    this.duelMode = mode;
    this.customRivalConfig = null;
    const roster = this.getActiveRoster();
    const clamped = Math.max(0, Math.min(roster.length - 1, index));
    this.spawnFighters(clamped);
    this.emitHud();
  }

  public selectRivalConfig(mode: DuelMode, rival: RivalConfig): void {
    this.duelMode = mode;
    this.spawnFighters(rival.index, rival);
    this.emitHud();
  }

  public selectRival(index: number): void {
    this.selectMatch(this.duelMode, index);
  }

  public startDuelWithRival(mode: DuelMode, rival: RivalConfig): void {
    this.duelMode = mode;
    this.customRivalConfig = rival;
    this.startDuel(mode, rival.index);
  }

  public startDuel(mode?: DuelMode, rivalIndex?: number): void {
    this.audio.unlock();
    if (mode) this.duelMode = mode;
    if (this.duelMode === 'tournament') {
      this.customRivalConfig = null;
    }
    const targetIdx = typeof rivalIndex === 'number' ? rivalIndex : this.currentRivalIndex;
    this.spawnFighters(targetIdx, this.customRivalConfig ?? undefined);

    this.boutElapsed = 0;
    this.parriesLanded = 0;
    this.blocksLanded = 0;
    this.hitsLanded = 0;
    this.activeBanner = null;
    this.bannerTimer = 0;
    this.hitstopTimer = 0;
    this.cameraShake = 0;
    this.attackBufferTimer = 0;
    this.dodgeBufferTimer = 0;

    this.ai = {
      decisionTimer: 0.65,
      strafeDir: 1,
      strafeTimer: 1.6,
      desiredStance: 'top',
      stanceAdaptTimer: 0.3,
      wantBlockTimer: 0,
      retreatTimer: 0,
    };

    // Brief salute at start of duel
    this.player.phase = 'salute';
    this.player.phaseTimer = 0;
    this.player.phaseDuration = 0.75;
    this.rival.phase = 'salute';
    this.rival.phaseTimer = 0;
    this.rival.phaseDuration = 0.75;

    this.screen = 'playing';
    this.audio.playSalute();
    this.requestPointerLock();
    this.emitHud();
  }

  public returnToTitle(): void {
    this.screen = 'title';
    this.exitPointerLock();
    this.spawnFighters(this.currentRivalIndex);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.screen === 'playing') {
      this.setPaused(true);
    } else if (this.screen === 'paused') {
      this.setPaused(false);
    }
  }

  public setPaused(paused: boolean): void {
    if (paused && this.screen === 'playing') {
      this.screen = 'paused';
      this.clearInputs();
      this.exitPointerLock();
      this.emitHud();
    } else if (!paused && this.screen === 'paused') {
      this.screen = 'playing';
      this.clock.getDelta();
      this.requestPointerLock();
      this.emitHud();
    }
  }

  public requestPointerLock(): void {
    const dom = this.renderer?.domElement;
    if (!dom || typeof dom.requestPointerLock !== 'function') return;
    if (document.pointerLockElement === dom) return;
    try {
      const maybePromise = dom.requestPointerLock() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {
          // Ignore sandbox / user-gesture rejection cleanly; fallback mouse tracking remains active
        });
      }
    } catch {
      // Ignore environments where pointer lock is restricted
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
  }

  public setPlayerStance(stance: Stance): void {
    if (this.screen !== 'playing' || !this.player) return;
    if ((this.player.phase === 'idle' || this.player.phase === 'block') && this.player.stance !== stance) {
      this.player.stance = stance;
      this.audio.playStanceSwitch();
    }
  }

  private clearInputs(): void {
    this.heldKeys.clear();
    this.rmbHeld = false;
    this.lastMouseClientX = null;
    this.lastMouseClientY = null;
    this.mouseAccumX = 0;
    this.mouseAccumY = 0;
    this.attackBufferTimer = 0;
    this.dodgeBufferTimer = 0;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('pointerlockerror', this.handlePointerLockError);

    const dom = this.renderer?.domElement;
    if (dom) {
      dom.addEventListener('mousedown', this.handleMouseDown);
      window.addEventListener('mouseup', this.handleMouseUp);
      dom.addEventListener('mousemove', this.handleMouseMove);
      dom.addEventListener('contextmenu', this.handleContextMenu);
    }
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('mouseup', this.handleMouseUp);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('pointerlockerror', this.handlePointerLockError);

    const dom = this.renderer?.domElement;
    if (dom) {
      dom.removeEventListener('mousedown', this.handleMouseDown);
      dom.removeEventListener('mousemove', this.handleMouseMove);
      dom.removeEventListener('contextmenu', this.handleContextMenu);
      dom.removeEventListener('webglcontextlost', this.handleContextLost);
      dom.removeEventListener('webglcontextrestored', this.handleContextRestored);
    }
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleContextRestored = (): void => {
    if (this.renderer && this.scene && this.camera) {
      this.renderer.compile(this.scene, this.camera);
    }
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleBlur = (): void => {
    this.clearInputs();
  };

  private handlePointerLockChange = (): void => {
    const dom = this.renderer?.domElement;
    const nowLocked = Boolean(dom && document.pointerLockElement === dom);
    const wasLocked = this.pointerLocked;
    this.pointerLocked = nowLocked;
    this.lastMouseClientX = null;
    this.lastMouseClientY = null;

    if (wasLocked && !nowLocked && this.screen === 'playing') {
      this.setPaused(true);
    } else {
      this.emitHud();
    }
  };

  private handlePointerLockError = (): void => {
    this.pointerLocked = false;
    this.emitHud();
  };

  private handleResize = (): void => {
    if (!this.renderer || !this.camera) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Escape') {
      if (this.screen === 'playing' || this.screen === 'paused') {
        e.preventDefault();
        this.togglePause();
      }
      return;
    }

    if (this.screen !== 'playing') return;
    this.audio.unlock();

    this.heldKeys.add(e.code);

    if (!e.repeat) {
      const kb = this.settings.keyBindings;
      if (e.code === kb.stanceLeft || e.code === 'Digit1') {
        this.setPlayerStance('left');
      } else if (e.code === kb.stanceTop || e.code === 'Digit2') {
        this.setPlayerStance('top');
      } else if (e.code === kb.stanceRight || e.code === 'Digit3') {
        this.setPlayerStance('right');
      } else if (e.code === kb.dodge) {
        e.preventDefault();
        this.dodgeBufferTimer = 0.16;
      } else if (e.code === kb.thrust) {
        this.attackBufferTimer = 0.16;
        this.attackBufferKind = 'thrust';
      } else if (e.code === 'KeyJ') {
        this.attackBufferTimer = 0.16;
        this.attackBufferKind = this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight') ? 'heavy' : 'slash';
      } else if (e.code === kb.heavy) {
        this.attackBufferTimer = 0.16;
        this.attackBufferKind = 'heavy';
      } else if (e.code === kb.block) {
        if (!this.heldKeys.has(kb.block)) {
          this.audio.playRaiseGuard();
        }
        this.player.blockPressedAt = this.elapsed;
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (this.screen !== 'playing') return;
    this.audio.unlock();
    if (!this.pointerLocked) {
      this.requestPointerLock();
    }
    if (e.button === 0) {
      const heavy = this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight') || e.shiftKey;
      this.attackBufferTimer = 0.16;
      this.attackBufferKind = heavy ? 'heavy' : 'slash';
    } else if (e.button === 1) {
      e.preventDefault();
      this.attackBufferTimer = 0.16;
      this.attackBufferKind = 'thrust';
    } else if (e.button === 2) {
      if (!this.rmbHeld) {
        this.player.blockPressedAt = this.elapsed;
        this.audio.playRaiseGuard();
      }
      this.rmbHeld = true;
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 2) {
      this.rmbHeld = false;
    }
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (this.screen !== 'playing') return;
    if (this.player.phase !== 'idle' && this.player.phase !== 'block') return;

    let dx = e.movementX;
    let dy = e.movementY;
    if (!this.pointerLocked && dx === 0 && dy === 0) {
      if (this.lastMouseClientX !== null && this.lastMouseClientY !== null) {
        dx = e.clientX - this.lastMouseClientX;
        dy = e.clientY - this.lastMouseClientY;
      }
      this.lastMouseClientX = e.clientX;
      this.lastMouseClientY = e.clientY;
    }

    const sens = this.settings.mouseSensitivity;
    const ySign = this.settings.invertGuardY ? -1 : 1;
    this.mouseAccumX += dx * sens;
    this.mouseAccumY += dy * sens * ySign;
    const mag = Math.hypot(this.mouseAccumX, this.mouseAccumY);
    if (mag >= 16) {
      const nextStance: Stance =
        this.mouseAccumY < -Math.abs(this.mouseAccumX) * 0.55
          ? 'top'
          : this.mouseAccumX < 0
            ? 'left'
            : 'right';
      if (this.player.stance !== nextStance) {
        this.player.stance = nextStance;
        this.audio.playStanceSwitch();
      }
      this.mouseAccumX *= 0.12;
      this.mouseAccumY *= 0.12;
    }
  };

  private startLoop(): void {
    this.clock.getDelta();
    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);

      this.step(dt);

      if (this.renderer && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
        if (this.isSoftwareGl) {
          this.afterDraw(tick);
        } else {
          this.frameId = requestAnimationFrame(tick);
        }
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    if (!this.renderer || this.disposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private step(dt: number): void {
    this.elapsed += dt;
    this.world?.update(this.elapsed);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.activeBanner = null;
      }
    }

    if (this.screen === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        this.particles?.update(dt * 0.2);
        this.updateCamera(dt);
        return;
      }

      this.boutElapsed += dt;
      this.mouseAccumX *= Math.max(0, 1 - 6 * dt);
      this.mouseAccumY *= Math.max(0, 1 - 6 * dt);

      if (this.attackBufferTimer > 0) this.attackBufferTimer -= dt;
      if (this.dodgeBufferTimer > 0) this.dodgeBufferTimer -= dt;

      this.updatePlayerCombat(dt);
      this.updateAiCombat(dt);
      this.resolveKnightSeparation();
      this.checkStrikeCollisions();
      this.syncFighterTransforms();
      this.particles?.update(dt);
      this.updateFighterPoses(dt);
      this.updateCamera(dt);

      this.hudSyncTimer += dt;
      if (this.hudSyncTimer >= 0.032) {
        this.hudSyncTimer = 0;
        this.emitHud();
      }
    } else if (this.screen === 'title') {
      // Gentle living courtyard preview
      this.player.stance = 'top';
      this.rival.stance = 'right';
      this.updateFighterPoses(dt);
      this.particles?.update(dt);
      this.updateCamera(dt);
    } else if (this.screen === 'victory' || this.screen === 'defeat') {
      this.particles?.update(dt);
      this.updateFighterPoses(dt);
      this.updateCamera(dt);
    }
  }

  private pushBanner(label: string, tone: BoutBannerEvent['tone']): void {
    this.bannerId += 1;
    this.activeBanner = { id: this.bannerId, label, tone };
    this.bannerTimer = 1.05;
  }

  private updateFighterTimersAndStamina(f: InternalFighter, dt: number): void {
    f.hitFlash = Math.max(0, f.hitFlash - dt * 4.5);
    f.exhaustedFlash = Math.max(0, f.exhaustedFlash - dt * 2.5);
    if (f.riposteTimer > 0) f.riposteTimer = Math.max(0, f.riposteTimer - dt);

    const canRegen = f.phase === 'idle' || f.phase === 'block' || f.phase === 'recovery';
    if (canRegen) {
      const rate = f.isBlocking ? f.staminaRegen * 0.42 : f.staminaRegen;
      f.stamina = Math.min(f.maxStamina, f.stamina + rate * dt);
      if (f.isExhausted && f.stamina >= f.maxStamina * 0.3) {
        f.isExhausted = false;
      }
    }
  }

  private consumeStamina(f: InternalFighter, amount: number): boolean {
    if (f.isExhausted) return false;
    f.stamina -= amount;
    if (f.stamina <= 0) {
      f.stamina = 0;
      f.isExhausted = true;
      f.exhaustedFlash = 1;
      if (f.isPlayer) {
        this.audio.playExhausted();
        this.pushBanner('Winded — Lower Guard to Recover', 'exhausted');
      }
    }
    return true;
  }

  private startAttack(f: InternalFighter, kind: AttackKind, windupLight: number, windupHeavy: number): boolean {
    const baseCost = kind === 'heavy' ? 25 : kind === 'thrust' ? 16 : 13;
    const cost = f.isPlayer ? Math.round(baseCost * this.equippedWeapon.staminaCostMult) : baseCost;
    if (!this.consumeStamina(f, cost)) return false;

    const isRiposte = f.riposteTimer > 0 && kind !== 'heavy';
    const rawWindup = kind === 'heavy' ? windupHeavy : kind === 'thrust' ? windupLight * 0.92 : windupLight;
    const speedAdjusted = f.isPlayer ? rawWindup / this.equippedWeapon.speedMult : rawWindup;
    f.phase = 'windup';
    f.phaseTimer = 0;
    f.phaseDuration = isRiposte ? speedAdjusted * 0.72 : speedAdjusted;
    f.attackKind = kind;
    f.strikeHitEvaluated = false;
    f.feintEvaluated = false;
    f.isBlocking = false;
    return true;
  }

  private updatePlayerCombat(dt: number): void {
    const p = this.player;
    this.updateFighterTimersAndStamina(p, dt);

    // Face rival along XZ
    const dx = this.rival.pos.x - p.pos.x;
    const dz = this.rival.pos.z - p.pos.z;
    const targetYaw = Math.atan2(dx, dz);
    const yawDiff = Math.atan2(Math.sin(targetYaw - p.yaw), Math.cos(targetYaw - p.yaw));
    p.yaw += yawDiff * Math.min(1, 14 * dt);

    // Advance current phase
    p.phaseTimer += dt;
    if (p.phase === 'salute' && p.phaseTimer >= p.phaseDuration) {
      p.phase = 'idle';
    } else if (p.phase === 'windup' && p.phaseTimer >= p.phaseDuration) {
      p.phase = 'strike';
      p.phaseTimer = 0;
      p.phaseDuration = p.attackKind === 'heavy' ? 0.21 : 0.16;
      this.audio.playSwing(p.attackKind);
      // Forward attack lunge
      _vecA.set(Math.sin(p.yaw), 0, Math.cos(p.yaw));
      p.pos.addScaledVector(_vecA, p.attackKind === 'thrust' ? 0.36 : 0.22);
    } else if (p.phase === 'strike' && p.phaseTimer >= p.phaseDuration) {
      p.phase = 'recovery';
      p.phaseTimer = 0;
      p.phaseDuration = p.attackKind === 'heavy' ? 0.34 : 0.22;
      p.riposteTimer = 0;
    } else if (
      (p.phase === 'recovery' || p.phase === 'parrySuccess' || p.phase === 'staggered' || p.phase === 'dodge') &&
      p.phaseTimer >= p.phaseDuration
    ) {
      p.phase = 'idle';
    }

    const canAct = p.phase === 'idle' || p.phase === 'block';
    const wantBlock = (this.rmbHeld || this.heldKeys.has(this.settings.keyBindings.block)) && !p.isExhausted;

    // Buffered dodge
    if (this.dodgeBufferTimer > 0 && canAct) {
      if (this.consumeStamina(p, 18)) {
        this.dodgeBufferTimer = 0;
        p.phase = 'dodge';
        p.phaseTimer = 0;
        p.phaseDuration = 0.28;
        p.isBlocking = false;
        this.computeMoveDirection(p, _vecA);
        if (_vecA.lengthSq() < 0.01) {
          // Default dodge backward/right
          _vecA.set(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
        }
        p.dodgeDir.copy(_vecA).normalize();
        this.audio.playDodge();
        this.particles?.emitDust(p.pos, 7);
        return;
      }
      this.dodgeBufferTimer = 0;
    }

    // Buffered attack
    if (this.attackBufferTimer > 0 && canAct) {
      if (this.startAttack(p, this.attackBufferKind, 0.29, 0.52)) {
        this.attackBufferTimer = 0;
        return;
      }
      this.attackBufferTimer = 0;
    }

    // Blocking state
    if (canAct) {
      p.isBlocking = wantBlock;
      p.phase = wantBlock ? 'block' : 'idle';
    } else {
      p.isBlocking = false;
    }

    // Footwork
    if (p.phase === 'dodge') {
      p.pos.addScaledVector(p.dodgeDir, 7.6 * dt);
      p.moveSpeedNorm = 1;
    } else if (canAct) {
      this.computeMoveDirection(p, _vecA);
      const speedBase = p.isBlocking ? 2.25 : p.isExhausted ? 2.4 : 3.75;
      p.pos.addScaledVector(_vecA, speedBase * dt);
      p.moveSpeedNorm = _vecA.length();
      if (p.moveSpeedNorm > 0.25) {
        this.audio.playFootstep();
      }
    } else {
      p.moveSpeedNorm = 0;
    }
  }

  private computeMoveDirection(f: InternalFighter, out: THREE.Vector3): THREE.Vector3 {
    const kb = this.settings.keyBindings;
    const forwardInput =
      (this.heldKeys.has(kb.moveForward) || this.heldKeys.has('ArrowUp') ? 1 : 0) -
      (this.heldKeys.has(kb.moveBackward) || this.heldKeys.has('ArrowDown') ? 1 : 0);
    const strafeInput =
      (this.heldKeys.has(kb.moveRight) || this.heldKeys.has('ArrowRight') ? 1 : 0) -
      (this.heldKeys.has(kb.moveLeft) || this.heldKeys.has('ArrowLeft') ? 1 : 0);

    f.strafeSign = strafeInput;

    const fwdX = Math.sin(f.yaw);
    const fwdZ = Math.cos(f.yaw);
    const rightX = -fwdZ;
    const rightZ = fwdX;

    out.set(fwdX * forwardInput + rightX * strafeInput, 0, fwdZ * forwardInput + rightZ * strafeInput);
    if (out.lengthSq() > 1) out.normalize();
    return out;
  }

  private updateAiCombat(dt: number): void {
    const r = this.rival;
    const p = this.player;
    const cfg = this.rivalConfig;

    this.updateFighterTimersAndStamina(r, dt);

    const dx = p.pos.x - r.pos.x;
    const dz = p.pos.z - r.pos.z;
    const dist = Math.hypot(dx, dz);
    const targetYaw = Math.atan2(dx, dz);
    const yawDiff = Math.atan2(Math.sin(targetYaw - r.yaw), Math.cos(targetYaw - r.yaw));
    r.yaw += yawDiff * Math.min(1, 11 * dt);

    r.phaseTimer += dt;
    if (r.phase === 'salute' && r.phaseTimer >= r.phaseDuration) {
      r.phase = 'idle';
    } else if (r.phase === 'windup') {
      // Mid-windup feint for skilled knights
      if (!r.feintEvaluated && r.phaseTimer >= r.phaseDuration * 0.42) {
        r.feintEvaluated = true;
        if (Math.random() < cfg.feintChance && r.attackKind !== 'thrust') {
          const alts: Stance[] = (['top', 'left', 'right'] as Stance[]).filter((s) => s !== r.stance);
          r.stance = alts[Math.floor(Math.random() * alts.length)];
        }
      }
      if (r.phaseTimer >= r.phaseDuration) {
        r.phase = 'strike';
        r.phaseTimer = 0;
        r.phaseDuration = r.attackKind === 'heavy' ? 0.22 : 0.17;
        this.audio.playSwing(r.attackKind);
        _vecA.set(Math.sin(r.yaw), 0, Math.cos(r.yaw));
        r.pos.addScaledVector(_vecA, r.attackKind === 'thrust' ? 0.34 : 0.2);
      }
    } else if (r.phase === 'strike' && r.phaseTimer >= r.phaseDuration) {
      r.phase = 'recovery';
      r.phaseTimer = 0;
      r.phaseDuration = r.attackKind === 'heavy' ? 0.38 : 0.27;
      r.riposteTimer = 0;
    } else if (
      (r.phase === 'recovery' || r.phase === 'parrySuccess' || r.phase === 'staggered' || r.phase === 'dodge') &&
      r.phaseTimer >= r.phaseDuration
    ) {
      r.phase = 'idle';
    }

    const canAct = r.phase === 'idle' || r.phase === 'block';
    if (!canAct) {
      r.isBlocking = false;
      r.moveSpeedNorm = r.phase === 'dodge' ? 1 : 0;
      if (r.phase === 'dodge') {
        r.pos.addScaledVector(r.dodgeDir, 6.8 * dt);
      }
      return;
    }

    // AI Stance adaptation & reactive defense when player winds up
    this.ai.stanceAdaptTimer -= dt;
    if (p.phase === 'windup' || p.phase === 'strike') {
      if (this.ai.stanceAdaptTimer <= 0) {
        this.ai.desiredStance = p.stance;
        this.ai.stanceAdaptTimer = Math.max(0.08, 0.38 - cfg.guardSwitchSpeed * 0.032);
      }
      if (this.ai.wantBlockTimer <= 0 && !r.isExhausted && dist < 3.4) {
        // Decide whether to guard/parry
        this.ai.wantBlockTimer = 0.45;
        if (Math.random() < cfg.parrySkill) {
          r.blockPressedAt = this.elapsed;
        } else {
          r.blockPressedAt = this.elapsed - 0.35; // standard hold block
        }
      }
    } else if (this.ai.stanceAdaptTimer <= 0) {
      const stances: Stance[] = ['top', 'left', 'right'];
      this.ai.desiredStance = stances[Math.floor(Math.random() * stances.length)];
      this.ai.stanceAdaptTimer = 0.65 + Math.random() * 0.7;
    }

    if (r.stance !== this.ai.desiredStance) {
      r.stance = this.ai.desiredStance;
    }

    if (this.ai.wantBlockTimer > 0) {
      this.ai.wantBlockTimer -= dt;
      r.isBlocking = !r.isExhausted;
      r.phase = r.isBlocking ? 'block' : 'idle';
    } else {
      r.isBlocking = false;
      r.phase = 'idle';
    }

    // Stamina conservation retreat
    if (r.stamina < r.maxStamina * 0.25 || r.isExhausted) {
      this.ai.retreatTimer = Math.max(this.ai.retreatTimer, 0.8);
      r.isBlocking = false;
      r.phase = 'idle';
    }
    if (this.ai.retreatTimer > 0) {
      this.ai.retreatTimer -= dt;
    }

    // Offensive decisions
    this.ai.decisionTimer -= dt;
    if (this.ai.decisionTimer <= 0 && !r.isBlocking && this.ai.retreatTimer <= 0) {
      this.ai.decisionTimer = Math.max(0.32, 1.15 - cfg.aggression * 0.65 + Math.random() * 0.45);
      if (dist <= 2.65 && r.stamina >= 24) {
        const roll = Math.random();
        let kind: AttackKind = 'slash';
        if (roll < cfg.heavyChance) kind = 'heavy';
        else if (roll < cfg.heavyChance + 0.22) kind = 'thrust';
        // Choose an angle different from player's current guard
        const openStances = (['top', 'left', 'right'] as Stance[]).filter((s) => s !== p.stance);
        r.stance = openStances[Math.floor(Math.random() * openStances.length)];
        this.startAttack(r, kind, cfg.windupLight, cfg.windupHeavy);
        return;
      }
    }

    // Footwork: circle & maintain dueling distance
    this.ai.strafeTimer -= dt;
    if (this.ai.strafeTimer <= 0) {
      this.ai.strafeDir = Math.random() > 0.5 ? 1 : -1;
      this.ai.strafeTimer = 1.2 + Math.random() * 1.4;
    }

    const fwdX = Math.sin(r.yaw);
    const fwdZ = Math.cos(r.yaw);
    const rightX = -fwdZ;
    const rightZ = fwdX;

    let fwdAmt = 0;
    if (this.ai.retreatTimer > 0 || dist < 1.85) fwdAmt = -0.85;
    else if (dist > 2.55) fwdAmt = 0.9;

    const strafeAmt = this.ai.strafeDir * 0.55;
    r.strafeSign = this.ai.strafeDir;
    _vecA.set(fwdX * fwdAmt + rightX * strafeAmt, 0, fwdZ * fwdAmt + rightZ * strafeAmt);
    if (_vecA.lengthSq() > 1) _vecA.normalize();

    const spd = r.isBlocking ? cfg.moveSpeed * 0.58 : r.isExhausted ? cfg.moveSpeed * 0.62 : cfg.moveSpeed;
    r.pos.addScaledVector(_vecA, spd * dt);
    r.moveSpeedNorm = _vecA.length();
  }

  private resolveKnightSeparation(): void {
    const arenaLimit = (this.world?.arenaRadius ?? 7.6) - 0.65;

    // Keep both knights inside the cloister dueling circle
    for (const f of [this.player, this.rival]) {
      const distFromCenter = Math.hypot(f.pos.x, f.pos.z);
      if (distFromCenter > arenaLimit) {
        const s = arenaLimit / distFromCenter;
        f.pos.x *= s;
        f.pos.z *= s;
      }
    }

    // Prevent knight bodies overlapping
    const minSep = 1.32;
    const dx = this.rival.pos.x - this.player.pos.x;
    const dz = this.rival.pos.z - this.player.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < minSep && dist > 0.0001) {
      const push = (minSep - dist) * 0.5;
      const nx = dx / dist;
      const nz = dz / dist;
      this.player.pos.x -= nx * push;
      this.player.pos.z -= nz * push;
      this.rival.pos.x += nx * push;
      this.rival.pos.z += nz * push;
    }
  }

  private checkStrikeCollisions(): void {
    this.evaluateStrike(this.player, this.rival);
    this.evaluateStrike(this.rival, this.player);
  }

  private evaluateStrike(attacker: InternalFighter, defender: InternalFighter): void {
    if (attacker.phase !== 'strike' || attacker.strikeHitEvaluated) return;
    // Active hit window is mid-swing (25%..80%)
    const prog = attacker.phaseTimer / Math.max(0.001, attacker.phaseDuration);
    if (prog < 0.25) return;

    attacker.strikeHitEvaluated = true;

    // Dodge invulnerability window
    if (defender.phase === 'dodge') {
      return;
    }

    const dist = attacker.pos.distanceTo(defender.pos);
    const reachBonus = attacker.isPlayer ? this.equippedWeapon.reachBonus : 0;
    const maxReach = (attacker.attackKind === 'thrust' ? 2.85 : 2.52) + reachBonus;
    if (dist > maxReach) return;

    // Compute midpoint for sparks
    attacker.rig.getBladeTipWorld(_vecA);
    defender.rig.getGuardCenterWorld(_vecB);
    _sparkPos.copy(_vecA).lerp(_vecB, 0.5);

    const isRiposteStrike = attacker.riposteTimer > 0;
    const weaponDmgMult = attacker.isPlayer
      ? attacker.attackKind === 'thrust'
        ? this.equippedWeapon.damageMult * this.equippedWeapon.thrustMult
        : this.equippedWeapon.damageMult
      : this.rivalConfig.damageMult;

    const baseDmg =
      (attacker.attackKind === 'heavy' ? 26 : attacker.attackKind === 'thrust' ? 16 : 14) *
      weaponDmgMult *
      (isRiposteStrike ? 1.4 : 1.0);

    const stanceMatches = attacker.stance === defender.stance;
    const canParryThrust = attacker.attackKind === 'thrust';
    const timeSinceBlock = this.elapsed - defender.blockPressedAt;
    const parryWindow = 0.21 + (defender.isPlayer ? this.equippedWeapon.parryBonus : 0);

    if (defender.isBlocking && !defender.isExhausted) {
      // 1. Perfect Timed Parry
      if ((stanceMatches || canParryThrust) && timeSinceBlock <= parryWindow) {
        defender.phase = 'parrySuccess';
        defender.phaseTimer = 0;
        defender.phaseDuration = 0.22;
        defender.riposteTimer = 1.35;
        defender.stamina = Math.min(defender.maxStamina, defender.stamina + 18);

        attacker.phase = 'staggered';
        attacker.phaseTimer = 0;
        attacker.phaseDuration = 0.78;
        attacker.riposteTimer = 0;

        this.hitstopTimer = 0.065;
        this.cameraShake = 0.22;
        this.audio.playParry();
        this.particles?.emitSparks(_sparkPos, 24, 0xffe484);
        this.particles?.emitParryRing(_sparkPos);

        if (defender.isPlayer) {
          this.parriesLanded += 1;
          this.pushBanner('Perfect Parry — Riposte Open!', 'parry');
        } else {
          this.pushBanner(`${this.rivalConfig.name} Parried!`, 'clash');
        }
        return;
      }

      // 2. Matching Directional Block (or Thrust Block)
      if (stanceMatches || canParryThrust) {
        const baseStamCost = attacker.attackKind === 'heavy' ? 30 : 15;
        const attackerBreakMult = attacker.isPlayer ? this.equippedWeapon.guardBreakMult : 1.0;
        const defenderArmorMult = defender.isPlayer ? this.equippedArmor.blockStaminaMult : 1.0;
        const stamCost = baseStamCost * attackerBreakMult * defenderArmorMult;

        defender.stamina -= stamCost;
        this.hitstopTimer = 0.036;
        this.cameraShake = 0.11;
        this.audio.playBlock(true);
        this.particles?.emitSparks(_sparkPos, 14, 0xffd27a);

        if (defender.isPlayer) this.blocksLanded += 1;

        if (defender.stamina <= 0) {
          defender.stamina = 0;
          defender.isExhausted = true;
          defender.isBlocking = false;
          defender.phase = 'staggered';
          defender.phaseTimer = 0;
          defender.phaseDuration = 0.85;
          this.audio.playGuardBreak();
          this.pushBanner('Guard Broken!', 'guardBreak');
        } else {
          if (attacker.attackKind === 'heavy') {
            defender.hp = Math.max(0, defender.hp - 3);
          }
          // Gentle knockback
          _vecC.subVectors(defender.pos, attacker.pos).setY(0).normalize();
          defender.pos.addScaledVector(_vecC, 0.28);
        }
        this.checkBoutEnd();
        return;
      }

      // 3. Wrong-Direction Block (Partial bleed-through + heavy stamina loss)
      const bleedDmg = Math.round(baseDmg * 0.45);
      defender.hp = Math.max(0, defender.hp - bleedDmg);
      const wrongBlockStam = 22 * (defender.isPlayer ? this.equippedArmor.blockStaminaMult : 1.0);
      defender.stamina = Math.max(0, defender.stamina - wrongBlockStam);
      if (defender.stamina <= 0) defender.isExhausted = true;
      defender.hitFlash = 0.7;
      this.hitstopTimer = 0.04;
      this.cameraShake = 0.15;
      this.audio.playBlock(false);
      this.audio.playHit(false);
      this.particles?.emitSparks(_sparkPos, 10, 0xff9a44);
      if (defender.isPlayer) {
        this.pushBanner('Wrong Guard Angle!', 'exhausted');
      } else {
        this.hitsLanded += 1;
      }
      this.checkBoutEnd();
      return;
    }

    // 4. Clean Unblocked Hit
    defender.hp = Math.max(0, defender.hp - Math.round(baseDmg));
    defender.hitFlash = 1.0;
    defender.phase = 'staggered';
    defender.phaseTimer = 0;
    defender.phaseDuration = attacker.attackKind === 'heavy' ? 0.38 : 0.24;
    defender.isBlocking = false;

    _vecC.subVectors(defender.pos, attacker.pos).setY(0).normalize();
    defender.pos.addScaledVector(_vecC, attacker.attackKind === 'heavy' ? 0.45 : 0.25);

    this.hitstopTimer = attacker.attackKind === 'heavy' ? 0.06 : 0.04;
    this.cameraShake = attacker.attackKind === 'heavy' ? 0.22 : 0.13;
    this.audio.playHit(attacker.attackKind === 'heavy');
    this.particles?.emitSparks(_sparkPos, 12, 0xffb35c);

    if (attacker.isPlayer) {
      this.hitsLanded += 1;
      if (isRiposteStrike) {
        this.pushBanner('Riposte Strike!', 'riposte');
      }
    }

    this.checkBoutEnd();
  }

  private checkBoutEnd(): void {
    if (this.screen !== 'playing') return;
    if (this.rival.hp <= 0) {
      this.rival.hp = 0;
      this.screen = 'victory';
      this.player.phase = 'salute';
      this.player.phaseTimer = 0;
      this.player.phaseDuration = 2.0;
      this.clearInputs();
      this.exitPointerLock();
      this.audio.playVictoryBell();
      this.emitHud();
      this.onMatchFinish(true, this.duelMode, this.rivalConfig, this.boutElapsed, this.parriesLanded);
    } else if (this.player.hp <= 0) {
      this.player.hp = 0;
      this.screen = 'defeat';
      this.rival.phase = 'salute';
      this.rival.phaseTimer = 0;
      this.rival.phaseDuration = 2.0;
      this.clearInputs();
      this.exitPointerLock();
      this.audio.playDefeatBell();
      this.emitHud();
      this.onMatchFinish(false, this.duelMode, this.rivalConfig, this.boutElapsed, this.parriesLanded);
    }
  }

  private syncFighterTransforms(): void {
    this.player.rig.root.position.copy(this.player.pos);
    this.player.rig.root.rotation.y = this.player.yaw;

    this.rival.rig.root.position.copy(this.rival.pos);
    this.rival.rig.root.rotation.y = this.rival.yaw;
  }

  private updateFighterPoses(dt: number): void {
    const updateOne = (f: InternalFighter) => {
      const prog = f.phaseDuration > 0 ? Math.min(1, f.phaseTimer / f.phaseDuration) : 0;
      const telegraphGlow = f.phase === 'windup' ? 0.35 + prog * 0.65 : 0;
      f.rig.updatePose(
        {
          stance: f.stance,
          phase: f.phase,
          phaseProgress: prog,
          attackKind: f.attackKind,
          isBlocking: f.isBlocking,
          isExhausted: f.isExhausted,
          moveSpeedNorm: f.moveSpeedNorm,
          strafeSign: f.strafeSign,
          elapsed: this.elapsed,
          hitFlash: f.hitFlash,
          telegraphGlow,
          heavyTelegraph: f.attackKind === 'heavy',
        },
        dt,
      );
    };

    updateOne(this.player);
    updateOne(this.rival);
  }

  private updateCamera(dt: number): void {
    if (!this.camera) return;

    if (this.screen === 'title') {
      const orbitAngle = this.elapsed * 0.14;
      _camTargetPos.set(Math.sin(orbitAngle) * 7.8, 3.05, Math.cos(orbitAngle) * 7.8);
      _camLookTarget.set(0, 1.25, 0);
      this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.5 * dt));
      _camCurrentLook.lerp(_camLookTarget, 1 - Math.exp(-4.5 * dt));
      this.camera.lookAt(_camCurrentLook);
      return;
    }

    if (this.screen === 'victory' || this.screen === 'defeat') {
      const winner = this.screen === 'victory' ? this.player : this.rival;
      const angle = winner.yaw + 0.55;
      _camTargetPos.set(
        winner.pos.x + Math.sin(angle) * 3.4,
        1.75,
        winner.pos.z + Math.cos(angle) * 3.4,
      );
      _camLookTarget.set(winner.pos.x, 1.35, winner.pos.z);
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, 5, dt);
      _camCurrentLook.x = THREE.MathUtils.damp(_camCurrentLook.x, _camLookTarget.x, 6, dt);
      _camCurrentLook.y = THREE.MathUtils.damp(_camCurrentLook.y, _camLookTarget.y, 6, dt);
      _camCurrentLook.z = THREE.MathUtils.damp(_camCurrentLook.z, _camLookTarget.z, 6, dt);
      this.camera.lookAt(_camCurrentLook);
      return;
    }

    // Over-the-shoulder lock-on dueling camera framing both knights
    const fwdX = Math.sin(this.player.yaw);
    const fwdZ = Math.cos(this.player.yaw);
    const rightX = -fwdZ;
    const rightZ = fwdX;

    _camTargetPos.set(
      this.player.pos.x - fwdX * 3.25 + rightX * 0.68,
      2.05,
      this.player.pos.z - fwdZ * 3.25 + rightZ * 0.68,
    );

    _camLookTarget.set(
      (this.player.pos.x * 0.28 + this.rival.pos.x * 0.72),
      1.35,
      (this.player.pos.z * 0.28 + this.rival.pos.z * 0.72),
    );

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 10, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 10, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, 10, dt);

    _camCurrentLook.x = THREE.MathUtils.damp(_camCurrentLook.x, _camLookTarget.x, 12, dt);
    _camCurrentLook.y = THREE.MathUtils.damp(_camCurrentLook.y, _camLookTarget.y, 12, dt);
    _camCurrentLook.z = THREE.MathUtils.damp(_camCurrentLook.z, _camLookTarget.z, 12, dt);

    if (this.cameraShake > 0.002) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.15);
      const sx = (Math.random() - 0.5) * this.cameraShake;
      const sy = (Math.random() - 0.5) * this.cameraShake * 0.8;
      this.camera.position.x += sx;
      this.camera.position.y += sy;
    }

    this.camera.lookAt(_camCurrentLook);
  }

  private toFighterSnapshot(f: InternalFighter): FighterSnapshot {
    const isWindup = f.phase === 'windup';
    return {
      hp: Math.round(f.hp),
      maxHp: f.maxHp,
      stamina: Math.round(f.stamina),
      maxStamina: f.maxStamina,
      stance: f.stance,
      phase: f.phase,
      attackKind: f.attackKind,
      isBlocking: f.isBlocking,
      isExhausted: f.isExhausted,
      riposteReady: f.riposteTimer > 0,
      telegraphStance: isWindup ? f.stance : null,
      telegraphProgress: isWindup && f.phaseDuration > 0 ? Math.min(1, f.phaseTimer / f.phaseDuration) : 0,
      telegraphHeavy: isWindup && f.attackKind === 'heavy',
    };
  }

  private emitHud(): void {
    if (!this.player || !this.rival) {
      this.onHudUpdate({
        screen: this.screen,
        duelMode: this.duelMode,
        rivalIndex: this.currentRivalIndex,
        player: {
          hp: 100,
          maxHp: 100,
          stamina: 100,
          maxStamina: 100,
          stance: 'top',
          phase: 'idle',
          attackKind: 'slash',
          isBlocking: false,
          isExhausted: false,
          riposteReady: false,
          telegraphStance: null,
          telegraphProgress: 0,
          telegraphHeavy: false,
        },
        rival: {
          hp: 90,
          maxHp: 90,
          stamina: 95,
          maxStamina: 95,
          stance: 'top',
          phase: 'idle',
          attackKind: 'slash',
          isBlocking: false,
          isExhausted: false,
          riposteReady: false,
          telegraphStance: null,
          telegraphProgress: 0,
          telegraphHeavy: false,
        },
        elapsedSec: 0,
        parriesLanded: 0,
        blocksLanded: 0,
        hitsLanded: 0,
        banner: null,
        webglUnavailable: this.webglUnavailable,
        pointerLocked: this.pointerLocked,
      });
      return;
    }

    this.onHudUpdate({
      screen: this.screen,
      duelMode: this.duelMode,
      rivalIndex: this.currentRivalIndex,
      player: this.toFighterSnapshot(this.player),
      rival: this.toFighterSnapshot(this.rival),
      elapsedSec: this.boutElapsed,
      parriesLanded: this.parriesLanded,
      blocksLanded: this.blocksLanded,
      hitsLanded: this.hitsLanded,
      banner: this.activeBanner,
      webglUnavailable: this.webglUnavailable,
      pointerLocked: this.pointerLocked,
    });
  }

  public dispose(): void {
    this.disposed = true;
    this.exitPointerLock();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.player?.rig.dispose();
    this.rival?.rig.dispose();
    this.particles?.dispose();
    this.world?.dispose();
    this.textures?.dispose();
    this.envMap?.dispose();
    this.audio.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentNode === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
    }
  }
}
