import React from 'react';
import { Platform, Text, TouchableOpacity, View } from 'react-native';
import { openWebPage } from '@/utils/openWebPage';
import { PRIVACY_URL, TERMS_URL } from '@/utils/paywall';

/** Renewal terms plus Terms of Use and Privacy Policy links. */
export default function PaywallLegal({
  textColor,
  linkColor,
}: {
  textColor: string;
  linkColor: string;
}) {
  return (
    <View style={{ paddingHorizontal: 8, marginBottom: 8 }}>
      <Text style={{ color: textColor, fontSize: 12, lineHeight: 18, textAlign: 'center' }}>
        {Platform.OS === 'android'
          ? 'Payment will be charged to your Google Play account at confirmation. Subscription automatically renews unless canceled at least 24 hours before the end of the current period. Manage or cancel in Google Play.'
          : 'Payment charged to your Apple ID account at confirmation. Subscription automatically renews unless canceled at least 24 hours before the end of the current period.'}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 24 }}>
        {[
          ['Terms of Use', TERMS_URL],
          ['Privacy Policy', PRIVACY_URL],
        ].map(([label, url]) => (
          <TouchableOpacity
            key={url}
            accessibilityRole="link"
            onPress={() => openWebPage(url)}
            style={{ paddingVertical: 10 }}
          >
            <Text
              style={{
                color: linkColor,
                fontSize: 13,
                fontWeight: '700',
                textDecorationLine: 'underline',
              }}
            >
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
