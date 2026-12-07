/**
 * App code — preserve the public API and behavior described below.
 *
 * Shipped v2 <AuthModal /> — the modal that wraps the AuthWebView. It's
 * already mounted in app/_layout.tsx; DO NOT mount it again. The env-var
 * preflight (returns a "not configured" modal when EXPO_PUBLIC_APP_URL
 * is missing) is intentional — removing it turns
 * env-var misconfig into a silent "nothing happens" bug. The named export of
 * useAuthModal at the top is also load-bearing (user code imports it from
 * this file, not just from ./store).
 */
'use client';

import React from 'react';
import { Modal, Text, TouchableOpacity, View } from 'react-native';
import { AuthWebView } from './AuthWebView';
import { useAuthModal, useAuthStore } from './store';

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
  const { auth } = useAuthStore();
  const { isOpen, mode, close } = useAuthModal();

  const proxyURL = process.env.EXPO_PUBLIC_APP_URL;
  const baseURL = process.env.EXPO_PUBLIC_APP_URL;
  if (!proxyURL || !baseURL) {
    const missing = [!proxyURL && 'EXPO_PUBLIC_APP_URL']
      .filter(Boolean)
      .join(', ');
    console.error(`AuthModal: missing required env var(s): ${missing}. Auth cannot open.`);
    return (
      <Modal visible={isOpen && !auth} animationType="slide" presentationStyle="pageSheet">
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#fff',
            padding: 24,
          }}
        >
          <Text style={{ marginBottom: 8, fontSize: 18, fontWeight: '600' }}>
            Auth is not configured
          </Text>
          <Text style={{ textAlign: 'center', fontSize: 14, color: '#4B5563' }}>
            Missing environment variable{missing.includes(',') ? 's' : ''}: {missing}.
          </Text>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={isOpen && !auth} animationType="slide" presentationStyle="pageSheet">
      <View
        style={{
          flex: 1,
          width: '100%',
          backgroundColor: '#04080d',
        }}
      >
        {/* ✕ Dismiss button — lets user escape if sign-up/in fails */}
        <TouchableOpacity
          onPress={close}
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            zIndex: 100,
            backgroundColor: 'rgba(255,255,255,0.15)',
            borderRadius: 999,
            width: 36,
            height: 36,
            alignItems: 'center',
            justifyContent: 'center',
          }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={{ color: '#fff', fontSize: 20, fontWeight: '700', lineHeight: 22 }}>×</Text>
        </TouchableOpacity>

        <AuthWebView mode={mode} proxyURL={proxyURL} baseURL={baseURL} />
      </View>
    </Modal>
  );
};

export default useAuthModal;
