/**
 * useInAppReview
 *
 * Wraps expo-store-review (Google Play In-App Review API on Android,
 * StoreKit on iOS) with a lightweight throttle stored in AsyncStorage:
 *
 *  - Tracks cumulative "positive interactions" count.
 *  - Fires the native review prompt after MIN_INTERACTIONS.
 *  - Never re-fires within COOLDOWN_DAYS of the last prompt.
 *  - Always respects the OS-level rate limit (the OS silently no-ops
 *    when it decides the user has already been prompted recently enough).
 */
import { useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';

const STORAGE_KEY_COUNT = '@reel_smart/review_interaction_count';
const STORAGE_KEY_LAST = '@reel_smart/review_last_prompted_at';

/** Minimum positive interactions before we attempt a prompt */
const MIN_INTERACTIONS = 2;

/** Minimum milliseconds between prompts (~3 days) */
const COOLDOWN_MS = 3 * 24 * 60 * 60 * 1000;

export function useInAppReview() {
  /**
   * Call after any positive user interaction (successful fish ID,
   * saving a catch, etc.). The hook decides whether to actually
   * show the native review sheet based on interaction count and
   * cooldown period.
   */
  const maybeRequestReview = useCallback(async () => {
    try {
      const isAvailable = await StoreReview.isAvailableAsync();
      if (!isAvailable) return;

      // Read persisted state
      const [rawCount, rawLast] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY_COUNT),
        AsyncStorage.getItem(STORAGE_KEY_LAST),
      ]);

      const count = rawCount ? parseInt(rawCount, 10) : 0;
      const lastPromptedAt = rawLast ? parseInt(rawLast, 10) : 0;
      const newCount = count + 1;

      // Always persist the incremented count
      await AsyncStorage.setItem(STORAGE_KEY_COUNT, String(newCount));

      // Not enough interactions yet
      if (newCount < MIN_INTERACTIONS) return;

      // Still within cooldown window
      const now = Date.now();
      if (lastPromptedAt > 0 && now - lastPromptedAt < COOLDOWN_MS) return;

      // Request the review — OS may silently ignore this (that's fine)
      await StoreReview.requestReview();

      // Record the timestamp of this prompt and reset the counter
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEY_LAST, String(now)),
        AsyncStorage.setItem(STORAGE_KEY_COUNT, '0'),
      ]);
    } catch (err) {
      // Never crash the app over a review prompt
      console.warn('[useInAppReview] error:', err);
    }
  }, []);

  return { maybeRequestReview };
}
