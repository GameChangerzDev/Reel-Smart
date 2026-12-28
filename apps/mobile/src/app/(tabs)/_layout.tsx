import { Tabs } from 'expo-router';
import { Home, Map as MapIcon, Camera, CloudSun, Settings } from 'lucide-react-native';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/utils/useTheme';

const ICON_SIZE = 22;

export default function TabLayout() {
  const { t } = useTranslation('common');
  const { isDark, colors } = useTheme();

  const tabBarBg = isDark ? 'rgba(6,14,32,0.96)' : colors.headerBg;
  const tabBarBorder = colors.cardBorder;
  const inactiveColor = colors.textMuted;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: tabBarBg,
          borderTopWidth: 1,
          borderTopColor: tabBarBorder,
          paddingTop: 8,
          paddingBottom: 8,
        },
        tabBarActiveTintColor: colors.teal,
        tabBarInactiveTintColor: inactiveColor,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600', marginTop: 2 },
        tabBarItemStyle: { paddingVertical: 0 },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t('navigation.home'),
          tabBarIcon: ({ color }) => <Home size={ICON_SIZE} color={color} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: t('navigation.map'),
          tabBarIcon: ({ color }) => <MapIcon size={ICON_SIZE} color={color} />,
        }}
      />
      <Tabs.Screen
        name="identify"
        options={{
          title: t('navigation.identify'),
          tabBarIcon: ({ focused }) => (
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: focused ? '#0D9488' : '#0F766E',
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: -20,
                shadowColor: '#2DD4BF',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.35,
                shadowRadius: 8,
                elevation: 6,
              }}
            >
              <Camera size={ICON_SIZE} color="#FFFFFF" />
            </View>
          ),
          tabBarLabel: () => null,
        }}
      />
      <Tabs.Screen
        name="conditions"
        options={{
          title: t('navigation.conditions'),
          tabBarIcon: ({ color }) => <CloudSun size={ICON_SIZE} color={color} />,
        }}
      />
      <Tabs.Screen
        name="settings-tab"
        options={{
          title: t('navigation.settings'),
          tabBarIcon: ({ color }) => <Settings size={ICON_SIZE} color={color} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          href: null,
        }}
      />
      {/* history tab removed — screen was deleted, catches.tsx is the replacement */}
    </Tabs>
  );
}
