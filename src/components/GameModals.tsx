import React, { useEffect, useRef } from 'react';
import { Play, RotateCcw, Home, Trophy } from 'lucide-react';
import { HudSnapshot, SpeedKey, SPEED_CONFIGS } from '../game/types';
import { drawMosqueInteriorCanvas } from '../game/sprites';

interface PrayerModalProps {
  hud: HudSnapshot;
  onNextPrayer: () => void;
}

export const PrayerSceneModal: React.FC<PrayerModalProps> = ({ hud, onNextPrayer }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const summary = hud.lastPrayerSummary;

  useEffect(() => {
    if (!canvasRef.current || !summary) return;
    drawMosqueInteriorCanvas(
      canvasRef.current,
      summary.youthCount,
      summary.elderlyCount,
      summary.prayerId
    );
  }, [summary]);

  if (!summary) return null;
  const isFinalPrayer = hud.prayerIndex >= hud.schedule.length - 1;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#070b14]/82">
      <div className="w-full max-w-xl bg-[#0f172a] border-2 border-emerald-400/80 pixel-panel p-5 flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3 border-b border-slate-700 pb-3">
          <div>
            <div className="text-xs text-emerald-300 font-semibold">
              Camiye Girildi · Cübbe &amp; Sarık Giyildi
            </div>
            <h2 className="font-pixel text-lg sm:text-xl text-amber-200 mt-0.5">
              {summary.prayerName} ({summary.adhanTimeText})
            </h2>
          </div>
          <div className="text-right tabular-nums">
            <div className="text-[11px] text-slate-400">Vakit Puanı</div>
            <div className="font-pixel text-base text-amber-300">
              +{summary.pointsEarned.toLocaleString('tr-TR')}
            </div>
          </div>
        </div>

        {/* Pixel-Art Mosque Interior Scene with Imam in Cübbe Leading Safs */}
        <div className="w-full border-2 border-[#1e3a2f] bg-[#14532d] overflow-hidden">
          <canvas
            ref={canvasRef}
            width={320}
            height={176}
            className="w-full h-auto block pixelated"
          />
        </div>

        {/* Clean Tabular Breakdown (Zero Pills) */}
        <div className="grid grid-cols-3 gap-3 bg-[#152038] border border-slate-700 p-3 text-center tabular-nums">
          <div>
            <div className="text-[11px] text-slate-400">Genç Cemaat</div>
            <div className="font-pixel text-base text-amber-300 mt-0.5">{summary.youthCount}</div>
          </div>
          <div className="border-x border-slate-700">
            <div className="text-[11px] text-slate-400">Mahalle Büyükleri</div>
            <div className="font-pixel text-base text-sky-300 mt-0.5">{summary.elderlyCount}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Toplam Saf</div>
            <div className="font-pixel text-base text-emerald-300 mt-0.5">{summary.totalPeople} kişi</div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-300">
          <span>
            {summary.bothSidesCaught > 0
              ? 'İkilemde iki tarafa da yetiştin!'
              : summary.usedMotorcycle
              ? '1 dakikalık motor bonusu bu vakitte kullanıldı.'
              : 'Allah kabul etsin hocam!'}
          </span>
          <span className="tabular-nums text-amber-200 font-semibold">
            Toplam: {hud.score.toLocaleString('tr-TR')}
          </span>
        </div>

        <button
          type="button"
          onClick={onNextPrayer}
          className="pixel-btn w-full flex items-center justify-center gap-2 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-2 border-emerald-200 font-pixel text-sm cursor-pointer"
        >
          <Play className="w-4 h-4 fill-slate-950" />
          <span>{isFinalPrayer ? 'GÜN SONU ÖZETİNİ GÖR' : 'SONRAKİ VAKTE GEÇ'}</span>
        </button>
      </div>
    </div>
  );
};

interface PauseModalProps {
  speedKey: SpeedKey;
  onSelectSpeed: (speed: SpeedKey) => void;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  speedKey,
  onSelectSpeed,
  onResume,
  onRestart,
  onTitle,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#070b14]/78">
      <div className="w-full max-w-sm bg-[#0f172a] border-2 border-slate-500 pixel-panel p-5 flex flex-col gap-4">
        <h2 className="font-pixel text-lg text-amber-300 text-center">OYUN DURAKLATILDI</h2>

