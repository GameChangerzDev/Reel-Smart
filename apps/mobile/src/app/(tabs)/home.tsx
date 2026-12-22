import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  Animated,
  Platform,
  Alert,
  AppState,
  AppStateStatus,
  AccessibilityInfo,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  Fish,
  Camera,
  Map as MapIcon,
  BookOpen,
  Trophy,
  CloudSun,
  Moon,
  Star,
  ChevronRight,
  Wind,
  ThermometerSun,
  Droplets,
  Clock,
  User,
  AlertCircle,
  MoreVertical,
} from 'lucide-react-native';
import { getLocation } from '@/utils/useLocation';
import { useTheme } from '@/utils/useTheme';
import CoralBackground from '@/components/CoralBackground';
import ReelSmartAnimatedMark from '@/components/ReelSmartAnimatedMark';
import { useAuthStore } from '@/utils/auth/store';
import { authFetch } from '@/utils/auth/getSession';

const UNDERWATER_BG = require('../../../assets/images/underwater-reef.jpg');
const PRO_BADGE_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;

const teal = '#0D9488';
const tealLight = '#2DD4BF';

const QUICK_ACTIONS = [
  {
    label: 'Identify',
    icon: Camera,
    route: '/(tabs)/identify',
    color: '#2DD4BF',
    bg: 'rgba(13,148,136,0.28)',
    lightColor: '#0F6B62',
    lightBg: '#E0F2EF',
  },
  {
    label: 'Map',
    icon: MapIcon,
    route: '/(tabs)/map',
    color: '#38BDF8',
    bg: 'rgba(14,116,144,0.28)',
    lightColor: '#075985',
    lightBg: '#E0F2FE',
  },
  {
    label: 'Species',
    icon: BookOpen,
    route: '/species-guide',
    color: '#34D399',
    bg: 'rgba(6,95,70,0.32)',
    lightColor: '#166534',
    lightBg: '#E7F5EB',
  },
  {
    label: 'Catches',
    icon: Fish,
    route: '/catches',
    color: '#A78BFA',
    bg: 'rgba(76,29,149,0.32)',
    lightColor: '#6D28D9',
    lightBg: '#F0EAFE',
  },
  {
    label: 'Conditions',
    icon: CloudSun,
    route: '/(tabs)/conditions',
    color: '#FCD34D',
    bg: 'rgba(120,53,15,0.32)',
    lightColor: '#854D0E',
    lightBg: '#FFF4D6',
  },
  {
    label: 'Achievements',
    icon: Trophy,
    route: '/achievements',
    color: '#F87171',
    bg: 'rgba(127,29,29,0.32)',
    lightColor: '#B42318',
    lightBg: '#FDE8E7',
  },
];

// 5 scattered ripple origins — expressed as % of screen so they spread naturally
const RIPPLE_CONFIGS = [
  { left: '14%', top: '8%', delay: 0, duration: 4200 },
  { left: '78%', top: '19%', delay: 1400, duration: 5100 },
  { left: '42%', top: '44%', delay: 2700, duration: 4600 },
  { left: '88%', top: '62%', delay: 800, duration: 3900 },
  { left: '22%', top: '76%', delay: 3500, duration: 4800 },
] as const;

function getScoreColor(score: number) {
  if (score >= 80) return '#34D399';
  if (score >= 60) return '#FCD34D';
  return '#F87171';
}

function getWindDir(deg: number) {
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
}

