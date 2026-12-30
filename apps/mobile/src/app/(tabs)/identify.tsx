import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
  AppState,
  AppStateStatus,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, Upload, MapPin, Fish, Ruler, Weight, RefreshCw } from 'lucide-react-native';
import useUpload from '@/utils/useUpload';
import { getLocation } from '@/utils/useLocation';
import { getNearbySpeciesFallback, hasCoordinates } from '@/utils/nearbySpecies';
import {
  launchImageLibraryAsync,
  launchCameraAsync,
  requestCameraPermissionsAsync,
} from 'expo-image-picker';
import { useInAppPurchase } from '@/utils/iap';
import { useSettings } from '@/utils/useSettings';
import { useAuth } from '@/utils/auth/useAuth';
import { authFetch } from '@/utils/auth/getSession';
import UpgradeSheet from '@/components/UpgradeSheet';
import SpeciesCorrection from '@/components/SpeciesCorrection';
import { useInAppReview } from '@/utils/useInAppReview';
import CoralBackground from '@/components/CoralBackground';
import { useTheme } from '@/utils/useTheme';

const UNDERWATER_BG = require('../../../assets/images/underwater-reef.jpg');
const PRO_BADGE_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;
const tealLight = '#2DD4BF';

export default function IdentifyScreen() {
  const insets = useSafeAreaInsets();
  const { isDark, colors } = useTheme();
  const { auth, signIn } = useAuth();
  const [location, setLocation] = useState<any>(null);
  const [upload, { loading: _uploading }] = useUpload();
  const [identifying, setIdentifying] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [image, setImage] = useState<string | null>(null);
  // The CDN URL returned after uploading — needed for deferred saves
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  // Track whether this catch was actually saved to the log
  const [catchSaved, setCatchSaved] = useState(false);
  // Resolves to the saved catch id, so a correction can update the same record.
  const savedCatchId = useRef<Promise<number | null>>(Promise.resolve(null));
  const { isSubscribed } = useInAppPurchase();
  const { getSetting } = useSettings();
  const [showUpgrade, setShowUpgrade] = useState(false);
  const { maybeRequestReview } = useInAppReview();
  const cardStyle = [styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }];

  // ── Nearby Species state ──────────────────────────────────────────────────
  const [nearbySpecies, setNearbySpecies] = useState<any[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState('');
  const [nearbyWaterType, setNearbyWaterType] = useState<string>('');
  const [nearbyFallback, setNearbyFallback] = useState(false);
  const nearbyFetchedForRef = useRef<string>(''); // tracks lat,lng key to avoid re-fetch

  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  // ── Location fetch ────────────────────────────────────────────────────────
  const fetchLocation = useCallback(async () => {
    try {
      const { location: loc } = await getLocation();
      if (loc) setLocation(loc);
    } catch (e) {
      console.error('[identify] fetchLocation error:', e);
    }
  }, []);

  useEffect(() => {
    fetchLocation();
  }, [fetchLocation]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (appStateRef.current.match(/inactive|background/) && nextState === 'active') {
        // Always re-fetch on foreground — Android needs this after tab switches
        // or app re-opens to avoid stale / missing location state.
        fetchLocation();
      }
      appStateRef.current = nextState;
    });
    return () => subscription.remove();
  }, [fetchLocation]);

  // ── Nearby Species fetch — triggered when location arrives ────────────────
  // Debounced with a coords key so we only fetch once per distinct location.
  // Fetch runs for both subscribed and free users — the list is useful to all.
  const fetchNearbySpecies = useCallback(async (lat: number, lng: number) => {
    const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
    if (nearbyFetchedForRef.current === key) return; // already fetched for this location
    nearbyFetchedForRef.current = key;

    setNearbyLoading(true);
    setNearbyError('');
    try {
      const res = await fetch(
        `${process.env.EXPO_PUBLIC_APP_URL}/api/nearby-species?lat=${lat}&lng=${lng}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          [data?.error, data?.detail].filter(Boolean).join(' ') || `HTTP ${res.status}`
        );
      }
      if (data.error) throw new Error(data.error);
      const species = Array.isArray(data.species) ? data.species : [];
      if (species.length === 0) throw new Error('Regional species list was empty');
      setNearbySpecies(species);
      setNearbyWaterType(data.waterType ?? '');
      setNearbyFallback(false);
    } catch (err) {
      console.error('[identify] fetchNearbySpecies error:', err);
      const fallback = getNearbySpeciesFallback(lat, lng);
      setNearbySpecies(fallback.species);
      setNearbyWaterType(fallback.waterType);
      setNearbyFallback(true);
      setNearbyError('');
      nearbyFetchedForRef.current = ''; // allow retry
    } finally {
      setNearbyLoading(false);
    }
  }, []);

  useEffect(() => {
    const coords = location?.coords;
    if (hasCoordinates(coords)) {
      fetchNearbySpecies(coords.latitude, coords.longitude);
    }
  }, [location, fetchNearbySpecies]);

  const pickImage = async () => {
    try {
      const res = await launchImageLibraryAsync({
        mediaTypes: ['images'] as any,
        allowsEditing: true,
        quality: 0.8,
      });
      if (!res.canceled) handleIdentification(res.assets[0]);
    } catch (err) {
      console.error('[identify] pickImage error:', err);
      Alert.alert('Error', 'Could not open photo library. Please try again.');
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Camera Access Needed',
          'Please enable camera access in your device Settings to take a photo of your catch.',
          [{ text: 'OK' }]
        );
        return;
      }
      const res = await launchCameraAsync({
        mediaTypes: ['images'] as any,
        allowsEditing: true,
        quality: 0.8,
      });
      if (!res.canceled) handleIdentification(res.assets[0]);
    } catch (err) {
      console.error('[identify] takePhoto error:', err);
      Alert.alert('Error', 'Could not open camera. Please try again.');
    }
  };

  // Helper that calls /api/catches and returns true on success
  const saveCatch = async (data: any, imageUrl: string): Promise<boolean> => {
    let resolveId: (id: number | null) => void = () => {};
    savedCatchId.current = new Promise((resolve) => (resolveId = resolve));
    // Require sign-in before saving
    if (!auth?.user?.id) {
      Alert.alert(
        'Sign In Required',
        'Create a free account to save your catches to your personal log.',
        [
          { text: 'Not Now', style: 'cancel' },
          { text: 'Sign In', onPress: () => signIn() },
        ]
      );
      resolveId(null);
      return false;
    }
    try {
      const response = await authFetch(`${process.env.EXPO_PUBLIC_APP_URL}/api/catches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: auth.user.id,
          species: data.species,
          estimated_length_in: data.estimated_length_in,
          estimated_weight_lb: data.estimated_weight_lb,
          latitude: location?.coords?.latitude,
          longitude: location?.coords?.longitude,
          water_type: data.water_type,
          image_url: imageUrl,
        }),
      });
      const saved = response.ok ? await response.json().catch(() => null) : null;
      resolveId(saved?.id ?? null);
      return response.ok;
    } catch (err) {
      console.error('Failed to save catch:', err);
      resolveId(null);
      return false;
    }
  };

  const handleIdentification = async (asset: any) => {
    setImage(asset.uri ?? null);
    setIdentifying(true);
    setResult(null);
    setCatchSaved(false);
    setUploadedUrl(null);
    savedCatchId.current = Promise.resolve(null);
    try {
      const uploadResult = await upload({ reactNativeAsset: asset });
      if ('error' in uploadResult) throw new Error(uploadResult.error);
      // Narrow the URL type — uploadResult.url is string | undefined, but
      // we've already thrown on error so it should be defined here.
      const url: string = uploadResult.url ?? '';
      if (!url) throw new Error('Upload returned no URL');
      // Persist the CDN URL so deferred saves (e.g. "Save Now" button) can use it
      setUploadedUrl(url);
      // ── Identify with timeout (iOS can silently drop long-running fetches) ──
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 55_000);
      let response: Response;
      try {
        response = await fetch(`${process.env.EXPO_PUBLIC_APP_URL}/api/identify-fish`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageUrl: url,
            latitude: location?.coords?.latitude,
            longitude: location?.coords?.longitude,
          }),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(
          payload?.error ?? `Fish identification failed (HTTP ${response.status}).`
        );
      }
      const data = await response.json();
      setResult(data);

      // 🎣 Positive interaction — fish successfully identified
      maybeRequestReview();

      const autoSave = getSetting('autoSave');

      if (autoSave) {
        const saved = await saveCatch(data, url);
        setCatchSaved(saved);
        // 🎣 Positive interaction — catch saved to log
        if (saved) maybeRequestReview();
      } else {
        Alert.alert(
          'Save This Catch?',
          `Auto-Save is turned off in Settings. Would you like to save "${data.species}" to your catch log?`,
          [
            { text: 'Skip', style: 'cancel', onPress: () => setCatchSaved(false) },
            {
              text: 'Save Catch',
              onPress: async () => {
                const saved = await saveCatch(data, url);
                setCatchSaved(saved);
                // 🎣 Positive interaction — catch saved to log
                if (saved) maybeRequestReview();
              },
            },
          ]
        );
      }
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      Alert.alert(
        isTimeout ? 'Taking Too Long' : 'Error',
        isTimeout
          ? 'Fish identification timed out. Try a clearer photo with better lighting, or check your connection.'
        : err instanceof Error
          ? err.message
          : 'Something went wrong identifying your catch. Please try again.'
      );
      console.error('[identify] handleIdentification error:', err);
    } finally {
      setIdentifying(false);
    }
  };

  const correctSpecies = async (species: string, scientificName: string) => {
    const previous = result;
    const corrected = {
      ...result,
      species,
      scientific_name: scientificName,
      confidence: undefined,
      vision_matched: false,
      uncertainty_note: '',
    };
    setResult(corrected);
    const id = await savedCatchId.current;
    if (!id) return; // not saved yet; saving later uses the corrected name
    try {
      const response = await authFetch(`${process.env.EXPO_PUBLIC_APP_URL}/api/catches`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, species }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
    } catch (err) {
      console.error('[identify] correctSpecies error:', err);
      setResult((current: any) => (current === corrected ? previous : current));
      Alert.alert('Correction not saved', 'Your catch log was not updated. Please try again.');
    }
  };

  const isSalt = result?.water_type === 'Saltwater';

  // ProGate card — shown instead of camera/upload buttons when not subscribed
  const ProGate = () => (
    <View style={{ alignItems: 'center', paddingVertical: 8, paddingHorizontal: 4 }}>
      <Image
        source={{ uri: PRO_BADGE_URL }}
        style={{ width: 64, height: 64, marginBottom: 14 }}
        contentFit="contain"
      />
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
          marginBottom: 8,
          shadowColor: '#F59E0B',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.4,
          shadowRadius: 10,
          elevation: 6,
        }}
      >
        <Image
          source={{ uri: PRO_BADGE_URL }}
          style={{ width: 18, height: 18 }}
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
          fontSize: 14,
          fontWeight: '700',
          color: colors.cardText,
          marginBottom: 10,
        }}
      >
        AI Fish Identifier
      </Text>
      <Text
        style={{
          fontSize: 13,
          color: colors.cardTextMuted,
          textAlign: 'center',
          lineHeight: 20,
          marginBottom: 20,
          paddingHorizontal: 8,
        }}
      >
        Upgrade to Reel-Smart Pro to identify any fish with AI — species, size, weight, and
        freshwater vs saltwater detection.
      </Text>
      {/* Monthly / Annual plan toggle preview */}
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16, width: '100%' }}>
        {[
          { label: 'Monthly', sub: 'Flexible' },
          { label: 'Annual', sub: 'Best value' },
        ].map((plan) => (
          <View
            key={plan.label}
            style={{
              flex: 1,
              backgroundColor:
                plan.label === 'Annual' ? 'rgba(245,158,11,0.15)' : colors.inputBg,
              borderRadius: 10,
              padding: 10,
              borderWidth: 1,
              borderColor:
                plan.label === 'Annual' ? 'rgba(245,158,11,0.5)' : 'rgba(45,212,191,0.2)',
              alignItems: 'center',
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: '700',
                color: plan.label === 'Annual' ? '#8A5B00' : colors.cardText,
              }}
            >
              {plan.label}
            </Text>
            <Text style={{ fontSize: 10, color: colors.cardTextMuted, marginTop: 2 }}>
              {plan.sub}
            </Text>
          </View>
        ))}
      </View>
      <TouchableOpacity
        onPress={() => setShowUpgrade(true)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: 'rgba(245,158,11,0.18)',
          borderRadius: 999,
          paddingHorizontal: 28,
          paddingVertical: 14,
          borderWidth: 1.5,
          borderColor: 'rgba(245,158,11,0.7)',
          shadowColor: '#F59E0B',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.35,
          shadowRadius: 12,
          elevation: 6,
          width: '100%',
          justifyContent: 'center',
        }}
      >
        <Image
          source={{ uri: PRO_BADGE_URL }}
          style={{ width: 22, height: 22 }}
          contentFit="contain"
        />
        <Text style={{ color: '#8A5B00', fontWeight: '900', fontSize: 15, letterSpacing: 0.3 }}>
          Choose Your Plan
        </Text>
      </TouchableOpacity>
    </View>
  );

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
        </>
      ) : (
        <CoralBackground />
      )}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      >
        {/* Header */}
        <View
          style={{
            paddingTop: insets.top + 20,
            paddingHorizontal: 20,
            paddingBottom: 24,
            alignItems: 'center',
          }}
        >
          {/* Reel-Smart Pro header pill — shown when subscribed */}
          {isSubscribed && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 7,
                backgroundColor: 'rgba(245,158,11,0.15)',
                borderRadius: 999,
                paddingHorizontal: 14,
                paddingVertical: 6,
                borderWidth: 1.5,
                borderColor: 'rgba(245,158,11,0.65)',
                marginBottom: 10,
                shadowColor: '#F59E0B',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.55,
                shadowRadius: 14,
                elevation: 8,
              }}
            >
              <Image
                source={{ uri: PRO_BADGE_URL }}
                style={{ width: 16, height: 16 }}
                contentFit="contain"
              />
              <Text
                style={{
                  fontSize: 13,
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
          {/* Title */}
          <Text style={[styles.pageTitle, { color: colors.text, textShadowColor: isDark ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.8)' }]}>AI Fish Identifier</Text>
          <Text style={[styles.pageSub, { color: colors.textSub }]}>Freshwater &amp; saltwater · US measurements</Text>
          {location && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginTop: 10,
                backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : colors.card,
                borderRadius: 999,
                paddingHorizontal: 12,
                paddingVertical: 5,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              }}
            >
              <MapPin size={11} color="#34D399" />
              <Text style={{ color: colors.textSub, fontSize: 11, marginLeft: 5 }}>
                {location.coords.latitude.toFixed(4)}, {location.coords.longitude.toFixed(4)}
              </Text>
            </View>
          )}
        </View>

        {/* Upload zone */}
        <View style={{ marginHorizontal: 16, marginTop: 4 }}>
          <View
            style={[
              cardStyle,
              { alignItems: 'center', padding: 24 },
              !isSubscribed
                ? {
                    borderColor: 'rgba(245,158,11,0.45)',
                    shadowColor: '#F59E0B',
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: 0.45,
                    shadowRadius: 14,
                    elevation: 10,
                  }
                : {
                    borderColor: 'rgba(245,158,11,0.5)',
                    shadowColor: '#F59E0B',
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: 0.4,
                    shadowRadius: 18,
                    elevation: 12,
                  },
            ]}
          >
            {!isSubscribed ? (
              <ProGate />
            ) : (
              <>
                {image ? (
                  <View style={{ width: '100%', marginBottom: 16, position: 'relative' }}>
                    <Image
                      source={{ uri: image }}
                      style={{ width: '100%', height: 220, borderRadius: 12 }}
                      contentFit="cover"
                    />
                    {!identifying && (
                      <TouchableOpacity
                        onPress={() => {
                          setImage(null);
                          setResult(null);
                        }}
                        style={{
                          position: 'absolute',
                          top: 8,
                          right: 8,
                          backgroundColor: 'rgba(0,0,0,0.65)',
                          borderRadius: 999,
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                        }}
                      >
                        <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '600' }}>
                          New Photo
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ) : (
                  <>
                    <View
                      style={{
                        width: 80,
                        height: 80,
                        backgroundColor: 'rgba(13,148,136,0.25)',
                        borderRadius: 40,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 2,
                        borderColor: colors.cardBorder,
                        marginBottom: 16,
                      }}
                    >
                      <Fish size={38} color={isDark ? tealLight : colors.teal} />
                    </View>
                    <Text
                      style={{ fontSize: 18, fontWeight: '800', color: '#FFF', marginBottom: 8 }}
                    >
                      Identify Your Catch
                    </Text>
                    <Text
                      style={{
                        fontSize: 13,
                        color: colors.cardTextMuted,
                        textAlign: 'center',
                        lineHeight: 20,
                        marginBottom: 8,
                      }}
                    >
                      Take or upload a clear photo of your fish — we'll identify the species,
                      estimate length in inches, weight in lbs, and detect freshwater or saltwater
                      origin.
                    </Text>
                  </>
                )}
                {identifying && (
                  <ActivityIndicator
                    size="large"
                    color={tealLight}
                    style={{ marginVertical: 12 }}
                  />
                )}
                {identifying && (
                  <Text style={{ color: colors.cardTextMuted, fontSize: 13, marginBottom: 16 }}>
                    Analyzing with AI...
                  </Text>
                )}
                <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
                  <TouchableOpacity
                    onPress={takePhoto}
                    disabled={identifying}
                    style={{
                      flex: 1,
                      backgroundColor: isDark ? 'rgba(13,148,136,0.5)' : '#0F766E',
                      paddingVertical: 14,
                      borderRadius: 999,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 1,
                      borderColor: colors.cardBorder,
                      opacity: identifying ? 0.5 : 1,
                    }}
                  >
                    <Camera size={18} color="#FFF" />
                    <Text style={{ color: '#FFF', fontWeight: '700', marginLeft: 8, fontSize: 15 }}>
                      Camera
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={pickImage}
                    disabled={identifying}
                    style={{
                      flex: 1,
                      backgroundColor: colors.inputBg,
                      paddingVertical: 14,
                      borderRadius: 999,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 1,
                      borderColor: colors.cardBorder,
                      opacity: identifying ? 0.5 : 1,
                    }}
                  >
                    <Upload size={18} color={tealLight} />
                    <Text
                      style={{ color: isDark ? tealLight : colors.teal, fontWeight: '700', marginLeft: 8, fontSize: 15 }}
                    >
                      Upload
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Result — only shown when subscribed */}
        {isSubscribed && result && (
          <View style={{ marginHorizontal: 16, marginTop: 20 }}>
            <Text style={[styles.sectionLabel, { color: colors.teal }]}>Identification Result</Text>
            <View style={cardStyle}>
              {/* Species header */}
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 10,
                }}
              >
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text
                    style={{
                      fontSize: 11,
                      color: isDark ? tealLight : colors.teal,
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      letterSpacing: 0.5,
                      marginBottom: 4,
                    }}
                  >
                    Species Identified
                  </Text>
                  <Text style={{ fontSize: 26, fontWeight: '800', color: colors.cardText }}>
                    {result.species}
                  </Text>
                  {result.scientific_name ? (
                    <Text
                      style={{
                        fontSize: 13,
                        color: 'rgba(165,243,252,0.65)',
                        fontStyle: 'italic',
                        marginTop: 2,
                      }}
                    >
                      {result.scientific_name}
                    </Text>
                  ) : null}
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <View
                    style={{
                      backgroundColor: isSalt ? 'rgba(37,99,235,0.3)' : 'rgba(5,150,105,0.3)',
                      borderRadius: 999,
                      paddingHorizontal: 12,
                      paddingVertical: 5,
                      flexDirection: 'row',
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: isSalt ? 'rgba(59,130,246,0.4)' : 'rgba(52,211,153,0.4)',
                    }}
                  >
                    <View
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: 4,
                        backgroundColor: isSalt ? '#38BDF8' : '#34D399',
                        marginRight: 6,
                      }}
                    />
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: isSalt ? '#38BDF8' : '#34D399',
                      }}
                    >
                      {result.water_type}
                    </Text>
                  </View>
                  {result.confidence ? (
                    <View
                      style={{
                        borderRadius: 999,
                        paddingHorizontal: 10,
                        paddingVertical: 3,
                        borderWidth: 1,
                        backgroundColor:
                          result.confidence === 'high'
                            ? 'rgba(52,211,153,0.2)'
                            : result.confidence === 'medium'
                              ? 'rgba(252,211,77,0.2)'
                              : 'rgba(248,113,113,0.2)',
                        borderColor:
                          result.confidence === 'high'
                            ? 'rgba(52,211,153,0.4)'
                            : result.confidence === 'medium'
                              ? 'rgba(252,211,77,0.4)'
                              : 'rgba(248,113,113,0.4)',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: '700',
                          color:
                            result.confidence === 'high'
                              ? '#34D399'
                              : result.confidence === 'medium'
                                ? '#FCD34D'
                                : '#F87171',
                        }}
                      >
                        {result.confidence === 'high'
                          ? '✓ High Confidence'
                          : result.confidence === 'medium'
                            ? '~ Medium'
                            : '? Low'}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              {/* Google Vision badge */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginBottom: 14,
                  backgroundColor: result.vision_matched
                    ? 'rgba(66,133,244,0.18)'
                    : 'rgba(255,255,255,0.07)',
                  borderRadius: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderWidth: 1,
                  borderColor: result.vision_matched ? 'rgba(66,133,244,0.35)' : colors.cardBorder,
                  alignSelf: 'flex-start',
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    color: result.vision_matched ? (isDark ? '#93C5FD' : '#075985') : colors.cardTextMuted,
                    fontWeight: '600',
                  }}
                >
                  {result.vision_matched
                    ? '🔍 Google Vision + AI confirmed'
                    : '🤖 AI visual analysis only'}
                </Text>
              </View>

              {/* Size tiles */}
              <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
                {[
                  {
                    icon: <Ruler size={18} color={tealLight} />,
                    label: 'Est. Length',
                    value: `${result.estimated_length_in}"`,
                  },
                  {
                    icon: <Weight size={18} color={tealLight} />,
                    label: 'Est. Weight',
                    value: `${result.estimated_weight_lb} lbs`,
                  },
                ].map((tile) => (
                  <View
                    key={tile.label}
                    style={{
                      flex: 1,
                      backgroundColor: colors.inputBg,
                      borderRadius: 12,
                      padding: 14,
                      borderWidth: 1,
                      borderColor: colors.cardBorder,
                    }}
                  >
                    {tile.icon}
                    <Text
                      style={{
                        fontSize: 9,
                        color: isDark ? tealLight : colors.teal,
                        fontWeight: '700',
                        marginTop: 8,
                        textTransform: 'uppercase',
                      }}
                    >
                      {tile.label}
                    </Text>
                    <Text style={{ fontSize: 22, fontWeight: '800', color: colors.cardText, marginTop: 2 }}>
                      {tile.value}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Key features spotted */}
              {result.key_features_visible?.length > 0 ? (
                <View
                  style={{
                    borderTopWidth: 1,
                    borderColor: colors.cardBorder,
                    paddingTop: 14,
                    marginBottom: 14,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      color: isDark ? tealLight : colors.teal,
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      letterSpacing: 0.5,
                      marginBottom: 8,
                    }}
                  >
                    Key Features Spotted
                  </Text>
                  {(result.key_features_visible as string[]).map((feature, i) => (
                    <View
                      key={i}
                      style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4 }}
                    >
                      <Text
                        style={{ color: isDark ? tealLight : colors.teal, fontSize: 13, marginRight: 6, lineHeight: 20 }}
                      >
                        •
                      </Text>
                      <Text
                        style={{
                          flex: 1,
                          fontSize: 13,
                          color: colors.cardText,
                          lineHeight: 20,
                        }}
                      >
                        {feature}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {/* Description */}
              <View style={{ borderTopWidth: 1, borderColor: colors.cardBorder, paddingTop: 14 }}>
                <Text style={{ fontSize: 14, color: colors.cardTextMuted, lineHeight: 22 }}>
                  {result.description}
                </Text>
              </View>
              <SpeciesCorrection
                key={uploadedUrl}
                species={result.species}
                alternatives={result.alternatives}
                uncertaintyNote={result.uncertainty_note}
                onCorrect={correctSpecies}
              />
              {/* Dynamic save-status banner */}
              {catchSaved ? (
                <View
                  style={{
                    marginTop: 14,
                    backgroundColor: 'rgba(52,211,153,0.18)',
                    borderRadius: 10,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: 'rgba(52,211,153,0.35)',
                  }}
                >
                  <Text style={{ fontSize: 11, color: '#34D399', fontWeight: '700' }}>
                    ✅ Saved to your catch log!
                  </Text>
                </View>
              ) : getSetting('autoSave') === false && result ? (
                <View
                  style={{
                    marginTop: 14,
                    backgroundColor: 'rgba(252,211,77,0.12)',
                    borderRadius: 10,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: 'rgba(252,211,77,0.3)',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Text style={{ fontSize: 11, color: '#FCD34D', fontWeight: '700', flex: 1 }}>
                    ⚠️ Not saved — Auto-Save is off in Settings
                  </Text>
                  <TouchableOpacity
                    onPress={async () => {
                      if (!uploadedUrl) return;
                      const saved = await saveCatch(result, uploadedUrl);
                      if (saved) {
                        setCatchSaved(true);
                        // 🎣 Positive interaction — manual save from banner
                        maybeRequestReview();
                      }
                    }}
                    style={{
                      backgroundColor: isDark ? 'rgba(13,148,136,0.5)' : '#0F766E',
                      borderRadius: 8,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                    }}
                  >
                    <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '700' }}>Save Now</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          </View>
        )}

        {/* ── Nearby Species ─────────────────────────────────────────────── */}
        <View style={{ marginHorizontal: 16, marginTop: 24, marginBottom: 8 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 10,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[styles.sectionLabel, { color: colors.teal }]}>
                {nearbyWaterType
                  ? `${nearbyFallback ? 'Common' : 'Nearby'} ${nearbyWaterType} Species`
                  : 'Nearby Species'}
              </Text>
            </View>
            {(nearbyError || nearbyFallback) && (
              <TouchableOpacity
                onPress={() => {
                  if (location?.coords) {
                    nearbyFetchedForRef.current = '';
                    fetchNearbySpecies(location.coords.latitude, location.coords.longitude);
                  }
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
              >
                <RefreshCw size={12} color={tealLight} />
                <Text style={{ color: isDark ? tealLight : colors.teal, fontSize: 11, fontWeight: '700' }}>Retry</Text>
              </TouchableOpacity>
            )}
          </View>

          {nearbyLoading ? (
            <View style={[cardStyle, { alignItems: 'center', paddingVertical: 28 }]}>
              <ActivityIndicator color={tealLight} size="large" />
              <Text
                style={{
                  color: 'rgba(165,243,252,0.7)',
                  fontSize: 13,
                  marginTop: 12,
                  fontWeight: '600',
                }}
              >
                Finding species in your area…
              </Text>
            </View>
          ) : nearbyError ? (
            <View style={[cardStyle, { alignItems: 'center', paddingVertical: 22 }]}>
              <Fish size={32} color="rgba(45,212,191,0.4)" />
              <Text
                style={{
                  color: colors.cardTextMuted,
                  fontSize: 13,
                  marginTop: 10,
                  textAlign: 'center',
                }}
              >
                {nearbyError}
              </Text>
            </View>
          ) : !location ? (
            <View style={[cardStyle, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
              <MapPin size={20} color="rgba(45,212,191,0.5)" />
              <Text
                style={{ color: colors.cardTextMuted, fontSize: 13, flex: 1, lineHeight: 18 }}
              >
                Enable location access to see fish species commonly caught in your area.
              </Text>
            </View>
          ) : nearbySpecies.length === 0 ? (
            <View style={[cardStyle, { alignItems: 'center', paddingVertical: 22 }]}>
              <Fish size={32} color="rgba(45,212,191,0.4)" />
              <Text style={{ color: colors.cardTextMuted, fontSize: 13, marginTop: 10 }}>
                No species data for this location.
              </Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ gap: 10, paddingRight: 4 }}
            >
              {nearbySpecies.map((species: any) => (
                <View
                  key={species.id ?? species.name}
                  style={{
                    width: 140,
                    backgroundColor: 'rgba(8,20,45,0.82)',
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: 'rgba(45,212,191,0.28)',
                    overflow: 'hidden',
                  }}
                >
                  <View style={{ height: 96, position: 'relative' }}>
                    <Image
                      source={{ uri: species.imageUrl }}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="cover"
                    />
                    <View
                      style={{
                        position: 'absolute',
                        inset: 0,
                        backgroundColor: 'rgba(0,0,0,0.18)',
                      }}
                    />
                    <View
                      style={{
                        position: 'absolute',
                        top: 6,
                        left: 6,
                        backgroundColor:
                          species.waterType === 'Saltwater'
                            ? 'rgba(37,99,235,0.85)'
                            : 'rgba(5,120,80,0.85)',
                        borderRadius: 999,
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                      }}
                    >
                      <Text style={{ fontSize: 8, fontWeight: '700', color: colors.cardText }}>
                        {species.waterType === 'Saltwater' ? 'SALT' : 'FRESH'}
                      </Text>
                    </View>
                    {species.emoji && (
                      <Text style={{ position: 'absolute', top: 4, right: 6, fontSize: 16 }}>
                        {species.emoji}
                      </Text>
                    )}
                  </View>
                  <View style={{ padding: 8 }}>
                    <Text
                      style={{ fontSize: 12, fontWeight: '800', color: colors.cardText, lineHeight: 16 }}
                      numberOfLines={1}
                    >
                      {species.name}
                    </Text>
                    <Text
                      style={{
                        fontSize: 9,
                        color: 'rgba(165,243,252,0.55)',
                        fontStyle: 'italic',
                        marginTop: 1,
                      }}
                      numberOfLines={1}
                    >
                      {species.scientificName}
                    </Text>
                    {species.averageSize?.weight && (
                      <View
                        style={{ flexDirection: 'row', alignItems: 'center', marginTop: 5, gap: 3 }}
                      >
                        <Weight size={9} color={tealLight} />
                        <Text
                          style={{ fontSize: 9, color: colors.cardTextMuted, fontWeight: '600' }}
                        >
                          avg {species.averageSize.weight}
                        </Text>
                      </View>
                    )}
                    {species.preferredBait?.length > 0 && (
                      <Text
                        style={{
                          fontSize: 9,
                          color: 'rgba(45,212,191,0.7)',
                          marginTop: 3,
                          fontWeight: '600',
                        }}
                        numberOfLines={1}
                      >
                        🎣 {species.preferredBait[0]}
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </ScrollView>
          )}

          {location && !nearbyLoading && !nearbyError && nearbySpecies.length > 0 && (
            <Text
              style={{
                color: 'rgba(255,255,255,0.25)',
                fontSize: 10,
                marginTop: 8,
                textAlign: 'center',
              }}
            >
              {nearbyFallback
                ? `Regional results are temporarily unavailable · showing common ${nearbyWaterType.toLowerCase()} species`
                : `📍 Based on your GPS location · ${nearbyWaterType} zone detected`}
            </Text>
          )}
        </View>
      </ScrollView>

      {/* Upgrade sheet */}
      <UpgradeSheet
        visible={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        featureTitle="Unlock AI Fish Identifier"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#040B1C' },
  overlay: { backgroundColor: 'rgba(4, 11, 28, 0.52)' },
  logoCard: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 20,
    paddingHorizontal: 22,
    paddingVertical: 14,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 10,
  },
  pageTitle: {
    color: '#FFFFFF',
    fontSize: 24,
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
