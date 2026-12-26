/**
 * Tests for the useInAppPurchase logic functions.
 *
 * These verify:
 * 1. Original behavior from the inlined documentation.ts code is preserved
 *    (SDK configuration, offerings loading, subscription status, purchasing)
 * 2. Bug fixes over the old inline code:
 *    - Offerings are awaited before isReady is set (was fire-and-forget)
 *    - Retry logic handles TestFlight cold-start failures
 *    - getAvailablePackages returns [] instead of throwing on null offerings
 *    - Purchases.configure() is only called once (module-level flag)
 *    - restorePurchases is included (App Store Guideline 3.1.1)
 *    - isSubscribed is persisted to AsyncStorage across app restarts
 *    - Listener suppressed during Purchases.logIn() customer switch
 */

import {
  mockConfigure,
  mockSetLogLevel,
  mockGetOfferings,
  mockGetCustomerInfo,
  mockAddCustomerInfoUpdateListener,
  mockLogIn,
  mockLogOut,
  mockSetAttributes,
  mockPurchasePackage,
  mockRestorePurchases,
  mockInvalidateCustomerInfoCache,
} from './__mocks__/react-native-purchases';

jest.mock('react-native-purchases', () =>
  jest.requireActual('./__mocks__/react-native-purchases')
);
jest.mock('../store', () => {
  const setIsSubscribed = jest.fn();
  const useInAppPurchaseStore = Object.assign(jest.fn(), {
    getState: () => ({ setIsSubscribed }),
  });
  return { useInAppPurchaseStore, __mockSetIsSubscribed: setIsSubscribed };
});
jest.mock('../../auth/store', () => ({
  useAuthStore: Object.assign(jest.fn(), { getState: () => ({ auth: null }) }),
}));

import {
  _resetForTesting,
  getRevenueCatAPIKey,
  loadOfferings,
  forceReloadOfferings,
  OFFERINGS_LOAD_TIMEOUT_MS,
  fetchSubscriptionStatus,
  initiatePurchases,
  getAvailablePackagesFromOfferings,
  getSubscriptionsFromOfferings,
  executePurchase,
  executeRestore,
  identifyRevenueCatUser,
  resetRevenueCatCustomer,
} from '../useInAppPurchase';

// --- Helpers ---

const makeOfferings = (hasCurrent = true) => ({
  current: hasCurrent
    ? {
        availablePackages: [
          {
            identifier: 'lifetime',
            product: {
              priceString: '$1.99',
              productCategory: 'SUBSCRIPTION',
            },
          },
          {
            identifier: 'credits',
            product: {
              priceString: '$4.99',
              productCategory: 'NON_SUBSCRIPTION',
            },
          },
        ],
      }
    : null,
});

function makeStoreCallbacks() {
  return {
    setOfferings: jest.fn(),
    setIsSubscribed: jest.fn(),
    setIsReady: jest.fn(),
  };
}

// --- Setup ---

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  // Reset module-level _isConfigured / _isIdentifying between tests so each
  // test starts with a clean slate (module state persists across tests otherwise).
  _resetForTesting();
  process.env.EXPO_PUBLIC_APP_ENV = 'PRODUCTION';
  process.env.EXPO_PUBLIC_REVENUE_CAT_APP_STORE_API_KEY = 'pk_ios_test';
  process.env.EXPO_PUBLIC_REVENUE_CAT_PLAY_STORE_API_KEY = 'pk_android_test';
  process.env.EXPO_PUBLIC_REVENUE_CAT_TEST_STORE_API_KEY = 'pk_test_test';
  // Default getCustomerInfo returns no active entitlements
  mockGetCustomerInfo.mockResolvedValue({ entitlements: { active: {} } });
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ hasAccess: false }),
  });
});

afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

// --- Tests ---

describe('getRevenueCatAPIKey', () => {
  test('returns iOS key in production', () => {
    expect(getRevenueCatAPIKey()).toBe('pk_ios_test');
  });

  test('returns test store key in DEVELOPMENT', () => {
    process.env.EXPO_PUBLIC_APP_ENV = 'DEVELOPMENT';
    expect(getRevenueCatAPIKey()).toBe('pk_test_test');
  });

  test('returns undefined when no keys are set', () => {
    delete process.env.EXPO_PUBLIC_REVENUE_CAT_APP_STORE_API_KEY;
    delete process.env.EXPO_PUBLIC_REVENUE_CAT_PLAY_STORE_API_KEY;
    delete process.env.EXPO_PUBLIC_REVENUE_CAT_TEST_STORE_API_KEY;
    expect(getRevenueCatAPIKey()).toBeUndefined();
  });
});

