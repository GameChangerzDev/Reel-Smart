import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
  ActivityIndicator,
  Animated,
  Share,
  Linking,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  Edit3,
  Check,
  LogIn,
  Trash2,
  Camera,
  LogOut,
  Waves,
  Anchor,
  BookOpen,
  Clock,
  X,
  Fish,
  MapPin,
  Share2,
  ChevronRight,
  CreditCard,
  Bell,
  Ruler,
  RefreshCw,
  Settings as SettingsIcon,
  User,
  AtSign,
  Mail,
  Phone,
  Calendar,
  ShieldCheck,
  Compass,
  Navigation,
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/utils/auth/useAuth';
import { authFetch } from '@/utils/auth/getSession';
import useUpload from '@/utils/useUpload';
import BottomNavBar from '@/components/BottomNavBar';
import CoralBackground from '@/components/CoralBackground';
import RisingBubbles from '@/components/RisingBubbles';
import { useTheme } from '@/utils/useTheme';
import LogoBadge from '@/components/LogoBadge';
import KeyboardAvoidingAnimatedView from '@/components/KeyboardAvoidingAnimatedView';
import { useInAppPurchase } from '@/utils/iap';
import { useInAppPurchaseStore } from '@/utils/iap/store';
import { fetchSubscriptionStatus } from '@/utils/iap/useInAppPurchase';
import { useSettings } from '@/utils/useSettings';
import { ACHIEVEMENTS, getAchievementProgress } from '@/data/achievements';
import {
  AnglerProfile,
  EMPTY_PROFILE,
  EXPERIENCE_OPTIONS,
  STYLE_OPTIONS,
  TECHNIQUE_OPTIONS,
  WATER_OPTIONS,
  ProfileValidationErrors,
  computeFishingStats,
  mapApiProfile,
  validateProfileDraft,
} from '@/utils/profileHelpers';
import {
  AchievementsShowcaseCard,
  CatchHistoryCard,
  FishingStatsGrid,
  PROFILE_COLORS,
  ProfileFieldRow,
  SectionLabel,
} from '@/components/profile/ProfileSections';

const UNDERWATER_BG = require('../../assets/images/underwater-reef.jpg');
const PRO_BADGE_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;
const FB_PAGE_URL = 'https://www.facebook.com/profile.php?id=61593363863160';
const REEL_SMART_SHARE_URL = 'https://reelsmart.app';

