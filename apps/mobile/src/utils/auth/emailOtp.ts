import type { Auth } from './store';

type BetterAuthUser = {
  id?: unknown;
  email?: unknown;
  name?: unknown;
  image?: unknown;
};

type BetterAuthResponse = {
  message?: unknown;
  error?: unknown;
  token?: unknown;
  user?: BetterAuthUser;
};

const AUTH_API_PATH = '/api/auth';

function getApiBaseUrl(): string {
  const baseUrl = (process.env.EXPO_PUBLIC_APP_URL ?? '').trim().replace(/\/+$/, '');
  if (!baseUrl) {
    throw new Error('Sign-in is not configured for this build. Please update the app and try again.');
  }
  return baseUrl;
}

async function readResponse(response: Response): Promise<BetterAuthResponse> {
  return (await response.json().catch(() => ({}))) as BetterAuthResponse;
}

function responseError(payload: BetterAuthResponse, fallback: string): string {
  if (typeof payload.message === 'string' && payload.message.trim()) return payload.message;
  if (typeof payload.error === 'string' && payload.error.trim()) return payload.error;
  if (
    payload.error &&
    typeof payload.error === 'object' &&
    'message' in payload.error &&
    typeof payload.error.message === 'string'
  ) {
    return payload.error.message;
  }
  return fallback;
}

async function postAuthRequest(path: string, body: Record<string, string>) {
  const response = await fetch(`${getApiBaseUrl()}${AUTH_API_PATH}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = await readResponse(response);

  if (!response.ok) {
    throw new Error(responseError(payload, `Sign-in request failed (${response.status}).`));
  }
  return { response, payload };
}

export async function sendEmailSignInCode(email: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  await postAuthRequest('/email-otp/send-verification-otp', {
    email: normalizedEmail,
    type: 'sign-in',
  });
}

export async function verifyEmailSignInCode(email: string, otp: string): Promise<Auth> {
  const normalizedEmail = email.trim().toLowerCase();
  const { response, payload } = await postAuthRequest('/sign-in/email-otp', {
    email: normalizedEmail,
    otp: otp.replace(/\D/g, ''),
    name: normalizedEmail.split('@')[0] || 'Angler',
  });

  const token =
    (typeof payload.token === 'string' && payload.token) ||
    response.headers.get('set-auth-token') ||
    '';
  const user = payload.user;

  if (
    !token ||
    typeof user?.id !== 'string' ||
    typeof user.email !== 'string' ||
    typeof user.name !== 'string'
  ) {
    throw new Error('The sign-in service returned an incomplete session. Please try again.');
  }

  return {
    jwt: token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      image: typeof user.image === 'string' ? user.image : '',
    },
  };
}