describe('initiatePurchases', () => {
  test('configures SDK with correct API key', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    const cbs = makeStoreCallbacks();
    await initiatePurchases(cbs);
    expect(mockConfigure).toHaveBeenCalledWith({ apiKey: 'pk_ios_test' });
  });

  test('sets log level to INFO', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    const cbs = makeStoreCallbacks();
    await initiatePurchases(cbs);
    expect(mockSetLogLevel).toHaveBeenCalledWith('INFO');
  });

  test('loads offerings and checks initial customer info', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    const cbs = makeStoreCallbacks();
    await initiatePurchases(cbs);
    expect(cbs.setOfferings).toHaveBeenCalledWith(makeOfferings());
    expect(mockGetCustomerInfo).toHaveBeenCalled();
  });

  test('sets isSubscribed true when initial customer info has active entitlements', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    mockGetCustomerInfo.mockResolvedValue({ entitlements: { active: { pro: {} } } });
    const cbs = makeStoreCallbacks();
    await initiatePurchases(cbs);
    expect(cbs.setIsSubscribed).toHaveBeenCalledWith(true);
  });

  test('does NOT call setIsSubscribed(false) when initial customer info has no entitlements', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    mockGetCustomerInfo.mockResolvedValue({ entitlements: { active: {} } });
    const cbs = makeStoreCallbacks();
    await initiatePurchases(cbs);
    // Should never set false during init — persisted value is authoritative
    expect(cbs.setIsSubscribed).not.toHaveBeenCalledWith(false);
  });

  test('registers customerInfoUpdateListener once', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    const cbs = makeStoreCallbacks();
    await initiatePurchases(cbs);
    expect(mockAddCustomerInfoUpdateListener).toHaveBeenCalledTimes(1);
  });

  test('checks the server before clearing Premium on an empty customer update', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ hasAccess: true }),
    });
    const cbs = makeStoreCallbacks();
    await initiatePurchases(cbs);

    const listener = mockAddCustomerInfoUpdateListener.mock.calls[0][0];
    listener({ entitlements: { active: {} } });
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(cbs.setIsSubscribed).toHaveBeenCalledWith(true);
    expect(cbs.setIsSubscribed).not.toHaveBeenCalledWith(false);
  });

  test('clears Premium when the server confirms no access after an empty update', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ hasAccess: false }),
    });
    const cbs = makeStoreCallbacks();
    await initiatePurchases(cbs);

    const listener = mockAddCustomerInfoUpdateListener.mock.calls[0][0];
    listener({ entitlements: { active: {} } });
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(cbs.setIsSubscribed).toHaveBeenCalledWith(false);
  });

  test('clears Premium when the server check for an empty update is unavailable', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false });
    const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const cbs = makeStoreCallbacks();
    await initiatePurchases(cbs);

    const listener = mockAddCustomerInfoUpdateListener.mock.calls[0][0];
    listener({ entitlements: { active: {} } });
    for (let i = 0; i < 6; i++) await Promise.resolve();

    expect(cbs.setIsSubscribed).toHaveBeenCalledWith(false);
    warning.mockRestore();
  });

  test('sets isReady true after completion', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    const cbs = makeStoreCallbacks();
    await initiatePurchases(cbs);
    expect(cbs.setIsReady).toHaveBeenCalledWith(true);
  });

  test('keeps startup ready when RevenueCat requests are unavailable', async () => {
    const offeringsError = Object.assign(new Error('Network unavailable'), { code: 7 });
    mockGetOfferings.mockRejectedValue(offeringsError);
    mockGetCustomerInfo.mockRejectedValue(new Error('Network unavailable'));
    const cbs = makeStoreCallbacks();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});

    const initialization = initiatePurchases(cbs);

    // The root screen must not wait for an online RevenueCat response.
    expect(cbs.setIsReady).toHaveBeenCalledWith(true);
    await initialization;
    await Promise.resolve();

    expect(mockConfigure).toHaveBeenCalledWith({ apiKey: getRevenueCatAPIKey() });
    expect(cbs.setIsReady).toHaveBeenCalledWith(true);
    expect(warn).toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    warn.mockRestore();
    error.mockRestore();
  });

  test('does not configure when no API key is available', async () => {
    delete process.env.EXPO_PUBLIC_REVENUE_CAT_APP_STORE_API_KEY;
    delete process.env.EXPO_PUBLIC_REVENUE_CAT_PLAY_STORE_API_KEY;
    delete process.env.EXPO_PUBLIC_REVENUE_CAT_TEST_STORE_API_KEY;
    const cbs = makeStoreCallbacks();
    await initiatePurchases(cbs);
    expect(mockConfigure).not.toHaveBeenCalled();
    expect(cbs.setIsReady).toHaveBeenCalledWith(true);
  });

  test('sets isReady before waiting for offerings to finish loading', async () => {
    let resolveOfferings!: Function;
    mockGetOfferings.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveOfferings = () => resolve(makeOfferings());
        })
    );
    const cbs = makeStoreCallbacks();
    const promise = initiatePurchases(cbs);

    // Configuration makes the paywall available while offerings load.
    expect(cbs.setIsReady).toHaveBeenCalledWith(true);

    await Promise.resolve();
    resolveOfferings();
    await promise;

    expect(cbs.setIsReady).toHaveBeenCalledWith(true);
    expect(cbs.setOfferings).toHaveBeenCalled();
  });

  test('BUG FIX: configure() only called once even if initiate() called multiple times', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    const cbs = makeStoreCallbacks();
    await initiatePurchases(cbs);
    await initiatePurchases(cbs);
    await initiatePurchases(cbs);
    expect(mockConfigure).toHaveBeenCalledTimes(1);
    expect(mockAddCustomerInfoUpdateListener).toHaveBeenCalledTimes(1);
  });
});

