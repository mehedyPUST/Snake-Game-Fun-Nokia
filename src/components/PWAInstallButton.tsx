import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'menu';
  isNokiaClassic?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  isNokiaClassic = false,
}) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [installing, setInstalling] = useState(false);

  if (isInstalled) {
    return null;
  }

  // Keep the header button compact on desktops/iOS when native prompt is ready,
  // and always keep the menu Install App button available so users have a working
  // install flow (native prompt when available, guided steps when inside iframe/iOS).
  if (variant === 'header' && !isInstallable && !isIOS) {
    return null;
  }

  const headerBtnClass = isNokiaClassic
    ? 'bg-[#2E4D13] hover:bg-[#3A6018] border-[#4A7820] text-[#EEFA65]'
    : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/40 text-emerald-300';

  const menuBtnClass =
    'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/50 text-emerald-300';

  const handleInstallClick = async () => {
    if (installing) return;
    if (isInstallable) {
      setInstalling(true);
      try {
        const result = await install();
        if (result === 'unavailable') {
          setShowGuide(true);
        }
      } finally {
        setInstalling(false);
      }
      return;
    }
    setShowGuide(true);
  };

  const label = isIOS && !isInstallable ? (variant === 'header' ? 'Install' : 'Install App') : 'Install App';

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        disabled={installing}
        className={`inline-flex items-center justify-center gap-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80 ${
          variant === 'menu'
            ? `min-h-[42px] px-3.5 py-2 rounded-lg ${menuBtnClass}`
            : `min-h-[34px] px-2.5 py-1.5 rounded-md ${headerBtnClass}`
        }`}
        title="Install Nokia's Vipper as an app"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{installing ? 'Opening...' : label}</span>
      </button>

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-[#111622] border border-white/[0.14] p-5 text-left shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/game-icon.png"
                    alt="Nokia's Vipper icon"
                    className="w-8 h-8 object-contain rounded-lg bg-[#172808] p-1 border border-emerald-400/30"
                  />
                  <h3 className="font-display text-base font-bold text-white">
                    Install Nokia's Vipper
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  aria-label="Close install instructions"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIOS ? (
                <ol className="mt-4 space-y-2.5 text-xs sm:text-sm text-slate-300">
                  <li className="flex items-center gap-2 flex-wrap">
                    <span>1. Tap the</span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/[0.08] rounded text-white font-medium">
                      <Share className="w-3.5 h-3.5" /> Share
                    </span>
                    <span>button in Safari.</span>
                  </li>
                  <li>
                    2. Scroll down and tap{' '}
                    <strong className="text-white">Add to Home Screen</strong>.
                  </li>
                </ol>
              ) : (
                <div className="mt-4 space-y-3 text-xs sm:text-sm text-slate-300">
                  {isInIframe && (
                    <div className="rounded-lg bg-amber-500/10 border border-amber-400/30 px-3 py-2 text-xs text-amber-200">
                      Embedded previews block browser install popups. Open the app directly in your browser tab first to install.
                    </div>
                  )}
                  <ol className="space-y-2.5">
                    <li className="flex items-center gap-2 flex-wrap">
                      <span>1. On Android Chrome, tap</span>
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-white/[0.08] rounded text-white font-medium">
                        <MoreVertical className="w-3.5 h-3.5" /> Menu
                      </span>
                      <span>then <strong className="text-white">Add to Home screen</strong> or <strong className="text-white">Install app</strong> to install it on Android for offline play.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Smartphone className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>
                        2. On Desktop Chrome or Edge, click the <strong className="text-white">Install</strong> icon in the right side of the address bar.
                      </span>
                    </li>
                  </ol>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full rounded-lg bg-amber-400 hover:bg-amber-300 py-2.5 text-xs font-bold text-[#080A0F] transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
