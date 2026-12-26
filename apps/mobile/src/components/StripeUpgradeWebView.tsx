/**
 * StripeUpgradeWebView — Android Stripe checkout via embedded WebView
 *
 * For authenticated users the WebView always starts at /api/auth/mobile-web-login
 * which commits the better-auth session cookie via an HTTP 302 redirect and then
 * navigates to /pricing?embedded=1. This guarantees Stripe checkout can recognise
 * the signed-in user on the first load — no sign-in loop, no blank pricing page.
 *
 * For unauthenticated users a native "Sign In First" wall is shown. Tapping it
 * opens the sign-in modal; once the user signs in and the modal closes, this
 * component re-evaluates auth and auto-opens the Stripe flow.
 *
 * postMessage events handled:
 *  1. { type: '__AUTH_TOKEN__', jwt, user }
 *     Legacy OTP sign-in inside the WebView (keep for edge cases). Updates the
 *     auth store and re-navigates through mobile-web-login to pricing.
 *
 *  2. { type: 'PURCHASE_SUCCESS' }
 *     Stripe checkout completed. Mark subscribed, sync to server, close.
 */
import { STRIPE_IN_APP_ENABLED } from '@/utils/paywall';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import type { WebViewNavigation } from 'react-native-webview/lib/WebViewTypes';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LogIn, X } from 'lucide-react-native';
import { useAuthStore } from '@/utils/auth/store';
import { useAuthModal } from '@/utils/auth/store';
import { useInAppPurchaseStore } from '@/utils/iap/store';
import { syncSubscriptionToServer } from '@/utils/iap/useInAppPurchase';

const TEAL = '#2DD4BF';
const TEAL_DARK = '#0D9488';

interface StripeUpgradeWebViewProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  /** Pre-fill email on the sign-in page if not already authenticated */
  userEmail?: string;
}

