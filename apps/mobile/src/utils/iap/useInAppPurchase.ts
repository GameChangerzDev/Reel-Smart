import Purchases, { LOG_LEVEL, PRODUCT_CATEGORY } from 'react-native-purchases';
import { Platform } from 'react-native';
import { useCallback, useState } from 'react';
import { useInAppPurchaseStore } from './store';
import { useAuthStore } from '../auth/store';

export const RETRY_ATTEMPTS = 5;
export const RETRY_DELAY_MS = 2000;

/**
 * Android Play Billing BillingClient connect fix:
 * Removed fixed ANDROID_INITIAL_DELAY_MS (unreliable on slow/fast devices).
 * Instead: 8 retries with backoff = ~20 s window — covers all real-world Android
 * BillingClient connection times. Reduced from 12 to 8 to fail faster on
 * genuinely unavailable billing (emulator, no Play Services, wrong API key).
 */
const MAX_OFFERING_RETRIES = 8;
const OFFERING_RETRY_INTERVAL_MS = 3_000;
// Android's BillingClient can take far longer to connect than StoreKit, where a
// missing product stays missing, so iOS shows Retry and a way out much sooner.
export const OFFERINGS_LOAD_TIMEOUT_MS = Platform.OS === 'ios' ? 10_000 : 22_000;

/**
 * TESTING OVERRIDE
 * ─────────────────────────────────────────────────────────────────────────────
 * Set EXPO_PUBLIC_FORCE_PRO=true in your eas.json build profile or
 * app.config.js extra field to force isSubscribed = true for that build.
 *
 * __DEV__ is intentionally NOT included — this allows the real paywall and
 * Play Store / App Store billing to be tested on physical devices in any
 * build type without needing to do a production release.
 * ─────────────────────────────────────────────────────────────────────────────
 */
const UNLOCK_FOR_TESTING = process.env.EXPO_PUBLIC_FORCE_PRO === 'true';

// ── Module-level singletons ───────────────────────────────────────────────────
// These MUST be module-level (not hook refs) so they are shared across every
// component that calls useInAppPurchase(). A per-hook ref would allow
// Purchases.configure() and addCustomerInfoUpdateListener() to be called
// multiple times if more than one component mounts, causing duplicate listeners
// and unpredictable subscription state.
let _isConfigured = false;
/** Prevents parallel loadOfferings() loops from racing. */
let _isLoadingOfferings = false;
/** True once offerings have been successfully fetched at least once. */
let _offeringsLoaded = false;
// True while RevenueCat changes customers. Its listener can report the previous
// customer's info during logIn/logOut, so ignore listener updates during the
// transition and let the operation's customer info set the authoritative state.
let _isIdentifying = false;
let _customerIdentityVersion = 0;
let _customerIdentityQueue: Promise<unknown> = Promise.resolve();

// ── Abort token — incremented by forceReloadOfferings to cancel any in-flight ─
// loadOfferings loop. Each loop captures the token at entry and checks it on
// every iteration; if it changed, the loop exits cleanly without updating state.
let _loadingAbortToken = 0;

// ── Completion callbacks — called once when loadOfferings resolves (success/fail)
// Allows paywall/UpgradeSheet to receive immediate notification without polling.
type OfferingsCallback = (success: boolean) => void;
let _offeringsCallbacks: OfferingsCallback[] = [];

/**
 * subscribeToOfferingsResult — one-shot subscription to the next loadOfferings
 * completion. The callback is called with true (packages loaded) or false
 * (all retries exhausted or fatal error). Returns an unsubscribe function.
 *
 * If offerings are already loaded when this is called, the callback fires
 * immediately with true on the next tick so callers never miss the result.
 */
export function subscribeToOfferingsResult(cb: OfferingsCallback): () => void {
  if (_offeringsLoaded) {
    // Already loaded — fire immediately on next tick
    setTimeout(() => cb(true), 0);
    return () => {};
  }
  _offeringsCallbacks.push(cb);
  return () => {
    _offeringsCallbacks = _offeringsCallbacks.filter((c) => c !== cb);
  };
}

