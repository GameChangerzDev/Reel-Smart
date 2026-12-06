/**
 * Auth0 WebView — unified auth for all platforms
 *
 * Native iOS / Android:
 *   Opens /account/signin in a WebView. The page immediately fetches an
 *   Auth0 Universal Login URL (via /api/auth/auth0-authorize?source=web),
 *   stores PKCE server-side, and redirects the WebView to Auth0. After the
 *   user authenticates, Auth0 redirects to /account/auth0-callback which
 *   exchanges the code and calls:
 *     ReactNativeWebView.postMessage({ type:'__AUTH_TOKEN__', jwt, user })
 *   This onMessage handler receives it and calls setAuth.
 *
 * Expo web (browser):
 *   Auth0 Universal Login blocks iframes via X-Frame-Options: DENY, so we
 *   cannot embed it in an <iframe>. Instead we:
 *   1. Fetch /api/auth/auth0-authorize?source=web to get an authUrl.
 *   2. Open that URL in a popup window.
 *   3. Listen for postMessage { type:'AUTH_SUCCESS', jwt, user } which
 *      auth0-callback sends to window.opener when it detects a popup.
 *   4. On receipt, call setAuth and the modal closes automatically.
 */
'use client';

import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import type { WebViewNavigation } from 'react-native-webview/lib/WebViewTypes';
import { useAuthStore } from './store';

/* ─── Verbose logger ────────────────────────────────────────────────────── */
const LOG_TAG = '[AuthWebView]';
let _logSeq = 0;
function vlog(level: 'info' | 'warn' | 'error', msg: string, data?: unknown) {
  const seq = ++_logSeq;
  const ts = new Date().toISOString().slice(11, 23);
  const prefix = `${LOG_TAG}[${ts}][#${seq}]`;
  if (level === 'error') console.error(prefix, msg, ...(data !== undefined ? [data] : []));
  else if (level === 'warn') console.warn(prefix, msg, ...(data !== undefined ? [data] : []));
  else console.log(prefix, msg, ...(data !== undefined ? [data] : []));
}

const allowedOrigin = (() => {
  const raw = process.env.EXPO_PUBLIC_APP_URL;
  if (!raw) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
})();

interface AuthWebViewProps {
  mode: 'signup' | 'signin';
  proxyURL: string;
  baseURL: string;
}

interface AuthMessageData {
  type: 'AUTH_SUCCESS' | '__AUTH_TOKEN__' | 'AUTH_ERROR';
  jwt?: string;
  user?: { id: string; email: string; name: string; image: string };
  error?: string;
}

