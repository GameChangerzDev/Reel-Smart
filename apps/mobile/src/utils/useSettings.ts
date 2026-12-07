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
  metricUnits: false,
  autoSave: true,
  catchLogLayout: 'list',
  catchLogSortBy: 'date',
  mapStyle: 'standard',
};

export function useSettings() {
  // Internal state uses a loose Record so computed-property mutations
  // never produce TS2322 / TS2345 errors under strict mode.
  // The public API (getSetting / getStringSetting) re-applies strict types.
  const [settings, setSettings] = useState<Record<string, SettingValue>>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  // Load persisted settings on mount
  useEffect(() => {
    AsyncStorage.getItem(SETTINGS_KEY)
      .then((raw) => {
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as Record<string, SettingValue>;
            setSettings({ ...DEFAULT_SETTINGS, ...parsed });
          } catch {
            // ignore parse errors, fall back to defaults
          }
        }
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  const persist = useCallback((next: Record<string, SettingValue>) => {
    AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next)).catch(console.error);
  }, []);

  /** Toggle a boolean setting. No-ops silently on string keys. */
  const toggle = useCallback(
    (key: string) => {
      setSettings((prev) => {
        const current = prev[key];
        if (typeof current !== 'boolean') return prev;
        const next = { ...prev, [key]: !current };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  /** Set any setting to a new value. */
  const setSetting = useCallback(
    (key: string, value: SettingValue) => {
      setSettings((prev) => {
        const next = { ...prev, [key]: value };
        persist(next);
        return next;
      });
    },
    [persist]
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
