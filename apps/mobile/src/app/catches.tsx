import React, { useState, useCallback, useRef } from 'react';
import * as ImagePicker from 'expo-image-picker';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Share,
  Modal,
  TextInput,
  Platform,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  Fish,
  Ruler,
  Weight,
  MapPin,
  Calendar,
  Share2,
  X,
  Search,
  SlidersHorizontal,
  Trash2,
  Pencil,
  LogIn,
  UserPlus,
  Upload,
  Camera,
} from 'lucide-react-native';
import { format, isToday, isThisWeek, isThisMonth } from 'date-fns';
import { useInAppPurchase } from '@/utils/iap';
import BottomNavBar from '@/components/BottomNavBar';
import RisingBubbles from '@/components/RisingBubbles';
import CoralBackground from '@/components/CoralBackground';
import { useTheme } from '@/utils/useTheme';
import { useAuth } from '@/utils/auth/useAuth';
import { authFetch } from '@/utils/auth/getSession';
import { useSettings } from '@/utils/useSettings';
import UpgradeSheet from '@/components/UpgradeSheet';
import useUpload from '@/utils/useUpload';

const UNDERWATER_BG = require('../../assets/images/underwater-reef.jpg');
const PRO_BADGE_URL = `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;
const tealLight = '#2DD4BF';
const cardBg = 'rgba(8, 20, 45, 0.68)';
const cardBorder = 'rgba(45, 212, 191, 0.28)';

type DateRange = 'All' | 'Today' | 'This Week' | 'This Month';
type WaterFilter = 'All' | 'Freshwater' | 'Saltwater';

// Sort helper
type SortBy = 'date' | 'species' | 'weight';
function sortCatches(items: any[], sortBy: SortBy): any[] {
  return [...items].sort((a, b) => {
    if (sortBy === 'species') return (a.species ?? '').localeCompare(b.species ?? '');
    if (sortBy === 'weight')
      return parseFloat(b.estimated_weight_lb ?? '0') - parseFloat(a.estimated_weight_lb ?? '0');
    // default: date desc
    return new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime();
  });
}

function matchesDateRange(dateStr: string, range: DateRange): boolean {
  if (range === 'All') return true;
  const d = new Date(dateStr);
  if (range === 'Today') return isToday(d);
  if (range === 'This Week') return isThisWeek(d, { weekStartsOn: 1 });
  if (range === 'This Month') return isThisMonth(d);
  return true;
}

function ShareCardModal({
  item,
  visible,
  onClose,
}: {
  item: any;
  visible: boolean;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const isSalt = item?.water_type === 'Saltwater';

  const handleShare = async () => {
    try {
      const msg =
        `🎣 Just caught a ${item.species}!\n` +
        `📏 ${item.estimated_length_in}" · ⚖️ ${item.estimated_weight_lb} lbs\n` +
        `💧 ${item.water_type}\n` +
        `📅 ${item.created_at ? format(new Date(item.created_at), 'MMM d, yyyy') : ''}\n\n` +
        `Logged with Reel-Smart 🎣`;

      if (Platform.OS === 'ios') {
        await Share.share({ message: msg, url: item.image_url });
      } else {
        await Share.share({ message: `${msg}\n${item.image_url}` });
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (!item) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.shareSheet, { backgroundColor: colors.card, borderColor: colors.cardBorder, paddingBottom: insets.bottom + 20 }]}>
          {/* Close button */}
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 14 }}>
            <TouchableOpacity
              onPress={onClose}
              style={{
                backgroundColor: 'rgba(255,255,255,0.12)',
                borderRadius: 999,
                padding: 8,
                borderWidth: 1,
                borderColor: cardBorder,
              }}
            >
              <X size={18} color="#FFF" />
            </TouchableOpacity>
          </View>

          {/* Card preview */}
          <View style={styles.shareCard}>
            <View style={{ borderRadius: 14, overflow: 'hidden', marginBottom: 0 }}>
              <Image
                source={{ uri: item.image_url }}
                style={{ width: '100%', height: 240 }}
                contentFit="cover"
              />
              <View
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: 110,
                  justifyContent: 'flex-end',
                  paddingHorizontal: 14,
                  paddingBottom: 12,
                  backgroundColor: 'rgba(4,11,28,0.65)',
                }}
              >
                <Text style={{ fontSize: 24, fontWeight: '900', color: '#FFF' }}>
                  {item.species}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 }}>
                  <View
                    style={{
                      backgroundColor: isSalt ? 'rgba(37,99,235,0.55)' : 'rgba(5,150,105,0.55)',
                      borderRadius: 999,
                      paddingHorizontal: 10,
                      paddingVertical: 3,
                      borderWidth: 1,
                      borderColor: isSalt ? 'rgba(59,130,246,0.6)' : 'rgba(52,211,153,0.6)',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: isSalt ? '#38BDF8' : '#34D399',
                      }}
                    >
                      {item.water_type}
                    </Text>
                  </View>
                  {item.created_at && (
                    <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>
                      {format(new Date(item.created_at), 'MMM d, yyyy')}
                    </Text>
                  )}
                </View>
              </View>
            </View>

            {/* Stats row */}
            <View
              style={{
                flexDirection: 'row',
                gap: 10,
                padding: 14,
                borderTopWidth: 1,
                borderColor: cardBorder,
              }}
            >
              {[
                {
                  icon: <Ruler size={16} color={tealLight} />,
                  label: 'Length',
                  value: `${item.estimated_length_in}"`,
                },
                {
                  icon: <Weight size={16} color={tealLight} />,
                  label: 'Weight',
                  value: `${item.estimated_weight_lb} lbs`,
                },
                ...(item.latitude
                  ? [
                      {
                        icon: <MapPin size={16} color={tealLight} />,
                        label: 'Location',
                        value: `${parseFloat(item.latitude).toFixed(2)}°, ${parseFloat(item.longitude).toFixed(2)}°`,
                      },
                    ]
                  : []),
              ].map((s) => (
                <View
                  key={s.label}
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(255,255,255,0.07)',
                    borderRadius: 10,
                    padding: 10,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: cardBorder,
                  }}
                >
                  {s.icon}
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#FFF', marginTop: 4 }}>
                    {s.value}
                  </Text>
                  <Text
                    style={{
                      fontSize: 9,
                      color: tealLight,
                      fontWeight: '700',
                      marginTop: 2,
                      textTransform: 'uppercase',
                    }}
                  >
                    {s.label}
                  </Text>
                </View>
              ))}
            </View>

            {/* Branding footer */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 14,
                paddingBottom: 14,
                gap: 8,
              }}
            >
              <Fish size={14} color={tealLight} />
              <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', fontWeight: '600' }}>
                Logged with Reel-Smart 🎣
              </Text>
            </View>
          </View>

          {/* Share button */}
          <TouchableOpacity onPress={handleShare} style={styles.shareBtn}>
            <Share2 size={18} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 16, marginLeft: 10 }}>
              Share This Catch
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export default function CatchesScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isSubscribed } = useInAppPurchase();
  const { auth, isAuthenticated, isReady, signIn, signUp } = useAuth();
  const [uploadCatchPhoto, { loading: uploadingPhoto }] = useUpload();
  const { getStringSetting, setSetting } = useSettings();
  const [catches, setCatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{
    message: string;
    requiresSignIn: boolean;
  } | null>(null);
  const [waterFilter, setWaterFilter] = useState<WaterFilter>('All');
  const [dateFilter, setDateFilter] = useState<DateRange>('All');
  const [speciesSearch, setSpeciesSearch] = useState('');
  const [shareItem, setShareItem] = useState<any>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [editingCatch, setEditingCatch] = useState<any>(null);
  const [editDraft, setEditDraft] = useState({
    species: '',
    estimated_length_in: '',
    estimated_weight_lb: '',
    location_name: '',
    water_type: 'Freshwater',
  });
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const savingEditRef = useRef(false);
  const [replacementImageUrl, setReplacementImageUrl] = useState<string | null>(null);
  const [replacementPhotoCleanup, setReplacementPhotoCleanup] = useState<{
    key: string;
    storage: string;
    url: string;
    token: string;
  } | null>(null);

  // Read layout and sort preferences from Settings
  const catchLogLayout = getStringSetting('catchLogLayout') || 'list';
  const catchLogSortBy = (getStringSetting('catchLogSortBy') || 'date') as SortBy;
  const isGrid = catchLogLayout === 'grid';

  const fetchCatches = useCallback(async () => {
    if (!auth?.user?.id) {
      setLoadError({ message: 'Sign in to view your saved catches.', requiresSignIn: true });
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const res = await authFetch(
        `${process.env.EXPO_PUBLIC_APP_URL}/api/catches?userId=${auth.user.id}`
      );
      if (!res.ok) {
        const requiresSignIn = res.status === 401;
        setCatches([]);
        setLoadError({
          message: requiresSignIn
            ? 'Your sign-in needs refreshing. Sign in again to load your catches.'
            : `Could not load your catches (${res.status}). Please try again.`,
          requiresSignIn,
        });
        return;
      }

      const result = await res.json();
      if (!Array.isArray(result)) throw new Error('Unexpected catch response.');
      setCatches(result);
    } catch {
      setCatches([]);
      setLoadError({
        message: 'Could not reach your catch log. Check your connection and try again.',
        requiresSignIn: false,
      });
      console.warn('[Catches] Could not load the catch list.');
    } finally {
      setLoading(false);
    }
  }, [auth?.user?.id]);

  // Re-fetch every time this screen is focused — picks up new catches or clears from other screens
  useFocusEffect(
    useCallback(() => {
      fetchCatches();
    }, [fetchCatches])
  );

  const filtered = sortCatches(
    catches.filter((c) => {
      const matchesWater = waterFilter === 'All' || c.water_type === waterFilter;
      const matchesDate = matchesDateRange(c.created_at, dateFilter);
      const matchesSpecies =
        speciesSearch.trim() === '' ||
        (c.species ?? '').toLowerCase().includes(speciesSearch.toLowerCase().trim());
      return matchesWater && matchesDate && matchesSpecies;
    }),
    catchLogSortBy
  );

  const stats = {
    total: catches.length,
    fresh: catches.filter((c) => c.water_type === 'Freshwater').length,
    salt: catches.filter((c) => c.water_type === 'Saltwater').length,
    heaviest: catches.reduce(
      (max, c) =>
        parseFloat(c.estimated_weight_lb) > parseFloat(max?.estimated_weight_lb ?? '0') ? c : max,
      null
    ),
  };

  const activeFilterCount =
    (waterFilter !== 'All' ? 1 : 0) +
    (dateFilter !== 'All' ? 1 : 0) +
    (speciesSearch.trim() !== '' ? 1 : 0);

  const openEditCatch = useCallback((item: any) => {
    setEditingCatch(item);
    setReplacementImageUrl(null);
    setReplacementPhotoCleanup(null);
    setEditDraft({
      species: item.species ?? '',
      estimated_length_in: item.estimated_length_in?.toString() ?? '',
      estimated_weight_lb: item.estimated_weight_lb?.toString() ?? '',
      location_name: item.location_name ?? '',
      water_type: item.water_type === 'Saltwater' ? 'Saltwater' : 'Freshwater',
    });
    setEditError('');
  }, []);

  const cleanupReplacementPhoto = useCallback(
    async (
      catchId: number,
      cleanup: { key: string; storage: string; url: string; token: string }
    ) => {
      const response = await authFetch(`${process.env.EXPO_PUBLIC_APP_URL}/api/upload/cleanup`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ catchId, ...cleanup }),
      });
      return response.ok;
    },
    []
  );

  const closeEditCatch = useCallback(() => {
    if (savingEdit || uploadingPhoto) return;
    if (editingCatch && replacementPhotoCleanup) {
      void cleanupReplacementPhoto(editingCatch.id, replacementPhotoCleanup).catch((error) =>
        console.warn('Could not clean up unused catch photo:', error)
      );
    }
    setEditingCatch(null);
    setEditError('');
    setReplacementImageUrl(null);
    setReplacementPhotoCleanup(null);
  }, [cleanupReplacementPhoto, editingCatch, replacementPhotoCleanup, savingEdit, uploadingPhoto]);

  const replaceCatchPhoto = useCallback(async (source: 'camera' | 'library') => {
    if (!editingCatch || savingEdit || uploadingPhoto) return;
    setEditError('');
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (permission.status !== 'granted') {
          setEditError('Allow camera access to take a replacement catch photo.');
          return;
        }
      } else if (Platform.OS !== 'android') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (permission.status !== 'granted') {
          setEditError('Allow photo library access to replace this catch photo.');
          return;
        }
      }

      const pickerOptions = {
        mediaTypes: ['images'] as any,
        allowsEditing: true,
        quality: 0.8,
      };
      const selection =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(pickerOptions)
          : await ImagePicker.launchImageLibraryAsync(pickerOptions);
      const asset = selection.canceled ? undefined : selection.assets?.[0];
      if (!asset) return;

      const uploadResult = await uploadCatchPhoto({
        reactNativeAsset: {
          uri: asset.uri,
          name: asset.fileName ?? 'catch-photo.jpg',
          mimeType: asset.mimeType,
        },
      });
      if (uploadResult.error) throw new Error(uploadResult.error);
      if (!uploadResult.url) throw new Error('Upload returned no photo URL.');

      if (replacementPhotoCleanup) {
        void cleanupReplacementPhoto(editingCatch.id, replacementPhotoCleanup).catch((error) =>
          console.warn('Could not clean up replaced catch photo:', error)
        );
      }
      setReplacementImageUrl(uploadResult.url);
      setReplacementPhotoCleanup(uploadResult.cleanup ?? null);
    } catch (error) {
      setEditError(
        error instanceof Error ? error.message : 'Could not replace the photo. Try again.'
      );
    }
  }, [
    cleanupReplacementPhoto,
    editingCatch,
    replacementPhotoCleanup,
    savingEdit,
    uploadingPhoto,
    uploadCatchPhoto,
  ]);

  const saveCatchEdit = useCallback(async () => {
    if (!editingCatch || savingEditRef.current || savingEdit || uploadingPhoto) return;
    const species = editDraft.species.trim();
    if (!species) {
      setEditError('Enter a species name.');
      return;
    }

    const parseMeasurement = (value: string, label: string) => {
      if (!value.trim()) return { value: null, error: '' };
      const parsed = Number(value);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        return {
          value: null,
          error: `Enter a valid ${label} greater than zero, or leave it blank.`,
        };
      }
      return { value: parsed, error: '' };
    };
    const length = parseMeasurement(editDraft.estimated_length_in, 'length');
    if (length.error) {
      setEditError(length.error);
      return;
    }
    const weight = parseMeasurement(editDraft.estimated_weight_lb, 'weight');
    if (weight.error) {
      setEditError(weight.error);
      return;
    }

    savingEditRef.current = true;
    setSavingEdit(true);
    setEditError('');
    let receivedUpdateFailure = false;
    try {
      let response;
      try {
        response = await authFetch(`${process.env.EXPO_PUBLIC_APP_URL}/api/catches`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingCatch.id,
            species,
            estimated_length_in: length.value,
            estimated_weight_lb: weight.value,
            location_name: editDraft.location_name.trim() || null,
            water_type: editDraft.water_type,
            ...(replacementImageUrl ? { image_url: replacementImageUrl } : {}),
          }),
        });
      } catch {
        throw new Error('Could not save changes. Check your connection and try again.');
      }
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        receivedUpdateFailure = true;
        throw new Error(result?.error || `Could not save changes (${response.status}).`);
      }
      setCatches((current) =>
        current.map((item) => (item.id === editingCatch.id ? { ...item, ...result } : item))
      );
      setEditingCatch(null);
      setReplacementImageUrl(null);
      setReplacementPhotoCleanup(null);
    } catch (error) {
      if (receivedUpdateFailure && editingCatch && replacementPhotoCleanup) {
        try {
          const cleaned = await cleanupReplacementPhoto(editingCatch.id, replacementPhotoCleanup);
          if (cleaned) {
            setReplacementImageUrl(null);
            setReplacementPhotoCleanup(null);
          }
        } catch (cleanupError) {
          console.warn('Could not clean up unused catch photo:', cleanupError);
        }
      }
      setEditError(error instanceof Error ? error.message : 'Could not save changes. Try again.');
    } finally {
      savingEditRef.current = false;
      setSavingEdit(false);
    }
  }, [
    cleanupReplacementPhoto,
    editingCatch,
    editDraft,
    replacementImageUrl,
    replacementPhotoCleanup,
    savingEdit,
    uploadingPhoto,
  ]);

  // Delete a single catch by id
  const deleteCatch = useCallback(
    (id: number) => {
      Alert.alert('Delete Catch', 'Remove this catch from your log?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setCatches((prev) => prev.filter((c) => c.id !== id));
            try {
              const res = await authFetch(
                `${process.env.EXPO_PUBLIC_APP_URL}/api/catches?id=${id}`,
                {
                  method: 'DELETE',
                }
              );
              if (!res.ok) {
                throw new Error(`Delete failed: ${res.status}`);
              }
            } catch (e) {
              console.error('deleteCatch error:', e);
              fetchCatches();
            }
          },
        },
      ]);
    },
    [fetchCatches]
  );

  // Clear all catches for the current user
  const clearAllCatches = useCallback(() => {
    if (catches.length === 0 || !auth?.user?.id) return;
    Alert.alert(
      'Clear All Catches',
      'This will permanently delete all your catches. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            setCatches([]);
            try {
              const res = await authFetch(
                `${process.env.EXPO_PUBLIC_APP_URL}/api/catches?userId=${auth.user.id}`,
                { method: 'DELETE' }
              );
              if (!res.ok) {
                throw new Error(`Clear all failed: ${res.status}`);
              }
            } catch (e) {
              console.error('clearAllCatches error:', e);
              fetchCatches();
            }
          },
        },
      ]
    );
  }, [catches.length, auth?.user?.id, fetchCatches]);

  // Auth gate — shown when not signed in
  const AuthGate = () => (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 }}>
      <View
        style={{
          backgroundColor: 'rgba(8,20,45,0.85)',
          borderRadius: 20,
          padding: 32,
          alignItems: 'center',
          borderWidth: 1,
          borderColor: colors.cardBorder,
          width: '100%',
        }}
      >
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: 'rgba(45,212,191,0.12)',
            borderWidth: 2,
            borderColor: 'rgba(45,212,191,0.35)',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 18,
          }}
        >
          <Fish size={32} color={colors.teal} />
        </View>
        <Text
          style={{
            fontSize: 20,
            fontWeight: '800',
            color: colors.cardText,
            marginBottom: 8,
            textAlign: 'center',
          }}
        >
          Sign In to See Your Catches
        </Text>
        <Text
          style={{
            fontSize: 13,
            color: colors.cardTextMuted,
            textAlign: 'center',
            lineHeight: 20,
            marginBottom: 24,
          }}
        >
          Your catch log is linked to your account so your records are saved securely and never
          lost.
        </Text>
        <TouchableOpacity
          onPress={() => signIn()}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: '#0D9488',
            borderRadius: 999,
            paddingHorizontal: 28,
            paddingVertical: 14,
            width: '100%',
            justifyContent: 'center',
            marginBottom: 10,
            shadowColor: '#2DD4BF',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.35,
            shadowRadius: 10,
            elevation: 5,
          }}
        >
          <LogIn size={16} color="#FFF" />
          <Text style={{ color: colors.cardText, fontWeight: '800', fontSize: 15 }}>Sign In</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => signUp()}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: 'rgba(255,255,255,0.08)',
            borderRadius: 999,
            paddingHorizontal: 28,
            paddingVertical: 14,
            width: '100%',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.cardBorder,
          }}
        >
          <UserPlus size={16} color={colors.teal} />
          <Text style={{ color: colors.teal, fontWeight: '800', fontSize: 15 }}>Create Account</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // Pro gate — shown when signed in but not subscribed
  const ProGate = () => (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 }}>
      <View
        style={{
          backgroundColor: 'rgba(8,20,45,0.92)',
          borderRadius: 24,
          padding: 32,
          alignItems: 'center',
          borderWidth: 1.5,
          borderColor: 'rgba(245,158,11,0.55)',
          width: '100%',
          shadowColor: '#F59E0B',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.3,
          shadowRadius: 24,
          elevation: 10,
        }}
      >
        <Image
          source={{ uri: PRO_BADGE_URL }}
          style={{ width: 80, height: 80, marginBottom: 18 }}
          contentFit="contain"
        />
        <Text
          style={{
            fontSize: 22,
            fontWeight: '900',
            color: '#FCD34D',
            textAlign: 'center',
            letterSpacing: 0.5,
            textShadowColor: 'rgba(245,158,11,0.6)',
            textShadowOffset: { width: 0, height: 0 },
            textShadowRadius: 12,
            marginBottom: 6,
          }}
        >
          Reel-Smart Pro
        </Text>
        <Text
          style={{
            fontSize: 14,
            fontWeight: '700',
            color: colors.cardText,
            marginBottom: 12,
            textAlign: 'center',
          }}
        >
          Catch Log
        </Text>
        <Text
          style={{
            fontSize: 13,
            color: colors.cardTextMuted,
            textAlign: 'center',
            lineHeight: 20,
            marginBottom: 18,
          }}
        >
          Upgrade to Reel-Smart Pro to access your full catch log with photos, stats, filters, and
          sharing.
        </Text>
        {/* Plan hint row */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 18, width: '100%' }}>
          {[
            { label: 'Monthly', sub: 'Flexible' },
            { label: 'Annual', sub: 'Best value' },
          ].map((plan) => (
            <View
              key={plan.label}
              style={{
                flex: 1,
                backgroundColor:
                  plan.label === 'Annual' ? 'rgba(245,158,11,0.15)' : 'rgba(255,255,255,0.06)',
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
                  color: plan.label === 'Annual' ? '#FCD34D' : '#fff',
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
          <Text style={{ color: '#FCD34D', fontWeight: '900', fontSize: 15, letterSpacing: 0.3 }}>
            Choose Your Plan
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // Show nothing while auth is loading to prevent flicker
  const showAuthGate = isReady && !isAuthenticated;
  const showProGate = isReady && isAuthenticated && !isSubscribed;

  // Grid card (compact)
  const renderGridCard = ({ item }: { item: any }) => {
    const isSalt = item.water_type === 'Saltwater';
    return (
      <View
        style={{
          flex: 1,
          margin: 5,
          backgroundColor: colors.card,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          overflow: 'hidden',
        }}
      >
        <Image
          source={{ uri: item.image_url }}
          style={{ width: '100%', height: 110 }}
          contentFit="cover"
        />
        <View
          style={{
            position: 'absolute',
            top: 6,
            right: 6,
            backgroundColor: isSalt ? 'rgba(37,99,235,0.7)' : 'rgba(5,150,105,0.7)',
            borderRadius: 999,
            paddingHorizontal: 6,
            paddingVertical: 2,
          }}
        >
          <Text style={{ fontSize: 8, fontWeight: '700', color: '#fff' }}>
            {isSalt ? 'SALT' : 'FRESH'}
          </Text>
        </View>
        <View style={{ padding: 8 }}>
          <Text style={{ fontSize: 12, fontWeight: '800', color: colors.cardText }} numberOfLines={1}>
            {item.species}
          </Text>
          <Text style={{ fontSize: 10, color: colors.teal, marginTop: 2 }}>
            {item.estimated_length_in}" · {item.estimated_weight_lb} lbs
          </Text>
          <Text style={{ fontSize: 9, color: 'rgba(255,255,255,0.35)', marginTop: 2 }}>
            {item.created_at ? format(new Date(item.created_at), 'MMM d') : ''}
          </Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Edit ${item.species}`}
              onPress={() => openEditCatch(item)}
              style={{
                flex: 1,
                backgroundColor: 'rgba(45,212,191,0.15)',
                borderRadius: 6,
                paddingVertical: 4,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: 'rgba(45,212,191,0.3)',
              }}
            >
              <Pencil size={11} color={colors.teal} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShareItem(item)}
              style={{
                flex: 1,
                backgroundColor: 'rgba(45,212,191,0.15)',
                borderRadius: 6,
                paddingVertical: 4,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: 'rgba(45,212,191,0.3)',
              }}
            >
              <Share2 size={11} color={colors.teal} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => deleteCatch(item.id)}
              style={{
                flex: 1,
                backgroundColor: 'rgba(248,113,113,0.12)',
                borderRadius: 6,
                paddingVertical: 4,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: 'rgba(248,113,113,0.25)',
              }}
            >
              <Trash2 size={11} color="#F87171" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.bg, { backgroundColor: colors.bg }]}>
      {isDark ? (
        <>
          <Image source={UNDERWATER_BG} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" pointerEvents="none" />
          <View style={[StyleSheet.absoluteFill, styles.overlay]} pointerEvents="none" />
          <RisingBubbles />
        </>
      ) : <CoralBackground />}

      {/* Header — no logo on premium screens */}
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 16 }}>
        {/* Title + PRO badge + Clear All */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={[styles.pageTitle, { color: colors.text, textShadowColor: 'transparent' }]}>My Catches</Text>
          {isSubscribed && (
            <Image
              source={{ uri: PRO_BADGE_URL }}
              style={{ width: 20, height: 20 }}
              contentFit="contain"
            />
          )}
          {isAuthenticated && isSubscribed && (
            <View style={{ flexDirection: 'row', gap: 6, marginLeft: 'auto' }}>
              {/* Layout toggle */}
              <TouchableOpacity
                onPress={() => setSetting('catchLogLayout', isGrid ? 'list' : 'grid')}
                style={{
                  backgroundColor: 'rgba(45,212,191,0.15)',
                  borderRadius: 8,
                  paddingHorizontal: 8,
                  paddingVertical: 5,
                  borderWidth: 1,
                  borderColor: 'rgba(45,212,191,0.4)',
                }}
              >
                <Text style={{ fontSize: 11, color: colors.teal, fontWeight: '700' }}>
                  {isGrid ? '☰ List' : '⊞ Grid'}
                </Text>
              </TouchableOpacity>
              {catches.length > 0 && (
                <TouchableOpacity
                  onPress={clearAllCatches}
                  style={{
                    backgroundColor: 'rgba(248,113,113,0.15)',
                    borderRadius: 8,
                    paddingHorizontal: 8,
                    paddingVertical: 5,
                    borderWidth: 1,
                    borderColor: 'rgba(248,113,113,0.4)',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Trash2 size={11} color="#F87171" />
                  <Text style={{ fontSize: 11, color: '#F87171', fontWeight: '700' }}>Clear</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Stats — only show when signed in and subscribed */}
        {isAuthenticated && isSubscribed && (
          <>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              {[
                { label: 'Total', value: stats.total.toString() },
                { label: 'Freshwater', value: stats.fresh.toString() },
                { label: 'Saltwater', value: stats.salt.toString() },
                {
                  label: 'Heaviest',
                  value: stats.heaviest ? `${stats.heaviest.estimated_weight_lb} lb` : '—',
                },
              ].map((s) => (
                <View
                  key={s.label}
                  style={{
                    flex: 1,
                    backgroundColor: colors.inputBg,
                    borderRadius: 10,
                    padding: 10,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: colors.cardBorder,
                  }}
                >
                  <Text style={{ color: colors.cardText, fontSize: 16, fontWeight: '800' }}>{s.value}</Text>
                  <Text
                    style={{
                      color: colors.teal,
                      fontSize: 8,
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      marginTop: 2,
                      letterSpacing: 0.5,
                    }}
                  >
                    {s.label}
                  </Text>
                </View>
              ))}
            </View>

            {/* Sort chips */}
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
              <Text
                style={{
                  color: 'rgba(255,255,255,0.35)',
                  fontSize: 11,
                  alignSelf: 'center',
                  marginRight: 2,
                }}
              >
                Sort:
              </Text>
              {(
                [
                  ['date', '📅 Date'],
                  ['species', '🐟 Species'],
                  ['weight', '⚖️ Weight'],
                ] as const
              ).map(([val, label]) => (
                <TouchableOpacity
                  key={val}
                  onPress={() => setSetting('catchLogSortBy', val)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    borderWidth: 1,
                    backgroundColor:
                      catchLogSortBy === val ? colors.filterChipActive : colors.filterChip,
                    borderColor: catchLogSortBy === val ? colors.teal : 'rgba(255,255,255,0.15)',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: catchLogSortBy === val ? colors.teal : 'rgba(255,255,255,0.4)',
                    }}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </View>

      {/* Gate: auth first, then pro, then content */}
      {!isReady ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator color={colors.teal} size="large" />
        </View>
      ) : showAuthGate ? (
        <AuthGate />
      ) : showProGate ? (
        <ProGate />
      ) : (
        <>
          {/* Search + filter toggle row */}
          <View
            style={{
              flexDirection: 'row',
              marginHorizontal: 16,
              marginBottom: 10,
              gap: 10,
              alignItems: 'center',
            }}
          >
            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: colors.inputBg,
                borderRadius: 10,
                paddingHorizontal: 12,
                borderWidth: 1,
                borderColor: colors.cardBorder,
                height: 40,
              }}
            >
              <Search size={14} color="rgba(255,255,255,0.4)" />
              <TextInput
                value={speciesSearch}
                onChangeText={setSpeciesSearch}
                placeholder="Search species…"
                placeholderTextColor="rgba(255,255,255,0.3)"
                style={{ flex: 1, color: colors.cardText, marginLeft: 8, fontSize: 14, height: 40 }}
              />
              {speciesSearch.length > 0 && (
                <TouchableOpacity onPress={() => setSpeciesSearch('')}>
                  <X size={14} color="rgba(255,255,255,0.4)" />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity
              onPress={() => setShowFilters((p) => !p)}
              style={{
                backgroundColor:
                  activeFilterCount > 0 ? 'rgba(45,212,191,0.25)' : 'rgba(8,20,45,0.65)',
                borderRadius: 10,
                width: 40,
                height: 40,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: activeFilterCount > 0 ? colors.teal : cardBorder,
              }}
            >
              <SlidersHorizontal
                size={16}
                color={activeFilterCount > 0 ? colors.teal : 'rgba(255,255,255,0.5)'}
              />
              {activeFilterCount > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: -4,
                    right: -4,
                    backgroundColor: colors.teal,
                    borderRadius: 999,
                    width: 16,
                    height: 16,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 9, fontWeight: '800', color: '#08142D' }}>
                    {activeFilterCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Expanded filter panel */}
          {showFilters && (
            <View
              style={{
                marginHorizontal: 16,
                marginBottom: 10,
                backgroundColor: 'rgba(8,20,45,0.8)',
                borderRadius: 12,
                padding: 14,
                borderWidth: 1,
                borderColor: colors.cardBorder,
                gap: 12,
              }}
            >
              <View>
                <Text style={styles.filterLabel}>Water Type</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                  {(['All', 'Freshwater', 'Saltwater'] as WaterFilter[]).map((f) => (
                    <TouchableOpacity
                      key={f}
                      onPress={() => setWaterFilter(f)}
                      style={[styles.filterChip, waterFilter === f && styles.filterChipActive]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: waterFilter === f ? colors.teal : 'rgba(255,255,255,0.45)',
                        }}
                      >
                        {f}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View>
                <Text style={styles.filterLabel}>Date Range</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                  {(['All', 'Today', 'This Week', 'This Month'] as DateRange[]).map((d) => (
                    <TouchableOpacity
                      key={d}
                      onPress={() => setDateFilter(d)}
                      style={[styles.filterChip, dateFilter === d && styles.filterChipActive]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: dateFilter === d ? colors.teal : 'rgba(255,255,255,0.45)',
                        }}
                      >
                        {d}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              {activeFilterCount > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setWaterFilter('All');
                    setDateFilter('All');
                    setSpeciesSearch('');
                  }}
                  style={{
                    alignSelf: 'flex-start',
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: 'rgba(248,113,113,0.4)',
                    backgroundColor: 'rgba(248,113,113,0.12)',
                  }}
                >
                  <Text style={{ fontSize: 11, color: '#F87171', fontWeight: '700' }}>
                    Clear All Filters
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {loading ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <ActivityIndicator color={colors.teal} size="large" />
            </View>
          ) : loadError ? (
            <View
              style={{
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                padding: 32,
                margin: 20,
                borderRadius: 18,
                borderWidth: 1,
                borderColor: colors.cardBorder,
                backgroundColor: colors.card,
              }}
            >
              <Text
                accessibilityRole="alert"
                style={{
                  color: colors.cardText,
                  fontSize: 16,
                  lineHeight: 23,
                  fontWeight: '700',
                  textAlign: 'center',
                }}
              >
                {loadError.message}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={loadError.requiresSignIn ? 'Sign in again' : 'Retry loading catches'}
                onPress={loadError.requiresSignIn ? signIn : fetchCatches}
                style={{
                  backgroundColor: colors.filterChipActive,
                  borderRadius: 999,
                  paddingHorizontal: 24,
                  paddingVertical: 12,
                  marginTop: 20,
                  borderWidth: 1,
                  borderColor: colors.cardBorder,
                }}
              >
                <Text style={{ color: colors.cardText, fontWeight: '800', fontSize: 14 }}>
                  {loadError.requiresSignIn ? 'Sign In Again' : 'Try Again'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : filtered.length === 0 ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 }}>
              <Fish size={48} color="rgba(45,212,191,0.5)" />
              <Text
                style={{
                  color: colors.cardTextMuted,
                  fontSize: 16,
                  fontWeight: '700',
                  marginTop: 16,
                  textAlign: 'center',
                }}
              >
                {catches.length === 0 ? 'No catches logged yet' : 'No catches match your filters'}
              </Text>
              {catches.length === 0 && (
                <TouchableOpacity
                  onPress={() => router.push('/(tabs)/identify' as any)}
                  style={{
                    backgroundColor: 'rgba(13,148,136,0.5)',
                    borderRadius: 999,
                    paddingHorizontal: 24,
                    paddingVertical: 12,
                    marginTop: 20,
                    borderWidth: 1,
                    borderColor: colors.cardBorder,
                  }}
                >
                  <Text style={{ color: colors.cardText, fontWeight: '700', fontSize: 14 }}>
                    Identify a Fish
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <FlatList
              key={isGrid ? 'grid' : 'list'}
              data={filtered}
              keyExtractor={(item) => item.id?.toString()}
              numColumns={isGrid ? 2 : 1}
              contentContainerStyle={{
                paddingHorizontal: isGrid ? 11 : 16,
                paddingBottom: insets.bottom + 90,
              }}
              renderItem={
                isGrid
                  ? renderGridCard
                  : ({ item }) => {
                      const isSalt = item.water_type === 'Saltwater';
                      return (
                        <View
                          style={[
                            styles.card,
                            { backgroundColor: colors.card, borderColor: colors.cardBorder, marginBottom: 14, overflow: 'hidden', padding: 0 },
                          ]}
                        >
                          <View style={{ flexDirection: 'row' }}>
                            <Image
                              source={{ uri: item.image_url }}
                              style={{ width: 110, height: 118 }}
                              contentFit="cover"
                            />
                            <View style={{ flex: 1, padding: 12 }}>
                              <View
                                style={{
                                  flexDirection: 'row',
                                  justifyContent: 'space-between',
                                  alignItems: 'flex-start',
                                }}
                              >
                                <Text
                                  style={{
                                    fontSize: 16,
                                    fontWeight: '800',
                                    color: colors.cardText,
                                    flex: 1,
                                    marginRight: 6,
                                  }}
                                  numberOfLines={1}
                                >
                                  {item.species}
                                </Text>
                                <View
                                  style={{
                                    backgroundColor: isSalt
                                      ? 'rgba(37,99,235,0.3)'
                                      : 'rgba(5,150,105,0.3)',
                                    borderRadius: 999,
                                    paddingHorizontal: 8,
                                    paddingVertical: 2,
                                    borderWidth: 1,
                                    borderColor: isSalt
                                      ? 'rgba(59,130,246,0.4)'
                                      : 'rgba(52,211,153,0.4)',
                                  }}
                                >
                                  <Text
                                    style={{
                                      fontSize: 9,
                                      fontWeight: '700',
                                      color: isSalt ? '#38BDF8' : '#34D399',
                                    }}
                                  >
                                    {isSalt ? 'SALT' : 'FRESH'}
                                  </Text>
                                </View>
                              </View>
                              <View style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                  <Ruler size={12} color={colors.teal} />
                                  <Text
                                    style={{
                                      fontSize: 12,
                                      color: colors.cardText,
                                      fontWeight: '600',
                                      marginLeft: 4,
                                    }}
                                  >
                                    {item.estimated_length_in}"
                                  </Text>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                  <Weight size={12} color={colors.teal} />
                                  <Text
                                    style={{
                                      fontSize: 12,
                                      color: colors.cardText,
                                      fontWeight: '600',
                                      marginLeft: 4,
                                    }}
                                  >
                                    {item.estimated_weight_lb} lbs
                                  </Text>
                                </View>
                              </View>
                              <View
                                style={{ flexDirection: 'row', alignItems: 'center', marginTop: 5 }}
                              >
                                <Calendar size={11} color="rgba(255,255,255,0.4)" />
                                <Text
                                  style={{
                                    fontSize: 11,
                                    color: colors.cardTextMuted,
                                    marginLeft: 4,
                                  }}
                                >
                                  {item.created_at
                                    ? format(new Date(item.created_at), 'MMM d, yyyy')
                                    : 'Unknown'}
                                </Text>
                              </View>
                              {item.latitude && (
                                <View
                                  style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    marginTop: 3,
                                  }}
                                >
                                  <MapPin size={11} color="rgba(255,255,255,0.4)" />
                                  <Text
                                    style={{
                                      fontSize: 11,
                                      color: colors.cardTextMuted,
                                      marginLeft: 4,
                                    }}
                                  >
                                    {parseFloat(item.latitude).toFixed(3)},{' '}
                                    {parseFloat(item.longitude).toFixed(3)}
                                  </Text>
                                </View>
                              )}
                              <TouchableOpacity
                                accessibilityRole="button"
                                accessibilityLabel={`Edit ${item.species}`}
                                onPress={() => openEditCatch(item)}
                                style={{
                                  marginTop: 8,
                                  alignSelf: 'flex-start',
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  backgroundColor: 'rgba(45,212,191,0.15)',
                                  borderRadius: 999,
                                  paddingHorizontal: 10,
                                  paddingVertical: 4,
                                  borderWidth: 1,
                                  borderColor: 'rgba(45,212,191,0.35)',
                                  gap: 4,
                                }}
                              >
                                <Pencil size={11} color={colors.teal} />
                                <Text style={{ fontSize: 11, color: colors.teal, fontWeight: '700' }}>
                                  Edit
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => setShareItem(item)}
                                style={{
                                  marginTop: 8,
                                  alignSelf: 'flex-start',
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  backgroundColor: 'rgba(45,212,191,0.15)',
                                  borderRadius: 999,
                                  paddingHorizontal: 10,
                                  paddingVertical: 4,
                                  borderWidth: 1,
                                  borderColor: 'rgba(45,212,191,0.35)',
                                  gap: 4,
                                }}
                              >
                                <Share2 size={11} color={colors.teal} />
                                <Text style={{ fontSize: 11, color: colors.teal, fontWeight: '700' }}>
                                  Share
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => deleteCatch(item.id)}
                                style={{
                                  marginTop: 4,
                                  alignSelf: 'flex-start',
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  backgroundColor: 'rgba(248,113,113,0.12)',
                                  borderRadius: 999,
                                  paddingHorizontal: 10,
                                  paddingVertical: 4,
                                  borderWidth: 1,
                                  borderColor: 'rgba(248,113,113,0.3)',
                                  gap: 4,
                                }}
                              >
                                <Trash2 size={11} color="#F87171" />
                                <Text style={{ fontSize: 11, color: '#F87171', fontWeight: '700' }}>
                                  Delete
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      );
                    }
              }
            />
          )}
        </>
      )}

      {/* Share Card Modal */}
      <ShareCardModal item={shareItem} visible={!!shareItem} onClose={() => setShareItem(null)} />

      {/* Edit Catch Modal */}
      <Modal
        visible={!!editingCatch}
        animationType="slide"
        transparent
        onRequestClose={closeEditCatch}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.editSheet, { backgroundColor: colors.card, borderColor: colors.cardBorder, paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.editHeader}>
              <View>
                <Text style={[styles.editTitle, { color: colors.cardText }]}>Edit Catch</Text>
                <Text style={[styles.editSubtitle, { color: colors.cardTextMuted }]}>Update the details in your catch log.</Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Close edit form"
                onPress={closeEditCatch}
                disabled={savingEdit || uploadingPhoto}
                style={[styles.editCloseButton, { backgroundColor: colors.inputBg, borderColor: colors.cardBorder }]}
              >
                <X size={18} color="#FFF" />
              </TouchableOpacity>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 12 }}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.editLabel}>Catch photo</Text>
              <View style={styles.editPhotoRow}>
                <Image
                  source={{ uri: replacementImageUrl ?? editingCatch?.image_url }}
                  style={styles.editPhotoPreview}
                  contentFit="cover"
                />
                <View style={{ flex: 1, gap: 8 }}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Replace catch photo"
                    onPress={() => replaceCatchPhoto('library')}
                    disabled={savingEdit || uploadingPhoto}
                    style={[
                      styles.editPhotoButton,
                      (savingEdit || uploadingPhoto) && { opacity: 0.65 },
                    ]}
                  >
                    {uploadingPhoto ? (
                      <ActivityIndicator color={colors.teal} size="small" />
                    ) : (
                      <Upload size={16} color={colors.teal} />
                    )}
                    <Text style={{ color: colors.teal, fontWeight: '700', fontSize: 13 }}>
                      {uploadingPhoto ? 'Uploading photo…' : 'Photo Library'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Take replacement photo"
                    onPress={() => replaceCatchPhoto('camera')}
                    disabled={savingEdit || uploadingPhoto}
                    style={[
                      styles.editPhotoButton,
                      (savingEdit || uploadingPhoto) && { opacity: 0.65 },
                    ]}
                  >
                    {uploadingPhoto ? (
                      <ActivityIndicator color={colors.teal} size="small" />
                    ) : (
                      <Camera size={16} color={colors.teal} />
                    )}
                    <Text style={{ color: colors.teal, fontWeight: '700', fontSize: 13 }}>
                      Take Photo
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
              {replacementImageUrl ? (
                <Text style={styles.editPhotoHint}>
                  New photo selected. Save changes to apply it.
                </Text>
              ) : null}

              <Text style={styles.editLabel}>Species</Text>
              <TextInput
                value={editDraft.species}
                onChangeText={(species) => setEditDraft((current) => ({ ...current, species }))}
                placeholder="Species name"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="words"
                style={[styles.editInput, { backgroundColor: colors.inputBg, color: colors.cardText, borderColor: colors.cardBorder }]}
              />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.editLabel}>Length (inches)</Text>
                  <TextInput
                    value={editDraft.estimated_length_in}
                    onChangeText={(estimated_length_in) =>
                      setEditDraft((current) => ({ ...current, estimated_length_in }))
                    }
                    placeholder="e.g. 18"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                    style={[styles.editInput, { backgroundColor: colors.inputBg, color: colors.cardText, borderColor: colors.cardBorder }]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.editLabel}>Weight (pounds)</Text>
                  <TextInput
                    value={editDraft.estimated_weight_lb}
                    onChangeText={(estimated_weight_lb) =>
                      setEditDraft((current) => ({ ...current, estimated_weight_lb }))
                    }
                    placeholder="e.g. 3.5"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                    style={[styles.editInput, { backgroundColor: colors.inputBg, color: colors.cardText, borderColor: colors.cardBorder }]}
                  />
                </View>
              </View>

              <Text style={styles.editLabel}>Water type</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                {(['Freshwater', 'Saltwater'] as const).map((waterType) => {
                  const selected = editDraft.water_type === waterType;
                  return (
                    <TouchableOpacity
                      key={waterType}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() =>
                        setEditDraft((current) => ({ ...current, water_type: waterType }))
                      }
                      style={[styles.editWaterType, selected && styles.editWaterTypeSelected]}
                    >
                      <Text
                        style={{
                          color: selected ? colors.teal : 'rgba(255,255,255,0.65)',
                          fontWeight: '700',
                          fontSize: 13,
                        }}
                      >
                        {waterType}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.editLabel}>Location name</Text>
              <TextInput
                value={editDraft.location_name}
                onChangeText={(location_name) =>
                  setEditDraft((current) => ({ ...current, location_name }))
                }
                placeholder="Optional"
                placeholderTextColor={colors.textMuted}
                style={[styles.editInput, { backgroundColor: colors.inputBg, color: colors.cardText, borderColor: colors.cardBorder }]}
              />

              {!!editError && (
                <Text accessibilityRole="alert" style={styles.editError}>
                  {editError}
                </Text>
              )}

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                <TouchableOpacity
                  onPress={closeEditCatch}
                  disabled={savingEdit || uploadingPhoto}
                  style={[styles.editActionButton, styles.editCancelButton]}
                >
                  <Text style={{ color: colors.cardText, fontWeight: '700' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={saveCatchEdit}
                  disabled={savingEdit || uploadingPhoto}
                  style={[
                    styles.editActionButton,
                    styles.editSaveButton,
                    (savingEdit || uploadingPhoto) && { opacity: 0.65 },
                  ]}
                >
                  {savingEdit ? (
                    <ActivityIndicator color="#041923" size="small" />
                  ) : (
                    <Text style={{ color: '#041923', fontWeight: '800' }}>Save Changes</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Upgrade sheet */}
      <UpgradeSheet
        visible={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        featureTitle="Unlock Catch Log"
      />

      <BottomNavBar />
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#040B1C' },
  overlay: { backgroundColor: 'rgba(4, 11, 28, 0.52)' },
  pageTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  card: {
    backgroundColor: cardBg,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: cardBorder,
  },
  filterLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: tealLight,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  filterChipActive: {
    borderColor: tealLight,
    backgroundColor: 'rgba(45,212,191,0.18)',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(4,11,28,0.85)',
    justifyContent: 'flex-end',
  },
  shareSheet: {
    backgroundColor: 'rgba(8,20,45,0.98)',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: cardBorder,
  },
  editSheet: {
    backgroundColor: 'rgba(8,20,45,0.98)',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: cardBorder,
    maxHeight: '88%',
  },
  editHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  editTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '800',
  },
  editSubtitle: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    marginTop: 3,
  },
  editCloseButton: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 999,
    padding: 8,
    borderWidth: 1,
    borderColor: cardBorder,
  },
  editLabel: {
    color: tealLight,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  editInput: {
    color: '#FFF',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: cardBorder,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 14,
  },
  editPhotoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  editPhotoPreview: {
    width: 72,
    height: 72,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  editPhotoButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.4)',
    backgroundColor: 'rgba(45,212,191,0.12)',
  },
  editPhotoHint: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    marginTop: -6,
    marginBottom: 12,
  },
  editWaterType: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  editWaterTypeSelected: {
    borderColor: tealLight,
    backgroundColor: 'rgba(45,212,191,0.15)',
  },
  editError: {
    color: '#FCA5A5',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 8,
  },
  editActionButton: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editCancelButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  editSaveButton: {
    backgroundColor: tealLight,
  },
  shareCard: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: cardBorder,
    marginBottom: 16,
  },
  shareBtn: {
    backgroundColor: 'rgba(13,148,136,0.7)',
    borderRadius: 999,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: tealLight,
  },
});
