/**
 * This file is customizable BUT — do not remove:
 *   • `<AuthModal />` render (shipped v2 auth modal; removing it breaks
 *     signin/signup since useAuth().signIn() only flips state, not render)
 *   • `useAuth().initiate()` + `isReady` gate (loads persisted session from
 *     SecureStore — removing causes user to appear signed-out on app launch)
 *
 * Safe to change: the Stack routes, QueryClient config, splash behavior, the
 * wrapping providers, or to add nested providers around <Stack>.
 */
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { useAuth } from '@/utils/auth/useAuth';
import { AuthModal } from '@/utils/auth/useAuthModal';
import FirebaseAuthModal from '@/components/FirebaseAuthModal';
import CrestTransitionOverlay from '@/components/CrestTransitionOverlay';
import { identifyRevenueCatUser, useInAppPurchase } from '@/utils/iap';
import { useInAppPurchaseStore } from '@/utils/iap';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useTheme } from '@/utils/useTheme';
// Metro currently replaces Google Mobile Ads with UI stubs on native builds.
// Do not initialize its consent/SDK module during app startup: the Play Store
// build crashes in initAds before the root screen renders.

// Fix #1: add .catch() — mirrors the same fix already applied to hideAsync().
// On iOS 26 with New Architecture, a rejected TurboModule Promise called with
// `void` propagates as an unhandled exception and triggers SIGABRT.
// The comment in this file about hideAsync explains exactly why this matters.
SplashScreen.preventAutoHideAsync().catch((e) => {
  console.warn('[Splash] preventAutoHideAsync error (non-fatal):', e);
});