function _notifyOfferingsCallbacks(success: boolean) {
  const cbs = _offeringsCallbacks.slice();
  _offeringsCallbacks = [];
  cbs.forEach((cb) => {
    try {
      cb(success);
    } catch {}
  });
}

/** FOR TESTING ONLY — resets module-level state between unit test cases. */
export function _resetForTesting() {
  _isConfigured = false;
  _isLoadingOfferings = false;
  _offeringsLoaded = false;
  _isIdentifying = false;
  _customerIdentityVersion = 0;
  _customerIdentityQueue = Promise.resolve();
  _loadingAbortToken = 0;
  _offeringsCallbacks = [];
}

function queueCustomerIdentityOperation<T>(operation: () => Promise<T>): Promise<T> {
  const queuedOperation = _customerIdentityQueue.then(operation, operation);
  _customerIdentityQueue = queuedOperation.then(
    () => undefined,
    () => undefined
  );
  return queuedOperation;
}

function beginCustomerIdentityChange(): number {
  _isIdentifying = true;
  _customerIdentityVersion += 1;
  return _customerIdentityVersion;
}

function finishCustomerIdentityChange(version: number): void {
  setTimeout(() => {
    if (version === _customerIdentityVersion) {
      _isIdentifying = false;
    }
  }, 500);
}

function setSubscriptionForCurrentCustomer(
  version: number,
  setIsSubscribed: (value: boolean) => void,
  value: boolean
): boolean {
  if (version !== _customerIdentityVersion) return false;
  setIsSubscribed(value);
  return true;
}

export const getRevenueCatAPIKey = (): string | undefined => {
  if (process.env.EXPO_PUBLIC_APP_ENV === 'DEVELOPMENT') {
    return process.env.EXPO_PUBLIC_REVENUE_CAT_TEST_STORE_API_KEY;
  }

  // Test Store builds set EXPO_PUBLIC_APP_ENV=DEVELOPMENT above, so native
  // iOS/Android test profiles use the Test Store key and opt into the real SDK.
  // Production/TestFlight builds use the platform's App Store or Play Store key.
  const key = Platform.select({
    ios: process.env.EXPO_PUBLIC_REVENUE_CAT_APP_STORE_API_KEY,
    android: process.env.EXPO_PUBLIC_REVENUE_CAT_PLAY_STORE_API_KEY,
    default: process.env.EXPO_PUBLIC_REVENUE_CAT_TEST_STORE_API_KEY,
  });
  // Log masked key so it is visible in logcat without exposing the full secret
  const masked = key ? `${key.slice(0, 8)}…${key.slice(-4)}` : '(none)';
  console.info(`[IAP] platform=${Platform.OS}  apiKey=${masked}`);
  return key;
};

/**
 * RevenueCat error codes for fast-fail on Android:
 *  2  = STORE_PROBLEM          — BillingClient not connected yet (RETRY OK)
 *  4  = PURCHASE_NOT_ALLOWED   — Device not allowed to make purchases (FATAL)
 *  7  = BILLING_UNAVAILABLE    — Google Play Billing not available (FATAL)
 *  9  = INVALID_CREDENTIALS    — Wrong API key (FATAL)
 * 28  = NOT_CONFIGURED         — SDK not configured (FATAL)
 */
const FATAL_RC_ERROR_CODES = new Set([4, 7, 9, 28]);

/**
 * loadOfferings — retry loop for Play Billing connection awareness.
 *
 * On Android the first N attempts throw STORE_PROBLEM / UNKNOWN because
 * BillingClient hasn't connected yet. We retry with a backoff schedule,
 * giving a max ~20 s window for connection to establish.
 *
 * Cancellation: captures _loadingAbortToken at entry. If the token changes
 * (via forceReloadOfferings), the loop exits early on the next iteration
 * without calling setOfferings or notifying callbacks. This prevents two
 * concurrent loops from racing and producing inconsistent state.
 *
 * Fast-fail: on fatal error codes (BILLING_UNAVAILABLE, INVALID_CREDENTIALS,
 * PURCHASE_NOT_ALLOWED, NOT_CONFIGURED) we stop immediately — retrying
 * would never succeed and would waste the user's time.
 */
