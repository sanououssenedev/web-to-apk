import React, { useState, useCallback } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { BuildStep, BuildStatus, CustomizationOptions } from '../types';
import {
  generateProjectBundles,
  GeneratedBundles,
  triggerDownload,
} from '../services/projectGenerator';
import {
  RocketLaunchIcon,
  CheckCircleIcon,
  XCircleIcon,
  EnvelopeIcon,
  ArrowDownTrayIcon,
  QrCodeIcon,
  ClipboardIcon,
  CheckIcon,
  DocumentTextIcon,
} from './icons';

interface GenerationPanelProps {
  customization: CustomizationOptions;
  onSaveProject: () => void;
}

const GenerationPanel = ({ customization, onSaveProject }: GenerationPanelProps) => {
  const [status, setStatus] = useState<BuildStatus>({
    step: BuildStep.IDLE,
    message: '',
    progress: 0,
  });
  const [bundles, setBundles] = useState<GeneratedBundles | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [email, setEmail] = useState('');
  const [customQrUrl, setCustomQrUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const handleGenerate = useCallback(async () => {
    setErrorMsg('');
    setBundles(null);
    setStatus({ step: BuildStep.BUILDING, message: 'Préparation des ressources...', progress: 5 });

    try {
      const generated = await generateProjectBundles(customization, (progress, message) => {
        setStatus({ step: BuildStep.BUILDING, progress, message });
      });
      setBundles(generated);
      onSaveProject();
      setStatus({
        step: BuildStep.SUCCESS,
        message: 'Paquets générés et prêts au téléchargement !',
        progress: 100,
      });
    } catch (err) {
      console.error('Project generation error:', err);
      setErrorMsg(
        err instanceof Error ? err.message : 'Erreur lors de la génération des archives ZIP.'
      );
      setStatus({
        step: BuildStep.ERROR,
        message: 'Échec de la génération.',
        progress: 0,
      });
    }
  }, [customization, onSaveProject]);

  const handleDownloadAndroid = () => {
    if (!bundles) return;
    triggerDownload(bundles.androidZip, bundles.androidFileName);
  };

  const handleDownloadCapacitor = () => {
    if (!bundles) return;
    triggerDownload(bundles.capacitorZip, bundles.capacitorFileName);
  };

  const handleDownloadManifest = () => {
    if (!bundles) return;
    const blob = new Blob([bundles.manifestJson], { type: 'application/manifest+json' });
    triggerDownload(blob, 'manifest.webmanifest');
  };

  const handleReset = () => {
    setStatus({ step: BuildStep.IDLE, message: '', progress: 0 });
    setBundles(null);
    setErrorMsg('');
  };

  const buildSummaryText = () => {
    const pkg = bundles?.packageId || customization.packageId;
    return [
      `Application : ${customization.appName}`,
      `URL : ${customization.url}`,
      `Package ID : ${pkg}`,
      `Version : ${customization.version}`,
      `Couleur principale : ${customization.themeColor}`,
      `Splash screen : ${customization.splashScreen.backgroundColor}`,
      '',
      'Build APK gratuit sans Android Studio (GitHub Actions) :',
      '1. Décompressez le ZIP Android téléchargé.',
      '2. Poussez son contenu sur un dépôt GitHub.',
      '3. Ouvrez Actions > Build Android APK > téléchargez app-debug-apk.',
    ].join('\n');
  };

  const handleCopyInstructions = async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`Configuration mobile : ${customization.appName}`);
    const body = encodeURIComponent(buildSummaryText());
    window.location.href = `mailto:${encodeURIComponent(email)}?subject=${subject}&body=${body}`;
  };

  const qrTarget = customQrUrl.trim() || customization.url;

  return (
    <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6 h-fit sticky top-24 flex flex-col">
      <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
        <RocketLaunchIcon className="w-6 h-6 text-indigo-400" />
        Génération
      </h3>

      <div className="flex-grow">
        {status.step === BuildStep.IDLE && (
          <div className="flex flex-col items-center justify-center text-center space-y-4">
            <p className="text-sm text-gray-300">
              Générez de vrais projets téléchargeables avec vos icônes PNG, splash screen, couleurs et workflow GitHub Actions pour compiler l'APK automatiquement.
            </p>
            <button
              type="button"
              onClick={handleGenerate}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-4 rounded-md transition-all duration-300 flex items-center justify-center gap-2 shadow-lg hover:shadow-indigo-500/40"
            >
              <RocketLaunchIcon className="w-5 h-5" />
              <span>Générer les paquets APK / iOS</span>
            </button>
            <div className="w-full text-left bg-gray-900/60 border border-gray-700 rounded-md p-3 text-xs text-gray-400 space-y-1">
              <p className="text-gray-200 font-semibold">Inclus dans le téléchargement :</p>
              <p>• Projet Android WebView + Gradle (.zip)</p>
              <p>• Icônes PNG générées (48 → 512 px)</p>
              <p>• Workflow CI GitHub Actions (build .apk)</p>
              <p>• Projet Capacitor iOS / Android + PWA</p>
            </div>
          </div>
        )}

        {status.step === BuildStep.BUILDING && (
          <div className="space-y-4 py-6">
            <p className="text-sm text-indigo-300 animate-pulse">{status.message}</p>
            <div className="w-full bg-gray-700 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-indigo-500 h-2.5 rounded-full transition-all duration-300"
                style={{ width: `${status.progress}%` }}
              />
            </div>
            <p className="text-sm text-gray-400 text-right">{Math.round(status.progress)}%</p>
          </div>
        )}

        {status.step === BuildStep.ERROR && (
          <div className="space-y-4">
            <div className="text-center p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
              <XCircleIcon className="w-10 h-10 text-red-400 mx-auto mb-2" />
              <h4 className="font-bold text-red-300">Erreur de génération</h4>
              <p className="text-xs text-gray-300 mt-1">{errorMsg}</p>
            </div>
            <button
              type="button"
              onClick={handleGenerate}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 px-4 rounded-md transition-colors"
            >
              Réessayer
            </button>
          </div>
        )}

        {status.step === BuildStep.SUCCESS && bundles && (
          <div className="animate-fade-in space-y-5">
            <div className="text-center p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
              <CheckCircleIcon className="w-10 h-10 text-green-400 mx-auto mb-2" />
              <h4 className="font-bold text-green-300 text-base">Archives générées !</h4>
              <p className="text-xs text-gray-300 mt-1 font-mono break-all">{bundles.packageId}</p>
            </div>

            {/* Android APK Source ZIP */}
            <div className="bg-gray-900/50 p-4 rounded-lg border border-gray-700 space-y-3">
              <h5 className="font-bold text-white text-sm flex items-center gap-2">
                <ArrowDownTrayIcon className="w-4 h-4 text-emerald-400" />
                Android (Projet APK + CI)
              </h5>
              <button
                type="button"
                onClick={handleDownloadAndroid}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 px-3 rounded-md transition-colors flex items-center justify-center gap-2 text-sm"
              >
                <ArrowDownTrayIcon className="w-4 h-4" />
                <span>Télécharger Android (.zip)</span>
              </button>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                Un navigateur ne compile pas de binaire <code className="text-gray-200">.apk</code> directement : poussez ce ZIP sur GitHub pour obtenir votre vrai APK via l'onglet <strong>Actions</strong> (gratuit, ~2 min) ou ouvrez-le dans Android Studio.
              </p>
            </div>

            {/* Capacitor iOS/Android & PWA */}
            <div className="bg-gray-900/50 p-4 rounded-lg border border-gray-700 space-y-2.5">
              <h5 className="font-bold text-white text-sm">iOS / Capacitor & PWA</h5>
              <button
                type="button"
                onClick={handleDownloadCapacitor}
                className="w-full bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-3 rounded-md transition-colors flex items-center justify-center gap-2 text-sm"
              >
                <ArrowDownTrayIcon className="w-4 h-4" />
                <span>Capacitor iOS/Android (.zip)</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadManifest}
                className="w-full bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-600 py-1.5 px-3 rounded-md transition-colors flex items-center justify-center gap-2 text-xs"
              >
                <DocumentTextIcon className="w-4 h-4" />
                <span>manifest.webmanifest (PWA)</span>
              </button>
            </div>

            {/* Real QR Code */}
            <div className="bg-gray-900/50 p-4 rounded-lg border border-gray-700 text-center space-y-2.5">
              <h5 className="font-bold text-white text-sm flex items-center justify-center gap-2">
                <QrCodeIcon className="w-4 h-4 text-indigo-400" />
                QR Code mobile
              </h5>
              <div className="p-2 bg-white rounded-lg inline-block mx-auto shadow-md">
                <QRCodeSVG value={qrTarget} size={116} bgColor="#ffffff" fgColor="#000000" />
              </div>
              <input
                type="url"
                value={customQrUrl}
                onChange={(e) => setCustomQrUrl(e.target.value)}
                placeholder="Coller le lien de votre .apk (optionnel)"
                className="w-full bg-gray-900 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-white focus:ring-2 focus:ring-indigo-500"
              />
              <p className="text-[11px] text-gray-400">
                {customQrUrl.trim()
                  ? "QR code lié à votre URL d'APK."
                  : "QR code pointant vers votre site mobile."}
              </p>
            </div>

            {/* Copy & Email */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleCopyInstructions}
                className="w-full bg-gray-800 hover:bg-gray-700 border border-gray-600 text-gray-200 text-xs font-medium py-2 px-3 rounded-md transition-colors flex items-center justify-center gap-2"
              >
                {copied ? (
                  <>
                    <CheckIcon className="w-4 h-4 text-emerald-400" />
                    <span>Instructions copiées !</span>
                  </>
                ) : (
                  <>
                    <ClipboardIcon className="w-4 h-4" />
                    <span>Copier le guide de build APK</span>
                  </>
                )}
              </button>

              <form onSubmit={handleSendEmail} className="space-y-1.5">
                <label htmlFor="email" className="text-xs font-medium text-gray-300 flex items-center gap-1.5">
                  <EnvelopeIcon className="w-4 h-4" />
                  Envoyer le résumé par email
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="votre.email@example.com"
                    required
                    className="w-full bg-gray-900 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-white focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-md transition-colors"
                    aria-label="Ouvrir le client mail"
                  >
                    <EnvelopeIcon className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="text-xs text-gray-400 hover:text-white w-full pt-1"
            >
              Régénérer après modification
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default GenerationPanel;
