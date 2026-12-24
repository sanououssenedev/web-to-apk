import { useState, useCallback, useEffect } from 'react';
import { CustomizationOptions, AppStep, SavedProject } from './types';
import {
  getAppSuggestions,
  getLocalSuggestions,
  buildPackageId,
  isGeminiConfigured,
} from './services/geminiService';
import Header from './components/Header';
import UrlInputView from './components/UrlInputView';
import EditorView from './components/EditorView';
import { ArrowPathIcon } from './components/icons';

const STORAGE_KEY = 'instant-app-converter-projects-v1';

const defaultCustomization: CustomizationOptions = {
  url: '',
  appName: '',
  packageId: '',
  version: '1.0.0',
  appIcon: null,
  themeColor: '#6366F1',
  splashScreen: {
    backgroundColor: '#111827',
    showAppName: true,
    showIcon: true,
  },
};

const loadSavedProjects = (): SavedProject[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const App = () => {
  const geminiAvailable = isGeminiConfigured();
  const [useAI, setUseAI] = useState<boolean>(geminiAvailable);
  const [localVariant, setLocalVariant] = useState<number>(0);
  const [step, setStep] = useState<AppStep>(AppStep.URL_INPUT);
  const [initialUrl, setInitialUrl] = useState<string>('');
  const [customization, setCustomization] = useState<CustomizationOptions>(defaultCustomization);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestionSource, setSuggestionSource] = useState<'gemini' | 'local' | null>(null);
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>(() => loadSavedProjects());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedProjects.slice(0, 10)));
    } catch {
      // Ignore quota errors (e.g., very large icon data URLs)
    }
  }, [savedProjects]);

  const applySuggestionsForUrl = useCallback(
    async (url: string, variant = 0, aiEnabled = useAI) => {
      setIsSuggesting(true);
      try {
        const suggestions = await getAppSuggestions(url, {
          useAI: aiEnabled,
          localVariant: variant,
        });
        setSuggestionSource(suggestions.source);
        setCustomization((prev) => ({
          ...prev,
          url,
          appName: suggestions.appName,
          packageId: buildPackageId(suggestions.appName, url),
          themeColor: suggestions.suggestedColor || prev.themeColor,
          splashScreen: {
            ...prev.splashScreen,
            backgroundColor: suggestions.suggestedSplashColor || prev.splashScreen.backgroundColor,
          },
        }));
      } catch (error) {
        console.warn('Falling back to local suggestions:', error);
        const local = getLocalSuggestions(url, variant);
        setSuggestionSource('local');
        setCustomization((prev) => ({
          ...prev,
          url,
          appName: prev.appName || local.appName,
          packageId: prev.packageId || buildPackageId(local.appName, url),
          themeColor: local.suggestedColor,
          splashScreen: {
            ...prev.splashScreen,
            backgroundColor: local.suggestedSplashColor || prev.splashScreen.backgroundColor,
          },
        }));
      } finally {
        setIsSuggesting(false);
      }
    },
    [useAI]
  );

  const handleUrlSubmit = useCallback(
    async (url: string) => {
      setInitialUrl(url);
      setLocalVariant(0);
      await applySuggestionsForUrl(url, 0, useAI);
      setStep(AppStep.EDITING);
    },
    [applySuggestionsForUrl, useAI]
  );

  const handleRegenerateSuggestions = useCallback(async () => {
    if (!initialUrl) return;
    if (geminiAvailable && useAI) {
      await applySuggestionsForUrl(initialUrl, localVariant, true);
    } else {
      const nextVariant = localVariant + 1;
      setLocalVariant(nextVariant);
      await applySuggestionsForUrl(initialUrl, nextVariant, false);
    }
  }, [initialUrl, geminiAvailable, useAI, localVariant, applySuggestionsForUrl]);

  const handleToggleAI = useCallback(() => {
    setUseAI((prev) => !prev);
  }, []);

  const handleSaveCurrentProject = useCallback(() => {
    if (!customization.url) return;
    const entry: SavedProject = {
      ...customization,
      id: `${customization.packageId || customization.url}`,
      updatedAt: new Date().toISOString(),
    };
    setSavedProjects((prev) => [entry, ...prev.filter((p) => p.id !== entry.id)].slice(0, 10));
  }, [customization]);

  const handleLoadProject = useCallback((project: SavedProject) => {
    const { id: _id, updatedAt: _updatedAt, ...opts } = project;
    setInitialUrl(opts.url);
    setCustomization(opts);
    setSuggestionSource('local');
    setStep(AppStep.EDITING);
  }, []);

  const handleDeleteProject = useCallback((id: string) => {
    setSavedProjects((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const handleReset = useCallback(() => {
    setStep(AppStep.URL_INPUT);
    setInitialUrl('');
    setLocalVariant(0);
    setCustomization(defaultCustomization);
    setSuggestionSource(null);
  }, []);

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans flex flex-col">
      <Header
        savedProjects={savedProjects}
        onLoadProject={handleLoadProject}
        onDeleteProject={handleDeleteProject}
        onGoHome={handleReset}
      />
      <main className="flex-grow flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8">
        {step === AppStep.URL_INPUT && (
          <UrlInputView
            onSubmit={handleUrlSubmit}
            isLoading={isSuggesting}
            geminiAvailable={geminiAvailable}
          />
        )}
        {step === AppStep.EDITING && (
          <div className="w-full max-w-7xl mx-auto">
            <button
              type="button"
              onClick={handleReset}
              className="mb-4 flex items-center gap-2 text-indigo-400 hover:text-indigo-300 transition-colors duration-200"
            >
              <ArrowPathIcon className="w-5 h-5" />
              <span>Changer d'URL</span>
            </button>
            <EditorView
              initialUrl={initialUrl}
              customization={customization}
              setCustomization={setCustomization}
              onRegenerateSuggestions={handleRegenerateSuggestions}
              isSuggesting={isSuggesting}
              suggestionSource={suggestionSource}
              geminiAvailable={geminiAvailable}
              useAI={useAI}
              onToggleAI={handleToggleAI}
              onSaveProject={handleSaveCurrentProject}
            />
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
