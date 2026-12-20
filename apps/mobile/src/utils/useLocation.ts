/**
 * useLocation.ts — Shared location utility for all Reel-Smart screens
 *
 * Why a shared hook?
 * ──────────────────
 * Each tab was implementing its own location logic independently, leading to:
 * • Duplicate permission requests (rate-limited on Android)
 * • Inconsistent fallback chains (some screens missing getLastKnownPositionAsync)
 * • getLastKnownPositionAsync missing the "any age" fallback causing null returns
 * • getCurrentPositionAsync called without a timeout → hung forever on some devices
 *
 * This module provides:
 * 1. Module-level permission result cache (one request per session)
 * 2. Module-level location cache with TTL (5 min)
 * 3. Deduplication: concurrent callers share one pending GPS request
 * 4. Three-tier fallback: cached (5 min) → any cached fix → fresh GPS (8 s timeout)
 * 5. Continuous background location tracking via expo-task-manager
 *    – Required for: GPS catch tagging, fishing map updates, species detection
 *    – Works on iOS (CLLocationManager) and Android (ForegroundService)
 * 6. A React hook (useLocation) for components that need reactive state
 */

import {
  requestForegroundPermissionsAsync,
  requestBackgroundPermissionsAsync,
  getLastKnownPositionAsync,
  getCurrentPositionAsync,
  startLocationUpdatesAsync,
  stopLocationUpdatesAsync,
  hasStartedLocationUpdatesAsync,
  Accuracy,
  type LocationObject,
} from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { AppState, Platform } from 'react-native';
import { useCallback, useEffect, useRef, useState } from 'react';

// ── Constants ────────────────────────────────────────────────────────────────

/** Task name registered with expo-task-manager for background location updates. */
export const BACKGROUND_LOCATION_TASK = 'reel-smart-background-location';

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const GPS_TIMEOUT_MS = Platform.OS === 'android' ? 10_000 : 8_000;

// ── Module-level singletons ───────────────────────────────────────────────────

let _permGranted: boolean | null = null;
let _bgPermGranted: boolean | null = null;
let _canAskAgain = true;
let _cachedLoc: LocationObject | null = null;
let _cachedAt = 0;
let _pendingPromise: Promise<LocationObject | null> | null = null;

// ── Background task definition (native only) ──────────────────────────────────
//
// IMPORTANT: TaskManager.defineTask MUST be called at the top level of a module
// that is loaded on app launch (before any navigation). This file is imported
// from multiple screens so it satisfies that requirement.
//
// When the OS wakes the app in the background, the task executor fires with the
// latest location fix and we update the module-level cache. Foreground screens
// reading _cachedLoc will see the fresh location on their next call to getLocation().
if (Platform.OS !== 'web') {
  TaskManager.defineTask(
    BACKGROUND_LOCATION_TASK,
    ({ data, error }: TaskManager.TaskManagerTaskBody) => {
      if (error) {
        console.error('[BackgroundLocation] Task error:', error.message);
        return;
      }
      if (data) {
        // expo-location passes { locations: LocationObject[] } as the data payload
        const { locations } = data as { locations: LocationObject[] };
        if (locations && locations.length > 0) {
          const loc = locations[locations.length - 1];
          _cachedLoc = loc;
          _cachedAt = Date.now();
        }
      }
    }
  );
}

// ── Background location tracking ────────────────────────────────────────────

/**
 * Request background location permission from the user.
 *
 * On iOS: shows the "Always" prompt (only appears after foreground permission
 * is already granted). On Android 10+: shows the "Allow all the time" option.
 *
 * Returns true if background permission was granted, false otherwise.
 * Gracefully handles web (where background location is not supported).
 */
export async function requestBackgroundLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    // Background permission requires foreground to be granted first
    if (_permGranted !== true) {
      const { status } = await requestForegroundPermissionsAsync();
      _permGranted = status === 'granted';
      if (status !== 'granted') return false;
    }
    const { status } = await requestBackgroundPermissionsAsync();
    _bgPermGranted = status === 'granted';
    return status === 'granted';
  } catch (e) {
    console.error('[BackgroundLocation] requestBackgroundLocationPermission error:', e);
    return false;
  }
}

/**
 * Start continuous background location tracking.
 *
 * Designed for active fishing sessions where the user puts their phone in
 * their pocket and expects the map and catch GPS tags to stay accurate.
 *
 * - Accuracy: Balanced (good GPS accuracy without excessive battery drain)
 * - Update interval: 10 seconds (frequent enough for real-time map updates)
 * - Distance filter: 10 meters (avoids redundant updates when stationary)
 * - Background task: BACKGROUND_LOCATION_TASK (defined at module level)
 *
 * On iOS: uses CLLocationManager with "always" authorization.
 * On Android: uses expo-task-manager background task (no foreground service).
 *
 * Returns true if tracking started successfully, false otherwise.
 */
