import { GeminiSuggestions } from '../types';

const apiKey = process.env.API_KEY?.trim() || '';

export const isGeminiConfigured = (): boolean => apiKey.length > 0;

const isValidHex = (value: unknown): value is string =>
  typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);

interface BrandPreset {
  name: string;
  color: string;
  splashColor: string;
  description?: string;
}

const KNOWN_BRANDS: Record<string, BrandPreset> = {
  github: { name: 'GitHub', color: '#24292F', splashColor: '#0D1117', description: 'Application mobile pour accéder à vos dépôts GitHub.' },
  wikipedia: { name: 'Wikipedia', color: '#3366CC', splashColor: '#111827', description: "L'encyclopédie libre dans votre poche." },
  wordpress: { name: 'WordPress', color: '#21759B', splashColor: '#0F172A', description: 'Gérez et consultez votre site WordPress.' },
  wix: { name: 'Wix', color: '#0C6EFC', splashColor: '#111827' },
  shopify: { name: 'Shopify', color: '#008060', splashColor: '#0B1F1A' },
  stripe: { name: 'Stripe', color: '#635BFF', splashColor: '#0A2540' },
  youtube: { name: 'YouTube', color: '#FF0000', splashColor: '#0F0F0F' },
  spotify: { name: 'Spotify', color: '#1DB954', splashColor: '#121212' },
  netflix: { name: 'Netflix', color: '#E50914', splashColor: '#141414' },
  twitch: { name: 'Twitch', color: '#9146FF', splashColor: '#0E0E10' },
  discord: { name: 'Discord', color: '#5865F2', splashColor: '#1E1F22' },
  reddit: { name: 'Reddit', color: '#FF4500', splashColor: '#1A1A1B' },
  linkedin: { name: 'LinkedIn', color: '#0A66C2', splashColor: '#0F172A' },
  instagram: { name: 'Instagram', color: '#E1306C', splashColor: '#121212' },
  facebook: { name: 'Facebook', color: '#1877F2', splashColor: '#0F172A' },
  whatsapp: { name: 'WhatsApp', color: '#25D366', splashColor: '#0B141A' },
  telegram: { name: 'Telegram', color: '#26A5E4', splashColor: '#0E1621' },
  notion: { name: 'Notion', color: '#191919', splashColor: '#0F0F0F' },
  figma: { name: 'Figma', color: '#A259FF', splashColor: '#1E1E1E' },
  amazon: { name: 'Amazon', color: '#FF9900', splashColor: '#131921' },
  airbnb: { name: 'Airbnb', color: '#FF5A5F', splashColor: '#111827' },
  medium: { name: 'Medium', color: '#1A8917', splashColor: '#121212' },
  google: { name: 'Google', color: '#4285F4', splashColor: '#111827' },
  apple: { name: 'Apple', color: '#1D1D1F', splashColor: '#000000' },
  tiktok: { name: 'TikTok', color: '#FE2C55', splashColor: '#010101' },
};

const LOCAL_PALETTES: Array<{ color: string; splashColor: string }> = [
  { color: '#6366F1', splashColor: '#0F172A' }, // Indigo
  { color: '#0EA5E9', splashColor: '#082F49' }, // Sky
  { color: '#10B981', splashColor: '#064E3B' }, // Emerald
  { color: '#F59E0B', splashColor: '#1C1917' }, // Amber
  { color: '#EC4899', splashColor: '#1F1226' }, // Pink
  { color: '#8B5CF6', splashColor: '#1E1B4B' }, // Violet
  { color: '#EF4444', splashColor: '#1F1111' }, // Red
  { color: '#14B8A6', splashColor: '#042F2E' }, // Teal
];

const formatHostToName = (host: string): string => {
  const clean = host
    .replace(/^www\./i, '')
    .split('.')[0]
    .replace(/[-_]+/g, ' ')
    .trim();
  if (!clean) return 'Mon App';
  return clean
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
    .slice(0, 28);
};

const hashString = (input: string): number => {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
};

/**
 * Generates a valid Android/iOS reverse-domain package ID from an app name or URL.
 */
