import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

export const ONBOARDING_KEY = 'reel_smart_onboarding_done';
export const ONBOARDING_READ_TIMEOUT_MS = 2_500;

const ONBOARDING_TIMEOUT_SENTINEL = Symbol('onboarding_read_timeout');

/**
 * Root route "/". Checks whether the user has already seen onboarding;
 * first-timers go to /onboarding, returning users go straight to /home.
 */
export default function Index() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    console.info('[Startup] Index mounted — checking onboarding status');

    const timeoutPromise = new Promise<typeof ONBOARDING_TIMEOUT_SENTINEL>((resolve) => {
      timeoutId = setTimeout(() => resolve(ONBOARDING_TIMEOUT_SENTINEL), ONBOARDING_READ_TIMEOUT_MS);
    });

    Promise.race<string | null | typeof ONBOARDING_TIMEOUT_SENTINEL>([
      AsyncStorage.getItem(ONBOARDING_KEY),
      timeoutPromise,
    ])
      .then((val) => {
        if (timeoutId !== undefined) clearTimeout(timeoutId);
        if (cancelled) return;
        if (val === ONBOARDING_TIMEOUT_SENTINEL) {
          console.warn('[Startup] Onboarding read timed out — falling back to /home');
          router.replace('/home' as any);
          return;
        }
        const destination = val ? '/home' : '/onboarding';
        console.info(`[Startup] Index redirecting to ${destination}`);
        router.replace(destination as any);
      })
      .catch((error) => {
        if (timeoutId !== undefined) clearTimeout(timeoutId);
        if (cancelled) return;
        console.warn('[Startup] Onboarding read failed — falling back to /home:', error);
        router.replace('/home' as any);
      });

    return () => {
      cancelled = true;
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    };
  }, [router]);

  // Still loading from storage — show branded dark screen (matches splash)
  return <View style={{ flex: 1, backgroundColor: '#040B1C' }} />;
}
