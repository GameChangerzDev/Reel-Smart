import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Platform,
  ActivityIndicator,
  Modal,
  Animated,
  Dimensions,
  TouchableWithoutFeedback,
  AppState,
  AppStateStatus,
  Linking,
  StyleSheet,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MapPin,
  Fish,
  Waves,
  Droplets,
  Navigation,
  ChevronRight,
  RefreshCw,
  Crosshair,
  Sparkles,
  Trophy,
  X,
  Leaf,
  Sun,
  Camera,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import {
  requestForegroundPermissionsAsync,
  watchPositionAsync,
  getLastKnownPositionAsync,
  Accuracy,
  LocationSubscription,
  LocationObject,
} from 'expo-location';
import { useInAppPurchase } from '@/utils/iap';
import LogoBadge from '@/components/LogoBadge';
import { useAuth } from '@/utils/auth/useAuth';
import { authFetch } from '@/utils/auth/getSession';
import { useTheme } from '@/utils/useTheme';
import { useSettings } from '@/utils/useSettings';
import CoralBackground from '@/components/CoralBackground';
import { getNearbySpeciesFallback } from '@/utils/nearbySpecies';

let MapView: any = null;
let Marker: any = null;
let PROVIDER_GOOGLE: any = null;

if (Platform.OS !== 'web') {
  const Maps = require('react-native-maps');
  MapView = Maps.default;
  Marker = Maps.Marker;
  PROVIDER_GOOGLE = Maps.PROVIDER_GOOGLE;
}

const SCREEN_HEIGHT = Dimensions.get('window').height;
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.84;

const UNDERWATER_BG = require('../../../assets/images/underwater-reef.jpg');
const freshColor = '#34D399';
const saltColor = '#38BDF8';

type Tab = 'Freshwater' | 'Saltwater';

type NearbySpecies = {
  id: string;
  name: string;
  scientificName: string;
  waterType: 'Freshwater' | 'Saltwater';
  emoji: string;
  imageUrl: string;
  averageSize: { length: string; weight: string };
  preferredBait: string[];
  bestSeason: string[];
  conservationStatus: string;
  description: string;
  funFact: string;
  habitat: string;
  isTournamentSpecies: boolean;
  accentColor: string;
};

// ─── Species Detail Sheet ─────────────────────────────────────────────────────

