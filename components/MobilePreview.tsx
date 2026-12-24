import { useState, useEffect, useCallback } from 'react';
import { SplashScreenOptions } from '../types';
import {
  WifiIcon,
  SignalIcon,
  BatteryIcon,
  PlayIcon,
  ArrowTopRightOnSquareIcon,
} from './icons';

interface MobilePreviewProps {
  url: string;
  appName: string;
  appIcon: string | null;
  themeColor: string;
  splashScreenOptions: SplashScreenOptions;
}

const MobilePreview = ({
  url,
  appName,
  appIcon,
  themeColor,
  splashScreenOptions,
}: MobilePreviewProps) => {
  const [isLoading, setIsLoading] = useState(true);
  const [showSplash, setShowSplash] = useState(true);
  const [splashKey, setSplashKey] = useState(0);

  const replaySplash = useCallback(() => {
    setSplashKey((k) => k + 1);
  }, []);

  useEffect(() => {
    setShowSplash(true);
    const splashTimer = setTimeout(() => {
      setShowSplash(false);
      setIsLoading(true);
    }, 1600);

    return () => clearTimeout(splashTimer);
  }, [url, splashKey]);

  const handleIframeLoad = () => {
    setIsLoading(false);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-2 mb-3">
        <button
          type="button"
          onClick={replaySplash}
          className="px-3 py-1.5 text-xs font-medium text-gray-200 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-md transition-colors flex items-center gap-1.5"
        >
          <PlayIcon className="w-3.5 h-3.5 text-indigo-400" />
          Rejouer le splash
        </button>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="px-3 py-1.5 text-xs font-medium text-gray-200 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-md transition-colors flex items-center gap-1.5"
        >
          <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5 text-indigo-400" />
          Ouvrir le site
        </a>
      </div>

      <div className="relative w-[340px] sm:w-[360px] h-[700px] sm:h-[740px] bg-black rounded-[40px] p-3 shadow-2xl shadow-indigo-900/20 border-4 border-gray-700 transition-transform duration-300">
        <div className="relative w-full h-full bg-gray-800 rounded-[30px] overflow-hidden flex flex-col">
          {/* Notch */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-5 bg-black rounded-b-xl z-20" />

          {/* Status Bar */}
          <div
            className="h-10 px-5 flex items-center justify-between shrink-0 z-10"
            style={{ backgroundColor: themeColor }}
          >
            <span className="text-white font-semibold text-xs">10:30</span>
            <div className="flex items-center gap-1.5">
              <SignalIcon className="w-3.5 h-3.5 text-white" />
              <WifiIcon className="w-3.5 h-3.5 text-white" />
              <BatteryIcon className="w-4 h-4 text-white" />
            </div>
          </div>

          {/* Content */}
          <div className="flex-grow bg-gray-900 relative">
            {showSplash ? (
              <div
                key={`splash-${splashKey}`}
                className="absolute inset-0 flex flex-col items-center justify-center gap-4 animate-fade-in px-6 text-center"
                style={{ backgroundColor: splashScreenOptions.backgroundColor }}
              >
                {splashScreenOptions.showIcon && (
                  <div
                    className="w-24 h-24 rounded-2xl flex items-center justify-center overflow-hidden shadow-xl text-white text-3xl font-bold"
                    style={{ backgroundColor: themeColor }}
                  >
                    {appIcon ? (
                      <img src={appIcon} alt="Splash Icon" className="w-full h-full object-cover" />
                    ) : (
                      <span>{(appName || 'A').slice(0, 2).toUpperCase()}</span>
                    )}
                  </div>
                )}
                {splashScreenOptions.showAppName && (
                  <h1 className="text-2xl font-bold text-white mt-2">{appName}</h1>
                )}
              </div>
            ) : (
              <>
                {isLoading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 gap-3 px-6 text-center">
                    <div className="w-8 h-8 border-4 border-t-indigo-500 border-gray-600 rounded-full animate-spin" />
                    <p className="text-xs text-gray-400">Chargement de l'aperçu…</p>
                  </div>
                )}
                <iframe
                  key={url}
                  src={url}
                  onLoad={handleIframeLoad}
                  className={`w-full h-full border-0 transition-opacity duration-500 ${
                    isLoading ? 'opacity-0' : 'opacity-100'
                  }`}
                  title="Mobile Preview"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                />
              </>
            )}
          </div>
        </div>
      </div>

      <p className="text-xs text-gray-500 mt-4 text-center max-w-xs">
        Si l'écran reste blanc, le site bloque l'affichage en iframe (X-Frame-Options/CSP) — il s'ouvrira normalement dans la WebView Android/iOS.
      </p>
    </div>
  );
};

export default MobilePreview;
