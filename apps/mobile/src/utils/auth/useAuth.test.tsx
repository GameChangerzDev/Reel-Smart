import React from 'react';

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
  getItemAsync: jest.fn().mockResolvedValue(null),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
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

describe('useAuth modal actions', () => {
  afterEach(() => {
    act(() => useAuthModal.getState().close());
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
});
