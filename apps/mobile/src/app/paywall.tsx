import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  Check,
  Camera,
  CalendarDays,
  Waves,
  Map,
  Zap,
  BookOpen,
  Trophy,
  Fish,
  RefreshCw,
  Star,
  CreditCard,
  Wifi,
} from 'lucide-react-native';
import { useInAppPurchase } from '@/utils/iap';
import { useInAppPurchaseStore } from '@/utils/iap/store';
import {
  OFFERINGS_LOAD_TIMEOUT_MS,
  subscribeToOfferingsResult,
} from '@/utils/iap/useInAppPurchase';
import { useAuthStore } from '@/utils/auth/store';
import StripeUpgradeWebView from '@/components/StripeUpgradeWebView';
import CoralBackground from '@/components/CoralBackground';
import { useTheme } from '@/utils/useTheme';

const UNDERWATER_BG = require('../../assets/images/underwater-reef.jpg');

const teal = '#0D9488';
const tealLight = '#2DD4BF';
const gold = '#F59E0B';

const PRO_FEATURES = [
  {
    icon: Camera,
    color: '#2DD4BF',
    bg: 'rgba(13,148,136,0.25)',
    title: 'Unlimited AI Fish ID',
    desc: 'Identify any species instantly with Google Vision + AI',
  },
  {
    icon: CalendarDays,
    color: '#38BDF8',
    bg: 'rgba(14,116,144,0.25)',
    title: '7-Day Fishing Forecast',
    desc: 'Daily conditions, rain chance & fishing scores',
  },
  {
    icon: Waves,
    color: '#60A5FA',
    bg: 'rgba(37,99,235,0.25)',
    title: 'Live Tide Data',
    desc: 'Real-time high/low tide predictions near you',
  },
  {
    icon: Map,
    color: '#34D399',
    bg: 'rgba(6,95,70,0.25)',
    title: 'GPS Fishing Map',
    desc: 'Plot every catch with precise GPS coordinates',
  },
  {
    icon: Zap,
    color: '#FCD34D',
    bg: 'rgba(120,53,15,0.25)',
    title: 'Solunar Feed Times',
    desc: 'Major & minor feeding windows for peak action',
  },
  {
    icon: BookOpen,
    color: '#A78BFA',
    bg: 'rgba(76,29,149,0.25)',
    title: 'U.S. State Regulations',
    desc: 'Links to official state agency rules',
  },
  {
    icon: Trophy,
    color: '#F87171',
    bg: 'rgba(127,29,29,0.25)',
    title: 'Achievements & Badges',
    desc: 'Track milestones and unlock fishing achievements',
  },
  {
    icon: Fish,
    color: '#2DD4BF',
    bg: 'rgba(13,148,136,0.25)',
    title: 'Unlimited Catch History',
    desc: 'Save and sync all your catches across devices',
  },
];

const PRO_BADGE_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;

/** Find the annual package — RevenueCat sets packageType='ANNUAL' or the product ID contains 'annual' */
function findAnnualPkg(packages: any[]) {
  return (
    packages.find(
      (p) => p.packageType === 'ANNUAL' || p.product?.identifier?.toLowerCase().includes('annual')
    ) ?? null
  );
}

/** Find the monthly package */
function findMonthlyPkg(packages: any[]) {
  return (
    packages.find(
      (p) => p.packageType === 'MONTHLY' || p.product?.identifier?.toLowerCase().includes('monthly')
    ) ?? null
  );
}

/** Derive a per-month string from an annual price string */
function annualPerMonth(priceString: string, priceAmountMicros: number | undefined): string {
  try {
    if (priceAmountMicros) {
      const monthly = priceAmountMicros / 1_000_000 / 12;
      return `$${monthly.toFixed(2)}/mo`;
    }
    const num = parseFloat(priceString.replace(/[^0-9.]/g, ''));
    if (!isNaN(num)) return `$${(num / 12).toFixed(2)}/mo`;
  } catch {
    /* ignore */
  }
  return '';
}

