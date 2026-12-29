import * as THREE from 'three';
import type {
  BonusKey,
  MetaState,
  MissionPopup,
  PackType,
  PanelId,
  PlayerPower,
  PrestigeResult,
  RevealState,
  Role,
  RunHud,
  RunLedger,
  RunSummary,
  RunUpgradeState,
  SavedRun,
  SavedRunPack,
  SavedRunSoldier,
  ShopDeal,
  SkillNodeDef,
  SpawnerHud,
  TroopDef,
  TroopPackType,
} from '../types';
import { PACK_META, RARITY_META } from '../types';
import { computePower, rarityWeightsForPack, relicRarityWeights, rollWeighted } from '../derived';
import { useMetaStore, resetMeta, createDefaultMeta, normalizeSavedRun, saveMetaNow } from '../meta';
import { emptyLedger, initialRunHud, pushToast, useRunStore, useUiStore } from '../stores';
import { useCloudStore } from '../cloudSave';
import { FOLIUM_TROOP_BY_BASE, TROOPS, TROOP_BY_ID, troopUnlocked } from '../data/troops';
import { RELICS, RELIC_BY_ID } from '../data/relics';
import { FOLIUM_UPGRADE_BY_ID, foliumUpgradeCost } from '../data/folium';
import { MISSION_BY_ID } from '../data/missions';
import {
  SKILL_BRANCH_BY_ID,
  SKILL_NODE_BY_ID,
} from '../data/skills';
import {
  ARMY_FULL_DIAMONDS,
  CARD_FOLIUM,
  DUPLICATE_FOLIUM,
  PACK_DIAMONDS,
  RUN_UPGRADE_BY_ID,
  RUN_UPGRADE_REFRESH_COST,
} from '../data/shop';
import { computeAutoUnlocks, getNodeStatus, prestigeRewardPreview } from '../progression';
import {
  buildActorFromLook,
  buildPackVisual,
  buildTroopVisual,
  animateActor,
  addBox,
  addMesh,
  beamBetween,
  clothMat,
  coneGeo,
  cylGeo,
  dodecaGeo,
  glowMat,
  icoGeo,
  makeGlowSprite,
  metalMat,
  octaGeo,
  torusGeo,
  boxGeo,
  type ActorRig,
  type PackVisual,
} from './models';
import {
  buildWorld,
  GRAVEYARD_POS,
  PACK_LANDING_SPOTS,
  PORTAL_POSITIONS,
  STRUCTURE_POSITIONS,
  TOWN_RADIUS,
  type StructureHandle,
  type WorldHandle,
} from './world';
import {
  ENEMY_BY_ID,
  ENEMY_DISCOVERY_DIAMONDS,
  FOLIUM_DISCOVERY_FOLIUM,
  bossForWave,
  enemyFormDef,
  enemyFormId,
  pickWeightedEnemy,
  rollFoliumForm,
  waveBannerTitle,
  waveComposition,
  waveDisplayLabel,
  waveScaling,
  type BossAbility,
  type EnemyDef,
  type EnemyKind,
  type EnemyTypeId,
} from './enemies';
import { ParticlePool } from './fx';
import { audio } from './audio';

const WAVE_DURATION = 60;
const TIME_DIAMOND_INTERVAL = 15;
const TIME_DIAMOND_AMOUNT = 2;
const FORTIFY_HP = 60;
const BOSS_GOLD: Record<string, number> = { bone_tyrant: 3, ember_warlord: 4, dread_colossus: 5, frost_sovereign: 6 };
const ROLE_KEYS: Record<Role, BonusKey> = {
  Warrior: 'dmgWarrior',
  Tank: 'dmgTank',
  Ranged: 'dmgRanged',
  Heavy: 'dmgHeavy',
};
const STRUCTURE_BY_PACK: Record<TroopPackType, keyof typeof STRUCTURE_POSITIONS> = {
  basic: 'tavern',
  advanced: 'barracks',
  magic: 'temple',
  elite: 'garrison',
};
const TWO_PI = Math.PI * 2;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp(t, 0, 1);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function turnToward(current: number, target: number, maxDelta: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= TWO_PI;
  while (diff < -Math.PI) diff += TWO_PI;
  return current + clamp(diff, -maxDelta, maxDelta);
}

function dist2(ax: number, az: number, bx: number, bz: number): number {
  const dx = ax - bx;
  const dz = az - bz;
  return dx * dx + dz * dz;
}

function formatRewardText(key: BonusKey): string {
  return key;
}

interface SoldierStats {
  maxHp: number;
  damage: number;
  range: number;
  attackSpeed: number;
  moveSpeed: number;
  armor: number;
  splashRadius: number;
  splashPct: number;
  slowPct: number;
  slowDuration: number;
  burnDps: number;
  burnDuration: number;
  chainCount: number;
  chainPct: number;
  healPct: number;
  healInterval: number;
  healRadius: number;
  executeThreshold: number;
  executeBonus: number;
  doubleChance: number;
  critChance: number;
  critMult: number;
  regen: number;
}

interface AllyHit {
  damage: number;
  critChance: number;
  critMult: number;
  bossDmg: number;
  splashRadius: number;
  splashPct: number;
  slowPct: number;
  slowDuration: number;
  burnDps: number;
  burnDuration: number;
  chainCount: number;
  chainPct: number;
  executeThreshold: number;
  executeBonus: number;
}

interface SoldierUnit extends SoldierStats {
  id: number;
  def: TroopDef;
  visual: { wrapper: THREE.Group; rig: ActorRig };
  hp: number;
  x: number;
  z: number;
  postX: number;
  postZ: number;
  postAngle: number;
  facing: number;
  target: EnemyUnit | null;
  cooldown: number;
  scanTimer: number;
  healTimer: number;
  attackAnim: number;
  hitAnim: number;
  walkPhase: number;
  moving: boolean;
  alive: boolean;
  spawnAnim: number;
  slot: number;
  lungeZ: number;
}

interface EnemyUnit {
  id: number;
  def: EnemyDef;
  visual: { wrapper: THREE.Group; rig: ActorRig };
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  attackRange: number;
  attackInterval: number;
  armor: number;
  x: number;
  z: number;
  facing: number;
  targetSoldier: SoldierUnit | null;
  targetTown: boolean;
  cooldown: number;
  scanTimer: number;
  attackAnim: number;
  hitAnim: number;
  walkPhase: number;
  moving: boolean;
  alive: boolean;
  spawnAnim: number;
  isBoss: boolean;
  /** Gilded Folium form of this enemy. */
  folium: boolean;
  summoned: boolean;
  slowUntil: number;
  slowFactor: number;
  burnUntil: number;
  burnDps: number;
  burnTick: number;
  enraged: boolean;
  abilityTimers: number[];
  enrageName: string;
  height: number;
  waveIndex: number;
  name: string;
}

interface PackEntity {
  uid: number;
  type: TroopPackType;
  state: 'tossing' | 'landed';
  x: number;
  z: number;
  tx: number;
  tz: number;
  sx: number;
  sy: number;
  sz: number;
  t: number;
  dur: number;
  autoAt: number;
  rarityBonus: number;
  landBounce: number;
  phase: number;
  visual: PackVisual;
  hitbox: THREE.Mesh;
  marker: HTMLButtonElement;
}

type ProjectileStyle =
  | 'arrow' | 'bolt' | 'orb' | 'ice' | 'storm' | 'chakram' | 'spear'
  | 'enemy_arrow' | 'enemy_orb' | 'enemy_fire' | 'boulder';

interface EnemyShot {
  damage: number;
  splashRadius: number;
  splashPct: number;
  townMult: number;
  targetTown: boolean;
}

interface Projectile {
  active: boolean;
  side: 'ally' | 'enemy';
  style: ProjectileStyle;
  mesh: THREE.Object3D;
  sx: number; sy: number; sz: number;
  x: number; y: number; z: number;
  tx: number; ty: number; tz: number;
  speed: number;
  t: number;
  duration: number;
  arcHeight: number;
  arc: boolean;
  homing: boolean;
  forward: boolean;
  spin: boolean;
  targetEnemy: EnemyUnit | null;
  targetSoldier: SoldierUnit | null;
  allyHit: AllyHit | null;
  enemyShot: EnemyShot | null;
  trailColor: string;
  trailTimer: number;
}

interface DyingVisual {
  wrapper: THREE.Group;
  rig: ActorRig;
  age: number;
  duration: number;
  x: number;
  z: number;
  facing: number;
  yOffset: number;
}

interface EngineRun {
  active: boolean;
  waveIndex: number;
  pendingWaveIndex: number;
  waveTime: number;
  wavePhase: 'spawning' | 'boss' | 'intermission' | 'ended';
  waveDuration: number;
  intermissionTimer: number;
  spawnTimer: number;
  bossSpawned: boolean;
  boss: EnemyUnit | null;
  bossNotice: string;
  bossNoticeTimer: number;
  elapsed: number;
  nextTimeDiamondAt: number;
  gold: number;
  goldStartAllowance: number;
  goldCarried: number;
  townHp: number;
  townMaxHp: number;
  upgrades: RunUpgradeState;
  deals: ShopDeal[];
  nextDealId: number;
  refreshCount: number;
  ledger: RunLedger;
  spawners: Record<TroopPackType, { nextAt: number }>;
  summary: RunSummary | null;
  runComplete: boolean;
  runRewardGold: number;
  banner: RunHud['banner'];
  bannerTimer: number;
  bannerKey: number;
  nextSlot: number;
  nextPackUid: number;
  nextEntityId: number;
  nextProjectileSeq: number;
  foliumKillAccum: number;
  goldLootAccum: number;
  packsOpenedThisRun: number;
}

function createEngineRun(): EngineRun {
  return {
    active: false,
    waveIndex: 0,
    pendingWaveIndex: 0,
    waveTime: 0,
    wavePhase: 'ended',
    waveDuration: WAVE_DURATION,
    intermissionTimer: 0,
    spawnTimer: 0,
    bossSpawned: false,
    boss: null,
    bossNotice: '',
    bossNoticeTimer: 0,
    elapsed: 0,
    nextTimeDiamondAt: TIME_DIAMOND_INTERVAL,
    gold: 0,
    goldStartAllowance: 3,
    goldCarried: 0,
    townHp: 0,
    townMaxHp: 0,
    upgrades: { fortify: 0, drill: 0, rations: 0 },
    deals: [],
    nextDealId: 1,
    refreshCount: 0,
    ledger: emptyLedger(),
    spawners: {
      basic: { nextAt: 2.2 },
      advanced: { nextAt: 4 },
      magic: { nextAt: 4.8 },
      elite: { nextAt: 5.6 },
    },
    summary: null,
    runComplete: false,
    runRewardGold: 0,
    banner: null,
    bannerTimer: 0,
    bannerKey: 0,
    nextSlot: 0,
    nextPackUid: 1,
    nextEntityId: 1,
    nextProjectileSeq: 1,
    foliumKillAccum: 0,
    goldLootAccum: 0,
    packsOpenedThisRun: 0,
  };
}

const PROJECTILE_INFO: Record<ProjectileStyle, { forward: boolean; spin: boolean; trail: boolean; trailColor: string; impactColor: string }> = {
  arrow: { forward: true, spin: false, trail: false, trailColor: '#ffe2a8', impactColor: '#ffe1a6' },
  bolt: { forward: true, spin: false, trail: false, trailColor: '#b7f0d2', impactColor: '#b7f0d2' },
  spear: { forward: true, spin: false, trail: true, trailColor: '#ffd98a', impactColor: '#ffd98a' },
  chakram: { forward: false, spin: true, trail: true, trailColor: '#ffd98a', impactColor: '#ffe1a6' },
  orb: { forward: false, spin: false, trail: true, trailColor: '#c2a0ff', impactColor: '#c9a6ff' },
  ice: { forward: false, spin: true, trail: true, trailColor: '#9feaff', impactColor: '#a6efff' },
  storm: { forward: false, spin: true, trail: true, trailColor: '#ffe76a', impactColor: '#fff08a' },
  enemy_arrow: { forward: true, spin: false, trail: false, trailColor: '#ff9a76', impactColor: '#ffab8a' },
  enemy_orb: { forward: false, spin: false, trail: true, trailColor: '#c27dff', impactColor: '#c98cff' },
  enemy_fire: { forward: false, spin: true, trail: true, trailColor: '#ff8d3e', impactColor: '#ff9a4a' },
  boulder: { forward: false, spin: true, trail: true, trailColor: '#ff8d3e', impactColor: '#ff9a4a' },
};

const MARKER_LABEL: Record<TroopPackType, string> = {
  basic: 'Basic', advanced: 'Advanced', magic: 'Magic', elite: 'Elite',
};

export class GameEngine {
  private canvas: HTMLCanvasElement | null = null;
  private markersEl: HTMLDivElement | null = null;
  private vignetteEl: HTMLDivElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private actorsGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private packGroup = new THREE.Group();
  private world: WorldHandle | null = null;
  private particles: ParticlePool | null = null;
  private cameraTarget = new THREE.Vector3(0, 0.35, 0.1);
  private cameraDir = new THREE.Vector3(0.16, 0.78, 0.6).normalize();
  private cameraBase = new THREE.Vector3();
  private viewW = 1280;
  private viewH = 720;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private pointerDown: { x: number; y: number; t: number; id: number } | null = null;
  private tapCooldownTimer = 0;
  private packHitboxes: THREE.Mesh[] = [];
  private interactive: THREE.Object3D[] = [];
  private mounted = false;
  private raf = 0;
  private lastFrame = 0;
  private ambientTime = 0;
  private simTime = 0;
  private publishTimer = 0;
  private hoverTimer = 0;
  private timeSaveAccum = 0;
  private runSaveTimer = 5;
  private tmpVec = new THREE.Vector3();
  private shake = 0;
  private hitFlash = 0;
  private power: PlayerPower;
  private run: EngineRun = createEngineRun();
  private soldiers: SoldierUnit[] = [];
  private enemies: EnemyUnit[] = [];
  private packs: PackEntity[] = [];
  private projectiles: Projectile[] = [];
  private projectilePool: Partial<Record<ProjectileStyle, THREE.Object3D[]>> = {};
  private dying: DyingVisual[] = [];
  private progressDirty = false;
  private missionQueue: MissionPopup[] = [];
  private graveSignature = '';
  private lastBossToastName = '';
  private resizeHandler = (): void => this.resize();
  private boundPointerDown = (e: PointerEvent): void => this.onPointerDown(e);
  private boundPointerUp = (e: PointerEvent): void => this.onPointerUp(e);
  private boundPointerMove = (e: PointerEvent): void => this.onPointerMove(e);
  private boundPointerCancel = (): void => { this.pointerDown = null; };
  private boundSaveRunNow = (): void => { this.saveRunSnapshot(true); };
  private boundSaveRunHidden = (): void => {
    if (document.visibilityState === 'hidden') this.saveRunSnapshot(true);
  };

  constructor() {
    this.power = computePower(useMetaStore.getState());
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Mount / input / resize
  // ───────────────────────────────────────────────────────────────────────────

  mount(canvas: HTMLCanvasElement, markersEl: HTMLDivElement, vignetteEl: HTMLDivElement | null): void {
    if (this.mounted) return;
    this.canvas = canvas;
    this.markersEl = markersEl;
    this.vignetteEl = vignetteEl;
    this.mounted = true;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    this.scene = scene;
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 400);
    this.camera = camera;

    // Clear any leftovers from an earlier mount before reusing the groups.
    this.projectilePool = {};
    this.soldiers = [];
    this.enemies = [];
    this.dying = [];
    this.projectiles = [];
    this.packs = [];
    this.packHitboxes = [];
    for (const grp of [this.actorsGroup, this.fxGroup, this.packGroup]) {
      while (grp.children.length > 0) grp.remove(grp.children[0]);
    }
    scene.add(this.actorsGroup);
    scene.add(this.fxGroup);
    scene.add(this.packGroup);
    this.particles = new ParticlePool(scene, 340);

    this.interactive = [];
    this.world = buildWorld(scene, this.interactive);
    this.power = computePower(useMetaStore.getState());
    audio.setSettings(useMetaStore.getState().settings.sound, useMetaStore.getState().settings.music);
    this.refreshWorldState(true);
    this.resize();

    window.addEventListener('resize', this.resizeHandler);
    window.addEventListener('orientationchange', this.resizeHandler);
    window.addEventListener('pagehide', this.boundSaveRunNow);
    window.addEventListener('beforeunload', this.boundSaveRunNow);
    document.addEventListener('visibilitychange', this.boundSaveRunHidden);
    canvas.addEventListener('pointerdown', this.boundPointerDown);
    canvas.addEventListener('pointerup', this.boundPointerUp);
    canvas.addEventListener('pointermove', this.boundPointerMove);
    canvas.addEventListener('pointercancel', this.boundPointerCancel);

    // Unlock any auto nodes saved from an earlier session without popups.
    this.checkAutoUnlocks('init', true);
    this.restoreOrStartRun();

    this.lastFrame = performance.now();
    const loop = (now: number): void => {
      if (!this.mounted) return;
      this.raf = requestAnimationFrame(loop);
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.frame(rawDt, now);
    };
    this.raf = requestAnimationFrame(loop);
  }

