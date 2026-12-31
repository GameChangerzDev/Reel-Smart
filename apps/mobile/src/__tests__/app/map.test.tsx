import React from 'react';

jest.mock('react-native', () => {
  const actual = jest.requireActual('react-native');
  return actual;
});

const mockSubscriptionState = { isSubscribed: true };
const mockAnimateToRegion = jest.fn();
jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View } = require('react-native');
  const MockMapView = React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({
      animateToRegion: mockAnimateToRegion,
    }));
    return React.createElement(View, { testID: 'mock-map-view', ...props }, props.children);
  });
  const MockMarker = (props: any) =>
    React.createElement(View, { testID: 'mock-marker', ...props }, props.children);
  return {
    __esModule: true,
    default: MockMapView,
    Marker: MockMarker,
    PROVIDER_GOOGLE: 'google',
  };
});

jest.mock('expo-image', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Image: (props: any) => React.createElement(View, props),
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('lucide-react-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  return new Proxy(
    {},
    {
      get: () => (props: any) => React.createElement(View, props),
    }
  );
});

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

const mockRequestForegroundPermissionsAsync = jest.fn();
const mockGetLastKnownPositionAsync = jest.fn();
const mockWatchPositionAsync = jest.fn();
jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: (...args: any[]) =>
    mockRequestForegroundPermissionsAsync(...args),
  getLastKnownPositionAsync: (...args: any[]) => mockGetLastKnownPositionAsync(...args),
  watchPositionAsync: (...args: any[]) => mockWatchPositionAsync(...args),
  Accuracy: { High: 5 },
}));

jest.mock('@/utils/iap', () => ({
  useInAppPurchase: () => ({ isSubscribed: mockSubscriptionState.isSubscribed }),
}));

jest.mock('@/components/LogoBadge', () => {
  const React = require('react');
  const { View } = require('react-native');
  return () => React.createElement(View, { testID: 'logo-badge' });
});

jest.mock('@/components/UpgradeSheet', () => () => null);

jest.mock('@/components/CoralBackground', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ children }: any) => React.createElement(View, { testID: 'coral-bg' }, children);
});

const mockAuthFetch = jest.fn();
jest.mock('@/utils/auth/getSession', () => ({
  authFetch: (...args: any[]) => mockAuthFetch(...args),
}));

jest.mock('@/utils/auth/useAuth', () => ({
  useAuth: () => ({ auth: { user: { id: 'user-1' } } }),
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
    },
  }),
}));

jest.mock('@/utils/useSettings', () => ({
  useSettings: () => ({
    getStringSetting: () => 'standard',
  }),
}));

import MapScreen from '../../app/(tabs)/map';

const TestRenderer = require('react-test-renderer');
const { act, create } = TestRenderer;

jest.setTimeout(30_000);

async function flushPromises() {
  for (let i = 0; i < 6; i += 1) {
    await Promise.resolve();
  }
}