export async function startBackgroundLocationTracking(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    // Check if already running
    const isRunning = await hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
    if (isRunning) return true;

    // Background permission required
    if (_bgPermGranted !== true) {
      const granted = await requestBackgroundLocationPermission();
      if (!granted) return false;
    }

    await startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, {
      accuracy: Accuracy.Balanced,
      timeInterval: 10_000,
      distanceInterval: 10,
      // foregroundService option removed — app.config.js sets
      // isAndroidForegroundServiceEnabled: false and removes FOREGROUND_SERVICE
      // permission. Using foregroundService here would cause crashes on Android.
      // Background tracking works via expo-task-manager without a foreground service.
    });
    return true;
  } catch (e) {
    console.error('[BackgroundLocation] startBackgroundLocationTracking error:', e);
    return false;
  }
}

/**
 * Stop background location tracking (e.g. when the user ends a fishing session).
 * Safe to call even if tracking was never started.
 */
export async function stopBackgroundLocationTracking(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const running = await hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
    if (running) {
      await stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
      console.log('[BackgroundLocation] Background location tracking stopped');
    }
  } catch (e) {
    console.error('[BackgroundLocation] stopBackgroundLocationTracking error:', e);
  }
}

/**
 * Check whether background location tracking is currently active.
 */
export async function isBackgroundLocationActive(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    return await hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
  } catch {
    return false;
  }
}

// ── Core async getter ─────────────────────────────────────────────────────────

export interface GetLocationResult {
  location: LocationObject | null;
  permDenied: boolean;
  permPermanentlyDenied: boolean;
}

/**
 * getLocation — async function, safe to call from any screen.
 *
 * On Android: tries 5-min cache → any-age cache → fresh GPS (10 s timeout)
 * On iOS:     tries 5-min cache → any-age cache → fresh GPS (8 s timeout)
 *
 * Concurrent callers share one pending request (deduplicated), EXCEPT when
 * forceFresh=true — that always bypasses dedup and the cache so users hitting
 * "Retry" always get a genuine fresh GPS fix.
 */
export async function getLocation(forceFresh = false): Promise<GetLocationResult> {
  // Return module-level cache if still valid and not forcing fresh
  if (!forceFresh && _cachedLoc && Date.now() - _cachedAt < CACHE_TTL_MS) {
    return { location: _cachedLoc, permDenied: false, permPermanentlyDenied: false };
  }

  // Deduplicate — concurrent callers share one pending request.
  // IMPORTANT: skip dedup when forceFresh=true so that "Retry" buttons
  // actually issue a new GPS request and don't silently return the stale
  // result of any in-flight non-fresh request.
  if (!forceFresh && _pendingPromise) {
    const loc = await _pendingPromise;
    return {
      location: loc,
      permDenied: _permGranted === false,
      permPermanentlyDenied: _permGranted === false && !_canAskAgain,
    };
  }

  // For forceFresh: cancel any in-flight dedup guard so we can start fresh.
  if (forceFresh && _pendingPromise) {
    _pendingPromise = null;
  }

  _pendingPromise = (async (): Promise<LocationObject | null> => {
    try {
      // Request foreground permission (uses cached result on repeat calls).
      // Always re-query the OS — this updates _permGranted if the user
      // changed permission in Settings and returned to the app.
      const { status, canAskAgain } = await requestForegroundPermissionsAsync();
      _permGranted = status === 'granted';
      _canAskAgain = canAskAgain;

      if (status !== 'granted') return null;

      // ── Tier 1: last known position ≤ 5 minutes old ──────────────────────
      let loc: LocationObject | null = await getLastKnownPositionAsync({ maxAge: 300_000 });

      // ── Tier 2: any cached position (any age) ─────────────────────────────
      // Pass a large explicit maxAge instead of {} — some Android versions
      // reject an empty options object and return null unexpectedly.
      if (!loc) {
        loc = await getLastKnownPositionAsync({ maxAge: Number.MAX_SAFE_INTEGER });
      }

      // ── Tier 3: fresh GPS with timeout ───────────────────────────────────
      if (!loc || forceFresh) {
        const gpsPromise = getCurrentPositionAsync({ accuracy: Accuracy.Balanced });
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('GPS timeout')), GPS_TIMEOUT_MS)
        );
        try {
          loc = await Promise.race([gpsPromise, timeoutPromise]);
        } catch {
          // Timeout or error — fall through with whatever we have
        }
      }

      if (loc) {
        _cachedLoc = loc;
        _cachedAt = Date.now();
      }
      return loc;
    } catch (e) {
      console.error('[useLocation] getLocation error:', e);
      return null;
    } finally {
      _pendingPromise = null;
    }
  })();

  const loc = await _pendingPromise.catch(() => null);
  return {
    location: loc,
    permDenied: _permGranted === false,
    permPermanentlyDenied: _permGranted === false && !_canAskAgain,
  };
}