function SpeciesDetailSheet({
  species,
  visible,
  onClose,
  onLogCatch,
  isDark,
  colors,
}: {
  species: NearbySpecies | null;
  visible: boolean;
  onClose: () => void;
  onLogCatch: () => void;
  isDark: boolean;
  colors: any;
}) {
  const insets = useSafeAreaInsets();
  const tealLight = colors.teal;
  const cardBorder = colors.cardBorder;
  const slideAnim = useRef(new Animated.Value(SHEET_HEIGHT)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible && species) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 68,
          friction: 11,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, { toValue: 1, duration: 280, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: SHEET_HEIGHT, duration: 250, useNativeDriver: true }),
        Animated.timing(backdropAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
      ]).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, species]);

  if (!species) return null;

  const isSalt = species.waterType === 'Saltwater';
  const accentColor = species.accentColor ?? (isSalt ? '#38BDF8' : '#34D399');

  const conservationColor =
    species.conservationStatus === 'Least Concern' || species.conservationStatus === 'Stable'
      ? '#34D399'
      : species.conservationStatus === 'Near Threatened' ||
          species.conservationStatus === 'Regulated'
        ? '#FCD34D'
        : '#F87171';

  const seasonEmoji: Record<string, string> = {
    Spring: '🌸',
    Summer: '☀️',
    Fall: '🍂',
    Winter: '❄️',
    'Early Spring': '🌱',
    'Early Fall': '🍁',
    'Year-round': '📅',
  };

  const sheetBg = isDark ? '#05101E' : '#FFFFFF';
  // The sheet has its own background (not the coral/underwater global bg)
  // so we derive local text colors from the sheet's bg rather than the global theme.
  const sheetText = isDark ? '#FFFFFF' : '#0F172A';
  const sheetTextMuted = isDark ? 'rgba(255,255,255,0.5)' : 'rgba(15,23,42,0.55)';

  return (
    <Modal transparent animationType="none" visible={visible} onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View
          style={{
            ...StyleSheet.absoluteFill,
            backgroundColor: 'rgba(0,0,0,0.65)',
            opacity: backdropAnim,
          }}
        />
      </TouchableWithoutFeedback>

      <Animated.View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: SHEET_HEIGHT,
          backgroundColor: sheetBg,
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          borderTopWidth: 1,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: cardBorder,
          transform: [{ translateY: slideAnim }],
          overflow: 'hidden',
        }}
      >
        <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 2 }}>
          <View
            style={{
              width: 38,
              height: 4,
              borderRadius: 2,
              backgroundColor: 'rgba(128,128,128,0.25)',
            }}
          />
        </View>

        <TouchableOpacity
          onPress={onClose}
          style={{
            position: 'absolute',
            top: 14,
            right: 16,
            zIndex: 20,
            backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.07)',
            borderRadius: 999,
            padding: 8,
            borderWidth: 1,
            borderColor: cardBorder,
          }}
        >
          <X size={17} color={sheetText} />
        </TouchableOpacity>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: insets.bottom + 48 }}
          bounces
        >
          {/* Hero image */}
          <View style={{ height: 210, position: 'relative', marginTop: 6 }}>
            <Image
              source={{ uri: species.imageUrl }}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
            />
            <View
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: 110,
                backgroundColor: 'rgba(5,16,30,0.78)',
              }}
            />
            <View
              style={{
                position: 'absolute',
                top: 14,
                left: 14,
                backgroundColor: isSalt ? 'rgba(37,99,235,0.88)' : 'rgba(5,150,105,0.88)',
                borderRadius: 999,
                paddingHorizontal: 12,
                paddingVertical: 5,
              }}
            >
              <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '700' }}>
                {isSalt ? '🌊 SALTWATER' : '💧 FRESHWATER'}
              </Text>
            </View>
            {species.isTournamentSpecies && (
              <View
                style={{
                  position: 'absolute',
                  top: 14,
                  right: 14,
                  backgroundColor: 'rgba(245,158,11,0.92)',
                  borderRadius: 999,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Trophy size={11} color="#FFF" />
                <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '700' }}>TOURNAMENT</Text>
              </View>
            )}
            <View style={{ position: 'absolute', bottom: 14, left: 16, right: 50 }}>
              <Text style={{ color: '#FFF', fontSize: 24, fontWeight: '800', letterSpacing: -0.5 }}>
                {species.emoji} {species.name}
              </Text>
              <Text
                style={{
                  color: 'rgba(165,243,252,0.8)',
                  fontSize: 12,
                  fontStyle: 'italic',
                  marginTop: 3,
                }}
              >
                {species.scientificName}
              </Text>
            </View>
          </View>

          {/* Description */}
          <View style={{ marginHorizontal: 16, marginTop: 18 }}>
            <Text style={{ fontSize: 14, color: sheetTextMuted, lineHeight: 22 }}>
              {species.description}
            </Text>
          </View>

          {/* Fun Fact */}
          <View
            style={{
              marginHorizontal: 16,
              marginTop: 16,
              backgroundColor: accentColor + '18',
              borderRadius: 14,
              padding: 16,
              borderLeftWidth: 3,
              borderLeftColor: accentColor,
              borderWidth: 1,
              borderColor: accentColor + '30',
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: accentColor,
                marginBottom: 5,
                letterSpacing: 0.5,
              }}
            >
              💡 FUN FACT
            </Text>
            <Text style={{ fontSize: 13, color: sheetTextMuted, lineHeight: 20 }}>
              {species.funFact}
            </Text>
          </View>

          {/* Average Size */}
          <View style={{ marginHorizontal: 16, marginTop: 22 }}>
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: tealLight,
                marginBottom: 10,
                textTransform: 'uppercase',
                letterSpacing: 0.8,
              }}
            >
              📏 Average Size
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {[
                { label: 'Length', value: species.averageSize.length },
                { label: 'Weight', value: species.averageSize.weight },
              ].map((t) => (
                <View
                  key={t.label}
                  style={{
                    flex: 1,
                    backgroundColor: isDark ? 'rgba(8,20,45,0.75)' : 'rgba(13,148,136,0.06)',
                    borderRadius: 12,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: cardBorder,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 11, color: sheetTextMuted, marginBottom: 5 }}>
                    {t.label}
                  </Text>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: sheetText }}>
                    {t.value}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Best Seasons */}
          <View style={{ marginHorizontal: 16, marginTop: 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Sun size={15} color={tealLight} />
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: tealLight,
                  marginLeft: 7,
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                }}
              >
                Best Seasons
              </Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
              {species.bestSeason.map((season) => (
                <View
                  key={season}
                  style={{
                    backgroundColor: accentColor + '1A',
                    borderRadius: 999,
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderWidth: 1,
                    borderColor: accentColor + '40',
                  }}
                >
                  <Text style={{ color: accentColor, fontSize: 13, fontWeight: '700' }}>
                    {seasonEmoji[season] ?? '🗓️'} {season}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Top Baits */}
          <View style={{ marginHorizontal: 16, marginTop: 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Fish size={15} color={tealLight} />
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: tealLight,
                  marginLeft: 7,
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                }}
              >
                Top Baits &amp; Lures
              </Text>
            </View>
            <View
              style={{
                backgroundColor: isDark ? 'rgba(8,20,45,0.75)' : 'rgba(13,148,136,0.05)',
                borderRadius: 14,
                borderWidth: 1,
                borderColor: cardBorder,
                overflow: 'hidden',
              }}
            >
              {species.preferredBait.map((bait, i) => (
                <View
                  key={i}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: 16,
                    paddingVertical: 13,
                    borderBottomWidth: i < species.preferredBait.length - 1 ? 1 : 0,
                    borderColor: cardBorder,
                  }}
                >
                  <View
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 13,
                      backgroundColor: accentColor + '22',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 14,
                      borderWidth: 1,
                      borderColor: accentColor + '35',
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: accentColor }}>
                      {i + 1}
                    </Text>
                  </View>
                  <Text style={{ flex: 1, fontSize: 14, color: sheetText }}>{bait}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Habitat */}
          <View style={{ marginHorizontal: 16, marginTop: 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <MapPin size={15} color={tealLight} />
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: tealLight,
                  marginLeft: 7,
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                }}
              >
                Habitat
              </Text>
            </View>
            <View
              style={{
                backgroundColor: isDark ? 'rgba(8,20,45,0.75)' : 'rgba(13,148,136,0.05)',
                borderRadius: 14,
                borderWidth: 1,
                borderColor: cardBorder,
                padding: 16,
              }}
            >
              <Text style={{ fontSize: 14, color: sheetText, lineHeight: 22 }}>
                {species.habitat}
              </Text>
            </View>
          </View>

          {/* Conservation */}
          <View style={{ marginHorizontal: 16, marginTop: 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Leaf size={15} color={conservationColor} />
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: tealLight,
                  marginLeft: 7,
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                }}
              >
                Conservation Status
              </Text>
            </View>
            <View
              style={{
                backgroundColor: conservationColor + '14',
                borderRadius: 14,
                borderWidth: 1,
                borderColor: conservationColor + '38',
                padding: 16,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <View
                style={{
                  backgroundColor: conservationColor + '22',
                  borderRadius: 999,
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderWidth: 1,
                  borderColor: conservationColor + '45',
                }}
              >
                <Text style={{ color: conservationColor, fontSize: 13, fontWeight: '700' }}>
                  {species.conservationStatus}
                </Text>
              </View>
              <Text style={{ flex: 1, fontSize: 12, color: sheetTextMuted, lineHeight: 18 }}>
                Always verify local regulations before keeping fish.
              </Text>
            </View>
          </View>

          {/* Log Catch button */}
          <TouchableOpacity
            onPress={onLogCatch}
            style={{
              marginHorizontal: 16,
              marginTop: 32,
              backgroundColor: '#0D9488',
              borderRadius: 16,
              paddingVertical: 18,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              shadowColor: '#2DD4BF',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.45,
              shadowRadius: 16,
              elevation: 8,
              borderWidth: 1,
              borderColor: 'rgba(45,212,191,0.45)',
            }}
          >
            <Camera size={19} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 16, letterSpacing: 0.2 }}>
              Log a Catch
            </Text>
            <View
              style={{
                backgroundColor: 'rgba(255,255,255,0.18)',
                borderRadius: 999,
                paddingHorizontal: 9,
                paddingVertical: 3,
              }}
            >
              <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: '700' }}>
                {species.emoji} {species.name}
              </Text>
            </View>
          </TouchableOpacity>

          {/* AI note */}
          <View
            style={{
              marginHorizontal: 16,
              marginTop: 22,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Sparkles size={11} color={sheetTextMuted} />
            <Text style={{ fontSize: 11, color: sheetTextMuted, flex: 1 }}>
              Region-specific data generated by Gemini AI · Photos from iNaturalist
            </Text>
          </View>
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

// ─── Skeleton card ────────────────────────────────────────────────────────────

function SkeletonCard({ isDark }: { isDark: boolean }) {
  return (
    <View
      style={{
        width: 160,
        backgroundColor: isDark ? 'rgba(8,20,45,0.78)' : 'rgba(255,255,255,0.95)',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: isDark ? 'rgba(45,212,191,0.28)' : 'rgba(13,148,136,0.18)',
        marginRight: 12,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          height: 100,
          backgroundColor: isDark ? 'rgba(45,212,191,0.07)' : 'rgba(13,148,136,0.06)',
        }}
      />
      <View style={{ padding: 10 }}>
        <View
          style={{
            height: 13,
            borderRadius: 6,
            backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)',
            marginBottom: 6,
          }}
        />
        <View
          style={{
            height: 10,
            width: '70%',
            borderRadius: 5,
            backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)',
          }}
        />
        <View
          style={{
            height: 9,
            width: '50%',
            borderRadius: 4,
            backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.03)',
            marginTop: 8,
          }}
        />
      </View>
    </View>
  );
}