export default function ProfileScreen() {
  const { isDark, colors } = useTheme();
  const tealLight = isDark ? PROFILE_COLORS.tealLight : colors.teal;
  const teal = colors.teal;
  const cardBg = colors.card;
  const cardBorder = colors.cardBorder;
  const gold = PROFILE_COLORS.gold;
  const goldLight = isDark ? PROFILE_COLORS.goldLight : '#8A5B00';
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { auth, signIn, signOut } = useAuth();
  const [upload, { loading: uploading }] = useUpload();
  const { isSubscribed, restorePurchases, isPurchasing } = useInAppPurchase();
  const { setIsSubscribed } = useInAppPurchaseStore();
  const { getSetting, setSetting, toggle } = useSettings();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [catches, setCatches] = useState<any[]>([]);
  const [locationStatus, setLocationStatus] = useState<'granted' | 'denied' | 'undetermined'>(
    'undetermined'
  );
  const [validationErrors, setValidationErrors] = useState<ProfileValidationErrors>({});
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [profile, setProfile] = useState<AnglerProfile>(EMPTY_PROFILE);
  const [draft, setDraft] = useState<AnglerProfile>(EMPTY_PROFILE);

  const signInFadeAnim = useRef(new Animated.Value(0)).current;
  const signInSlideAnim = useRef(new Animated.Value(30)).current;
  const headerFade = useRef(new Animated.Value(0)).current;

  const metricUnits = getSetting('metricUnits');

  useEffect(() => {
    if (!auth) {
      Animated.parallel([
        Animated.timing(signInFadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(signInSlideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
      ]).start();
    } else {
      signInFadeAnim.setValue(0);
      signInSlideAnim.setValue(30);
      Animated.timing(headerFade, { toValue: 1, duration: 500, useNativeDriver: true }).start();
    }
  }, [auth, signInFadeAnim, signInSlideAnim, headerFade]);

  const setDraftField = <K extends keyof AnglerProfile>(field: K, val: AnglerProfile[K]) => {
    setDraft((prev) => ({ ...prev, [field]: val }));
    setValidationErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const toggleTechnique = (technique: string) => {
    setDraft((prev) => {
      const exists = prev.preferred_techniques.includes(technique);
      return {
        ...prev,
        preferred_techniques: exists
          ? prev.preferred_techniques.filter((t) => t !== technique)
          : [...prev.preferred_techniques, technique],
      };
    });
  };

  const authUserId = auth?.user?.id;
  const authUserName = auth?.user?.name;
  const authUserImage = auth?.user?.image;

  const loadProfile = useCallback(async () => {
    if (!authUserId) return;
    setProfileLoading(true);
    try {
      const res = await authFetch(`${process.env.EXPO_PUBLIC_APP_URL}/api/angler-profile`);
      if (res.ok) {
        const data = await res.json();
        const mapped = mapApiProfile(data, authUserName ?? '', authUserImage ?? '');
        setProfile(mapped);
        setDraft(mapped);
        return;
      }
      const fallback = mapApiProfile(null, authUserName ?? '', authUserImage ?? '');
      setProfile(fallback);
      setDraft(fallback);
    } catch (err) {
      console.error('[Profile] loadProfile error:', err);
      const fallback = mapApiProfile(null, authUserName ?? '', authUserImage ?? '');
      setProfile(fallback);
      setDraft(fallback);
    } finally {
      setProfileLoading(false);
    }
  }, [authUserId, authUserName, authUserImage]);

  const checkLocationPermissionPassively = useCallback(async () => {
    try {
      const perm = await Location.getForegroundPermissionsAsync();
      if (perm.status === 'granted') setLocationStatus('granted');
      else if (perm.status === 'denied') setLocationStatus('denied');
      else setLocationStatus('undetermined');
    } catch {
      setLocationStatus('undetermined');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
      checkLocationPermissionPassively();
    }, [loadProfile, checkLocationPermissionPassively])
  );

  // Re-fetch when auth changes while screen remains mounted under the auth modal
  useEffect(() => {
    if (auth?.user?.id) {
      void loadProfile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth?.user?.id]);

  // Reload catches on focus so stats and history stay current
  useFocusEffect(
    useCallback(() => {
      if (!auth?.user?.id) {
        setCatches([]);
        return;
      }
      authFetch(`${process.env.EXPO_PUBLIC_APP_URL}/api/catches?userId=${auth.user.id}`)
        .then((r) => {
          if (!r.ok) throw new Error(`${r.status}`);
          return r.json();
        })
        .then((d) => {
          if (Array.isArray(d)) setCatches(d);
        })
        .catch((err) => console.warn('[Profile] loadCatches unavailable:', err));
    }, [auth?.user?.id])
  );

  useFocusEffect(
    useCallback(() => {
      if (!auth?.user?.id) return;
      fetchSubscriptionStatus(setIsSubscribed).catch(() => {});
    }, [auth?.user?.id, setIsSubscribed])
  );

  // ── Derived stats & achievements ───────────────────────────────────────────
  const stats = computeFishingStats(catches, metricUnits);
  const achievementResults = ACHIEVEMENTS.map((a) => ({
    ...a,
    ...getAchievementProgress(a, catches),
  }));
  const unlockedAchievements = achievementResults.filter((a) => a.done);
  const lockedAchievements = achievementResults.filter((a) => !a.done);
  const achievementPct =
    ACHIEVEMENTS.length > 0
      ? Math.round((unlockedAchievements.length / ACHIEVEMENTS.length) * 100)
      : 0;

  const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(' ').trim();
  const displayName = profile.display_name || fullName || auth?.user?.name || 'Angler';
  const avatarUrl = profile.avatar_url || auth?.user?.image || '';
  const currentAvatar = editing ? draft.avatar_url : avatarUrl;
  const initials =
    displayName
      .split(' ')
      .map((n: string) => (n && n[0] ? n[0] : ''))
      .filter(Boolean)
      .join('')
      .toUpperCase()
      .slice(0, 2) || '🎣';

  // ── Actions ────────────────────────────────────────────────────────────────
  const handleShareProfile = async () => {
    const catchesStr = stats.total > 0 ? `${stats.total} catches` : 'just getting started';
    const speciesStr = stats.species > 0 ? `, ${stats.species} species identified` : '';
    const achievementStr =
      unlockedAchievements.length > 0
        ? ` and ${unlockedAchievements.length} achievements unlocked`
        : '';
    try {
      await Share.share({
        message:
          `🎣 Check out ${displayName} on Reel-Smart!\n` +
          `${catchesStr}${speciesStr}${achievementStr}.\n\n` +
          `Download Reel-Smart — the ultimate fishing companion:\n${REEL_SMART_SHARE_URL}\n\n` +
          `Follow us on Facebook: ${FB_PAGE_URL}`,
        title: `${displayName}'s Reel-Smart Angler Profile`,
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenFacebook = async () => {
    const fbAppUrl = 'fb://profile/61593363863160';
    const canOpen = await Linking.canOpenURL(fbAppUrl).catch(() => false);
    if (canOpen) {
      await Linking.openURL(fbAppUrl);
    } else {
      await Linking.openURL(FB_PAGE_URL);
    }
  };

  const handlePickPhoto = async () => {
    if (Platform.OS !== 'android') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Photo permission needed',
          'Allow photo library access in device settings to upload a profile picture.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ]
        );
        return;
      }
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'] as any,
      allowsEditing: true,
      aspect: [1, 1] as [number, number],
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const uploadResult = await upload({
      reactNativeAsset: {
        uri: asset.uri,
        mimeType: asset.mimeType ?? 'image/jpeg',
        name: 'avatar.jpg',
      },
    });
    if (uploadResult.error) {
      setStatusBanner({ type: 'error', message: `Photo upload failed: ${uploadResult.error}` });
      return;
    }
    if (uploadResult.url) {
      setDraftField('avatar_url', uploadResult.url);
      setStatusBanner({ type: 'success', message: 'Photo uploaded. Tap Save changes to keep it.' });
    }
  };

  const handleRemovePhoto = () => {
    Alert.alert('Remove Profile Photo', 'Remove your profile photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          setDraftField('avatar_url', '');
          setStatusBanner({
            type: 'success',
            message: 'Photo removed. Tap Save changes to confirm.',
          });
        },
      },
    ]);
  };

  const handleSave = async () => {
    if (!auth?.jwt) {
      setStatusBanner({ type: 'error', message: 'You must be signed in to save your profile.' });
      return;
    }
    const validation = validateProfileDraft(draft);
    if (!validation.valid) {
      setValidationErrors(validation.errors);
      setStatusBanner({
        type: 'error',
        message: 'Please fix the highlighted fields before saving.',
      });
      return;
    }

    setSaving(true);
    setStatusBanner(null);
    try {
      const res = await authFetch(`${process.env.EXPO_PUBLIC_APP_URL}/api/angler-profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `Save failed (${res.status})`);
      }
      const saved = await res.json();
      const updated = mapApiProfile(saved, authUserName ?? '', authUserImage ?? '');
      setProfile(updated);
      setDraft(updated);
      setValidationErrors({});
      setEditing(false);
      setStatusBanner({ type: 'success', message: 'Profile changes saved.' });
    } catch (err: any) {
      console.error(err);
      setStatusBanner({
        type: 'error',
        message: err?.message || 'Could not save your profile. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setDraft(profile);
    setValidationErrors({});
    setStatusBanner(null);
    setEditing(false);
  };

  const handleLocationAction = async () => {
    if (locationStatus === 'undetermined') {
      const result = await Location.requestForegroundPermissionsAsync();
      setLocationStatus(result.status === 'granted' ? 'granted' : 'denied');
      if (result.status === 'granted') {
        setStatusBanner({ type: 'success', message: 'Location access enabled for fishing maps.' });
      }
      return;
    }
    await Linking.openSettings().catch(() => {
      Alert.alert('Settings unavailable', 'Open your device Settings app to manage location access.');
    });
  };

  const handleManageSubscription = async () => {
    if (Platform.OS === 'android') {
      await Linking.openURL(
        'https://play.google.com/store/account/subscriptions?sku=&package=com.createinc.a0d94811d4bed4c27812aa3eee4f367d1'
      ).catch(() =>
        Alert.alert('Unable to open subscriptions', 'Manage your subscription in Google Play.')
      );
      return;
    }
    if (Platform.OS === 'ios') {
      await Linking.openURL('https://apps.apple.com/account/subscriptions').catch(() =>
        Linking.openURL('itms-apps://apps.apple.com/account/subscriptions').catch(() =>
          Alert.alert('Unable to open subscriptions', 'Manage your subscription in the App Store.')
        )
      );
      return;
    }
    router.push('/settings' as any);
  };

  const handleRestorePurchases = async () => {
    setStatusBanner(null);
    try {
      const result = await restorePurchases();
      if (result?.success) {
        setStatusBanner({
          type: 'success',
          message: 'Your Reel-Smart Pro subscription has been restored.',
        });
      } else if (result?.error) {
        setStatusBanner({
          type: 'error',
          message:
            Platform.OS === 'android'
              ? 'Could not connect to Google Play Billing to restore purchases. Please try again.'
              : 'Could not restore purchases. Please try again.',
        });
      } else {
        setStatusBanner({
          type: 'error',
          message: 'No active store purchase was found for this account.',
        });
      }
    } catch (error) {
      console.error('[Profile] restore purchases error:', error);
      setStatusBanner({
        type: 'error',
        message: 'Could not restore purchases. Please try again.',
      });
    }
  };

  const handleLogOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Reel-Smart?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          setSigningOut(true);
          try {
            await signOut();
          } finally {
            setSigningOut(false);
          }
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your profile, catches, and preferences. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Final Confirmation', 'Permanently delete your Reel-Smart account?', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Yes, Delete Forever',
                style: 'destructive',
                onPress: async () => {
                  setDeleting(true);
                  try {
                    const response = await fetch(
                      `${process.env.EXPO_PUBLIC_APP_URL}/api/delete-account`,
                      {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          ...(auth?.jwt ? { Authorization: `Bearer ${auth.jwt}` } : {}),
                        },
                      }
                    );
                    if (response.ok) {
                      await signOut();
                    } else {
                      throw new Error('Delete request failed');
                    }
                  } catch {
                    setStatusBanner({
                      type: 'error',
                      message: 'Failed to delete account. Please try again.',
                    });
                  } finally {
                    setDeleting(false);
                  }
                },
              },
            ]),
        },
      ]
    );
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // NOT AUTHENTICATED — full-screen sign-in hero
  // ─────────────────────────────────────────────────────────────────────────────
  if (!auth) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {isDark ? (
          <>
            <Image
              source={UNDERWATER_BG}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
              contentFit="cover"
              cachePolicy="memory-disk"
              pointerEvents="none"
            />
            <View
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(4, 11, 28, 0.58)',
              }}
              pointerEvents="none"
            />
            <RisingBubbles />
          </>
        ) : <CoralBackground />}
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Animated.View
            style={{
              opacity: signInFadeAnim,
              transform: [{ translateY: signInSlideAnim }],
              alignItems: 'center',
              paddingHorizontal: 28,
              width: '100%',
              maxWidth: 520,
            }}
          >
            <LogoBadge size={96} />
            <Text
              style={{
                color: '#FFFFFF',
                fontSize: 28,
                fontWeight: '900',
                textAlign: 'center',
                marginTop: 20,
                marginBottom: 8,
              }}
            >
              My Profile
            </Text>
            <Text
              style={{
                color: 'rgba(165,243,252,0.7)',
                fontSize: 14,
                textAlign: 'center',
                lineHeight: 21,
                marginBottom: 28,
              }}
            >
              Sign in to track your catches, sync your angler profile, and unlock achievements.
            </Text>

            <View
              style={{
                width: '100%',
                backgroundColor: 'rgba(8,20,45,0.88)',
                borderRadius: 22,
                borderWidth: 1.5,
                borderColor: cardBorder,
                padding: 22,
                alignItems: 'center',
                gap: 10,
              }}
            >
              {[
                { emoji: '🐟', text: 'Save unlimited catches with GPS & photos' },
                { emoji: '🏆', text: 'Unlock achievements as you fish' },
                { emoji: '📊', text: 'Track your personal bests & species' },
                { emoji: '🔄', text: 'Sync across all your devices' },
              ].map((item) => (
                <View
                  key={item.text}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    alignSelf: 'flex-start',
                  }}
                >
                  <Text style={{ fontSize: 18 }}>{item.emoji}</Text>
                  <Text
                    style={{
                      fontSize: 13,
                      color: 'rgba(255,255,255,0.75)',
                      flex: 1,
                      lineHeight: 18,
                    }}
                  >
                    {item.text}
                  </Text>
                </View>
              ))}

              <View
                style={{
                  height: 1,
                  backgroundColor: isDark ? 'rgba(45,212,191,0.18)' : '#D7EFEB',
                  width: '100%',
                  marginVertical: 4,
                }}
              />

              <TouchableOpacity
                onPress={() => signIn()}
                accessibilityRole="button"
                accessibilityLabel="Sign In"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  backgroundColor: teal,
                  borderRadius: 999,
                  paddingVertical: 16,
                  width: '100%',
                  minHeight: 50,
                }}
              >
                <LogIn size={19} color="#FFF" />
                <Text style={{ color: '#FFF', fontSize: 16, fontWeight: '800' }}>Sign In</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => signIn()}
                accessibilityRole="button"
                accessibilityLabel="Create Account"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  backgroundColor: isDark ? 'rgba(45,212,191,0.12)' : '#E4F3F1',
                  borderRadius: 999,
                  paddingVertical: 14,
                  width: '100%',
                  minHeight: 48,
                  borderWidth: 1.5,
                  borderColor: 'rgba(45,212,191,0.4)',
                }}
              >
                <Fish size={17} color={tealLight} />
                <Text style={{ color: tealLight, fontSize: 15, fontWeight: '700' }}>
                  Create Account
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={handleOpenFacebook}
              accessibilityRole="link"
              accessibilityLabel="Follow Reel-Smart on Facebook"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                marginTop: 20,
                paddingVertical: 10,
              }}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  backgroundColor: '#1877F2',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 15 }}>f</Text>
              </View>
              <Text style={{ color: 'rgba(165,243,252,0.55)', fontSize: 12 }}>
                Follow Reel-Smart on Facebook
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
        <BottomNavBar />
      </View>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // AUTHENTICATED — Pro Angler Profile
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {isDark ? (
        <>
          <Image
            source={UNDERWATER_BG}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            contentFit="cover"
            cachePolicy="memory-disk"
            pointerEvents="none"
          />
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(4, 11, 28, 0.56)',
            }}
            pointerEvents="none"
          />
          <RisingBubbles />
        </>
      ) : <CoralBackground />}

      {profileLoading ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 10,
            backgroundColor: isDark ? 'rgba(4, 11, 28, 0.6)' : 'rgba(242,247,248,0.82)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          pointerEvents="auto"
        >
          <ActivityIndicator size="large" color={tealLight} />
        </View>
      ) : null}

      <KeyboardAvoidingAnimatedView style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          contentContainerStyle={{
            paddingBottom: insets.bottom + (editing ? 168 : 112),
            alignItems: 'center',
          }}
        >
          <View style={{ width: '100%', maxWidth: 680 }}>
            {/* ── TOP HEADER ── */}
            <View
              style={{
                paddingTop: insets.top + 14,
                paddingHorizontal: 16,
                paddingBottom: 16,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 16,
                }}
              >
                <LogoBadge size={58} />

                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {!editing ? (
                    <TouchableOpacity
                      onPress={handleShareProfile}
                      accessibilityRole="button"
                      accessibilityLabel="Share angler profile"
                      style={{
                        backgroundColor: isDark ? 'rgba(45,212,191,0.12)' : '#E4F3F1',
                        borderRadius: 999,
                        minWidth: 44,
                        minHeight: 44,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 1,
                        borderColor: cardBorder,
                      }}
                    >
                      <Share2 size={17} color={tealLight} />
                    </TouchableOpacity>
                  ) : null}

                  {!editing ? (
                    <TouchableOpacity
                      onPress={() => {
                        setStatusBanner(null);
                        setEditing(true);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="Edit profile"
                      style={{
                        backgroundColor: colors.inputBg,
                        borderRadius: 999,
                        paddingHorizontal: 16,
                        minHeight: 44,
                        borderWidth: 1,
                        borderColor: cardBorder,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Edit3 size={16} color={colors.cardText} />
                      <Text style={{ color: colors.cardText, fontSize: 13, fontWeight: '700' }}>
                        Edit Profile
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      onPress={handleDiscard}
                      accessibilityRole="button"
                      accessibilityLabel="Discard edits"
                      style={{
                        backgroundColor: colors.inputBg,
                        borderRadius: 999,
                        paddingHorizontal: 14,
                        minHeight: 44,
                        borderWidth: 1,
                        borderColor: colors.cardBorder,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <X size={16} color={colors.cardTextMuted} />
                      <Text style={{ color: colors.cardText, fontSize: 13, fontWeight: '700' }}>
                        Discard
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <Text style={{ color: colors.text, fontSize: 26, fontWeight: '900' }}>Angler Profile</Text>
              <Text style={{ color: colors.textSub, fontSize: 13, marginTop: 2 }}>
                Your personal fishing log, gear preferences, and account settings
              </Text>
            </View>

            {/* ── STATUS BANNER ── */}
            {statusBanner ? (
              <View
                accessibilityRole="alert"
                style={{
                  marginHorizontal: 16,
                  marginBottom: 14,
                  borderRadius: 14,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  backgroundColor: statusBanner.type === 'success'
                    ? (isDark ? 'rgba(16, 185, 129, 0.18)' : '#EAF7EE')
                    : (isDark ? 'rgba(239, 68, 68, 0.18)' : '#FEF0EF'),
                  borderWidth: 1,
                  borderColor: statusBanner.type === 'success'
                    ? (isDark ? 'rgba(52, 211, 153, 0.45)' : '#A9D7B5')
                    : (isDark ? 'rgba(248, 113, 113, 0.45)' : '#E8B9B5'),
                }}
              >
                <Text
                  style={{
                    flex: 1,
                    color: statusBanner.type === 'success' ? (isDark ? '#6EE7B7' : '#166534') : (isDark ? '#FCA5A5' : '#B42318'),
                    fontSize: 13,
                    fontWeight: '600',
                  }}
                >
                  {statusBanner.message}
                </Text>
                <TouchableOpacity
                  onPress={() => setStatusBanner(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss message"
                  style={{ padding: 4 }}
                >
                  <X size={16} color={colors.cardTextMuted} />
                </TouchableOpacity>
              </View>
            ) : null}

            {/* ── 1. PROFILE HEADER CARD ── */}
            <View style={{ marginHorizontal: 16, marginBottom: 20 }}>
              <View
                style={{
                  backgroundColor: cardBg,
                  borderRadius: 20,
                  borderWidth: 1.5,
                  borderColor: editing ? 'rgba(245,158,11,0.55)' : cardBorder,
                  padding: 20,
                  alignItems: 'center',
                }}
              >
                <TouchableOpacity
                  onPress={editing ? handlePickPhoto : undefined}
                  activeOpacity={editing ? 0.75 : 1}
                  accessibilityRole={editing ? 'button' : 'image'}
                  accessibilityLabel={
                    editing ? 'Change profile photo' : `${displayName} profile photo`
                  }
                  style={{ position: 'relative', marginBottom: 14 }}
                >
                  <View
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: 48,
                      backgroundColor: 'rgba(13,148,136,0.45)',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 3,
                      borderColor: editing ? gold : isSubscribed ? goldLight : tealLight,
                      overflow: 'hidden',
                    }}
                  >
                    {uploading ? (
                      <ActivityIndicator color={tealLight} size="large" />
                    ) : currentAvatar ? (
                      <Image
                        source={{ uri: currentAvatar }}
                        style={{ width: '100%', height: '100%' }}
                        contentFit="cover"
                      />
                    ) : (
                      <Text style={{ color: '#FFF', fontSize: 34, fontWeight: '900' }}>
                        {initials}
                      </Text>
                    )}
                  </View>
                  {editing ? (
                    <View
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        right: 0,
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: gold,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 2,
                        borderColor: '#040B1C',
                      }}
                    >
                      <Camera size={15} color="#FFF" />
                    </View>
                  ) : null}
                </TouchableOpacity>

                {editing ? (
                  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                    <TouchableOpacity
                      onPress={handlePickPhoto}
                      disabled={uploading}
                      accessibilityRole="button"
                      accessibilityLabel={currentAvatar ? 'Change photo' : 'Upload photo'}
                      style={{
                        backgroundColor: isDark ? 'rgba(45,212,191,0.16)' : '#E4F3F1',
                        borderRadius: 999,
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        minHeight: 38,
                        justifyContent: 'center',
                        borderWidth: 1,
                        borderColor: cardBorder,
                      }}
                    >
                      <Text style={{ color: tealLight, fontSize: 12, fontWeight: '700' }}>
                        {uploading ? 'Uploading...' : currentAvatar ? 'Change Photo' : 'Upload Photo'}
                      </Text>
                    </TouchableOpacity>
                    {currentAvatar ? (
                      <TouchableOpacity
                        onPress={handleRemovePhoto}
                        disabled={uploading}
                        accessibilityRole="button"
                        accessibilityLabel="Remove profile photo"
                        style={{
                          backgroundColor: 'rgba(239,68,68,0.14)',
                          borderRadius: 999,
                          paddingHorizontal: 14,
                          paddingVertical: 8,
                          minHeight: 38,
                          justifyContent: 'center',
                          borderWidth: 1,
                          borderColor: 'rgba(248,113,113,0.35)',
                        }}
                      >
                        <Text style={{ color: isDark ? '#FCA5A5' : '#B42318', fontSize: 12, fontWeight: '700' }}>
                          Remove
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                ) : null}

                {editing ? (
                  <TextInput
                    value={draft.display_name}
                    onChangeText={(v) => setDraftField('display_name', v)}
                    placeholder="Angler display name"
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel="Angler display name"
                    style={{
                      color: colors.cardText,
                      fontSize: 20,
                      fontWeight: '800',
                      textAlign: 'center',
                      borderBottomWidth: 1.5,
                      borderColor: gold,
                      paddingBottom: 4,
                      minWidth: 220,
                    }}
                  />
                ) : (
                  <Text style={{ color: colors.cardText, fontSize: 22, fontWeight: '900', textAlign: 'center' }}>
                    {displayName}
                  </Text>
                )}

                {profile.username && !editing ? (
                  <Text style={{ color: tealLight, fontSize: 13, fontWeight: '700', marginTop: 3 }}>
                    @{profile.username.replace(/^@+/, '')}
                  </Text>
                ) : null}

                {auth.user?.email ? (
                  <Text style={{ color: colors.textSub, fontSize: 12, marginTop: 3 }}>
                    {auth.user.email}
                  </Text>
                ) : null}

                {isSubscribed ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      backgroundColor: 'rgba(245,158,11,0.16)',
                      borderRadius: 999,
                      paddingHorizontal: 13,
                      paddingVertical: 6,
                      borderWidth: 1.5,
                      borderColor: 'rgba(245,158,11,0.65)',
                      marginTop: 10,
                    }}
                  >
                    <Image
                      source={{ uri: PRO_BADGE_URL }}
                      style={{ width: 15, height: 15 }}
                      contentFit="contain"
                    />
                    <Text style={{ color: goldLight, fontSize: 11, fontWeight: '900' }}>
                      Reel-Smart Pro
                    </Text>
                  </View>
                ) : (
                  <View
                    style={{
                      backgroundColor: isDark ? 'rgba(45,212,191,0.12)' : '#E4F3F1',
                      borderRadius: 999,
                      paddingHorizontal: 12,
                      paddingVertical: 5,
                      marginTop: 10,
                      borderWidth: 1,
                      borderColor: 'rgba(45,212,191,0.3)',
                    }}
                  >
                    <Text style={{ color: tealLight, fontSize: 11, fontWeight: '700' }}>
                      🎣 Reel-Smart Angler
                    </Text>
                  </View>
                )}

                {!editing && profile.bio ? (
                  <Text
                    style={{
                      color: colors.cardText,
                      fontSize: 13,
                      textAlign: 'center',
                      lineHeight: 19,
                      marginTop: 12,
                      paddingHorizontal: 8,
                    }}
                  >
                    {profile.bio}
                  </Text>
                ) : null}
              </View>
            </View>

            {/* ── 2. FISHING STATS ── */}
            <View style={{ marginHorizontal: 16, marginBottom: 22 }}>
              <SectionLabel label="Fishing Stats" subtitle="Calculated from your saved catches" />
              <FishingStatsGrid stats={stats} />
            </View>

            {/* ── 3. CATCH HISTORY ── */}
            <View style={{ marginHorizontal: 16, marginBottom: 22 }}>
              <SectionLabel label="Catch History" />
              <CatchHistoryCard
                catches={catches}
                metricUnits={metricUnits}
                onOpenCatches={() => router.push('/catches' as any)}
              />
            </View>

            {/* ── 4. ANGLER DETAILS ── */}
            <View style={{ marginHorizontal: 16, marginBottom: 22 }}>
              <SectionLabel label="Angler Details" />
              <View
                style={{
                  backgroundColor: cardBg,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: editing ? 'rgba(245,158,11,0.45)' : cardBorder,
                  overflow: 'hidden',
                }}
              >
                <ProfileFieldRow
                  icon={<User size={16} color={tealLight} />}
                  label="First Name"
                  editing={editing}
                  value={profile.first_name}
                  draftValue={draft.first_name}
                  placeholder="First name"
                  onChangeText={(v) => setDraftField('first_name', v)}
                  autoCapitalize="words"
                />
                <ProfileFieldRow
                  icon={<User size={16} color={tealLight} />}
                  label="Last Name"
                  editing={editing}
                  value={profile.last_name}
                  draftValue={draft.last_name}
                  placeholder="Last name"
                  onChangeText={(v) => setDraftField('last_name', v)}
                  autoCapitalize="words"
                />
                <ProfileFieldRow
                  icon={<AtSign size={16} color={tealLight} />}
                  label="Username"
                  editing={editing}
                  value={profile.username ? `@${profile.username.replace(/^@+/, '')}` : ''}
                  draftValue={draft.username}
                  placeholder="e.g. captain_bass"
                  onChangeText={(v) => setDraftField('username', v)}
                  autoCapitalize="none"
                  errorText={validationErrors.username}
                />
                <ProfileFieldRow
                  icon={<Mail size={16} color={tealLight} />}
                  label="Email"
                  editing={editing}
                  value={auth.user?.email ?? ''}
                  readOnly
                  helperText="Account identifier used for passwordless email-code sign-in"
                />
                <ProfileFieldRow
                  icon={<Phone size={16} color={tealLight} />}
                  label="Phone"
                  editing={editing}
                  value={profile.phone}
                  draftValue={draft.phone}
                  placeholder="e.g. (555) 123-4567"
                  onChangeText={(v) => setDraftField('phone', v)}
                  keyboardType="phone-pad"
                  errorText={validationErrors.phone}
                />
                <ProfileFieldRow
                  icon={<Calendar size={16} color={tealLight} />}
                  label="Date of Birth"
                  editing={editing}
                  value={profile.date_of_birth}
                  draftValue={draft.date_of_birth}
                  placeholder="YYYY-MM-DD"
                  onChangeText={(v) => setDraftField('date_of_birth', v)}
                  keyboardType="numbers-and-punctuation"
                  autoCapitalize="none"
                  errorText={validationErrors.date_of_birth}
                />
                <ProfileFieldRow
                  icon={<BookOpen size={16} color={tealLight} />}
                  label="Bio / About Me"
                  editing={editing}
                  value={profile.bio}
                  draftValue={draft.bio}
                  placeholder="e.g. Weekend bass angler chasing dawn topwater bites..."
                  onChangeText={(v) => setDraftField('bio', v)}
                  multiline
                />

                {/* Fishing Experience */}
                <View
                  style={{
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    borderBottomWidth: 1,
                    borderColor: cardBorder,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                    <Clock size={16} color={tealLight} />
                    <Text
                      style={{
                        fontSize: 10,
                        color: tealLight,
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: 0.6,
                        marginLeft: 10,
                      }}
                    >
                      Fishing Experience
                    </Text>
                  </View>
                  {editing ? (
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                      {EXPERIENCE_OPTIONS.map((opt) => {
                        const selected = draft.years_fishing === opt;
                        return (
                          <TouchableOpacity
                            key={opt}
                            onPress={() => setDraftField('years_fishing', opt)}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            style={{
                              paddingHorizontal: 12,
                              paddingVertical: 8,
                              borderRadius: 999,
                              backgroundColor: selected
                                ? 'rgba(45,212,191,0.28)'
                                : 'rgba(255,255,255,0.07)',
                              borderWidth: 1,
                              borderColor: selected ? tealLight : colors.cardBorder,
                            }}
                          >
                            <Text
                              style={{
                                color: selected ? tealLight : colors.cardTextMuted,
                                fontSize: 12,
                                fontWeight: '700',
                              }}
                            >
                              {opt}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : (
                    <Text
                      style={{
                        fontSize: 15,
                        color: profile.years_fishing
                          ? 'rgba(255,255,255,0.9)'
                          : 'rgba(255,255,255,0.34)',
                        marginTop: 2,
                      }}
                    >
                      {profile.years_fishing || 'Not set'}
                    </Text>
                  )}
                </View>

                {/* Preferred Water */}
                <View
                  style={{
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    borderBottomWidth: 1,
                    borderColor: cardBorder,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                    <Waves size={16} color={tealLight} />
                    <Text
                      style={{
                        fontSize: 10,
                        color: tealLight,
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: 0.6,
                        marginLeft: 10,
                      }}
                    >
                      Water Type
                    </Text>
                  </View>
                  {editing ? (
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                      {WATER_OPTIONS.map((opt) => {
                        const selected = draft.preferred_water === opt;
                        return (
                          <TouchableOpacity
                            key={opt}
                            onPress={() => setDraftField('preferred_water', opt)}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            style={{
                              paddingHorizontal: 14,
                              paddingVertical: 8,
                              borderRadius: 999,
                              backgroundColor: selected
                                ? 'rgba(45,212,191,0.28)'
                                : 'rgba(255,255,255,0.07)',
                              borderWidth: 1,
                              borderColor: selected ? tealLight : colors.cardBorder,
                            }}
                          >
                            <Text
                              style={{
                                color: selected ? tealLight : colors.cardTextMuted,
                                fontSize: 13,
                                fontWeight: '700',
                              }}
                            >
                              {opt}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : (
                    <Text
                      style={{
                        fontSize: 15,
                        color: profile.preferred_water
                          ? 'rgba(255,255,255,0.9)'
                          : 'rgba(255,255,255,0.34)',
                        marginTop: 2,
                      }}
                    >
                      {profile.preferred_water || 'Not set'}
                    </Text>
                  )}
                </View>

                {/* Favorite Fishing Style */}
                <View
                  style={{
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    borderBottomWidth: 1,
                    borderColor: cardBorder,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                    <Fish size={16} color={tealLight} />
                    <Text
                      style={{
                        fontSize: 10,
                        color: tealLight,
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: 0.6,
                        marginLeft: 10,
                      }}
                    >
                      Favorite Fishing Style
                    </Text>
                  </View>
                  {editing ? (
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                      {STYLE_OPTIONS.map((opt) => {
                        const selected = draft.fishing_style === opt;
                        return (
                          <TouchableOpacity
                            key={opt}
                            onPress={() => setDraftField('fishing_style', opt)}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            style={{
                              paddingHorizontal: 12,
                              paddingVertical: 7,
                              borderRadius: 999,
                              backgroundColor: selected
                                ? 'rgba(45,212,191,0.28)'
                                : 'rgba(255,255,255,0.07)',
                              borderWidth: 1,
                              borderColor: selected ? tealLight : colors.cardBorder,
                            }}
                          >
                            <Text
                              style={{
                                color: selected ? tealLight : colors.cardTextMuted,
                                fontSize: 12,
                                fontWeight: '700',
                              }}
                            >
                              {opt}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : (
                    <Text
                      style={{
                        fontSize: 15,
                        color: profile.fishing_style
                          ? 'rgba(255,255,255,0.9)'
                          : 'rgba(255,255,255,0.34)',
                        marginTop: 2,
                      }}
                    >
                      {profile.fishing_style || 'Not set'}
                    </Text>
                  )}
                </View>

                <ProfileFieldRow
                  icon={<Fish size={16} color={tealLight} />}
                  label="Favorite Fish Species"
                  editing={editing}
                  value={profile.fav_species}
                  draftValue={draft.fav_species}
                  placeholder="e.g. Largemouth Bass, Redfish"
                  onChangeText={(v) => setDraftField('fav_species', v)}
                />
                <ProfileFieldRow
                  icon={<Anchor size={16} color={tealLight} />}
                  label="Boat / Watercraft"
                  editing={editing}
                  value={profile.boat_type}
                  draftValue={draft.boat_type}
                  placeholder="e.g. Bass Boat, Kayak, Shore"
                  onChangeText={(v) => setDraftField('boat_type', v)}
                  noBorder
                />
              </View>
            </View>

            {/* ── 5. FISHING PREFERENCES ── */}
            <View style={{ marginHorizontal: 16, marginBottom: 22 }}>
              <SectionLabel label="Fishing Preferences" />
              <View
                style={{
                  backgroundColor: cardBg,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: editing ? 'rgba(245,158,11,0.45)' : cardBorder,
                  overflow: 'hidden',
                }}
              >
                <ProfileFieldRow
                  icon={<MapPin size={16} color={tealLight} />}
                  label="Home State / Region"
                  editing={editing}
                  value={profile.home_state}
                  draftValue={draft.home_state}
                  placeholder="e.g. Florida"
                  onChangeText={(v) => setDraftField('home_state', v)}
                />
                <ProfileFieldRow
                  icon={<Compass size={16} color={tealLight} />}
                  label="Favorite Locations"
                  editing={editing}
                  value={profile.favorite_locations}
                  draftValue={draft.favorite_locations}
                  placeholder="e.g. Lake Okeechobee, Tampa Bay flats"
                  onChangeText={(v) => setDraftField('favorite_locations', v)}
                  multiline
                />

                {/* Preferred Techniques */}
                <View
                  style={{
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    borderBottomWidth: 1,
                    borderColor: cardBorder,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                    <Fish size={16} color={tealLight} />
                    <Text
                      style={{
                        fontSize: 10,
                        color: tealLight,
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: 0.6,
                        marginLeft: 10,
                      }}
                    >
                      Preferred Fishing Techniques
                    </Text>
                  </View>
                  {editing ? (
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                      {TECHNIQUE_OPTIONS.map((tech) => {
                        const selected = draft.preferred_techniques.includes(tech);
                        return (
                          <TouchableOpacity
                            key={tech}
                            onPress={() => toggleTechnique(tech)}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            style={{
                              paddingHorizontal: 12,
                              paddingVertical: 7,
                              borderRadius: 999,
                              backgroundColor: selected
                                ? 'rgba(45,212,191,0.28)'
                                : 'rgba(255,255,255,0.07)',
                              borderWidth: 1,
                              borderColor: selected ? tealLight : colors.cardBorder,
                            }}
                          >
                            <Text
                              style={{
                                color: selected ? tealLight : colors.cardTextMuted,
                                fontSize: 12,
                                fontWeight: '700',
                              }}
                            >
                              {tech}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : profile.preferred_techniques.length > 0 ? (
                    <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                      {profile.preferred_techniques.map((tech) => (
                        <View
                          key={tech}
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 5,
                            borderRadius: 999,
                            backgroundColor: isDark ? 'rgba(45,212,191,0.14)' : '#E4F3F1',
                            borderWidth: 1,
                            borderColor: cardBorder,
                          }}
                        >
                          <Text style={{ color: tealLight, fontSize: 12, fontWeight: '700' }}>
                            {tech}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text style={{ fontSize: 15, color: colors.textMuted, marginTop: 2 }}>
                      Not set
                    </Text>
                  )}
                </View>

                {/* Measurement Units */}
                <View style={{ paddingHorizontal: 16, paddingVertical: 14 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                    <Ruler size={16} color={tealLight} />
                    <Text
                      style={{
                        fontSize: 10,
                        color: tealLight,
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: 0.6,
                        marginLeft: 10,
                      }}
                    >
                      Measurement Units
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {[
                      { label: 'Imperial (lb / in)', isMetric: false },
                      { label: 'Metric (kg / cm)', isMetric: true },
                    ].map((opt) => {
                      const selected = metricUnits === opt.isMetric;
                      return (
                        <TouchableOpacity
                          key={opt.label}
                          onPress={() => setSetting('metricUnits', opt.isMetric)}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          style={{
                            flex: 1,
                            paddingVertical: 10,
                            paddingHorizontal: 12,
                            borderRadius: 12,
                            minHeight: 44,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: selected
                              ? 'rgba(45,212,191,0.24)'
                              : 'rgba(255,255,255,0.06)',
                            borderWidth: 1,
                            borderColor: selected ? tealLight : colors.cardBorder,
                          }}
                        >
                          <Text
                            style={{
                              color: selected ? tealLight : colors.cardTextMuted,
                              fontSize: 12,
                              fontWeight: '800',
                            }}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </View>
            </View>

            {/* ── 6. ACHIEVEMENTS ── */}
            <View style={{ marginHorizontal: 16, marginBottom: 22 }}>
              <SectionLabel label="Achievements" />
              <AchievementsShowcaseCard
                isSubscribed={isSubscribed}
                unlocked={unlockedAchievements}
                locked={lockedAchievements}
                totalCount={ACHIEVEMENTS.length}
                pct={achievementPct}
                onPress={() => router.push('/achievements' as any)}
              />
            </View>

            {/* ── 7. ACCOUNT & APP SETTINGS ── */}
            <View style={{ marginHorizontal: 16, marginBottom: 22 }}>
              <SectionLabel label="Account & App Settings" />

              {/* Subscription & Billing */}
              <View style={{ marginBottom: 14 }}>
                {isSubscribed ? (
                  <View
                    style={{
                      backgroundColor: isDark ? 'rgba(20,12,2,0.88)' : '#FFFAEB',
                      borderRadius: 18,
                      padding: 18,
                      borderWidth: 1.5,
                      borderColor: 'rgba(245,158,11,0.7)',
                      gap: 14,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                      <View
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: 23,
                          backgroundColor: 'rgba(245,158,11,0.18)',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 1.5,
                          borderColor: 'rgba(245,158,11,0.5)',
                        }}
                      >
                        <Image
                          source={{ uri: PRO_BADGE_URL }}
                          style={{ width: 22, height: 22 }}
                          contentFit="contain"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <Text style={{ color: goldLight, fontSize: 16, fontWeight: '900' }}>
                            Reel-Smart Pro
                          </Text>
                          <View
                            style={{
                              backgroundColor: 'rgba(245,158,11,0.22)',
                              borderRadius: 999,
                              paddingHorizontal: 8,
                              paddingVertical: 3,
                              borderWidth: 1,
                              borderColor: 'rgba(245,158,11,0.45)',
                            }}
                          >
                            <Text style={{ color: gold, fontSize: 9, fontWeight: '900' }}>
                              ACTIVE ✓
                            </Text>
                          </View>
                        </View>
                        <Text style={{ color: colors.cardTextMuted, fontSize: 12, marginTop: 3 }}>
                          All features unlocked · Synced to {auth.user?.email}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={handleManageSubscription}
                      accessibilityRole="button"
                      accessibilityLabel="Manage subscription"
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 10,
                        backgroundColor: 'rgba(45,212,191,0.1)',
                        borderRadius: 12,
                        padding: 12,
                        minHeight: 46,
                        borderWidth: 1,
                        borderColor: 'rgba(45,212,191,0.3)',
                      }}
                    >
                      <CreditCard size={16} color={tealLight} />
                      <Text style={{ color: tealLight, fontSize: 13, fontWeight: '700', flex: 1 }}>
                        Manage / Change Plan
                      </Text>
                      <Text style={{ color: colors.cardTextMuted, fontSize: 11 }}>
                        {Platform.OS === 'android'
                          ? 'Google Play ›'
                          : Platform.OS === 'ios'
                            ? 'App Store ›'
                            : 'Settings ›'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    onPress={() => router.push('/paywall' as any)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Upgrade to Reel-Smart Pro"
                    style={{
                      backgroundColor: cardBg,
                      borderRadius: 18,
                      borderWidth: 1.5,
                      borderColor: 'rgba(245,158,11,0.5)',
                      overflow: 'hidden',
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingHorizontal: 16,
                        paddingVertical: 16,
                        gap: 14,
                        backgroundColor: 'rgba(245,158,11,0.07)',
                      }}
                    >
                      <View
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: 'rgba(245,158,11,0.18)',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 1,
                          borderColor: 'rgba(245,158,11,0.4)',
                        }}
                      >
                        <Image
                          source={{ uri: PRO_BADGE_URL }}
                          style={{ width: 22, height: 22 }}
                          contentFit="contain"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: goldLight, fontSize: 15, fontWeight: '800' }}>
                          Upgrade to Reel-Smart Pro
                        </Text>
                        <Text style={{ color: colors.textSub, fontSize: 12, marginTop: 2 }}>
                          Fishing Maps · Achievements · Tides · AI Fish ID
                        </Text>
                      </View>
                      <View
                        style={{
                          backgroundColor: teal,
                          borderRadius: 10,
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                        }}
                      >
                        <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>Go Pro</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  onPress={handleRestorePurchases}
                  disabled={isPurchasing}
                  accessibilityRole="button"
                  accessibilityLabel="Restore purchases"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    marginTop: 10,
                    backgroundColor: isDark ? 'rgba(45,212,191,0.08)' : '#E4F3F1',
                    borderRadius: 12,
                    padding: 13,
                    minHeight: 48,
                    borderWidth: 1,
                    borderColor: 'rgba(45,212,191,0.25)',
                    opacity: isPurchasing ? 0.55 : 1,
                  }}
                >
                  {isPurchasing ? (
                    <ActivityIndicator size="small" color={tealLight} />
                  ) : (
                    <RefreshCw size={16} color={tealLight} />
                  )}
                  <Text style={{ color: tealLight, fontSize: 13, fontWeight: '700', flex: 1 }}>
                    Restore Purchases
                  </Text>
                  <ChevronRight size={16} color="rgba(255,255,255,0.35)" />
                </TouchableOpacity>
              </View>

              {/* Settings rows */}
              <View
                style={{
                  backgroundColor: cardBg,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: cardBorder,
                  overflow: 'hidden',
                }}
              >
                {/* Passwordless sign-in info */}
                <View
                  style={{
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: 12,
                    borderBottomWidth: 1,
                    borderColor: cardBorder,
                  }}
                >
                  <ShieldCheck size={18} color={tealLight} style={{ marginTop: 2 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.cardText, fontSize: 13, fontWeight: '700' }}>
                      Passwordless Email-Code Sign-In
                    </Text>
                    <Text
                      style={{
                        color: colors.cardTextMuted,
                        fontSize: 12,
                        marginTop: 3,
                        lineHeight: 17,
                      }}
                    >
                      Reel-Smart signs you in using a one-time 6-digit code sent to{' '}
                      {auth.user?.email || 'your email'}. There is no password to manage or reset.
                    </Text>
                  </View>
                </View>

                {/* Notifications */}
                <View
                  style={{
                    minHeight: 68,
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    borderBottomWidth: 1,
                    borderColor: cardBorder,
                  }}
                >
                  <Bell size={18} color={tealLight} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.cardText, fontSize: 13, fontWeight: '700' }}>
                      Fishing Notifications
                    </Text>
                    <Text style={{ color: colors.cardTextMuted, fontSize: 11, marginTop: 3 }}>
                      Bite alerts, weather tips, and fishing reminders
                    </Text>
                  </View>
                  <Switch
                    value={getSetting('notifications')}
                    onValueChange={() => toggle('notifications')}
                    trackColor={{ false: 'rgba(148,163,184,0.35)', true: 'rgba(45,212,191,0.7)' }}
                    thumbColor={getSetting('notifications') ? '#D9FFFA' : '#CBD5E1'}
                    accessibilityLabel="Fishing notifications"
                  />
                </View>

                {/* Auto-save catches */}
                <View
                  style={{
                    minHeight: 68,
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    borderBottomWidth: 1,
                    borderColor: cardBorder,
                  }}
                >
                  <Check size={18} color={tealLight} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.cardText, fontSize: 13, fontWeight: '700' }}>
                      Auto-Save Identified Catches
                    </Text>
                    <Text style={{ color: colors.cardTextMuted, fontSize: 11, marginTop: 3 }}>
                      Automatically add AI-identified fish to your catch log
                    </Text>
                  </View>
                  <Switch
                    value={getSetting('autoSave')}
                    onValueChange={() => toggle('autoSave')}
                    trackColor={{ false: 'rgba(148,163,184,0.35)', true: 'rgba(45,212,191,0.7)' }}
                    thumbColor={getSetting('autoSave') ? '#D9FFFA' : '#CBD5E1'}
                    accessibilityLabel="Auto-save identified catches"
                  />
                </View>

                {/* Location Permissions */}
                <TouchableOpacity
                  onPress={handleLocationAction}
                  accessibilityRole="button"
                  accessibilityLabel="Manage location permissions"
                  style={{
                    minHeight: 66,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    borderBottomWidth: 1,
                    borderColor: cardBorder,
                  }}
                >
                  <Navigation size={18} color={tealLight} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.cardText, fontSize: 13, fontWeight: '700' }}>
                      Location Permissions
                    </Text>
                    <Text style={{ color: colors.cardTextMuted, fontSize: 11, marginTop: 3 }}>
                      Status:{' '}
                      {locationStatus === 'granted'
                        ? 'Allowed · Open App Settings to change'
                        : locationStatus === 'denied'
                          ? 'Denied · Tap to open device App Settings'
                          : 'Not requested yet · Tap to allow'}
                    </Text>
                  </View>
                  <ChevronRight size={16} color="rgba(255,255,255,0.35)" />
                </TouchableOpacity>

                {/* Privacy & More Settings */}
                <TouchableOpacity
                  onPress={() => router.push('/settings' as any)}
                  accessibilityRole="button"
                  accessibilityLabel="Open privacy and app settings"
                  style={{
                    minHeight: 62,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <SettingsIcon size={18} color={tealLight} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.cardText, fontSize: 13, fontWeight: '700' }}>
                      Privacy & Display Settings
                    </Text>
                    <Text style={{ color: colors.cardTextMuted, fontSize: 11, marginTop: 3 }}>
                      Privacy controls, map style, and catch log layout
                    </Text>
                  </View>
                  <ChevronRight size={16} color="rgba(255,255,255,0.35)" />
                </TouchableOpacity>
              </View>
            </View>

            {/* ── COMMUNITY & SOCIAL ── */}
            <View style={{ marginHorizontal: 16, marginBottom: 22 }}>
              <SectionLabel label="Community & Social" />
              <View
                style={{
                  backgroundColor: cardBg,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: cardBorder,
                  overflow: 'hidden',
                }}
              >
                <TouchableOpacity
                  onPress={handleShareProfile}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Share my angler profile"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                    paddingHorizontal: 16,
                    paddingVertical: 15,
                    borderBottomWidth: 1,
                    borderColor: cardBorder,
                  }}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: isDark ? 'rgba(45,212,191,0.15)' : '#E4F3F1',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 1,
                      borderColor: 'rgba(45,212,191,0.3)',
                    }}
                  >
                    <Share2 size={18} color={tealLight} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.cardText, fontSize: 14, fontWeight: '700' }}>
                      Share My Angler Profile
                    </Text>
                    <Text style={{ color: colors.textSub, fontSize: 12, marginTop: 2 }}>
                      Share catches, species & achievements
                    </Text>
                  </View>
                  <ChevronRight size={16} color="rgba(255,255,255,0.3)" />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleOpenFacebook}
                  activeOpacity={0.8}
                  accessibilityRole="link"
                  accessibilityLabel="Reel-Smart on Facebook"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                    paddingHorizontal: 16,
                    paddingVertical: 15,
                    borderBottomWidth: 1,
                    borderColor: cardBorder,
                  }}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      backgroundColor: '#1877F2',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 20 }}>f</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.cardText, fontSize: 14, fontWeight: '700' }}>
                      Reel-Smart on Facebook
                    </Text>
                    <Text style={{ color: colors.textSub, fontSize: 12, marginTop: 2 }}>
                      Follow for tips, events & community catches
                    </Text>
                  </View>
                  <ChevronRight size={16} color="rgba(255,255,255,0.3)" />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => router.push('/community' as any)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Open community feed"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                    paddingHorizontal: 16,
                    paddingVertical: 15,
                  }}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: isDark ? 'rgba(45,212,191,0.12)' : '#E4F3F1',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 1,
                      borderColor: 'rgba(45,212,191,0.25)',
                    }}
                  >
                    <Fish size={18} color={tealLight} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.cardText, fontSize: 14, fontWeight: '700' }}>
                      Community Feed
                    </Text>
                    <Text style={{ color: colors.textSub, fontSize: 12, marginTop: 2 }}>
                      View & share catches and fishing tips
                    </Text>
                  </View>
                  <ChevronRight size={16} color="rgba(255,255,255,0.3)" />
                </TouchableOpacity>
              </View>
            </View>

            {/* ── 8. ACCOUNT ACTIONS ── */}
            <View style={{ marginHorizontal: 16, marginBottom: 12 }}>
              <TouchableOpacity
                onPress={handleLogOut}
                disabled={signingOut}
                accessibilityRole="button"
                accessibilityLabel="Sign out"
                style={{
                  backgroundColor: 'rgba(13,148,136,0.18)',
                  borderRadius: 14,
                  padding: 16,
                  minHeight: 52,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  borderWidth: 1.5,
                  borderColor: 'rgba(45,212,191,0.45)',
                  opacity: signingOut ? 0.6 : 1,
                }}
              >
                {signingOut ? (
                  <ActivityIndicator size="small" color={tealLight} />
                ) : (
                  <LogOut size={19} color={tealLight} />
                )}
                <Text style={{ color: tealLight, fontSize: 15, fontWeight: '800' }}>
                  {signingOut ? 'Signing Out...' : 'Sign Out'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={{ marginHorizontal: 16, marginBottom: 8 }}>
              <TouchableOpacity
                onPress={handleDeleteAccount}
                disabled={deleting}
                accessibilityRole="button"
                accessibilityLabel="Delete account"
                style={{
                  backgroundColor: 'rgba(127,29,29,0.32)',
                  borderRadius: 14,
                  padding: 16,
                  minHeight: 52,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  borderWidth: 1,
                  borderColor: 'rgba(248,113,113,0.35)',
                  opacity: deleting ? 0.6 : 1,
                }}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#F87171" />
                ) : (
                  <Trash2 size={18} color="#F87171" />
                )}
                <Text style={{ color: '#F87171', fontSize: 15, fontWeight: '700' }}>
                  {deleting ? 'Deleting Account...' : 'Delete Account'}
                </Text>
              </TouchableOpacity>
              <Text
                style={{
                  color: colors.textMuted,
                  fontSize: 11,
                  textAlign: 'center',
                  marginTop: 8,
                }}
              >
                Permanently deletes your account, catches, and profile data
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingAnimatedView>

      {/* ── STICKY EDIT FOOTER (Save changes & Discard always accessible) ── */}
      {editing ? (
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: insets.bottom + 66,
            paddingHorizontal: 16,
            paddingVertical: 10,
            backgroundColor: 'rgba(4, 11, 28, 0.96)',
            borderTopWidth: 1,
            borderColor: 'rgba(245, 158, 11, 0.45)',
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 680,
              flexDirection: 'row',
              gap: 10,
            }}
          >
            <TouchableOpacity
              onPress={handleDiscard}
              disabled={saving}
              accessibilityRole="button"
              accessibilityLabel="Discard profile changes"
              style={{
                flex: 1,
                minHeight: 46,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.inputBg,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              }}
            >
              <Text style={{ color: colors.cardText, fontSize: 14, fontWeight: '700' }}>
                Discard
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              accessibilityRole="button"
              accessibilityLabel="Save profile changes"
              style={{
                flex: 1.5,
                minHeight: 46,
                borderRadius: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                backgroundColor: teal,
                borderWidth: 1,
                borderColor: tealLight,
                opacity: saving ? 0.7 : 1,
              }}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <Check size={17} color="#FFF" />
                  <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '800' }}>
                    Save Changes
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      <BottomNavBar />
    </View>
  );
}
