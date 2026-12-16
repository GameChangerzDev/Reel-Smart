import { Image } from 'expo-image';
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

import { finishFirebaseEmailCode, sendFirebaseEmailCode } from '@/utils/auth/firebase-auth';
import { useAuthModal, useAuthStore } from '@/utils/auth/store';
import { identifyRevenueCatUser, useInAppPurchaseStore } from '@/utils/iap';

const TEAL = '#2DD4BF';
const BG = '#040B1C';
const LOGO_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/c789abd7-4473-4c8d-932f-f572f6c755b8.jpg`;

type Step = 'email' | 'code';

export default function FirebaseAuthModal() {
  const { auth, setAuth } = useAuthStore();
  const { isOpen, mode, close } = useAuthModal();
  const { setIsSubscribed } = useInAppPurchaseStore();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) return;
    setStep('email');
    setEmail('');
    setCode('');
    setError('');
    setBusy(false);
  }, [isOpen]);

  const requestCode = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await sendFirebaseEmailCode(normalizedEmail, mode === 'signup' ? 'sign-up' : 'sign-in');
      setEmail(normalizedEmail);
      setStep('code');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not send the code. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the six-digit code from your email.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const session = await finishFirebaseEmailCode(email, code.trim());
      setAuth(session);
      await identifyRevenueCatUser(session.user.id, setIsSubscribed).catch(() => {});
      if (Platform.OS !== 'web') {
        import('react-native-purchases')
          .then(({ default: Purchases }) =>
            Purchases.setAttributes({
              $email: session.user.email,
              email: session.user.email,
            })
          )
          .catch(() => {});
      }
      close();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not verify the code. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      visible={isOpen && !auth}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={close}
    >
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: BG }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 28,
            paddingTop: insets.top + 48,
            paddingBottom: insets.bottom + 32,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Close sign-in"
            style={{
              position: 'absolute',
              top: insets.top + 12,
              right: 16,
              zIndex: 2,
              width: 40,
              height: 40,
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,0.12)',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 24, lineHeight: 26 }}>×</Text>
          </TouchableOpacity>

          <Image source={{ uri: LOGO_URL }} style={{ width: 76, height: 76 }} contentFit="contain" />
          <Text
            style={{
              marginTop: 20,
              color: '#fff',
              fontSize: 26,
              fontWeight: '900',
              textAlign: 'center',
            }}
          >
            {mode === 'signup' ? 'Join Reel-Smart' : 'Welcome back'}
          </Text>
          <Text
            style={{
              marginTop: 8,
              marginBottom: 28,
              color: 'rgba(165,243,252,0.65)',
              fontSize: 14,
              lineHeight: 21,
              textAlign: 'center',
            }}
          >
            {step === 'email'
              ? 'Enter your email and we’ll send you a one-time sign-in code.'
              : `Enter the six-digit code sent to ${email}.`}
          </Text>

          {step === 'email' ? (
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              placeholder="Email address"
              placeholderTextColor="rgba(165,243,252,0.4)"
              editable={!busy}
              returnKeyType="go"
              onSubmitEditing={() => void requestCode()}
              accessibilityLabel="Email address"
              style={{
                width: '100%',
                borderRadius: 14,
                borderWidth: 1,
                borderColor: 'rgba(45,212,191,0.45)',
                backgroundColor: 'rgba(255,255,255,0.06)',
                color: '#fff',
                fontSize: 16,
                paddingHorizontal: 16,
                paddingVertical: 15,
              }}
            />
          ) : (
            <TextInput
              value={code}
              onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
              autoComplete="one-time-code"
              keyboardType="number-pad"
              placeholder="000000"
              placeholderTextColor="rgba(165,243,252,0.3)"
              editable={!busy}
              maxLength={6}
              returnKeyType="done"
              onSubmitEditing={() => void verifyCode()}
              accessibilityLabel="Six-digit email code"
              style={{
                width: '100%',
                borderRadius: 14,
                borderWidth: 1,
                borderColor: 'rgba(45,212,191,0.45)',
                backgroundColor: 'rgba(255,255,255,0.06)',
                color: '#fff',
                fontSize: 26,
                fontWeight: '800',
                letterSpacing: 10,
                textAlign: 'center',
                paddingHorizontal: 16,
                paddingVertical: 14,
              }}
            />
          )}

          {!!error && (
            <Text
              accessibilityRole="alert"
              style={{
                width: '100%',
                marginTop: 14,
                color: '#FCA5A5',
                fontSize: 13,
                lineHeight: 19,
                textAlign: 'center',
              }}
            >
              {error}
            </Text>
          )}

          <TouchableOpacity
            onPress={() => void (step === 'email' ? requestCode() : verifyCode())}
            disabled={busy}
            accessibilityRole="button"
            style={{
              width: '100%',
              minHeight: 52,
              marginTop: 20,
              borderRadius: 14,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: busy ? 'rgba(45,212,191,0.5)' : TEAL,
            }}
          >
            {busy ? (
              <ActivityIndicator color={BG} />
            ) : (
              <Text style={{ color: BG, fontSize: 16, fontWeight: '800' }}>
                {step === 'email' ? 'Send sign-in code' : 'Verify and continue'}
              </Text>
            )}
          </TouchableOpacity>

          {step === 'code' && (
            <View style={{ flexDirection: 'row', gap: 24, marginTop: 18 }}>
              <TouchableOpacity
                onPress={() => {
                  setCode('');
                  setError('');
                  setStep('email');
                }}
                disabled={busy}
              >
                <Text style={{ color: 'rgba(165,243,252,0.75)', fontSize: 13 }}>Use another email</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => void requestCode()} disabled={busy}>
                <Text style={{ color: TEAL, fontSize: 13, fontWeight: '700' }}>Resend code</Text>
              </TouchableOpacity>
            </View>
          )}

          <Text
            style={{
              marginTop: 30,
              color: 'rgba(165,243,252,0.3)',
              fontSize: 11,
              textAlign: 'center',
            }}
          >
            By continuing you agree to our Terms &amp; Privacy Policy.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
