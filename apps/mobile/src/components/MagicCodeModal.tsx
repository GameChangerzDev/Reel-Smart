import { Image } from 'expo-image';
import * as SecureStore from 'expo-secure-store';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sendEmailSignInCode, verifyEmailSignInCode } from '@/utils/auth/emailOtp';
import {
  persistAuthSession,
  secureStoreOptions,
  useAuthModal,
  useAuthStore,
} from '@/utils/auth/store';

const API_BASE_URL = (process.env.EXPO_PUBLIC_APP_URL ?? '').replace(/\/+$/, '');
const LOGO_URL = API_BASE_URL
  ? `${API_BASE_URL}/anything-uploads/c789abd7-4473-4c8d-932f-f572f6c755b8.jpg`
  : undefined;
const LAST_EMAIL_KEY = 'reel-smart-last-email';
const TEAL = '#2DD4BF';

type Step = 'email' | 'code';
type BusyAction = 'send' | 'verify' | null;

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export default function MagicCodeModal() {
  const { isOpen, mode, close } = useAuthModal();
  const { auth, setAuth } = useAuthStore();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<BusyAction>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setStep('email');
      setCode('');
      setBusy(null);
      setError('');
      setNotice('');
      return;
    }

    if (Platform.OS === 'web') return;
    SecureStore.getItemAsync(LAST_EMAIL_KEY, secureStoreOptions)
      .then((savedEmail) => {
        if (savedEmail) setEmail(savedEmail);
      })
      .catch(() => {});
  }, [isOpen]);

  const requestCode = async (resend = false) => {
    const normalizedEmail = normalizeEmail(email);
    if (!isEmail(normalizedEmail)) {
      setError('Enter a valid email address.');
      return;
    }

    setBusy('send');
    setError('');
    setNotice('');
    try {
      await sendEmailSignInCode(normalizedEmail);
      setEmail(normalizedEmail);
      setCode('');
      setStep('code');
      if (Platform.OS !== 'web') {
        await SecureStore.setItemAsync(LAST_EMAIL_KEY, normalizedEmail, secureStoreOptions).catch(
          () => {}
        );
      }
      if (resend) setNotice('A new code was sent.');
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not send a code. Please try again.'
      );
    } finally {
      setBusy(null);
    }
  };

  const verifyCode = async () => {
    const normalizedEmail = normalizeEmail(email);
    const normalizedCode = code.replace(/\D/g, '');
    if (!isEmail(normalizedEmail)) {
      setStep('email');
      setError('Enter a valid email address.');
      return;
    }
    if (normalizedCode.length !== 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }

    setBusy('verify');
    setError('');
    setNotice('');
    try {
      const session = await verifyEmailSignInCode(normalizedEmail, normalizedCode);
      if (Platform.OS === 'web') {
        setAuth(session);
      } else {
        await persistAuthSession(session);
      }
      close();
    } catch (verificationError) {
      setError(
        verificationError instanceof Error
          ? verificationError.message
          : 'That code could not be verified. Please try again.'
      );
    } finally {
      setBusy(null);
    }
  };

  const title =
    step === 'code'
      ? 'Check your email'
      : mode === 'signup'
        ? 'Join Reel-Smart'
        : 'Welcome back';

  return (
    <Modal
      visible={isOpen && !auth}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={close}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, backgroundColor: '#040B1C' }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: insets.top + 36,
            paddingBottom: insets.bottom + 28,
            paddingHorizontal: 28,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Close sign-in"
            style={{
              position: 'absolute',
              top: insets.top + 16,
              right: 20,
              zIndex: 2,
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: 'rgba(255,255,255,0.12)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 23, lineHeight: 25 }}>×</Text>
          </TouchableOpacity>

          {LOGO_URL ? (
            <Image
              source={{ uri: LOGO_URL }}
              contentFit="contain"
              style={{ width: 76, height: 76, marginBottom: 22 }}
            />
          ) : (
            <View
              style={{
                width: 76,
                height: 76,
                borderRadius: 38,
                borderWidth: 2,
                borderColor: 'rgba(45,212,191,0.45)',
                marginBottom: 22,
              }}
            />
          )}

          <Text
            style={{
              color: '#fff',
              fontSize: 25,
              fontWeight: '800',
              textAlign: 'center',
              marginBottom: 8,
            }}
          >
            {title}
          </Text>
          <Text
            style={{
              color: 'rgba(165,243,252,0.68)',
              fontSize: 14,
              lineHeight: 21,
              textAlign: 'center',
              maxWidth: 320,
              marginBottom: 28,
            }}
          >
            {step === 'code'
              ? `Enter the 6-digit sign-in code sent to ${email}.`
              : 'Enter your email and we’ll send you a one-time sign-in code.'}
          </Text>

          {step === 'email' ? (
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              returnKeyType="send"
              onSubmitEditing={() => void requestCode()}
              placeholder="Email address"
              placeholderTextColor="rgba(165,243,252,0.42)"
              editable={busy === null}
              accessibilityLabel="Email address"
              style={{
                width: '100%',
                maxWidth: 360,
                borderWidth: 1,
                borderColor: 'rgba(45,212,191,0.34)',
                borderRadius: 13,
                paddingHorizontal: 16,
                paddingVertical: 15,
                color: '#fff',
                backgroundColor: 'rgba(255,255,255,0.06)',
                fontSize: 16,
                marginBottom: 14,
              }}
            />
          ) : (
            <>
              <TextInput
                value={code}
                onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
                autoComplete="one-time-code"
                keyboardType="number-pad"
                returnKeyType="done"
                onSubmitEditing={() => void verifyCode()}
                placeholder="6-digit code"
                placeholderTextColor="rgba(165,243,252,0.42)"
                editable={busy === null}
                maxLength={6}
                accessibilityLabel="6-digit sign-in code"
                style={{
                  width: '100%',
                  maxWidth: 360,
                  borderWidth: 1,
                  borderColor: 'rgba(45,212,191,0.34)',
                  borderRadius: 13,
                  paddingHorizontal: 16,
                  paddingVertical: 15,
                  color: '#fff',
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  fontSize: 20,
                  letterSpacing: 8,
                  textAlign: 'center',
                  marginBottom: 14,
                }}
              />
              <TouchableOpacity
                onPress={() => {
                  setStep('email');
                  setCode('');
                  setError('');
                  setNotice('');
                }}
                disabled={busy !== null}
                accessibilityRole="button"
                style={{ marginBottom: 16 }}
              >
                <Text style={{ color: 'rgba(45,212,191,0.9)', fontSize: 14 }}>
                  Use a different email
                </Text>
              </TouchableOpacity>
            </>
          )}

          {error ? (
            <Text
              accessibilityRole="alert"
              style={{
                color: '#FCA5A5',
                fontSize: 13,
                textAlign: 'center',
                lineHeight: 19,
                width: '100%',
                maxWidth: 360,
                marginBottom: 14,
              }}
            >
              {error}
            </Text>
          ) : null}
          {notice ? (
            <Text style={{ color: '#99F6E4', fontSize: 13, marginBottom: 14 }}>{notice}</Text>
          ) : null}

          <TouchableOpacity
            onPress={() => void (step === 'email' ? requestCode() : verifyCode())}
            disabled={busy !== null}
            accessibilityRole="button"
            style={{
              width: '100%',
              maxWidth: 360,
              minHeight: 52,
              borderRadius: 14,
              backgroundColor: busy ? 'rgba(45,212,191,0.55)' : TEAL,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 15,
            }}
          >
            {busy ? (
              <ActivityIndicator color="#04111D" />
            ) : (
              <Text style={{ color: '#04111D', fontSize: 16, fontWeight: '800' }}>
                {step === 'email' ? 'Send sign-in code' : 'Verify code'}
              </Text>
            )}
          </TouchableOpacity>

          {step === 'code' ? (
            <TouchableOpacity
              onPress={() => void requestCode(true)}
              disabled={busy !== null}
              accessibilityRole="button"
              style={{ padding: 8 }}
            >
              <Text style={{ color: 'rgba(165,243,252,0.68)', fontSize: 14 }}>
                Resend code
              </Text>
            </TouchableOpacity>
          ) : null}

          <Text
            style={{
              color: 'rgba(165,243,252,0.28)',
              fontSize: 11,
              textAlign: 'center',
              marginTop: 20,
            }}
          >
            By continuing you agree to our Terms &amp; Privacy Policy.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
