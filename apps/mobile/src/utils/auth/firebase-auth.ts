import { getApps, initializeApp } from 'firebase/app';
import {
  inMemoryPersistence,
  initializeAuth,
  signInWithCustomToken,
  signOut,
  type Auth,
} from 'firebase/auth';
import type { Auth as AppAuth } from './store';

const getApiBaseUrl = () => (process.env.EXPO_PUBLIC_APP_URL ?? '').replace(/\/+$/, '');

interface FirebaseClientConfig {
  apiKey: string;
  appId: string;
  projectId: string;
  authDomain?: string;
  messagingSenderId?: string;
  storageBucket?: string;
}

interface AuthResponse {
  error?: string;
  customToken?: string;
  jwt?: string;
  user?: AppAuth['user'];
}

async function readResponse(response: Response): Promise<AuthResponse> {
  const body = (await response.json().catch(() => ({}))) as AuthResponse;
  if (!response.ok) throw new Error(body.error ?? `Sign-in failed (${response.status}).`);
  return body;
}

async function getFirebaseAuth(): Promise<Auth> {
  const apiBaseUrl = getApiBaseUrl();
  if (!apiBaseUrl) throw new Error('The sign-in server URL is not configured.');
  const response = await fetch(`${apiBaseUrl}/api/auth/firebase-config`, {
    headers: { Accept: 'application/json' },
  });
  const config = (await readResponse(response)) as FirebaseClientConfig;
  const app =
    getApps().find((candidate) => candidate.name === 'reel-smart-auth-client') ??
    initializeApp(config, 'reel-smart-auth-client');

  try {
    return initializeAuth(app, { persistence: inMemoryPersistence });
  } catch (error) {
    if ((error as { code?: string }).code === 'auth/already-initialized') {
      const { getAuth } = await import('firebase/auth');
      return getAuth(app);
    }
    throw error;
  }
}

async function post(path: string, body: Record<string, string>) {
  const apiBaseUrl = getApiBaseUrl();
  if (!apiBaseUrl) throw new Error('The sign-in server URL is not configured.');
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  return readResponse(response);
}

export async function sendFirebaseEmailCode(email: string, type: 'sign-in' | 'sign-up') {
  await post('/api/auth/send-otp', { email, type });
}

export async function finishFirebaseEmailCode(
  email: string,
  code: string
): Promise<AppAuth> {
  const verified = await post('/api/auth/verify-otp', { email, code });
  if (!verified.customToken) throw new Error('The sign-in service returned no Firebase token.');

  const auth = await getFirebaseAuth();
  let idToken: string;
  try {
    const credential = await signInWithCustomToken(auth, verified.customToken);
    idToken = await credential.user.getIdToken(true);
  } finally {
    await signOut(auth).catch(() => {});
  }

  const session = await post('/api/auth/firebase-session', { idToken });
  if (!session.jwt || !session.user) throw new Error('The sign-in service returned no session.');
  return { jwt: session.jwt, user: session.user };
}