export default function PaywallScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // Allow callers to deep-link to a pre-selected plan:
  //   router.push('/paywall?plan=monthly')  or  router.push('/paywall?plan=annual')
  const { plan: planParam } = useLocalSearchParams<{ plan?: 'monthly' | 'annual' }>();

  const {
    isReady,
    getAvailableSubscriptions,
    purchasePackage,
    restorePurchases,
    isPurchasing,
    isSubscribed,
    reloadOfferings,
  } = useInAppPurchase();
  const { setIsSubscribed } = useInAppPurchaseStore();
  const { auth } = useAuthStore();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  // Three possible states for the plan section:
  //   'loading'  — SDK ready but offerings not yet fetched (Android: BillingClient connecting)
  //   'ready'    — packages available, show plan cards
  //   'error'    — plans unavailable; show retry + Stripe fallback
  const [offeringsState, setOfferingsState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [isRetrying, setIsRetrying] = useState(false);
  // Seed from nav param — annual is default (best value)
  const [selectedPlan, setSelectedPlan] = useState<'annual' | 'monthly'>(
    planParam === 'monthly' ? 'monthly' : 'annual'
  );
  const [showStripeSheet, setShowStripeSheet] = useState(false);

  // Timeout ref — fires after OFFERINGS_WAIT_TIMEOUT_MS if packages never arrive
  const offeringsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Set RevenueCat subscriber email attribute for profile sync ────────────
  useEffect(() => {
    if (!auth?.user?.email || Platform.OS === 'web') return;
    import('react-native-purchases')
      .then(({ default: Purchases }) => {
        Purchases.setAttributes({ email: auth.user.email })
          .then(() => console.log('[Paywall] RevenueCat email attribute set:', auth.user.email))
          .catch((e: unknown) => console.warn('[Paywall] Could not set RC email attribute:', e));
      })
      .catch(() => {});
  }, [auth?.user?.email]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  useEffect(() => {
    if (isSubscribed) {
      router.back();
    }
  }, [isSubscribed, router]);

  // ── Offerings state machine ───────────────────────────────────────────────
  // Read offerings directly from the store so that if they arrive via the
  // background loadOfferings loop (running in _layout.tsx), this useEffect
  // triggers reactively through Zustand's subscriber — no polling needed.
  const { offerings } = useInAppPurchaseStore();

  // Transition to 'ready' as soon as we have packages — whether they arrived
  // from the initial load or a forced reload triggered by this screen.
  useEffect(() => {
    if (!isReady) return;
    const packages = getAvailableSubscriptions();
    if (packages.length > 0) {
      if (offeringsTimeoutRef.current) {
        clearTimeout(offeringsTimeoutRef.current);
        offeringsTimeoutRef.current = null;
      }
      setOfferingsState('ready');
    }
  }, [isReady, offerings, getAvailableSubscriptions]); // `offerings` object triggers on store update

  // Subscribe to the load-completion event when SDK becomes ready.
  // This fires exactly once when loadOfferings finishes — success or failure.
  // Removes the need for an 800 ms polling interval.
  useEffect(() => {
    if (!isReady) return;

    // Check synchronously first — offerings may already be available
    const packages = getAvailableSubscriptions();
    if (packages.length > 0) {
      setOfferingsState('ready');
      return;
    }

    // Start the safety-net timeout
    if (offeringsState !== 'error' && !offeringsTimeoutRef.current) {
      offeringsTimeoutRef.current = setTimeout(() => {
        offeringsTimeoutRef.current = null;
        setOfferingsState((prev) => (prev === 'ready' ? 'ready' : 'error'));
      }, OFFERINGS_LOAD_TIMEOUT_MS);
    }

    // Subscribe to the one-shot completion callback from the retry loop
    const unsub = subscribeToOfferingsResult((success) => {
      if (offeringsTimeoutRef.current) {
        clearTimeout(offeringsTimeoutRef.current);
        offeringsTimeoutRef.current = null;
      }
      setOfferingsState(success ? 'ready' : 'error');
    });

    return () => {
      unsub();
      if (offeringsTimeoutRef.current) {
        clearTimeout(offeringsTimeoutRef.current);
        offeringsTimeoutRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady]); // Only re-run when SDK transitions to ready

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (offeringsTimeoutRef.current) {
        clearTimeout(offeringsTimeoutRef.current);
        offeringsTimeoutRef.current = null;
      }
    };
  }, []);

  // Web message listener for Stripe success
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PURCHASE_SUCCESS') {
        setIsSubscribed(true);
        router.back();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [setIsSubscribed, router]);

  const retryOfferings = useCallback(async () => {
    setIsRetrying(true);
    setOfferingsState('loading');
    // Clear any existing timeout so it doesn't fire while retrying
    if (offeringsTimeoutRef.current) {
      clearTimeout(offeringsTimeoutRef.current);
      offeringsTimeoutRef.current = null;
    }
    try {
      const loaded = await reloadOfferings();
      if (!loaded) {
        setOfferingsState('error');
      }
    } catch {
      setOfferingsState('error');
    } finally {
      setIsRetrying(false);
    }
  }, [reloadOfferings]);

  if (Platform.OS === 'web') {
    const pricingURL = `${process.env.EXPO_PUBLIC_APP_URL}/pricing`;
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {/* @ts-ignore */}
        <iframe
          src={pricingURL}
          title="Upgrade to Pro"
          style={{
            flex: 1,
            border: 'none',
            width: '100%',
            height: '100%',
            marginTop: insets.top + 12,
          }}
        />
      </View>
    );
  }

  const packages = getAvailableSubscriptions();
  const annualPkg = findAnnualPkg(packages);
  const monthlyPkg = findMonthlyPkg(packages);

  // Whichever plan is selected, resolve the package to purchase
  const selectedPkg =
    selectedPlan === 'annual'
      ? (annualPkg ?? monthlyPkg ?? packages[0] ?? null)
      : (monthlyPkg ?? packages[0] ?? null);

  const annualPrice = annualPkg?.product?.priceString ?? null;
  const monthlyPrice = monthlyPkg?.product?.priceString ?? null;
  const annualPerMonthStr = annualPkg
    ? annualPerMonth(
        annualPkg.product?.priceString ?? '',
        annualPkg.product?.price !== undefined
          ? Math.round(annualPkg.product.price * 1_000_000)
          : undefined
      )
    : '';

  const handlePurchase = async () => {
    if (!selectedPkg) {
      const androidHint =
        Platform.OS === 'android'
          ? ' Make sure Google Play is up to date and you are signed into a Google account.'
          : '';
      Alert.alert(
        'Purchase Unavailable',
        `Subscription options could not be loaded. Please check your internet connection and try again.${androidHint}`
      );
      return;
    }
    const result = await purchasePackage({ pkg: selectedPkg });
    if (result?.success) {
      router.back();
    } else if (result?.pending) {
      Alert.alert(
        'Purchase Processing',
        'The store completed your purchase, but RevenueCat is still confirming access. Premium will unlock after confirmation. Try Restore Purchases in a moment if access does not appear.'
      );
    } else if (!result?.cancelled) {
      Alert.alert(
        'Purchase Failed',
        Platform.OS === 'android'
          ? 'Something went wrong with Google Play Billing. Please try again or check your Google Play account.'
          : 'Something went wrong. Please try again.'
      );
    }
  };

  const handleRestore = async () => {
    const result = await restorePurchases();
    if (result?.success) {
      Alert.alert('Restored!', 'Your Pro subscription has been restored.');
      router.back();
    } else if (result?.error) {
      Alert.alert(
        'Restore Unavailable',
        Platform.OS === 'android'
          ? 'Could not connect to Google Play Billing to restore purchases. Please check your connection and try again.'
          : 'Could not connect to the App Store to restore purchases. Please check your connection and try again.'
      );
    } else {
      Alert.alert('Nothing to Restore', 'No previous purchase found for this account.');
    }
  };

  const ctaDisabled = isPurchasing || !isReady || offeringsState !== 'ready';

  // CTA label — actual billed amount is the primary figure
  const ctaLabel = (() => {
    if (offeringsState !== 'ready') return 'Go Pro';
    if (selectedPlan === 'annual') {
      // Show the actual charge — the annual total — as the primary figure
      return `Start Annual Plan — ${annualPrice ?? '...'}/year`;
    }
    return `Start Monthly Plan — ${monthlyPrice ?? '...'}/month`;
  })();

  // ── Plan section — three states ───────────────────────────────────────────
  const renderPlanSection = () => {
    // Loading: SDK ready, offerings still coming in from Play Billing
    if (offeringsState === 'loading' || !isReady) {
      return (
        <View style={[styles.priceCard, { backgroundColor: colors.card, borderColor: colors.cardBorder, alignItems: 'center', gap: 16, paddingVertical: 28 }]}>
          <ActivityIndicator color="#2DD4BF" size="large" />
          <Text
            style={{
              color: 'rgba(165,243,252,0.75)',
              fontSize: 14,
              fontWeight: '600',
              textAlign: 'center',
            }}
          >
            {Platform.OS === 'android'
              ? 'Connecting to Google Play…\nThis can take a few seconds.'
              : 'Loading subscription options…'}
          </Text>
          {Platform.OS === 'android' && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                backgroundColor: 'rgba(45,212,191,0.1)',
                borderRadius: 10,
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderWidth: 1,
                borderColor: 'rgba(45,212,191,0.25)',
              }}
            >
              <Wifi size={13} color="rgba(45,212,191,0.6)" />
              <Text style={{ color: 'rgba(165,243,252,0.5)', fontSize: 11 }}>
                Waiting for Google Play Billing
              </Text>
            </View>
          )}
        </View>
      );
    }

    // Error: timed out waiting for offerings
    if (offeringsState === 'error') {
      return (
        <View style={[styles.priceCard, { backgroundColor: colors.card, borderColor: colors.cardBorder, alignItems: 'center', gap: 14 }]}>
          <Text
            style={{
              color: colors.cardTextMuted,
              fontSize: 13,
              textAlign: 'center',
              lineHeight: 19,
            }}
          >
            {Platform.OS === 'android'
              ? 'Google Play Billing is unavailable. Check your connection and make sure Google Play Services are up to date, then retry.'
              : 'Subscription plans are temporarily unavailable. Check your connection and try again.'}
          </Text>
          <TouchableOpacity
            onPress={retryOfferings}
            disabled={isRetrying}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              backgroundColor: '#0D9488',
              borderRadius: 10,
              paddingHorizontal: 20,
              paddingVertical: 10,
              opacity: isRetrying ? 0.6 : 1,
            }}
          >
            {isRetrying ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <RefreshCw size={14} color="#fff" />
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>Retry</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Android Stripe fallback — primary CTA when Play fails */}
          {Platform.OS === 'android' && (
            <TouchableOpacity
              onPress={() => setShowStripeSheet(true)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: 'rgba(45,212,191,0.15)',
                borderWidth: 1.5,
                borderColor: 'rgba(45,212,191,0.5)',
                borderRadius: 14,
                paddingHorizontal: 24,
                paddingVertical: 13,
                width: '100%',
                justifyContent: 'center',
              }}
            >
              <CreditCard size={18} color="#2DD4BF" />
              <View>
                <Text style={{ color: '#2DD4BF', fontWeight: '800', fontSize: 15 }}>
                  Pay with Card instead
                </Text>
                <Text style={{ color: 'rgba(165,243,252,0.5)', fontSize: 11, marginTop: 1 }}>
                  Secure checkout via Stripe
                </Text>
              </View>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    // Ready: show both plan cards
    return (
      <View style={{ gap: 10 }}>
        {/* Annual plan card */}
        <TouchableOpacity
          onPress={() => setSelectedPlan('annual')}
          activeOpacity={0.85}
          style={[styles.planCard, selectedPlan === 'annual' && styles.planCardSelected, { backgroundColor: colors.card, borderColor: selectedPlan === 'annual' ? '#C88B12' : colors.cardBorder }]}
        >
          {/* Left badge — MOST POPULAR */}
          <View style={styles.mostPopularBadge}>
            <Text style={styles.mostPopularText}>🔥 MOST POPULAR</Text>
          </View>
          {/* Right badge — BEST VALUE */}
          <View style={styles.bestValueBadge}>
            <Star size={10} color="#F59E0B" fill="#F59E0B" />
            <Text style={styles.bestValueText}>BEST VALUE</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[styles.radioDot, selectedPlan === 'annual' && styles.radioDotSelected]}>
              {selectedPlan === 'annual' && <View style={styles.radioDotInner} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.planName, { color: colors.cardText }]}>Annual Plan</Text>
              <Text style={[styles.planSub, { color: colors.cardTextMuted }]}>Auto-renews yearly · cancel anytime</Text>
            </View>
            {/* Right side: ACTUAL billed amount is the hero — per-month breakdown is secondary */}
            <View style={{ alignItems: 'flex-end' }}>
              {/* Actual charge — largest, most prominent */}
              <Text style={[styles.billedAmountText, { color: colors.cardText }]}>{annualPrice ?? '—'}</Text>
              <Text style={[styles.billedPeriodLabel, { color: colors.cardTextMuted }]}>billed once per year</Text>
              {/* Per-month breakdown — smaller secondary context */}
              {annualPerMonthStr ? (
                <Text style={[styles.perMonthContext, { color: colors.cardTextMuted }]}>{annualPerMonthStr} equivalent</Text>
              ) : null}
            </View>
          </View>
        </TouchableOpacity>

        {/* Monthly plan card */}
        <TouchableOpacity
          onPress={() => setSelectedPlan('monthly')}
          activeOpacity={0.85}
          style={[styles.planCard, selectedPlan === 'monthly' && styles.planCardSelected, { backgroundColor: colors.card, borderColor: selectedPlan === 'monthly' ? '#C88B12' : colors.cardBorder }]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[styles.radioDot, selectedPlan === 'monthly' && styles.radioDotSelected]}>
              {selectedPlan === 'monthly' && <View style={styles.radioDotInner} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.planName, { color: colors.cardText }]}>Monthly Plan</Text>
              <Text style={[styles.planSub, { color: colors.cardTextMuted }]}>Flexible · cancel anytime</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              {/* Monthly total IS the actual charged amount */}
              <Text style={[styles.billedAmountText, { color: colors.cardText }]}>{monthlyPrice ?? '—'}</Text>
              <Text style={[styles.billedPeriodLabel, { color: colors.cardTextMuted }]}>billed every month</Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={[styles.bg, { backgroundColor: colors.bg }]}>
      {isDark ? (
        <>
          <Image source={UNDERWATER_BG} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" pointerEvents="none" />
          <View style={[StyleSheet.absoluteFill, styles.overlay]} pointerEvents="none" />
        </>
      ) : <CoralBackground />}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      >
        {/* Hero */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            alignItems: 'center',
            paddingTop: insets.top + 56,
            paddingHorizontal: 24,
            paddingBottom: 28,
          }}
        >
          {/* PRO badge — replaces the main logo on upgrade screens */}
          <Image
            source={{ uri: PRO_BADGE_URL }}
            style={{ width: 96, height: 96, marginBottom: 16 }}
            contentFit="contain"
          />
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              backgroundColor: 'rgba(245,158,11,0.15)',
              borderRadius: 999,
              paddingHorizontal: 18,
              paddingVertical: 8,
              borderWidth: 1.5,
              borderColor: 'rgba(245,158,11,0.65)',
              marginBottom: 14,
              shadowColor: '#F59E0B',
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.6,
              shadowRadius: 16,
              elevation: 10,
            }}
          >
            <Image
              source={{ uri: PRO_BADGE_URL }}
              style={{ width: 20, height: 20 }}
              contentFit="contain"
            />
            <Text style={styles.heroTitle}>Reel-Smart Pro</Text>
          </View>
          <Text style={[styles.heroSub, { color: colors.textSub }]}>
            Unlock the full fishing experience and catch more, every trip.
          </Text>

          {/* Account sync badge */}
          {auth?.user?.email ? (
            <View
              style={{
                marginTop: 12,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                backgroundColor: 'rgba(45,212,191,0.1)',
                borderRadius: 999,
                paddingHorizontal: 14,
                paddingVertical: 6,
                borderWidth: 1,
                borderColor: 'rgba(45,212,191,0.3)',
              }}
            >
              <Text style={{ color: '#2DD4BF', fontSize: 12, fontWeight: '700' }}>
                🎣 {auth.user.email}
              </Text>
            </View>
          ) : null}
        </Animated.View>

        {/* Features */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            marginHorizontal: 16,
            marginBottom: 20,
          }}
        >
          <View style={[styles.featureCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            {PRO_FEATURES.map((feat, i) => {
              const Icon = feat.icon;
              return (
                <View
                  key={feat.title}
                  style={[
                    styles.featureRow,
                    { borderBottomWidth: i < PRO_FEATURES.length - 1 ? 1 : 0, borderColor: colors.cardBorder },
                  ]}
                >
                  <View style={[styles.featIconBox, { backgroundColor: feat.bg }]}>
                    <Icon size={18} color={feat.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.featTitle, { color: colors.cardText }]}>{feat.title}</Text>
                    <Text style={[styles.featDesc, { color: colors.cardTextMuted }]}>{feat.desc}</Text>
                  </View>
                  <Check size={16} color="#34D399" />
                </View>
              );
            })}
          </View>
        </Animated.View>

        {/* Plan selector — or error/retry state */}
        <Animated.View style={{ opacity: fadeAnim, marginHorizontal: 16, marginBottom: 16 }}>
          {renderPlanSection()}
        </Animated.View>

        {/* CTA */}
        <Animated.View style={{ opacity: fadeAnim, marginHorizontal: 16 }}>
          <TouchableOpacity
            onPress={handlePurchase}
            disabled={ctaDisabled}
            style={[styles.ctaBtn, ctaDisabled && { opacity: 0.6 }]}
            activeOpacity={0.85}
          >
            {isPurchasing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Image
                  source={{ uri: PRO_BADGE_URL }}
                  style={{ width: 22, height: 22 }}
                  contentFit="contain"
                />
                <Text style={styles.ctaText}>{ctaLabel}</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Pay with Card — secondary option for Android when Play works */}
          {Platform.OS === 'android' && offeringsState === 'ready' && (
            <TouchableOpacity
              onPress={() => setShowStripeSheet(true)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                marginTop: 10,
                paddingVertical: 12,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: 'rgba(45,212,191,0.3)',
                backgroundColor: 'rgba(45,212,191,0.07)',
              }}
              activeOpacity={0.8}
            >
              <CreditCard size={15} color="rgba(165,243,252,0.7)" />
              <Text style={{ color: 'rgba(165,243,252,0.7)', fontSize: 14, fontWeight: '700' }}>
                Or pay with card (Stripe)
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={handleRestore}
            disabled={isPurchasing}
            style={styles.restoreBtn}
          >
            <Text style={[styles.restoreText, { color: colors.teal }]}>Restore Purchases</Text>
          </TouchableOpacity>

          <Text style={[styles.legalText, { color: colors.cardTextMuted }]}>
            {Platform.OS === 'android'
              ? 'Payment will be charged to your Google Play account at confirmation. Subscription automatically renews unless canceled at least 24 hours before the end of the current period. Manage or cancel in Google Play.'
              : 'Payment charged to your Apple ID account at confirmation. Subscription automatically renews unless canceled at least 24 hours before the end of the current period.'}
          </Text>
        </Animated.View>
      </ScrollView>

      {/* Stripe WebView modal (Android) */}
      <StripeUpgradeWebView
        visible={showStripeSheet}
        onClose={() => setShowStripeSheet(false)}
        onSuccess={() => {
          setIsSubscribed(true);
          router.back();
        }}
        userEmail={auth?.user?.email}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#040B1C' },
  overlay: { backgroundColor: 'rgba(2, 8, 22, 0.72)' },
  closeBtn: {
    position: 'absolute',
    right: 18,
    zIndex: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  heroTitle: {
    color: '#FCD34D',
    fontSize: 26,
    fontWeight: '900',
    textShadowColor: 'rgba(245,158,11,0.7)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 14,
    letterSpacing: 0.3,
  },
  heroSub: {
    color: 'rgba(165,243,252,0.8)',
    fontSize: 15,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 22,
    paddingHorizontal: 12,
  },
  featureCard: {
    backgroundColor: 'rgba(8,20,45,0.75)',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(245,158,11,0.35)',
    overflow: 'hidden',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 12,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderColor: 'rgba(45,212,191,0.15)',
    gap: 12,
  },
  featIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.2)',
  },
  featTitle: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  featDesc: { fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 2 },
  // Plan selector cards
  planCard: {
    backgroundColor: 'rgba(8,20,45,0.85)',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(45,212,191,0.28)',
    position: 'relative',
  },
  planCardSelected: {
    borderColor: 'rgba(245,158,11,0.75)',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 22,
    elevation: 14,
    backgroundColor: 'rgba(15,28,60,0.9)',
  },
  bestValueBadge: {
    position: 'absolute',
    top: -10,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245,158,11,0.95)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  bestValueText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  radioDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: 'rgba(45,212,191,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDotSelected: {
    borderColor: '#F59E0B',
  },
  radioDotInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#F59E0B',
  },
  planName: { fontSize: 15, fontWeight: '700', color: '#FFF' },
  planSub: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  priceCard: {
    backgroundColor: 'rgba(8,20,45,0.85)',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(245,158,11,0.65)',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 22,
    elevation: 14,
  },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  priceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245,158,11,0.2)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.4)',
  },
  priceBadgeText: { color: gold, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  cancelText: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  priceText: { fontSize: 22, fontWeight: '900', color: '#FFF' },
  periodText: { fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 1 },
  // ── Billed-amount hierarchy ────────────────────────────────────────────────
  // billedAmountText: the ACTUAL charge — this is the most prominent price
  billedAmountText: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  // billedPeriodLabel: billing frequency, directly beneath the charge
  billedPeriodLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(165,243,252,0.6)',
    marginTop: 2,
  },
  // perMonthContext: per-month equivalent — purely informational, visually subordinate
  perMonthContext: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.3)',
    marginTop: 2,
    fontStyle: 'italic',
  },
  ctaBtn: {
    backgroundColor: teal,
    borderRadius: 999,
    paddingVertical: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: tealLight,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 8,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  restoreBtn: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  restoreText: {
    color: 'rgba(165,243,252,0.6)',
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  legalText: {
    color: 'rgba(255,255,255,0.25)',
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 15,
    paddingHorizontal: 8,
    marginBottom: 8,
  },
  // Added styles for MOST POPULAR badge
  mostPopularBadge: {
    position: 'absolute',
    top: -10,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: teal,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  mostPopularText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