export async function loadOfferings(setOfferings: (o: any) => void): Promise<boolean> {
  if (_isLoadingOfferings) {
    console.info('[IAP] loadOfferings: already in progress, skipping duplicate call');
    return false;
  }
  _isLoadingOfferings = true;

  // Capture the abort token at the moment this loop starts.
  // If forceReloadOfferings() increments _loadingAbortToken while we await,
  // we detect it on the next iteration and exit cleanly.
  const myToken = _loadingAbortToken;

  let lastError: unknown = null;
  let fatalError = false;

  // Backoff schedule (ms): fast initially to catch quick BillingClient connections,
  // then slower to avoid hammering the Play Billing service.
  const RETRY_INTERVALS = [500, 1000, 1500, 2000, 3000, 3000, 3000, 3000];

  for (let attempt = 0; attempt < MAX_OFFERING_RETRIES; attempt++) {
    // ── Cancellation check — exit if a newer loop was started ──────────────
    if (myToken !== _loadingAbortToken) {
      console.info(
        '[IAP] loadOfferings: cancelled by token change (forceReloadOfferings was called)'
      );
      return false;
    }

    try {
      const result = await Purchases.getOfferings();
      if (myToken !== _loadingAbortToken) {
        return false;
      }

      let offering = result?.current;
      if (!offering) {
        const allKeys = Object.keys(result?.all ?? {});
        if (allKeys.length > 0) {
          console.info(`[IAP] No "current" offering — using first from all: ${allKeys[0]}`);
          offering = result.all[allKeys[0]];
        }
      }

      const normalizedOfferings = offering
        ? (result?.current ? result : { ...(result ?? {}), current: offering })
        : result;

      if (getSubscriptionsFromOfferings(normalizedOfferings).length > 0) {
        setOfferings(normalizedOfferings);
        _offeringsLoaded = true;
        _isLoadingOfferings = false;
        console.info(`[IAP] Offerings loaded on attempt ${attempt + 1}`);
        _notifyOfferingsCallbacks(true);
        return true;
      }

      console.warn(
        `[IAP] No subscription plans available (attempt ${attempt + 1}/${MAX_OFFERING_RETRIES})`
      );
    } catch (error) {
      lastError = error;
      const errorCode = (error as any)?.code;
      const errorMsg = (error as any)?.message ?? String(error);

      console.warn(
        `[IAP] getOfferings failed (attempt ${attempt + 1}/${MAX_OFFERING_RETRIES}) ` +
          `code=${errorCode ?? 'unknown'}: ${errorMsg}`
      );

      // ── Fast-fail on fatal errors — no point retrying these ──────────────
      if (errorCode !== undefined && FATAL_RC_ERROR_CODES.has(Number(errorCode))) {
        console.warn(
          `[IAP] Fatal RevenueCat error code ${errorCode} — aborting retry loop immediately. ` +
            'Check: correct API key, Google Play Services installed, device billing enabled.'
        );
        fatalError = true;
        break;
      }
    }

    if (myToken !== _loadingAbortToken) {
      return false;
    }

    if (attempt < MAX_OFFERING_RETRIES - 1) {
      const delay = RETRY_INTERVALS[attempt] ?? OFFERING_RETRY_INTERVAL_MS;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  if (myToken !== _loadingAbortToken) {
    return false;
  }

  _isLoadingOfferings = false;

  if (fatalError) {
    console.warn(
      '[IAP] Offerings load aborted due to fatal billing error. Last error:',
      lastError
    );
  } else {
    console.warn('[IAP] All offering retries exhausted. Last error:', lastError);
  }

  _notifyOfferingsCallbacks(false);
  return false;
}

/**
 * forceReloadOfferings — cancel any in-flight loop and start fresh.
 * Used by the paywall Retry button and the Settings "Sync" action.
 *
 * Incrementing _loadingAbortToken signals any running loadOfferings loop to
 * exit on its next iteration, preventing two loops from running in parallel.
 */
export async function forceReloadOfferings(setOfferings: (o: any) => void): Promise<boolean> {
  // ── Cancel any in-flight loop BEFORE resetting flags ─────────────────────
  // This ensures the old loop sees the token change and exits before the new
  // one starts, preventing two parallel loops from racing.
  const myToken = ++_loadingAbortToken;
  console.info(`[IAP] forceReloadOfferings: abort token → ${_loadingAbortToken}`);

  _offeringsLoaded = false;
  _isLoadingOfferings = false; // Unlock so the new loop can claim the guard
  setOfferings(null);

  // Small yield so any in-progress loop iteration can observe the token change
  await new Promise((resolve) => setTimeout(resolve, 50));

  if (myToken !== _loadingAbortToken) {
    return false;
  }

  let didTimeout = false;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutResult = new Promise<boolean>((resolve) => {
    timeoutId = setTimeout(() => {
      didTimeout = true;
      resolve(false);
    }, OFFERINGS_LOAD_TIMEOUT_MS);
  });

  const loaded = await Promise.race([loadOfferings(setOfferings), timeoutResult]);
  if (timeoutId) clearTimeout(timeoutId);

  if (myToken !== _loadingAbortToken) {
    return false;
  }

  if (didTimeout) {
    // Ignore any late result from a hung store request so a later retry can
    // safely take over and the UI can leave its loading state.
    _loadingAbortToken++;
    _isLoadingOfferings = false;
    _offeringsLoaded = false;
    _notifyOfferingsCallbacks(false);
  }

  return loaded;
}

export async function fetchSubscriptionStatus(
  setIsSubscribed: (v: boolean) => void
): Promise<boolean | undefined> {
  // Don't let a server call override the test unlock
  if (UNLOCK_FOR_TESTING) {
    setIsSubscribed(true);
    return true;
  }

  const identityVersion = _customerIdentityVersion;
  const BASE = (process.env.EXPO_PUBLIC_APP_URL ?? '').replace(/\/+$/, '');
  const jwt = useAuthStore.getState().auth?.jwt;
  const hdrs: Record<string, string> = { 'Content-Type': 'application/json' };
  if (jwt) hdrs['Authorization'] = `Bearer ${jwt}`;

  // ── Primary: unified entitlements endpoint (Stripe + RevenueCat + DB) ──
  try {
    const res = await fetch(`${BASE}/api/auth/entitlements`, { headers: hdrs });
    if (res.ok) {
      const data = (await res.json()) as { hasAccess?: boolean };
      if (typeof data.hasAccess === 'boolean') {
        if (!setSubscriptionForCurrentCustomer(identityVersion, setIsSubscribed, data.hasAccess)) {
          return undefined;
        }
        return data.hasAccess;
      }
    }
  } catch (e) {
    console.warn('[IAP] fetchSubscriptionStatus (entitlements) error:', e);
  }

  // ── Fallback: RevenueCat server endpoint ───────────────────────────────
  try {
    const response = await fetch(`${BASE}/api/revenue-cat/get-subscription-status`, {
      method: 'POST',
      headers: hdrs,
    });
    if (!response.ok) throw new Error('Failed to check subscription status');
    const data = (await response.json()) as { hasAccess?: boolean };
    if (typeof data.hasAccess !== 'boolean') {
      throw new Error('Subscription status response was incomplete');
    }
    if (!setSubscriptionForCurrentCustomer(identityVersion, setIsSubscribed, data.hasAccess)) {
      return undefined;
    }
    return data.hasAccess;
  } catch (error) {
    console.warn('[IAP] fetchSubscriptionStatus: non-fatal error (state preserved):', error);
  }
  return undefined;
}

/**
 * syncSubscriptionToServer
 * ─────────────────────────────────────────────────────────────────────────────
 * Writes subscription_status = 'active' (or provided status) to the server DB
 * immediately after a confirmed RevenueCat or Stripe purchase so the user
 * profile and admin dashboard update in real-time — no 1-hour cache delay.
 *
 * Non-fatal: a failure here does NOT roll back the local subscription grant.
 */
export async function syncSubscriptionToServer(
  jwt?: string,
  source: 'revenuecat' | 'stripe' = 'revenuecat',
  status: 'active' | 'canceled' = 'active'
): Promise<void> {
  try {
    const baseUrl = process.env.EXPO_PUBLIC_APP_URL ?? '';
    const hdrs: Record<string, string> = { 'Content-Type': 'application/json' };
    if (jwt) hdrs['Authorization'] = `Bearer ${jwt}`;
    const res = await fetch(`${baseUrl}/api/sync-subscription-status`, {
      method: 'POST',
      headers: hdrs,
      body: JSON.stringify({ source, status }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    console.log(`[IAP] Subscription synced to server ✓  source=${source} status=${status}`);
  } catch (err) {
    console.warn('[IAP] Could not sync subscription to server (non-fatal):', err);
    throw err;
  }
}

export async function resetRevenueCatCustomer(): Promise<void> {
  const version = beginCustomerIdentityChange();
  const { setIsSubscribed } = useInAppPurchaseStore.getState();

  // Zustand persist writes this value to AsyncStorage, so Premium cannot
  // survive sign-out even if RevenueCat is unavailable.
  setIsSubscribed(false);

  await queueCustomerIdentityOperation(async () => {
    try {
      // A native SDK instance can outlive a JS reload, so attempt logout even
      // when this module's configure flag is false. Failure must not block auth.
      await Purchases.logOut();
    } catch (error) {
      console.warn('[IAP] RevenueCat logOut failed after sign-out:', error);
    } finally {
      if (version === _customerIdentityVersion) {
        setIsSubscribed(false);
      }
    }
  }).finally(() => finishCustomerIdentityChange(version));
}

export async function identifyRevenueCatUser(
  userId: string,
  setIsSubscribed: (v: boolean) => void,
  email?: string | null
) {
  // Don't let RevenueCat override the test unlock with hasActive=false.
  if (UNLOCK_FOR_TESTING) return true;

  const version = beginCustomerIdentityChange();
  // A persisted entitlement belongs to the previous RevenueCat customer until
  // this account's own customer info confirms access.
  setIsSubscribed(false);

  try {
    return await queueCustomerIdentityOperation(async () => {
      // Auth can resolve from SecureStore before Purchases.configure() finishes.
      // Poll as before, but let sign-out or a newer account cancel this wait.
      if (!_isConfigured) {
        console.info('[IAP] identifyRevenueCatUser: waiting for SDK configuration…');
        const MAX_WAIT_MS = 10_000;
        const POLL_INTERVAL_MS = 250;
        let waited = 0;
        while (!_isConfigured && waited < MAX_WAIT_MS) {
          if (version !== _customerIdentityVersion) return false;
          await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
          waited += POLL_INTERVAL_MS;
        }
        if (!_isConfigured) {
          console.warn(
            '[IAP] identifyRevenueCatUser: SDK not configured after 10 s — skipping logIn'
          );
          return false;
        }
        console.info(`[IAP] identifyRevenueCatUser: SDK configured after ${waited} ms`);
      }

      if (version !== _customerIdentityVersion) return false;

      console.info(`[IAP] Identifying user with RevenueCat: ${userId.slice(0, 8)}…`);
      const { customerInfo } = await Purchases.logIn(userId);
      if (version !== _customerIdentityVersion) return false;

      const activeKeys = Object.keys(customerInfo.entitlements.active);
      const hasActive = activeKeys.length > 0;
      console.info(
        `[IAP] logIn complete — entitlements: ${hasActive ? activeKeys.join(', ') : 'none'}`
      );
      setIsSubscribed(hasActive);

      // Tag only after logIn succeeds, inside the same queued step, so the email
      // cannot land on the previous customer's record.
      if (email) {
        try {
          await Purchases.setAttributes({ $email: email, email });
        } catch (error) {
          console.warn('[IAP] RevenueCat: failed to set the email attribute:', error);
        }
      }
      return hasActive;
    });
  } catch (error) {
    console.warn('[IAP] RevenueCat: failed to identify user:', error);
    if (version === _customerIdentityVersion) {
      setIsSubscribed(false);
    }
    return false;
  } finally {
    finishCustomerIdentityChange(version);
  }
}

export async function initiatePurchases({
  setIsReady,
  setOfferings,
  setIsSubscribed,
}: {
  setIsReady: (v: boolean) => void;
  setOfferings: (o: any) => void;
  setIsSubscribed: (v: boolean) => void;
}) {
  const identityVersion = _customerIdentityVersion;
  // Module-level guard — prevents double-configure if multiple components
  // or hot-reloads call initiate() concurrently.
  if (_isConfigured) {
    // SDK is already running — unblock the UI, then re-attempt offerings.
    // Skip the Android initial delay here — BillingClient is already connected.
    setIsReady(true);
    if (!_offeringsLoaded) {
      loadOfferings(setOfferings).catch(() => {});
    }
    return;
  }

  // ── TESTING OVERRIDE ────────────────────────────────────────────────────────
  if (UNLOCK_FOR_TESTING) {
    console.info(
      '[IAP] Test environment detected — all entitlements unlocked. ' +
        'Set EXPO_PUBLIC_FORCE_PRO=false (or do a Release build) to test the paywall.'
    );
    setIsSubscribed(true);
  }
  // ────────────────────────────────────────────────────────────────────────────

  try {
    void Purchases.setLogLevel(LOG_LEVEL.INFO);
    const apiKey = getRevenueCatAPIKey();
    if (apiKey) {
      console.info(`[IAP] Configuring RevenueCat on ${Platform.OS}…`);
      // Configure with just the apiKey — observerMode defaults to false (full purchase flow).
      // The platform store (Google Play vs App Store) is determined automatically by the SDK
      // based on the API key prefix (appl_ vs goog_).
      Purchases.configure({ apiKey });
      _isConfigured = true;
      console.info('[IAP] RevenueCat configured successfully');

      if (Platform.OS === 'android') {
        console.info(
          '[IAP] Android billing active — package: com.createinc.a0d94811d4bed4c27812aa3eee4f367d1 · ' +
            'Permission: com.android.vending.BILLING · ' +
            'BillingClient connect retry window: 36 s (12 × 3 s)'
        );
      }

      // ── Set isReady IMMEDIATELY after configure — paywall renders at once.
      // Offerings load in background; paywall shows its own spinner until
      // packages.length > 0.
      setIsReady(true);

      if (!UNLOCK_FOR_TESTING) {
        // Check current customer info immediately after configure. This covers:
        //   • Anonymous users who purchased Pro without signing in
        //   • Cases where auth loads slowly and identifyRevenueCatUser hasn't
        //     run yet — we want to show Pro content ASAP, not after login
        //
        // IMPORTANT: Only call setIsSubscribed(true) here, NEVER false.
        try {
          console.info('[IAP] Fetching initial customer info…');
          const info = await Purchases.getCustomerInfo();
          const activeKeys = Object.keys(info.entitlements.active);
          console.info(
            `[IAP] Initial entitlements: ${activeKeys.length ? activeKeys.join(', ') : 'none'}`
          );
          const hasActive = activeKeys.length > 0;
          if (hasActive && identityVersion === _customerIdentityVersion) {
            setIsSubscribed(true);
          }
        } catch (e) {
          console.warn('[IAP] Failed to get initial customer info:', e);
        }

        // Register the listener ONCE at module level.
        Purchases.addCustomerInfoUpdateListener((customerInfo) => {
          // Guard: RevenueCat can call this listener with null customerInfo in edge
          // cases (mid-session customer switch, background restore, SDK reinit).
          // Without this check, accessing .entitlements.active throws a TypeError
          // that crashes the app silently on New Architecture.
          if (!customerInfo) return;
          if (_isIdentifying) return;
          const listenerIdentityVersion = _customerIdentityVersion;
          const hasActive = Object.keys(customerInfo.entitlements?.active ?? {}).length > 0;
          console.info(`[IAP] customerInfo update — hasActive=${hasActive}`);
          if (hasActive) {
            setSubscriptionForCurrentCustomer(listenerIdentityVersion, setIsSubscribed, true);
          } else {
            // Confirm with the server before revoking access so a stale or empty
            // RevenueCat SDK update does not clobber a server-confirmed entitlement.
            fetchSubscriptionStatus(setIsSubscribed)
              .then((serverHasAccess) => {
                if (serverHasAccess === undefined) {
                  setSubscriptionForCurrentCustomer(listenerIdentityVersion, setIsSubscribed, false);
                }
              })
              .catch(() => {});
          }
        });
      }

      // Load offerings in background — no await so isReady isn't blocked
      loadOfferings(setOfferings).catch(() => {});
    } else {
      console.warn('[IAP] No RevenueCat API key found for platform:', Platform.OS);
      setIsReady(true);
    }
  } catch (error) {
    console.warn('[IAP] Failed to initialize RevenueCat:', error);
    setIsReady(true);
  }
}

export function getAvailablePackagesFromOfferings(offerings: any) {
  const packages = offerings?.current?.availablePackages;
  return Array.isArray(packages) ? packages : [];
}

export function getSubscriptionsFromOfferings(offerings: any) {
  return getAvailablePackagesFromOfferings(offerings).filter(
    (pkg: any) => pkg?.product?.productCategory === PRODUCT_CATEGORY.SUBSCRIPTION
  );
}

export async function executePurchase({
  pkg,
  setIsSubscribed,
}: {
  pkg: any;
  setIsSubscribed: (v: boolean) => void;
}): Promise<{
  success: boolean;
  cancelled?: boolean;
  pending?: boolean;
  customerInfo?: any;
}> {
  const identityVersion = _customerIdentityVersion;
  const setForCurrentCustomer = (value: boolean) =>
    setSubscriptionForCurrentCustomer(identityVersion, setIsSubscribed, value);

  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    if (identityVersion !== _customerIdentityVersion) {
      return { success: false, cancelled: false };
    }
    let hasActive = Object.keys(customerInfo?.entitlements?.active ?? {}).length > 0;

    // RevenueCat can take a moment to process the receipt on TestFlight / App Store Sandbox.
    // If entitlements aren't active yet, retry up to 3 times with a short delay.
    if (!hasActive) {
      for (let attempt = 0; attempt < 3; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        try {
          const refreshed = await Purchases.getCustomerInfo();
          if (identityVersion !== _customerIdentityVersion) {
            return { success: false, cancelled: false };
          }
          hasActive = Object.keys(refreshed?.entitlements?.active ?? {}).length > 0;
          if (hasActive) break;
          console.warn(
            `Entitlements not yet active after purchase (attempt ${attempt + 1}/3), retrying…`
          );
        } catch (refreshError) {
          console.warn('Failed to refresh customer info after purchase:', refreshError);
        }
      }
    }

    // A completed store transaction is not enough to grant Premium. RevenueCat
    // can lag while it processes the receipt, so also ask the server for a
    // provider-confirmed entitlement before leaving access locked.
    const serverHasAccess = hasActive ? undefined : await fetchSubscriptionStatus(setForCurrentCustomer);
    if (identityVersion !== _customerIdentityVersion) {
      return { success: false, cancelled: false };
    }
    const accessConfirmed = hasActive || serverHasAccess === true;
    setForCurrentCustomer(accessConfirmed);

    if (!accessConfirmed) {
      return { success: false, cancelled: false, pending: true, customerInfo };
    }

    return { success: true, customerInfo };
  } catch (error: any) {
    if (error.userCancelled) {
      return { success: false, cancelled: true };
    }
    console.error('Failed to purchase:', error);
    return { success: false, cancelled: false };
  }
}

export type RestoreResult = {
  success: boolean;
  customerInfo?: any;
  error?: 'not_configured' | 'restore_failed';
};

export async function executeRestore(
  setIsSubscribed: (v: boolean) => void
): Promise<RestoreResult> {
  const identityVersion = _customerIdentityVersion;
  const setForCurrentCustomer = (value: boolean) =>
    setSubscriptionForCurrentCustomer(identityVersion, setIsSubscribed, value);

  try {
    if (typeof Purchases.invalidateCustomerInfoCache === 'function') {
      await Purchases.invalidateCustomerInfoCache().catch(() => {});
    }
    const restoredInfo = await Purchases.restorePurchases();
    if (identityVersion !== _customerIdentityVersion) {
      return { success: false };
    }
    // react-native-purchases returns CustomerInfo directly (not a
    // { customerInfo } wrapper). Keep the null guard for store reconnects.
    const hasEntitlement = Object.keys(restoredInfo?.entitlements?.active ?? {}).length > 0;
    const serverHasAccess = hasEntitlement
      ? undefined
      : await fetchSubscriptionStatus(setForCurrentCustomer);
    if (identityVersion !== _customerIdentityVersion) {
      return { success: false };
    }
    const accessConfirmed = hasEntitlement || serverHasAccess === true;
    setForCurrentCustomer(accessConfirmed);
    return {
      success: accessConfirmed,
      customerInfo: restoredInfo,
    };
  } catch (error: any) {
    console.error('Failed to restore purchases:', error);
    const errorCode = Number(error?.code);
    const errorMessage = String(error?.message ?? '');
    const isNotConfigured =
      errorCode === 28 ||
      /not configured|singleton/i.test(errorMessage) ||
      (!_isConfigured && !getRevenueCatAPIKey());
    return {
      success: false,
      error: isNotConfigured ? 'not_configured' : 'restore_failed',
    };
  }
}

export function useInAppPurchase() {
  const { isReady, offerings, setOfferings, setIsSubscribed, isSubscribed, setIsReady } =
    useInAppPurchaseStore();
  // Read the JWT so we can attach it to server sync calls
  const { auth } = useAuthStore();
  const [isPurchasing, setIsPurchasing] = useState(false);

  const initiate = useCallback(
    () =>
      initiatePurchases({
        setIsReady,
        setOfferings,
        setIsSubscribed,
      }),
    [setIsReady, setOfferings, setIsSubscribed]
  );

  const reloadOfferings = useCallback(() => forceReloadOfferings(setOfferings), [setOfferings]);

  const getAvailablePackages = useCallback(
    () => getAvailablePackagesFromOfferings(offerings),
    [offerings]
  );

  const getAvailableSubscriptions = useCallback(
    () => getSubscriptionsFromOfferings(offerings),
    [offerings]
  );

  const purchasePackage = useCallback(
    async ({ pkg }: { pkg: any }) => {
      setIsPurchasing(true);
      try {
        const result = await executePurchase({ pkg, setIsSubscribed });
        if (result?.success) {
          // Fire-and-forget: sync to server DB so profile updates in real-time
          const jwt = auth?.jwt;
          syncSubscriptionToServer(jwt, 'revenuecat', 'active').catch(() => {});
        }
        return result;
      } finally {
        setIsPurchasing(false);
      }
    },
    [setIsPurchasing, setIsSubscribed, auth?.jwt]
  );

  const restorePurchases = useCallback(async () => {
    setIsPurchasing(true);
    try {
      const result = await executeRestore(setIsSubscribed);
      if (result?.success) {
        // Sync restored status to server DB as well
        const jwt = auth?.jwt;
        syncSubscriptionToServer(jwt, 'revenuecat', 'active').catch(() => {});
      }
      return result;
    } finally {
      setIsPurchasing(false);
    }
  }, [setIsPurchasing, setIsSubscribed, auth?.jwt]);

  return {
    isReady,
    offerings,
    isSubscribed: UNLOCK_FOR_TESTING ? true : isSubscribed,
    isPurchasing,
    initiate,
    reloadOfferings,
    getAvailablePackages,
    getAvailableSubscriptions,
    purchasePackage,
    restorePurchases,
  };
}

export default useInAppPurchase;
