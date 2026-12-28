import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  AppState,
  AppStateStatus,
  Linking,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLocation } from '@/utils/useLocation';
import {
  Wind,
  Droplets,
  Eye,
  Gauge,
  Moon,
  Waves,
  Sun,
  RefreshCw,
  Clock,
  AlertCircle,
} from 'lucide-react-native';
import { useInAppPurchase } from '@/utils/iap';
import { useTranslation } from 'react-i18next';
import LogoBadge from '@/components/LogoBadge';
import UpgradeSheet from '@/components/UpgradeSheet';
import CoralBackground, { AnimatedFishOverlay } from '@/components/CoralBackground';
import { useTheme } from '@/utils/useTheme';

const UNDERWATER_BG = require('../../../assets/images/underwater-reef.jpg');
const PRO_BADGE_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;
const tealLight = '#2DD4BF';

function ScoreBadge({ score, label }: { score: number; label: string }) {
  const { isDark } = useTheme();
  const color = isDark
    ? score >= 80 ? '#34D399' : score >= 60 ? '#FCD34D' : '#F87171'
    : score >= 80 ? '#16744B' : score >= 60 ? '#8A5B00' : '#B42318';
  return (
    <View
      style={{
        backgroundColor: color + '28',
        borderRadius: 999,
        paddingHorizontal: 14,
        paddingVertical: 6,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderWidth: 1,
        borderColor: color + '55',
      }}
    >
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Text style={{ fontSize: 14, fontWeight: '800', color }}>{label}</Text>
    </View>
  );
}

function StatTile({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  const { isDark, colors } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.card,
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: colors.cardBorder,
      }}
    >
      {icon}
      <Text
        style={{
          fontSize: 9,
          color: isDark ? tealLight : colors.teal,
          fontWeight: '700',
          marginTop: 8,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        }}
      >
        {label}
      </Text>
      <Text style={{ fontSize: 18, fontWeight: '800', color: colors.cardText, marginTop: 2 }}>{value}</Text>
      {sub ? (
        <Text style={{ fontSize: 10, color: colors.cardTextMuted, marginTop: 2 }}>{sub}</Text>
      ) : null}
    </View>
  );
}

function getWindDir(deg: number) {
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
}