describe('RevenueCat customer identity', () => {
  test('clears persisted Premium and logs RevenueCat out on sign-out', async () => {
    const mockStoreSetIsSubscribed = jest.requireMock('../store')
      .__mockSetIsSubscribed as jest.Mock;

    const reset = resetRevenueCatCustomer();

    expect(mockStoreSetIsSubscribed).toHaveBeenCalledWith(false);
    await reset;
    expect(mockLogOut).toHaveBeenCalledTimes(1);
  });

  test('keeps Premium cleared when RevenueCat logout fails', async () => {
    const mockStoreSetIsSubscribed = jest.requireMock('../store')
      .__mockSetIsSubscribed as jest.Mock;
    const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockLogOut.mockRejectedValueOnce(new Error('SDK unavailable'));

    await resetRevenueCatCustomer();

    expect(mockStoreSetIsSubscribed).toHaveBeenCalledWith(false);
    expect(warning).toHaveBeenCalled();
    warning.mockRestore();
  });

  test('ignores an old login result when sign-out starts before it resolves', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    await initiatePurchases(makeStoreCallbacks());

    let resolveLogin!: (value: any) => void;
    mockLogIn.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        })
    );
    const setIsSubscribed = jest.fn();
    const pendingLogin = identifyRevenueCatUser('angler-a', setIsSubscribed);
    await Promise.resolve();

    const reset = resetRevenueCatCustomer();
    resolveLogin({
      customerInfo: { entitlements: { active: { premium: {} } } },
    });

    await expect(pendingLogin).resolves.toBe(false);
    await reset;
    expect(setIsSubscribed.mock.calls).toEqual([[false]]);
    expect(mockLogOut).toHaveBeenCalledTimes(1);
  });

  test('tags the email only after logIn succeeds', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    await initiatePurchases(makeStoreCallbacks());
    mockSetAttributes.mockClear();

    let resolveLogin!: (value: any) => void;
    mockLogIn.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        })
    );
    const pendingLogin = identifyRevenueCatUser('angler-a', jest.fn(), 'a@example.com');
    for (let i = 0; i < 5; i++) await Promise.resolve();
    expect(mockSetAttributes).not.toHaveBeenCalled();

    resolveLogin({ customerInfo: { entitlements: { active: {} } } });
    await pendingLogin;
    expect(mockSetAttributes).toHaveBeenCalledWith({
      $email: 'a@example.com',
      email: 'a@example.com',
    });
  });

  test('does not tag the email when logIn fails', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    await initiatePurchases(makeStoreCallbacks());
    mockSetAttributes.mockClear();
    mockLogIn.mockRejectedValueOnce(new Error('offline'));
    const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await identifyRevenueCatUser('angler-a', jest.fn(), 'a@example.com');

    expect(mockSetAttributes).not.toHaveBeenCalled();
    warning.mockRestore();
  });

  test('does not apply a pending restore after the account changes', async () => {
    let resolveRestore!: (value: any) => void;
    mockRestorePurchases.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRestore = resolve;
        })
    );
    const setIsSubscribed = jest.fn();
    const pendingRestore = executeRestore(setIsSubscribed);
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    const reset = resetRevenueCatCustomer();

    resolveRestore({ entitlements: { active: { premium: {} } } });

    await expect(pendingRestore).resolves.toEqual({ success: false });
    await reset;
    expect(setIsSubscribed).not.toHaveBeenCalledWith(true);
  });

  test('does not carry the previous account entitlement into a new account', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings());
    await initiatePurchases(makeStoreCallbacks());

    const setIsSubscribed = jest.fn();
    mockLogIn.mockResolvedValueOnce({
      customerInfo: { entitlements: { active: { premium: {} } } },
    });

    await expect(identifyRevenueCatUser('angler-a', setIsSubscribed)).resolves.toBe(true);
    expect(setIsSubscribed.mock.calls).toEqual([[false], [true]]);

    setIsSubscribed.mockClear();
    let resolveSecondLogin!: (value: any) => void;
    mockLogIn.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSecondLogin = resolve;
        })
    );

    const secondAccount = identifyRevenueCatUser('angler-b', setIsSubscribed);
    expect(setIsSubscribed).toHaveBeenCalledWith(false);
    expect(setIsSubscribed).not.toHaveBeenCalledWith(true);
    await Promise.resolve();

    resolveSecondLogin({
      customerInfo: { entitlements: { active: {} } },
    });
    await expect(secondAccount).resolves.toBe(false);
    expect(setIsSubscribed.mock.calls).toEqual([[false], [false]]);
    expect(mockLogIn).toHaveBeenNthCalledWith(2, 'angler-b');
  });
});

