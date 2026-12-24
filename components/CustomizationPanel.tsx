import React, { useRef } from 'react';
import { CustomizationOptions } from '../types';
import {
  PhotoIcon,
  PaintBrushIcon,
  SparklesIcon,
  EyeIcon,
  DocumentTextIcon,
  TrashIcon,
  CodeBracketIcon,
} from './icons';

interface CustomizationPanelProps {
  customization: CustomizationOptions;
  setCustomization: React.Dispatch<React.SetStateAction<CustomizationOptions>>;
  onRegenerateSuggestions: () => void;
  isSuggesting: boolean;
  suggestionSource: 'gemini' | 'local' | null;
  geminiAvailable: boolean;
  useAI: boolean;
  onToggleAI: () => void;
}

const toColorPickerHex = (value: string, fallback: string) =>
  /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;

const CustomizationPanel = ({
  customization,
  setCustomization,
  onRegenerateSuggestions,
  isSuggesting,
  suggestionSource,
  geminiAvailable,
  useAI,
  onToggleAI,
}: CustomizationPanelProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleIconChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setCustomization((prev) => ({ ...prev, appIcon: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveIcon = () => {
    setCustomization((prev) => ({ ...prev, appIcon: null }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const updateField = <K extends keyof CustomizationOptions>(
    key: K,
    value: CustomizationOptions[K]
  ) => {
    setCustomization((prev) => ({ ...prev, [key]: value }));
  };

  const updateSplashScreenField = <K extends keyof CustomizationOptions['splashScreen']>(
    key: K,
    value: CustomizationOptions['splashScreen'][K]
  ) => {
    setCustomization((prev) => ({
      ...prev,
      splashScreen: {
        ...prev.splashScreen,
        [key]: value,
      },
    }));
  };

  return (
    <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6 space-y-5 h-fit sticky top-24">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          <SparklesIcon className="w-6 h-6 text-indigo-400" />
          Personnalisation
        </h3>
        {suggestionSource && (
          <span
            className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
              suggestionSource === 'gemini'
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : 'bg-sky-500/10 text-sky-300 border-sky-500/30'
            }`}
          >
            {suggestionSource === 'gemini' ? 'Gemini AI' : 'Mode local'}
          </span>
        )}
      </div>

      {geminiAvailable && (
        <div className="flex items-center justify-between px-3 py-2 bg-gray-900/50 border border-gray-700 rounded-md">
          <span className="text-xs text-gray-300">Utiliser l'API Gemini</span>
          <button
            type="button"
            onClick={onToggleAI}
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
              useAI ? 'bg-indigo-600' : 'bg-gray-600'
            }`}
            aria-pressed={useAI}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                useAI ? 'translate-x-5' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onRegenerateSuggestions}
        disabled={isSuggesting}
        className="w-full py-2 px-3 rounded-md bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/40 text-indigo-300 text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
      >
        <SparklesIcon className={`w-4 h-4 ${isSuggesting ? 'animate-spin' : ''}`} />
        <span>
          {isSuggesting
            ? 'Génération...'
            : geminiAvailable && useAI
              ? "Suggérer à nouveau avec l'IA"
              : 'Changer de palette (sans API)'}
        </span>
      </button>

      {/* App Icon */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
          <PhotoIcon className="w-5 h-5" />
          Icône de l'application
        </label>
        <div className="flex items-center gap-3">
          <div
            className="w-16 h-16 rounded-lg flex items-center justify-center overflow-hidden border-2 border-dashed border-gray-500 shrink-0 text-white font-bold"
            style={{ backgroundColor: toColorPickerHex(customization.themeColor, '#6366F1') }}
          >
            {customization.appIcon ? (
              <img src={customization.appIcon} alt="App Icon Preview" className="w-full h-full object-cover" />
            ) : (
              <span className="text-lg">
                {(customization.appName || 'A').slice(0, 2).toUpperCase()}
              </span>
            )}
          </div>
          <input
            type="file"
            accept="image/png, image/jpeg, image/webp"
            ref={fileInputRef}
            onChange={handleIconChange}
            className="hidden"
          />
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded-md transition-colors"
            >
              Importer une icône
            </button>
            {customization.appIcon && (
              <button
                type="button"
                onClick={handleRemoveIcon}
                className="px-3 py-1 text-xs text-red-400 hover:text-red-300 flex items-center gap-1 transition-colors"
              >
                <TrashIcon className="w-3.5 h-3.5" />
                Retirer (auto-générer)
              </button>
            )}
          </div>
        </div>
        <p className="text-xs text-gray-500">
          PNG/JPG 512×512 recommandé. Sans image, une icône est générée automatiquement dans les ZIP.
        </p>
      </div>

      {/* App Name */}
      <div className="space-y-2">
        <label htmlFor="appName" className="text-sm font-medium text-gray-300 flex items-center gap-2">
          <DocumentTextIcon className="w-5 h-5" />
          Nom de l'application
        </label>
        <input
          id="appName"
          type="text"
          value={customization.appName}
          onChange={(e) => updateField('appName', e.target.value)}
          className="w-full bg-gray-900 border border-gray-700 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
        />
      </div>

      {/* Package ID & Version */}
      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2 space-y-1.5">
          <label htmlFor="packageId" className="text-xs font-medium text-gray-300 flex items-center gap-1.5">
            <CodeBracketIcon className="w-4 h-4" />
            Package ID
          </label>
          <input
            id="packageId"
            type="text"
            value={customization.packageId}
            onChange={(e) => updateField('packageId', e.target.value)}
            placeholder="com.instantapp.monapp"
            className="w-full bg-gray-900 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-white font-mono focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="appVersion" className="text-xs font-medium text-gray-300 block">
            Version
          </label>
          <input
            id="appVersion"
            type="text"
            value={customization.version}
            onChange={(e) => updateField('version', e.target.value)}
            placeholder="1.0.0"
            className="w-full bg-gray-900 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-white font-mono focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
          />
        </div>
      </div>

      {/* Theme Color */}
      <div className="space-y-2">
        <label htmlFor="themeColor" className="text-sm font-medium text-gray-300 flex items-center gap-2">
          <PaintBrushIcon className="w-5 h-5" />
          Couleur principale
        </label>
        <div className="flex items-center gap-2">
          <input
            id="themeColor"
            type="color"
            value={toColorPickerHex(customization.themeColor, '#6366F1')}
            onChange={(e) => updateField('themeColor', e.target.value)}
            className="p-0 w-10 h-10 border-none rounded-md bg-transparent cursor-pointer shrink-0"
          />
          <input
            type="text"
            value={customization.themeColor}
            onChange={(e) => updateField('themeColor', e.target.value)}
            className="w-full bg-gray-900 border border-gray-700 rounded-md px-3 py-2 text-white font-mono text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
          />
        </div>
      </div>

      {/* Splash Screen Options */}
      <div>
        <h4 className="text-sm font-medium text-gray-300 mb-2">Options du Splash Screen</h4>
        <div className="space-y-3 p-4 bg-gray-900/50 rounded-md border border-gray-700">
          <div className="space-y-1.5">
            <label htmlFor="splashBgColor" className="text-xs text-gray-400 block">
              Couleur de fond
            </label>
            <div className="flex items-center gap-2">
              <input
                id="splashBgColor"
                type="color"
                value={toColorPickerHex(customization.splashScreen.backgroundColor, '#111827')}
                onChange={(e) => updateSplashScreenField('backgroundColor', e.target.value)}
                className="p-0 w-8 h-8 border-none rounded bg-transparent cursor-pointer shrink-0"
              />
              <input
                type="text"
                value={customization.splashScreen.backgroundColor}
                onChange={(e) => updateSplashScreenField('backgroundColor', e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-md px-2.5 py-1.5 text-white font-mono text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-gray-300 text-sm">
              <EyeIcon className="w-5 h-5" />
              Afficher l'icône
            </label>
            <button
              type="button"
              onClick={() => updateSplashScreenField('showIcon', !customization.splashScreen.showIcon)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                customization.splashScreen.showIcon ? 'bg-indigo-600' : 'bg-gray-600'
              }`}
              aria-pressed={customization.splashScreen.showIcon}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  customization.splashScreen.showIcon ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-gray-300 text-sm">
              <EyeIcon className="w-5 h-5" />
              Afficher le nom de l'app
            </label>
            <button
              type="button"
              onClick={() =>
                updateSplashScreenField('showAppName', !customization.splashScreen.showAppName)
              }
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                customization.splashScreen.showAppName ? 'bg-indigo-600' : 'bg-gray-600'
              }`}
              aria-pressed={customization.splashScreen.showAppName}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  customization.splashScreen.showAppName ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomizationPanel;