// ── Shimmer tile — each button owns its own animation value ──
function QuickActionTile({
  action,
  onPress,
}: {
  action: (typeof QUICK_ACTIONS)[0];
  onPress: () => void;
}) {
  const { isDark } = useTheme();
  const shimAnim = useRef(new Animated.Value(-1)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const tileColor = isDark ? action.color : action.lightColor;
  const tileBackground = isDark ? action.bg : action.lightBg;

  const handlePressIn = () => {
    shimAnim.setValue(-1);
    Animated.parallel([
      Animated.timing(shimAnim, {
        toValue: 1.6,
        duration: 480,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 0.94, duration: 100, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]),
    ]).start();
  };

  const shimTranslate = shimAnim.interpolate({
    inputRange: [-1, 1.6],
    outputRange: [-130, 130],
  });

  const Icon = action.icon;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      style={[styles.actionTile, { backgroundColor: tileBackground, overflow: 'hidden' }]}
    >
      {/* Shimmer streak — skewed teal-white band sweeping left → right */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          width: 44,
          backgroundColor: 'rgba(255,255,255,0.22)',
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: 'rgba(45,212,191,0.35)',
          transform: [{ translateX: shimTranslate }, { skewX: '-18deg' }],
        }}
      />
      <Animated.View style={{ alignItems: 'center', transform: [{ scale: scaleAnim }] }}>
        <Icon size={26} color={tileColor} />
        <Text style={[styles.actionLabel, { color: tileColor }]}>{action.label}</Text>
      </Animated.View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isDark, colors } = useTheme();
  const { auth } = useAuthStore();
  const [weather, setWeather] = useState<any>(null);
  const [moon, setMoon] = useState<any>(null);
  const [catches, setCatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [weatherError, setWeatherError] = useState('');
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);

  // ── Throttle: track last successful weather fetch timestamp ──
  // Prevents redundant fetches when focus + AppState fire close together
  const lastFetchRef = useRef<number>(0);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion !== false) {
      glowAnim.setValue(0);
      return;
    }
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 2400,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 2400,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [glowAnim, reduceMotion]);

  // ── Ripple animations — only on iOS; too many concurrent loops on Android ──
  const rippleAnims = useRef(RIPPLE_CONFIGS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    if (Platform.OS === 'android' || reduceMotion !== false) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    rippleAnims.forEach((anim, i) => {
      const { delay, duration } = RIPPLE_CONFIGS[i];
      const t = setTimeout(() => {
        Animated.loop(
          Animated.timing(anim, {
            toValue: 1,
            duration,
            useNativeDriver: true,
          })
        ).start();
      }, delay);
      timers.push(t);
    });
    return () => {
      timers.forEach(clearTimeout);
      rippleAnims.forEach((a) => a.stopAnimation());
    };
  }, [rippleAnims, reduceMotion]);

  // ── Weather + location fetch — extracted as a callback so AppState and
  //    focus events can trigger it without remounting the component.
  //
  //    Android bug fixes applied here:
  //    1. maxAge 300_000 (5 min): Android often returns null for short maxAge
  //       values after the app resumes, even when a recent GPS fix exists.
  //    2. Falls back to getLastKnownPositionAsync({}) with no maxAge restriction
  //       if the 5-min cache is empty — any cached fix beats a GPS timeout.
  //    3. 12-second timeout on getCurrentPositionAsync prevents the spinner
  //       hanging forever in GPS-denied environments (indoor, flight mode).
  //    4. Throttled to once per 5 minutes so rapid focus + AppState events
  //       don't trigger duplicate network calls.
  const fetchWeatherData = useCallback(async (force = false) => {
    const now = Date.now();
    // Skip if recently fetched and not forced (e.g. initial mount)
    if (!force && now - lastFetchRef.current < 5 * 60 * 1000) return;

    try {
      // Use shared getLocation() — handles Android fallback chain properly
      const { location: loc, permDenied } = await getLocation();

      if (permDenied || !loc) {
        setLoading(false);
        return;
      }

      // Mark fetch as in-progress (update timestamp before awaiting network)
      lastFetchRef.current = Date.now();

      const [wRes, mRes] = await Promise.all([
        fetch(
          `${process.env.EXPO_PUBLIC_APP_URL}/api/weather?lat=${loc.coords.latitude}&lng=${loc.coords.longitude}`
        ),
        fetch(`${process.env.EXPO_PUBLIC_APP_URL}/api/moon`),
      ]);
      if (wRes.ok) {
        setWeather(await wRes.json());
        setWeatherError('');
      } else {
        const payload = await wRes.json().catch(() => null);
        setWeather(null);
        setWeatherError(
          payload?.error ?? `Weather is unavailable (HTTP ${wRes.status}).`
        );
      }
      if (mRes.ok) setMoon(await mRes.json());
    } catch (e) {
      console.error('[Home] fetchWeatherData error:', e);
      setWeatherError('Could not load live weather. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial mount — force fetch regardless of throttle
  useEffect(() => {
    fetchWeatherData(true);
  }, [fetchWeatherData]);

  // ── AppState listener — the critical Android fix ──
  //
  //    On Android, screens do NOT remount when the app returns from background.
  //    This means the initial useEffect never fires again on reopen.
  //    AppState detects the transition background → active and re-fetches.
  //
  //    This also handles "consent granted while using the app":
  //    - User opens app → permission denied → weather doesn't load
  //    - User goes to Android Settings → enables Location for this app
  //    - User returns to app → AppState fires 'active'
  //    - fetchWeatherData re-runs → requestForegroundPermissionsAsync returns 'granted'
  //    - Weather loads successfully ✅
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (appStateRef.current.match(/inactive|background/) && nextState === 'active') {
        fetchWeatherData();
        fetchCatches();
      }
      appStateRef.current = nextState;
    });
    return () => subscription.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchWeatherData]);

  // Catches: show the signed-in user's own catches; fall back to community feed
  const fetchCatches = useCallback(async () => {
    try {
      const userId = auth?.user?.id;
      const url = userId
        ? `${process.env.EXPO_PUBLIC_APP_URL}/api/catches?userId=${userId}`
        : `${process.env.EXPO_PUBLIC_APP_URL}/api/catches`;
      const res = await authFetch(url);
      if (res.ok) {
        const d = await res.json();
        setCatches(Array.isArray(d) ? d.slice(0, 3) : []);
      }
    } catch (e) {
      console.error(e);
    }
  }, [auth?.user?.id]);

  useFocusEffect(
    useCallback(() => {
      fetchCatches();
      // Re-check location/weather on tab focus — handles the case where the user
      // granted permission in iOS Settings and switched back to this tab
      fetchWeatherData();
    }, [fetchCatches, fetchWeatherData])
  );

  const scoreColor = getScoreColor(weather?.fishingScore ?? 50);

  const handleReportCatch = useCallback((catchId: number, catchSpecies: string) => {
    Alert.alert('Report Inappropriate Content', `Report this ${catchSpecies} catch?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Report',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await fetch(`${process.env.EXPO_PUBLIC_APP_URL}/api/report-abuse`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                catch_id: catchId,
                reason: 'Inappropriate content reported by user',
                details: `Catch ID ${catchId} (${catchSpecies}) flagged via mobile app`,
              }),
            });
            if (res.ok) {
              Alert.alert('Reported', 'Thank you. We will review this content within 48 hours.');
              setCatches((prev) => prev.filter((c) => c.id !== catchId));
            } else {
              throw new Error('Report failed');
            }
          } catch (e) {
            console.error('Report error:', e);
            Alert.alert('Error', 'Could not submit report. Please try again.');
          }
        },
      },
    ]);
  }, []);

  const handleBlockUser = useCallback((userId: string, userName: string) => {
    Alert.alert(
      'Block User',
      `Block ${userName || 'this user'}? You will no longer see their catches.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await fetch(`${process.env.EXPO_PUBLIC_APP_URL}/api/blocked-users`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ blockedUserId: userId }),
              });
              if (res.ok) {
                Alert.alert(
                  'Blocked',
                  `You will no longer see catches from ${userName || 'this user'}.`
                );
                setCatches((prev) => prev.filter((c) => c.user_id !== userId));
              } else {
                throw new Error('Block failed');
              }
            } catch (e) {
              console.error('Block error:', e);
              Alert.alert('Error', 'Could not block user. Please try again.');
            }
          },
        },
      ]
    );
  }, []);

  const showCatchMenu = useCallback(
    (c: any) => {
      Alert.alert('Catch Options', `${c.species} by ${c.user_name || 'Unknown'}`, [
        {
          text: 'Report Inappropriate Content',
          onPress: () => handleReportCatch(c.id, c.species),
        },
        {
          text: 'Block User',
          style: 'destructive',
          onPress: () => handleBlockUser(c.user_id, c.user_name),
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
    },
    [handleReportCatch, handleBlockUser]
  );

  // ── Dynamic styles that depend on the active theme ──
  const cardStyle = {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  };

  const shortcutBarStyle = {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden' as const,
  };

  const statTileStyle = {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  };

  const pillStyle = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: colors.inputBg,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  };

  const sectionChipStyle = isDark
    ? null
    : {
        backgroundColor: 'rgba(247,253,251,0.94)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.92)',
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 5,
        shadowColor: '#0B4F52',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 2,
      };
  const sectionTextColor = isDark ? colors.teal : '#075E5A';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Background — dark: deep underwater, light: coral with sun rays */}
      {isDark ? (
        <>
          <Image
            source={UNDERWATER_BG}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            cachePolicy="memory-disk"
            pointerEvents="none"
          />
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(4, 11, 28, 0.52)' }]}
            pointerEvents="none"
          />
        </>
      ) : (
        <CoralBackground />
      )}

      {/* ── Water-surface ripple rings — iOS + dark mode only ── */}
      {Platform.OS !== 'android' &&
        isDark &&
        RIPPLE_CONFIGS.map((cfg, i) => {
          const anim = rippleAnims[i];
          const ringOpacity = anim.interpolate({
            inputRange: [0, 0.15, 1],
            outputRange: [0, 0.45, 0],
          });
          const ringScale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.15, 4.5] });
          return (
            <Animated.View
              key={i}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: cfg.left,
                top: cfg.top,
                width: 80,
                height: 80,
                marginLeft: -40,
                marginTop: -40,
                borderRadius: 40,
                borderWidth: 1.2,
                borderColor: '#2DD4BF',
                opacity: ringOpacity,
                transform: [{ scale: ringScale }],
              }}
            />
          );
        })}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      >
        {/* Header — centered logo + greeting */}
        <View
          style={{
            paddingTop: insets.top + 20,
            paddingHorizontal: 20,
            alignItems: 'center',
            paddingBottom: 24,
          }}
        >
          <View
            style={{
              position: 'relative',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}
          >
            {/* Soft teal light keeps the animated mark grounded in the existing home ring. */}
            <Animated.View
              style={{
                position: 'absolute',
                width: 82,
                height: 82,
                borderRadius: 41,
                backgroundColor: '#2DD4BF',
                opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.025, 0.09] }),
                transform: [
                  { scale: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) },
                ],
                shadowColor: '#2DD4BF',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.7,
                shadowRadius: 18,
                elevation: 8,
              }}
            />
            <ReelSmartAnimatedMark size={96} reduceMotion={reduceMotion !== false} />
          </View>
          <Text
            style={[
              styles.greeting,
              isDark ? null : styles.lightGreeting,
              { color: colors.text },
            ]}
          >
            {greeting} 🎣
          </Text>
          <Text style={[styles.subGreeting, { color: colors.textSub }]}>
            {weather?.current?.city ? `${weather.current.city} · ` : ''}
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </Text>
          {loading ? (
            <ActivityIndicator color={tealLight} style={{ marginTop: 14 }} />
          ) : weather ? (
            <View
              style={{
                flexDirection: 'row',
                gap: 8,
                marginTop: 12,
                flexWrap: 'wrap',
                justifyContent: 'center',
              }}
            >
              <View style={pillStyle}>
                <ThermometerSun size={13} color="#FCD34D" />
                <Text style={[styles.pillText, { color: colors.text }]}>
                  {weather.current.temp}°F
                </Text>
                <Text style={[styles.pillSub, { color: colors.textSub }]}>
                  {' '}
                  {weather.current.description}
                </Text>
              </View>
              <View
                style={[
                  pillStyle,
                  { backgroundColor: scoreColor + '28', borderColor: scoreColor + '55' },
                ]}
              >
                <Star size={12} color={scoreColor} fill={scoreColor} />
                <Text style={[styles.pillText, { color: scoreColor, marginLeft: 5 }]}>
                  {weather.fishingRating} Fishing
                </Text>
              </View>
            </View>
          ) : null}
          {weatherError ? (
            <Text
              accessibilityRole="alert"
              style={{
                color: '#FCA5A5',
                fontSize: 12,
                marginTop: 10,
                textAlign: 'center',
                maxWidth: 320,
              }}
            >
              {weatherError}
            </Text>
          ) : null}
        </View>

        {/* Shortcut Menu Navigation Bar */}
        <View style={{ marginHorizontal: 16, marginBottom: 16 }}>
          <View style={shortcutBarStyle}>
            <TouchableOpacity
              onPress={() => router.push('/profile' as any)}
              style={styles.shortcutButton}
            >
              <User size={18} color={tealLight} />
              <Text style={[styles.shortcutText, { color: colors.cardText }]}>My Profile</Text>
              <ChevronRight size={14} color={colors.cardTextMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={{ marginHorizontal: 16 }}>
          <View style={[sectionChipStyle, { alignSelf: 'flex-start', marginBottom: 10 }]}>
            <Text style={[styles.sectionLabel, { color: sectionTextColor, marginBottom: 0 }]}>Quick Access</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {QUICK_ACTIONS.map((a) => (
              <QuickActionTile
                key={a.label}
                action={a}
                onPress={() => router.push(a.route as any)}
              />
            ))}
          </View>
        </View>

        {/* Fishing Regulations quick access */}
        <View style={{ marginHorizontal: 16, marginTop: 12 }}>
          <TouchableOpacity
            onPress={() => router.push('/regulations' as any)}
            style={{
              backgroundColor: isDark ? 'rgba(239,68,68,0.12)' : 'rgba(255,249,247,0.96)',
              borderRadius: 14,
              borderWidth: 1,
              borderColor: isDark ? 'rgba(239,68,68,0.35)' : '#E8B8B0',
              ...(isDark
                ? {}
                : {
                    shadowColor: '#6F3830',
                    shadowOffset: { width: 0, height: 3 },
                    shadowOpacity: 0.1,
                    shadowRadius: 8,
                    elevation: 3,
                  }),
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 16,
              paddingVertical: 14,
              gap: 10,
            }}
          >
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                backgroundColor: isDark ? 'rgba(239,68,68,0.2)' : '#FCE8E4',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: isDark ? 'rgba(239,68,68,0.4)' : '#E9C2BC',
              }}
            >
              <AlertCircle size={18} color={isDark ? '#F87171' : '#A9362A'} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>
                Fishing Regulations
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 1 }}>
                State-by-state rules, size & bag limits
              </Text>
            </View>
            <ChevronRight size={14} color={isDark ? 'rgba(239,68,68,0.6)' : '#A9362A'} />
          </TouchableOpacity>
        </View>

        {/* Fishing Conditions */}
        <View style={{ marginHorizontal: 16, marginTop: 22 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 10,
            }}
          >
            <View style={sectionChipStyle}>
              <Text style={[styles.sectionLabel, { color: sectionTextColor, marginBottom: 0 }]}>Fishing Conditions</Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/conditions' as any)}
              style={sectionChipStyle}
            >
              <Text style={[styles.linkText, { color: sectionTextColor }]}>Full Report →</Text>
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[
              {
                icon: <Wind size={16} color={tealLight} />,
                label: 'Wind',
                value: weather ? `${weather.current.windSpeed} mph` : '--',
                sub: weather ? getWindDir(weather.current.windDeg) : '',
                emoji: false,
              },
              {
                icon: <Moon size={16} color={tealLight} />,
                label: 'Moon',
                value: moon?.emoji ?? '🌕',
                sub: moon?.phase ?? '...',
                emoji: true,
              },
              {
                icon: <Droplets size={16} color={tealLight} />,
                label: 'Humidity',
                value: weather ? `${weather.current.humidity}%` : '--',
                sub: weather ? `${weather.current.cloudCover}% clouds` : '',
                emoji: false,
              },
            ].map((tile) => (
              <View key={tile.label} style={statTileStyle}>
                {tile.icon}
                <Text style={[styles.statLabel, { color: colors.teal }]}>{tile.label}</Text>
                {tile.emoji ? (
                  <Text style={{ fontSize: 22, marginTop: 2 }}>{tile.value}</Text>
                ) : (
                  <Text style={[styles.statValue, { color: colors.cardText }]}>{tile.value}</Text>
                )}
                <Text style={[styles.statSub, { color: colors.cardTextMuted }]}>{tile.sub}</Text>
              </View>
            ))}
          </View>
          {weather && (
            <View style={[cardStyle, { marginTop: 10 }]}>
              <View
                style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}
              >
                <Text style={[styles.cardTitle, { color: colors.cardText }]}>Fishing Score</Text>
                <Text style={[styles.cardTitle, { color: scoreColor }]}>
                  {weather.fishingScore}/100 · {weather.fishingRating}
                </Text>
              </View>
              <View
                style={{
                  height: 8,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)',
                  borderRadius: 4,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    height: '100%',
                    width: `${weather.fishingScore}%`,
                    backgroundColor: scoreColor,
                    borderRadius: 4,
                  }}
                />
              </View>
            </View>
          )}
        </View>

        {/* Solunar */}
        {moon?.solunar && (
          <View
            style={[
              cardStyle,
              {
                marginHorizontal: 16,
                marginTop: 16,
                borderColor: 'rgba(245,158,11,0.5)',
                shadowColor: '#F59E0B',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.65,
                shadowRadius: 20,
                elevation: 12,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Clock size={14} color={tealLight} />
              <Text
                style={[
                  styles.sectionLabel,
                  { marginBottom: 0, marginLeft: 6, flex: 1, color: colors.teal },
                ]}
              >
                Solunar Feed Times
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: 'rgba(245,158,11,0.18)',
                  borderRadius: 999,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderWidth: 1.5,
                  borderColor: 'rgba(245,158,11,0.7)',
                  shadowColor: '#F59E0B',
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.5,
                  shadowRadius: 10,
                  elevation: 6,
                }}
              >
                <Image
                  source={{ uri: PRO_BADGE_URL }}
                  style={{ width: 13, height: 13 }}
                  contentFit="contain"
                />
                <Text
                  style={{ color: '#FCD34D', fontSize: 10, fontWeight: '900', letterSpacing: 0.3 }}
                >
                  Reel-Smart Pro
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: '#FCD34D',
                    fontSize: 10,
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    marginBottom: 6,
                  }}
                >
                  ⚡ Major
                </Text>
                {moon.solunar.major.map((t: string, i: number) => (
                  <Text key={i} style={{ color: colors.cardText, fontSize: 15, fontWeight: '700' }}>
                    {t}
                  </Text>
                ))}
              </View>
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Text
                  style={{
                    color: tealLight,
                    fontSize: 10,
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    marginBottom: 6,
                  }}
                >
                  · Minor
                </Text>
                {moon.solunar.minor.map((t: string, i: number) => (
                  <Text key={i} style={{ color: colors.cardTextMuted, fontSize: 14 }}>
                    {t}
                  </Text>
                ))}
              </View>
              <View style={{ flex: 1, alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 30 }}>{moon.emoji}</Text>
                <Text style={{ color: colors.cardTextMuted, fontSize: 11, marginTop: 4 }}>
                  {moon.illumination}% lit
                </Text>
                <Text style={{ color: colors.cardTextMuted, fontSize: 9, marginTop: 2 }}>
                  {moon.phase}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Recent Catches */}
        <View style={{ marginHorizontal: 16, marginTop: 22 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 10,
            }}
          >
            <View style={sectionChipStyle}>
              <Text style={[styles.sectionLabel, { color: sectionTextColor, marginBottom: 0 }]}>
                {auth?.user?.id ? 'My Recent Catches' : 'Community Catches'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push('/catches' as any)}
              style={sectionChipStyle}
            >
              <Text style={[styles.linkText, { color: sectionTextColor }]}>View All →</Text>
            </TouchableOpacity>
          </View>
          {catches.length === 0 ? (
            <View style={[cardStyle, { alignItems: 'center', padding: 28 }]}>
              <Fish size={32} color={teal} />
              <Text
                style={{
                  color: colors.cardTextMuted,
                  fontSize: 14,
                  marginTop: 10,
                  fontWeight: '600',
                }}
              >
                {auth?.user?.id ? 'No catches yet' : 'No community catches yet'}
              </Text>
              <Text
                style={{
                  color: colors.cardTextMuted,
                  fontSize: 12,
                  marginTop: 4,
                  textAlign: 'center',
                }}
              >
                {auth?.user?.id
                  ? 'Tap Identify to log your first catch!'
                  : 'Sign in and start logging catches!'}
              </Text>
            </View>
          ) : (
            catches.map((c, i) => (
              <View
                key={c.id ?? i}
                style={[
                  cardStyle,
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginBottom: 8,
                    position: 'relative',
                  },
                ]}
              >
                {/* Three-dot menu button */}
                <TouchableOpacity
                  onPress={() => showCatchMenu(c)}
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                    borderRadius: 999,
                    padding: 6,
                    borderWidth: 1,
                    borderColor: colors.cardBorder,
                    zIndex: 10,
                  }}
                >
                  <MoreVertical size={14} color={colors.textMuted} />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => router.push('/catches' as any)}
                  style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
                >
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      backgroundColor:
                        c.water_type === 'Saltwater'
                          ? 'rgba(37,99,235,0.3)'
                          : 'rgba(5,150,105,0.3)',
                      borderRadius: 10,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}
                  >
                    <Fish size={22} color={c.water_type === 'Saltwater' ? '#38BDF8' : '#34D399'} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.cardText }}>
                      {c.species}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.cardTextMuted, marginTop: 2 }}>
                      {c.estimated_length_in}" · {c.estimated_weight_lb} lbs · {c.water_type}
                    </Text>
                    {c.user_name && (
                      <Text style={{ fontSize: 10, color: colors.cardTextMuted, marginTop: 2 }}>
                        by {c.user_name}
                      </Text>
                    )}
                  </View>
                  <ChevronRight size={16} color={colors.cardTextMuted} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  greeting: {
    fontSize: 22,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  lightGreeting: {
    textShadowColor: 'rgba(255,255,255,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
  },
  subGreeting: { fontSize: 13, marginTop: 3 },
  pillText: { fontSize: 13, fontWeight: '700', marginLeft: 5 },
  pillSub: { fontSize: 11 },
  shortcutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  shortcutText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  linkText: { fontSize: 12, fontWeight: '600' },
  actionTile: {
    width: '30.5%',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.25)',
  },
  actionLabel: { fontSize: 12, fontWeight: '700', marginTop: 8 },
  cardTitle: { fontSize: 13, fontWeight: '700' },
  statLabel: {
    fontSize: 9,
    marginTop: 6,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statValue: { fontSize: 18, fontWeight: '800', marginTop: 2 },
  statSub: { fontSize: 10, marginTop: 1 },
});
