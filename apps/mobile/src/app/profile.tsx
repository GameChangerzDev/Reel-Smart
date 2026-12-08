import React, { useState, useEffect, useCallback, useRef } from 'react';
import { StackActions } from '@react-navigation/native';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Animated,
  Share,
  Linking,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useNavigationContainerRef,
  useRouter,
  useFocusEffect,
  useRootNavigationState,
} from 'expo-router';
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
  Trophy,
  Fish,
  MapPin,
  Share2,
  ChevronRight,
  Lock,
  CreditCard,
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/utils/auth/useAuth';
import { authFetch } from '@/utils/auth/getSession';
import useUpload from '@/utils/useUpload';
import BottomNavBar from '@/components/BottomNavBar';
import RisingBubbles from '@/components/RisingBubbles';
import LogoBadge from '@/components/LogoBadge';
import KeyboardAvoidingAnimatedView from '@/components/KeyboardAvoidingAnimatedView';
import { useInAppPurchase } from '@/utils/iap';
import { useInAppPurchaseStore } from '@/utils/iap/store';
import { fetchSubscriptionStatus } from '@/utils/iap/useInAppPurchase';
import { ACHIEVEMENTS, getAchievementProgress } from '@/data/achievements';
import StripeUpgradeWebView from '@/components/StripeUpgradeWebView';

const UNDERWATER_BG = `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/67fc405a-0bd4-4a2a-b166-9ea82c079619.jpg`;
const PRO_BADGE_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;
const FB_PAGE_URL = 'https://www.facebook.com/profile.php?id=61593363863160';
const REEL_SMART_SHARE_URL = 'https://reelsmart.app';

type NavigationRouteSnapshot = {
  name?: string;
  state?: NavigationStateSnapshot;
};

type NavigationStateSnapshot = {
  key?: string;
  type?: string;
  index?: number;
  routeNames?: string[];
  routes?: NavigationRouteSnapshot[];
};


const tealLight = '#2DD4BF';
const teal = '#0D9488';
const cardBg = 'rgba(8, 20, 45, 0.68)';
const cardBorder = 'rgba(45, 212, 191, 0.28)';
const gold = '#F59E0B';

interface AnglerProfile {
  display_name: string;
  avatar_url: string;
  home_state: string;
  fav_species: string;
  bio: string;
  years_fishing: string;
  preferred_water: string;
  fishing_style: string;
  boat_type: string;
}

const WATER_OPTIONS = ['Freshwater', 'Saltwater', 'Both'];
const STYLE_OPTIONS = [
  'Bass Fishing',
  'Fly Fishing',
  'Ice Fishing',
  'Deep Sea',
  'Surf Casting',
  'Kayak Fishing',
  'Pier Fishing',
  'Trolling',
  'Other',
];

// ── Section heading ────────────────────────────────────────────────────────────
function SectionLabel({ label }: { label: string }) {
  return (
    <Text
      style={{
        fontSize: 10,
        fontWeight: '700',
        color: tealLight,
        textTransform: 'uppercase',
        letterSpacing: 1.5,
        marginBottom: 10,
      }}
    >
      {label}
    </Text>
  );
}

