export type GamePhase =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'PRAYER_SCENE'
  | 'DAY_COMPLETE';

export type PrayerId = 'sabah' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi';

export type SpeedKey = '1x' | '2x' | '4x';

export interface SpeedConfig {
  key: SpeedKey;
  label: string;
  shortLabel: string;
  /** In-game minutes elapsed per real second. 1x = 1 hour per 60s = 1 min/sec. */
  gameMinutesPerRealSec: number;
}

export const SPEED_CONFIGS: Record<SpeedKey, SpeedConfig> = {
  '1x': {
    key: '1x',
    label: '1x · 1 Saat = 60 sn',
    shortLabel: '1x',
    gameMinutesPerRealSec: 1.0,
  },
  '2x': {
    key: '2x',
    label: '2x · 1 Saat = 30 sn',
    shortLabel: '2x',
    gameMinutesPerRealSec: 2.0,
  },
  '4x': {
    key: '4x',
    label: '4x · 1 Saat = 15 sn',
    shortLabel: '4x',
    gameMinutesPerRealSec: 4.0,
  },
};

export interface CityInfo {
  id: string;
  name: string;
  district: string;
  lat: number;
  lon: number;
  tzOffset: number; // Turkey UTC+3
}

export interface PrayerScheduleItem {
  id: PrayerId;
  name: string;
  shortName: string;
  /** Real minutes since midnight [0..1440) */
  adhanMinute: number;
  timeText: string;
  /** Active gathering window start minute */
  windowStartMinute: number;
}

export type ImamOutfit = 'normal' | 'motorcycle' | 'cubbe';

export type BonusZoneType = 'kafe' | 'park_sincan' | 'basketbol' | 'halisaha';

export interface BonusZone {
  id: string;
  type: BonusZoneType;
  label: string;
  x: number;
  width: number;
  active: boolean;
  cleared: boolean;
  bonusAwarded: boolean;
  comboPoints: number;
}

export type NpcKind = 'elderly_amca' | 'elderly_teyze' | 'youth_street' | 'youth_football' | 'youth_basket' | 'youth_cafe' | 'youth_sincan';

export type NpcState = 'idle' | 'following' | 'entering_mosque' | 'inside_mosque';

export interface NpcEntity {
  id: number;
  kind: NpcKind;
  isYouth: boolean;
  x: number;
  y: number;
  homeX: number;
  facing: 1 | -1;
  state: NpcState;
  invitesNeeded: number;
  invitesReceived: number;
  points: number;
  zoneId?: string;
  dilemmaSide?: 'left' | 'right';
  animPhase: number;
  bubbleText: string;
  bubbleTimer: number;
  shirtColor: string;
  accentColor: string;
  /** Subtle hop offset when recruited or cracking seeds */
  hopY: number;
  hopVy: number;
}

export interface DilemmaEvent {
  id: number;
  active: boolean;
  resolved: boolean;
  leftType: 'youth' | 'elderly';
  rightType: 'youth' | 'elderly';
  leftX: number;
  rightX: number;
  leftLabel: string;
  rightLabel: string;
  leftCaptured: boolean;
  rightCaptured: boolean;
  timeLeft: number;
  maxTime: number;
  leftNpcIds: number[];
  rightNpcIds: number[];
}

export interface MotorcyclePickup {
  active: boolean;
  x: number;
  bobPhase: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface PrayerRoundSummary {
  prayerId: PrayerId;
  prayerName: string;
  adhanTimeText: string;
  youthCount: number;
  elderlyCount: number;
  totalPeople: number;
  pointsEarned: number;
  dilemmasWon: number;
  bothSidesCaught: number;
  usedMotorcycle: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  cityName: string;
  prayerIndex: number;
  prayerId: PrayerId;
  prayerName: string;
  adhanTimeText: string;
  currentTimeText: string;
  /** 0..1 progress across active prayer gathering window */
  windowProgress: number;
  /** Remaining in-game minutes until Adhan */
  minutesLeft: number;
  urgent: boolean;
  speedKey: SpeedKey;
  score: number;
  bestScore: number;
  outfit: ImamOutfit;
  motorcycleTimeLeft: number; // 0..60 seconds
  followingCount: number;
  deliveredThisPrayer: number;
  youthThisPrayer: number;
  elderlyThisPrayer: number;
  totalYouthDay: number;
  totalElderlyDay: number;
  imamX: number;
  nearInteractHint: string;
  dilemma: {
    active: boolean;
    leftLabel: string;
    rightLabel: string;
    leftType: 'youth' | 'elderly';
    rightType: 'youth' | 'elderly';
    leftDistMeters: number;
    rightDistMeters: number;
    leftCaptured: boolean;
    rightCaptured: boolean;
    timeLeft: number;
  } | null;
  motorcyclePickupHint: {
    active: boolean;
    direction: -1 | 0 | 1;
    distMeters: number;
  } | null;
  bannerMessage: string;
  lastPrayerSummary: PrayerRoundSummary | null;
  daySummaries: PrayerRoundSummary[];
  schedule: PrayerScheduleItem[];
}
