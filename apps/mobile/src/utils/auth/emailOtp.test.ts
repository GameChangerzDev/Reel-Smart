import { sendEmailSignInCode, verifyEmailSignInCode } from './emailOtp';

const originalAppUrl = process.env.EXPO_PUBLIC_APP_URL;

describe('mobile Better Auth email OTP client', () => {
  beforeEach(() => {
    process.env.EXPO_PUBLIC_APP_URL = 'https://api.example.test/';
    global.fetch = jest.fn();
  });

  afterAll(() => {
    if (originalAppUrl === undefined) {
      delete process.env.EXPO_PUBLIC_APP_URL;
    } else {
      process.env.EXPO_PUBLIC_APP_URL = originalAppUrl;
    }
  });

  it('requests a sign-in code from the Better Auth endpoint', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      new Response(JSON.stringify({ success: true }), { status: 200 })
    );

    await sendEmailSignInCode('  Angler@Example.com ');

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.example.test/api/auth/email-otp/send-verification-otp',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'angler@example.com', type: 'sign-in' }),
      })
    );
  });

  it('returns the Better Auth session in the mobile store shape', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      new Response(
        JSON.stringify({
          token: 'session-token',
          user: {
            id: 'user-1',
            email: 'angler@example.com',
            name: 'angler',
            image: null,
          },
        }),
        { status: 200, headers: { 'set-auth-token': 'session-token' } }
      )
    );

    await expect(verifyEmailSignInCode('angler@example.com', '123 456')).resolves.toEqual({
      jwt: 'session-token',
      user: {
        id: 'user-1',
        email: 'angler@example.com',
        name: 'angler',
        image: '',
      },
    });
  });

  it('shows the server error when code verification fails', async () => {
    (global.fetch as jest.Mock).mockResolvedValue(
      new Response(JSON.stringify({ message: 'Invalid OTP' }), { status: 400 })
    );

    await expect(verifyEmailSignInCode('angler@example.com', '000000')).rejects.toThrow(
      'Invalid OTP'
    );
  });

  it('fails explicitly when the build has no backend URL', async () => {
    process.env.EXPO_PUBLIC_APP_URL = '';

    await expect(sendEmailSignInCode('angler@example.com')).rejects.toThrow(
      'Sign-in is not configured'
    );
  });
});
