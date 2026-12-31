import React from 'react';
import { StyleProp, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '@/utils/useTheme';

const PRO_BADGE_URL =
  `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/259f7140-6eba-462a-ac06-4668a8cd8a95.png`;

type ProFeatureGateProps = {
  title: string;
  description?: string;
  actionLabel?: string;
  onUpgrade: () => void;
  embedded?: boolean;
  style?: StyleProp<ViewStyle>;
};

export default function ProFeatureGate({
  title,
  description = 'Upgrade to Reel-Smart Pro to unlock this section.',
  actionLabel = 'Choose Your Plan',
  onUpgrade,
  embedded = false,
  style,
}: ProFeatureGateProps) {
  const { isDark, colors } = useTheme();

  const content = (
    <>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          backgroundColor: 'rgba(245,158,11,0.18)',
          borderRadius: 999,
          paddingHorizontal: 12,
          paddingVertical: 5,
          borderWidth: 1.5,
          borderColor: 'rgba(245,158,11,0.65)',
          marginBottom: 12,
        }}
      >
        <Image source={{ uri: PRO_BADGE_URL }} style={{ width: 16, height: 16 }} contentFit="contain" />
        <Text style={{ color: '#F59E0B', fontSize: 12, fontWeight: '900', letterSpacing: 0.4 }}>
          Reel-Smart Pro
        </Text>
      </View>

      <Text
        style={{
          color: colors.cardText,
          fontSize: 15,
          fontWeight: '800',
          marginBottom: 6,
          textAlign: 'center',
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          color: colors.cardTextMuted,
          fontSize: 12,
          textAlign: 'center',
          marginBottom: 16,
          lineHeight: 18,
        }}
      >
        {description}
      </Text>

      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14, width: '100%' }}>
        {[
          { label: 'Monthly', sub: 'Flexible' },
          { label: 'Annual', sub: 'Best value' },
        ].map((plan) => (
          <View
            key={plan.label}
            style={{
              flex: 1,
              backgroundColor:
                plan.label === 'Annual' ? 'rgba(245,158,11,0.12)' : colors.inputBg,
              borderRadius: 8,
              padding: 8,
              borderWidth: 1,
              borderColor:
                plan.label === 'Annual' ? 'rgba(245,158,11,0.4)' : 'rgba(45,212,191,0.18)',
              alignItems: 'center',
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: '700',
                color: plan.label === 'Annual'
                  ? isDark ? '#FCD34D' : '#8A5B00'
                  : colors.cardText,
              }}
            >
              {plan.label}
            </Text>
            <Text style={{ fontSize: 10, color: colors.cardTextMuted, marginTop: 1 }}>
              {plan.sub}
            </Text>
          </View>
        ))}
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={actionLabel}
        onPress={onUpgrade}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          backgroundColor: 'rgba(245,158,11,0.18)',
          borderRadius: 999,
          paddingHorizontal: 20,
          paddingVertical: 10,
          borderWidth: 1,
          borderColor: 'rgba(245,158,11,0.5)',
          width: '100%',
          justifyContent: 'center',
        }}
      >
        <Image source={{ uri: PRO_BADGE_URL }} style={{ width: 20, height: 20 }} contentFit="contain" />
        <Text style={{ color: '#F59E0B', fontWeight: '800', fontSize: 13 }}>
          {actionLabel}
        </Text>
      </TouchableOpacity>
    </>
  );

  if (embedded) {
    return <View style={[{ alignItems: 'center', width: '100%' }, style]}>{content}</View>;
  }

  return (
    <View
      style={[
        {
          width: '100%',
          backgroundColor: colors.card,
          borderRadius: 14,
          padding: 20,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(245,158,11,0.45)' : colors.cardBorder,
          alignItems: 'center',
          shadowColor: '#F59E0B',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.45,
          shadowRadius: 14,
          elevation: 10,
        },
        style,
      ]}
    >
      {content}
    </View>
  );
}
