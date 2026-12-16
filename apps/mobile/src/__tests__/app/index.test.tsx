import React from 'react';
import { View } from 'react-native';

jest.mock('react-native', () => jest.requireActual('react-native'));

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
  },
}));

jest.mock('expo-router', () => {
  const mockReplace = jest.fn();
  return {
    useRouter: () => ({ replace: mockReplace }),
    __mockReplace: mockReplace,
  };
});

import Index, { ONBOARDING_KEY, ONBOARDING_READ_TIMEOUT_MS } from '../../app/index';

const mockGetItem: jest.Mock =
  jest.requireMock('@react-native-async-storage/async-storage').default.getItem;
const mockReplace: jest.Mock = jest.requireMock('expo-router').__mockReplace;
const TestRenderer = require('react-test-renderer');
const { act, create } = TestRenderer;

describe('root startup route', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('opens Onboarding when the onboarding flag is not set', async () => {
    mockGetItem.mockResolvedValue(null);
    let renderer: any;

    await act(async () => {
      renderer = create(<Index />);
      await Promise.resolve();
    });

    expect(mockGetItem).toHaveBeenCalledWith(ONBOARDING_KEY);
    expect(mockReplace).toHaveBeenCalledWith('/onboarding');

    act(() => renderer.unmount());
  });

  it('opens Home when the onboarding flag is already set', async () => {
    mockGetItem.mockResolvedValue('true');
    let renderer: any;

    await act(async () => {
      renderer = create(<Index />);
      await Promise.resolve();
    });

    expect(mockGetItem).toHaveBeenCalledWith(ONBOARDING_KEY);
    expect(mockReplace).toHaveBeenCalledWith('/home');

    act(() => renderer.unmount());
  });

  it('opens Home when reading the onboarding flag fails', async () => {
    mockGetItem.mockRejectedValue(new Error('AsyncStorage unavailable'));
    let renderer: any;

    await act(async () => {
      renderer = create(<Index />);
      await Promise.resolve();
    });

    expect(mockGetItem).toHaveBeenCalledWith(ONBOARDING_KEY);
    expect(mockReplace).toHaveBeenCalledWith('/home');
    expect(renderer.root.findByType(View)).toBeTruthy();

    act(() => renderer.unmount());
  });

  it('opens Home when reading the onboarding flag hangs past the timeout', async () => {
    jest.useFakeTimers();
    mockGetItem.mockReturnValue(new Promise(() => {}));
    let renderer: any;

    await act(async () => {
      renderer = create(<Index />);
    });

    expect(mockReplace).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(ONBOARDING_READ_TIMEOUT_MS);
      await Promise.resolve();
    });

    expect(mockReplace).toHaveBeenCalledWith('/home');

    act(() => renderer.unmount());
  });
});
