/**
 * App code — preserve the public API and behavior described below.
 *
 * Shared <AuthModal /> entry point for Better Auth email-code sign-in.
 * It is mounted in app/_layout.tsx; DO NOT mount it again. The named export
 * of useAuthModal is load-bearing because app code imports it from this file.
 */
'use client';

import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import MagicCodeModal from '@/components/MagicCodeModal';
import { useAuthModal } from './store';

export { useAuthModal } from './store';

/**
 * This component renders a modal for authentication purposes.
 * To show it programmatically, you should either use the `useRequireAuth` hook or the `useAuthModal` hook.
 *
 * @example
 * ```js
 * import { useAuthModal } from '@/utils/useAuthModal';
 * function MyComponent() {
 * const { open } = useAuthModal();
 * return <Button title="Login" onPress={() => open({ mode: 'signin' })} />;
 * }
 * ```
 *
 * @example
 * ```js
 * import { useRequireAuth } from '@/utils/auth';
 * function MyComponent() {
 *   // automatically opens the auth modal if the user is not authenticated
 *   useRequireAuth();
 *   return <Text>Protected Content</Text>;
 * }
 *
 */
export const AuthModal = () => {
  const { isOpen, mode, close } = useAuthModal();

  useEffect(() => {
    if (Platform.OS !== 'android' || !isOpen) return;
    close();
    router.push({ pathname: '/signin', params: { mode } } as any);
  }, [close, isOpen, mode]);

  if (Platform.OS === 'android') return null;
  return isOpen ? <MagicCodeModal /> : null;
};

export default useAuthModal;
