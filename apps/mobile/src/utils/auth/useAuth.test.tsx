import React from 'react';
import { Platform } from 'react-native';

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
  getItemAsync: jest.fn().mockResolvedValue(null),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    canGoBack: jest.fn(() => true),
    push: jest.fn(),
    replace: jest.fn(),
  },
}));
jest.mock('@/components/MagicCodeModal', () => {
  return {
    __esModule: true,
    default: () => 'Sign-in content',
  };
});

import { useAuth } from './useAuth';
import { AuthModal } from './useAuthModal';
import { useAuthModal } from './store';

const TestRenderer = require('react-test-renderer');
const { act, create } = TestRenderer;
const mockRouter = jest.requireMock('expo-router').router;
const originalPlatformOS = Platform.OS;

describe('useAuth modal actions', () => {
  afterEach(() => {
    act(() => useAuthModal.getState().close());
    jest.clearAllMocks();
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalPlatformOS });
  });

  it('opens sign-in without subscribing auth consumers to modal state', () => {
    let renderCount = 0;
    let signIn: (() => void) | undefined;

    function Consumer() {
      renderCount += 1;
      signIn = useAuth().signIn;
      return null;
    }

    let renderer: any;
    act(() => {
      renderer = create(<Consumer />);
    });

    const initialRenderCount = renderCount;
    act(() => signIn?.());

    expect(useAuthModal.getState().isOpen).toBe(true);
    expect(useAuthModal.getState().mode).toBe('signin');
    expect(renderCount).toBe(initialRenderCount);
    act(() => renderer!.unmount());
  });

  it('renders the auth entry point after a screen requests sign-in', () => {
    let signIn: (() => void) | undefined;

    function ScreenButton() {
      signIn = useAuth().signIn;
      return null;
    }

    let renderer: any;
    act(() => {
      renderer = create(
        <>
          <ScreenButton />
          <AuthModal />
        </>
      );
    });

    expect(renderer.toJSON()).toBeNull();
    act(() => signIn?.());
    expect(renderer.toJSON()).toBe('Sign-in content');
    act(() => renderer!.unmount());
  });

  it('routes Android sign-in requests to the dedicated screen', () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    let renderer: any;

    act(() => {
      renderer = create(<AuthModal />);
      useAuthModal.getState().open({ mode: 'signin' });
    });

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/signin',
      params: { mode: 'signin' },
    });
    expect(useAuthModal.getState().isOpen).toBe(false);
    act(() => renderer!.unmount());
  });
});
