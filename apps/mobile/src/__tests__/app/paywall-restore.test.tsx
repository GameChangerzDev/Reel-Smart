import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

jest.mock('react-native', () => {
  const actual = jest.requireActual('react-native');
  const React = jest.requireActual('react');

  return {
    ActivityIndicator: actual.ActivityIndicator,
    Dimensions: { get: () => ({ width: 400, height: 800 }) },
    Platform: { OS: 'ios' },
    ScrollView: actual.ScrollView,
    StyleSheet: actual.StyleSheet,
    Text: actual.Text,
    TouchableOpacity: actual.TouchableOpacity,
    TouchableWithoutFeedback: actual.TouchableWithoutFeedback,
    View: actual.View,
    Animated: {
      View: actual.View,
      Value: function MockAnimatedValue(initialValue: number) {
        return { value: initialValue };
      },
      timing: jest.fn(() => ({ start: jest.fn() })),
      spring: jest.fn(() => ({ start: jest.fn() })),
      parallel: jest.fn(() => ({ start: jest.fn() })),
    },
    Modal: ({ children }: { children: React.ReactNode }) =>
      React.createElement(actual.View, null, children),
    Alert: { alert: jest.fn() },
    Linking: { openURL: jest.fn(() => Promise.resolve()) },
    BackHandler: { addEventListener: jest.fn(() => ({ remove: jest.fn() })) },
  };
});

jest.mock('@/utils/openWebPage', () => ({ openWebPage: jest.fn() }));

jest.mock('expo-router', () => {
  const router = {
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: jest.fn(() => true),
  };
  return {
    useRouter: () => router,
    useLocalSearchParams: () => ({}),
    __router: router,
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('expo-image', () => {
  const React = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return { Image: (props: Record<string, unknown>) => React.createElement(View, props) };
});

jest.mock('lucide-react-native', () => ({
  BookOpen: () => null,
  CalendarDays: () => null,
  Camera: () => null,
  Check: () => null,
  CreditCard: () => null,
  Crown: () => null,
  Fish: () => null,
  Map: () => null,
  RefreshCw: () => null,
  Star: () => null,
  Trophy: () => null,
  Waves: () => null,
  Wifi: () => null,
  X: () => null,
  Zap: () => null,
}));

const mockAccount = { isSubscribed: false };

jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: {
    checkTrialOrIntroductoryPriceEligibility: jest.fn(),
    trackCustomPaywallImpression: jest.fn(() => Promise.resolve()),
  },
}));

jest.mock('@/utils/iap', () => {
  const restorePurchases = jest.fn();
  const getAvailableSubscriptions = jest.fn(() => []);
  const purchasePackage = jest.fn();
  return {
    useInAppPurchase: () => ({
      isReady: true,
      getAvailableSubscriptions,
      purchasePackage,
      restorePurchases,
      isPurchasing: false,
      isSubscribed: mockAccount.isSubscribed,
      reloadOfferings: jest.fn(),
    }),
    __mockRestorePurchases: restorePurchases,
    __mockGetAvailableSubscriptions: getAvailableSubscriptions,
    __mockPurchasePackage: purchasePackage,
  };
});

jest.mock('@/utils/iap/store', () => ({
  useInAppPurchaseStore: () => ({
    offerings: null,
    setIsSubscribed: jest.fn(),
  }),
}));

jest.mock('@/utils/iap/useInAppPurchase', () => ({
  OFFERINGS_LOAD_TIMEOUT_MS: 10,
  subscribeToOfferingsResult: jest.fn(() => jest.fn()),
}));

jest.mock('@/utils/auth/store', () => ({
  useAuthStore: () => ({ auth: null }),
}));

jest.mock('@/components/StripeUpgradeWebView', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/components/CoralBackground', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/utils/useTheme', () => ({
  useTheme: () => ({
    isDark: true,
    colors: {
      bg: '#040B1C',
      card: 'rgba(8,20,45,0.68)',
      cardBorder: 'rgba(45,212,191,0.28)',
      text: '#FFFFFF',
      cardText: '#FFFFFF',
      cardTextMuted: 'rgba(255,255,255,0.5)',
      textSub: 'rgba(165,243,252,0.8)',
      textMuted: 'rgba(255,255,255,0.45)',
      teal: '#2DD4BF',
      overlay: 'rgba(4,11,28,0.52)',
      inputBg: 'rgba(8,20,45,0.65)',
      filterChip: 'rgba(255,255,255,0.06)',
      filterChipActive: 'rgba(45,212,191,0.18)',
      switchTrackOff: 'rgba(255,255,255,0.15)',
      headerBg: 'rgba(4,11,28,0.9)',
      shadow: '#000',
    },
  }),
}));

