import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';

export const UNDERWATER_BG =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/67fc405a-0bd4-4a2a-b166-9ea82c079619.jpg`;
export const LOGO_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/c789abd7-4473-4c8d-932f-f572f6c755b8.jpg`;

// Shared color palette
export const theme = {
  primary: '#0A1628',
  teal: '#0D9488',
  tealLight: '#14B8A6',
  tealDark: '#0F766E',
  navy: '#0A1628',
  navyMid: '#0F2240',
  cardBg: 'rgba(8, 18, 36, 0.72)',
  cardBorder: 'rgba(20, 184, 166, 0.25)',
  cardTeal: 'rgba(13, 148, 136, 0.18)',
  overlayDark: 'rgba(5, 12, 26, 0.6)',
  white: '#FFFFFF',
  whiteAlpha: 'rgba(255,255,255,0.12)',
  textMuted: 'rgba(165, 243, 252, 0.7)',
  textSub: 'rgba(255,255,255,0.5)',
};

interface Props {
  children: React.ReactNode;
  style?: object;
}

export default function UnderwaterBackground({ children, style }: Props) {
  return (
    <View style={[StyleSheet.absoluteFill, { flex: 1 }]}>
      {/* expo-image handles memory + disk caching — avoids re-downloads on every mount */}
      <Image
        source={{ uri: UNDERWATER_BG }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        cachePolicy="memory-disk"
        pointerEvents="none"
      />
      {/* Dark overlay — pointerEvents="none" so it never intercepts touches */}
      <View
        style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(5, 12, 30, 0.55)' }]}
        pointerEvents="none"
      />
      <View style={[{ flex: 1 }, style]}>{children}</View>
    </View>
  );
}
