import {
  BonusZone,
  CityInfo,
  DilemmaEvent,
  FloatingText,
  GamePhase,
  HudSnapshot,
  ImamOutfit,
  MotorcyclePickup,
  NpcEntity,
  NpcKind,
  Particle,
  PrayerRoundSummary,
  PrayerScheduleItem,
  SPEED_CONFIGS,
  SpeedKey,
} from './types';
import {
  computeDailyPrayerSchedule,
  formatMinutesToHHMM,
  getSkyPaletteForPrayer,
  TURKISH_CITIES,
} from './prayerTimes';
import {
  drawImam,
  drawLandmarks,
  drawMotorcyclePickup,
  drawNpc,
  drawSkyAndParallax,
  drawStreetLamps,
  GROUND_Y,
  MOSQUE_X,
  WORLD_MAX_X,
  WORLD_MIN_X,
} from './sprites';
import { soundEngine } from './sound';

const BEST_SCORE_KEY = 'icra_imami_best_score_v1';
const VH = 270;
const PARTICLE_POOL_SIZE = 140;

const YOUTH_INVITE_LINES = [
  'Geliyoz hocam!',
  'Hadi beyler camiye!',
  'Vakit geldi gençler!',
  'İmam geliyor toplanın!',
  'Maçı bitirdik hocam!',
];

const SINCAN_FIRST_LINES = [
  'Bi avuç çekirdek kaldı!',
  'Hocam 2 dk daha çıtlayak!',
  'Abi bi dakka ya...',
];

const SINCAN_JOIN_LINES = [
  'Tamam hocam kalkıyoz!',
  'Bırak çekirdeği camiye!',
  'Kardeşler hadi namaz!',
];

const MOTO_JOIN_LINES = [
  'Hocam motor efsane!',
  'Bu motorla gelinmez mi!',
  'Hemen peşindeyiz hocam!',
];

const ELDERLY_JOIN_LINES = [
  'Allah razı olsun hocam!',
  'Geliyorum evladım!',
  'Maşallah sana hocam!',
  'Dualarım seninle!',
];

const IMAM_CALLS = [
  'Selamün aleyküm!',
  'Hadi camiye vakit geldi!',
  'Gençler toplanın!',
  'Buyrun cemaate!',
];