/**
 * Clear the module-level location cache (e.g. on app foreground).
 * Also resets the permission cache so that users who changed permissions
 * in the Settings app get a fresh permission check on next getLocation call.
 */
export function clearLocationCache() {
  _cachedLoc = null;
  _cachedAt = 0;
  // Reset permission cache so the next getLocation() re-queries the OS.
  // Critical for the "user denied → goes to Settings → grants → returns"
  // flow: without this reset the module-level false is stale forever.
  _permGranted = null;
  _bgPermGranted = null;
  _canAskAgain = true;
}

/**
 * Reset only the permission cache — leaves the location cache intact.
 * Call this on every app foreground so Android can detect permission changes
 * made in the Settings app without discarding a still-valid location fix.
 */
export function resetPermissionCache() {
  _permGranted = null;
  _bgPermGranted = null;
  _canAskAgain = true;
}

/** Read the cached location synchronously (null if not yet fetched). */
export function getCachedLocation(): LocationObject | null {
  if (_cachedLoc && Date.now() - _cachedAt < CACHE_TTL_MS) return _cachedLoc;
  return null;
}

// ── React hook ────────────────────────────────────────────────────────────────

export interface UseLocationState {
  location: LocationObject | null;
  loading: boolean;
  error: boolean;
  permDenied: boolean;
  permPermanentlyDenied: boolean;
  backgroundActive: boolean;
  retry: (forceFresh?: boolean) => void;
  startTracking: () => Promise<boolean>;
  stopTracking: () => Promise<void>;
}

/**
 * useLocation — reactive hook for location state.
 *
 * Starts fetching on mount. Exposed `retry` triggers a fresh fetch.
 * The cached location is returned immediately if still valid.
 * An AppState subscription re-checks permissions and re-fetches whenever the
 * app comes back to the foreground — fixing Android location loss after
 * navigation, tab switches, or app re-opens.
 *
 * `startTracking` / `stopTracking` control the continuous background GPS task.
 * `backgroundActive` reflects whether the background task is currently running.
 */
export function useLocation(): UseLocationState {
  const [location, setLocation] = useState<LocationObject | null>(() => getCachedLocation());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [permDenied, setPermDenied] = useState(false);
  const [permPermanentlyDenied, setPermPermanentlyDenied] = useState(false);
  const [backgroundActive, setBackgroundActive] = useState(false);
  const mountedRef = useRef(true);

  const fetch = useCallback(async (forceFresh = false) => {
    if (!mountedRef.current) return;
    setLoading(true);
    setError(false);

    const result = await getLocation(forceFresh);

    if (!mountedRef.current) return;
    setLocation(result.location);
    setPermDenied(result.permDenied);
    setPermPermanentlyDenied(result.permPermanentlyDenied);
    setError(!result.location && !result.permDenied);
    setLoading(false);
  }, []);

  // Sync backgroundActive state with native task manager
  const syncBackgroundState = useCallback(async () => {
    if (!mountedRef.current) return;
    const active = await isBackgroundLocationActive();
    if (mountedRef.current) setBackgroundActive(active);
  }, []);

  // Initial fetch on mount + check background task state
  useEffect(() => {
    mountedRef.current = true;
    fetch();
    syncBackgroundState();
    return () => {
      mountedRef.current = false;
    };
  }, [fetch, syncBackgroundState]);

  // Re-check permissions + re-fetch on every app foreground.
  // Fixes Android: user grants/revokes location in Settings while app is
  // backgrounded, or location goes stale after navigating between tabs.
  useEffect(() => {
    let prevState = AppState.currentState;
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (prevState.match(/inactive|background/) && nextState === 'active') {
        // Reset permission cache so Android sees any changes made in Settings.
        // The 5-min location cache is kept intact — getLocation() will reuse
        // it if still valid, avoiding an unnecessary fresh GPS request.
        resetPermissionCache();
        fetch();
        syncBackgroundState();
      }
      prevState = nextState;
    });
    return () => subscription.remove();
  }, [fetch, syncBackgroundState]);

  const retry = useCallback(
    (forceFresh = false) => {
      fetch(forceFresh);
    },
    [fetch]
  );

  const startTracking = useCallback(async (): Promise<boolean> => {
    const started = await startBackgroundLocationTracking();
    if (mountedRef.current) setBackgroundActive(started);
    return started;
  }, []);

  const stopTracking = useCallback(async (): Promise<void> => {
    await stopBackgroundLocationTracking();
    if (mountedRef.current) setBackgroundActive(false);
  }, []);

  return {
    location,
    loading,
    error,
    permDenied,
    permPermanentlyDenied,
    backgroundActive,
    retry,
    startTracking,
    stopTracking,
  };
}

export default useLocation;