        <div className="flex flex-col gap-2">
          <span className="text-xs text-slate-300 font-semibold">Zaman Hızı</span>
          <div className="grid grid-cols-3 gap-1.5 bg-[#090e1a] p-1 border border-slate-700">
            {(['1x', '2x', '4x'] as SpeedKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => onSelectSpeed(key)}
                className={`py-1.5 font-pixel text-xs cursor-pointer ${
                  speedKey === key
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {SPEED_CONFIGS[key].shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            onClick={onResume}
            className="pixel-btn w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-500 text-slate-950 border-2 border-emerald-200 font-pixel text-xs cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>DEVAM ET</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="pixel-btn w-full flex items-center justify-center gap-2 py-2.5 bg-[#1e293b] text-amber-200 border-2 border-slate-500 font-pixel text-xs cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>GÜNÜ BAŞTAN BAŞLAT</span>
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="pixel-btn w-full flex items-center justify-center gap-2 py-2.5 bg-[#111827] text-slate-300 border-2 border-slate-700 font-pixel text-xs cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>ANA MENÜ</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface DayCompleteModalProps {
  hud: HudSnapshot;
  onPlayAgain: () => void;
  onTitle: () => void;
}

export const DayCompleteModal: React.FC<DayCompleteModalProps> = ({
  hud,
  onPlayAgain,
  onTitle,
}) => {
  const rank =
    hud.score >= 4500
      ? 'Efsane İcra İmamı'
      : hud.score >= 2800
      ? 'Mahallenin Gözbebeği'
      : hud.score >= 1400
      ? 'Gayretli Hoca'
      : 'Yeni Görev Başlangıcı';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#070b14]/86">
      <div className="w-full max-w-xl bg-[#0f172a] border-2 border-amber-400 pixel-panel p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-slate-700 pb-3">
          <div>
            <div className="text-xs text-emerald-300 font-semibold">5 Vakit Tamamlandı</div>
            <h2 className="font-pixel text-xl text-amber-300 mt-0.5">{rank}</h2>
          </div>
          <div className="flex items-center gap-2 text-amber-300">
            <Trophy className="w-6 h-6" />
            <div className="text-right tabular-nums">
              <div className="font-pixel text-xl leading-none">
                {hud.score.toLocaleString('tr-TR')}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Rekor: {hud.bestScore.toLocaleString('tr-TR')}
              </div>
            </div>
          </div>
        </div>

        {/* 5-Prayer Summary Table */}
        <div className="bg-[#131d33] border border-slate-700 overflow-hidden">
          <table className="w-full text-xs text-left tabular-nums">
            <thead className="bg-[#1b2844] text-slate-300 border-b border-slate-700">
              <tr>
                <th className="py-2 px-3 font-semibold">Vakit</th>
                <th className="py-2 px-2 font-semibold text-center">Genç</th>
                <th className="py-2 px-2 font-semibold text-center">Büyük</th>
                <th className="py-2 px-3 font-semibold text-right">Puan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {hud.daySummaries.map((row) => (
                <tr key={row.prayerId} className="text-slate-200">
                  <td className="py-2 px-3 font-semibold">
                    {row.prayerName}{' '}
                    <span className="text-slate-400 font-normal">({row.adhanTimeText})</span>
                  </td>
                  <td className="py-2 px-2 text-center text-amber-300 font-bold">{row.youthCount}</td>
                  <td className="py-2 px-2 text-center text-sky-300 font-bold">{row.elderlyCount}</td>
                  <td className="py-2 px-3 text-right font-pixel text-emerald-300">
                    +{row.pointsEarned.toLocaleString('tr-TR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-300 tabular-nums">
          <span>
            Toplam Cemaat: <strong className="text-white">{hud.totalYouthDay + hud.totalElderlyDay} kişi</strong> ({hud.totalYouthDay} genç, {hud.totalElderlyDay} büyük)
          </span>
          <span>{hud.cityName}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onPlayAgain}
            className="pixel-btn flex items-center justify-center gap-2 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-2 border-emerald-200 font-pixel text-xs cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>TEKRAR OYNA</span>
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="pixel-btn flex items-center justify-center gap-2 py-3 bg-[#1e293b] hover:bg-[#27364e] text-slate-200 border-2 border-slate-500 font-pixel text-xs cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>ANA MENÜ</span>
          </button>
        </div>
      </div>
    </div>
  );
};
