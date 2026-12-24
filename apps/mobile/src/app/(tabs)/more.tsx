import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Fish,
  BookOpen,
  Trophy,
  User,
  Settings,
  Map as MapIcon,
  AlertCircle,
  ChevronRight,
  LogIn,
  LogOut,
  ExternalLink,
  Sparkles,
  Flag,
  Users,
} from 'lucide-react-native';
import { openURL } from 'expo-linking';
import * as StoreReview from 'expo-store-review';
import { useAuth } from '@/utils/auth/useAuth';
import { useInAppPurchase } from '@/utils/iap';
import LogoBadge from '@/components/LogoBadge';
import RisingBubbles from '@/components/RisingBubbles';
import CoralBackground from '@/components/CoralBackground';
import { useTheme } from '@/utils/useTheme';
import UpgradeSheet from '@/components/UpgradeSheet';

const UNDERWATER_BG = require('../../../assets/images/underwater-reef.jpg');
const PRO_BADGE_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;
const tealLight = '#2DD4BF';
const cardBorder = 'rgba(45, 212, 191, 0.28)';

const MENU_ITEMS = [
  {
    section: 'Report Content',
    items: [
      {
        label: 'Report Objectionable Content',
        sub: 'Email: support@reel-smart.com',
        icon: Flag,
        color: '#F87171',
        bg: 'rgba(127,29,29,0.32)',
        route: null,
        action: () =>
          openURL('mailto:support@reel-smart.com?subject=Report%20Objectionable%20Content'),
      },
    ],
  },
  {
    section: 'Fishing',
    items: [
      {
        label: 'Community',
        sub: 'Catches, tips & fellow anglers',
        icon: Users,
        color: '#2DD4BF',
        bg: 'rgba(13,148,136,0.28)',
        route: '/community',
      },
      {
        label: 'My Catches',
        sub: 'View your logged catch history',
        icon: Fish,
        color: '#A78BFA',
        bg: 'rgba(76,29,149,0.32)',
        route: '/catches',
      },
      {
        label: 'Species Guide',
        sub: '15 freshwater & saltwater species',
        icon: BookOpen,
        color: '#34D399',
        bg: 'rgba(6,95,70,0.32)',
        route: '/species-guide',
      },
      {
        label: 'Fishing Map',
        sub: 'GPS-based fishing spot finder',
        icon: MapIcon,
        color: '#38BDF8',
        bg: 'rgba(14,116,144,0.28)',
        route: '/(tabs)/map',
      },
    ],
  },
  {
    section: 'My Account',
    items: [
      {
        label: 'Achievements',
        sub: 'Unlock badges and milestones',
        icon: Trophy,
        color: '#F87171',
        bg: 'rgba(127,29,29,0.32)',
        route: '/achievements',
      },
      {
        label: 'Profile',
        sub: 'Edit your angler profile',
        icon: User,
        color: '#FCD34D',
        bg: 'rgba(120,53,15,0.32)',
        route: '/profile',
      },
    ],
  },
  {
    section: 'Info & Settings',
    items: [
      {
        label: 'Fishing Regulations',
        sub: 'Official U.S. state agency rules',
        icon: AlertCircle,
        color: '#F87171',
        bg: 'rgba(127,29,29,0.32)',
        route: '/regulations',
      },
      {
        label: 'Settings',
        sub: 'Units, notifications, and more',
        icon: Settings,
        color: '#94A3B8',
        bg: 'rgba(30,41,59,0.5)',
        route: '/settings',
      },
      {
        label: 'Follow Us on Facebook',
        sub: 'Stay updated with Reel-Smart news',
        icon: ExternalLink,
        color: '#60A5FA',
        bg: 'rgba(24,119,242,0.22)',
        route: null,
        action: () => openURL('https://www.facebook.com/profile.php?id=61593363863160'),
      },
    ],
  },
  {
    section: 'About & Attributions',
    items: [
      {
        label: 'Photo Credits',
        sub: 'iNaturalist CC-licensed images',
        icon: ExternalLink,
        color: '#34D399',
        bg: 'rgba(6,95,70,0.32)',
        route: null,
        action: () => openURL('https://www.inaturalist.org'),
      },
    ],
  },
  {
    section: 'Legal',
    items: [
      {
        label: 'Privacy Policy',
        sub: 'How we handle your data',
        icon: ExternalLink,
        color: '#60A5FA',
        bg: 'rgba(59,130,246,0.25)',
        route: null,
        action: () => openURL('https://reel-smart.com/privacy-policy'),
      },
      {
        label: 'Terms of Use',
        sub: 'End User License Agreement (EULA)',
        icon: ExternalLink,
        color: '#60A5FA',
        bg: 'rgba(59,130,246,0.25)',
        route: null,
        action: () => openURL('https://reel-smart.com/end-user-agreement-eula'),
      },
      {
        label: 'Developer & Safety',
        sub: 'About the team and safety info',
        icon: ExternalLink,
        color: '#60A5FA',
        bg: 'rgba(59,130,246,0.25)',
        route: null,
        action: () => openURL('https://reel-smart.com/about'),
      },
      {
        label: 'Report Abuse / Block User',
        sub: 'Report offensive content or block a user',
        icon: Flag,
        color: '#F87171',
        bg: 'rgba(127,29,29,0.25)',
        route: null,
        action: () => openURL('https://reel-smart.com/contact'),
      },
      {
        label: 'Request Data Removal',
        sub: 'Delete your account or personal data',
        icon: ExternalLink,
        color: '#F87171',
        bg: 'rgba(127,29,29,0.25)',
        route: null,
        action: () => openURL('https://reel-smart.com/contact'),
      },
    ],
  },
];

