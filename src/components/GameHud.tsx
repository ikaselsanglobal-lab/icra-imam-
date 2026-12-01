import React from 'react';
import { Pause, Volume2, VolumeX, ArrowLeft, ArrowRight, Megaphone } from 'lucide-react';
import { HudSnapshot, SpeedKey } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onSelectSpeed: (speed: SpeedKey) => void;
  onTouchMove: (dir: -1 | 0 | 1) => void;
  onTouchInvite: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onToggleMute,
  onPause,
  onSelectSpeed,
  onTouchMove,
  onTouchInvite,
}) => {
  const motoPct = Math.min(100, (hud.motorcycleTimeLeft / 60) * 100);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Perimeter HUD Bar */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Left Cluster: Outfit Portrait + Prayer Clock + 3 Speed Buttons */}
        <div className="pointer-events-auto flex items-center gap-2.5 bg-[#0e1525]/92 border-2 border-[#334155] px-2.5 py-2 pixel-panel">
          {/* Live Active Outfit Portrait */}
          <div
            className={`w-10 h-10 sm:w-11 sm:h-11 shrink-0 overflow-hidden border-2 ${
              hud.outfit === 'motorcycle'
                ? 'border-[#d9f91b] bg-zinc-900'
                : hud.outfit === 'cubbe'
                ? 'border-emerald-400 bg-[#0b2e22]'
                : 'border-sky-400 bg-slate-800'
            }`}
            title={
              hud.outfit === 'motorcycle'
                ? 'Motor Bonusu Kıyafeti'
                : hud.outfit === 'cubbe'
                ? 'Cami Cübbesi'
                : 'Normal İmam Kıyafeti'
            }
          >
            {hud.outfit === 'cubbe' ? (
              <svg viewBox="0 0 28 28" className="w-full h-full pixelated" aria-label="Cami Cübbesi">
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
            ) : (
              <img
                src={
                  hud.outfit === 'motorcycle'
                    ? '/assets/aistudio/image_d861760e.png'
                    : '/assets/aistudio/image_6e134d1f.png'
                }
                alt={hud.outfit === 'motorcycle' ? 'Motor Kıyafeti' : 'Normal İmam Kıyafeti'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            )}
          </div>

          <div className="flex flex-col min-w-[140px] sm:min-w-[175px]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-pixel text-[11px] sm:text-xs text-amber-300 whitespace-nowrap">
                {hud.prayerName}
              </span>
              <span
                className={`font-pixel text-xs sm:text-sm tabular-nums ${
                  hud.urgent ? 'text-rose-400' : 'text-white'
                }`}
              >
                {hud.currentTimeText}
              </span>
            </div>

            {/* Time until Adhan bar */}
            <div className="mt-1 h-2 w-full bg-slate-800 border border-slate-700 overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  hud.urgent ? 'bg-rose-500' : 'bg-amber-400'
                }`}
                style={{ width: `${Math.round(hud.windowProgress * 100)}%` }}
              />
            </div>

            <div className="mt-1 flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
              <span>Ezan {hud.adhanTimeText}</span>
              <span className={hud.urgent ? 'text-rose-300 font-bold' : 'text-slate-400'}>
                {hud.minutesLeft} dk kaldı
              </span>
            </div>
          </div>

          {/* Live 3-Speed Switcher */}
          <div className="hidden sm:flex items-center gap-0.5 bg-[#090e1a] p-0.5 border border-slate-700 ml-1">
            {(['1x', '2x', '4x'] as SpeedKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => onSelectSpeed(key)}
                className={`px-1.5 py-1 font-pixel text-[10px] cursor-pointer whitespace-nowrap shrink-0 ${
                  hud.speedKey === key
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>

        {/* Center Cluster: Active 60s Motorcycle Countdown OR Motorcycle Pickup Hint */}
        <div className="flex flex-col items-center gap-1.5 max-w-xs sm:max-w-md">
          {hud.motorcycleTimeLeft > 0 ? (
            <div className="bg-[#111810]/94 border-2 border-[#d9f91b] px-3 py-1.5 pixel-panel min-w-[190px]">
              <div className="flex items-center justify-between gap-3">
                <span className="font-pixel text-[11px] text-[#d9f91b] whitespace-nowrap">
                  MOTOR BONUSU
                </span>
                <span className="font-pixel text-xs text-white tabular-nums">
                  {Math.ceil(hud.motorcycleTimeLeft)}sn
                </span>
              </div>
              <div className="mt-1 h-2 w-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-[#d9f91b]"
                  style={{ width: `${motoPct.toFixed(1)}%` }}
                />
              </div>
            </div>
          ) : hud.motorcyclePickupHint?.active ? (
            <div className="bg-[#121912]/90 border border-[#d9f91b]/70 px-2.5 py-1 text-[11px] font-pixel text-[#d9f91b] tabular-nums whitespace-nowrap">
              {hud.motorcyclePickupHint.direction === -1
                ? `← MOTOR 60sn (${hud.motorcyclePickupHint.distMeters}m)`
                : hud.motorcyclePickupHint.direction === 1
                ? `MOTOR 60sn (${hud.motorcyclePickupHint.distMeters}m) →`
                : '★ MOTOR YANINDA!'}
            </div>
          ) : null}

          {hud.bannerMessage && (
            <div className="bg-[#0f172a]/92 border border-amber-400/70 px-3 py-1 text-xs font-semibold text-amber-100 text-center">
              {hud.bannerMessage}
            </div>
          )}
        </div>

        {/* Right Cluster: Score, Congregation Counts, Mute & Pause */}
        <div className="pointer-events-auto flex items-center gap-2 bg-[#0e1525]/92 border-2 border-[#334155] px-3 py-2 pixel-panel">
          <div className="flex flex-col items-end tabular-nums pr-1">
            <div className="font-pixel text-sm sm:text-base text-amber-300 leading-none">
              {hud.score.toLocaleString('tr-TR')}
            </div>
            <div className="mt-1 text-[11px] text-slate-300 whitespace-nowrap">
              Peşinde: <span className="text-amber-200 font-bold">{hud.followingCount}</span>
              <span className="mx-1.5 text-slate-500">·</span>
              Camide: <span className="text-emerald-300 font-bold">{hud.deliveredThisPrayer}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
            className="p-2 bg-[#162036] hover:bg-[#1e2c4a] border border-slate-600 text-slate-200 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Duraklat"
            className="p-2 bg-[#162036] hover:bg-[#1e2c4a] border border-slate-600 text-slate-200 cursor-pointer"
          >
            <Pause className="w-4 h-4 text-amber-300" />
          </button>
        </div>
      </div>

      {/* Middle-Sides: Opposite-Direction Dilemma Edge Indicators */}
      {hud.dilemma && hud.dilemma.active && (
        <div className="flex items-center justify-between gap-4 my-auto">
          {/* Left Dilemma Margin Card */}
          <div
            className={`px-2.5 py-2 border-2 pixel-panel max-w-[180px] ${
              hud.dilemma.leftCaptured
                ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                : hud.dilemma.leftType === 'youth'
                ? 'bg-[#1f1608]/92 border-amber-400 text-amber-200'
                : 'bg-[#0b1929]/92 border-sky-400 text-sky-200'
            }`}
          >
            <div className="font-pixel text-[10px] leading-tight">
              {hud.dilemma.leftCaptured ? '✓ ALINDI' : `← ${hud.dilemma.leftLabel}`}
            </div>
            {!hud.dilemma.leftCaptured && (
              <div className="mt-0.5 text-[11px] font-semibold tabular-nums text-white">
                {hud.dilemma.leftDistMeters}m · {hud.dilemma.timeLeft}sn
              </div>
            )}
          </div>

          {/* Right Dilemma Margin Card */}
          <div
            className={`px-2.5 py-2 border-2 pixel-panel max-w-[180px] text-right ${
              hud.dilemma.rightCaptured
                ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                : hud.dilemma.rightType === 'youth'
                ? 'bg-[#1f1608]/92 border-amber-400 text-amber-200'
                : 'bg-[#0b1929]/92 border-sky-400 text-sky-200'
            }`}
          >
            <div className="font-pixel text-[10px] leading-tight">
              {hud.dilemma.rightCaptured ? 'ALINDI ✓' : `${hud.dilemma.rightLabel} →`}
            </div>
            {!hud.dilemma.rightCaptured && (
              <div className="mt-0.5 text-[11px] font-semibold tabular-nums text-white">
                {hud.dilemma.timeLeft}sn · {hud.dilemma.rightDistMeters}m
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom Perimeter: Context Prompt & Touch Controls */}
      <div className="flex items-end justify-between gap-2">
        {/* Touch / Click Left-Right Controls (shown prominently on mobile/tablet) */}
        <div className="pointer-events-auto flex items-center gap-2 sm:opacity-75 hover:opacity-100">
          <button
            type="button"
            aria-label="Sola git"
            onPointerDown={() => onTouchMove(-1)}
            onPointerUp={() => onTouchMove(0)}
            onPointerLeave={() => onTouchMove(0)}
            onPointerCancel={() => onTouchMove(0)}
            className="pixel-btn w-12 h-12 flex items-center justify-center bg-[#0f172a]/90 border-2 border-slate-500 text-amber-200 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Sağa git"
            onPointerDown={() => onTouchMove(1)}
            onPointerUp={() => onTouchMove(0)}
            onPointerLeave={() => onTouchMove(0)}
            onPointerCancel={() => onTouchMove(0)}
            className="pixel-btn w-12 h-12 flex items-center justify-center bg-[#0f172a]/90 border-2 border-slate-500 text-amber-200 cursor-pointer"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        {/* Center Contextual Action Hint */}
        <div className="hidden md:block text-center">
          {hud.nearInteractHint ? (
            <div className="bg-[#0e1525]/92 border border-amber-400/70 px-3 py-1 font-pixel text-[11px] text-amber-200">
              {hud.nearInteractHint}
            </div>
          ) : (
            <div className="text-[11px] text-slate-200/80 bg-[#0e1525]/70 px-2.5 py-0.5">
              {hud.cityName} · {hud.prayerIndex + 1}/5 Vakit
            </div>
          )}
        </div>

        {/* Invite Action Button */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onPointerDown={onTouchInvite}
            className="pixel-btn flex items-center gap-2 px-4 h-12 bg-amber-400 hover:bg-amber-300 border-2 border-amber-100 text-slate-950 font-pixel text-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Megaphone className="w-4 h-4" />
            <span>DAVET ET</span>
          </button>
        </div>
      </div>
    </div>
  );
};
