export enum AppStep {
  URL_INPUT,
  EDITING,
}

export enum BuildStep {
  IDLE,
  BUILDING,
  SUCCESS,
  ERROR,
}

export interface BuildStatus {
  step: BuildStep;
  message: string;
  progress: number;
}

export interface SplashScreenOptions {
  backgroundColor: string;
  showIcon: boolean;
  showAppName: boolean;
}

export interface CustomizationOptions {
  url: string;
  appName: string;
  packageId: string;
  version: string;
  appIcon: string | null; // Base64 data URL
  themeColor: string;
  splashScreen: SplashScreenOptions;
}

export interface SavedProject extends CustomizationOptions {
  id: string;
  updatedAt: string;
}

export interface GeminiSuggestions {
  appName: string;
  description: string;
  suggestedColor: string;
  suggestedSplashColor?: string;
  source: 'gemini' | 'local';
}
