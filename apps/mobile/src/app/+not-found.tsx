import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '@/utils/useTheme';
import CoralBackground from '@/components/CoralBackground';

const UNDERWATER_BG = require('../../assets/images/underwater-reef.jpg');

export default function NotFoundScreen() {
  const { colors, isDark } = useTheme();
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <View style={[styles.container, { backgroundColor: colors.bg }]}>
        {isDark ? (
          <>
            <Image source={UNDERWATER_BG} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} contentFit="cover" />
            <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(4,11,28,0.56)' }} />
          </>
        ) : (
          <CoralBackground />
        )}
        <Text style={[styles.title, { color: colors.text }]}>This screen doesn't exist.</Text>
        <Link href="/" style={[styles.link, { color: colors.teal }]}>
          Go to the home screen
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
  },
  link: {
    marginTop: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
});