// ─── Expo-web popup component ──────────────────────────────────────────────
// Auth0 Universal Login rejects iframes (X-Frame-Options: DENY).
// We open the authUrl in a popup window instead and listen for a postMessage.
function Auth0PopupAuth({
  mode,
  proxyURL,
  onAuth,
}: {
  mode: 'signup' | 'signin';
  proxyURL: string;
  onAuth: (jwt: string, user: AuthMessageData['user']) => void;
}) {
  const normalizedProxy = proxyURL.replace(/\/+$/, '');
  const [status, setStatus] = useState<'idle' | 'fetching' | 'waiting' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const popupRef = useRef<Window | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Close any open popup + interval on unmount
  useEffect(() => {
    return () => {
      popupRef.current?.close();
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  // Listen for AUTH_SUCCESS postMessage from auth0-callback popup
  useEffect(() => {
    const handler = (event: MessageEvent<AuthMessageData>) => {
      vlog('info', 'POPUP_MESSAGE', { origin: event.origin, type: event.data?.type });
      if (allowedOrigin && event.origin !== allowedOrigin) {
        vlog('warn', 'POPUP_ORIGIN_REJECTED', { received: event.origin, expected: allowedOrigin });
        return;
      }
      if (event.data?.type === 'AUTH_SUCCESS' && event.data.jwt && event.data.user) {
        vlog('info', 'POPUP_AUTH_SUCCESS', { userId: event.data.user.id });
        if (pollRef.current) clearInterval(pollRef.current);
        popupRef.current?.close();
        onAuth(event.data.jwt, event.data.user);
      } else if (event.data?.type === 'AUTH_ERROR') {
        vlog('error', 'POPUP_AUTH_ERROR', event.data.error);
        setErrorMsg(event.data.error ?? 'Authentication failed.');
        setStatus('error');
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [onAuth]);

  const openPopup = async () => {
    setStatus('fetching');
    setErrorMsg(null);
    try {
      const res = await fetch(`${normalizedProxy}/api/auth/auth0-authorize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, source: 'web' }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `Failed to start sign-in (${res.status})`);
      }
      const data = (await res.json()) as { authUrl: string };
      if (!data.authUrl) throw new Error('No auth URL returned.');

      const popup = window.open(
        data.authUrl,
        'auth0_login',
        'width=480,height=660,left=200,top=100,resizable=yes,scrollbars=yes'
      );
      if (!popup) {
        throw new Error('Popup was blocked. Please allow popups for this site and try again.');
      }
      popupRef.current = popup;
      setStatus('waiting');

      // Poll for popup closure (user closed without completing)
      pollRef.current = setInterval(() => {
        if (popup.closed) {
          clearInterval(pollRef.current!);
          if (status === 'waiting') {
            setStatus('idle');
          }
        }
      }, 800);
    } catch (e) {
      vlog('error', 'POPUP_OPEN_ERROR', e);
      setErrorMsg(e instanceof Error ? e.message : 'Could not open sign-in.');
      setStatus('error');
    }
  };

  const TEAL = '#2DD4BF';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column' as const,
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        gap: 20,
        background: 'linear-gradient(180deg,#020c1a 0%,#041225 50%,#071a35 100%)',
        padding: 24,
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <img
        src={`${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/c789abd7-4473-4c8d-932f-f572f6c755b8.jpg`}
        alt="Reel-Smart"
        style={{ width: 64, height: 64, borderRadius: 32, objectFit: 'contain' as const }}
      />

      <div style={{ textAlign: 'center' as const }}>
        <p style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#fff' }}>
          {mode === 'signup' ? 'Join Reel-Smart' : 'Welcome back'}
        </p>
        <p style={{ margin: '6px 0 0', fontSize: 13, color: 'rgba(165,243,252,0.55)' }}>
          {status === 'waiting'
            ? 'Complete sign-in in the popup window…'
            : 'Sign in with email, Google, or Apple.'}
        </p>
      </div>

      {status === 'waiting' && (
        <div
          style={{
            width: 36,
            height: 36,
            border: '3px solid rgba(45,212,191,0.18)',
            borderTop: `3px solid ${TEAL}`,
            borderRadius: '50%',
            animation: 'spin 0.85s linear infinite',
          }}
        />
      )}

      {(status === 'idle' || status === 'error' || status === 'fetching') && (
        <button
          onClick={openPopup}
          disabled={status === 'fetching'}
          style={{
            background:
              status === 'fetching'
                ? 'rgba(45,212,191,0.3)'
                : `linear-gradient(135deg, ${TEAL}, #0D9488)`,
            color: '#040B1C',
            border: 'none',
            borderRadius: 12,
            padding: '13px 36px',
            fontSize: 15,
            fontWeight: 800,
            cursor: status === 'fetching' ? 'not-allowed' : 'pointer',
            minWidth: 180,
          }}
        >
          {status === 'fetching' ? 'Opening…' : mode === 'signup' ? 'Create Account' : 'Sign In'}
        </button>
      )}

      {status === 'error' && errorMsg && (
        <p
          style={{
            margin: 0,
            fontSize: 13,
            color: '#FCA5A5',
            textAlign: 'center' as const,
            maxWidth: 280,
          }}
        >
          {errorMsg}
        </p>
      )}

      <p
        style={{
          margin: 0,
          fontSize: 11,
          color: 'rgba(165,243,252,0.2)',
          textAlign: 'center' as const,
        }}
      >
        By continuing you agree to our{' '}
        <a href="/terms" style={{ color: 'rgba(45,212,191,0.35)' }}>
          Terms
        </a>{' '}
        &amp;{' '}
        <a href="/privacy-policy" style={{ color: 'rgba(45,212,191,0.35)' }}>
          Privacy Policy
        </a>
      </p>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────
export const AuthWebView = ({ mode, proxyURL, baseURL }: AuthWebViewProps) => {
  const normalizedBase = baseURL.replace(/\/+$/, '');
  const normalizedProxy = proxyURL.replace(/\/+$/, '');

  const [currentURI, setURI] = useState(`${normalizedBase}/account/${mode}`);
  const { auth, setAuth, isReady } = useAuthStore();
  const isAuthenticated = isReady ? !!auth : null;

  // ── Mount / unmount ────────────────────────────────────────────────────
  useEffect(() => {
    vlog('info', 'MOUNT', { platform: Platform.OS, mode });
    return () => vlog('info', 'UNMOUNT');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Auth state → auto-close when authenticated (native only) ──────────
  useEffect(() => {
    vlog('info', 'AUTH_STATE_CHANGE', { isReady, isAuthenticated });
    if (Platform.OS === 'web') return;
    if (isAuthenticated) {
      vlog('info', 'ALREADY_AUTHENTICATED — calling router.back()');
      router.back();
    }
  }, [isAuthenticated, isReady]);

  // ── Mode/base change → update URI (native only) ────────────────────────
  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (isAuthenticated) return;
    const uri = `${normalizedBase}/account/${mode}`;
    vlog('info', 'URI_UPDATE', { mode, uri });
    setURI(uri);
  }, [mode, normalizedBase, isAuthenticated]);

  // ── Expo web: popup-based Auth0 flow ─────────────────────────────────────
  // Auth0 Universal Login blocks iframes (X-Frame-Options: DENY).
  if (Platform.OS === 'web') {
    return (
      <Auth0PopupAuth
        mode={mode}
        proxyURL={proxyURL}
        onAuth={(jwt, user) => {
          vlog('info', 'POPUP_SETAUTH', { userId: user?.id });
          setAuth({ jwt, user: user! });
        }}
      />
    );
  }

  // ── Native (iOS / Android) ─────────────────────────────────────────────
  // /account/signin now redirects to Auth0 Universal Login via PKCE.
  // Auth0 redirects back to /account/auth0-callback which calls
  // ReactNativeWebView.postMessage({ type:'__AUTH_TOKEN__', jwt, user }).
  return (
    <WebView
      sharedCookiesEnabled
      domStorageEnabled
      thirdPartyCookiesEnabled
      source={{ uri: currentURI }}
      // REMOVED: EXPO_PUBLIC_PROJECT_GROUP_ID and EXPO_PUBLIC_HOST are not
      // set in this project's env vars. Passing undefined as a native bridge
      // header value causes a NullPointerException on Android and a crash on iOS.
      // EXPO_PUBLIC_APP_URL is used directly for the source URI so no proxy
      // headers are needed.
      onLoadStart={(e) => vlog('info', 'WEBVIEW_LOAD_START', { url: e.nativeEvent.url })}
      onLoadEnd={(e) => vlog('info', 'WEBVIEW_LOAD_END', { url: e.nativeEvent.url })}
      onError={(e) =>
        vlog('error', 'WEBVIEW_LOAD_ERROR', { code: e.nativeEvent.code, url: e.nativeEvent.url })
      }
      onHttpError={(e) =>
        vlog('error', 'WEBVIEW_HTTP_ERROR', {
          statusCode: e.nativeEvent.statusCode,
          url: e.nativeEvent.url,
        })
      }
      onNavigationStateChange={(navState) =>
        vlog('info', 'WEBVIEW_NAV_STATE', { url: navState.url, loading: navState.loading })
      }
      onMessage={(event) => {
        const raw = event.nativeEvent.data;
        vlog('info', 'WEBVIEW_MESSAGE_RAW', { preview: raw.slice(0, 120) });
        try {
          const msg = JSON.parse(raw) as {
            type: string;
            jwt?: string;
            user?: { id: string; email: string; name: string; image: string };
          };
          vlog('info', 'WEBVIEW_MESSAGE_PARSED', {
            type: msg.type,
            hasJwt: !!msg.jwt,
            userId: msg.user?.id,
          });
          if (msg.type === '__AUTH_TOKEN__' && msg.jwt && msg.user) {
            vlog('info', 'AUTH_TOKEN_RECEIVED — calling setAuth');
            setAuth({ jwt: msg.jwt, user: msg.user });
          } else {
            vlog('warn', 'WEBVIEW_MESSAGE_UNHANDLED', { type: msg.type });
          }
        } catch (parseErr) {
          vlog('error', 'WEBVIEW_MESSAGE_PARSE_FAILED', { error: String(parseErr) });
        }
      }}
      onShouldStartLoadWithRequest={(request: WebViewNavigation) => {
        const url = request.url;
        const isExternal = !url.startsWith(normalizedBase) && !url.startsWith(normalizedProxy);

        if (url === currentURI) return true;

        // Allow external URLs (Auth0 Universal Login, Apple, Google OAuth, etc.)
        if (isExternal) {
          vlog('info', 'SHOULD_START_LOAD → ALLOW EXTERNAL (Auth0 / OAuth)', {
            url: url.slice(0, 100),
          });
          return true;
        }

        // FIX: With newArchEnabled:true, onShouldStartLoadWithRequest is a JSI
        // synchronous callback. Calling setState (setURI) here directly crashes
        // React Native 0.81+ on New Architecture. Defer to next JS tick.
        const newURL = url.replaceAll(normalizedProxy, normalizedBase);
        vlog('info', 'SHOULD_START_LOAD → INTERCEPT (internal)', {
          from: url.slice(0, 80),
          to: newURL.slice(0, 80),
        });
        setTimeout(() => setURI(newURL), 0);
        return false;
      }}
      style={{ flex: 1 }}
    />
  );
};