// ─── Species card ─────────────────────────────────────────────────────────────

function SpeciesCard({
  species,
  onPress,
  isDark,
  colors,
}: {
  species: NearbySpecies;
  onPress: () => void;
  isDark: boolean;
  colors: any;
}) {
  const isSalt = species.waterType === 'Saltwater';
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        width: 160,
        backgroundColor: colors.card,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        marginRight: 12,
        overflow: 'hidden',
        shadowColor: isDark ? '#000' : 'rgba(13,148,136,0.1)',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 6,
        elevation: 3,
      }}
    >
      <View style={{ height: 100 }}>
        <Image
          source={{ uri: species.imageUrl }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
        />
        <View
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            backgroundColor: isSalt ? 'rgba(37,99,235,0.85)' : 'rgba(5,150,105,0.85)',
            borderRadius: 999,
            paddingHorizontal: 7,
            paddingVertical: 3,
          }}
        >
          <Text style={{ color: '#FFF', fontSize: 9, fontWeight: '700' }}>
            {isSalt ? 'SALT' : 'FRESH'}
          </Text>
        </View>
        {species.isTournamentSpecies && (
          <View
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              backgroundColor: 'rgba(245,158,11,0.9)',
              borderRadius: 999,
              padding: 4,
            }}
          >
            <Trophy size={10} color="#FFF" />
          </View>
        )}
      </View>
      <View style={{ padding: 10 }}>
        <Text style={{ fontSize: 13, fontWeight: '700', color: colors.cardText }} numberOfLines={1}>
          {species.emoji} {species.name}
        </Text>
        <Text
          style={{ fontSize: 10, color: colors.cardTextMuted, fontStyle: 'italic', marginTop: 1 }}
          numberOfLines={1}
        >
          {species.scientificName}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
          <Text style={{ fontSize: 10, color: colors.cardTextMuted }}>
            Avg: {species.averageSize.weight}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
          <ChevronRight size={12} color={colors.teal} />
          <Text style={{ fontSize: 10, color: colors.teal, fontWeight: '600', marginLeft: 2 }}>
            View Details
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