// Reduced from 10 s → 6 s.
// auth.initiate() already uses its own 3-second Promise.race for SecureStore,
// so isReady always flips within 3 s on real devices. 10 s just leaves users
// looking at the splash/dark screen for too long on edge cases.
const SPLASH_TIMEOUT_MS = 6_000;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function RootLayout() {
  const pathname = usePathname();
  const { isDark } = useTheme();
  const { initiate, isReady, auth } = useAuth();
  const { initiate: initiateIAP } = useInAppPurchase();
  const { setIsSubscribed } = useInAppPurchaseStore();
  const [timedOut, setTimedOut] = useState(false);
  const [transition, setTransition] = useState<{
    id: number;
    kind: 'launch' | 'navigation';
  }>({ id: 0, kind: 'launch' });
  const transitionId = useRef(0);
  const launchStarted = useRef(false);
  const launchFinished = useRef(false);
  const previousPathname = useRef(pathname);

  useEffect(() => {
    initiate();
  }, [initiate]);

  // Initialize RevenueCat SDK first (attaches listener, loads offerings).
  useEffect(() => {
    initiateIAP().catch((e) => console.warn('[IAP] initiateIAP error (non-fatal):', e));
  }, [initiateIAP]);

  // Identify the RevenueCat customer with the authenticated user's ID.
  // This is critical so that purchases are linked to the user's account
  // and the backend can verify them via the RevenueCat API.
  // NOTE: we depend on initiateIAP having configured the SDK already.
  // In practice initiateIAP() is synchronous for the configure() call,
  // so by the time auth resolves this is always safe.
  useEffect(() => {
    if (auth?.user?.id) {
      identifyRevenueCatUser(auth.user.id, setIsSubscribed).catch((e) =>
        console.warn('[IAP] identifyRevenueCatUser error (non-fatal):', e)
      );
    }
  }, [auth?.user?.id, setIsSubscribed]);

  // Tag the RevenueCat subscriber with the verified account email for cross-platform entitlement sync.
  // This runs when the app launches with a persisted session (already signed in),
  // complementing the email tagging done after a fresh Firebase sign-in.
  useEffect(() => {
    if (!auth?.user?.email || Platform.OS === 'web') return;
    import('react-native-purchases')
      .then(({ default: Purchases }) =>
        Purchases.setAttributes({
          $email: auth.user.email,
          email: auth.user.email,
        })
      )
      .catch(() => {});
  }, [auth?.user?.email]);

  // ── Android background GPS is no longer supported ────────────────────────
  // Stop a task left active by an older installation after upgrading to a
  // build that no longer requests Android background-location permission.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    import('@/utils/useLocation')
      .then(({ stopBackgroundLocationTracking }) => stopBackgroundLocationTracking())
      .catch((e) => console.warn('[BackgroundLocation] Android cleanup failed:', e));
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => setTimedOut(true), SPLASH_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if ((!isReady && !timedOut) || launchStarted.current) return;

    launchStarted.current = true;
    console.info(
      `[Startup] RootLayout gate cleared (isReady=${isReady}, timedOut=${timedOut}, hasUser=${Boolean(auth?.user?.id)})`
    );
    // Keep the native splash and JS overlay on the same navy background.
    SplashScreen.hideAsync().catch((e) => {
      console.warn('[Splash] hideAsync error (non-fatal):', e);
    });
    transitionId.current += 1;
    setTransition({ id: transitionId.current, kind: 'launch' });
  }, [isReady, timedOut, auth?.user?.id]);

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    if (!launchFinished.current) return;

    transitionId.current += 1;
    setTransition({ id: transitionId.current, kind: 'navigation' });
  }, [pathname]);

  if (!isReady && !timedOut) {
    // Return a dark screen matching the app background colour instead of null.
    //
    // Why: On OTA bundle updates (bundle v43+), the native Expo splash module
    // can race with the JS bridge on Android — preventAutoHideAsync() is called
    // at module-eval time but the splash may have already auto-dismissed before
    // the module is evaluated. On iOS, a one-frame gap between splash hide and
    // React Native's first committed layout can also flash white.
    //
    // Returning a dark View (same colour as every screen in the app) ensures
    // users see the brand background instead of the device's default white
    // regardless of when the native splash layer is removed.
    return <View style={{ flex: 1, backgroundColor: '#040B1C' }} />;
  }

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              headerShown: false,
              gestureEnabled: true,
              fullScreenGestureEnabled: true,
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false, gestureEnabled: false }} />
            {/* First-launch onboarding — gesture disabled so users can't swipe back */}
            <Stack.Screen
              name="onboarding"
              options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }}
            />
            <Stack.Screen
              name="paywall"
              options={{ headerShown: false, presentation: 'modal', gestureEnabled: true }}
            />
            <Stack.Screen
              name="species/[id]"
              options={{
                headerShown: false,
                presentation: 'card',
                gestureEnabled: true,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="catches"
              options={{
                headerShown: false,
                presentation: 'card',
                gestureEnabled: true,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="species-guide"
              options={{
                headerShown: false,
                presentation: 'card',
                gestureEnabled: true,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="achievements"
              options={{
                headerShown: false,
                presentation: 'card',
                gestureEnabled: true,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="profile"
              options={{
                headerShown: false,
                presentation: 'card',
                gestureEnabled: true,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="settings"
              options={{
                headerShown: false,
                presentation: 'card',
                gestureEnabled: true,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="regulations"
              options={{
                headerShown: false,
                presentation: 'card',
                gestureEnabled: true,
                animation: 'slide_from_right',
              }}
            />
            {/* community screen — navigated to from the More tab */}
            <Stack.Screen
              name="community"
              options={{
                headerShown: false,
                presentation: 'card',
                gestureEnabled: true,
                animation: 'slide_from_right',
              }}
            />
          </Stack>
          {/* Native apps use the Firebase email-code modal. Expo web uses the
              shared sign-in page inside an iframe. */}
          {Platform.OS === 'web' ? <AuthModal /> : <FirebaseAuthModal />}
          <CrestTransitionOverlay
            key={transition.id}
            active={transition.id > 0}
            kind={transition.kind}
            onFinished={transition.kind === 'launch' ? () => {
              launchFinished.current = true;
            } : undefined}
          />
        </GestureHandlerRootView>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