export class IcraImamiEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (hud: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTs = 0;
  private elapsed = 0;
  private hudSyncTimer = 0;

  private vw = 480;
  private vh = VH;

  // Game configuration
  private city: CityInfo = TURKISH_CITIES[0]; // Ankara (Sincan)
  private speedKey: SpeedKey = '2x';
  private schedule: PrayerScheduleItem[] = computeDailyPrayerSchedule(TURKISH_CITIES[0]);

  // Core Game State
  private phase: GamePhase = 'TITLE';
  private prayerIndex = 0;
  private currentMinute = 0;
  private score = 0;
  private bestScore = 0;

  // Per-prayer counters
  private youthThisPrayer = 0;
  private elderlyThisPrayer = 0;
  private pointsThisPrayer = 0;
  private dilemmasWonThisPrayer = 0;
  private bothSidesCaughtThisPrayer = 0;
  private usedMotoThisPrayer = false;
  private totalYouthDay = 0;
  private totalElderlyDay = 0;
  private daySummaries: PrayerRoundSummary[] = [];
  private lastPrayerSummary: PrayerRoundSummary | null = null;

  // Imam State
  private imamX = 0;
  private imamY = GROUND_Y;
  private imamVx = 0;
  private imamVy = 0;
  private imamFacing: 1 | -1 = 1;
  private imamOutfit: ImamOutfit = 'normal';
  private motorcycleTimeLeft = 0;
  private imamAnimTime = 0;
  private invitePulse = 0;
  private imamBubble = '';
  private imamBubbleTimer = 0;
  private motoPurrTimer = 0;

  // Camera & Game Feel
  private cameraX = -240;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private hitstopTimer = 0;
  private bannerMessage = '';
  private bannerTimer = 0;
  private prayerElapsedReal = 0;

  // Entities
  private nextNpcId = 1;
  private npcs: NpcEntity[] = [];
  private zones: BonusZone[] = [];
  private dilemma: DilemmaEvent | null = null;
  private dilemmaCountThisPrayer = 0;
  private nextDilemmaProgress = 0.2;
  private motoPickup: MotorcyclePickup = { active: false, x: 350, bobPhase: 0 };
  private motoSpawnedThisPrayer = false;
  private seedTickTimer = 0;

  // Pooled particles & floating text
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];

  // Input state (held vs edge-triggered)
  private heldKeys = new Set<string>();
  private touchMoveDir: -1 | 0 | 1 = 0;
  private inviteJustPressed = false;
  private jumpJustPressed = false;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (hud: HudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.onHudUpdate = onHudUpdate;

    // Load best score safely
    try {
      const saved = localStorage.getItem(BEST_SCORE_KEY);
      if (saved) this.bestScore = Math.max(0, parseInt(saved, 10) || 0);
    } catch {
      this.bestScore = 0;
    }

    // Pre-allocate particle pool
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 2,
        color: '#ffffff',
        gravity: 220,
      });
    }

    this.initZones();
    this.populateTitleScene();
    this.handleResize();
    this.bindEvents();
    this.emitHud();
  }

  public startLoop() {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
  }

  // --- Public UI Controls ---

  public setCity(cityId: string) {
    const found = TURKISH_CITIES.find((c) => c.id === cityId);
    if (!found) return;
    this.city = found;
    this.schedule = computeDailyPrayerSchedule(found);
    this.emitHud();
  }

  public setSpeed(speedKey: SpeedKey) {
    this.speedKey = speedKey;
    this.emitHud();
  }

  public setMuted(muted: boolean) {
    soundEngine.muted = muted;
  }

  public startNewDay() {
    this.schedule = computeDailyPrayerSchedule(this.city);
    this.score = 0;
    this.prayerIndex = 0;
    this.totalYouthDay = 0;
    this.totalElderlyDay = 0;
    this.daySummaries = [];
    this.lastPrayerSummary = null;
    this.motorcycleTimeLeft = 0;
    this.setupPrayerRound(0);
    this.phase = 'PLAYING';
    soundEngine.playInvite();
    this.emitHud();
  }

  public togglePause() {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.heldKeys.clear();
      this.touchMoveDir = 0;
      this.emitHud();
    } else if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      this.emitHud();
    }
  }

  public returnToTitle() {
    this.phase = 'TITLE';
    this.heldKeys.clear();
    this.touchMoveDir = 0;
    this.populateTitleScene();
    this.emitHud();
  }

  public proceedToNextPrayer() {
    if (this.phase !== 'PRAYER_SCENE') return;
    if (this.prayerIndex >= this.schedule.length - 1) {
      this.phase = 'DAY_COMPLETE';
      soundEngine.playDayVictory();
      this.emitHud();
      return;
    }
    this.prayerIndex += 1;
    this.setupPrayerRound(this.prayerIndex);
    this.phase = 'PLAYING';
    soundEngine.playInvite();
    this.emitHud();
  }

  public setTouchMove(dir: -1 | 0 | 1) {
    this.touchMoveDir = dir;
  }

  public triggerTouchInvite() {
    this.inviteJustPressed = true;
  }

  public triggerTouchJump() {
    this.jumpJustPressed = true;
  }

  // --- Initialization & Spawning ---

  private initZones() {
    this.zones = [
      {
        id: 'kafe',
        type: 'kafe',
        label: 'GENÇLİK KAFE',
        x: -1480,
        width: 150,
        active: true,
        cleared: false,
        bonusAwarded: false,
        comboPoints: 110,
      },
      {
        id: 'park_sincan',
        type: 'park_sincan',
        label: 'SİNCAN PARKI',
        x: -860,
        width: 210,
        active: true,
        cleared: false,
        bonusAwarded: false,
        comboPoints: 150,
      },
      {
        id: 'basketbol',
        type: 'basketbol',
        label: 'BASKETBOL',
        x: 920,
        width: 185,
        active: true,
        cleared: false,
        bonusAwarded: false,
        comboPoints: 120,
      },
      {
        id: 'halisaha',
        type: 'halisaha',
        label: 'HALI SAHA',
        x: 1500,
        width: 215,
        active: true,
        cleared: false,
        bonusAwarded: false,
        comboPoints: 140,
      },
    ];
  }

  private populateTitleScene() {
    this.initZones();
    this.npcs = [];
    this.dilemma = null;
    this.imamX = -650;
    this.imamY = GROUND_Y;
    this.imamOutfit = 'normal';
    this.spawnNeighborhoodPopulation(0);
  }

  private setupPrayerRound(index: number) {
    const prayer = this.schedule[index];
    this.currentMinute = prayer.windowStartMinute;
    this.youthThisPrayer = 0;
    this.elderlyThisPrayer = 0;
    this.pointsThisPrayer = 0;
    this.dilemmasWonThisPrayer = 0;
    this.bothSidesCaughtThisPrayer = 0;
    this.usedMotoThisPrayer = this.motorcycleTimeLeft > 0;
    this.prayerElapsedReal = 0;

    // Start Imam right outside the mosque courtyard
    this.imamX = MOSQUE_X + 24;
    this.imamY = GROUND_Y;
    this.imamVx = 0;
    this.imamVy = 0;
    this.imamFacing = 1;
    this.imamOutfit = this.motorcycleTimeLeft > 0 ? 'motorcycle' : 'normal';
    this.cameraX = this.imamX - this.vw / 2;

    this.npcs = [];
    this.floatingTexts = [];
    this.dilemma = null;
    this.dilemmaCountThisPrayer = 0;
    this.nextDilemmaProgress = 0.22;

    // Reset & activate bonus zones
    this.initZones();
    this.spawnNeighborhoodPopulation(index);

    // Spawn 1-minute motorcycle pickup in neighborhood!
    this.motoSpawnedThisPrayer = true;
    const motoSide = index % 2 === 0 ? 1 : -1;
    this.motoPickup = {
      active: this.motorcycleTimeLeft <= 0,
      x: motoSide * (290 + (index * 70) % 240),
      bobPhase: 0,
    };

    this.showBanner(`${prayer.name} · Ezan ${prayer.timeText} — Cemaati Topla!`, 3.4);
  }

  private spawnNeighborhoodPopulation(prayerIdx: number) {
    const youthShirts = ['#2563eb', '#dc2626', '#059669', '#9333ea', '#ea580c', '#0284c7'];
    const elderlyShirts = ['#64748b', '#78716c', '#57534e', '#475569'];
    const teyzeScarves = ['#c084fc', '#fb7185', '#38bdf8', '#fbbf24'];

    const addNpc = (
      kind: NpcKind,
      x: number,
      zoneId?: string,
      dilemmaSide?: 'left' | 'right'
    ): NpcEntity => {
      const isYouth = kind.startsWith('youth');
      const idx = this.nextNpcId++;
      const npc: NpcEntity = {
        id: idx,
        kind,
        isYouth,
        x,
        y: GROUND_Y,
        homeX: x,
        facing: x < 0 ? 1 : -1,
        state: 'idle',
        invitesNeeded: isYouth ? 2 : 1,
        invitesReceived: 0,
        points:
          kind === 'youth_sincan'
            ? 110
            : kind === 'youth_football'
            ? 100
            : kind === 'youth_basket'
            ? 95
            : kind === 'youth_cafe'
            ? 90
            : isYouth
            ? 85
            : 45,
        zoneId,
        dilemmaSide,
        animPhase: Math.random() * Math.PI * 2,
        bubbleText: '',
        bubbleTimer: 0,
        shirtColor: isYouth
          ? youthShirts[idx % youthShirts.length]
          : elderlyShirts[idx % elderlyShirts.length],
        accentColor: isYouth
          ? '#f8fafc'
          : teyzeScarves[idx % teyzeScarves.length],
        hopY: 0,
        hopVy: 0,
      };
      this.npcs.push(npc);
      return npc;
    };

    // 1. Mahalle Parkı: 4 squatting Sincanlı youth cracking sunflower seeds!
    const sincanPositions = [-910, -875, -838, -804];
    sincanPositions.forEach((sx) => addNpc('youth_sincan', sx, 'park_sincan'));

    // 2. Gençlik Kafe: 3 youth hanging out
    [-1525, -1480, -1435].forEach((kx) => addNpc('youth_cafe', kx, 'kafe'));

    // 3. Basketbol Sahası: 3 hoopers
    [870, 920, 970].forEach((bx) => addNpc('youth_basket', bx, 'basketbol'));

    // 4. Yıldız Halı Saha: 4 football youth
    [1435, 1480, 1525, 1570].forEach((hx) => addNpc('youth_football', hx, 'halisaha'));

    // 5. Elderly neighborhood residents near Bakkal, Fırın & Mosque sidewalks
    const elderlySpots = [-560, -395, -340, -185, 195, 395, 455, 640];
    elderlySpots.forEach((ex, i) => {
      const jitter = ((prayerIdx * 23 + i * 17) % 36) - 18;
      addNpc(i % 2 === 0 ? 'elderly_amca' : 'elderly_teyze', ex + jitter);
    });

    // 6. A couple solo strolling youth on the street
    [-1160, -640, 690, 1210].forEach((yx, i) => {
      addNpc('youth_street', yx + ((prayerIdx * 31 + i * 13) % 40) - 20);
    });
  }

  private triggerDilemma() {
    const youthOnLeft = (this.prayerIndex + this.dilemmaCountThisPrayer) % 2 === 0;
    const leftX = -1140 - Math.round(Math.random() * 140);
    const rightX = 1120 + Math.round(Math.random() * 140);

    const leftIds: number[] = [];
    const rightIds: number[] = [];

    const spawnGroup = (side: 'left' | 'right', type: 'youth' | 'elderly', centerX: number) => {
      const count = type === 'youth' ? 3 : 2;
      const list = side === 'left' ? leftIds : rightIds;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * 28;
        const kind: NpcKind =
          type === 'youth'
            ? side === 'left'
              ? 'youth_sincan'
              : 'youth_street'
            : i % 2 === 0
            ? 'elderly_amca'
            : 'elderly_teyze';
        const id = this.nextNpcId++;
        const npc: NpcEntity = {
          id,
          kind,
          isYouth: type === 'youth',
          x: centerX + offset,
          y: GROUND_Y,
          homeX: centerX + offset,
          facing: side === 'left' ? 1 : -1,
          state: 'idle',
          invitesNeeded: type === 'youth' ? 2 : 1,
          invitesReceived: 0,
          points: type === 'youth' ? 115 : 55,
          dilemmaSide: side,
          animPhase: Math.random() * Math.PI * 2,
          bubbleText: type === 'youth' ? 'Hocam buraya!' : 'Hocam bizi de al!',
          bubbleTimer: 3.2,
          shirtColor: type === 'youth' ? '#f59e0b' : '#64748b',
          accentColor: type === 'youth' ? '#1e293b' : '#38bdf8',
          hopY: 0,
          hopVy: 0,
        };
        this.npcs.push(npc);
        list.push(id);
      }
    };

    spawnGroup('left', youthOnLeft ? 'youth' : 'elderly', leftX);
    spawnGroup('right', youthOnLeft ? 'elderly' : 'youth', rightX);

    const duration = this.speedKey === '4x' ? 14 : this.speedKey === '2x' ? 20 : 26;
    this.dilemma = {
      id: Date.now(),
      active: true,
      resolved: false,
      leftType: youthOnLeft ? 'youth' : 'elderly',
      rightType: youthOnLeft ? 'elderly' : 'youth',
      leftX,
      rightX,
      leftLabel: youthOnLeft ? 'SOLDA GENÇLER (+345)' : 'SOLDA YAŞLILAR (+DUA)',
      rightLabel: youthOnLeft ? 'SAĞDA YAŞLILAR (+DUA)' : 'SAĞDA GENÇLER (+345)',
      leftCaptured: false,
      rightCaptured: false,
      timeLeft: duration,
      maxTime: duration,
      leftNpcIds: leftIds,
      rightNpcIds: rightIds,
    };

    this.dilemmaCountThisPrayer += 1;
    soundEngine.playDilemmaAlert();
    this.showBanner('İKİLEM! İki yönde de cemaat bekliyor — seçimini yap!', 3.2);
    this.emitHud();
  }

  // --- Main Simulation Update ---

  private update(dt: number) {
    this.elapsed += dt;

    if (this.phase === 'TITLE') {
      // Atmospheric live-world camera pan across the neighborhood!
      const panCenter = Math.sin(this.elapsed * 0.17) * 1180;
      this.cameraX = panCenter - this.vw / 2;
      this.updateAmbientParkSeeds(dt);
      this.updateParticles(dt);
      return;
    }

    if (this.phase !== 'PLAYING') {
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    this.prayerElapsedReal += dt;

    // 1. Advance Real-Time Prayer Clock at selected speed (1x / 2x / 4x)
    const activePrayer = this.schedule[this.prayerIndex];
    const speedCfg = SPEED_CONFIGS[this.speedKey];
    this.currentMinute += dt * speedCfg.gameMinutesPerRealSec;

    const totalWindow = Math.max(1, activePrayer.adhanMinute - activePrayer.windowStartMinute);
    const windowProgress = Math.max(
      0,
      Math.min(1, (this.currentMinute - activePrayer.windowStartMinute) / totalWindow)
    );

    // Check Adhan reached!
    if (this.currentMinute >= activePrayer.adhanMinute) {
      this.finishPrayerRound();
      return;
    }

    // Trigger opposite-direction dilemmas as time narrows
    if (!this.dilemma && this.dilemmaCountThisPrayer < 2 && windowProgress >= this.nextDilemmaProgress) {
      this.triggerDilemma();
      this.nextDilemmaProgress = 0.62;
    }

    // 2. Motorcycle Timer (60 real seconds!)
    if (this.motorcycleTimeLeft > 0) {
      this.motorcycleTimeLeft = Math.max(0, this.motorcycleTimeLeft - dt);
      if (this.motorcycleTimeLeft === 0) {
        this.showBanner('Motor süresi bitti! Yaya devam hocam.', 2.4);
        this.spawnBurst(this.imamX, this.imamY - 16, '#d9f91b', 12);
      }
    }

    // 3. Imam Movement & Physics
    let moveDir = this.touchMoveDir;
    if (this.heldKeys.has('ArrowLeft') || this.heldKeys.has('KeyA')) moveDir = -1;
    else if (this.heldKeys.has('ArrowRight') || this.heldKeys.has('KeyD')) moveDir = 1;

    const isSprinting = this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight');
    const onMoto = this.motorcycleTimeLeft > 0;
    const maxSpeed = onMoto ? 375 : isSprinting ? 210 : 162;
    const accel = onMoto ? 980 : 1200;
    const friction = onMoto ? 760 : 1150;

    if (moveDir !== 0) {
      this.imamFacing = moveDir;
      this.imamVx += moveDir * accel * dt;
      if (Math.abs(this.imamVx) > maxSpeed) {
        this.imamVx = Math.sign(this.imamVx) * maxSpeed;
      }
    } else {
      const decel = friction * dt;
      if (Math.abs(this.imamVx) <= decel) this.imamVx = 0;
      else this.imamVx -= Math.sign(this.imamVx) * decel;
    }

    this.imamX += this.imamVx * dt;
    if (this.imamX < WORLD_MIN_X) {
      this.imamX = WORLD_MIN_X;
      this.imamVx = 0;
    } else if (this.imamX > WORLD_MAX_X) {
      this.imamX = WORLD_MAX_X;
      this.imamVx = 0;
    }

    // Jump
    if (this.jumpJustPressed && this.imamY >= GROUND_Y - 0.5) {
      this.imamVy = onMoto ? -175 : -210;
      soundEngine.playJump();
    }
    this.jumpJustPressed = false;

    this.imamVy += 640 * dt;
    this.imamY += this.imamVy * dt;
    if (this.imamY >= GROUND_Y) {
      this.imamY = GROUND_Y;
      this.imamVy = 0;
    }

    if (Math.abs(this.imamVx) > 8) {
      this.imamAnimTime += dt * (Math.abs(this.imamVx) / 145);
    }

    // Motorcycle exhaust puffs & subtle engine purr
    if (onMoto && Math.abs(this.imamVx) > 40) {
      if (Math.random() < 0.45) {
        this.spawnParticle(
          this.imamX - this.imamFacing * 17,
          this.imamY - 8,
          -this.imamFacing * (25 + Math.random() * 25),
          -12 - Math.random() * 14,
          0.38,
          3,
          '#cbd5e1',
          -20
        );
      }
      this.motoPurrTimer -= dt;
      if (this.motoPurrTimer <= 0) {
        soundEngine.playMotoPurr();
        this.motoPurrTimer = 0.24;
      }
    }

    // Determine active Imam outfit:
    // Entering mosque courtyard puts on Cübbe! Otherwise Motorcycle if active, else Normal shirt.
    const inMosqueZone = Math.abs(this.imamX - MOSQUE_X) < 62;
    if (inMosqueZone && (!onMoto || Math.abs(this.imamVx) < 35)) {
      this.imamOutfit = 'cubbe';
    } else if (onMoto) {
      this.imamOutfit = 'motorcycle';
    } else {
      this.imamOutfit = 'normal';
    }

    // 4. Check Motorcycle Pickup (1-minute bonus!)
    if (this.motoPickup.active && Math.abs(this.imamX - this.motoPickup.x) < 34) {
      this.activateMotorcycleBonus();
    }

    // 5. Handle Invite / Interact action
    if (this.invitePulse > 0) {
      this.invitePulse = Math.max(0, this.invitePulse - dt * 2.6);
    }
    if (this.inviteJustPressed) {
      this.handleInviteAction();
      this.inviteJustPressed = false;
    }

    // 6. Auto-deliver followers when Imam steps into the Mosque entrance!
    if (Math.abs(this.imamX - MOSQUE_X) < 64) {
      this.deliverFollowingCongregation();
    }

    // 7. Update NPCs (following queue + mosque entry + Sincan seeds)
    this.updateNpcs(dt);
    this.updateAmbientParkSeeds(dt);

    // 8. Update Dilemma Timer
    this.updateDilemma(dt);

    // 9. Update Camera with smooth lead & shake
    const lookAhead = this.imamFacing * (onMoto ? 44 : 24);
    const targetCamX = Math.max(
      WORLD_MIN_X - 40,
      Math.min(WORLD_MAX_X + 40 - this.vw, this.imamX + lookAhead - this.vw / 2)
    );
    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 8.5);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.imamBubbleTimer > 0) {
      this.imamBubbleTimer = Math.max(0, this.imamBubbleTimer - dt);
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) this.bannerMessage = '';
    }

    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // Throttled HUD update (~12Hz)
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private activateMotorcycleBonus() {
    this.motoPickup.active = false;
    this.motorcycleTimeLeft = 60.0; // Exact 1-minute motorcycle bonus!
    this.usedMotoThisPrayer = true;
    this.imamOutfit = 'motorcycle';
    this.hitstopTimer = 0.05;
    this.triggerShake(0.28, 4);
    soundEngine.playMotorcycleStart();
    this.spawnBurst(this.imamX, this.imamY - 18, '#d9f91b', 22);
    this.addFloatingText(this.imamX, this.imamY - 46, 'MOTOR BONUSU! 60 sn', '#d9f91b');
    this.showBanner('1 DAKİKALIK MOTOR BONUSU AKTİF! Gençler tek davette gelir!', 3.2);
    this.emitHud();
  }

  private handleInviteAction() {
    this.invitePulse = 1.0;
    const onMoto = this.motorcycleTimeLeft > 0;
    const radius = onMoto ? 125 : 94;

    this.imamBubble = IMAM_CALLS[Math.floor(Math.random() * IMAM_CALLS.length)];
    this.imamBubbleTimer = 1.3;
    soundEngine.playInvite();

    let recruitedAny = false;
    let nudgedAny = false;

    for (const npc of this.npcs) {
      if (npc.state !== 'idle') continue;
      if (Math.abs(npc.x - this.imamX) <= radius) {
        const power = onMoto ? 2 : 1; // Motorcycle impresses youth immediately!
        npc.invitesReceived += power;
        npc.hopVy = -115;

        if (npc.invitesReceived >= npc.invitesNeeded) {
          npc.state = 'following';
          recruitedAny = true;

          if (npc.isYouth) {
            soundEngine.playRecruitYouth();
            npc.bubbleText = onMoto
              ? MOTO_JOIN_LINES[npc.id % MOTO_JOIN_LINES.length]
              : npc.kind === 'youth_sincan'
              ? SINCAN_JOIN_LINES[npc.id % SINCAN_JOIN_LINES.length]
              : YOUTH_INVITE_LINES[npc.id % YOUTH_INVITE_LINES.length];
            npc.bubbleTimer = 2.1;
            this.spawnBurst(npc.x, npc.y - 18, '#fbbf24', 10);
            this.addFloatingText(npc.x, npc.y - 42, `+${npc.points} GENÇ!`, '#fde047');
          } else {
            soundEngine.playRecruitElderly();
            npc.bubbleText = ELDERLY_JOIN_LINES[npc.id % ELDERLY_JOIN_LINES.length];
            npc.bubbleTimer = 2.1;
            this.spawnBurst(npc.x, npc.y - 18, '#38bdf8', 8);
            this.addFloatingText(npc.x, npc.y - 42, `+${npc.points} BÜYÜK`, '#7dd3fc');
          }

          // Check if entire Bonus Zone is now recruited!
          if (npc.zoneId) {
            this.checkZoneCleared(npc.zoneId);
          }
          // Check dilemma side completion!
          if (npc.dilemmaSide) {
            this.checkDilemmaCapture(npc.dilemmaSide);
          }
        } else {
          nudgedAny = true;
          npc.bubbleText =
            npc.kind === 'youth_sincan'
              ? SINCAN_FIRST_LINES[npc.id % SINCAN_FIRST_LINES.length]
              : 'Hocam bir dakika daha!';
          npc.bubbleTimer = 1.6;
          this.addFloatingText(npc.x, npc.y - 38, 'Bir daha davet et!', '#fed7aa');
        }
      }
    }

    if (recruitedAny) {
      this.triggerShake(0.12, 2);
      this.emitHud();
    } else if (nudgedAny) {
      this.emitHud();
    }
  }

  private checkZoneCleared(zoneId: string) {
    const zone = this.zones.find((z) => z.id === zoneId);
    if (!zone || zone.bonusAwarded) return;
    const remainingIdle = this.npcs.some((n) => n.zoneId === zoneId && n.state === 'idle');
    if (!remainingIdle) {
      zone.cleared = true;
      zone.bonusAwarded = true;
      this.addScore(zone.comboPoints);
      soundEngine.playZoneCombo();
      this.triggerShake(0.2, 3.5);
      this.spawnBurst(zone.x, GROUND_Y - 30, '#f59e0b', 20);
      this.addFloatingText(
        zone.x,
        GROUND_Y - 58,
        `${zone.label} KOMBOSU +${zone.comboPoints}!`,
        '#fbbf24'
      );
      this.showBanner(`${zone.label} ekibinin tamamı camiye geliyor! (+${zone.comboPoints})`, 2.8);
    }
  }

  private checkDilemmaCapture(side: 'left' | 'right') {
    if (!this.dilemma || !this.dilemma.active) return;
    const ids = side === 'left' ? this.dilemma.leftNpcIds : this.dilemma.rightNpcIds;
    const allRecruited = ids.every((id) => {
      const npc = this.npcs.find((n) => n.id === id);
      return !npc || npc.state !== 'idle';
    });
    if (!allRecruited) return;

    const sideType = side === 'left' ? this.dilemma.leftType : this.dilemma.rightType;
    if (side === 'left' && !this.dilemma.leftCaptured) {
      this.dilemma.leftCaptured = true;
      this.awardDilemmaSide(sideType, this.dilemma.leftX);
    } else if (side === 'right' && !this.dilemma.rightCaptured) {
      this.dilemma.rightCaptured = true;
      this.awardDilemmaSide(sideType, this.dilemma.rightX);
    }

    // Did player catch BOTH sides?! (Super Imam / Motorcycle feat!)
    if (this.dilemma.leftCaptured && this.dilemma.rightCaptured) {
      this.dilemma.active = false;
      this.dilemma.resolved = true;
      this.bothSidesCaughtThisPrayer += 1;
      this.addScore(250);
      soundEngine.playZoneCombo();
      this.triggerShake(0.25, 4);
      this.addFloatingText(this.imamX, this.imamY - 58, 'İKİSİNE DE YETİŞTİN! +250', '#d9f91b');
      this.showBanner('EFSANE! İkilemin iki tarafına da yetiştin (+250)!', 3.4);
      this.dilemma = null;
      this.emitHud();
    }
  }

  private awardDilemmaSide(type: 'youth' | 'elderly', x: number) {
    this.dilemmasWonThisPrayer += 1;
    if (type === 'youth') {
      this.addScore(100);
      this.addFloatingText(x, GROUND_Y - 54, 'GENÇ EKİBİ +100!', '#fde047');
    } else {
      this.addScore(70);
      // Elderly blessing grants 3 extra in-game minutes of grace before Adhan!
      const activePrayer = this.schedule[this.prayerIndex];
      this.currentMinute = Math.max(activePrayer.windowStartMinute, this.currentMinute - 3);
      this.addFloatingText(x, GROUND_Y - 54, 'DUA BONUSU +70 & VAKİT!', '#7dd3fc');
    }
  }

  private updateDilemma(dt: number) {
    if (!this.dilemma || !this.dilemma.active) return;
    this.dilemma.timeLeft -= dt;
    if (this.dilemma.timeLeft <= 0) {
      // Remove uncaptured dilemma NPCs gently
      const removeUnrecruited = (ids: number[]) => {
        this.npcs = this.npcs.filter((n) => !(ids.includes(n.id) && n.state === 'idle'));
      };
      if (!this.dilemma.leftCaptured) removeUnrecruited(this.dilemma.leftNpcIds);
      if (!this.dilemma.rightCaptured) removeUnrecruited(this.dilemma.rightNpcIds);

      if (this.dilemma.leftCaptured || this.dilemma.rightCaptured) {
        this.showBanner('İkilem tamamlandı — diğer taraf bir dahaki vakte!', 2.4);
      } else {
        this.showBanner('İkilem süresi doldu, diğer cemaate koş!', 2.4);
      }
      this.dilemma = null;
      this.emitHud();
    }
  }

  private deliverFollowingCongregation() {
    const followers = this.npcs.filter((n) => n.state === 'following');
    if (followers.length === 0) return;

    let batchPoints = 0;
    let youthBatch = 0;
    let elderlyBatch = 0;

    for (const f of followers) {
      f.state = 'entering_mosque';
      batchPoints += f.points;
      if (f.isYouth) youthBatch += 1;
      else elderlyBatch += 1;
    }

    // Group delivery bonus if bringing 4+ people at once!
    const groupBonus = followers.length >= 4 ? followers.length * 15 : 0;
    const totalBatch = batchPoints + groupBonus;

    this.youthThisPrayer += youthBatch;
    this.elderlyThisPrayer += elderlyBatch;
    this.totalYouthDay += youthBatch;
    this.totalElderlyDay += elderlyBatch;
    this.addScore(totalBatch);

    // Put on Cübbe at the mosque doorway!
    this.imamOutfit = 'cubbe';
    this.imamBubble = 'Hoş geldiniz, buyrun saf tutalım!';
    this.imamBubbleTimer = 2.0;
    soundEngine.playDeliver();
    this.spawnBurst(MOSQUE_X, GROUND_Y - 26, '#34d399', 18);
    this.addFloatingText(
      MOSQUE_X,
      GROUND_Y - 56,
      `+${totalBatch} CAMİYE GİRDİ (${followers.length} KİŞİ)!`,
      '#86efac'
    );

    // Reward combo delivery with a fresh Motorcycle spawn if none active & not currently riding!
    if (followers.length >= 5 && this.motorcycleTimeLeft <= 0 && !this.motoPickup.active) {
      this.motoPickup = {
        active: true,
        x: Math.random() < 0.5 ? -240 : 240,
        bobPhase: 0,
      };
      this.showBanner('Büyük Cemaat Ödülü: Sokakta 1 Dakikalık Motor belirdi!', 3.0);
    }

    this.emitHud();
  }

  private finishPrayerRound() {
    // Also count any followers currently running with Imam close to mosque or already following
    const trailing = this.npcs.filter((n) => n.state === 'following');
    for (const f of trailing) {
      // Everyone already convinced & walking with Imam makes it to prayer!
      f.state = 'inside_mosque';
      if (f.isYouth) {
        this.youthThisPrayer += 1;
        this.totalYouthDay += 1;
      } else {
        this.elderlyThisPrayer += 1;
        this.totalElderlyDay += 1;
      }
      this.addScore(f.points);
    }

    const activePrayer = this.schedule[this.prayerIndex];
    const summary: PrayerRoundSummary = {
      prayerId: activePrayer.id,
      prayerName: activePrayer.name,
      adhanTimeText: activePrayer.timeText,
      youthCount: this.youthThisPrayer,
      elderlyCount: this.elderlyThisPrayer,
      totalPeople: this.youthThisPrayer + this.elderlyThisPrayer,
      pointsEarned: this.pointsThisPrayer,
      dilemmasWon: this.dilemmasWonThisPrayer,
      bothSidesCaught: this.bothSidesCaughtThisPrayer,
      usedMotorcycle: this.usedMotoThisPrayer,
    };

    this.lastPrayerSummary = summary;
    this.daySummaries.push(summary);
    this.imamOutfit = 'cubbe';
    this.phase = 'PRAYER_SCENE';
    this.heldKeys.clear();
    this.touchMoveDir = 0;

    soundEngine.playPrayerCall();
    this.emitHud();
  }

  private addScore(pts: number) {
    this.score += pts;
    this.pointsThisPrayer += pts;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      try {
        localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
      } catch {
        // Ignore storage errors
      }
    }
  }

  private updateNpcs(dt: number) {
    let followerRank = 0;

    for (const npc of this.npcs) {
      if (npc.bubbleTimer > 0) {
        npc.bubbleTimer = Math.max(0, npc.bubbleTimer - dt);
      }

      // Hop physics
      if (npc.hopY > 0 || npc.hopVy < 0) {
        npc.hopY -= npc.hopVy * dt;
        npc.hopVy += 480 * dt;
        if (npc.hopY <= 0) {
          npc.hopY = 0;
          npc.hopVy = 0;
        }
      }

      if (npc.state === 'following') {
        followerRank += 1;
        const targetX = this.imamX - this.imamFacing * (24 + followerRank * 17);
        const dx = targetX - npc.x;
        const followSpeed = this.motorcycleTimeLeft > 0 ? 340 : npc.isYouth ? 195 : 148;
        if (Math.abs(dx) > 4) {
          npc.facing = dx > 0 ? 1 : -1;
          const step = Math.sign(dx) * Math.min(Math.abs(dx), followSpeed * dt);
          npc.x += step;
        }
      } else if (npc.state === 'entering_mosque') {
        const dx = MOSQUE_X - npc.x;
        if (Math.abs(dx) < 8) {
          npc.state = 'inside_mosque';
        } else {
          npc.facing = dx > 0 ? 1 : -1;
          npc.x += Math.sign(dx) * 210 * dt;
        }
      }
    }

    // Prune NPCs that already entered mosque
    this.npcs = this.npcs.filter((n) => n.state !== 'inside_mosque');
  }

  private updateAmbientParkSeeds(dt: number) {
    this.seedTickTimer -= dt;
    if (this.seedTickTimer > 0) return;
    this.seedTickTimer = 0.42;

    let playedSound = false;
    for (const npc of this.npcs) {
      if (npc.kind === 'youth_sincan' && npc.state === 'idle') {
        if (Math.random() < 0.65) {
          this.spawnParticle(
            npc.x + npc.facing * 5,
            npc.y - 24,
            npc.facing * (28 + Math.random() * 24),
            -38 - Math.random() * 22,
            0.55,
            2,
            Math.random() < 0.5 ? '#f8fafc' : '#334155',
            210
          );
          if (!playedSound && this.phase === 'PLAYING' && Math.abs(npc.x - this.imamX) < 170) {
            soundEngine.playSeedCrack();
            playedSound = true;
          }
        }
      }
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    maxLife: number,
    size: number,
    color: string,
    gravity = 240
  ) {
    for (const p of this.particles) {
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.life = maxLife;
        p.maxLife = maxLife;
        p.size = size;
        p.color = color;
        p.gravity = gravity;
        return;
      }
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 40 + Math.random() * 95;
      this.spawnParticle(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 35,
        0.45 + Math.random() * 0.25,
        2 + (i % 2),
        i % 3 === 0 ? '#ffffff' : color,
        260
      );
    }
  }

  private updateParticles(dt: number) {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string) {
    this.floatingTexts.push({
      x,
      y,
      vy: -28,
      text,
      color,
      life: 1.45,
      maxLife: 1.45,
    });
  }

  private updateFloatingTexts(dt: number) {
    for (const ft of this.floatingTexts) {
      ft.life -= dt;
      ft.y += ft.vy * dt;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
  }

  private triggerShake(duration: number, intensity: number) {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private showBanner(msg: string, duration = 2.6) {
    this.bannerMessage = msg;
    this.bannerTimer = duration;
  }

  // --- Rendering ---

  private render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    const activePrayer = this.schedule[this.prayerIndex] || this.schedule[0];
    const totalWindow = Math.max(1, activePrayer.adhanMinute - activePrayer.windowStartMinute);
    const progress =
      this.phase === 'TITLE'
        ? 0.5
        : Math.max(0, Math.min(1, (this.currentMinute - activePrayer.windowStartMinute) / totalWindow));

    const palette = getSkyPaletteForPrayer(
      this.phase === 'TITLE' ? 'aksam' : activePrayer.id,
      progress
    );

    const shakeX =
      this.shakeTimer > 0 ? (Math.random() * 2 - 1) * this.shakeIntensity : 0;
    const shakeY =
      this.shakeTimer > 0 ? (Math.random() * 2 - 1) * this.shakeIntensity : 0;

    ctx.save();
    ctx.translate(Math.round(shakeX), Math.round(shakeY));

    // 1. Sky + Parallax Hills & Apartments + Road
    drawSkyAndParallax(ctx, this.vw, this.vh, this.cameraX, this.elapsed, palette);

    // 2. Street Lamps
    drawStreetLamps(ctx, this.vw, this.cameraX, palette);

    // 3. Neighborhood Landmarks (Kafe, Sincan Parkı, Bakkal, Cami, Fırın, Basketbol, Halı Saha)
    drawLandmarks(
      ctx,
      this.vw,
      this.cameraX,
      this.elapsed,
      palette,
      this.zones,
      activePrayer.name,
      this.youthThisPrayer + this.elderlyThisPrayer
    );

    // 4. Motorcycle 1-Minute Bonus Pickup
    if (this.phase !== 'TITLE' && this.motoPickup.active) {
      const sx = this.motoPickup.x - this.cameraX;
      if (sx > -40 && sx < this.vw + 40) {
        drawMotorcyclePickup(ctx, this.motoPickup.x, this.cameraX, this.elapsed);
      }
    }

    // 5. NPCs
    for (const npc of this.npcs) {
      const sx = npc.x - this.cameraX;
      if (sx < -60 || sx > this.vw + 60) continue;
      drawNpc(ctx, npc, this.cameraX, this.elapsed);
    }

    // 6. İcra İmamı
    if (this.phase !== 'TITLE') {
      const imamSx = this.imamX - this.cameraX;
      const isDark = activePrayer.id === 'sabah' || activePrayer.id === 'aksam' || activePrayer.id === 'yatsi';
      drawImam(
        ctx,
        imamSx,
        this.imamY,
        this.imamFacing,
        this.imamOutfit,
        this.imamAnimTime,
        Math.abs(this.imamVx) > 8,
        this.invitePulse,
        isDark
      );

      // Imam speech bubble
      if (this.imamBubbleTimer > 0 && this.imamBubble) {
        ctx.font = 'bold 6px "Chakra Petch", sans-serif';
        const tw = Math.min(132, ctx.measureText(this.imamBubble).width + 10);
        const bx = imamSx - tw / 2;
        const by = this.imamY - 54;
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(Math.round(bx), Math.round(by), Math.round(tw), 13);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(bx), Math.round(by), Math.round(tw), 13);
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.fillText(this.imamBubble, Math.round(imamSx), Math.round(by + 9));
      }

      // Mosque compass arrow when carrying followers away from mosque
      const followers = this.npcs.filter((n) => n.state === 'following').length;
      if (followers > 0 && Math.abs(this.imamX - MOSQUE_X) > 140) {
        const dir = MOSQUE_X < this.imamX ? -1 : 1;
        const arrowX = dir === -1 ? 46 : this.vw - 46;
        const distM = Math.round(Math.abs(this.imamX - MOSQUE_X) / 8);
        const pulse = Math.round(Math.sin(this.elapsed * 7) * 2);
        ctx.fillStyle = 'rgba(20, 83, 45, 0.92)';
        ctx.fillRect(arrowX - 36 + pulse * dir, GROUND_Y + 10, 72, 13);
        ctx.strokeStyle = '#86efac';
        ctx.strokeRect(arrowX - 36 + pulse * dir, GROUND_Y + 10, 72, 13);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 6px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          dir === -1 ? `← CAMİ ${distM}m` : `CAMİ ${distM}m →`,
          arrowX + pulse * dir,
          GROUND_Y + 19
        );
      }
    }

    // 7. Particles
    for (const p of this.particles) {
      if (!p.active) continue;
      const sx = p.x - this.cameraX;
      if (sx < -10 || sx > this.vw + 10) continue;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(sx), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 8. Floating Score Popups
    ctx.font = 'bold 7px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      const sx = Math.round(ft.x - this.cameraX);
      const sy = Math.round(ft.y);
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.fillStyle = '#0f172a';
      ctx.fillText(ft.text, sx + 1, sy + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sx, sy);
    }
    ctx.globalAlpha = 1;

    // Subtle time-of-day color wash
    ctx.fillStyle = palette.ambientOverlay;
    ctx.fillRect(0, 0, this.vw, this.vh);

    ctx.restore();
  }

  // --- HUD Snapshot ---

  private emitHud() {
    const activePrayer = this.schedule[this.prayerIndex] || this.schedule[0];
    const totalWindow = Math.max(1, activePrayer.adhanMinute - activePrayer.windowStartMinute);
    const windowProgress = Math.max(
      0,
      Math.min(1, (this.currentMinute - activePrayer.windowStartMinute) / totalWindow)
    );
    const minutesLeft = Math.max(0, Math.ceil(activePrayer.adhanMinute - this.currentMinute));
    const followingCount = this.npcs.filter((n) => n.state === 'following').length;

    // Context-aware interact hint
    let nearInteractHint = '';
    const onMoto = this.motorcycleTimeLeft > 0;
    const radius = onMoto ? 125 : 94;
    const nearbyIdle = this.npcs.find((n) => n.state === 'idle' && Math.abs(n.x - this.imamX) <= radius);
    if (nearbyIdle) {
      nearInteractHint =
        nearbyIdle.kind === 'youth_sincan'
          ? 'SPACE / E: Çekirdekçileri Camiye Davet Et'
          : nearbyIdle.isYouth
          ? 'SPACE / E: Gençleri Camiye Davet Et'
          : 'SPACE / E: Selam Ver & Davet Et';
    } else if (Math.abs(this.imamX - MOSQUE_X) < 70) {
      nearInteractHint = 'Cami Avlusundasın — Cübbe Giyildi!';
    }

    const dilemmaHud =
      this.dilemma && this.dilemma.active
        ? {
            active: true,
            leftLabel: this.dilemma.leftLabel,
            rightLabel: this.dilemma.rightLabel,
            leftType: this.dilemma.leftType,
            rightType: this.dilemma.rightType,
            leftDistMeters: Math.round(Math.abs(this.imamX - this.dilemma.leftX) / 8),
            rightDistMeters: Math.round(Math.abs(this.imamX - this.dilemma.rightX) / 8),
            leftCaptured: this.dilemma.leftCaptured,
            rightCaptured: this.dilemma.rightCaptured,
            timeLeft: Math.max(0, Math.ceil(this.dilemma.timeLeft)),
          }
        : null;

    let motorcyclePickupHint: HudSnapshot['motorcyclePickupHint'] = null;
    if (this.motoPickup.active && this.motorcycleTimeLeft <= 0) {
      const dx = this.motoPickup.x - this.imamX;
      motorcyclePickupHint = {
        active: true,
        direction: dx < -35 ? -1 : dx > 35 ? 1 : 0,
        distMeters: Math.round(Math.abs(dx) / 8),
      };
    }

    this.onHudUpdate({
      phase: this.phase,
      cityName: `${this.city.name} (${this.city.district})`,
      prayerIndex: this.prayerIndex,
      prayerId: activePrayer.id,
      prayerName: activePrayer.name,
      adhanTimeText: activePrayer.timeText,
      currentTimeText: formatMinutesToHHMM(this.currentMinute),
      windowProgress,
      minutesLeft,
      urgent: minutesLeft <= 15,
      speedKey: this.speedKey,
      score: this.score,
      bestScore: this.bestScore,
      outfit: this.imamOutfit,
      motorcycleTimeLeft: this.motorcycleTimeLeft,
      followingCount,
      deliveredThisPrayer: this.youthThisPrayer + this.elderlyThisPrayer,
      youthThisPrayer: this.youthThisPrayer,
      elderlyThisPrayer: this.elderlyThisPrayer,
      totalYouthDay: this.totalYouthDay,
      totalElderlyDay: this.totalElderlyDay,
      imamX: this.imamX,
      nearInteractHint,
      dilemma: dilemmaHud,
      motorcyclePickupHint,
      bannerMessage: this.bannerMessage,
      lastPrayerSummary: this.lastPrayerSummary,
      daySummaries: [...this.daySummaries],
      schedule: this.schedule,
    });
  }

  // --- Events & Resize ---

  private handleResize = () => {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    const aspect = Math.max(1.1, Math.min(2.4, w / Math.max(1, h)));
    this.vh = VH;
    this.vw = Math.max(360, Math.min(620, Math.round(VH * aspect)));
    this.canvas.width = this.vw;
    this.canvas.height = this.vh;
    this.ctx.imageSmoothingEnabled = false;
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'PLAYING' || this.phase === 'PAUSED') {
        this.togglePause();
      }
      return;
    }

    if (this.phase === 'TITLE' && (e.code === 'Enter' || e.code === 'Space')) {
      this.startNewDay();
      return;
    }

    if (this.phase === 'PRAYER_SCENE' && (e.code === 'Enter' || e.code === 'Space')) {
      this.proceedToNextPrayer();
      return;
    }

    if (this.phase === 'PLAYING') {
      if ((e.code === 'Space' || e.code === 'KeyE') && !e.repeat) {
        this.inviteJustPressed = true;
      }
      if ((e.code === 'ArrowUp' || e.code === 'KeyW') && !e.repeat) {
        this.jumpJustPressed = true;
      }
      this.heldKeys.add(e.code);
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private handleBlur = () => {
    this.heldKeys.clear();
    this.touchMoveDir = 0;
  };

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  private unbindEvents() {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }
}
