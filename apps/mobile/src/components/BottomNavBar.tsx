import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, usePathname } from 'expo-router';
import { Home, Map as MapIcon, Camera, CloudSun, MoreHorizontal } from 'lucide-react-native';
import { useTheme } from '@/utils/useTheme';

const ICON_SIZE = 22;

const TABS = [
  { label: 'Home', icon: Home, route: '/(tabs)/home', activePath: '/home' },
  { label: 'Map', icon: MapIcon, route: '/(tabs)/map', activePath: '/map' },
  {
    label: 'Identify',
    icon: Camera,
    route: '/(tabs)/identify',
    activePath: '/identify',
    isCenter: true,
  },
  { label: 'Conditions', icon: CloudSun, route: '/(tabs)/conditions', activePath: '/conditions' },
  { label: 'More', icon: MoreHorizontal, route: '/(tabs)/more', activePath: '/more' },
] as const;

export default function BottomNavBar() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const { isDark, colors } = useTheme();
  const teal = colors.teal;
  const inactive = colors.textMuted;
  const barBg = isDark ? 'rgba(6,14,32,0.97)' : colors.headerBg;
  const borderColor = colors.cardBorder;

  return (
    <View
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: barBg,
        borderTopWidth: 1,
        borderTopColor: borderColor,
        paddingTop: 8,
        paddingBottom: insets.bottom || 8,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      {TABS.map((tab) => {
        const active = pathname === tab.activePath;
        const color = active ? teal : inactive;
        const Icon = tab.icon;

        if ('isCenter' in tab && tab.isCenter) {
          return (
            <TouchableOpacity
              key={tab.label}
              onPress={() => router.push(tab.route as any)}
              style={{ flex: 1, alignItems: 'center', paddingBottom: 4 }}
              activeOpacity={0.7}
            >
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: active ? '#0D9488' : '#0F766E',
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: teal,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.35,
                  shadowRadius: 8,
                  elevation: 6,
                }}
              >
                <Icon size={ICON_SIZE} color="#FFFFFF" />
              </View>
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '600',
                  color: active ? teal : inactive,
                  marginTop: 4,
                }}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        }

        return (
          <TouchableOpacity
            key={tab.label}
            onPress={() => router.push(tab.route as any)}
            style={{ flex: 1, alignItems: 'center', gap: 3, paddingBottom: 4 }}
            activeOpacity={0.7}
          >
            <Icon size={ICON_SIZE} color={color} />
            <Text style={{ fontSize: 10, fontWeight: '600', color, marginTop: 2 }}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
