import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Linking,
  Share,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  AlertCircle,
  Fish,
  Waves,
  Droplets,
  ChevronDown,
  ChevronUp,
  MapPin,
  Navigation,
  Share2,
} from 'lucide-react-native';
import { reverseGeocodeAsync } from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocation } from '@/utils/useLocation';
import { useInAppPurchase } from '@/utils/iap';
import BottomNavBar from '@/components/BottomNavBar';
import CoralBackground from '@/components/CoralBackground';
import { useTheme } from '@/utils/useTheme';
import RisingBubbles from '@/components/RisingBubbles';
import LogoBadge from '@/components/LogoBadge';
import {
  buildRegulationsShareMessage,
  formatRegulationsRetrievedAt,
  isRegulationsRetrievalOutdated,
  REGULATIONS_FRESHNESS_WINDOW_DAYS,
} from '@/utils/regulations';

const UNDERWATER_BG = require('../../assets/images/underwater-reef.jpg');
const PRO_BADGE_URL = `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;
const tealLight = '#2DD4BF';
const cardBorder = 'rgba(45, 212, 191, 0.28)';
const OUTSIDE_US = 'OUTSIDE_US';
const DESTINATION_KEY = 'regulations.destination';
const NOAA_URL = 'https://www.fisheries.noaa.gov/topic/resources-fishing#recreational-fishing';

// Map full state names → 2-letter codes
const STATE_NAME_TO_CODE: Record<string, string> = {
  Alabama: 'AL',
  Alaska: 'AK',
  Arizona: 'AZ',
  Arkansas: 'AR',
  California: 'CA',
  Colorado: 'CO',
  Connecticut: 'CT',
  Delaware: 'DE',
  Florida: 'FL',
  Georgia: 'GA',
  Hawaii: 'HI',
  Idaho: 'ID',
  Illinois: 'IL',
  Indiana: 'IN',
  Iowa: 'IA',
  Kansas: 'KS',
  Kentucky: 'KY',
  Louisiana: 'LA',
  Maine: 'ME',
  Maryland: 'MD',
  Massachusetts: 'MA',
  Michigan: 'MI',
  Minnesota: 'MN',
  Mississippi: 'MS',
  Missouri: 'MO',
  Montana: 'MT',
  Nebraska: 'NE',
  Nevada: 'NV',
  'New Hampshire': 'NH',
  'New Jersey': 'NJ',
  'New Mexico': 'NM',
  'New York': 'NY',
  'North Carolina': 'NC',
  'North Dakota': 'ND',
  Ohio: 'OH',
  Oklahoma: 'OK',
  Oregon: 'OR',
  Pennsylvania: 'PA',
  'Rhode Island': 'RI',
  'South Carolina': 'SC',
  'South Dakota': 'SD',
  Tennessee: 'TN',
  Texas: 'TX',
  Utah: 'UT',
  Vermont: 'VT',
  Virginia: 'VA',
  Washington: 'WA',
  'West Virginia': 'WV',
  Wisconsin: 'WI',
  Wyoming: 'WY',
};

const US_STATES = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' },
  { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' },
];

const ALL_STATES = [
  'AL',
  'AK',
  'AZ',
  'AR',
  'CA',
  'CO',
  'CT',
  'DE',
  'FL',
  'GA',
  'HI',
  'ID',
  'IL',
  'IN',
  'IA',
  'KS',
  'KY',
  'LA',
  'ME',
  'MD',
  'MA',
  'MI',
  'MN',
  'MS',
  'MO',
  'MT',
  'NE',
  'NV',
  'NH',
  'NJ',
  'NM',
  'NY',
  'NC',
  'ND',
  'OH',
  'OK',
  'OR',
  'PA',
  'RI',
  'SC',
  'SD',
  'TN',
  'TX',
  'UT',
  'VT',
  'VA',
  'WA',
  'WV',
  'WI',
  'WY',
];

function RegRow({ species, minSize, bagLimit, notes }: any) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  return (
    <TouchableOpacity
      onPress={() => setExpanded(!expanded)}
      style={{
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderColor: colors.cardBorder,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: colors.cardText }}>{species}</Text>
          <Text style={{ fontSize: 12, color: colors.cardTextMuted, marginTop: 2 }}>
            Min: {minSize} · Bag: {bagLimit}
          </Text>
        </View>
        {expanded ? (
          <ChevronUp size={16} color={tealLight} />
        ) : (
          <ChevronDown size={16} color="rgba(255,255,255,0.4)" />
        )}
      </View>
      {expanded && notes && (
        <View
          style={{
            backgroundColor: 'rgba(252,211,77,0.15)',
            borderRadius: 8,
            padding: 10,
            marginTop: 8,
            borderWidth: 1,
            borderColor: 'rgba(252,211,77,0.3)',
          }}
        >
          <Text style={{ fontSize: 12, color: '#FCD34D', lineHeight: 18 }}>⚠️ {notes}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function RegulationsScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isSubscribed } = useInAppPurchase();
  // No default state: nothing loads until GPS detection or the user picks one.
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const userPickedState = useRef(false);
  const [detectedPlace, setDetectedPlace] = useState('');
  const [officialSaltwaterUrl, setOfficialSaltwaterUrl] = useState<string | null>(null);
  const latestRequest = useRef(0);
  const [detectedState, setDetectedState] = useState<string | null>(null);
  const [locationLoading, setLocationLoading] = useState(true);
  const [locationError, setLocationError] = useState(false);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [officialSourceUrl, setOfficialSourceUrl] = useState<string | null>(null);
  const [officialAgency, setOfficialAgency] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [tab, setTab] = useState<'freshwater' | 'saltwater'>('freshwater');

  // Auto-detect state from GPS on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // A destination the angler chose earlier is kept until they change it.
      const saved = await AsyncStorage.getItem(DESTINATION_KEY).catch(() => null);
      if (cancelled) return;
      if (saved && (saved === OUTSIDE_US || ALL_STATES.includes(saved)) && !userPickedState.current) {
        userPickedState.current = true;
        setSelectedState(saved);
      }
      try {
        // Use shared getLocation() which has proper Android fallback chain:
        // last known (5 min) → last known (any) → fresh GPS (8-10 s timeout)
        const { location, permDenied } = await getLocation();
        if (cancelled) return;

        if (permDenied || !location) {
          setLocationError(true);
          setLocationLoading(false);
          return;
        }

        const results = await reverseGeocodeAsync({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });
        if (cancelled) return;
        // Country decides first: a region name alone can look like a U.S. state.
        const country = results[0]?.isoCountryCode?.toUpperCase();
        const region = results[0]?.region ?? '';
        let code: string | null = null;
        if (country === 'US') {
          const abbreviation = region.toUpperCase();
          code =
            STATE_NAME_TO_CODE[region] ??
            (ALL_STATES.includes(abbreviation) ? abbreviation : null);
          if (region === 'District of Columbia' || abbreviation === 'DC') {
            code = OUTSIDE_US;
            setDetectedPlace('District of Columbia');
          }
        } else if (country) {
          code = OUTSIDE_US;
          setDetectedPlace(results[0]?.country ?? country);
        }
        if (code) {
          setDetectedState(code);
          // A manual choice made while GPS was still resolving wins.
          if (!userPickedState.current) setSelectedState(code);
        } else {
          setLocationError(true);
        }
      } catch (e) {
        console.error('[Regulations] Location error:', e);
        if (!cancelled) setLocationError(true);
      } finally {
        if (!cancelled) setLocationLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async (state: string) => {
    // Responses can arrive out of order; only the newest request may update the screen.
    const requestId = ++latestRequest.current;
    setLoading(true);
    setLoadError('');
    setOfficialSourceUrl(null);
    setOfficialAgency(null);
    setOfficialSaltwaterUrl(null);
    try {
      const res = await fetch(
        `${process.env.EXPO_PUBLIC_APP_URL}/api/regulations?country=US&state=${state}`
      );
      const payload = await res.json().catch(() => null);
      if (requestId !== latestRequest.current) return;
      if (!res.ok) {
        setData(null);
        setOfficialSourceUrl(
          typeof payload?.officialSourceUrl === 'string' && payload.officialSourceUrl.startsWith('https://')
            ? payload.officialSourceUrl
            : null
        );
        setOfficialAgency(typeof payload?.officialAgency === 'string' ? payload.officialAgency : null);
        setOfficialSaltwaterUrl(
          typeof payload?.officialSaltwaterUrl === 'string' &&
            payload.officialSaltwaterUrl.startsWith('https://')
            ? payload.officialSaltwaterUrl
            : null
        );
        setLoadError(
          [payload?.error, payload?.detail].filter(Boolean).join(' ') ||
            `Regulations are unavailable (HTTP ${res.status}).`
        );
      } else {
        setData(payload);
      }
    } catch (e) {
      console.error(e);
      if (requestId !== latestRequest.current) return;
      setData(null);
      setOfficialSourceUrl(null);
      setOfficialAgency(null);
      setLoadError('Could not load regulations. Check your connection and try again.');
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedState === OUTSIDE_US) {
      // Drop any state request still in flight and everything it showed.
      latestRequest.current++;
      setLoading(false);
      setData(null);
      setLoadError('');
    } else if (selectedState) {
      load(selectedState);
    }
  }, [selectedState, load]);

  const chooseDestination = (destination: string) => {
    userPickedState.current = true;
    setSelectedState(destination);
    setShowPicker(false);
    AsyncStorage.setItem(DESTINATION_KEY, destination).catch(() => {});
  };

  const followMyLocation = () => {
    userPickedState.current = false;
    setSelectedState(detectedState);
    setShowPicker(false);
    AsyncStorage.removeItem(DESTINATION_KEY).catch(() => {});
  };

  const stateName = (code: string | null) =>
    code === OUTSIDE_US ? 'Outside the U.S.' : US_STATES.find((s) => s.code === code)?.name;
  const detectedStateName =
    detectedState === OUTSIDE_US ? detectedPlace : stateName(detectedState);
  const retrievalLabel = formatRegulationsRetrievedAt(data?.retrievedAt);
  const retrievalIsOutdated = isRegulationsRetrievalOutdated(data?.retrievedAt);
  const sourceLinks = Array.from(
    new Map(
      [
        ...(Array.isArray(data?.sources) ? data.sources : []),
        ...(Array.isArray(data?.freshwater) ? data.freshwater : []),
        ...(Array.isArray(data?.saltwater) ? data.saltwater : []),
        { title: `${data?.agency ?? 'Official agency'} regulations`, url: data?.website },
      ]
        .filter(
          (source: any) => typeof source?.url === 'string' && source.url.startsWith('https://')
        )
        .map((source: any) => [
          source.url,
          { title: source.title ?? `${source.species} regulations`, url: source.url },
        ])
    ).values()
  );
  const handleShareRegulations = async () => {
    try {
      await Share.share({
        title: `Fishing regulations — ${data.state}`,
        message: buildRegulationsShareMessage(data, retrievalLabel, sourceLinks),
      });
    } catch (error) {
      console.error('[Regulations] Share error:', error);
      Alert.alert('Unable to share regulations', 'Please try again.');
    }
  };

  // ── Pro gate — replaces body content when not subscribed ──
  const ProGate = () => (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        paddingBottom: insets.bottom + 40,
      }}
    >
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: 24,
          padding: 32,
          alignItems: 'center',
          borderWidth: 1.5,
          borderColor: 'rgba(245,158,11,0.55)',
          width: '100%',
          shadowColor: '#F59E0B',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.45,
          shadowRadius: 24,
          elevation: 10,
        }}
      >
        {/* "Reel-Smart Pro" gold pill capsule */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 7,
            backgroundColor: 'rgba(245,158,11,0.18)',
            borderRadius: 999,
            paddingHorizontal: 16,
            paddingVertical: 7,
            borderWidth: 1.5,
            borderColor: 'rgba(245,158,11,0.7)',
            marginBottom: 16,
            shadowColor: '#F59E0B',
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.4,
            shadowRadius: 10,
            elevation: 6,
          }}
        >
          <Image
            source={{ uri: PRO_BADGE_URL }}
            style={{ width: 14, height: 14 }}
            contentFit="contain"
          />
          <Text
            style={{
              fontSize: 15,
              fontWeight: '900',
              color: '#F59E0B',
              letterSpacing: 0.5,
              textShadowColor: 'rgba(245,158,11,0.55)',
              textShadowOffset: { width: 0, height: 0 },
              textShadowRadius: 8,
            }}
          >
            Reel-Smart Pro
          </Text>
        </View>
        <Text
          style={{
            fontSize: 20,
            fontWeight: '900',
            color: colors.cardText,
            textAlign: 'center',
            marginBottom: 10,
          }}
        >
          Fishing Regulations
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: 'rgba(165,243,252,0.65)',
            textAlign: 'center',
            lineHeight: 22,
            marginBottom: 28,
          }}
        >
          Upgrade to Reel-Smart Pro for quick links to official U.S. state fishing regulations.
        </Text>
        <TouchableOpacity
          onPress={() => router.push('/paywall' as any)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: 'rgba(245,158,11,0.18)',
            borderRadius: 999,
            paddingHorizontal: 32,
            paddingVertical: 16,
            shadowColor: '#F59E0B',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.4,
            shadowRadius: 14,
            elevation: 8,
            borderWidth: 1.5,
            borderColor: 'rgba(245,158,11,0.65)',
          }}
        >
          <Image
            source={{ uri: PRO_BADGE_URL }}
            style={{ width: 17, height: 17 }}
            contentFit="contain"
          />
          <Text style={{ color: '#F59E0B', fontWeight: '900', fontSize: 16 }}>
            Unlock Reel-Smart Pro
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={[styles.bg, { backgroundColor: colors.bg }]}>
      {isDark ? (
        <>
          <Image source={UNDERWATER_BG} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" pointerEvents="none" />
          <View style={[StyleSheet.absoluteFill, styles.overlay]} pointerEvents="none" />
          <RisingBubbles />
        </>
      ) : <CoralBackground />}

      {/* Header — always visible */}
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
          <LogoBadge size={70} />
        </View>
        <Text style={[styles.pageTitle, { color: colors.text, textShadowColor: 'transparent' }]}>Fishing Regulations</Text>
        <Text style={{ color: colors.textSub, fontSize: 13, marginTop: 3 }}>
          U.S. state regulations from official agencies
        </Text>

        {/* Reel-Smart Pro pill — shown when subscribed */}
        {isSubscribed && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: 'rgba(245,158,11,0.15)',
              borderRadius: 999,
              paddingHorizontal: 12,
              paddingVertical: 5,
              borderWidth: 1.5,
              borderColor: 'rgba(245,158,11,0.65)',
              marginTop: 10,
              alignSelf: 'flex-start',
              shadowColor: '#F59E0B',
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.55,
              shadowRadius: 12,
              elevation: 8,
            }}
          >
            <Image
              source={{
                uri: PRO_BADGE_URL,
              }}
              style={{ width: 15, height: 15 }}
              contentFit="contain"
            />
            <Text
              style={{
                fontSize: 11,
                fontWeight: '900',
                color: '#FCD34D',
                letterSpacing: 0.4,
                textShadowColor: 'rgba(245,158,11,0.6)',
                textShadowOffset: { width: 0, height: 0 },
                textShadowRadius: 8,
              }}
            >
              Reel-Smart Pro
            </Text>
          </View>
        )}

        {/* GPS location pill */}
        <View style={{ marginTop: 10 }}>
          {locationLoading ? (
            <View style={[styles.locationPill, { backgroundColor: colors.filterChip, borderColor: colors.cardBorder }]}>
              <Navigation size={12} color={tealLight} />
              <ActivityIndicator
                size="small"
                color={tealLight}
                style={{ marginLeft: 6, transform: [{ scale: 0.7 }] }}
              />
              <Text style={styles.locationPillText}>Detecting your location…</Text>
            </View>
          ) : detectedState && !locationError ? (
            <TouchableOpacity
              disabled={selectedState === detectedState}
              onPress={followMyLocation}
              style={[
                styles.locationPill,
                { borderColor: 'rgba(52,211,153,0.45)', backgroundColor: 'rgba(6,95,70,0.28)' },
              ]}
            >
              <MapPin size={12} color="#34D399" />
              <Text style={[styles.locationPillText, { color: '#34D399' }]}>
                📍 Auto-detected: {detectedStateName}
                {selectedState && selectedState !== detectedState
                  ? ` · Showing ${stateName(selectedState)}`
                  : ''}
              </Text>
            </TouchableOpacity>
          ) : locationError ? (
            <View
              style={[
                styles.locationPill,
                { borderColor: 'rgba(252,211,77,0.35)', backgroundColor: 'rgba(120,53,15,0.25)' },
              ]}
            >
              <MapPin size={12} color="#FCD34D" />
              <Text style={[styles.locationPillText, { color: '#FCD34D' }]}>
                Location unavailable · Select state manually
              </Text>
            </View>
          ) : null}
        </View>

        {detectedState && selectedState !== detectedState ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={followMyLocation}
            style={[styles.destinationChip, { alignItems: 'center', marginTop: 10 }]}
          >
            <Text style={[styles.destinationChipText, !isDark && { color: colors.teal }]}>
              Use my location
            </Text>
          </TouchableOpacity>
        ) : null}

        {/* State selector */}
        <TouchableOpacity
          onPress={() => setShowPicker(!showPicker)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colors.inputBg,
            borderRadius: 10,
            paddingHorizontal: 14,
            paddingVertical: 10,
            marginTop: 10,
            borderWidth: 1,
            borderColor: colors.cardBorder,
          }}
        >
          <Text style={{ color: colors.cardText, fontSize: 15, fontWeight: '700' }}>
            {selectedState === OUTSIDE_US
              ? 'Outside the U.S.'
              : selectedState
                ? `${selectedState} — ${stateName(selectedState)}`
                : 'Select State'}
          </Text>
          {showPicker ? (
            <ChevronUp size={18} color={tealLight} />
          ) : (
            <ChevronDown size={18} color="rgba(255,255,255,0.5)" />
          )}
        </TouchableOpacity>
      </View>

      {/* State picker */}
      {showPicker && (
        <View
          style={{
            backgroundColor: colors.headerBg,
            borderTopWidth: 1,
            borderBottomWidth: 1,
            borderColor: colors.cardBorder,
          }}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ padding: 12, gap: 8, flexDirection: 'row' }}
          >
            <TouchableOpacity
              onPress={() => chooseDestination(OUTSIDE_US)}
              style={styles.destinationChip}
            >
              <Text style={styles.destinationChipText}>Outside the U.S.</Text>
            </TouchableOpacity>
            {ALL_STATES.map((s) => {
              const name = US_STATES.find((x) => x.code === s)?.name;
              return (
                <TouchableOpacity
                  key={s}
                  onPress={() => {
                    chooseDestination(s);
                  }}
                  style={{
                    backgroundColor:
                      selectedState === s ? 'rgba(13,148,136,0.6)' : 'rgba(45,212,191,0.12)',
                    borderRadius: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderWidth: 1,
                    borderColor: selectedState === s ? tealLight : cardBorder,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: selectedState === s ? '#FFF' : tealLight,
                    }}
                  >
                    {s}
                  </Text>
                  {name && (
                    <Text
                      style={{
                        fontSize: 9,
                        color:
                          selectedState === s ? 'rgba(165,243,252,0.7)' : 'rgba(255,255,255,0.5)',
                        marginTop: 1,
                      }}
                    >
                      {name}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {!isSubscribed ? (
        <ProGate />
      ) : !selectedState ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 }}>
          {locationLoading ? <ActivityIndicator color={tealLight} size="large" /> : null}
          <Text style={{ color: colors.cardTextMuted, marginTop: 12, textAlign: 'center' }}>
            {locationLoading
              ? 'Finding your state…'
              : 'Select your state above to see its regulations.'}
          </Text>
        </View>
      ) : selectedState === OUTSIDE_US ? (
        <View style={[styles.card, { margin: 16, padding: 20 }]}>
          <Text style={{ color: colors.cardText, fontSize: 15, fontWeight: '800', textAlign: 'center' }}>
            Regulations coverage is currently available for U.S. states.
          </Text>
          <Text style={{ color: colors.cardTextMuted, fontSize: 13, textAlign: 'center', marginTop: 10, lineHeight: 19 }}>
            The rest of Reel-Smart Pro still works. Check with the local fishing authority before you
            keep a fish.
          </Text>
        </View>
      ) : loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator color={tealLight} size="large" />
          <Text style={{ color: colors.cardTextMuted, marginTop: 12 }}>
            Loading regulations...
          </Text>
        </View>
      ) : loadError ? (
        <View style={[styles.card, { margin: 16, padding: 20, alignItems: 'center' }]}>
          <Text style={{ color: colors.cardText, fontSize: 13, fontWeight: '800', marginBottom: 8 }}>
            U.S. state regulations · {stateName(selectedState)}
          </Text>
          <Text style={{ color: '#FCA5A5', fontSize: 14, textAlign: 'center', lineHeight: 21 }}>
            {loadError}
          </Text>
          {officialSourceUrl ? (
            <TouchableOpacity
              accessibilityRole="link"
              onPress={() => Linking.openURL(officialSourceUrl)}
              style={{
                marginTop: 14,
                paddingHorizontal: 18,
                paddingVertical: 11,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              }}
            >
              <Text style={{ color: tealLight, fontSize: 13, fontWeight: '700', textAlign: 'center' }}>
                Open official rules{officialAgency ? ` — ${officialAgency}` : ''}
              </Text>
            </TouchableOpacity>
          ) : null}
          {officialSaltwaterUrl ? (
            <TouchableOpacity
              accessibilityRole="link"
              onPress={() => Linking.openURL(officialSaltwaterUrl)}
              style={{ marginTop: 14 }}
            >
              <Text style={{ color: tealLight, fontSize: 13, fontWeight: '700' }}>
                Open saltwater rules
              </Text>
            </TouchableOpacity>
          ) : null}
          <Text style={{ color: colors.cardTextMuted, fontSize: 12, textAlign: 'center', marginTop: 14, lineHeight: 18 }}>
            State rules do not cover every water. Federal waters have separate rules.
          </Text>
          <TouchableOpacity
            accessibilityRole="link"
            onPress={() => Linking.openURL(NOAA_URL)}
            style={{ marginTop: 8 }}
          >
            <Text style={{ color: tealLight, fontSize: 12, fontWeight: '700' }}>
              NOAA fishing resources
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => load(selectedState)}
            style={{
              marginTop: 14,
              paddingHorizontal: 18,
              paddingVertical: 10,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: colors.cardBorder,
            }}
          >
            <Text style={{ color: tealLight, fontSize: 13, fontWeight: '700' }}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : data ? (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 90 }}
        >
          {/* Agency info — no "coming soon" warning */}
          <View style={[styles.card, { marginTop: 4, marginBottom: 14 }]}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <Text style={{ flex: 1, fontSize: 15, fontWeight: '800', color: colors.cardText }}>
                {data.state}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Share ${data.state} fishing regulations and sources`}
                onPress={handleShareRegulations}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 11,
                  paddingVertical: 8,
                  borderRadius: 9,
                  borderWidth: 1,
                  borderColor: colors.cardBorder,
                  backgroundColor: 'rgba(45,212,191,0.12)',
                }}
              >
                <Share2 size={15} color={tealLight} />
                <Text style={{ color: tealLight, fontSize: 12, fontWeight: '700' }}>Share</Text>
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 13, color: tealLight, marginTop: 4 }}>{data.agency}</Text>
            <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Fish size={14} color="#34D399" />
              <Text style={{ fontSize: 12, color: '#34D399' }}>
                License Required: {data.licenseRequired ? 'Yes' : 'No'}
              </Text>
            </View>
            <Text style={{ fontSize: 11, color: colors.cardTextMuted, marginTop: 4 }}>
              {data.licenseInfo}
            </Text>
            {retrievalLabel && (
              <View
                accessibilityLabel={`${retrievalLabel}. This is when Reel-Smart retrieved these results, not an agency verification date.`}
                style={{ marginTop: 10 }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.cardText }}>
                  {retrievalLabel}
                </Text>
                <Text
                  style={{
                    fontSize: 10,
                    color: 'rgba(255,255,255,0.48)',
                    lineHeight: 15,
                    marginTop: 2,
                  }}
                >
                  Retrieval time only; this is not an agency verification date.
                </Text>
                {retrievalIsOutdated && (
                  <View
                    accessibilityRole="alert"
                    style={{
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      gap: 7,
                      marginTop: 10,
                      padding: 10,
                      borderRadius: 8,
                      backgroundColor: 'rgba(120,53,15,0.28)',
                      borderWidth: 1,
                      borderColor: 'rgba(251,191,36,0.3)',
                    }}
                  >
                    <AlertCircle size={15} color="#FCD34D" />
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 11,
                        color: '#FCD34D',
                        lineHeight: 16,
                      }}
                    >
                      These results were retrieved more than {REGULATIONS_FRESHNESS_WINDOW_DAYS}{' '}
                      days ago. Check the official agency source for current rules before fishing.
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>

          <View style={[styles.card, { marginBottom: 14 }]}>
            {Array.isArray(data?.brokenSources) && data.brokenSources.length > 0 && (
              <View
                accessibilityRole="alert"
                style={{
                  marginBottom: 12,
                  padding: 10,
                  borderRadius: 8,
                  backgroundColor: 'rgba(120,53,15,0.28)',
                  borderWidth: 1,
                  borderColor: 'rgba(251,191,36,0.3)',
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#FCD34D' }}>
                  Unavailable official links
                </Text>
                <Text
                  style={{
                    color: colors.cardText,
                    fontSize: 11,
                    lineHeight: 16,
                    marginTop: 4,
                  }}
                >
                  These links could not be reached and were removed from the verified citations.
                </Text>
                {data.brokenSources.map((source: { title: string; url: string }) => (
                  <View key={source.url} style={{ marginTop: 7 }}>
                    <Text style={{ color: '#FDE68A', fontSize: 11, fontWeight: '600' }}>
                      {source.title}
                    </Text>
                    <Text
                      selectable
                      style={{
                        color: 'rgba(255,255,255,0.48)',
                        fontSize: 10,
                        lineHeight: 14,
                        marginTop: 2,
                      }}
                    >
                      {source.url}
                    </Text>
                  </View>
                ))}
              </View>
            )}
            <Text style={{ fontSize: 13, fontWeight: '800', color: colors.cardText, marginBottom: 8 }}>
              Official sources
            </Text>
            {sourceLinks.map((source, index) => (
              <TouchableOpacity
                key={source.url}
                accessibilityRole="link"
                onPress={() => Linking.openURL(source.url)}
                style={{ paddingVertical: 5 }}
              >
                <Text style={{ color: tealLight, fontSize: 12, lineHeight: 18 }}>
                  {source.title || `Official source ${index + 1}`}
                </Text>
                <Text
                  numberOfLines={1}
                  style={{ color: 'rgba(255,255,255,0.48)', fontSize: 10, marginTop: 1 }}
                >
                  {source.url}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Water type tabs */}
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: colors.inputBg,
              borderRadius: 10,
              padding: 4,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: colors.cardBorder,
            }}
          >
            {(['freshwater', 'saltwater'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setTab(t)}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 8,
                  backgroundColor: tab === t ? colors.filterChipActive : 'transparent',
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: 6,
                  borderWidth: tab === t ? 1 : 0,
                  borderColor: colors.cardBorder,
                }}
              >
                {t === 'freshwater' ? (
                  <Droplets size={14} color={tab === t ? '#34D399' : 'rgba(255,255,255,0.35)'} />
                ) : (
                  <Waves size={14} color={tab === t ? '#38BDF8' : 'rgba(255,255,255,0.35)'} />
                )}
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color:
                      tab === t
                        ? t === 'freshwater'
                          ? '#34D399'
                          : '#38BDF8'
                        : 'rgba(255,255,255,0.45)',
                    textTransform: 'capitalize',
                  }}
                >
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Regulations list */}
          <View style={[styles.card, { padding: 0, overflow: 'hidden', marginBottom: 14 }]}>
            {(tab === 'freshwater' ? data.freshwater : data.saltwater)?.map((r: any, i: number) => (
              <RegRow key={i} {...r} />
            ))}
          </View>

          {/* General notes */}
          {data.generalNotes && (
            <View style={{ marginBottom: 14 }}>
              <Text style={[styles.sectionLabel, { marginBottom: 10 }]}>General Rules</Text>
              {data.generalNotes.map((note: string, i: number) => (
                <View key={i} style={{ flexDirection: 'row', marginBottom: 6 }}>
                  <Text style={{ color: '#FCD34D', marginRight: 8, fontSize: 14 }}>•</Text>
                  <Text
                    style={{
                      fontSize: 13,
                      color: colors.cardText,
                      lineHeight: 19,
                      flex: 1,
                    }}
                  >
                    {note}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <View
            style={{
              backgroundColor: 'rgba(127,29,29,0.3)',
              borderRadius: 12,
              padding: 14,
              borderWidth: 1,
              borderColor: 'rgba(248,113,113,0.3)',
              marginBottom: 10,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
              <AlertCircle size={16} color="#F87171" />
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#F87171', marginLeft: 8 }}>
                Always Verify
              </Text>
            </View>
            <Text style={{ fontSize: 12, color: colors.cardTextMuted, lineHeight: 18 }}>
              Limits can change and vary by water, season, and jurisdiction. Confirm the current
              rules with the official agency before fishing.
            </Text>
          </View>
        </ScrollView>
      ) : null}
      <BottomNavBar />
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#040B1C' },
  overlay: { backgroundColor: 'rgba(4, 11, 28, 0.52)' },
  destinationChip: {
    justifyContent: 'center',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: cardBorder,
    backgroundColor: 'rgba(45,212,191,0.12)',
  },
  destinationChipText: { fontSize: 12, fontWeight: '700', color: tealLight },
  logoCard: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 7,
  },
  pageTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2DD4BF',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  card: {
    backgroundColor: 'rgba(8,20,45,0.68)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.28)',
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(13,148,136,0.18)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.35)',
    alignSelf: 'flex-start',
    gap: 6,
  },
  locationPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: tealLight,
  },
});
