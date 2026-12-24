/**
 * UpgradeSheet — reusable bottom-sheet plan picker
 *
 * Shows Annual (pre-selected) + Monthly plan cards with prices loaded from
 * RevenueCat, a purchase CTA, and a Restore link. Drop it anywhere a gate
 * needs to offer both subscription tiers without navigating to /paywall.
 */
import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, CreditCard, Crown, RefreshCw, Star, Wifi, X } from 'lucide-react-native';
import { useInAppPurchase } from '@/utils/iap';
import { useInAppPurchaseStore } from '@/utils/iap/store';
import {
  OFFERINGS_LOAD_TIMEOUT_MS,
  subscribeToOfferingsResult,
} from '@/utils/iap/useInAppPurchase';
import { useAuthStore } from '@/utils/auth/store';
import StripeUpgradeWebView from '@/components/StripeUpgradeWebView';

const PRO_BADGE_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;
const teal = '#0D9488';
const tealLight = '#2DD4BF';
const gold = '#F59E0B';
const SHEET_HEIGHT = Dimensions.get('window').height * 0.82;

/** Find the annual package */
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

/** Derive a per-month label from an annual package */
function annualPerMonth(pkg: any): string {
  try {
    const price: number = pkg.product?.price;
    if (price) return `$${(price / 12).toFixed(2)}/mo`;
    const num = parseFloat((pkg.product?.priceString ?? '').replace(/[^0-9.]/g, ''));
    if (!isNaN(num)) return `$${(num / 12).toFixed(2)}/mo`;
  } catch {
    /* ignore */
  }
  return '';
}

interface UpgradeSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Called after a successful purchase */
  onSuccess?: () => void;
  /** Title shown at the top of the sheet */
  featureTitle?: string;
  /** Pre-select a plan when opening: 'monthly' or 'annual' (default: 'annual') */
  defaultPlan?: 'monthly' | 'annual';
}

