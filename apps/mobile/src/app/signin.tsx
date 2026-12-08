import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';

import { MagicCodeForm } from '@/components/MagicCodeModal';

export default function SignInScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const router = useRouter();
  const authMode = mode === 'signup' ? 'signup' : 'signin';

  const close = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)' as any);
    }
  };

  return <MagicCodeForm mode={authMode} onClose={close} />;
}
