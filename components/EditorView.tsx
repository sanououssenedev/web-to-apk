import { CustomizationOptions } from '../types';
import CustomizationPanel from './CustomizationPanel';
import MobilePreview from './MobilePreview';
import GenerationPanel from './GenerationPanel';

interface EditorViewProps {
  initialUrl: string;
  customization: CustomizationOptions;
  setCustomization: React.Dispatch<React.SetStateAction<CustomizationOptions>>;
  onRegenerateSuggestions: () => void;
  isSuggesting: boolean;
  suggestionSource: 'gemini' | 'local' | null;
  geminiAvailable: boolean;
  useAI: boolean;
  onToggleAI: () => void;
  onSaveProject: () => void;
}

const EditorView = ({
  initialUrl,
  customization,
  setCustomization,
  onRegenerateSuggestions,
  isSuggesting,
  suggestionSource,
  geminiAvailable,
  useAI,
  onToggleAI,
  onSaveProject,
}: EditorViewProps) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 w-full h-full animate-fade-in">
      <div className="lg:col-span-4 xl:col-span-3">
        <CustomizationPanel
          customization={customization}
          setCustomization={setCustomization}
          onRegenerateSuggestions={onRegenerateSuggestions}
          isSuggesting={isSuggesting}
          suggestionSource={suggestionSource}
          geminiAvailable={geminiAvailable}
          useAI={useAI}
          onToggleAI={onToggleAI}
        />
      </div>

      <div className="lg:col-span-4 xl:col-span-6 flex flex-col items-center justify-start">
        <MobilePreview
          url={initialUrl}
          appName={customization.appName}
          appIcon={customization.appIcon}
          themeColor={customization.themeColor}
          splashScreenOptions={customization.splashScreen}
        />
      </div>

      <div className="lg:col-span-4 xl:col-span-3">
        <GenerationPanel customization={customization} onSaveProject={onSaveProject} />
      </div>
    </div>
  );
};

export default EditorView;
