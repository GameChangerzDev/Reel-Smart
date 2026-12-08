import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect } from 'react';

import { MagicCodeForm } from '@/components/MagicCodeModal';

export default function SignInScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const router = useRouter();
  const authMode = mode === 'signup' ? 'signup' : 'signin';

  useEffect(() => {
    if (__DEV__) console.info('[AuthNavigation] Sign In screen mounted');
  }, []);

  const close = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as any);
    }
  };

  return <MagicCodeForm mode={authMode} onClose={close} />;
}
