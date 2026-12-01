import { CityInfo, PrayerId, PrayerScheduleItem } from './types';

export const TURKISH_CITIES: CityInfo[] = [
  { id: 'ankara', name: 'Ankara', district: 'Sincan', lat: 39.975, lon: 32.58, tzOffset: 3 },
  { id: 'istanbul', name: 'İstanbul', district: 'Üsküdar', lat: 41.022, lon: 29.015, tzOffset: 3 },
  { id: 'konya', name: 'Konya', district: 'Meram', lat: 37.871, lon: 32.484, tzOffset: 3 },
  { id: 'izmir', name: 'İzmir', district: 'Konak', lat: 38.419, lon: 27.129, tzOffset: 3 },
  { id: 'bursa', name: 'Bursa', district: 'Osmangazi', lat: 40.183, lon: 29.067, tzOffset: 3 },
  { id: 'trabzon', name: 'Trabzon', district: 'Ortahisar', lat: 41.001, lon: 39.718, tzOffset: 3 },
];

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function sinD(d: number) {
  return Math.sin(d * DEG2RAD);
}
function cosD(d: number) {
  return Math.cos(d * DEG2RAD);
}
function tanD(d: number) {
  return Math.tan(d * DEG2RAD);
}
function asinD(x: number) {
  return Math.asin(Math.max(-1, Math.min(1, x))) * RAD2DEG;
}
function acosD(x: number) {
  return Math.acos(Math.max(-1, Math.min(1, x))) * RAD2DEG;
}
function atan2D(y: number, x: number) {
  return Math.atan2(y, x) * RAD2DEG;
}
function acotD(x: number) {
  return Math.atan(1 / x) * RAD2DEG;
}

function fixAngle(a: number) {
  const res = a - 360 * Math.floor(a / 360);
  return res < 0 ? res + 360 : res;
}

