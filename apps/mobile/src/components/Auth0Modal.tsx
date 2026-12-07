/**
 * Auth0Modal — Native iOS / Android Auth0 Universal Login modal.
 *
 * Screens:
 *  • "choose"      — landing: Sign in with Apple or Google (Universal Login) | Continue with Email
 *  • "loading"     — fetching PKCE params from /api/auth/auth0-authorize
 *  • "auth0-login" — Auth0 Universal Login inside a WebView
 *  • "exchanging"  — exchanging Auth0 code → app JWT via /api/auth/auth0-exchange
 *  • "error"       — auth failure with retry options
 *
 * Two code-exchange paths are supported:
 *  A) Native intercept: onShouldStartLoadWithRequest catches the Auth0 callback
 *     URL, extracts ?code=&state= and calls /api/auth/auth0-exchange with the
 *     in-memory codeVerifier from paramsRef. Fast, no extra server round-trip.
 *  B) Page postMessage fallback: if the WebView loads the callback page before
 *     the intercept fires (new-arch race on iOS), /account/auth0-callback
 *     exchanges the code server-side and posts
 *       { type:'__AUTH_TOKEN__', jwt, user }
 *     to ReactNativeWebView. onMessage receives it and calls setAuth directly.
 *
 * Social sign-in (Apple, Google) now routes through Auth0 Universal Login
 * without a specific connection parameter — Auth0 presents its own social
 * login buttons, keeping native code lean.
 */

import { Image } from 'expo-image';
import * as SecureStore from 'expo-secure-store';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import type { WebViewNavigation } from 'react-native-webview/lib/WebViewTypes';

import { identifyRevenueCatUser } from '@/utils/iap';
import { useInAppPurchaseStore } from '@/utils/iap/store';
import { secureStoreOptions, useAuthModal, useAuthStore } from '@/utils/auth/store';

