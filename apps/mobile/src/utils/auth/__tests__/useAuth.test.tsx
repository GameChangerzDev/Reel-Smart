import React from 'react';
import { useAuth } from '../useAuth';
import { useAuthModal, useAuthStore } from '../store';

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'after-first-unlock',
  getItemAsync: jest.fn().mockResolvedValue(null),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../iap', () => ({
  resetRevenueCatCustomer: jest.fn().mockResolvedValue(undefined),
}));

const { act, create } = require('react-test-renderer');
const mockResetRevenueCatCustomer = jest.requireMock('../../iap')
  .resetRevenueCatCustomer as jest.Mock;

let authActions: ReturnType<typeof useAuth>;

function AuthHookProbe() {
  authActions = useAuth();
  return null;
}

describe('useAuth sign-out', () => {
  let renderer: any;

  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      isReady: true,
      auth: {
        jwt: 'test-jwt',
        user: {
          id: 'angler-a',
          email: 'angler@example.com',
          name: 'Angler',
          image: '',
        },
      },
    });
    useAuthModal.setState({ isOpen: true, mode: 'signin' });
  });

  afterEach(() => {
    if (renderer) {
      act(() => renderer.unmount());
      renderer = null;
    }
    useAuthStore.setState({ isReady: false, auth: null });
    useAuthModal.setState({ isOpen: false, mode: 'signup' });
  });

  test('resets RevenueCat and clears the signed-in session', async () => {
    await act(async () => {
      renderer = create(<AuthHookProbe />);
    });

    act(() => {
      authActions.signOut();
    });

    expect(mockResetRevenueCatCustomer).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().auth).toBeNull();
    expect(useAuthModal.getState().isOpen).toBe(false);
  });
});