describe('loadOfferings', () => {
  test('stores offerings on success', async () => {
    const offerings = makeOfferings();
    mockGetOfferings.mockResolvedValue(offerings);
    const setOfferings = jest.fn();
    await loadOfferings(setOfferings);
    expect(setOfferings).toHaveBeenCalledWith(offerings);
  });

  test('retries after a transient failure', async () => {
    mockGetOfferings
      .mockRejectedValueOnce(new Error('cold start'))
      .mockRejectedValueOnce(new Error('still loading'))
      .mockResolvedValueOnce(makeOfferings());
    const setOfferings = jest.fn();

    const promise = loadOfferings(setOfferings);
    await jest.advanceTimersByTimeAsync(1500);
    await jest.advanceTimersByTimeAsync(1500);
    await promise;

    expect(mockGetOfferings).toHaveBeenCalledTimes(3);
    expect(setOfferings).toHaveBeenCalledWith(makeOfferings());
  });

  test('BUG FIX: retries when offerings load but current is null', async () => {
    mockGetOfferings
      .mockResolvedValueOnce(makeOfferings(false))
      .mockResolvedValueOnce(makeOfferings(false))
      .mockResolvedValueOnce(makeOfferings(true));
    const setOfferings = jest.fn();

    const promise = loadOfferings(setOfferings);
    await jest.advanceTimersByTimeAsync(1500);
    await jest.advanceTimersByTimeAsync(1500);
    await promise;

    expect(mockGetOfferings).toHaveBeenCalledTimes(3);
    expect(setOfferings).toHaveBeenCalledWith(makeOfferings(true));
  });

  test('does not call setOfferings when all retries fail', async () => {
    mockGetOfferings.mockRejectedValue(new Error('permanent failure'));
    const setOfferings = jest.fn();

    const promise = loadOfferings(setOfferings);
    await jest.advanceTimersByTimeAsync(18000);
    await promise;

    expect(mockGetOfferings).toHaveBeenCalledTimes(8);
    expect(setOfferings).not.toHaveBeenCalled();
  });

  test('stops retrying early when current offering is found', async () => {
    mockGetOfferings.mockResolvedValue(makeOfferings(true));
    const setOfferings = jest.fn();

    await loadOfferings(setOfferings);

    expect(mockGetOfferings).toHaveBeenCalledTimes(1);
    expect(setOfferings).toHaveBeenCalledTimes(1);
  });

  test('uses the first available offering when no current offering is configured', async () => {
    const fallbackOffering = makeOfferings().current;
    const offerings = { current: null, all: { default: fallbackOffering } };
    mockGetOfferings.mockResolvedValue(offerings);
    const setOfferings = jest.fn();

    await expect(loadOfferings(setOfferings)).resolves.toBe(true);

    expect(setOfferings).toHaveBeenCalledWith({
      ...offerings,
      current: fallbackOffering,
    });
  });

  test('retries when the current offering has no subscription plans', async () => {
    mockGetOfferings
      .mockResolvedValueOnce({
        current: {
          availablePackages: [
            { product: { productCategory: 'NON_SUBSCRIPTION' } },
          ],
        },
      })
      .mockResolvedValueOnce(makeOfferings());
    const setOfferings = jest.fn();

    const promise = loadOfferings(setOfferings);
    await jest.advanceTimersByTimeAsync(500);
    await expect(promise).resolves.toBe(true);

    expect(mockGetOfferings).toHaveBeenCalledTimes(2);
    expect(setOfferings).toHaveBeenCalledWith(makeOfferings());
  });

  test('reports unavailable plans after all offerings have no subscriptions', async () => {
    mockGetOfferings.mockResolvedValue({
      current: {
        availablePackages: [
          { product: { productCategory: 'NON_SUBSCRIPTION' } },
        ],
      },
    });
    const setOfferings = jest.fn();

    const promise = loadOfferings(setOfferings);
    await jest.advanceTimersByTimeAsync(18_000);
    await expect(promise).resolves.toBe(false);

    expect(mockGetOfferings).toHaveBeenCalledTimes(8);
    expect(setOfferings).not.toHaveBeenCalled();
  });

  test('returns from a manual retry when the store request hangs', async () => {
    mockGetOfferings.mockImplementation(() => new Promise(() => {}));
    const setOfferings = jest.fn();

    const promise = forceReloadOfferings(setOfferings);
    await jest.advanceTimersByTimeAsync(50);
    await jest.advanceTimersByTimeAsync(OFFERINGS_LOAD_TIMEOUT_MS);
    await expect(promise).resolves.toBe(false);

    expect(setOfferings).toHaveBeenCalledWith(null);
  });
});

