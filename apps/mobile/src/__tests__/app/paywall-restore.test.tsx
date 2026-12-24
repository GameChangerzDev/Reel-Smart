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
  };
});

jest.mock('expo-router', () => {
  const mockBack = jest.fn();
  return {
    useRouter: () => ({ back: mockBack }),
    useLocalSearchParams: () => ({}),
    __mockBack: mockBack,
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
      isSubscribed: false,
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
const mockRouterBack: jest.Mock = jest.requireMock('expo-router').__mockBack;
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
