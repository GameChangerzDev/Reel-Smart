import React from 'react';
import { View, Platform } from 'react-native';
import { Image } from 'expo-image';

const LOGO_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/c789abd7-4473-4c8d-932f-f572f6c755b8.jpg`;

interface Props {
  /** Diameter of the frosted disc that the logo sits inside. Default 64. */
  size?: number;
}

/**
 * Renders the Reel-Smart logo inside a dark frosted porthole disc so it
 * always reads clearly against the underwater background image.
 *
 * iOS-only: Hidden on Android and web to simplify the header UI.
 *
 * - Dark semi-transparent backing so the logo has contrast
 * - Teal border ring ties into the app colour language
 * - Outer glow halo preserves the underwater atmosphere
 */
export default function LogoBadge({ size = 64 }: Props) {
  // iOS-only — hide on Android and web
  if (Platform.OS !== 'ios') {
    return null;
  }

  const logoSize = Math.round(size * 0.72); // logo is 72% of disc diameter
  const haloSize = size + 22;

  return (
    <View style={{ position: 'relative', alignItems: 'center', justifyContent: 'center' }}>
      {/* Outer diffuse halo — purely decorative glow */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: haloSize,
          height: haloSize,
          borderRadius: haloSize / 2,
          backgroundColor: 'rgba(45,212,191,0.07)',
          shadowColor: '#2DD4BF',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.55,
          shadowRadius: 18,
          elevation: 8,
        }}
      />

      {/* Frosted porthole disc — dark backing + teal ring */}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: 'rgba(4, 11, 28, 0.52)',
          borderWidth: 1.5,
          borderColor: 'rgba(45, 212, 191, 0.38)',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          // Subtle inner shadow feeling via extra shadow
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.35,
          shadowRadius: 6,
          elevation: 5,
        }}
      >
        <Image
          source={{ uri: LOGO_URL }}
          style={{ width: logoSize, height: logoSize }}
          contentFit="contain"
        />
      </View>
    </View>
  );
}