function fixHour(h: number) {
  const res = h - 24 * Math.floor(h / 24);
  return res < 0 ? res + 24 : res;
}

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { decl: number; eqt: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * sinD(g) + 0.02 * sinD(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = atan2D(cosD(e) * sinD(L), cosD(L)) / 15;
  const decl = asinD(sinD(e) * sinD(L));
  const eqt = q / 15 - fixHour(RA);
  return { decl, eqt };
}

function sunAngleHourDiff(angle: number, lat: number, decl: number): number {
  const cosH = (-sinD(angle) - sinD(lat) * sinD(decl)) / (cosD(lat) * cosD(decl));
  return acosD(cosH) / 15;
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const wrapped = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(wrapped / 60);
  const mm = wrapped % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Computes accurate Diyanet-calibrated Turkish 5 daily prayer times for the given city and date.
 */
export function computeDailyPrayerSchedule(city: CityInfo, date: Date = new Date()): PrayerScheduleItem[] {
  const jd = julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) - city.lon / (15 * 24);
  const { decl, eqt } = sunPosition(jd + 0.5);

  const solarNoon = fixHour(12 - eqt + city.tzOffset - city.lon / 15);

  // Diyanet Turkey standard angles: Fajr 18°, Maghrib 0.833° + temkin, Isha 17°
  const fajrHour = solarNoon - sunAngleHourDiff(18, city.lat, decl);
  const dhuhrHour = solarNoon + 5 / 60; // +5 min temkin
  const asrAngle = -acotD(1 + tanD(Math.abs(city.lat - decl)));
  const asrHour = solarNoon + sunAngleHourDiff(asrAngle, city.lat, decl);
  const maghribHour = solarNoon + sunAngleHourDiff(0.833, city.lat, decl) + 5 / 60;
  const ishaHour = solarNoon + sunAngleHourDiff(17, city.lat, decl);

  const toMin = (h: number) => Math.round(fixHour(h) * 60);

  const fajrMin = toMin(fajrHour);
  const dhuhrMin = toMin(dhuhrHour);
  const asrMin = toMin(asrHour);
  const maghribMin = toMin(maghribHour);
  const ishaMin = toMin(ishaHour);

  // Each prayer has an exciting 75 in-game minute gathering window leading right up to Adhan.
  const WINDOW_MINUTES = 75;

  const raw: Array<{ id: PrayerId; name: string; shortName: string; adhanMinute: number }> = [
    { id: 'sabah', name: 'Sabah Namazı', shortName: 'Sabah', adhanMinute: fajrMin },
    { id: 'ogle', name: 'Öğle Namazı', shortName: 'Öğle', adhanMinute: dhuhrMin },
    { id: 'ikindi', name: 'İkindi Namazı', shortName: 'İkindi', adhanMinute: asrMin },
    { id: 'aksam', name: 'Akşam Namazı', shortName: 'Akşam', adhanMinute: maghribMin },
    { id: 'yatsi', name: 'Yatsı Namazı', shortName: 'Yatsı', adhanMinute: ishaMin },
  ];

  return raw.map((item, idx) => {
    const prevAdhan = idx > 0 ? raw[idx - 1].adhanMinute + 10 : item.adhanMinute - WINDOW_MINUTES;
    const windowStartMinute = Math.max(prevAdhan, item.adhanMinute - WINDOW_MINUTES);
    return {
      ...item,
      timeText: formatMinutesToHHMM(item.adhanMinute),
      windowStartMinute,
    };
  });
}

export interface SkyPalette {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  hillFar: string;
  hillNear: string;
  buildingTint: string;
  windowGlow: number; // 0..1
  starAlpha: number; // 0..1
  lampAlpha: number; // 0..1
  celestialType: 'moon' | 'sun';
  celestialXRatio: number; // 0..1
  celestialYRatio: number; // 0.1..0.6
  mahyaLit: boolean;
  floodlightsLit: boolean;
  ambientOverlay: string;
}

export function getSkyPaletteForPrayer(prayerId: PrayerId, progress: number): SkyPalette {
  // Progress 0..1 moves slightly closer to the prayer's natural lighting moment
  switch (prayerId) {
    case 'sabah':
      return {
        skyTop: '#161b36',
        skyMid: '#3a2c54',
        skyHorizon: progress > 0.5 ? '#c46c5e' : '#8a4c5e',
        hillFar: '#23203d',
        hillNear: '#1a1c30',
        buildingTint: '#25293e',
        windowGlow: 0.72,
        starAlpha: Math.max(0.15, 0.85 - progress * 0.65),
        lampAlpha: 0.85,
        celestialType: 'moon',
        celestialXRatio: 0.22 + progress * 0.08,
        celestialYRatio: 0.24 - progress * 0.04,
        mahyaLit: true,
        floodlightsLit: true,
        ambientOverlay: 'rgba(26, 20, 56, 0.18)',
      };
    case 'ogle':
      return {
        skyTop: '#2b78c5',
        skyMid: '#5fa8e6',
        skyHorizon: '#b9e0f7',
        hillFar: '#5c859e',
        hillNear: '#476e66',
        buildingTint: '#d6c8b2',
        windowGlow: 0.05,
        starAlpha: 0,
        lampAlpha: 0,
        celestialType: 'sun',
        celestialXRatio: 0.45 + progress * 0.12,
        celestialYRatio: 0.16,
        mahyaLit: false,
        floodlightsLit: false,
        ambientOverlay: 'rgba(255, 250, 230, 0.04)',
      };
    case 'ikindi':
      return {
        skyTop: '#3c6e9c',
        skyMid: '#8eaec4',
        skyHorizon: '#f2c179',
        hillFar: '#6b6d82',
        hillNear: '#545b58',
        buildingTint: '#c9a986',
        windowGlow: 0.18,
        starAlpha: 0,
        lampAlpha: 0.15,
        celestialType: 'sun',
        celestialXRatio: 0.68 + progress * 0.12,
        celestialYRatio: 0.26 + progress * 0.12,
        mahyaLit: false,
        floodlightsLit: false,
        ambientOverlay: 'rgba(245, 170, 66, 0.10)',
      };
    case 'aksam':
      return {
        skyTop: '#26234a',
        skyMid: '#8a3d52',
        skyHorizon: '#ee7b45',
        hillFar: '#3a243d',
        hillNear: '#2a1d30',
        buildingTint: '#4f3847',
        windowGlow: 0.85,
        starAlpha: progress * 0.55,
        lampAlpha: 0.9,
        celestialType: 'sun',
        celestialXRatio: 0.84,
        celestialYRatio: 0.44 + progress * 0.14,
        mahyaLit: true,
        floodlightsLit: true,
        ambientOverlay: 'rgba(180, 68, 35, 0.15)',
      };
    case 'yatsi':
    default:
      return {
        skyTop: '#080e1f',
        skyMid: '#121d38',
        skyHorizon: '#1f2e4f',
        hillFar: '#10182b',
        hillNear: '#0c1324',
        buildingTint: '#1b2438',
        windowGlow: 0.96,
        starAlpha: 0.95,
        lampAlpha: 1.0,
        celestialType: 'moon',
        celestialXRatio: 0.74,
        celestialYRatio: 0.2,
        mahyaLit: true,
        floodlightsLit: true,
        ambientOverlay: 'rgba(8, 14, 34, 0.28)',
      };
  }
}