describe('fetchSubscriptionStatus', () => {
  test('sets subscribed true when server returns hasAccess true', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ hasAccess: true }),
    });
    const setIsSubscribed = jest.fn();
    await fetchSubscriptionStatus(setIsSubscribed);
    expect(setIsSubscribed).toHaveBeenCalledWith(true);
  });

  test('sets subscribed false when server returns hasAccess false', async () => {
    const setIsSubscribed = jest.fn();
    await fetchSubscriptionStatus(setIsSubscribed);
    expect(setIsSubscribed).toHaveBeenCalledWith(false);
  });

  test('preserves subscription state on network error', async () => {
    (global.fetch as jest.Mock).mockRejectedValue(new Error('network'));
    const setIsSubscribed = jest.fn();
    await fetchSubscriptionStatus(setIsSubscribed);
    expect(setIsSubscribed).not.toHaveBeenCalled();
  });

  test('preserves subscription state on non-ok responses', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({ ok: false });
    const setIsSubscribed = jest.fn();
    await fetchSubscriptionStatus(setIsSubscribed);
    expect(setIsSubscribed).not.toHaveBeenCalled();
  });
});

describe('getAvailablePackagesFromOfferings', () => {
  test('returns packages from current offering', () => {
    const offerings = makeOfferings();
    const packages = getAvailablePackagesFromOfferings(offerings);
    expect(packages).toHaveLength(2);
    expect(packages[0].identifier).toBe('lifetime');
  });

  test('BUG FIX: returns [] when offerings is null (old code threw)', () => {
    expect(() => getAvailablePackagesFromOfferings(null)).not.toThrow();
    expect(getAvailablePackagesFromOfferings(null)).toEqual([]);
  });

  test('BUG FIX: returns [] when current is null (old code threw)', () => {
    expect(() => getAvailablePackagesFromOfferings(makeOfferings(false))).not.toThrow();
    expect(getAvailablePackagesFromOfferings(makeOfferings(false))).toEqual([]);
  });
});

