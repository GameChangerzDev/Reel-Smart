import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SETTINGS_KEY = 'reel_smart_settings';

// ── Strongly-typed settings interface ────────────────────────────────────────
// Exported so callers can reference specific key names.
export interface AppSettings {
  // Boolean toggles
  notifications: boolean;
  location: boolean;
  backgroundTracking: boolean;
  lightMode: boolean;
  automaticTheme: boolean;
  metricUnits: boolean;
  autoSave: boolean;
  // String pickers
  catchLogLayout: string; // 'list' | 'grid'
  catchLogSortBy: string; // 'date' | 'species' | 'weight'
  mapStyle: string; // 'standard' | 'satellite' | 'hybrid'
}

// Kept exported so existing imports don't break.
export type SettingValue = boolean | string;

export const DEFAULT_SETTINGS: AppSettings = {
  notifications: true,
  location: true,
  backgroundTracking: false,
  lightMode: false,
  automaticTheme: false,
  metricUnits: false,
  autoSave: true,
  catchLogLayout: 'list',
  catchLogSortBy: 'date',
  mapStyle: 'standard',
};

let cachedSettings: Record<string, SettingValue> | null = null;
let hasLoadedCache = false;
let loadPromise: Promise<Record<string, SettingValue>> | null = null;
const settingsListeners = new Set<(next: Record<string, SettingValue>) => void>();

function notifySettingsListeners(next: Record<string, SettingValue>) {
  cachedSettings = next;
  hasLoadedCache = true;
  settingsListeners.forEach((listener) => listener(next));
}

function loadSettingsOnce(): Promise<Record<string, SettingValue>> {
  if (hasLoadedCache && cachedSettings) {
    return Promise.resolve(cachedSettings);
  }
  if (!loadPromise) {
    loadPromise = AsyncStorage.getItem(SETTINGS_KEY)
      .then((raw) => {
        let next: Record<string, SettingValue> = { ...DEFAULT_SETTINGS };
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as Record<string, SettingValue>;
            next = { ...DEFAULT_SETTINGS, ...parsed };
          } catch {
            // ignore parse errors, fall back to defaults
          }
        }
        notifySettingsListeners(next);
        return next;
      })
      .catch(() => {
        const fallback: Record<string, SettingValue> = cachedSettings ?? { ...DEFAULT_SETTINGS };
        notifySettingsListeners(fallback);
        return fallback;
      })
      .finally(() => {
        loadPromise = null;
      });
  }
  return loadPromise;
}

export function useSettings() {
  // Internal state uses a loose Record so computed-property mutations
  // never produce TS2322 / TS2345 errors under strict mode.
  // The public API (getSetting / getStringSetting) re-applies strict types.
  const [settings, setSettings] = useState<Record<string, SettingValue>>(
    () => cachedSettings ?? { ...DEFAULT_SETTINGS }
  );
  const [loaded, setLoaded] = useState(hasLoadedCache);

  // Subscribe to shared settings cache and load persisted settings once.
  useEffect(() => {
    const listener = (next: Record<string, SettingValue>) => {
      setSettings(next);
      setLoaded(true);
    };
    settingsListeners.add(listener);
    if (hasLoadedCache && cachedSettings) {
      setSettings(cachedSettings);
      setLoaded(true);
    } else {
      void loadSettingsOnce();
    }
    return () => {
      settingsListeners.delete(listener);
    };
  }, []);

  const persist = useCallback((next: Record<string, SettingValue>) => {
    AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next)).catch(console.error);
  }, []);

  /** Toggle a boolean setting. No-ops silently on string keys. */
  const toggle = useCallback(
    (key: string) => {
      const base = cachedSettings ?? settings;
      const current = base[key];
      if (typeof current !== 'boolean') return;
      const next = { ...base, [key]: !current };
      notifySettingsListeners(next);
      persist(next);
    },
    [persist, settings]
  );

  /** Set any setting to a new value. */
  const setSetting = useCallback(
    (key: string, value: SettingValue) => {
      const base = cachedSettings ?? settings;
      const next = { ...base, [key]: value };
      notifySettingsListeners(next);
      persist(next);
    },
    [persist, settings]
  );

  /**
   * Get a boolean setting safely — always returns a strict `boolean`.
   * Safe to pass directly to `Switch.value` or any boolean argument.
   */
  const getSetting = useCallback(
    (key: string): boolean => {
      const val = settings[key] ?? DEFAULT_SETTINGS[key as keyof AppSettings];
      return typeof val === 'boolean' ? val : false;
    },
    [settings]
  );

  /**
   * Get a string setting safely — always returns a `string`.
   */
  const getStringSetting = useCallback(
    (key: string): string => {
      const val = settings[key] ?? DEFAULT_SETTINGS[key as keyof AppSettings];
      return typeof val === 'string' ? val : String(val);
    },
    [settings]
  );

  return { settings, toggle, setSetting, getSetting, getStringSetting, loaded };
}
