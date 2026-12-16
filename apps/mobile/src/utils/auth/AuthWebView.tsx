'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useAuthStore } from './store';

interface AuthWebViewProps {
  mode: 'signup' | 'signin';
  proxyURL: string;
  baseURL: string;
}

interface AuthMessage {
  type?: string;
  jwt?: string;
  user?: { id: string; email: string; name: string; image: string };
  error?: string;
}

/** Expo web reuses the account page; native iOS and Android use FirebaseAuthModal. */
export const AuthWebView = ({ mode, proxyURL, baseURL }: AuthWebViewProps) => {
  const { setAuth } = useAuthStore();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const normalizedBase = (baseURL || proxyURL).replace(/\/+$/, '');
  const iframeUrl = useMemo(
    () => `${normalizedBase}/account/signin?mode=${mode}&embedded=1`,
    [mode, normalizedBase]
  );
  const allowedOrigin = useMemo(() => {
    try {
      return new URL(normalizedBase).origin;
    } catch {
      return '';
    }
  }, [normalizedBase]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<AuthMessage>) => {
      if (!allowedOrigin || event.origin !== allowedOrigin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const message = event.data;
      if (message?.type === 'AUTH_SUCCESS' && message.jwt && message.user) {
        setAuth({ jwt: message.jwt, user: message.user });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [allowedOrigin, setAuth]);

  return (
    <iframe
      ref={iframeRef}
      src={iframeUrl}
      title={mode === 'signup' ? 'Create a Reel-Smart account' : 'Sign in to Reel-Smart'}
      allow="clipboard-read; clipboard-write"
      style={{
        width: '100%',
        height: '100%',
        border: 0,
        background: '#020c1a',
      }}
    />
  );
};