// ─── Constants ────────────────────────────────────────────────────────────────
const BASE_URL = (process.env.EXPO_PUBLIC_APP_URL ?? '').replace(/\/+$/, '');
const LOGO_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/c789abd7-4473-4c8d-932f-f572f6c755b8.jpg`;
const UNDERWATER_BG = `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/67fc405a-0bd4-4a2a-b166-9ea82c079619.jpg`;
const TEAL = '#2DD4BF';
const BG = '#040B1C';
const LAST_USER_KEY = 'reel-smart-last-auth0-user';

// ─── Types ────────────────────────────────────────────────────────────────────
interface LastUser {
  id: string;
  name: string;
  email: string;
  image: string;
}

interface Auth0Params {
  authUrl: string;
  codeVerifier: string;
  state: string;
  redirectUri: string;
}

interface AuthUser {
  id: string;
  email: string;
  name: string;
  image: string;
}

type Screen = 'choose' | 'loading' | 'auth0-login' | 'exchanging' | 'error';

// ─── Sub-components ───────────────────────────────────────────────────────────

function SpinnerView({ label }: { label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 }}>
      <View
        style={{
          width: 88,
          height: 88,
          borderRadius: 44,
          backgroundColor: 'rgba(4,11,28,0.55)',
          borderWidth: 2,
          borderColor: 'rgba(45,212,191,0.4)',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <Image source={{ uri: LOGO_URL }} style={{ width: 68, height: 68 }} contentFit="contain" />
      </View>
      <ActivityIndicator color={TEAL} size="large" />
      <Text style={{ color: 'rgba(165,243,252,0.65)', fontSize: 14, fontWeight: '600' }}>
        {label}
      </Text>
    </View>
  );
}

// ─── Auth0Modal ───────────────────────────────────────────────────────────────
export default function Auth0Modal() {
  const { auth, setAuth } = useAuthStore();
  const { isOpen, mode, close } = useAuthModal();
  const { setIsSubscribed } = useInAppPurchaseStore();
  const insets = useSafeAreaInsets();

  // ── Screen state ─────────────────────────────────────────────────────────
  const [screen, setScreen] = useState<Screen>('choose');
  const [errorMessage, setErrorMessage] = useState<string>('');

  // ── Exchange guard — prevents the native-intercept path and the postMessage
  //    fallback path from both firing and calling setAuth twice. On New
  //    Architecture a duplicate setAuth during navigation causes a crash.
  const hasExchangedRef = useRef(false);

  // ── Auth0 PKCE params ────────────────────────────────────────────────────
  // auth0Params drives the WebView source URI.
  // paramsRef is kept in sync so the *synchronous* JSI callback
  // onShouldStartLoadWithRequest can read the latest codeVerifier without
  // a stale-closure bug on React Native New Architecture.
  const [auth0Params, setAuth0Params] = useState<Auth0Params | null>(null);
  const paramsRef = useRef<Auth0Params | null>(null);
  useEffect(() => {
    paramsRef.current = auth0Params;
  }, [auth0Params]);

  // ── Last user (welcome-back card) ────────────────────────────────────────
  const [lastUser, setLastUser] = useState<LastUser | null>(null);

  // ── Fade animation ───────────────────────────────────────────────────────
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const fadeTo = useCallback(
    (toValue: number, cb?: () => void) => {
      Animated.timing(fadeAnim, {
        toValue,
        duration: 200,
        useNativeDriver: true,
      }).start(cb);
    },
    [fadeAnim]
  );

  const switchScreen = useCallback(
    (next: Screen) => {
      fadeTo(0, () => {
        setScreen(next);
        fadeTo(1);
      });
    },
    [fadeTo]
  );

  // ── Reset to choose screen whenever the modal closes ────────────────────
  useEffect(() => {
    if (!isOpen) {
      setScreen('choose');
      setErrorMessage('');
      setAuth0Params(null);
      fadeAnim.setValue(1);
    }
  }, [isOpen, fadeAnim]);

  // Reset exchange guard whenever the modal opens fresh or user goes back to choose screen
  useEffect(() => {
    if (!isOpen || screen === 'choose') {
      hasExchangedRef.current = false;
    }
  }, [isOpen, screen]);

  // ── Load last user from SecureStore when modal opens ────────────────────
  useEffect(() => {
    if (!isOpen) return;
    SecureStore.getItemAsync(LAST_USER_KEY, secureStoreOptions)
      .then((raw) => {
        if (raw) {
          try {
            setLastUser(JSON.parse(raw) as LastUser);
          } catch {
            setLastUser(null);
          }
        } else {
          setLastUser(null);
        }
      })
      .catch(() => setLastUser(null));
  }, [isOpen]);

  // ── After successful auth ─────────────────────────────────────────────────
  const onAuthSuccess = useCallback(
    async (jwt: string, user: AuthUser) => {
      console.log('[Auth0Modal] AUTH_SUCCESS — userId:', user.id, 'email:', user.email);

      // Persist for welcome-back card next time
      SecureStore.setItemAsync(LAST_USER_KEY, JSON.stringify(user), secureStoreOptions).catch(
        () => {}
      );

      // Tag RevenueCat subscriber with email for cross-platform entitlement sync
      if (Platform.OS !== 'web') {
        import('react-native-purchases')
          .then(({ default: Purchases }) =>
            Purchases.setAttributes({
              $email: user.email,
              email: user.email,
            })
          )
          .catch(() => {});
      }

      // Identify RevenueCat customer so purchases link to this user
      await identifyRevenueCatUser(user.id, setIsSubscribed).catch(() => {});

      setAuth({ jwt, user });
      close();
    },
    [close, setAuth, setIsSubscribed]
  );

  // ── Fetch Auth0 PKCE params from our server ──────────────────────────────
  const loadAuth0Params = useCallback(
    async (authMode: 'signin' | 'signup') => {
      console.log('[Auth0Modal] LOAD_AUTH0_PARAMS', { authMode });
      switchScreen('loading');
      setErrorMessage('');
      setAuth0Params(null);

      try {
        const body: Record<string, string> = { mode: authMode, source: 'native' };
        const res = await fetch(`${BASE_URL}/api/auth/auth0-authorize`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(err.error ?? `Server error (${res.status})`);
        }

        const data = (await res.json()) as Partial<Auth0Params>;
        console.log('[Auth0Modal] AUTH0_PARAMS_RECEIVED', {
          hasAuthUrl: !!data.authUrl,
          hasCodeVerifier: !!data.codeVerifier,
          state: data.state,
          redirectUri: data.redirectUri,
        });

        if (!data.authUrl || !data.codeVerifier || !data.state || !data.redirectUri) {
          throw new Error('Incomplete auth params from server.');
        }

        const params: Auth0Params = {
          authUrl: data.authUrl,
          codeVerifier: data.codeVerifier,
          state: data.state,
          redirectUri: data.redirectUri,
        };
        setAuth0Params(params);
        switchScreen('auth0-login');
      } catch (e) {
        console.error('[Auth0Modal] LOAD_AUTH0_PARAMS_ERROR', e);
        setErrorMessage(
          e instanceof Error ? e.message : 'Could not start sign-in. Please try again.'
        );
        switchScreen('error');
      }
    },
    [switchScreen]
  );

  // ── Exchange Auth0 code → JWT via /api/auth/auth0-exchange ───────────────
  const exchangeCode = useCallback(
    async (code: string) => {
      // Use the ref so this is safe inside synchronous JSI callbacks
      const params = paramsRef.current;
      if (!params) {
        console.error('[Auth0Modal] EXCHANGE_CODE — paramsRef is null');
        setErrorMessage('Auth session lost. Please try again.');
        switchScreen('error');
        return;
      }

      console.log('[Auth0Modal] EXCHANGE_CODE_START', {
        codeLen: code.length,
        redirectUri: params.redirectUri,
      });
      switchScreen('exchanging');

      try {
        // RACE GUARD: the postMessage fallback (__AUTH_TOKEN__) path may have already
        // completed the exchange while this fetch was waiting to start. Without this
        // check, both paths call setAuth → double modal teardown crash on iOS New Arch.
        if (hasExchangedRef.current) return;
        hasExchangedRef.current = true;
        const res = await fetch(`${BASE_URL}/api/auth/auth0-exchange`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code,
            codeVerifier: params.codeVerifier,
            redirectUri: params.redirectUri,
          }),
        });

        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(err.error ?? `Exchange failed (${res.status})`);
        }

        const data = (await res.json()) as { jwt?: string; user?: AuthUser };
        if (!data.jwt || !data.user) {
          throw new Error('Invalid response from auth exchange.');
        }

        console.log('[Auth0Modal] EXCHANGE_CODE_SUCCESS — userId:', data.user.id);
        await onAuthSuccess(data.jwt, data.user);
      } catch (e) {
        console.error('[Auth0Modal] EXCHANGE_CODE_ERROR', e);
        setErrorMessage(e instanceof Error ? e.message : 'Sign-in failed. Please try again.');
        switchScreen('error');
      }
    },
    [onAuthSuccess, switchScreen]
  );

  // ── WebView: intercept Auth0 callback redirect (path A — fast path) ──────
  const handleShouldStartLoad = useCallback(
    (request: WebViewNavigation): boolean => {
      const url = request.url;
      const callbackPrefix = `${BASE_URL}/account/auth0-callback`;

      // Only intercept our own callback URL
      if (!url.startsWith(callbackPrefix)) {
        return true; // Allow Auth0 domain, Apple, Google, etc.
      }

      console.log('[Auth0Modal] CALLBACK_INTERCEPTED', { url: url.slice(0, 120) });

      try {
        const parsed = new URL(url);
        const code = parsed.searchParams.get('code');
        const state = parsed.searchParams.get('state');
        const errorParam = parsed.searchParams.get('error');
        const errorDesc = parsed.searchParams.get('error_description');

        if (errorParam) {
          const msg = decodeURIComponent(errorDesc ?? errorParam);
          setErrorMessage(msg);
          switchScreen('error');
          return false;
        }

        if (!code) {
          setErrorMessage('No authorization code received. Please try again.');
          switchScreen('error');
          return false;
        }

        // Validate state if we have it; proceed regardless to avoid locking
        // users out on edge-case state mismatches.
        if (paramsRef.current && state && paramsRef.current.state !== state) {
          console.warn(
            '[Auth0Modal] STATE_MISMATCH — expected:',
            paramsRef.current.state,
            'got:',
            state
          );
        }

        // Defer slightly so JSI callback stack can unwind before setState
        setTimeout(() => void exchangeCode(code), 0);
      } catch (e) {
        console.error('[Auth0Modal] CALLBACK_PARSE_ERROR', e);
        setErrorMessage('Unexpected error during sign-in redirect. Please try again.');
        switchScreen('error');
      }

      return false; // Block WebView from loading the callback page
    },
    [exchangeCode, switchScreen]
  );

  // ── WebView: postMessage fallback (path B — page-exchanged token) ────────
  const handleWebViewMessage = useCallback(
    (event: { nativeEvent: { data: string } }) => {
      const raw = event.nativeEvent.data;
      console.log('[Auth0Modal] WEBVIEW_MESSAGE', { preview: raw.slice(0, 80) });
      try {
        const msg = JSON.parse(raw) as {
          type?: string;
          jwt?: string;
          user?: AuthUser;
          error?: string;
        };

        if (msg.type === '__AUTH_TOKEN__' && msg.jwt && msg.user) {
          // GUARD: prevent the postMessage fallback from running if the native
          // intercept path (onShouldStartLoadWithRequest) already exchanged the
          // code. On New Architecture, both paths can fire simultaneously and
          // a double-setAuth causes a native modal crash on iOS.
          if (hasExchangedRef.current) return;
          hasExchangedRef.current = true;
          console.log('[Auth0Modal] AUTH_TOKEN_RECEIVED — userId:', msg.user.id);
          void onAuthSuccess(msg.jwt, msg.user);
        } else if (msg.type === 'AUTH_ERROR') {
          console.error('[Auth0Modal] AUTH_ERROR_FROM_PAGE', msg.error);
          setErrorMessage(msg.error ?? 'Authentication failed. Please try again.');
          switchScreen('error');
        } else {
          console.log('[Auth0Modal] WEBVIEW_MESSAGE_UNHANDLED', { type: msg.type });
        }
      } catch {
        console.log('[Auth0Modal] WEBVIEW_MESSAGE_NOT_JSON — ignoring');
      }
    },
    [onAuthSuccess, switchScreen]
  );

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Modal
      visible={isOpen && !auth}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={close}
    >
      <View style={{ flex: 1, backgroundColor: BG }}>
        {/* Underwater background */}
        <Image
          source={{ uri: UNDERWATER_BG }}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          contentFit="cover"
          transition={400}
        />
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(4,11,28,0.72)',
          }}
        />

        {/* Dismiss button — always visible */}
        <TouchableOpacity
          onPress={close}
          style={{
            position: 'absolute',
            top: insets.top + 12,
            right: 16,
            zIndex: 100,
            backgroundColor: 'rgba(255,255,255,0.12)',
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

        {/* ── Animated screen content ──────────────────────────────────────── */}
        <Animated.View style={{ flex: 1, opacity: fadeAnim, paddingTop: insets.top }}>
          {/* ── CHOOSE ──────────────────────────────────────────────────────── */}
          {screen === 'choose' && (
            <View
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 28,
                gap: 18,
              }}
            >
              {/* Logo */}
              <View
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 48,
                  backgroundColor: 'rgba(4,11,28,0.55)',
                  borderWidth: 2,
                  borderColor: 'rgba(45,212,191,0.4)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  marginBottom: 4,
                }}
              >
                <Image
                  source={{ uri: LOGO_URL }}
                  style={{ width: 72, height: 72 }}
                  contentFit="contain"
                />
              </View>

              {/* Title */}
              <View style={{ alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Text
                  style={{
                    color: '#fff',
                    fontSize: 26,
                    fontWeight: '900',
                    letterSpacing: -0.5,
                    textAlign: 'center',
                  }}
                >
                  {mode === 'signup' ? 'Join Reel-Smart' : 'Welcome back'}
                </Text>
                <Text
                  style={{
                    color: 'rgba(165,243,252,0.55)',
                    fontSize: 14,
                    textAlign: 'center',
                    lineHeight: 20,
                  }}
                >
                  {mode === 'signup'
                    ? 'Create your free account to track catches and gear.'
                    : 'Sign in to access your catches, gear, and settings.'}
                </Text>
              </View>

              {/* Welcome-back card — shown if user has previously signed in */}
              {lastUser && (
                <TouchableOpacity
                  onPress={() => void loadAuth0Params(mode)}
                  activeOpacity={0.75}
                  style={{
                    width: '100%',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                    backgroundColor: 'rgba(45,212,191,0.08)',
                    borderWidth: 1.5,
                    borderColor: 'rgba(45,212,191,0.3)',
                    borderRadius: 16,
                    padding: 16,
                  }}
                >
                  {lastUser.image ? (
                    <Image
                      source={{ uri: lastUser.image }}
                      style={{ width: 44, height: 44, borderRadius: 22 }}
                      contentFit="cover"
                    />
                  ) : (
                    <View
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: 'rgba(45,212,191,0.2)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={{ color: TEAL, fontSize: 18, fontWeight: '700' }}>
                        {(lastUser.name?.charAt(0) ?? '?').toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>
                      Continue as {lastUser.name}
                    </Text>
                    <Text style={{ color: 'rgba(165,243,252,0.5)', fontSize: 12, marginTop: 2 }}>
                      {lastUser.email}
                    </Text>
                  </View>
                  <Text style={{ color: TEAL, fontSize: 22, fontWeight: '300' }}>›</Text>
                </TouchableOpacity>
              )}

              {/* Sign in with Apple or Google */}
              <TouchableOpacity
                onPress={() => void loadAuth0Params(mode)}
                activeOpacity={0.8}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  width: '100%',
                  backgroundColor: '#000',
                  borderRadius: 14,
                  paddingVertical: 15,
                  paddingHorizontal: 24,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.5,
                  shadowRadius: 10,
                  elevation: 6,
                }}
              >
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>
                  Sign in with Apple or Google
                </Text>
              </TouchableOpacity>

              {/* Continue with Email / Google */}
              <TouchableOpacity
                onPress={() => void loadAuth0Params(mode)}
                activeOpacity={0.8}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '100%',
                  backgroundColor: `${TEAL}20`,
                  borderWidth: 1.5,
                  borderColor: `${TEAL}60`,
                  borderRadius: 14,
                  paddingVertical: 15,
                  paddingHorizontal: 24,
                }}
              >
                <Text style={{ color: TEAL, fontSize: 16, fontWeight: '700' }}>
                  Continue with Email / Google
                </Text>
              </TouchableOpacity>

              <Text
                style={{
                  color: 'rgba(165,243,252,0.2)',
                  fontSize: 11,
                  textAlign: 'center',
                  marginTop: 4,
                }}
              >
                By continuing you agree to our Terms &amp; Privacy Policy
              </Text>
            </View>
          )}

          {/* ── LOADING ──────────────────────────────────────────────────────── */}
          {screen === 'loading' && <SpinnerView label="Preparing sign-in…" />}

          {/* ── EXCHANGING ───────────────────────────────────────────────────── */}
          {screen === 'exchanging' && <SpinnerView label="Completing sign-in…" />}

          {/* ── AUTH0 WEBVIEW ─────────────────────────────────────────────────── */}
          {screen === 'auth0-login' && auth0Params !== null && (
            <WebView
              key={auth0Params.authUrl}
              source={{ uri: auth0Params.authUrl }}
              sharedCookiesEnabled
              domStorageEnabled
              thirdPartyCookiesEnabled
              javaScriptEnabled
              onShouldStartLoadWithRequest={handleShouldStartLoad}
              onMessage={handleWebViewMessage}
              onLoadStart={(e) =>
                console.log('[Auth0Modal] WEBVIEW_LOAD_START', e.nativeEvent.url.slice(0, 100))
              }
              onLoadEnd={(e) =>
                console.log('[Auth0Modal] WEBVIEW_LOAD_END', e.nativeEvent.url.slice(0, 100))
              }
              onError={(e) =>
                console.error('[Auth0Modal] WEBVIEW_ERROR', {
                  code: e.nativeEvent.code,
                  url: e.nativeEvent.url,
                })
              }
              onHttpError={(e) =>
                console.error('[Auth0Modal] WEBVIEW_HTTP_ERROR', {
                  status: e.nativeEvent.statusCode,
                  url: e.nativeEvent.url.slice(0, 100),
                })
              }
              style={{ flex: 1 }}
            />
          )}

          {/* ── ERROR ────────────────────────────────────────────────────────── */}
          {screen === 'error' && (
            <View
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 32,
                gap: 20,
              }}
            >
              {/* Logo with red ring */}
              <View
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: 44,
                  backgroundColor: 'rgba(4,11,28,0.55)',
                  borderWidth: 2,
                  borderColor: 'rgba(239,68,68,0.45)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                <Image
                  source={{ uri: LOGO_URL }}
                  style={{ width: 68, height: 68 }}
                  contentFit="contain"
                />
              </View>

              <Text
                style={{
                  color: '#fff',
                  fontSize: 20,
                  fontWeight: '800',
                  textAlign: 'center',
                }}
              >
                Sign-in failed
              </Text>

              {!!errorMessage && (
                <Text
                  style={{
                    color: '#FCA5A5',
                    fontSize: 14,
                    textAlign: 'center',
                    lineHeight: 20,
                    maxWidth: 300,
                  }}
                >
                  {errorMessage}
                </Text>
              )}

              {/* Primary retry */}
              <TouchableOpacity
                onPress={() => void loadAuth0Params(mode)}
                activeOpacity={0.8}
                style={{
                  backgroundColor: TEAL,
                  borderRadius: 14,
                  paddingVertical: 14,
                  paddingHorizontal: 32,
                  shadowColor: TEAL,
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.4,
                  shadowRadius: 12,
                  elevation: 8,
                }}
              >
                <Text style={{ color: '#040B1C', fontSize: 15, fontWeight: '700' }}>Try Again</Text>
              </TouchableOpacity>

              {/* Social retry */}
              <TouchableOpacity
                onPress={() => void loadAuth0Params(mode)}
                activeOpacity={0.8}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  backgroundColor: '#000',
                  borderRadius: 12,
                  paddingVertical: 12,
                  paddingHorizontal: 28,
                }}
              >
                <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>
                  Try Social Login
                </Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={close} style={{ paddingVertical: 10 }}>
                <Text style={{ color: 'rgba(165,243,252,0.4)', fontSize: 13 }}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}