export default function UpgradeSheet({
  visible,
  onClose,
  onSuccess,
  featureTitle = 'Unlock Reel-Smart Pro',
  defaultPlan = 'annual',
}: UpgradeSheetProps) {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(SHEET_HEIGHT)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const offeringsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    isReady,
    getAvailableSubscriptions,
    purchasePackage,
    restorePurchases,
    isPurchasing,
    reloadOfferings,
  } = useInAppPurchase();
  const { auth } = useAuthStore();
  const { offerings } = useInAppPurchaseStore(); // reactive store value

  // Seed from defaultPlan prop — caller controls which plan is highlighted
  const [selectedPlan, setSelectedPlan] = useState<'annual' | 'monthly'>(defaultPlan);
  // Three-state offerings machine (same as paywall)
  const [offeringsState, setOfferingsState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [isRetrying, setIsRetrying] = useState(false);
  const [showStripeSheet, setShowStripeSheet] = useState(false);

  // Re-seed plan when prop changes (e.g. user opens sheet from different CTAs)
  useEffect(() => {
    setSelectedPlan(defaultPlan);
  }, [defaultPlan, visible]);

  // ── Slide / backdrop animations ─────────────────────────────────────────────
  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          damping: 22,
          stiffness: 200,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Reset state on close
      setOfferingsState('loading');
      if (offeringsTimeoutRef.current) {
        clearTimeout(offeringsTimeoutRef.current);
        offeringsTimeoutRef.current = null;
      }
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: SHEET_HEIGHT,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, slideAnim, backdropAnim]);

  // ── Offerings state machine (mirrors paywall logic) ────────────────────────
  useEffect(() => {
    if (!visible || !isReady) return;
    const packages = getAvailableSubscriptions();
    if (packages.length > 0) {
      if (offeringsTimeoutRef.current) {
        clearTimeout(offeringsTimeoutRef.current);
        offeringsTimeoutRef.current = null;
      }
      setOfferingsState('ready');
      return;
    }
    if (offeringsState !== 'error' && !offeringsTimeoutRef.current) {
      offeringsTimeoutRef.current = setTimeout(() => {
        offeringsTimeoutRef.current = null;
        setOfferingsState((prev) => (prev === 'ready' ? 'ready' : 'error'));
      }, OFFERINGS_LOAD_TIMEOUT_MS);
    }
  }, [visible, isReady, getAvailableSubscriptions, offeringsState]);

  // ── Transition to 'ready' reactively when store offerings arrive ──────────
  // Covers the case where another screen already loaded offerings while this
  // sheet was closed — we detect packages immediately on open without polling.
  useEffect(() => {
    if (!visible || !isReady) return;
    const packages = getAvailableSubscriptions();
    if (packages.length > 0) {
      if (offeringsTimeoutRef.current) {
        clearTimeout(offeringsTimeoutRef.current);
        offeringsTimeoutRef.current = null;
      }
      setOfferingsState('ready');
    }
  }, [visible, isReady, offerings, getAvailableSubscriptions]);

  // ── Subscribe to load-completion event — replaces 800ms polling interval ──
  useEffect(() => {
    if (!visible || !isReady) return;

    const packages = getAvailableSubscriptions();
    if (packages.length > 0) {
      setOfferingsState('ready');
      return;
    }

    if (offeringsState !== 'error' && !offeringsTimeoutRef.current) {
      offeringsTimeoutRef.current = setTimeout(() => {
        offeringsTimeoutRef.current = null;
        setOfferingsState((prev) => (prev === 'ready' ? 'ready' : 'error'));
      }, OFFERINGS_LOAD_TIMEOUT_MS);
    }

    const unsub = subscribeToOfferingsResult((success) => {
      if (offeringsTimeoutRef.current) {
        clearTimeout(offeringsTimeoutRef.current);
        offeringsTimeoutRef.current = null;
      }
      setOfferingsState(success ? 'ready' : 'error');
    });

    return () => {
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, isReady]);

  // Cleanup timeout on unmount
  useEffect(
    () => () => {
      if (offeringsTimeoutRef.current) clearTimeout(offeringsTimeoutRef.current);
    },
    []
  );

  const retryOfferings = useCallback(async () => {
    setIsRetrying(true);
    setOfferingsState('loading');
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

  if (Platform.OS === 'web') return null;

  const packages = getAvailableSubscriptions();
  const annualPkg = findAnnualPkg(packages);
  const monthlyPkg = findMonthlyPkg(packages);

  const selectedPkg =
    selectedPlan === 'annual'
      ? (annualPkg ?? monthlyPkg ?? packages[0] ?? null)
      : (monthlyPkg ?? packages[0] ?? null);

  const annualPrice = annualPkg?.product?.priceString ?? null;
  const monthlyPrice = monthlyPkg?.product?.priceString ?? null;
  const annualPerMonthStr = annualPkg ? annualPerMonth(annualPkg) : '';

  const ctaDisabled = isPurchasing || !isReady || offeringsState !== 'ready';

  // CTA label — descriptive format with per-month pricing
  const ctaLabel = (() => {
    if (offeringsState !== 'ready') return 'Go Pro';
    if (selectedPlan === 'annual') {
      const perMo = annualPerMonthStr || (annualPrice ?? '...');
      return `Go Pro Annually — ${perMo} billed yearly`;
    }
    return `Go Pro Monthly — ${monthlyPrice ?? '...'}/mo · Flexible`;
  })();

  const handlePurchase = async () => {
    if (!selectedPkg) {
      Alert.alert(
        'Purchase Unavailable',
        'Subscription options could not be loaded. Check your internet connection and try again.'
      );
      return;
    }
    const result = await purchasePackage({ pkg: selectedPkg });
    if (result?.success) {
      onSuccess?.();
      onClose();
    } else if (result?.pending) {
      Alert.alert(
        'Purchase Processing',
        'The store completed your purchase, but RevenueCat is still confirming access. Premium will unlock after confirmation. Try Restore Purchases in a moment if access does not appear.'
      );
    } else if (!result?.cancelled) {
      Alert.alert('Purchase Failed', 'Something went wrong. Please try again.');
    }
  };

  const handleRestore = async () => {
    const result = await restorePurchases();
    if (result?.success) {
      Alert.alert('Restored!', 'Your Pro subscription has been restored.');
      onSuccess?.();
      onClose();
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

  // ── Plan section renderer — three states ─────────────────────────────────
  const renderPlanSection = () => {
    if (offeringsState === 'loading' || !isReady) {
      return (
        <View
          style={{
            backgroundColor: 'rgba(8,20,45,0.85)',
            borderRadius: 16,
            padding: 24,
            borderWidth: 1.5,
            borderColor: 'rgba(45,212,191,0.28)',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <ActivityIndicator color={tealLight} size="large" />
          <Text
            style={{
              color: 'rgba(165,243,252,0.7)',
              fontSize: 13,
              fontWeight: '600',
              textAlign: 'center',
            }}
          >
            {Platform.OS === 'android'
              ? 'Connecting to Google Play…'
              : 'Loading subscription options…'}
          </Text>
          {Platform.OS === 'android' && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: 'rgba(45,212,191,0.08)',
                borderRadius: 8,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderWidth: 1,
                borderColor: 'rgba(45,212,191,0.2)',
              }}
            >
              <Wifi size={11} color="rgba(45,212,191,0.5)" />
              <Text style={{ color: 'rgba(165,243,252,0.45)', fontSize: 11 }}>
                Waiting for Google Play Billing
              </Text>
            </View>
          )}
        </View>
      );
    }

    if (offeringsState === 'error') {
      return (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>
            {Platform.OS === 'android'
              ? 'Google Play Billing is unavailable. Check your connection and make sure Google Play Services are up to date, then retry.'
              : 'Subscription plans are temporarily unavailable. Check your connection and try again.'}
          </Text>
          <TouchableOpacity onPress={retryOfferings} disabled={isRetrying} style={styles.retryBtn}>
            {isRetrying ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <RefreshCw size={13} color="#fff" />
                <Text style={styles.retryText}>Retry</Text>
              </>
            )}
          </TouchableOpacity>
          {Platform.OS === 'android' && (
            <TouchableOpacity
              onPress={() => {
                onClose();
                setTimeout(() => setShowStripeSheet(true), 300);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                backgroundColor: 'rgba(45,212,191,0.12)',
                borderWidth: 1.5,
                borderColor: 'rgba(45,212,191,0.45)',
                borderRadius: 14,
                paddingHorizontal: 20,
                paddingVertical: 13,
                width: '100%',
                justifyContent: 'center',
              }}
            >
              <CreditCard size={16} color="#2DD4BF" />
              <View>
                <Text style={{ color: '#2DD4BF', fontWeight: '800', fontSize: 14 }}>
                  Pay with Card instead
                </Text>
                <Text style={{ color: 'rgba(165,243,252,0.45)', fontSize: 11, marginTop: 1 }}>
                  Secure checkout via Stripe
                </Text>
              </View>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    // Ready — show both plan cards with updated pricing layout
    return (
      <View style={{ gap: 10, marginBottom: 18 }}>
        {/* Annual card — hero price is per-month, full annual shown smaller below */}
        <TouchableOpacity
          onPress={() => setSelectedPlan('annual')}
          activeOpacity={0.85}
          style={[styles.planCard, selectedPlan === 'annual' && styles.planCardSelected]}
        >
          {/* Left badge — MOST POPULAR */}
          <View style={styles.mostPopularBadge}>
            <Text style={styles.mostPopularText}>🔥 MOST POPULAR</Text>
          </View>
          {/* Right badge — BEST VALUE */}
          <View style={styles.bestBadge}>
            <Star size={9} color="#fff" fill="#fff" />
            <Text style={styles.bestBadgeText}>BEST VALUE</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[styles.radio, selectedPlan === 'annual' && styles.radioSelected]}>
              {selectedPlan === 'annual' && <View style={styles.radioDot} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.planName}>Annual Plan</Text>
              <Text style={styles.planSub}>Save vs monthly · billed once a year</Text>
            </View>
            {/* Per-month as hero price, total annual smaller below */}
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.priceText}>{annualPerMonthStr || (annualPrice ?? '—')}</Text>
              <Text style={styles.periodText}>billed yearly</Text>
              {annualPrice && annualPerMonthStr ? (
                <Text style={{ fontSize: 10, color: 'rgba(255,255,255,0.28)', marginTop: 2 }}>
                  {annualPrice}/yr total
                </Text>
              ) : null}
            </View>
          </View>
        </TouchableOpacity>

        {/* Monthly card */}
        <TouchableOpacity
          onPress={() => setSelectedPlan('monthly')}
          activeOpacity={0.85}
          style={[styles.planCard, selectedPlan === 'monthly' && styles.planCardSelected]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[styles.radio, selectedPlan === 'monthly' && styles.radioSelected]}>
              {selectedPlan === 'monthly' && <View style={styles.radioDot} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.planName}>Monthly Plan</Text>
              <Text style={styles.planSub}>Flexible · Cancel anytime</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.priceText}>{monthlyPrice ?? '—'}</Text>
              <Text style={styles.periodText}>/mo · Flexible</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Included features summary chips */}
        <View style={styles.featuresRow}>
          {['AI Fish ID', 'Live Tides', '7-Day Forecast', 'Solunar', 'Achievements'].map((f) => (
            <View key={f} style={styles.featChip}>
              <Check size={10} color="#34D399" />
              <Text style={styles.featChipText}>{f}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="none"
        onRequestClose={onClose}
        statusBarTranslucent
      >
        {/* Backdrop */}
        <TouchableWithoutFeedback onPress={onClose}>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: 'rgba(2,8,22,0.78)',
                opacity: backdropAnim,
              },
            ]}
          />
        </TouchableWithoutFeedback>

        {/* Sheet */}
        <Animated.View
          style={[
            styles.sheet,
            {
              paddingBottom: insets.bottom + 16,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Handle */}
          <View style={styles.handle} />

          {/* Close button */}
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={16} color="rgba(255,255,255,0.6)" />
          </TouchableOpacity>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8 }}
            bounces={false}
          >
            {/* Hero */}
            <View style={{ alignItems: 'center', marginBottom: 20 }}>
              <View style={styles.proPill}>
                <Image
                  source={{ uri: PRO_BADGE_URL }}
                  style={{ width: 18, height: 18 }}
                  contentFit="contain"
                />
                <Text style={styles.proPillText}>Reel-Smart Pro</Text>
              </View>
              <Text style={styles.featureTitle}>{featureTitle}</Text>
              <Text style={styles.heroSub}>
                Tides · 7-Day Forecast · Unlimited AI ID · Achievements & more
              </Text>
              {/* Account email badge */}
              {auth?.user?.email ? (
                <View
                  style={{
                    marginTop: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    backgroundColor: 'rgba(45,212,191,0.1)',
                    borderRadius: 999,
                    paddingHorizontal: 12,
                    paddingVertical: 5,
                    borderWidth: 1,
                    borderColor: 'rgba(45,212,191,0.25)',
                  }}
                >
                  <Text style={{ color: '#2DD4BF', fontSize: 11, fontWeight: '700' }}>
                    🎣 {auth.user.email}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Plan section (loading / error / both cards) */}
            {renderPlanSection()}

            {/* CTA */}
            <TouchableOpacity
              onPress={handlePurchase}
              disabled={ctaDisabled}
              style={[styles.ctaBtn, ctaDisabled && { opacity: 0.55 }]}
              activeOpacity={0.85}
            >
              {isPurchasing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Crown size={17} color="#fff" fill="#fff" />
                  <Text style={styles.ctaText}>{ctaLabel}</Text>
                </>
              )}
            </TouchableOpacity>

            {/* Android secondary Stripe option (when Play Billing loads OK) */}
            {Platform.OS === 'android' && offeringsState === 'ready' && (
              <TouchableOpacity
                onPress={() => {
                  onClose();
                  setTimeout(() => setShowStripeSheet(true), 300);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  marginTop: 10,
                  paddingVertical: 11,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: 'rgba(45,212,191,0.28)',
                  backgroundColor: 'rgba(45,212,191,0.06)',
                }}
                activeOpacity={0.8}
              >
                <CreditCard size={14} color="rgba(165,243,252,0.65)" />
                <Text style={{ color: 'rgba(165,243,252,0.65)', fontSize: 13, fontWeight: '700' }}>
                  Or pay with card (Stripe)
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={handleRestore}
              disabled={isPurchasing}
              style={styles.restoreBtn}
            >
              <Text style={styles.restoreText}>Restore Purchases</Text>
            </TouchableOpacity>

            <Text style={styles.legal}>
              {Platform.OS === 'android'
                ? 'Payment will be charged to your Google Play account at confirmation. Subscription automatically renews unless cancelled at least 24 hours before the end of the current period. Manage or cancel in Google Play Store.'
                : 'Payment charged to your Apple ID at confirmation. Subscription renews automatically unless cancelled at least 24 hours before the end of the current period.'}
            </Text>
          </ScrollView>
        </Animated.View>
      </Modal>

      {/* Stripe WebView — rendered outside the sheet Modal so it can present full-screen */}
      <StripeUpgradeWebView
        visible={showStripeSheet}
        onClose={() => setShowStripeSheet(false)}
        onSuccess={() => {
          onSuccess?.();
          setShowStripeSheet(false);
        }}
        userEmail={auth?.user?.email}
      />
    </>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#081430',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.22)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.55,
    shadowRadius: 24,
    elevation: 24,
    maxHeight: SHEET_HEIGHT + 80,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 18,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  proPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(245,158,11,0.18)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1.5,
    borderColor: 'rgba(245,158,11,0.7)',
    marginBottom: 10,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 6,
  },
  proPillText: {
    color: '#FCD34D',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.3,
    textShadowColor: 'rgba(245,158,11,0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  featureTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  heroSub: {
    color: 'rgba(165,243,252,0.65)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  // Plan cards
  planCard: {
    backgroundColor: 'rgba(8,20,45,0.85)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(45,212,191,0.28)',
    position: 'relative',
  },
  planCardSelected: {
    borderColor: 'rgba(245,158,11,0.8)',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 12,
    backgroundColor: 'rgba(15,28,60,0.92)',
  },
  bestBadge: {
    position: 'absolute',
    top: -10,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: gold,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  bestBadgeText: {
    color: '#fff',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  mostPopularBadge: {
    position: 'absolute',
    top: -10,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: teal,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  mostPopularText: {
    color: '#fff',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: 'rgba(45,212,191,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: gold },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: gold,
  },
  planName: { fontSize: 15, fontWeight: '700', color: '#FFF' },
  planSub: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  priceText: { fontSize: 20, fontWeight: '900', color: '#FFF' },
  periodText: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 1 },
  // Features chips
  featuresRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 2,
  },
  featChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(52,211,153,0.12)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.25)',
  },
  featChipText: { fontSize: 11, color: '#34D399', fontWeight: '600' },
  // Error
  errorCard: {
    backgroundColor: 'rgba(8,20,45,0.85)',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.3)',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  errorText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: teal,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  retryText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  // CTA
  ctaBtn: {
    backgroundColor: teal,
    borderRadius: 999,
    paddingVertical: 16,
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
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  restoreBtn: { alignItems: 'center', paddingVertical: 13 },
  restoreText: {
    color: 'rgba(165,243,252,0.55)',
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  legal: {
    color: 'rgba(255,255,255,0.22)',
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 15,
    paddingHorizontal: 8,
    marginBottom: 4,
  },
});
