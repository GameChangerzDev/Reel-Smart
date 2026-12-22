import { useCallback } from 'react';
import { View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useTheme } from '@/utils/useTheme';

export default function SettingsTab() {
  const { colors } = useTheme();
  useFocusEffect(
    useCallback(() => {
      // router.replace inside useEffect is unreliable on Android because the
      // navigator may not be ready when the tab mounts. useFocusEffect fires
      // every time the tab gains focus, and the 50ms delay lets the Android
      // navigation stack initialise before the push is attempted.
      const t = setTimeout(() => {
        router.push('/settings' as any);
      }, 50);
      return () => clearTimeout(t);
    }, [])
  );

  return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
}
