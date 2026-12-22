import React from 'react';
import { View, Platform } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '../utils/useTheme';

const LOGO_DARK = require('../../assets/images/brand/reel-smart-transparent.png');
const LOGO_LIGHT = require('../../assets/images/brand/reel-smart-primary.png');

interface Props {
  /** Diameter of the frosted disc that the logo sits inside. Default 64. */
  size?: number;
}

/**
 * Renders the Reel-Smart crest inside a theme-aware frosted porthole disc so it
 * reads clearly in both Dark Mode (deep underwater) and Light Mode (sunlit reef).
 *
 * iOS-only: Hidden on Android and web to simplify the header UI.
 */
export default function LogoBadge({ size = 64 }: Props) {
  const { isDark } = useTheme();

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
          backgroundColor: isDark ? 'rgba(45,212,191,0.07)' : 'rgba(15,118,110,0.09)',
          shadowColor: isDark ? '#2DD4BF' : '#0F766E',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: isDark ? 0.55 : 0.25,
          shadowRadius: 18,
          elevation: 8,
        }}
      />

      {/* Frosted porthole disc — adapts backing, border, and crest to active theme */}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: isDark ? 'rgba(4, 11, 28, 0.52)' : 'rgba(255, 255, 255, 0.88)',
          borderWidth: 1.5,
          borderColor: isDark ? 'rgba(45, 212, 191, 0.38)' : 'rgba(15, 118, 110, 0.32)',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          shadowColor: isDark ? '#000' : '#12303A',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: isDark ? 0.35 : 0.16,
          shadowRadius: 6,
          elevation: 5,
        }}
      >
        <Image
          source={isDark ? LOGO_DARK : LOGO_LIGHT}
          style={{ width: logoSize, height: logoSize }}
          contentFit="contain"
        />
      </View>
    </View>
  );
}