import PaywallScreen from '../../app/paywall';
import UpgradeSheet from '../../components/UpgradeSheet';

const TestRenderer = require('react-test-renderer');
const { act, create } = TestRenderer;
const mockRestorePurchases: jest.Mock = jest.requireMock('@/utils/iap').__mockRestorePurchases;
const mockGetAvailableSubscriptions: jest.Mock =
  jest.requireMock('@/utils/iap').__mockGetAvailableSubscriptions;
const mockPurchasePackage: jest.Mock = jest.requireMock('@/utils/iap').__mockPurchasePackage;
const router = jest.requireMock('expo-router').__router;
const mockRouterBack: jest.Mock = router.back;
const mockPurchases = jest.requireMock('react-native-purchases').default;
const mockReactNative = jest.requireMock('react-native');
const mockAlert: jest.Mock = jest.requireMock('react-native').Alert.alert;
let activeRenderer: any;

const annualPackage = {
  identifier: 'annual-plan',
  packageType: 'ANNUAL',
  product: {
    identifier: 'reel-smart-annual',
    price: 49.99,
    priceString: '$49.99',
  },
};

function findButtonContaining(renderer: any, label: string) {
  return renderer.root
    .findAllByType(TouchableOpacity)
    .find((button: any) =>
      button
        .findAllByType(Text)
        .some((text: any) => String(text.props.children).includes(label))
    );
}

function findRestoreButton(renderer: any) {
  return findButtonContaining(renderer, 'Restore Purchases');
}

async function renderWithUnavailablePlans(element: React.ReactElement) {
  jest.useFakeTimers();
  await act(async () => {
    activeRenderer = create(element);
  });
  await act(async () => {
    jest.advanceTimersByTime(10);
  });
  return activeRenderer;
}

async function renderWithAvailablePlans(element: React.ReactElement) {
  mockGetAvailableSubscriptions.mockReturnValue([annualPackage]);
  await act(async () => {
    activeRenderer = create(element);
    await Promise.resolve();
  });
  return activeRenderer;
}

afterEach(() => {
  if (activeRenderer) {
    act(() => activeRenderer.unmount());
    activeRenderer = null;
  }
  jest.useRealTimers();
  jest.clearAllMocks();
  router.canGoBack.mockReturnValue(true);
  mockAccount.isSubscribed = false;
  mockReactNative.Platform.OS = 'ios';
});