const BASE = process.env.EXPO_PUBLIC_APP_URL ?? '';

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isSubscribed } = useInAppPurchase();
  const { auth } = useAuth();
  const { isDark, colors } = useTheme();
  const { getStringSetting } = useSettings();
  // ── Guard against invalid / corrupt persisted values (e.g. 'false', '') ──
  // react-native-maps throws "Invalid stylesheet" when mapType is not one of
  // the accepted string literals. Sanitise here before it reaches the prop.
  const VALID_MAP_TYPES = ['standard', 'satellite', 'hybrid', 'terrain', 'none'] as const;
  type ValidMapType = (typeof VALID_MAP_TYPES)[number];
  const rawMapStyle = getStringSetting('mapStyle');
  const mapStyle: ValidMapType = (VALID_MAP_TYPES as readonly string[]).includes(rawMapStyle)
    ? (rawMapStyle as ValidMapType)
    : 'standard';
  const tealLight = colors.teal;
  const cardBorder = colors.cardBorder;

  const mapRef = useRef<any>(null);
  const mapTilesTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mapRenderKey, setMapRenderKey] = useState(0);
  const [mapTilesUnloaded, setMapTilesUnloaded] = useState(false);
  const watchSub = useRef<LocationSubscription | null>(null);
  const watchRequestIdRef = useRef(0);
  const mountedRef = useRef(true);
  const locationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [locationPermDenied, setLocationPermDenied] = useState(false);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  const [location, setLocation] = useState<LocationObject | null>(null);
  // locationRef always mirrors location state — callbacks can safely read
  // locationRef.current without adding `location` to their dependency arrays,
  // which prevents restart loops and stale-closure null issues on Android.
  const locationRef = useRef<LocationObject | null>(null);
  useEffect(() => {
    locationRef.current = location;
  }, [location]);
  const [locationError, setLocationError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [waterType, setWaterType] = useState<'Freshwater' | 'Saltwater'>('Freshwater');
  const [activeTab, setActiveTab] = useState<Tab>('Freshwater');
  const [catches, setCatches] = useState<any[]>([]);
  const [nearbySpecies, setNearbySpecies] = useState<NearbySpecies[]>([]);
  const [speciesLoading, setSpeciesLoading] = useState(false);
  const [speciesError, setSpeciesError] = useState(false);
  const [speciesUsingFallback, setSpeciesUsingFallback] = useState(false);
  const [selectedSpecies, setSelectedSpecies] = useState<NearbySpecies | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const speciesFetchedFor = useRef<string | null>(null);
  const [initialRegion] = useState({
    latitude: 36.7783,
    longitude: -119.4179,
    latitudeDelta: 2,
    longitudeDelta: 2,
  });
  const mapRegionRef = useRef(initialRegion);

  const handleMapReady = useCallback(() => {
    if (Platform.OS !== 'android' || mapStyle === 'none') return;
    if (mapTilesTimeoutRef.current !== null) {
      clearTimeout(mapTilesTimeoutRef.current);
    }
    mapTilesTimeoutRef.current = setTimeout(() => {
      mapTilesTimeoutRef.current = null;
      setMapTilesUnloaded(true);
    }, 15_000);
  }, [mapStyle]);

  const handleMapLoaded = useCallback(() => {
    if (mapTilesTimeoutRef.current !== null) {
      clearTimeout(mapTilesTimeoutRef.current);
      mapTilesTimeoutRef.current = null;
    }
    setMapTilesUnloaded(false);
  }, []);

  const retryMapTiles = useCallback(() => {
    if (mapTilesTimeoutRef.current !== null) {
      clearTimeout(mapTilesTimeoutRef.current);
      mapTilesTimeoutRef.current = null;
    }
    setMapTilesUnloaded(false);
    setMapRenderKey((key) => key + 1);
  }, []);

  useEffect(
    () => () => {
      if (mapTilesTimeoutRef.current !== null) {
        clearTimeout(mapTilesTimeoutRef.current);
      }
    },
    []
  );

  const openSheet = useCallback((s: NearbySpecies) => {
    setSelectedSpecies(s);
    setSheetVisible(true);
  }, []);

  const closeSheet = useCallback(() => {
    setSheetVisible(false);
    setTimeout(() => setSelectedSpecies(null), 320);
  }, []);

  const handleLogCatch = useCallback(() => {
    setSheetVisible(false);
    setTimeout(() => {
      setSelectedSpecies(null);
      router.push('/(tabs)/identify' as any);
    }, 260);
  }, [router]);

  const fetchNearbySpecies = useCallback(async (lat: number, lng: number) => {
    const key = lat.toFixed(1) + ',' + lng.toFixed(1);
    if (speciesFetchedFor.current === key) return;
    speciesFetchedFor.current = key;
    setSpeciesLoading(true);
    setSpeciesError(false);
    try {
      const res = await fetch(`${BASE}/api/nearby-species?lat=${lat}&lng=${lng}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.detail ?? data?.error ?? `API error ${res.status}`);
      }
      if (!Array.isArray(data.species) || data.species.length === 0) {
        throw new Error('Regional species list was empty');
      }
      setNearbySpecies(data.species);
      setWaterType(data.waterType ?? 'Freshwater');
      setActiveTab(data.waterType ?? 'Freshwater');
      setSpeciesUsingFallback(false);
    } catch (err) {
      console.error('Nearby species fetch error:', err);
      const fallback = getNearbySpeciesFallback(lat, lng);
      setNearbySpecies(fallback.species);
      setWaterType(fallback.waterType);
      setActiveTab(fallback.waterType);
      setSpeciesUsingFallback(true);
      speciesFetchedFor.current = null;
      setSpeciesError(false);
    } finally {
      setSpeciesLoading(false);
    }
  }, []);

  const startWatching = useCallback(async () => {
    const requestId = ++watchRequestIdRef.current;
    if (locationTimeoutRef.current !== null) {
      clearTimeout(locationTimeoutRef.current);
      locationTimeoutRef.current = null;
    }
    if (watchSub.current) {
      watchSub.current.remove();
      watchSub.current = null;
    }
    // Avoid flashing the loading spinner / hiding badges when we already have a fix.
    if (!locationRef.current) {
      setLoading(true);
    }
    setLocationError(false);
    setLocationPermDenied(false);
    try {
      const { status, canAskAgain } = await requestForegroundPermissionsAsync();
      if (!mountedRef.current || requestId !== watchRequestIdRef.current) return;
      if (status !== 'granted') {
        setLocationPermDenied(!canAskAgain);
        setLocationError(true);
        setLoading(false);
        return;
      }
      let lastKnown = await getLastKnownPositionAsync({ maxAge: 600_000 });
      if (!lastKnown) lastKnown = await getLastKnownPositionAsync({});
      if (!mountedRef.current || requestId !== watchRequestIdRef.current) return;
      let firstFixReceived = false;
      if (lastKnown) {
        firstFixReceived = true;
        locationRef.current = lastKnown;
        setLocation(lastKnown);
        setLoading(false);
        const nextRegion = {
          latitude: lastKnown.coords.latitude,
          longitude: lastKnown.coords.longitude,
          latitudeDelta: 0.15,
          longitudeDelta: 0.15,
        };
        mapRegionRef.current = nextRegion;
        if (mapRef.current) {
          mapRef.current.animateToRegion(nextRegion, 400);
        }
        fetchNearbySpecies(lastKnown.coords.latitude, lastKnown.coords.longitude);
      }
      if (!firstFixReceived) {
        locationTimeoutRef.current = setTimeout(() => {
          locationTimeoutRef.current = null;
          if (!mountedRef.current || requestId !== watchRequestIdRef.current) return;
          setLocationError(true);
          setLoading(false);
        }, 18_000);
      }
      const accuracy = Accuracy.High;
      const subscription = await watchPositionAsync(
        { accuracy, timeInterval: 5000, distanceInterval: 5 },
        (loc) => {
          if (!mountedRef.current || requestId !== watchRequestIdRef.current) return;
          const prev = locationRef.current;
          const movedSignificantly =
            !prev ||
            Math.abs(prev.coords.latitude - loc.coords.latitude) > 0.00005 ||
            Math.abs(prev.coords.longitude - loc.coords.longitude) > 0.00005;
          if (movedSignificantly) {
            locationRef.current = loc;
            setLocation(loc);
          }
          if (!firstFixReceived) {
            firstFixReceived = true;
            if (locationTimeoutRef.current !== null) {
              clearTimeout(locationTimeoutRef.current);
              locationTimeoutRef.current = null;
            }
            setLoading(false);
            const nextRegion = {
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude,
              latitudeDelta: 0.08,
              longitudeDelta: 0.08,
            };
            mapRegionRef.current = nextRegion;
            if (mapRef.current) {
              mapRef.current.animateToRegion(nextRegion, 600);
            }
            fetchNearbySpecies(loc.coords.latitude, loc.coords.longitude);
          }
        }
      );
      if (!mountedRef.current || requestId !== watchRequestIdRef.current) {
        subscription.remove();
        return;
      }
      watchSub.current = subscription;
    } catch (err) {
      console.error('[Map] Location error:', err);
      if (locationTimeoutRef.current !== null) {
        clearTimeout(locationTimeoutRef.current);
        locationTimeoutRef.current = null;
      }
      if (!mountedRef.current || requestId !== watchRequestIdRef.current) return;
      setLocationError(true);
      setLoading(false);
    }
  }, [fetchNearbySpecies]);

  const centerOnLocation = useCallback((loc?: any) => {
    const target = loc ?? locationRef.current;
    if (target && mapRef.current) {
      const nextRegion = {
        latitude: target.coords.latitude,
        longitude: target.coords.longitude,
        latitudeDelta: 0.08,
        longitudeDelta: 0.08,
      };
      mapRegionRef.current = nextRegion;
      mapRef.current.animateToRegion(nextRegion, 600);
    }
  }, []);

  const fetchCatches = useCallback(async () => {
    if (!auth?.user?.id) {
      setCatches([]);
      return;
    }
    try {
      const response = await authFetch(`${BASE}/api/catches?userId=${auth.user.id}`);
      if (!response.ok) return;
      const data = await response.json();
      setCatches((data as any[]).filter((c) => c.latitude && c.longitude));
    } catch (err) {
      console.error('[Map] fetchCatches error:', err);
    }
  }, [auth?.user?.id]);

  useEffect(() => {
    mountedRef.current = true;
    startWatching();
    return () => {
      mountedRef.current = false;
      watchRequestIdRef.current += 1;
      if (watchSub.current) {
        watchSub.current.remove();
        watchSub.current = null;
      }
      if (locationTimeoutRef.current !== null) {
        clearTimeout(locationTimeoutRef.current);
        locationTimeoutRef.current = null;
      }
    };
  }, [startWatching]);

  useEffect(() => {
    fetchCatches();
  }, [fetchCatches]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (appStateRef.current.match(/inactive|background/) && nextState === 'active') {
        speciesFetchedFor.current = null;
        startWatching();
        fetchCatches();
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, [startWatching, fetchCatches]);

  const displayedSpecies = nearbySpecies.filter((s) => s.waterType === activeTab);

  const renderMap = () => {
    if (Platform.OS === 'web' || !MapView) {
      return (
        <View
          style={{
            height: 260,
            backgroundColor: isDark ? 'rgba(8,20,45,0.8)' : 'rgba(13,148,136,0.06)',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 16,
            borderWidth: 1,
            borderColor: cardBorder,
          }}
        >
          <MapPin size={40} color={tealLight} />
          <Text style={{ color: colors.text, marginTop: 10, fontSize: 14, fontWeight: '600' }}>
            Map available on device
          </Text>
          <Text style={{ color: colors.textMuted, marginTop: 4, fontSize: 12 }}>
            {catches.length} logged catches
          </Text>
        </View>
      );
    }
    return (
      <View
        testID="standard-map-smoke-target"
        accessibilityLabel="Standard map"
        accessible
        style={{
          height: 260,
          borderRadius: 16,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: cardBorder,
        }}
      >
        <MapView
          key={mapRenderKey}
          ref={mapRef}
          style={{ flex: 1 }}
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          initialRegion={mapRegionRef.current}
          onRegionChangeComplete={(region: typeof initialRegion) => {
            mapRegionRef.current = region;
          }}
          mapType={mapStyle}
          onMapReady={handleMapReady}
          onMapLoaded={handleMapLoaded}
          showsUserLocation
          showsMyLocationButton={false}
          showsCompass
          loadingEnabled={Platform.OS === 'android'}
          loadingIndicatorColor={tealLight}
          loadingBackgroundColor={isDark ? 'rgba(8,20,45,0.9)' : '#EBF4F8'}
          moveOnMarkerPress={false}
        >
          {catches.map((item: any) =>
            Marker ? (
              <Marker
                key={item.id}
                coordinate={{ latitude: item.latitude, longitude: item.longitude }}
                title={item.species}
                description={item.estimated_length_in + '" · ' + item.estimated_weight_lb + ' lbs'}
              >
                <View
                  style={{
                    backgroundColor: item.water_type === 'Saltwater' ? saltColor : freshColor,
                    borderRadius: 999,
                    padding: 6,
                    borderWidth: 2,
                    borderColor: '#FFFFFF',
                  }}
                >
                  <Fish size={14} color="#FFFFFF" />
                </View>
              </Marker>
            ) : null
          )}
        </MapView>

        {mapTilesUnloaded && (
          <View
            accessibilityRole="alert"
            testID="map-tiles-network-hint"
            style={{
              position: 'absolute',
              top: 10,
              left: 10,
              right: 10,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              paddingVertical: 10,
              paddingLeft: 12,
              paddingRight: 8,
              borderRadius: 12,
              backgroundColor: isDark ? 'rgba(8,20,45,0.96)' : 'rgba(255,255,255,0.97)',
              borderWidth: 1,
              borderColor: cardBorder,
            }}
          >
            <Text
              style={{
                flex: 1,
                color: colors.text,
                fontSize: 12,
                lineHeight: 17,
              }}
            >
              Map tiles aren’t loading. Check your connection and try again.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Retry loading map tiles"
              testID="retry-map-tiles"
              onPress={retryMapTiles}
              style={{
                minHeight: 36,
                justifyContent: 'center',
                paddingHorizontal: 12,
                borderRadius: 9,
                backgroundColor: colors.teal,
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {location && (
          <TouchableOpacity
            onPress={() => centerOnLocation()}
            style={{
              position: 'absolute',
              bottom: 10,
              left: 10,
              backgroundColor: isDark ? 'rgba(8,20,45,0.9)' : 'rgba(255,255,255,0.95)',
              borderRadius: 10,
              padding: 10,
              borderWidth: 1,
              borderColor: cardBorder,
            }}
          >
            <Crosshair size={18} color={tealLight} />
          </TouchableOpacity>
        )}

        <View
          style={{
            position: 'absolute',
            bottom: 10,
            right: 10,
            backgroundColor: isDark ? 'rgba(8,20,45,0.9)' : 'rgba(255,255,255,0.95)',
            borderRadius: 10,
            padding: 8,
            gap: 4,
            borderWidth: 1,
            borderColor: cardBorder,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View
              style={{
                width: 9,
                height: 9,
                borderRadius: 5,
                backgroundColor: freshColor,
                marginRight: 5,
              }}
            />
            <Text style={{ fontSize: 10, color: colors.text, fontWeight: '500' }}>Freshwater</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View
              style={{
                width: 9,
                height: 9,
                borderRadius: 5,
                backgroundColor: saltColor,
                marginRight: 5,
              }}
            />
            <Text style={{ fontSize: 10, color: colors.text, fontWeight: '500' }}>Saltwater</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Background — dark: underwater image, light: coral with rays */}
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
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(4,11,28,0.52)' }]}
            pointerEvents="none"
          />
        </>
      ) : (
        <CoralBackground>{null}</CoralBackground>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      >
        {/* Header */}
        <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 24 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: 14,
            }}
          >
            <LogoBadge size={80} />
            <TouchableOpacity
              onPress={() => {
                speciesFetchedFor.current = null;
                startWatching();
                fetchCatches();
              }}
              style={{
                backgroundColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(13,148,136,0.1)',
                borderRadius: 999,
                padding: 10,
                borderWidth: 1,
                borderColor: cardBorder,
              }}
            >
              <RefreshCw size={16} color={colors.text} />
            </TouchableOpacity>
          </View>

          <Text
            style={{
              color: colors.text,
              fontSize: 26,
              fontWeight: '800',
              textShadowColor: isDark ? 'rgba(0,0,0,0.5)' : 'transparent',
              textShadowOffset: { width: 0, height: 1 },
              textShadowRadius: 4,
            }}
          >
            Fishing Map
          </Text>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginTop: 12,
              backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(13,148,136,0.08)',
              borderRadius: 999,
              paddingHorizontal: 12,
              paddingVertical: 6,
              alignSelf: 'flex-start',
              borderWidth: 1,
              borderColor: cardBorder,
            }}
          >
            <Navigation size={13} color={locationError ? '#F87171' : '#34D399'} />
            {loading ? (
              <ActivityIndicator size="small" color={tealLight} style={{ marginLeft: 8 }} />
            ) : (
              <Text
                style={{
                  color: isDark ? 'rgba(165,243,252,0.85)' : colors.teal,
                  fontSize: 12,
                  marginLeft: 6,
                }}
              >
                {locationError
                  ? locationPermDenied
                    ? 'Location access blocked'
                    : 'Location unavailable'
                  : location?.coords?.latitude?.toFixed(4) +
                    ', ' +
                    location?.coords?.longitude?.toFixed(4)}
              </Text>
            )}
          </View>

          {locationError && locationPermDenied && (
            <TouchableOpacity
              onPress={async () => {
                try {
                  await Linking.openSettings();
                } catch {
                  /* ignore */
                }
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                marginTop: 8,
                alignSelf: 'flex-start',
                paddingHorizontal: 12,
                paddingVertical: 7,
                backgroundColor: 'rgba(248,113,113,0.15)',
                borderRadius: 999,
                borderWidth: 1,
                borderColor: 'rgba(248,113,113,0.4)',
              }}
            >
              <Text style={{ color: '#F87171', fontSize: 12, fontWeight: '700' }}>
                ⚙️ Open Settings to enable Location
              </Text>
            </TouchableOpacity>
          )}

          {!loading && !locationError && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginTop: 10,
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <View
                style={{
                  backgroundColor:
                    waterType === 'Saltwater' ? 'rgba(37,99,235,0.5)' : 'rgba(5,150,105,0.5)',
                  borderRadius: 999,
                  paddingHorizontal: 12,
                  paddingVertical: 4,
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: cardBorder,
                }}
              >
                {waterType === 'Saltwater' ? (
                  <Waves size={12} color="#FFF" />
                ) : (
                  <Droplets size={12} color="#FFF" />
                )}
                <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '700', marginLeft: 5 }}>
                  {waterType} Region Detected
                </Text>
              </View>
              <View
                style={{
                  backgroundColor: 'rgba(139,92,246,0.3)',
                  borderRadius: 999,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: 'rgba(139,92,246,0.4)',
                }}
              >
                <Sparkles size={11} color="#C4B5FD" />
                <Text style={{ color: '#C4B5FD', fontSize: 11, fontWeight: '700', marginLeft: 4 }}>
                  AI + GPS Species
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Map section */}
        <View style={{ marginHorizontal: 16, marginTop: 4 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 10,
              alignSelf: 'flex-start',
              paddingHorizontal: isDark ? 0 : 10,
              paddingVertical: isDark ? 0 : 6,
              borderRadius: 12,
              backgroundColor: isDark ? 'transparent' : 'rgba(247,253,251,0.94)',
              borderWidth: isDark ? 0 : 1,
              borderColor: isDark ? 'transparent' : '#FFFFFF',
            }}
          >
            <MapPin size={16} color={tealLight} />
            <Text
              style={{
                fontSize: 15,
                fontWeight: '700',
                color: colors.text,
                marginLeft: 6,
                flex: 1,
              }}
            >
              Your Fishing Spots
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
                  source={{
                    uri: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`,
                  }}
                  style={{ width: 13, height: 13 }}
                  contentFit="contain"
                />
                <Text
                  style={{ color: '#FCD34D', fontSize: 10, fontWeight: '900', letterSpacing: 0.3 }}
                >
                  Reel-Smart Pro
                </Text>
              </View>
            )}
            {isSubscribed && catches.length > 0 && (
              <View
                style={{
                  marginLeft: 8,
                  backgroundColor: isDark ? 'rgba(45,212,191,0.2)' : 'rgba(13,148,136,0.1)',
                  borderRadius: 999,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderWidth: 1,
                  borderColor: cardBorder,
                }}
              >
                <Text style={{ fontSize: 11, color: tealLight, fontWeight: '600' }}>
                  {catches.length} logged
                </Text>
              </View>
            )}
          </View>

          {!isSubscribed ? (
            <View
              style={{
                backgroundColor: isDark ? 'rgba(8,20,45,0.85)' : 'rgba(255,255,255,0.97)',
                borderRadius: 16,
                padding: 28,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: 'rgba(245,158,11,0.45)',
                shadowColor: '#F59E0B',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.45,
                shadowRadius: 14,
                elevation: 10,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: 'rgba(245,158,11,0.18)',
                  borderRadius: 999,
                  paddingHorizontal: 14,
                  paddingVertical: 6,
                  borderWidth: 1.5,
                  borderColor: 'rgba(245,158,11,0.65)',
                  marginBottom: 14,
                }}
              >
                <Image
                  source={{
                    uri: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`,
                  }}
                  style={{ width: 16, height: 16 }}
                  contentFit="contain"
                />
                <Text
                  style={{ color: '#F59E0B', fontSize: 13, fontWeight: '900', letterSpacing: 0.4 }}
                >
                  Reel-Smart Pro
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 17,
                  fontWeight: '800',
                  color: colors.text,
                  marginBottom: 6,
                  textAlign: 'center',
                }}
              >
                Fishing Map
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: colors.textMuted,
                  textAlign: 'center',
                  lineHeight: 18,
                  marginBottom: 20,
                }}
              >
                Upgrade to Reel-Smart Pro to see your catch locations pinned on the map.
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/paywall' as any)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: 'rgba(245,158,11,0.18)',
                  borderRadius: 999,
                  paddingHorizontal: 24,
                  paddingVertical: 12,
                  borderWidth: 1,
                  borderColor: 'rgba(245,158,11,0.5)',
                  shadowColor: '#F59E0B',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.35,
                  shadowRadius: 10,
                  elevation: 6,
                }}
              >
                <Image
                  source={{
                    uri: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`,
                  }}
                  style={{ width: 16, height: 16 }}
                  contentFit="contain"
                />
                <Text style={{ color: '#F59E0B', fontWeight: '800', fontSize: 14 }}>
                  Unlock Fishing Map
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View
              style={{
                borderRadius: 16,
                borderWidth: 1.5,
                borderColor: 'rgba(245,158,11,0.4)',
                shadowColor: '#F59E0B',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.4,
                shadowRadius: 18,
                elevation: 12,
              }}
            >
              {renderMap()}
            </View>
          )}
        </View>

        {/* Species tabs */}
        <View style={{ marginHorizontal: 16, marginTop: 24 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 14,
              alignSelf: 'flex-start',
              paddingHorizontal: isDark ? 0 : 10,
              paddingVertical: isDark ? 0 : 6,
              borderRadius: 12,
              backgroundColor: isDark ? 'transparent' : 'rgba(247,253,251,0.94)',
              borderWidth: isDark ? 0 : 1,
              borderColor: isDark ? 'transparent' : '#FFFFFF',
            }}
          >
            <Fish size={16} color={tealLight} />
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text, marginLeft: 6 }}>
              Fish Species Nearby
            </Text>
            {nearbySpecies.length > 0 && (
              <View
                style={{
                  marginLeft: 8,
                  backgroundColor: 'rgba(139,92,246,0.25)',
                  borderRadius: 999,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderWidth: 1,
                  borderColor: 'rgba(139,92,246,0.4)',
                }}
              >
                <Text style={{ fontSize: 10, color: '#C4B5FD', fontWeight: '700' }}>
                  GPS-powered
                </Text>
              </View>
            )}
          </View>

          <View
            style={{
              flexDirection: 'row',
              backgroundColor: isDark ? 'rgba(8,20,45,0.5)' : 'rgba(255,255,255,0.94)',
              borderRadius: 10,
              padding: 4,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: cardBorder,
            }}
          >
            {(['Freshwater', 'Saltwater'] as Tab[]).map((tabItem) => (
              <TouchableOpacity
                key={tabItem}
                onPress={() => setActiveTab(tabItem)}
                style={{
                  flex: 1,
                  paddingVertical: 9,
                  borderRadius: 8,
                  backgroundColor:
                    activeTab === tabItem
                      ? isDark
                        ? 'rgba(45,212,191,0.22)'
                        : '#D7EFEB'
                      : 'transparent',
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: 6,
                  borderWidth: activeTab === tabItem ? 1 : 0,
                  borderColor: cardBorder,
                }}
              >
                {tabItem === 'Freshwater' ? (
                  <Droplets
                    size={14}
                    color={activeTab === tabItem ? freshColor : colors.textMuted}
                  />
                ) : (
                  <Waves size={14} color={activeTab === tabItem ? saltColor : colors.textMuted} />
                )}
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '700',
                    color:
                      activeTab === tabItem
                        ? tabItem === 'Freshwater'
                          ? freshColor
                          : saltColor
                        : colors.textMuted,
                  }}
                >
                  {tabItem}
                </Text>
                {waterType === tabItem && !locationError && (
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: tabItem === 'Freshwater' ? freshColor : saltColor,
                    }}
                  />
                )}
              </TouchableOpacity>
            ))}
          </View>

          {speciesLoading ? (
            <Text
              style={{
                fontSize: 12,
                color: isDark ? 'rgba(165,243,252,0.6)' : colors.teal,
                marginBottom: 12,
              }}
            >
              🌐 Loading species for your region…
            </Text>
          ) : speciesError ? (
            <Text style={{ fontSize: 12, color: '#F87171', marginBottom: 12 }}>
              ⚠️ Could not load regional species. Tap refresh to retry.
            </Text>
          ) : nearbySpecies.length > 0 ? (
            <Text style={{ fontSize: 12, color: colors.textMuted, marginBottom: 12 }}>
              {speciesUsingFallback
                ? `Regional results are temporarily unavailable · showing common ${activeTab.toLowerCase()} species`
                : waterType === activeTab
                  ? '📍 Native & recreational species in your exact region'
                  : '🗺️ Species from the other water type near you'}
            </Text>
          ) : null}
        </View>

        {/* Horizontal carousel */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 4 }}
        >
          {speciesLoading
            ? [1, 2, 3, 4].map((i) => <SkeletonCard key={i} isDark={isDark} />)
            : displayedSpecies.map((s) => (
                <SpeciesCard
                  key={s.id}
                  species={s}
                  onPress={() => openSheet(s)}
                  isDark={isDark}
                  colors={colors}
                />
              ))}
        </ScrollView>

        {/* Full list */}
        <View style={{ marginHorizontal: 16, marginTop: 24 }}>
          <View
            style={{
              alignSelf: 'flex-start',
              marginBottom: 12,
              paddingHorizontal: isDark ? 0 : 10,
              paddingVertical: isDark ? 0 : 6,
              borderRadius: 12,
              backgroundColor: isDark ? 'transparent' : 'rgba(247,253,251,0.94)',
              borderWidth: isDark ? 0 : 1,
              borderColor: isDark ? 'transparent' : '#FFFFFF',
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>
              🌊 {speciesUsingFallback
                ? `Common ${activeTab} Species Guide`
                : `All ${activeTab} Species Near You`}
            </Text>
          </View>

          {speciesLoading
            ? [1, 2, 3].map((i) => (
                <View
                  key={i}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: isDark ? 'rgba(8,20,45,0.68)' : 'rgba(255,255,255,0.95)',
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: cardBorder,
                    padding: 14,
                    marginBottom: 10,
                  }}
                >
                  <View
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 10,
                      backgroundColor: isDark ? 'rgba(45,212,191,0.07)' : 'rgba(13,148,136,0.06)',
                      marginRight: 14,
                    }}
                  />
                  <View style={{ flex: 1 }}>
                    <View
                      style={{
                        height: 14,
                        borderRadius: 6,
                        backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)',
                        marginBottom: 6,
                        width: '70%',
                      }}
                    />
                    <View
                      style={{
                        height: 10,
                        borderRadius: 5,
                        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)',
                        width: '50%',
                      }}
                    />
                  </View>
                </View>
              ))
            : displayedSpecies.map((s) => {
                const isSalt = s.waterType === 'Saltwater';
                return (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => openSheet(s)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: isDark ? 'rgba(8,20,45,0.68)' : 'rgba(255,255,255,0.95)',
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: cardBorder,
                      padding: 14,
                      marginBottom: 10,
                      shadowColor: isDark ? '#000' : 'rgba(13,148,136,0.08)',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 1,
                      shadowRadius: 5,
                      elevation: 2,
                    }}
                  >
                    <View
                      style={{
                        height: 56,
                        width: 56,
                        borderRadius: 10,
                        overflow: 'hidden',
                        marginRight: 14,
                        borderWidth: 1,
                        borderColor: cardBorder,
                      }}
                    >
                      <Image
                        source={{ uri: s.imageUrl }}
                        style={{ width: '100%', height: '100%' }}
                        contentFit="cover"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={{ fontSize: 15, fontWeight: '700', color: colors.cardText }}>
                          {s.name}
                        </Text>
                        {s.isTournamentSpecies && <Trophy size={12} color="#F59E0B" />}
                      </View>
                      <Text
                        style={{
                          fontSize: 11,
                          color: colors.cardTextMuted,
                          fontStyle: 'italic',
                          marginTop: 1,
                        }}
                      >
                        {s.scientificName}
                      </Text>
                      <View
                        style={{ flexDirection: 'row', gap: 8, marginTop: 5, flexWrap: 'wrap' }}
                      >
                        <View
                          style={{
                            backgroundColor: isSalt ? 'rgba(37,99,235,0.3)' : 'rgba(5,150,105,0.3)',
                            borderRadius: 999,
                            paddingHorizontal: 7,
                            paddingVertical: 2,
                            borderWidth: 1,
                            borderColor: isSalt ? 'rgba(59,130,246,0.4)' : 'rgba(52,211,153,0.4)',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 9,
                              fontWeight: '700',
                              color: isSalt ? saltColor : freshColor,
                            }}
                          >
                            {s.conservationStatus.toUpperCase()}
                          </Text>
                        </View>
                        <Text style={{ fontSize: 10, color: colors.cardTextMuted, marginTop: 2 }}>
                          Best: {s.bestSeason.join(', ')}
                        </Text>
                      </View>
                    </View>
                    <ChevronRight size={18} color={colors.cardTextMuted} />
                  </TouchableOpacity>
                );
              })}
        </View>
      </ScrollView>

      <SpeciesDetailSheet
        species={selectedSpecies}
        visible={sheetVisible}
        onClose={closeSheet}
        onLogCatch={handleLogCatch}
        isDark={isDark}
        colors={colors}
      />
    </View>
  );
}