describe('Fishing Map screen stability', () => {
  const originalFetchDescriptor = Object.getOwnPropertyDescriptor(global, 'fetch');

  beforeEach(() => {
    jest.clearAllMocks();
    mockSubscriptionState.isSubscribed = true;
    Object.defineProperty(global, 'fetch', {
      configurable: true,
      writable: true,
      value: jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          species: [
            {
              id: 'regional-1',
              name: 'Largemouth Bass',
              scientificName: 'Micropterus salmoides',
              waterType: 'Freshwater',
              emoji: '🐟',
              imageUrl: 'https://example.test/bass.jpg',
              averageSize: { length: '12–18 in', weight: '2–5 lbs' },
              preferredBait: ['Worm'],
              bestSeason: ['Spring'],
              conservationStatus: 'common',
              description: 'Freshwater species.',
              funFact: 'Test fixture.',
              habitat: 'Lakes',
              isTournamentSpecies: true,
              accentColor: '#34D399',
            },
          ],
          waterType: 'Freshwater',
        }),
      }),
    });
    mockAuthFetch.mockResolvedValue({
      ok: true,
      json: async () => [],
    });
    mockRequestForegroundPermissionsAsync.mockResolvedValue({
      status: 'granted',
      canAskAgain: true,
    });
  });

  afterAll(() => {
    if (originalFetchDescriptor) {
      Object.defineProperty(global, 'fetch', originalFetchDescriptor);
    }
  });

  it('starts location watching and fetches catches once without looping when location updates', async () => {
    let watchCallback: ((loc: any) => void) | null = null;
    const mockRemove = jest.fn();
    mockGetLastKnownPositionAsync.mockResolvedValue({
      coords: { latitude: 30.2672, longitude: -97.7431 },
    });
    mockWatchPositionAsync.mockImplementation(async (_opts: any, cb: (loc: any) => void) => {
      watchCallback = cb;
      return { remove: mockRemove };
    });

    let renderer: any;
    await act(async () => {
      renderer = create(<MapScreen />);
      await flushPromises();
    });

    expect(mockRequestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockWatchPositionAsync).toHaveBeenCalledTimes(1);
    expect(mockAuthFetch).toHaveBeenCalledTimes(1);
    expect(mockAnimateToRegion).toHaveBeenCalledTimes(1);
    expect(mockRemove).not.toHaveBeenCalled();

    // Deliver subsequent GPS fixes — should not restart watching, refetch catches, or re-animate.
    await act(async () => {
      watchCallback?.({ coords: { latitude: 30.2672, longitude: -97.7431 } });
      watchCallback?.({ coords: { latitude: 30.269, longitude: -97.745 } });
      await flushPromises();
    });

    expect(mockRequestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockWatchPositionAsync).toHaveBeenCalledTimes(1);
    expect(mockAuthFetch).toHaveBeenCalledTimes(1);
    expect(mockAnimateToRegion).toHaveBeenCalledTimes(1);
    expect(mockRemove).not.toHaveBeenCalled();

    act(() => renderer.unmount());
    expect(mockRemove).toHaveBeenCalledTimes(1);
  });

  it('shows bundled species without requesting regional results for free users', async () => {
    mockSubscriptionState.isSubscribed = false;
    mockGetLastKnownPositionAsync.mockResolvedValue({
      coords: { latitude: 40, longitude: -100 },
    });
    mockWatchPositionAsync.mockResolvedValue({ remove: jest.fn() });

    let renderer: any;
    await act(async () => {
      renderer = create(<MapScreen />);
      await flushPromises();
    });

    expect(global.fetch).not.toHaveBeenCalled();
    const visibleText = renderer.root
      .findAll((node: any) => node.type === 'Text')
      .map((node: any) => String(node.props.children))
      .join(' ');
    expect(visibleText).toContain('Common Freshwater Species Guide');
    expect(visibleText).toContain('regional matches are a Pro feature');

    act(() => renderer.unmount());
  });

  it('fetches nearby species and animates once on first GPS fix when no last-known position exists', async () => {
    let watchCallback: ((loc: any) => void) | null = null;
    const mockRemove = jest.fn();
    mockGetLastKnownPositionAsync.mockResolvedValue(null);
    mockWatchPositionAsync.mockImplementation(async (_opts: any, cb: (loc: any) => void) => {
      watchCallback = cb;
      return { remove: mockRemove };
    });

    let renderer: any;
    await act(async () => {
      renderer = create(<MapScreen />);
      await flushPromises();
    });

    expect(mockAnimateToRegion).toHaveBeenCalledTimes(0);
    expect(global.fetch).not.toHaveBeenCalled();

    await act(async () => {
      watchCallback?.({ coords: { latitude: 27.9506, longitude: -82.4572 } });
      await flushPromises();
    });

    expect(mockAnimateToRegion).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(mockWatchPositionAsync).toHaveBeenCalledTimes(1);

    act(() => renderer.unmount());
    expect(mockRemove).toHaveBeenCalledTimes(1);
  });
});