export default function StripeUpgradeWebView({
  visible,
  onClose,
  onSuccess,
  userEmail,
}: StripeUpgradeWebViewProps) {
  // ── iOS compliance: Stripe payment is Android-only ────────────────────────
  // Apple App Store Guideline 3.1.1 requires all digital content purchases
  // on iOS to use Apple's in-app purchase system. This component is only
  // rendered on Android where Google Play allows alternative payment methods.
  if (Platform.OS !== 'android' || !STRIPE_IN_APP_ENABLED) {
    return null;
  }

  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [httpError, setHttpError] = useState<number | null>(null);
  const webViewRef = useRef<WebView>(null);
  const { setAuth, auth } = useAuthStore();
  const { open: openAuthModal } = useAuthModal();
  const { setIsSubscribed } = useInAppPurchaseStore();

  // Tracks whether sign-in inside this WebView has already succeeded.
  const hasAuthenticatedRef = useRef(false);

  // Reset state whenever the modal closes/re-opens
  useEffect(() => {
    if (!visible) {
      hasAuthenticatedRef.current = false;
      setHttpError(null);
      setLoading(true);
    }
  }, [visible]);

  const baseURL = (process.env.EXPO_PUBLIC_APP_URL ?? '').replace(/\/+$/, '');

  const buildPricingPath = (email?: string) => {
    const ep = email ? `&email=${encodeURIComponent(email)}` : '';
    return `/pricing?embedded=1${ep}`;
  };

  /**
   * For authenticated users: start at mobile-web-login which sets the session
   * cookie via HTTP 302 and then redirects to pricing. This is the critical path
   * that prevents the "not logged in" blank pricing page on Android.
   */
  const buildInitialURI = (jwt: string | null, email?: string): string => {
    const pricingPath = buildPricingPath(email ?? auth?.user?.email);
    if (jwt) {
      const to = encodeURIComponent(pricingPath);
      return `${baseURL}/api/auth/mobile-web-login?token=${encodeURIComponent(jwt)}&to=${to}`;
    }
    return `${baseURL}${pricingPath}`;
  };

  const navigateToPricingViaRedirect = (jwt: string, email?: string) => {
    const to = encodeURIComponent(buildPricingPath(email));
    const redirectURL = `${baseURL}/api/auth/mobile-web-login?token=${encodeURIComponent(jwt)}&to=${to}`;
    webViewRef.current?.injectJavaScript(
      `window.location.href = ${JSON.stringify(redirectURL)}; true;`
    );
  };

  const jwt = auth?.jwt ?? null;
  const isAuthenticated = !!auth?.user?.id;
  const initialURI = buildInitialURI(jwt, userEmail ?? auth?.user?.email);

  const handleMessage = (event: { nativeEvent: { data: string } }) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        type: string;
        jwt?: string;
        user?: { id: string; email: string; name: string; image: string };
      };

      if (msg.type === '__AUTH_TOKEN__' && msg.jwt && msg.user) {
        setAuth({ jwt: msg.jwt, user: msg.user });
        hasAuthenticatedRef.current = true;
        navigateToPricingViaRedirect(msg.jwt, msg.user.email);
      }

      if (msg.type === 'PURCHASE_SUCCESS') {
        setIsSubscribed(true);
        syncSubscriptionToServer(auth?.jwt, 'stripe', 'active').catch(() => {});
        onSuccess?.();
        onClose();
      }
    } catch {
      // ignore malformed messages
    }
  };

  const handleShouldStartLoad = (request: WebViewNavigation) => {
    const url = request.url;

    if (hasAuthenticatedRef.current && url.includes('/account/signin')) {
      const currentJwt = auth?.jwt ?? '';
      const email = auth?.user?.email;
      setTimeout(() => {
        if (currentJwt) {
          navigateToPricingViaRedirect(currentJwt, email);
        } else {
          webViewRef.current?.injectJavaScript(
            `window.location.href = ${JSON.stringify(`${baseURL}${buildPricingPath(email)}`)}; true;`
          );
        }
      }, 100);
      return false;
    }

    if (url.startsWith('tel:') || url.startsWith('mailto:') || url.startsWith('intent:')) {
      return false;
    }
    return true;
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* ── Header ── */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.stripeBadge}>
              <Text style={styles.stripeBadgeText}>🔒 Stripe Checkout</Text>
            </View>
          </View>
          <Text style={styles.headerTitle}>Upgrade to Pro</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={12}>
            <X size={18} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
        </View>

        {/* ── Auth gate — shown when not signed in ── */}
        {!isAuthenticated ? (
          <View style={styles.authGate}>
            <Text style={styles.authGateEmoji}>🔐</Text>
            <Text style={styles.authGateTitle}>Sign in to continue</Text>
            <Text style={styles.authGateSub}>
              You need an account to purchase Reel-Smart Pro.{'\n'}
              Your subscription will sync to your email across all platforms.
            </Text>
            <TouchableOpacity
              onPress={() => {
                onClose();
                setTimeout(() => openAuthModal({ mode: 'signin' }), 300);
              }}
              style={styles.authGateBtn}
            >
              <LogIn size={18} color="#FFF" />
              <Text style={styles.authGateBtnText}>Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                onClose();
                setTimeout(() => openAuthModal({ mode: 'signup' }), 300);
              }}
              style={styles.authGateBtnSecondary}
            >
              <Text style={styles.authGateBtnSecondaryText}>Create Account</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* ── Loading overlay ── */}
            {loading && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator color={TEAL} size="large" />
                <Text style={styles.loadingText}>Loading secure checkout…</Text>
                <Text style={styles.loadingSubText}>Signing in as {auth?.user?.email ?? '…'}</Text>
              </View>
            )}

            {/* ── HTTP error state ── */}
            {httpError !== null && (
              <View style={styles.errorOverlay}>
                <Text style={styles.errorTitle}>Could not load checkout</Text>
                <Text style={styles.errorSub}>HTTP {httpError} — check your connection</Text>
                <TouchableOpacity
                  style={styles.retryBtn}
                  onPress={() => {
                    setHttpError(null);
                    setLoading(true);
                    webViewRef.current?.reload();
                  }}
                >
                  <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* ── WebView ── */}
            <WebView
              ref={webViewRef}
              source={{ uri: initialURI }}
              sharedCookiesEnabled
              domStorageEnabled
              thirdPartyCookiesEnabled
              javaScriptEnabled
              style={styles.webView}
              onLoadStart={() => {
                setLoading(true);
                setHttpError(null);
              }}
              onLoadEnd={() => setLoading(false)}
              onError={(e) => {
                setLoading(false);
                console.error('[StripeWebView] Load error:', e.nativeEvent.description);
              }}
              onHttpError={(e) => {
                setLoading(false);
                setHttpError(e.nativeEvent.statusCode);
                console.error(
                  '[StripeWebView] HTTP error:',
                  e.nativeEvent.statusCode,
                  e.nativeEvent.url
                );
              }}
              onMessage={handleMessage}
              onShouldStartLoadWithRequest={handleShouldStartLoad}
            />
          </>
        )}

        {/* ── Footer trust badge ── */}
        <View style={[styles.footer, { paddingBottom: insets.bottom + 8 }]}>
          <Text style={styles.footerText}>
            🔐 Payments secured by Stripe · Subscriptions linked to{' '}
            {auth?.user?.email ?? 'your email'} · Cancel anytime
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#04080d',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(45,212,191,0.15)',
    backgroundColor: '#04080d',
  },
  headerLeft: { flex: 1 },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    flex: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(45,212,191,0.12)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.3)',
  },
  stripeBadgeText: { fontSize: 11, color: '#2DD4BF', fontWeight: '700' },
  webView: { flex: 1, backgroundColor: '#04080d' },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#04080d',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    zIndex: 10,
  },
  loadingText: { color: 'rgba(165,243,252,0.65)', fontSize: 14, fontWeight: '600' },
  loadingSubText: { color: 'rgba(165,243,252,0.35)', fontSize: 12 },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#04080d',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 32,
    zIndex: 10,
  },
  errorTitle: { color: '#fff', fontSize: 18, fontWeight: '800', textAlign: 'center' },
  errorSub: { color: 'rgba(165,243,252,0.5)', fontSize: 14, textAlign: 'center' },
  retryBtn: {
    backgroundColor: TEAL_DARK,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 8,
  },
  retryText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  footer: {
    backgroundColor: '#04080d',
    borderTopWidth: 1,
    borderTopColor: 'rgba(45,212,191,0.1)',
    paddingVertical: 10,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  footerText: {
    color: 'rgba(165,243,252,0.35)',
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  // ── Auth gate ──
  authGate: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 14,
  },
  authGateEmoji: { fontSize: 52, marginBottom: 8 },
  authGateTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  authGateSub: {
    color: 'rgba(165,243,252,0.55)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
  },
  authGateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: TEAL_DARK,
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 28,
    width: '100%',
    justifyContent: 'center',
    shadowColor: TEAL,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 8,
  },
  authGateBtnText: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  authGateBtnSecondary: {
    backgroundColor: 'rgba(45,212,191,0.12)',
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 28,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.35)',
  },
  authGateBtnSecondaryText: { color: TEAL, fontSize: 14, fontWeight: '700' },
});
