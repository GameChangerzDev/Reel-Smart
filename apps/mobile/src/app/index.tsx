import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

export const ONBOARDING_KEY = 'reel_smart_onboarding_done';

/**
 * Root route "/". Checks whether the user has already seen onboarding;
 * first-timers go to /onboarding, returning users go straight to /home.
 */
export default function Index() {
  const router = useRouter();

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDING_KEY)
      .then((val) => {
        const destination = val ? '/home' : '/onboarding';
        router.replace(destination as any);
      })
      .catch(() => {
        router.replace('/home' as any);
      });
  }, [router]);

  // Still loading from storage — show branded dark screen (matches splash)
  return <View style={{ flex: 1, backgroundColor: '#040B1C' }} />;
}