describe('restore purchases without available plans', () => {
  beforeEach(() => {
    mockGetAvailableSubscriptions.mockReturnValue([]);
    mockRestorePurchases.mockResolvedValue({ success: true });
  });

  it('restores access from the paywall after offerings fail to load', async () => {
    const renderer = await renderWithUnavailablePlans(<PaywallScreen />);
    const restoreButton = findRestoreButton(renderer);

    expect(
      renderer.root.findAllByType(Text).some((text: any) =>
        String(text.props.children).includes('Subscription plans are temporarily unavailable')
      )
    ).toBe(true);
    expect(restoreButton).toBeTruthy();
    expect(restoreButton.props.disabled).not.toBe(true);

    await act(async () => {
      await restoreButton.props.onPress();
    });

    expect(mockRestorePurchases).toHaveBeenCalledTimes(1);
    expect(mockRouterBack).toHaveBeenCalledTimes(1);
  });

  it('restores access from the upgrade sheet after offerings fail to load', async () => {
    const onClose = jest.fn();
    const onSuccess = jest.fn();
    const renderer = await renderWithUnavailablePlans(
      <UpgradeSheet visible onClose={onClose} onSuccess={onSuccess} />
    );
    const restoreButton = findRestoreButton(renderer);

    expect(
      renderer.root.findAllByType(Text).some((text: any) =>
        String(text.props.children).includes('Subscription plans are temporarily unavailable')
      )
    ).toBe(true);
    expect(restoreButton).toBeTruthy();
    expect(restoreButton.props.disabled).not.toBe(true);

    await act(async () => {
      await restoreButton.props.onPress();
    });

    expect(mockRestorePurchases).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows Restore Unavailable instead of Nothing to Restore on billing configuration errors', async () => {
    mockRestorePurchases.mockResolvedValue({ success: false, error: 'not_configured' });
    const renderer = await renderWithUnavailablePlans(<PaywallScreen />);
    const restoreButton = findRestoreButton(renderer);

    await act(async () => {
      await restoreButton.props.onPress();
    });

    expect(mockAlert).toHaveBeenCalledWith(
      'Restore Unavailable',
      expect.stringContaining('Could not connect')
    );
    expect(mockRouterBack).not.toHaveBeenCalled();
  });

  it('shows Nothing to Restore only when restore completes with no active purchase', async () => {
    mockRestorePurchases.mockResolvedValue({ success: false });
    const onClose = jest.fn();
    const onSuccess = jest.fn();
    const renderer = await renderWithUnavailablePlans(
      <UpgradeSheet visible onClose={onClose} onSuccess={onSuccess} />
    );
    const restoreButton = findRestoreButton(renderer);

    await act(async () => {
      await restoreButton.props.onPress();
    });

    expect(mockAlert).toHaveBeenCalledWith(
      'Nothing to Restore',
      'No previous purchase found for this account.'
    );
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('purchase completion handling', () => {
  beforeEach(() => {
    mockPurchasePackage.mockReset();
    mockGetAvailableSubscriptions.mockReturnValue([annualPackage]);
  });

  it('keeps the paywall open while RevenueCat confirms a pending purchase', async () => {
    mockPurchasePackage.mockResolvedValue({ success: false, pending: true });
    const renderer = await renderWithAvailablePlans(<PaywallScreen />);
    const purchaseButton = findButtonContaining(renderer, 'Start Annual Plan');

    expect(purchaseButton).toBeTruthy();
    expect(purchaseButton.props.disabled).not.toBe(true);

    await act(async () => {
      await purchaseButton.props.onPress();
    });

    expect(mockPurchasePackage).toHaveBeenCalledWith({ pkg: annualPackage });
    expect(mockAlert).toHaveBeenCalledWith(
      'Purchase Processing',
      expect.stringContaining('RevenueCat is still confirming access')
    );
    expect(mockRouterBack).not.toHaveBeenCalled();
  });

  it('keeps the upgrade sheet open while RevenueCat confirms a pending purchase', async () => {
    mockPurchasePackage.mockResolvedValue({ success: false, pending: true });
    const onClose = jest.fn();
    const onSuccess = jest.fn();
    const renderer = await renderWithAvailablePlans(
      <UpgradeSheet visible onClose={onClose} onSuccess={onSuccess} />
    );
    const purchaseButton = findButtonContaining(renderer, 'Go Pro Annually');

    expect(purchaseButton).toBeTruthy();

    await act(async () => {
      await purchaseButton.props.onPress();
    });

    expect(mockPurchasePackage).toHaveBeenCalledWith({ pkg: annualPackage });
    expect(mockAlert).toHaveBeenCalledWith(
      'Purchase Processing',
      expect.stringContaining('RevenueCat is still confirming access')
    );
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes the paywall after access is confirmed', async () => {
    mockPurchasePackage.mockResolvedValue({ success: true });
    const renderer = await renderWithAvailablePlans(<PaywallScreen />);
    const purchaseButton = findButtonContaining(renderer, 'Start Annual Plan');

    await act(async () => {
      await purchaseButton.props.onPress();
    });

    expect(mockRouterBack).toHaveBeenCalledTimes(1);
    expect(mockAlert).not.toHaveBeenCalled();
  });

  it('closes the upgrade sheet after access is confirmed', async () => {
    mockPurchasePackage.mockResolvedValue({ success: true });
    const onClose = jest.fn();
    const onSuccess = jest.fn();
    const renderer = await renderWithAvailablePlans(
      <UpgradeSheet visible onClose={onClose} onSuccess={onSuccess} />
    );
    const purchaseButton = findButtonContaining(renderer, 'Go Pro Annually');

    await act(async () => {
      await purchaseButton.props.onPress();
    });

    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mockAlert).not.toHaveBeenCalled();
  });
});

const monthlyPackage = {
  identifier: 'monthly-plan',
  packageType: 'MONTHLY',
  product: {
    identifier: 'reel-smart-monthly',
    price: 9.99,
    priceString: '$9.99',
    currencyCode: 'USD',
  },
};
const annual = (extra: object = {}) => ({
  ...annualPackage,
  product: { ...annualPackage.product, price: 79.99, priceString: '$79.99', currencyCode: 'USD', ...extra },
});
const trialOffer = { price: 0, periodUnit: 'DAY', periodNumberOfUnits: 7 };

const allText = (renderer: any) =>
  renderer.root
    .findAllByType(Text)
    .map((node: any) => [node.props.children].flat().join(''))
    .join('|');

async function renderWith(packages: any[], element: React.ReactElement = <PaywallScreen />) {
  mockGetAvailableSubscriptions.mockReturnValue(packages);
  await act(async () => {
    activeRenderer = create(element);
  });
  // Let the eligibility and impression promises settle.
  await act(async () => {});
  return activeRenderer;
}

const press = async (button: any) => {
  await act(async () => {
    await button.props.onPress();
  });
};

describe('plan prices', () => {
  it.each([
    ['paywall', <PaywallScreen key="p" />],
    ['upgrade sheet', <UpgradeSheet key="s" visible onClose={jest.fn()} />],
  ])('shows one savings badge and the billed amount first on the %s', async (_name, element) => {
    const renderer = await renderWith([annual(), monthlyPackage], element);
    const text = allText(renderer);

    expect(text).toContain('SAVE 33%');
    expect(text).not.toContain('MOST POPULAR');
    expect(text).not.toContain('BEST VALUE');
    expect(text).toContain('$6.67/mo equivalent');
    expect(text).toContain('$79.99 per year. Auto-renews. Cancel anytime.');
    expect(text).not.toContain('free trial');
    expect(findButtonContaining(renderer, '$79.99/year')).toBeTruthy();
    const size = (value: string) =>
      [renderer.root.findAllByType(Text).find((n: any) => [n.props.children].flat().join('') === value)
        .props.style].flat().reduce((found: number, s: any) => s?.fontSize ?? found, 0);
    expect(size('$79.99')).toBeGreaterThan(size('$6.67/mo equivalent'));
  });

  it('uses the store currency for the monthly equivalent', async () => {
    const renderer = await renderWith([
      annual({ price: 120, priceString: '120,00 €', currencyCode: 'EUR' }),
    ]);

    expect(allText(renderer)).toMatch(/€\s?10[.,]00\/mo equivalent/);
    expect(allText(renderer)).toContain('BEST VALUE');
  });

  it('highlights and charges the only plan on offer', async () => {
    mockPurchasePackage.mockResolvedValue({ success: false, cancelled: true });
    const renderer = await renderWith([monthlyPackage]);

    expect(allText(renderer)).not.toContain('Annual Plan —');
    await press(findButtonContaining(renderer, 'Start Monthly Plan'));
    expect(mockPurchasePackage).toHaveBeenCalledWith({ pkg: monthlyPackage });
  });

  it.each([
    ['paywall', <PaywallScreen key="p" />],
    ['upgrade sheet', <UpgradeSheet key="s" visible onClose={jest.fn()} />],
  ])('links the terms and privacy pages on the %s', async (_name, element) => {
    const renderer = await renderWith([annual()], element);

    await press(findButtonContaining(renderer, 'Terms of Use'));
    await press(findButtonContaining(renderer, 'Privacy Policy'));

    expect(jest.requireMock('@/utils/openWebPage').openWebPage.mock.calls).toEqual([
      ['https://reel-smart.com/terms'],
      ['https://reel-smart.com/privacy-policy'],
    ]);
  });
});

describe('free trial wording', () => {
  const id = annualPackage.product.identifier;

  it('appears when Apple says this user is eligible', async () => {
    mockPurchases.checkTrialOrIntroductoryPriceEligibility.mockResolvedValue({ [id]: { status: 2 } });
    const renderer = await renderWith([annual({ introPrice: trialOffer })]);

    expect(findButtonContaining(renderer, 'Start 7-day free trial')).toBeTruthy();
    expect(allText(renderer)).toContain('7-day free trial, then $79.99 per year.');
  });

  it.each([0, 1, 3])('stays hidden for eligibility status %s', async (status) => {
    mockPurchases.checkTrialOrIntroductoryPriceEligibility.mockResolvedValue({ [id]: { status } });
    const renderer = await renderWith([annual({ introPrice: trialOffer })]);

    expect(allText(renderer)).not.toContain('free trial');
  });

  it('stays hidden for a paid introductory price', async () => {
    const renderer = await renderWith([annual({ introPrice: { ...trialOffer, price: 1.99 } })]);

    expect(allText(renderer)).not.toContain('free trial');
    expect(mockPurchases.checkTrialOrIntroductoryPriceEligibility).not.toHaveBeenCalled();
  });

  it('follows the free phase Google Play offers this account', async () => {
    mockReactNative.Platform.OS = 'android';
    const freePhase = { billingPeriod: { unit: 'WEEK', value: 1 }, billingCycleCount: 1 };
    const renderer = await renderWith([annual({ defaultOption: { freePhase } })]);

    expect(allText(renderer)).toContain('1-week free trial, then $79.99 per year.');
  });
});

describe('leaving the paywall with no previous screen', () => {
  beforeEach(() => router.canGoBack.mockReturnValue(false));

  const expectHomeOnce = () => {
    expect(router.replace.mock.calls).toEqual([['/home']]);
    expect(router.back).not.toHaveBeenCalled();
  };

  it('closes to Home', async () => {
    const renderer = await renderWith([annual()]);
    await press(renderer.root.findByProps({ accessibilityLabel: 'Close' }));
    expectHomeOnce();
  });

  it.each([
    ['a purchase', 'Start Annual Plan', mockPurchasePackage],
    ['a restore', 'Restore Purchases', mockRestorePurchases],
  ])('goes Home after %s', async (_name, label, action) => {
    action.mockResolvedValue({ success: true });
    const renderer = await renderWith([annual()]);
    await press(findButtonContaining(renderer, label));
    expectHomeOnce();
  });

  it('sends an existing subscriber Home without recording an impression', async () => {
    mockAccount.isSubscribed = true;
    await renderWith([annual()]);
    expectHomeOnce();
    expect(mockPurchases.trackCustomPaywallImpression).not.toHaveBeenCalled();
  });

  it.each([
    ['paywall', <PaywallScreen key="p" />],
    ['upgrade sheet', <UpgradeSheet key="s" visible onClose={jest.fn()} />],
  ])('offers no card payment on the Android %s', async (_name, element) => {
    mockReactNative.Platform.OS = 'android';
    const loaded = await renderWith([annual()], element);
    expect(allText(loaded)).not.toMatch(/pay with card|Stripe/i);

    mockGetAvailableSubscriptions.mockReturnValue([]);
    const unavailable = await renderWithUnavailablePlans(element);
    expect(findButtonContaining(unavailable, 'Not now')).toBeTruthy();
    expect(allText(unavailable)).not.toMatch(/pay with card|Stripe/i);
  });

  it('offers Retry and Not now on iOS when plans cannot load, with no card payment', async () => {
    mockGetAvailableSubscriptions.mockReturnValue([]);
    const renderer = await renderWithUnavailablePlans(<PaywallScreen />);

    expect(findButtonContaining(renderer, 'Retry')).toBeTruthy();
    expect(allText(renderer)).not.toMatch(/card|Stripe/i);
    expect(mockPurchases.trackCustomPaywallImpression).not.toHaveBeenCalled();
    await press(findButtonContaining(renderer, 'Not now'));
    expectHomeOnce();
  });
});

describe('paywall impressions', () => {
  it('records one each time the sheet is shown with plans', async () => {
    const sheet = (visible: boolean) => <UpgradeSheet visible={visible} onClose={jest.fn()} />;
    const renderer = await renderWith([annual()], sheet(true));
    await act(async () => renderer.update(sheet(true)));
    expect(mockPurchases.trackCustomPaywallImpression).toHaveBeenCalledTimes(1);

    await act(async () => renderer.update(sheet(false)));
    await act(async () => renderer.update(sheet(true)));
    await act(async () => {});
    expect(mockPurchases.trackCustomPaywallImpression).toHaveBeenCalledTimes(2);
    expect(mockPurchases.trackCustomPaywallImpression).toHaveBeenLastCalledWith({
      paywallId: 'reelsmart_upgrade_sheet',
    });
  });
});