  unmount(): void {
    this.saveRunSnapshot(true);
    this.mounted = false;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resizeHandler);
    window.removeEventListener('orientationchange', this.resizeHandler);
    window.removeEventListener('pagehide', this.boundSaveRunNow);
    window.removeEventListener('beforeunload', this.boundSaveRunNow);
    document.removeEventListener('visibilitychange', this.boundSaveRunHidden);
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.boundPointerDown);
      this.canvas.removeEventListener('pointerup', this.boundPointerUp);
      this.canvas.removeEventListener('pointermove', this.boundPointerMove);
      this.canvas.removeEventListener('pointercancel', this.boundPointerCancel);
    }
    for (const p of this.missionQueue) void p;
    this.missionQueue = [];
    if (this.markersEl) this.markersEl.innerHTML = '';
    // Keep the canvas context alive: a remount reuses the same canvas element,
    // and the next WebGLRenderer picks that context back up. Releasing it here
    // would leave the remounted game with a lost context.
    this.renderer?.dispose();
    this.renderer = null;
  }

  private resize(): void {
    if (!this.renderer || !this.camera || !this.canvas) return;
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(320, window.innerHeight);
    this.viewW = w;
    this.viewH = h;
    const mobile = w < 760 || w / h < 0.82;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.45 : 1.8));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.updateCameraBase();
    this.camera.updateProjectionMatrix();
  }

  private updateCameraBase(): void {
    if (!this.camera) return;
    const aspect = this.viewW / this.viewH;
    const fovRad = (this.camera.fov * Math.PI) / 180;
    const fitR = aspect < 0.82 ? 16.95 : 17.6;
    const sinElev = this.cameraDir.y;
    const distH = (fitR / (Math.tan(fovRad / 2) * aspect)) * 1.035;
    const distV = (fitR * sinElev / Math.tan(fovRad / 2)) * 1.035;
    const dist = Math.max(distH, distV, 30);
    this.cameraBase.copy(this.cameraTarget).addScaledVector(this.cameraDir, dist);
    this.camera.position.copy(this.cameraBase);
    this.camera.lookAt(this.cameraTarget);
    this.camera.updateMatrixWorld();
  }

  private onPointerDown(e: PointerEvent): void {
    this.pointerDown = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    audio.unlock();
  }

  private onPointerMove(e: PointerEvent): void {
    if (e.pointerType !== 'mouse' || this.pointerDown) return;
    this.hoverTimer -= 16;
    if (this.hoverTimer > 0) return;
    this.hoverTimer = 90;
    const hover = this.pickInteractive(e.clientX, e.clientY);
    if (this.canvas) this.canvas.style.cursor = hover ? 'pointer' : 'grab';
  }

  private onPointerUp(e: PointerEvent): void {
    const down = this.pointerDown;
    this.pointerDown = null;
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    if (dx * dx + dy * dy > 18 * 18) return;
    if (performance.now() - down.t > 900) return;
    const hit = this.pickInteractive(e.clientX, e.clientY);
    if (!hit) {
      this.playerTap(e.clientX, e.clientY);
      return;
    }
    if (hit.kind === 'pack') {
      audio.unlock();
      this.openPack(hit.uid, false);
    } else if (hit.kind === 'graveyard') {
      this.openPanel('graveyard');
    }
  }

  private pickInteractive(clientX: number, clientY: number): { kind: 'pack'; uid: number } | { kind: 'graveyard' } | null {
    if (!this.canvas || !this.camera || !this.world) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    this.pointerNdc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    if (this.packHitboxes.length > 0) {
      const hits = this.raycaster.intersectObjects(this.packHitboxes, false);
      for (const h of hits) {
        const uid = h.object.userData.packUid;
        if (typeof uid === 'number') {
          const pack = this.packs.find((p) => p.uid === uid);
          if (pack && pack.state === 'landed') return { kind: 'pack', uid };
        }
      }
    }
    if (this.world.hitGraveyard(this.raycaster)) return { kind: 'graveyard' };
    return null;
  }

  private tapDamageValue(): number {
    const b = this.power.bonuses;
    return 6 * (1 + (b.tapDamage ?? 0));
  }

  private tapRadiusValue(): number {
    const b = this.power.bonuses;
    return 1.2 * (1 + (b.tapRadius ?? 0));
  }

  private tapCooldownValue(): number {
    const b = this.power.bonuses;
    return Math.max(0.2, 0.9 * (1 - Math.min(0.8, b.tapCooldown ?? 0)));
  }

  private tapWorldPoint(clientX: number, clientY: number): THREE.Vector3 | null {
    if (!this.canvas || !this.camera) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    this.pointerNdc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(plane, hit)) return null;
    return hit;
  }

  private playerTap(clientX: number, clientY: number): void {
    const r = this.run;
    if (!r.active || r.summary) return;
    if (this.tapCooldownTimer > 0) return;
    const pt = this.tapWorldPoint(clientX, clientY);
    if (!pt) return;
    this.tapAtWorld(pt.x, pt.z);
  }

  private tapAtWorld(x: number, z: number): void {
    const r = this.run;
    if (!r.active || r.summary) return;
    if (this.tapCooldownTimer > 0) return;
    const radius = this.tapRadiusValue();
    const radiusSq = radius * radius;
    const dmg = this.tapDamageValue();
    let hitAny = false;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (dist2(e.x, e.z, x, z) > radiusSq) continue;
      hitAny = true;
      e.hp -= dmg;
      e.hitAnim = 1;
      if (this.particles) {
        this.particles.burst(e.x, 0.9 + e.height * 0.3, e.z, '#ffb066', 6, { speed: 2.0, life: 0.4, size: 0.32, up: 0.3 });
      }
      if (e.hp <= 0) this.killEnemy(e, 'tap');
    }
    if (!hitAny) return;
    this.tapCooldownTimer = this.tapCooldownValue();
    audio.play('click');
    if (this.particles) {
      this.particles.ring(x, 0.35, z, '#f08a58', 12, 0.3, radius, { life: 0.35, size: 0.3 });
    }
    this.checkWaveVictory();
    this.progressDirty = true;
    this.publishHud(true);
  }

  debugTapNearestEnemy(): boolean {
    const e = this.enemies.find((u) => u.alive);
    if (!e) return false;
    this.tapAtWorld(e.x, e.z);
    return true;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // UI + audio helpers
  // ───────────────────────────────────────────────────────────────────────────

  openPanel(panel: PanelId): void {
    audio.unlock();
    audio.play('panel');
    useUiStore.getState().openPanel(panel);
    this.publishHud(true);
  }

  closePanel(): void {
    audio.play('click');
    useUiStore.getState().closePanel();
    this.publishHud(true);
  }

  closeReveal(): void {
    audio.play('click');
    useUiStore.getState().closeReveal();
    this.showNextMissionPopup();
    this.publishHud(true);
  }

  closePrestige(): void {
    audio.play('click');
    useUiStore.getState().clearPrestige();
    this.publishHud(true);
  }

  dismissMissionPopup(): void {
    audio.play('click');
    useUiStore.getState().setMissionPopup(null);
    window.setTimeout(() => this.showNextMissionPopup(), 160);
  }

  private showNextMissionPopup(): void {
    if (!this.mounted) return;
    const ui = useUiStore.getState();
    if (ui.missionPopup) return;
    const next = this.missionQueue.shift();
    if (next) {
      useUiStore.getState().setMissionPopup(next);
    }
  }

  toggleSound(): void {
    const cur = useMetaStore.getState();
    const sound = !cur.settings.sound;
    this.updateMeta((m) => { m.settings.sound = sound; });
    audio.unlock();
    audio.setSettings(sound, cur.settings.music);
    if (sound) audio.play('click');
    this.publishHud(true);
  }

  setSoundEnabled(sound: boolean): void {
    const cur = useMetaStore.getState();
    this.updateMeta((m) => { m.settings.sound = sound; });
    audio.setSettings(sound, cur.settings.music);
    audio.unlock();
    if (sound) audio.play('click');
    this.publishHud(true);
  }

  setMusicEnabled(music: boolean): void {
    const cur = useMetaStore.getState();
    this.updateMeta((m) => { m.settings.music = music; });
    audio.setSettings(cur.settings.sound, music);
    audio.unlock();
    this.publishHud(true);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Meta state mutation and rewards
  // ───────────────────────────────────────────────────────────────────────────

  private updateMeta(mutator: (draft: MetaState) => void): MetaState {
    const cur = useMetaStore.getState();
    const next: MetaState = {
      ...cur,
      stats: { ...cur.stats, packsByType: { ...cur.stats.packsByType } },
      skillNodes: { ...cur.skillNodes },
      foliumUpgrades: { ...cur.foliumUpgrades },
      ownedRelics: [...cur.ownedRelics],
      equippedRelics: [...cur.equippedRelics],
      discoveredTroops: [...cur.discoveredTroops],
      discoveredEnemies: [...cur.discoveredEnemies],
      milestonesClaimed: [...cur.milestonesClaimed],
      settings: { ...cur.settings },
    };
    mutator(next);
    useMetaStore.setState(next);
    return next;
  }

  private awardDiamonds(base: number, source: string): number {
    if (base <= 0) return 0;
    const amount = Math.round(base * this.power.diamondMult * 100) / 100;
    if (amount <= 0) return 0;
    this.updateMeta((m) => {
      m.diamonds += amount;
      m.stats.totalDiamondsEarned += amount;
    });
    const ledger = this.run.ledger;
    ledger.diamonds += amount;
    ledger.diamondBySource[source] = (ledger.diamondBySource[source] ?? 0) + amount;
    return amount;
  }

  private awardFolium(base: number, source: string): number {
    if (base <= 0) return 0;
    const amount = Math.round(base * this.power.foliumMult * 100) / 100;
    if (amount <= 0) return 0;
    this.updateMeta((m) => {
      m.folium += amount;
      m.stats.totalFoliumEarned += amount;
    });
    const ledger = this.run.ledger;
    ledger.folium += amount;
    ledger.foliumBySource[source] = (ledger.foliumBySource[source] ?? 0) + amount;
    return amount;
  }

  private awardGold(base: number, source: string): number {
    if (base <= 0) return 0;
    const gain = 1 + Math.max(-0.8, this.power.bonuses.goldGain);
    const amount = Math.max(1, Math.round(base * gain));
    this.run.gold += amount;
    this.updateMeta((m) => { m.stats.totalGoldEarned += amount; });
    const ledger = this.run.ledger;
    ledger.gold += amount;
    ledger.goldBySource[source] = (ledger.goldBySource[source] ?? 0) + amount;
    return amount;
  }

  private refreshWorldState(force = false): void {
    if (!this.world) return;
    const meta = useMetaStore.getState();
    this.world.setStructures(this.power.structures);
    const active = meta.graveDiamonds >= 3;
    const sig = `${meta.graveDiamonds}|${active}|${meta.prestige}`;
    if (force || sig !== this.graveSignature) {
      this.world.setGraveyard(meta.graveDiamonds, active, meta.prestige);
      this.graveSignature = sig;
    }
  }

  private refreshPowerAndArmy(forceWorld = false): void {
    const old = this.power;
    const next = computePower(useMetaStore.getState());
    this.power = next;
    this.refreshWorldState(forceWorld);
    if (this.run.active) {
      const oldBaseTown = old.townMaxHp;
      const diff = next.townMaxHp - oldBaseTown;
      if (diff !== 0) {
        this.run.townMaxHp = Math.max(1, this.run.townMaxHp + diff);
        this.run.townHp = clamp(this.run.townHp + Math.max(0, diff), 1, this.run.townMaxHp);
      }
      for (const type of ['advanced', 'magic', 'elite'] as TroopPackType[]) {
        const now = next.structures[STRUCTURE_BY_PACK[type]];
        const before = old.structures[STRUCTURE_BY_PACK[type]];
        if (now && !before) this.run.spawners[type].nextAt = this.run.elapsed + 1.4;
      }
    }
    this.recalcSoldiers();
    this.publishHud(true);
  }

  private buildSoldierStats(def: TroopDef): SoldierStats {
    const b = this.power.bonuses;
    const s = def.stats;
    const runDrill = 1 + 0.08 * this.run.upgrades.drill;
    const runRations = 1 + 0.07 * this.run.upgrades.rations;
    const maxHp = Math.max(1, s.hp * (1 + b.hpAll + (def.role === 'Tank' ? b.hpTank : 0)) * runRations);
    const damage = s.damage * (1 + b.dmgAll + b[ROLE_KEYS[def.role]]) * runDrill;
    const range = s.range * (1 + b.rangeAll + (def.role === 'Ranged' ? b.rangeRanged : 0));
    const attackSpeed = Math.max(0.15, s.attackSpeed * (1 + b.asAll + (def.role === 'Ranged' ? b.asRanged : 0)));
    const moveSpeed = s.moveSpeed * (1 + b.moveSpeed);
    const armor = Math.min(0.72, s.armor + b.armorAll);
    const splashRadius = s.splashRadius ?? 0;
    const splashPct = splashRadius > 0 ? (s.splashPct ?? 0) + b.splashBonus : 0;
    const slowPct = Math.min(0.7, (s.slowPct ?? 0) * (1 + b.slowBonus));
    const slowDuration = s.slowDuration ?? 0;
    const burnDps = s.burnDps ?? 0;
    const burnDuration = s.burnDuration ?? 0;
    const chainCount = s.chainCount ?? 0;
    const chainPct = s.chainPct ?? 0;
    const healPct = (s.healPct ?? 0) * (1 + b.healBonus);
    const healInterval = s.healInterval ?? 0;
    const healRadius = s.healRadius ?? 0;
    const executeThreshold = s.executeThreshold ?? 0;
    const executeBonus = s.executeBonus ?? 0;
    const doubleChance = s.doubleChance ?? 0;
    const critChance = 0.05 + b.critChance + (s.critChance ?? 0);
    const critMult = 1.5 + b.critDamage + (s.critDamage ?? 0);
    return {
      maxHp, damage, range, attackSpeed, moveSpeed, armor, splashRadius, splashPct, slowPct, slowDuration,
      burnDps, burnDuration, chainCount, chainPct, healPct, healInterval, healRadius, executeThreshold,
      executeBonus, doubleChance, critChance, critMult, regen: b.troopRegen * maxHp,
    };
  }

  private recalcSoldiers(): void {
    for (const s of this.soldiers) {
      if (!s.alive) continue;
      const ratio = s.maxHp > 0 ? s.hp / s.maxHp : 1;
      const ns = this.buildSoldierStats(s.def);
      Object.assign(s, ns);
      s.hp = clamp(ns.maxHp * ratio, 1, ns.maxHp);
    }
  }

  private countLivingSoldiers(): number {
    let n = 0;
    for (const s of this.soldiers) if (s.alive) n++;
    return n;
  }

  private checkAutoUnlocks(source: string, silent = false): string[] {
    const meta = useMetaStore.getState();
    const result = computeAutoUnlocks(meta);
    if (result.unlocked.length === 0) return [];
    this.updateMeta((m) => { m.skillNodes = result.nodes; });
    this.refreshPowerAndArmy();
    const newly: string[] = [];
    for (const id of result.unlocked) {
      const node = SKILL_NODE_BY_ID[id];
      if (!node) continue;
      newly.push(id);
      if (node.mission) {
        const mission = MISSION_BY_ID[node.mission];
        const branch = SKILL_BRANCH_BY_ID[node.branch];
        if (mission && branch) {
          const popup: MissionPopup = {
            nodeId: id,
            nodeName: node.name,
            missionName: mission.name,
            rewardText: mission.rewardText,
            branchName: branch.name,
            color: branch.color,
          };
          if (silent) continue;
          this.missionQueue.push(popup);
        }
      } else if (!silent && node.autoGrant) {
        pushToast({
          title: 'Relic Vault awakened',
          message: 'Relic Packs are now sold in the Guild Market and stored in your Relic Vault.',
          tone: 'epic',
          icon: 'vault',
        });
      }
    }
    if (!silent) {
      audio.play('mission');
      this.showNextMissionPopup();
    }
    void source;
    return newly;
  }

  private flushProgress(): void {
    if (!this.progressDirty) return;
    this.progressDirty = false;
    this.checkAutoUnlocks('progress');
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Packs: toss, land, open
  // ───────────────────────────────────────────────────────────────────────────

  private spawnerInterval(type: TroopPackType): number {
    const b = this.power.bonuses;
    const extra = type === 'basic' ? b.spawnBasic : type === 'advanced' ? b.spawnAdvanced : type === 'magic' ? b.spawnMagic : b.spawnElite;
    const base = PACK_META[type].baseInterval ?? 30;
    return Math.max(3, base / (1 + b.spawnAll + extra));
  }

  private tossOrigin(sourceKey: keyof typeof STRUCTURE_POSITIONS | 'shop'): { x: number; y: number; z: number } {
    if (sourceKey === 'shop') return { x: 0, y: 4.6, z: 3.2 };
    const handle = this.world?.structures[sourceKey];
    if (handle) return { x: handle.roof.x, y: handle.roof.y, z: handle.roof.z };
    return { x: 0, y: 4.6, z: 3.2 };
  }

  private spawnPack(type: TroopPackType, sourceKey: keyof typeof STRUCTURE_POSITIONS | 'shop', rarityBonusExtra = 0): PackEntity | null {
    if (!this.world || !this.mounted) return null;
    const meta = PACK_META[type];
    const taken = this.packs.map((p) => ({ x: p.tx, z: p.tz }));
    const freeSpots = PACK_LANDING_SPOTS.filter((s) => taken.every((t) => Math.hypot(s.x - t.x, s.z - t.z) > 1.65));
    const spot = freeSpots.length > 0
      ? freeSpots[Math.floor(Math.random() * freeSpots.length)]
      : PACK_LANDING_SPOTS[Math.floor(Math.random() * PACK_LANDING_SPOTS.length)];
    const origin = this.tossOrigin(sourceKey);
    const uid = this.run.nextPackUid++;
    const visual = buildPackVisual(meta.color, '#efd394', meta.color);
    const hitbox = visual.hitbox;
    hitbox.userData.packUid = uid;
    visual.group.position.set(origin.x, origin.y, origin.z);
    visual.group.scale.setScalar(0.55);
    visual.group.visible = true;
    this.packGroup.add(visual.group);
    this.packHitboxes.push(hitbox);

    const marker = document.createElement('button');
    marker.type = 'button';
    marker.className = `pack-marker pack-${type}`;
    marker.setAttribute('aria-label', `Open ${meta.label}`);
    marker.innerHTML = `<span class="pm-gem"></span><span class="pm-label">Open ${MARKER_LABEL[type]}</span>`;
    marker.style.display = 'none';
    marker.addEventListener('pointerdown', (e) => { e.stopPropagation(); audio.unlock(); });
    marker.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = this.packs.findIndex((p) => p.uid === uid);
      if (idx >= 0 && this.packs[idx].state === 'landed') {
        audio.unlock();
        this.openPack(uid, false);
      }
    });
    this.markersEl?.appendChild(marker);

    const pack: PackEntity = {
      uid, type, state: 'tossing', x: origin.x, z: origin.z, tx: spot.x, tz: spot.z,
      sx: origin.x, sy: origin.y, sz: origin.z, t: 0, dur: 0.72 + Math.random() * 0.16,
      autoAt: 0, rarityBonus: rarityBonusExtra, landBounce: 0, phase: Math.random() * 6,
      visual, hitbox, marker,
    };
    this.packs.push(pack);
    audio.play('toss');
    this.publishHud(true);
    return pack;
  }

  private landPack(pack: PackEntity, silent = false): void {
    pack.state = 'landed';
    pack.x = pack.tx;
    pack.z = pack.tz;
    pack.landBounce = 0.34;
    pack.autoAt = this.run.elapsed + 0.95;
    pack.visual.group.position.set(pack.x, 0, pack.z);
    pack.visual.group.scale.setScalar(1);
    pack.visual.group.rotation.set(0, 0, 0);
    if (this.particles) {
      this.particles.ring(pack.x, 0.2, pack.z, PACK_META[pack.type].color, 14, 0.7, 2.0, { life: 0.55, size: 0.34 });
      this.particles.burst(pack.x, 0.4, pack.z, '#f0dfba', 8, { speed: 1.4, life: 0.5, size: 0.3, up: 0.5, gravity: 1.4 });
    }
    audio.play('land');
    pack.marker.classList.add('landed');
    if (!this.power.autoOpen && !silent) {
      pushToast({
        title: `${PACK_META[pack.type].label} landed`,
        message: 'Tap the pack on the field to open it.',
        tone: 'pack',
        icon: PACK_META[pack.type].icon,
      });
    }
    this.publishHud(true);
  }

  private removePack(index: number): PackEntity | null {
    const pack = this.packs[index];
    if (!pack) return null;
    this.packs.splice(index, 1);
    this.packGroup.remove(pack.visual.group);
    const hi = this.packHitboxes.indexOf(pack.hitbox);
    if (hi >= 0) this.packHitboxes.splice(hi, 1);
    if (pack.marker.parentElement) pack.marker.parentElement.removeChild(pack.marker);
    return pack;
  }

  private clearPacks(): void {
    for (let i = this.packs.length - 1; i >= 0; i--) this.removePack(i);
    this.packs = [];
    this.packHitboxes = [];
    if (this.markersEl) this.markersEl.innerHTML = '';
    while (this.packGroup.children.length > 0) this.packGroup.remove(this.packGroup.children[0]);
  }

  private rollTroop(packType: TroopPackType, extraRarityBonus = 0): TroopDef {
    const pool = TROOPS.filter((t) => t.pack === packType && troopUnlocked(t, this.power.unlockedTroops));
    const rarities = Array.from(new Set(pool.map((t) => t.rarity)));
    // A Folium pull is possible in every pack that has at least one card.
    if (pool.length > 0) rarities.push('folium');
    const weights = rarityWeightsForPack(packType, this.power.bonuses.rarityBonus + extraRarityBonus, rarities);
    const rarity = rollWeighted(weights).rarity;
    // Every card in a tier has the same chance. A Folium pull upgrades any one
    // card from the pack into its Folium form.
    const options = rarity === 'folium' ? pool : pool.filter((t) => t.rarity === rarity);
    const base = options[Math.floor(Math.random() * options.length)] ?? pool[0];
    if (!base) return TROOPS[0];
    return rarity === 'folium' ? FOLIUM_TROOP_BY_BASE[base.id] ?? base : base;
  }

  private openTroopPackGrant(type: TroopPackType, auto: boolean, extraRarityBonus = 0, source = 'field'): void {
    if (source !== 'test') void source;
    const def = this.rollTroop(type, extraRarityBonus);
    const meta = useMetaStore.getState();
    const isNew = !meta.discoveredTroops.includes(def.id);
    const armyFull = this.countLivingSoldiers() >= this.power.armyCap;
    let convertedDiamonds = 0;
    if (armyFull) {
      convertedDiamonds = this.awardDiamonds(ARMY_FULL_DIAMONDS[def.rarity] ?? 2, 'army');
    } else {
      this.spawnSoldier(def);
    }
    const packDiamonds = this.awardDiamonds(PACK_DIAMONDS[type] + this.power.bonuses.packDiamondBonus, 'packs');
    const folium = this.awardFolium(CARD_FOLIUM[def.rarity] ?? 0, 'cards');
    this.updateMeta((m) => {
      m.stats.totalPacksOpened += 1;
      m.stats.packsByType[type] += 1;
      if (isNew) m.discoveredTroops.push(def.id);
    });
    this.run.ledger.packs += 1;
    this.run.packsOpenedThisRun += 1;
    let milestone = false;
    if (isNew) {
      this.awardDiamonds(6, 'collection');
      const unique = useMetaStore.getState().discoveredTroops.length;
      if (unique > 0 && unique % 5 === 0) {
        this.awardDiamonds(15, 'collection');
        milestone = true;
      }
    }
    this.progressDirty = true;
    this.checkAutoUnlocks('pack');

    if (auto) {
      const parts: string[] = [];
      if (armyFull) parts.push(`${def.name} → +${convertedDiamonds.toFixed(1)} diamonds (army full)`);
      else parts.push(`${def.name} joined your army`);
      if (isNew) parts.push('New card!');
      if (milestone) parts.push('Collection milestone +15 diamonds');
      pushToast({
        title: `${PACK_META[type].short} Pack opened`,
        message: parts.join(' · '),
        tone: def.rarity === 'folium' ? 'folium' : def.rarity === 'legendary' ? 'epic' : 'pack',
        icon: PACK_META[type].icon,
      });
      audio.play(def.rarity === 'folium' || def.rarity === 'legendary' ? 'openLegendary' : def.rarity === 'rare' ? 'openRare' : 'open');
    } else {
      audio.play(def.rarity === 'folium' || def.rarity === 'legendary' ? 'openLegendary' : def.rarity === 'rare' ? 'openRare' : 'open');
    }

    this.saveRunSnapshot();
    this.publishHud(true);

    if (!auto) {
      const reveal: RevealState = {
        kind: 'troop',
        troopId: def.id,
        packType: type,
        isNew,
        converted: armyFull,
        convertedDiamonds: Math.round(convertedDiamonds * 10) / 10,
        packDiamonds: Math.round(packDiamonds * 10) / 10,
        folium: Math.round(folium * 10) / 10,
      };
      useUiStore.getState().openReveal(reveal);
    }
  }

  openPack(uid: number, auto = false): boolean {
    const index = this.packs.findIndex((p) => p.uid === uid);
    if (index < 0) return false;
    const pack = this.packs[index];
    if (pack.state !== 'landed') return false;
    if (this.run.summary) return false;
    this.removePack(index);
    const { type, rarityBonus } = pack;
    this.openTroopPackGrant(type, auto, rarityBonus);
    return true;
  }

  openNextPack(type?: TroopPackType): boolean {
    const pack = this.packs.find((p) => p.state === 'landed' && (!type || p.type === type));
    if (!pack) {
      audio.play('error');
      return false;
    }
    return this.openPack(pack.uid, false);
  }

  private openRelicPackGrant(): void {
    const def = this.rollRelic();
    const meta = useMetaStore.getState();
    const isNew = !meta.ownedRelics.includes(def.id);
    let dupeFolium = 0;
    if (isNew) {
      this.updateMeta((m) => { m.ownedRelics.push(def.id); });
      this.awardDiamonds(6, 'collection');
      const count = useMetaStore.getState().ownedRelics.length;
      if (count > 0 && count % 10 === 0) this.awardDiamonds(20, 'collection');
    } else {
      dupeFolium = this.awardFolium(DUPLICATE_FOLIUM[def.rarity] ?? 3, 'relics');
    }
    this.checkAutoUnlocks('relic');
    const canEquipNow = isNew && useMetaStore.getState().equippedRelics.length < this.power.relicSlots;
    audio.play(def.rarity === 'legendary' ? 'openLegendary' : def.rarity === 'rare' ? 'openRare' : 'open');
    useUiStore.getState().openReveal({
      kind: 'relic',
      relicId: def.id,
      isNew,
      dupeFolium: Math.round(dupeFolium * 10) / 10,
      canEquipNow,
    });
    this.publishHud(true);
  }

  private rollRelic() {
    const weights = relicRarityWeights(this.power.bonuses.relicDropBonus);
    const rarity = rollWeighted(weights).rarity;
    const pool = RELICS.filter((r) => r.rarity === rarity);
    return pool[Math.floor(Math.random() * pool.length)] ?? RELICS[0];
  }

  openRelicPack(): boolean {
    if (!this.power.relicVaultUnlocked) {
      audio.play('error');
      pushToast({ title: 'Relic Vault sealed', message: 'Prestige once to unlock Relic Packs.', tone: 'info', icon: 'vault' });
      return false;
    }
    if (useMetaStore.getState().relicPacks <= 0) {
      audio.play('error');
      return false;
    }
    this.updateMeta((m) => {
      m.relicPacks -= 1;
      m.stats.totalRelicsOpened += 1;
      m.stats.totalPacksOpened += 1;
      m.stats.packsByType.relic += 1;
    });
    this.run.ledger.packs += 1;
    this.run.packsOpenedThisRun += 1;
    this.openRelicPackGrant();
    return true;
  }

  equipRelic(id: string): boolean {
    const relic = RELIC_BY_ID[id];
    if (!relic) return false;
    const meta = useMetaStore.getState();
    if (!meta.ownedRelics.includes(id) || meta.equippedRelics.includes(id)) return false;
    if (meta.equippedRelics.length >= this.power.relicSlots) {
      audio.play('error');
      pushToast({ title: 'Relic slots full', message: 'Unequip a relic before equipping another.', tone: 'info', icon: 'gem' });
      return false;
    }
    this.updateMeta((m) => { m.equippedRelics.push(id); });
    this.refreshPowerAndArmy();
    audio.play('equip');
    return true;
  }

  unequipRelic(id: string): boolean {
    const meta = useMetaStore.getState();
    if (!meta.equippedRelics.includes(id)) return false;
    this.updateMeta((m) => { m.equippedRelics = m.equippedRelics.filter((r) => r !== id); });
    this.refreshPowerAndArmy();
    audio.play('click');
    return true;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Shop actions
  // ───────────────────────────────────────────────────────────────────────────

  private generateDeals(): ShopDeal[] {
    const p = this.power;
    const pool: PackType[] = [...p.unlockedPacks];
    if (p.relicVaultUnlocked) pool.push('relic');
    const deals: ShopDeal[] = [];
    const b = p.bonuses;
    for (let i = 0; i < p.shopDealSlots; i++) {
      const packType = pool[Math.floor(Math.random() * pool.length)];
      const discount = clamp(0.28 + Math.random() * 0.17 + b.refreshBonus * 0.18, 0.2, 0.72);
      const rarityBonus = Math.round((0.07 + Math.random() * 0.05 + b.refreshBonus * 0.12) * 100) / 100;
      deals.push({
        id: this.run.nextDealId++,
        kind: 'pack',
        packType,
        discount: Math.round(discount * 100) / 100,
        rarityBonus,
        sold: false,
      });
    }
    return deals;
  }

  private rackError(): void {
    audio.play('error');
    pushToast({ title: 'Pack rack is full', message: 'Open a pack on the field before buying another.', tone: 'info', icon: 'package' });
  }

  buyPack(type: PackType, dealId?: number): boolean {
    if (!this.run.active || this.run.summary) return false;
    const p = this.power;
    if (type === 'relic') {
      if (!p.relicVaultUnlocked) {
        audio.play('error');
        return false;
      }
      let price = p.packCosts.relic;
      const deal = dealId !== undefined ? this.run.deals.find((d) => d.id === dealId) : undefined;
      if (dealId !== undefined) {
        if (!deal || deal.sold || deal.packType !== 'relic') return false;
        price = Math.max(1, Math.round(price * (1 - deal.discount)));
      }
      if (this.run.gold < price) {
        audio.play('error');
        pushToast({ title: 'Not enough gold', message: `You need ${price} gold for this Relic Pack.`, tone: 'gold', icon: 'coins' });
        return false;
      }
      this.run.gold -= price;
      if (deal) deal.sold = true;
      this.updateMeta((m) => { m.relicPacks += 1; });
      audio.play('buy');
      pushToast({ title: 'Relic Pack stored', message: 'Open it from the Relic Vault tab.', tone: 'epic', icon: 'vault' });
      this.saveRunSnapshot();
      this.publishHud(true);
      return true;
    }
    if (!p.unlockedPacks.includes(type)) {
      audio.play('error');
      return false;
    }
    if (this.packs.length >= p.maxPacks) {
      this.rackError();
      return false;
    }
    let price = p.packCosts[type];
    let extraRarity = 0;
    const deal = dealId !== undefined ? this.run.deals.find((d) => d.id === dealId) : undefined;
    if (dealId !== undefined) {
      if (!deal || deal.sold || deal.packType !== type) return false;
      price = Math.max(1, Math.round(price * (1 - deal.discount)));
      extraRarity = deal.rarityBonus;
    }
    if (this.run.gold < price) {
      audio.play('error');
      pushToast({ title: 'Not enough gold', message: `You need ${price} gold for this pack.`, tone: 'gold', icon: 'coins' });
      return false;
    }
    this.run.gold -= price;
    if (deal) deal.sold = true;
    this.spawnPack(type, 'shop', extraRarity);
    audio.play('buy');
    if (deal) pushToast({ title: 'Deal claimed', message: `A discounted ${PACK_META[type].label} is on its way.`, tone: 'gold', icon: 'coins' });
    this.saveRunSnapshot();
    this.publishHud(true);
    return true;
  }

  buyDeal(dealId: number): boolean {
    const deal = this.run.deals.find((d) => d.id === dealId);
    if (!deal || deal.sold) return false;
    return this.buyPack(deal.packType, dealId);
  }

  refreshDeals(): boolean {
    if (!this.run.active || this.run.summary) return false;
    if (this.run.gold < RUN_UPGRADE_REFRESH_COST) {
      audio.play('error');
      pushToast({ title: 'Not enough gold', message: `A refresh costs ${RUN_UPGRADE_REFRESH_COST} gold.`, tone: 'gold', icon: 'coins' });
      return false;
    }
    this.run.gold -= RUN_UPGRADE_REFRESH_COST;
    this.run.refreshCount += 1;
    this.run.deals = this.generateDeals();
    audio.play('buy');
    this.saveRunSnapshot();
    this.publishHud(true);
    return true;
  }

  buyRunUpgrade(id: 'fortify' | 'drill' | 'rations'): boolean {
    if (!this.run.active || this.run.summary) return false;
    const def = RUN_UPGRADE_BY_ID[id];
    if (!def) return false;
    const rank = this.run.upgrades[id];
    if (rank >= def.costs.length) {
      audio.play('error');
      return false;
    }
    const cost = def.costs[rank];
    if (this.run.gold < cost) {
      audio.play('error');
      pushToast({ title: 'Not enough gold', message: `You need ${cost} gold for ${def.name}.`, tone: 'gold', icon: 'coins' });
      return false;
    }
    this.run.gold -= cost;
    this.run.upgrades[id] = rank + 1;
    if (id === 'fortify') {
      this.run.townMaxHp += FORTIFY_HP;
      this.run.townHp = Math.min(this.run.townMaxHp, this.run.townHp + FORTIFY_HP);
      if (this.particles) this.particles.ring(0, 0.8, 3.6, '#ffd58a', 18, 1.5, 3.4, { life: 0.7, size: 0.42 });
    } else if (id === 'drill') {
      this.recalcSoldiers();
    } else if (id === 'rations') {
      this.recalcSoldiers();
      for (const s of this.soldiers) if (s.alive) s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.15);
      if (this.particles) this.particles.burst(0, 1.3, 4.6, '#8fe7b0', 16, { speed: 2.2, life: 0.7, size: 0.4 });
    }
    audio.play('buy');
    this.saveRunSnapshot();
    this.publishHud(true);
    return true;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Skill tree & Folium
  // ───────────────────────────────────────────────────────────────────────────

  purchaseSkill(nodeId: string): boolean {
    const node = SKILL_NODE_BY_ID[nodeId];
    if (!node) return false;
    const meta = useMetaStore.getState();
    const status = getNodeStatus(node, meta, this.power);
    if (status.owned) return false;
    if (status.isAuto) {
      if (status.autoReady) {
        this.flushProgress();
        this.checkAutoUnlocks('purchase');
      } else {
        audio.play('error');
      }
      return false;
    }
    if (!status.prereqsMet) {
      audio.play('error');
      const missing = node.requires.map((r) => SKILL_NODE_BY_ID[r]?.name ?? r).join(', ');
      pushToast({ title: 'Oath prerequisite missing', message: `Unlock ${missing} first.`, tone: 'info', icon: 'lock' });
      return false;
    }
    if (!status.prestigeMet) {
      audio.play('error');
      pushToast({ title: 'Prestige required', message: `Reach Prestige ${node.requiresPrestige} to swear this oath.`, tone: 'epic', icon: 'landmark' });
      return false;
    }
    if (!status.affordable) {
      audio.play('error');
      const need: string[] = [];
      if (meta.diamonds < node.costDiamonds) need.push(`${Math.ceil(node.costDiamonds - meta.diamonds)} more diamonds`);
      if (meta.folium < node.costFolium) need.push(`${Math.ceil(node.costFolium - meta.folium)} more Folium`);
      pushToast({ title: 'Cannot swear this oath yet', message: need.join(' and ') + '.', tone: 'info', icon: 'gem' });
      return false;
    }
    this.updateMeta((m) => {
      m.diamonds -= node.costDiamonds;
      m.folium -= node.costFolium;
      m.skillNodes[nodeId] = true;
    });
    this.refreshPowerAndArmy();
    audio.play('buy');
    if (node.unlockPack) {
      const packLabel = PACK_META[node.unlockPack].label;
      pushToast({
        title: `${node.name} sworn`,
        message: `${packLabel}s are unlocked. ${PACK_META[node.unlockPack].spawner ?? 'New packs'} will now deliver them.`,
        tone: 'epic',
        icon: 'landmark',
      });
    } else if (node.unlockTroop) {
      const troop = TROOP_BY_ID[node.unlockTroop];
      pushToast({ title: `${node.name} sworn`, message: `${troop?.name ?? 'A new champion'} can now appear in ${PACK_META[troop?.pack ?? 'basic'].label}s.`, tone: 'epic', icon: 'sword' });
    }
    this.checkAutoUnlocks('purchase');
    this.publishHud(true);
    return true;
  }

  purchaseFoliumUpgrade(id: string): boolean {
    const def = FOLIUM_UPGRADE_BY_ID[id];
    if (!def) return false;
    const meta = useMetaStore.getState();
    if (!meta.foliumUnlocked && meta.prestige <= 0) {
      audio.play('error');
      pushToast({ title: 'The grave is still sleeping', message: 'Complete 3 waves to awaken the graveyard and open the Folium market.', tone: 'info', icon: 'landmark' });
      return false;
    }
    const rank = meta.foliumUpgrades[id] ?? 0;
    if (rank >= def.maxRank) {
      audio.play('error');
      return false;
    }
    const cost = foliumUpgradeCost(def, rank);
    if (meta.folium < cost) {
      audio.play('error');
      pushToast({ title: 'Not enough Folium', message: `${def.name} needs ${cost} Folium.`, tone: 'folium', icon: 'gem' });
      return false;
    }
    this.updateMeta((m) => {
      m.folium -= cost;
      m.foliumUpgrades[id] = rank + 1;
    });
    this.refreshPowerAndArmy();
    audio.play('buy');
    this.checkAutoUnlocks('folium');
    this.publishHud(true);
    return true;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Prestige + run lifecycle
  // ───────────────────────────────────────────────────────────────────────────

  prestige(): boolean {
    const meta = useMetaStore.getState();
    if (meta.graveDiamonds < 3) {
      audio.play('error');
      return false;
    }
    const preview = prestigeRewardPreview(meta, this.power);
    this.updateMeta((m) => {
      m.prestige += 1;
      m.graveDiamonds = 0;
      m.foliumUnlocked = true;
      // Folium and Folium-bought oaths are kept. Diamonds and every oath bought
      // with diamonds are reset; the new life starts with the Prestige reward only.
      m.folium += preview.folium;
      m.diamonds = preview.diamonds;
      const kept: Record<string, true> = {};
      for (const id of Object.keys(m.skillNodes)) {
        const node = SKILL_NODE_BY_ID[id];
        if (!node || node.costFolium > 0 || node.mission || node.autoGrant) kept[id] = true;
      }
      m.skillNodes = kept;
      m.stats.totalPrestiges += 1;
      m.stats.totalFoliumEarned += preview.folium;
      m.stats.totalDiamondsEarned += preview.diamonds;
      m.runBonusGold = 0;
    });
    this.power = computePower(useMetaStore.getState());
    this.refreshWorldState(true);
    this.checkAutoUnlocks('prestige');
    this.refreshPowerAndArmy();
    audio.play('prestige');
    const after = this.power;
    const result: PrestigeResult = {
      newPrestige: preview.nextPrestige,
      foliumGained: preview.folium,
      diamondsGained: preview.diamonds,
      relicPacksUnlocked: preview.nextPrestige >= 1,
      diamondMult: after.diamondMult,
      foliumMult: after.foliumMult,
      enemyHpMult: after.enemyHpMult,
    };
    useUiStore.setState({ panel: null, reveal: null });
    this.missionQueue = [];
    useUiStore.getState().setMissionPopup(null);
    this.startNewRun();
    useUiStore.getState().showPrestige(result);
    this.publishHud(true);
    return true;
  }

  continueOvertime(): void {
    if (!this.run.summary || this.run.summary.kind !== 'complete') return;
    const nextIndex = this.run.waveIndex + 1;
    this.run.summary = null;
    this.run.runComplete = true;
    audio.play('panel');
    this.startWave(nextIndex);
    this.publishHud(true);
  }

  startNewRun(): void {
    if (!this.mounted) return;
    const meta = useMetaStore.getState();
    this.power = computePower(meta);
    const allowance = this.power.startGoldAllowance;
    const carried = meta.runBonusGold;
    if (carried > 0) this.updateMeta((m) => { m.runBonusGold = 0; });
    this.clearActors();
    this.clearPacks();
    this.clearProjectiles();
    this.dying = [];
    this.missionQueue = [];
    this.tapCooldownTimer = 0;
    this.run = createEngineRun();
    this.run.active = true;
    this.run.waveIndex = 0;
    this.run.pendingWaveIndex = 0;
    this.run.gold = allowance + carried;
    this.run.goldStartAllowance = allowance;
    this.run.goldCarried = carried;
    this.run.townMaxHp = this.power.townMaxHp;
    this.run.townHp = this.power.townMaxHp;
    this.run.elapsed = 0;
    this.run.nextTimeDiamondAt = TIME_DIAMOND_INTERVAL;
    this.run.deals = this.generateDeals();
    this.run.banner = null;
    this.run.bannerTimer = 0;
    this.run.summary = null;
    this.run.spawners = {
      basic: { nextAt: 2.2 },
      advanced: { nextAt: 4.2 },
      magic: { nextAt: 5.0 },
      elite: { nextAt: 5.8 },
    };
    this.updateMeta((m) => { m.stats.totalRunsPlayed += 1; m.activeRun = null; });
    this.refreshWorldState(true);
    // Greyhaven always fields a small standing watch so the first seconds of a
    // run are never lost while the player is still reading the field. Oathbound
    // and signal fire upgrades add more guards on top.
    const guards = 2 + Math.max(0, Math.round(this.power.bonuses.startGuards));
    for (let i = 0; i < guards; i++) {
      this.spawnSoldier(TROOP_BY_ID.watchman, true);
    }
    audio.play('panel');
    this.startWave(0);
    if (carried > 0) {
      pushToast({
        title: `Run ${this.power ? meta.stats.totalRunsPlayed + 1 : ''} begins`,
        message: `Royal Grant added: ${carried} gold. Starting purse is ${allowance + carried} (${allowance} allowance + ${carried} grant).`,
        tone: 'gold',
        icon: 'coins',
      });
    }
    this.runSaveTimer = 5;
    this.saveRunSnapshot();
    this.publishHud(true);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Run in progress: save and restore
  // ───────────────────────────────────────────────────────────────────────────

  private buildRunSnapshot(): SavedRun | null {
    const r = this.run;
    if (!r.active || r.summary || !this.mounted) return null;
    const soldiers: SavedRunSoldier[] = [];
    for (const s of this.soldiers) {
      if (s.alive) soldiers.push({ troopId: s.def.id, hp: Math.max(1, s.hp) });
    }
    const packs: SavedRunPack[] = [];
    for (const p of this.packs) {
      if (p.state === 'landed') packs.push({ type: p.type });
    }
    return {
      v: 1,
      waveIndex: Math.max(0, Math.floor(r.waveIndex)),
      runComplete: r.runComplete,
      elapsed: Math.max(0, r.elapsed),
      gold: Math.max(0, r.gold),
      goldStartAllowance: Math.max(0, r.goldStartAllowance),
      goldCarried: Math.max(0, r.goldCarried),
      townHp: clamp(r.townHp, 1, Math.max(1, r.townMaxHp)),
      townMaxHp: Math.max(1, r.townMaxHp),
      upgrades: { ...r.upgrades },
      deals: r.deals.map((d) => ({ ...d })),
      nextDealId: r.nextDealId,
      refreshCount: r.refreshCount,
      ledger: {
        ...r.ledger,
        diamondBySource: { ...r.ledger.diamondBySource },
        foliumBySource: { ...r.ledger.foliumBySource },
        goldBySource: { ...r.ledger.goldBySource },
      },
      soldiers,
      packs,
      nextTimeDiamondAt: r.nextTimeDiamondAt,
      foliumKillAccum: r.foliumKillAccum,
      goldLootAccum: r.goldLootAccum,
      packsOpenedThisRun: r.packsOpenedThisRun,
      runRewardGold: r.runRewardGold,
    };
  }

  /** Save the run in progress into the meta save. Immediate also writes localStorage at once. */
  saveRunSnapshot(immediate = false): void {
    const snapshot = this.buildRunSnapshot();
    const current = useMetaStore.getState().activeRun ?? null;
    if (snapshot === null && current === null) return;
    this.updateMeta((m) => { m.activeRun = snapshot; });
    if (immediate) saveMetaNow(useMetaStore.getState());
  }

  private restoreOrStartRun(): void {
    const saved = normalizeSavedRun(useMetaStore.getState().activeRun);
    if (saved) {
      this.restoreRun(saved);
    } else {
      this.startNewRun();
    }
  }

  private restoreRun(saved: SavedRun): void {
    const meta = useMetaStore.getState();
    this.power = computePower(meta);
    this.clearActors();
    this.clearPacks();
    this.clearProjectiles();
    this.dying = [];
    this.missionQueue = [];
    this.tapCooldownTimer = 0;
    this.run = createEngineRun();
    const r = this.run;
    r.active = true;
    r.waveIndex = Math.max(0, Math.floor(saved.waveIndex));
    r.pendingWaveIndex = r.waveIndex;
    r.wavePhase = 'spawning';
    r.waveTime = 0;
    r.waveDuration = WAVE_DURATION;
    r.bossSpawned = false;
    r.boss = null;
    r.elapsed = Math.max(0, saved.elapsed);
    r.nextTimeDiamondAt = Math.max(r.elapsed + 1, saved.nextTimeDiamondAt);
    r.gold = Math.max(0, saved.gold);
    r.goldStartAllowance = Math.max(0, saved.goldStartAllowance);
    r.goldCarried = Math.max(0, saved.goldCarried);
    r.townMaxHp = Math.max(1, saved.townMaxHp);
    r.townHp = clamp(saved.townHp, 1, r.townMaxHp);
    r.upgrades = { ...r.upgrades, ...saved.upgrades };
    r.deals = saved.deals.map((d) => ({ ...d }));
    r.nextDealId = Math.max(1, saved.nextDealId, ...r.deals.map((d) => d.id + 1));
    r.refreshCount = saved.refreshCount;
    r.ledger = {
      ...saved.ledger,
      diamondBySource: { ...saved.ledger.diamondBySource },
      foliumBySource: { ...saved.ledger.foliumBySource },
      goldBySource: { ...saved.ledger.goldBySource },
    };
    r.runComplete = saved.runComplete;
    r.runRewardGold = saved.runRewardGold;
    r.foliumKillAccum = saved.foliumKillAccum;
    r.goldLootAccum = saved.goldLootAccum;
    r.packsOpenedThisRun = saved.packsOpenedThisRun;
    r.summary = null;
    r.banner = null;
    r.bannerTimer = 0;
    r.spawners = {
      basic: { nextAt: r.elapsed + 2.2 },
      advanced: { nextAt: r.elapsed + 4.2 },
      magic: { nextAt: r.elapsed + 5.0 },
      elite: { nextAt: r.elapsed + 5.8 },
    };
    this.refreshWorldState(true);

    const restored: Array<{ unit: SoldierUnit; hp: number }> = [];
    for (const s of saved.soldiers) {
      const def = TROOP_BY_ID[s.troopId];
      if (!def) continue;
      const unit = this.spawnSoldier(def, true);
      unit.spawnAnim = 1;
      restored.push({ unit, hp: s.hp });
    }
    for (const { unit, hp } of restored) unit.hp = clamp(hp, 1, unit.maxHp);

    for (const p of saved.packs) {
      const pack = this.spawnPack(p.type, STRUCTURE_BY_PACK[p.type]);
      if (pack) this.landPack(pack, true);
    }

    this.startWave(r.waveIndex, true);
    this.run.nextTimeDiamondAt = Math.max(this.run.elapsed + 1, saved.nextTimeDiamondAt);
    this.runSaveTimer = 5;
    this.saveRunSnapshot();
    pushToast({
      title: 'Run restored',
      message: `${waveDisplayLabel(r.waveIndex)} continues from the start of the wave.`,
      tone: 'info',
      icon: 'rotate',
    });
    this.publishHud(true);
  }

  resetAllProgress(): void {
    resetMeta();
    audio.setSettings(true, true);
    this.power = computePower(useMetaStore.getState());
    this.missionQueue = [];
    this.graveSignature = '';
    useUiStore.getState().resetUi();
    this.refreshWorldState(true);
    this.startNewRun();
    pushToast({ title: 'Progress reset', message: 'A fresh ledger, a fresh oath. Greyhaven awaits.', tone: 'info', icon: 'scrolltext' });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Combat: clearing, simulation, spawning, soldiers, enemies
  // ───────────────────────────────────────────────────────────────────────────

  private clearProjectiles(): void {
    for (const p of this.projectiles) {
      if (p.active) {
        p.active = false;
        if (p.mesh) {
          p.mesh.visible = false;
          (this.projectilePool[p.style] ??= []).push(p.mesh);
        }
      }
    }
    this.projectiles = [];
  }

  private clearActors(): void {
    for (const s of this.soldiers) this.actorsGroup.remove(s.visual.wrapper);
    for (const e of this.enemies) this.actorsGroup.remove(e.visual.wrapper);
    for (const d of this.dying) this.actorsGroup.remove(d.wrapper);
    this.soldiers = [];
    this.enemies = [];
    this.dying = [];
    this.run.boss = null;
    this.clearProjectiles();
  }

  private setBanner(kicker: string, title: string, subtitle: string, tone: string, seconds: number): void {
    this.run.bannerKey += 1;
    this.run.banner = { kicker, title, subtitle, tone, key: this.run.bannerKey };
    this.run.bannerTimer = seconds;
  }

  private startWave(index: number, skipSave = false): void {
    const r = this.run;
    const meta = useMetaStore.getState();
    r.waveIndex = index;
    r.waveTime = 0;
    r.wavePhase = 'spawning';
    r.waveDuration = WAVE_DURATION;
    r.bossSpawned = false;
    r.boss = null;
    r.bossNotice = '';
    r.bossNoticeTimer = 0;
    r.spawnTimer = 0.9;
    r.nextTimeDiamondAt = r.elapsed + TIME_DIAMOND_INTERVAL;
    void meta;
    const boss = ENEMY_BY_ID[bossForWave(index)];
    const kicker = index < 3 ? 'DEFEND GREYHAVEN' : 'OVERTIME';
    const shortBoss = boss.name;
    this.setBanner(kicker, waveBannerTitle(index), `Hold the town for 60 seconds · then defeat ${shortBoss}`, index >= 3 ? 'overtime' : 'wave', 3.3);
    if (!skipSave) this.saveRunSnapshot();
    this.publishHud(true);
  }

  private startBossEncounter(): void {
    const r = this.run;
    if (r.bossSpawned || !r.active || r.summary) return;
    r.bossSpawned = true;
    r.wavePhase = 'boss';
    r.waveTime = r.waveDuration;
    r.bossNotice = '';
    r.bossNoticeTimer = 0;
    const bossKind = bossForWave(r.waveIndex);
    const def = ENEMY_BY_ID[bossKind];
    const scale = waveScaling(r.waveIndex, useMetaStore.getState().prestige);
    const angle = Math.random() * TWO_PI;
    const e = this.spawnEnemy(bossKind, {
      waveIndex: r.waveIndex,
      hpMult: scale.hpFactor,
      dmgMult: scale.dmgFactor,
      speedMult: scale.speedFactor,
      bossX: Math.cos(angle) * 16.0,
      bossZ: Math.sin(angle) * 16.0,
    });
    if (!e) return;
    r.boss = e;
    const abilityHint = (def.abilities ?? [])
      .filter((a) => a.type !== 'enrage')
      .map((a) => a.name)
      .join(' · ');
    const kicker = def.title ? def.title.toUpperCase() : 'WAVE BOSS';
    this.setBanner(kicker, def.name, abilityHint || 'The town must not fall', 'boss', 3.6);
    this.shake = Math.max(this.shake, 0.42);
    audio.play('boss');
    if (this.particles) {
      this.particles.ring(e.x, 0.4, e.z, '#ff9466', 26, 0.8, 5.5, { life: 0.8, size: 0.55 });
      this.particles.burst(e.x, 1.8, e.z, '#ffb066', 22, { speed: 4.2, life: 0.8, size: 0.55, up: 0.5 });
    }
    this.publishHud(true);
  }

  private spawnEnemy(
    kind: EnemyTypeId,
    opts: {
      waveIndex: number;
      hpMult: number;
      dmgMult: number;
      speedMult: number;
      summoned?: boolean;
      folium?: boolean;
      x?: number;
      z?: number;
      bossX?: number;
      bossZ?: number;
    },
  ): EnemyUnit | null {
    const base = ENEMY_BY_ID[kind];
    if (!base) return null;
    const isFolium = opts.folium ?? (!opts.summoned && rollFoliumForm(base.isBoss));
    const def = enemyFormDef(kind, isFolium);
    const hp = def.hp * opts.hpMult;
    const damage = def.dmg * opts.dmgMult;
    const speed = def.speed * opts.speedMult;
    let x: number;
    let z: number;
    if (opts.bossX !== undefined && opts.bossZ !== undefined) {
      x = opts.bossX;
      z = opts.bossZ;
    } else if (opts.x !== undefined && opts.z !== undefined) {
      x = opts.x;
      z = opts.z;
    } else {
      const pp = PORTAL_POSITIONS[Math.floor(Math.random() * PORTAL_POSITIONS.length)];
      const ang = Math.atan2(pp.z, pp.x) + (Math.random() - 0.5) * 0.22;
      const rad = 15.45 + Math.random() * 0.45;
      x = Math.cos(ang) * rad;
      z = Math.sin(ang) * rad;
    }
    const rangedStyle = def.role === 'ranged'
      ? (def.attackStyle ?? (def.look.weapon === 'bow' ? 'bow' : def.look.weapon === 'crossbow' ? 'crossbow' : def.look.weapon === 'chakram' ? 'chakram' : 'cast'))
      : 'melee';
    const visual = buildActorFromLook(def.look, { attackStyle: rangedStyle });
    visual.wrapper.position.set(x, 0.14, z);
    visual.wrapper.scale.setScalar(0.22);
    visual.wrapper.rotation.y = Math.atan2(-x, -z);
    this.actorsGroup.add(visual.wrapper);

    const enemy: EnemyUnit = {
      id: this.run.nextEntityId++,
      def,
      visual,
      hp,
      maxHp: hp,
      damage,
      speed,
      attackRange: def.atkRange,
      attackInterval: def.atkInterval,
      armor: def.armor,
      x,
      z,
      facing: Math.atan2(-x, -z),
      targetSoldier: null,
      targetTown: true,
      cooldown: 0.45 + Math.random() * 0.8,
      scanTimer: 0,
      attackAnim: 0,
      hitAnim: 0,
      walkPhase: Math.random() * 6,
      moving: false,
      alive: true,
      spawnAnim: 0,
      isBoss: def.isBoss,
      folium: isFolium,
      summoned: Boolean(opts.summoned),
      slowUntil: 0,
      slowFactor: 0,
      burnUntil: 0,
      burnDps: 0,
      burnTick: 0.5,
      enraged: false,
      abilityTimers: def.abilities ? def.abilities.map((a) => (a.type === 'enrage' ? Infinity : a.initial)) : [],
      enrageName: '',
      height: def.scale * 1.95,
      waveIndex: opts.waveIndex,
      name: def.name,
    };
    this.enemies.push(enemy);
    if (def.isBoss) this.run.boss = enemy;
    if (!opts.summoned) {
      if (this.particles) {
        const ringColor = isFolium ? '#ffd76a' : def.isBoss ? '#ff9466' : '#b07bff';
        this.particles.ring(x, 0.35, z, ringColor, def.isBoss ? 18 : 7, 0.5, def.isBoss ? 4.2 : 1.6, { life: 0.55, size: def.isBoss ? 0.5 : 0.34 });
      }
    }
    this.registerEnemyDiscovery(kind, isFolium);
    return enemy;
  }

  /** First meeting with an enemy form pays a one-time reward. */
  private registerEnemyDiscovery(kind: EnemyTypeId, folium: boolean): void {
    const id = enemyFormId(kind, folium);
    if (useMetaStore.getState().discoveredEnemies.includes(id)) return;
    this.updateMeta((m) => {
      if (!m.discoveredEnemies.includes(id)) m.discoveredEnemies.push(id);
    });
    const base = ENEMY_BY_ID[kind];
    const name = folium ? `Folium ${base.name}` : base.name;
    const diamonds = this.awardDiamonds(ENEMY_DISCOVERY_DIAMONDS, 'discoveries');
    const fol = folium ? this.awardFolium(FOLIUM_DISCOVERY_FOLIUM, 'discoveries') : 0;
    pushToast({
      title: folium ? 'Folium form discovered' : 'New enemy discovered',
      message: `${name} — +${diamonds.toFixed(1)} diamonds${fol > 0 ? ` and +${fol.toFixed(1)} Folium` : ''}`,
      tone: folium ? 'folium' : 'diamond',
      icon: folium ? 'sparkles' : 'skull',
    });
  }

  private findSoldierTarget(s: SoldierUnit): EnemyUnit | null {
    let best: EnemyUnit | null = null;
    let bestScore = Infinity;
    const acquire = Math.max(s.range + 3.2, 7.2);
    const acquireSq = acquire * acquire;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dSq = dist2(s.x, s.z, e.x, e.z);
      if (dSq > acquireSq) continue;
      let score = dSq;
      if (e.isBoss) score *= 0.8;
      const townDistSq = e.x * e.x + e.z * e.z;
      if (townDistSq < 81 && e.targetTown) score *= 0.82;
      if (score < bestScore) {
        bestScore = score;
        best = e;
      }
    }
    return best;
  }

  private spawnSoldier(def: TroopDef, silent = false): SoldierUnit {
    const stats = this.buildSoldierStats(def);
    const slot = this.run.nextSlot++;
    const angle = slot * 2.399963 + 0.65;
    const radius = 4.95 + (slot % 3) * 0.5;
    const postX = Math.cos(angle) * radius;
    const postZ = Math.sin(angle) * radius;
    const postAngle = Math.atan2(postX, postZ);
    const visual = buildTroopVisual(def);
    visual.wrapper.position.set(postX, 0.14, postZ);
    visual.wrapper.scale.setScalar(0.2);
    visual.wrapper.rotation.y = postAngle;
    this.actorsGroup.add(visual.wrapper);
    const unit: SoldierUnit = {
      ...stats,
      id: this.run.nextEntityId++,
      def,
      visual,
      hp: stats.maxHp,
      x: postX,
      z: postZ,
      postX,
      postZ,
      postAngle,
      facing: postAngle,
      target: null,
      cooldown: 0.25 + Math.random() * 0.35,
      scanTimer: Math.random() * 0.15,
      healTimer: stats.healInterval > 0 ? stats.healInterval * 0.5 : 0,
      attackAnim: 0,
      hitAnim: 0,
      walkPhase: Math.random() * 6,
      moving: false,
      alive: true,
      spawnAnim: 0,
      slot,
      lungeZ: 0,
    };
    this.soldiers.push(unit);
    if (!silent && this.particles) {
      const rc = RARITY_META[def.rarity].color;
      this.particles.ring(postX, 0.3, postZ, rc, 10, 0.35, 1.5, { life: 0.5, size: 0.34 });
      this.particles.burst(postX, 1.1, postZ, rc, 8, { speed: 1.9, life: 0.5, size: 0.36, up: 0.45 });
    }
    return unit;
  }

  private updateSoldiers(dt: number): void {
    for (const s of this.soldiers) {
      if (!s.alive) continue;
      s.spawnAnim = Math.min(1, s.spawnAnim + dt * 3.4);
      s.attackAnim = Math.max(0, s.attackAnim - dt / 0.36);
      s.hitAnim = Math.max(0, s.hitAnim - dt / 0.2);
      s.cooldown -= dt;
      if (s.regen > 0 && s.hp < s.maxHp) s.hp = Math.min(s.maxHp, s.hp + s.regen * dt);
      if (s.healPct > 0 && s.healInterval > 0) {
        s.healTimer -= dt;
        if (s.healTimer <= 0) {
          s.healTimer = s.healInterval;
          const rSq = s.healRadius * s.healRadius;
          let healedAny = false;
          for (const o of this.soldiers) {
            if (!o.alive || o.hp >= o.maxHp) continue;
            if (dist2(o.x, o.z, s.x, s.z) > rSq) continue;
            const before = o.hp;
            o.hp = Math.min(o.maxHp, o.hp + s.maxHp * s.healPct);
            if (o.hp > before) healedAny = true;
          }
          if (healedAny && this.particles) {
            this.particles.ring(s.x, 0.7, s.z, '#9ff0c0', 8, Math.min(1.2, s.healRadius * 0.35), 2.0, { life: 0.55, size: 0.38 });
          }
        }
      }

      s.scanTimer -= dt;
      if (s.scanTimer <= 0 || !s.target || !s.target.alive) {
        s.target = this.findSoldierTarget(s);
        s.scanTimer = 0.22 + Math.random() * 0.12;
      }
      const target = s.target && s.target.alive ? s.target : null;
      let moving = false;
      if (target) {
        const dx = target.x - s.x;
        const dz = target.z - s.z;
        const dist = Math.hypot(dx, dz) || 0.0001;
        s.facing = turnToward(s.facing, Math.atan2(dx, dz), dt * 12);
        const desired = s.range * 0.86 + target.height * 0.12;
        if (dist > desired) {
          const step = Math.min(s.moveSpeed * dt, dist - desired * 0.92);
          if (step > 0.0001) {
            s.x += (dx / dist) * step;
            s.z += (dz / dist) * step;
            moving = true;
            s.walkPhase += dt * s.moveSpeed * 2.35;
          }
        }
        if (dist <= s.range + target.height * 0.15 + 0.3 && s.cooldown <= 0) {
          s.cooldown = 1 / s.attackSpeed;
          s.attackAnim = 1;
          this.soldierAttack(s, target);
        }
      } else {
        const dx = s.postX - s.x;
        const dz = s.postZ - s.z;
        const dist = Math.hypot(dx, dz) || 0.0001;
        if (dist > 0.14) {
          const step = Math.min(s.moveSpeed * dt, dist);
          s.x += (dx / dist) * step;
          s.z += (dz / dist) * step;
          s.facing = turnToward(s.facing, Math.atan2(dx, dz), dt * 10);
          moving = true;
          s.walkPhase += dt * s.moveSpeed * 2.35;
        } else {
          s.facing = turnToward(s.facing, s.postAngle, dt * 5);
        }
      }
      // Keep soldiers on the island.
      const radSq = s.x * s.x + s.z * s.z;
      if (radSq > 14.8 * 14.8) {
        const rad = Math.sqrt(radSq);
        s.x = (s.x / rad) * 14.8;
        s.z = (s.z / rad) * 14.8;
      }
      s.moving = moving;
      animateActor(s.visual.rig, {
        time: this.ambientTime,
        moving,
        walkPhase: s.walkPhase,
        attack: s.attackAnim,
        hit: s.hitAnim,
      });
      const sc = 0.2 + 0.8 * easeOutBack(s.spawnAnim);
      s.visual.wrapper.position.set(s.x, 0.14, s.z);
      s.visual.wrapper.rotation.y = s.facing;
      s.visual.wrapper.scale.setScalar(sc);
    }
  }

  private scanEnemyTarget(e: EnemyUnit): void {
    // Nearest living soldier within the aggro radius, with tanks slightly preferred.
    // (Body continues below; see loop.)
    const def = e.def;
    let aggro: number;
    if (def.role === 'ranged') aggro = e.attackRange + 1.0;
    else if (e.isBoss) aggro = 5.2;
    else aggro = 4.6;
    const aggroSq = aggro * aggro;
    let best: SoldierUnit | null = null;
    let bestScore = Infinity;
    for (const s of this.soldiers) {
      if (!s.alive) continue;
      const dSq = dist2(s.x, s.z, e.x, e.z);
      if (dSq > aggroSq) continue;
      const score = dSq - (s.def.role === 'Tank' ? 0.45 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = s;
      }
    }
    e.targetSoldier = best;
    e.targetTown = best === null;
  }

  private updateBossEnrage(e: EnemyUnit): void {
    if (!e.isBoss || e.enraged || !e.def.enrageAt) return;
    if (e.hp / e.maxHp > e.def.enrageAt) return;
    e.enraged = true;
    const ab = e.def.abilities?.find((a) => a.type === 'enrage');
    e.enrageName = ab?.name ?? 'Enraged';
    this.run.bossNotice = `${e.enrageName}!`;
    this.run.bossNoticeTimer = 2.6;
    this.shake = Math.max(this.shake, 0.4);
    audio.play('boss');
    if (this.particles) {
      this.particles.ring(e.x, 0.5, e.z, '#ff7b45', 24, 0.7, 5.2, { life: 0.8, size: 0.55 });
      this.particles.burst(e.x, 1.8, e.z, '#ffb066', 20, { speed: 4.4, life: 0.8, size: 0.5, up: 0.5 });
    }
    this.publishHud(true);
  }

  private updateBossAbilities(e: EnemyUnit, dt: number): void {
    const abilities = e.def.abilities;
    if (!abilities) return;
    for (let i = 0; i < abilities.length; i++) {
      const ab = abilities[i];
      if (ab.type === 'enrage') continue;
      e.abilityTimers[i] -= dt;
      if (e.abilityTimers[i] <= 0) {
        const fired = this.tryBossAbility(e, ab);
        e.abilityTimers[i] = fired ? ab.cooldown : 0.75;
      }
    }
  }

  private tryBossAbility(e: EnemyUnit, ab: BossAbility): boolean {
    const now = this.run.elapsed;
    if (ab.type === 'slam') {
      const rSq = ab.radius * ab.radius;
      const nearby: SoldierUnit[] = [];
      for (const s of this.soldiers) {
        if (s.alive && dist2(s.x, s.z, e.x, e.z) <= rSq) nearby.push(s);
      }
      const nearTown = Math.hypot(e.x, e.z) <= ab.radius + 1.4;
      if (nearby.length === 0 && !nearTown) return false;
      e.attackAnim = 1;
      const dmg = e.damage * ab.mult * (e.enraged ? 1.08 : 1);
      this.run.bossNotice = `${ab.name}!`;
      this.run.bossNoticeTimer = 2.2;
      this.shake = Math.max(this.shake, 0.44);
      if (this.particles) {
        this.particles.ring(e.x, 0.3, e.z, '#ff8650', 28, ab.radius * 0.5, ab.radius * 1.9, { life: 0.65, size: 0.56, gravity: 1.2 });
        this.particles.burst(e.x, 0.9, e.z, '#c58bff', 20, { speed: 4.4, life: 0.7, size: 0.58, up: 0.5 });
      }
      audio.play('slam');
      for (const s of nearby) {
        const d = Math.hypot(s.x - e.x, s.z - e.z);
        const falloff = clamp(1 - (d / Math.max(0.1, ab.radius)) * 0.3, 0.65, 1);
        this.hurtSoldier(s, dmg * falloff);
      }
      if (nearTown) this.damageTown(dmg * 0.5, e.x, e.z, true);
      return true;
    }
    if (ab.type === 'summon') {
      let current = 0;
      for (const o of this.enemies) {
        if (o.alive && o.summoned && o.def.id === ab.kind) current++;
      }
      if (current >= ab.cap) return false;
      const n = Math.min(ab.count, ab.cap - current);
      const scale = waveScaling(e.waveIndex, useMetaStore.getState().prestige);
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * TWO_PI;
        const rad = 1.3 + Math.random() * 1.2;
        const x = clamp(e.x + Math.cos(ang) * rad, -15.5, 15.5);
        const z = clamp(e.z + Math.sin(ang) * rad, -15.5, 15.5);
        this.spawnEnemy(ab.kind, {
          waveIndex: e.waveIndex,
          hpMult: scale.hpFactor * 0.8,
          dmgMult: scale.dmgFactor * 0.85,
          speedMult: scale.speedFactor,
          summoned: true,
          x,
          z,
        });
      }
      this.run.bossNotice = `${ab.name}!`;
      this.run.bossNoticeTimer = 2.2;
      if (this.particles) {
        this.particles.ring(e.x, 0.3, e.z, '#b58cff', 20, 0.8, 3.6, { life: 0.65, size: 0.5 });
        this.particles.burst(e.x, 1.2, e.z, '#d8b7ff', 16, { speed: 3.2, life: 0.7, size: 0.46, up: 0.5 });
      }
      audio.play('openRare');
      this.publishHud(true);
      return true;
    }
    if (ab.type === 'bombard') {
      const style: ProjectileStyle = e.def.id === 'dread_colossus' ? 'boulder' : e.def.id === 'frost_sovereign' ? 'enemy_orb' : 'enemy_fire';
      const dmg = e.damage * ab.mult * (e.enraged ? 1.08 : 1);
      this.fireEnemyAtTown(e, style, dmg, ab.splashRadius * 0.8, 0.45, true, 1.35, 4.6);
      this.run.bossNotice = `${ab.name}!`;
      this.run.bossNoticeTimer = 2.2;
      this.shake = Math.max(this.shake, 0.18);
      void now;
      return true;
    }
    return false;
  }

  private enemyAttack(e: EnemyUnit): void {
    const def = e.def;
    e.attackAnim = 1;
    e.cooldown = e.attackInterval / (e.enraged ? 1.22 : 1);
    const dmg = e.damage * (e.enraged ? 1.08 : 1);
    if (def.role === 'ranged' && def.projectile) {
      const target = e.targetSoldier && e.targetSoldier.alive ? e.targetSoldier : null;
      const style: ProjectileStyle = def.projectile === 'arrow' ? 'enemy_arrow' : 'enemy_orb';
      if (target) {
        this.fireEnemyAtSoldier(e, target, style, dmg, def.splashRadius ?? 0, def.splashPct ?? 0);
      } else {
        this.fireEnemyAtTown(e, style, dmg, def.splashRadius ?? 0, def.splashPct ?? 0, false, 0, 0);
      }
      return;
    }
    const target = e.targetSoldier && e.targetSoldier.alive ? e.targetSoldier : null;
    if (target) {
      this.hurtSoldier(target, dmg);
      if (def.splashRadius && def.splashPct) {
        const rSq = def.splashRadius * def.splashRadius;
        for (const o of this.soldiers) {
          if (!o.alive || o === target) continue;
          if (dist2(o.x, o.z, target.x, target.z) <= rSq) this.hurtSoldier(o, dmg * def.splashPct);
        }
        if (this.particles) this.particles.ring(target.x, 0.3, target.z, '#ff9b6b', 10, 0.3, def.splashRadius * 1.6, { life: 0.4, size: 0.4 });
      }
      audio.play('hit');
    } else {
      this.damageTown(dmg, e.x, e.z);
    }
  }

  private updateEnemies(dt: number): void {
    const now = this.run.elapsed;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.spawnAnim = Math.min(1, e.spawnAnim + dt * 2.8);
      e.attackAnim = Math.max(0, e.attackAnim - dt / 0.38);
      e.hitAnim = Math.max(0, e.hitAnim - dt / 0.2);
      e.cooldown -= dt;
      if (e.slowUntil <= now) e.slowFactor = 0;
      if (e.burnUntil > now) {
        e.burnTick -= dt;
        if (e.burnTick <= 0) {
          e.burnTick += 0.5;
          e.hp -= e.burnDps * 0.5;
          e.hitAnim = Math.max(e.hitAnim, 0.5);
          if (this.particles) this.particles.burst(e.x, 0.8 + e.height * 0.25, e.z, '#ff9b3e', 2, { speed: 0.9, life: 0.35, size: 0.3, gravity: -0.6, up: 0.6 });
          if (e.hp <= 0) {
            this.killEnemy(e, 'burn');
            continue;
          }
        }
      } else if (e.burnDps > 0) {
        e.burnDps = 0;
      }
      this.updateBossEnrage(e);
      if (!e.alive) continue;

      e.scanTimer -= dt;
      const targetGone = !e.targetTown && (!e.targetSoldier || !e.targetSoldier.alive);
      if (e.scanTimer <= 0 || targetGone) {
        this.scanEnemyTarget(e);
        e.scanTimer = 0.3 + Math.random() * 0.14;
      }
      if (e.isBoss) this.updateBossAbilities(e, dt);

      const slowMult = e.slowUntil > now ? 1 - e.slowFactor : 1;
      const speed = e.speed * slowMult * (e.enraged ? 1.3 : 1);
      let moving = false;
      const targetSoldier = e.targetSoldier && e.targetSoldier.alive ? e.targetSoldier : null;
      if (targetSoldier) {
        const dx = targetSoldier.x - e.x;
        const dz = targetSoldier.z - e.z;
        const dist = Math.hypot(dx, dz) || 0.0001;
        e.facing = turnToward(e.facing, Math.atan2(dx, dz), dt * 7);
        const stopDist = e.attackRange * 0.82 + 0.15;
        if (dist > stopDist) {
          const step = Math.min(speed * dt, dist - stopDist);
          e.x += (dx / dist) * step;
          e.z += (dz / dist) * step;
          moving = true;
          e.walkPhase += dt * speed * 2.2;
        }
        if (dist <= e.attackRange + 0.3 && e.cooldown <= 0) this.enemyAttack(e);
      } else {
        const dx = -e.x;
        const dz = -e.z;
        const distTown = Math.hypot(dx, dz) || 0.0001;
        const ranged = e.def.role === 'ranged';
        const stopDist = ranged ? e.attackRange * 0.94 : TOWN_RADIUS + 0.28 + (e.isBoss ? 0.35 : 0);
        e.facing = turnToward(e.facing, Math.atan2(dx, dz), dt * 7);
        if (distTown > stopDist) {
          const step = Math.min(speed * dt, distTown - stopDist);
          e.x += (dx / distTown) * step;
          e.z += (dz / distTown) * step;
          moving = true;
          e.walkPhase += dt * speed * 2.2;
        }
        if (ranged) {
          if (distTown <= e.attackRange + 0.2 && e.cooldown <= 0) this.enemyAttack(e);
        } else if (distTown <= TOWN_RADIUS + 1.3 && e.cooldown <= 0) {
          this.enemyAttack(e);
        }
      }
      if (!e.alive) continue;
      e.moving = moving;
      animateActor(e.visual.rig, {
        time: this.ambientTime + (e.id % 7) * 0.21,
        moving,
        walkPhase: e.walkPhase,
        attack: e.attackAnim,
        hit: e.hitAnim,
      });
      const sc = 0.22 + 0.78 * easeOutBack(e.spawnAnim);
      e.visual.wrapper.scale.setScalar(sc);
      e.visual.wrapper.position.set(e.x, 0.14, e.z);
      e.visual.wrapper.rotation.y = e.facing;
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Damage, deaths, wave completion
  // ───────────────────────────────────────────────────────────────────────────

  private hitFromSoldier(s: SoldierUnit): AllyHit {
    return {
      damage: s.damage,
      critChance: s.critChance,
      critMult: s.critMult,
      bossDmg: this.power.bonuses.bossDmg,
      splashRadius: s.splashRadius,
      splashPct: s.splashPct,
      slowPct: s.slowPct,
      slowDuration: s.slowDuration,
      burnDps: s.burnDps,
      burnDuration: s.burnDuration,
      chainCount: s.chainCount,
      chainPct: s.chainPct,
      executeThreshold: s.executeThreshold,
      executeBonus: s.executeBonus,
    };
  }

  private allyStyle(s: SoldierUnit): ProjectileStyle {
    switch (s.def.look.weapon) {
      case 'bow': return 'arrow';
      case 'crossbow': return 'bolt';
      case 'chakram': return 'chakram';
      case 'ice_staff': return 'ice';
      case 'storm_staff': return 'storm';
      default: return 'orb';
    }
  }

  private soldierAttack(s: SoldierUnit, target: EnemyUnit): void {
    const hit = this.hitFromSoldier(s);
    const strikes = Math.random() < s.doubleChance ? 2 : 1;
    if (s.def.role === 'Ranged') {
      const style = this.allyStyle(s);
      for (let i = 0; i < strikes; i++) {
        if (!target.alive) break;
        this.fireAllyProjectile(s, target, style, hit);
      }
      return;
    }
    for (let i = 0; i < strikes; i++) {
      if (!target.alive) break;
      this.resolveAllyHit(hit, target, target.x, target.z);
    }
    audio.play('hit');
    if (this.particles) {
      this.particles.burst(target.x, 0.8 + target.height * 0.28, target.z, '#ffe0a3', 3, {
        speed: 2.2, life: 0.3, size: 0.28, up: 0.35,
      });
    }
  }

  private resolveAllyHit(hit: AllyHit, primary: EnemyUnit | null, ix: number, iz: number): void {
    const affected = new Map<EnemyUnit, number>();
    if (primary && primary.alive) affected.set(primary, 1);
    if (hit.splashRadius > 0) {
      const centerX = primary && primary.alive ? primary.x : ix;
      const centerZ = primary && primary.alive ? primary.z : iz;
      const rSq = hit.splashRadius * hit.splashRadius;
      for (const e of this.enemies) {
        if (!e.alive || e === primary) continue;
        if (dist2(e.x, e.z, centerX, centerZ) <= rSq) {
          affected.set(e, Math.max(affected.get(e) ?? 0, hit.splashPct));
        }
      }
      if (this.particles && (primary || affected.size > 0)) {
        this.particles.ring(centerX, 0.35, centerZ, '#ffdca3', 10, 0.25, hit.splashRadius * 1.5, { life: 0.45, size: 0.4 });
      }
    }
    if (primary && primary.alive && hit.chainCount > 0) {
      const chain = this.enemies
        .filter((e) => e.alive && e !== primary && dist2(e.x, e.z, primary.x, primary.z) <= 25)
        .sort((a, b) => dist2(a.x, a.z, primary.x, primary.z) - dist2(b.x, b.z, primary.x, primary.z))
        .slice(0, Math.max(0, Math.floor(hit.chainCount)));
      for (const e of chain) {
        affected.set(e, Math.max(affected.get(e) ?? 0, hit.chainPct));
        if (this.particles) {
          this.particles.ring(e.x, 0.8, e.z, '#ffe57a', 5, 0.2, 1.4, { life: 0.3, size: 0.35 });
        }
      }
    }
    if (affected.size === 0) return;
    for (const [enemy, mult] of affected) {
      if (!enemy.alive) continue;
      this.dealAllyDamage(enemy, hit.damage, hit, mult);
      if (!enemy.alive) continue;
      if (hit.slowPct > 0 && hit.slowDuration > 0) {
        enemy.slowUntil = Math.max(enemy.slowUntil, this.run.elapsed + hit.slowDuration);
        enemy.slowFactor = Math.max(enemy.slowFactor, hit.slowPct);
      }
      if (hit.burnDps > 0 && hit.burnDuration > 0) {
        if (enemy.burnUntil <= this.run.elapsed) enemy.burnTick = 0.5;
        enemy.burnDps = Math.max(enemy.burnDps, hit.burnDps);
        enemy.burnUntil = Math.max(enemy.burnUntil, this.run.elapsed + hit.burnDuration);
      }
    }
  }

  private dealAllyDamage(enemy: EnemyUnit, base: number, hit: AllyHit, mult = 1): void {
    if (!enemy.alive) return;
    let raw = base * mult;
    if (enemy.isBoss) raw *= 1 + hit.bossDmg;
    if (hit.executeThreshold > 0 && enemy.hp / enemy.maxHp <= hit.executeThreshold) raw *= 1 + hit.executeBonus;
    let crit = false;
    if (Math.random() < hit.critChance) {
      raw *= hit.critMult;
      crit = true;
    }
    raw *= 1 - clamp(enemy.armor, 0, 0.8);
    if (raw <= 0) return;
    enemy.hp -= raw;
    enemy.hitAnim = 1;
    if (this.particles && (crit || Math.random() < 0.5)) {
      this.particles.burst(enemy.x, 0.8 + enemy.height * 0.3, enemy.z, crit ? '#ffe66e' : '#ffe3aa', crit ? 5 : 2, {
        speed: crit ? 3.2 : 2.0, life: 0.35, size: crit ? 0.4 : 0.28, up: 0.35,
      });
    }
    if (enemy.hp <= 0) this.killEnemy(enemy, 'troops');
  }

  private hurtSoldier(s: SoldierUnit, raw: number): void {
    if (!s.alive) return;
    const dmg = raw * (1 - clamp(s.armor, 0, 0.75));
    s.hp -= dmg;
    s.hitAnim = 1;
    if (this.particles && Math.random() < 0.6) {
      this.particles.burst(s.x, 1.0, s.z, '#ffb29a', 2, { speed: 1.2, life: 0.3, size: 0.24, gravity: 1.5 });
    }
    if (s.hp <= 0) {
      s.alive = false;
      s.hp = 0;
      this.startDying(s.visual.wrapper, s.visual.rig, s.x, s.z, s.facing, 0.14, 0.75);
      if (this.particles) {
        this.particles.burst(s.x, 0.9, s.z, '#ffd9c2', 10, { speed: 2.2, life: 0.6, size: 0.36, up: 0.4 });
      }
      this.progressDirty = true;
    }
  }

  private damageTown(raw: number, srcX: number, srcZ: number, quiet = false): void {
    const r = this.run;
    if (!r.active || r.summary) return;
    const dmg = Math.max(0.5, raw * (1 - clamp(this.power.bonuses.townDR, 0, 0.65)));
    r.townHp = Math.max(0, r.townHp - dmg);
    this.hitFlash = Math.min(0.7, this.hitFlash + Math.min(0.35, 0.12 + (dmg / Math.max(100, r.townMaxHp)) * 2.5));
    this.shake = Math.max(this.shake, Math.min(0.55, 0.1 + dmg * 0.008));
    if (!quiet) {
      audio.play('townHit');
      if (this.particles) {
        const ang = Math.atan2(srcZ || 0.001, srcX || 0.001);
        this.particles.burst(Math.cos(ang) * 4.2, 1.4, Math.sin(ang) * 4.2, '#ffb066', 8, {
          speed: 2.2, life: 0.6, size: 0.42, up: 0.3,
        });
      }
    }
    if (r.townHp <= 0) {
      r.townHp = 0;
      this.defeatRun();
    }
  }

  private startDying(wrapper: THREE.Group, rig: ActorRig, x: number, z: number, facing: number, yOffset: number, duration: number): void {
    this.dying.push({ wrapper, rig, age: 0, duration, x, z, facing, yOffset });
  }

  private updateDying(dt: number): void {
    for (let i = this.dying.length - 1; i >= 0; i--) {
      const d = this.dying[i];
      d.age += dt;
      const k = clamp(d.age / d.duration, 0, 1);
      animateActor(d.rig, {
        time: this.ambientTime,
        moving: false,
        walkPhase: 0,
        attack: 0,
        hit: 1 - k,
        dead: easeOutCubic(k),
      });
      d.wrapper.position.set(d.x, d.yOffset - k * k * 0.16, d.z);
      d.wrapper.rotation.y = d.facing;
      d.wrapper.scale.setScalar(1 - k * 0.1);
      if (d.age >= d.duration) {
        this.actorsGroup.remove(d.wrapper);
        this.dying.splice(i, 1);
      }
    }
  }

  private killEnemy(enemy: EnemyUnit, source: string): void {
    if (!enemy.alive) return;
    enemy.alive = false;
    enemy.hp = 0;
    this.startDying(enemy.visual.wrapper, enemy.visual.rig, enemy.x, enemy.z, enemy.facing, 0.14, enemy.isBoss ? 1.8 : 0.7);
    this.run.ledger.enemies += 1;
    this.updateMeta((m) => { m.stats.totalEnemiesKilled += 1; });
    const burstColor = enemy.folium ? '#ffd76a' : enemy.isBoss ? '#ffb55a' : enemy.def.id === 'mage' ? '#d68cff' : '#ffd27a';
    if (this.particles) {
      this.particles.burst(enemy.x, 0.9 + enemy.height * 0.3, enemy.z, burstColor, enemy.isBoss ? 40 : 8, {
        speed: enemy.isBoss ? 5.5 : 2.4,
        life: enemy.isBoss ? 1.0 : 0.55,
        size: enemy.isBoss ? 0.65 : 0.36,
        up: 0.45,
        radius: enemy.isBoss ? 1.0 : 0.25,
      });
    }
    if (enemy.isBoss) {
      this.run.ledger.bosses += 1;
      this.updateMeta((m) => { m.stats.totalBossesKilled += 1; });
      const mult = (1 + Math.max(-0.8, this.power.bonuses.bossRewardBonus)) * (enemy.folium ? 1.5 : 1);
      const gold = this.awardGold(Math.max(1, Math.round((BOSS_GOLD[enemy.def.id] ?? 4) * mult)), 'bosses');
      const dia = this.awardDiamonds(5 * mult, 'bosses');
      const fol = this.awardFolium(2 * mult, 'bosses');
      if (this.run.boss === enemy) this.run.boss = null;
      this.run.bossNotice = '';
      this.run.bossNoticeTimer = 0;
      if (this.run.wavePhase === 'boss') {
        this.setBanner('BOSS DEFEATED', `${enemy.name} falls`, `+${Math.round(gold)} gold · +${dia.toFixed(1)} diamonds · +${fol.toFixed(1)} Folium`, 'boss', 3.0);
      }
      audio.play('victory');
      this.shake = Math.max(this.shake, 0.3);
      if (this.particles) {
        this.particles.ring(enemy.x, 0.4, enemy.z, '#ffd27a', 28, 0.6, 6.5, { life: 0.9, size: 0.6 });
      }
    } else if (!enemy.summoned) {
      this.run.goldLootAccum += enemy.def.goldLoot;
      while (this.run.goldLootAccum >= 1) {
        this.run.goldLootAccum -= 1;
        this.awardGold(1, 'loot');
      }
      this.run.foliumKillAccum += enemy.def.foliumValue;
      while (this.run.foliumKillAccum >= 1) {
        this.run.foliumKillAccum -= 1;
        this.awardFolium(1, 'kills');
      }
    }
    void source;
    this.progressDirty = true;
  }

  private checkWaveVictory(): void {
    const r = this.run;
    if (r.wavePhase !== 'boss' || !r.bossSpawned || r.summary) return;
    for (const e of this.enemies) if (e.alive) return;
    this.completeWave();
  }

  private completeWave(): void {
    const r = this.run;
    if (r.summary) return;
    const cleared = r.waveIndex;
    const meta = useMetaStore.getState();
    const before = meta.graveDiamonds;
    const wasUnlocked = meta.foliumUnlocked;
    const graveAfter = cleared < 3 && before < 3 ? before + 1 : before;
    const awakenedNow = graveAfter >= 3 && !wasUnlocked;
    this.updateMeta((m) => {
      m.stats.totalWavesCleared += 1;
      if (cleared >= 3) m.stats.bestOvertime = Math.max(m.stats.bestOvertime, cleared - 2);
      m.graveDiamonds = Math.min(3, graveAfter);
      if (graveAfter >= 3) m.foliumUnlocked = true;
    });
    r.ledger.waves += 1;
    const dia = this.awardDiamonds(cleared >= 3 ? 4 : 3, 'waves');
    const goldBase = 1 + this.power.bonuses.waveGoldBonus + (cleared >= 3 ? 1 : 0);
    const gold = this.awardGold(goldBase, 'waves');
    const fol = this.awardFolium(cleared >= 3 ? 1 : 0.5, 'waves');
    this.refreshWorldState();
    audio.play('waveClear');
    if (awakenedNow) {
      pushToast({
        title: 'Graveyard awakened',
        message: 'Prestige and Folium upgrades are now available. Tap the graveyard to enter.',
        tone: 'epic',
        icon: 'landmark',
      });
      if (this.particles) {
        this.particles.ring(GRAVEYARD_POS.x, 0.6, GRAVEYARD_POS.z, '#c9a6ff', 30, 1.2, 5.0, { life: 0.9, size: 0.55 });
        this.particles.burst(GRAVEYARD_POS.x, 2.8, GRAVEYARD_POS.z, '#e2ccff', 24, { speed: 3.4, life: 1.0, size: 0.5, up: 0.5 });
      }
    }
    if (cleared >= 2) {
      this.finishRun(cleared);
      return;
    }
    r.wavePhase = 'intermission';
    r.intermissionTimer = 3.4;
    r.pendingWaveIndex = cleared + 1;
    r.boss = null;
    r.bossNotice = '';
    r.bossNoticeTimer = 0;
    const graveGain = graveAfter - before;
    const graveText = graveGain > 0 ? `+${graveGain} graveyard diamond${graveGain > 1 ? 's' : ''} · ` : '';
    this.setBanner(`${waveBannerTitle(cleared).toUpperCase()} CLEARED`, 'The town holds', `${graveText}+${dia.toFixed(1)} diamonds · +${Math.round(gold)} gold · +${fol.toFixed(1)} Folium`, 'clear', 3.0);
    this.checkAutoUnlocks('wave');
    this.runSaveTimer = 5;
    this.saveRunSnapshot();
    this.publishHud(true);
  }

  private finishRun(clearedIndex: number): void {
    const r = this.run;
    if (r.summary) return;
    const meta = useMetaStore.getState();
    const runRewardGold = this.power.runCompleteGold;
    this.updateMeta((m) => {
      m.stats.totalRunsCompleted += 1;
      m.runBonusGold = runRewardGold;
      m.activeRun = null;
    });
    const latest = useMetaStore.getState();
    r.runComplete = true;
    r.runRewardGold = runRewardGold;
    r.summary = {
      kind: 'complete',
      prestige: meta.prestige,
      wavesCleared: clearedIndex + 1,
      overtimeCleared: Math.max(0, clearedIndex - 2),
      time: r.elapsed,
      diamonds: r.ledger.diamonds,
      folium: r.ledger.folium,
      packsOpened: r.packsOpenedThisRun,
      enemiesDefeated: r.ledger.enemies,
      bossesDefeated: r.ledger.bosses,
      goldEarned: r.ledger.gold,
      runRewardGold,
      graveDiamonds: latest.graveDiamonds,
      graveActive: latest.graveDiamonds >= 3,
      relicUnlocked: this.power.relicVaultUnlocked,
    };
    r.wavePhase = 'ended';
    r.waveTime = 0;
    r.boss = null;
    r.bossNotice = '';
    r.bossNoticeTimer = 0;
    for (const e of this.enemies) {
      if (e.alive) {
        e.alive = false;
        this.actorsGroup.remove(e.visual.wrapper);
      }
    }
    this.enemies = [];
    this.clearProjectiles();
    this.setBanner('RUN COMPLETE', 'Greyhaven stands', 'Three waves held. The realm remembers your name.', 'victory', 4.0);
    audio.play('victory');
    this.progressDirty = true;
    this.checkAutoUnlocks('run');
    this.publishHud(true);
  }

  private defeatRun(): void {
    const r = this.run;
    if (r.summary) return;
    const meta = useMetaStore.getState();
    const grant = Math.max(meta.runBonusGold, this.power.runCompleteGold);
    this.updateMeta((m) => {
      m.runBonusGold = grant;
      m.stats.totalTimeSurvived += r.elapsed;
      m.activeRun = null;
    });
    const latest = useMetaStore.getState();
    r.summary = {
      kind: 'defeat',
      prestige: meta.prestige,
      wavesCleared: r.ledger.waves,
      overtimeCleared: Math.max(0, r.ledger.waves - 3),
      time: r.elapsed,
      diamonds: r.ledger.diamonds,
      folium: r.ledger.folium,
      packsOpened: r.packsOpenedThisRun,
      enemiesDefeated: r.ledger.enemies,
      bossesDefeated: r.ledger.bosses,
      goldEarned: r.ledger.gold,
      runRewardGold: grant,
      graveDiamonds: latest.graveDiamonds,
      graveActive: latest.graveDiamonds >= 3,
      relicUnlocked: this.power.relicVaultUnlocked,
    };
    r.wavePhase = 'ended';
    r.boss = null;
    r.bossNotice = '';
    r.bossNoticeTimer = 0;
    this.clearProjectiles();
    audio.play('defeat');
    this.progressDirty = true;
    this.checkAutoUnlocks('defeat');
    this.publishHud(true);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Projectiles
  // ───────────────────────────────────────────────────────────────────────────

  private createProjectileMesh(style: ProjectileStyle): THREE.Object3D {
    const g = new THREE.Group();
    const wood = clothMat('#8a6543');
    const steel = metalMat('#d7dde6', 0.28);
    switch (style) {
      case 'arrow': {
        addMesh(g, cylGeo(0.026, 0.026, 0.6, 5), wood, 0, 0, 0, Math.PI / 2, 0, 0, false);
        addMesh(g, coneGeo(0.07, 0.2, 4), steel, 0, 0, 0.39, Math.PI / 2, 0, 0, false);
        addBox(g, 0.14, 0.025, 0.16, clothMat('#e3dbc6'), 0, 0, -0.25, 0, 0, 0, false);
        break;
      }
      case 'bolt': {
        addMesh(g, cylGeo(0.034, 0.034, 0.44, 5), clothMat('#7a5638'), 0, 0, 0, Math.PI / 2, 0, 0, false);
        addBox(g, 0.1, 0.1, 0.24, steel, 0, 0, 0.3, 0, 0, 0, false);
        addMesh(g, coneGeo(0.07, 0.16, 4), glowMat('#b5f2d5', 1.6), 0, 0, 0.47, Math.PI / 2, 0, 0, false);
        addBox(g, 0.16, 0.03, 0.12, clothMat('#5f9f84'), 0, 0, -0.2, 0, 0, 0, false);
        break;
      }
      case 'spear': {
        addMesh(g, cylGeo(0.036, 0.036, 0.86, 5), clothMat('#86694a'), 0, 0, 0, Math.PI / 2, 0, 0, false);
        addMesh(g, coneGeo(0.11, 0.3, 4), glowMat('#ffdd8d', 1.7), 0, 0, 0.58, Math.PI / 2, 0, 0, false);
        addBox(g, 0.2, 0.035, 0.1, clothMat('#e6c37a'), 0, 0, -0.3, 0, 0, 0, false);
        g.add(makeGlowSprite('#ffd98a', 1.1, 0.7));
        break;
      }
      case 'chakram': {
        addMesh(g, torusGeo(0.2, 0.045, 5, 16), glowMat('#ffe3a0', 1.7), 0, 0, 0, 0, 0, 0, false);
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          addBox(g, 0.13, 0.035, 0.09, steel, Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0, 0, 0, a, false);
        }
        g.add(makeGlowSprite('#ffd98a', 1.25, 0.65));
        break;
      }
      case 'orb': {
        addMesh(g, icoGeo(0.16, 1), glowMat('#b58cff', 2.3), 0, 0, 0, 0, 0, 0, false);
        g.add(makeGlowSprite('#b58cff', 1.35, 0.8));
        break;
      }
      case 'ice': {
        addMesh(g, octaGeo(0.16, 0), glowMat('#8fe9ff', 2.3), 0, 0, 0, 0, 0, 0, false).scale.set(0.8, 0.8, 1.8);
        g.add(makeGlowSprite('#8fe9ff', 1.25, 0.8));
        break;
      }
      case 'storm': {
        addMesh(g, icoGeo(0.12, 0), glowMat('#ffe76a', 2.4), 0, 0, 0, 0, 0, 0, false);
        addBox(g, 0.4, 0.035, 0.035, glowMat('#fff3a8', 2.0), 0.08, 0.04, 0, 0, 0, 0.5, false);
        addBox(g, 0.34, 0.035, 0.035, glowMat('#fff3a8', 2.0), -0.06, -0.05, 0.02, 0, 0, -0.7, false);
        g.add(makeGlowSprite('#ffe76a', 1.4, 0.8));
        break;
      }
      case 'enemy_arrow': {
        addMesh(g, cylGeo(0.03, 0.03, 0.56, 5), clothMat('#483a38'), 0, 0, 0, Math.PI / 2, 0, 0, false);
        addMesh(g, coneGeo(0.08, 0.2, 4), glowMat('#ff9a78', 1.5), 0, 0, 0.38, Math.PI / 2, 0, 0, false);
        addBox(g, 0.15, 0.025, 0.16, clothMat('#6d3a55'), 0, 0, -0.25, 0, 0, 0, false);
        break;
      }
      case 'enemy_orb': {
        addMesh(g, icoGeo(0.2, 1), glowMat('#c56bff', 2.5), 0, 0, 0, 0, 0, 0, false);
        g.add(makeGlowSprite('#c56bff', 1.6, 0.85));
        break;
      }
      case 'enemy_fire': {
        addMesh(g, icoGeo(0.24, 1), glowMat('#ff8636', 2.6), 0, 0, 0, 0, 0, 0, false);
        addMesh(g, icoGeo(0.14, 0), glowMat('#ffe08a', 2.0), 0, 0, 0, 0, 0, 0, false);
        g.add(makeGlowSprite('#ff9646', 1.8, 0.85));
        break;
      }
      case 'boulder': {
        addMesh(g, dodecaGeo(0.42), clothMat('#5e5550'), 0, 0, 0, 0.3, 0.4, 0, false);
        addBox(g, 0.3, 0.07, 0.07, glowMat('#ff8b3a', 1.6), 0.08, 0.05, 0.32, 0, 0, 0.5, false);
        addBox(g, 0.24, 0.07, 0.07, glowMat('#ff8b3a', 1.6), -0.1, 0.1, -0.28, 0, 0, -0.6, false);
        addBox(g, 0.07, 0.28, 0.07, glowMat('#ff8b3a', 1.6), 0.3, 0.02, 0.05, 0.4, 0, 0, false);
        g.add(makeGlowSprite('#ff9a4c', 1.5, 0.55));
        break;
      }
    }
    return g;
  }

  private acquireProjectileMesh(style: ProjectileStyle): THREE.Object3D {
    const pool = this.projectilePool[style] ?? (this.projectilePool[style] = []);
    const mesh = pool.pop();
    if (mesh) {
      mesh.visible = true;
      return mesh;
    }
    const fresh = this.createProjectileMesh(style);
    this.fxGroup.add(fresh);
    return fresh;
  }

  private nextProjectileSlot(style: ProjectileStyle): Projectile | null {
    let p = this.projectiles.find((q) => !q.active);
    if (!p) {
      if (this.projectiles.length >= 160) return null;
      const mesh = this.acquireProjectileMesh(style);
      p = {
        active: false, side: 'ally', style, mesh, sx: 0, sy: 0, sz: 0, x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0,
        speed: 1, t: 0, duration: 1, arcHeight: 0, arc: false, homing: false, forward: false, spin: false,
        targetEnemy: null, targetSoldier: null, allyHit: null, enemyShot: null, trailColor: '#ffffff', trailTimer: 0,
      };
      this.projectiles.push(p);
      return p;
    }
    p.mesh = this.acquireProjectileMesh(style);
    p.mesh.visible = true;
    return p;
  }

  private fireAllyProjectile(s: SoldierUnit, target: EnemyUnit, style: ProjectileStyle, hit: AllyHit): void {
    const p = this.nextProjectileSlot(style);
    if (!p) return;
    const info = PROJECTILE_INFO[style];
    const sx = s.x;
    const sy = 1.25;
    const sz = s.z;
    const tx = target.x;
    const ty = 0.75 + target.height * 0.45;
    const tz = target.z;
    const dist = Math.hypot(tx - sx, tz - sz);
    const speed = style === 'arrow' || style === 'bolt' ? 27 : style === 'chakram' ? 20 : 22;
    p.active = true;
    p.side = 'ally';
    p.style = style;
    p.sx = sx; p.sy = sy; p.sz = sz;
    p.x = sx; p.y = sy; p.z = sz;
    p.tx = tx; p.ty = ty; p.tz = tz;
    p.speed = speed;
    p.t = 0;
    p.duration = Math.max(0.12, dist / speed);
    p.arcHeight = 0;
    p.arc = false;
    p.homing = true;
    p.forward = info.forward;
    p.spin = info.spin;
    p.targetEnemy = target;
    p.targetSoldier = null;
    p.allyHit = { ...hit };
    p.enemyShot = null;
    p.trailColor = info.trailColor;
    p.trailTimer = 0;
    p.mesh.position.set(sx, sy, sz);
    p.mesh.rotation.set(0, 0, 0);
    p.mesh.rotation.order = 'YXZ';
    if (this.particles && (style === 'orb' || style === 'ice' || style === 'storm')) {
      this.particles.burst(sx, sy, sz, info.trailColor, 2, { speed: 0.8, life: 0.25, size: 0.34, gravity: 0 });
    }
    if (style === 'arrow' || style === 'bolt' || style === 'spear') audio.play('arrow');
  }

  private fireEnemyAtSoldier(e: EnemyUnit, target: SoldierUnit, style: ProjectileStyle, damage: number, splashRadius: number, splashPct: number): void {
    const p = this.nextProjectileSlot(style);
    if (!p) return;
    const info = PROJECTILE_INFO[style];
    const sx = e.x;
    const sy = 1.2 + e.height * 0.4;
    const sz = e.z;
    const tx = target.x;
    const ty = 1.05;
    const tz = target.z;
    const dist = Math.hypot(tx - sx, tz - sz);
    const speed = style === 'enemy_arrow' ? 15 : 12;
    p.active = true;
    p.side = 'enemy';
    p.style = style;
    p.sx = sx; p.sy = sy; p.sz = sz;
    p.x = sx; p.y = sy; p.z = sz;
    p.tx = tx; p.ty = ty; p.tz = tz;
    p.speed = speed;
    p.t = 0;
    p.duration = Math.max(0.18, dist / speed);
    p.arcHeight = 0;
    p.arc = false;
    p.homing = true;
    p.forward = info.forward;
    p.spin = info.spin;
    p.targetEnemy = null;
    p.targetSoldier = target;
    p.allyHit = null;
    p.enemyShot = { damage, splashRadius, splashPct, townMult: 1, targetTown: false };
    p.trailColor = info.trailColor;
    p.trailTimer = 0;
    p.mesh.position.set(sx, sy, sz);
    p.mesh.rotation.set(0, 0, 0);
    p.mesh.rotation.order = 'YXZ';
    if (style === 'enemy_orb' && this.particles) {
      this.particles.burst(sx, sy, sz, '#c56bff', 2, { speed: 0.8, life: 0.3, size: 0.4, gravity: 0 });
    }
  }

  private nearestSoldierToTown(): SoldierUnit | null {
    let best: SoldierUnit | null = null;
    let bestD = Infinity;
    for (const s of this.soldiers) {
      if (!s.alive) continue;
      const d = s.x * s.x + s.z * s.z;
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  private fireEnemyAtTown(
    e: EnemyUnit, style: ProjectileStyle, damage: number, splashRadius: number, splashPct: number,
    arc: boolean, duration: number, arcHeight: number,
  ): void {
    const info = PROJECTILE_INFO[style];
    let tx = 0;
    let tz = 1.8;
    if (arc) {
      const a = Math.random() * TWO_PI;
      const r = 0.6 + Math.random() * 1.5;
      tx = Math.cos(a) * r;
      tz = 1.1 + Math.sin(a) * r * 0.75;
    } else if (splashRadius > 0) {
      const near = this.nearestSoldierToTown();
      if (near) {
        tx = near.x;
        tz = near.z;
      } else {
        tz = 2.6;
      }
    }
    const p = this.nextProjectileSlot(style);
    if (!p) return;
    const sx = e.x;
    const sy = 1.25 + e.height * 0.42;
    const sz = e.z;
    const ty = arc ? 0.5 : 1.9;
    const dist = Math.hypot(tx - sx, tz - sz);
    const speed = style === 'enemy_arrow' ? 15 : 12;
    p.active = true;
    p.side = 'enemy';
    p.style = style;
    p.sx = sx; p.sy = sy; p.sz = sz;
    p.x = sx; p.y = sy; p.z = sz;
    p.tx = tx; p.ty = ty; p.tz = tz;
    p.speed = arc ? Math.max(4, dist / Math.max(0.3, duration)) : speed;
    p.t = 0;
    p.duration = arc ? duration : Math.max(0.18, dist / speed);
    p.arcHeight = arc ? arcHeight : 0;
    p.arc = arc;
    p.homing = !arc;
    p.forward = info.forward;
    p.spin = info.spin;
    p.targetEnemy = null;
    p.targetSoldier = null;
    p.allyHit = null;
    p.enemyShot = { damage, splashRadius, splashPct, townMult: 1, targetTown: true };
    p.trailColor = info.trailColor;
    p.trailTimer = 0;
    p.mesh.position.set(sx, sy, sz);
    p.mesh.rotation.set(0, 0, 0);
    p.mesh.rotation.order = 'YXZ';
  }

  private impactProjectile(p: Projectile): void {
    if (p.side === 'ally' && p.allyHit) {
      const primary = p.targetEnemy && p.targetEnemy.alive ? p.targetEnemy : null;
      this.resolveAllyHit(p.allyHit, primary, p.tx, p.tz);
      return;
    }
    const shot = p.enemyShot;
    if (p.side !== 'enemy' || !shot) return;
    const col = PROJECTILE_INFO[p.style].impactColor;
    const heavy = shot.splashRadius > 0;
    if (this.particles) {
      this.particles.burst(p.x, Math.max(0.6, p.y), p.z, col, heavy ? 9 : 4, {
        speed: heavy ? 3.0 : 2.0, life: heavy ? 0.5 : 0.35, size: heavy ? 0.48 : 0.32, up: 0.3,
      });
    }
    if (shot.targetTown) {
      const hitX = p.x;
      const hitZ = p.z;
      this.damageTown(shot.damage * shot.townMult, hitX, hitZ, true);
      if (shot.splashRadius > 0) {
        const rSq = shot.splashRadius * shot.splashRadius;
        for (const s of this.soldiers) {
          if (s.alive && dist2(s.x, s.z, hitX, hitZ) <= rSq) this.hurtSoldier(s, shot.damage * shot.splashPct);
        }
        if (this.particles) this.particles.ring(hitX, 0.3, hitZ, col, 16, 0.4, shot.splashRadius * 1.6, { life: 0.55, size: 0.46 });
      }
      if (p.style === 'enemy_fire' || p.style === 'boulder') audio.play('slam');
      return;
    }
    const primary = p.targetSoldier && p.targetSoldier.alive ? p.targetSoldier : null;
    if (primary) this.hurtSoldier(primary, shot.damage);
    if (shot.splashRadius > 0) {
      const rSq = shot.splashRadius * shot.splashRadius;
      for (const s of this.soldiers) {
        if (!s.alive || s === primary) continue;
        if (dist2(s.x, s.z, p.x, p.z) <= rSq) this.hurtSoldier(s, shot.damage * shot.splashPct);
      }
      if (this.particles) this.particles.ring(p.x, 0.3, p.z, col, 12, 0.35, shot.splashRadius * 1.6, { life: 0.5, size: 0.42 });
    }
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      if (p.side === 'ally') {
        const t = p.targetEnemy;
        if (t && t.alive) {
          p.tx = t.x;
          p.ty = 0.75 + t.height * 0.6;
          p.tz = t.z;
        }
      } else {
        const ts = p.targetSoldier;
        if (ts && ts.alive && !p.enemyShot?.targetTown) {
          p.tx = ts.x;
          p.ty = 1.05;
          p.tz = ts.z;
        }
      }
      let arrived = false;
      if (p.arc) {
        p.t += dt;
        const k = clamp(p.t / p.duration, 0, 1);
        p.x = lerp(p.sx, p.tx, k);
        p.z = lerp(p.sz, p.tz, k);
        p.y = lerp(p.sy, p.ty, k) + Math.sin(k * Math.PI) * p.arcHeight;
        if (k >= 1) arrived = true;
      } else {
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const dz = p.tz - p.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.0001;
        const step = p.speed * dt;
        p.t += dt;
        if (dist <= step + 0.24) {
          p.x = p.tx;
          p.y = p.ty;
          p.z = p.tz;
          arrived = true;
        } else {
          p.x += (dx / dist) * step;
          p.y += (dy / dist) * step;
          p.z += (dz / dist) * step;
        }
      }
      p.mesh.position.set(p.x, p.y, p.z);
      if (p.arc) {
        p.mesh.rotation.x += dt * (p.style === 'boulder' ? 5 : 8);
        p.mesh.rotation.y += dt * 3;
      } else if (p.forward) {
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const dz = p.tz - p.z;
        p.mesh.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz) || 0.0001), Math.atan2(dx, dz), 0);
      } else {
        p.mesh.rotation.y += dt * (p.style === 'chakram' ? 12 : 6);
        p.mesh.rotation.x += dt * (p.style === 'orb' || p.style === 'ice' ? 4 : 7);
        if (p.style === 'chakram') p.mesh.rotation.z += dt * 18;
      }
      if (PROJECTILE_INFO[p.style].trail && this.particles) {
        p.trailTimer -= dt;
        if (p.trailTimer <= 0) {
          p.trailTimer = 0.06;
          const heavy = p.style === 'boulder' || p.style === 'enemy_fire' || p.style === 'enemy_orb';
          this.particles.burst(p.x, p.y, p.z, p.trailColor, 1, {
            speed: heavy ? 0.6 : 0.25,
            life: heavy ? 0.5 : 0.26,
            size: heavy ? 0.52 : 0.32,
            gravity: p.style === 'boulder' ? 0.6 : 0,
            drag: 1,
            up: 0.1,
            radius: heavy ? 0.2 : 0.06,
          });
        }
      }
      if (arrived) {
        this.impactProjectile(p);
        p.active = false;
        p.mesh.visible = false;
        (this.projectilePool[p.style] ??= []).push(p.mesh);
        p.targetEnemy = null;
        p.targetSoldier = null;
        p.allyHit = null;
        p.enemyShot = null;
      }
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Simulation
  // ───────────────────────────────────────────────────────────────────────────

  private simulate(dt: number): void {
    const r = this.run;
    if (!r.active || r.summary) return;
    this.simTime += dt;
    this.updateWaveAndSpawners(dt);
    if (r.summary) return;
    this.updateSoldiers(dt);
    this.updateEnemies(dt);
    if (r.summary) return;
    this.updateProjectiles(dt);
    this.checkWaveVictory();
    if (r.summary) return;
    this.updateDying(dt);
    if (this.soldiers.some((s) => !s.alive)) this.soldiers = this.soldiers.filter((s) => s.alive);
    if (this.enemies.some((e) => !e.alive)) this.enemies = this.enemies.filter((e) => e.alive);

    if (this.power.autoOpen) {
      const ready = this.packs.filter((p) => p.state === 'landed' && r.elapsed >= p.autoAt).map((p) => p.uid);
      for (const uid of ready) {
        if (r.summary) break;
        const idx = this.packs.findIndex((p) => p.uid === uid);
        if (idx < 0) continue;
        const pk = this.packs[idx];
        if (pk.state !== 'landed') continue;
        this.removePack(idx);
        this.openTroopPackGrant(pk.type, true, pk.rarityBonus);
      }
    }

    while (r.elapsed >= r.nextTimeDiamondAt) {
      r.nextTimeDiamondAt += TIME_DIAMOND_INTERVAL;
      this.awardDiamonds(TIME_DIAMOND_AMOUNT, 'time');
    }
    const b = this.power.bonuses;
    if (b.townRegen > 0 && r.townHp > 0 && r.townHp < r.townMaxHp) {
      r.townHp = Math.min(r.townMaxHp, r.townHp + b.townRegen * dt);
    }
    if (r.bossNoticeTimer > 0) {
      r.bossNoticeTimer -= dt;
      if (r.bossNoticeTimer <= 0) r.bossNotice = '';
    }
    if (r.bannerTimer > 0) {
      r.bannerTimer -= dt;
      if (r.bannerTimer <= 0) r.banner = null;
    }
    if (this.tapCooldownTimer > 0) this.tapCooldownTimer = Math.max(0, this.tapCooldownTimer - dt);
    this.flushProgress();
    this.runSaveTimer -= dt;
    if (this.runSaveTimer <= 0) {
      this.runSaveTimer = 5;
      this.saveRunSnapshot();
    }
    this.timeSaveAccum += dt;
    if (this.timeSaveAccum >= 1) {
      this.timeSaveAccum -= 1;
      this.updateMeta((m) => { m.stats.totalTimeSurvived += 1; });
    }
  }

  private updateWaveAndSpawners(dt: number): void {
    const r = this.run;
    r.elapsed += dt;
    if (r.wavePhase === 'intermission') {
      r.intermissionTimer -= dt;
      if (r.intermissionTimer <= 0) {
        this.startWave(r.pendingWaveIndex);
      }
    } else if (r.wavePhase === 'spawning' || r.wavePhase === 'boss') {
      r.waveTime += dt;
      if (r.wavePhase === 'spawning' && !r.bossSpawned) {
        const comp = waveComposition(r.waveIndex);
        const scale = waveScaling(r.waveIndex, useMetaStore.getState().prestige);
        r.spawnTimer -= dt;
        let guard = 0;
        while (r.spawnTimer <= 0 && guard < 5) {
          r.spawnTimer += comp.interval;
          guard += 1;
          let alive = 0;
          for (const e of this.enemies) if (e.alive) alive += 1;
          if (alive >= 90) continue;
          const kind = pickWeightedEnemy(comp.weights);
          this.spawnEnemy(kind, {
            waveIndex: r.waveIndex,
            hpMult: scale.hpFactor,
            dmgMult: scale.dmgFactor,
            speedMult: scale.speedFactor,
          });
        }
        if (r.waveTime >= r.waveDuration) this.startBossEncounter();
      }
      if (!r.summary) {
        for (const type of ['basic', 'advanced', 'magic', 'elite'] as TroopPackType[]) {
          const key = STRUCTURE_BY_PACK[type];
          if (!this.power.structures[key]) continue;
          const sp = r.spawners[type];
          if (r.elapsed < sp.nextAt) continue;
          if (this.packs.length >= this.power.maxPacks) {
            sp.nextAt = r.elapsed + 0.5;
            continue;
          }
          const pack = this.spawnPack(type, key);
          sp.nextAt = r.elapsed + (pack ? this.spawnerInterval(type) : 0.5);
        }
      }
    }
    this.updatePacksPhysics(dt);
  }

  private updatePacksPhysics(dt: number): void {
    for (const p of this.packs) {
      const g = p.visual.group;
      if (p.state === 'tossing') {
        p.t += dt;
        const k = clamp(p.t / p.dur, 0, 1);
        p.x = lerp(p.sx, p.tx, k);
        p.z = lerp(p.sz, p.tz, k);
        const y = Math.max(0, lerp(p.sy, 0, k) + Math.sin(k * Math.PI) * 2.0);
        g.position.set(p.x, y, p.z);
        g.rotation.set(k * Math.PI * 2, k * 2.4 + p.phase, Math.sin(k * Math.PI) * 0.5);
        g.scale.setScalar(0.55 + 0.45 * k);
        if (k >= 1) this.landPack(p);
      } else {
        p.landBounce = Math.max(0, p.landBounce - dt);
        const bounce = p.landBounce > 0 ? Math.sin((p.landBounce / 0.34) * Math.PI) * 0.1 : 0;
        g.position.set(p.x, 0.1 + bounce + Math.sin(this.ambientTime * 2.0 + p.phase) * 0.05, p.z);
        p.visual.face.rotation.y = Math.sin(this.ambientTime * 1.2 + p.phase) * 0.26;
        p.visual.face.rotation.z = 0.12 + Math.sin(this.ambientTime * 1.5 + p.phase) * 0.04;
        p.visual.gem.rotation.y = this.ambientTime * 1.8 + p.phase;
        p.visual.ring.rotation.z = this.ambientTime * 0.7 + p.phase;
        const beamMat = p.visual.beam.material as THREE.MeshStandardMaterial;
        if (beamMat) beamMat.opacity = 0.09 + 0.05 * Math.sin(this.ambientTime * 2.4 + p.phase);
        p.visual.glow.material.opacity = 0.4 + 0.12 * Math.sin(this.ambientTime * 2.2 + p.phase);
      }
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Frame loop, HUD publishing, pack markers
  // ───────────────────────────────────────────────────────────────────────────

  private isPaused(): boolean {
    const ui = useUiStore.getState();
    return ui.panel !== null || ui.reveal !== null || ui.prestigeResult !== null || ui.missionPopup !== null || ui.tutorialOpen || useCloudStore.getState().conflict !== null || this.run.summary !== null;
  }

  private frame(rawDt: number, now: number): void {
    void now;
    const renderer = this.renderer;
    const camera = this.camera;
    const scene = this.scene;
    if (!renderer || !camera || !scene) return;
    const ui = useUiStore.getState();
    const paused = this.isPaused();
    const hardPause = ui.panel !== null || ui.reveal !== null || ui.prestigeResult !== null;
    const ambDt = (paused && !hardPause) ? Math.min(rawDt * 0.35, 0.04) : rawDt;
    this.ambientTime += ambDt;

    if (!paused) {
      this.simulate(rawDt);
      this.publishTimer -= rawDt;
      if (this.publishTimer <= 0) {
        this.publishTimer = 0.12;
        this.publishHud(false);
      }
    } else {
      this.publishTimer = 0;
    }

    this.shake = Math.max(0, this.shake - rawDt * 1.8);
    this.hitFlash = Math.max(0, this.hitFlash - rawDt * 1.5);

    camera.position.copy(this.cameraBase);
    if (this.shake > 0.001) {
      const s = this.shake * 0.38;
      const t = this.ambientTime * 43.0;
      camera.position.x += Math.sin(t * 1.3) * s;
      camera.position.y += Math.sin(t * 1.9 + 1.2) * s * 0.7;
      camera.position.z += Math.cos(t * 1.1) * s * 0.5;
    }
    camera.lookAt(this.cameraTarget.x, this.cameraTarget.y, this.cameraTarget.z);
    camera.updateMatrixWorld();

    this.world?.update(this.ambientTime, ambDt);
    this.particles?.update(ambDt, camera.quaternion);
    if (this.vignetteEl) {
      const r = this.run;
      const low = !paused && r.active && r.townHp > 0 && r.townMaxHp > 0 && r.townHp / r.townMaxHp < 0.3
        ? 0.16 + 0.05 * Math.sin(this.ambientTime * 4.5)
        : 0;
      this.vignetteEl.style.opacity = String(Math.min(0.75, this.hitFlash + low));
    }
    this.updatePackMarkers(paused || !this.run.active || this.run.summary !== null);
    renderer.render(scene, camera);
  }

  private updatePackMarkers(hide: boolean): void {
    const camera = this.camera;
    const markers = this.markersEl;
    if (!markers || !camera) return;
    for (const p of this.packs) {
      const m = p.marker;
      const show = !hide && p.state === 'landed';
      if (!show) {
        if (m.style.display !== 'none') m.style.display = 'none';
        continue;
      }
      this.tmpVec.set(p.x, 3.05, p.z).project(camera);
      if (this.tmpVec.z > 1 || this.tmpVec.z < -1) {
        m.style.display = 'none';
        continue;
      }
      const x = (this.tmpVec.x * 0.5 + 0.5) * this.viewW;
      const y = (-this.tmpVec.y * 0.5 + 0.5) * this.viewH;
      m.style.display = 'flex';
      m.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }

  private publishHud(force = false): void {
    if (!this.mounted) return;
    void force;
    const r = this.run;
    const p = this.power;
    const counts: Record<TroopPackType, number> = { basic: 0, advanced: 0, magic: 0, elite: 0 };
    for (const pk of this.packs) counts[pk.type] += 1;

    const groupsMap = new Map<string, { count: number; total: number; hp: number }>();
    for (const s of this.soldiers) {
      if (!s.alive) continue;
      const g = groupsMap.get(s.def.id) ?? { count: 0, total: 0, hp: 0 };
      g.count += 1;
      g.total += s.maxHp;
      g.hp += s.hp;
      groupsMap.set(s.def.id, g);
    }
    const armyGroups = Array.from(groupsMap.entries()).map(([troopId, g]) => ({
      troopId,
      count: g.count,
      hpPct: g.total > 0 ? clamp(g.hp / g.total, 0, 1) : 1,
    }));

    const mkSpawner = (type: TroopPackType): SpawnerHud => {
      const unlocked = p.structures[STRUCTURE_BY_PACK[type]];
      const interval = this.spawnerInterval(type);
      const seconds = unlocked ? Math.max(0, r.spawners[type].nextAt - r.elapsed) : 0;
      return {
        unlocked,
        seconds: Math.round(seconds * 10) / 10,
        interval,
        progress: unlocked && interval > 0 ? clamp(1 - seconds / interval, 0, 1) : 0,
      };
    };

    const boss = r.boss && r.boss.alive ? r.boss : null;
    let enemyCount = 0;
    for (const e of this.enemies) if (e.alive) enemyCount += 1;
    const ledger: RunLedger = {
      ...r.ledger,
      diamondBySource: { ...r.ledger.diamondBySource },
      foliumBySource: { ...r.ledger.foliumBySource },
      goldBySource: { ...r.ledger.goldBySource },
    };
    const hud: RunHud = {
      active: r.active,
      waveLabel: r.wavePhase === 'intermission' ? waveDisplayLabel(r.pendingWaveIndex) : waveDisplayLabel(r.waveIndex),
      waveTime: r.wavePhase === 'intermission' ? 0 : Math.min(r.waveTime, r.waveDuration),
      waveDuration: r.waveDuration,
      intermission: r.wavePhase === 'intermission',
      finalPhase: r.wavePhase === 'boss' && !r.summary,
      bossName: boss ? boss.name : '',
      bossTitle: boss ? (boss.def.title ?? '') : '',
      bossHp: boss ? Math.max(0, boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      bossEnraged: boss ? boss.enraged : false,
      townHp: Math.max(0, Math.round(r.townHp)),
      townMaxHp: Math.round(r.townMaxHp),
      gold: Math.floor(r.gold + 1e-6),
      goldStartAllowance: r.goldStartAllowance,
      goldCarried: r.goldCarried,
      enemyCount,
      armyCount: this.countLivingSoldiers(),
      armyCap: p.armyCap,
      armyGroups,
      maxPacks: p.maxPacks,
      packCounts: counts,
      totalPacks: this.packs.length,
      spawners: {
        basic: mkSpawner('basic'),
        advanced: mkSpawner('advanced'),
        magic: mkSpawner('magic'),
        elite: mkSpawner('elite'),
      },
      autoOpen: p.autoOpen,
      upgrades: { ...r.upgrades },
      deals: r.deals.map((d) => ({ ...d })),
      refreshCount: r.refreshCount,
      ledger,
      elapsed: r.elapsed,
      summary: r.summary ? { ...r.summary } : null,
      banner: r.banner ? { ...r.banner } : null,
      bossAbilityNotice: r.bossNoticeTimer > 0 ? r.bossNotice : '',
    };
    useRunStore.setState(hud);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Debug helpers (used by automated tests through window.__tpd)
  // ───────────────────────────────────────────────────────────────────────────

  debugGrant(diamonds = 0, folium = 0, gold = 0): void {
    this.updateMeta((m) => {
      m.diamonds += diamonds;
      m.folium += folium;
      if (diamonds > 0) m.stats.totalDiamondsEarned += diamonds;
      if (folium > 0) m.stats.totalFoliumEarned += folium;
    });
    if (gold > 0) this.run.gold += gold;
    this.publishHud(true);
  }

  debugUnlock(nodeId: string): boolean {
    const node = SKILL_NODE_BY_ID[nodeId];
    if (!node) return false;
    this.updateMeta((m) => { m.skillNodes[nodeId] = true; });
    this.refreshPowerAndArmy();
    this.checkAutoUnlocks('debug');
    return true;
  }

  debugAddTroops(troopId: string, count = 1): boolean {
    const def = TROOP_BY_ID[troopId];
    if (!def) return false;
    for (let i = 0; i < count; i++) {
      const unit = this.spawnSoldier(def, true);
      unit.spawnAnim = 1;
    }
    this.publishHud(true);
    return true;
  }

  debugSetWaveTime(seconds: number): void {
    if (this.run.wavePhase === 'spawning') this.run.waveTime = Math.max(0, seconds);
    this.publishHud(true);
  }

  debugSkipToBoss(): boolean {
    const r = this.run;
    if (!r.active || r.summary || r.wavePhase !== 'spawning' || r.bossSpawned) return false;
    this.startBossEncounter();
    return true;
  }

  debugClearEnemies(): number {
    let killed = 0;
    for (const e of this.enemies) {
      if (e.alive) {
        this.killEnemy(e, 'debug');
        killed += 1;
      }
    }
    this.checkWaveVictory();
    this.publishHud(true);
    return killed;
  }

  debugSetTownHp(fraction: number): void {
    this.run.townHp = clamp(this.run.townMaxHp * fraction, 1, this.run.townMaxHp);
    this.publishHud(true);
  }

  debugAwakenGraveyard(): void {
    this.updateMeta((m) => {
      m.graveDiamonds = 3;
      m.foliumUnlocked = true;
    });
    this.refreshWorldState();
    this.publishHud(true);
  }

  debugGiveRelicPacks(count = 1): void {
    this.updateMeta((m) => { m.relicPacks += count; });
    this.publishHud(true);
  }

  debugSpawnPack(type: TroopPackType = 'basic'): void {
    this.spawnPack(type, STRUCTURE_BY_PACK[type]);
  }
}
