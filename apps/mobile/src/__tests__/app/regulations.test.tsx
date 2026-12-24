import React from 'react';
import { Text, TouchableOpacity } from 'react-native';

jest.mock('react-native', () => jest.requireActual('react-native'));
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(() => Promise.resolve()),
  removeItem: jest.fn(() => Promise.resolve()),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('lucide-react-native', () => new Proxy({}, { get: () => () => null }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('expo-location', () => ({ reverseGeocodeAsync: jest.fn() }));
jest.mock('@/utils/useLocation', () => ({ getLocation: jest.fn() }));
jest.mock('@/utils/iap', () => ({ useInAppPurchase: () => ({ isSubscribed: true }) }));
jest.mock('@/utils/useTheme', () => ({ useTheme: () => ({ isDark: false, colors: {} }) }));
jest.mock('@/components/BottomNavBar', () => () => null);
jest.mock('@/components/CoralBackground', () => () => null);
jest.mock('@/components/RisingBubbles', () => () => null);
jest.mock('@/components/LogoBadge', () => () => null);

import RegulationsScreen from '../../app/regulations';

const { act, create } = require('react-test-renderer');
const getLocation: jest.Mock = jest.requireMock('@/utils/useLocation').getLocation;
const geocode: jest.Mock = jest.requireMock('expo-location').reverseGeocodeAsync;

const storage = jest.requireMock('@react-native-async-storage/async-storage');
const found = { location: { coords: { latitude: 30, longitude: -97 } }, permDenied: false };
const pending: Record<string, () => void> = {};
let renderer: any;

const texts = () =>
  renderer.root
    .findAllByType(Text)
    .map((node: any) => [node.props.children].flat().join(''))
    .join('|');

const respond = async (state: string) => {
  await act(async () => pending[state]());
};

async function pickState(code: string) {
  const press = async (label: string) => {
    const button = renderer.root
      .findAllByType(TouchableOpacity)
      .find((b: any) => b.findAllByType(Text).some((t: any) => t.props.children === label));
    const fallback = renderer.root.findAllByType(TouchableOpacity).find((b: any) =>
      b.findAllByType(Text).some((t: any) => String(t.props.children).includes(label))
    );
    await act(async () => (button ?? fallback).props.onPress());
  };
  await press('Select State');
  await press(code);
}

beforeEach(() => {
  jest.clearAllMocks();
  storage.getItem.mockResolvedValue(null);
  global.fetch = jest.fn((url: string) => {
    const state = new URL(url, 'https://example.test').searchParams.get('state')!;
    return new Promise((resolve) => {
      pending[state] = () =>
        resolve({
          ok: true,
          json: async () => ({ state: `Results for ${state}`, freshwater: [], saltwater: [] }),
        });
    });
  }) as any;
});

afterEach(() => act(() => renderer.unmount()));

const render = async () => {
  await act(async () => {
    renderer = create(<RegulationsScreen />);
  });
};

it('loads only the detected state, never a Florida default', async () => {
  getLocation.mockResolvedValue(found);
  geocode.mockResolvedValue([{ isoCountryCode: 'US', region: 'Texas' }]);
  await render();
  await respond('TX');

  expect(global.fetch).toHaveBeenCalledTimes(1);
  expect(texts()).toContain('Results for TX');
});

it('asks for a state and loads nothing when detection fails', async () => {
  getLocation.mockResolvedValue({ location: null, permDenied: true });
  await render();

  expect(global.fetch).not.toHaveBeenCalled();
  expect(texts()).toContain('Select your state above');
});

it('keeps a manual choice and ignores a late older response', async () => {
  let finishLocation!: (value: unknown) => void;
  getLocation.mockReturnValue(new Promise((resolve) => (finishLocation = resolve)));
  geocode.mockResolvedValue([{ isoCountryCode: 'US', region: 'Texas' }]);
  await render();

  await pickState('GA');
  await act(async () => finishLocation(found));
  expect(global.fetch).toHaveBeenCalledTimes(1);
  await respond('GA');
  expect(texts()).toContain('Results for GA');
});

it('does not let a slower earlier state overwrite the newer one', async () => {
  getLocation.mockResolvedValue(found);
  geocode.mockResolvedValue([{ isoCountryCode: 'US', region: 'Texas' }]);
  await render();
  // Switch state while the detected state's request is still in flight.
  const open = renderer.root.findAllByType(TouchableOpacity).find((b: any) =>
    b.findAllByType(Text).some((t: any) => String(t.props.children).includes('TX — Texas'))
  );
  await act(async () => open.props.onPress());
  const georgia = renderer.root
    .findAllByType(TouchableOpacity)
    .find((b: any) => b.findAllByType(Text).some((t: any) => t.props.children === 'GA'));
  await act(async () => georgia.props.onPress());

  await respond('GA');
  await respond('TX');
  expect(texts()).toContain('Results for GA');
  expect(texts()).not.toContain('Results for TX');
});

it.each([
  ['CA', 'Alberta', 'Canada'],
  ['GE', 'Georgia', 'Georgia'],
  ['US', 'District of Columbia', 'United States'],
])('shows no state rules for %s / %s', async (isoCountryCode, region, country) => {
  getLocation.mockResolvedValue(found);
  geocode.mockResolvedValue([{ isoCountryCode, region, country }]);
  await render();

  expect(global.fetch).not.toHaveBeenCalled();
  expect(texts()).toContain('currently available for U.S. states');
});

it('keeps the destination chosen earlier instead of the detected state', async () => {
  storage.getItem.mockResolvedValue('OUTSIDE_US');
  getLocation.mockResolvedValue(found);
  geocode.mockResolvedValue([{ isoCountryCode: 'US', region: 'Texas' }]);
  await render();

  expect(global.fetch).not.toHaveBeenCalled();
  expect(texts()).toContain('currently available for U.S. states');
});

it('saves a manual choice', async () => {
  getLocation.mockResolvedValue({ location: null, permDenied: true });
  await render();
  await pickState('GA');

  expect(storage.setItem).toHaveBeenCalledWith('regulations.destination', 'GA');
});

it.each(['Use my location', 'Auto-detected'])(
  'returns to the detected state when "%s" is tapped',
  async (label) => {
    storage.getItem.mockResolvedValue('AL');
    getLocation.mockResolvedValue(found);
    geocode.mockResolvedValue([{ isoCountryCode: 'US', region: 'South Carolina' }]);
    await render();
    await respond('AL');
    expect(texts()).toContain('Results for AL');

    // The picker stays closed: the control has to be visible on the screen itself.
    const reset = renderer.root
      .findAllByType(TouchableOpacity)
      .find((b: any) =>
        b.findAllByType(Text).some((t: any) => [t.props.children].flat().join('').includes(label))
      );
    await act(async () => reset.props.onPress());
    await respond('SC');

    expect(texts()).toContain('Results for SC');
    expect(texts()).not.toContain('Use my location');
    expect(storage.removeItem).toHaveBeenCalledWith('regulations.destination');
  }
);

it('keeps a saved state and offers no reset while location is unavailable', async () => {
  storage.getItem.mockResolvedValue('AL');
  getLocation.mockResolvedValue({ location: null, permDenied: true });
  await render();
  await respond('AL');

  expect(texts()).toContain('Results for AL');
  expect(texts()).not.toContain('Use my location');
  expect(storage.removeItem).not.toHaveBeenCalled();
});