describe('getSubscriptionsFromOfferings', () => {
  test('filters by SUBSCRIPTION category', () => {
    const subs = getSubscriptionsFromOfferings(makeOfferings());
    expect(subs).toHaveLength(1);
    expect(subs[0].identifier).toBe('lifetime');
  });

  test('BUG FIX: returns [] when offerings is null (old code threw)', () => {
    expect(() => getSubscriptionsFromOfferings(null)).not.toThrow();
    expect(getSubscriptionsFromOfferings(null)).toEqual([]);
  });
});

describe('executePurchase', () => {
  test('calls SDK and returns success with customerInfo', async () => {
    const customerInfo = { entitlements: { active: { pro: {} } } };
    mockPurchasePackage.mockResolvedValue({ customerInfo });
    const setIsSubscribed = jest.fn();
    const result = await executePurchase({
      pkg: { identifier: 'test' },
      setIsSubscribed,
    });
    expect(mockPurchasePackage).toHaveBeenCalledWith({ identifier: 'test' });
    expect(result.success).toBe(true);
    expect(result.customerInfo).toBe(customerInfo);
    expect(setIsSubscribed).toHaveBeenCalledWith(true);
  });

  test('does not unlock when the purchase completes but no entitlement is confirmed', async () => {
    mockPurchasePackage.mockResolvedValue({
      customerInfo: { entitlements: { active: {} } },
    });
    mockGetCustomerInfo.mockResolvedValue({ entitlements: { active: {} } });
    const setIsSubscribed = jest.fn();

    const promise = executePurchase({ pkg: { identifier: 'test' }, setIsSubscribed });
    await jest.advanceTimersByTimeAsync(6000);
    const result = await promise;

    expect(result).toMatchObject({ success: false, cancelled: false, pending: true });
    expect(setIsSubscribed).toHaveBeenCalledWith(false);
    expect(setIsSubscribed).not.toHaveBeenCalledWith(true);
  });

  test('grants access when the entitlement becomes active during receipt processing', async () => {
    mockPurchasePackage.mockResolvedValue({
      customerInfo: { entitlements: { active: {} } },
    });
    mockGetCustomerInfo
      .mockResolvedValueOnce({ entitlements: { active: { pro: {} } } });
    const setIsSubscribed = jest.fn();

    const promise = executePurchase({ pkg: { identifier: 'test' }, setIsSubscribed });
    await jest.advanceTimersByTimeAsync(2000);
    const result = await promise;

    expect(result.success).toBe(true);
    expect(setIsSubscribed).toHaveBeenCalledWith(true);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('grants access when the server confirms an entitlement after local processing lags', async () => {
    mockPurchasePackage.mockResolvedValue({
      customerInfo: { entitlements: { active: {} } },
    });
    mockGetCustomerInfo.mockResolvedValue({ entitlements: { active: {} } });
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ hasAccess: true }),
    });
    const setIsSubscribed = jest.fn();

    const promise = executePurchase({ pkg: { identifier: 'test' }, setIsSubscribed });
    await jest.advanceTimersByTimeAsync(6000);
    const result = await promise;

    expect(result.success).toBe(true);
    expect(setIsSubscribed).toHaveBeenCalledWith(true);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test('returns cancelled when user cancels', async () => {
    mockPurchasePackage.mockRejectedValue({ userCancelled: true });
    const result = await executePurchase({
      pkg: { identifier: 'test' },
      setIsSubscribed: jest.fn(),
    });
    expect(result).toEqual({ success: false, cancelled: true });
  });

  test('returns failure on error', async () => {
    mockPurchasePackage.mockRejectedValue(new Error('payment failed'));
    const result = await executePurchase({
      pkg: { identifier: 'test' },
      setIsSubscribed: jest.fn(),
    });
    expect(result).toEqual({ success: false, cancelled: false });
  });
});

