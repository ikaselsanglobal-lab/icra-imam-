import { useCallback, useEffect, useRef, useState } from 'react';
import { IcraImamiEngine } from './game/engine';
import { HudSnapshot, SpeedKey } from './game/types';
import { TURKISH_CITIES, computeDailyPrayerSchedule } from './game/prayerTimes';
import { TitleScreen } from './components/TitleScreen';
import { GameHud } from './components/GameHud';
import { DayCompleteModal, PauseModal, PrayerSceneModal } from './components/GameModals';
import { OfflineIndicator } from './components/PWAInstallButton';

const INITIAL_SCHEDULE = computeDailyPrayerSchedule(TURKISH_CITIES[0]);

const INITIAL_HUD: HudSnapshot = {
  phase: 'TITLE',
  cityName: `${TURKISH_CITIES[0].name} (${TURKISH_CITIES[0].district})`,
  prayerIndex: 0,
  prayerId: 'sabah',
  prayerName: INITIAL_SCHEDULE[0].name,
  adhanTimeText: INITIAL_SCHEDULE[0].timeText,
  currentTimeText: INITIAL_SCHEDULE[0].timeText,
  windowProgress: 0,
  minutesLeft: 75,
  urgent: false,
  speedKey: '2x',
  score: 0,
  bestScore: 0,
  outfit: 'normal',
  motorcycleTimeLeft: 0,
  followingCount: 0,
  deliveredThisPrayer: 0,
  youthThisPrayer: 0,
  elderlyThisPrayer: 0,
  totalYouthDay: 0,
  totalElderlyDay: 0,
  imamX: 0,
  nearInteractHint: '',
  dilemma: null,
  motorcyclePickupHint: null,
  bannerMessage: '',
  lastPrayerSummary: null,
  daySummaries: [],
  schedule: INITIAL_SCHEDULE,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<IcraImamiEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedCityId, setSelectedCityId] = useState<string>(TURKISH_CITIES[0].id);
  const [muted, setMuted] = useState<boolean>(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new IcraImamiEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleSelectCity = useCallback((cityId: string) => {
    setSelectedCityId(cityId);
    engineRef.current?.setCity(cityId);
  }, []);

  const handleSelectSpeed = useCallback((speed: SpeedKey) => {
    engineRef.current?.setSpeed(speed);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.startNewDay();
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleReturnTitle = useCallback(() => {
    engineRef.current?.returnToTitle();
  }, []);

  const handleNextPrayer = useCallback(() => {
    engineRef.current?.proceedToNextPrayer();
  }, []);

  const handleTouchMove = useCallback((dir: -1 | 0 | 1) => {
    engineRef.current?.setTouchMove(dir);
  }, []);

  const handleTouchInvite = useCallback(() => {
    engineRef.current?.triggerTouchInvite();
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0e1420]">
      {/* Isolated Full-Viewport Pixel-Art Game Canvas */}
      <canvas
        ref={canvasRef}
        className="block w-full h-full pixelated"
        aria-label="İcra İmamı 2D piksel art oyun alanı"
      />

      {/* Game Shell Overlays */}
      {hud.phase === 'TITLE' && (
        <TitleScreen
          selectedCityId={selectedCityId}
          onSelectCity={handleSelectCity}
          speedKey={hud.speedKey}
          onSelectSpeed={handleSelectSpeed}
          schedule={hud.schedule}
          bestScore={hud.bestScore}
          muted={muted}
          onToggleMute={handleToggleMute}
          onStart={handleStart}
        />
      )}

      {(hud.phase === 'PLAYING' || hud.phase === 'PAUSED') && (
        <GameHud
          hud={hud}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onSelectSpeed={handleSelectSpeed}
          onTouchMove={handleTouchMove}
          onTouchInvite={handleTouchInvite}
        />
      )}

      {hud.phase === 'PAUSED' && (
        <PauseModal
          speedKey={hud.speedKey}
          onSelectSpeed={handleSelectSpeed}
          onResume={handlePause}
          onRestart={handleStart}
          onTitle={handleReturnTitle}
        />
      )}

      {hud.phase === 'PRAYER_SCENE' && (
        <PrayerSceneModal hud={hud} onNextPrayer={handleNextPrayer} />
      )}

      {hud.phase === 'DAY_COMPLETE' && (
        <DayCompleteModal
          hud={hud}
          onPlayAgain={handleStart}
          onTitle={handleReturnTitle}
        />
      )}

      <OfflineIndicator />
    </main>
  );
}
