jest.mock('firebase/app', () => ({
  getApps: jest.fn(() => []),
  initializeApp: jest.fn(() => ({ name: 'reel-smart-auth-client' })),
}));

jest.mock('firebase/auth', () => ({
  inMemoryPersistence: {},
  initializeAuth: jest.fn(() => ({ name: 'fixture-auth' })),
  getAuth: jest.fn(() => ({ name: 'fixture-auth' })),
  signInWithCustomToken: jest.fn(async () => ({
    user: { getIdToken: jest.fn(async () => 'fixture-firebase-id-token') },
  })),
  signOut: jest.fn(async () => undefined),
}));

import { finishFirebaseEmailCode } from '../firebase-auth';
import { signInWithCustomToken, signOut } from 'firebase/auth';

const originalFetch = global.fetch;

describe('Firebase email-code client flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.EXPO_PUBLIC_APP_URL = 'https://reel-smart.test';
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('exchanges the code for an app session and clears the temporary Firebase auth state', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ customToken: 'fixture-custom' }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          apiKey: 'fixture-api-key',
          appId: 'fixture-app-id',
          projectId: 'fixture-project',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          jwt: 'fixture-app-session',
          user: {
            id: 'app-user',
            email: 'angler@example.test',
            name: 'Angler',
            image: '',
          },
        }),
      }) as jest.Mock;

    await expect(finishFirebaseEmailCode('angler@example.test', '123456')).resolves.toEqual({
      jwt: 'fixture-app-session',
      user: {
        id: 'app-user',
        email: 'angler@example.test',
        name: 'Angler',
        image: '',
      },
    });
    expect(signInWithCustomToken).toHaveBeenCalledWith(
      { name: 'fixture-auth' },
      'fixture-custom'
    );
    expect(signOut).toHaveBeenCalledWith({ name: 'fixture-auth' });
  });

  it('clears Firebase auth state when session creation fails', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ customToken: 'fixture-custom' }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          apiKey: 'fixture-api-key',
          appId: 'fixture-app-id',
          projectId: 'fixture-project',
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: 'Could not verify sign-in.' }),
      }) as jest.Mock;

    await expect(finishFirebaseEmailCode('angler@example.test', '123456')).rejects.toThrow(
      'Could not verify sign-in.'
    );
    expect(signOut).toHaveBeenCalledWith({ name: 'fixture-auth' });
  });
});
