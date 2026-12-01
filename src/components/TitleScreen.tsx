import React from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { PrayerScheduleItem, SPEED_CONFIGS, SpeedKey } from '../game/types';
import { TURKISH_CITIES } from '../game/prayerTimes';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  speedKey: SpeedKey;
  onSelectSpeed: (speed: SpeedKey) => void;
  schedule: PrayerScheduleItem[];
  bestScore: number;
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedCityId,
  onSelectCity,
  speedKey,
  onSelectSpeed,
  schedule,
  bestScore,
  muted,
  onToggleMute,
  onStart,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 bg-gradient-to-b from-[#0b101d]/70 via-[#0b101d]/45 to-[#0b101d]/88">
      {/* Top quiet utility row */}
      <div className="flex items-center justify-between gap-4">
        <div className="text-xs text-amber-200/90 font-medium tracking-wide tabular-nums">
          {bestScore > 0 ? `En Yüksek Skor: ${bestScore.toLocaleString('tr-TR')}` : '5 Vakit · Retro 2D Mahalle'}
        </div>
        <div className="flex items-center gap-2">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
            className="pixel-btn flex items-center gap-2 px-3 py-1.5 bg-[#151e32] border-2 border-[#334155] text-xs font-semibold text-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            <span>{muted ? 'Ses Kapalı' : 'Ses Açık'}</span>
          </button>
        </div>
      </div>

      {/* Main Title Centerpiece */}
      <div className="mx-auto w-full max-w-3xl flex flex-col items-center gap-5 my-auto">
        {/* Bespoke Retro Pixel SVG Lockup for İCRA İMAMI */}
        <div className="flex flex-col items-center text-center">
          <svg
            viewBox="0 0 420 88"
            className="w-full max-w-[390px] sm:max-w-[460px] h-auto drop-shadow-[0_6px_0_rgba(8,12,24,0.92)]"
            role="img"
            aria-label="İcra İmamı"
          >
            {/* Pixel mosque dome & crescent emblem above wordmark */}
            <rect x="196" y="4" width="28" height="3" fill="#f59e0b" />
            <rect x="208" y="0" width="4" height="10" fill="#fbbf24" />
            <rect x="190" y="10" width="40" height="6" fill="#15803d" />
            <rect x="182" y="16" width="56" height="6" fill="#166534" />
            {/* Side minaret spires */}
            <rect x="158" y="8" width="6" height="14" fill="#e7dec8" />
            <rect x="160" y="3" width="2" height="5" fill="#fbbf24" />
            <rect x="256" y="8" width="6" height="14" fill="#e7dec8" />
            <rect x="258" y="3" width="2" height="5" fill="#fbbf24" />

            {/* Shadow text */}
            <text
              x="213"
              y="66"
              textAnchor="middle"
              fill="#090d18"
              fontFamily="'Silkscreen', monospace"
              fontWeight="700"
              fontSize="40"
              letterSpacing="2"
            >
              İCRA İMAMI
            </text>
            {/* Main golden-cream pixel text */}
            <text
              x="210"
              y="63"
              textAnchor="middle"
              fill="#fef08a"
              stroke="#92400e"
              strokeWidth="2.5"
              paintOrder="stroke"
              fontFamily="'Silkscreen', monospace"
              fontWeight="700"
              fontSize="40"
              letterSpacing="2"
            >
              İCRA İMAMI
            </text>
            {/* Accent underline */}
            <rect x="78" y="75" width="264" height="4" fill="#10b981" />
            <rect x="148" y="75" width="124" height="4" fill="#f59e0b" />
          </svg>
          <p className="mt-1 text-sm sm:text-base text-slate-200 max-w-xl text-balance">
            5 vakit ezanına yetiş, halı sahadan Sincan Parkı&apos;na gençleri ve mahalle büyüklerini camiye topla!
          </p>
        </div>

        {/* Setup Panel: Outfits Showcase + City Prayer Times + 3 Speed Selector */}
        <div className="w-full bg-[#0f172a]/92 border-2 border-[#334155] pixel-panel p-4 sm:p-5 flex flex-col gap-4">
          {/* 3 Imam Outfits (Using User's Real Uploaded Photos + Mosque Cübbe) */}
          <div className="grid grid-cols-3 gap-3">
            <div className="flex items-center gap-2.5 bg-[#162036] border border-[#2b3954] p-2">
              <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 border-2 border-sky-400/70 bg-slate-800 overflow-hidden">
                <img
                  src="/assets/aistudio/image_6e134d1f.png"
                  alt="İcra İmamı Normal Sokak Kıyafeti"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="min-w-0">
                <div className="font-pixel text-[11px] sm:text-xs text-sky-300 truncate">SOKAK MODU</div>
                <div className="text-[11px] text-slate-300 leading-tight mt-0.5">Kareli gömlek ile cemaat toplama</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 bg-[#162036] border border-[#2b3954] p-2">
              <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 border-2 border-[#d9f91b] bg-slate-800 overflow-hidden">
                <img
                  src="/assets/aistudio/image_d861760e.png"
                  alt="İcra İmamı 1 Dakikalık Motor Bonusu Kıyafeti"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="min-w-0">
                <div className="font-pixel text-[11px] sm:text-xs text-[#d9f91b] truncate">MOTOR 60sn</div>
                <div className="text-[11px] text-slate-300 leading-tight mt-0.5">Sarı montlu motorla hızlı yetiş</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 bg-[#162036] border border-[#2b3954] p-2">
              <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 border-2 border-emerald-400 bg-[#0b2e22] flex items-center justify-center">
                {/* Crisp Pixel Cübbe & Sarık Icon */}
                <svg viewBox="0 0 28 28" className="w-11 h-11 pixelated" aria-hidden="true">
                  <rect x="8" y="2" width="12" height="5" fill="#ffffff" />
                  <rect x="8" y="6" width="12" height="2" fill="#f59e0b" />
                  <rect x="9" y="8" width="10" height="7" fill="#f1c29b" />
                  <rect x="10" y="12" width="8" height="4" fill="#1c1917" />
                  <rect x="11" y="10" width="2" height="2" fill="#111827" />
                  <rect x="15" y="10" width="2" height="2" fill="#111827" />
                  <rect x="5" y="16" width="18" height="11" fill="#f8f5ec" />
                  <rect x="11" y="16" width="6" height="11" fill="#059669" />
                  <rect x="10" y="16" width="1" height="11" fill="#f59e0b" />
                  <rect x="17" y="16" width="1" height="11" fill="#f59e0b" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="font-pixel text-[11px] sm:text-xs text-emerald-300 truncate">CAMİ CÜBBESİ</div>
                <div className="text-[11px] text-slate-300 leading-tight mt-0.5">Camiye girince cübbe &amp; saf</div>
              </div>
            </div>
          </div>

          {/* City & 3-Speed Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-700/70">
            {/* City Selection + Live Today Prayer Schedule */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">Şehir &amp; Gerçek Vakitler</span>
                <select
                  value={selectedCityId}
                  onChange={(e) => onSelectCity(e.target.value)}
                  aria-label="Şehir seçimi"
                  className="bg-[#1e293b] border border-slate-600 text-amber-200 text-xs font-semibold px-2.5 py-1 focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  {TURKISH_CITIES.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name} ({city.district})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-300 tabular-nums">
                {schedule.map((item, idx) => (
                  <React.Fragment key={item.id}>
                    <div className="flex flex-col items-center">
                      <span className="text-slate-400 text-[10px]">{item.shortName}</span>
                      <span className="font-semibold text-amber-100">{item.timeText}</span>
                    </div>
                    {idx < schedule.length - 1 && <span className="text-slate-600">·</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* 3 Time Speed Selector */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-slate-300">Zaman Akış Hızı (3 Kademe)</span>
              <div className="grid grid-cols-3 gap-1.5 bg-[#0b1120] p-1 border border-slate-700">
                {(['1x', '2x', '4x'] as SpeedKey[]).map((key) => {
                  const cfg = SPEED_CONFIGS[key];
                  const active = speedKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onSelectSpeed(key)}
                      className={`py-1.5 px-2 text-center transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-amber-400 text-slate-950 font-bold'
                          : 'bg-transparent text-slate-300 hover:text-white hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="font-pixel text-xs">{cfg.shortLabel}</div>
                      <div className={`text-[10px] ${active ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                        {key === '1x' ? '1 sa=60sn' : key === '2x' ? '1 sa=30sn' : '1 sa=15sn'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Single Dominant Start CTA */}
        <button
          type="button"
          onClick={onStart}
          className="pixel-btn flex items-center justify-center gap-3 px-10 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-2 border-emerald-200 font-pixel text-base sm:text-lg tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="w-5 h-5 fill-slate-950" />
          <span>OYUNA BAŞLA</span>
        </button>
      </div>

      {/* Single Flat Control-Hint Line */}
      <div className="text-center text-xs text-slate-300/90 tracking-wide">
        A / D veya ← / → Hareket · Space / E Davet Et · W Zıpla · Shift Koş · Esc Duraklat
      </div>
    </div>
  );
};