export default function MoreScreen() {
  const { isDark, colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { auth, signIn, signOut } = useAuth();
  const { isSubscribed } = useInAppPurchase();
  const [showUpgrade, setShowUpgrade] = useState(false);

  // Pulsing glow animation for the Pro upgrade card
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isSubscribed) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 1600,
            useNativeDriver: false,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 1600,
            useNativeDriver: false,
          }),
        ])
      ).start();
    }
  }, [isSubscribed, glowAnim]);

  const glowBorderColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(245,158,11,0.45)', 'rgba(245,158,11,0.95)'],
  });

  const glowShadowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.85],
  });

  const handleRateApp = async () => {
    try {
      const isAvailable = await StoreReview.isAvailableAsync();
      if (isAvailable) {
        await StoreReview.requestReview();
      } else {
        // Fall back to opening the store listing directly
        if (Platform.OS === 'android') {
          openURL('market://details?id=com.createinc.a0d94811d4bed4c27812aa3eee4f367d1');
        } else {
          openURL('itms-apps://itunes.apple.com/app/id0000000000?action=write-review');
        }
      }
    } catch (e) {
      console.error('[MoreScreen] handleRateApp error:', e);
    }
  };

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

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      >
        {/* Header */}
        <View
          style={{
            paddingTop: insets.top + 20,
            paddingHorizontal: 20,
            alignItems: 'center',
            paddingBottom: 28,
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
            <LogoBadge size={90} />
          </View>
          <Text style={[styles.pageTitle, { color: colors.text, textShadowColor: isDark ? 'rgba(0,0,0,0.5)' : 'transparent' }]}>More</Text>
          <Text style={[styles.pageSub, { color: colors.textSub }]}>All features & settings</Text>
        </View>

        {/* Auth card */}
        <View style={{ marginHorizontal: 16, marginBottom: 4 }}>
          {auth ? (
            <View style={[styles.proCard, { gap: 0, backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: 'rgba(13,148,136,0.5)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 2,
                  borderColor: tealLight,
                }}
              >
                <Text style={{ color: '#FFF', fontSize: 18, fontWeight: '900' }}>
                  {(auth.user?.name || auth.user?.email || 'A')[0].toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={{ color: colors.cardText, fontSize: 15, fontWeight: '700' }}>
                  {auth.user?.name || 'Angler'}
                </Text>
                <Text style={{ color: colors.cardTextMuted, fontSize: 12, marginTop: 1 }}>
                  {auth.user?.email}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => signOut()}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: 'rgba(239,68,68,0.15)',
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderWidth: 1,
                  borderColor: 'rgba(239,68,68,0.3)',
                }}
              >
                <LogOut size={14} color={isDark ? '#FCA5A5' : '#B42318'} />
                <Text style={{ color: isDark ? '#FCA5A5' : '#B42318', fontSize: 13, fontWeight: '700' }}>Sign Out</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => signIn()}
              style={[styles.proCard, { justifyContent: 'space-between', backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: 'rgba(45,212,191,0.15)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: cardBorder,
                  }}
                >
                  <User size={22} color={tealLight} />
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={{ color: colors.cardText, fontSize: 15, fontWeight: '700' }}>
                    Sign In to Your Account
                  </Text>
                  <Text style={styles.proSub}>Save catches, sync across devices</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 10 }}>
                <LogIn size={16} color={tealLight} />
                <Text style={{ color: tealLight, fontSize: 13, fontWeight: '700' }}>Sign In</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* Pro / upgrade card */}
        <View style={{ marginHorizontal: 16, marginTop: 12, marginBottom: 4 }}>
          {isSubscribed ? (
            /* Already subscribed — show Pro badge with gold glow */
            <View
              style={[
                styles.proCard,
                {
                  borderColor: 'rgba(245,158,11,0.55)',
                  shadowColor: '#F59E0B',
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.65,
                  shadowRadius: 18,
                  elevation: 14,
                },
              ]}
            >
              <Image
                source={{ uri: PRO_BADGE_URL }}
                style={{ width: 44, height: 44, marginRight: 14 }}
                contentFit="contain"
              />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.cardText, fontSize: 15, fontWeight: '800' }}>
                  Reel-Smart Pro
                </Text>
                <Text style={styles.proSub}>AI Fish ID · Tides · 7-Day Forecast · More</Text>
              </View>
              <View
                style={{
                  backgroundColor: 'rgba(245,158,11,0.2)',
                  borderRadius: 999,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderWidth: 1,
                  borderColor: 'rgba(245,158,11,0.4)',
                }}
              >
                <Text style={{ color: '#F59E0B', fontSize: 10, fontWeight: '800' }}>PRO ✓</Text>
              </View>
            </View>
          ) : (
            /* ── Pulsing Pro upgrade hero card — opens UpgradeSheet ── */
            <TouchableOpacity onPress={() => setShowUpgrade(true)} activeOpacity={0.88}>
              <Animated.View
                style={[
                  styles.proUpgradeCard,
                  {
                    backgroundColor: isDark ? 'rgba(20, 12, 2, 0.88)' : '#FFFFFF',
                    borderColor: isDark ? glowBorderColor : '#E8C36A',
                    shadowOpacity: glowShadowOpacity,
                  },
                ]}
              >
                {/* Top row: badge + title */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
                  <Image
                    source={{ uri: PRO_BADGE_URL }}
                    style={{ width: 36, height: 36, marginRight: 10 }}
                    contentFit="contain"
                  />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={[styles.proUpgradeTitle, { color: isDark ? '#FCD34D' : '#8A5B00', textShadowColor: 'transparent' }]}>Reel-Smart Pro</Text>
                      <View style={styles.proUpgradePill}>
                        <Sparkles size={10} color="#F59E0B" />
                        <Text style={styles.proUpgradePillText}>UPGRADE</Text>
                      </View>
                    </View>
                    <Text style={{ color: colors.cardTextMuted, fontSize: 12, marginTop: 2 }}>
                      Unlock the full fishing experience
                    </Text>
                  </View>
                </View>

                {/* Feature bullets */}
                <View style={{ gap: 8, marginBottom: 14 }}>
                  {[
                    { emoji: '🤖', text: 'Unlimited AI Fish ID — snap & identify instantly' },
                    { emoji: '🌊', text: 'Live Tide Data & 7-Day Fishing Forecast' },
                    { emoji: '🌙', text: 'Solunar Feed Times for peak catch windows' },
                    { emoji: '🏆', text: 'Achievements, Badges & Unlimited Catch History' },
                  ].map((f) => (
                    <View
                      key={f.text}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
                    >
                      <Text style={{ fontSize: 16 }}>{f.emoji}</Text>
                      <Text
                        style={{
                          fontSize: 12.5,
                          color: colors.cardText,
                          flex: 1,
                          lineHeight: 17,
                        }}
                      >
                        {f.text}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Plan hint row */}
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                  {[
                    { label: 'Monthly', sub: 'Flexible' },
                    { label: 'Annual', sub: 'Best value ⭐' },
                  ].map((plan) => (
                    <View
                      key={plan.label}
                      style={{
                        flex: 1,
                        backgroundColor: plan.label === 'Annual'
                          ? (isDark ? 'rgba(245,158,11,0.15)' : '#FFF4D6')
                          : (isDark ? 'rgba(255,255,255,0.06)' : colors.inputBg),
                        borderRadius: 10,
                        padding: 9,
                        borderWidth: 1,
                        borderColor:
                          plan.label === 'Annual'
                            ? 'rgba(245,158,11,0.45)'
                            : 'rgba(45,212,191,0.2)',
                        alignItems: 'center',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: plan.label === 'Annual' ? (isDark ? '#FCD34D' : '#8A5B00') : colors.cardText,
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

                {/* CTA button */}
                <View style={styles.proUpgradeCta}>
                  <Image
                    source={{ uri: PRO_BADGE_URL }}
                    style={{ width: 16, height: 16 }}
                    contentFit="contain"
                  />
                  <Text style={styles.proUpgradeCtaText}>Choose Your Plan</Text>
                  <ChevronRight size={16} color="rgba(255,255,255,0.7)" />
                </View>
              </Animated.View>
            </TouchableOpacity>
          )}
        </View>

        {/* Sections */}
        {MENU_ITEMS.map((section) => (
          <View key={section.section} style={{ marginHorizontal: 16, marginTop: 22 }}>
            <Text style={[styles.sectionLabel, { color: isDark ? '#2DD4BF' : colors.teal }]}>{section.section}</Text>
            <View style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              {section.items.map((item, i) => {
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.label}
                    onPress={() => {
                      if ('action' in item && item.action) {
                        item.action();
                      } else if (item.route) {
                        router.push(item.route as any);
                      }
                    }}
                    style={[
                      styles.menuRow,
                      {
                        borderBottomWidth: i < section.items.length - 1 ? 1 : 0,
                        borderColor: cardBorder,
                      },
                    ]}
                  >
                    <View style={[styles.iconBox, { backgroundColor: isDark ? item.bg : '#EEF5F6', borderColor: colors.cardBorder }]}>
                      <Icon size={20} color={item.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.menuLabel, { color: colors.cardText }]}>{item.label}</Text>
                      <Text style={[styles.menuSub, { color: colors.cardTextMuted }]}>{item.sub}</Text>
                    </View>
                    <ChevronRight size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}

        {/* Dedicated Reel-Smart Pro menu section — opens UpgradeSheet */}
        {!isSubscribed && (
          <View style={{ marginHorizontal: 16, marginTop: 22 }}>
            <Text style={styles.sectionLabel}>Reel-Smart Pro</Text>
            <View style={[styles.menuCard, { borderColor: 'rgba(245,158,11,0.35)' }]}>
              <TouchableOpacity
                onPress={() => setShowUpgrade(true)}
                style={[styles.menuRow, { borderBottomWidth: 0 }]}
              >
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor: 'rgba(120,53,15,0.4)',
                      borderColor: 'rgba(245,158,11,0.3)',
                    },
                  ]}
                >
                  <Image
                    source={{ uri: PRO_BADGE_URL }}
                    style={{ width: 20, height: 20 }}
                    contentFit="contain"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.menuLabel, { color: '#FCD34D' }]}>Upgrade to Pro</Text>
                  <Text style={styles.menuSub}>Monthly or Annual — choose your plan</Text>
                </View>
                <ChevronRight size={16} color="rgba(245,158,11,0.5)" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={{ marginTop: 28, alignItems: 'center', gap: 8 }}>
          <TouchableOpacity
            onPress={handleRateApp}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
          >
            <Image
              source={{ uri: PRO_BADGE_URL }}
              style={{ width: 14, height: 14 }}
              contentFit="contain"
            />
            <Text style={{ color: '#FCD34D', fontSize: 13, fontWeight: '700' }}>
              Rate Reel-Smart
            </Text>
          </TouchableOpacity>
          <Text style={{ color: 'rgba(255,255,255,0.3)', fontSize: 11 }}>
            Reel-Smart v1.0.0 · Made with ❤️ for anglers
          </Text>
        </View>
      </ScrollView>

      {/* Upgrade sheet */}
      <UpgradeSheet
        visible={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        featureTitle="Unlock Reel-Smart Pro"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  overlay: { backgroundColor: 'rgba(4, 11, 28, 0.52)' },
  logoCard: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 20,
    paddingHorizontal: 22,
    paddingVertical: 14,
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
  proCard: {
    backgroundColor: 'rgba(8,20,45,0.75)',
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.28)',
  },
  proSub: { color: 'rgba(165,243,252,0.8)', fontSize: 12, marginTop: 2 },
  // ── Pro upgrade card ──
  proUpgradeCard: {
    backgroundColor: 'rgba(20, 12, 2, 0.88)',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1.5,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 22,
    elevation: 14,
  },
  proUpgradeTitle: {
    color: '#FCD34D',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.2,
    textShadowColor: 'rgba(245,158,11,0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  proUpgradePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(245,158,11,0.2)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.45)',
  },
  proUpgradePillText: {
    color: '#F59E0B',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  proUpgradeCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0D9488',
    borderRadius: 999,
    paddingVertical: 14,
    shadowColor: '#2DD4BF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 8,
  },
  proUpgradeCtaText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
    flex: 1,
    textAlign: 'center',
  },
  freeBadge: {
    backgroundColor: '#FCD34D',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  freeText: { color: '#92400E', fontSize: 10, fontWeight: '800' },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2DD4BF',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  menuCard: {
    backgroundColor: 'rgba(8,20,45,0.68)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.28)',
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.2)',
  },
  menuLabel: { fontSize: 15, fontWeight: '700', color: '#FFF' },
  menuSub: { fontSize: 12, color: 'rgba(255,255,255,0.5)', marginTop: 1 },
});