function formatTime(unix: number) {
  return new Date(unix * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export default function ConditionsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation('common');
  const { isDark, colors } = useTheme();
  const [weather, setWeather] = useState<any>(null);
  const [moon, setMoon] = useState<any>(null);
  const [tides, setTides] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // true when the user has permanently denied location (canAskAgain=false)
  const [permDenied, setPermDenied] = useState(false);
  const { isSubscribed } = useInAppPurchase();
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [upgradeTitle, setUpgradeTitle] = useState('Unlock Reel-Smart Pro');
  const showDetailedProSections = Platform.OS !== 'ios' || isSubscribed;

  // Throttle: don't refetch more than once per 5 minutes unless forced
  const lastFetchRef = useRef<number>(0);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  const load = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastFetchRef.current < 5 * 60 * 1000) return;

    setLoading(true);
    setError('');
    setPermDenied(false);

    // Use shared getLocation() — handles Android fallback chain:
    // last known (5 min) → last known (any) → fresh GPS (10 s timeout)
    const {
      location: loc,
      permDenied: denied,
      permPermanentlyDenied: permanent,
    } = await getLocation();

    if (!loc) {
      if (denied) {
        setPermDenied(permanent);
        setError(
          permanent
            ? 'Location access is blocked. Open Settings and enable Location for Reel-Smart.'
            : 'Location permission is required to load fishing conditions.'
        );
      } else {
        setError('Could not get your location — check that Location Services are enabled');
      }
      setLoading(false);
      return;
    }

    lastFetchRef.current = Date.now();

    try {
      const [wRes, mRes, tRes] = await Promise.all([
        fetch(
          `${process.env.EXPO_PUBLIC_APP_URL}/api/weather?lat=${loc.coords.latitude}&lng=${loc.coords.longitude}`
        ),
        fetch(`${process.env.EXPO_PUBLIC_APP_URL}/api/moon`),
        fetch(
          `${process.env.EXPO_PUBLIC_APP_URL}/api/tides?lat=${loc.coords.latitude}&lng=${loc.coords.longitude}`
        ),
      ]);
      if (wRes.ok) {
        setWeather(await wRes.json());
      } else {
        const payload = await wRes.json().catch(() => null);
        setWeather(null);
        setError(payload?.error ?? `Weather is unavailable (HTTP ${wRes.status}).`);
      }
      if (mRes.ok) setMoon(await mRes.json());
      if (tRes.ok) setTides(await tRes.json());
    } catch (e) {
      console.error('Conditions load error:', e);
      setError('Failed to load conditions — check your connection and try again');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load — force fetch on mount
  useEffect(() => {
    load(true);
  }, [load]);

  // ── AppState listener — fires when app returns from background OR
  //    when the user grants location permission mid-session in Settings
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (appStateRef.current.match(/inactive|background/) && nextState === 'active') {
        load();
      }
      appStateRef.current = nextState;
    });
    return () => subscription.remove();
  }, [load]);

  // Solunar-style Pro gate — gold border + glow, "Reel-Smart Pro" pill capsule
  const ProSectionGate = ({ title }: { title: string }) => (
    <View
      style={{
        backgroundColor: colors.card,
        borderRadius: 14,
        padding: 20,
        borderWidth: 1,
        borderColor: isDark ? 'rgba(245,158,11,0.45)' : colors.cardBorder,
        alignItems: 'center',
        shadowColor: '#F59E0B',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.45,
        shadowRadius: 14,
        elevation: 10,
      }}
    >
      {/* Reel-Smart Pro pill */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          backgroundColor: 'rgba(245,158,11,0.18)',
          borderRadius: 999,
          paddingHorizontal: 12,
          paddingVertical: 5,
          borderWidth: 1.5,
          borderColor: 'rgba(245,158,11,0.65)',
          marginBottom: 12,
        }}
      >
        <Image
          source={{ uri: PRO_BADGE_URL }}
          style={{ width: 16, height: 16 }}
          contentFit="contain"
        />
        <Text style={{ color: '#F59E0B', fontSize: 12, fontWeight: '900', letterSpacing: 0.4 }}>
          Reel-Smart Pro
        </Text>
      </View>
      <Text
        style={{
          color: colors.cardText,
          fontSize: 15,
          fontWeight: '800',
          marginBottom: 6,
          textAlign: 'center',
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          color: colors.cardTextMuted,
          fontSize: 12,
          textAlign: 'center',
          marginBottom: 16,
          lineHeight: 18,
        }}
      >
        Upgrade to Reel-Smart Pro to unlock this section.
      </Text>
      {/* Plan hint row */}
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14, width: '100%' }}>
        {[
          { label: 'Monthly', sub: 'Flexible' },
          { label: 'Annual', sub: 'Best value' },
        ].map((plan) => (
          <View
            key={plan.label}
            style={{
              flex: 1,
              backgroundColor:
                plan.label === 'Annual' ? 'rgba(245,158,11,0.12)' : colors.inputBg,
              borderRadius: 8,
              padding: 8,
              borderWidth: 1,
              borderColor:
                plan.label === 'Annual' ? 'rgba(245,158,11,0.4)' : 'rgba(45,212,191,0.18)',
              alignItems: 'center',
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: '700',
                color: plan.label === 'Annual' ? '#8A5B00' : colors.cardText,
              }}
            >
              {plan.label}
            </Text>
            <Text style={{ fontSize: 10, color: colors.cardTextMuted, marginTop: 1 }}>
              {plan.sub}
            </Text>
          </View>
        ))}
      </View>
      <TouchableOpacity
        onPress={() => {
          setUpgradeTitle(`Unlock ${title}`);
          setShowUpgrade(true);
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          backgroundColor: 'rgba(245,158,11,0.18)',
          borderRadius: 999,
          paddingHorizontal: 20,
          paddingVertical: 10,
          borderWidth: 1,
          borderColor: 'rgba(245,158,11,0.5)',
          width: '100%',
          justifyContent: 'center',
        }}
      >
        <Image
          source={{ uri: PRO_BADGE_URL }}
          style={{ width: 20, height: 20 }}
          contentFit="contain"
        />
        <Text style={{ color: '#F59E0B', fontWeight: '800', fontSize: 13 }}>Choose Your Plan</Text>
      </TouchableOpacity>
    </View>
  );

  const scoreColor =
    weather?.fishingScore >= 80 ? '#34D399' : weather?.fishingScore >= 60 ? '#FCD34D' : '#F87171';
  const cardStyle = [
    styles.card,
    { backgroundColor: colors.card, borderColor: colors.cardBorder },
  ];

  return (
    <View style={[styles.bg, { backgroundColor: colors.bg }]}>
      {isDark ? (
        <>
          <Image
            source={UNDERWATER_BG}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            cachePolicy="memory-disk"
            pointerEvents="none"
          />
          <View style={[StyleSheet.absoluteFill, styles.overlay]} pointerEvents="none" />
          <AnimatedFishOverlay palette="dark" />
        </>
      ) : (
        <CoralBackground />
      )}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      >
        {/* Header */}
        <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 24 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: 16,
            }}
          >
            <LogoBadge size={80} />
            <TouchableOpacity
              onPress={() => load(true)}
              style={{
                backgroundColor: isDark ? 'rgba(255,255,255,0.15)' : colors.card,
                borderRadius: 999,
                padding: 10,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              }}
            >
              <RefreshCw size={16} color={colors.teal} />
            </TouchableOpacity>
          </View>
          <Text style={[styles.pageTitle, { color: colors.text, textShadowColor: isDark ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.8)' }]}>Fishing Conditions</Text>
          <Text style={[styles.pageSub, { color: colors.textSub }]}>{weather?.current?.city ?? 'Your location'}</Text>
          {weather && (
            <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text
                style={{
                  color: colors.cardText,
                  fontSize: 48,
                  fontWeight: '900',
                  textShadowColor: isDark ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.8)',
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 4,
                }}
              >
                {weather.current.temp}°
              </Text>
              <View>
                <Text
                  style={{
                    color: colors.cardText,
                    fontSize: 14,
                    fontWeight: '600',
                    textTransform: 'capitalize',
                  }}
                >
                  {weather.current.description}
                </Text>
                <Text style={{ color: colors.cardTextMuted, fontSize: 12, marginTop: 2 }}>
                  Feels like {weather.current.feelsLike}°F
                </Text>
                <View style={{ marginTop: 8 }}>
                  <ScoreBadge
                    score={weather.fishingScore}
                    label={`${weather.fishingRating} · ${weather.fishingScore}/100`}
                  />
                </View>
              </View>
            </View>
          )}
        </View>

        {loading ? (
          <View style={{ padding: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={isDark ? tealLight : colors.teal} />
            <Text style={{ color: colors.cardTextMuted, marginTop: 12 }}>
              Loading conditions...
            </Text>
          </View>
        ) : error ? (
          <View
            style={{
              margin: 16,
              backgroundColor: isDark ? 'rgba(127,29,29,0.4)' : '#FFF1EF',
              borderRadius: 14,
              padding: 16,
              borderWidth: 1,
              borderColor: isDark ? 'rgba(248,113,113,0.3)' : '#E6B5AF',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <AlertCircle size={20} color="#F87171" style={{ marginTop: 1 }} />
              <Text style={{ color: isDark ? '#F87171' : '#B42318', marginLeft: 10, fontSize: 14, flex: 1 }}>
                {error}
              </Text>
            </View>
            {permDenied && (
              <TouchableOpacity
                onPress={async () => {
                  try {
                    await Linking.openSettings();
                  } catch {
                    // ignore
                  }
                }}
                style={{
                  marginTop: 12,
                  paddingVertical: 10,
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(248,113,113,0.45)' : '#DFA49C',
                  borderRadius: 10,
                  backgroundColor: isDark ? 'rgba(248,113,113,0.12)' : '#FCE7E5',
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: isDark ? '#F87171' : '#B42318', fontSize: 13, fontWeight: '700' }}>
                  ⚙️ Open Settings
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <>
            {/* Score bar */}
            {weather && (
              <View style={[cardStyle, { marginHorizontal: 16, marginTop: 4 }]}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: colors.cardText, marginBottom: 10 }}>
                  Overall Fishing Conditions
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                  {[
                    {
                      label: `Wind: ${weather.current.windSpeed} mph ${getWindDir(weather.current.windDeg)}`,
                      good: weather.current.windSpeed <= 12,
                    },
                    {
                      label: `Pressure: ${weather.current.pressure} hPa`,
                      good: weather.current.pressure > 1005,
                    },
                    {
                      label: `Visibility: ${weather.current.visibility} mi`,
                      good: weather.current.visibility >= 5,
                    },
                    {
                      label: `Clouds: ${weather.current.cloudCover}%`,
                      good: weather.current.cloudCover < 80,
                    },
                  ].map((f, i) => (
                    <View
                      key={i}
                      style={{
                        backgroundColor: f.good ? 'rgba(52,211,153,0.2)' : 'rgba(248,113,113,0.2)',
                        borderRadius: 999,
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderWidth: 1,
                        borderColor: f.good ? 'rgba(52,211,153,0.35)' : 'rgba(248,113,113,0.35)',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '600',
                          color: isDark ? (f.good ? '#34D399' : '#F87171') : (f.good ? '#16744B' : '#B42318'),
                        }}
                      >
                        {f.good ? '✓' : '✗'} {f.label}
                      </Text>
                    </View>
                  ))}
                </View>
                <View
                  style={{
                    height: 10,
                    backgroundColor: colors.inputBg,
                    borderRadius: 5,
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      height: '100%',
                      width: `${weather.fishingScore}%`,
                      backgroundColor: scoreColor,
                      borderRadius: 5,
                    }}
                  />
                </View>
                <Text style={{ fontSize: 11, color: colors.cardTextMuted, marginTop: 6 }}>
                  {weather.fishingScore}/100 — {weather.fishingRating}
                </Text>
              </View>
            )}

            {/* Weather stats */}
            {weather && (
              <View style={{ marginHorizontal: 16, marginTop: 16 }}>
                <Text style={[styles.sectionLabel, { color: colors.teal }]}>Current Weather</Text>
                <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
                  <StatTile
                    icon={<Wind size={16} color={isDark ? tealLight : colors.teal} />}
                    label="Wind"
                    value={`${weather.current.windSpeed} mph`}
                    sub={getWindDir(weather.current.windDeg)}
                  />
                  <StatTile
                    icon={<Droplets size={16} color={isDark ? tealLight : colors.teal} />}
                    label="Humidity"
                    value={`${weather.current.humidity}%`}
                    sub={`${weather.current.cloudCover}% clouds`}
                  />
                  <StatTile
                    icon={<Gauge size={16} color={isDark ? tealLight : colors.teal} />}
                    label="Pressure"
                    value={`${weather.current.pressure}`}
                    sub="hPa"
                  />
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <StatTile
                    icon={<Eye size={16} color={isDark ? tealLight : colors.teal} />}
                    label="Visibility"
                    value={`${weather.current.visibility} mi`}
                  />
                  <StatTile
                    icon={<Sun size={16} color="#FCD34D" />}
                    label="Sunrise"
                    value={formatTime(weather.current.sunrise)}
                  />
                  <StatTile
                    icon={<Sun size={16} color="#F97316" />}
                    label="Sunset"
                    value={formatTime(weather.current.sunset)}
                  />
                </View>
              </View>
            )}

            {Platform.OS === 'ios' && !isSubscribed && (
              <View
                style={{
                  marginHorizontal: 16,
                  marginTop: 22,
                  padding: 18,
                  backgroundColor: colors.card,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(245,158,11,0.55)' : 'rgba(138,91,0,0.3)',
                  shadowColor: '#F59E0B',
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.24,
                  shadowRadius: 14,
                  elevation: 6,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Image
                    source={{ uri: PRO_BADGE_URL }}
                    style={{ width: 20, height: 20 }}
                    contentFit="contain"
                  />
                  <Text style={{ color: colors.cardText, fontSize: 16, fontWeight: '800' }}>
                    {t('conditions.proOffer.title')}
                  </Text>
                </View>
                <Text style={{ color: colors.cardTextMuted, fontSize: 13, lineHeight: 19, marginBottom: 12 }}>
                  {t('conditions.proOffer.description')}
                </Text>
                <View style={{ gap: 8, marginBottom: 16 }}>
                  {[
                    { id: 'forecast', label: t('conditions.proOffer.forecast') },
                    { id: 'tides', label: t('conditions.proOffer.tides') },
                    { id: 'moon', label: t('conditions.proOffer.moon') },
                  ].map((feature) => (
                    <View key={feature.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                      <Text style={{ color: '#F59E0B', fontSize: 14, fontWeight: '900' }}>✓</Text>
                      <Text style={{ color: colors.cardText, fontSize: 13, flex: 1 }}>{feature.label}</Text>
                    </View>
                  ))}
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t('conditions.proOffer.viewPlans')}
                  onPress={() => {
                    setUpgradeTitle(t('conditions.proOffer.sheetTitle'));
                    setShowUpgrade(true);
                  }}
                  style={{
                    backgroundColor: 'rgba(245,158,11,0.18)',
                    borderRadius: 999,
                    paddingHorizontal: 20,
                    paddingVertical: 12,
                    borderWidth: 1,
                    borderColor: 'rgba(245,158,11,0.5)',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: isDark ? '#FCD34D' : '#8A5B00', fontSize: 14, fontWeight: '800' }}>
                    {t('conditions.proOffer.viewPlans')}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* 7-day forecast */}
            {weather?.daily?.length > 0 && showDetailedProSections && (
              <View style={{ marginHorizontal: 16, marginTop: 22 }}>
                {/* Section header with Reel-Smart Pro pill */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                  <Text style={[styles.sectionLabel, { color: colors.teal, marginBottom: 0, flex: 1 }]}>
                    7-Day Forecast
                  </Text>
                  {isSubscribed && (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                        backgroundColor: 'rgba(245,158,11,0.15)',
                        borderRadius: 999,
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderWidth: 1.5,
                        borderColor: 'rgba(245,158,11,0.6)',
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
                        style={{
                          color: '#FCD34D',
                          fontSize: 10,
                          fontWeight: '900',
                          letterSpacing: 0.3,
                        }}
                      >
                        Reel-Smart Pro
                      </Text>
                    </View>
                  )}
                </View>
                {isSubscribed ? (
                  <View
                    style={[
                      cardStyle,
                      {
                        padding: 0,
                        overflow: 'hidden',
                        borderColor: 'rgba(245,158,11,0.4)',
                        shadowColor: '#F59E0B',
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: 0.38,
                        shadowRadius: 16,
                        elevation: 10,
                      },
                    ]}
                  >
                    {weather.daily.map((day: any, i: number) => (
                      <View
                        key={i}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          paddingHorizontal: 16,
                          paddingVertical: 12,
                          borderBottomWidth: i < weather.daily.length - 1 ? 1 : 0,
                          borderColor: colors.cardBorder,
                        }}
                      >
                        <Text
                          style={{
                            flex: 1.4,
                            fontSize: 13,
                            fontWeight: '600',
                            color: i === 0 ? colors.teal : colors.cardText,
                          }}
                        >
                          {i === 0 ? 'Today' : day.date}
                        </Text>
                        <Text
                          style={{
                            flex: 1,
                            fontSize: 12,
                            color: colors.cardTextMuted,
                            textTransform: 'capitalize',
                          }}
                          numberOfLines={1}
                        >
                          {day.description}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: colors.cardText }}>
                            {day.high}°
                          </Text>
                          <Text style={{ fontSize: 12, color: colors.cardTextMuted }}>
                            {day.low}°
                          </Text>
                          {day.pop > 20 && (
                            <Text style={{ fontSize: 10, color: '#38BDF8' }}>💧{day.pop}%</Text>
                          )}
                        </View>
                      </View>
                    ))}
                  </View>
                ) : (
                  <ProSectionGate title="7-Day Fishing Forecast" />
                )}
              </View>
            )}

            {/* Tides */}
            {showDetailedProSections && (
              <View style={{ marginHorizontal: 16, marginTop: 22 }}>
              {/* Section header with Reel-Smart Pro pill */}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                <Text style={[styles.sectionLabel, { color: colors.teal, marginBottom: 0, flex: 1 }]}>
                  Tides — {tides?.station ?? 'Nearest Station'}
                </Text>
                {isSubscribed && (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      backgroundColor: 'rgba(245,158,11,0.15)',
                      borderRadius: 999,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderWidth: 1.5,
                      borderColor: 'rgba(245,158,11,0.6)',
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
                      style={{
                        color: '#FCD34D',
                        fontSize: 10,
                        fontWeight: '900',
                        letterSpacing: 0.3,
                      }}
                    >
                      Reel-Smart Pro
                    </Text>
                  </View>
                )}
              </View>
              {isSubscribed ? (
                <>
                  <View
                    style={[
                      cardStyle,
                      {
                        marginBottom: 10,
                        borderColor: 'rgba(245,158,11,0.4)',
                        shadowColor: '#F59E0B',
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: 0.38,
                        shadowRadius: 16,
                        elevation: 10,
                      },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Waves size={18} color={isDark ? tealLight : colors.teal} />
                      <Text
                        style={{ fontSize: 14, fontWeight: '700', color: isDark ? tealLight : colors.teal, marginLeft: 8 }}
                      >
                        Current: {tides?.currentStatus ?? 'Loading...'}
                      </Text>
                    </View>
                    {tides?.nextTide && (
                      <Text style={{ fontSize: 13, color: colors.cardTextMuted, marginTop: 6 }}>
                        Next {tides.nextTide.type} Tide: {tides.nextTide.time} ·{' '}
                        {tides.nextTide.height} ft
                      </Text>
                    )}
                    {tides?.error && (
                      <Text style={{ fontSize: 12, color: colors.cardTextMuted, marginTop: 4 }}>
                        {tides.error}
                      </Text>
                    )}
                  </View>
                  {tides?.tides?.length > 0 && (
                    <View
                      style={[
                        cardStyle,
                        {
                          padding: 0,
                          overflow: 'hidden',
                          borderColor: 'rgba(245,158,11,0.35)',
                          shadowColor: '#F59E0B',
                          shadowOffset: { width: 0, height: 0 },
                          shadowOpacity: 0.35,
                          shadowRadius: 14,
                          elevation: 8,
                        },
                      ]}
                    >
                      {tides.tides.map((t: any, i: number) => (
                        <View
                          key={i}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            paddingHorizontal: 16,
                            paddingVertical: 13,
                            borderBottomWidth: i < tides.tides.length - 1 ? 1 : 0,
                            borderColor: colors.cardBorder,
                          }}
                        >
                          <View
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: 4,
                              backgroundColor: t.type === 'High' ? (isDark ? '#38BDF8' : '#075985') : (isDark ? '#34D399' : '#16744B'),
                              marginRight: 14,
                            }}
                          />
                          <Text
                            style={{
                              flex: 1,
                              fontSize: 14,
                              fontWeight: '700',
                              color: t.type === 'High' ? (isDark ? '#38BDF8' : '#075985') : (isDark ? '#34D399' : '#16744B'),
                            }}
                          >
                            {t.type} Tide
                          </Text>
                          <Text
                            style={{
                              fontSize: 14,
                              fontWeight: '600',
                              color: colors.cardText,
                              marginRight: 12,
                            }}
                          >
                            {t.time}
                          </Text>
                          <Text style={{ fontSize: 13, color: colors.cardTextMuted }}>
                            {t.height} ft
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                  {tides?.tides?.length === 0 && (
                    <View style={cardStyle}>
                      <Text
                        style={{
                          color: colors.cardTextMuted,
                          fontSize: 13,
                          textAlign: 'center',
                        }}
                      >
                        🌊 Tide data available for coastal locations only
                      </Text>
                    </View>
                  )}
                </>
              ) : (
                <ProSectionGate title="Live Tide Predictions" />
              )}
              </View>
            )}

            {/* Moon */}
            {moon && showDetailedProSections && (
              <View style={{ marginHorizontal: 16, marginTop: 22 }}>
                {/* Section header with Reel-Smart Pro pill */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                  <Text style={[styles.sectionLabel, { color: colors.teal, marginBottom: 0, flex: 1 }]}>
                    Moon Phase &amp; Solunar
                  </Text>
                  {isSubscribed && (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                        backgroundColor: 'rgba(245,158,11,0.15)',
                        borderRadius: 999,
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderWidth: 1.5,
                        borderColor: 'rgba(245,158,11,0.6)',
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
                        style={{
                          color: '#FCD34D',
                          fontSize: 10,
                          fontWeight: '900',
                          letterSpacing: 0.3,
                        }}
                      >
                        Reel-Smart Pro
                      </Text>
                    </View>
                  )}
                </View>
                {isSubscribed ? (
                  <>
                    <View
                      style={[
                        cardStyle,
                        {
                          borderColor: 'rgba(245,158,11,0.4)',
                          shadowColor: '#F59E0B',
                          shadowOffset: { width: 0, height: 0 },
                          shadowOpacity: 0.38,
                          shadowRadius: 16,
                          elevation: 10,
                        },
                      ]}
                    >
                      <View
                        style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}
                      >
                        <Text style={{ fontSize: 52 }}>{moon.emoji}</Text>
                        <View style={{ marginLeft: 16 }}>
                          <Text style={{ color: colors.cardText, fontSize: 20, fontWeight: '800' }}>
                            {moon.phase}
                          </Text>
                          <Text
                            style={{ color: colors.cardTextMuted, fontSize: 13, marginTop: 2 }}
                          >
                            {moon.illumination}% illuminated
                          </Text>
                          <View
                            style={{
                              backgroundColor: 'rgba(45,212,191,0.2)',
                              borderRadius: 6,
                              paddingHorizontal: 8,
                              paddingVertical: 3,
                              marginTop: 8,
                              alignSelf: 'flex-start',
                              borderWidth: 1,
                              borderColor: colors.cardBorder,
                            }}
                          >
                            <Text style={{ color: isDark ? tealLight : colors.teal, fontSize: 11, fontWeight: '600' }}>
                              {moon.fishingImpact?.split('—')[0]?.trim()}
                            </Text>
                          </View>
                        </View>
                      </View>
                      <Text
                        style={{
                          color: colors.cardTextMuted,
                          fontSize: 12,
                          marginBottom: 14,
                          lineHeight: 18,
                        }}
                      >
                        {moon.fishingImpact}
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 12 }}>
                        <View
                          style={{
                            flex: 1,
                            backgroundColor: colors.inputBg,
                            borderRadius: 10,
                            padding: 12,
                            borderWidth: 1,
                            borderColor: colors.cardBorder,
                          }}
                        >
                          <View
                            style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}
                          >
                            <Clock size={12} color="#FCD34D" />
                            <Text
                              style={{
                                color: '#FCD34D',
                                fontSize: 10,
                                fontWeight: '700',
                                marginLeft: 5,
                                textTransform: 'uppercase',
                              }}
                            >
                              Major
                            </Text>
                          </View>
                          {moon.solunar?.major?.map((t: string, i: number) => (
                            <Text
                              key={i}
                              style={{ color: colors.cardText, fontSize: 16, fontWeight: '700' }}
                            >
                              {t}
                            </Text>
                          ))}
                        </View>
                        <View
                          style={{
                            flex: 1,
                            backgroundColor: colors.inputBg,
                            borderRadius: 10,
                            padding: 12,
                            borderWidth: 1,
                            borderColor: colors.cardBorder,
                          }}
                        >
                          <View
                            style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}
                          >
                            <Moon size={12} color={isDark ? tealLight : colors.teal} />
                            <Text
                              style={{
                                color: isDark ? tealLight : colors.teal,
                                fontSize: 10,
                                fontWeight: '700',
                                marginLeft: 5,
                                textTransform: 'uppercase',
                              }}
                            >
                              Minor
                            </Text>
                          </View>
                          {moon.solunar?.minor?.map((t: string, i: number) => (
                            <Text key={i} style={{ color: colors.cardTextMuted, fontSize: 16 }}>
                              {t}
                            </Text>
                          ))}
                        </View>
                      </View>
                    </View>
                    {moon.forecast?.length > 0 && (
                      <View
                        style={[cardStyle, { marginTop: 10, padding: 0, overflow: 'hidden' }]}
                      >
                        {moon.forecast.map((d: any, i: number) => (
                          <View
                            key={i}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              paddingHorizontal: 16,
                              paddingVertical: 11,
                              borderBottomWidth: i < moon.forecast.length - 1 ? 1 : 0,
                              borderColor: colors.cardBorder,
                            }}
                          >
                            <Text style={{ fontSize: 20, marginRight: 12 }}>{d.emoji}</Text>
                            <View style={{ flex: 1 }}>
                              <Text
                                style={{
                                  fontSize: 13,
                                  fontWeight: '600',
                                  color: colors.cardText,
                                }}
                              >
                                {i === 0 ? 'Today' : d.date}
                              </Text>
                              <Text style={{ fontSize: 11, color: colors.cardTextMuted }}>
                                {d.phase}
                              </Text>
                            </View>
                            <Text style={{ fontSize: 12, color: colors.cardTextMuted }}>
                              {d.illumination}%
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </>
                ) : (
                  <ProSectionGate title="Solunar Feed Times & Moon Forecast" />
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>
      {/* Upgrade sheet */}
      <UpgradeSheet
        visible={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        featureTitle={upgradeTitle}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#040B1C' },
  overlay: { backgroundColor: 'rgba(4, 11, 28, 0.52)' },
  logoCard: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  pageTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  pageSub: { color: 'rgba(165,243,252,0.8)', fontSize: 13, marginTop: 3 },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2DD4BF',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  card: {
    backgroundColor: 'rgba(8,20,45,0.68)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.28)',
  },
});