export const buildPackageId = (appName: string, url: string): string => {
  let hostPart = 'app';
  try {
    const parsed = new URL(url);
    hostPart = parsed.hostname.replace(/^www\./, '').split('.')[0] || 'app';
  } catch {
    hostPart = appName || 'app';
  }

  const sanitize = (str: string) =>
    str
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');

  const slug = sanitize(appName) || sanitize(hostPart) || 'webapp';
  const safeSlug = /^[0-9]/.test(slug) ? `app${slug}` : slug;
  return `com.instantapp.${safeSlug.slice(0, 24)}`;
};

/**
 * Generates a clean filename/project slug from an app name.
 */
export const buildSlug = (appName: string): string => {
  const slug = appName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'mon-app';
};

/**
 * Generates smart, deterministic app suggestions locally (zero API required).
 * Passing `variantOffset` cycles through curated palettes when the user asks for another idea.
 */
export const getLocalSuggestions = (url: string, variantOffset = 0): GeminiSuggestions => {
  let host = '';
  try {
    host = new URL(url).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    host = '';
  }

  // Match known brand by hostname segment (e.g., fr.wikipedia.org -> wikipedia)
  const parts = host.split('.').filter(Boolean);
  const matchedKey = parts.find((part) => part in KNOWN_BRANDS);
  const brand = matchedKey ? KNOWN_BRANDS[matchedKey] : undefined;

  if (brand && variantOffset === 0) {
    return {
      appName: brand.name,
      description: brand.description || `L'application mobile officielle pour ${brand.name}.`,
      suggestedColor: brand.color,
      suggestedSplashColor: brand.splashColor,
      source: 'local',
    };
  }

  const baseName = brand ? brand.name : formatHostToName(host);
  const paletteIndex = (hashString(host || baseName) + variantOffset) % LOCAL_PALETTES.length;
  const palette = LOCAL_PALETTES[paletteIndex];

  return {
    appName: baseName,
    description: `L'application mobile pour ${baseName}.`,
    suggestedColor: palette.color,
    suggestedSplashColor: palette.splashColor,
    source: 'local',
  };
};

/**
 * Returns app suggestions using Gemini AI when configured and enabled,
 * otherwise uses the smart local analyzer with zero external dependency.
 */
export const getAppSuggestions = async (
  url: string,
  options?: { useAI?: boolean; localVariant?: number }
): Promise<GeminiSuggestions> => {
  const shouldUseAI = options?.useAI !== false && isGeminiConfigured();

  if (!shouldUseAI) {
    return getLocalSuggestions(url, options?.localVariant ?? 0);
  }

  const prompt = `You are configuring a mobile wrapper app (Android APK / iOS) for the website URL "${url}".
Based on your knowledge of this site/brand/domain, return ONLY a valid JSON object with these exact keys:
- "appName": Short, clean, catchy mobile app name (max 24 characters).
- "description": Short 1-sentence description in French.
- "suggestedColor": Primary brand color as a 6-digit hex code (e.g., "#6366F1").
- "suggestedSplashColor": Contrasting dark or brand background color for the splash screen as a 6-digit hex code (e.g., "#111827").

Respond with ONLY the raw JSON object, no markdown fences or extra text.`;

  try {
    // Dynamic import so the SDK isn't even loaded when running in local/no-API mode
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: { responseMimeType: 'application/json' },
    });

    let jsonStr = (response.text ?? '').trim();
    const fenceRegex = /^```(\w*)?\s*\n?(.*?)\n?\s*```$/s;
    const match = jsonStr.match(fenceRegex);
    if (match && match[2]) {
      jsonStr = match[2].trim();
    }

    const parsedData = JSON.parse(jsonStr);

    if (typeof parsedData.appName === 'string' && parsedData.appName.trim().length > 0) {
      return {
        appName: parsedData.appName.trim().slice(0, 32),
        description:
          typeof parsedData.description === 'string' && parsedData.description.trim()
            ? parsedData.description.trim()
            : `L'application mobile pour ${parsedData.appName.trim()}`,
        suggestedColor: isValidHex(parsedData.suggestedColor) ? parsedData.suggestedColor : '#6366F1',
        suggestedSplashColor: isValidHex(parsedData.suggestedSplashColor)
          ? parsedData.suggestedSplashColor
          : '#111827',
        source: 'gemini',
      };
    }

    throw new Error('Invalid data format from Gemini API');
  } catch (error) {
    console.warn('Gemini unavailable, switching to local analyzer:', error);
    return getLocalSuggestions(url, options?.localVariant ?? 0);
  }
};