describe('executeRestore', () => {
  test('refreshes cached customer info before restoring purchases', async () => {
    const calls: string[] = [];
    mockInvalidateCustomerInfoCache.mockImplementationOnce(async () => {
      calls.push('invalidate');
    });
    mockRestorePurchases.mockImplementationOnce(async () => {
      calls.push('restore');
      return { entitlements: { active: { premium: {} } } };
    });

    await executeRestore(jest.fn());

    expect(calls).toEqual(['invalidate', 'restore']);
  });

  test('continues restore when invalidating cached customer info fails', async () => {
    mockInvalidateCustomerInfoCache.mockRejectedValueOnce(new Error('cache unavailable'));
    mockRestorePurchases.mockResolvedValueOnce({
      entitlements: { active: { premium: {} } },
    });

    const result = await executeRestore(jest.fn());

    expect(mockRestorePurchases).toHaveBeenCalledTimes(1);
    expect(result.success).toBe(true);
  });

  test('uses the CustomerInfo returned directly by the RevenueCat SDK', async () => {
    const customerInfo = { entitlements: { active: { premium: {} } } };
    mockRestorePurchases.mockResolvedValue(customerInfo);
    const setIsSubscribed = jest.fn();
    const result = await executeRestore(setIsSubscribed);
    expect(mockRestorePurchases).toHaveBeenCalled();
    expect(result.success).toBe(true);
    expect(result.customerInfo).toBe(customerInfo);
    expect(setIsSubscribed).toHaveBeenCalledWith(true);
    expect(mockGetOfferings).not.toHaveBeenCalled();
  });

  test('returns success false without error when no active entitlements', async () => {
    mockRestorePurchases.mockResolvedValue({ entitlements: { active: {} } });
    const setIsSubscribed = jest.fn();
    const result = await executeRestore(setIsSubscribed);
    expect(result.success).toBe(false);
    expect(result.error).toBeUndefined();
    expect(setIsSubscribed).toHaveBeenCalledWith(false);
  });

  test('reports restore_failed when the store restore throws an error', async () => {
    mockRestorePurchases.mockRejectedValue(new Error('network error'));
    const result = await executeRestore(jest.fn());
    expect(result).toEqual({ success: false, error: 'restore_failed' });
  });

  test('reports not_configured when RevenueCat SDK is not configured', async () => {
    mockRestorePurchases.mockRejectedValue(
      Object.assign(new Error('There is no singleton instance. Make sure you configure Purchases.'), {
        code: 28,
      })
    );
    const result = await executeRestore(jest.fn());
    expect(result).toEqual({ success: false, error: 'not_configured' });
  });

  test('sets isSubscribed true when restore finds active entitlements', async () => {
    mockRestorePurchases.mockResolvedValue({
      entitlements: { active: { pro: {} } },
    });
    const setIsSubscribed = jest.fn();
    await executeRestore(setIsSubscribed);
    expect(setIsSubscribed).toHaveBeenCalledWith(true);
  });

  test('does not unlock from an active subscription without a RevenueCat entitlement', async () => {
    mockRestorePurchases.mockResolvedValue({
      entitlements: { active: {} },
      activeSubscriptions: ['pro_monthly'],
    });
    const setIsSubscribed = jest.fn();
    const result = await executeRestore(setIsSubscribed);
    expect(result.success).toBe(false);
    expect(setIsSubscribed).toHaveBeenCalledWith(false);
  });

  test('grants access when the server confirms a restored entitlement', async () => {
    mockRestorePurchases.mockResolvedValue({ entitlements: { active: {} } });
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ hasAccess: true }),
    });
    const setIsSubscribed = jest.fn();

    const result = await executeRestore(setIsSubscribed);

    expect(result.success).toBe(true);
    expect(setIsSubscribed).toHaveBeenCalledWith(true);
  });
});

it('waits about 10 seconds for plans on iOS and keeps the longer Android wait', () => {
  const timeoutOn = (OS: string) => {
    let value = 0;
    jest.isolateModules(() => {
      jest.doMock('react-native', () => ({ Platform: { OS } }));
      value = require('../useInAppPurchase').OFFERINGS_LOAD_TIMEOUT_MS;
    });
    return value;
  };

  expect(timeoutOn('ios')).toBe(10_000);
  expect(timeoutOn('android')).toBe(22_000);
});
