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

import Index, { ONBOARDING_KEY } from '../../app/index';

const mockGetItem: jest.Mock =
  jest.requireMock('@react-native-async-storage/async-storage').default.getItem;
const mockReplace: jest.Mock = jest.requireMock('expo-router').__mockReplace;
const TestRenderer = require('react-test-renderer');
const { act, create } = TestRenderer;

describe('root startup route', () => {
  beforeEach(() => {
    jest.clearAllMocks();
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
});
