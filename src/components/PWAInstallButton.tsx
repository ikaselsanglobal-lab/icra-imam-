import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="pixel-btn flex items-center gap-2 px-3 py-1.5 bg-amber-400 hover:bg-amber-300 border-2 border-amber-100 text-xs font-bold text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-4 h-4" />
        <span>Uygulamayı Yükle</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="pixel-btn flex items-center gap-2 px-3 py-1.5 bg-[#151e32] border-2 border-amber-400/70 text-xs font-semibold text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Ana Ekrana Ekle</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b14]/82 p-4">
            <div className="w-full max-w-sm bg-[#0f172a] border-2 border-amber-400 pixel-panel p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-pixel text-sm text-amber-300">iPhone / iPad Kurulumu</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Kapat"
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                1. Safari alt çubuğundaki <strong>Paylaş</strong> simgesine dokun.<br />
                2. Aşağı kaydırıp <strong>Ana Ekrana Ekle</strong> seçeneğini seç.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="pixel-btn mt-1 w-full py-2 bg-emerald-500 text-slate-950 border-2 border-emerald-200 font-pixel text-xs cursor-pointer"
              >
                TAMAM
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 z-40 flex items-center gap-2 bg-[#1f1608]/95 border-2 border-amber-400 px-3 py-1.5 text-xs font-semibold text-amber-200 pixel-panel pointer-events-none">
      <WifiOff className="w-3.5 h-3.5 text-amber-300" />
      <span>Çevrimdışı Mod — Oyun yerel önbellekten çalışıyor</span>
    </div>
  );
};
