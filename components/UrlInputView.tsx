import React, { useState } from 'react';
import { SparklesIcon, ArrowRightIcon } from './icons';

interface UrlInputViewProps {
  onSubmit: (url: string) => void;
  isLoading: boolean;
  geminiAvailable: boolean;
}

const normalizeUrl = (raw: string): string => {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const UrlInputView = ({ onSubmit, isLoading, geminiAvailable }: UrlInputViewProps) => {
  const [url, setUrl] = useState<string>('');
  const [error, setError] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = normalizeUrl(url);
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Protocol not supported');
      }
      setError('');
      onSubmit(parsed.toString());
    } catch {
      setError('Veuillez entrer une URL valide (ex: https://example.com)');
    }
  };

  const handleExampleClick = (exampleUrl: string) => {
    setUrl(exampleUrl);
    setError('');
  };

  return (
    <div className="w-full max-w-2xl text-center animate-fade-in-up">
      <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-full px-4 py-1.5 inline-flex items-center gap-2 mb-4">
        <SparklesIcon className="w-5 h-5 text-indigo-400" />
        <span className="text-sm text-indigo-300">
          {geminiAvailable ? 'Mode Gemini AI + Local disponibles' : '100% fonctionnel en mode local (sans API)'}
        </span>
      </div>
      <h2 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400 mb-4">
        Transformez votre site web en application mobile.
      </h2>
      <p className="text-lg text-gray-400 max-w-xl mx-auto mb-8">
        Entrez l'URL de votre site : la configuration est automatique (avec ou sans Gemini AI), puis téléchargez un vrai projet Android APK (avec build cloud GitHub Actions) et Capacitor iOS/Android.
      </p>

      <form onSubmit={handleSubmit} className="max-w-xl mx-auto">
        <div className="flex items-center bg-gray-800/50 border border-gray-700 rounded-lg p-2 focus-within:ring-2 focus-within:ring-indigo-500 transition-shadow shadow-lg">
          <input
            type="text"
            inputMode="url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (error) setError('');
            }}
            placeholder="https://votre-site-web.com"
            className="w-full bg-transparent text-white placeholder-gray-500 focus:outline-none px-4 py-2"
            required
            disabled={isLoading}
          />
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:text-gray-400 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded-md transition-colors duration-300 flex items-center justify-center shrink-0"
            disabled={isLoading || !url.trim()}
          >
            {isLoading ? (
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <>
                <span>Créer</span>
                <ArrowRightIcon className="w-5 h-5 ml-2" />
              </>
            )}
          </button>
        </div>
        {error && <p className="text-red-400 mt-2 text-sm">{error}</p>}
        <div className="mt-4 text-sm text-gray-500">
          Essayez un exemple :
          <button type="button" onClick={() => handleExampleClick('https://fr.wikipedia.org/')} className="text-indigo-400 hover:underline ml-2">Wikipedia</button>
          <span className="mx-2">·</span>
          <button type="button" onClick={() => handleExampleClick('https://fr.wordpress.org/')} className="text-indigo-400 hover:underline">WordPress</button>
          <span className="mx-2">·</span>
          <button type="button" onClick={() => handleExampleClick('https://github.com/')} className="text-indigo-400 hover:underline">GitHub</button>
        </div>
      </form>
    </div>
  );
};

export default UrlInputView;
