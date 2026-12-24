import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Trophy, Lock, LogIn, UserPlus } from 'lucide-react-native';
import { useInAppPurchase } from '@/utils/iap';
import BottomNavBar from '@/components/BottomNavBar';
import RisingBubbles from '@/components/RisingBubbles';
import CoralBackground from '@/components/CoralBackground';
import { useTheme } from '@/utils/useTheme';
import { useAuth } from '@/utils/auth/useAuth';
import { authFetch } from '@/utils/auth/getSession';
import { ACHIEVEMENTS, getAchievementProgress } from '@/data/achievements';

const UNDERWATER_BG = require('../../assets/images/underwater-reef.jpg');
const PRO_BADGE_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;
export default function AchievementsScreen() {
  const { isDark, colors } = useTheme();
  const tealLight = colors.teal;
  const cardBorder = colors.cardBorder;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isSubscribed } = useInAppPurchase();
  const { auth, isAuthenticated, isReady, signIn, signUp } = useAuth();
  const [catches, setCatches] = useState<any[]>([]);

  // Refresh catches every time this screen gains focus so achievements
  // are always in sync with the latest catch log (same approach as Profile).
  useFocusEffect(
    useCallback(() => {
      if (!auth?.user?.id) {
        setCatches([]);
        return;
      }
      authFetch(`${process.env.EXPO_PUBLIC_APP_URL}/api/catches?userId=${auth.user.id}`)
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d)) setCatches(d);
        })
        .catch(console.error);
    }, [auth?.user?.id])
  );

  const getProgress = (a: (typeof ACHIEVEMENTS)[0]) => getAchievementProgress(a, catches);

  const unlocked = ACHIEVEMENTS.filter((a) => getProgress(a).done).length;

  // Auth gate — shown when not signed in
  const AuthGate = () => (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 }}>
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: 20,
          padding: 32,
          alignItems: 'center',
          borderWidth: 1,
          borderColor: cardBorder,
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
          <Trophy size={32} color={tealLight} />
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
          Sign In to Track Achievements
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
          Your achievements are tied to your catch log. Sign in so your milestones are always in
          sync with your profile.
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
          <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 15 }}>Sign In</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => signUp()}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: colors.inputBg,
            borderRadius: 999,
            paddingHorizontal: 28,
            paddingVertical: 14,
            width: '100%',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: cardBorder,
          }}
        >
          <UserPlus size={16} color={tealLight} />
          <Text style={{ color: tealLight, fontWeight: '800', fontSize: 15 }}>Create Account</Text>
        </TouchableOpacity>
      </View>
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
          <RisingBubbles />
        </>
      ) : <CoralBackground />}

      {/* Header — no logo on premium screens */}
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 28 }}>
        {/* Title + PRO badge */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Text style={[styles.pageTitle, { color: colors.text, textShadowColor: isDark ? 'rgba(0,0,0,0.5)' : 'transparent' }]}>Achievements</Text>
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
                shadowColor: '#F59E0B',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.55,
                shadowRadius: 12,
                elevation: 8,
              }}
            >
              <Image
                source={{ uri: PRO_BADGE_URL }}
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
        </View>

        {isAuthenticated && isSubscribed && (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}>
              <Trophy size={32} color="#FCD34D" fill="#FCD34D" />
              <View>
                <Text style={{ color: '#FFF', fontSize: 28, fontWeight: '900' }}>
                  {unlocked}/{ACHIEVEMENTS.length}
                </Text>
                <Text style={{ color: tealLight, fontSize: 13 }}>Achievements Unlocked</Text>
              </View>
            </View>
            <View
              style={{
                height: 8,
                backgroundColor: 'rgba(255,255,255,0.15)',
                borderRadius: 4,
                marginTop: 16,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: '100%',
                  width: `${(unlocked / ACHIEVEMENTS.length) * 100}%`,
                  backgroundColor: '#FCD34D',
                  borderRadius: 4,
                }}
              />
            </View>
            <Text style={{ color: colors.cardTextMuted, fontSize: 11, marginTop: 6 }}>
              {Math.round((unlocked / ACHIEVEMENTS.length) * 100)}% complete
            </Text>
          </>
        )}
      </View>

      {/* Gate order: auth → pro → content */}
      {!isReady ? null : !isAuthenticated ? (
        <AuthGate />
      ) : !isSubscribed ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 }}>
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
              shadowOpacity: 0.3,
              shadowRadius: 24,
              elevation: 10,
            }}
          >
            {/* Pro badge image — replaces crown circle */}
            <Image
              source={{ uri: PRO_BADGE_URL }}
              style={{ width: 80, height: 80, marginBottom: 18 }}
              contentFit="contain"
            />
            {/* Gold-outlined "Reel-Smart Pro" label */}
            <Text
              style={{
                fontSize: 22,
                fontWeight: '900',
                color: isDark ? '#FCD34D' : '#8A5B00',
                textShadowColor: isDark ? 'rgba(245,158,11,0.6)' : 'transparent',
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
              Achievements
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
              Upgrade to Reel-Smart Pro to unlock achievements, track your milestones, and compete
              across {ACHIEVEMENTS.length} fishing challenges.
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/paywall' as any)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: isDark ? 'rgba(245,158,11,0.18)' : '#FFF4D6',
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
              }}
            >
              <Image
                source={{ uri: PRO_BADGE_URL }}
                style={{ width: 22, height: 22 }}
                contentFit="contain"
              />
              <Text
                style={{ color: isDark ? '#FCD34D' : '#8A5B00', fontWeight: '900', fontSize: 15, letterSpacing: 0.3 }}
              >
                Unlock Achievements
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 90 }}
        >
          <Text style={[styles.sectionLabel, { marginBottom: 14 }]}>
            {unlocked} Unlocked · {ACHIEVEMENTS.length - unlocked} Remaining
          </Text>
          {ACHIEVEMENTS.map((a) => {
            const { current, done } = getProgress(a);
            const pct = Math.min(1, current / a.requirement);
            return (
              <View
                key={a.id}
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.card,
                    marginBottom: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderColor: done ? a.color + '55' : cardBorder,
                  },
                ]}
              >
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    backgroundColor: done ? a.color + '25' : colors.inputBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 14,
                    borderWidth: 1,
                    borderColor: done ? a.color + '40' : cardBorder,
                  }}
                >
                  {done ? (
                    <Text style={{ fontSize: 26 }}>{a.emoji}</Text>
                  ) : (
                    <Lock size={22} color={colors.textMuted} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '800',
                        color: done ? colors.cardText : colors.textMuted,
                      }}
                    >
                      {a.title}
                    </Text>
                    {done && (
                      <View
                        style={{
                          backgroundColor: a.color + '28',
                          borderRadius: 999,
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          borderWidth: 1,
                          borderColor: a.color + '40',
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: '700', color: a.color }}>
                          ✓ Done
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text style={{ fontSize: 12, color: colors.cardTextMuted, marginTop: 2 }}>
                    {a.description}
                  </Text>
                  <View
                    style={{
                      height: 4,
                      backgroundColor: colors.inputBg,
                      borderRadius: 2,
                      marginTop: 8,
                      overflow: 'hidden',
                    }}
                  >
                    <View
                      style={{
                        height: '100%',
                        width: `${pct * 100}%`,
                        backgroundColor: done ? a.color : colors.cardBorder,
                        borderRadius: 2,
                      }}
                    />
                  </View>
                  <Text style={{ fontSize: 10, color: colors.cardTextMuted, marginTop: 3 }}>
                    {a.metric === 'weight'
                      ? `${current.toFixed(1)} / ${a.requirement} lbs`
                      : `${Math.min(current, a.requirement)} / ${a.requirement}`}
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
      <BottomNavBar />
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#040B1C' },
  overlay: { backgroundColor: 'rgba(4, 11, 28, 0.52)' },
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
    padding: 16,
    borderWidth: 1,
  },
});