// ── Reusable editable info row ─────────────────────────────────────────────────
function InfoRow({
  icon,
  label,
  editing,
  value,
  draftValue,
  placeholder,
  onChangeText,
  noBorder,
  multiline,
}: {
  icon: React.ReactNode;
  label: string;
  editing: boolean;
  value: string;
  draftValue: string;
  placeholder: string;
  onChangeText: (v: string) => void;
  noBorder?: boolean;
  multiline?: boolean;
}) {
  return (
    <View
      style={{
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: noBorder ? 0 : 1,
        borderColor: cardBorder,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
        {icon}
        <Text
          style={{
            fontSize: 10,
            color: tealLight,
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: 0.5,
            marginLeft: 10,
          }}
        >
          {label}
        </Text>
      </View>
      {editing ? (
        <TextInput
          value={draftValue}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="rgba(255,255,255,0.25)"
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
          autoFocus={false}
          style={{
            fontSize: 14,
            color: '#FFF',
            marginTop: 2,
            borderBottomWidth: 1,
            borderColor: gold,
            paddingBottom: 4,
            minHeight: multiline ? 56 : undefined,
          }}
        />
      ) : (
        <Text
          style={{
            fontSize: 14,
            color: value ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.3)',
            marginTop: 2,
          }}
        >
          {value || 'Not set'}
        </Text>
      )}
    </View>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const navigationRef = useNavigationContainerRef();
  const rootNavigationState = useRootNavigationState();
  const { auth, signOut } = useAuth();
  const [upload, { loading: uploading }] = useUpload();
  const { isSubscribed } = useInAppPurchase();
  const { setIsSubscribed } = useInAppPurchaseStore();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [catches, setCatches] = useState<any[]>([]);
  const [showManageSubscription, setShowManageSubscription] = useState(false);

  const [profile, setProfile] = useState<AnglerProfile>({
    display_name: '',
    avatar_url: '',
    home_state: '',
    fav_species: '',
    bio: '',
    years_fishing: '',
    preferred_water: '',
    fishing_style: '',
    boat_type: '',
  });
  const [draft, setDraft] = useState<AnglerProfile>(profile);

  const signInFadeAnim = useRef(new Animated.Value(0)).current;
  const signInSlideAnim = useRef(new Animated.Value(30)).current;
  const headerFade = useRef(new Animated.Value(0)).current;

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

  const setDraftField = (field: keyof AnglerProfile, val: string) =>
    setDraft((prev) => ({ ...prev, [field]: val }));

  const authUserId = auth?.user?.id;
  const authUserName = auth?.user?.name;
  const authUserImage = auth?.user?.image;

  const loadProfile = useCallback(async () => {
    if (!authUserId) return;
    setProfileLoading(true);
    try {
      const res = await fetch(
        `${process.env.EXPO_PUBLIC_APP_URL}/api/angler-profile?userId=${authUserId}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data) {
          const p: AnglerProfile = {
            display_name: data.display_name ?? authUserName ?? '',
            avatar_url: data.avatar_url ?? '',
            home_state: data.home_state ?? '',
            fav_species: data.fav_species ?? '',
            bio: data.bio ?? '',
            years_fishing: data.years_fishing ?? '',
            preferred_water: data.preferred_water ?? '',
            fishing_style: data.fishing_style ?? '',
            boat_type: data.boat_type ?? '',
          };
          setProfile(p);
          setDraft(p);
          return;
        }
      }
      const fallback: AnglerProfile = {
        display_name: authUserName ?? '',
        avatar_url: authUserImage ?? '',
        home_state: '',
        fav_species: '',
        bio: '',
        years_fishing: '',
        preferred_water: '',
        fishing_style: '',
        boat_type: '',
      };
      setProfile(fallback);
      setDraft(fallback);
    } catch (err) {
      console.error('[Profile] loadProfile error:', err);
      // On error, at least show auth user's info
      const fallback: AnglerProfile = {
        display_name: authUserName ?? '',
        avatar_url: authUserImage ?? '',
        home_state: '',
        fav_species: '',
        bio: '',
        years_fishing: '',
        preferred_water: '',
        fishing_style: '',
        boat_type: '',
      };
      setProfile(fallback);
      setDraft(fallback);
    } finally {
      setProfileLoading(false);
    }
  }, [authUserId, authUserName, authUserImage]);

  // Reload profile data on every screen focus — covers:
  //  • first mount after sign-in (screen was cached under Auth0 modal)
  //  • returning to the profile tab after editing from another screen
  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  // ── ANDROID FIX: re-fetch when auth changes while screen is already focused ──
  // useFocusEffect only fires when the screen (re)gains focus. On Android the
  // Auth0 modal is an overlay — the underlying screen never loses focus, so
  // useFocusEffect never re-runs after sign-in completes. This effect watches
  // auth?.user?.id directly so the profile loads the moment setAuth() is called.
  useEffect(() => {
    if (auth?.user?.id) {
      void loadProfile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth?.user?.id]);

  // Also reload catches on focus so stats are always current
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
        .catch((err) => console.error('[Profile] loadCatches error:', err));
    }, [auth?.user?.id])
  );

  useFocusEffect(
    useCallback(() => {
      if (!auth?.user?.id) return;
      fetchSubscriptionStatus(setIsSubscribed).catch(() => {});
    }, [auth?.user?.id, setIsSubscribed])
  );

  // ── Stats ──────────────────────────────────────────────────────────────────
  const stats = {
    total: catches.length,
    freshwater: catches.filter((c) => c.water_type === 'Freshwater').length,
    saltwater: catches.filter((c) => c.water_type === 'Saltwater').length,
    species: new Set(catches.map((c) => c.species)).size,
    heaviest: catches.reduce(
      (max, c) =>
        parseFloat(c.estimated_weight_lb) > parseFloat(max?.estimated_weight_lb ?? '0') ? c : max,
      null
    ),
    longest: catches.reduce(
      (max, c) =>
        parseFloat(c.estimated_length_in) > parseFloat(max?.estimated_length_in ?? '0') ? c : max,
      null
    ),
  };

  // ── Achievements ───────────────────────────────────────────────────────────
  const achievementResults = ACHIEVEMENTS.map((a) => ({
    ...a,
    ...getAchievementProgress(a, catches),
  }));
  const unlockedAchievements = achievementResults.filter((a) => a.done);
  const recentUnlocked = unlockedAchievements.slice(-3).reverse();
  const achievementPct =
    ACHIEVEMENTS.length > 0
      ? Math.round((unlockedAchievements.length / ACHIEVEMENTS.length) * 100)
      : 0;

  const displayName = profile.display_name || auth?.user?.name || 'Angler';
  const avatarUrl = profile.avatar_url || auth?.user?.image || '';
  const initials =
    displayName
      .split(' ')
      .map((n: string) => (n && n[0] ? n[0] : ''))
      .filter(Boolean)
      .join('')
      .toUpperCase()
      .slice(0, 2) || '🎣';

  // ── Share profile ──────────────────────────────────────────────────────────
  const handleShareProfile = async () => {
    const name = displayName;
    const catches_str = stats.total > 0 ? `${stats.total} catches` : 'just getting started';
    const species_str = stats.species > 0 ? `, ${stats.species} species identified` : '';
    const achievement_str =
      unlockedAchievements.length > 0
        ? ` and ${unlockedAchievements.length} achievements unlocked`
        : '';
    try {
      await Share.share({
        message:
          `🎣 Check out ${name} on Reel-Smart!\n` +
          `${catches_str}${species_str}${achievement_str}.\n\n` +
          `Download Reel-Smart — the ultimate fishing companion:\n${REEL_SMART_SHARE_URL}\n\n` +
          `Follow us on Facebook: ${FB_PAGE_URL}`,
        title: `${name}'s Reel-Smart Angler Profile`,
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenFacebook = async () => {
    // Try FB app deep link first, then web fallback
    const fbAppUrl = 'fb://profile/61593363863160';
    const canOpen = await Linking.canOpenURL(fbAppUrl).catch(() => false);
    if (canOpen) {
      await Linking.openURL(fbAppUrl);
    } else {
      await Linking.openURL(FB_PAGE_URL);
    }
  };

  // ── Pick profile photo ─────────────────────────────────────────────────────
  const handlePickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission needed',
        'Please allow photo library access to set a profile picture.'
      );
      return;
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
        type: asset.mimeType ?? 'image/jpeg',
        name: 'avatar.jpg',
      },
    });
    if (uploadResult.error) {
      Alert.alert('Upload failed', uploadResult.error);
      return;
    }
    if (uploadResult.url) setDraftField('avatar_url', uploadResult.url);
  };

  // ── Save profile ───────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!auth?.jwt) {
      Alert.alert('Error', 'You must be signed in to save your profile.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${process.env.EXPO_PUBLIC_APP_URL}/api/angler-profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.jwt}`,
        },
        body: JSON.stringify(draft),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `Save failed (${res.status})`);
      }
      const saved = await res.json();
      const updated: AnglerProfile = {
        display_name: saved.display_name ?? '',
        avatar_url: saved.avatar_url ?? '',
        home_state: saved.home_state ?? '',
        fav_species: saved.fav_species ?? '',
        bio: saved.bio ?? '',
        years_fishing: saved.years_fishing ?? '',
        preferred_water: saved.preferred_water ?? '',
        fishing_style: saved.fishing_style ?? '',
        boat_type: saved.boat_type ?? '',
      };
      setProfile(updated);
      setDraft(updated);
      setEditing(false);
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setDraft(profile);
    setEditing(false);
  };

  const handleLogOut = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete all your catches, profile data, and cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Final Confirmation', 'Delete your account permanently?', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Yes, Delete Forever',
                style: 'destructive',
                onPress: async () => {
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
                    if (response.ok) await signOut();
                    else throw new Error('Failed');
                  } catch {
                    Alert.alert('Error', 'Failed to delete account. Please try again.');
                  }
                },
              },
            ]),
        },
      ]
    );
  };

  const currentAvatar = editing ? draft.avatar_url : avatarUrl;

  // ─────────────────────────────────────────────────────────────────────────────
  // NOT AUTHENTICATED — full-screen sign-in hero
  // ─────────────────────────────────────────────────────────────────────────────
  if (!auth) {
    return (
      <View style={{ flex: 1, backgroundColor: '#040B1C' }}>
        <Image
          source={{ uri: UNDERWATER_BG }}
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
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Animated.View
            style={{
              opacity: signInFadeAnim,
              transform: [{ translateY: signInSlideAnim }],
              alignItems: 'center',
              paddingHorizontal: 28,
              width: '100%',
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
                { emoji: '📊', text: 'Track your personal records & species' },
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
                      color: 'rgba(255,255,255,0.7)',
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
                  backgroundColor: 'rgba(45,212,191,0.18)',
                  width: '100%',
                  marginVertical: 4,
                }}
              />

              <TouchableOpacity
                onPress={() => {
                  if (__DEV__) console.info('[AuthNavigation] Profile Sign In pressed');
                  if (__DEV__) {
                    const navigatorChain: Array<{
                      type?: string;
                      active?: string;
                      registered?: string[];
                    }> = [];
                    let state: NavigationStateSnapshot | undefined =
                      rootNavigationState as NavigationStateSnapshot;
                    while (state) {
                      const activeRoute: NavigationRouteSnapshot | undefined =
                        typeof state.index === 'number' ? state.routes?.[state.index] : undefined;
                      navigatorChain.push({
                        type: state.type,
                        active: activeRoute?.name,
                        registered: state.routeNames,
                      });
                      state = activeRoute?.state;
                    }
                    console.info('[AuthNavigation] Navigator chain at tap', navigatorChain);
                  }
                  try {
                    if (__DEV__) console.info('[AuthNavigation] Direct stack push Sign In');
                    let state: NavigationStateSnapshot | undefined =
                      rootNavigationState as NavigationStateSnapshot;
                    let signInStack: NavigationStateSnapshot | undefined;
                    while (state) {
                      if (state.routeNames?.includes('signin')) {
                        signInStack = state;
                        break;
                      }
                      const activeRoute: NavigationRouteSnapshot | undefined =
                        typeof state.index === 'number' ? state.routes?.[state.index] : undefined;
                      state = activeRoute?.state;
                    }
                    if (!navigationRef.current || !signInStack?.key) {
                      throw new Error('The active Sign In stack is not available');
                    }
                    navigationRef.current.dispatch({
                      ...StackActions.push('signin', { mode: 'signin' }),
                      target: signInStack.key,
                    });
                  } catch (error) {
                    console.error('[AuthNavigation] Direct stack push failed', error);
                  }
                }}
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
                  shadowColor: tealLight,
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.5,
                  shadowRadius: 14,
                  elevation: 8,
                }}
              >
                <LogIn size={19} color="#FFF" />
                <Text style={{ color: '#FFF', fontSize: 16, fontWeight: '800' }}>Sign In</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  router.push({ pathname: '/signin', params: { mode: 'signup' } } as any)
                }
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  backgroundColor: 'rgba(45,212,191,0.12)',
                  borderRadius: 999,
                  paddingVertical: 14,
                  width: '100%',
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

            {/* Facebook CTA even for signed-out users */}
            <TouchableOpacity
              onPress={handleOpenFacebook}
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
  // AUTHENTICATED — full profile
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <View style={{ flex: 1, backgroundColor: '#040B1C' }}>
      <Image
        source={{ uri: UNDERWATER_BG }}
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
          backgroundColor: 'rgba(4, 11, 28, 0.52)',
        }}
        pointerEvents="none"
      />
      <RisingBubbles />

      {/* Loading overlay while profile data is being fetched */}
      {profileLoading && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 10,
            backgroundColor: 'rgba(4, 11, 28, 0.6)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          pointerEvents="auto"
        >
          <ActivityIndicator size="large" color={tealLight} />
        </View>
      )}

      <KeyboardAvoidingAnimatedView style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        >
          {/* ── TOP HEADER ── */}
          <View
            style={{
              paddingTop: insets.top + 14,
              paddingHorizontal: 16,
              paddingBottom: 20,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 20,
              }}
            >
              <LogoBadge size={62} />

              <View style={{ flexDirection: 'row', gap: 8 }}>
                {/* Share button */}
                {!editing && (
                  <TouchableOpacity
                    onPress={handleShareProfile}
                    style={{
                      backgroundColor: 'rgba(45,212,191,0.12)',
                      borderRadius: 999,
                      padding: 10,
                      borderWidth: 1,
                      borderColor: cardBorder,
                    }}
                  >
                    <Share2 size={16} color={tealLight} />
                  </TouchableOpacity>
                )}

                {!editing ? (
                  <TouchableOpacity
                    onPress={() => setEditing(true)}
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      borderRadius: 999,
                      padding: 10,
                      borderWidth: 1,
                      borderColor: cardBorder,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <Edit3 size={16} color="#FFFFFF" />
                    <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '700' }}>Edit</Text>
                  </TouchableOpacity>
                ) : (
                  <>
                    <TouchableOpacity
                      onPress={handleCancel}
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.1)',
                        borderRadius: 999,
                        padding: 10,
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.2)',
                      }}
                    >
                      <X size={17} color="rgba(255,255,255,0.6)" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleSave}
                      disabled={saving}
                      style={{
                        backgroundColor: 'rgba(52,211,153,0.3)',
                        borderRadius: 999,
                        paddingHorizontal: 14,
                        paddingVertical: 10,
                        borderWidth: 1,
                        borderColor: 'rgba(52,211,153,0.5)',
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      {saving ? (
                        <ActivityIndicator size="small" color="#34D399" />
                      ) : (
                        <>
                          <Check size={16} color="#34D399" />
                          <Text style={{ color: '#34D399', fontSize: 13, fontWeight: '800' }}>
                            Save
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>

            <Text style={{ color: '#FFF', fontSize: 26, fontWeight: '800' }}>My Profile</Text>
          </View>

          {/* ── AVATAR + IDENTITY CARD ── */}
          <View style={{ marginHorizontal: 16, marginBottom: 16 }}>
            <View
              style={{
                backgroundColor: 'rgba(8,20,45,0.82)',
                borderRadius: 20,
                borderWidth: 1.5,
                borderColor: editing ? 'rgba(245,158,11,0.55)' : cardBorder,
                padding: 20,
                alignItems: 'center',
                shadowColor: editing ? gold : tealLight,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.25,
                shadowRadius: 20,
                elevation: 8,
              }}
            >
              {/* Avatar */}
              <TouchableOpacity
                onPress={editing ? handlePickPhoto : undefined}
                activeOpacity={editing ? 0.75 : 1}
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
                    borderColor: editing ? gold : tealLight,
                    shadowColor: editing ? gold : tealLight,
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: editing ? 0.7 : 0.45,
                    shadowRadius: editing ? 16 : 10,
                    elevation: editing ? 12 : 6,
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
                {editing && (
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
                )}
              </TouchableOpacity>

              {/* Display name */}
              {editing ? (
                <TextInput
                  value={draft.display_name}
                  onChangeText={(v) => setDraftField('display_name', v)}
                  placeholder="Your angler name"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  style={{
                    color: '#FFF',
                    fontSize: 20,
                    fontWeight: '800',
                    textAlign: 'center',
                    borderBottomWidth: 1,
                    borderColor: gold,
                    paddingBottom: 4,
                    minWidth: 200,
                  }}
                />
              ) : (
                <Text style={{ color: '#FFF', fontSize: 20, fontWeight: '800' }}>
                  {displayName}
                </Text>
              )}

              {auth.user?.email && (
                <Text style={{ color: 'rgba(165,243,252,0.5)', fontSize: 12, marginTop: 3 }}>
                  {auth.user.email}
                </Text>
              )}

              {/* Pro / Free badge */}
              {isSubscribed ? (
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
                    borderColor: 'rgba(245,158,11,0.6)',
                    marginTop: 8,
                  }}
                >
                  <Image
                    source={{ uri: PRO_BADGE_URL }}
                    style={{ width: 15, height: 15 }}
                    contentFit="contain"
                  />
                  <Text style={{ color: '#FCD34D', fontSize: 11, fontWeight: '900' }}>
                    Reel-Smart Pro
                  </Text>
                </View>
              ) : (
                <View
                  style={{
                    backgroundColor: 'rgba(45,212,191,0.12)',
                    borderRadius: 999,
                    paddingHorizontal: 12,
                    paddingVertical: 5,
                    marginTop: 8,
                    borderWidth: 1,
                    borderColor: 'rgba(45,212,191,0.3)',
                  }}
                >
                  <Text style={{ color: tealLight, fontSize: 11, fontWeight: '700' }}>
                    🎣 Reel-Smart Angler
                  </Text>
                </View>
              )}

              {editing && (
                <Text style={{ color: 'rgba(245,158,11,0.65)', fontSize: 11, marginTop: 10 }}>
                  Tap your photo to change it
                </Text>
              )}
            </View>
          </View>

          {/* ── QUICK STATS ── */}
          <View style={{ marginHorizontal: 16, marginBottom: 20 }}>
            <View
              style={{
                backgroundColor: cardBg,
                borderRadius: 14,
                padding: 16,
                borderWidth: 1,
                borderColor: cardBorder,
                flexDirection: 'row',
                justifyContent: 'space-around',
              }}
            >
              {[
                { label: 'Catches', value: stats.total, emoji: '🎣' },
                { label: 'Species', value: stats.species, emoji: '🐟' },
                { label: 'Fresh', value: stats.freshwater, emoji: '💧' },
                { label: 'Salt', value: stats.saltwater, emoji: '🌊' },
              ].map((s) => (
                <View key={s.label} style={{ alignItems: 'center' }}>
                  <Text style={{ fontSize: 18, marginBottom: 2 }}>{s.emoji}</Text>
                  <Text style={{ fontSize: 22, fontWeight: '900', color: tealLight }}>
                    {s.value}
                  </Text>
                  <Text
                    style={{
                      fontSize: 9,
                      color: 'rgba(255,255,255,0.45)',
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
          </View>

          {/* ── ACHIEVEMENTS PROGRESS (synced) ── */}
          <View style={{ marginHorizontal: 16, marginBottom: 20 }}>
            <SectionLabel label="Achievements" />
            <TouchableOpacity
              onPress={() => router.push('/achievements' as any)}
              activeOpacity={0.85}
              style={{
                backgroundColor: cardBg,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: cardBorder,
                padding: 16,
              }}
            >
              {/* Progress bar row */}
              <View
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: isSubscribed
                      ? 'rgba(252,211,77,0.15)'
                      : 'rgba(255,255,255,0.08)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1.5,
                    borderColor: isSubscribed ? 'rgba(252,211,77,0.5)' : cardBorder,
                  }}
                >
                  {isSubscribed ? (
                    <Trophy size={22} color="#FCD34D" fill="rgba(252,211,77,0.3)" />
                  ) : (
                    <Lock size={20} color="rgba(255,255,255,0.3)" />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 14 }}>
                      {isSubscribed
                        ? `${unlockedAchievements.length} / ${ACHIEVEMENTS.length} Unlocked`
                        : 'Pro Feature'}
                    </Text>
                    <Text
                      style={{
                        color: isSubscribed ? '#FCD34D' : 'rgba(255,255,255,0.3)',
                        fontWeight: '800',
                        fontSize: 14,
                      }}
                    >
                      {isSubscribed ? `${achievementPct}%` : '—'}
                    </Text>
                  </View>
                  <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, marginTop: 2 }}>
                    {isSubscribed
                      ? 'Tap to view all achievements'
                      : 'Upgrade to track achievements'}
                  </Text>
                </View>
                <ChevronRight size={16} color="rgba(255,255,255,0.3)" />
              </View>

              {/* Progress bar */}
              <View
                style={{
                  height: 7,
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  borderRadius: 4,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    height: '100%',
                    width: isSubscribed ? `${achievementPct}%` : '0%',
                    backgroundColor: '#FCD34D',
                    borderRadius: 4,
                  }}
                />
              </View>

              {/* Recent unlocked badges */}
              {isSubscribed && recentUnlocked.length > 0 && (
                <View
                  style={{
                    flexDirection: 'row',
                    gap: 8,
                    marginTop: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  {recentUnlocked.map((a) => (
                    <View
                      key={a.id}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                        backgroundColor: a.color + '22',
                        borderRadius: 999,
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderWidth: 1,
                        borderColor: a.color + '44',
                      }}
                    >
                      <Text style={{ fontSize: 13 }}>{a.emoji}</Text>
                      <Text style={{ color: a.color, fontSize: 11, fontWeight: '700' }}>
                        {a.title}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* ── ANGLER INFO (editable) ── */}
          <View style={{ marginHorizontal: 16, marginBottom: 20 }}>
            <SectionLabel label="Angler Info" />
            <View
              style={{
                backgroundColor: cardBg,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: editing ? 'rgba(245,158,11,0.4)' : cardBorder,
                overflow: 'hidden',
              }}
            >
              <InfoRow
                icon={<BookOpen size={16} color={tealLight} />}
                label="Bio / About Me"
                editing={editing}
                value={profile.bio}
                draftValue={draft.bio}
                placeholder="e.g. Weekend bass angler from Florida..."
                onChangeText={(v) => setDraftField('bio', v)}
                multiline
                noBorder={false}
              />
              <InfoRow
                icon={<MapPin size={16} color={tealLight} />}
                label="Home State"
                editing={editing}
                value={profile.home_state}
                draftValue={draft.home_state}
                placeholder="e.g. Florida"
                onChangeText={(v) => setDraftField('home_state', v)}
                noBorder={false}
              />
              <InfoRow
                icon={<Fish size={16} color={tealLight} />}
                label="Favorite Species"
                editing={editing}
                value={profile.fav_species}
                draftValue={draft.fav_species}
                placeholder="e.g. Largemouth Bass"
                onChangeText={(v) => setDraftField('fav_species', v)}
                noBorder={false}
              />
              <InfoRow
                icon={<Clock size={16} color={tealLight} />}
                label="Years Fishing"
                editing={editing}
                value={profile.years_fishing}
                draftValue={draft.years_fishing}
                placeholder="e.g. 12 years"
                onChangeText={(v) => setDraftField('years_fishing', v)}
                noBorder={false}
              />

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
                      letterSpacing: 0.5,
                      marginLeft: 10,
                    }}
                  >
                    Preferred Water
                  </Text>
                </View>
                {editing ? (
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    {WATER_OPTIONS.map((opt) => (
                      <TouchableOpacity
                        key={opt}
                        onPress={() => setDraftField('preferred_water', opt)}
                        style={{
                          paddingHorizontal: 14,
                          paddingVertical: 7,
                          borderRadius: 999,
                          backgroundColor:
                            draft.preferred_water === opt
                              ? 'rgba(45,212,191,0.28)'
                              : 'rgba(255,255,255,0.07)',
                          borderWidth: 1,
                          borderColor:
                            draft.preferred_water === opt ? tealLight : 'rgba(255,255,255,0.15)',
                        }}
                      >
                        <Text
                          style={{
                            color:
                              draft.preferred_water === opt ? tealLight : 'rgba(255,255,255,0.5)',
                            fontSize: 13,
                            fontWeight: '700',
                          }}
                        >
                          {opt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : (
                  <Text
                    style={{
                      fontSize: 14,
                      color: profile.preferred_water
                        ? 'rgba(255,255,255,0.85)'
                        : 'rgba(255,255,255,0.3)',
                      marginTop: 2,
                    }}
                  >
                    {profile.preferred_water || 'Not set'}
                  </Text>
                )}
              </View>

              {/* Fishing Style */}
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
                      letterSpacing: 0.5,
                      marginLeft: 10,
                    }}
                  >
                    Fishing Style
                  </Text>
                </View>
                {editing ? (
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    {STYLE_OPTIONS.map((opt) => (
                      <TouchableOpacity
                        key={opt}
                        onPress={() => setDraftField('fishing_style', opt)}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 999,
                          backgroundColor:
                            draft.fishing_style === opt
                              ? 'rgba(45,212,191,0.28)'
                              : 'rgba(255,255,255,0.07)',
                          borderWidth: 1,
                          borderColor:
                            draft.fishing_style === opt ? tealLight : 'rgba(255,255,255,0.15)',
                        }}
                      >
                        <Text
                          style={{
                            color:
                              draft.fishing_style === opt ? tealLight : 'rgba(255,255,255,0.5)',
                            fontSize: 12,
                            fontWeight: '700',
                          }}
                        >
                          {opt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : (
                  <Text
                    style={{
                      fontSize: 14,
                      color: profile.fishing_style
                        ? 'rgba(255,255,255,0.85)'
                        : 'rgba(255,255,255,0.3)',
                      marginTop: 2,
                    }}
                  >
                    {profile.fishing_style || 'Not set'}
                  </Text>
                )}
              </View>

              <InfoRow
                icon={<Anchor size={16} color={tealLight} />}
                label="Boat / Watercraft"
                editing={editing}
                value={profile.boat_type}
                draftValue={draft.boat_type}
                placeholder="e.g. Bass Boat, Kayak, Shore..."
                onChangeText={(v) => setDraftField('boat_type', v)}
                noBorder
              />
            </View>
          </View>

          {/* ── PERSONAL RECORDS (synced with catches + achievements) ── */}
          <View style={{ marginHorizontal: 16, marginBottom: 20 }}>
            <SectionLabel label="Personal Records" />
            <View
              style={{
                backgroundColor: cardBg,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: cardBorder,
                overflow: 'hidden',
              }}
            >
              {[
                {
                  icon: '⚖️',
                  label: 'Heaviest Catch',
                  value: stats.heaviest
                    ? `${stats.heaviest.estimated_weight_lb} lbs — ${stats.heaviest.species}`
                    : 'No catches yet',
                  sub: stats.heaviest?.location_name ?? '',
                },
                {
                  icon: '📏',
                  label: 'Longest Catch',
                  value: stats.longest
                    ? `${stats.longest.estimated_length_in}" — ${stats.longest.species}`
                    : 'No catches yet',
                  sub: stats.longest?.location_name ?? '',
                },
                {
                  icon: '🐟',
                  label: 'Unique Species',
                  value: stats.species > 0 ? `${stats.species} species identified` : 'None yet',
                  sub: stats.species > 0 ? stats.total + ' total catches' : '',
                },
              ].map((r, i) => (
                <View
                  key={r.label}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    borderBottomWidth: i < 2 ? 1 : 0,
                    borderColor: cardBorder,
                  }}
                >
                  <Text style={{ fontSize: 26, marginRight: 14 }}>{r.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 10,
                        color: tealLight,
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                      }}
                    >
                      {r.label}
                    </Text>
                    <Text
                      style={{
                        fontSize: 14,
                        color: 'rgba(255,255,255,0.88)',
                        marginTop: 2,
                        fontWeight: '700',
                      }}
                    >
                      {r.value}
                    </Text>
                    {r.sub ? (
                      <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginTop: 1 }}>
                        {r.sub}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ))}

              {/* Achievements snapshot */}
              {isSubscribed && unlockedAchievements.length > 0 && (
                <View
                  style={{
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    borderTopWidth: 1,
                    borderColor: cardBorder,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 26, marginRight: 14 }}>🏆</Text>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 10,
                        color: '#FCD34D',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                      }}
                    >
                      Achievements
                    </Text>
                    <Text
                      style={{
                        fontSize: 14,
                        color: 'rgba(255,255,255,0.88)',
                        marginTop: 2,
                        fontWeight: '700',
                      }}
                    >
                      {unlockedAchievements.length} of {ACHIEVEMENTS.length} unlocked
                    </Text>
                    <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginTop: 1 }}>
                      {unlockedAchievements[unlockedAchievements.length - 1]?.emoji} Latest:{' '}
                      {unlockedAchievements[unlockedAchievements.length - 1]?.title ?? '—'}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => router.push('/achievements' as any)}>
                    <ChevronRight size={18} color="rgba(255,255,255,0.3)" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* ── MEMBERSHIP ── */}
          <View style={{ marginHorizontal: 16, marginBottom: 20 }}>
            <SectionLabel label="Membership" />
            {isSubscribed ? (
              <View
                style={{
                  backgroundColor: 'rgba(20,12,2,0.88)',
                  borderRadius: 18,
                  padding: 18,
                  borderWidth: 2,
                  borderColor: 'rgba(245,158,11,0.7)',
                  shadowColor: '#F59E0B',
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.5,
                  shadowRadius: 22,
                  elevation: 12,
                  gap: 14,
                }}
              >
                {/* Active status row */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 24,
                      backgroundColor: 'rgba(245,158,11,0.18)',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 1.5,
                      borderColor: 'rgba(245,158,11,0.5)',
                    }}
                  >
                    <Image
                      source={{ uri: PRO_BADGE_URL }}
                      style={{ width: 24, height: 24 }}
                      contentFit="contain"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={{ color: '#FCD34D', fontSize: 16, fontWeight: '900' }}>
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
                        <Text style={{ color: '#F59E0B', fontSize: 9, fontWeight: '900' }}>
                          ACTIVE ✓
                        </Text>
                      </View>
                    </View>
                    <Text style={{ color: 'rgba(165,243,252,0.55)', fontSize: 12, marginTop: 3 }}>
                      All features unlocked · Synced to {auth.user?.email}
                    </Text>
                  </View>
                </View>

                {/* Manage subscription row */}
                <TouchableOpacity
                  onPress={() => {
                    if (Platform.OS === 'android') {
                      setShowManageSubscription(true);
                    } else {
                      // iOS: deep-link to App Store subscription management
                      Linking.openURL('https://apps.apple.com/account/subscriptions').catch(() => {
                        Linking.openURL('itms-apps://apps.apple.com/account/subscriptions');
                      });
                    }
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    backgroundColor: 'rgba(45,212,191,0.1)',
                    borderRadius: 12,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: 'rgba(45,212,191,0.3)',
                  }}
                >
                  <CreditCard size={16} color="#2DD4BF" />
                  <Text style={{ color: '#2DD4BF', fontSize: 13, fontWeight: '700', flex: 1 }}>
                    Manage / Change Plan
                  </Text>
                  <Text style={{ color: 'rgba(255,255,255,0.25)', fontSize: 11 }}>
                    {Platform.OS === 'android' ? 'Stripe ›' : 'App Store ›'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => router.push('/paywall' as any)}
                activeOpacity={0.85}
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
                    <Text style={{ color: '#FCD34D', fontSize: 15, fontWeight: '800' }}>
                      Upgrade to Reel-Smart Pro
                    </Text>
                    <Text style={{ color: 'rgba(165,243,252,0.5)', fontSize: 12, marginTop: 2 }}>
                      Achievements · Tides · AI Fish ID · 7-Day Forecast
                    </Text>
                  </View>
                  <View
                    style={{
                      backgroundColor: teal,
                      borderRadius: 10,
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>Go Pro</Text>
                  </View>
                </View>
              </TouchableOpacity>
            )}
          </View>

          {/* ── COMMUNITY & SOCIAL ── */}
          <View style={{ marginHorizontal: 16, marginBottom: 20 }}>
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
              {/* Share my profile */}
              <TouchableOpacity
                onPress={handleShareProfile}
                activeOpacity={0.8}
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
                    backgroundColor: 'rgba(45,212,191,0.15)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: 'rgba(45,212,191,0.3)',
                  }}
                >
                  <Share2 size={18} color={tealLight} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '700' }}>
                    Share My Angler Profile
                  </Text>
                  <Text style={{ color: 'rgba(165,243,252,0.45)', fontSize: 12, marginTop: 2 }}>
                    Share catches, species & achievements
                  </Text>
                </View>
                <ChevronRight size={16} color="rgba(255,255,255,0.3)" />
              </TouchableOpacity>

              {/* Facebook page */}
              <TouchableOpacity
                onPress={handleOpenFacebook}
                activeOpacity={0.8}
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
                  <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '700' }}>
                    Reel-Smart on Facebook
                  </Text>
                  <Text style={{ color: 'rgba(165,243,252,0.45)', fontSize: 12, marginTop: 2 }}>
                    Follow for tips, events & community catches
                  </Text>
                </View>
                <ChevronRight size={16} color="rgba(255,255,255,0.3)" />
              </TouchableOpacity>

              {/* Community tab shortcut */}
              <TouchableOpacity
                onPress={() => router.push('/community' as any)}
                activeOpacity={0.8}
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
                    backgroundColor: 'rgba(45,212,191,0.12)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: 'rgba(45,212,191,0.25)',
                  }}
                >
                  <Fish size={18} color={tealLight} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '700' }}>
                    Community Feed
                  </Text>
                  <Text style={{ color: 'rgba(165,243,252,0.45)', fontSize: 12, marginTop: 2 }}>
                    View & share catches and fishing tips
                  </Text>
                </View>
                <ChevronRight size={16} color="rgba(255,255,255,0.3)" />
              </TouchableOpacity>
            </View>
          </View>

          {/* ── LOG OUT ── */}
          <View style={{ marginHorizontal: 16, marginBottom: 12 }}>
            <TouchableOpacity
              onPress={handleLogOut}
              style={{
                backgroundColor: 'rgba(13,148,136,0.18)',
                borderRadius: 14,
                padding: 17,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                borderWidth: 1.5,
                borderColor: 'rgba(45,212,191,0.45)',
                shadowColor: tealLight,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.3,
                shadowRadius: 10,
                elevation: 6,
              }}
            >
              <LogOut size={19} color={tealLight} />
              <Text style={{ color: tealLight, fontSize: 15, fontWeight: '800' }}>Log Out</Text>
            </TouchableOpacity>
          </View>

          {/* ── DELETE ACCOUNT ── */}
          <View style={{ marginHorizontal: 16, marginBottom: 8 }}>
            <TouchableOpacity
              onPress={handleDeleteAccount}
              style={{
                backgroundColor: 'rgba(127,29,29,0.3)',
                borderRadius: 14,
                padding: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                borderWidth: 1,
                borderColor: 'rgba(248,113,113,0.3)',
              }}
            >
              <Trash2 size={18} color="#F87171" />
              <Text style={{ color: '#F87171', fontSize: 15, fontWeight: '700' }}>
                Delete Account
              </Text>
            </TouchableOpacity>
            <Text
              style={{
                color: 'rgba(255,255,255,0.28)',
                fontSize: 11,
                textAlign: 'center',
                marginTop: 8,
              }}
            >
              This will permanently delete all your data
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingAnimatedView>

      <BottomNavBar />

      {/* Manage Subscription WebView — Android Stripe portal */}
      <StripeUpgradeWebView
        visible={showManageSubscription}
        onClose={() => setShowManageSubscription(false)}
        userEmail={auth?.user?.email}
      />
    </View>
  );
}
